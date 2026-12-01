// Vercel serverless function: GET /api/programs (and /api/programs?id=<program id>)
// The site's program data as plain JSON, for AI agents and other tools that can't run the
// site's JavaScript. Public, read-only, and the same programs students see: anything kept
// off the site (GYF_DATA.offSite) is left out. Admin edits made in the database aren't included.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = "https://www.myisraelgapyear.com";
let cache = null;
function load() {
  if (cache) return cache;
  const sandbox = { window: {} };
  ["data.js", "details.js", "time.js"].forEach((name) => {
    const tries = [path.join(__dirname, "..", "public", "js", name), path.join(process.cwd(), "public", "js", name)];
    const file = tries.find((f) => fs.existsSync(f));
    if (!file) throw new Error("public/js/" + name + " not found");
    vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { timeout: 2000 });
  });
  const D = sandbox.window.GYF_DATA, off = D.offSite || { types: [], ids: [] };
  const details = (sandbox.window.GYF_DETAILS && sandbox.window.GYF_DETAILS.programs) || {};
  const time = sandbox.window.GYF_TIME || {};
  const programs = D.programs
    .filter((p) => off.types.indexOf(p.type) < 0 && off.ids.indexOf(p.id) < 0)
    .map((p) => {
      const out = JSON.parse(JSON.stringify(p));
      delete out._hl; delete out.profile; // internal: card text and the quiz's scoring numbers
      out.page = SITE + "/#/program/" + p.id;
      if (details[p.id]) out.details = details[p.id];
      if (time[p.id]) out.hoursPerWeek = time[p.id];
      return out;
    });
  cache = { asOf: D.asOf, cycle: D.cycle, labels: D.labels, programs };
  return cache;
}

module.exports = (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET");
    return res.end(JSON.stringify({ error: "GET only" }));
  }
  let data;
  try { data = load(); } catch (e) { res.statusCode = 500; return res.end(JSON.stringify({ error: "Program data unavailable" })); }
  const q = req.query || Object.fromEntries(new URL(req.url || "/", SITE).searchParams);
  if (q.id) {
    const p = data.programs.find((x) => x.id === String(q.id));
    if (!p) { res.statusCode = 404; return res.end(JSON.stringify({ error: "No program with that id", list: SITE + "/api/programs" })); }
    return res.end(JSON.stringify({ asOf: data.asOf, cycle: data.cycle, program: p }));
  }
  // The list is a short summary of each program unless ?full=1; ?id= gives one program in full.
  const full = q.full === "1" || q.full === "true";
  const summary = (p) => {
    const today = new Date().toISOString().slice(0, 10);
    const next = (p.app.deadlines || []).map((d) => d.date).filter((d) => d && d >= today).sort()[0] || null;
    return { id: p.id, name: p.name, type: p.type, orientation: p.orientation, gender: p.gender, cities: p.cities, base: p.base,
      length: p.length, costUSD: p.costUSD, costText: p.costText, credit: p.credit, israeliPeers: p.israeliPeers, focus: p.focus,
      audienceTag: p.audienceTag || null, blurb: p.blurb, website: p.website, applyUrl: (p.app.portal && p.app.portal.url) || null,
      nextDeadline: next, rolling: p.app.rolling, page: p.page, details: SITE + "/api/programs?id=" + p.id };
  };
  res.end(JSON.stringify({
    about: "My Israel Gap Year: every Israel gap year program the site lists, researched from each program's own site and replies. Confirm details with the program before applying.",
    asOf: data.asOf, cycle: data.cycle, count: data.programs.length,
    oneProgram: SITE + "/api/programs?id=<id>",
    everything: SITE + "/api/programs?full=1",
    labels: data.labels,
    programs: full ? data.programs : data.programs.map(summary),
  }));
};

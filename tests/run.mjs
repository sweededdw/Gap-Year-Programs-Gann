// Runs the browser tests in headless Chrome and the API tests in Node.
//   node tests/run.mjs              every test except the live-site check
//   node tests/run.mjs admin acct   just those
//   node tests/run.mjs live         checks the deployed site
// Exits non-zero if any check fails. Screenshots land in tests/out/.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const OUT = path.join(HERE, "out");
mkdirSync(OUT, { recursive: true });
// Chrome's throwaway profiles (about 1 GB per full run) go in the system temp folder, not tests/out:
// the repo can sit in a synced folder (iCloud Desktop), which re-uploaded them on every run and slowed the
// whole Mac down enough to make timing tests fail. tests/out keeps only the screenshots.
const PROFILES = path.join(os.tmpdir(), "gyf-test-profiles");
mkdirSync(PROFILES, { recursive: true });

// ("photos 2.mjs" and the like are iCloud conflict copies, not suites.)
const all = readdirSync(path.join(HERE, "e2e")).filter((f) => f.endsWith(".mjs") && !/ \d+\.mjs$/.test(f)).map((f) => f.slice(0, -4));
const wanted = process.argv.slice(2);
const suites = wanted.length ? wanted : ["api", "db", ...all.filter((t) => t !== "live")];

function findChrome() {
  const c = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  const hit = c.find((p) => p && existsSync(p));
  if (!hit) throw new Error("Chrome not found. Set CHROME_PATH.");
  return hit;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9342;

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd: ROOT, ...opts });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => { out += "\nFAIL timed out after 360s"; p.kill("SIGKILL"); }, 360000);
    p.on("close", (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

const servers = spawn(process.execPath, [path.join(HERE, "servers.cjs"), ROOT], { stdio: "ignore" });
// If the run is stopped (Ctrl+C, or killed), take the test servers and the current Chrome down with it, so
// nothing is left holding the ports for the next run.
let browser = null;
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { try { servers.kill(); } catch {} try { if (browser) browser.kill("SIGKILL"); } catch {} process.exit(130); });
await sleep(500);
let failed = 0, passed = 0;
const fails = []; // [suite, "FAIL ..."] for the GitHub annotations at the end
const chrome = suites.some((s) => s !== "api") ? findChrome() : null;

for (const s of suites) {
  let res;
  browser = null;
  if (s === "api") {
    res = await run(process.execPath, ["--test", path.join(HERE, "api.test.mjs")]);
    const ok = res.code === 0;
    console.log("== api\n" + (ok ? "PASS api handlers (node --test)" : res.out));
    if (!ok) fails.push(["api", "FAIL api handlers (node --test)"]);
    ok ? passed++ : failed++;
    continue;
  }
  if (s === "db") {
    if (!existsSync(path.join(ROOT, "node_modules", "@electric-sql", "pglite"))) { console.log("== db\n   FAIL run `npm install` first (needs the PGlite dev dependency)"); failed++; continue; }
    res = await run(process.execPath, [path.join(HERE, "db.test.mjs")]);
    const lines = res.out.trim().split("\n");
    const p = lines.filter((l) => l.startsWith("PASS")).length, f = lines.filter((l) => l.startsWith("FAIL")).length;
    console.log("== db  (" + p + " passed" + (f ? ", " + f + " FAILED" : "") + ")");
    lines.filter((l) => process.env.VERBOSE || !l.startsWith("PASS")).forEach((l) => console.log("   " + l));
    lines.filter((l) => l.startsWith("FAIL")).forEach((l) => fails.push(["db", l]));
    if (!p) { failed++; console.log(res.out); fails.push(["db", "FAIL no results"]); }
    passed += p; failed += f;
    continue;
  }
  // A Chrome left over from an interrupted run would answer on our port, and the suite would quietly drive
  // that one (with the wrong settings) instead of the fresh browser. Stop and say so instead.
  try { await fetch("http://localhost:" + PORT + "/json/version"); console.log("FAIL port " + PORT + " is already in use, probably by a test Chrome left from an interrupted run. Stop it with: pkill -f remote-debugging-port=" + PORT); process.exit(1); } catch { /* free: good */ }
  const profile = path.join(PROFILES, "chrome-" + s);
  rmSync(profile, { recursive: true, force: true });
  const flags = ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile, "--allow-file-access-from-files", "--no-first-run", "--disable-gpu", "--hide-scrollbars"];
  if (process.platform === "linux") flags.push("--no-sandbox", "--disable-dev-shm-usage");
  // The map draws with WebGL2; headless Chrome only offers it through software rendering.
  if (s === "map") flags.splice(flags.indexOf("--disable-gpu"), 1, "--enable-unsafe-swiftshader");
  // The tab-switch test needs real scrollbars that take room, to catch the page shifting sideways.
  // On a Mac set to show scroll bars "Automatically" with only a trackpad, they float over the page and take
  // no room; "-AppleShowScrollBars Always" sets that one macOS preference for this Chrome launch only.
  if (s === "tabs") { flags.splice(flags.indexOf("--hide-scrollbars"), 1); }
  // (The macOS preference has to go last and stands in for the start page: headless Chrome takes only one
  // address, and would read "Always" as a second.)
  const macBars = s === "tabs" && process.platform === "darwin";
  browser = spawn(chrome, macBars ? [...flags, "-AppleShowScrollBars", "Always"] : [...flags, "about:blank"], { stdio: "ignore" });
  for (let i = 0; i < 60; i++) { try { await fetch("http://localhost:" + PORT + "/json/version"); break; } catch { await sleep(250); } }
  res = await run(process.execPath, [path.join(HERE, "e2e", s + ".mjs"), OUT, ROOT]);
  // Ask Chrome to quit (SIGTERM) and only force it after 3s: a forced kill is logged by macOS as a crash, and
  // ReportCrash writing a report for every suite added a lot of load.
  const closed = new Promise((r) => (browser.exitCode != null || browser.signalCode != null ? r() : browser.once("close", r)));
  browser.kill("SIGTERM");
  const force = setTimeout(() => browser.kill("SIGKILL"), 3000);
  await closed; clearTimeout(force);
  rmSync(profile, { recursive: true, force: true }); // nothing in it is needed after the suite
  const lines = res.out.trim().split("\n");
  const p = lines.filter((l) => l.startsWith("PASS")).length, f = lines.filter((l) => l.startsWith("FAIL")).length;
  console.log("== " + s + "  (" + p + " passed" + (f ? ", " + f + " FAILED" : "") + ")");
  lines.filter((l) => process.env.VERBOSE || !l.startsWith("PASS")).forEach((l) => console.log("   " + l));
  lines.filter((l) => l.startsWith("FAIL")).forEach((l) => fails.push([s, l]));
  if (!p && !f) { console.log("   FAIL test produced no results (exit " + res.code + ")"); failed++; fails.push([s, "FAIL test produced no results (exit " + res.code + ")"]); }
  passed += p; failed += f;
}
servers.kill();
console.log("\n" + passed + " passed, " + failed + " failed");
// On GitHub, each failed check also becomes an annotation, so the run's summary page (and its email) names
// exactly what failed instead of only "exit code 1".
if (process.env.GITHUB_ACTIONS) {
  const clean = (t) => String(t).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A").slice(0, 900);
  fails.slice(0, 40).forEach(([suite, line]) => console.log("::error title=" + clean("Test failed: " + suite).replace(/[:,]/g, " ") + "::" + clean(line.replace(/^FAIL\s*/, ""))));
}
process.exit(failed ? 1 : 0);

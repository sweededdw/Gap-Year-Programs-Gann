// Runs the browser tests in headless Chrome and the API and database tests in Node.
//   node tests/run.mjs              every test except the live-site check
//   node tests/run.mjs admin acct   just those
//   node tests/run.mjs live         checks the deployed site
//   SHARD=2/6 node tests/run.mjs    the second sixth of the suites (GitHub runs all six at once)
//   JOBS=1 node tests/run.mjs       one suite at a time (default: 3)
// Exits non-zero if any check fails. Every run picks its own free ports, so several can run at once.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
// Screenshots and Chrome profiles stay out of the repo on a Mac: it sits in iCloud, which re-uploaded them on
// every run and slowed everything down. GitHub keeps tests/out so it can attach the screenshots.
const OUT = process.env.CI ? path.join(HERE, "out") : path.join(os.tmpdir(), "gyf-test-screenshots");
mkdirSync(OUT, { recursive: true });
const TMP = mkdtempSync(path.join(os.tmpdir(), "gyf-test-"));
// Chrome's helper processes can still be writing for a moment after it closes, which makes the delete throw.
// Leftover temp files are harmless, so never let that end the run.
const remove = (dir) => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system clears its temp folder */ } };
// If the runner itself breaks, say why on the GitHub summary page too.
process.on("uncaughtException", (e) => { console.log((process.env.GITHUB_ACTIONS ? "::error title=Test runner crashed::" : "FAIL the test runner crashed: ") + String(e.stack).replace(/\n/g, process.env.GITHUB_ACTIONS ? "%0A" : "\n")); children.forEach((p) => p.kill("SIGKILL")); process.exit(1); });

// These measure frames and timing, so nothing else runs beside them.
const ALONE = ["swipefeel", "tabs", "motion", "offer", "widgets"];
// ("photos 2.mjs" and the like are iCloud conflict copies, not suites.)
const all = readdirSync(path.join(HERE, "e2e")).filter((f) => f.endsWith(".mjs") && !/ \d+\.mjs$/.test(f)).map((f) => f.slice(0, -4));
let suites = process.argv.slice(2);
const unknown = suites.filter((s) => !["api", "db", ...all].includes(s));
if (unknown.length) { console.log("No such suite: " + unknown.join(", ")); process.exit(1); }
if (!suites.length) suites = ["api", "db", ...all.filter((t) => t !== "live")];
if (process.env.SHARD) { const [n, of] = process.env.SHARD.split("/").map(Number); suites = suites.filter((_, i) => i % of === n - 1); }

const needsChrome = suites.some((s) => s !== "api" && s !== "db");
const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => p && existsSync(p));
if (needsChrome && !chrome) throw new Error("Chrome not found. Set CHROME_PATH.");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((r) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); });
const up = async (port, page) => { for (let i = 0; i < 120; i++) { try { await fetch("http://localhost:" + port + page); return true; } catch { await sleep(250); } } return false; };

// Everything this run starts, so stopping it (Ctrl+C) leaves nothing behind.
const children = new Set();
function start(cmd, args, opts) { const p = spawn(cmd, args, { cwd: ROOT, ...opts }); children.add(p); p.once("close", () => children.delete(p)); return p; }
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { children.forEach((p) => p.kill("SIGKILL")); remove(TMP); process.exit(130); });

function run(args, env = {}) {
  return new Promise((resolve) => {
    const p = start(process.execPath, args, { env: { ...process.env, ...env } });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => { out += "\nFAIL timed out after 360s"; p.kill("SIGKILL"); }, 360000);
    p.on("close", (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

const PORTS = {};
if (needsChrome) {
  for (const p of [3124, 3125, 3126, 3127, 4010]) PORTS[p] = await freePort();
  start(process.execPath, [path.join(HERE, "servers.cjs"), ROOT], { stdio: "ignore", env: { ...process.env, TEST_PORTS: JSON.stringify(PORTS) } });
  if (!(await up(PORTS[4010], "/"))) { console.log("FAIL the test servers did not start"); children.forEach((p) => p.kill("SIGKILL")); process.exit(1); }
}

async function browserSuite(s) {
  const port = await freePort(), profile = path.join(TMP, s);
  const flags = ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + profile, "--allow-file-access-from-files", "--no-first-run", "--disable-gpu"];
  // No internet for the local suites: each fresh Chrome otherwise waits on Google Fonts and the supabase-js CDN
  // before the page can start, which made fixed waits too short on a slow connection.
  // (csp is the exception: it checks the real CDN file against its signature.)
  // browse checks that programs' real logos and photos load, so it loses only those two.
  if (s === "browse") flags.push("--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND , MAP cdn.jsdelivr.net ~NOTFOUND");
  else if (s !== "live" && s !== "csp") flags.push("--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost");
  if (process.platform === "linux") flags.push("--no-sandbox", "--disable-dev-shm-usage");
  // The tab-switch test needs real scrollbars that take room, to catch the page shifting sideways. On a Mac,
  // "-AppleShowScrollBars Always" does that for this Chrome only; it has to go last, in place of the start page
  // (headless Chrome takes only one address, and would read "Always" as a second).
  if (s !== "tabs") flags.push("--hide-scrollbars");
  if (s === "tabs" && process.platform === "darwin") flags.push("-AppleShowScrollBars", "Always"); else flags.push("about:blank");
  const browser = start(chrome, flags, { stdio: "ignore" });
  const closed = new Promise((r) => browser.once("close", r));
  await up(port, "/json/version");
  const res = await run(["--import", pathToFileURL(path.join(HERE, "ports.mjs")).href, path.join(HERE, "e2e", s + ".mjs"), OUT, ROOT], { TEST_PORTS: JSON.stringify({ ...PORTS, 9342: port }) });
  // Ask Chrome to quit and only force it after 3s: macOS logs a forced kill as a crash, which is slow.
  browser.kill("SIGTERM");
  const force = setTimeout(() => browser.kill("SIGKILL"), 3000);
  await closed; clearTimeout(force);
  remove(profile);
  return res;
}

let failed = 0, passed = 0;
const fails = []; // [suite, "FAIL ..."] for the GitHub annotations at the end
const again = []; // suites with failures get one more try, alone: a busy machine can trip a timing check
async function suite(s, retry) {
  const t0 = Date.now();
  let res;
  if (s === "api") { res = await run(["--test", path.join(HERE, "api.test.mjs")]); res.out = res.code === 0 ? "PASS api handlers" : res.out + "\nFAIL api handlers (node --test)"; }
  else if (s === "db") res = existsSync(path.join(ROOT, "node_modules", "@electric-sql", "pglite")) ? await run([path.join(HERE, "db.test.mjs")]) : { out: "FAIL run `npm install` first (needs the PGlite dev dependency)" };
  else res = await browserSuite(s);
  if (!retry && s !== "api" && s !== "db" && (!/^PASS/m.test(res.out) || /^FAIL/m.test(res.out))) { again.push(s); return console.log("== " + s + "  (failed, will try again)\n" + res.out.split("\n").filter((l) => /^FAIL/.test(l)).map((l) => "   " + l).join("\n")); }
  const lines = res.out.trim().split("\n");
  const p = lines.filter((l) => l.startsWith("PASS")).length, f = lines.filter((l) => l.startsWith("FAIL"));
  if (!p && !f.length) { f.push("FAIL test produced no results (exit " + res.code + ")"); lines.push(f[0]); }
  console.log("== " + s + "  (" + p + " passed" + (retry ? " on the second try" : "") + (f.length ? ", " + f.length + " FAILED" : "") + ", " + Math.round((Date.now() - t0) / 1000) + "s)");
  lines.filter((l) => process.env.VERBOSE || !l.startsWith("PASS")).forEach((l) => console.log("   " + l));
  f.forEach((l) => fails.push([s, l]));
  passed += p; failed += f.length;
}

const queue = suites.filter((s) => !ALONE.includes(s));
await Promise.all(Array.from({ length: Number(process.env.JOBS) || 3 }, async () => { while (queue.length) await suite(queue.shift()); }));
for (const s of suites.filter((s) => ALONE.includes(s))) await suite(s);
for (const s of again) await suite(s, true);

children.forEach((p) => p.kill());
remove(TMP);
console.log("\n" + passed + " passed, " + failed + " failed" + (failed && needsChrome ? "   (screenshots: " + OUT + ")" : ""));
// On GitHub, each failed check also becomes an annotation, so the run's summary page (and its email) names
// exactly what failed instead of only "exit code 1".
if (process.env.GITHUB_ACTIONS) {
  const clean = (t) => String(t).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A").slice(0, 900);
  fails.slice(0, 40).forEach(([s, line]) => console.log("::error title=" + clean("Test failed: " + s).replace(/[:,]/g, " ") + "::" + clean(line.replace(/^FAIL\s*/, ""))));
}
process.exit(failed ? 1 : 0);

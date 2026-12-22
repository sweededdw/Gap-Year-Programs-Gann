// Test, commit, push and confirm a change is live, in one step:
//   node ship.mjs "What changed" public/js/data.js public/css/styles.css
//   node ship.mjs --dry "x" <files>     only show which tests would run
//   node ship.mjs --full "x" <files>    run every test first
// Only the files named are committed, so other unfinished work in the folder is left alone.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://www.myisraelgapyear.com";
const ROOT = path.dirname(fileURLToPath(import.meta.url));

// Which tests a file can affect. A file may match several rows; a file under public/ that matches none gets SMOKE.
const SMOKE = ["home", "browse"];
const RULES = [
  [/^public\/js\/(data|details|time|stories)\.js$/, ["api", "browse", "col"]],
  [/^public\/js\/colleges\.js$/, ["col"]],
  [/^public\/css\//, ["home", "browse", "mobile", "phone"]],
  [/^public\/js\/app\.js$/, ["home", "browse", "match", "swipe", "listedit"]],
  [/^public\/(js\/(auth|sb|sky|scene|ambient)\.js|login\.html)$/, ["login", "acct", "security", "guest"]],
  [/^public\/js\/(community|orgs)\.js$/, ["comm", "groupnudge", "photos"]],
  [/^public\/js\/(admin|quizdesign)\.js$/, ["admin", "quizdesign"]],
  [/^public\/js\/contact\.js$/, ["contact"]],
  [/^public\/js\/help\.js$/, ["help", "offer"]],
  [/^public\/js\/cost\.js$/, ["cost"]],
  [/^public\/js\/emails\.js$/, ["emails"]],
  [/^public\/js\/tour\.js$/, ["tour"]],
  [/^public\/js\/motion\.js$/, ["motion"]],
  [/^public\/js\/(theme|island)\.js$/, ["widgets", "phone"]],
  [/^public\/js\/topbar\.js$/, ["tabs", "phone"]],
  [/^public\/(index|privacy)\.html$|^vercel\.json$/, ["csp", "home", "security"]],
  [/^(api\/|dev-server\.js|package)/, ["api"]],
  [/^supabase\//, ["db"]],
  [/^tests\/(run|ports|servers|mock)/, ["home", "acct"]],
];
function suitesFor(files) {
  const out = new Set();
  for (const f of files) {
    const own = /^tests\/e2e\/(\w+)\.mjs$/.exec(f) || /^tests\/(api|db)\.test\.mjs$/.exec(f);
    if (own && existsSync(path.join(ROOT, f)) && own[1] !== "live") out.add(own[1]);
    const hits = RULES.filter(([re]) => re.test(f)).flatMap(([, s]) => s);
    (hits.length || !/^public\/.*\.(js|html)$/.test(f) ? hits : SMOKE).forEach((s) => out.add(s));
  }
  return [...out];
}

const stop = (msg) => { console.log("STOPPED: " + msg); process.exit(1); };
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const flags = process.argv.slice(2).filter((a) => a === "--dry" || a === "--full");
const [message, ...given] = process.argv.slice(2).filter((a) => !flags.includes(a));
if (!message || !given.length) stop('usage: node ship.mjs "What changed" <file> [file…]');
const files = given.map((f) => path.relative(ROOT, path.resolve(f)));

// 1. What is being shipped
const changed = files.filter((f) => git("status", "--porcelain", "--", f));
if (changed.length < files.length) stop("no change in " + files.filter((f) => !changed.includes(f)).join(", "));
const suites = suitesFor(files);
console.log(git("diff", "HEAD", "--stat", "--", ...files) || files.join("\n"));
console.log("Tests: " + (flags.includes("--full") ? "all" : suites.join(" ") || "none needed"));
if (flags.includes("--dry")) process.exit(0);
git("fetch", "-q", "origin", "main");
if (git("log", "--oneline", "HEAD..origin/main")) stop("GitHub has newer commits. Run `git pull --ff-only`, then ship again.");
const waiting = git("log", "--oneline", "origin/main..HEAD");
if (waiting) stop("these commits aren't pushed yet and would go out too. Push them first (`git push origin HEAD:main`):\n" + waiting);

// 2. Check
for (const f of files.filter((f) => /\.(m|c)?js$/.test(f) && existsSync(path.join(ROOT, f)))) {
  const r = spawnSync(process.execPath, ["--check", path.join(ROOT, f)], { encoding: "utf8" });
  if (r.status) stop("syntax error\n" + r.stderr);
}
if (suites.length || flags.includes("--full")) {
  const r = spawnSync(process.execPath, [path.join(ROOT, "tests/run.mjs"), ...(flags.includes("--full") ? [] : suites)], { cwd: ROOT, stdio: "inherit" });
  if (r.status) stop("tests failed; nothing was committed.");
}

// 3. Commit just these files, and push (Vercel deploys main)
git("add", "--", ...files);
git("commit", "-q", "-m", message, "--", ...files);
git("push", "-q", "origin", "HEAD:main");
console.log("Pushed " + git("log", "-1", "--format=%h %s"));

// 4. Wait until the site serves the new version of one changed file
const live = files.find((f) => f.startsWith("public/") && existsSync(path.join(ROOT, f)));
if (live) {
  const want = execFileSync("git", ["show", "HEAD:" + live], { cwd: ROOT, maxBuffer: 1e9 });
  const url = SITE + "/" + live.slice(7).replace(/(^index)?\.html$/, "");
  let ok = false;
  for (const end = Date.now() + 120000; !ok && Date.now() < end; ) {
    try { ok = Buffer.from(await (await fetch(url + "?v=" + Date.now(), { signal: AbortSignal.timeout(15000) })).arrayBuffer()).equals(want); } catch { /* try again */ }
    if (!ok) await new Promise((r) => setTimeout(r, 3000));
  }
  console.log(ok ? "Live: " + url : "NOT LIVE after 2 minutes: check the deployment on Vercel.");
  if (!ok) process.exitCode = 1;
}

// 5. The full test run happens on GitHub after the push; report how the previous one ended
try {
  const repo = /github\.com[/:](.+?)(\.git)?$/.exec(git("remote", "get-url", "origin"))[1];
  const { workflow_runs: runs } = await (await fetch("https://api.github.com/repos/" + repo + "/actions/runs?branch=main&status=completed&per_page=1", { signal: AbortSignal.timeout(8000) })).json();
  if (runs[0] && runs[0].conclusion === "failure") console.log("WARNING: the last full test run on GitHub failed (" + runs[0].display_title + "): " + runs[0].html_url);
} catch { /* only a courtesy */ }

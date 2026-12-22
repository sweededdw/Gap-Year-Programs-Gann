// Loaded before each browser suite by run.mjs. The suites are written with fixed ports (Chrome on 9342, servers
// on 3124-3127 and 4010); this swaps in the free ports this run was given, so runs never collide.
import { registerHooks } from "node:module";
const map = JSON.parse(process.env.TEST_PORTS || "{}");
registerHooks({
  load(url, context, next) {
    const r = next(url, context);
    if (!url.includes("/tests/e2e/") || !r.source) return r;
    return { ...r, source: String(r.source).replace(/localhost:(\d{4})\b/g, (m, p) => (map[p] ? "localhost:" + map[p] : m)) };
  },
});

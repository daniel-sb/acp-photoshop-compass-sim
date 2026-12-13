// Checks content/rewrites-d*.js against data.js: every uid exists and is a SIM item, no uid is
// rewritten twice, steps use the bank's verb style, and each domain with a rewrite file is fully covered.
// Run: node tools/check_rewrites.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
global.window = {};
require(path.join(root, "data.js"));
const files = fs.readdirSync(path.join(root, "content")).filter(f => /^rewrites-d\d+\.js$/.test(f)).sort();
files.forEach(f => require(path.join(root, "content", f)));

const Q = window.ACP_PS_DATA.questions;
const byUid = Object.fromEntries(Q.map(q => [q.uid, q]));
const R = window.ACP_REWRITES || [];
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const seen = {};
const errs = [];

files.forEach(f => { if (!html.includes(`content/${f}`)) errs.push(`${f} is not loaded by index.html`); });
R.forEach(r => {
  if (!r.fields.helpSteps?.length) errs.push(`${r.id}: no steps`);
  if (!["draft", "revise", "approved"].includes(r.status)) errs.push(`${r.id}: bad status ${r.status}`);
  r.uids.forEach(u => {
    if (!byUid[u]) errs.push(`${r.id}: unknown uid ${u}`);
    else if (byUid[u].kind !== "sim") errs.push(`${r.id}: not a SIM item ${u}`);
    if (seen[u]) errs.push(`uid ${u} in both ${seen[u]} and ${r.id}`);
    seen[u] = r.id;
  });
  (r.fields.helpSteps || []).forEach(s => {
    if (!/^(Select|Drag|Type:|Highlight|Activate|In the|On the|Double-click|Hover|Clear|Under)/.test(s)) errs.push(`${r.id}: odd step "${s}"`);
  });
});
if (new Set(R.map(r => r.id)).size !== R.length) errs.push("duplicate entry id");
files.map(f => Number(f.match(/\d+/)[0])).forEach(d => {
  const miss = Q.filter(q => q.kind === "sim" && q.domain === d && !seen[q.uid]).map(q => q.uid);
  if (miss.length) errs.push(`D${d} uncovered: ${miss.join(", ")}`);
});

console.log(`${files.length} files, ${R.length} entries, ${Object.keys(seen).length} uids, ${errs.length} errors`);
errs.forEach(e => console.log("  " + e));
process.exit(errs.length ? 1 : 0);

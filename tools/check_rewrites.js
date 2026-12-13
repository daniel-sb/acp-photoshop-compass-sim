// Checks content/rewrites-d*.js against data.js: every uid exists, no uid is rewritten twice, the merged
// item is well formed for its kind (SIM steps use the bank's verb style), and each rewrite file covers its
// whole domain: rewrites-dN.js the SIM items, rewrites-dN-nonsim.js every other kind.
// Run: node tools/check_rewrites.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
global.window = {};
require(path.join(root, "data.js"));
const files = fs.readdirSync(path.join(root, "content")).filter(f => /^rewrites-d\d+(-nonsim)?\.js$/.test(f)).sort();
const fileOf = {};
files.forEach(f => {
  const before = (window.ACP_REWRITES || []).length;
  require(path.join(root, "content", f));
  window.ACP_REWRITES.slice(before).forEach(r => { fileOf[r.id] = f; });
});

const Q = window.ACP_PS_DATA.questions;
const byUid = Object.fromEntries(Q.map(q => [q.uid, q]));
const R = window.ACP_REWRITES || [];
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const seen = {};
const errs = [];

const STEP_RE = /^(Select|Drag|Type:|Highlight|Activate|In the|On the|Double-click|Hover|Clear|Under)/;
function kindErrors(q) {
  const e = [];
  if (q.kind === "sim") {
    if (!q.helpSteps?.length) e.push("no steps");
    (q.helpSteps || []).forEach(s => { if (!STEP_RE.test(s)) e.push(`odd step "${s}"`); });
  } else if (["mcq", "tf", "multi"].includes(q.kind)) {
    const o = q.options || [], c = q.correctIndices || [];
    if (!o.length || !c.length || c.some(i => !(i in o))) e.push("bad options/correctIndices");
    else if (q.kind === "multi" ? c.length < 2 : c.length !== 1) e.push("wrong number of correct answers");
    if (new Set(o).size !== o.length) e.push("duplicate option");
  } else if (q.kind === "match") {
    const p = q.pairs || [];
    if (p.length < 2 || p.some(x => !x.left || !x.right) || new Set(p.map(x => x.right)).size !== p.length) e.push("pairs need 2+ with distinct right sides");
  } else if (q.kind === "fitb") {
    const nums = [...(q.sentence || "").matchAll(/\|(\d+)\|/g)].map(m => m[1]).sort().join();
    if (!nums || nums !== Object.keys(q.blanks || {}).sort().join()) e.push("sentence |n| marks do not match blanks");
  }
  return e;
}

files.forEach(f => { if (!html.includes(`content/${f}`)) errs.push(`${f} is not loaded by index.html`); });
R.forEach(r => {
  if (!["draft", "revise", "approved"].includes(r.status)) errs.push(`${r.id}: bad status ${r.status}`);
  if ("kind" in r.fields) errs.push(`${r.id}: fields must not change kind`);
  r.uids.forEach(u => {
    const q = byUid[u];
    if (!q) return errs.push(`${r.id}: unknown uid ${u}`);
    if ((q.kind === "sim") === fileOf[r.id].includes("-nonsim")) errs.push(`${r.id}: ${q.kind} item ${u} in wrong file ${fileOf[r.id]}`);
    kindErrors({ ...q, ...r.fields }).forEach(m => errs.push(`${r.id}: ${m}`));
    if (seen[u]) errs.push(`uid ${u} in both ${seen[u]} and ${r.id}`);
    seen[u] = r.id;
  });
});
if (new Set(R.map(r => r.id)).size !== R.length) errs.push("duplicate entry id");
files.forEach(f => {
  const d = Number(f.match(/\d+/)[0]), nonsim = f.includes("-nonsim");
  const miss = Q.filter(q => q.domain === d && (q.kind !== "sim") === nonsim && !seen[q.uid]).map(q => q.uid);
  if (miss.length) errs.push(`${f} uncovered: ${miss.join(", ")}`);
});

console.log(`${files.length} files, ${R.length} entries, ${Object.keys(seen).length} uids, ${errs.length} errors`);
errs.forEach(e => console.log("  " + e));
process.exit(errs.length ? 1 : 0);

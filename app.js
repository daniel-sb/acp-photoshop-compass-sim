(() => {
  const DATA = window.ACP_PS_DATA;
  const DOMAINS = DATA.domains;
  const SECTIONS = DATA.sections;
  const QUESTIONS = DATA.questions;
  const Q_BY_UID = Object.fromEntries(QUESTIONS.map(q => [q.uid, q]));
  const SEC_BY_ID = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
  const DOM_BY_NUM = Object.fromEntries(DOMAINS.map(d => [d.num, d]));

  // Rewritten items (content/rewrites-d*.js). Approved ones replace the original fields in place;
  // ORIGINAL keeps a copy so Review Mode can show both side by side.
  const REWRITES = window.ACP_REWRITES || [];
  const ORIGINAL = {};
  REWRITES.forEach(r => r.uids.forEach(uid => {
    const q = Q_BY_UID[uid];
    if (!q) return console.warn("Rewrite points to unknown uid", uid);
    ORIGINAL[uid] ||= { ...q }; // first snapshot only, before any override
    if (r.status === "approved") Object.assign(q, r.fields);
  }));
  const REVIEW_KEY = "acp_ps_review_v1";

  const STORAGE_KEY = "acp_ps_edx_lms_v2";
  const EXAM_KEY = "acp_ps_active_exam_v1";

  // Build flat sequential syllabus of ALL courseware units (5 Bridging Units + all GMetrix Sections per Domain)
  const BRIDGE_PAGES = [
    { key: "objectives", label: "Objectives", fullTitle: "Peta Objective ACP Resmi" },
    { key: "concepts", label: "Konsep Inti", fullTitle: "Konsep Inti & Mental Model" },
    { key: "shortcuts", label: "UI & Shortcut", fullTitle: "Peta Menu UI & Shortcut" },
    { key: "decoder", label: "Wording Decoder", fullTitle: "Compass Wording Decoder" },
    { key: "pitfalls", label: "Pitfalls", fullTitle: "Common Pitfalls di Compass" },
  ];

  const UNITS = [];
  const UNITS_BY_DOM = {};
  DOMAINS.forEach(d => {
    UNITS_BY_DOM[d.num] = [];
    BRIDGE_PAGES.forEach((bp, idx) => {
      const u = {
        id: `d${d.num}_bridge_${bp.key}`,
        domain: d.num,
        kind: "bridge",
        bridgeKey: bp.key,
        bridgeIdx: idx,
        shortLabel: bp.label,
        title: `Bridging ${d.num}.${idx + 1}: ${bp.fullTitle}`,
        subtitle: d.name,
      };
      UNITS.push(u);
      UNITS_BY_DOM[d.num].push(u);
    });
    d.sectionIds.forEach(secId => {
      const s = SEC_BY_ID[secId];
      const u = {
        id: `sec_${secId}`,
        domain: d.num,
        kind: "section",
        sectionId: secId,
        shortLabel: s.name.replace(`Domain ${d.num} `, ""),
        title: s.name + (s.lessonName ? ` — ${s.lessonName}` : ""),
        subtitle: `${s.questionCount} soal · ${s.kind.toUpperCase()}`,
      };
      UNITS.push(u);
      UNITS_BY_DOM[d.num].push(u);
    });
  });
  const UNIT_BY_ID = Object.fromEntries(UNITS.map(u => [u.id, u]));

  const state = {
    view: "outline",
    openModules: { 1: true },
    currentUnitId: UNITS[0].id,
    cwSidebarCollapsed: false,
    // In-courseware interactive state per question uid
    cwAnswers: {},
    cwChecked: {},
    cwSimOpts: {},
    cwShuffles: {},
    cwWordBanks: {},
    // Classroom presentation overlay
    presDomain: 1,
    presIdx: 0,
    // Compass exam state
    exam: null,
    timerHandle: null,
    lastReport: null,
    reportFilter: "all",
    refQuery: "",
    refDomain: "all",
  };

  // Precompute word banks per domain for FITB
  const FITB_BY_DOM = {};
  QUESTIONS.forEach(q => {
    if (q.kind === "fitb") (FITB_BY_DOM[q.domain] ||= []).push(...Object.values(q.blanks));
  });

  // SIM step-quiz: distractor pool = steps of other SIM items, per domain. Shortcut steps are left out
  // because a shortcut is often another valid path to the same command.
  const TYPE_RE = /^Type:\s*(.+)$/i;
  const SHORTCUT_RE = /\b(ctrl|cmd|command)\b|shift\s*\+|alt\s*\+/i;
  const SIM_STEPS_BY_DOM = {};
  QUESTIONS.forEach(q => {
    if (q.kind !== "sim") return;
    q.helpSteps.forEach(s => {
      if (!TYPE_RE.test(s) && !SHORTCUT_RE.test(s)) (SIM_STEPS_BY_DOM[q.domain] ||= new Set()).add(s);
    });
  });
  const ALL_SIM_STEPS = [...new Set(Object.values(SIM_STEPS_BY_DOM).flatMap(s => [...s]))];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const chr = (n) => String.fromCharCode(n);
  const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[.,;:!?]+$/g, "");

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function loadProg() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
  }
  function saveProg(patch) {
    const next = { ...loadProg(), ...patch };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  function getMatchShuffle(q) {
    if (!state.cwShuffles[q.uid]) state.cwShuffles[q.uid] = shuffle(q.pairs.map(p => p.right));
    return state.cwShuffles[q.uid];
  }
  function getWordBank(q) {
    if (!state.cwWordBanks[q.uid]) {
      const corr = Object.values(q.blanks);
      const others = shuffle([...new Set(FITB_BY_DOM[q.domain] || [])].filter(w => !corr.includes(w))).slice(0, 5);
      state.cwWordBanks[q.uid] = shuffle([...corr, ...others]);
    }
    return state.cwWordBanks[q.uid];
  }

  // Per step: null for a "Type: X" step (text input), else 4 shuffled options. Options always follow the
  // correct path. None of the item's own steps is used as a distractor, so steps whose order does not
  // matter (e.g. several drags) never show up as a second right answer.
  function buildSimOpts(q) {
    const own = new Set(q.helpSteps.map(norm));
    const domPool = [...(SIM_STEPS_BY_DOM[q.domain] || [])].filter(s => !own.has(norm(s)));
    const widePool = ALL_SIM_STEPS.filter(s => !own.has(norm(s)));
    return q.helpSteps.map(step => {
      if (TYPE_RE.test(step)) return null;
      const verb = step.split(" ")[0];
      const picked = [];
      for (const pool of [domPool.filter(s => s.split(" ")[0] === verb), domPool, widePool]) {
        for (const s of shuffle(pool)) {
          if (picked.length === 3) break;
          if (!picked.includes(s)) picked.push(s);
        }
      }
      return shuffle([step, ...picked]);
    });
  }
  // store: a per-session cache object (courseware) or ex.simOpts (persisted with the exam).
  const simOptsFor = (store, q) => (store[q.uid] ||= buildSimOpts(q));

  function simStepOk(step, pick) {
    const m = step.match(TYPE_RE);
    return m ? norm(pick) === norm(m[1]) : pick === step;
  }

  function bindSimEvents(root, q, ans, setAns) {
    const picks = Array.isArray(ans) ? ans : [];
    root.querySelectorAll("[data-simval]").forEach(b => {
      b.onclick = () => setAns([...picks, b.dataset.simval]);
      b.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); b.click(); } };
    });
    const inp = root.querySelector("[data-simtype]");
    const ok = root.querySelector("[data-simok]");
    if (ok) ok.onclick = () => { if (inp.value.trim()) setAns([...picks, inp.value.trim()]); };
    if (inp) inp.onkeydown = (e) => { if (e.key === "Enter") ok.click(); };
    const undo = root.querySelector("[data-simundo]");
    if (undo) undo.onclick = () => setAns(picks.slice(0, -1));
  }

  // ==================== NAVIGATION & VIEWS ====================
  function setView(viewName) {
    state.view = viewName;
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    $(`view-${viewName}`).classList.add("active");
    $("lms-header").classList.toggle("hidden", viewName === "exam");

    const tabMap = { outline: "outline", courseware: "outline", progress: "progress", "compass-lobby": "compass-lobby", reference: "reference", report: "compass-lobby", review: "review" };
    const activeTab = tabMap[viewName] || "";
    document.querySelectorAll(".lms-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === activeTab));

    if (viewName === "outline") renderOutline();
    if (viewName === "courseware") renderCourseware();
    if (viewName === "progress") renderProgressPage();
    if (viewName === "compass-lobby") renderCompassLobby();
    if (viewName === "reference") renderReferencePage();
    if (viewName === "review") renderReview();
    window.scrollTo(0, 0);
  }

  // ==================== REVIEW MODE (teacher only, opened with ?review) ====================
  // Decisions stay in this browser until exported; the exported JSON is used to update the status
  // fields in content/rewrites-d*.js.
  function loadReview() {
    try { return JSON.parse(localStorage.getItem(REVIEW_KEY) || "{}"); } catch { return {}; }
  }

  function renderReview() {
    const dec = loadReview();
    const list = (tag, items, attr = "") => `<${tag} ${attr} style="margin:6px 0 0 18px;padding:0">${items.map(s => `<li>${s}</li>`).join("")}</${tag}>`;
    // The answer key per kind; ✓ marks the right options.
    const answerHtml = (f) =>
      f.kind === "match" ? list("ul", (f.pairs || []).map(p => `${esc(p.left)} → <strong>${esc(p.right)}</strong>`)) :
      f.kind === "fitb" ? `<div class="lab-brief" style="margin:0 0 8px">${esc(f.sentence).replace(/\|(\d+)\|/g, (_, n) => `<strong>[${esc(f.blanks?.[n])}]</strong>`)}</div>` :
      f.options ? list("ol", f.options.map((o, i) => (f.correctIndices || []).includes(i) ? `<strong>✓ ${esc(o)}</strong>` : esc(o)), "type=A") :
      list("ol", (f.helpSteps || []).map(esc));
    const col = (label, f) => `
      <div class="side-panel" style="margin:0">
        <div class="eyebrow">${label} · ${esc(f.kind)}</div>
        <h3 style="margin:4px 0 8px;font-size:1rem">${esc(f.name)}</h3>
        ${f.promptHtml ? `<div class="lab-brief" style="margin:0 0 8px">${f.promptHtml}</div>` : ""}
        ${f.helpIntro ? `<div class="muted">${esc(f.helpIntro)}</div>` : ""}
        ${answerHtml(f)}
      </div>`;
    const counts = REWRITES.reduce((c, r) => { const d = dec[r.id]?.decision || "pending"; c[d] = (c[d] || 0) + 1; return c; }, {});

    $("review-content").innerHTML = `
      <div class="outline-toolbar">
        <div>
          <h1 class="page-h1">Review Rewrite Soal</h1>
          <p class="page-sub">${REWRITES.length} item · OK: ${counts.ok || 0} · Revisi: ${counts.revise || 0} · Belum: ${counts.pending || 0}. Keputusan tersimpan di browser ini sampai di-export.</p>
        </div>
        <button class="edx-btn edx-btn-primary edx-btn-sm" id="review-export">Export JSON</button>
      </div>
      ${REWRITES.map(r => {
        const d = dec[r.id] || {};
        return `
          <div class="edx-problem" data-rev="${esc(r.id)}">
            <div class="edx-problem-head">
              <h3 class="edx-problem-title">${esc(r.id)}</h3>
              <span class="edx-problem-points">File: ${esc(r.status)} · ${r.uids.length} uid · Keputusan: ${d.decision === "ok" ? "OK" : d.decision === "revise" ? "Revisi" : "belum"}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              ${col("Original (GMetrix)", ORIGINAL[r.uids[0]] || {})}
              ${col("Rewrite", { ...(ORIGINAL[r.uids[0]] || {}), ...r.fields })}
            </div>
            <label class="muted" style="display:block;margin-top:10px">Catatan revisi
              <textarea data-rev-note rows="2" style="width:100%;margin-top:4px;font:inherit">${esc(d.note || "")}</textarea>
            </label>
            <div style="display:flex;gap:8px;margin-top:8px">
              <button class="edx-btn edx-btn-sm ${d.decision === "ok" ? "edx-btn-brand" : "edx-btn-outline"}" data-rev-dec="ok">OK</button>
              <button class="edx-btn edx-btn-sm ${d.decision === "revise" ? "edx-btn-primary" : "edx-btn-outline"}" data-rev-dec="revise">Revisi</button>
            </div>
          </div>`;
      }).join("")}
    `;

    $("review-content").querySelectorAll("[data-rev]").forEach(card => {
      const id = card.dataset.rev;
      const save = (patch) => {
        const all = loadReview();
        all[id] = { ...all[id], ...patch };
        localStorage.setItem(REVIEW_KEY, JSON.stringify(all));
      };
      card.querySelector("[data-rev-note]").oninput = (e) => save({ note: e.target.value });
      card.querySelectorAll("[data-rev-dec]").forEach(b => {
        b.onclick = () => { save({ decision: b.dataset.revDec }); renderReview(); };
      });
    });
    $("review-export").onclick = () => {
      const blob = new Blob([JSON.stringify(loadReview(), null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `review-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    };
  }

  function openUnit(unitId) {
    if (!UNIT_BY_ID[unitId]) return;
    state.currentUnitId = unitId;
    saveProg({ lastUnitId: unitId });
    setView("courseware");
  }

  // ==================== TAB 1: COURSE OUTLINE ====================
  function renderOutline() {
    const prog = loadProg();
    const completed = prog.completedUnits || {};
    const doneCnt = Object.keys(completed).length;
    const pct = Math.round((doneCnt / UNITS.length) * 100);

    const lastUnit = UNIT_BY_ID[prog.lastUnitId] || UNITS[0];
    $("resume-label").textContent = `Module ${lastUnit.domain} · ${lastUnit.title}`;
    $("btn-resume-go").onclick = () => openUnit(lastUnit.id);

    $("side-pct-text").textContent = `${pct}% selesai`;
    $("side-units-text").textContent = `${doneCnt} / ${UNITS.length} unit`;
    $("side-progress-fill").style.width = `${pct}%`;
    $("side-best-score").textContent = prog.bestScore != null ? `${prog.bestScore} / 1000` : "Belum ada";

    const allOpen = DOMAINS.every(d => !!state.openModules[d.num]);
    $("btn-toggle-all").textContent = allOpen ? "Collapse All" : "Expand All";

    $("module-accordion").innerHTML = DOMAINS.map(d => {
      const isOpen = !!state.openModules[d.num];
      const modUnits = UNITS_BY_DOM[d.num];
      const modDone = modUnits.filter(u => completed[u.id]).length;
      const bridgeUnits = modUnits.filter(u => u.kind === "bridge");
      const secUnits = modUnits.filter(u => u.kind === "section");

      return `
        <div class="mod-card ${isOpen ? "open" : ""}">
          <button class="mod-header" data-toggle-mod="${d.num}">
            <div class="mod-header-left">
              <svg class="mod-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>
              <div>
                <div class="mod-kicker">Module ${d.num} · ${esc(d.weight)}</div>
                <div class="mod-title">${esc(d.name)}</div>
                <div class="mod-sub">${esc(d.indoTitle)} — ${d.objectives.length} Objectives · ${d.questionCount} soal</div>
              </div>
            </div>
            <div class="mod-header-right">
              <span class="mod-stat">${modDone}/${modUnits.length} unit</span>
            </div>
          </button>
          <div class="mod-body">
            <div class="subsec-group-label">Bagian 1 — Bridging Materi &amp; Objective (Baca sebelum latihan)</div>
            ${bridgeUnits.map(u => `
              <div class="outline-row" data-open-unit="${u.id}">
                <div class="outline-row-left">
                  <span class="status-dot ${completed[u.id] ? "done" : ""}">${completed[u.id] ? "✓" : ""}</span>
                  <div>
                    <div class="outline-row-title">${esc(u.title)}</div>
                  </div>
                </div>
                <div class="outline-row-right">
                  <span class="tag-flat bridge">Bridging</span>
                </div>
              </div>
            `).join("")}

            <div class="subsec-group-label">Bagian 2 — Latihan &amp; Lab Resmi GMetrix (${secUnits.length} Section)</div>
            ${secUnits.map(u => {
              const s = SEC_BY_ID[u.sectionId];
              const secScore = (prog.sectionScores || {})[s.id];
              return `
                <div class="outline-row" data-open-unit="${u.id}">
                  <div class="outline-row-left">
                    <span class="status-dot ${completed[u.id] ? "done" : ""}">${completed[u.id] ? "✓" : ""}</span>
                    <div>
                      <div class="outline-row-title">${esc(s.name)}</div>
                      ${s.lessonName ? `<div class="outline-row-sub">${esc(s.lessonName)}</div>` : ""}
                    </div>
                  </div>
                  <div class="outline-row-right">
                    ${secScore != null ? `<span class="tag-flat graded">${secScore}%</span>` : ""}
                    <span class="tag-flat">${s.questionCount} soal</span>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll("[data-toggle-mod]").forEach(btn => {
      btn.onclick = () => {
        const n = Number(btn.dataset.toggleMod);
        state.openModules[n] = !state.openModules[n];
        renderOutline();
      };
    });
    document.querySelectorAll("[data-open-unit]").forEach(row => {
      row.onclick = () => openUnit(row.dataset.openUnit);
    });
  }

  // ==================== BRIDGING CONTENT RENDERER ====================
  function renderBridgeContent(d, bridgeKey, forSlide = false) {
    if (bridgeKey === "objectives") {
      return `
        <div class="cw-unit-kicker">Module ${d.num} · Official ACP Objectives · ${esc(d.weight)}</div>
        <h1 class="cw-unit-h1">${esc(d.name)}</h1>
        <p class="cw-unit-lead">${esc(d.summary)}</p>
        <div class="obj-table-list">
          ${d.objectives.map(o => `
            <div class="obj-row">
              <div class="obj-badge">Obj ${esc(o.code)}</div>
              <div>
                <div class="obj-en">${esc(o.en)}</div>
                <div class="obj-id">${esc(o.id)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      `;
    }
    if (bridgeKey === "concepts") {
      return `
        <div class="cw-unit-kicker">Module ${d.num} · Mental Model</div>
        <h1 class="cw-unit-h1">Konsep Inti — ${esc(d.shortTitle)}</h1>
        <p class="cw-unit-lead">Pahami prinsip kerja di balik menu Photoshop agar tidak hanya menghafal urutan klik saat menghadapi variasi soal di Certiport Compass.</p>
        <div class="concept-stack">
          ${d.concepts.map(c => `
            <div class="concept-block">
              <div class="concept-meta">${esc(c.tag)}</div>
              <h3>${esc(c.title)}</h3>
              <p>${c.body}</p>
            </div>
          `).join("")}
        </div>
      `;
    }
    if (bridgeKey === "shortcuts") {
      return `
        <div class="cw-unit-kicker">Module ${d.num} · Interface &amp; Workflow</div>
        <h1 class="cw-unit-h1">Peta Menu UI &amp; Shortcut Wajib Hafal</h1>
        <p class="cw-unit-lead">Lokasi menu dan pintasan keyboard Photoshop 2025–2026 yang paling sering muncul pada tugas ujian berbatas waktu 50 menit.</p>
        <table class="edx-table">
          <thead><tr><th>Fitur / Perintah</th><th>Menu / Panel</th><th>Windows</th><th>macOS</th></tr></thead>
          <tbody>
            ${d.shortcuts.map(s => `
              <tr>
                <td><strong>${esc(s.feature)}</strong></td>
                <td>${esc(s.menu)}</td>
                <td>${s.win === "—" ? "—" : `<kbd>${esc(s.win)}</kbd>`}</td>
                <td>${s.mac === "—" ? "—" : `<kbd>${esc(s.mac)}</kbd>`}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }
    if (bridgeKey === "decoder") {
      return `
        <div class="cw-unit-kicker">Module ${d.num} · Bridging ke Soal Compass</div>
        <h1 class="cw-unit-h1">Compass Wording Decoder</h1>
        <p class="cw-unit-lead">Terjemahan langsung dari frasa bahasa Inggris yang biasa dipakai Certiport/GMetrix ke tindakan tepat di Adobe Photoshop.</p>
        <table class="edx-table">
          <thead><tr><th>Frasa pada Soal Compass / GMetrix</th><th>Tindakan Nyata di Photoshop</th></tr></thead>
          <tbody>
            ${d.decoder.map(r => `<tr><td class="cue-cell">${esc(r.cue)}</td><td>${r.meaning}</td></tr>`).join("")}
          </tbody>
        </table>
      `;
    }
    return `
      <div class="cw-unit-kicker">Module ${d.num} · Quality Check</div>
      <h1 class="cw-unit-h1">Common Pitfalls — Jebakan Skor 0</h1>
      <p class="cw-unit-lead">Kesalahan teknis kecil yang sering menyebabkan jawaban dianggap gagal oleh penilai otomatis Compass.</p>
      <div class="pitfall-list">
        ${d.pitfalls.map(p => `
          <div class="pitfall-row">
            <div class="pit-bad"><span class="pit-head">Hindari</span>${p.dont}</div>
            <div class="pit-good"><span class="pit-head">Lakukan di Ujian</span>${p.do}</div>
          </div>
        `).join("")}
      </div>
      ${!forSlide ? `
        <div style="margin-top:20px;padding:14px 16px;background:#F5F4F2;border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <span style="font-size:0.88rem"><strong>Siap menguji Module ${d.num}?</strong> Lanjutkan ke Pre-Assessment/Labs berikutnya atau ambil Mini-Exam Compass.</span>
          <button class="edx-btn edx-btn-primary edx-btn-sm" data-launch-dom-exam="${d.num}">Mulai Mini-Exam Module ${d.num}</button>
        </div>
      ` : ""}
    `;
  }

  // ==================== GRADING HELPERS ====================
  function isAnswered(q, ans) {
    if (ans == null) return false;
    if (q.kind === "mcq" || q.kind === "tf") return typeof ans === "number";
    if (q.kind === "multi") return Array.isArray(ans) && ans.length > 0;
    if (q.kind === "match") return typeof ans === "object" && Object.values(ans).some(v => v && v.length > 0);
    if (q.kind === "fitb") return typeof ans === "object" && Object.values(ans).some(v => String(v || "").trim().length > 0);
    if (q.kind === "sim") return Array.isArray(ans) && ans.length === q.helpSteps.length;
    return false;
  }

  function evalQ(q, ans) {
    if (!isAnswered(q, ans)) return { status: "unanswered", score: 0 };
    if (q.kind === "mcq" || q.kind === "tf") {
      const ok = q.correctIndices.includes(ans);
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    if (q.kind === "multi") {
      const ok = [...new Set(ans)].sort().join(",") === [...new Set(q.correctIndices)].sort().join(",");
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    if (q.kind === "match") {
      let okCnt = 0;
      q.pairs.forEach((p, i) => { if (ans[i] === p.right) okCnt++; });
      const ok = okCnt === q.pairs.length;
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    if (q.kind === "fitb") {
      const ks = Object.keys(q.blanks);
      let okCnt = 0;
      ks.forEach(k => { if (norm(ans[k]) === norm(q.blanks[k])) okCnt++; });
      const ok = okCnt === ks.length;
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    if (q.kind === "sim") {
      const ok = q.helpSteps.every((s, i) => simStepOk(s, ans[i]));
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    return { status: "wrong", score: 0 };
  }

  // matchOpts holds the shuffled right-hand column for MATCH, or the per-step options for SIM.
  function renderQuestionBodyHtml(q, ans, checked, allowHelpers, matchOpts, wordBank) {
    if (q.kind === "mcq" || q.kind === "tf" || q.kind === "multi") {
      const isMulti = q.kind === "multi";
      return `
        <div>${q.promptHtml}</div>
        <div class="choice-list">
          ${q.options.map((opt, idx) => {
            const sel = isMulti ? (Array.isArray(ans) && ans.includes(idx)) : ans === idx;
            let cls = sel ? "selected" : "";
            if (checked) {
              if (q.correctIndices.includes(idx)) cls = "is-correct";
              else if (sel) cls = "is-wrong";
            }
            return `
              <div class="choice-item ${cls}" data-q="${q.uid}" data-opt="${idx}">
                <span class="choice-key">${chr(65 + idx)}</span>
                <span>${esc(opt)}</span>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }
    if (q.kind === "match") {
      const cur = ans || {};
      return `
        <div>${q.promptHtml}</div>
        <div class="match-grid">
          ${q.pairs.map((p, i) => {
            const val = cur[i] || "";
            const cls = checked ? (val === p.right ? "is-correct" : "is-wrong") : "";
            return `
              <div class="match-item ${cls}">
                <div><strong>${i + 1}.</strong> ${esc(p.left)}</div>
                <div>
                  <select class="match-select" data-q="${q.uid}" data-midx="${i}">
                    <option value="">-- Select --</option>
                    ${matchOpts.map(ro => `<option value="${esc(ro)}" ${val === ro ? "selected" : ""}>${esc(ro)}</option>`).join("")}
                  </select>
                  ${checked && val !== p.right ? `<div style="font-size:0.78rem;color:var(--ok);font-weight:700;margin-top:3px">Benar: ${esc(p.right)}</div>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }
    if (q.kind === "fitb") {
      const cur = ans || {};
      const sent = esc(q.sentence).replace(/\|(\d+)\|/g, (_, num) => {
        const val = cur[num] || "";
        const cls = checked ? (norm(val) === norm(q.blanks[num]) ? "is-correct" : "is-wrong") : "";
        return `<input type="text" class="fitb-field ${cls}" data-q="${q.uid}" data-fnum="${num}" value="${esc(val)}" placeholder="type answer..." autocomplete="off" />`;
      });
      return `
        <div class="muted">Fill in the blanks with the correct Adobe Photoshop term:</div>
        <div class="fitb-sentence">${sent}</div>
        ${allowHelpers ? `
          <div class="wb-row">
            <span class="muted" style="font-size:0.78rem">Bank kata:</span>
            ${wordBank.map(w => `<button type="button" class="wb-btn" data-q="${q.uid}" data-wb="${esc(w)}">${esc(w)}</button>`).join("")}
          </div>
        ` : ""}
      `;
    }
    if (q.kind === "sim") {
      const steps = q.helpSteps;
      const picks = Array.isArray(ans) ? ans : [];
      const k = picks.length;
      const cur = steps[k];
      const opts = matchOpts[k];
      // Practice shows right/wrong per step as soon as it is picked; Exam shows the picks only.
      const doneList = picks.map((p, i) => {
        const ok = simStepOk(steps[i], p);
        const mark = allowHelpers ? (ok ? `<span class="sim-ok">✓</span>` : `<span class="sim-bad">✗</span>`) : "";
        const fix = allowHelpers && !ok ? `<div class="sim-fix">Benar: ${esc(steps[i])}</div>` : "";
        return `<li>${mark} ${esc(p)}${fix}</li>`;
      }).join("");
      return `
        <div class="cc-ps-bar">
          <span><strong>Photoshop 2025–2026</strong> · File · Edit · Image · Layer · Type · Select · Filter · View · Window</span>
          <span>Live-in-the-App Task</span>
        </div>
        <div class="lab-brief">${q.promptHtml}</div>
        ${k ? `<ol class="sim-done">${doneList}</ol>` : ""}
        ${cur === undefined ? `<div class="muted">All ${steps.length} steps completed.</div>` : `
          <div class="sim-step-head">Step ${k + 1} of ${steps.length}: ${opts ? "choose the next action" : "type the value to enter"}</div>
          ${opts ? `
            <div class="choice-list">
              ${opts.map((o, i) => `
                <div class="choice-item" data-simval="${esc(o)}" role="button" tabindex="0">
                  <span class="choice-key">${chr(65 + i)}</span><span>${esc(o)}</span>
                </div>`).join("")}
            </div>
          ` : `
            <div style="display:flex;gap:8px;align-items:center">
              <input type="text" class="fitb-field" data-simtype="1" placeholder="type value..." autocomplete="off" />
              <button type="button" class="edx-btn edx-btn-primary edx-btn-sm" data-simok="1">Enter</button>
            </div>
          `}
        `}
        ${k ? `<button type="button" class="edx-link-btn" data-simundo="1" style="margin-top:8px">Undo last step</button>` : ""}
        ${allowHelpers ? `
          <details class="lab-steps">
            <summary><strong>Lab Mode:</strong> kerjakan di Photoshop asli (checklist, tidak dinilai)</summary>
            ${q.helpIntro ? `<div class="muted" style="margin-top:3px">${esc(q.helpIntro)}</div>` : ""}
            <ol class="lab-check">${steps.map(s => `<li><label><input type="checkbox" /> ${esc(s)}</label></li>`).join("")}</ol>
          </details>
        ` : ""}
      `;
    }
    return "";
  }

  // ==================== COURSEWARE PLAYER RENDER ====================
  function renderCourseware() {
    const unit = UNIT_BY_ID[state.currentUnitId] || UNITS[0];
    const uIdx = UNITS.findIndex(u => u.id === unit.id);
    const d = DOM_BY_NUM[unit.domain];
    const prog = loadProg();
    const completed = prog.completedUnits || {};

    $("cw-layout").classList.toggle("sidebar-hidden", state.cwSidebarCollapsed);
    $("cw-expand-sidebar").classList.toggle("hidden", !state.cwSidebarCollapsed);

    // Left Tree
    $("cw-tree").innerHTML = DOMAINS.map(dom => {
      const mUnits = UNITS_BY_DOM[dom.num];
      const open = dom.num === unit.domain || !!state.openModules[dom.num];
      return `
        <div class="cw-tree-mod ${open ? "open" : ""}">
          <button class="cw-tree-mod-btn" data-tree-mod="${dom.num}">
            <span>Module ${dom.num}: ${esc(dom.shortTitle)}</span>
            <span class="muted">${mUnits.filter(x => completed[x.id]).length}/${mUnits.length}</span>
          </button>
          <div class="cw-tree-items">
            ${mUnits.map(x => `
              <button class="cw-tree-item ${x.id === unit.id ? "active" : ""}" data-tree-unit="${x.id}">
                <span class="status-dot ${completed[x.id] ? "done" : ""}" style="width:13px;height:13px;font-size:0.6rem">${completed[x.id] ? "✓" : ""}</span>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.kind === "bridge" ? x.shortLabel : x.shortLabel)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll("[data-tree-mod]").forEach(b => {
      b.onclick = () => {
        const n = Number(b.dataset.treeMod);
        state.openModules[n] = !state.openModules[n];
        b.parentElement.classList.toggle("open");
      };
    });
    document.querySelectorAll("[data-tree-unit]").forEach(b => {
      b.onclick = () => openUnit(b.dataset.treeUnit);
    });

    // Top Breadcrumb & Controls
    $("cw-breadcrumb").textContent = `Module ${d.num}: ${d.shortTitle}  /  ${unit.title}`;
    $("cw-btn-present").classList.toggle("hidden", unit.kind !== "bridge");
    $("cw-btn-print").classList.toggle("hidden", unit.kind !== "bridge");
    $("cw-btn-prev").disabled = uIdx <= 0;
    $("cw-bottom-prev").disabled = uIdx <= 0;
    $("cw-btn-next").disabled = uIdx >= UNITS.length - 1;
    $("cw-bottom-next").disabled = uIdx >= UNITS.length - 1;

    const isDone = !!completed[unit.id];
    $("cw-mark-complete").textContent = isDone ? "Unit Selesai (Batalkan)" : "Tandai Unit Selesai";
    $("cw-mark-complete").onclick = () => {
      const next = { ...(loadProg().completedUnits || {}) };
      if (next[unit.id]) delete next[unit.id]; else next[unit.id] = true;
      saveProg({ completedUnits: next });
      renderCourseware();
    };

    // Horizontal Sequence Ribbon for active Module
    const modUnits = UNITS_BY_DOM[d.num];
    $("cw-ribbon").innerHTML = modUnits.map(x => `
      <button class="cw-seq-tab ${x.id === unit.id ? "active" : ""} ${completed[x.id] ? "done" : ""}" data-ribbon-unit="${x.id}">
        <span class="seq-check">${completed[x.id] ? "✓" : (x.kind === "bridge" ? "B" : "Q")}</span>
        <span>${esc(x.shortLabel)}</span>
      </button>
    `).join("");
    document.querySelectorAll("[data-ribbon-unit]").forEach(b => {
      b.onclick = () => openUnit(b.dataset.ribbonUnit);
    });

    // Main Article Body
    if (unit.kind === "bridge") {
      $("cw-article").innerHTML = renderBridgeContent(d, unit.bridgeKey, false);
      const launchDom = $("cw-article").querySelector("[data-launch-dom-exam]");
      if (launchDom) launchDom.onclick = () => startDomainMiniExam(Number(launchDom.dataset.launchDomExam));
    } else {
      const sec = SEC_BY_ID[unit.sectionId];
      const qs = sec.questionUids.map(uid => Q_BY_UID[uid]);
      $("cw-article").innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid var(--border)">
          <div>
            <div class="cw-unit-kicker">Module ${d.num} · ${esc(sec.kind.toUpperCase())} · ${qs.length} Soal</div>
            <h1 class="cw-unit-h1" style="margin-bottom:4px">${esc(sec.name)}</h1>
            ${sec.lessonName ? `<div class="muted">${esc(sec.lessonName)}</div>` : ""}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="edx-btn edx-btn-outline edx-btn-sm" id="cw-sec-bridge">Lihat Bridging Module ${d.num}</button>
            <button class="edx-btn edx-btn-primary edx-btn-sm" id="cw-sec-compass">Kerjakan di Compass Mode</button>
          </div>
        </div>
        <div id="cw-problems-wrap">
          ${qs.map((q, idx) => renderEdxProblemBlock(q, idx + 1)).join("")}
        </div>
      `;
      $("cw-sec-bridge").onclick = () => openBridgeModal(d.num, "");
      $("cw-sec-compass").onclick = () => startSectionCompass(sec.id, "exam");
      bindCoursewareProblemEvents(sec, qs);
    }
  }

  function renderEdxProblemBlock(q, num) {
    const ans = state.cwAnswers[q.uid];
    const checked = !!state.cwChecked[q.uid];
    const mOpts = q.kind === "match" ? getMatchShuffle(q) : q.kind === "sim" ? simOptsFor(state.cwSimOpts, q) : [];
    const wb = q.kind === "fitb" ? getWordBank(q) : [];

    let fbHtml = "";
    if (checked) {
      const ev = evalQ(q, ans);
      const ok = ev.status === "correct";
      fbHtml = `
        <div class="problem-feedback ${ok ? "ok" : "bad"}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>${ok ? "Benar" : "Belum tepat"}</strong>
            <button type="button" class="edx-link-btn" data-open-bridge="${q.domain}" data-open-obj="${esc(q.objectiveCode)}">Buka Bridging Obj ${esc(q.objectiveCode)} →</button>
          </div>
          ${q.kind === "fitb" ? `<div style="margin-top:4px">Jawaban tepat: ${Object.values(q.blanks).map(v => `<kbd>${esc(v)}</kbd>`).join(" · ")}</div>` : ""}
          ${q.helpIntro ? `<div style="margin-top:5px">${esc(q.helpIntro)}</div>` : ""}
          ${q.kind !== "sim" && q.helpSteps.length ? `<ol style="margin:6px 0 0 18px">${q.helpSteps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
        </div>
      `;
    }

    return `
      <div class="edx-problem" data-prob="${q.uid}">
        <div class="edx-problem-head">
          <h3 class="edx-problem-title">${num}. ${esc(q.name)}</h3>
          <span class="edx-problem-points">Obj ${esc(q.objectiveCode)} · ${q.kind.toUpperCase()}</span>
        </div>
        ${q.objectiveName ? `<div class="muted" style="font-size:0.79rem;margin-bottom:10px">${esc(q.objectiveName)}</div>` : ""}
        ${renderQuestionBodyHtml(q, ans, checked, true, mOpts, wb)}
        <div class="problem-actions">
          <div style="display:flex;gap:8px">
            <button type="button" class="edx-btn edx-btn-primary edx-btn-sm" data-check-q="${q.uid}">Submit / Check</button>
            <button type="button" class="edx-btn edx-btn-outline edx-btn-sm" data-reset-q="${q.uid}">Reset</button>
          </div>
          <button type="button" class="edx-link-btn" data-open-bridge="${q.domain}" data-open-obj="${esc(q.objectiveCode)}">Bridging Hint (Obj ${esc(q.objectiveCode)})</button>
        </div>
        ${fbHtml}
      </div>
    `;
  }

  function bindCoursewareProblemEvents(sec, qs) {
    const wrap = $("cw-problems-wrap");
    if (!wrap) return;

    const refreshOne = (uid) => {
      const idx = qs.findIndex(x => x.uid === uid);
      if (idx < 0) return;
      const oldEl = wrap.querySelector(`[data-prob="${uid}"]`);
      if (!oldEl) return;
      const tmp = document.createElement("div");
      tmp.innerHTML = renderEdxProblemBlock(qs[idx], idx + 1);
      oldEl.replaceWith(tmp.firstElementChild);
      bindCoursewareProblemEvents(sec, qs);
    };

    wrap.querySelectorAll("[data-opt]").forEach(el => {
      el.onclick = () => {
        const uid = el.dataset.q, idx = Number(el.dataset.opt), q = Q_BY_UID[uid];
        if (q.kind === "multi") {
          const cur = Array.isArray(state.cwAnswers[uid]) ? [...state.cwAnswers[uid]] : [];
          const p = cur.indexOf(idx); if (p >= 0) cur.splice(p, 1); else cur.push(idx);
          state.cwAnswers[uid] = cur;
        } else {
          state.cwAnswers[uid] = idx;
        }
        delete state.cwChecked[uid];
        refreshOne(uid);
      };
    });

    wrap.querySelectorAll("[data-midx]").forEach(sel => {
      sel.onchange = () => {
        const uid = sel.dataset.q, i = Number(sel.dataset.midx);
        state.cwAnswers[uid] = { ...(state.cwAnswers[uid] || {}), [i]: sel.value };
        delete state.cwChecked[uid];
      };
    });

    wrap.querySelectorAll("[data-fnum]").forEach(inp => {
      inp.oninput = () => {
        const uid = inp.dataset.q, n = inp.dataset.fnum;
        state.cwAnswers[uid] = { ...(state.cwAnswers[uid] || {}), [n]: inp.value };
        delete state.cwChecked[uid];
      };
    });

    wrap.querySelectorAll("[data-wb]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.q, q = Q_BY_UID[uid];
        const k = Object.keys(q.blanks)[0] || "1";
        state.cwAnswers[uid] = { ...(state.cwAnswers[uid] || {}), [k]: btn.dataset.wb };
        delete state.cwChecked[uid];
        refreshOne(uid);
      };
    });

    qs.filter(q => q.kind === "sim").forEach(q => {
      const el = wrap.querySelector(`[data-prob="${q.uid}"]`);
      if (el) bindSimEvents(el, q, state.cwAnswers[q.uid], (v) => {
        state.cwAnswers[q.uid] = v;
        delete state.cwChecked[q.uid];
        refreshOne(q.uid);
      });
    });

    wrap.querySelectorAll("[data-check-q]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.checkQ;
        state.cwChecked[uid] = true;
        // Persist mastery + section score
        const prog = loadProg();
        const mastered = { ...(prog.masteredQ || {}) };
        let sum = 0, checkedCnt = 0;
        qs.forEach(item => {
          if (state.cwChecked[item.uid]) {
            checkedCnt++;
            const ev = evalQ(item, state.cwAnswers[item.uid]);
            sum += ev.score;
            if (ev.status === "correct") mastered[item.uid] = true;
          }
        });
        const secScores = { ...(prog.sectionScores || {}), [sec.id]: Math.round((sum / qs.length) * 100) };
        const comp = { ...(prog.completedUnits || {}) };
        if (checkedCnt === qs.length) comp[`sec_${sec.id}`] = true;
        saveProg({ masteredQ: mastered, sectionScores: secScores, completedUnits: comp });
        refreshOne(uid);
      };
    });

    wrap.querySelectorAll("[data-reset-q]").forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.resetQ;
        delete state.cwAnswers[uid];
        delete state.cwChecked[uid];
        refreshOne(uid);
      };
    });

    wrap.querySelectorAll("[data-open-bridge]").forEach(btn => {
      btn.onclick = () => openBridgeModal(Number(btn.dataset.openBridge), btn.dataset.openObj);
    });
  }

  // ==================== TAB 2: PROGRESS PAGE ====================
  function renderProgressPage() {
    const prog = loadProg();
    const comp = prog.completedUnits || {};
    const mastered = prog.masteredQ || {};
    const hist = prog.examHistory || [];

    const unitPct = Math.round((Object.keys(comp).length / UNITS.length) * 100);
    const qPct = Math.round((Object.keys(mastered).length / QUESTIONS.length) * 100);

    $("progress-content").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:20px">
        <div>
          <h1 class="page-h1">Course Progress</h1>
          <p class="page-sub">Pelacakan penguasaan per Domain ACP Photoshop 2025–2026 dan riwayat ujian Compass.</p>
        </div>
        <button class="edx-btn edx-btn-outline edx-btn-sm" id="btn-reset-progress">Reset Progres Lokal</button>
      </div>

      <div class="card-grid-3" style="margin-bottom:22px">
        <div class="plain-card">
          <div class="eyebrow">Penyelesaian Courseware</div>
          <div class="score-num" style="font-size:2rem">${unitPct}%</div>
          <div class="muted">${Object.keys(comp).length} dari ${UNITS.length} unit selesai</div>
        </div>
        <div class="plain-card">
          <div class="eyebrow">Penguasaan Bank Soal</div>
          <div class="score-num" style="font-size:2rem">${qPct}%</div>
          <div class="muted">${Object.keys(mastered).length} dari ${QUESTIONS.length} soal dijawab benar</div>
        </div>
        <div class="plain-card">
          <div class="eyebrow">Skor Compass Tertinggi</div>
          <div class="score-num" style="font-size:2rem">${prog.bestScore != null ? prog.bestScore : "—"}</div>
          <div class="muted">Passing Score Certiport: 700 / 1000</div>
        </div>
      </div>

      <div class="side-panel" style="margin-bottom:22px">
        <h2 class="side-title">Penguasaan per Domain ACP</h2>
        ${DOMAINS.map(d => {
          const domQ = QUESTIONS.filter(q => q.domain === d.num);
          const m = domQ.filter(q => mastered[q.uid]).length;
          const p = domQ.length ? Math.round((m / domQ.length) * 100) : 0;
          return `
            <div class="dom-score-row">
              <div><strong>Module ${d.num}:</strong> ${esc(d.shortTitle)}</div>
              <div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div>
              <div style="text-align:right;font-weight:700">${p}%</div>
              <button class="edx-btn edx-btn-outline edx-btn-sm" data-prog-open="d${d.num}_bridge_objectives">Buka Bridging</button>
            </div>
          `;
        }).join("")}
      </div>

      <div class="side-panel">
        <h2 class="side-title">Riwayat Simulasi Compass</h2>
        ${hist.length === 0 ? `<p class="muted">Belum ada sesi simulasi Compass yang diselesaikan.</p>` : `
          <table class="edx-table">
            <thead><tr><th>Tanggal</th><th>Nama Ujian</th><th>Skor</th><th>Status</th><th>Durasi</th></tr></thead>
            <tbody>
              ${hist.slice().reverse().map(h => `
                <tr>
                  <td>${esc(h.date)}</td>
                  <td>${esc(h.title)}</td>
                  <td><strong>${h.score} / 1000</strong></td>
                  <td>${h.score >= 700 ? '<span class="tag-flat graded">PASS</span>' : '<span class="tag-flat">BELUM LULUS</span>'}</td>
                  <td>${esc(h.duration)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `}
      </div>
    `;

    document.querySelectorAll("[data-prog-open]").forEach(b => {
      b.onclick = () => openUnit(b.dataset.progOpen);
    });
    $("btn-reset-progress").onclick = () => {
      if (confirm("Hapus seluruh progres belajar & riwayat ujian dari browser ini?")) {
        localStorage.removeItem(STORAGE_KEY);
        renderProgressPage();
      }
    };
  }

  // ==================== TAB 3: COMPASS EXAM LOBBY ====================
  function renderCompassLobby() {
    $("compass-lobby-content").innerHTML = `
      <h1 class="page-h1">Certiport Compass Exam Simulator</h1>
      <p class="page-sub">Antarmuka simulasi penuh layar bergaya Certiport Compass Browser dengan timer mundur, Mark for Review, Summary, dan Score Report 0–1000.</p>

      <div class="card-grid-3" style="margin-bottom:24px">
        <div class="plain-card">
          <div>
            <div class="eyebrow">Strict Exam Mode</div>
            <h3>Full Mock Exam (50 Menit)</h3>
            <p>35 soal acak proporsional (Domain 1–6), kombinasi Selected Response dan Live-in-the-App Lab, tanpa hint selama ujian, passing score 700/1000.</p>
          </div>
          <button class="edx-btn edx-btn-brand" id="lob-full">Mulai Full Mock Exam</button>
        </div>
        <div class="plain-card">
          <div>
            <div class="eyebrow">Training Mode</div>
            <h3>Selected Response Drill (30 Soal)</h3>
            <p>Fokus pada 217 bank soal teori (Multiple Choice, Multi-Select, True/False, Matching, Fill in the Blank) dengan Bridging Reference aktif.</p>
          </div>
          <button class="edx-btn edx-btn-primary" id="lob-theory">Mulai Drill Teori</button>
        </div>
        <div class="plain-card">
          <div>
            <div class="eyebrow">Live-in-the-App Practice</div>
            <h3>Lab Praktik Photoshop (20 Tugas)</h3>
            <p>20 tugas acak dari 159 lab resmi GMetrix dengan panduan langkah bertahap (Step-by-Step Reveal) agar bisa dipraktikkan langsung di Photoshop.</p>
          </div>
          <button class="edx-btn edx-btn-outline" id="lob-lab">Mulai Lab Praktik</button>
        </div>
      </div>

      <div class="side-panel">
        <h2 class="side-title">Mini-Exam per Domain (Compass Mode)</h2>
        <table class="edx-table">
          <thead><tr><th>Module / Domain</th><th>Bobot</th><th>Bank Soal</th><th>Aksi</th></tr></thead>
          <tbody>
            ${DOMAINS.map(d => `
              <tr>
                <td><strong>${esc(d.name)}</strong><div class="muted">${esc(d.indoTitle)}</div></td>
                <td>${esc(d.weight)}</td>
                <td>${d.questionCount} soal (${d.typeCounts.sim} lab)</td>
                <td>
                  <button class="edx-btn edx-btn-primary edx-btn-sm" data-lob-dom="${d.num}">Mulai Mini-Exam</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    $("lob-full").onclick = startFullMockExam;
    $("lob-theory").onclick = startTheoryDrill;
    $("lob-lab").onclick = startLabDrill;
    document.querySelectorAll("[data-lob-dom]").forEach(b => {
      b.onclick = () => startDomainMiniExam(Number(b.dataset.lobDom));
    });
  }

  // ==================== TAB 4: SEARCHABLE WORDING DECODER & SHORTCUTS ====================
  function renderReferencePage() {
    const q = state.refQuery.toLowerCase();
    const domFilt = state.refDomain;

    const decoderRows = [];
    const shortcutRows = [];
    DOMAINS.forEach(d => {
      if (domFilt !== "all" && String(d.num) !== domFilt) return;
      d.decoder.forEach(r => {
        if (!q || (r.cue + " " + r.meaning + " " + d.name).toLowerCase().includes(q)) {
          decoderRows.push({ dom: d.num, ...r });
        }
      });
      d.shortcuts.forEach(s => {
        if (!q || (s.feature + " " + s.menu + " " + s.win + " " + d.name).toLowerCase().includes(q)) {
          shortcutRows.push({ dom: d.num, ...s });
        }
      });
    });

    $("reference-content").innerHTML = `
      <h1 class="page-h1">Wording Decoder &amp; Shortcut Reference</h1>
      <p class="page-sub">Indeks cepat lintas 6 Domain untuk menerjemahkan bahasa soal Certiport Compass dan mengecek shortcut Photoshop 2025–2026.</p>

      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:18px 0">
        <input type="search" id="ref-search" class="search-bar" value="${esc(state.refQuery)}" placeholder="Cari kata kunci (mis. non-destructive, cmyk, clipping, kerning, srgb)..." />
        <select id="ref-dom-sel" class="match-select" style="width:auto">
          <option value="all" ${domFilt === "all" ? "selected" : ""}>Semua Domain (D1–D6)</option>
          ${DOMAINS.map(d => `<option value="${d.num}" ${domFilt === String(d.num) ? "selected" : ""}>Domain ${d.num}: ${esc(d.shortTitle)}</option>`).join("")}
        </select>
      </div>

      <div class="side-panel" style="margin-bottom:20px">
        <h2 class="side-title">Compass Wording Decoder (${decoderRows.length} entri)</h2>
        <table class="edx-table">
          <thead><tr><th style="width:72px">Domain</th><th>Frasa Soal Compass</th><th>Tindakan di Photoshop</th></tr></thead>
          <tbody>
            ${decoderRows.map(r => `<tr><td><span class="tag-flat">D${r.dom}</span></td><td class="cue-cell">${esc(r.cue)}</td><td>${r.meaning}</td></tr>`).join("") || `<tr><td colspan="3" class="muted">Tidak ada kecocokan.</td></tr>`}
          </tbody>
        </table>
      </div>

      <div class="side-panel">
        <h2 class="side-title">Peta Menu &amp; Shortcut Photoshop (${shortcutRows.length} entri)</h2>
        <table class="edx-table">
          <thead><tr><th style="width:72px">Domain</th><th>Fitur</th><th>Menu / Panel</th><th>Windows</th><th>macOS</th></tr></thead>
          <tbody>
            ${shortcutRows.map(s => `
              <tr>
                <td><span class="tag-flat">D${s.dom}</span></td>
                <td><strong>${esc(s.feature)}</strong></td>
                <td>${esc(s.menu)}</td>
                <td>${s.win === "—" ? "—" : `<kbd>${esc(s.win)}</kbd>`}</td>
                <td>${s.mac === "—" ? "—" : `<kbd>${esc(s.mac)}</kbd>`}</td>
              </tr>
            `).join("") || `<tr><td colspan="5" class="muted">Tidak ada kecocokan.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    $("ref-search").oninput = (e) => {
      state.refQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderReferencePage();
      const el = $("ref-search");
      el.focus(); el.setSelectionRange(pos, pos);
    };
    $("ref-dom-sel").onchange = (e) => { state.refDomain = e.target.value; renderReferencePage(); };
  }

  // ==================== CERTIPORT COMPASS DELIVERY ENGINE ====================
  function startFullMockExam() {
    const quotas = { 1: 6, 2: 7, 3: 6, 4: 6, 5: 7, 6: 3 };
    const picked = [];
    for (const [domStr, count] of Object.entries(quotas)) {
      const pool = shuffle(QUESTIONS.filter(q => q.domain === Number(domStr)));
      const theory = pool.filter(q => q.kind !== "sim");
      const sim = pool.filter(q => q.kind === "sim");
      const wantSim = Math.min(sim.length, Math.round(count * 0.4));
      picked.push(...theory.slice(0, count - wantSim), ...sim.slice(0, wantSim));
    }
    launchCompass({
      title: "Certiport Compass Full Mock Exam — Adobe Photoshop 2025–2026",
      subtitle: "35 Soal Proporsional (Domain 1–6) · Passing Score 700/1000",
      mode: "exam",
      durationSec: 50 * 60,
      questions: shuffle(picked),
    });
  }

  function startTheoryDrill() {
    launchCompass({
      title: "Selected Response Drill (Training Mode)",
      subtitle: "30 Soal Acak Teori, Matching & Fill in the Blank",
      mode: "training",
      durationSec: 35 * 60,
      questions: shuffle(QUESTIONS.filter(q => q.kind !== "sim")).slice(0, 30),
    });
  }

  function startLabDrill() {
    launchCompass({
      title: "Live-in-the-App Photoshop Lab Practice",
      subtitle: "20 Tugas Step-Quiz Acak · Checklist Lab Mode tersedia",
      mode: "training",
      durationSec: 40 * 60,
      questions: shuffle(QUESTIONS.filter(q => q.kind === "sim")).slice(0, 20),
    });
  }

  function startDomainMiniExam(domNum) {
    const d = DOM_BY_NUM[domNum];
    const pool = shuffle(QUESTIONS.filter(q => q.domain === domNum)).slice(0, Math.min(18, d.questionCount));
    launchCompass({
      title: `Mini-Exam Compass — ${d.name}`,
      subtitle: `${pool.length} Soal Acak Domain ${domNum}`,
      mode: "exam",
      durationSec: Math.max(15, Math.round(pool.length * 1.4)) * 60,
      questions: pool,
    });
  }

  function startSectionCompass(secId, mode = "exam") {
    const sec = SEC_BY_ID[secId];
    const qs = sec.questionUids.map(uid => Q_BY_UID[uid]);
    launchCompass({
      title: `${sec.name}${sec.lessonName ? " — " + sec.lessonName : ""}`,
      subtitle: `Domain ${sec.domain} · ${qs.length} Soal`,
      mode,
      durationSec: Math.max(10, Math.round(qs.length * 1.6)) * 60,
      questions: qs,
    });
  }

  function launchCompass({ title, subtitle, mode, durationSec, questions }) {
    if (mode === "exam" && window.innerWidth < 1024) {
      alert("Use a laptop/PC (screen width 1024px or more) for the exam simulation.\nGunakan laptop/PC untuk simulasi ujian.");
      return;
    }
    clearInterval(state.timerHandle);
    const matchShuffles = {};
    const wordBanks = {};
    questions.forEach(q => {
      if (q.kind === "match") matchShuffles[q.uid] = shuffle(q.pairs.map(p => p.right));
      if (q.kind === "fitb") {
        const corr = Object.values(q.blanks);
        const others = shuffle([...new Set(FITB_BY_DOM[q.domain] || [])].filter(w => !corr.includes(w))).slice(0, 5);
        wordBanks[q.uid] = shuffle([...corr, ...others]);
      }
    });

    state.exam = {
      title, subtitle, mode,
      totalSec: durationSec, remainingSec: durationSec, paused: false,
      // Timer runs off a wall-clock deadline so closing the tab does not stop it (like the real exam).
      deadline: Date.now() + durationSec * 1000,
      questions, index: 0,
      answers: {}, flagged: {}, checked: {},
      matchShuffles, wordBanks, simOpts: {},
    };
    enterCompass();
  }

  function enterCompass() {
    const { title, subtitle, mode } = state.exam;
    $("cc-title").textContent = title;
    $("cc-sub").textContent = subtitle;
    const tag = $("cc-mode-tag");
    tag.textContent = mode === "training" ? "TRAINING" : "EXAM";
    tag.classList.toggle("training", mode === "training");
    $("cc-pause-btn").classList.toggle("hidden", mode !== "training");
    $("cc-pause-btn").textContent = state.exam.paused ? "Resume" : "Pause";
    $("cc-bridge-btn").classList.toggle("hidden", mode === "exam");

    startTimer();
    setView("exam");
    renderCompassQuestion();
  }

  // ==================== ACTIVE EXAM PERSISTENCE ====================
  function saveExam() {
    const ex = state.exam; if (!ex) return;
    const { questions, ...rest } = ex;
    try { localStorage.setItem(EXAM_KEY, JSON.stringify({ ...rest, uids: questions.map(q => q.uid) })); } catch { /* storage full: exam still runs in memory */ }
  }
  function clearExam() { localStorage.removeItem(EXAM_KEY); }

  function restoreExam() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(EXAM_KEY) || "null"); } catch { saved = null; }
    if (!saved || !Array.isArray(saved.uids)) return clearExam();
    const { uids, ...rest } = saved;
    const questions = uids.map(uid => Q_BY_UID[uid]).filter(Boolean);
    if (!questions.length) return clearExam();
    state.exam = { simOpts: {}, ...rest, questions, index: Math.min(rest.index || 0, questions.length - 1) };
    syncRemaining();
    if (state.exam.remainingSec === 0) {
      enterCompass();
      finishCompassExam(true);
      return;
    }
    const left = `${Math.floor(state.exam.remainingSec / 60)} min`;
    if (confirm(`You have an unfinished exam: "${state.exam.title}" (${left} left). Resume?\n\nAda ujian yang belum selesai. Lanjutkan?`)) {
      enterCompass();
    } else {
      state.exam = null;
      clearExam();
    }
  }

  function syncRemaining() {
    const ex = state.exam;
    if (!ex || ex.paused) return;
    ex.remainingSec = Math.max(0, Math.ceil((ex.deadline - Date.now()) / 1000));
  }

  function startTimer() {
    clearInterval(state.timerHandle);
    syncRemaining();
    paintTimer();
    state.timerHandle = setInterval(() => {
      if (!state.exam || state.exam.paused) return;
      syncRemaining();
      paintTimer();
      if (state.exam.remainingSec === 0) {
        clearInterval(state.timerHandle);
        finishCompassExam(true);
      }
    }, 1000);
  }

  function paintTimer() {
    if (!state.exam) return;
    const s = state.exam.remainingSec;
    $("cc-timer-text").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    $("cc-timer").classList.toggle("warn", s <= 600 && s > 300);
    $("cc-timer").classList.toggle("danger", s <= 300);
  }

  function renderCompassQuestion() {
    const ex = state.exam; if (!ex) return;
    const q = ex.questions[ex.index];
    const ans = ex.answers[q.uid];
    const checked = ex.mode === "training" && !!ex.checked[q.uid];
    const isTraining = ex.mode === "training";
    const opts = q.kind === "sim" ? simOptsFor(ex.simOpts, q) : (ex.matchShuffles[q.uid] || []);

    let trainBlock = "";
    if (isTraining) {
      trainBlock = `
        <div class="problem-actions">
          <button class="edx-btn edx-btn-primary edx-btn-sm" id="cc-check-now">Check Answer</button>
          <button class="edx-link-btn" id="cc-inline-bridge">Bridging Reference (Domain ${q.domain} · Obj ${esc(q.objectiveCode)})</button>
        </div>
      `;
      if (checked) {
        const ev = evalQ(q, ans);
        trainBlock += `
          <div class="problem-feedback ${ev.status === "correct" ? "ok" : "bad"}">
            <strong>${ev.status === "correct" ? "Benar" : "Belum tepat"}</strong>
            ${q.kind === "fitb" ? `<div style="margin-top:4px">Jawaban tepat: ${Object.values(q.blanks).map(v => `<kbd>${esc(v)}</kbd>`).join(" · ")}</div>` : ""}
            ${q.helpIntro ? `<div style="margin-top:4px">${esc(q.helpIntro)}</div>` : ""}
          </div>
        `;
      }
    }

    // Exam mode shows only the question number: titles and objectives give answers away.
    $("cc-sheet").innerHTML = `
      <div class="cc-sheet-meta">
        <div><strong>Question ${ex.index + 1} of ${ex.questions.length}</strong>${isTraining ? ` &nbsp;|&nbsp; Domain ${q.domain} · Obj ${esc(q.objectiveCode)} &nbsp;|&nbsp; ${q.kind.toUpperCase()}` : ""}</div>
        ${isTraining ? `<div>${esc(q.sectionName)}</div>` : ""}
      </div>
      <div class="cc-sheet-body">
        ${isTraining ? `
          <h2 style="margin:0 0 6px;font-size:1.08rem">${esc(q.name)}</h2>
          ${q.objectiveName ? `<div class="muted" style="font-size:0.8rem;margin-bottom:14px">${esc(q.objectiveName)}</div>` : ""}
        ` : ""}
        ${renderQuestionBodyHtml(q, ans, checked, isTraining, opts, ex.wordBanks[q.uid] || [])}
        ${trainBlock}
      </div>
    `;

    const sheet = $("cc-sheet");
    sheet.querySelectorAll("[data-opt]").forEach(el => {
      el.onclick = () => {
        const idx = Number(el.dataset.opt);
        if (q.kind === "multi") {
          const cur = Array.isArray(ex.answers[q.uid]) ? [...ex.answers[q.uid]] : [];
          const p = cur.indexOf(idx); if (p >= 0) cur.splice(p, 1); else cur.push(idx);
          ex.answers[q.uid] = cur;
        } else ex.answers[q.uid] = idx;
        delete ex.checked[q.uid];
        renderCompassQuestion();
      };
    });
    sheet.querySelectorAll("[data-midx]").forEach(sel => {
      sel.onchange = () => {
        ex.answers[q.uid] = { ...(ex.answers[q.uid] || {}), [Number(sel.dataset.midx)]: sel.value };
        delete ex.checked[q.uid];
        renderCompassFooter();
      };
    });
    sheet.querySelectorAll("[data-fnum]").forEach(inp => {
      inp.oninput = () => {
        ex.answers[q.uid] = { ...(ex.answers[q.uid] || {}), [inp.dataset.fnum]: inp.value };
        delete ex.checked[q.uid];
        renderCompassFooter();
      };
    });
    sheet.querySelectorAll("[data-wb]").forEach(btn => {
      btn.onclick = () => {
        const k = Object.keys(q.blanks)[0] || "1";
        ex.answers[q.uid] = { ...(ex.answers[q.uid] || {}), [k]: btn.dataset.wb };
        delete ex.checked[q.uid];
        renderCompassQuestion();
      };
    });
    if (q.kind === "sim") bindSimEvents(sheet, q, ans, (v) => {
      ex.answers[q.uid] = v;
      delete ex.checked[q.uid];
      renderCompassQuestion();
      sheet.querySelector("[data-simval], [data-simtype]")?.focus();
    });
    const chk = $("cc-check-now");
    if (chk) chk.onclick = () => { ex.checked[q.uid] = true; renderCompassQuestion(); };
    const br = $("cc-inline-bridge");
    if (br) br.onclick = () => openBridgeModal(q.domain, q.objectiveCode);

    renderCompassFooter();
  }

  function renderCompassFooter() {
    const ex = state.exam; if (!ex) return;
    const q = ex.questions[ex.index];
    const flagged = !!ex.flagged[q.uid];
    $("cc-flag-chk").checked = flagged;
    $("cc-flag-wrap").classList.toggle("flagged", flagged);
    $("cc-prev-btn").disabled = ex.index === 0;
    $("cc-next-btn").disabled = ex.index === ex.questions.length - 1;

    $("cc-strip").innerHTML = ex.questions.map((item, i) => `
      <button class="cc-qnum ${isAnswered(item, ex.answers[item.uid]) ? "answered" : ""} ${i === ex.index ? "current" : ""} ${ex.flagged[item.uid] ? "flagged" : ""}" data-cjump="${i}">${i + 1}</button>
    `).join("");
    $("cc-strip").querySelectorAll("[data-cjump]").forEach(b => {
      b.onclick = () => { ex.index = Number(b.dataset.cjump); renderCompassQuestion(); };
    });
    saveExam(); // every exam mutation re-renders the footer, so this is the single save point
  }

  function openSummary() {
    const ex = state.exam; if (!ex) return;
    const ansCnt = ex.questions.filter(q => isAnswered(q, ex.answers[q.uid])).length;
    const flgCnt = ex.questions.filter(q => ex.flagged[q.uid]).length;
    $("summary-meta").textContent = `Answered: ${ansCnt}/${ex.questions.length} · Unanswered: ${ex.questions.length - ansCnt} · Marked for Review: ${flgCnt}`;
    $("summary-body").innerHTML = `
      <table class="edx-table">
        <thead><tr><th>#</th>${ex.mode === "training" ? "<th>Task</th><th>Objective</th>" : ""}<th>Status</th><th></th></tr></thead>
        <tbody>
          ${ex.questions.map((q, i) => `
            <tr>
              <td><strong>Question ${i + 1}</strong></td>
              ${ex.mode === "training" ? `<td>${esc(q.name)}</td><td>D${q.domain} · ${esc(q.objectiveCode)}</td>` : ""}
              <td>${isAnswered(q, ex.answers[q.uid]) ? '<span class="tag-flat graded">Answered</span>' : '<span class="tag-flat">Unanswered</span>'} ${ex.flagged[q.uid] ? '<span class="tag-flat" style="background:var(--warn-bg);color:var(--warn)">Review</span>' : ""}</td>
              <td><button class="edx-btn edx-btn-outline edx-btn-sm" data-sjump="${i}">Open</button></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
    $("summary-body").querySelectorAll("[data-sjump]").forEach(b => {
      b.onclick = () => { closeModal("modal-summary"); ex.index = Number(b.dataset.sjump); renderCompassQuestion(); };
    });
    openModal("modal-summary");
  }

  function finishCompassExam(timeUp = false) {
    const ex = state.exam; if (!ex) return;
    if (!timeUp) {
      const un = ex.questions.filter(q => !isAnswered(q, ex.answers[q.uid])).length;
      if (un > 0 && !confirm(`${un} question(s) unanswered. Finish the exam and show the Score Report?`)) return;
    }
    clearInterval(state.timerHandle);
    syncRemaining();
    clearExam();
    closeModal("modal-summary");

    let scoreSum = 0, okCnt = 0, badCnt = 0, unCnt = 0;
    const byDom = {};
    const prog = loadProg();
    const masteredQ = { ...(prog.masteredQ || {}) };

    const items = ex.questions.map((q, i) => {
      const ans = ex.answers[q.uid];
      const ev = evalQ(q, ans);
      scoreSum += ev.score;
      if (ev.status === "correct") { okCnt++; masteredQ[q.uid] = true; }
      else if (ev.status === "unanswered") unCnt++;
      else badCnt++;
      const d = (byDom[q.domain] ||= { domain: q.domain, total: 0, score: 0 });
      d.total += 1; d.score += ev.score;
      return { idx: i + 1, q, ans, ev };
    });

    const scaled = ex.questions.length ? Math.round((scoreSum / ex.questions.length) * 1000) : 0;
    const elapsed = ex.totalSec - ex.remainingSec;
    const durStr = `${Math.floor(elapsed / 60)}m ${String(elapsed % 60).padStart(2, "0")}s`;

    const hist = [...(prog.examHistory || []), {
      date: new Date().toLocaleString("id-ID"),
      title: ex.title,
      score: scaled,
      duration: durStr,
    }].slice(-25);

    saveProg({ bestScore: Math.max(prog.bestScore || 0, scaled), masteredQ, examHistory: hist });

    state.lastReport = {
      title: ex.title, scaled, passed: scaled >= 700,
      okCnt, badCnt, unCnt, total: ex.questions.length, durStr,
      byDom: Object.values(byDom).sort((a, b) => a.domain - b.domain),
      items,
    };
    state.reportFilter = "all";
    setView("report");
    renderReport();
  }

  function fmtAns(q, ans) {
    if (q.kind === "mcq" || q.kind === "tf") {
      return [typeof ans === "number" ? `${chr(65 + ans)}. ${q.options[ans]}` : "(Tidak dijawab)", q.correctIndices.map(i => `${chr(65 + i)}. ${q.options[i]}`).join("; ")];
    }
    if (q.kind === "multi") {
      return [Array.isArray(ans) && ans.length ? ans.map(i => `${chr(65 + i)}. ${q.options[i]}`).join(" | ") : "(Tidak dijawab)", q.correctIndices.map(i => `${chr(65 + i)}. ${q.options[i]}`).join(" | ")];
    }
    if (q.kind === "match") {
      const m = ans || {};
      return [q.pairs.map((p, i) => `${i + 1}: ${m[i] || "—"}`).join(" · "), q.pairs.map((p, i) => `${i + 1}: ${p.right}`).join(" · ")];
    }
    if (q.kind === "fitb") {
      const m = ans || {};
      return [Object.keys(q.blanks).map(k => m[k] || "—").join(" · "), Object.values(q.blanks).join(" · ")];
    }
    return [Array.isArray(ans) && ans.length ? ans.join(" → ") : "(Tidak dijawab)", q.helpSteps.join(" → ")];
  }

  function renderReport() {
    const r = state.lastReport; if (!r) return;
    const filtered = r.items.filter(it => {
      if (state.reportFilter === "wrong") return it.ev.status !== "correct";
      if (state.reportFilter === "correct") return it.ev.status === "correct";
      if (state.reportFilter === "sim") return it.q.kind === "sim";
      return true;
    });

    $("report-content").innerHTML = `
      <div class="report-sheet">
        <div class="report-top">
          <div>
            <div class="eyebrow">Certiport Official-Style Score Report</div>
            <h1 class="page-h1" style="margin-top:4px">${esc(r.title)}</h1>
            <div class="muted">Durasi: ${r.durStr} · Benar: ${r.okCnt} · Salah: ${r.badCnt} · Kosong: ${r.unCnt}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="edx-btn edx-btn-outline edx-btn-sm" id="rep-outline">Kembali ke Course</button>
            <button class="edx-btn edx-btn-primary edx-btn-sm" id="rep-retake">Ulangi Full Mock</button>
          </div>
        </div>
        <div class="report-grid">
          <div class="score-box ${r.passed ? "pass" : "fail"}">
            <div class="eyebrow">Estimated Score (Estimasi)</div>
            <div class="score-num">${r.scaled}</div>
            <div class="muted">Passing Score: 700 / 1000</div>
            <div class="muted" style="font-size:0.75rem;margin-top:4px">Estimasi linear (% benar × 1000). Bukan skor resmi Certiport.</div>
            <div class="score-verdict">${r.passed ? "PASS" : "DID NOT PASS"}</div>
          </div>
          <div>
            <div class="eyebrow" style="margin-bottom:8px">Section Score Breakdown</div>
            ${r.byDom.map(d => {
              const dom = DOM_BY_NUM[d.domain];
              const pct = d.total ? Math.round((d.score / d.total) * 100) : 0;
              return `
                <div class="dom-score-row">
                  <div><strong>D${d.domain}:</strong> ${esc(dom.shortTitle)}</div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${pct >= 70 ? "var(--ok)" : "var(--err)"}"></div></div>
                  <div style="text-align:right;font-weight:700">${pct}%</div>
                  <button class="edx-btn edx-btn-outline edx-btn-sm" data-rep-unit="d${d.domain}_bridge_decoder">Bridging D${d.domain}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="edx-btn edx-btn-sm ${state.reportFilter === "all" ? "edx-btn-brand" : "edx-btn-outline"}" data-rf="all">Semua (${r.items.length})</button>
          <button class="edx-btn edx-btn-sm ${state.reportFilter === "wrong" ? "edx-btn-brand" : "edx-btn-outline"}" data-rf="wrong">Salah / Kosong (${r.badCnt + r.unCnt})</button>
          <button class="edx-btn edx-btn-sm ${state.reportFilter === "correct" ? "edx-btn-brand" : "edx-btn-outline"}" data-rf="correct">Benar (${r.okCnt})</button>
          <button class="edx-btn edx-btn-sm ${state.reportFilter === "sim" ? "edx-btn-brand" : "edx-btn-outline"}" data-rf="sim">Lab Praktik</button>
        </div>
      </div>

      ${filtered.map(({ idx, q, ans, ev }) => {
        const [uT, cT] = fmtAns(q, ans);
        return `
          <div class="review-item ${ev.status === "correct" ? "ok" : "bad"}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
              <div>
                <strong>#${idx} · ${esc(q.name)}</strong>
                <span class="tag-flat" style="margin-left:6px">D${q.domain} · Obj ${esc(q.objectiveCode)}</span>
              </div>
              <button class="edx-link-btn" data-rev-bridge="${q.domain}" data-rev-obj="${esc(q.objectiveCode)}">Buka Bridging Obj ${esc(q.objectiveCode)} →</button>
            </div>
            <div style="font-size:0.9rem;color:var(--ink-2)">${q.kind === "fitb" ? esc(q.sentence) : q.promptHtml}</div>
            <div class="review-ans-cols">
              <div class="review-ans-cell"><strong>Jawaban Anda:</strong><br>${esc(uT)}</div>
              <div class="review-ans-cell"><strong>Kunci Jawaban:</strong><br>${esc(cT)}</div>
            </div>
            ${(q.helpIntro || q.helpSteps.length) ? `
              <div class="lab-steps">
                <strong>Pembahasan / Langkah:</strong>
                ${q.helpIntro ? `<div style="margin-top:3px">${esc(q.helpIntro)}</div>` : ""}
                ${q.helpSteps.length ? `<ol>${q.helpSteps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
              </div>
            ` : ""}
          </div>
        `;
      }).join("")}
    `;

    $("rep-outline").onclick = () => setView("outline");
    $("rep-retake").onclick = startFullMockExam;
    document.querySelectorAll("[data-rf]").forEach(b => { b.onclick = () => { state.reportFilter = b.dataset.rf; renderReport(); }; });
    document.querySelectorAll("[data-rep-unit]").forEach(b => { b.onclick = () => openUnit(b.dataset.repUnit); });
    document.querySelectorAll("[data-rev-bridge]").forEach(b => { b.onclick = () => openBridgeModal(Number(b.dataset.revBridge), b.dataset.revObj); });
  }

  // ==================== BRIDGING MODAL & CLASSROOM SLIDE OVERLAY ====================
  function openBridgeModal(domNum, objCode = "") {
    const d = DOM_BY_NUM[domNum]; if (!d) return;
    const obj = d.objectives.find(o => o.code === objCode);
    $("bridge-eyebrow").textContent = `Module ${d.num} Bridging Reference${objCode ? " · Obj " + objCode : ""}`;
    $("bridge-title").textContent = `${d.name} (${d.indoTitle})`;
    $("bridge-open-courseware").onclick = () => {
      closeModal("modal-bridge");
      if (state.view === "exam" && state.exam && !confirm("Keluar dari simulasi ujian untuk membuka Courseware?")) return;
      clearInterval(state.timerHandle);
      openUnit(`d${domNum}_bridge_decoder`);
    };
    $("bridge-body").innerHTML = `
      ${obj ? `<div class="obj-row" style="border:1px solid var(--border);margin-bottom:16px"><div class="obj-badge">Obj ${esc(obj.code)}</div><div><div class="obj-en">${esc(obj.en)}</div><div class="obj-id">${esc(obj.id)}</div></div></div>` : ""}
      <h4 style="margin:0 0 8px">Compass Wording Decoder</h4>
      <table class="edx-table" style="margin-bottom:18px">
        <tbody>${d.decoder.map(r => `<tr><td class="cue-cell">${esc(r.cue)}</td><td>${r.meaning}</td></tr>`).join("")}</tbody>
      </table>
      <h4 style="margin:0 0 8px">Konsep Inti</h4>
      <div class="concept-stack">${d.concepts.map(c => `<div class="concept-block"><div class="concept-meta">${esc(c.tag)}</div><h3>${esc(c.title)}</h3><p>${c.body}</p></div>`).join("")}</div>
    `;
    openModal("modal-bridge");
  }

  function openPresentation(domNum, startIdx = 0) {
    state.presDomain = domNum;
    state.presIdx = startIdx;
    $("slide-overlay").classList.remove("hidden");
    renderPresentation();
  }
  function renderPresentation() {
    const d = DOM_BY_NUM[state.presDomain];
    const bp = BRIDGE_PAGES[state.presIdx];
    $("so-title").textContent = `Module ${d.num}: ${d.name} — ${bp.fullTitle}`;
    $("so-counter").textContent = `${state.presIdx + 1} / ${BRIDGE_PAGES.length}`;
    $("so-prev").disabled = state.presIdx === 0;
    $("so-next").disabled = state.presIdx === BRIDGE_PAGES.length - 1;
    $("so-stage").innerHTML = `<div class="so-canvas">${renderBridgeContent(d, bp.key, true)}</div>`;
  }

  function openModal(id) { $(id).classList.remove("hidden"); }
  function closeModal(id) { $(id).classList.add("hidden"); }

  // ==================== GLOBAL EVENTS ====================
  $("lms-home-trigger").onclick = () => setView("outline");
  document.querySelectorAll(".lms-tab").forEach(t => { t.onclick = () => setView(t.dataset.tab); });
  $("btn-header-resume").onclick = () => openUnit(loadProg().lastUnitId || UNITS[0].id);
  $("btn-header-compass").onclick = () => setView("compass-lobby");
  $("side-start-mock").onclick = startFullMockExam;
  $("side-start-theory").onclick = startTheoryDrill;
  $("side-start-lab").onclick = startLabDrill;

  $("btn-toggle-all").onclick = () => {
    const allOpen = DOMAINS.every(d => !!state.openModules[d.num]);
    DOMAINS.forEach(d => { state.openModules[d.num] = !allOpen; });
    renderOutline();
  };

  $("cw-back-outline").onclick = () => setView("outline");
  $("cw-collapse-sidebar").onclick = () => { state.cwSidebarCollapsed = true; renderCourseware(); };
  $("cw-expand-sidebar").onclick = () => { state.cwSidebarCollapsed = false; renderCourseware(); };

  const stepUnit = (delta) => {
    const idx = UNITS.findIndex(u => u.id === state.currentUnitId);
    const next = UNITS[idx + delta];
    if (next) openUnit(next.id);
  };
  $("cw-btn-prev").onclick = () => stepUnit(-1);
  $("cw-bottom-prev").onclick = () => stepUnit(-1);
  $("cw-btn-next").onclick = () => stepUnit(1);
  $("cw-bottom-next").onclick = () => stepUnit(1);

  $("cw-btn-present").onclick = () => {
    const u = UNIT_BY_ID[state.currentUnitId];
    if (u && u.kind === "bridge") openPresentation(u.domain, u.bridgeIdx);
  };
  $("cw-btn-print").onclick = () => {
    const u = UNIT_BY_ID[state.currentUnitId];
    if (!u) return;
    const d = DOM_BY_NUM[u.domain];
    $("print-container").innerHTML = BRIDGE_PAGES.map(bp => `<div class="print-unit">${renderBridgeContent(d, bp.key, true)}</div>`).join("");
    window.print();
  };

  $("so-prev").onclick = () => { if (state.presIdx > 0) { state.presIdx--; renderPresentation(); } };
  $("so-next").onclick = () => { if (state.presIdx < BRIDGE_PAGES.length - 1) { state.presIdx++; renderPresentation(); } };
  $("so-close").onclick = () => $("slide-overlay").classList.add("hidden");

  // Compass buttons
  $("cc-prev-btn").onclick = () => { if (state.exam && state.exam.index > 0) { state.exam.index--; renderCompassQuestion(); } };
  $("cc-next-btn").onclick = () => { if (state.exam && state.exam.index < state.exam.questions.length - 1) { state.exam.index++; renderCompassQuestion(); } };
  $("cc-flag-chk").onchange = (e) => {
    if (!state.exam) return;
    state.exam.flagged[state.exam.questions[state.exam.index].uid] = e.target.checked;
    renderCompassFooter();
  };
  $("cc-reset-btn").onclick = () => {
    if (!state.exam) return;
    const uid = state.exam.questions[state.exam.index].uid;
    delete state.exam.answers[uid]; delete state.exam.checked[uid];
    renderCompassQuestion();
  };
  $("cc-summary-btn").onclick = openSummary;
  $("cc-finish-btn").onclick = () => finishCompassExam(false);
  $("summary-finish-btn").onclick = () => finishCompassExam(false);
  $("cc-pause-btn").onclick = () => {
    const ex = state.exam;
    if (!ex || ex.mode !== "training") return;
    syncRemaining();
    ex.paused = !ex.paused;
    if (!ex.paused) ex.deadline = Date.now() + ex.remainingSec * 1000;
    $("cc-pause-btn").textContent = ex.paused ? "Resume" : "Pause";
    saveExam();
  };
  $("cc-bridge-btn").onclick = () => {
    if (!state.exam || state.exam.mode === "exam") return;
    const q = state.exam.questions[state.exam.index];
    openBridgeModal(q.domain, q.objectiveCode);
  };
  $("cc-exit-btn").onclick = () => {
    if (confirm("Exit the exam? Your answers will be discarded.")) {
      clearInterval(state.timerHandle);
      state.exam = null;
      clearExam();
      setView("outline");
    }
  };

  window.addEventListener("beforeunload", (e) => {
    if (state.view === "exam" && state.exam) { e.preventDefault(); e.returnValue = ""; }
  });

  document.querySelectorAll("[data-close]").forEach(b => { b.onclick = () => closeModal(b.dataset.close); });
  document.querySelectorAll(".modal-mask").forEach(m => { m.onclick = (e) => { if (e.target === m) m.classList.add("hidden"); }; });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      $("slide-overlay").classList.add("hidden");
      document.querySelectorAll(".modal-mask:not(.hidden)").forEach(m => m.classList.add("hidden"));
    }
    if (!$("slide-overlay").classList.contains("hidden")) {
      if (e.key === "ArrowRight" && state.presIdx < BRIDGE_PAGES.length - 1) { state.presIdx++; renderPresentation(); }
      if (e.key === "ArrowLeft" && state.presIdx > 0) { state.presIdx--; renderPresentation(); }
    }
  });

  if (new URLSearchParams(location.search).has("review")) $("tab-review").classList.remove("hidden");
  renderOutline();
  restoreExam();
})();

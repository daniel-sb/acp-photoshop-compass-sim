(() => {
  const DATA = window.ACP_PS_DATA;
  const DOMAINS = DATA.domains;
  const SECTIONS = DATA.sections;
  const QUESTIONS = DATA.questions;
  const Q_BY_UID = Object.fromEntries(QUESTIONS.map(q => [q.uid, q]));
  const SEC_BY_ID = Object.fromEntries(SECTIONS.map(s => [s.id, s]));
  const DOM_BY_NUM = Object.fromEntries(DOMAINS.map(d => [d.num, d]));

  const STORAGE_KEY = "acp_ps_compass_progress_v1";

  const state = {
    view: "hub",
    slideDomain: 1,
    slideIndex: 0,
    exam: null,
    timerHandle: null,
    reviewFilter: "all",
    lastReport: null,
  };

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }
  function saveProgress(patch) {
    const cur = loadProgress();
    const next = { ...cur, ...patch };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normText(s) {
    return String(s || "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[.,;:!?]+$/g, "");
  }

  // ==================== VIEW SWITCHER ====================
  function setView(name) {
    state.view = name;
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    $(`view-${name}`).classList.add("active");
    $("app-topbar").classList.toggle("hidden", name === "exam");
    document.querySelectorAll(".nav-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.nav === name);
    });
    if (name === "hub") renderHub();
    if (name === "slides") renderSlides();
    window.scrollTo(0, 0);
  }

  // ==================== HUB VIEW ====================
  function renderHub() {
    const prog = loadProgress();
    const examsTaken = prog.examsTaken || 0;
    const bestScore = prog.bestScore != null ? `${prog.bestScore} / 1000` : "Belum ada";
    const mastered = Object.keys(prog.masteredQ || {}).length;
    const slidesViewed = Object.keys(prog.slidesViewed || {}).length;

    $("hub-stats").innerHTML = `
      <div class="stat-card">
        <div class="stat-val ${prog.bestScore >= 700 ? "pass" : ""}">${bestScore}</div>
        <div class="stat-lbl">Skor Mock Tertinggi (Pass ≥ 700)</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">${mastered} / ${QUESTIONS.length}</div>
        <div class="stat-lbl">Soal Dijawab Benar (Unik)</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">${slidesViewed} / ${DOMAINS.length}</div>
        <div class="stat-lbl">Domain Slide Bridging Dibuka</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">${examsTaken}</div>
        <div class="stat-lbl">Sesi Simulasi Diselesaikan</div>
      </div>
    `;

    $("domain-grid").innerHTML = DOMAINS.map(d => {
      const tc = d.typeCounts;
      const domQ = QUESTIONS.filter(q => q.domain === d.num);
      const domMastered = domQ.filter(q => (prog.masteredQ || {})[q.uid]).length;
      const pct = domQ.length ? Math.round((domMastered / domQ.length) * 100) : 0;
      return `
        <div class="dom-card">
          <div class="dom-top">
            <span class="dom-num">DOMAIN ${d.num}</span>
            <span class="dom-weight">${esc(d.weight)}</span>
          </div>
          <h3 class="dom-title">${esc(d.shortTitle)}</h3>
          <div class="dom-indo">${esc(d.indoTitle)}</div>
          <p class="dom-summary">${esc(d.summary)}</p>
          <div class="dom-pills">
            <span class="tiny-pill">${d.objectives.length} Objectives</span>
            <span class="tiny-pill">${d.questionCount} Soal</span>
            <span class="tiny-pill">Lab: ${tc.sim}</span>
            <span class="tiny-pill">Teori: ${tc.mcq + tc.tf + tc.match + tc.fitb}</span>
            <span class="tiny-pill">Progres: ${pct}%</span>
          </div>
          <div class="dom-actions">
            <button class="btn btn-primary btn-sm" data-open-slide="${d.num}">📑 Slide Bridging</button>
            <button class="btn btn-secondary btn-sm" data-dom-exam="${d.num}">▶ Mini-Exam</button>
            <button class="btn btn-outline btn-sm btn-full" data-dom-sections="${d.num}">📂 Pilih Section (${d.sectionIds.length} Section GMetrix)</button>
          </div>
        </div>
      `;
    }).join("");

    document.querySelectorAll("[data-open-slide]").forEach(btn => {
      btn.onclick = () => openSlides(Number(btn.dataset.openSlide), 0);
    });
    document.querySelectorAll("[data-dom-exam]").forEach(btn => {
      btn.onclick = () => startDomainMiniExam(Number(btn.dataset.domExam));
    });
    document.querySelectorAll("[data-dom-sections]").forEach(btn => {
      btn.onclick = () => openSectionPicker(Number(btn.dataset.domSections));
    });
  }

  // ==================== SLIDE BRIDGING STUDIO ====================
  const SLIDE_NAMES = [
    "1. Peta Objective",
    "2. Konsep Inti",
    "3. UI & Shortcut",
    "4. Wording Decoder",
    "5. Pitfalls",
    "6. Latihan Section",
  ];

  function openSlides(domNum, slideIdx = 0) {
    state.slideDomain = domNum;
    state.slideIndex = slideIdx;
    const prog = loadProgress();
    const sv = { ...(prog.slidesViewed || {}), [domNum]: true };
    saveProgress({ slidesViewed: sv });
    setView("slides");
  }

  function buildSlideHtml(d, idx) {
    const secs = d.sectionIds.map(id => SEC_BY_ID[id]);
    if (idx === 0) {
      return `
        <div class="slide-header">
          <div>
            <div class="slide-kicker">Domain ${d.num} · Bridging Slide 1 / 6</div>
            <h2 class="slide-h2">${esc(d.name)}</h2>
          </div>
          <span class="slide-tag">${esc(d.weight)}</span>
        </div>
        <div class="slide-body">
          <p class="muted" style="margin:0;font-size:0.95rem;color:#243B53">${esc(d.summary)}</p>
          <div class="obj-list">
            ${d.objectives.map(o => `
              <div class="obj-item">
                <div class="obj-code">Obj ${esc(o.code)}</div>
                <div>
                  <div class="obj-en">${esc(o.en)}</div>
                  <div class="obj-id">${esc(o.id)}</div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }
    if (idx === 1) {
      return `
        <div class="slide-header">
          <div>
            <div class="slide-kicker">Domain ${d.num} · Bridging Slide 2 / 6</div>
            <h2 class="slide-h2">Konsep Inti &amp; Mental Model — ${esc(d.shortTitle)}</h2>
          </div>
          <span class="slide-tag">Pahami Sebelum Klik</span>
        </div>
        <div class="slide-body">
          <div class="concept-grid">
            ${d.concepts.map(c => `
              <div class="concept-card">
                <div class="concept-tag">${esc(c.tag)}</div>
                <h4>${esc(c.title)}</h4>
                <p>${c.body}</p>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }
    if (idx === 2) {
      return `
        <div class="slide-header">
          <div>
            <div class="slide-kicker">Domain ${d.num} · Bridging Slide 3 / 6</div>
            <h2 class="slide-h2">Peta Menu UI &amp; Shortcut Wajib Hafal</h2>
          </div>
          <span class="slide-tag">Photoshop 2025–2026</span>
        </div>
        <div class="slide-body">
          <table class="clean-table">
            <thead>
              <tr><th>Fitur / Aksi</th><th>Lokasi Menu / Panel Photoshop</th><th>Windows</th><th>macOS</th></tr>
            </thead>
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
        </div>
      `;
    }
    if (idx === 3) {
      return `
        <div class="slide-header">
          <div>
            <div class="slide-kicker">Domain ${d.num} · Bridging Slide 4 / 6</div>
            <h2 class="slide-h2">Compass Wording Decoder — Bahasa Soal → Aksi Nyata</h2>
          </div>
          <span class="slide-tag">Kunci Anti Bingung</span>
        </div>
        <div class="slide-body">
          <table class="clean-table">
            <thead>
              <tr><th>Kalau Redaksi Soal Compass / GMetrix Menyebut...</th><th class="decoder-arrow"></th><th>Artinya di Photoshop Lakukan Ini</th></tr>
            </thead>
            <tbody>
              ${d.decoder.map(r => `
                <tr>
                  <td class="decoder-cue">${esc(r.cue)}</td>
                  <td class="decoder-arrow">→</td>
                  <td>${r.meaning}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }
    if (idx === 4) {
      return `
        <div class="slide-header">
          <div>
            <div class="slide-kicker">Domain ${d.num} · Bridging Slide 5 / 6</div>
            <h2 class="slide-h2">Common Pitfalls — Jebakan Pembuat Skor 0 di Compass</h2>
          </div>
          <span class="slide-tag">Wajib Hindari</span>
        </div>
        <div class="slide-body">
          <div class="pitfall-grid">
            ${d.pitfalls.map(p => `
              <div class="pitfall-card">
                <div class="pit-dont"><span class="pit-lbl">✕ JANGAN LAKUKAN</span>${p.dont}</div>
                <div class="pit-do"><span class="pit-lbl">✓ CARA BENAR DI COMPASS</span>${p.do}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }
    return `
      <div class="slide-header">
        <div>
          <div class="slide-kicker">Domain ${d.num} · Bridging Slide 6 / 6</div>
          <h2 class="slide-h2">Transisi ke Latihan &amp; Simulasi Section — Domain ${d.num}</h2>
        </div>
        <span class="slide-tag">${d.questionCount} Soal Tersedia</span>
      </div>
      <div class="slide-body">
        <div class="sec-launch-grid">
          ${secs.map(s => `
            <div class="sec-launch-item">
              <div>
                <div class="sec-launch-name">${esc(s.name)} <span class="tiny-pill">${s.questionCount} soal</span></div>
                <div class="sec-launch-lesson">${esc(s.lessonName || "Evaluasi Domain")}</div>
              </div>
              <button class="btn btn-primary btn-sm" data-launch-sec="${s.id}">Latihan ▶</button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderSlides() {
    const d = DOM_BY_NUM[state.slideDomain];
    $("slide-domain-tabs").innerHTML = DOMAINS.map(dom => `
      <button class="dom-tab ${dom.num === d.num ? "active" : ""}" data-sdom="${dom.num}">D${dom.num}: ${esc(dom.shortTitle)}</button>
    `).join("");
    document.querySelectorAll("[data-sdom]").forEach(b => {
      b.onclick = () => openSlides(Number(b.dataset.sdom), 0);
    });

    $("slide-stage").innerHTML = buildSlideHtml(d, state.slideIndex);
    document.querySelectorAll("[data-launch-sec]").forEach(b => {
      b.onclick = () => startSectionExam(b.dataset.launchSec, "training");
    });

    $("slide-pills").innerHTML = SLIDE_NAMES.map((nm, i) => `
      <button class="slide-pill ${i === state.slideIndex ? "active" : ""}" data-sidx="${i}">${nm}</button>
    `).join("");
    document.querySelectorAll("[data-sidx]").forEach(b => {
      b.onclick = () => { state.slideIndex = Number(b.dataset.sidx); renderSlides(); };
    });

    $("slide-counter").textContent = `Domain ${d.num} · Slide ${state.slideIndex + 1} / 6`;
    $("slide-prev").disabled = state.slideIndex === 0;
    $("slide-next").disabled = state.slideIndex === 5;
    $("btn-slide-launch-exam").onclick = () => startDomainMiniExam(d.num);
  }

  // ==================== SECTION PICKER MODAL ====================
  function openSectionPicker(domNum) {
    const d = DOM_BY_NUM[domNum];
    $("modal-sec-title").textContent = `${d.name}`;
    $("modal-sec-sub").textContent = `${d.indoTitle} · ${d.sectionIds.length} Section · ${d.questionCount} Soal`;
    const secs = d.sectionIds.map(id => SEC_BY_ID[id]);
    $("modal-sec-list").innerHTML = secs.map(s => `
      <div class="sec-modal-row">
        <div>
          <div style="font-weight:700">${esc(s.name)} <span class="tiny-pill">${s.questionCount} soal</span></div>
          <div class="muted" style="font-size:0.8rem">${esc(s.lessonName || "Pre / FITB / Post Assessment")}</div>
        </div>
        <button class="btn btn-primary btn-sm" data-pick-sec="${s.id}">Mulai ▶</button>
      </div>
    `).join("");
    document.querySelectorAll("[data-pick-sec]").forEach(b => {
      b.onclick = () => {
        const mode = document.querySelector('input[name="sec-mode"]:checked')?.value || "training";
        closeModal("modal-sections");
        startSectionExam(b.dataset.pickSec, mode);
      };
    });
    openModal("modal-sections");
  }

  // ==================== EXAM LAUNCHERS ====================
  function startFullMockExam() {
    // Certiport ACP Photoshop proportional distribution: 35 questions across 6 domains
    const quotas = { 1: 6, 2: 7, 3: 6, 4: 6, 5: 7, 6: 3 };
    const picked = [];
    for (const [domStr, count] of Object.entries(quotas)) {
      const dom = Number(domStr);
      const pool = shuffle(QUESTIONS.filter(q => q.domain === dom));
      // Mix theory (~60%) and simulation (~40%) like real Compass!
      const theory = pool.filter(q => q.kind !== "sim");
      const sim = pool.filter(q => q.kind === "sim");
      const wantSim = Math.min(sim.length, Math.round(count * 0.4));
      const wantTheory = Math.min(theory.length, count - wantSim);
      picked.push(...theory.slice(0, wantTheory), ...sim.slice(0, wantSim));
    }
    launchExam({
      title: "Certiport Compass Full Mock Exam — Adobe Photoshop 2025–2026",
      subtitle: "35 Soal Proporsional (Domain 1–6) · Batas Lulus 700/1000",
      mode: "exam",
      durationSec: 50 * 60,
      questions: shuffle(picked),
    });
  }

  function startTheoryDrill() {
    const pool = shuffle(QUESTIONS.filter(q => q.kind !== "sim")).slice(0, 30);
    launchExam({
      title: "Drill Teori, Matching & Fill-in-the-Blank (Training Mode)",
      subtitle: "30 Soal Acak Selected Response · Cek Jawaban Instan & Bridging Hint Aktif",
      mode: "training",
      durationSec: 35 * 60,
      questions: pool,
    });
  }

  function startLabDrill() {
    const pool = shuffle(QUESTIONS.filter(q => q.kind === "sim")).slice(0, 20);
    launchExam({
      title: "Simulasi Tugas Praktik Photoshop (Live-in-the-App)",
      subtitle: "20 Tugas Lab GMetrix · Step-by-Step Reveal & Bridging Hint Aktif",
      mode: "training",
      durationSec: 40 * 60,
      questions: pool,
    });
  }

  function startDomainMiniExam(domNum) {
    const d = DOM_BY_NUM[domNum];
    const pool = shuffle(QUESTIONS.filter(q => q.domain === domNum)).slice(0, Math.min(18, d.questionCount));
    launchExam({
      title: `Mini-Exam Compass — ${d.name}`,
      subtitle: `${pool.length} Soal Acak Domain ${domNum} · Mode Compass`,
      mode: "exam",
      durationSec: Math.max(15, Math.round(pool.length * 1.4)) * 60,
      questions: pool,
    });
  }

  function startSectionExam(secId, mode = "training") {
    const sec = SEC_BY_ID[secId];
    const qs = sec.questionUids.map(uid => Q_BY_UID[uid]);
    launchExam({
      title: `${sec.name}${sec.lessonName ? " — " + sec.lessonName : ""}`,
      subtitle: `Domain ${sec.domain} · ${qs.length} Soal · ${mode === "training" ? "Training Mode" : "Strict Compass Mode"}`,
      mode,
      durationSec: Math.max(10, Math.round(qs.length * 1.6)) * 60,
      questions: qs,
    });
  }

  function launchExam({ title, subtitle, mode, durationSec, questions }) {
    clearInterval(state.timerHandle);
    // Prepare per-question shuffled matching options & FITB word banks
    const matchShuffles = {};
    const fitbWordBanks = {};
    const fitbByDom = {};
    for (const q of QUESTIONS) {
      if (q.kind === "fitb") {
        (fitbByDom[q.domain] ||= []).push(...Object.values(q.blanks));
      }
    }
    for (const q of questions) {
      if (q.kind === "match") {
        matchShuffles[q.uid] = shuffle(q.pairs.map(p => p.right));
      }
      if (q.kind === "fitb") {
        const correctVals = Object.values(q.blanks);
        const others = shuffle([...new Set(fitbByDom[q.domain] || [])].filter(w => !correctVals.includes(w))).slice(0, 5);
        fitbWordBanks[q.uid] = shuffle([...correctVals, ...others]);
      }
    }

    state.exam = {
      title,
      subtitle,
      mode, // 'exam' | 'training'
      totalSec: durationSec,
      remainingSec: durationSec,
      paused: false,
      questions,
      index: 0,
      answers: {},       // uid -> value
      flagged: {},       // uid -> bool
      checked: {},       // uid -> bool (training mode instant check)
      revealedSteps: {}, // uid -> number of revealed steps (training mode sim)
      matchShuffles,
      fitbWordBanks,
      startedAt: Date.now(),
    };

    $("compass-exam-title").textContent = title;
    $("compass-exam-sub").textContent = subtitle;
    const badge = $("compass-mode-badge");
    badge.textContent = mode === "training" ? "TRAINING MODE" : "COMPASS EXAM MODE";
    badge.classList.toggle("training", mode === "training");
    $("btn-pause-timer").classList.toggle("hidden", mode !== "training");
    $("btn-compass-bridge").disabled = mode === "exam";
    $("btn-compass-bridge").title = mode === "exam"
      ? "Bridging Hint terkunci saat Compass Exam Mode (tersedia di Review Hasil)"
      : "Buka Slide Bridging & Wording Decoder untuk Domain ini";

    startTimer();
    setView("exam");
    renderExamQuestion();
  }

  function startTimer() {
    clearInterval(state.timerHandle);
    updateTimerDisplay();
    state.timerHandle = setInterval(() => {
      if (!state.exam || state.exam.paused) return;
      state.exam.remainingSec = Math.max(0, state.exam.remainingSec - 1);
      updateTimerDisplay();
      if (state.exam.remainingSec === 0) {
        clearInterval(state.timerHandle);
        finishExam(true);
      }
    }, 1000);
  }

  function updateTimerDisplay() {
    if (!state.exam) return;
    const s = state.exam.remainingSec;
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    $("timer-display").textContent = `${mm}:${ss}`;
    const box = $("compass-timer");
    box.classList.toggle("warn", s <= 600 && s > 300);
    box.classList.toggle("danger", s <= 300);
  }

  // ==================== GRADING LOGIC ====================
  function isQuestionAnswered(q, ans) {
    if (ans == null) return false;
    if (q.kind === "mcq" || q.kind === "tf") return typeof ans === "number";
    if (q.kind === "multi") return Array.isArray(ans) && ans.length > 0;
    if (q.kind === "match") return typeof ans === "object" && Object.values(ans).some(v => v && v.length > 0);
    if (q.kind === "fitb") return typeof ans === "object" && Object.values(ans).some(v => String(v || "").trim().length > 0);
    if (q.kind === "sim") return ans === "done" || ans === "need_review";
    return false;
  }

  function evaluateQuestion(q, ans) {
    if (!isQuestionAnswered(q, ans)) return { status: "unanswered", score: 0 };
    if (q.kind === "mcq" || q.kind === "tf") {
      const ok = q.correctIndices.includes(ans);
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    if (q.kind === "multi") {
      const aSet = [...new Set(ans)].sort().join(",");
      const cSet = [...new Set(q.correctIndices)].sort().join(",");
      const ok = aSet === cSet;
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    if (q.kind === "match") {
      let okCnt = 0;
      q.pairs.forEach((p, i) => {
        if (ans[i] === p.right) okCnt++;
      });
      const ok = okCnt === q.pairs.length;
      return { status: ok ? "correct" : "wrong", score: q.pairs.length ? okCnt / q.pairs.length : 0 };
    }
    if (q.kind === "fitb") {
      const keys = Object.keys(q.blanks);
      let okCnt = 0;
      keys.forEach(k => {
        if (normText(ans[k]) === normText(q.blanks[k])) okCnt++;
      });
      const ok = okCnt === keys.length;
      return { status: ok ? "correct" : "wrong", score: keys.length ? okCnt / keys.length : 0 };
    }
    if (q.kind === "sim") {
      const ok = ans === "done";
      return { status: ok ? "correct" : "wrong", score: ok ? 1 : 0 };
    }
    return { status: "wrong", score: 0 };
  }

  // ==================== RENDER COMPASS QUESTION ====================
  function renderExamQuestion() {
    const ex = state.exam;
    if (!ex) return;
    const q = ex.questions[ex.index];
    const ans = ex.answers[q.uid];
    const checked = ex.mode === "training" && !!ex.checked[q.uid];

    const typeLabels = {
      mcq: ["Multiple Choice", ""],
      multi: [`Multi-Select (Pilih ${q.correctIndices?.length || 2})`, ""],
      tf: ["True / False", ""],
      match: ["Matching (Pasangkan)", "match"],
      fitb: ["Fill in the Blank", "fitb"],
      sim: ["Live-in-the-App Simulation", "sim"],
    };
    const [tLbl, tCls] = typeLabels[q.kind] || ["Question", ""];

    let bodyHtml = "";

    if (q.kind === "mcq" || q.kind === "tf" || q.kind === "multi") {
      const isMulti = q.kind === "multi";
      bodyHtml = `
        <div class="q-prompt">${q.promptHtml}</div>
        <div class="options-list">
          ${q.options.map((opt, idx) => {
            const isSel = isMulti ? (Array.isArray(ans) && ans.includes(idx)) : ans === idx;
            let cls = isSel ? "selected" : "";
            if (checked) {
              if (q.correctIndices.includes(idx)) cls = "is-correct";
              else if (isSel) cls = "is-wrong";
            }
            return `
              <div class="opt-card ${cls}" data-opt-idx="${idx}">
                <div class="opt-letter">${chr(65 + idx)}</div>
                <div class="opt-text">${esc(opt)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (q.kind === "match") {
      const rightOpts = ex.matchShuffles[q.uid] || q.pairs.map(p => p.right);
      const curMap = ans || {};
      bodyHtml = `
        <div class="q-prompt">${q.promptHtml}</div>
        <div class="match-rows">
          ${q.pairs.map((p, i) => {
            const val = curMap[i] || "";
            let rowCls = "";
            if (checked) rowCls = val === p.right ? "is-correct" : "is-wrong";
            return `
              <div class="match-row ${rowCls}">
                <div class="match-left"><strong>${i + 1}.</strong> ${esc(p.left)}</div>
                <div>
                  <select class="match-select" data-match-idx="${i}">
                    <option value="">-- Pilih Pasangan --</option>
                    ${rightOpts.map(ro => `<option value="${esc(ro)}" ${val === ro ? "selected" : ""}>${esc(ro)}</option>`).join("")}
                  </select>
                  ${checked && val !== p.right ? `<div class="match-correct-hint">✓ Benar: ${esc(p.right)}</div>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (q.kind === "fitb") {
      const curMap = ans || {};
      const sentHtml = esc(q.sentence).replace(/\|(\d+)\|/g, (_, num) => {
        const val = curMap[num] || "";
        let cls = "";
        if (checked) cls = normText(val) === normText(q.blanks[num]) ? "is-correct" : "is-wrong";
        return `<input type="text" class="fitb-input ${cls}" data-fitb-num="${num}" value="${esc(val)}" placeholder="ketik istilah..." autocomplete="off" />`;
      });
      const wb = ex.fitbWordBanks[q.uid] || [];
      bodyHtml = `
        <div class="q-prompt">Lengkapi bagian kosong pada pernyataan berikut dengan istilah Adobe Photoshop yang tepat:</div>
        <div class="fitb-box">${sentHtml}</div>
        ${ex.mode === "training" ? `
          <div class="word-bank">
            <span class="muted" style="font-size:0.8rem"><strong>Bank Kata (Klik untuk isi):</strong></span>
            ${wb.map(w => `<button type="button" class="wb-chip" data-wb="${esc(w)}">${esc(w)}</button>`).join("")}
          </div>
        ` : ""}
      `;
    } else if (q.kind === "sim") {
      const revCnt = ex.revealedSteps[q.uid] || 0;
      const totalSteps = q.helpSteps.length;
      bodyHtml = `
        <div class="ps-mock-frame">
          <div class="ps-mock-menubar">
            <div class="ps-mock-menus">
              <strong style="color:#31A8FF">Ps</strong>
              <span>File</span><span>Edit</span><span>Image</span><span>Layer</span><span>Type</span><span>Select</span><span>Filter</span><span>View</span><span>Window</span><span>Help</span>
            </div>
            <span>Adobe Photoshop 2025–2026 · Compass Split-Task</span>
          </div>
          <div class="ps-mock-body">
            <div class="ps-mock-note">
              <strong>Mode Praktik Live-in-the-App:</strong> Lakukan instruksi tugas di bawah ini di aplikasi Photoshop Anda (atau latih alur kliknya di kepala), lalu tandai status pengerjaan tugas.
            </div>
            <span class="meta-chip" style="background:#334155;color:#E2E8F0">Domain ${q.domain} · Obj ${esc(q.objectiveCode)}</span>
          </div>
        </div>
        <div class="q-prompt" style="font-size:1.02rem;padding:14px 16px;background:#F8FAFC;border-left:4px solid #1473E6;border-radius:8px">${q.promptHtml}</div>
        <div class="sim-action-bar">
          <button class="sim-status-btn ${ans === "done" ? "active-done" : ""}" data-sim-set="done">✓ Saya Sudah Bisa / Selesaikan Tugas Ini</button>
          <button class="sim-status-btn ${ans === "need_review" ? "active-skip" : ""}" data-sim-set="need_review">⚠ Masih Ragu — Tandai untuk Review</button>
          ${ex.mode === "training" && totalSteps > 0 ? `
            <button class="btn btn-outline btn-sm" id="btn-reveal-step">
              ${revCnt < totalSteps ? `👁 Tampilkan Langkah ${revCnt + 1} / ${totalSteps}` : "✓ Semua Langkah Ditampilkan"}
            </button>
          ` : ""}
        </div>
        ${(ex.mode === "training" && (revCnt > 0 || checked)) ? `
          <div class="steps-reveal-box">
            <strong>Panduan Langkah Resmi GMetrix:</strong>
            ${q.helpIntro ? `<div class="muted" style="margin-top:4px">${esc(q.helpIntro)}</div>` : ""}
            <ol>
              ${q.helpSteps.slice(0, checked ? totalSteps : revCnt).map(st => `<li>${esc(st)}</li>`).join("")}
            </ol>
          </div>
        ` : ""}
      `;
    }

    // Instant check panel for Training Mode
    let trainingControls = "";
    if (ex.mode === "training") {
      trainingControls = `
        <div class="training-check-row">
          <button class="btn btn-primary btn-sm" id="btn-check-now">✓ Periksa Jawaban</button>
          <button class="btn btn-outline btn-sm" id="btn-inline-bridge">💡 Lihat Slide Bridging Domain ${q.domain}</button>
        </div>
      `;
      if (checked) {
        const ev = evaluateQuestion(q, ans);
        const ok = ev.status === "correct";
        let ansSummary = "";
        if (q.kind === "fitb") {
          ansSummary = `<div><strong>Jawaban Tepat:</strong> ${Object.values(q.blanks).map(v => `<kbd>${esc(v)}</kbd>`).join(" · ")}</div>`;
        }
        trainingControls += `
          <div class="feedback-box ${ok ? "ok" : "bad"}">
            <div class="feedback-head">
              <span>${ok ? "✓ Jawaban Benar!" : "✕ Belum Tepat — Pelajari Jembatan Materinya"}</span>
              <button class="btn btn-outline btn-sm" data-open-bridge-dom="${q.domain}" data-open-bridge-obj="${esc(q.objectiveCode)}">📑 Buka Bridging Obj ${esc(q.objectiveCode)}</button>
            </div>
            ${ansSummary}
            ${q.helpIntro ? `<div style="font-size:0.88rem;margin-top:4px"><strong>Penjelasan GMetrix:</strong> ${esc(q.helpIntro)}</div>` : ""}
            ${q.kind !== "sim" && q.helpSteps.length ? `<ol style="margin:6px 0 0 18px;font-size:0.86rem">${q.helpSteps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
          </div>
        `;
      }
    }

    $("compass-paper").innerHTML = `
      <div class="q-ribbon">
        <div class="q-ribbon-left">
          <span class="q-num-badge">Task ${ex.index + 1} of ${ex.questions.length}</span>
          <span class="q-type-pill ${tCls}">${tLbl}</span>
          <span class="q-obj-tag">Domain ${q.domain} · Obj ${esc(q.objectiveCode)}</span>
        </div>
        <div class="q-obj-tag">${esc(q.sectionName)}</div>
      </div>
      <div class="q-content-pad">
        <h3 class="q-heading">${esc(q.name)}</h3>
        ${q.objectiveName ? `<div class="muted" style="font-size:0.8rem;margin-bottom:12px"><strong>ACP Objective:</strong> ${esc(q.objectiveName)}</div>` : ""}
        ${bodyHtml}
        ${trainingControls}
      </div>
    `;

    // Bind question interactions
    document.querySelectorAll("[data-opt-idx]").forEach(el => {
      el.onclick = () => {
        const idx = Number(el.dataset.optIdx);
        if (q.kind === "multi") {
          const cur = Array.isArray(ex.answers[q.uid]) ? [...ex.answers[q.uid]] : [];
          const pos = cur.indexOf(idx);
          if (pos >= 0) cur.splice(pos, 1); else cur.push(idx);
          ex.answers[q.uid] = cur;
        } else {
          ex.answers[q.uid] = idx;
        }
        delete ex.checked[q.uid];
        renderExamQuestion();
      };
    });

    document.querySelectorAll("[data-match-idx]").forEach(sel => {
      sel.onchange = () => {
        const i = Number(sel.dataset.matchIdx);
        ex.answers[q.uid] = { ...(ex.answers[q.uid] || {}), [i]: sel.value };
        delete ex.checked[q.uid];
        renderBottomBar();
      };
    });

    document.querySelectorAll("[data-fitb-num]").forEach(inp => {
      inp.oninput = () => {
        const num = inp.dataset.fitbNum;
        ex.answers[q.uid] = { ...(ex.answers[q.uid] || {}), [num]: inp.value };
        delete ex.checked[q.uid];
        renderBottomBar();
      };
    });

    document.querySelectorAll("[data-wb]").forEach(chip => {
      chip.onclick = () => {
        const firstBlank = Object.keys(q.blanks)[0] || "1";
        ex.answers[q.uid] = { ...(ex.answers[q.uid] || {}), [firstBlank]: chip.dataset.wb };
        delete ex.checked[q.uid];
        renderExamQuestion();
      };
    });

    document.querySelectorAll("[data-sim-set]").forEach(b => {
      b.onclick = () => {
        ex.answers[q.uid] = b.dataset.simSet;
        renderExamQuestion();
      };
    });

    const revBtn = $("btn-reveal-step");
    if (revBtn) {
      revBtn.onclick = () => {
        ex.revealedSteps[q.uid] = Math.min(q.helpSteps.length, (ex.revealedSteps[q.uid] || 0) + 1);
        renderExamQuestion();
      };
    }

    const chkBtn = $("btn-check-now");
    if (chkBtn) {
      chkBtn.onclick = () => {
        ex.checked[q.uid] = true;
        renderExamQuestion();
      };
    }
    const inlineBr = $("btn-inline-bridge");
    if (inlineBr) inlineBr.onclick = () => openBridgeDrawer(q.domain, q.objectiveCode);

    document.querySelectorAll("[data-open-bridge-dom]").forEach(b => {
      b.onclick = () => openBridgeDrawer(Number(b.dataset.openBridgeDom), b.dataset.openBridgeObj);
    });

    renderBottomBar();
  }

  function chr(code) { return String.fromCharCode(code); }

  function renderBottomBar() {
    const ex = state.exam;
    if (!ex) return;
    const q = ex.questions[ex.index];
    const isFlag = !!ex.flagged[q.uid];
    const flagBtn = $("btn-mark-review");
    flagBtn.classList.toggle("flagged-on", isFlag);
    flagBtn.textContent = isFlag ? "⚑ Marked for Review" : "⚑ Mark for Review";

    $("btn-prev-q").disabled = ex.index === 0;
    $("btn-next-q").disabled = ex.index === ex.questions.length - 1;

    $("compass-qstrip").innerHTML = ex.questions.map((item, i) => {
      const ans = isQuestionAnswered(item, ex.answers[item.uid]);
      const flg = !!ex.flagged[item.uid];
      const cur = i === ex.index;
      return `<button class="q-pill ${ans ? "answered" : ""} ${cur ? "current" : ""} ${flg ? "flagged" : ""}" data-jump-q="${i}">${i + 1}</button>`;
    }).join("");
    document.querySelectorAll("[data-jump-q]").forEach(b => {
      b.onclick = () => { ex.index = Number(b.dataset.jumpQ); renderExamQuestion(); };
    });
  }

  // ==================== SUMMARY MODAL ====================
  function openSummaryModal() {
    const ex = state.exam;
    if (!ex) return;
    let ansCnt = 0, flagCnt = 0;
    ex.questions.forEach(q => {
      if (isQuestionAnswered(q, ex.answers[q.uid])) ansCnt++;
      if (ex.flagged[q.uid]) flagCnt++;
    });
    $("summary-counts").textContent = `Terjawab: ${ansCnt}/${ex.questions.length} · Belum dijawab: ${ex.questions.length - ansCnt} · Ditandai Review (⚑): ${flagCnt}`;
    $("summary-table-wrap").innerHTML = `
      <table class="clean-table">
        <thead><tr><th>#</th><th>Judul Soal</th><th>Domain / Obj</th><th>Status</th><th></th></tr></thead>
        <tbody>
          ${ex.questions.map((q, i) => {
            const ans = isQuestionAnswered(q, ex.answers[q.uid]);
            const flg = !!ex.flagged[q.uid];
            return `
              <tr>
                <td><strong>${i + 1}</strong></td>
                <td>${esc(q.name)}</td>
                <td>D${q.domain} · ${esc(q.objectiveCode)}</td>
                <td>
                  ${ans ? '<span class="tiny-pill" style="background:#DCFCE7;color:#166534">Terjawab</span>' : '<span class="tiny-pill" style="background:#FEE2E2;color:#991B1B">Belum</span>'}
                  ${flg ? '<span class="tiny-pill" style="background:#FEF3C7;color:#92400E">⚑ Review</span>' : ""}
                </td>
                <td><button class="btn btn-outline btn-sm" data-sum-jump="${i}">Buka</button></td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    `;
    document.querySelectorAll("[data-sum-jump]").forEach(b => {
      b.onclick = () => {
        closeModal("modal-summary");
        ex.index = Number(b.dataset.sumJump);
        renderExamQuestion();
      };
    });
    openModal("modal-summary");
  }

  // ==================== FINISH & CERTIPORT SCORE REPORT ====================
  function finishExam(autoTimeUp = false) {
    const ex = state.exam;
    if (!ex) return;
    if (!autoTimeUp) {
      const unanswered = ex.questions.filter(q => !isQuestionAnswered(q, ex.answers[q.uid])).length;
      if (unanswered > 0 && !confirm(`Masih ada ${unanswered} soal belum dijawab. Yakin ingin mengakhiri ujian dan melihat Score Report?`)) {
        return;
      }
    }
    clearInterval(state.timerHandle);
    closeModal("modal-summary");

    let scoreSum = 0;
    let correctCnt = 0, wrongCnt = 0, unansCnt = 0;
    const byDom = {};
    const prog = loadProgress();
    const masteredQ = { ...(prog.masteredQ || {}) };

    const items = ex.questions.map((q, idx) => {
      const ans = ex.answers[q.uid];
      const ev = evaluateQuestion(q, ans);
      scoreSum += ev.score;
      if (ev.status === "correct") {
        correctCnt++;
        masteredQ[q.uid] = true;
      } else if (ev.status === "unanswered") {
        unansCnt++;
      } else {
        wrongCnt++;
      }
      const d = (byDom[q.domain] ||= { domain: q.domain, total: 0, score: 0 });
      d.total += 1;
      d.score += ev.score;
      return { idx: idx + 1, q, ans, ev };
    });

    const scaledScore = ex.questions.length ? Math.round((scoreSum / ex.questions.length) * 1000) : 0;
    const passed = scaledScore >= 700;
    const elapsedSec = ex.totalSec - ex.remainingSec;

    saveProgress({
      examsTaken: (prog.examsTaken || 0) + 1,
      bestScore: Math.max(prog.bestScore || 0, scaledScore),
      masteredQ,
    });

    state.lastReport = {
      title: ex.title,
      mode: ex.mode,
      scaledScore,
      passed,
      correctCnt,
      wrongCnt,
      unansCnt,
      total: ex.questions.length,
      elapsedSec,
      byDom: Object.values(byDom).sort((a, b) => a.domain - b.domain),
      items,
    };
    state.reviewFilter = "all";
    setView("report");
    renderReport();
  }

  function formatUserAndCorrect(q, ans) {
    if (q.kind === "mcq" || q.kind === "tf") {
      const u = typeof ans === "number" ? `${chr(65 + ans)}. ${q.options[ans]}` : "(Tidak dijawab)";
      const c = q.correctIndices.map(i => `${chr(65 + i)}. ${q.options[i]}`).join("; ");
      return [u, c];
    }
    if (q.kind === "multi") {
      const u = Array.isArray(ans) && ans.length ? ans.map(i => `${chr(65 + i)}. ${q.options[i]}`).join(" | ") : "(Tidak dijawab)";
      const c = q.correctIndices.map(i => `${chr(65 + i)}. ${q.options[i]}`).join(" | ");
      return [u, c];
    }
    if (q.kind === "match") {
      const m = ans || {};
      const u = q.pairs.map((p, i) => `${i + 1}: ${m[i] || "—"}`).join(" · ");
      const c = q.pairs.map((p, i) => `${i + 1}: ${p.right}`).join(" · ");
      return [u, c];
    }
    if (q.kind === "fitb") {
      const m = ans || {};
      const u = Object.keys(q.blanks).map(k => m[k] || "—").join(" · ");
      const c = Object.values(q.blanks).join(" · ");
      return [u, c];
    }
    if (q.kind === "sim") {
      const u = ans === "done" ? "Ditandai Selesai" : (ans === "need_review" ? "Ditandai Perlu Review" : "Belum dikerjakan");
      const c = `${q.helpSteps.length} langkah resmi GMetrix (lihat panduan di bawah)`;
      return [u, c];
    }
    return ["—", "—"];
  }

  function renderReport() {
    const r = state.lastReport;
    if (!r) return;
    const mins = Math.floor(r.elapsedSec / 60);
    const secs = String(r.elapsedSec % 60).padStart(2, "0");

    const filtered = r.items.filter(it => {
      if (state.reviewFilter === "wrong") return it.ev.status !== "correct";
      if (state.reviewFilter === "correct") return it.ev.status === "correct";
      if (state.reviewFilter === "sim") return it.q.kind === "sim";
      return true;
    });

    $("report-container").innerHTML = `
      <div class="cert-card">
        <div class="cert-header">
          <div>
            <div class="slide-kicker">CERTIPORT-STYLE SCORE REPORT</div>
            <h2 style="margin:3px 0 0">${esc(r.title)}</h2>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" id="btn-rep-home">← Kembali ke Beranda</button>
            <button class="btn btn-primary btn-sm" id="btn-rep-retake">↻ Ulangi Mock Exam</button>
          </div>
        </div>
        <div class="score-hero-row">
          <div class="score-dial ${r.passed ? "pass" : "fail"}">
            <div class="score-big">${r.scaledScore}</div>
            <div class="score-max">dari 1000 (Passing: 700)</div>
            <div class="score-status">${r.passed ? "✓ PASS / LULUS" : "✕ PERLU BRIDGING LAGI"}</div>
            <div class="muted" style="margin-top:8px;font-size:0.78rem">
              Waktu: ${mins}m ${secs}d · Benar ${r.correctCnt} · Salah ${r.wrongCnt} · Kosong ${r.unansCnt}
            </div>
          </div>
          <div>
            <h3 style="margin:0 0 12px;color:var(--ps-navy)">Section Score Breakdown per Domain ACP</h3>
            <div class="dom-bars">
              ${r.byDom.map(d => {
                const dom = DOM_BY_NUM[d.domain];
                const pct = d.total ? Math.round((d.score / d.total) * 100) : 0;
                return `
                  <div class="dom-bar-row">
                    <div><strong>D${d.domain}:</strong> ${esc(dom.shortTitle)}</div>
                    <div class="bar-track"><div class="bar-fill ${pct >= 70 ? "ok" : "low"}" style="width:${pct}%"></div></div>
                    <div style="font-weight:800;text-align:right">${pct}%</div>
                    <button class="btn btn-outline btn-sm" data-rep-bridge="${d.domain}">📑 Slide D${d.domain}</button>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      </div>

      <div class="review-filters">
        <div style="display:flex;gap:7px;flex-wrap:wrap">
          <button class="btn btn-sm ${state.reviewFilter === "all" ? "btn-primary" : "btn-outline"}" data-rfilt="all">Semua (${r.items.length})</button>
          <button class="btn btn-sm ${state.reviewFilter === "wrong" ? "btn-primary" : "btn-outline"}" data-rfilt="wrong">Salah / Belum (${r.wrongCnt + r.unansCnt})</button>
          <button class="btn btn-sm ${state.reviewFilter === "correct" ? "btn-primary" : "btn-outline"}" data-rfilt="correct">Benar (${r.correctCnt})</button>
          <button class="btn btn-sm ${state.reviewFilter === "sim" ? "btn-primary" : "btn-outline"}" data-rfilt="sim">Simulasi Lab</button>
        </div>
        <span class="muted">Klik <strong>Buka Slide Bridging</strong> di soal mana pun untuk langsung melihat konsep &amp; Wording Decoder-nya.</span>
      </div>

      ${filtered.map(({ idx, q, ans, ev }) => {
        const [uTxt, cTxt] = formatUserAndCorrect(q, ans);
        const cls = ev.status === "correct" ? "ok" : (q.kind === "sim" ? "sim" : "bad");
        return `
          <div class="rev-card ${cls}">
            <div class="rev-top">
              <div>
                <strong>#${idx} · ${esc(q.name)}</strong>
                <span class="tiny-pill">D${q.domain} · Obj ${esc(q.objectiveCode)}</span>
                <span class="tiny-pill" style="${ev.status === "correct" ? "background:#DCFCE7;color:#166534" : "background:#FEE2E2;color:#991B1B"}">
                  ${ev.status === "correct" ? "✓ Benar" : (ev.status === "unanswered" ? "Belum Dijawab" : "✕ Salah / Review")}
                </span>
              </div>
              <button class="btn btn-outline btn-sm" data-rev-bridge="${q.domain}" data-rev-obj="${esc(q.objectiveCode)}">💡 Buka Slide Bridging (Obj ${esc(q.objectiveCode)})</button>
            </div>
            <div style="font-size:0.9rem;color:#334E68">${q.kind === "fitb" ? esc(q.sentence) : q.promptHtml}</div>
            <div class="rev-ans-grid">
              <div class="rev-ans-box"><strong>Jawaban Anda:</strong><br>${esc(uTxt)}</div>
              <div class="rev-ans-box"><strong>Kunci Resmi GMetrix:</strong><br>${esc(cTxt)}</div>
            </div>
            ${(q.helpIntro || q.helpSteps.length) ? `
              <div class="steps-reveal-box" style="margin-top:10px">
                <strong>Pembahasan / Langkah Resmi GMetrix:</strong>
                ${q.helpIntro ? `<div style="font-size:0.86rem;margin-top:3px">${esc(q.helpIntro)}</div>` : ""}
                ${q.helpSteps.length ? `<ol>${q.helpSteps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
              </div>
            ` : ""}
          </div>
        `;
      }).join("")}
    `;

    $("btn-rep-home").onclick = () => setView("hub");
    $("btn-rep-retake").onclick = () => startFullMockExam();
    document.querySelectorAll("[data-rfilt]").forEach(b => {
      b.onclick = () => { state.reviewFilter = b.dataset.rfilt; renderReport(); };
    });
    document.querySelectorAll("[data-rep-bridge]").forEach(b => {
      b.onclick = () => openSlides(Number(b.dataset.repBridge), 0);
    });
    document.querySelectorAll("[data-rev-bridge]").forEach(b => {
      b.onclick = () => openBridgeDrawer(Number(b.dataset.revBridge), b.dataset.revObj);
    });
  }

  // ==================== QUICK BRIDGING DRAWER ====================
  function openBridgeDrawer(domNum, objCode = "") {
    const d = DOM_BY_NUM[domNum];
    if (!d) return;
    const matchObj = d.objectives.find(o => o.code === objCode);
    $("bridge-drawer-pill").textContent = `BRIDGING GUIDE · DOMAIN ${d.num}${objCode ? " · OBJ " + objCode : ""}`;
    $("bridge-drawer-title").textContent = `${d.name} (${d.indoTitle})`;
    $("btn-bridge-open-full").onclick = () => {
      closeModal("modal-bridge");
      if (state.view === "exam" && state.exam && !confirm("Buka Slide Deck penuh? (Ujian akan dijeda di latar belakang? Tidak — klik OK untuk keluar ke Slide Deck)")) return;
      clearInterval(state.timerHandle);
      openSlides(domNum, 0);
    };

    $("bridge-drawer-body").innerHTML = `
      ${matchObj ? `
        <div class="obj-item" style="margin-bottom:14px;background:#EBF5FF;border-color:#93C5FD">
          <div class="obj-code">Obj ${esc(matchObj.code)}</div>
          <div>
            <div class="obj-en">${esc(matchObj.en)}</div>
            <div class="obj-id">${esc(matchObj.id)}</div>
          </div>
        </div>
      ` : ""}
      <h4 style="margin:0 0 8px;color:var(--ps-navy)">1. Compass Wording Decoder (Kata Kunci Soal → Aksi Photoshop)</h4>
      <table class="clean-table" style="margin-bottom:16px">
        <tbody>
          ${d.decoder.map(r => `<tr><td class="decoder-cue">${esc(r.cue)}</td><td class="decoder-arrow">→</td><td>${r.meaning}</td></tr>`).join("")}
        </tbody>
      </table>
      <h4 style="margin:0 0 8px;color:var(--ps-navy)">2. Konsep Inti Domain ${d.num}</h4>
      <div class="concept-grid" style="margin-bottom:16px">
        ${d.concepts.map(c => `<div class="concept-card"><div class="concept-tag">${esc(c.tag)}</div><h4>${esc(c.title)}</h4><p>${c.body}</p></div>`).join("")}
      </div>
      <h4 style="margin:0 0 8px;color:var(--ps-navy)">3. Shortcut &amp; Pitfalls Penting</h4>
      <div class="pitfall-grid">
        ${d.pitfalls.slice(0, 2).map(p => `<div class="pitfall-card"><div class="pit-dont"><span class="pit-lbl">✕ JANGAN</span>${p.dont}</div><div class="pit-do"><span class="pit-lbl">✓ LAKUKAN</span>${p.do}</div></div>`).join("")}
      </div>
    `;
    openModal("modal-bridge");
  }

  // ==================== MODAL HELPERS ====================
  function openModal(id) { $(id).classList.remove("hidden"); }
  function closeModal(id) { $(id).classList.add("hidden"); }

  // ==================== GLOBAL EVENT WIRING ====================
  $("brand-home").onclick = () => setView("hub");
  document.querySelectorAll(".nav-btn").forEach(b => {
    b.onclick = () => {
      if (b.dataset.nav === "compass-quick") startFullMockExam();
      else setView(b.dataset.nav);
    };
  });

  $("btn-start-full-exam").onclick = startFullMockExam;
  $("card-full-exam").onclick = startFullMockExam;
  $("card-theory-drill").onclick = startTheoryDrill;
  $("card-lab-drill").onclick = startLabDrill;
  $("btn-open-slides-d1").onclick = () => openSlides(1, 0);

  $("slide-prev").onclick = () => { if (state.slideIndex > 0) { state.slideIndex--; renderSlides(); } };
  $("slide-next").onclick = () => { if (state.slideIndex < 5) { state.slideIndex++; renderSlides(); } };
  $("btn-fullscreen-slides").onclick = () => {
    const el = $("slide-stage");
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  $("btn-print-slides").onclick = () => {
    const d = DOM_BY_NUM[state.slideDomain];
    $("print-slides-container").innerHTML = [0, 1, 2, 3, 4, 5]
      .map(i => `<div class="print-page">${buildSlideHtml(d, i)}</div>`).join("");
    window.print();
  };

  // Compass controls
  $("btn-prev-q").onclick = () => { if (state.exam && state.exam.index > 0) { state.exam.index--; renderExamQuestion(); } };
  $("btn-next-q").onclick = () => { if (state.exam && state.exam.index < state.exam.questions.length - 1) { state.exam.index++; renderExamQuestion(); } };
  $("btn-mark-review").onclick = () => {
    const ex = state.exam; if (!ex) return;
    const uid = ex.questions[ex.index].uid;
    ex.flagged[uid] = !ex.flagged[uid];
    renderBottomBar();
  };
  $("btn-reset-q").onclick = () => {
    const ex = state.exam; if (!ex) return;
    const uid = ex.questions[ex.index].uid;
    delete ex.answers[uid];
    delete ex.checked[uid];
    renderExamQuestion();
  };
  $("btn-summary").onclick = openSummaryModal;
  $("btn-finish-exam").onclick = () => finishExam(false);
  $("btn-summary-finish").onclick = () => finishExam(false);
  $("btn-pause-timer").onclick = () => {
    if (!state.exam || state.exam.mode !== "training") return;
    state.exam.paused = !state.exam.paused;
    $("btn-pause-timer").textContent = state.exam.paused ? "▶" : "⏸";
  };
  $("btn-compass-bridge").onclick = () => {
    if (!state.exam || state.exam.mode === "exam") return;
    const q = state.exam.questions[state.exam.index];
    openBridgeDrawer(q.domain, q.objectiveCode);
  };
  $("btn-compass-exit").onclick = () => {
    if (confirm("Keluar dari simulasi ujian saat ini dan kembali ke Beranda?")) {
      clearInterval(state.timerHandle);
      state.exam = null;
      setView("hub");
    }
  };

  document.querySelectorAll("[data-close-modal]").forEach(b => {
    b.onclick = () => closeModal(b.dataset.closeModal);
  });
  document.querySelectorAll(".modal-backdrop").forEach(m => {
    m.onclick = (e) => { if (e.target === m) m.classList.add("hidden"); };
  });

  // Keyboard shortcuts for Slides & Escape for Modals
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach(m => m.classList.add("hidden"));
    }
    if (state.view === "slides") {
      if (e.key === "ArrowRight" && state.slideIndex < 5) { state.slideIndex++; renderSlides(); }
      if (e.key === "ArrowLeft" && state.slideIndex > 0) { state.slideIndex--; renderSlides(); }
      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey) {
        $("btn-fullscreen-slides").click();
      }
    }
  });

  // Boot
  renderHub();
})();

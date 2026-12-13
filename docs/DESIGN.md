# Design Decisions — ACP Photoshop Practice & Compass Simulator

Agreed on 2026-12-12 (grilling session). Each line is a decision; change it here before changing the code.

## Audience & legal
- Primary users: a DKV class. Students practise on their own; the teacher uses Slide View and runs try-outs.
- Question bank content comes from GMetrix (licensed). Access is restricted to the class first; items are then rewritten in our own words, domain by domain (SIM first). Only items with status `approved` enter the active bank.

## Stack & hosting
- Static vanilla JS, no build step, no backend. Data in `data.js`, state in `localStorage`.
- Hosting: Cloudflare Pages + Cloudflare Access (email OTP, per-student email whitelist; free tier = 50 users).
- After Cloudflare is live: disable GitHub Pages and make the repo private. Git history is not rewritten.

## Modes
- **Practice (training)**: hints, instant feedback, domain/objective/type metadata, no strict timer (pause allowed).
- **Exam**: only "Question X of N". No title, objective, source section, hints or Bridging button. Feedback only in the Score Report.
- Full Mock requires a screen width of at least 1024px. Practice and courseware are responsive.

## Scoring
- Every item is all-or-nothing with equal weight (MATCH and FITB have no partial credit).
- Score = % correct × 1000, pass mark 700, labelled "Estimated" (not an official Certiport score).
- Full Mock: 35 items / 50 minutes, proportional per domain, ~40% SIM, no duplicates within a session.

## SIM (live-in-the-app) items
- Step-quiz built from `helpSteps`: show the task, then the student picks the **next step** from 4 options, one step per screen.
- Distractors come from `helpSteps` of other items in the same domain, and must never be another valid path (e.g. a shortcut for the same command).
- `Type: X` steps become a text input.
- The menu path is canonical. In Practice, alternative paths are shown as a note after answering.
- Exam: no feedback; options keep following the correct path; the item scores only if every step is right.
- Lab Mode (phase 1): task + `helpSteps` checklist for self-check in real Photoshop with any image. Not scored.

## Persistence
- The active exam is saved to `localStorage` (`acp_ps_active_exam_v1`) on every change.
- The timer runs off a wall-clock deadline, so closing the tab does not stop it. On reload the student is offered "Resume"; an expired exam is scored straight away.
- `beforeunload` guard while an exam is open.

## Results to the teacher
- "Send result" button posts to a Google Form (email from Cloudflare Access identity + name + score per domain). The teacher reads the linked Google Sheet.
- The Score Report can be printed or saved as PDF.

## Phases
0. Owner: create the Cloudflare account and the Google Form.
1. Exam engine: sterile Exam mode, all-or-nothing scoring, persist/resume, 44px question strip, desktop lock, shell fixes. **Done.**
2. SIM step-quiz, distractor generator, Lab Mode checklist, new mock composition. **Done.** Distractor quality is checked by hand during the phase 4 review.
3. Cloudflare Pages + Access deploy, Google Form submit, take down GitHub Pages, repo private. (Can move ahead of phase 2 once phase 0 is ready.)
4. Review Mode, then rewrite per domain until every item is `approved`. Review Mode **done**; all 159 SIM items rewritten (80 entries, status `draft`, waiting for review). Non-SIM items (MCQ/TF/MULTI/MATCH/FITB) go in `content/rewrites-dN-nonsim.js`: Domain 1 done (75 entries, `draft`); Domains 2–6 not yet.

## Rewrite workflow (phase 4)
- Rewrites live in `content/rewrites-d<N>.js` (one file per domain, loaded by `index.html` before `app.js`). A JS file instead of JSON so the site still works from `file://` without a fetch or a rebuild.
- Each entry: `id`, `uids` (the bank repeats some items across sections), `status` (`draft` / `revise` / `approved`), `fields` (the fields that replace the original).
- Only `approved` entries replace what students see. The original stays in `data.js` so Review Mode can show both side by side.
- Review: open the site with `?review`, open the Review tab, mark each item OK or Revisi with a note, then Export JSON and hand the file over. The status fields are updated from that export.
- After editing a rewrite file, run `node tools/check_rewrites.js` (coverage, duplicate uids, step wording, script tag in `index.html`).
- SIM steps keep the bank's "Select ..." wording, so the right option does not stand out among distractors.
- Before any public release, the build must drop the GMetrix originals from `data.js` (not done yet).

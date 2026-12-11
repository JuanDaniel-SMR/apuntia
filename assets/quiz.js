// Apuntia · tests de repaso reutilizables.
// La página define window.QUIZ = { key, topics: [[nombre, descripción], ...], q: [[apartado, importante, pregunta, [correcta, ...incorrectas], explicación], ...] }
// y tiene <section class="view" id="v-tests"><div id="quizApp"></div></section>.
// Guarda el progreso con el mismo formato que FTP y CSS (history, qs, correct…) para que cuente en la racha, el XP y el ranking.
(function () {
  const Z = window.QUIZ; if (!Z) return;
  const root = document.getElementById("quizApp"); if (!root) return;
  const css = document.createElement("style");
  css.textContent = `
.qz-warn{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:14px;border:2px solid #e0a21c;background:light-dark(#fff6dc,#3a2c06);color:var(--ink);margin:0 0 22px}
.qz-warn svg{flex:none;margin-top:2px}.qz-warn b{display:block;font-size:16px}.qz-warn p{margin:2px 0 0;color:var(--soft);font-size:14px}
.qz-warn.sm{padding:8px 12px;margin:0 0 14px;font-size:13px;border-width:1.5px}.qz-warn.sm p{margin:0;font-size:13px}
.qz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;margin-bottom:26px}
.qz-t{display:flex;flex-direction:column;gap:6px;padding:16px;text-align:left;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow);cursor:pointer;font:inherit}
.qz-t:hover{border-color:var(--pen)}.qz-t b{font:700 16px "Space Grotesk",Inter,sans-serif}.qz-t small{color:var(--soft);font-size:13px}
.qz-t .qz-m{display:flex;justify-content:space-between;font-size:13px;color:var(--soft);margin-top:4px}
.qz-t.hl{border:2px solid var(--pen)}
.qz-t:disabled{opacity:.5;cursor:default}
.qz-res{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 16px;margin-bottom:20px}
.qz-res small{display:block;color:var(--soft)}
.qz-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.qz-top b{font:700 18px "Space Grotesk",Inter,sans-serif}
.qz-pills{display:flex;gap:8px;flex-wrap:wrap}
.qz-pill{padding:4px 10px;border-radius:20px;background:var(--ice);font-size:13px;color:var(--soft)}.qz-pill b{color:var(--ink);font-size:13px}
.qz-dots{display:grid;gap:4px;margin:0 0 14px}.qz-dots i{height:6px;border-radius:6px;background:var(--line)}.qz-dots i.cur{background:var(--pen)}.qz-dots i.ok{background:var(--ok)}.qz-dots i.bad{background:var(--bad)}
.qcard{padding:clamp(18px,3vw,28px)}
.qz-num{font-size:13px;color:var(--soft);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.qz-q{font:600 clamp(18px,2.4vw,22px)/1.35 "Space Grotesk",Inter,sans-serif;margin:10px 0 18px}
.opts{display:grid;gap:10px}
.opt{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:12px 14px;border-radius:14px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:inherit;min-height:52px}
.opt:hover:not(:disabled){border-color:var(--pen)}
.opt kbd{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--ice);font:700 13px Inter,sans-serif}
.opt.ok{border-color:var(--ok);background:var(--okbg)}.opt.bad{border-color:var(--bad);background:var(--badbg)}.opt.dim{opacity:.55}
.opt:disabled{cursor:default}
.qz-fb{margin-top:16px;padding:14px 16px;border-radius:14px;background:var(--ice)}
.qz-fb strong{display:block;margin-bottom:6px}.qz-fb.ok strong{color:var(--ok)}.qz-fb.bad strong{color:var(--bad)}
.qz-fb p{margin:6px 0 0}.qz-fb .ans{font-size:14px;color:var(--soft)}
.qz-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}
.qz-big{display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center;padding:clamp(18px,3vw,28px);margin-bottom:20px}
.qz-big .sc{font:700 52px/1 "Space Grotesk",sans-serif}.qz-big .sc small{display:block;font:500 14px Inter,sans-serif;color:var(--soft);margin-top:6px;text-align:center}
.qz-big h2{font-size:26px;margin-bottom:6px}.qz-big p{margin:0;color:var(--soft)}
.qz-ri{padding:14px 16px;margin-bottom:10px}.qz-ri.bad{border-left:4px solid var(--bad)}.qz-ri p{margin:6px 0 0;font-size:14px}.qz-ri .e{color:var(--soft)}
@media(max-width:560px){.qz-big{grid-template-columns:1fr;text-align:center}}`;
  document.head.appendChild(css);

  const KEY = Z.key, N = 15;
  const Q = Z.q.map(([t, imp, q, o, e]) => ({ t, imp, q, o, e }));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nota = (s, t) => Math.round(s / t * 100) / 10;
  const fmtN = n => String(n).replace(".", ",");
  const verdict = n => n < 5 ? "Insuficiente" : n < 6 ? "Suficiente" : n < 7 ? "Bien" : n < 9 ? "Notable" : "Sobresaliente";
  const blank = () => ({ qs: {}, history: [], correct: 0, answered: 0, fails: {}, best: {}, current: null });
  let S = blank();
  const load = () => { try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = blank(); } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const known = i => S.qs[i] && S.qs[i].l === 1;
  const mastery = ids => ids.length ? Math.round(ids.filter(known).length / ids.length * 100) : 0;
  const PRE = Z.topics.map(([n, d], k) => ({ id: "t" + (k + 1), name: `Test ${k + 1} · ${n}`, short: n, desc: d, qs: Q.map((q, i) => q.t === k + 1 ? i : -1).filter(i => i >= 0) }));
  const IMP = Q.map((q, i) => q.imp ? i : -1).filter(i => i >= 0);
  const WARN = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e0a21c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20Z"/><path d="M12 10v4M12 17.5v.5"/></svg>`;
  const warn = sm => sm
    ? `<div class="qz-warn sm">${WARN.replace(/24/g, "18")}<p><b style="display:inline;font-size:13px">El examen no será tipo test.</b> Esto es solo para repasar.</p></div>`
    : `<div class="qz-warn">${WARN}<div><b>Ojo: el examen NO será tipo test</b><p>Estos tests son solo para repasar. Lo importante es estudiar la teoría y aprenderte las definiciones exactas, que es lo que te van a pedir.</p></div></div>`;
  const top = () => { const v = document.getElementById("v-tests"); if (v && v.classList.contains("on")) window.scrollTo(0, 0); };

  // ---------- MENÚ ----------
  function menu() {
    load();
    const c = S.current, fails = Object.keys(S.fails).filter(i => Q[i]).length;
    const box = (id, name, desc, n, extra, hl) => `<button class="qz-t ${hl ? "hl" : ""}" data-start="${id}" ${n ? "" : "disabled"}><b>${esc(name)}</b><small>${esc(desc)}</small><span class="qz-m"><span>${n} preguntas</span><span>${extra}</span></span></button>`;
    root.innerHTML = warn() +
      (c ? `<div class="card qz-res"><div><b>Tienes un test a medias: ${esc(c.name)}</b><small>Pregunta ${Math.min(c.i + 1, c.qs.length)} de ${c.qs.length}</small></div><button class="btn" data-go="resume">Continuar</button></div>` : "") +
      `<h2 class="h2">Tests por apartado</h2><p class="lead">Cada uno con las preguntas de una parte del tema.</p>
      <div class="qz-grid">${PRE.map(p => { const b = S.best[p.id]; return box(p.id, p.name, p.desc, p.qs.length, b ? `Mejor: ${b.best}/${p.qs.length}` : `${mastery(p.qs)}% dominado`); }).join("")}</div>
      <h2 class="h2">Tests aleatorios</h2><p class="lead">${N} preguntas al azar.</p>
      <div class="qz-grid">
        ${box("rAll", "Todo el tema", "Preguntas de todos los apartados", Q.length, `${mastery(Q.map((_, i) => i))}% dominado`)}
        ${box("rImp", "Lo importante ★", "Solo lo que más entra", IMP.length, `${mastery(IMP)}% dominado`, 1)}
        ${box("rFail", "Repasar mis fallos", fails ? "Las que has fallado y aún no has acertado" : "Aún no tienes fallos", fails, "")}
      </div>`;
  }

  function start(id, force) {
    if (S.current && !force) {
      if (!confirm(`Tienes a medias «${S.current.name}». Si empiezas otro, ese se pierde. ¿Empezar el nuevo?`)) return;
    }
    const p = PRE.find(x => x.id === id);
    let qs, name;
    if (p) { qs = shuffle(p.qs); name = p.name; }
    else {
      const pool = id === "rImp" ? IMP : id === "rFail" ? Object.keys(S.fails).map(Number).filter(i => Q[i]) : Q.map((_, i) => i);
      if (!pool.length) return;
      qs = shuffle(pool).slice(0, N);
      name = id === "rImp" ? "Aleatorio · lo importante ★" : id === "rFail" ? "Repaso de fallos" : "Aleatorio · todo el tema";
    }
    S.current = { id, name, qs, orders: qs.map(i => shuffle(Q[i].o.map((_, k) => k))), answers: qs.map(() => null), i: 0, streak: 0, bestStreak: 0, t0: Date.now() };
    save(); quiz(); top();
  }

  // ---------- PREGUNTA ----------
  function quiz() {
    const c = S.current; if (!c) return menu();
    if (c.i >= c.qs.length) return finish();
    const q = Q[c.qs[c.i]], ord = c.orders[c.i], ans = c.answers[c.i];
    const pts = c.answers.filter(a => a === 0).length;
    root.innerHTML = warn(1) + `<div class="qz-top"><b>${esc(c.name)}</b><div class="qz-pills"><span class="qz-pill">Puntos <b>${pts}</b></span><span class="qz-pill">Racha <b>${c.streak || 0}</b></span><button class="btn ghost" style="min-height:34px;padding:0 12px;color:var(--ink)" data-go="menu">Salir</button></div></div>
      <div class="qz-dots" style="grid-template-columns:repeat(${c.qs.length},minmax(0,1fr))">${c.answers.map((a, k) => `<i class="${a === null ? (k === c.i ? "cur" : "") : a === 0 ? "ok" : "bad"}"></i>`).join("")}</div>
      <div class="card qcard" id="qCard">
        <div class="qz-num">Pregunta ${c.i + 1} de ${c.qs.length}${q.imp ? ' <span class="imp">★ Importante</span>' : ""}</div>
        <div class="qz-q">${esc(q.q)}</div>
        <div class="opts">${ord.map((o, k) => { let cls = ""; if (ans !== null) cls = o === 0 ? " ok" : o === ans ? " bad" : " dim";
          return `<button class="opt${cls}" data-o="${o}" ${ans !== null ? "disabled" : ""}><kbd>${"ABCD"[k]}</kbd><span>${esc(q.o[o])}</span></button>`; }).join("")}</div>
        ${ans !== null ? `<div class="qz-fb ${ans === 0 ? "ok" : "bad"}"><strong>${ans === 0 ? "¡Correcto! +1 punto" : "Incorrecto · 0 puntos"}</strong>${ans === 0 ? "" : `<p class="ans">La correcta es: <b style="color:var(--ink)">${esc(q.o[0])}</b></p>`}<p>${esc(q.e)}</p></div>
        <div class="qz-acts"><button class="btn" data-go="next" id="qNext">${c.i === c.qs.length - 1 ? "Ver resultado" : "Siguiente"}</button></div>` : ""}
      </div>`;
  }

  function answer(o) {
    const c = S.current; if (!c || c.answers[c.i] !== null) return;
    const qi = c.qs[c.i], ok = o === 0;
    c.answers[c.i] = o; S.answered++;
    const st = S.qs[qi] || { ok: 0, n: 0, l: 0 }; st.n++; if (ok) st.ok++; st.l = ok ? 1 : 0; S.qs[qi] = st;
    if (ok) { S.correct++; delete S.fails[qi]; c.streak++; c.bestStreak = Math.max(c.bestStreak, c.streak); }
    else { S.fails[qi] = 1; c.streak = 0; }
    if (c.answers.every(a => a !== null)) record(c);
    save(); quiz();
    const nx = document.getElementById("qNext"); if (nx) nx.focus({ preventScroll: true });
    window.APX && APX.answer(ok, c.streak);
  }

  // Guarda el test en el historial una sola vez (al responder la última), aunque luego no pulses «Ver resultado».
  function record(c) {
    if (c.saved) return;
    const score = c.answers.filter(a => a === 0).length, total = c.qs.length;
    S.history.unshift({ id: c.id, name: c.name, score, total, date: Date.now(), time: Date.now() - (c.t0 || Date.now()) });
    if (/^t\d+$/.test(c.id)) { const b = S.best[c.id] || { best: 0, attempts: 0 }; b.attempts++; b.best = Math.max(b.best, score); S.best[c.id] = b; }
    c.saved = 1;
  }

  // ---------- RESULTADO ----------
  function finish() {
    const c = S.current; record(c);
    const score = c.answers.filter(a => a === 0).length, total = c.qs.length, n = nota(score, total);
    S.current = null; save();
    root.innerHTML = `<div id="resBox"><div class="card qz-big res"><div class="sc" style="color:${n >= 5 ? "var(--ok)" : "var(--bad)"}">${score}/${total}<small>puntos</small></div>
      <div><h2>${verdict(n)} · ${fmtN(n)}</h2><p>${esc(c.name)} — ${score === total ? "¡Pleno! Todas bien." : `has acertado ${score} y fallado ${total - score}. Las falladas pasan a «Repasar mis fallos».`}</p>
      <div class="qz-acts"><button class="btn" data-again="${c.id}">Repetir este test</button><button class="btn ghost" style="color:var(--ink)" data-go="menu">Volver a los tests</button><a class="btn ghost" style="color:var(--ink)" href="#teoria">Repasar la teoría</a></div></div></div></div>
      ${warn()}
      <h2 class="h2">Corrección</h2>
      ${c.qs.map((qi, k) => { const q = Q[qi], a = c.answers[k], ok = a === 0;
        return `<div class="card qz-ri ${ok ? "" : "bad"}"><b>${k + 1}. ${esc(q.q)}</b>${q.imp ? ' <span class="imp">★</span>' : ""}${ok ? "" : `<p>Tu respuesta: ${esc(q.o[a])}</p>`}<p>Correcta: <b>${esc(q.o[0])}</b></p><p class="e">${esc(q.e)}</p></div>`; }).join("")}`;
    top();
    window.APX && APX.result(score, total);
  }

  root.addEventListener("click", e => {
    const o = e.target.closest("[data-o]"); if (o) return answer(+o.dataset.o);
    const s = e.target.closest("[data-start]"); if (s) return start(s.dataset.start);
    const a = e.target.closest("[data-again]"); if (a) return start(a.dataset.again, 1);
    const g = e.target.closest("[data-go]"); if (!g) return;
    if (g.dataset.go === "next") { S.current.i++; save(); quiz(); top(); }
    else if (g.dataset.go === "resume") { quiz(); top(); }
    else { menu(); top(); }
  });
  document.addEventListener("keydown", e => {
    const v = document.getElementById("v-tests"); if (!v || !v.classList.contains("on") || !S.current || e.target.closest("input,textarea")) return;
    const k = "abcd".indexOf(e.key.toLowerCase());
    if (k >= 0) { const b = root.querySelectorAll(".opt")[k]; if (b && !b.disabled) b.click(); }
    else if (e.key === "Enter") { const nx = document.getElementById("qNext"); if (nx && document.activeElement !== nx) nx.click(); }
  });
  addEventListener("hashchange", () => { if (location.hash === "#tests") { load(); S.current ? quiz() : menu(); } });
  if (window.APUNTIA && APUNTIA.onChange) APUNTIA.onChange(() => { if (!S.current) menu(); });
  load(); S.current ? quiz() : menu();
})();

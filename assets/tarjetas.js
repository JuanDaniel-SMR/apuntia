// Apuntia · tarjetas de repaso reutilizables.
// La página define window.TARJETAS = { key, cards: [[término, texto, tipo], ...] } (tipo "def" = definición exacta de los apuntes)
// y tiene <section class="view" id="v-tarjetas"><div id="cardsApp"></div></section>.
(function () {
  const Z = window.TARJETAS; if (!Z) return;
  const root = document.getElementById("cardsApp"); if (!root) return;
  const css = document.createElement("style");
  css.textContent = `
.tj-wrap{max-width:760px;margin:0 auto}
.tj-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.tj-opts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
.tj-seg{display:inline-flex;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:3px;flex-wrap:wrap}
.tj-seg button{min-height:36px;border:0;background:transparent;color:var(--soft);padding:0 14px;border-radius:9px;font-weight:600;font:inherit;font-weight:600;cursor:pointer}
.tj-seg button.on{background:var(--ink);color:var(--bg)}
.tj-flip{perspective:1400px;cursor:pointer;height:clamp(300px,46vw,380px);outline:none}
.tj-in{position:relative;height:100%;transition:transform .55s cubic-bezier(.2,.8,.2,1);transform-style:preserve-3d}
.tj-flip.on .tj-in{transform:rotateY(180deg)}
.tj-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:22px;padding:clamp(20px,4vw,34px);display:flex;flex-direction:column;justify-content:center;gap:12px;overflow:auto}
.tj-front{background:var(--night,#06222e);color:#e6f4f9}
.tj-back{background:var(--card);color:var(--ink);border:2px solid var(--pen);transform:rotateY(180deg)}
.tj-face h3{font:700 clamp(24px,4.4vw,36px)/1.2 "Space Grotesk",Inter,sans-serif;margin:0}
.tj-face p{margin:0;font-size:clamp(16px,2.2vw,19px);line-height:1.55}
.tj-face small{color:#9cbcc9;font-size:14px}.tj-back small{color:var(--soft)}
.tj-tag{align-self:flex-start;font:700 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:4px 9px;border-radius:20px;border:1.5px solid #7aa8ff;color:#7aa8ff}
.tj-back .tj-tag{border-color:var(--pen);color:var(--pen)}
.tj-nav{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap}
.tj-nav .tj-ar{display:flex;gap:6px}
.tj-nav button{min-height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;padding:0 16px;cursor:pointer}
.tj-nav .tj-ar button{min-width:48px;font-size:20px;padding:0}
.tj-mk{display:flex;gap:8px}
.tj-ok:hover,.tj-ok.on{border-color:var(--ok)!important;color:var(--ok)!important;background:var(--okbg)!important}
.tj-rep:hover,.tj-rep.on{border-color:var(--bad)!important;color:var(--bad)!important;background:var(--badbg)!important}
.tj-cnt{color:var(--soft);font-size:14px}
.tj-prog{display:flex;gap:4px;flex-wrap:wrap;margin-top:18px}
.tj-prog button{width:22px;height:22px;min-height:22px;border-radius:6px;border:0;background:var(--line);padding:0;cursor:pointer}
.tj-prog button.k{background:var(--ok)}.tj-prog button.r{background:var(--bad)}.tj-prog button.cur{outline:2px solid var(--ink);outline-offset:1px}
.tj-sum{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;color:var(--soft);font-size:14px}.tj-sum b{color:var(--ink)}
.tj-empty{padding:30px;text-align:center}`;
  document.head.appendChild(css);

  const C = Z.cards.map(([t, d, k]) => ({ t, d, def: k === "def" }));
  const KEY = Z.key;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let M = {};
  try { M = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { M = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} };
  const hasDefs = C.some(c => c.def);
  let F = "all", rev = false, cur = 0, order = C.map((_, i) => i);
  const list = () => order.filter(i => (F === "all" || (F === "rep" && M[i] !== "k") || (F === "def" && C[i].def)));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  root.innerHTML = `<div class="tj-wrap">
    <div class="tj-top"><div><h2 class="h2">Tarjetas de repaso</h2><p class="lead" style="margin:0">Pulsa la tarjeta (o Espacio) para darle la vuelta. Marca si te la sabes.</p></div></div>
    <div class="tj-opts">
      <div class="tj-seg" id="tjF"><button class="on" data-f="all">Todas</button><button data-f="rep">Por repasar</button>${hasDefs ? '<button data-f="def">Solo definiciones exactas</button>' : ""}</div>
      <div class="tj-seg" id="tjM"><button class="on" data-m="0">Concepto → definición</button><button data-m="1">Definición → concepto</button></div>
      <div class="tj-seg"><button id="tjMix">Barajar</button></div>
    </div>
    <div id="tjBox"></div>
  </div>`;
  const box = root.querySelector("#tjBox");

  function render() {
    const L = list();
    if (!L.length) {
      box.innerHTML = `<div class="card tj-empty"><h3 class="h3">¡Te las sabes todas!</h3><p class="lead">No te queda ninguna por repasar.</p><button class="btn" id="tjAll">Ver todas</button></div>`;
      box.querySelector("#tjAll").onclick = () => setF("all");
      return;
    }
    if (!L.includes(cur)) cur = L[0];
    const c = C[cur], pos = L.indexOf(cur);
    const tag = c.def ? '<span class="tj-tag">Definición exacta</span>' : '<span class="tj-tag">Concepto</span>';
    const front = rev
      ? `<small>Tarjeta ${pos + 1} de ${L.length} · ¿Qué es?</small>${tag}<p>${esc(c.d)}</p><small>Pulsa para ver el concepto</small>`
      : `<small>Tarjeta ${pos + 1} de ${L.length}</small>${tag}<h3>${esc(c.t)}</h3><small>Pulsa para ver ${c.def ? "la definición" : "la respuesta"}</small>`;
    const back = rev ? `<small>Es…</small><h3>${esc(c.t)}</h3>` : `<small>${esc(c.t)}</small><p>${esc(c.d)}</p>`;
    const known = C.filter((_, i) => M[i] === "k").length, rep = C.filter((_, i) => M[i] === "r").length;
    box.innerHTML = `<div class="tj-flip" id="tjFlip" tabindex="0" role="button" aria-label="Dar la vuelta a la tarjeta"><div class="tj-in"><div class="tj-face tj-front">${front}</div><div class="tj-face tj-back">${back}</div></div></div>
      <div class="tj-nav"><div class="tj-ar"><button data-a="prev" aria-label="Anterior">‹</button><button data-a="next" aria-label="Siguiente">›</button></div>
        <span class="tj-cnt">${pos + 1} / ${L.length}</span>
        <div class="tj-mk"><button class="tj-rep ${M[cur] === "r" ? "on" : ""}" data-a="r">Repasar</button><button class="tj-ok ${M[cur] === "k" ? "on" : ""}" data-a="k">Me la sé</button></div></div>
      <div class="tj-prog">${order.map(i => `<button class="${M[i] === "k" ? "k" : M[i] === "r" ? "r" : ""}${i === cur ? " cur" : ""}" data-c="${i}" aria-label="Tarjeta ${i + 1}: ${esc(C[i].t)}"></button>`).join("")}</div>
      <div class="tj-sum"><span>Me las sé: <b>${known}</b></span><span>Por repasar: <b>${rep}</b></span><span>Total: <b>${C.length}</b></span></div>`;
  }
  const move = d => { const L = list(); if (!L.length) return; cur = L[(L.indexOf(cur) + d + L.length) % L.length]; render(); };
  const mark = v => { M[cur] = v; save(); const L = list(); if (!L.length) return render(); setTimeout(() => (F === "rep" && v === "k" ? render() : move(1)), 150); };
  const setF = f => { F = f; root.querySelectorAll("#tjF button").forEach(b => b.classList.toggle("on", b.dataset.f === f)); render(); };
  root.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) { if (e.target.closest("#tjFlip")) root.querySelector("#tjFlip").classList.toggle("on"); return; }
    if (b.dataset.f) return setF(b.dataset.f);
    if (b.dataset.m) { rev = b.dataset.m === "1"; root.querySelectorAll("#tjM button").forEach(x => x.classList.toggle("on", x === b)); return render(); }
    if (b.id === "tjMix") { order = shuffle(order); cur = list()[0]; return render(); }
    if (b.dataset.c) { cur = +b.dataset.c; if (!list().includes(cur)) setF("all"); else render(); return; }
    if (b.dataset.a === "prev") move(-1); else if (b.dataset.a === "next") move(1); else if (b.dataset.a === "k" || b.dataset.a === "r") mark(b.dataset.a);
  });
  addEventListener("keydown", e => {
    const v = document.getElementById("v-tarjetas"); if (!v || !v.classList.contains("on")) return;
    if (e.target.closest("input,textarea")) return;
    if (e.key === " " || e.key === "Enter") { const f = root.querySelector("#tjFlip"); if (f) { e.preventDefault(); f.classList.toggle("on"); } }
    else if (e.key === "ArrowRight") move(1); else if (e.key === "ArrowLeft") move(-1);
  });
  render();
})();

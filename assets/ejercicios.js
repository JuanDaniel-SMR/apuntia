// Apuntia · vista "Ejercicios": escribes el código y se comprueba solo.
// Cada página define window.EJERCICIOS = { id, lang: "css" | "html", base, items: [...] } y tiene un <div id="ejercicios"></div>.
// Cada ejercicio: { t, enun, html (solo css), start, sol, hint, checks: [...], teoria?: ["t-…"] }
// El botón «Explícamelo» (assets/explica.js) abre la teoría justa del ejercicio; teoria fuerza los apartados.
// Comprobaciones:
//   { s: "h1", p: "color", v: "red", m: "texto" }   estilo calculado igual a v
//   { s: "h1", p: "background-color", any: true }    distinto del valor por defecto
//   { q: "ul li", n: 3 }                             al menos n elementos
//   { q: "a", attr: "href", v: "https://…" }         atributo que contiene v (sin v: que exista y no esté vacío)
//   { q: "h1", text: "Hola" }                        texto que contiene
(function () {
  const E = window.EJERCICIOS, box = document.getElementById("ejercicios");
  if (!E || !box) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "apuntia.ej";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const done = () => (load()[E.id] || {});
  const draftKey = i => KEY + "." + E.id + "." + i;
  const css = document.createElement("style");
  css.textContent = `
.ej-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:0 0 18px}
.ej-bar{flex:1;min-width:200px;height:14px;border-radius:9px;background:var(--ice);overflow:hidden}
.ej-bar i{display:block;height:100%;background:var(--mint);border-radius:9px;transition:width .4s}
.ej-count{font:900 15px Nunito,sans-serif;color:var(--mint-d)}
.ej-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
.ej-card{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center;text-align:left;padding:14px 16px;border:2px solid var(--line);border-bottom-width:4px;border-radius:18px;background:var(--card);color:var(--ink);font:inherit;cursor:pointer}
.ej-card:active{transform:translateY(2px);border-bottom-width:2px}
.ej-card b{display:block;font:800 16px Nunito,sans-serif;line-height:1.25}
.ej-card small{color:var(--soft);font-weight:700}
.ej-n{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--mint-t);color:var(--mint-d);font:900 15px Nunito,sans-serif}
.ej-card.ok .ej-n{background:var(--mint);color:#fff}
.ej-card.pro{border-color:color-mix(in srgb,var(--mint) 55%,var(--line));background:linear-gradient(135deg,var(--mint-t),var(--card) 70%)}
.ej-card.pro .ej-n{background:var(--mint);color:#fff}
.ej-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-size:20px;margin:22px 0 10px}.ej-h:first-of-type{margin-top:4px}.ej-h small{font:700 13px Nunito,sans-serif;color:var(--soft)}
.ej-tag{display:inline-block;padding:3px 10px;border-radius:8px;background:var(--mint);color:#fff;font:900 12px Nunito,sans-serif;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px}
.ej-work.big .ej-code{min-height:380px}.ej-work.big .ej-frame{min-height:380px}
.ej-back{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:0;border-radius:12px;background:var(--ice);color:var(--ink);font:800 14px Nunito,sans-serif;cursor:pointer;margin-bottom:14px}
.ej-enun{border:2px solid var(--line);border-radius:18px;padding:16px 18px;background:var(--card);margin-bottom:14px}
.ej-enun h3{font-size:20px;margin:0 0 6px}
.ej-enun p{margin:0;font-size:16px}
.ej-enun code{font:600 13.5px "JetBrains Mono",monospace;background:var(--ice);padding:1px 6px;border-radius:6px}
.ej-work{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media (max-width:820px){.ej-work{grid-template-columns:minmax(0,1fr)}}
.ej-pane{border:2px solid var(--line);border-radius:18px;overflow:hidden;background:var(--card);display:flex;flex-direction:column;min-height:260px}
.ej-pane>span{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;font:800 13px Nunito,sans-serif;color:var(--soft);background:var(--ice)}
.ej-code{flex:1;width:100%;min-height:240px;border:0;resize:vertical;padding:12px 14px;background:#04161d;color:#d6f2ea;font:14px/1.6 "JetBrains Mono",ui-monospace,monospace;tab-size:2;outline:none}
.ej-code:focus-visible{box-shadow:inset 0 0 0 3px var(--mint)}
.ej-pre{font:12.5px/1.5 "JetBrains Mono",monospace;background:var(--ice);color:var(--ink);margin:0;padding:10px 14px;white-space:pre-wrap;max-height:160px;overflow:auto;border-top:2px solid var(--line)}
.ej-frame{flex:1;width:100%;min-height:240px;border:0;background:#fff}
.ej-acts{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}
.ej-acts .btn{flex:1;min-width:150px}
.ej-res{display:grid;gap:8px;margin-top:4px}
.ej-r{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border-radius:14px;font-weight:700;font-size:15px}
.ej-r.y{background:color-mix(in srgb,var(--mint) 16%,transparent);color:var(--mint-d)}
.ej-r.n{background:color-mix(in srgb,#e5484d 13%,transparent);color:#c23439}
.ej-r i{font-style:normal;font-weight:900}
.ej-hint{background:#fff6d8;color:#7a5200;border-radius:14px;padding:12px 14px;font-weight:700;margin-top:10px}
.ej-sol{margin-top:10px}
.ej-sol pre{background:#04161d;color:#d6f2ea;border-radius:14px;padding:12px 14px;overflow:auto;font:13.5px/1.6 "JetBrains Mono",monospace;margin:6px 0 0}
.ej-win{text-align:center;padding:16px;border-radius:18px;background:var(--mint);color:#fff;font:900 20px Nunito,sans-serif;margin-top:12px}`;
  document.head.appendChild(css);

  let cur = -1, tries = 0;
  const items = E.items;

  function card(it, i, D) {
    const n = it.proyecto ? "P" + (items.filter(x => x.proyecto).indexOf(it) + 1) : items.filter(x => !x.proyecto).indexOf(it) + 1;
    return `<button type="button" class="ej-card ${D[i] ? "ok" : ""} ${it.proyecto ? "pro" : ""}" data-i="${i}"><span class="ej-n">${D[i] ? "✓" : n}</span><span><b>${esc(it.t.replace(/^PROYECTO \d+ · /, ""))}</b><small>${D[i] ? "Hecho" : it.proyecto ? it.checks.length + " cosas que comprobar" : "Sin hacer"}</small></span></button>`;
  }
  function list() {
    const D = done(), n = items.filter((_, i) => D[i]).length;
    const P = items.map((it, i) => [it, i]).filter(([it]) => it.proyecto), N = items.map((it, i) => [it, i]).filter(([it]) => !it.proyecto);
    box.innerHTML = `<div class="ej-top"><div class="ej-bar"><i style="width:${n / items.length * 100}%"></i></div><span class="ej-count">${n} / ${items.length} hechos</span></div>
      ${P.length ? `<h3 class="ej-h">Proyectos <small>Más grandes: 15–30 líneas de código</small></h3><div class="ej-list">${P.map(([it, i]) => card(it, i, D)).join("")}</div><h3 class="ej-h">Ejercicios</h3>` : ""}
      <div class="ej-list">${N.map(([it, i]) => card(it, i, D)).join("")}</div>`;
  }

  function doc(code) {
    const it = items[cur];
    if (E.lang === "css") return `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:16px}${E.base || ""}</style><style id="u">${code}</style></head><body>${it.html}</body></html>`;
    return `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:16px}${E.base || ""}</style></head><body>${code}</body></html>`;
  }

  function open(i) {
    cur = i; tries = 0;
    const it = items[i];
    let start = it.start || "";
    try { const d = localStorage.getItem(draftKey(i)); if (d != null) start = d; } catch (e) {}
    box.innerHTML = `<button type="button" class="ej-back" data-back>‹ Todos los ejercicios</button>
      <div class="ej-enun ${it.proyecto ? "pro" : ""}">${it.proyecto ? `<span class="ej-tag">Proyecto</span>` : ""}<h3>${esc(it.t.replace(/^PROYECTO \d+ · /, ""))}</h3><p>${it.enun}</p></div>
      <div class="ej-work ${it.proyecto ? "big" : ""}">
        <div class="ej-pane"><span>${E.lang === "css" ? "Tu CSS" : "Tu HTML"}<small>se guarda solo</small></span>
          <textarea class="ej-code" id="ejCode" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Escribe tu código">${esc(start)}</textarea>
          ${E.lang === "css" ? `<pre class="ej-pre" aria-label="HTML del ejercicio">${esc(it.html.trim())}</pre>` : ""}</div>
        <div class="ej-pane"><span>Resultado</span><iframe class="ej-frame" id="ejFrame" title="Resultado" sandbox="allow-same-origin"></iframe></div>
      </div>
      <div class="ej-acts"><button type="button" class="btn" data-check>Comprobar</button><button type="button" class="btn ghost" data-hint>Pista</button>${window.EXPLICA ? `<button type="button" class="btn ghost xp-btn" data-explica>Explícamelo</button>` : ""}</div>
      <div id="ejOut"></div>`;
    const ta = document.getElementById("ejCode"), fr = document.getElementById("ejFrame");
    let tm;
    const paint = () => { fr.srcdoc = doc(ta.value); };
    ta.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { paint(); try { localStorage.setItem(draftKey(i), ta.value); } catch (e) {} }, 250); });
    ta.addEventListener("keydown", e => {
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("  ", s, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
    });
    paint();
    window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 90);
  }

  function computed(d, sel, p) { const el = d.querySelector(sel); return el ? d.defaultView.getComputedStyle(el).getPropertyValue(p).trim() : null; }
  function normal(d, sel, p, v) {
    const ref = d.querySelector(sel); if (!ref) return null;
    const probe = d.createElement(ref.tagName); probe.style.cssText = "visibility:hidden";
    ref.parentNode.appendChild(probe);
    // un grosor de borde sin estilo calcula 0px: se le da estilo sólido para comparar
    const bw = p.match(/^(border(?:-(?:top|right|bottom|left))?|outline)-width$/);
    if (bw) probe.style.setProperty(bw[1] + "-style", "solid");
    if (v !== undefined) probe.style.setProperty(p, v);
    const out = d.defaultView.getComputedStyle(probe).getPropertyValue(p).trim(); probe.remove(); return out;
  }
  function plain(d, sel, p) {
    // valor por defecto: mismo elemento sin el CSS del alumno
    const u = d.getElementById("u"), keep = u ? u.textContent : ""; if (u) u.textContent = "";
    const v = computed(d, sel, p); if (u) u.textContent = keep; return v;
  }

  function check() {
    const it = items[cur], fr = document.getElementById("ejFrame"), d = fr.contentDocument;
    if (!d || !d.body) return;
    const res = it.checks.map(c => {
      let ok = false;
      try {
        if (c.p) {
          const got = computed(d, c.s, c.p);
          if (got == null) ok = false;
          else if (c.any) ok = got !== plain(d, c.s, c.p);
          else ok = got === normal(d, c.s, c.p, c.v);
        } else if (c.attr) {
          const els = [...d.querySelectorAll(c.q)];
          ok = els.some(el => { const a = el.getAttribute(c.attr); return a != null && a.trim() !== "" && (c.v == null || a.toLowerCase().includes(String(c.v).toLowerCase())); });
        } else if (c.text != null) {
          ok = [...d.querySelectorAll(c.q)].some(el => el.textContent.toLowerCase().includes(c.text.toLowerCase()));
        } else {
          ok = d.querySelectorAll(c.q).length >= (c.n || 1);
        }
      } catch (e) { ok = false; }
      return { ok, m: c.m };
    });
    const all = res.every(r => r.ok);
    tries++;
    const out = document.getElementById("ejOut");
    out.innerHTML = `<div class="ej-res">${res.map(r => `<div class="ej-r ${r.ok ? "y" : "n"}"><i>${r.ok ? "✓" : "✗"}</i><span>${esc(r.m)}</span></div>`).join("")}</div>
      ${all ? `<div class="ej-win">¡Correcto! +15 XP</div><div class="ej-acts">${cur < items.length - 1 ? `<button type="button" class="btn" data-next>Siguiente ejercicio</button>` : ""}<button type="button" class="btn ghost" data-back>Ver todos</button></div>`
        : tries >= 2 ? `<details class="ej-sol"><summary style="cursor:pointer;font-weight:800">Ver la solución</summary><pre>${esc(it.sol)}</pre></details>` : ""}`;
    if (all) {
      const D = load(); D[E.id] = D[E.id] || {}; const first = !D[E.id][cur]; D[E.id][cur] = Date.now(); save(D);
      if (window.APX) { try { APX.play(first ? "win" : "ok"); if (first) APX.confetti(false); } catch (e) {} }
      if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
    } else if (window.APX) { try { APX.play("bad"); } catch (e) {} }
  }

  box.addEventListener("click", e => {
    const c = e.target.closest("[data-i]"); if (c) return open(+c.dataset.i);
    if (e.target.closest("[data-back]")) { cur = -1; list(); window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 90); return; }
    if (e.target.closest("[data-check]")) return check();
    if (e.target.closest("[data-next]")) return open(cur + 1);
    if (e.target.closest("[data-explica]") && window.EXPLICA) { const it = items[cur]; return EXPLICA.open({ lang: E.lang, code: it.sol, ids: it.teoria, title: it.t.replace(/^PROYECTO \d+ · /, "") }); }
    if (e.target.closest("[data-hint]")) {
      const out = document.getElementById("ejOut"); if (out.querySelector(".ej-hint")) return;
      out.insertAdjacentHTML("afterbegin", `<div class="ej-hint">💡 ${items[cur].hint}</div>`);
    }
  });
  list();
})();

// Apuntia · «Explícamelo»: abre justo el trozo de teoría que hace falta para un ejercicio,
// sin salir de él. Pensado para quien empieza de cero.
//
// Uso: EXPLICA.open({ lang: "css" | "html" | "text", code: "…", title: "…", ask: "…", ids: ["t-…"] })
//   lang "css"  → code es CSS (la solución del ejercicio): mira propiedades, valores y selectores.
//   lang "html" → code es HTML: mira etiquetas y atributos.
//   lang "text" → code es una respuesta corta («background-attachment: fixed», «. (punto)»…) y ask, la pregunta.
//   ids (opcional) → apartados de teoría elegidos a mano; van primero.
// Busca los apartados en la propia página (#theory article.th), así siempre enseña la teoría actual.
(function () {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- CSS: propiedad → apartado ----------
  const CSSMAP = [
    [/^(color|opacity)$/, "t-color"],
    [/^background-color$/, "t-color"],
    [/^background(-image|-repeat|-size|-position|-attachment)?$/, "t-fondo"],
    [/^(border-collapse|border-spacing|vertical-align|caption-side|empty-cells)$/, "t-tablas"],
    [/^(border.*|width|height|min-width|min-height|max-width|max-height|overflow.*|outline.*)$/, "t-borde"],
    [/^(margin.*|padding.*|box-sizing)$/, "t-cajas"],
    [/^(font.*|text-.*|line-height|letter-spacing|word-spacing|white-space)$/, "t-texto"],
    [/^list-style.*$/, "t-enlaces"],
    [/^visibility$/, "t-display"],
    [/^(flex.*|justify-content|align-items|align-content|align-self|gap|row-gap|column-gap|order)$/, "t-flex"],
    [/^(position|top|right|bottom|left|z-index)$/, "t-position"],
    [/^(cursor|float|clear|box-shadow|transition.*)$/, "t-extra"]
  ];
  const cssSec = p => { for (const [re, id] of CSSMAP) if (re.test(p)) return id; return null; };

  // ---------- HTML: etiqueta / atributo → apartado ----------
  const TAGS = {
    "t-estructura": "html head body title meta !doctype",
    "t-texto": "h1 h2 h3 h4 h5 h6 p br hr strong b em i span small mark",
    "t-enlaces": "a img",
    "t-listas": "ul ol li dl dt dd",
    "t-tablas": "table tr th td thead tbody tfoot caption",
    "t-form": "form input label textarea button select option fieldset legend",
    "t-semantica": "header nav main section article aside footer div",
    "t-multimedia": "video audio iframe source",
    "t-css": "link style"
  };
  const ATTRS = { href: "t-enlaces", src: "t-enlaces", alt: "t-enlaces", target: "t-enlaces", colspan: "t-tablas", rowspan: "t-tablas",
    type: "t-form", name: "t-form", placeholder: "t-form", for: "t-form", required: "t-form", method: "t-form", action: "t-form", value: "t-form",
    controls: "t-multimedia", lang: "t-estructura", charset: "t-estructura", rel: "t-css" };
  const tagSec = t => { for (const id in TAGS) if (TAGS[id].split(" ").includes(t)) return id; return null; };

  // ---------- palabras clave ----------
  // Una palabra clave es { re, label? }. Si empieza por letra, se busca como palabra entera
  // (así «color» no se ilumina dentro de «background-color»).
  const word = (w, label) => ({ re: new RegExp((/^[a-z0-9%]/i.test(w) ? "(^|[^a-z0-9-])" : "()") + reEsc(w) + (/[a-z0-9]$/i.test(w) ? "(?![a-z0-9-])" : ""), "i"), label });
  const SELROW = { cls: ".aviso", id: "#cabecera", group: "h2, h3", desc: ".menu a", child: ".caja > p", adj: "h3 + p", sib: "h3 ~ p", attr: "[type=", all: "Universal", pel: "::", pcl: "a:hover" };

  function fromCss(code) {
    const score = {}, keys = [], look = [];
    const add = (id, n) => { if (id) score[id] = (score[id] || 0) + n; };
    const key = (w, label) => { if (!keys.some(k => k.w === w)) { keys.push({ w, ...word(w, label) }); } };
    code = String(code || "").replace(/\/\*[\s\S]*?\*\//g, "");
    const rules = [...code.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    rules.forEach(([, selRaw, body]) => {
      const sel = selRaw.trim();
      // selectores
      sel.split(",").forEach(s => {
        s = s.trim(); if (!s) return;
        const f = [];
        if (/(^|[\s>+~(])\.[a-z_-]/i.test(s) || /^[a-z0-9]*\.[a-z_-]/i.test(s)) f.push("cls");
        if (/#[a-z_-]/i.test(s)) f.push("id");
        if (/\[/.test(s)) f.push("attr");
        if (/::/.test(s)) f.push("pel");
        if (/(^|[^:]):[a-z-]+/i.test(s)) { f.push("pcl"); (s.match(/(?<!:):[a-z-]+/gi) || []).forEach(p => key(p)); }
        if (/>/.test(s)) f.push("child");
        if (/\+/.test(s)) f.push("adj");
        if (/~/.test(s)) f.push("sib");
        if (/^\*$/.test(s)) f.push("all");
        if (/[a-z0-9\])][ ]+[a-z.#*[]/i.test(s.replace(/\s*([>+~])\s*/g, "$1"))) f.push("desc");
        f.forEach(k => { add("t-selec", k === "cls" || k === "id" ? 0.3 : 2.5); key(SELROW[k]); });
        if (/^(a|a:[a-z]+)$/i.test(s)) add("t-enlaces", 0.5);
        if (/^(table|tr|td|th)\b/i.test(s)) add("t-tablas", 1);
      });
      if (sel.split(",").length > 1) { add("t-selec", 2.5); key(SELROW.group); }
      // declaraciones
      body.split(";").forEach(dec => {
        const m = dec.match(/^\s*([a-z-]+)\s*:\s*([\s\S]*?)\s*$/i); if (!m) return;
        const p = m[1].toLowerCase(), v = m[2].toLowerCase();
        let id = cssSec(p);
        if (p === "display") id = /flex/.test(v) ? "t-flex" : "t-display";
        add(id, 1); key(p); if (!look.includes(p)) look.push(p);
        if (p === "display") key(v.split(/\s+/)[0]);
        if (/gradient/.test(v)) { add("t-color", 1); key("linear-gradient"); }
        if (/^(background|background-color)$/.test(p) || p === "color") {
          if (/rgba?\(/.test(v)) key(v.includes("rgba") ? "rgba(" : "rgb(");
          if (/hsla?\(/.test(v)) key(v.includes("hsla") ? "hsla(" : "hsl(");
        }
        if (p === "text-decoration" && /(^|[\s,])a\b/i.test(sel)) add("t-enlaces", 0.8);
        // unidades relativas
        const u = v.replace(/(rgba?|hsla?)\([^)]*\)/g, "").match(/\d(?:\.\d+)?(em|rem|vw|vh|vmin|vmax)\b/g);
        if (u) u.forEach(x => { const un = x.replace(/^[\d.]+/, ""); add("t-unidades", 1.2); key(un); });
        if (/^(width|height|max-width|min-width)$/.test(p) && /%/.test(v)) { add("t-unidades", 0.6); key("%"); }
        // valores con nombre propio (no-repeat, border-box, absolute…): se iluminan si salen en la teoría
        (v.replace(/(rgba?|hsla?|url|linear-gradient)\([^)]*\)/g, "").replace(/\d[a-z%]+/g, " ").match(/[a-z][a-z-]+/g) || []).forEach(w => key(w, "v"));
      });
    });
    if (score["t-selec"] > 3) score["t-selec"] = 3; // en los proyectos, que no tape a lo demás
    return { score, keys, look };
  }

  function fromHtml(code) {
    const score = {}, keys = [], look = [];
    const add = (id, n) => { if (id) score[id] = (score[id] || 0) + n; };
    String(code || "").replace(/<!--[\s\S]*?-->/g, "").replace(/<(!?[a-z0-9]+)([^>]*)>/gi, (_, t, attrs) => {
      t = t.toLowerCase(); add(tagSec(t), 1);
      const w = "<" + t; if (!keys.some(k => k.w === w)) { keys.push({ w, re: new RegExp(reEsc(w) + "(?=[\\s>/])", "i") }); look.push("<" + t + ">"); }
      (attrs.match(/[a-z-]+(?==)/gi) || []).forEach(a => {
        a = a.toLowerCase(); add(ATTRS[a], 0.6);
        if (ATTRS[a] && !keys.some(k => k.w === a)) { keys.push({ w: a, re: new RegExp("(^|[^a-z-])" + a + "(?=[=\"\\s]|$)", "i") }); look.push(a); }
      });
      if (/href\s*=\s*["']#/.test(attrs)) { add("t-enlaces", 1); keys.push({ w: "#sec", re: /href="#/ }); }
      return "";
    });
    return { score, keys, look };
  }

  // Respuesta corta (modo «A memoria»): la trata como CSS si se puede y, si no, la busca en la teoría.
  function fromText(ans, ask) {
    ans = String(ans || "").trim(); const out = { score: {}, keys: [], look: [] };
    const merge = r => { for (const k in r.score) out.score[k] = (out.score[k] || 0) + r.score[k] * 3; r.keys.forEach(k => out.keys.push(k)); r.look.forEach(l => out.look.includes(l) || out.look.push(l)); };
    const a = ans.replace(/\s*\(.*\)$/, "").replace(/…/g, "").trim();
    if (a === "." || a === "#") { out.score["t-selec"] = 3; out.keys.push({ w: a, ...word(a === "." ? SELROW.cls : SELROW.id) }); }
    else if (/^#[0-9a-f]{3,8}$/i.test(a)) { out.score["t-color"] = 3; out.keys.push({ w: "#", ...word("#RRGGBB") }); }
    else if (/^<[a-z]/i.test(a)) merge(fromHtml(a));
    else if (/^[.#*:[]|^[a-z0-9]+(,\s*[a-z0-9]+|\s+[a-z0-9]+|\[[^\]]*\])/i.test(a) && !/:\s/.test(a) && !/^[a-z-]+$/i.test(a)) {
      merge(fromCss(a.replace(/^:/, "a:") + " {}"));
      if (/^:/.test(a)) out.keys.push({ w: a, ...word(a) });
    } else if (/^[a-z-]+\s*:/i.test(a)) merge(fromCss("x{" + a + "}"));
    else if (/^@import/i.test(a)) out.keys.push({ w: "@import", ...word("@import") });
    else a.split(/,\s*|\s+/).filter(Boolean).forEach(t => {
      const tt = t.replace(/\(\)$/, "").toLowerCase();
      if (cssSec(tt) || tt === "display") merge(fromCss("x{" + tt + ":x}"));
      else if (/^[\d.]+(em|rem|vw|vh|vmin|vmax)$|^(em|rem|vw|vh|vmin|vmax)$/.test(tt)) { out.score["t-unidades"] = (out.score["t-unidades"] || 0) + 3; out.keys.push({ w: tt.replace(/^[\d.]+/, ""), ...word(tt.replace(/^[\d.]+/, "")) }); }
      else out.keys.push({ w: tt, ...word(tt), soft: true });
    });
    // palabras de la pregunta que son código de la teoría (content-box, padding, width…)
    (String(ask || "").toLowerCase().match(/[a-z][a-z-]{2,}/g) || []).forEach(t => { if (cssSec(t) || /^(content-box|border-box|inline|block|static)$/.test(t)) { out.score[cssSec(t) || "t-display"] = (out.score[cssSec(t) || "t-display"] || 0) + 1; out.keys.push({ w: t, ...word(t) }); } });
    return out;
  }

  // ---------- elegir apartados ----------
  function articles() { return [...document.querySelectorAll("#theory article.th")]; }
  function pick(opt) {
    const arts = articles(), have = new Set(arts.map(a => a.id));
    const r = opt.lang === "html" ? fromHtml(opt.code) : opt.lang === "text" ? fromText(opt.code, opt.ask) : fromCss(opt.code);
    // las palabras sueltas (sin apartado fijo) puntúan donde aparecen en la teoría
    arts.forEach(a => {
      const codeTxt = [...a.querySelectorAll("code,pre")].map(c => c.textContent).join("\n"), txt = a.textContent;
      r.keys.forEach(k => {
        if (k.soft) { if (k.re.test(codeTxt)) r.score[a.id] = (r.score[a.id] || 0) + 2; else if (k.re.test(txt)) r.score[a.id] = (r.score[a.id] || 0) + 1; }
      });
    });
    // el título del ejercicio también cuenta («Selector de clase» → Selectores, «Colores RGB» → Colores)
    const tw = (String(opt.title || "").toLowerCase().match(/[a-záéíóúñ]{5,}/g) || []);
    if (opt.lang !== "text") arts.forEach(a => { const h = (a.querySelector("h3") || a).textContent.toLowerCase(); if (tw.some(w => h.includes(w))) r.score[a.id] = (r.score[a.id] || 0) + 2; });
    let ids = Object.keys(r.score).filter(id => have.has(id)).sort((x, y) => r.score[y] - r.score[x] || arts.findIndex(a => a.id === x) - arts.findIndex(a => a.id === y));
    if (opt.ids && opt.ids.length) ids = [...opt.ids.filter(id => have.has(id)), ...ids.filter(id => !opt.ids.includes(id))];
    ids = ids.filter((id, k) => k === 0 || (opt.ids || []).includes(id) || r.score[id] >= 0.9).slice(0, 3);
    // para quien empieza de cero: el apartado básico («Qué es CSS…» / «Qué es HTML») siempre a mano, el último
    const base = opt.lang === "html" ? "t-que" : "t-intro";
    if (have.has(base) && !ids.includes(base)) ids.push(base);
    if (!ids.length && arts[0]) ids = [arts[0].id];
    return { ids, keys: r.keys, look: r.look.slice(0, 8) };
  }

  // ---------- iluminar lo importante dentro del apartado ----------
  function highlight(art, keys) {
    const hit = t => keys.some(k => k.re.test(t));
    art.querySelectorAll("tr").forEach(tr => { if (hit([...tr.cells].map(c => c.textContent).join("  "))) tr.classList.add("xp-on"); });
    art.querySelectorAll("pre").forEach(pre => {
      pre.innerHTML = pre.textContent.split("\n").map(l => hit(l) ? `<span class="xp-ln">${esc(l)}</span>` : esc(l)).join("\n");
    });
    art.querySelectorAll(".comp, li").forEach(el => { if (hit(el.textContent)) el.classList.add("xp-on"); });
    art.querySelectorAll(":scope > p").forEach(p => { if ([...p.querySelectorAll("code")].some(c => hit(c.textContent))) p.classList.add("xp-on"); });
  }

  // ---------- la hoja ----------
  const css = document.createElement("style");
  css.textContent = `
.xp-ov{position:fixed;inset:0;z-index:1000;background:#04161d99;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .2s}
.xp-ov.on{opacity:1}
.xp-sh{width:100%;max-width:820px;max-height:min(90vh,900px);display:flex;flex-direction:column;background:var(--bg,#fff);color:var(--ink);border-radius:26px 26px 0 0;box-shadow:0 -10px 40px #0004;transform:translateY(30px);transition:transform .25s cubic-bezier(.2,.8,.2,1);overflow:hidden}
.xp-ov.on .xp-sh{transform:none}
@media (min-width:760px){.xp-ov{align-items:center;padding:24px}.xp-sh{border-radius:26px}}
.xp-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 20px 10px}
.xp-hd small{display:block;font:900 13px Nunito,sans-serif;color:var(--mint-d);text-transform:uppercase;letter-spacing:.06em}
.xp-hd h3{margin:2px 0 0;font-size:20px;line-height:1.2}
.xp-x{flex:none;width:42px;height:42px;border-radius:12px;border:0;background:var(--ice);color:var(--ink);font:800 18px Nunito,sans-serif;cursor:pointer}
.xp-tabs{display:flex;gap:8px;overflow-x:auto;padding:0 20px 10px}
.xp-tabs button{flex:none;min-height:36px;padding:0 14px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:var(--soft);font:800 14px Nunito,sans-serif;cursor:pointer}
.xp-tabs button.on{border-color:var(--mint);background:var(--mint-t);color:var(--mint-d)}
.xp-look{margin:0 20px 10px;padding:10px 14px;border-radius:14px;background:var(--mint-t);color:var(--ink);font-weight:700;font-size:14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.xp-look code{font:600 13px "JetBrains Mono",monospace;background:var(--card);padding:2px 8px;border-radius:7px}
.xp-body{flex:1;overflow-y:auto;padding:4px 20px 8px;overscroll-behavior:contain}
.xp-body .th{margin:0;box-shadow:none}
.xp-body .tb code{white-space:normal;overflow-wrap:anywhere}
@media (max-width:600px){.xp-body{padding:4px 12px 8px}.xp-body .th{padding:16px 14px}.xp-body .tb td{padding:8px 5px}.xp-body .tb td:first-child{width:42%}}
.xp-body .th h3 .imp{font-size:12px}
.xp-body tr.xp-on td{background:color-mix(in srgb,var(--mint) 18%,transparent)}
.xp-body tr.xp-on td:first-child{box-shadow:inset 4px 0 0 var(--mint)}
.xp-body .xp-on:not(tr){background:color-mix(in srgb,var(--mint) 14%,transparent);border-radius:10px;box-shadow:-4px 0 0 var(--mint);padding-left:6px;padding-right:6px}
.xp-body li.xp-on{list-style-position:inside;margin-left:-20px}
.xp-body pre .xp-ln{display:inline-block;min-width:100%;background:#1fbf8640;border-radius:4px;box-shadow:-6px 0 0 #1fbf86;color:#fff}
.xp-ft{padding:12px 20px max(14px,env(safe-area-inset-bottom));border-top:1px solid var(--line);display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.xp-ft p{flex:1 1 220px;margin:0;font-size:13px;color:var(--soft)}
.xp-ft .btn{flex:0 1 auto;min-width:180px}
.xp-btn::before{content:"📖 "}`;
  document.head.appendChild(css);

  let ov = null, last = null, keyH = null;
  function close() {
    if (!ov) return;
    const o = ov; ov = null; o.classList.remove("on");
    document.documentElement.style.overflow = "";
    document.removeEventListener("keydown", keyH, true);
    setTimeout(() => o.remove(), reduced ? 0 : 220);
    if (last && last.focus) try { last.focus({ preventScroll: true }); } catch (e) {}
  }

  function open(opt) {
    if (ov) close();
    const { ids, keys, look } = pick(opt || {});
    const arts = Object.fromEntries(articles().map(a => [a.id, a]));
    const name = id => { const h = arts[id] && arts[id].querySelector("h3"); return h ? h.firstChild.textContent.trim() : id; };
    last = document.activeElement;
    ov = document.createElement("div"); ov.className = "xp-ov";
    ov.innerHTML = `<div class="xp-sh" role="dialog" aria-modal="true" aria-labelledby="xpTitle">
      <div class="xp-hd"><div><small>📖 Te lo explico</small><h3 id="xpTitle">${esc(name(ids[0]))}</h3></div><button type="button" class="xp-x" data-xclose aria-label="Cerrar">✕</button></div>
      ${ids.length > 1 ? `<div class="xp-tabs" role="tablist">${ids.map((id, k) => `<button type="button" role="tab" data-xid="${id}" class="${k ? "" : "on"}" aria-selected="${!k}">${esc(name(id))}</button>`).join("")}</div>` : ""}
      ${look.length ? `<div class="xp-look">👀 Para ${esc(opt.title ? "«" + opt.title + "»" : "esto")} fíjate en: ${look.map(l => `<code>${esc(l)}</code>`).join("")}</div>` : ""}
      <div class="xp-body" id="xpBody"></div>
      <div class="xp-ft"><p>Lo resaltado con una barra a la izquierda es lo que necesitas para este ejercicio.</p><button type="button" class="btn" data-xclose>¡Entendido, a por ello!</button></div>
    </div>`;
    document.body.appendChild(ov);
    document.documentElement.style.overflow = "hidden";
    const body = ov.querySelector("#xpBody");
    function show(id) {
      const src = arts[id]; if (!src) return;
      const a = src.cloneNode(true); a.removeAttribute("id"); a.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
      a.querySelectorAll(".sim,.term,script").forEach(e => e.remove());
      a.style.display = "block";
      highlight(a, keys);
      body.innerHTML = ""; body.appendChild(a); body.scrollTop = 0;
      ov.querySelector("#xpTitle").textContent = name(id);
      ov.querySelectorAll(".xp-tabs button").forEach(b => { const on = b.dataset.xid === id; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      const first = a.querySelector(".xp-on, .xp-ln");
      if (first) requestAnimationFrame(() => { const r = first.getBoundingClientRect(), br = body.getBoundingClientRect(); if (r.top - br.top > br.height * 0.55) body.scrollTop += r.top - br.top - 60; });
    }
    show(ids[0]);
    ov.addEventListener("click", e => {
      if (e.target === ov || e.target.closest("[data-xclose]")) return close();
      const t = e.target.closest("[data-xid]"); if (t) show(t.dataset.xid);
    });
    keyH = e => {
      if (!ov) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === "Enter" && !(e.target.closest && e.target.closest("button"))) { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key === "Tab") { // el foco se queda dentro de la hoja
        const f = [...ov.querySelectorAll("button")]; if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", keyH, true);
    requestAnimationFrame(() => { if (ov) { ov.classList.add("on"); ov.querySelector(".xp-x").focus({ preventScroll: true }); } });
  }

  window.addEventListener("hashchange", () => close()); // al cambiar de pestaña se cierra
  window.EXPLICA = { open, close, pick, isOpen: () => !!ov };
})();

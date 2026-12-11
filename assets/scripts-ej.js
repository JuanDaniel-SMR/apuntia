// Apuntia · ejercicios de Shell Scripts: escribes el script, lo ejecutas en una terminal de mentira y se comprueba solo.
// Necesita assets/bash.js (MiniBash). La página define window.SCRIPTS = { id, items: [...] } y tiene <div id="scriptsEj"></div>.
// Cada ejercicio: { t, sec, enun, start, sol, hint, run (argumentos de ejemplo), teoria: ["t-…"], need: [{ re, m }],
//   tests: [{ args: [], in: [], has: [], not: [], re, code, files: { "ruta": true | false | "texto que contiene" }, m }] }
(function (G) {
  const norm = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[ \t]+/g, " ");
  function fsOf(it, src, t) {
    const fs = G.MiniBash.baseFS();
    const extra = Object.assign({}, it.fs || {}, t && t.fs && G.SCRIPTS && G.SCRIPTS.fsx ? G.SCRIPTS.fsx[t.fs] : {});
    Object.entries(extra).forEach(([p, v]) => { if (v === null) Object.keys(fs).forEach(k => { if (k === p || k.startsWith(p + "/")) delete fs[k]; }); else fs[p] = typeof v === "string" ? { c: v } : v; });
    fs["/home/alumno/script.sh"] = { c: src, m: "x" };
    return fs;
  }
  // ---------- COMPROBAR ----------
  async function runTest(it, t, src) {
    let out = ""; const q = (t.in || []).slice();
    const io = { test: true, out: s => out += s, err: s => { out += s; }, clear() {}, read: async p => { const v = q.length ? q.shift() : null; out += p + (v == null ? "" : v + "\n"); return v; } };
    const sh = new G.MiniBash({ args: t.args || [], io, fs: fsOf(it, src, t), maxSteps: 40000 });
    const status = await sh.run(src);
    const fails = [];
    const N = norm(out);
    (t.has || []).forEach(h => { if (!N.includes(norm(h))) fails.push(`que salga «${h}»`); });
    (t.not || []).forEach(h => { if (N.includes(norm(h))) fails.push(`que NO salga «${h}»`); });
    if (t.re && !new RegExp(t.re, "i").test(N)) fails.push(t.reM || "el orden o el formato de la salida");
    if (t.code != null && status !== t.code) fails.push(`que termine con «exit ${t.code}» (ha terminado con ${status})`);
    Object.entries(t.files || {}).forEach(([p, want]) => {
      const e = sh.fs[sh.abs(p)], short = p.replace("/home/alumno/", "");
      if (want === true && !e) fails.push(`que exista «${short}»`);
      else if (want === false && e) fails.push(`que ya NO exista «${short}»`);
      else if (typeof want === "string" && (!e || e.d || !norm(e.c).includes(norm(want)))) fails.push(`que «${short}» contenga «${want}»`);
    });
    if (q.length && t.allIn !== false && !sh.halted) fails.push(`que el script pida todos los datos (le sobran: ${q.map(x => `«${x}»`).join(", ")})`);
    if (sh.halted) fails.push("que el script termine (se ha quedado en un bucle)");
    return { ok: !fails.length, fails, out, status };
  }
  G.ScriptCheck = runTest;
  if (typeof document === "undefined") return;
  const E = G.SCRIPTS, box = document.getElementById("scriptsEj");
  if (!E || !box || !G.MiniBash) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "apuntia.ej";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const done = () => load()[E.id] || {};
  const draftKey = i => KEY + "." + E.id + "." + i;
  const items = E.items;
  const LIBRE = { t: "Terminal libre", libre: true, enun: "Escribe el script que quieras y ejecútalo. Aquí no se comprueba nada: es para probar.", start: "#!/bin/bash\n# Prueba lo que quieras\nread -p \"¿Cómo te llamas? \" NOMBRE\necho \"Hola, $NOMBRE\"\n" };

  const css = document.createElement("style");
  css.textContent = `
.sx-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:0 0 18px}
.sx-bar{flex:1;min-width:200px;height:14px;border-radius:9px;background:var(--ice);overflow:hidden}
.sx-bar i{display:block;height:100%;background:var(--mint);border-radius:9px;transition:width .4s}
.sx-count{font:900 15px Nunito,sans-serif;color:var(--mint-d)}
.sx-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-size:20px;margin:24px 0 10px}.sx-h small{font:700 13px Nunito,sans-serif;color:var(--soft)}
.sx-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
.sx-card{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center;text-align:left;padding:14px 16px;border:2px solid var(--line);border-bottom-width:4px;border-radius:18px;background:var(--card);color:var(--ink);font:inherit;cursor:pointer}
.sx-card:active{transform:translateY(2px);border-bottom-width:2px}
.sx-card b{display:block;font:800 16px Nunito,sans-serif;line-height:1.25}.sx-card small{color:var(--soft);font-weight:700}
.sx-n{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--mint-t);color:var(--mint-d);font:900 15px Nunito,sans-serif}
.sx-card.ok .sx-n{background:var(--mint);color:#fff}
.sx-card.pro{border-color:color-mix(in srgb,var(--mint) 55%,var(--line));background:linear-gradient(135deg,var(--mint-t),var(--card) 70%)}
.sx-card.libre{border-style:dashed}.sx-card.libre .sx-n{background:#04161d;color:#4fd69a;font-family:"JetBrains Mono",monospace}
.sx-back{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:0;border-radius:12px;background:var(--ice);color:var(--ink);font:800 14px Nunito,sans-serif;cursor:pointer;margin-bottom:14px}
.sx-enun{border:2px solid var(--line);border-radius:18px;padding:16px 18px;background:var(--card);margin-bottom:14px}
.sx-enun h3{font-size:20px;margin:0 0 6px}.sx-enun p{margin:6px 0 0;font-size:16px}.sx-enun ul{margin:6px 0 0;padding-left:20px}
.sx-enun code,.sx-r code{font:600 13.5px "JetBrains Mono",monospace;background:var(--ice);padding:1px 6px;border-radius:6px}
.sx-enun pre{font:13px/1.5 "JetBrains Mono",monospace;background:#04161d;color:#d6f2ea;border-radius:12px;padding:10px 12px;margin:8px 0 0;overflow:auto;white-space:pre}
.sx-tag{display:inline-block;padding:3px 10px;border-radius:8px;background:var(--mint);color:#fff;font:900 12px Nunito,sans-serif;text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px}
.sx-work{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}
@media (max-width:860px){.sx-work{grid-template-columns:minmax(0,1fr)}}
.sx-pane{border:2px solid var(--line);border-radius:18px;overflow:hidden;background:#04161d;display:flex;flex-direction:column}
.sx-pane>.sx-ph{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;font:800 13px Nunito,sans-serif;color:var(--soft);background:var(--ice)}
.sx-ed{display:grid;grid-template-columns:auto minmax(0,1fr);min-height:300px;max-height:62vh}
.sx-gut{margin:0;padding:12px 8px 12px 10px;text-align:right;color:#4d7280;background:#061e27;font:14px/1.6 "JetBrains Mono",ui-monospace,monospace;user-select:none;overflow:hidden;white-space:pre}
.sx-gut b{color:#ff7aa0;font-weight:700;background:#ff2e7e33;border-radius:4px;padding:0 3px}
.sx-code{width:100%;min-height:300px;border:0;resize:none;padding:12px 14px;background:#04161d;color:#d6f2ea;font:14px/1.6 "JetBrains Mono",ui-monospace,monospace;tab-size:2;outline:none;white-space:pre;overflow:auto;caret-color:#4fd69a}
.sx-code:focus-visible{box-shadow:inset 0 0 0 2px var(--mint)}
.sx-keys{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;background:#061e27;border-top:1px solid #ffffff14;scrollbar-width:none}
.sx-keys button{flex:none;min-width:38px;min-height:36px;border-radius:9px;border:1px solid #ffffff26;background:#ffffff0d;color:#d6f2ea;font:600 14px "JetBrains Mono",monospace;padding:0 9px}
.sx-keys button:active{background:#ffffff26}
.sx-args{display:flex;align-items:center;gap:6px;padding:10px 12px;background:#061e27;border-bottom:1px solid #ffffff14;font:13.5px "JetBrains Mono",monospace;color:#4fd69a;flex-wrap:wrap}
.sx-args span{color:#9cbcc9;white-space:nowrap}
.sx-args input{flex:1;min-width:120px;background:#ffffff0d;border:1px solid #ffffff26;border-radius:8px;color:#fff;font:13.5px "JetBrains Mono",monospace;padding:6px 8px;outline:none}
.sx-args input:focus{border-color:#4fd69a}
.sx-term{margin:0;min-height:240px;max-height:52vh;overflow:auto;padding:12px 14px;color:#d6f2ea;font:13.5px/1.55 "JetBrains Mono",ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;cursor:text}
.sx-term .e{color:#ff8fae}.sx-term .p{color:#4fd69a}.sx-term .d{color:#6f8f9b}.sx-term .u{color:#ffd166}
.sx-term input{background:transparent;border:0;outline:none;color:#ffd166;font:inherit;width:60%;min-width:120px;padding:0;caret-color:#ffd166}
.sx-files{padding:10px 14px;border-top:1px solid #ffffff14;color:#9cbcc9;font:12.5px/1.6 "JetBrains Mono",monospace;background:#061e27}
.sx-files b{color:#d6f2ea;font-weight:600}.sx-files .dir{color:#7aa8ff}.sx-files .nw{color:#4fd69a}
.sx-acts{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.sx-acts .btn{flex:1;min-width:140px}
.sx-run{background:#0a8a55!important}
.sx-res{display:grid;gap:8px;margin-top:4px}
.sx-r{padding:10px 14px;border-radius:14px;font-weight:700;font-size:15px}
.sx-r>div{display:flex;gap:10px;align-items:flex-start}
.sx-r.y{background:color-mix(in srgb,var(--mint) 16%,transparent);color:var(--mint-d)}
.sx-r.n{background:color-mix(in srgb,#e5484d 13%,transparent);color:#c23439}
.sx-r i{font-style:normal;font-weight:900}
.sx-r details{margin-top:8px;color:var(--ink);font-weight:600}
.sx-r summary{cursor:pointer;font-size:14px}
.sx-r pre{background:#04161d;color:#d6f2ea;border-radius:10px;padding:10px 12px;margin:6px 0 0;font:12.5px/1.5 "JetBrains Mono",monospace;white-space:pre-wrap;max-height:240px;overflow:auto}
.sx-r .x{font-size:13.5px;color:var(--soft);font-weight:600;margin:6px 0 0}
.sx-hint{background:#fff6d8;color:#7a5200;border-radius:14px;padding:12px 14px;font-weight:700;margin-top:10px}
.sx-sol pre{background:#04161d;color:#d6f2ea;border-radius:14px;padding:12px 14px;overflow:auto;font:13.5px/1.6 "JetBrains Mono",monospace;margin:6px 0 0}
.sx-win{text-align:center;padding:16px;border-radius:18px;background:var(--mint);color:#fff;font:900 20px Nunito,sans-serif;margin-top:12px}
.sx-note{font-size:13px;color:var(--soft);margin:8px 2px 0}`;
  document.head.appendChild(css);

  let cur = -1, tries = 0, running = null;
  const secs = [...new Set(items.map(it => it.sec))];

  // ---------- LISTA ----------
  function card(it, i, D) {
    const n = items.filter(x => x.sec === it.sec).indexOf(it) + 1;
    return `<button type="button" class="sx-card ${D[i] ? "ok" : ""} ${it.pro ? "pro" : ""}" data-i="${i}"><span class="sx-n">${D[i] ? "✓" : n}</span><span><b>${esc(it.t)}</b><small>${D[i] ? "Hecho" : it.pro ? "Tipo examen" : "Sin hacer"}</small></span></button>`;
  }
  function list() {
    stopRun(); cur = -1;
    const D = done(), n = items.filter((_, i) => D[i]).length;
    box.innerHTML = `<div class="sx-top"><div class="sx-bar"><i style="width:${n / items.length * 100}%"></i></div><span class="sx-count">${n} / ${items.length} hechos</span></div>
      <div class="sx-list"><button type="button" class="sx-card libre" data-i="-2"><span class="sx-n">$_</span><span><b>Terminal libre</b><small>Prueba cualquier script</small></span></button></div>
      ${secs.map(s => { const its = items.map((it, i) => [it, i]).filter(([it]) => it.sec === s); const hd = its.filter(([, i]) => D[i]).length;
        return `<h3 class="sx-h">${esc(s)} <small>${hd} de ${its.length}</small></h3><div class="sx-list">${its.map(([it, i]) => card(it, i, D)).join("")}</div>`; }).join("")}`;
  }

  // ---------- EDITOR ----------
  function open(i) {
    stopRun(); cur = i; tries = 0;
    const it = i === -2 ? LIBRE : items[i];
    let start = it.start || "#!/bin/bash\n\n";
    try { const d = localStorage.getItem(draftKey(i === -2 ? "libre" : i)); if (d != null) start = d; } catch (e) {}
    box.innerHTML = `<button type="button" class="sx-back" data-back>‹ Todos los ejercicios</button>
      <div class="sx-enun">${it.pro ? `<span class="sx-tag">Tipo examen</span>` : ""}<h3>${esc(it.t)}</h3>${it.enun.startsWith("<") ? it.enun : `<p>${it.enun}</p>`}</div>
      <div class="sx-work">
        <div class="sx-pane"><div class="sx-ph"><span>script.sh</span><small>se guarda solo · Ctrl+Enter ejecuta</small></div>
          <div class="sx-ed"><pre class="sx-gut" id="sxGut" aria-hidden="true">1</pre><textarea class="sx-code" id="sxCode" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Escribe tu script">${esc(start)}</textarea></div>
          <div class="sx-keys" id="sxKeys">${["$", '"', "[ ]", "[[ ]]", "{ }", "( )", "$(( ))", "|", ";", "&&", "||", ">", "#", "-", "=", "'", "~", "*", "\\n"].map(k => `<button type="button" data-k="${esc(k)}">${esc(k)}</button>`).join("")}</div>
        </div>
        <div class="sx-pane"><div class="sx-ph"><span>Terminal</span><small>cada ejecución empieza con la carpeta limpia</small></div>
          <label class="sx-args"><span>alumno@smr-pc:~$ ./script.sh</span><input id="sxArgs" value="${esc(it.run || "")}" placeholder="parámetros (opcional)" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Parámetros del script"></label>
          <pre class="sx-term" id="sxTerm"><span class="d">Pulsa «Ejecutar» para probar tu script.${it.libre ? "" : "\nCuando funcione, pulsa «Comprobar»."}</span></pre>
          <div class="sx-files" id="sxFiles" hidden></div>
        </div>
      </div>
      <div class="sx-acts"><button type="button" class="btn sx-run" data-run id="sxRun">▶ Ejecutar</button>${it.libre ? "" : `<button type="button" class="btn" data-check>Comprobar</button><button type="button" class="btn ghost" style="color:var(--ink)" data-hint>Pista</button>`}${!it.libre && window.EXPLICA && it.teoria ? `<button type="button" class="btn ghost" style="color:var(--ink)" data-explica>Explícamelo</button>` : ""}</div>
      <div id="sxOut"></div>`;
    const ta = document.getElementById("sxCode"), gut = document.getElementById("sxGut");
    const lines = () => { const n = ta.value.split("\n").length; gut.innerHTML = Array.from({ length: n }, (_, k) => String(k + 1)).join("\n"); };
    lines();
    let tm;
    ta.addEventListener("input", () => { lines(); clearTimeout(tm); tm = setTimeout(() => { try { localStorage.setItem(draftKey(cur === -2 ? "libre" : cur), ta.value); } catch (e) {} }, 300); });
    ta.addEventListener("scroll", () => { gut.scrollTop = ta.scrollTop; });
    ta.addEventListener("keydown", e => {
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input")); }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runInteractive(); }
      else if (e.key === "Enter") {
        const s = ta.selectionStart, ln = ta.value.slice(0, s).split("\n").pop(); let ind = ln.match(/^\s*/)[0];
        if (/(\bthen|\bdo|\belse|\{|\bin|\))\s*$/.test(ln) && !/;;\s*$/.test(ln)) ind += "  ";
        e.preventDefault(); ta.setRangeText("\n" + ind, s, ta.selectionEnd, "end"); ta.dispatchEvent(new Event("input"));
      }
    });
    document.getElementById("sxKeys").addEventListener("click", e => {
      const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k;
      const ins = { "[ ]": ["[ ", " ]"], "[[ ]]": ["[[ ", " ]]"], "{ }": ["{ ", " }"], "( )": ["(", ")"], "$(( ))": ["$(( ", " ))"], '"': ['"', '"'], "'": ["'", "'"], "\\n": ["\\n", ""] }[k] || [k, ""];
      const s = ta.selectionStart, sel = ta.value.slice(s, ta.selectionEnd);
      ta.setRangeText(ins[0] + sel + ins[1], s, ta.selectionEnd, "end"); const pos = s + ins[0].length + sel.length; ta.setSelectionRange(pos, pos);
      ta.focus(); ta.dispatchEvent(new Event("input"));
    });
    document.getElementById("sxArgs").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); runInteractive(); } });
    window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 90);
  }
  const code = () => document.getElementById("sxCode").value;
  function markLine(n) {
    const gut = document.getElementById("sxGut"); if (!gut) return;
    const k = code().split("\n").length;
    gut.innerHTML = Array.from({ length: k }, (_, j) => j + 1 === n ? `<b>${j + 1}</b>` : String(j + 1)).join("\n");
  }
  // Divide los parámetros como lo haría la terminal (respeta comillas)
  function splitArgs(s) {
    const out = []; let cur = "", q = null, any = false;
    for (const c of s) {
      if (q) { if (c === q) q = null; else cur += c; continue; }
      if (c === '"' || c === "'") { q = c; any = true; continue; }
      if (/\s/.test(c)) { if (cur || any) out.push(cur); cur = ""; any = false; continue; }
      cur += c;
    }
    if (cur || any) out.push(cur);
    return out;
  }
  function filesView(sh, before) {
    const el = document.getElementById("sxFiles"); if (!el) return;
    const ks = sh.kids("/home/alumno");
    el.hidden = false;
    el.innerHTML = `<b>~ (tu carpeta) después de ejecutar:</b> ` + ks.map(k => { const p = "/home/alumno/" + k, d = sh.fs[p].d, nw = !before.has(p); return `<span class="${d ? "dir" : ""} ${nw ? "nw" : ""}">${esc(k)}${d ? "/" : ""}${nw ? "✦" : ""}</span>`; }).join("  ") + (ks.some(k => !before.has("/home/alumno/" + k)) ? `<br><span class="nw">✦ = nuevo</span>` : "");
  }

  // ---------- EJECUTAR (interactivo) ----------
  function stopRun() { if (running) { running.sh.stop(); if (running.pending) running.pending(null); running = null; } }
  async function runInteractive() {
    if (running) { stopRun(); return; }
    const it = cur === -2 ? LIBRE : items[cur];
    const term = document.getElementById("sxTerm"), btn = document.getElementById("sxRun"); if (!term) return;
    document.getElementById("sxOut").innerHTML = "";
    const args = splitArgs(document.getElementById("sxArgs").value);
    term.innerHTML = `<span class="p">alumno@smr-pc:~$</span> ./script.sh${args.length ? " " + esc(document.getElementById("sxArgs").value.trim()) : ""}\n`;
    const syn = MiniBash.parse(code()); markLine(syn ? syn.line : 0);
    const fs = fsOf(it, code()), before = new Set(Object.keys(fs));
    const add = (s, cls) => { const sp = document.createElement("span"); if (cls) sp.className = cls; sp.textContent = s; term.appendChild(sp); term.scrollTop = term.scrollHeight; };
    const io = {
      out: s => add(s), err: s => add(s, "e"), clear: () => { term.innerHTML = ""; },
      read: prompt => new Promise(res => {
        if (prompt) add(prompt);
        const inp = document.createElement("input"); inp.setAttribute("aria-label", "Escribe y pulsa Intro"); inp.autocapitalize = "off"; inp.autocomplete = "off"; inp.spellcheck = false;
        term.appendChild(inp); inp.focus({ preventScroll: true }); term.scrollTop = term.scrollHeight;
        const fin = v => { inp.remove(); if (v != null) add(v + "\n", "u"); if (run) run.pending = null; res(v); };
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); fin(inp.value); } else if (e.key === "c" && e.ctrlKey) { e.preventDefault(); stopRun(); } });
        if (run) run.pending = v => { inp.remove(); res(v); };
      })
    };
    term.onclick = () => { const i = term.querySelector("input"); if (i) i.focus(); };
    const sh = new MiniBash({ args, io, fs });
    const run = running = { sh, pending: null };
    btn.textContent = "■ Detener"; btn.classList.remove("sx-run"); btn.style.background = "#c23439";
    const status = await sh.run(code());
    if (running === run) running = null;
    add(`\n[fin · código de salida ${status}]`, "d");
    btn.textContent = "▶ Ejecutar"; btn.classList.add("sx-run"); btn.style.background = "";
    filesView(sh, before);
  }

  const cmdLine = t => "./script.sh" + (t.args || []).map(a => " " + (/\s/.test(a) || a === "" ? `"${a}"` : a)).join("");
  async function check() {
    const it = items[cur]; if (!it) return;
    const outEl = document.getElementById("sxOut");
    const syn = MiniBash.parse(code());
    if (syn) { markLine(syn.line); outEl.innerHTML = `<div class="sx-res"><div class="sx-r n"><div><i>✗</i><span>Tu script tiene un error en la línea ${syn.line}: ${esc(syn.msg)}</span></div></div></div>`; window.APX && APX.play("bad"); return; }
    markLine(0);
    const res = [];
    const src = code().replace(/^\s*#.*$/gm, "");
    (it.need || []).forEach(n => res.push({ ok: new RegExp(n.re).test(src), m: n.m }));
    for (const t of it.tests) {
      const r = await runTest(it, t, code());
      res.push({ ok: r.ok, m: t.m || `${cmdLine(t)}${(t.in || []).length ? " escribiendo " + t.in.map(x => `«${x}»`).join(", ") : ""}`, t, r });
    }
    const all = res.every(r => r.ok);
    tries++;
    outEl.innerHTML = `<div class="sx-res">${res.map(x => `<div class="sx-r ${x.ok ? "y" : "n"}"><div><i>${x.ok ? "✓" : "✗"}</i><span>${esc(x.m)}</span></div>${!x.ok && x.r ? `<p class="x">Faltaba: ${x.r.fails.map(esc).join(" · ")}</p><details${res.filter(y => !y.ok).indexOf(x) === 0 ? " open" : ""}><summary>Ver lo que ha salido en la terminal</summary><pre><span style="color:#4fd69a">$ ${esc(cmdLine(x.t))}</span>\n${esc(x.r.out.length > 3000 ? x.r.out.slice(0, 3000) + "\n…" : x.r.out) || "(no ha escrito nada)"}</pre></details>` : ""}</div>`).join("")}</div>
      ${all ? `<div class="sx-win">¡Correcto! +15 XP</div><div class="sx-acts">${cur < items.length - 1 ? `<button type="button" class="btn" data-next>Siguiente ejercicio</button>` : ""}<button type="button" class="btn ghost" style="color:var(--ink)" data-back>Ver todos</button></div>`
        : tries >= 2 ? `<details class="sx-sol"><summary style="cursor:pointer;font-weight:800">Ver una solución</summary><pre>${esc(it.sol)}</pre><p class="sx-note">Hay muchas formas de hacerlo bien: esta es solo una.</p></details>` : ""}`;
    if (all) {
      const D = load(); D[E.id] = D[E.id] || {}; const first = !D[E.id][cur]; D[E.id][cur] = Date.now(); save(D);
      if (window.APX) { try { APX.play(first ? "win" : "ok"); if (first) APX.confetti(false); } catch (e) {} }
      if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
    } else if (window.APX) { try { APX.play("bad"); } catch (e) {} }
  }

  box.addEventListener("click", e => {
    const c = e.target.closest("[data-i]"); if (c) return open(+c.dataset.i);
    if (e.target.closest("[data-back]")) { list(); window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 90); return; }
    if (e.target.closest("[data-run]")) return runInteractive();
    if (e.target.closest("[data-check]")) return check();
    if (e.target.closest("[data-next]")) return open(cur + 1);
    if (e.target.closest("[data-explica]") && window.EXPLICA) { const it = items[cur]; return EXPLICA.open({ lang: "text", code: it.sol, ask: it.t, ids: it.teoria, title: it.t }); }
    if (e.target.closest("[data-hint]")) {
      const out = document.getElementById("sxOut"); if (out.querySelector(".sx-hint")) return;
      out.insertAdjacentHTML("afterbegin", `<div class="sx-hint">💡 ${items[cur].hint}</div>`);
    }
  });
  addEventListener("hashchange", () => { if (location.hash !== "#codigo") stopRun(); });
  list();
})(typeof window !== "undefined" ? window : globalThis);

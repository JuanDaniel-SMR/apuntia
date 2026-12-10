// Apuntia · vista "Práctica": prácticas del Moodle y vídeos del canal.
// Cada página define window.PRACTICA = { course, items: [...], videos: [...] } y tiene un <div id="practica"></div>.
(function () {
  const P = window.PRACTICA; const box = document.getElementById("practica");
  if (!P || !box) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = document.createElement("style");
  css.textContent = `
.pr-seg{display:inline-grid;grid-auto-flow:column;gap:4px;background:var(--ice);border-radius:16px;padding:5px;margin:4px 0 22px}
.pr-seg button{min-height:42px;padding:0 18px;border:0;border-radius:12px;background:transparent;color:var(--soft);font:800 15px Nunito,sans-serif;cursor:pointer}
.pr-seg button.on{background:var(--card);color:var(--ink);box-shadow:0 2px 0 var(--line)}
.pr-seg b{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:8px;background:var(--mint-t);color:var(--mint-d);font-size:12px;margin-left:6px;padding:0 5px}
.pr-list{display:grid;gap:12px}
.pr-item{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;padding:16px 18px;border:2px solid var(--line);border-bottom-width:4px;border-radius:20px;background:var(--card)}
.pr-n{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:var(--mint-t);color:var(--mint-d);font:900 16px Nunito,sans-serif}
.pr-item h3{font-size:18px;margin:2px 0 4px}
.pr-item p{margin:0 0 10px;color:var(--soft);font-size:15px}
.pr-files{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.pr-file{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:10px;background:var(--ice);font-size:13px;font-weight:800;color:var(--ink)}
.pr-acts{display:flex;flex-wrap:wrap;gap:8px}
.pr-acts a{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:12px;border:2px solid var(--line);border-bottom-width:4px;background:var(--card);color:var(--ink);font:800 14px Nunito,sans-serif;text-decoration:none}
.pr-acts a.yt{background:#ff0033;border-color:#c40028;color:#fff}
.pr-acts a:active{transform:translateY(2px);border-bottom-width:2px}
.pr-note{background:var(--ice);border-radius:16px;padding:12px 16px;color:var(--soft);font-size:14px;margin-bottom:16px}
.pr-vids{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:14px}
.pr-v{border:2px solid var(--line);border-bottom-width:4px;border-radius:20px;overflow:hidden;background:var(--card)}
.pr-play{position:relative;display:block;width:100%;aspect-ratio:16/9;border:0;padding:0;cursor:pointer;background:#000}
.pr-play img{width:100%;height:100%;object-fit:cover;display:block}
.pr-play i{position:absolute;inset:0;margin:auto;width:68px;height:48px;border-radius:14px;background:#ff0033;display:grid;place-items:center;box-shadow:0 6px 18px #0005}
.pr-play i::after{content:"";border-left:18px solid #fff;border-top:11px solid transparent;border-bottom:11px solid transparent;margin-left:4px}
.pr-play iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.pr-v div{padding:12px 14px}
.pr-v h3{font-size:16px;line-height:1.25;margin:0 0 4px}
.pr-v small{color:var(--soft);font-weight:700}
.pr-empty{text-align:center;padding:34px 16px;color:var(--soft);border:2px dashed var(--line);border-radius:20px}`;
  document.head.appendChild(css);

  const items = P.items || [], vids = P.videos || [];
  const vidById = {}; vids.forEach(v => vidById[v.id] = v);
  let tab = location.hash === "#videos" ? "v" : "p";

  function render() {
    box.innerHTML = `
      <div class="pr-seg" role="tablist"><button type="button" data-t="p" class="${tab === "p" ? "on" : ""}">Prácticas<b>${items.length}</b></button><button type="button" data-t="v" class="${tab === "v" ? "on" : ""}">Vídeos<b>${vids.length}</b></button></div>
      ${tab === "p" ? `
        <div class="pr-note">Los enunciados y PDFs están en el Moodle de ${esc(P.course || "la asignatura")}: para abrirlos tienes que haber iniciado sesión en Moodle Centros.</div>
        <div class="pr-list">${items.map((it, i) => `
          <article class="pr-item"><span class="pr-n">${i + 1}</span><div>
            <h3>${esc(it.t)}</h3><p>${esc(it.d)}</p>
            ${it.files && it.files.length ? `<div class="pr-files">${it.files.map(f => `<span class="pr-file">${/\.pdf$/i.test(f) ? "PDF" : f.split(".").pop().toUpperCase()} · ${esc(f.replace(/\.[^.]+$/, ""))}</span>`).join("")}</div>` : ""}
            <div class="pr-acts"><a href="${esc(it.url)}" target="_blank" rel="noopener">Abrir en Moodle</a>${it.video && vidById[it.video] ? `<a class="yt" href="#videos" data-v="${it.video}">Ver mi vídeo</a>` : ""}</div>
          </div></article>`).join("")}</div>`
      : vids.length ? `<div class="pr-vids">${vids.map(v => `
          <article class="pr-v" id="v-${v.id}"><button type="button" class="pr-play" data-play="${v.id}" aria-label="Reproducir ${esc(v.t)}"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy"><i></i></button>
            <div><h3>${esc(v.t)}</h3><small>${esc(v.dur)} · <a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener" style="color:inherit">Abrir en YouTube</a></small></div></article>`).join("")}</div>`
      : `<div class="pr-empty">Todavía no hay vídeos de este tema.</div>`}`;
  }
  box.addEventListener("click", e => {
    const t = e.target.closest("[data-t]"); if (t) { tab = t.dataset.t; render(); return; }
    const go = e.target.closest("[data-v]"); if (go) { e.preventDefault(); tab = "v"; render(); const el = document.getElementById("v-" + go.dataset.v); if (el) { el.scrollIntoView({ block: "center" }); el.querySelector(".pr-play").click(); } return; }
    const p = e.target.closest("[data-play]");
    if (p && !p.querySelector("iframe")) p.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${p.dataset.play}?autoplay=1&rel=0" title="Vídeo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  });
  render();
})();

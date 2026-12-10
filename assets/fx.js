// Apuntia · efectos de los tests: +XP al acertar, avisos de racha, temblor al fallar y confeti al aprobar.
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = document.createElement("style");
  css.textContent = `
.apx-xp{position:fixed;z-index:60;pointer-events:none;font:900 20px Nunito,sans-serif;color:#e0a21c;text-shadow:0 2px 0 #fff;animation:apxUp 1s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes apxUp{0%{opacity:0;transform:translate(-50%,6px) scale(.8)}20%{opacity:1;transform:translate(-50%,-6px) scale(1.1)}100%{opacity:0;transform:translate(-50%,-48px) scale(1)}}
.apx-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));z-index:60;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:16px;background:#1d2b33;color:#fff;font:900 16px Nunito,sans-serif;box-shadow:0 8px 24px #0003;animation:apxToast 2.2s cubic-bezier(.2,.8,.2,1) forwards;white-space:nowrap}
.apx-toast svg{flex:none}
@keyframes apxToast{0%{opacity:0;transform:translate(-50%,20px)}12%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,10px)}}
.apx-shake{animation:apxShake .35s}
@keyframes apxShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}
.apx-pop{animation:apxPop .3s}
@keyframes apxPop{50%{transform:scale(1.02)}}
.apx-conf{position:fixed;inset:0;z-index:55;pointer-events:none;width:100%;height:100%}
.apx-earn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:12px;background:#fff6dc;color:#a87300;font:900 15px Nunito,sans-serif;margin-top:12px}`;
  document.head.appendChild(css);

  const flame = '<svg width="18" height="20" viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 0-6 1-9Z" fill="#ff8a3d"/></svg>';
  const bolt = '<svg width="16" height="20" viewBox="0 0 18 22" aria-hidden="true"><path d="M11 1 2 13h6l-1 8 9-12h-6l1-8Z" fill="#e0a21c"/></svg>';

  function toast(html) {
    document.querySelectorAll(".apx-toast").forEach(t => t.remove());
    const t = document.createElement("div"); t.className = "apx-toast"; t.innerHTML = html;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2300);
  }
  function float(el, text) {
    if (!el || reduced) return;
    const r = el.getBoundingClientRect(), f = document.createElement("div");
    f.className = "apx-xp"; f.textContent = text;
    f.style.left = (r.left + r.width - 50) + "px"; f.style.top = (r.top + 4) + "px";
    document.body.appendChild(f); setTimeout(() => f.remove(), 1000);
  }
  function anim(el, cls) { if (!el || reduced) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function confetti(big) {
    if (reduced) return;
    const c = document.createElement("canvas"); c.className = "apx-conf"; document.body.appendChild(c);
    const W = c.width = innerWidth * devicePixelRatio, H = c.height = innerHeight * devicePixelRatio, x = c.getContext("2d");
    const cols = ["#1fbf86", "#ffc23d", "#2e8bff", "#ef4579", "#ff8a3d"];
    const P = Array.from({ length: big ? 180 : 90 }, () => ({
      x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 26 * devicePixelRatio, vy: (-Math.random() * 22 - 8) * devicePixelRatio,
      s: (6 + Math.random() * 8) * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0]
    }));
    let t = 0;
    (function step() {
      x.clearRect(0, 0, W, H); t++;
      P.forEach(p => { p.vy += .6 * devicePixelRatio; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - t / 140); x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (t < 140) requestAnimationFrame(step); else c.remove();
    })();
  }

  // --- Sonidos (Web Audio, sin archivos). Se apagan en Perfil › Sonidos. ---
  let ac = null;
  const soundOn = () => { try { return localStorage.getItem("apuntia.sound") !== "0"; } catch (e) { return true; } };
  function tone(f, t0, dur, type, vol, f2) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function play(name) {
    if (!soundOn()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const t = ac.currentTime + 0.01;
      if (name === "ok") { tone(880, t, 0.11, "triangle", 0.2); tone(1318.5, t + 0.08, 0.18, "triangle", 0.2); }
      else if (name === "bad") { tone(220, t, 0.22, "square", 0.07, 140); tone(165, t + 0.09, 0.24, "square", 0.06, 110); }
      else if (name === "streak") [659.3, 784, 987.8, 1318.5].forEach((f, i) => tone(f, t + i * 0.07, 0.16, "triangle", 0.18));
      else if (name === "win") { [523.3, 659.3, 784].forEach((f, i) => tone(f, t + i * 0.09, 0.2, "triangle", 0.18)); [523.3, 659.3, 784, 1046.5].forEach(f => tone(f, t + 0.3, 0.55, "sine", 0.09)); }
      else if (name === "meh") [523.3, 466.2, 392].forEach((f, i) => tone(f, t + i * 0.12, 0.2, "triangle", 0.14));
      else if (name === "tap") tone(1200, t, 0.04, "sine", 0.05);
    } catch (e) {}
  }

  window.APX = {
    answer(ok, streak) {
      const card = document.getElementById("qCard");
      if (ok) {
        float(document.querySelector(".opt.ok"), "+10 XP"); anim(card, "apx-pop");
        play([3, 5, 10, 15].includes(streak) ? "streak" : "ok");
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
        if ([3, 5, 10, 15].includes(streak)) toast(flame + (streak === 15 ? "¡Pleno de aciertos!" : `¡Racha de ${streak} seguidas!`));
      } else {
        anim(card, "apx-shake"); play("bad");
        if (navigator.vibrate) try { navigator.vibrate([20, 40, 20]); } catch (e) {}
      }
    },
    result(score, total) {
      const pct = score / total, xp = score * 10 + 20;
      setTimeout(() => play(pct >= .5 ? "win" : "meh"), 200);
      setTimeout(() => {
        const h = document.querySelector("#resBox .res h2");
        if (h && !h.parentNode.querySelector(".apx-earn")) h.insertAdjacentHTML("afterend", `<span class="apx-earn">${bolt}+${xp} XP</span>`);
        if (pct >= .5) confetti(pct === 1);
      }, 250);
    },
    toast, play, confetti
  };
})();

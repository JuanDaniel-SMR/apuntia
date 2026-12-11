// Apuntia · cuentas y sincronización del progreso con Supabase.
// Cada tema guarda su progreso en localStorage; este archivo lo copia a la cuenta y lo trae de vuelta en otros dispositivos.
(function () {
  const cfg = window.APUNTIA_CONFIG || {};
  const KEYS = cfg.keys || [];
  const SB_SRC = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js";
  const api = window.APUNTIA = { configured: !!(cfg.url && cfg.anonKey), user: null, sb: null, subs: [] };
  api.onChange = fn => { api.subs.push(fn); };
  const emit = () => api.subs.forEach(fn => { try { fn(api.user); } catch (e) {} });

  // --- Marca la hora de cada guardado y lo sube a la cuenta (con un pequeño retraso) ---
  const ls = window.localStorage, rawSet = ls && ls.setItem.bind(ls);
  let silent = false; const timers = {};
  if (rawSet) ls.setItem = function (k, v) {
    rawSet(k, v);
    if (!silent && KEYS.includes(k)) {
      rawSet(k + ".ts", String(Date.now()));
      clearTimeout(timers[k]); timers[k] = setTimeout(() => push(k), 800);
    }
  };
  const stamp = k => +(ls.getItem(k + ".ts") || 0);

  // Cuánto progreso hay de verdad en un dato (para no pisar lo de la cuenta con un dispositivo vacío)
  function weight(d) {
    if (!d || typeof d !== "object") return 0;
    let w = (d.history || []).length * 1000 + (d.answered || 0) + Object.keys(d.qs || {}).length + (d.events || []).length + (d.slots || []).length;
    if (!("history" in d) && !("events" in d) && !("qs" in d)) Object.values(d).forEach(v => { if (v && typeof v === "object") w += Object.keys(v).length; });
    return w;
  }
  // Junta el progreso de dos dispositivos en vez de quedarse solo con uno
  function merge(k, a, b) {
    if (!a || !b) return a || b;
    if (/Estudio\.v1$/.test(k)) {
      const H = new Map(); [...(a.history || []), ...(b.history || [])].forEach(h => { const key = h.date + ":" + h.score + ":" + h.total; if (!H.has(key)) H.set(key, h); });
      const history = [...H.values()].sort((x, y) => x.date - y.date);
      const qs = Object.assign({}, b.qs || {}); Object.entries(a.qs || {}).forEach(([q, v]) => { if (!qs[q] || (v.n || 0) >= (qs[q].n || 0)) qs[q] = v; });
      const best = Object.assign({}, b.best || {}); Object.entries(a.best || {}).forEach(([t, v]) => { if (best[t] == null || v > best[t]) best[t] = v; });
      const sumT = history.reduce((n, h) => n + (h.total || 0), 0), sumS = history.reduce((n, h) => n + (h.score || 0), 0);
      return Object.assign({}, b, a, { history, qs, best, fails: Object.assign({}, b.fails || {}, a.fails || {}), cards: Object.assign({}, b.cards || {}, a.cards || {}),
        answered: Math.max(a.answered || 0, b.answered || 0, sumT), correct: Math.max(a.correct || 0, b.correct || 0, sumS), current: a.current || b.current || null });
    }
    if (k === "apuntia.ej" || k === "apuntia.mem") {
      const out = {}; [b, a].forEach(o => Object.entries(o || {}).forEach(([id, set]) => { out[id] = out[id] || {}; Object.entries(set || {}).forEach(([i, ts]) => { if (!out[id][i] || ts < out[id][i]) out[id][i] = ts; }); }));
      return out;
    }
    if (k === "apuntia.agenda") {
      const E = new Map(); [...(b.events || []), ...(a.events || [])].forEach(e => E.set(e.id, e));
      const del = new Set([...(a.deleted || []), ...(b.deleted || [])]);
      return Object.assign({}, b, a, { events: [...E.values()].filter(e => !del.has(e.id)), deleted: [...del].slice(-200) });
    }
    return null;
  }
  async function push(k) {
    if (!api.sb || !api.user || !api.pulled) return;
    const v = ls.getItem(k); if (!v) return;
    let data; try { data = JSON.parse(v); } catch (e) { return; }
    // antes de subir, junta con lo que haya subido otro dispositivo mientras tanto
    try {
      const { data: row } = await api.sb.from("progress").select("data").eq("user_id", api.user.id).eq("key", k).maybeSingle();
      if (row && row.data && weight(row.data) > 0) { const M = merge(k, data, row.data); if (M) { data = M; const ms = JSON.stringify(M); if (ms !== v) { silent = true; rawSet(k, ms); silent = false; } } }
    } catch (e) {}
    await api.sb.from("progress").upsert({ user_id: api.user.id, key: k, data, updated_at: new Date(stamp(k) || Date.now()).toISOString() }, { onConflict: "user_id,key" });
    pushStats();
  }

  // --- Estadísticas para el ranking de amigos (mismas cuentas que el inicio) ---
  const day = t => { const d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  api.stats = () => {
    let tests = 0, xp = 0; const days = new Set();
    KEYS.forEach(k => { let S = {}; try { S = JSON.parse(ls.getItem(k)) || {}; } catch (e) {}
      const h = S.history || []; tests += h.length; xp += (S.correct || 0) * 10 + h.length * 20; h.forEach(x => days.add(day(x.date))); });
    // ejercicios de código: 15 XP cada uno y el día cuenta para la racha
    let codigo = 0; try { const E = JSON.parse(ls.getItem("apuntia.ej")) || {}; Object.values(E).forEach(set => Object.values(set || {}).forEach(ts => { codigo++; if (ts > 1) days.add(day(ts)); })); } catch (e) {}
    xp += codigo * 15;
    // «Desarrolla › A memoria»: 5 XP por tarjeta dominada
    try { const Mm = JSON.parse(ls.getItem("apuntia.mem")) || {}; Object.values(Mm).forEach(set => Object.values(set || {}).forEach(ts => { xp += 5; if (ts > 1) days.add(day(ts)); })); } catch (e) {}
    let streak = 0; const d = new Date(); if (!days.has(day(d))) d.setDate(d.getDate() - 1);
    while (days.has(day(d))) { streak++; d.setDate(d.getDate() - 1); }
    const last = [...days].map(x => { const [y, m, d2] = x.split("-"); return new Date(+y, m - 1, +d2); }).sort((a, b) => b - a)[0];
    const iso = last ? last.getFullYear() + "-" + String(last.getMonth() + 1).padStart(2, "0") + "-" + String(last.getDate()).padStart(2, "0") : null;
    return { tests, xp, streak, codigo, last_study: iso };
  };
  let statT = null;
  function pushStats() {
    if (!api.sb || !api.user || !api.profile || !api.pulled) return;
    clearTimeout(statT); statT = setTimeout(async () => {
      const st = api.stats();
      // los totales nunca bajan por entrar desde un dispositivo con menos datos
      ["tests", "xp", "codigo"].forEach(k => { if ((api.profile[k] || 0) > (st[k] || 0)) st[k] = api.profile[k]; });
      const { error } = await api.sb.from("profiles").update({ ...st, updated_at: new Date().toISOString() }).eq("id", api.user.id);
      if (error) { const { last_study, codigo, ...rest } = st; const r2 = await api.sb.from("profiles").update({ ...rest, codigo }).eq("id", api.user.id); if (r2.error) await api.sb.from("profiles").update(rest).eq("id", api.user.id); }
      Object.assign(api.profile, st);
    }, 600);
  }

  // Trae lo de la cuenta. Gana lo más reciente; si algo local cambia, recarga la página una vez.
  async function pull() {
    const { data: rows, error } = await api.sb.from("progress").select("key,data,updated_at");
    if (error) return;
    const remote = {}; (rows || []).forEach(r => remote[r.key] = r);
    let changed = false;
    for (const k of KEYS) {
      const r = remote[k], lt = stamp(k), local = ls.getItem(k);
      let lw = 0; try { lw = weight(JSON.parse(local)); } catch (e) {}
      const rw = r ? weight(r.data) : 0;
      // si hay progreso en los dos sitios, se juntan
      if (r && local && lw > 0 && rw > 0) {
        let L = null; try { L = JSON.parse(local); } catch (e) {}
        const M = merge(k, L, r.data);
        if (M) {
          const ms = JSON.stringify(M);
          if (ms !== local) { silent = true; rawSet(k, ms); rawSet(k + ".ts", String(Date.now())); silent = false; changed = true; }
          if (ms !== JSON.stringify(r.data)) { api.pulled = true; await push(k); }
          continue;
        }
      }
      // un dispositivo nuevo (sin progreso) nunca pisa lo que hay en la cuenta, aunque sea más reciente
      if (r && (!local || Date.parse(r.updated_at) > lt || (lw === 0 && rw > 0))) {
        const nv = JSON.stringify(r.data);
        if (nv !== local) { silent = true; rawSet(k, nv); rawSet(k + ".ts", String(Date.parse(r.updated_at))); silent = false; changed = true; }
      } else if (local && (!r || lt > Date.parse(r.updated_at)) && !(lw === 0 && rw > 0)) { api.pulled = true; await push(k); }
    }
    api.pulled = true; pushStats();
    if (changed && !sessionStorage.getItem("apuntia.reloaded")) { sessionStorage.setItem("apuntia.reloaded", "1"); location.reload(); }
    else sessionStorage.removeItem("apuntia.reloaded");
  }

  api.ready = !api.configured ? Promise.resolve(null) : new Promise(res => {
    const s = document.createElement("script"); s.src = SB_SRC; s.async = true;
    s.onload = async () => {
      try {
        api.sb = window.supabase.createClient(cfg.url, cfg.anonKey);
        const { data } = await api.sb.auth.getSession();
        api.user = data.session ? data.session.user : null;
        api.sb.auth.onAuthStateChange((ev, session) => {
          const was = api.user && api.user.id; api.user = session ? session.user : null;
          // fuera del callback de auth (si no, supabase-js puede quedarse bloqueado)
          if (api.user && api.user.id !== was) { api.profileReady = false; api.pulled = false; setTimeout(() => loadProfile().then(() => { pull(); emit(); }), 0); return; }
          if (!api.user) { api.profile = null; api.profileReady = true; api.pulled = false; }
          emit();
        });
        if (api.user) { await loadProfile(); await pull(); }
      } catch (e) {}
      emit(); res(api.user);
    };
    s.onerror = () => res(null);
    document.head.appendChild(s);
  });

  async function loadProfile() {
    api.profileReady = false;
    try {
      const q = api.sb.from("profiles").select("*").eq("id", api.user.id).maybeSingle();
      const { data, error } = await Promise.race([q, new Promise((_, ko) => setTimeout(() => ko(new Error("timeout")), 8000))]);
      if (error) throw error;
      api.profile = data || null;
      if (!data) { // primera vez: crea el perfil con el usuario elegido al registrarse
        const m = api.user.user_metadata || {};
        if (m.username) await api.setProfile(m.username, m.name || m.username).catch(() => {});
      } else pushStats();
    } catch (e) { api.profile = null; }
    api.profileReady = true;
  }
  api.setProfile = async (username, name) => {
    username = String(username).trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error("usuario_invalido");
    const { last_study, codigo, ...st } = api.stats();
    const row = { id: api.user.id, username, name: String(name || username).trim().slice(0, 30), ...st };
    const { data, error } = await api.sb.from("profiles").upsert(row).select().single();
    if (error) throw error;
    api.profile = data; emit(); return data;
  };

  // --- Cuenta: foto, correo y contraseña ---
  const PCOLS = "id,username,name,tests,xp,streak";
  api.provider = () => (api.user && api.user.app_metadata && api.user.app_metadata.provider) || "email";
  api.uploadAvatar = async file => {
    if (!file || !/^image\//.test(file.type)) throw new Error("no_imagen");
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("no_imagen")); i.src = URL.createObjectURL(file); });
    const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
    const side = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
    c.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, S, S); URL.revokeObjectURL(img.src);
    let blob = await new Promise(r => c.toBlob(r, "image/webp", 0.85)), type = "image/webp";
    if (!blob || blob.type !== "image/webp") { blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.85)); type = "image/jpeg"; }
    const path = api.user.id + "/avatar";
    const { error } = await api.sb.storage.from("avatars").upload(path, blob, { upsert: true, contentType: type, cacheControl: "3600" });
    if (error) throw error;
    const url = api.sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
    const { error: e2 } = await api.sb.from("profiles").update({ avatar_url: url }).eq("id", api.user.id);
    if (e2) throw e2;
    api.profile.avatar_url = url; emit(); return url;
  };
  api.removeAvatar = async () => {
    await api.sb.storage.from("avatars").remove([api.user.id + "/avatar"]).catch(() => {});
    await api.sb.from("profiles").update({ avatar_url: null }).eq("id", api.user.id);
    api.profile.avatar_url = null; emit();
  };
  api.changeEmail = async email => {
    const { error } = await api.sb.auth.updateUser({ email: String(email).trim() }, { emailRedirectTo: back() });
    if (error) throw error;
  };
  api.changePassword = async pw => {
    const { error } = await api.sb.auth.updateUser({ password: pw });
    if (error) throw error;
  };

  // --- Amigos ---
  api.findUsers = async q => {
    q = String(q).trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (q.length < 2) return [];
    let { data, error } = await api.sb.from("profiles").select(PCOLS + ",codigo,avatar_url").ilike("username", q + "%").neq("id", api.user.id).limit(8);
    if (error) ({ data } = await api.sb.from("profiles").select(PCOLS).ilike("username", q + "%").neq("id", api.user.id).limit(8));
    return data || [];
  };
  api.friends = async () => {
    const me = api.user.id;
    const { data: fr } = await api.sb.from("friendships").select("*");
    const ids = [...new Set((fr || []).map(f => f.requester === me ? f.addressee : f.requester))];
    let ps = [];
    if (ids.length) { const r1 = await api.sb.from("profiles").select(PCOLS + ",codigo,avatar_url").in("id", ids); ps = r1.error ? (await api.sb.from("profiles").select(PCOLS).in("id", ids)).data : r1.data; }
    const P = {}; (ps || []).forEach(p => P[p.id] = p);
    const out = { friends: [], incoming: [], outgoing: [] };
    (fr || []).forEach(f => {
      const other = P[f.requester === me ? f.addressee : f.requester]; if (!other) return;
      const item = { fid: f.id, ...other };
      if (f.status === "accepted") out.friends.push(item);
      else if (f.addressee === me) out.incoming.push(item); else out.outgoing.push(item);
    });
    return out;
  };
  api.addFriend = async id => { const { error } = await api.sb.from("friendships").insert({ requester: api.user.id, addressee: id }); if (error) throw error; };
  api.acceptFriend = async fid => { const { error } = await api.sb.from("friendships").update({ status: "accepted" }).eq("id", fid); if (error) throw error; };
  api.removeFriend = async fid => { const { error } = await api.sb.from("friendships").delete().eq("id", fid); if (error) throw error; };

  // --- Chat ---
  api.messages = async other => {
    const me = api.user.id;
    const { data } = await api.sb.from("messages").select("*")
      .or(`and(sender.eq.${me},receiver.eq.${other}),and(sender.eq.${other},receiver.eq.${me})`)
      .order("created_at", { ascending: false }).limit(80);
    return (data || []).reverse();
  };
  api.send = async (other, body) => {
    body = String(body).trim().slice(0, 500); if (!body) return null;
    const { data, error } = await api.sb.from("messages").insert({ sender: api.user.id, receiver: other, body }).select().single();
    if (error) throw error; return data;
  };
  api.onMessage = fn => {
    const ch = api.sb.channel("msg-" + api.user.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: "receiver=eq." + api.user.id }, p => fn(p.new))
      .subscribe();
    return () => api.sb.removeChannel(ch);
  };

  const back = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  api.signUp = async (email, password, name, username) => {
    const { data, error } = await api.sb.auth.signUp({ email, password, options: { data: { name, username: String(username || "").toLowerCase() }, emailRedirectTo: back() } });
    if (error) throw error; return data;
  };
  api.google = async () => {
    try { sessionStorage.setItem("apuntia.oauth", "1"); } catch (e) {}
    const { error } = await api.sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: back() } }); if (error) throw error;
  };

  // --- Avisos diarios (Web Push) ---
  const b64 = s => { const p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  api.pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  api.pushState = async () => {
    if (!api.pushSupported()) return "unsupported";
    if (Notification.permission === "denied") return "denied";
    const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
    return sub ? "on" : "off";
  };
  api.enablePush = async () => {
    if (!api.pushSupported()) throw new Error("unsupported");
    const perm = await Notification.requestPermission(); if (perm !== "granted") throw new Error("denied");
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(cfg.vapidPublic) });
    const j = sub.toJSON();
    const { error } = await api.sb.from("push_subs").upsert({ endpoint: j.endpoint, user_id: api.user.id, sub: j, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    if (error) throw error;
  };
  api.disablePush = async () => {
    const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
    if (sub) { await api.sb.from("push_subs").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
  };

  api.signIn = async (email, password) => {
    const { error } = await api.sb.auth.signInWithPassword({ email, password }); if (error) throw error;
  };
  api.reset = async email => {
    const { error } = await api.sb.auth.resetPasswordForEmail(email, { redirectTo: back() }); if (error) throw error;
  };
  api.signOut = async () => { await api.sb.auth.signOut(); };
  api.name = () => api.user ? (api.profile && api.profile.name) || (api.user.user_metadata && api.user.user_metadata.name) || api.user.email.split("@")[0] : "";
})();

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

  async function push(k) {
    if (!api.sb || !api.user) return;
    const v = ls.getItem(k); if (!v) return;
    let data; try { data = JSON.parse(v); } catch (e) { return; }
    await api.sb.from("progress").upsert({ user_id: api.user.id, key: k, data, updated_at: new Date(stamp(k) || Date.now()).toISOString() }, { onConflict: "user_id,key" });
  }

  // Trae lo de la cuenta. Gana lo más reciente; si algo local cambia, recarga la página una vez.
  async function pull() {
    const { data: rows, error } = await api.sb.from("progress").select("key,data,updated_at");
    if (error) return;
    const remote = {}; (rows || []).forEach(r => remote[r.key] = r);
    let changed = false;
    for (const k of KEYS) {
      const r = remote[k], lt = stamp(k), local = ls.getItem(k);
      if (r && (!local || Date.parse(r.updated_at) > lt)) {
        const nv = JSON.stringify(r.data);
        if (nv !== local) { silent = true; rawSet(k, nv); rawSet(k + ".ts", String(Date.parse(r.updated_at))); silent = false; changed = true; }
      } else if (local && (!r || lt > Date.parse(r.updated_at))) await push(k);
    }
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
          if (api.user && api.user.id !== was) pull();
          emit();
        });
        if (api.user) await pull();
      } catch (e) {}
      emit(); res(api.user);
    };
    s.onerror = () => res(null);
    document.head.appendChild(s);
  });

  const back = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  api.signUp = async (email, password, name) => {
    const { data, error } = await api.sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: back() } });
    if (error) throw error; return data;
  };
  api.signIn = async (email, password) => {
    const { error } = await api.sb.auth.signInWithPassword({ email, password }); if (error) throw error;
  };
  api.reset = async email => {
    const { error } = await api.sb.auth.resetPasswordForEmail(email, { redirectTo: back() }); if (error) throw error;
  };
  api.signOut = async () => { await api.sb.auth.signOut(); };
  api.name = () => api.user ? (api.user.user_metadata && api.user.user_metadata.name) || api.user.email.split("@")[0] : "";
})();

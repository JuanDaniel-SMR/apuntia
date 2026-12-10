// Apuntia · aviso diario (Supabase Edge Function "recordatorio").
// La llama una tarea programada (pg_cron) una vez al día y manda a cada usuario con avisos activados:
//  - un recordatorio de racha si hoy no ha estudiado,
//  - y los exámenes o entregas que tiene mañana en su calendario y en el de Moodle de la clase.
// Secretos necesarios (Edge Functions → Secrets): VAPID_PUBLIC, VAPID_PRIVATE y CRON_SECRET.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails("mailto:apuntia@example.com", Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);

const ymd = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }); // AAAA-MM-DD

Deno.serve(async req => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("no", { status: 401 });
  const today = ymd(new Date()), tomorrow = ymd(new Date(Date.now() + 864e5));
  const { data: subs } = await sb.from("push_subs").select("endpoint,user_id,sub");
  const ids = [...new Set((subs || []).map(s => s.user_id))];
  const { data: profs } = ids.length ? await sb.from("profiles").select("id,streak,last_study").in("id", ids) : { data: [] };
  const { data: agendas } = ids.length ? await sb.from("progress").select("user_id,data").eq("key", "apuntia.agenda").in("user_id", ids) : { data: [] };
  const { data: mev } = await sb.from("moodle_eventos").select("titulo,curso,fecha").gte("fecha", new Date(Date.now() - 864e5).toISOString()).lte("fecha", new Date(Date.now() + 3 * 864e5).toISOString());
  const mTom = (mev || []).filter((e: any) => ymd(new Date(e.fecha)) === tomorrow);
  const P = new Map((profs || []).map(p => [p.id, p])), AG = new Map((agendas || []).map(a => [a.user_id, a.data]));
  let sent = 0, gone = 0;
  for (const s of subs || []) {
    const p: any = P.get(s.user_id) || {}, msgs: { title: string; body: string; tag: string; url: string }[] = [];
    const ev = (((AG.get(s.user_id) as any) || {}).events || []).filter((e: any) => e.date === tomorrow)
      .concat(mTom.map((e: any) => ({ type: "entrega de Moodle", title: e.titulo + (e.curso ? " (" + e.curso + ")" : ""), time: new Date(e.fecha).toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }) })));
    if (ev.length) msgs.push({ title: ev.length === 1 ? `Mañana: ${ev[0].type || "aviso"}` : `Mañana tienes ${ev.length} cosas`, body: ev.map((e: any) => (e.time ? e.time + " · " : "") + e.title).join(" · ").slice(0, 160), tag: "apuntia-agenda", url: "./#agenda" });
    if (p.last_study !== today) {
      const st = p.last_study && p.streak ? p.streak : 0;
      msgs.push(st
        ? { title: `¡No pierdas tu racha de ${st} día${st === 1 ? "" : "s"}!`, body: "Haz un test de 5 minutos hoy y sigue sumando.", tag: "apuntia-diario", url: "./" }
        : { title: "¿Repasamos un poco?", body: "Haz un test hoy y empieza tu racha en Apuntia.", tag: "apuntia-diario", url: "./" });
    }
    for (const m of msgs) {
      try { await webpush.sendNotification(s.sub, JSON.stringify(m)); sent++; }
      catch (err: any) { if (err.statusCode === 404 || err.statusCode === 410) { await sb.from("push_subs").delete().eq("endpoint", s.endpoint); gone++; break; } }
    }
  }
  return Response.json({ sent, gone, subs: (subs || []).length });
});

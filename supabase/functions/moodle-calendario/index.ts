// Apuntia · calendario de Moodle (Supabase Edge Function "moodle-calendario").
// Cada mañana la llama pg_cron: lee el calendario de Moodle Centros (exportación iCal)
// y guarda en la tabla moodle_eventos las entregas de todas las asignaturas, para que las vea toda la clase.
// Secretos necesarios (Edge Functions → Secrets): MOODLE_ICAL_URL y CRON_SECRET.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const MOODLE = "https://educacionadistancia.juntadeandalucia.es/centros/cadiz";
// Curso de Moodle → asignatura
const CURSOS: Record<string, [string, string]> = {
  "2746": ["Servicios en Red", "2746"], "1426": ["TWEC", "1426"], "TWEC": ["TWEC", "1426"],
  "1446": ["Aplicaciones Web", "1446"], "7235": ["Sistemas Operativos en Red", "7235"],
  "1445": ["Seguridad Informática", "1445"], "2493": ["Itinerario para la Empleabilidad", "2493"],
  "2747": ["Proyecto Intermodular", "2747"],
};
const OCULTAR = /erasmus|ffeoe|punto_encuentro|11551|492/i;

function parse(ics: string) {
  const txt = ics.replace(/\r?\n[ \t]/g, "");
  return txt.split("BEGIN:VEVENT").slice(1).map(b => {
    const get = (k: string) => { const m = b.match(new RegExp("\\n" + k + "(?:;[^:\\n]*)?:([^\\n\\r]*)")); return m ? m[1] : ""; };
    const un = (s: string) => s.replace(/\\n/g, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\").trim();
    const d = get("DTSTART"), m = d.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
    if (!m) return null;
    const fecha = m[4] ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${m[7] ? "Z" : "+01:00"}`) : new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00Z`);
    const cat = un(get("CATEGORIES"));
    if (OCULTAR.test(cat)) return null;
    const [curso, cid] = CURSOS[cat] || [cat || "Moodle", /^\d+$/.test(cat) ? cat : ""];
    return {
      uid: un(get("UID")),
      titulo: un(get("SUMMARY")).replace(/^Vencimiento de\s+/i, "").replace(/^Apertura de\s+/i, "Abre: ").replace(/^Cierre de\s+/i, "Cierra: ").slice(0, 200),
      curso,
      fecha: fecha.toISOString(),
      descripcion: un(get("DESCRIPTION")).slice(0, 600),
      url: cid ? `${MOODLE}/course/view.php?id=${cid}` : MOODLE,
      actualizado: new Date().toISOString(),
    };
  }).filter(Boolean) as any[];
}

Deno.serve(async req => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("no", { status: 401 });
  const r = await fetch(Deno.env.get("MOODLE_ICAL_URL")!);
  if (!r.ok) return Response.json({ error: "moodle " + r.status }, { status: 502 });
  const ics = await r.text();
  if (!ics.includes("BEGIN:VCALENDAR")) return Response.json({ error: "respuesta no válida" }, { status: 502 });
  const ev = parse(ics);
  if (ev.length) { const { error } = await sb.from("moodle_eventos").upsert(ev, { onConflict: "uid" }); if (error) return Response.json({ error: error.message }, { status: 500 }); }
  // Quitar las entregas futuras que ya no están en Moodle y las de hace más de 30 días
  const vivos = new Set(ev.map(e => e.uid));
  const { data: fut } = await sb.from("moodle_eventos").select("uid").gte("fecha", new Date().toISOString());
  const borrar = (fut || []).map(f => f.uid).filter(u => !vivos.has(u));
  if (borrar.length) await sb.from("moodle_eventos").delete().in("uid", borrar);
  await sb.from("moodle_eventos").delete().lt("fecha", new Date(Date.now() - 30 * 864e5).toISOString());
  return Response.json({ guardados: ev.length, borrados: borrar.length });
});

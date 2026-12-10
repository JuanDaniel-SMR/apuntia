// Configuración de Apuntia.
// url y anonKey salen de Supabase → Project Settings → API. La anonKey es pública: está pensada para ir en la web.
// Mientras estén vacías, la app funciona igual pero sin cuentas (el progreso solo se guarda en el dispositivo).
window.APUNTIA_CONFIG = {
  url: "https://tyrljaxldmhjsickrqdw.supabase.co",
  anonKey: "sb_publishable_Sl2QFet2nRkD_k-Ame6geg_Jwm6l87h",
  // Claves de progreso de cada tema que se sincronizan con la cuenta
  keys: ["ftpEstudio.v1", "cssEstudio.v1", "apuntia.agenda", "apuntia.horario"],
  // Clave pública para los avisos diarios (la privada va solo en los secretos de Supabase)
  vapidPublic: "BF7Fozqp6w1xF3EkPmFUH91V_oCqnbjye79F4LFwFQ82xBkP4Cve45iQ0QQGEvW6_AudNdvM7G4chDrnrEEISjU"
};

// Configuración de Apuntia.
// url y anonKey salen de Supabase → Project Settings → API. La anonKey es pública: está pensada para ir en la web.
// Mientras estén vacías, la app funciona igual pero sin cuentas (el progreso solo se guarda en el dispositivo).
window.APUNTIA_CONFIG = {
  url: "https://tyrljaxldmhjsickrqdw.supabase.co",
  anonKey: "sb_publishable_Sl2QFet2nRkD_k-Ame6geg_Jwm6l87h",
  // Claves de progreso de cada tema que se sincronizan con la cuenta
  keys: ["ftpEstudio.v1", "cssEstudio.v1", "sorT1Estudio.v1", "sorT2Estudio.v1", "redesEstudio.v1", "dhcpEstudio.v1", "dnsEstudio.v1", "httpEstudio.v1", "apuntia.tj.dominio", "apuntia.tj.redeswin", "apuntia.agenda", "apuntia.horario", "apuntia.ej", "apuntia.mem"],
  // Clave pública para los avisos diarios (la privada va solo en los secretos de Supabase)
  vapidPublic: "BOLoTP-wBzpREPsa6hoWi6bubciJzgx2In2hmOaKcYzMKYxEhMXY1u4cUKOwSwH9aTfLDu97iOkHr2kDvTzIkuA"
};

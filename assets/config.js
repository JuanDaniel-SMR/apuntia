// Configuración de Apuntia.
// url y anonKey salen de Supabase → Project Settings → API. La anonKey es pública: está pensada para ir en la web.
// Mientras estén vacías, la app funciona igual pero sin cuentas (el progreso solo se guarda en el dispositivo).
window.APUNTIA_CONFIG = {
  url: "",
  anonKey: "",
  // Claves de progreso de cada tema que se sincronizan con la cuenta
  keys: ["ftpEstudio.v1", "cssEstudio.v1"]
};

# Apuntia

App de estudio con apuntes y tests por asignatura. Se puede instalar en el móvil (PWA), funciona sin Internet y permite crear una cuenta para guardar el progreso en la nube.

- `index.html`: inicio con racha, XP, nivel y las asignaturas.
- `redes/ftp.html`: Servicios en Red · FTP.
- `twec/css.html`: TWEC · CSS.
- `assets/apuntia.css`: diseño común. `assets/sync.js`: cuentas y sincronización.

## Añadir un tema

Crea su página en la carpeta de la asignatura y añádelo a `ASIG` en `index.html`, a `keys` en `assets/config.js` y a `FILES` en `sw.js` (subiendo el número de `CACHE`).

## Cuentas (Supabase)

1. Ejecuta `supabase.sql` y después `supabase-social.sql` (amigos, chat y ranking) en Supabase → SQL Editor.
2. Copia la Project URL y la anon key (publishable) en `assets/config.js`.
3. En Authentication → URL Configuration, pon la dirección de GitHub Pages como Site URL.

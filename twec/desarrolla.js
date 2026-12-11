// Apuntia · «Desarrolla»: el gimnasio de CSS.
// Dos modos: «A memoria» (escribes la respuesta sin opciones; las que fallas vuelven a salir)
// y «Retos en directo» (escribes CSS y cada comprobación se pone en verde mientras escribes).
// XP: cada reto superado cuenta como ejercicio de código (apuntia.ej → "css-dev", 15 XP)
// y cada tarjeta dominada a memoria suma 5 XP (apuntia.mem → "css").
(function () {
  const box = document.getElementById("desarrolla");
  if (!box) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fx = (n, ...a) => { try { window.APX && APX[n] && APX[n](...a); } catch (e) {} };
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  // ================= DATOS · A MEMORIA =================
  // [pregunta, respuestas aceptadas, respuesta que se enseña, por qué, (apartados de teoría para «Explícamelo», opcional)]
  const MEM = [
    ["Propiedad para el color de las letras", ["color"], "color", "Sin «text-» ni «font-»: es simplemente color."],
    ["Propiedad para el color de fondo", ["background-color"], "background-color", "background-* son todas las de fondo; -color, el color."],
    ["Propiedad para poner una foto de fondo", ["background-image"], "background-image", "Se usa con url(): background-image: url(foto.jpg);"],
    ["Valor para que el fondo NO se repita", ["no-repeat", "background-repeat:no-repeat"], "no-repeat", "Va en background-repeat. Por defecto vale repeat (mosaico)."],
    ["Valor de background-repeat que repite SOLO en horizontal", ["repeat-x"], "repeat-x", "x = horizontal, y = vertical."],
    ["Valor de background-size que cubre toda la caja aunque recorte", ["cover"], "cover", "contain, en cambio, enseña la foto entera aunque queden huecos."],
    ["Fondo que no se mueve al hacer scroll (propiedad: valor)", ["background-attachment:fixed"], "background-attachment: fixed", "attachment = cómo va «enganchado» el fondo."],
    ["Centra la imagen de fondo (propiedad: valor)", ["background-position:center", "background-position:centercenter", "background-position:50%50%"], "background-position: center", "position = dónde se coloca la imagen dentro de la caja."],
    ["Propiedad que vuelve transparente el elemento ENTERO", ["opacity"], "opacity", "De 0 (invisible) a 1 (normal). Afecta también al texto."],
    ["Formato de color con transparencia (nombre de la función)", ["rgba", "rgba()"], "rgba()", "rgb + a de alfa: rgba(255, 0, 0, 0.5)."],
    ["Formato de color con tono, saturación y luminosidad", ["hsl", "hsl()"], "hsl()", "hsl(tono en grados, saturación %, luminosidad %)."],
    ["El blanco en hexadecimal", ["#ffffff", "#fff"], "#ffffff", "FF al máximo en rojo, verde y azul = blanco.", ["t-color"]],
    ["El negro en rgb()", ["rgb(0,0,0)"], "rgb(0, 0, 0)", "Nada de rojo, verde ni azul = negro."],
    ["Propiedad que elige el tipo de letra", ["font-family"], "font-family", "Se ponen varias por si falta la primera: Arial, sans-serif."],
    ["Propiedad que cambia el tamaño de letra", ["font-size"], "font-size", "font-size: 18px;"],
    ["Negrita (propiedad: valor)", ["font-weight:bold", "font-weight:700"], "font-weight: bold", "weight = peso, grosor de la letra."],
    ["Cursiva (propiedad: valor)", ["font-style:italic"], "font-style: italic", "Ojo: la cursiva va en font-style, no en font-weight."],
    ["Versalitas (propiedad: valor)", ["font-variant:small-caps"], "font-variant: small-caps", "Mayúsculas en pequeño: «variante» de la fuente."],
    ["Todo en mayúsculas (propiedad: valor)", ["text-transform:uppercase"], "text-transform: uppercase", "capitalize = solo la primera de cada palabra."],
    ["Quita el subrayado de los enlaces (propiedad: valor)", ["text-decoration:none"], "text-decoration: none", "decoration = subrayado, tachado, línea por encima…"],
    ["Valor de text-decoration que TACHA el texto", ["line-through"], "line-through", "Una línea que atraviesa el texto."],
    ["Propiedad para el espacio entre líneas", ["line-height"], "line-height", "Sin unidad multiplica el tamaño de letra: line-height: 1.6;"],
    ["Propiedad para el espacio entre letras", ["letter-spacing"], "letter-spacing", "letter = letra."],
    ["Propiedad para el espacio entre palabras", ["word-spacing"], "word-spacing", "word = palabra."],
    ["Sangría de la primera línea del párrafo", ["text-indent"], "text-indent", "Solo mueve la primera línea, como en los libros."],
    ["Propiedad para alinear el texto (izquierda, centro, derecha…)", ["text-align"], "text-align", "Valores: left, center, right, justify."],
    ["Propiedad de la sombra del texto", ["text-shadow"], "text-shadow", "Orden: x, y, desenfoque, color → 2px 2px 3px gray."],
    ["Regla para cargar una fuente de Google Fonts desde el CSS", ["@import", "@importurl"], "@import url(\"…\");", "Va la primera línea del archivo CSS."],
    ["Espacio de DENTRO (entre contenido y borde)", ["padding"], "padding", "padding = relleno. margin es el de fuera."],
    ["Espacio de FUERA (entre la caja y las demás)", ["margin"], "margin", "margin = margen exterior."],
    ["Centra horizontalmente una caja con ancho (propiedad: valor)", ["margin:0auto", "margin:auto"], "margin: 0 auto", "auto reparte el hueco a izquierda y derecha."],
    ["Orden de los lados con 4 valores (en inglés o en español)", ["toprightbottomleft", "arribaderechaabajoizquierda"], "arriba, derecha, abajo, izquierda", "Como las agujas del reloj. Truco: TRouBLe.", ["t-cajas"]],
    ["En padding: 5px 15px, ¿cuánto hay a la derecha?", ["15px", "15"], "15px", "1.º valor arriba/abajo, 2.º izquierda/derecha.", ["t-cajas"]],
    ["box-sizing en el que el width ya incluye padding y borde", ["border-box", "box-sizing:border-box"], "border-box", "El ancho que escribes es el que se ve.", ["t-cajas"]],
    ["box-sizing que viene por defecto", ["content-box", "box-sizing:content-box"], "content-box", "El width es solo el contenido: padding y borde se suman."],
    ["content-box: width 100px + padding 10px + borde 2px. ¿Ancho total?", ["124px", "124"], "124px", "100 + 10·2 + 2·2 = 124. Hay que contar los dos lados.", ["t-cajas"]],
    ["Propiedad que redondea las esquinas", ["border-radius"], "border-radius", "Con 50% un cuadrado se vuelve círculo."],
    ["Estilo de borde con línea continua", ["solid"], "solid", "dashed = rayas, dotted = puntos, double = doble."],
    ["Estilo de borde de puntos", ["dotted"], "dotted", "dot = punto."],
    ["Estilo de borde de rayas", ["dashed"], "dashed", "dash = guion, raya."],
    ["Propiedad para poner borde SOLO abajo", ["border-bottom"], "border-bottom", "También border-top, border-left y border-right."],
    ["Propiedad que limita el ancho máximo", ["max-width"], "max-width", "Típico: max-width: 100%; en imágenes."],
    ["Símbolo para seleccionar una clase", ["."], ". (punto)", ".oferta selecciona class=\"oferta\".", ["t-selec"]],
    ["Símbolo para seleccionar un id", ["#"], "# (almohadilla)", "#cabecera selecciona id=\"cabecera\".", ["t-selec"]],
    ["Selector que coge TODOS los elementos", ["*"], "*", "Selector universal."],
    ["Selector de los p que están DENTRO de .pie", [".piep"], ".pie p", "El espacio significa «que está dentro de»."],
    ["Mismo estilo para h2 y h3 en una regla", ["h2,h3", "h3,h2"], "h2, h3", "La coma agrupa selectores."],
    ["Selector de los input de tipo email", ["input[type=email]"], "input[type=\"email\"]", "Atributos entre corchetes."],
    ["Pseudoclase con el ratón encima", [":hover", "hover"], ":hover", "a:hover { … }"],
    ["Pseudoclase del campo en el que estás escribiendo", [":focus", "focus"], ":focus", "Se activa al pulsar en el campo o llegar con Tab."],
    ["Pseudoclase de los enlaces ya visitados", [":visited", "visited"], ":visited", "Orden de los enlaces: LoVe HAte (link, visited, hover, active)."],
    ["Display: línea nueva y todo el ancho", ["block", "display:block"], "block", "div, p, h1… son de bloque."],
    ["Display en línea que NO acepta width ni height", ["inline", "display:inline"], "inline", "span, a, strong… son inline.", ["t-display"]],
    ["Display en línea que SÍ acepta width y height", ["inline-block", "display:inline-block"], "inline-block", "Lo mejor de los dos: en línea y con medidas.", ["t-display"]],
    ["Oculta algo pero deja su hueco (propiedad: valor)", ["visibility:hidden"], "visibility: hidden", "display: none, en cambio, no deja hueco."],
    ["Oculta algo SIN dejar hueco (propiedad: valor)", ["display:none"], "display: none", "Como si no existiera."],
    ["position que viene por defecto", ["static"], "static", "Con static, top y left no hacen nada."],
    ["position que se mueve desde su sitio sin salir del flujo", ["relative"], "relative", "Su hueco original se queda reservado."],
    ["position que se coloca respecto al ancestro posicionado", ["absolute"], "absolute", "Por eso al padre se le pone position: relative."],
    ["position fija en la ventana aunque hagas scroll", ["fixed"], "fixed", "Menús y botones flotantes."],
    ["position que va normal y se pega al llegar a un punto", ["sticky"], "sticky", "Con top: 0 se pega arriba al hacer scroll."],
    ["Propiedad que decide quién queda delante", ["z-index"], "z-index", "Gana el número más alto (solo en elementos posicionados)."],
    ["Unidad: 1 % del alto de la ventana", ["vh", "1vh"], "vh", "viewport height."],
    ["Unidad: 1 % del ancho de la ventana", ["vw", "1vw"], "vw", "viewport width."],
    ["Unidad relativa a la letra del html (la raíz)", ["rem", "1rem"], "rem", "r de root: normalmente 1rem = 16px."],
    ["Unidad relativa a la letra del padre", ["em", "1em"], "em", "Si el padre tiene 20px, 1.5em = 30px."],
    ["Escribe una unidad ABSOLUTA", ["px", "cm", "mm", "pt", "in", "pc"], "px (o cm, mm, pt…)", "Las absolutas siempre miden lo mismo."],
    ["width: 50% es el 50 % de…", ["padre", "elpadre", "delpadre", "contenedor", "elcontenedor", "delcontenedor"], "del padre", "Los % de width se calculan con el ancho del contenedor.", ["t-unidades"]],
    ["Etiqueta HTML que enlaza un archivo .css", ["link"], "<link>", "<link rel=\"stylesheet\" href=\"estilos.css\">"],
    ["¿Qué estilos ganan siempre: en línea, internos o externos?", ["enlinea", "linea", "inline", "losenlinea"], "en línea", "El atributo style de la etiqueta gana a <style> y al .css.", ["t-intro"]]
  ];

  // ================= DATOS · RETOS EN DIRECTO =================
  // ck(H) devuelve [[texto, ok], …]. H tiene: s(sel) estilo calculado, all(sel, f), el(sel), d(sel|fn, prop) valor escrito,
  // c(color) color normalizado, w(v, n) grosor ≈ n, code (tu CSS sin comentarios).
  const RETOS = [
    { t: "La carta del Kebab", nivel: 0, tema: "UD2T3 · Colores",
      en: "Usa un <b>formato de color distinto</b> en cada cosa: el <code>.titulo</code> de color <code>#e63946</code> (hexadecimal); los <code>.plato</code> con fondo <code>rgb(255, 240, 200)</code>; el que además es <code>.oferta</code>, con fondo rojo semitransparente <code>rgba(230, 57, 70, 0.25)</code>; y la <code>.nota</code> con texto verde <code>hsl(140, 70%, 30%)</code>.",
      html: '<h1 class="titulo">Kebab Lovers</h1>\n<p class="plato">Dürüm mixto ...... 5,50 €</p>\n<p class="plato oferta">Menú del día ...... 7,90 €</p>\n<p class="nota">Pan recién hecho cada mañana</p>',
      sol: ".titulo {\n  color: #e63946;\n}\n\n.plato {\n  background-color: rgb(255, 240, 200);\n}\n\n.oferta {\n  background-color: rgba(230, 57, 70, 0.25);\n}\n\n.nota {\n  color: hsl(140, 70%, 30%);\n}",
      hint: "La regla de .oferta tiene que ir DESPUÉS de la de .plato para ganarle (misma especificidad: gana la última).",
      ck: H => [
        ["El título es #e63946, escrito en hexadecimal", H.s(".titulo").color === "rgb(230, 57, 70)" && /#e63946/i.test(H.code)],
        ["Los platos tienen fondo rgb(255, 240, 200)", H.s(".plato:not(.oferta)").backgroundColor === "rgb(255, 240, 200)"],
        ["La oferta tiene fondo rojo semitransparente con rgba()", H.s(".oferta").backgroundColor === "rgba(230, 57, 70, 0.25)"],
        ["La nota es verde y está escrita con hsl()", H.s(".nota").color === H.c("hsl(140, 70%, 30%)") && /hsl\(/i.test(H.code)]
      ] },
    { t: "Ficha de producto", nivel: 0, tema: "UD2T5 · Bordes",
      en: "Bordes distintos en cada lado de la <code>.ficha</code>: arriba <code>6px solid navy</code>, abajo <code>3px dashed gray</code> e izquierda <code>8px double orange</code>. La derecha, <b>sin borde</b>. Redondea solo las dos esquinas de arriba (12px) y dale 15px de padding.",
      html: '<div class="ficha">\n  <h3>Portátil ThinkPad T14s</h3>\n  <p>Reacondicionado · 349 €</p>\n</div>',
      sol: ".ficha {\n  border-top: 6px solid navy;\n  border-bottom: 3px dashed gray;\n  border-left: 8px double orange;\n  border-top-left-radius: 12px;\n  border-top-right-radius: 12px;\n  padding: 15px;\n}",
      hint: "Hay una propiedad por lado: border-top, border-right, border-bottom y border-left. Para una sola esquina: border-top-left-radius.",
      ck: H => { const f = H.s(".ficha"); return [
        ["Arriba: 6px solid navy", H.w(f.borderTopWidth, 6) && f.borderTopStyle === "solid" && f.borderTopColor === H.c("navy")],
        ["Abajo: 3px dashed gray", H.w(f.borderBottomWidth, 3) && f.borderBottomStyle === "dashed" && f.borderBottomColor === H.c("gray")],
        ["Izquierda: 8px double orange", H.w(f.borderLeftWidth, 8) && f.borderLeftStyle === "double" && f.borderLeftColor === H.c("orange")],
        ["Derecha sin borde (y los otros lados sí)", f.borderRightStyle === "none" && f.borderTopStyle !== "none" && f.borderLeftStyle !== "none"],
        ["Solo las esquinas de arriba redondeadas (12px)", f.borderTopLeftRadius === "12px" && f.borderTopRightRadius === "12px" && f.borderBottomLeftRadius === "0px" && f.borderBottomRightRadius === "0px"],
        ["Padding de 15px", ["Top", "Right", "Bottom", "Left"].every(k => f["padding" + k] === "15px")]
      ]; } },
    { t: "La caja exacta", nivel: 1, tema: "UD2T6 · Modelo de cajas",
      en: "El <code>.panel</code> tiene que medir <b>300px en total</b> aunque lleve padding y borde: <code>box-sizing: border-box</code>, <code>width: 300px</code>, padding de 20px arriba/abajo y 10px a los lados <b>en una sola línea</b>, borde de 5px sólido y centrado con <code>margin: 0 auto</code>. La <code>.nota</code> se queda en content-box: <code>width: 100px</code>, padding de 10px y borde de 2px sólido. Tiene que medir <b>124px</b> en pantalla.",
      html: '<div class="panel">Panel de 300px justos</div>\n<div class="nota">Nota</div>',
      sol: ".panel {\n  box-sizing: border-box;\n  width: 300px;\n  padding: 20px 10px;\n  border: 5px solid black;\n  margin: 0 auto;\n}\n\n.nota {\n  width: 100px;\n  padding: 10px;\n  border: 2px solid black;\n}",
      hint: "Con 2 valores, padding: 20px 10px; → el primero arriba/abajo y el segundo a los lados. La .nota mide 100 + 10·2 + 2·2.",
      ck: H => { const p = H.s(".panel"), n = H.s(".nota"), pe = H.el(".panel"), ne = H.el(".nota"); return [
        ["El panel usa border-box y mide 300px en pantalla", p.boxSizing === "border-box" && pe && pe.offsetWidth === 300],
        ["Padding 20px 10px escrito en una línea", p.paddingTop === "20px" && p.paddingBottom === "20px" && p.paddingLeft === "10px" && p.paddingRight === "10px" && /padding\s*:\s*20px\s+10px\s*(;|})/.test(H.code)],
        ["Borde de 5px sólido", H.w(p.borderTopWidth, 5) && p.borderTopStyle === "solid"],
        ["Centrado (margin auto)", parseFloat(p.marginLeft) > 0 && p.marginLeft === p.marginRight],
        ["La nota sigue en content-box y mide 124px", n.boxSizing === "content-box" && ne && ne.offsetWidth === 124]
      ]; } },
    { t: "Portada del festival", nivel: 1, tema: "UD2T4 · Fondos",
      en: "La <code>.portada</code>: imagen <code>escenario.jpg</code> de fondo que <b>cubra todo</b> (cover), centrada, sin repetir y <b>fija</b> al hacer scroll, con <code>60vh</code> de alto. El <code>.velo</code>: fondo negro al 60 % con <code>rgba</code> y letra blanca. El párrafo <code>.agotado</code>, a medio ver con <code>opacity: 0.4</code>.",
      html: '<section class="portada">\n  <div class="velo">\n    <h2>Festival de Chipiona</h2>\n  </div>\n</section>\n<p class="agotado">Entradas VIP · AGOTADAS</p>',
      sol: ".portada {\n  background-image: url(escenario.jpg);\n  background-size: cover;\n  background-position: center;\n  background-repeat: no-repeat;\n  background-attachment: fixed;\n  height: 60vh;\n}\n\n.velo {\n  background-color: rgba(0, 0, 0, 0.6);\n  color: white;\n}\n\n.agotado {\n  opacity: 0.4;\n}",
      hint: "Son cinco propiedades background-*: image, size, position, repeat y attachment. Negro al 60 % = rgba(0, 0, 0, 0.6).",
      ck: H => { const p = H.s(".portada"), v = H.s(".velo"); return [
        ["Imagen escenario.jpg", /escenario\.jpg/.test(p.backgroundImage || "")],
        ["Cubre todo (cover)", p.backgroundSize === "cover"],
        ["Centrada y sin repetir", p.backgroundPositionX === "50%" && p.backgroundPositionY === "50%" && p.backgroundRepeat === "no-repeat"],
        ["Fija al hacer scroll", p.backgroundAttachment === "fixed"],
        ["60vh de alto", H.d(".portada", "height") === "60vh"],
        ["Velo negro al 60 % y letra blanca", v.backgroundColor === "rgba(0, 0, 0, 0.6)" && v.color === H.c("white")],
        ["Agotado con opacity 0.4", H.s(".agotado").opacity === "0.4"]
      ]; } },
    { t: "Tipografía de la tienda", nivel: 1, tema: "UD2T7 · Texto y fuentes",
      en: "Carga la fuente <b>Audiowide</b> de Google Fonts con <code>@import url(\"https://fonts.googleapis.com/css2?family=Audiowide&amp;display=swap\");</code> (arriba del todo) y úsala en el <code>h1</code>. El <code>h1</code>, además, en mayúsculas, con 4px entre letras y con sombra. El <code>.lema</code> en cursiva y con 8px entre palabras. El <code>.texto</code> justificado, con sangría de 25px e interlineado 1.7. La <code>.firma</code> en versalitas.",
      html: '<h1>SalmeOffice</h1>\n<p class="lema">Tu oficina, a otro nivel</p>\n<p class="texto">Llevamos más de diez años vendiendo material de oficina e informática en Chipiona. Ven a vernos y te asesoramos sin compromiso.</p>\n<p class="firma">El equipo de SalmeOffice</p>',
      sol: "@import url(\"https://fonts.googleapis.com/css2?family=Audiowide&display=swap\");\n\nh1 {\n  font-family: 'Audiowide', sans-serif;\n  text-transform: uppercase;\n  letter-spacing: 4px;\n  text-shadow: 2px 2px 3px gray;\n}\n\n.lema {\n  font-style: italic;\n  word-spacing: 8px;\n}\n\n.texto {\n  text-align: justify;\n  text-indent: 25px;\n  line-height: 1.7;\n}\n\n.firma {\n  font-variant: small-caps;\n}",
      hint: "El @import tiene que ser lo PRIMERO del CSS. Entre letras: letter-spacing; entre palabras: word-spacing; sangría: text-indent.",
      ck: H => { const h = H.s("h1"), l = H.s(".lema"), t = H.s(".texto"); return [
        ["@import de Audiowide arriba del todo", /^@import/i.test(H.code.trim()) && /audiowide/i.test(H.code.split("\n")[0])],
        ["El h1 usa Audiowide", /audiowide/i.test(h.fontFamily || "")],
        ["h1 en mayúsculas, con 4px entre letras y sombra", h.textTransform === "uppercase" && h.letterSpacing === "4px" && !!h.textShadow && h.textShadow !== "none"],
        ["Lema en cursiva con 8px entre palabras", l.fontStyle === "italic" && l.wordSpacing === "8px"],
        ["Texto justificado con sangría de 25px", t.textAlign === "justify" && t.textIndent === "25px"],
        ["Interlineado 1.7", H.d(".texto", "line-height") === "1.7"],
        ["Firma en versalitas", H.s(".firma").fontVariantCaps === "small-caps"]
      ]; } },
    { t: "Formulario de reservas", nivel: 1, tema: "UD2T3 · Selectores",
      en: "Las <code>label</code> en negrita y en bloque (cada una en su línea). <b>Solo</b> el input de tipo email con borde de <code>2px solid teal</code> (el de texto no se toca). Cualquier <code>input</code>, cuando tenga el <b>foco</b>, con fondo <code>lightyellow</code>. Y el <code>button</code>, con el ratón encima, con fondo <code>crimson</code> y letra blanca.",
      html: '<form>\n  <label>Nombre</label>\n  <input type="text" placeholder="Tu nombre">\n  <label>Correo</label>\n  <input type="email" placeholder="tu@correo.com">\n  <button type="button">Reservar</button>\n</form>',
      sol: "label {\n  font-weight: bold;\n  display: block;\n}\n\ninput[type=\"email\"] {\n  border: 2px solid teal;\n}\n\ninput:focus {\n  background-color: lightyellow;\n}\n\nbutton:hover {\n  background-color: crimson;\n  color: white;\n}",
      hint: "Selector de atributo: input[type=\"email\"]. Pseudoclases: input:focus y button:hover.",
      ck: H => { const e = H.s('input[type="email"]'), t = H.s('input[type="text"]');
        const f = H.d(s => /:focus$/.test(s) && /input/.test(s), "background-color"), hb = H.d(s => /button:hover$/.test(s), "background-color"), hc = H.d(s => /button:hover$/.test(s), "color");
        return [
          ["Las label en negrita y en bloque", H.all("label", x => +x.fontWeight >= 700 && x.display === "block")],
          ["El email con borde 2px solid teal", H.w(e.borderTopWidth, 2) && e.borderTopStyle === "solid" && e.borderTopColor === H.c("teal")],
          ["El de texto no tiene ese borde", e.borderTopColor === H.c("teal") && t.borderTopColor !== H.c("teal")],
          ["input:focus con fondo lightyellow", !!f && H.c(f) === H.c("lightyellow")],
          ["button:hover con fondo crimson y letra blanca", !!hb && H.c(hb) === H.c("crimson") && !!hc && H.c(hc) === H.c("white")]
        ]; } },
    { t: "Menú que se pega", nivel: 1, tema: "UD2T7 · Display y position",
      en: "El <code>.menu</code> se queda <b>pegado arriba</b> al hacer scroll (<code>sticky</code> con <code>top: 0</code>), delante con <code>z-index: 5</code> y fondo blanco. Quita las viñetas del <code>ul</code>, pon los <code>li</code> uno al lado del otro con <code>inline-block</code> y 15px de margen a la derecha. Los enlaces sin subrayado y, con el ratón encima, de color <code>#e63946</code>.",
      html: '<nav class="menu">\n  <ul>\n    <li><a href="#">Inicio</a></li>\n    <li><a href="#">Carta</a></li>\n    <li><a href="#">Reservas</a></li>\n  </ul>\n</nav>\n<p>Baja con la rueda: el menú se queda arriba.</p>\n<p>Más contenido…</p>\n<p>Más contenido…</p>\n<p>Más contenido…</p>\n<p>Más contenido…</p>\n<p>Más contenido…</p>\n<p>Fin.</p>',
      sol: ".menu {\n  position: sticky;\n  top: 0;\n  z-index: 5;\n  background-color: white;\n}\n\n.menu ul {\n  list-style-type: none;\n}\n\n.menu li {\n  display: inline-block;\n  margin-right: 15px;\n}\n\n.menu a {\n  text-decoration: none;\n}\n\n.menu a:hover {\n  color: #e63946;\n}",
      hint: "Las viñetas se quitan en el ul con list-style-type: none. El hover va en el enlace: .menu a:hover",
      ck: H => { const m = H.s(".menu"), hv = H.d(s => /a:hover$/.test(s), "color"); return [
        ["Sticky arriba del todo (top: 0)", m.position === "sticky" && m.top === "0px"],
        ["z-index 5 y fondo blanco", m.zIndex === "5" && m.backgroundColor === H.c("white")],
        ["La lista sin viñetas", H.s(".menu ul").listStyleType === "none"],
        ["Los li en línea (inline-block) con 15px a la derecha", H.all(".menu li", x => x.display === "inline-block" && x.marginRight === "15px")],
        ["Enlaces sin subrayado", H.all(".menu a", x => x.textDecorationLine === "none")],
        ["Con el ratón encima, #e63946", !!hv && H.c(hv) === "rgb(230, 57, 70)"]
      ]; } },
    { t: "La insignia de NUEVO", nivel: 1, tema: "UD2T7 · Position",
      en: "El <code>.producto</code> mide 220px de ancho, tiene borde de <code>1px solid gray</code> y sirve de <b>referencia</b> para su hija (position relative). La <code>.insignia</code> va <b>absoluta</b>, salida por la esquina: <code>top: -10px</code> y <code>right: -10px</code>, con fondo <code>gold</code>, redondeada con <code>border-radius: 50%</code> y delante con <code>z-index: 2</code>.",
      html: '<div class="producto">\n  <span class="insignia">NUEVO</span>\n  <h3>Ratón inalámbrico</h3>\n  <p>12,99 €</p>\n</div>',
      sol: ".producto {\n  position: relative;\n  width: 220px;\n  border: 1px solid gray;\n}\n\n.insignia {\n  position: absolute;\n  top: -10px;\n  right: -10px;\n  background-color: gold;\n  border-radius: 50%;\n  z-index: 2;\n}",
      hint: "Un absolute se coloca respecto al primer padre que no sea static. Por eso el padre lleva position: relative.",
      ck: H => { const p = H.s(".producto"), i = H.s(".insignia"); return [
        ["El producto es relative, de 220px y borde gris", p.position === "relative" && p.width === "220px" && H.w(p.borderTopWidth, 1) && p.borderTopColor === H.c("gray")],
        ["La insignia es absolute", i.position === "absolute"],
        ["Salida por la esquina: top -10px y right -10px", i.top === "-10px" && i.right === "-10px"],
        ["Fondo gold y border-radius 50%", i.backgroundColor === H.c("gold") && H.d(".insignia", "border-radius") === "50%"],
        ["Delante con z-index 2", i.zIndex === "2"]
      ]; } },
    { t: "Esconder y enseñar", nivel: 0, tema: "UD2T7 · Display",
      en: "El <code>.spoiler</code> se oculta pero <b>deja su hueco</b>. El <code>.anuncio</code> desaparece <b>sin dejar hueco</b>. Los <code>.chip</code> van en línea pero con medidas: 100px de ancho, texto centrado, 6px de padding y fondo <code>lightgreen</code>.",
      html: '<p class="spoiler">El asesino es el mayordomo</p>\n<p class="anuncio">PUBLICIDAD MOLESTA</p>\n<span class="chip">HTML</span>\n<span class="chip">CSS</span>\n<p>Fin de la página</p>',
      sol: ".spoiler {\n  visibility: hidden;\n}\n\n.anuncio {\n  display: none;\n}\n\n.chip {\n  display: inline-block;\n  width: 100px;\n  text-align: center;\n  padding: 6px;\n  background-color: lightgreen;\n}",
      hint: "visibility: hidden deja el hueco; display: none no. Un span solo acepta width si es inline-block.",
      ck: H => { const sp = H.s(".spoiler"); return [
        ["El spoiler oculto pero con su hueco", sp.visibility === "hidden" && sp.display !== "none"],
        ["El anuncio desaparece del todo", H.s(".anuncio").display === "none"],
        ["Los chips en inline-block de 100px", H.all(".chip", x => x.display === "inline-block" && x.width === "100px")],
        ["Texto centrado y 6px de padding", H.all(".chip", x => x.textAlign === "center" && x.paddingTop === "6px" && x.paddingLeft === "6px")],
        ["Fondo lightgreen", H.all(".chip", x => x.backgroundColor === H.c("lightgreen"))]
      ]; } },
    { t: "Unidades que se adaptan", nivel: 1, tema: "UD2T5 · Unidades",
      en: "La <code>.pantalla</code> ocupa el 100 % del <b>alto de la ventana</b> (<code>vh</code>) y el 90 % del ancho de su padre (<code>%</code>), con <code>font-size: 20px</code> y un padding de <code>1em</code>. Su <code>h2</code> mide <code>2rem</code> (relativo al html). Su <code>p</code> mide <code>1.5em</code> (relativo al padre: te tienen que salir 30px).",
      html: '<div class="pantalla">\n  <h2>Bienvenido</h2>\n  <p>Este texto crece con su padre.</p>\n</div>',
      sol: ".pantalla {\n  height: 100vh;\n  width: 90%;\n  font-size: 20px;\n  padding: 1em;\n}\n\n.pantalla h2 {\n  font-size: 2rem;\n}\n\n.pantalla p {\n  font-size: 1.5em;\n}",
      hint: "em mira la letra del padre (20px · 1.5 = 30px). rem mira la del html, que por defecto es 16px.",
      ck: H => { const p = H.s(".pantalla"), h2 = H.d(s => /(^|\s)h2$/.test(s), "font-size"), pp = H.d(s => /(^|\s)p$/.test(s), "font-size"), pad = H.d(".pantalla", "padding") || H.d(".pantalla", "padding-top"); return [
        ["Alto 100vh", H.d(".pantalla", "height") === "100vh"],
        ["Ancho 90%", H.d(".pantalla", "width") === "90%"],
        ["Letra de 20px y padding de 1em", p.fontSize === "20px" && /^1em$/.test(pad || "")],
        ["El h2 mide 2rem", h2 === "2rem"],
        ["El p mide 1.5em (30px)", /em$/.test(pp || "") && !/rem$/.test(pp || "") && H.s(".pantalla p").fontSize === "30px"]
      ]; } },
    { t: "Selectores sin tocar el HTML", nivel: 1, tema: "UD2T3 · Selectores",
      en: "Sin tocar el HTML: quita el <b>margen a todo</b> con el selector universal. Los <code>h2</code> y <code>h3</code> de color <code>#1d3557</code> <b>en una sola regla</b> (con coma). Solo los párrafos de <b>dentro de</b> <code>.pie</code> a 13px. El <code>#destacado</code> con borde izquierdo de <code>5px solid gold</code>. Y los <code>li</code> impares con fondo <code>#f1f1f1</code>.",
      html: '<h2>Novedades</h2>\n<p id="destacado">¡Abrimos los domingos!</p>\n<h3>Horario</h3>\n<ul>\n  <li>Lunes a viernes</li>\n  <li>Sábados</li>\n  <li>Domingos</li>\n</ul>\n<div class="pie">\n  <p>© SalmeOffice</p>\n  <p>Chipiona (Cádiz)</p>\n</div>\n<p class="fuera">Este párrafo no está en el pie.</p>',
      sol: "* {\n  margin: 0;\n}\n\nh2, h3 {\n  color: #1d3557;\n}\n\n.pie p {\n  font-size: 13px;\n}\n\n#destacado {\n  border-left: 5px solid gold;\n}\n\nli:nth-child(odd) {\n  background-color: #f1f1f1;\n}",
      hint: "Impares = li:nth-child(odd). «Dentro de» = espacio entre selectores: .pie p",
      ck: H => { const d = H.s("#destacado"), L = [...H.doc.querySelectorAll("li")].map(x => H.doc.defaultView.getComputedStyle(x).backgroundColor), g = H.c("#f1f1f1"); return [
        ["Margen 0 a todo con *", /(^|[}\s])\*\s*\{/.test(H.code) && H.s("h2").marginTop === "0px" && H.s("p").marginTop === "0px"],
        ["h2 y h3 #1d3557 en una regla con coma", H.s("h2").color === "rgb(29, 53, 87)" && H.s("h3").color === "rgb(29, 53, 87)" && /h[23]\s*,\s*h[23]/.test(H.code)],
        ["Solo los p del .pie a 13px", H.all(".pie p", x => x.fontSize === "13px") && H.s(".fuera").fontSize !== "13px"],
        ["#destacado con borde izquierdo 5px solid gold", H.w(d.borderLeftWidth, 5) && d.borderLeftStyle === "solid" && d.borderLeftColor === H.c("gold")],
        ["Los li impares con fondo #f1f1f1", L.length === 3 && L[0] === g && L[2] === g && L[1] !== g]
      ]; } },
    { t: "Tipo examen · Tarjeta de oferta", nivel: 2, tema: "Repaso UD2",
      en: "La <code>.tarjeta</code> mide <b>280px en total</b> (border-box), con padding de 16px, borde <code>2px solid #dddddd</code>, esquinas de 14px y <b>centrada</b>. Su <code>h2</code> en mayúsculas y de color <code>crimson</code>. El <code>.precio</code> a 28px y en negrita. El <code>.boton</code> en línea pero con medidas (inline-block), padding <code>10px 20px</code>, fondo <code>crimson</code>, letra blanca, sin subrayado y esquinas de 8px. Con el ratón encima, fondo <code>darkred</code>.",
      html: '<div class="tarjeta">\n  <h2>Oferta</h2>\n  <p class="precio">19,99 €</p>\n  <a class="boton" href="#">Lo quiero</a>\n</div>',
      sol: ".tarjeta {\n  box-sizing: border-box;\n  width: 280px;\n  padding: 16px;\n  border: 2px solid #dddddd;\n  border-radius: 14px;\n  margin: 0 auto;\n}\n\n.tarjeta h2 {\n  text-transform: uppercase;\n  color: crimson;\n}\n\n.precio {\n  font-size: 28px;\n  font-weight: bold;\n}\n\n.boton {\n  display: inline-block;\n  padding: 10px 20px;\n  background-color: crimson;\n  color: white;\n  text-decoration: none;\n  border-radius: 8px;\n}\n\n.boton:hover {\n  background-color: darkred;\n}",
      hint: "Ve caja por caja: primero .tarjeta, luego su h2, luego .precio y al final .boton y .boton:hover.",
      ck: H => { const t = H.s(".tarjeta"), te = H.el(".tarjeta"), b = H.s(".boton"), hv = H.d(s => /\.boton:hover$/.test(s), "background-color"); return [
        ["Tarjeta de 280px en total (border-box)", t.boxSizing === "border-box" && te && te.offsetWidth === 280],
        ["Padding 16px, borde 2px solid #dddddd y esquinas de 14px", t.paddingTop === "16px" && t.paddingLeft === "16px" && H.w(t.borderTopWidth, 2) && t.borderTopStyle === "solid" && t.borderTopColor === "rgb(221, 221, 221)" && t.borderTopLeftRadius === "14px"],
        ["Tarjeta centrada", parseFloat(t.marginLeft) > 0 && t.marginLeft === t.marginRight],
        ["h2 en mayúsculas y crimson", H.s(".tarjeta h2").textTransform === "uppercase" && H.s(".tarjeta h2").color === H.c("crimson")],
        ["Precio de 28px en negrita", H.s(".precio").fontSize === "28px" && +H.s(".precio").fontWeight >= 700],
        ["Botón inline-block con padding 10px 20px", b.display === "inline-block" && b.paddingTop === "10px" && b.paddingLeft === "20px"],
        ["Botón crimson, letra blanca, sin subrayado y esquinas de 8px", b.backgroundColor === H.c("crimson") && b.color === H.c("white") && b.textDecorationLine === "none" && b.borderTopLeftRadius === "8px"],
        ["Con el ratón encima, darkred", !!hv && H.c(hv) === H.c("darkred")]
      ]; } },
    { t: "Tipo examen · Cabecera fija", nivel: 2, tema: "Repaso UD2",
      en: "La <code>.cabecera</code> va <b>fija</b> arriba (<code>position: fixed</code>, <code>top: 0</code>, <code>left: 0</code>), con el 100 % de ancho, <code>z-index: 10</code>, fondo <code>#1d3557</code> y letra blanca. Los enlaces del <code>nav</code>: blancos, sin subrayado y con <code>margin: 0 10px</code>; con el ratón encima, <code>gold</code>. Como la cabecera fija ya no ocupa sitio, el <code>.contenido</code> necesita <code>margin-top: 90px</code>.",
      html: '<header class="cabecera">\n  <h1>SalmeOffice</h1>\n  <nav>\n    <a href="#">Tienda</a>\n    <a href="#">Ofertas</a>\n    <a href="#">Contacto</a>\n  </nav>\n</header>\n<main class="contenido">\n  <p>Contenido de la página…</p>\n</main>',
      sol: ".cabecera {\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: 100%;\n  z-index: 10;\n  background-color: #1d3557;\n  color: white;\n}\n\nnav a {\n  color: white;\n  text-decoration: none;\n  margin: 0 10px;\n}\n\nnav a:hover {\n  color: gold;\n}\n\n.contenido {\n  margin-top: 90px;\n}",
      hint: "fixed saca la cabecera del flujo: por eso el contenido se mete debajo si no le das margin-top.",
      ck: H => { const c = H.s(".cabecera"), hv = H.d(s => /a:hover$/.test(s), "color"); return [
        ["Fija arriba a la izquierda", c.position === "fixed" && c.top === "0px" && c.left === "0px"],
        ["100 % de ancho y z-index 10", H.d(".cabecera", "width") === "100%" && c.zIndex === "10"],
        ["Fondo #1d3557 y letra blanca", c.backgroundColor === "rgb(29, 53, 87)" && c.color === H.c("white")],
        ["Enlaces blancos y sin subrayado", H.all("nav a", x => x.color === H.c("white") && x.textDecorationLine === "none")],
        ["Enlaces con margin 0 10px", H.all("nav a", x => x.marginLeft === "10px" && x.marginRight === "10px")],
        ["Con el ratón encima, gold", !!hv && H.c(hv) === H.c("gold")],
        ["El contenido con margin-top de 90px", H.s(".contenido").marginTop === "90px"]
      ]; } }
  ];
  const NIVEL = [["Calentamiento", "lv0"], ["Medio", "lv1"], ["Tipo examen", "lv2"]];

  // ================= GUARDADO =================
  const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const retoDone = () => (rd("apuntia.ej", {})["css-dev"] || {});
  const memDone = () => (rd("apuntia.mem", {}).css || {});
  const markReto = i => { const D = rd("apuntia.ej", {}); D["css-dev"] = D["css-dev"] || {}; const first = !D["css-dev"][i]; if (first) { D["css-dev"][i] = Date.now(); wr("apuntia.ej", D); } return first; };
  const markMem = i => { const D = rd("apuntia.mem", {}); D.css = D.css || {}; const first = !D.css[i]; if (first) { D.css[i] = Date.now(); wr("apuntia.mem", D); } return first; };
  const DEV = () => rd("apuntia.dev", { best: {}, streak: 0 });
  const draftKey = i => "apuntia.dev.code." + i;

  // ================= ESTILOS =================
  const st = document.createElement("style");
  st.textContent = `
.dv-hero{position:relative;overflow:hidden;border-radius:26px;padding:clamp(22px,4vw,36px);background:linear-gradient(135deg,var(--h1),var(--h2));color:#fff;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px;align-items:center}
.dv-hero h2{font-size:clamp(30px,4.6vw,44px);line-height:1.02;color:#fff}
.dv-hero p{margin:10px 0 0;font-size:17px;opacity:.95;max-width:46ch}
.dv-code{position:relative;font:600 clamp(13px,1.6vw,15px)/1.7 "JetBrains Mono",monospace;background:#04161dcc;border-radius:18px;padding:16px 18px;color:#d6f2ea;box-shadow:0 14px 30px #00000033;transform:rotate(2deg)}
.dv-code .k{color:#ffc23d}.dv-code .p{color:#7cc7ff}.dv-code .v{color:#7ee2b8}
.dv-code .ok{position:absolute;right:-10px;top:-12px;background:#fff;color:var(--mint-d);font:900 13px Nunito,sans-serif;padding:6px 10px;border-radius:12px;transform:rotate(4deg);box-shadow:0 6px 14px #0002}
.dv-caret{display:inline-block;width:8px;height:1.1em;background:#7ee2b8;vertical-align:-2px;animation:dvBlink 1s steps(1) infinite}
@keyframes dvBlink{50%{opacity:0}}
.dv-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.dv-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:12px;background:#ffffff26;font:900 14px Nunito,sans-serif}
@media(max-width:760px){.dv-hero{grid-template-columns:1fr}.dv-code{transform:none}}
.dv-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:20px 0 8px}
@media(max-width:760px){.dv-modes{grid-template-columns:1fr}}
.dv-mode{border:2px solid var(--line);border-bottom-width:5px;border-radius:24px;background:var(--card);padding:20px;display:grid;gap:12px;align-content:start}
.dv-mode .ic{width:52px;height:52px;border-radius:16px;display:grid;place-items:center}
.dv-mode h3{font-size:22px}.dv-mode p{margin:0;color:var(--soft)}
.dv-mode .acts{display:flex;flex-wrap:wrap;gap:8px}.dv-mode .acts .btn{flex:1;min-width:140px}
.dv-pbar{height:12px;border-radius:9px;background:var(--ice);overflow:hidden}.dv-pbar i{display:block;height:100%;border-radius:9px;background:var(--mint);transition:width .5s cubic-bezier(.2,.8,.2,1)}
.dv-plab{display:flex;justify-content:space-between;font:800 13px Nunito,sans-serif;color:var(--soft);margin-bottom:6px}
.dv-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-size:22px;margin:28px 0 12px}.dv-h small{font:700 14px Nunito,sans-serif;color:var(--soft)}
.dv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px}
.dv-card{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center;text-align:left;padding:14px 16px;border:2px solid var(--line);border-bottom-width:4px;border-radius:18px;background:var(--card);color:var(--ink);font:inherit;cursor:pointer}
.dv-card:active{transform:translateY(2px);border-bottom-width:2px}
.dv-card b{display:block;font:800 16px Nunito,sans-serif;line-height:1.25}.dv-card small{color:var(--soft);font-weight:700}
.dv-n{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font:900 16px Nunito,sans-serif}
.lv0 .dv-n{background:var(--mint-t);color:var(--mint-d)}.lv1 .dv-n{background:light-dark(#e3efff,#16304d);color:var(--sky-d)}.lv2 .dv-n{background:light-dark(#fff1e6,#3d2612);color:var(--fire)}
.dv-card.ok .dv-n{background:var(--mint);color:#fff}
.dv-tag{display:inline-block;padding:3px 10px;border-radius:8px;font:900 12px Nunito,sans-serif;text-transform:uppercase;letter-spacing:.5px}
.dv-tag.lv0{background:var(--mint);color:#fff}.dv-tag.lv1{background:var(--sky);color:#fff}.dv-tag.lv2{background:var(--fire);color:#fff}
.dv-back{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:0;border-radius:12px;background:var(--ice);color:var(--ink);font:800 14px Nunito,sans-serif;cursor:pointer}
/* --- a memoria --- */
.dv-mtop{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;margin-bottom:18px}
.dv-x{width:42px;height:42px;border-radius:12px;border:0;background:var(--ice);color:var(--soft);font:900 20px Nunito,sans-serif;cursor:pointer}
.dv-streak{display:inline-flex;align-items:center;gap:6px;font:900 17px Nunito,sans-serif;color:var(--soft)}.dv-streak.hot{color:var(--fire)}
.dv-q{max-width:720px;margin:0 auto}
.dv-qcard{border:2px solid var(--line);border-bottom-width:5px;border-radius:26px;background:var(--card);padding:clamp(20px,4vw,34px)}
.dv-qcard .lab{font:900 13px Nunito,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--soft)}
.dv-qcard h3{font-size:clamp(23px,3.4vw,30px);margin:8px 0 18px;min-height:2.2em}
.dv-in{width:100%;font:600 20px "JetBrains Mono",monospace;padding:14px 16px;min-height:58px;border-radius:16px;border:2px solid var(--line);border-bottom-width:4px;background:var(--bg);color:var(--ink);outline:none}
.dv-in:focus{border-color:var(--mint)}
.dv-in.ok{border-color:var(--ok);background:var(--okbg)}.dv-in.bad{border-color:var(--bad);background:var(--badbg)}
.dv-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.dv-row .btn{flex:1;min-width:130px}
.dv-fb{margin-top:16px;border-radius:18px;padding:16px 18px;display:grid;gap:6px;font-size:16.5px;line-height:1.55;animation:dvRise .3s cubic-bezier(.2,.8,.2,1)}
.dv-fb strong{font:900 19px Nunito,sans-serif}
.dv-fb.ok{background:var(--okbg)}.dv-fb.ok strong{color:var(--ok)}
.dv-fb.bad{background:var(--badbg)}.dv-fb.bad strong{color:var(--bad)}
.dv-fb.hint{background:light-dark(#fff6d8,#3a3212);color:light-dark(#7a5200,#ffe08a)}
.dv-fb code,.dv-en code{font:600 .9em "JetBrains Mono",monospace;background:var(--ice);padding:1px 7px;border-radius:7px;color:var(--ink)}
@keyframes dvRise{from{opacity:0;transform:translateY(6px)}}
.dv-tip{color:var(--soft);font-size:14px;text-align:center;margin-top:14px}
.dv-end{text-align:center;display:grid;gap:10px;justify-items:center}
.dv-end .big{font:900 clamp(40px,7vw,60px)/1 Nunito,sans-serif;color:var(--mint-d)}
.dv-stats{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.dv-stat{border:2px solid var(--line);border-radius:16px;padding:10px 16px;min-width:110px}.dv-stat b{display:block;font:900 24px Nunito,sans-serif}.dv-stat span{font-size:13px;color:var(--soft)}
.dv-list{text-align:left;width:100%;display:grid;gap:8px;margin-top:6px}
.dv-li{border:2px solid var(--line);border-radius:14px;padding:10px 14px;font-size:15px}.dv-li code{font:600 14px "JetBrains Mono",monospace;color:var(--mint-d)}
/* --- retos --- */
.dv-rhead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:14px 0}
.dv-clock{display:inline-flex;align-items:center;gap:8px;font:900 18px Nunito,sans-serif;background:var(--ice);border-radius:12px;padding:6px 12px;font-variant-numeric:tabular-nums}
.dv-clock small{font:700 13px Nunito,sans-serif;color:var(--soft)}
.dv-en{border:2px solid var(--line);border-radius:20px;padding:16px 18px;background:var(--card);margin-bottom:14px}
.dv-en h3{font-size:22px;margin:8px 0 6px}.dv-en p{margin:0;font-size:16.5px;line-height:1.6}
.dv-work{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media(max-width:860px){.dv-work{grid-template-columns:minmax(0,1fr)}}
.dv-pane{border:2px solid var(--line);border-radius:20px;overflow:hidden;background:var(--card);display:flex;flex-direction:column}
.dv-pane>span{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 14px;font:800 13px Nunito,sans-serif;color:var(--soft);background:var(--ice)}
.dv-ed{flex:1;width:100%;min-height:300px;border:0;resize:vertical;padding:14px 16px;background:#04161d;color:#d6f2ea;font:14.5px/1.65 "JetBrains Mono",ui-monospace,monospace;tab-size:2;outline:none}
.dv-ed:focus-visible{box-shadow:inset 0 0 0 3px var(--mint)}
.dv-html{font:12.5px/1.5 "JetBrains Mono",monospace;background:var(--ice);color:var(--ink);margin:0;padding:10px 14px;white-space:pre-wrap;max-height:170px;overflow:auto;border-top:2px solid var(--line)}
.dv-frame{width:100%;height:280px;border:0;background:#fff;display:block}
.dv-checks{padding:14px;display:grid;gap:8px}
.dv-cmeter{display:flex;align-items:center;gap:10px;font:900 14px Nunito,sans-serif;color:var(--soft)}.dv-cmeter .dv-pbar{flex:1}
.dv-c{display:flex;gap:10px;align-items:flex-start;padding:9px 12px;border-radius:12px;font-weight:700;font-size:15px;background:var(--ice);color:var(--soft);transition:background .2s,color .2s}
.dv-c i{font-style:normal;font-weight:900;flex:none;width:22px;height:22px;border-radius:7px;display:grid;place-items:center;background:var(--line);color:var(--card);font-size:13px}
.dv-c.y{background:color-mix(in srgb,var(--mint) 16%,transparent);color:var(--mint-d)}.dv-c.y i{background:var(--mint);color:#fff}
.dv-c.pop{animation:dvPop .35s}
@keyframes dvPop{40%{transform:scale(1.03)}}
.dv-warn{display:grid;gap:6px}.dv-warn p{margin:0;padding:8px 12px;border-radius:12px;background:light-dark(#fff6d8,#3a3212);color:light-dark(#7a5200,#ffe08a);font-size:14.5px;font-weight:700}
.dv-warn code{font:600 13px "JetBrains Mono",monospace}
.dv-win{display:grid;gap:4px;text-align:center;padding:16px;border-radius:18px;background:var(--mint);color:#fff;animation:dvRise .3s}
.dv-win b{font:900 22px Nunito,sans-serif}.dv-win span{font-weight:800;opacity:.95}
.dv-sol{background:#04161d;color:#d6f2ea;border-radius:14px;padding:12px 14px;overflow:auto;font:13.5px/1.6 "JetBrains Mono",monospace;margin:0}
.dv-acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.dv-acts .btn{flex:1;min-width:140px}
.dv-shake{animation:apxShake .35s}`;
  document.head.appendChild(st);

  // ================= INICIO =================
  const bolt = '<svg width="14" height="18" viewBox="0 0 18 22" aria-hidden="true"><path d="M11 1 2 13h6l-1 8 9-12h-6l1-8Z" fill="#ffc23d"/></svg>';
  const flame = '<svg width="16" height="18" viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 0-6 1-9Z" fill="#ff8a3d"/></svg>';
  let view = "home", stopLive = null, cur = -1;

  function home() {
    view = "home"; if (stopLive) stopLive();
    const R = retoDone(), M = memDone(), dev = DEV();
    const nr = RETOS.filter((_, i) => R[i]).length, nm = MEM.filter((_, i) => M[i]).length;
    const xp = nr * 15 + nm * 5;
    box.innerHTML = `
      <div class="dv-hero">
        <div>
          <h2>Desarrolla</h2>
          <p>El gimnasio de CSS: aquí no hay opciones para elegir. Tú escribes y Apuntia te corrige al momento.</p>
          <div class="dv-chips">
            <span class="dv-chip">${bolt}${xp} XP ganados aquí</span>
            <span class="dv-chip">✓ ${nr}/${RETOS.length} retos</span>
            <span class="dv-chip">${flame}Mejor racha: ${dev.streak || 0}</span>
          </div>
        </div>
        <div class="dv-code" aria-hidden="true"><span class="ok">✓ 4/4</span><span class="k">.tarjeta</span> {<br>&nbsp;&nbsp;<span class="p">width</span>: <span class="v">280px</span>;<br>&nbsp;&nbsp;<span class="p">margin</span>: <span class="v">0 auto</span>;<br>&nbsp;&nbsp;<span class="p">border-radius</span>: <span class="v">14px</span>;<span class="dv-caret"></span><br>}</div>
      </div>
      <div class="dv-modes">
        <div class="dv-mode">
          <div class="ic" style="background:light-dark(#fff1e6,#3d2612)"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ff8a3d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg></div>
          <h3>A memoria</h3>
          <p>Te pregunto una propiedad o un valor y lo escribes tú, sin opciones. Las que falles vuelven a salir a las pocas preguntas.</p>
          <div><div class="dv-plab"><span>Dominadas</span><span>${nm}/${MEM.length}</span></div><div class="dv-pbar"><i style="width:${nm / MEM.length * 100}%"></i></div></div>
          <div class="acts"><button type="button" class="btn" data-mem="fast">Ronda de 12</button><button type="button" class="btn ghost" data-mem="todo" ${nm === MEM.length ? "disabled" : ""}>Las que no domino</button></div>
        </div>
        <div class="dv-mode">
          <div class="ic" style="background:var(--mint-t)"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--mint-d)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/></svg></div>
          <h3>Retos en directo</h3>
          <p>Ejercicios tipo examen (UD2T3 a UD2T7). Mientras escribes ves el resultado y cada comprobación se pone en verde. Con cronómetro, para que bajes tu tiempo.</p>
          <div><div class="dv-plab"><span>Superados</span><span>${nr}/${RETOS.length}</span></div><div class="dv-pbar"><i style="width:${nr / RETOS.length * 100}%"></i></div></div>
          <div class="acts"><button type="button" class="btn" data-reto="${Math.max(0, RETOS.findIndex((_, i) => !R[i]))}">${nr ? (nr === RETOS.length ? "Repetir el primero" : "Siguiente reto") : "Empezar el primero"}</button></div>
        </div>
      </div>
      ${NIVEL.map(([n, cls], lv) => `<h3 class="dv-h">${n} <small>${lv === 0 ? "Para soltar la mano" : lv === 1 ? "Un tema de la UD2 cada uno" : "Mezclan de todo, como en el examen"}</small></h3>
        <div class="dv-grid">${RETOS.map((r, i) => [r, i]).filter(([r]) => r.nivel === lv).map(([r, i]) => `<button type="button" class="dv-card ${cls} ${R[i] ? "ok" : ""}" data-reto="${i}"><span class="dv-n">${R[i] ? "✓" : i + 1}</span><span><b>${esc(r.t.replace(/^Tipo examen · /, ""))}</b><small>${esc(r.tema)}${dev.best[i] ? " · ⏱ " + mmss(dev.best[i]) : ""}</small></span></button>`).join("")}</div>`).join("")}`;
  }

  // ================= A MEMORIA =================
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[\s<>'"]/g, "").replace(/;+$/, "").replace(/,+$/, "");
  let M = null;
  function memStart(kind, list) {
    const D = memDone(), idx = MEM.map((_, i) => i), shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    let pool;
    if (list) pool = list;
    else if (kind === "todo") pool = shuf(idx.filter(i => !D[i]));
    else { const nuevas = shuf(idx.filter(i => !D[i])), viejas = shuf(idx.filter(i => D[i])); pool = [...nuevas, ...viejas].slice(0, 12); pool = shuf(pool); }
    if (!pool.length) pool = shuf(idx).slice(0, 12);
    M = { pool, queue: pool.slice(), done: new Set(), fails: {}, streak: 0, best: 0, xp: 0, t0: Date.now(), phase: "ask" };
    view = "mem"; memAsk();
  }
  function memShell() {
    return `<div class="dv-q"><div class="dv-mtop"><button type="button" class="dv-x" data-home aria-label="Salir">✕</button>
      <div class="dv-pbar"><i id="dvBar" style="width:${M.done.size / M.pool.length * 100}%"></i></div>
      <span class="dv-streak ${M.streak >= 3 ? "hot" : ""}" id="dvStreak">${flame}${M.streak}</span></div>
      <div class="dv-qcard" id="dvCard"></div><p class="dv-tip">Escríbela aunque dudes: eso es lo que hace que se quede. Enter para comprobar y otra vez Enter para seguir.</p></div>`;
  }
  function memAsk() {
    if (!M.queue.length) return memEnd();
    if (!document.getElementById("dvCard")) box.innerHTML = memShell();
    const i = M.queue[0], q = MEM[i]; M.phase = "ask"; M.cur = i;
    document.getElementById("dvBar").style.width = M.done.size / M.pool.length * 100 + "%";
    document.getElementById("dvCard").innerHTML = `<div class="lab">${M.done.size + 1 > M.pool.length ? M.pool.length : M.done.size + 1} de ${M.pool.length}${M.fails[i] ? " · ¡otra vez esta!" : ""}</div>
      <h3>${esc(q[0])}</h3>
      <input class="dv-in" id="dvIn" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Escribe aquí…">
      <div class="dv-row"><button type="button" class="btn" data-mcheck>Comprobar</button></div>
      <div class="dv-row"><button type="button" class="btn ghost" data-mhint>Pista</button><button type="button" class="btn ghost" data-mgive>No me la sé</button>${window.EXPLICA ? `<button type="button" class="btn ghost xp-btn" data-mexp>Explícamelo</button>` : ""}</div>
      <div id="dvFb"></div>`;
    const inp = document.getElementById("dvIn"); inp.focus();
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); memCheck(); } });
  }
  function memSetStreak() { const s = document.getElementById("dvStreak"); if (s) { s.innerHTML = flame + M.streak; s.classList.toggle("hot", M.streak >= 3); } }
  function memShown(html, cls) {
    M.phase = "shown";
    const inp = document.getElementById("dvIn"); inp.disabled = true; inp.classList.add(cls === "ok" ? "ok" : "bad");
    document.getElementById("dvFb").innerHTML = `<div class="dv-fb ${cls}">${html}</div>`;
    const acts = document.getElementById("dvCard").querySelectorAll(".dv-row");
    acts[0].innerHTML = `<button type="button" class="btn" data-mnext>Siguiente</button>`;
    acts[1].innerHTML = window.EXPLICA ? `<button type="button" class="btn ghost xp-btn" data-mexp>Explícamelo</button>` : "";
    acts[0].querySelector("button").focus();
    document.getElementById("dvBar").style.width = M.done.size / M.pool.length * 100 + "%";
  }
  function memCheck() {
    if (M.phase === "shown") return memAsk();
    const inp = document.getElementById("dvIn"), v = norm(inp.value), i = M.queue[0], q = MEM[i];
    if (!v) { inp.focus(); return; }
    const ok = q[1].some(a => { const n = norm(a); return n === v || (n.endsWith("()") && v.startsWith(n.slice(0, -1))); }) || norm(q[2]) === v || (/^@import/.test(q[2]) && v.startsWith("@import"));
    if (ok) {
      M.queue.shift(); M.done.add(i); M.streak++; M.best = Math.max(M.best, M.streak);
      const first = !M.fails[i] && markMem(i); if (first) M.xp += 5;
      memSetStreak();
      memShown(`<strong>¡Eso es!${first ? " +5 XP" : ""}</strong><span><code>${esc(q[2])}</code> · ${esc(q[3])}</span>`, "ok");
      if (first) floatXp(inp, "+5 XP");
      fx("play", [3, 5, 10].includes(M.streak) ? "streak" : "ok");
      if ([3, 5, 10].includes(M.streak)) fx("toast", flame + `¡Racha de ${M.streak} seguidas!`);
    } else memWrong("No es eso.");
  }
  function memWrong(pre) {
    const i = M.queue[0], q = MEM[i], inp = document.getElementById("dvIn");
    M.fails[i] = (M.fails[i] || 0) + 1; M.streak = 0; memSetStreak();
    M.queue.shift(); M.queue.splice(Math.min(3, M.queue.length), 0, i);
    memShown(`<strong>${esc(pre)}</strong><span>La respuesta es <code>${esc(q[2])}</code>. ${esc(q[3])}</span><span style="opacity:.8">Te la vuelvo a preguntar en un rato.</span>`, "bad");
    const card = document.getElementById("dvCard"); if (!reduced) { card.classList.remove("dv-shake"); void card.offsetWidth; card.classList.add("dv-shake"); }
    fx("play", "bad"); if (navigator.vibrate) try { navigator.vibrate([20, 40, 20]); } catch (e) {}
    if (inp && !inp.value) inp.value = "—";
  }
  function memHint() {
    if (M.phase !== "ask") return; const a = MEM[M.queue[0]][2].replace(/ \(.*\)|….*$/g, "");
    document.getElementById("dvFb").innerHTML = `<div class="dv-fb hint">💡 Empieza por <code>${esc(a.slice(0, 2))}</code> y tiene ${a.length} caracteres.</div>`;
    document.getElementById("dvIn").focus();
  }
  function memEnd() {
    view = "memEnd";
    const sec = Math.round((Date.now() - M.t0) / 1000), bad = Object.keys(M.fails).map(Number).sort((a, b) => M.fails[b] - M.fails[a]);
    const first = M.pool.length - bad.length, dev = DEV(); let record = false;
    if (M.best > (dev.streak || 0)) { dev.streak = M.best; wr("apuntia.dev", dev); record = true; }
    box.innerHTML = `<div class="dv-q"><div class="dv-qcard dv-end">
      <div class="big">${first === M.pool.length ? "¡Pleno!" : "¡Ronda hecha!"}</div>
      <p style="margin:0;color:var(--soft)">${first === M.pool.length ? "Todas a la primera. Pásate a los retos en directo." : `Has acertado ${first} de ${M.pool.length} a la primera.`}</p>
      <div class="dv-stats"><div class="dv-stat"><b>${Math.floor(sec / 60) ? Math.floor(sec / 60) + "m " : ""}${sec % 60}s</b><span>tiempo</span></div><div class="dv-stat"><b>${M.best}</b><span>mejor racha${record ? " · récord" : ""}</span></div><div class="dv-stat"><b style="color:var(--sun-d)">+${M.xp}</b><span>XP</span></div></div>
      ${bad.length ? `<div class="dv-list"><b style="font-size:15px;color:var(--soft)">Las que más te han costado</b>${bad.map(i => `<div class="dv-li">${esc(MEM[i][0])} → <code>${esc(MEM[i][2])}</code> · ${M.fails[i]} fallo${M.fails[i] > 1 ? "s" : ""}</div>`).join("")}</div>` : ""}
      <div class="dv-row" style="width:100%">${bad.length ? `<button type="button" class="btn" data-mredo>Repetir las falladas</button>` : ""}<button type="button" class="btn ${bad.length ? "ghost" : ""}" data-mem="fast">Otra ronda</button><button type="button" class="btn ghost" data-home>Volver</button></div>
    </div></div>`;
    M.redo = bad;
    fx("play", first / M.pool.length >= .5 ? "win" : "meh"); if (first === M.pool.length) fx("confetti", true);
  }
  function floatXp(el, text) {
    if (!el || reduced) return; const r = el.getBoundingClientRect(), f = document.createElement("div");
    f.className = "apx-xp"; f.textContent = text; f.style.left = (r.left + r.width - 50) + "px"; f.style.top = (r.top - 4) + "px";
    document.body.appendChild(f); setTimeout(() => f.remove(), 1000);
  }

  // ================= RETOS EN DIRECTO =================
  function strip(t) { return t.replace(/\/\*[\s\S]*?\*\//g, ""); }
  function lint(code, doc, rules) {
    const w = [], t = strip(code);
    const o = (t.match(/\{/g) || []).length, c = (t.match(/\}/g) || []).length;
    if (o !== c) w.push(`Te falta una llave: hay ${o} <code>{</code> y ${c} <code>}</code>.`);
    for (const m of t.matchAll(/\{([^{}]*)\}/g)) {
      for (const dcl of m[1].split(";")) {
        const x = dcl.trim(); if (!x) continue;
        const sinUrl = x.replace(/url\([^)]*\)/g, "url()");
        const n = (sinUrl.match(/:/g) || []).length;
        if (!n) { w.push(`A <code>${esc(x.split("\n")[0])}</code> le faltan los dos puntos (propiedad: valor).`); continue; }
        if (n > 1 && /\n/.test(x)) { w.push(`Parece que falta un <code>;</code> al final de <code>${esc(x.split("\n")[0].trim())}</code>.`); continue; }
        const k = x.indexOf(":"), pr = x.slice(0, k).trim().toLowerCase(), val = x.slice(k + 1).replace(/!important\s*$/i, "").trim();
        if (!pr || pr.startsWith("--")) continue;
        if (window.CSS && !CSS.supports(pr, "inherit")) w.push(`La propiedad <code>${esc(pr)}</code> no existe en CSS. ¿Está bien escrita?`);
        else if (!val) w.push(`<code>${esc(pr)}</code> no tiene valor.`);
        else if (window.CSS && !CSS.supports(pr, val)) w.push(`<code>${esc(val)}</code> no es un valor válido para <code>${esc(pr)}</code>.`);
      }
    }
    for (const r of rules) for (const sel of r.selectorText.split(",")) {
      const b = sel.replace(/::?[a-z-]+(\([^)]*\))?/gi, "").trim(); if (!b || b === "*") continue;
      let k = 0; try { k = doc.querySelectorAll(b).length; } catch (e) {}
      if (!k) {
        let tip = "";
        if (/^\.[\w-]+$/.test(b) && doc.querySelector(b.slice(1))) tip = ` ¿Querías <code>${esc(b.slice(1))}</code>, sin el punto? El punto es para clases.`;
        else if (/^[a-z][\w-]*$/i.test(b) && doc.querySelector("." + b)) tip = ` ¿Te falta el punto? Es una clase: <code>.${esc(b)}</code>.`;
        else if (/^#[\w-]+$/.test(b) && doc.querySelector("." + b.slice(1))) tip = ` Es una clase, no un id: <code>.${esc(b.slice(1))}</code>.`;
        else if (/^\.[\w-]+$/.test(b) && doc.querySelector("#" + b.slice(1))) tip = ` Es un id, no una clase: <code>#${esc(b.slice(1))}</code>.`;
        w.push(`El selector <code>${esc(sel.trim())}</code> no coge nada del HTML.${tip}`);
      }
    }
    return w.slice(0, 4);
  }
  function helper(doc, rules, code) {
    const win = doc.defaultView, el = s => { try { return doc.querySelector(s); } catch (e) { return null; } };
    const nsel = s => s.replace(/\s+/g, " ").replace(/\s*([>+~,])\s*/g, "$1").replace(/'/g, '"').trim();
    const probe = doc.createElement("i");
    return {
      doc, code: strip(code), el,
      s: s => { const e = el(s); return e ? win.getComputedStyle(e) : {}; },
      all: (s, f) => { const L = [...doc.querySelectorAll(s)]; return L.length > 0 && L.every(e => f(win.getComputedStyle(e))); },
      d: (sel, prop) => {
        const test = typeof sel === "function" ? sel : x => x === nsel(sel);
        for (let i = rules.length - 1; i >= 0; i--) { const r = rules[i]; if (r.selectorText.split(",").some(x => test(nsel(x)))) { const v = r.style.getPropertyValue(prop).trim(); if (v) return v; } }
        return "";
      },
      c: v => { probe.style.color = ""; probe.style.color = v; doc.body.appendChild(probe); const r = win.getComputedStyle(probe).color; probe.remove(); return r; },
      w: (v, n) => Math.abs(parseFloat(v) - n) <= 0.6
    };
  }

  function reto(i) {
    view = "reto"; cur = i; if (stopLive) stopLive();
    const r = RETOS[i], dev = DEV(), done = retoDone()[i];
    let code = ""; try { const d = localStorage.getItem(draftKey(i)); if (d != null) code = d; } catch (e) {}
    box.innerHTML = `<button type="button" class="dv-back" data-home>‹ Todos los retos</button>
      <div class="dv-rhead"><span class="dv-tag ${NIVEL[r.nivel][1]}">${NIVEL[r.nivel][0]}</span>
        <span class="dv-clock" id="dvClock" title="Tiempo">⏱ <span id="dvT">0:00</span>${dev.best[i] ? `<small>récord ${mmss(dev.best[i])}</small>` : ""}</span></div>
      <div class="dv-en"><small style="font:800 13px Nunito,sans-serif;color:var(--soft)">Reto ${i + 1} de ${RETOS.length} · ${esc(r.tema)}${done ? " · ✓ ya superado" : ""}</small><h3>${esc(r.t)}</h3><p>${r.en}</p></div>
      <div class="dv-work">
        <div class="dv-pane"><span>Tu CSS <small>se comprueba mientras escribes</small></span>
          <textarea class="dv-ed" id="dvEd" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Tu CSS" placeholder="/* Escribe aquí tu CSS */">${esc(code)}</textarea>
          <pre class="dv-html" aria-label="HTML del reto">${esc(r.html)}</pre></div>
        <div style="display:grid;gap:14px;align-content:start">
          <div class="dv-pane"><span>Así se ve</span><iframe class="dv-frame" id="dvFrame" title="Resultado" sandbox="allow-same-origin"></iframe></div>
          <div class="dv-pane"><span>Comprobaciones</span><div class="dv-checks">
            <div class="dv-cmeter"><div class="dv-pbar"><i id="dvCBar" style="width:0"></i></div><span id="dvCNum">0/0</span></div>
            <div class="dv-warn" id="dvWarn"></div><div id="dvCk" style="display:grid;gap:8px"></div><div id="dvWin"></div>
            <div class="dv-acts"><button type="button" class="btn ghost" data-rhint>Pista</button>${window.EXPLICA ? `<button type="button" class="btn ghost xp-btn" data-rexp>Explícamelo</button>` : ""}<button type="button" class="btn ghost" data-rsol>Ver solución</button></div>
            <div id="dvHelp"></div>
          </div></div>
        </div>
      </div>`;
    const ed = document.getElementById("dvEd"), fr = document.getElementById("dvFrame");
    let prev = [], won = false, t0 = Date.now(), tick = null, timer = null, ready = false;
    tick = setInterval(() => { const t = document.getElementById("dvT"); if (t && !won) t.textContent = mmss(Date.now() - t0); }, 500);
    stopLive = () => { clearInterval(tick); clearTimeout(timer); stopLive = null; };
    fr.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:16px;color:#222}</style><style id="u"></style></head><body>${r.html}</body></html>`;
    function run() {
      if (!ready) return;
      const d = fr.contentDocument; if (!d) return;
      const u = d.getElementById("u"); u.textContent = ed.value;
      let rules = []; try { rules = [...u.sheet.cssRules].filter(x => x.selectorText); } catch (e) {}
      const H = helper(d, rules, ed.value);
      let res; try { res = r.ck(H); } catch (e) { res = [["Revisa el CSS", false]]; }
      const warn = ed.value.trim() ? lint(ed.value, d, rules) : [];
      document.getElementById("dvWarn").innerHTML = warn.map(w => `<p>⚠ ${w}</p>`).join("");
      const nOk = res.filter(x => x[1]).length;
      document.getElementById("dvCk").innerHTML = res.map(([l, ok], k) => `<div class="dv-c ${ok ? "y" : ""} ${ok && prev[k] === false ? "pop" : ""}"><i>${ok ? "✓" : ""}</i><span>${esc(l)}</span></div>`).join("");
      if (res.some(([, ok], k) => ok && prev[k] === false)) fx("play", "tap");
      prev = res.map(x => x[1]);
      document.getElementById("dvCBar").style.width = nOk / res.length * 100 + "%";
      document.getElementById("dvCNum").textContent = nOk + "/" + res.length;
      if (nOk === res.length && !won) win();
      else if (nOk < res.length && won) { won = false; document.getElementById("dvWin").innerHTML = ""; }
    }
    function win() {
      won = true; const ms = Date.now() - t0, dv = DEV(), rec = !dv.best[i] || ms < dv.best[i];
      if (rec) { dv.best[i] = ms; wr("apuntia.dev", dv); }
      const first = markReto(i);
      document.getElementById("dvT").textContent = mmss(ms);
      document.getElementById("dvWin").innerHTML = `<div class="dv-win"><b>¡Reto superado!${first ? " +15 XP" : ""}</b><span>En ${mmss(ms)}${rec && !first ? " · ¡nuevo récord!" : ""}</span></div>
        <div class="dv-acts">${i < RETOS.length - 1 ? `<button type="button" class="btn" data-reto="${i + 1}">Siguiente reto</button>` : ""}<button type="button" class="btn ghost" data-home>Ver todos</button></div>`;
      fx("play", first ? "win" : "ok"); if (first || rec) fx("confetti", false);
      if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
    }
    fr.addEventListener("load", () => { ready = true; run(); });
    ed.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { run(); try { localStorage.setItem(draftKey(i), ed.value); } catch (e) {} }, 150); });
    ed.addEventListener("keydown", e => {
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ed.setRangeText("  ", ed.selectionStart, ed.selectionEnd, "end"); ed.dispatchEvent(new Event("input")); }
      else if (e.key === "Enter") { // mantiene la sangría y la añade después de {
        const s = ed.selectionStart, line = ed.value.slice(0, s).split("\n").pop(), ind = (line.match(/^\s*/) || [""])[0] + (/\{\s*$/.test(line) ? "  " : "");
        if (ind) { e.preventDefault(); ed.setRangeText("\n" + ind, s, ed.selectionEnd, "end"); ed.dispatchEvent(new Event("input")); }
      } else if (e.key === "}") { // si la línea solo tiene sangría, la quita al cerrar
        const s = ed.selectionStart, before = ed.value.slice(0, s), line = before.split("\n").pop();
        if (/^\s+$/.test(line)) { e.preventDefault(); ed.setRangeText("}", s - Math.min(2, line.length), ed.selectionEnd, "end"); ed.dispatchEvent(new Event("input")); }
      }
    });
    window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 90);
  }

  // ================= EVENTOS =================
  box.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.dataset.reto != null) return reto(+b.dataset.reto);
    if (b.dataset.mem) return memStart(b.dataset.mem);
    if (b.hasAttribute("data-home")) { home(); window.scrollTo(0, 0); return; }
    if (b.hasAttribute("data-mcheck")) return memCheck();
    if (b.hasAttribute("data-mnext")) return memAsk();
    if (b.hasAttribute("data-mhint")) return memHint();
    if (b.hasAttribute("data-mgive")) { if (M.phase === "ask") memWrong("Tranqui, para eso estamos."); return; }
    if (b.hasAttribute("data-mredo")) return memStart("", M.redo);
    if (b.hasAttribute("data-mexp") && window.EXPLICA) { // si aún no ha contestado, cuenta como «no me la sé»
      const q = MEM[M.cur];
      if (M.phase === "ask") memWrong("Tranqui, para eso estamos.");
      return EXPLICA.open({ lang: "text", code: q[2], ask: q[0], ids: q[4], title: q[0] });
    }
    if (b.hasAttribute("data-rexp") && window.EXPLICA) { const r = RETOS[cur]; return EXPLICA.open({ lang: "css", code: r.sol, ids: r.teoria, title: r.t.replace(/^Tipo examen · /, "") }); }
    if (b.hasAttribute("data-rhint")) { const i = cur; document.getElementById("dvHelp").innerHTML = `<div class="dv-fb hint">💡 ${esc(RETOS[i].hint)}</div>`; return; }
    if (b.hasAttribute("data-rsol")) {
      const i = cur, h = document.getElementById("dvHelp");
      if (h.querySelector(".dv-sol")) { h.innerHTML = ""; b.textContent = "Ver solución"; return; }
      h.innerHTML = `<pre class="dv-sol">${esc(RETOS[i].sol)}</pre>`; b.textContent = "Ocultar solución"; return;
    }
  });
  document.addEventListener("keydown", e => {
    if (window.EXPLICA && EXPLICA.isOpen()) return;
    if (view === "mem" && M && M.phase === "shown" && e.key === "Enter" && !(document.activeElement && document.activeElement.matches("button"))) { e.preventDefault(); memAsk(); }
  });
  // al salir de la pestaña se para el cronómetro del reto
  window.addEventListener("hashchange", () => { if (location.hash !== "#desarrolla" && view !== "home") home(); });
  home();
})();

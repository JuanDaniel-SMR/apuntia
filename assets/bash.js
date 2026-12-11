// Apuntia · mini-intérprete de bash que corre en el navegador (para los ejercicios de Shell Scripts).
// No es bash de verdad: imita lo que se da en clase (variables, read, if, test, [[ ]], case, for, while, until,
// funciones, arrays, $(( )), $( ), tuberías, redirecciones) y un sistema de archivos de mentira con comandos típicos.
// Uso: const sh = new MiniBash({ args, io, fs }); await sh.run(codigo)
//   io = { out(texto), err(texto), read(prompt) → Promise<string|null>, clear(), test: bool }
(function (G) {
  "use strict";
  const ERRF = "No existe el fichero o el directorio";

  // ---------------- señales ----------------
  class Exit { constructor(c) { this.code = c; } }
  class Ret { constructor(c) { this.code = c; } }
  class Brk { constructor(n) { this.n = n; } }
  class Cont { constructor(n) { this.n = n; } }
  class Stop { constructor(m) { this.msg = m; } }
  class SynErr { constructor(m, line) { this.msg = m; this.line = line; } }
  class ShErr { constructor(m, code) { this.msg = m; this.code = code == null ? 1 : code; } }

  // ---------------- lexer ----------------
  const OPS = ["2>&1", ";;&", "2>>", "&>>", ">&2", "1>&2", "&&", "||", ";;", ";&", ">>", "&>", "2>", "1>", "<<<", ">", "<", "|", ";", "&", "(", ")"];
  function scanBal(s, i, open, close) { // s[i] === open; devuelve índice del cierre
    let d = 0;
    for (; i < s.length; i++) {
      const c = s[i];
      if (c === "\\") { i++; continue; }
      if (c === "'" && open === "(") { const j = s.indexOf("'", i + 1); if (j < 0) return -1; i = j; continue; }
      if (c === '"') { i = scanDq(s, i + 1); if (i < 0) return -1; continue; }
      if (c === "`") { const j = s.indexOf("`", i + 1); if (j < 0) return -1; i = j; continue; }
      if (c === open) d++;
      else if (c === close) { d--; if (d === 0) return i; }
    }
    return -1;
  }
  function scanDq(s, i) { // i justo después de la comilla; devuelve índice de la comilla de cierre
    for (; i < s.length; i++) {
      const c = s[i];
      if (c === "\\") { i++; continue; }
      if (c === '"') return i;
      if (c === "$" && s[i + 1] === "(") { const j = scanBal(s, i + 1, "(", ")"); if (j < 0) return -1; i = j; continue; }
      if (c === "$" && s[i + 1] === "{") { const j = scanBal(s, i + 1, "{", "}"); if (j < 0) return -1; i = j; continue; }
      if (c === "`") { const j = s.indexOf("`", i + 1); if (j < 0) return -1; i = j; continue; }
    }
    return -1;
  }
  function lex(src) {
    const T = []; let i = 0, line = 1;
    const isSp = c => c === " " || c === "\t" || c === "\r";
    const isMeta = c => c === ";" || c === "&" || c === "|" || c === "<" || c === ">" || c === "(" || c === ")" || c === "\n" || isSp(c);
    while (i < src.length) {
      const c = src[i];
      if (isSp(c)) { i++; continue; }
      if (c === "\\" && src[i + 1] === "\n") { i += 2; line++; continue; }
      if (c === "\n") { T.push({ t: "nl", line }); line++; i++; continue; }
      if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
      if (c === "(" && src[i + 1] === "(") { // (( aritmética ))
        let d = 0, j = i;
        for (; j < src.length; j++) { if (src[j] === "(") d++; else if (src[j] === ")") { d--; if (d === 0) break; } }
        if (j < src.length && src[j - 1] === ")") {
          const inner = src.slice(i + 2, j - 1);
          T.push({ t: "arith", v: inner, line }); line += (inner.match(/\n/g) || []).length; i = j + 1; continue;
        }
      }
      if (/[0-9]/.test(c) && (src[i + 1] === ">" || src[i + 1] === "<") && (i === 0 || isMeta(src[i - 1]))) {
        const op = OPS.find(o => src.startsWith(o, i)); if (op) { T.push({ t: "op", v: op, line }); i += op.length; continue; }
      }
      const op = !/[0-9]/.test(c) && OPS.find(o => src.startsWith(o, i));
      if (op) { T.push({ t: "op", v: op, line }); i += op.length; continue; }
      // palabra
      let j = i; const l0 = line;
      while (j < src.length && !isMeta(src[j])) {
        const d = src[j];
        if (d === "\\") { if (src[j + 1] === "\n") line++; j += 2; continue; }
        if (d === "'") { const k = src.indexOf("'", j + 1); if (k < 0) throw new SynErr("se encontró EOF inesperado mientras se buscaba un `'' coincidente", line); line += (src.slice(j, k).match(/\n/g) || []).length; j = k + 1; continue; }
        if (d === '"') { const k = scanDq(src, j + 1); if (k < 0) throw new SynErr("se encontró EOF inesperado mientras se buscaba un `\"' coincidente", line); line += (src.slice(j, k).match(/\n/g) || []).length; j = k + 1; continue; }
        if (d === "$" && src[j + 1] === "'") { let k = j + 2; while (k < src.length && src[k] !== "'") { if (src[k] === "\\") k++; k++; } j = k + 1; continue; }
        if (d === "$" && (src[j + 1] === "(" || src[j + 1] === "{")) { const k = scanBal(src, j + 1, src[j + 1], src[j + 1] === "(" ? ")" : "}"); if (k < 0) throw new SynErr("se encontró EOF inesperado mientras se buscaba un `)' coincidente", line); line += (src.slice(j, k).match(/\n/g) || []).length; j = k + 1; continue; }
        if (d === "`") { const k = src.indexOf("`", j + 1); if (k < 0) throw new SynErr("se encontró EOF inesperado mientras se buscaba un ``' coincidente", line); j = k + 1; continue; }
        if (d === "=" && src[j + 1] === "(" && /^[A-Za-z_]\w*\+?$/.test(src.slice(i, j))) { const k = scanBal(src, j + 1, "(", ")"); if (k < 0) throw new SynErr("se encontró EOF inesperado mientras se buscaba un `)' coincidente", line); line += (src.slice(j, k).match(/\n/g) || []).length; j = k + 1; continue; }
        j++;
      }
      T.push({ t: "w", v: src.slice(i, j), line: l0 }); i = j;
    }
    T.push({ t: "eof", line });
    return T;
  }

  // ---------------- parser ----------------
  const CLOSERS = ["then", "elif", "else", "fi", "do", "done", "esac", "}"];
  const REDIR = [">", ">>", "<", "2>", "2>>", "&>", "&>>", "1>", "2>&1", ">&2", "1>&2", "<<<"];
  function parse(src) {
    const T = lex(src); let p = 0;
    const peek = () => T[p], next = () => T[p++];
    const isW = (v, t = peek()) => t.t === "w" && t.v === v;
    const isOp = (v, t = peek()) => t.t === "op" && t.v === v;
    const err = t => { throw new SynErr(t.t === "eof" ? "error sintáctico: no se esperaba el final del fichero" : `error sintáctico cerca del elemento inesperado «${t.t === "nl" ? "nueva línea" : t.v}»`, t.line); };
    const expectW = v => { if (!isW(v)) err(peek()); return next(); };
    const skipNl = () => { while (peek().t === "nl") next(); };
    function list(stops) {
      const items = []; const line = peek().line;
      for (;;) {
        while (peek().t === "nl" || isOp(";") || isOp("&")) { if (items.length === 0 && (isOp(";") || isOp("&"))) err(peek()); next(); }
        const t = peek();
        if (t.t === "eof" || (t.t === "w" && stops.includes(t.v)) || (t.t === "op" && (t.v === ";;" || t.v === ";&" || t.v === ";;&" || t.v === ")"))) break;
        items.push(andor());
        if (isOp(";") || isOp("&")) next(); else if (peek().t === "nl") next();
        else if (!(peek().t === "eof" || (peek().t === "w" && stops.includes(peek().v)) || isOp(";;") || isOp(")") || isOp(";&") || isOp(";;&"))) err(peek());
      }
      return { type: "list", items, line };
    }
    function andor() {
      const first = pipeline(), rest = [];
      while (isOp("&&") || isOp("||")) { const op = next().v; skipNl(); rest.push({ op, p: pipeline() }); }
      return rest.length ? { type: "andor", first, rest } : first;
    }
    function pipeline() {
      let neg = false; if (isW("!")) { next(); neg = true; }
      const cmds = [command()];
      while (isOp("|")) { next(); skipNl(); cmds.push(command()); }
      return cmds.length === 1 && !neg ? cmds[0] : { type: "pipe", cmds, neg, line: cmds[0].line };
    }
    function redirs() {
      const r = [];
      while (peek().t === "op" && REDIR.includes(peek().v)) {
        const op = next().v;
        if (op === "2>&1" || op === ">&2" || op === "1>&2") { r.push({ op }); continue; }
        if (peek().t !== "w") err(peek());
        r.push({ op, w: next().v });
      }
      return r;
    }
    function command() {
      const t = peek(), line = t.line; let n;
      if (t.t === "arith") { next(); n = { type: "arith", e: t.v, line }; }
      else if (isOp("(")) { next(); const body = list([]); if (!isOp(")")) err(peek()); next(); n = { type: "sub", body, line }; }
      else if (t.t === "w" && t.v === "if") n = ifc();
      else if (t.t === "w" && (t.v === "while" || t.v === "until")) {
        next(); const cond = list(["do"]); expectW("do"); const body = list(["done"]); expectW("done");
        n = { type: "while", until: t.v === "until", cond, body, line };
      }
      else if (t.t === "w" && t.v === "for") n = forc();
      else if (t.t === "w" && t.v === "case") n = casec();
      else if (t.t === "w" && t.v === "{") { next(); const body = list(["}"]); expectW("}"); n = { type: "group", body, line }; }
      else if (t.t === "w" && t.v === "function") {
        next(); const name = next(); if (name.t !== "w") err(name);
        if (isOp("(")) { next(); if (!isOp(")")) err(peek()); next(); }
        skipNl(); return { type: "func", name: name.v, body: command(), line };
      }
      else if (t.t === "w" && CLOSERS.includes(t.v)) err(t);
      else if (t.t === "w" && T[p + 1].t === "op" && T[p + 1].v === "(" && T[p + 2].t === "op" && T[p + 2].v === ")" && /^[\w.-]+$/.test(t.v)) {
        next(); next(); next(); skipNl(); return { type: "func", name: t.v, body: command(), line };
      }
      else if (t.t === "w" && t.v === "[[") {
        next(); const toks = [];
        while (!isW("]]")) { const k = peek(); if (k.t === "eof" || k.t === "nl") err(k); next(); toks.push(k.t === "w" ? { w: k.v } : { op: k.v }); }
        next(); n = { type: "dtest", toks, line };
      }
      else if (t.t === "w" || (t.t === "op" && REDIR.includes(t.v))) {
        const words = [], rd = [];
        for (;;) {
          const k = peek();
          if (k.t === "w") { words.push(next().v); continue; }
          if (k.t === "op" && REDIR.includes(k.v)) { rd.push(...redirs()); continue; }
          break;
        }
        return { type: "simple", words, rd, line };
      }
      else err(t);
      n.rd = redirs();
      return n;
    }
    function ifc() {
      const line = next().line, br = [];
      let cond = list(["then"]); expectW("then"); let body = list(["elif", "else", "fi"]); br.push({ cond, body });
      while (isW("elif")) { next(); cond = list(["then"]); expectW("then"); body = list(["elif", "else", "fi"]); br.push({ cond, body }); }
      let els = null; if (isW("else")) { next(); els = list(["fi"]); }
      expectW("fi");
      return { type: "if", br, els, line };
    }
    function forc() {
      const line = next().line;
      if (peek().t === "arith") {
        const parts = next().v.split(";"); if (parts.length !== 3) err(peek());
        while (isOp(";") || peek().t === "nl") next();
        expectW("do"); const body = list(["done"]); expectW("done");
        return { type: "cfor", a: parts[0], b: parts[1], c: parts[2], body, line };
      }
      const v = next(); if (v.t !== "w") err(v);
      let words = null; skipNl();
      if (isW("in")) { next(); words = []; while (peek().t === "w") words.push(next().v); }
      while (isOp(";") || peek().t === "nl") next();
      expectW("do"); const body = list(["done"]); expectW("done");
      return { type: "for", v: v.v, words, body, line };
    }
    function casec() {
      const line = next().line; const w = next(); if (w.t !== "w") err(w);
      skipNl(); expectW("in"); skipNl();
      const items = [];
      while (!isW("esac")) {
        if (peek().t === "eof") err(peek());
        if (isOp("(")) next();
        const pats = []; const k = next(); if (k.t !== "w") err(k); pats.push(k.v);
        while (isOp("|")) { next(); const k2 = next(); if (k2.t !== "w") err(k2); pats.push(k2.v); }
        if (!isOp(")")) err(peek()); next();
        const body = list(["esac"]); let term = ";;";
        if (isOp(";;") || isOp(";&") || isOp(";;&")) term = next().v;
        skipNl(); items.push({ pats, body, term });
      }
      next();
      return { type: "case", w: w.v, items, line };
    }
    const prog = list([]);
    if (peek().t !== "eof") err(peek());
    return prog;
  }

  // ---------------- patrones (glob → RegExp) ----------------
  function globRe(pat, full = true) {
    let r = "";
    for (let i = 0; i < pat.length; i++) {
      const c = pat[i];
      if (c === "\\") { i++; r += (pat[i] || "\\").replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }
      else if (c === "*") r += "[\\s\\S]*";
      else if (c === "?") r += "[\\s\\S]";
      else if (c === "[") {
        const j = pat.indexOf("]", i + 2);
        if (j < 0) { r += "\\["; continue; }
        let cls = pat.slice(i + 1, j); if (cls[0] === "!") cls = "^" + cls.slice(1);
        cls = cls.replace(/\[:alpha:\]/g, "a-zA-Z").replace(/\[:digit:\]/g, "0-9").replace(/\[:alnum:\]/g, "a-zA-Z0-9").replace(/\[:upper:\]/g, "A-Z").replace(/\[:lower:\]/g, "a-z").replace(/\[:space:\]/g, "\\s");
        r += "[" + cls.replace(/\\/g, "\\\\") + "]"; i = j;
      }
      else r += c.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
    }
    return new RegExp(full ? "^" + r + "$" : r);
  }
  const hasGlob = s => { for (let i = 0; i < s.length; i++) { if (s[i] === "\\") { i++; continue; } if (s[i] === "*" || s[i] === "?" || s[i] === "[") return true; } return false; };
  const unesc = s => s.replace(/\\([\s\S])/g, "$1");
  const escPat = s => s.replace(/[*?[\]\\]/g, "\\$&");

  // ---------------- sistema de archivos de mentira ----------------
  const USERS = [["root", 0, "/root"], ["alumno", 1000, "/home/alumno"], ["juan", 1001, "/home/juan"], ["ana", 1002, "/home/ana"], ["profe", 1003, "/home/profe"]];
  function baseFS() {
    const f = {};
    const d = p => f[p] = { d: 1 }, w = (p, c) => f[p] = { c };
    ["/", "/home", "/etc", "/tmp", "/root", "/bin", "/usr", "/var", "/var/log", "/dev"].forEach(d);
    USERS.forEach(u => u[0] !== "root" && d(u[2]));
    w("/etc/passwd", USERS.map(([n, id, h]) => `${n}:x:${id}:${id}:${n}:${h}:/bin/bash`).join("\n") + "\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n");
    w("/etc/group", "root:x:0:\nalumno:x:1000:\njuan:x:1001:\nana:x:1002:\nprofe:x:1003:\nsudo:x:27:alumno\n");
    w("/etc/hostname", "smr-pc\n");
    w("/var/log/syslog", "dic 11 10:00:01 smr-pc systemd[1]: Started.\ndic 11 10:05:12 smr-pc CRON[812]: (root) CMD (backup)\n");
    d("/home/alumno/documentos"); d("/home/alumno/fotos");
    w("/home/alumno/notas.txt", "Ana 7\nLuis 4\nMarta 9\nPablo 5\n");
    w("/home/alumno/a.txt", "hola\n"); w("/home/alumno/b.txt", "adios\n");
    w("/home/alumno/saludo.sh", "#!/bin/bash\necho \"Hola\"\n");
    w("/home/alumno/documentos/informe.txt", "Informe del proyecto\n");
    w("/home/alumno/documentos/copia.sh", "#!/bin/bash\ntar -czf copia.tar.gz documentos\n");
    w("/home/alumno/fotos/playa.jpg", "JPG");
    w("/home/juan/apuntes.txt", "SOR tema 2\n"); w("/home/juan/backup.sh", "#!/bin/bash\n");
    w("/home/ana/lista.txt", "pan\nleche\n");
    return f;
  }

  // ---------------- aritmética ----------------
  function arith(sh, s) {
    const T = []; let i = 0;
    const re = /\s*(0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?|[A-Za-z_]\w*(?:\[[^\]]*\])?|\*\*=?|<<=?|>>=?|\+\+|--|&&|\|\||[<>=!]=|[-+*\/%&|^]=|[-+*\/%<>=!~&|^?:,()])\s*/y;
    while (i < s.length) {
      if (/^\s*$/.test(s.slice(i))) break;
      re.lastIndex = i; const m = re.exec(s);
      if (!m) throw new ShErr(`${s.trim()}: error sintáctico: operando esperado (el elemento de error es "${s.slice(i).trim()}")`);
      T.push(m[1]); i = re.lastIndex;
    }
    let p = 0;
    const peek = () => T[p], next = () => T[p++];
    const isName = t => t && /^[A-Za-z_]/.test(t);
    const get = n => { const v = sh.getVarRaw(n); if (v == null || v === "") return 0; const t = String(v).trim(); if (/^-?\d+$/.test(t)) return parseInt(t, 10); if (/^[A-Za-z_]\w*$/.test(t) && t !== n) return get(t); try { return arith(sh, t); } catch (e) { return 0; } };
    const set = (n, v) => { sh.setVarRaw(n, String(v)); return v; };
    const tdiv = (a, b) => { if (b === 0) throw new ShErr("división por 0 (el elemento de error es \"0\")"); return Math.trunc(a / b); };
    function expr() { let v = assign(); while (peek() === ",") { next(); v = assign(); } return v; }
    function assign() {
      if (isName(peek()) && /^(=|\+=|-=|\*=|\/=|%=)$/.test(T[p + 1] || "")) {
        const n = next(), op = next(), r = assign(), cur = op === "=" ? 0 : get(n);
        return set(n, op === "=" ? r : op === "+=" ? cur + r : op === "-=" ? cur - r : op === "*=" ? cur * r : op === "/=" ? tdiv(cur, r) : cur % r);
      }
      return tern();
    }
    function tern() { const c = bin(0); if (peek() === "?") { next(); const a = assign(); if (next() !== ":") throw new ShErr("se esperaba «:» en la expresión condicional"); const b = assign(); return c ? a : b; } return c; }
    const LV = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
    function bin(l) {
      if (l === LV.length) return pow();
      let v = bin(l + 1);
      while (LV[l].includes(peek())) {
        const op = next(), r = bin(l + 1);
        v = op === "||" ? (v || r ? 1 : 0) : op === "&&" ? (v && r ? 1 : 0) : op === "|" ? v | r : op === "^" ? v ^ r : op === "&" ? v & r : op === "==" ? +(v === r) : op === "!=" ? +(v !== r) : op === "<" ? +(v < r) : op === ">" ? +(v > r) : op === "<=" ? +(v <= r) : op === ">=" ? +(v >= r) : op === "<<" ? v << r : op === ">>" ? v >> r : op === "+" ? v + r : op === "-" ? v - r : op === "*" ? v * r : op === "/" ? tdiv(v, r) : (r === 0 ? (() => { throw new ShErr("división por 0 (el elemento de error es \"0\")"); })() : v % r);
      }
      return v;
    }
    function pow() { const b = un(); if (peek() === "**") { next(); return Math.pow(b, pow()); } return b; }
    function un() {
      const t = peek();
      if (t === "!") { next(); return +!un(); } if (t === "~") { next(); return ~un(); }
      if (t === "-") { next(); return -un(); } if (t === "+") { next(); return +un(); }
      if (t === "++" || t === "--") { next(); const n = next(); return set(n, get(n) + (t === "++" ? 1 : -1)); }
      return post();
    }
    function post() {
      const t = next();
      if (t == null) throw new ShErr(`${s.trim()}: error sintáctico: se esperaba un operando (el elemento de error es "${s.trim()}")`);
      if (t === "(") { const v = expr(); if (next() !== ")") throw new ShErr("falta «)»"); return v; }
      if (/^\d+\.\d+$/.test(t)) throw new ShErr(`${s.trim()}: error sintáctico: operador aritmético no válido (el elemento de error es ".${t.split(".")[1]}")`);
      if (/^0[xX]/.test(t)) return parseInt(t, 16);
      if (/^\d/.test(t)) return parseInt(t, 10);
      if (isName(t)) { if (peek() === "++" || peek() === "--") { const o = next(), v = get(t); set(t, v + (o === "++" ? 1 : -1)); return v; } return get(t); }
      throw new ShErr(`${s.trim()}: error sintáctico: se esperaba un operando (el elemento de error es "${t}")`);
    }
    if (!T.length) return 0;
    const v = expr();
    if (p < T.length) throw new ShErr(`${s.trim()}: error sintáctico en la expresión (el elemento de error es "${T.slice(p).join(" ")}")`);
    return v;
  }

  // bc muy sencillo
  function bc(text) {
    let scale = 0; const out = [];
    for (let line of text.split(/[\n;]/)) {
      line = line.trim(); if (!line || line === "quit") continue;
      let m = line.match(/^scale\s*=\s*(\d+)$/); if (m) { scale = +m[1]; continue; }
      const e = line.replace(/\^/g, "**");
      if (!/^[\d\s.+\-*/%()<>=!&|]+$/.test(e)) { out.push("(standard_in) 1: syntax error"); continue; }
      let v; try { v = Function('"use strict";return (' + e + ")")(); } catch (er) { out.push("(standard_in) 1: syntax error"); continue; }
      if (typeof v === "boolean") v = +v;
      if (!isFinite(v)) { out.push("Runtime error (func=(main), adr=5): Divide by zero"); continue; }
      const dec = /\//.test(e) ? scale : Math.max(...(e.match(/\d+\.(\d+)/g) || ["0."]).map(x => x.split(".")[1].length));
      const f = Math.pow(10, dec), t = Math.trunc(v * f + (v >= 0 ? 1e-9 : -1e-9)) / f;
      let s = dec ? t.toFixed(dec) : String(Math.trunc(t));
      s = s.replace(/^(-?)0\./, "$1.");
      out.push(s);
    }
    return out.length ? out.join("\n") + "\n" : "";
  }

  // ---------------- shell ----------------
  class MiniBash {
    constructor(o = {}) {
      this.io = o.io; this.fs = o.fs || baseFS(); this.args = (o.args || []).slice();
      this.name = o.name || "./script.sh"; this.cwd = o.cwd || "/home/alumno";
      this.vars = { USER: "alumno", LOGNAME: "alumno", HOME: "/home/alumno", SHELL: "/bin/bash", HOSTNAME: "smr-pc", PATH: "/usr/local/bin:/usr/bin:/bin", IFS: " \t\n", UID: "1000", PS1: "\\u@\\h:\\w$ ", LANG: "es_ES.UTF-8" };
      this.funcs = {}; this.status = 0; this.steps = 0; this.maxSteps = o.maxSteps || 60000; this.stopped = false; this.locals = []; this.line = 0; this.depth = 0;
      this.outBytes = 0;
    }
    stop() { this.stopped = true; }
    // ---- rutas ----
    abs(p) {
      if (p === "~" || p.startsWith("~/")) p = this.vars.HOME + p.slice(1);
      let parts = (p.startsWith("/") ? p : this.cwd + "/" + p).split("/"), r = [];
      for (const x of parts) { if (!x || x === ".") continue; if (x === "..") r.pop(); else r.push(x); }
      return "/" + r.join("/");
    }
    isDir(p) { const e = this.fs[this.abs(p)]; return !!(e && e.d); }
    isFile(p) { const e = this.fs[this.abs(p)]; return !!(e && !e.d); }
    exists(p) { return !!this.fs[this.abs(p)] || p === "/dev/null"; }
    kids(dir) { const a = this.abs(dir), pre = a === "/" ? "/" : a + "/"; return Object.keys(this.fs).filter(k => k !== a && k.startsWith(pre) && !k.slice(pre.length).includes("/")).map(k => k.slice(pre.length)).sort((x, y) => x.localeCompare(y, "es")); }
    readF(p, cmd) { const a = this.abs(p); const e = this.fs[a]; if (!e) throw new ShErr(`${cmd}: ${p}: ${ERRF}`); if (e.d) throw new ShErr(`${cmd}: ${p}: Es un directorio`); return e.c; }
    writeF(p, c, app) {
      if (p === "/dev/null") return; const a = this.abs(p); const e = this.fs[a];
      if (e && e.d) throw new ShErr(`${p}: Es un directorio`);
      const par = a.slice(0, a.lastIndexOf("/")) || "/"; if (!this.fs[par] || !this.fs[par].d) throw new ShErr(`${p}: ${ERRF}`);
      this.fs[a] = { c: app && e ? e.c + c : c, m: e && e.m };
    }
    // ---- variables ----
    scopeOf(n) { for (let i = this.locals.length - 1; i >= 0; i--) if (n in this.locals[i]) return this.locals[i]; return this.vars; }
    getVarRaw(n) {
      const m = n.match(/^([A-Za-z_]\w*)\[(.*)\]$/);
      if (m) { const v = this.scopeOf(m[1])[m[1]]; const idx = arithSafe(this, m[2]); return Array.isArray(v) ? v[idx] : idx === 0 ? v : undefined; }
      const v = this.scopeOf(n)[n]; return Array.isArray(v) ? v[0] : v;
    }
    setVarRaw(n, val) {
      const m = n.match(/^([A-Za-z_]\w*)\[(.*)\]$/);
      if (m) { const sc = this.scopeOf(m[1]); let a = sc[m[1]]; if (!Array.isArray(a)) a = a == null ? [] : [a]; a[arithSafe(this, m[2])] = val; sc[m[1]] = a; return; }
      if (n === "RANDOM") return;
      const sc = this.scopeOf(n); if (Array.isArray(sc[n])) sc[n][0] = val; else sc[n] = val;
    }
    special(n) {
      switch (n) {
        case "#": return String(this.args.length);
        case "?": return String(this.status);
        case "$": return "4242"; case "!": return "4243"; case "-": return "hB";
        case "0": return this.name;
        case "RANDOM": return String(Math.floor(Math.random() * 32768));
        case "PWD": return this.cwd;
        case "@": case "*": return this.args.join(" ");
        case "SECONDS": return "0"; case "LINENO": return String(this.line);
      }
      if (/^\d+$/.test(n)) return this.args[+n - 1];
      return undefined;
    }
    val(n) { const s = this.special(n); if (s !== undefined || /^\d+$/.test(n)) return s == null ? "" : s; const v = this.getVarRaw(n); return v == null ? "" : String(v); }

    // ---- expansión ----
    async paramExpr(e, q) { // contenido de ${...}; devuelve {s} o {fields}
      let m;
      if ((m = e.match(/^#([A-Za-z_]\w*)\[[@*]\]$/))) { const a = this.scopeOf(m[1])[m[1]]; return { s: String(Array.isArray(a) ? a.filter(x => x != null).length : a == null ? 0 : 1) }; }
      if ((m = e.match(/^#(.+)$/)) && !/^[#?]$/.test(e)) return { s: String([...this.val1(m[1])].length) };
      if ((m = e.match(/^!([A-Za-z_]\w*)\[[@*]\]$/))) { const a = this.scopeOf(m[1])[m[1]]; return { fields: Array.isArray(a) ? a.map((x, i) => x == null ? null : String(i)).filter(x => x != null) : ["0"] }; }
      if ((m = e.match(/^([A-Za-z_]\w*)\[([@*])\]$/))) { const a = this.scopeOf(m[1])[m[1]]; const arr = Array.isArray(a) ? a.filter(x => x != null) : a == null ? [] : [a]; return m[2] === "@" || !q ? { fields: arr.map(String) } : { s: arr.join(" ") }; }
      if (e === "@" || e === "*") return e === "@" || !q ? { fields: this.args.slice() } : { s: this.args.join(" ") };
      m = e.match(/^([A-Za-z_]\w*(?:\[[^\]]*\])?|\d+|[#?$!0@*-])(.*)$/s);
      if (!m) throw new ShErr(`\${${e}}: sustitución errónea`);
      const name = m[1], rest = m[2], cur = this.val1(name);
      if (!rest) return { s: cur };
      let r;
      if ((r = rest.match(/^(:?)([-=+?])([\s\S]*)$/))) {
        const colon = r[1] === ":", op = r[2], w = await this.expandStr(r[3]);
        const empty = colon ? cur === "" : this.special(name) === undefined && this.getVarRaw(name) == null && !/^\d+$/.test(name);
        if (op === "-") return { s: empty ? w : cur };
        if (op === "=") { if (empty) { this.setVarRaw(name, w); return { s: w }; } return { s: cur }; }
        if (op === "+") return { s: empty ? "" : w };
        if (op === "?") { if (empty) throw new ShErr(`${name}: ${w || "parámetro nulo o no establecido"}`); return { s: cur }; }
      }
      if ((r = rest.match(/^:(-?\d+|[^:]+)(?::(.+))?$/))) {
        let off = arith(this, r[1]); const len = r[2] != null ? arith(this, r[2]) : undefined;
        if (off < 0) off = Math.max(0, cur.length + off);
        return { s: len == null ? cur.slice(off) : len < 0 ? cur.slice(off, cur.length + len) : cur.substr(off, len) };
      }
      if ((r = rest.match(/^(##?|%%?)([\s\S]*)$/))) {
        const pat = await this.expandPat(r[2]), re = globRe(pat, true);
        if (r[1][0] === "#") { const order = r[1] === "##" ? [...Array(cur.length + 1).keys()].reverse() : [...Array(cur.length + 1).keys()]; for (const k of order) if (re.test(cur.slice(0, k))) return { s: cur.slice(k) }; return { s: cur }; }
        const order = r[1] === "%%" ? [...Array(cur.length + 1).keys()] : [...Array(cur.length + 1).keys()].reverse();
        for (const k of order) if (re.test(cur.slice(k))) return { s: cur.slice(0, k) }; return { s: cur };
      }
      if ((r = rest.match(/^(\/\/?)([^/]*)(?:\/([\s\S]*))?$/))) {
        const pat = await this.expandPat(r[2]), rep = await this.expandStr(r[3] || "");
        const re = new RegExp(globRe(pat, false).source, r[1] === "//" ? "g" : "");
        return { s: cur.replace(re, () => rep) };
      }
      if (rest === "^^") return { s: cur.toUpperCase() }; if (rest === ",,") return { s: cur.toLowerCase() };
      if (rest === "^") return { s: cur.charAt(0).toUpperCase() + cur.slice(1) }; if (rest === ",") return { s: cur.charAt(0).toLowerCase() + cur.slice(1) };
      throw new ShErr(`\${${e}}: sustitución errónea`);
    }
    val1(n) { return this.val(n); }
    async cmdSubst(code) {
      let buf = "";
      const sub = { out: s => { buf += s; }, err: this.ctx0.err, stdin: null };
      const saveArgs = this.args;
      try { const ast = parse(code); await this.exec(ast, sub); }
      catch (e) { if (e instanceof Exit) this.status = e.code; else if (e instanceof SynErr) { this.ctx0.err(`${this.name}: ${e.msg}\n`); this.status = 2; } else throw e; }
      this.args = saveArgs; this.substRan = true;
      return buf.replace(/\n+$/, "");
    }
    // Divide una palabra en partes: {s, q (entre comillas), x (viene de expansión), at (campos de "$@")}
    async parts(raw, inDq) {
      const P = []; let i = 0;
      const lit = (s, q) => { const l = P[P.length - 1]; if (l && !l.x && !l.at && !l.mark && l.q === q) l.s += s; else P.push({ s, q }); };
      const dollar = async (q) => { // raw[i] === "$"
        const c = raw[i + 1];
        if (raw.startsWith("$((", i)) { const j = findArithEnd(raw, i + 3); const inner = raw.slice(i + 3, j); i = j + 2; P.push({ s: String(arith(this, await this.expandStr(inner, true))), q, x: 1 }); return; }
        if (c === "(") { const j = scanBal(raw, i + 1, "(", ")"); const code = raw.slice(i + 2, j); i = j + 1; P.push({ s: await this.cmdSubst(code), q, x: 1 }); return; }
        if (c === "{") { const j = scanBal(raw, i + 1, "{", "}"); const e = raw.slice(i + 2, j); i = j + 1; const r = await this.paramExpr(e, q); if (r.fields) P.push({ fields: r.fields, q, x: 1, at: 1 }); else P.push({ s: r.s, q, x: 1 }); return; }
        if (c === "'" && !q) { let j = i + 2, s = ""; while (j < raw.length && raw[j] !== "'") { if (raw[j] === "\\") { j++; s += ({ n: "\n", t: "\t", "\\": "\\", "'": "'", e: "\x1b", a: "" })[raw[j]] ?? "\\" + raw[j]; } else s += raw[j]; j++; } i = j + 1; lit(s, true); return; }
        let m = raw.slice(i + 1).match(/^([A-Za-z_]\w*|\d|[#?$!@*0-])/);
        if (!m) { lit("$", q); i++; return; }
        i += 1 + m[1].length;
        if (m[1] === "@" || (m[1] === "*" && !q)) { P.push({ fields: this.args.slice(), q, x: 1, at: 1 }); return; }
        P.push({ s: this.val(m[1]), q, x: 1 });
      };
      if (inDq) { // texto tratado como dentro de comillas dobles (aritmética)
        while (i < raw.length) { const c = raw[i]; if (c === "$") await dollar(true); else if (c === "`") { const j = raw.indexOf("`", i + 1); P.push({ s: await this.cmdSubst(raw.slice(i + 1, j)), q: true, x: 1 }); i = j + 1; } else { lit(c, true); i++; } }
        return P;
      }
      while (i < raw.length) {
        const c = raw[i];
        if (c === "\\") { lit(raw[i + 1] || "", true); i += 2; continue; }
        if (c === "'") { const j = raw.indexOf("'", i + 1); lit(raw.slice(i + 1, j), true); P.push({ s: "", q: true, mark: 1 }); i = j + 1; continue; }
        if (c === '"') {
          const j = scanDq(raw, i + 1); const inner = raw.slice(i + 1, j); P.push({ s: "", q: true, mark: 1 });
          // procesa el interior
          const save = raw, saveI = i; raw = inner; i = 0;
          while (i < raw.length) {
            const d = raw[i];
            if (d === "\\" && "$`\"\\\n".includes(raw[i + 1])) { lit(raw[i + 1], true); i += 2; continue; }
            if (d === "$") { await dollar(true); continue; }
            if (d === "`") { const e = raw.indexOf("`", i + 1); P.push({ s: await this.cmdSubst(raw.slice(i + 1, e)), q: true, x: 1 }); i = e + 1; continue; }
            lit(d, true); i++;
          }
          raw = save; void saveI; i = j + 1; continue;
        }
        if (c === "$") { await dollar(false); continue; }
        if (c === "`") { const j = raw.indexOf("`", i + 1); P.push({ s: await this.cmdSubst(raw.slice(i + 1, j)), q: false, x: 1 }); i = j + 1; continue; }
        if (c === "~" && i === 0 && (raw.length === 1 || raw[1] === "/")) { lit(this.vars.HOME, true); i++; continue; }
        lit(c, false); i++;
      }
      return P;
    }
    // Palabra → lista de campos (con división y comodines)
    async expandWord(raw) {
      const P = await this.parts(raw);
      const ifs = this.vars.IFS == null ? " \t\n" : this.vars.IFS;
      const F = []; let cur = null;
      const start = () => { if (!cur) cur = { s: "", pat: "", q: false }; };
      const push = () => { if (cur && (cur.s !== "" || cur.q)) F.push(cur); cur = null; };
      for (const p of P) {
        if (p.mark) { start(); cur.q = true; continue; }
        if (p.at) {
          const fs = p.fields;
          if (p.q) { fs.forEach((f, k) => { start(); cur.s += f; cur.pat += escPat(f); cur.q = true; if (k < fs.length - 1) push(); }); if (!fs.length) { /* "$@" vacío no produce campo */ } }
          else fs.forEach(f => { splitInto(f); push(); });
          continue;
        }
        if (p.x && !p.q) { splitInto(p.s); continue; }
        start(); cur.s += p.s; cur.pat += p.q ? escPat(p.s) : p.s; if (p.q) cur.q = true;
      }
      push();
      function splitInto(s) {
        if (!ifs) { start(); cur.s += s; cur.pat += s; return; }
        const W = "[" + ifs.replace(/[\]\\^-]/g, "\\$&") + "]";
        const pieces = s.split(new RegExp(W + "+"));
        if (new RegExp("^" + W).test(s) && cur && cur.s !== "") push();
        pieces.forEach((pc, k) => { if (pc === "" ) return; if (k > 0 && cur && cur.s !== "") push(); start(); cur.s += pc; cur.pat += pc; });
        if (new RegExp(W + "$").test(s) && s.trim() !== "") push();
      }
      const out = [];
      for (const f of F) {
        if (hasGlob(f.pat)) { const g = this.glob(f.pat); if (g.length) { out.push(...g); continue; } }
        out.push(f.s);
      }
      return out;
    }
    async expandStr(raw, inDq) { const P = await this.parts(raw, inDq); return P.map(p => p.at ? p.fields.join(" ") : p.s || "").join(""); }
    async expandPat(raw) { const P = await this.parts(raw); return P.map(p => p.at ? escPat(p.fields.join(" ")) : p.q ? escPat(p.s || "") : p.s || "").join(""); }
    glob(pat) {
      const k = pat.lastIndexOf("/");
      const dirPat = k >= 0 ? pat.slice(0, k) || "/" : "", base = k >= 0 ? pat.slice(k + 1) : pat;
      if (hasGlob(dirPat)) return [];
      const dir = dirPat ? unesc(dirPat) : ".";
      if (!this.isDir(dir)) return [];
      const re = globRe(base);
      return this.kids(dir).filter(n => (base[0] === "." || n[0] !== ".") && re.test(n)).map(n => dirPat ? (dir === "/" ? "/" : dir + "/") + n : n);
    }

    // ---- ejecución ----
    async run(src) {
      const io = this.io;
      this.ctx0 = { out: s => this.emit(io.out, s), err: s => this.emit(io.err || io.out, s), stdin: null };
      let ast;
      try { ast = parse(src); }
      catch (e) { if (e instanceof SynErr) { this.ctx0.err(`${this.name}: línea ${e.line}: ${e.msg}\n`); this.status = 2; return 2; } throw e; }
      try { await this.exec(ast, this.ctx0); }
      catch (e) {
        const raw = io.err || io.out;
        if (e instanceof Exit) this.status = e.code;
        else if (e instanceof Stop) { raw(e.msg + "\n"); this.status = 130; this.halted = e.msg; }
        else if (e instanceof Ret) this.status = e.code;
        else if (e instanceof Brk || e instanceof Cont) { }
        else if (e instanceof ShErr) { raw(`${this.name}: línea ${this.line}: ${e.msg}\n`); this.status = e.code; }
        else { raw(`${this.name}: error interno: ${e && e.message}\n`); this.status = 1; }
      }
      return this.status;
    }
    emit(fn, s) {
      this.outBytes += s.length;
      if (this.outBytes > 40000) throw new Stop("⏱ El script se ha parado: ha escrito demasiado (¿un bucle infinito?).");
      fn(s);
    }
    async tick() {
      if (this.stopped) throw new Stop("^C  Script detenido.");
      if (++this.steps > this.maxSteps) throw new Stop("⏱ El script se ha parado: demasiadas vueltas (¿un bucle infinito?). Revisa la condición del bucle.");
      if (this.steps % (this.io.test ? 4000 : 400) === 0) await new Promise(r => setTimeout(r, 0));
    }
    async exec(n, ctx) {
      switch (n.type) {
        case "list": { let s = 0; for (const it of n.items) s = await this.exec(it, ctx); return s; }
        case "andor": {
          let s = await this.exec(n.first, ctx);
          for (const r of n.rest) if ((r.op === "&&" && s === 0) || (r.op === "||" && s !== 0)) s = await this.exec(r.p, ctx);
          return this.status = s;
        }
        case "pipe": {
          let input = ctx.stdin, s = 0;
          for (let k = 0; k < n.cmds.length; k++) {
            const last = k === n.cmds.length - 1; let buf = "";
            const c2 = { out: last ? ctx.out : (x => { buf += x; }), err: ctx.err, stdin: input };
            try { s = await this.exec(n.cmds[k], c2); }
            catch (e) { if (e instanceof Exit && !last) s = e.code; else throw e; }
            if (!last) input = { data: buf, pos: 0 };
          }
          if (n.neg) s = s ? 0 : 1;
          return this.status = s;
        }
        default: return this.withRedirs(n, ctx);
      }
    }
    async withRedirs(n, ctx) {
      this.line = n.line || this.line;
      if (!n.rd || !n.rd.length) return this.status = await this.exec2(n, ctx);
      const c2 = { out: ctx.out, err: ctx.err, stdin: ctx.stdin };
      for (const r of n.rd) {
        if (r.op === "2>&1") { c2.err = c2.out; continue; }
        if (r.op === ">&2" || r.op === "1>&2") { c2.out = c2.err; continue; }
        const target = r.op === "<<<" ? null : (await this.expandWord(r.w))[0] || "";
        if (r.op === "<<<") { c2.stdin = { data: (await this.expandStr(r.w)) + "\n", pos: 0 }; continue; }
        if (r.op === "<") {
          if (!this.isFile(target)) { ctx.err(`${this.name}: línea ${n.line}: ${target}: ${ERRF}\n`); return this.status = 1; }
          c2.stdin = { data: this.fs[this.abs(target)].c, pos: 0 }; continue;
        }
        const app = r.op.endsWith(">>");
        if (target !== "/dev/null") {
          try { this.writeF(target, "", app); } catch (e) { if (e instanceof ShErr) { ctx.err(`${this.name}: línea ${n.line}: ${e.msg}\n`); return this.status = 1; } throw e; }
        }
        const sink = s => { if (target !== "/dev/null") this.writeF(target, s, true); };
        if (r.op === ">" || r.op === ">>" || r.op === "1>") c2.out = sink;
        else if (r.op === "2>" || r.op === "2>>") c2.err = sink;
        else { c2.out = sink; c2.err = sink; }
      }
      return this.status = await this.exec2(n, c2);
    }
    async exec2(n, ctx) {
      await this.tick();
      switch (n.type) {
        case "simple": return this.simple(n, ctx);
        case "if": {
          for (const b of n.br) { if (await this.exec(b.cond, ctx) === 0) return this.exec(b.body, ctx); }
          return n.els ? this.exec(n.els, ctx) : 0;
        }
        case "while": {
          let s = 0;
          for (;;) {
            await this.tick();
            const c = await this.exec(n.cond, ctx);
            if (n.until ? c === 0 : c !== 0) break;
            try { s = await this.exec(n.body, ctx); }
            catch (e) { if (e instanceof Brk) { if (e.n > 1) throw new Brk(e.n - 1); break; } if (e instanceof Cont) { if (e.n > 1) throw new Cont(e.n - 1); continue; } throw e; }
          }
          return s;
        }
        case "for": {
          let items;
          if (n.words) { items = []; for (const w of n.words) items.push(...(await this.expandWord(braceExp(w)))); }
          else items = this.args.slice();
          let s = 0;
          for (const it of items) {
            await this.tick(); this.setVarRaw(n.v, it);
            try { s = await this.exec(n.body, ctx); }
            catch (e) { if (e instanceof Brk) { if (e.n > 1) throw new Brk(e.n - 1); break; } if (e instanceof Cont) { if (e.n > 1) throw new Cont(e.n - 1); continue; } throw e; }
          }
          return s;
        }
        case "cfor": {
          let s = 0;
          if (n.a.trim()) arith(this, await this.expandStr(n.a, true));
          for (;;) {
            await this.tick();
            if (n.b.trim() && !arith(this, await this.expandStr(n.b, true))) break;
            try { s = await this.exec(n.body, ctx); }
            catch (e) { if (e instanceof Brk) { if (e.n > 1) throw new Brk(e.n - 1); break; } if (e instanceof Cont) { if (e.n > 1) throw new Cont(e.n - 1); } else throw e; }
            if (n.c.trim()) arith(this, await this.expandStr(n.c, true));
          }
          return s;
        }
        case "case": {
          const w = await this.expandStr(n.w);
          let fall = false;
          for (const it of n.items) {
            let hit = fall;
            if (!hit) for (const p of it.pats) if (globRe(await this.expandPat(p)).test(w)) { hit = true; break; }
            if (hit) { const s = await this.exec(it.body, ctx); if (it.term === ";&") { fall = true; continue; } if (it.term === ";;&") { fall = false; continue; } return s; }
          }
          return 0;
        }
        case "group": return this.exec(n.body, ctx);
        case "sub": {
          const save = { vars: JSON.parse(JSON.stringify(this.vars)), cwd: this.cwd, args: this.args.slice() };
          try { return await this.exec(n.body, ctx); }
          catch (e) { if (e instanceof Exit) return e.code; throw e; }
          finally { this.vars = save.vars; this.cwd = save.cwd; this.args = save.args; }
        }
        case "func": this.funcs[n.name] = n.body; return 0;
        case "arith": { const v = arith(this, await this.expandStr(n.e, true)); return v ? 0 : 1; }
        case "dtest": return this.dtest(n.toks, ctx);
      }
      return 0;
    }
    async simple(n, ctx) {
      const words = n.words; let k = 0; const assigns = [];
      while (k < words.length && /^[A-Za-z_]\w*(\[[^\]]*\])?\+?=/.test(words[k])) assigns.push(words[k++]);
      this.substRan = false;
      for (const a of assigns) await this.assign(a);
      if (k === words.length) return this.substRan ? this.status : 0;
      let argv = [];
      for (const w of words.slice(k)) argv.push(...(await this.expandWord(braceExp(w))));
      if (!argv.length) return 0;
      return this.call(argv, ctx);
    }
    async assign(a) {
      const m = a.match(/^([A-Za-z_]\w*(?:\[[^\]]*\])?)(\+?)=([\s\S]*)$/);
      const name = m[1], add = m[2] === "+", raw = m[3];
      if (raw.startsWith("(") && raw.endsWith(")") && !name.includes("[")) {
        const inner = raw.slice(1, -1); const T = lex(inner).filter(t => t.t === "w"); const vals = [];
        for (const t of T) vals.push(...(await this.expandWord(braceExp(t.v))));
        const sc = this.scopeOf(name);
        if (add) { let a0 = sc[name]; if (!Array.isArray(a0)) a0 = a0 == null ? [] : [a0]; sc[name] = a0.concat(vals); }
        else sc[name] = vals;
        return;
      }
      const v = await this.expandStr(raw);
      this.setVarRaw(name, add ? (this.getVarRaw(name) || "") + v : v);
    }
    async call(argv, ctx) {
      const name = argv[0], args = argv.slice(1);
      if (this.funcs[name]) {
        if (++this.depth > 200) throw new Stop("⏱ El script se ha parado: la función se llama a sí misma sin parar.");
        const save = this.args; this.args = args; this.locals.push({});
        try { await this.exec(this.funcs[name], ctx); return this.status; }
        catch (e) { if (e instanceof Ret) return this.status = e.code; throw e; }
        finally { this.args = save; this.locals.pop(); this.depth--; }
      }
      const b = BUILTINS[name] || CMDS[name];
      if (b) {
        try { const s = await b.call(this, args, ctx, name); return this.status = s == null ? 0 : s; }
        catch (e) { if (e instanceof ShErr) { ctx.err(CMDS[name] && !BUILTINS[name] && e.msg.startsWith(name) ? e.msg + "\n" : `${this.name}: línea ${this.line}: ${e.msg}\n`); return this.status = e.code; } throw e; }
      }
      if (/\.sh$/.test(name) || name === "bash" || name === "sh") { ctx.err(`${this.name}: línea ${this.line}: ${name}: aquí solo se puede ejecutar este script\n`); return this.status = 126; }
      ctx.err(`${this.name}: línea ${this.line}: ${name}: orden no encontrada\n`); return this.status = 127;
    }
    // ---- leer una línea ----
    async readLine(ctx, prompt) {
      if (ctx.stdin) {
        const s = ctx.stdin; if (s.pos >= s.data.length) return null;
        let j = s.data.indexOf("\n", s.pos); if (j < 0) j = s.data.length;
        const l = s.data.slice(s.pos, j); s.pos = j + 1; return l;
      }
      if (this.stopped) throw new Stop("^C  Script detenido.");
      const v = await this.io.read(prompt || "");
      if (this.stopped) throw new Stop("^C  Script detenido.");
      if (v == null) { this.eofReads = (this.eofReads || 0) + 1; if (this.eofReads > 30) throw new Stop("⏱ El script sigue pidiendo datos sin parar (¿falta una forma de salir del bucle?)."); return null; }
      return v;
    }
    stdinAll(ctx) { if (!ctx.stdin) return ""; const s = ctx.stdin; const d = s.data.slice(s.pos); s.pos = s.data.length; return d; }
    // ---- test ----
    testArgs(a) {
      const N = x => { const t = String(x).trim(); if (!/^[-+]?\d+$/.test(t)) throw new ShErr(`[: ${x}: se esperaba una expresión entera`, 2); return parseInt(t, 10); };
      const UN = ["-z", "-n", "-e", "-f", "-d", "-r", "-w", "-x", "-s", "-L", "-h", "-a"];
      const BIN = ["=", "==", "!=", "<", ">", "-eq", "-ne", "-gt", "-ge", "-lt", "-le"];
      let p = 0;
      const un = (op, v) => {
        switch (op) {
          case "-z": return v === ""; case "-n": return v !== "";
          case "-e": case "-a": return this.exists(v); case "-f": return this.isFile(v); case "-d": return this.isDir(v);
          case "-r": case "-w": return this.exists(v);
          case "-x": { const e = this.fs[this.abs(v)]; return !!e && (e.d || /x/.test(e.m || "") || /\.sh$/.test(v) && e.m === "x"); }
          case "-s": { const e = this.fs[this.abs(v)]; return !!e && (e.d || e.c.length > 0); }
          default: return false;
        }
      };
      const bin = (x, op, y) => {
        switch (op) {
          case "=": case "==": return x === y; case "!=": return x !== y; case "<": return x < y; case ">": return x > y;
          case "-eq": return N(x) === N(y); case "-ne": return N(x) !== N(y); case "-gt": return N(x) > N(y);
          case "-ge": return N(x) >= N(y); case "-lt": return N(x) < N(y); case "-le": return N(x) <= N(y);
        }
      };
      const prim = () => {
        if (p >= a.length) throw new ShErr("[: se esperaba un argumento", 2);
        if (a[p] === "!" && p + 1 < a.length) { p++; return !prim(); }
        if (a[p] === "(" ) { p++; const v = or(); if (a[p] !== ")") throw new ShErr("[: se esperaba «)»", 2); p++; return v; }
        if (p + 2 < a.length && BIN.includes(a[p + 1])) { const v = bin(a[p], a[p + 1], a[p + 2]); p += 3; return v; }
        if (UN.includes(a[p]) && p + 1 < a.length) { const op = a[p], v = a[p + 1]; p += 2; return un(op, v); }
        if (BIN.includes(a[p + 1]) && p + 2 >= a.length) throw new ShErr(`[: ${a[p]}: se esperaba un operador unario`, 2);
        return a[p++] !== "";
      };
      const and = () => { let v = prim(); while (a[p] === "-a") { p++; const r = prim(); v = v && r; } return v; };
      const or = () => { let v = and(); while (a[p] === "-o") { p++; const r = and(); v = v || r; } return v; };
      if (!a.length) return false;
      if (a.length === 2 && BIN.includes(a[0])) throw new ShErr(`[: ${a[0]}: se esperaba un operador unario`, 2);
      if (a.length === 2 && !UN.includes(a[0]) && a[0] !== "!") throw new ShErr(`[: ${a[0]}: se esperaba un operador unario`, 2);
      const v = or();
      if (p < a.length) throw new ShErr(a.length > 4 ? "[: demasiados argumentos" : `[: ${a[p]}: se esperaba un operador binario`, 2);
      return v;
    }
    async dtest(toks, ctx) {
      let p = 0; const self = this;
      const N = async w => { const s = await self.expandStr(w); const t = s.trim(); if (/^-?\d+$/.test(t)) return +t; try { return arith(self, t); } catch (e) { return 0; } };
      async function prim() {
        const t = toks[p];
        if (!t) throw new ShErr("error sintáctico en la expresión condicional", 2);
        if (t.w === "!") { p++; return !(await prim()); }
        if (t.op === "(") { p++; const v = await or(); if (!toks[p] || toks[p].op !== ")") throw new ShErr("se esperaba «)»", 2); p++; return v; }
        const nx = toks[p + 1], op = nx && (nx.w || nx.op);
        if (nx && ["=", "==", "!=", "=~", "<", ">", "-eq", "-ne", "-gt", "-ge", "-lt", "-le", "-nt", "-ot"].includes(op) && toks[p + 2]) {
          const L = t.w, R = toks[p + 2].w || toks[p + 2].op; p += 3;
          if (op === "=" || op === "==" || op === "!=") { const l = await self.expandStr(L), pat = await self.expandPat(R); const m = globRe(pat).test(l); return op === "!=" ? !m : m; }
          if (op === "=~") {
            const l = await self.expandStr(L); let re;
            try { re = new RegExp((await self.expandRe(R)).replace(/\[\[:(\w+):\]\]/g, (_, c) => ({ digit: "[0-9]", alpha: "[a-zA-Z]", alnum: "[a-zA-Z0-9]", space: "\\s", upper: "[A-Z]", lower: "[a-z]" })[c] || "")); } catch (e) { return false; }
            const m = l.match(re); if (m) self.vars.BASH_REMATCH = m.slice(); return !!m;
          }
          if (op === "<") return (await self.expandStr(L)) < (await self.expandStr(R));
          if (op === ">") return (await self.expandStr(L)) > (await self.expandStr(R));
          const x = await N(L), y = await N(R);
          return op === "-eq" ? x === y : op === "-ne" ? x !== y : op === "-gt" ? x > y : op === "-ge" ? x >= y : op === "-lt" ? x < y : x <= y;
        }
        if (t.w && /^-[a-zA-Z]$/.test(t.w) && nx && nx.w != null) { p += 2; const v = await self.expandStr(nx.w); return self.testArgs([t.w, v]); }
        p++; return (await self.expandStr(t.w || "")) !== "";
      }
      async function and() { let v = await prim(); while (toks[p] && toks[p].op === "&&") { p++; const r = await prim(); v = v && r; } return v; }
      async function or() { let v = await and(); while (toks[p] && toks[p].op === "||") { p++; const r = await and(); v = v || r; } return v; }
      try { const v = await or(); return v ? 0 : 1; }
      catch (e) { if (e instanceof ShErr) { ctx.err(`${this.name}: línea ${this.line}: ${e.msg}\n`); return 2; } throw e; }
    }
    async expandRe(raw) { const P = await this.parts(raw); return P.map(p => p.at ? p.fields.join(" ") : p.q ? (p.s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : p.s || "").join(""); }
  }
  function findArithEnd(s, i) { let d = 0; for (; i < s.length; i++) { if (s[i] === "(") d++; else if (s[i] === ")") { if (d === 0 && s[i + 1] === ")") return i; d--; } } return s.length; }
  function arithSafe(sh, e) { try { return arith(sh, e); } catch (x) { return 0; } }
  // {1..5} y {a,b,c} (sin comillas)
  function braceExp(w) {
    if (!/\{/.test(w) || /^["']/.test(w)) return w;
    const m = w.match(/^([^"'{$]*)\{(-?\d+)\.\.(-?\d+)(?:\.\.(\d+))?\}([^"'{]*)$/);
    if (m) { const a = +m[2], b = +m[3], st = +(m[4] || 1) || 1, r = []; if (a <= b) for (let x = a; x <= b; x += st) r.push(m[1] + x + m[5]); else for (let x = a; x >= b; x -= st) r.push(m[1] + x + m[5]); return r.length > 2000 ? w : "\u0000" + r.join("\u0000"); }
    const m2 = w.match(/^([^"'{$]*)\{([^{}"'$]*,[^{}"'$]*)\}([^"'{]*)$/);
    if (m2) return "\u0000" + m2[2].split(",").map(x => m2[1] + x + m2[3]).join("\u0000");
    return w;
  }
  // expandWord entiende la marca \u0000 de braceExp
  const _ew = MiniBash.prototype.expandWord;
  MiniBash.prototype.expandWord = async function (raw) {
    if (raw[0] === "\u0000") { const out = []; for (const x of raw.slice(1).split("\u0000")) out.push(...(await _ew.call(this, x))); return out; }
    return _ew.call(this, raw);
  };

  // ---------------- órdenes internas ----------------
  const flagsOf = (args, allowed) => { const f = {}; const rest = []; let end = false; for (const a of args) { if (!end && a === "--") { end = true; continue; } if (!end && /^-[a-zA-Z]+$/.test(a) && [...a.slice(1)].every(c => allowed.includes(c))) [...a.slice(1)].forEach(c => f[c] = true); else rest.push(a); } return [f, rest]; };
  const escapes = s => s.replace(/\\(n|t|\\|a|e|c|0\d*|r)/g, (m, c) => c === "n" ? "\n" : c === "t" ? "\t" : c === "\\" ? "\\" : c === "r" ? "" : c === "c" ? "\u0001" : c === "e" ? "" : c[0] === "0" ? String.fromCharCode(parseInt(c.slice(1) || "0", 8)) : "");
  function printf(fmt, args) {
    let out = "", k = 0; const f = escapes(fmt);
    const once = () => out += f.replace(/%(-?)(\d*)(?:\.(\d+))?([sdifcxX%])/g, (m, l, w, pr, t) => {
      if (t === "%") return "%";
      const a = args[k++]; let s;
      if (t === "s") s = a == null ? "" : String(a);
      else if (t === "c") s = a == null ? "" : String(a)[0] || "";
      else if (t === "d" || t === "i") s = String(Math.trunc(parseFloat(a) || 0));
      else if (t === "x" || t === "X") { s = (parseInt(a) || 0).toString(16); if (t === "X") s = s.toUpperCase(); }
      else s = (parseFloat(String(a || "0").replace(",", ".")) || 0).toFixed(pr == null ? 6 : +pr);
      if (pr != null && t === "s") s = s.slice(0, +pr);
      if (w) s = l ? s.padEnd(+w) : s.padStart(+w);
      return s;
    });
    once(); while (k < args.length && /%[^%]/.test(f)) once();
    return out;
  }
  const BUILTINS = {
    async echo(args, ctx) {
      let n = false, e = false, i = 0;
      for (; i < args.length && /^-[neE]+$/.test(args[i]); i++) { if (args[i].includes("n")) n = true; if (args[i].includes("e")) e = true; }
      let s = args.slice(i).join(" "); if (e) { s = escapes(s); const c = s.indexOf("\u0001"); if (c >= 0) { s = s.slice(0, c); n = true; } }
      ctx.out(s + (n ? "" : "\n")); return 0;
    },
    async printf(args, ctx) { if (!args.length) throw new ShErr("printf: uso: printf formato [argumentos]", 2); ctx.out(printf(args[0], args.slice(1))); return 0; },
    async read(args, ctx) {
      let prompt = "", arr = null, i = 0; const names = [];
      for (; i < args.length; i++) {
        const a = args[i];
        if (a === "-p") { prompt = args[++i] || ""; continue; }
        if (a === "-a") { arr = args[++i]; continue; }
        if (a === "-t" || a === "-n" || a === "-d" || a === "-u") { i++; continue; }
        if (/^-[rse]+$/.test(a)) continue;
        if (/^-[rs]*p$/.test(a)) { prompt = args[++i] || ""; continue; }
        names.push(a);
      }
      const line = await this.readLine(ctx, prompt);
      if (line == null) { names.forEach(n => this.setVarRaw(n, "")); if (!names.length) this.setVarRaw("REPLY", ""); return 1; }
      const raw = args.includes("-r") || args.some(a => /^-\w*r/.test(a)) ? line : line.replace(/\\(.)/g, "$1");
      if (arr) { this.vars[arr] = raw.trim() ? raw.trim().split(/\s+/) : []; return 0; }
      if (!names.length) { this.setVarRaw("REPLY", raw); return 0; }
      const ifs = this.vars.IFS == null ? " \t\n" : this.vars.IFS;
      let rest = ifs.trim() === "" ? raw.replace(/^\s+|\s+$/g, "") : raw;
      const sepRe = ifs.trim() === "" ? /\s+/ : new RegExp("[" + ifs.replace(/[\]\\^-]/g, "\\$&") + "]");
      names.forEach((n, k) => {
        if (k === names.length - 1) { this.setVarRaw(n, rest); return; }
        const m = rest.match(sepRe); if (!m) { this.setVarRaw(n, rest); rest = ""; return; }
        this.setVarRaw(n, rest.slice(0, m.index)); rest = rest.slice(m.index + m[0].length).replace(ifs.trim() === "" ? /^\s+/ : /^$/, "");
      });
      return 0;
    },
    async exit(args) { const c = args.length ? parseInt(args[0], 10) : this.status; throw new Exit(isNaN(c) ? 2 : ((c % 256) + 256) % 256); },
    async return(args) { throw new Ret(args.length ? parseInt(args[0], 10) || 0 : this.status); },
    async break(args) { throw new Brk(args.length ? parseInt(args[0], 10) || 1 : 1); },
    async continue(args) { throw new Cont(args.length ? parseInt(args[0], 10) || 1 : 1); },
    async shift(args) { const n = args.length ? parseInt(args[0], 10) : 1; if (n > this.args.length) return 1; this.args = this.args.slice(n); return 0; },
    async true() { return 0; }, async false() { return 1; }, async ":"() { return 0; },
    async test(args) { return this.testArgs(args) ? 0 : 1; },
    async "["(args) { if (args[args.length - 1] !== "]") throw new ShErr("[: falta «]»", 2); return this.testArgs(args.slice(0, -1)) ? 0 : 1; },
    async let(args) { let v = 0; for (const a of args) v = arith(this, a); return v ? 0 : 1; },
    async export(args) { for (const a of args) if (a.includes("=")) { const k = a.indexOf("="); this.setVarRaw(a.slice(0, k), a.slice(k + 1)); } return 0; },
    async readonly(args) { return BUILTINS.export.call(this, args); },
    async local(args) {
      const sc = this.locals[this.locals.length - 1];
      if (!sc) throw new ShErr("local: solo se puede usar en una función");
      for (const a of args) { if (a.startsWith("-")) continue; const k = a.indexOf("="); if (k < 0) sc[a] = ""; else sc[a.slice(0, k)] = a.slice(k + 1); }
      return 0;
    },
    async declare(args) { for (const a of args) { if (a.startsWith("-")) { if (a.includes("a")) { } continue; } const k = a.indexOf("="); if (k < 0) { if (this.getVarRaw(a) == null) this.vars[a] = args.includes("-a") ? [] : ""; } else this.setVarRaw(a.slice(0, k), a.slice(k + 1)); } return 0; },
    async unset(args) { for (const a of args) { if (a === "-v" || a === "-f") continue; delete this.scopeOf(a)[a]; delete this.funcs[a]; } return 0; },
    async cd(args, ctx) { const t = args[0] || this.vars.HOME; if (!this.isDir(t)) { ctx.err(`${this.name}: línea ${this.line}: cd: ${t}: ${ERRF}\n`); return 1; } this.cwd = this.abs(t); this.vars.PWD = this.cwd; return 0; },
    async pwd(args, ctx) { ctx.out(this.cwd + "\n"); return 0; },
    async source(args, ctx) { ctx.err(`${this.name}: línea ${this.line}: source: aquí no se pueden cargar otros scripts\n`); return 1; },
    async eval(args, ctx) { const ast = parse(args.join(" ")); return this.exec(ast, ctx); },
    async type(args, ctx) { for (const a of args) ctx.out(BUILTINS[a] ? `${a} es una orden interna del shell\n` : this.funcs[a] ? `${a} es una función\n` : CMDS[a] ? `${a} es /usr/bin/${a}\n` : ""); return 0; },
    async trap() { return 0; }, async set() { return 0; }, async wait() { return 0; }, async shopt() { return 0; }
  };
  BUILTINS.typeset = BUILTINS.declare; BUILTINS["."] = BUILTINS.source;

  // ---------------- órdenes "externas" ----------------
  const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"], DIA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const DIAL = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], MESL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const p2 = n => String(n).padStart(2, "0");
  async function inputs(sh, files, ctx, cmd) { if (!files.length || (files.length === 1 && files[0] === "-")) return [["", sh.stdinAll(ctx)]]; return files.map(f => [f, sh.readF(f, cmd)]); }
  const lines = s => { const l = s.split("\n"); if (l[l.length - 1] === "") l.pop(); return l; };
  function breRe(p, ext, icase, word) {
    let r = ext ? p : p.replace(/\\([+?|(){}])|([+?|(){}])/g, (m, a, b) => a ? a : "\\" + b);
    if (word) r = "\\b(?:" + r + ")\\b";
    try { return new RegExp(r, icase ? "i" : ""); } catch (e) { return new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), icase ? "i" : ""); }
  }
  const CMDS = {
    async seq(a, ctx) { const n = a.map(Number); let [s, st, e] = n.length === 1 ? [1, 1, n[0]] : n.length === 2 ? [n[0], 1, n[1]] : n; let o = ""; if (st > 0) for (let x = s; x <= e; x += st) o += x + "\n"; else if (st < 0) for (let x = s; x >= e; x += st) o += x + "\n"; ctx.out(o); return 0; },
    async date(a, ctx) {
      const d = new Date(), f = a.find(x => x.startsWith("+"));
      if (!f) { ctx.out(`${DIA[d.getDay()]} ${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())} CET\n`); return 0; }
      ctx.out(f.slice(1).replace(/%([a-zA-Z%])/g, (m, c) => ({ d: p2(d.getDate()), m: p2(d.getMonth() + 1), Y: d.getFullYear(), y: p2(d.getFullYear() % 100), H: p2(d.getHours()), M: p2(d.getMinutes()), S: p2(d.getSeconds()), A: DIAL[d.getDay()], a: DIA[d.getDay()], B: MESL[d.getMonth()], b: MES[d.getMonth()], u: d.getDay() || 7, w: d.getDay(), j: String(Math.ceil((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1).padStart(3, "0"), s: Math.floor(d / 1000), F: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, T: `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`, D: `${p2(d.getMonth() + 1)}/${p2(d.getDate())}/${p2(d.getFullYear() % 100)}`, "%": "%" })[c] ?? m) + "\n");
      return 0;
    },
    async sleep(a) { if (!this.io.test) await new Promise(r => setTimeout(r, Math.min(parseFloat(a[0]) || 0, 2) * 1000)); return 0; },
    async clear() { this.io.clear && this.io.clear(); return 0; },
    async whoami(a, ctx) { ctx.out("alumno\n"); return 0; },
    async hostname(a, ctx) { ctx.out("smr-pc\n"); return 0; },
    async uname(a, ctx) { ctx.out(a.includes("-a") ? "Linux smr-pc 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux\n" : a.includes("-r") ? "6.8.0-45-generic\n" : "Linux\n"); return 0; },
    async id(a, ctx) {
      const [f, r] = flagsOf(a, "unga"); const u = r[0] || "alumno";
      const l = this.fs["/etc/passwd"].c.split("\n").find(x => x.split(":")[0] === u);
      if (!l) { ctx.err(`id: «${u}»: no existe ese usuario\n`); return 1; }
      const [n, , uid, gid] = l.split(":");
      ctx.out(f.u ? (f.n ? n : uid) + "\n" : f.g ? gid + "\n" : `uid=${uid}(${n}) gid=${gid}(${n}) grupos=${gid}(${n})\n`); return 0;
    },
    async getent(a, ctx) { const db = a[0], k = a[1]; const f = db === "passwd" ? "/etc/passwd" : db === "group" ? "/etc/group" : null; if (!f) return 1; const L = lines(this.fs[f].c).filter(x => !k || x.split(":")[0] === k); if (!L.length) return 2; ctx.out(L.join("\n") + "\n"); return 0; },
    async ls(a, ctx) {
      const [f, r] = flagsOf(a, "laAh1RtrdF"); const targets = r.length ? r : ["."]; let st = 0; const out = [];
      const fmt = (name, path) => { if (!f.l) return name; const e = this.fs[this.abs(path)]; const sz = e.d ? 4096 : e.c.length; const own = (this.abs(path).match(/^\/home\/(\w+)/) || [, "root"])[1]; return `${e.d ? "d" : "-"}${e.d || e.m === "x" ? "rwxr-xr-x" : "rw-r--r--"} ${e.d ? 2 : 1} ${own} ${own} ${String(sz).padStart(5)} dic 11 10:00 ${name}`; };
      for (const t of targets) {
        if (!this.exists(t)) { ctx.err(`ls: no se puede acceder a '${t}': ${ERRF}\n`); st = 2; continue; }
        if (this.isFile(t) || f.d) { out.push(fmt(t, t)); continue; }
        if (targets.length > 1) out.push(t + ":");
        const ks = this.kids(t).filter(k => f.a || f.A || k[0] !== ".");
        if (f.l) out.push("total " + ks.length * 4);
        ks.forEach(k => out.push(fmt(k + (f.F && this.isDir(t + "/" + k) ? "/" : ""), t + "/" + k)));
      }
      if (out.length) ctx.out(out.join("\n") + "\n"); return st;
    },
    async cat(a, ctx) { const [f, r] = flagsOf(a, "nAE"); let st = 0, n = 0; if (!r.length) { const s = this.stdinAll(ctx); ctx.out(f.n ? lines(s).map(l => String(++n).padStart(6) + "\t" + l).join("\n") + "\n" : s); return 0; } for (const x of r) { try { const c = this.readF(x, "cat"); ctx.out(f.n ? lines(c).map(l => String(++n).padStart(6) + "\t" + l).join("\n") + "\n" : c); } catch (e) { ctx.err(e.msg + "\n"); st = 1; } } return st; },
    async touch(a, ctx) { let st = 0; for (const x of a) { if (x.startsWith("-")) continue; if (!this.exists(x)) { try { this.writeF(x, ""); } catch (e) { ctx.err(`touch: no se puede efectuar 'touch' sobre '${x}': ${ERRF}\n`); st = 1; } } } return st; },
    async mkdir(a, ctx) {
      const [f, r] = flagsOf(a, "pv"); let st = 0;
      for (const x of r) {
        const ab = this.abs(x);
        if (this.fs[ab]) { if (!f.p) { ctx.err(`mkdir: no se puede crear el directorio «${x}»: El archivo ya existe\n`); st = 1; } continue; }
        const par = ab.slice(0, ab.lastIndexOf("/")) || "/";
        if (!this.fs[par]) { if (!f.p) { ctx.err(`mkdir: no se puede crear el directorio «${x}»: ${ERRF}\n`); st = 1; continue; } let cur = ""; for (const seg of ab.split("/").filter(Boolean)) { cur += "/" + seg; if (!this.fs[cur]) this.fs[cur] = { d: 1 }; } continue; }
        this.fs[ab] = { d: 1 }; if (f.v) ctx.out(`mkdir: se ha creado el directorio '${x}'\n`);
      }
      return st;
    },
    async rmdir(a, ctx) { let st = 0; for (const x of a) { const ab = this.abs(x); if (!this.isDir(x)) { ctx.err(`rmdir: fallo al borrar '${x}': ${ERRF}\n`); st = 1; } else if (this.kids(x).length) { ctx.err(`rmdir: fallo al borrar '${x}': El directorio no está vacío\n`); st = 1; } else delete this.fs[ab]; } return st; },
    async rm(a, ctx) {
      const [f, r] = flagsOf(a, "rRfiv"); let st = 0;
      for (const x of r) {
        const ab = this.abs(x), e = this.fs[ab];
        if (!e) { if (!f.f) { ctx.err(`rm: no se puede borrar '${x}': ${ERRF}\n`); st = 1; } continue; }
        if (e.d && !(f.r || f.R)) { ctx.err(`rm: no se puede borrar '${x}': Es un directorio\n`); st = 1; continue; }
        Object.keys(this.fs).forEach(k => { if (k === ab || k.startsWith(ab + "/")) delete this.fs[k]; });
        if (f.v) ctx.out(`se ha borrado '${x}'\n`);
      }
      return st;
    },
    async mv(a, ctx) { return mvcp.call(this, a, ctx, true); },
    async cp(a, ctx) { return mvcp.call(this, a, ctx, false); },
    async wc(a, ctx) {
      const [f, r] = flagsOf(a, "lwcm"); const all = !f.l && !f.w && !f.c && !f.m; let st = 0; const out = [];
      let src; try { src = await inputs(this, r, ctx, "wc"); } catch (e) { ctx.err(e.msg + "\n"); return 1; }
      for (const [name, c] of src) {
        const v = []; if (f.l || all) v.push((c.match(/\n/g) || []).length); if (f.w || all) v.push(c.split(/\s+/).filter(Boolean).length); if (f.c || f.m || all) v.push(c.length);
        out.push(v.join(" ") + (name ? " " + name : ""));
      }
      ctx.out(out.join("\n") + "\n"); return st;
    },
    async sort(a, ctx) {
      let sep = null, key = null, n = false, rev = false, u = false; const files = [];
      for (let i = 0; i < a.length; i++) {
        let x = a[i];
        if (x === "-t") { sep = a[++i]; continue; } if (x.startsWith("-t") && x.length > 2) { sep = x.slice(2); continue; }
        if (x === "-k") { key = a[++i]; continue; } if (x.startsWith("-k") && x.length > 2) { key = x.slice(2); continue; }
        if (/^-[nrufbdhk]+$/.test(x)) { if (x.includes("n") || x.includes("h")) n = true; if (x.includes("r")) rev = true; if (x.includes("u")) u = true; continue; }
        files.push(x);
      }
      let src; try { src = await inputs(this, files, ctx, "sort"); } catch (e) { ctx.err(e.msg + "\n"); return 2; }
      let L = src.flatMap(([, c]) => lines(c));
      const kf = key ? parseInt(key, 10) : 0; if (key && /n/.test(key)) n = true; if (key && /r/.test(key)) rev = true;
      const kv = l => { if (!kf) return l; const parts = sep ? l.split(sep) : l.trim().split(/\s+/); return /,/.test(key) && parseInt(key.split(",")[1], 10) === kf ? parts[kf - 1] || "" : parts.slice(kf - 1).join(sep || " "); };
      L.sort((x, y) => { const X = kv(x), Y = kv(y); const c = n ? (parseFloat(X) || 0) - (parseFloat(Y) || 0) : X.localeCompare(Y, "es"); return c || (n ? 0 : 0); });
      if (rev) L.reverse(); if (u) L = L.filter((l, i) => i === 0 || l !== L[i - 1]);
      if (L.length) ctx.out(L.join("\n") + "\n"); return 0;
    },
    async uniq(a, ctx) { const [f, r] = flagsOf(a, "c"); const src = await inputs(this, r, ctx, "uniq"); const L = src.flatMap(([, c]) => lines(c)); const o = []; for (const l of L) { if (o.length && o[o.length - 1][0] === l) o[o.length - 1][1]++; else o.push([l, 1]); } ctx.out(o.map(([l, c]) => f.c ? String(c).padStart(7) + " " + l : l).join("\n") + (o.length ? "\n" : "")); return 0; },
    async head(a, ctx) { return headTail.call(this, a, ctx, true); },
    async tail(a, ctx) { return headTail.call(this, a, ctx, false); },
    async grep(a, ctx) {
      const f = {}; const rest = []; let pat = null;
      for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === "-e") { pat = a[++i]; continue; } if (/^-[ivcqnwElrhosx]+$/.test(x)) { [...x.slice(1)].forEach(c => f[c] = true); continue; } if (pat == null) pat = x; else rest.push(x); }
      if (pat == null) { ctx.err("Modo de empleo: grep [OPCIÓN]... PATRONES [FICHERO]...\n"); return 2; }
      let src; try { src = await inputs(this, rest, ctx, "grep"); } catch (e) { if (!f.s) ctx.err(e.msg.replace(/^grep: /, "grep: ") + "\n"); return 2; }
      let re = breRe(pat, f.E, f.i, f.w); if (f.x) re = new RegExp("^(?:" + re.source + ")$", re.flags);
      let any = false; const out = [];
      for (const [name, c] of src) {
        let cnt = 0;
        lines(c).forEach((l, k) => { const m = re.test(l) !== !!f.v; if (m) { cnt++; any = true; if (!f.c && !f.l) { const body = f.o ? (l.match(new RegExp(re.source, re.flags + "g")) || []).join("\n") : l; out.push((src.length > 1 && !f.h ? name + ":" : "") + (f.n ? (k + 1) + ":" : "") + body); } } });
        if (f.c) out.push((src.length > 1 ? name + ":" : "") + cnt); if (f.l && cnt) out.push(name);
      }
      if (!f.q && out.length) ctx.out(out.join("\n") + "\n");
      return any ? 0 : 1;
    },
    async cut(a, ctx) {
      let d = "\t", fl = null, ch = null; const files = [];
      for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === "-d") { d = a[++i]; continue; } if (x.startsWith("-d")) { d = x.slice(2); continue; } if (x === "-f") { fl = a[++i]; continue; } if (x.startsWith("-f")) { fl = x.slice(2); continue; } if (x === "-c") { ch = a[++i]; continue; } if (x.startsWith("-c")) { ch = x.slice(2); continue; } files.push(x); }
      const sel = (spec, n) => { const s = new Set(); spec.split(",").forEach(p => { const m = p.match(/^(\d*)(-?)(\d*)$/); if (!m) return; const a0 = m[1] ? +m[1] : 1, b0 = m[2] ? (m[3] ? +m[3] : n) : a0; for (let k = a0; k <= b0; k++) s.add(k); }); return [...s].sort((x, y) => x - y); };
      let src; try { src = await inputs(this, files, ctx, "cut"); } catch (e) { ctx.err(e.msg + "\n"); return 1; }
      const out = src.flatMap(([, c]) => lines(c)).map(l => { if (ch) return sel(ch, l.length).map(k => l[k - 1] || "").join(""); if (!l.includes(d)) return l; const P = l.split(d); return sel(fl || "1", P.length).filter(k => k <= P.length).map(k => P[k - 1]).join(d); });
      if (out.length) ctx.out(out.join("\n") + "\n"); return 0;
    },
    async tr(a, ctx) {
      const [f, r] = flagsOf(a, "ds"); const exp = s => (s || "").replace(/\[:upper:\]/g, "A-Z").replace(/\[:lower:\]/g, "a-z").replace(/\[:digit:\]/g, "0-9").replace(/\[:space:\]/g, " \t\n").replace(/(.)-(.)/g, (m, x, y) => { let o = ""; for (let c = x.charCodeAt(0); c <= y.charCodeAt(0); c++) o += String.fromCharCode(c); return o; }).replace(/\\n/g, "\n").replace(/\\t/g, "\t");
      const s1 = exp(r[0]), s2 = exp(r[1]); let s = this.stdinAll(ctx);
      if (f.d) s = [...s].filter(c => !s1.includes(c)).join(""); else if (s2) s = [...s].map(c => { const k = s1.indexOf(c); return k < 0 ? c : s2[Math.min(k, s2.length - 1)]; }).join("");
      if (f.s) { const set = s2 || s1; s = s.replace(new RegExp("([" + set.replace(/[\]\\^-]/g, "\\$&") + "])\\1+", "g"), "$1"); }
      ctx.out(s); return 0;
    },
    async bc(a, ctx) { const src = a.filter(x => !x.startsWith("-")).length ? this.readF(a.filter(x => !x.startsWith("-"))[0], "bc") : this.stdinAll(ctx); let o = bc(src); if (a.includes("-l") && !/scale/.test(src)) o = bc("scale=20\n" + src); ctx.out(o); return 0; },
    async expr(a, ctx) {
      if (a[0] === "length") { ctx.out((a[1] || "").length + "\n"); return 0; }
      if (a.length === 1) { ctx.out(a[0] + "\n"); return a[0] === "0" || a[0] === "" ? 1 : 0; }
      if (a.length !== 3) { ctx.err("expr: error sintáctico: argumento inesperado\n"); return 2; }
      const [x, op, y] = a; const num = v => { if (!/^-?\d+$/.test(v)) throw new ShErr("expr: argumento no numérico", 2); return parseInt(v, 10); };
      let r;
      if (["+", "-", "*", "/", "%"].includes(op)) { const X = num(x), Y = num(y); if ((op === "/" || op === "%") && Y === 0) throw new ShErr("expr: división por cero", 2); r = op === "+" ? X + Y : op === "-" ? X - Y : op === "*" ? X * Y : op === "/" ? Math.trunc(X / Y) : X % Y; }
      else if (["=", "!=", "<", ">", "<=", ">="].includes(op)) { const nn = /^-?\d+$/.test(x) && /^-?\d+$/.test(y); const X = nn ? +x : x, Y = nn ? +y : y; r = +(op === "=" ? X === Y : op === "!=" ? X !== Y : op === "<" ? X < Y : op === ">" ? X > Y : op === "<=" ? X <= Y : X >= Y); }
      else { ctx.err("expr: error sintáctico: argumento inesperado «" + op + "»\n"); return 2; }
      ctx.out(r + "\n"); return r === 0 ? 1 : 0;
    },
    async find(a, ctx) {
      let i = 0; const dirs = []; while (i < a.length && !a[i].startsWith("-")) dirs.push(a[i++]); if (!dirs.length) dirs.push(".");
      let name = null, iname = false, type = null, maxd = Infinity;
      for (; i < a.length; i++) { if (a[i] === "-name" || a[i] === "-iname") { iname = a[i] === "-iname"; name = a[++i]; } else if (a[i] === "-type") type = a[++i]; else if (a[i] === "-maxdepth") maxd = +a[++i]; }
      const re = name ? new RegExp(globRe(name).source, iname ? "i" : "") : null; const out = []; let st = 0;
      for (const d of dirs) {
        if (!this.exists(d)) { ctx.err(`find: '${d}': ${ERRF}\n`); st = 1; continue; }
        const base = this.abs(d);
        const walk = (ab, shown, depth) => {
          const e = this.fs[ab]; const nm = ab.split("/").pop() || "/";
          if ((!re || re.test(nm)) && (!type || (type === "d") === !!e.d)) out.push(shown);
          if (e.d && depth < maxd) this.kids(ab).forEach(k => walk((ab === "/" ? "" : ab) + "/" + k, (shown === "/" ? "" : shown) + "/" + k, depth + 1));
        };
        walk(base, d.replace(/\/$/, "") || "/", 0);
      }
      if (out.length) ctx.out(out.join("\n") + "\n"); return st;
    },
    async tar(a, ctx) {
      let fl = "", file = null; const items = [];
      for (let i = 0; i < a.length; i++) { const x = a[i]; if (i === 0 && /^-?[cxtzvfjp]+$/.test(x)) { fl = x.replace("-", ""); if (fl.endsWith("f")) file = a[++i]; continue; } if (/^-[a-zA-Z]+$/.test(x)) { fl += x.slice(1); if (x.endsWith("f")) file = a[++i]; continue; } if (x === "-C") { i++; continue; } items.push(x); }
      if (!file) { ctx.err("tar: Falta la opción -f con el nombre del archivo\n"); return 2; }
      if (fl.includes("c")) {
        if (!items.length) { ctx.err("tar: Cobardemente se rehúsa a crear un archivo vacío\n"); return 2; }
        const snap = {}; let st = 0;
        for (const it of items) { const ab = this.abs(it); if (!this.fs[ab]) { ctx.err(`tar: ${it}: Función stat falló: ${ERRF}\n`); st = 2; continue; } const par = ab.slice(0, ab.lastIndexOf("/")); Object.keys(this.fs).filter(k => k === ab || k.startsWith(ab + "/")).forEach(k => { const rel = k.slice(par.length + 1); snap[rel] = this.fs[k]; if (fl.includes("v")) ctx.out(rel + (this.fs[k].d ? "/" : "") + "\n"); }); }
        this.writeF(file, "TAR" + (fl.includes("z") ? ".GZ" : "") + "\n" + JSON.stringify(snap)); this.fs[this.abs(file)].tar = snap; return st;
      }
      const e = this.fs[this.abs(file)];
      if (!e || !e.tar) { ctx.err(`tar: ${file}: No se puede open: ${ERRF}\n`); return 2; }
      for (const [rel, v] of Object.entries(e.tar)) { if (fl.includes("t") || fl.includes("v")) ctx.out(rel + (v.d ? "/" : "") + "\n"); if (fl.includes("x")) this.fs[this.abs(rel)] = JSON.parse(JSON.stringify(v)); }
      return 0;
    },
    async gzip(a, ctx) { let st = 0; for (const x of a.filter(y => !y.startsWith("-"))) { if (!this.isFile(x)) { ctx.err(`gzip: ${x}: ${ERRF}\n`); st = 1; continue; } const e = this.fs[this.abs(x)]; this.fs[this.abs(x + ".gz")] = { c: "GZ", gz: e }; delete this.fs[this.abs(x)]; } return st; },
    async gunzip(a, ctx) { let st = 0; for (const x of a.filter(y => !y.startsWith("-"))) { const e = this.fs[this.abs(x)]; if (!e || !e.gz) { ctx.err(`gzip: ${x}: ${ERRF}\n`); st = 1; continue; } this.fs[this.abs(x.replace(/\.gz$/, ""))] = e.gz; delete this.fs[this.abs(x)]; } return st; },
    async zip(a, ctx) { const [z, ...it] = a.filter(y => !y.startsWith("-")); if (!z) return 1; this.writeF(z.endsWith(".zip") ? z : z + ".zip", "ZIP " + it.join(" ")); ctx.out(it.map(x => `  adding: ${x}`).join("\n") + "\n"); return 0; },
    async chmod(a, ctx) { const m = a.filter(x => !x.startsWith("-")); const mode = m.shift(); let st = 0; for (const x of m) { const e = this.fs[this.abs(x)]; if (!e) { ctx.err(`chmod: no se puede acceder a '${x}': ${ERRF}\n`); st = 1; continue; } if (/x|7|5/.test(mode)) e.m = "x"; } return st; },
    async chown() { return 0; }, async chgrp() { return 0; },
    async basename(a, ctx) { let b = (a[0] || "").replace(/\/+$/, "").split("/").pop(); if (a[1] && b.endsWith(a[1])) b = b.slice(0, -a[1].length); ctx.out(b + "\n"); return 0; },
    async dirname(a, ctx) { const s = (a[0] || "").replace(/\/+$/, ""); const k = s.lastIndexOf("/"); ctx.out((k < 0 ? "." : k === 0 ? "/" : s.slice(0, k)) + "\n"); return 0; },
    async tee(a, ctx) { const [f, r] = flagsOf(a, "a"); const s = this.stdinAll(ctx); for (const x of r) this.writeF(x, s, f.a); ctx.out(s); return 0; },
    async awk(a, ctx) {
      let sep = null, prog = null; const files = [];
      for (let i = 0; i < a.length; i++) { if (a[i] === "-F") { sep = a[++i]; continue; } if (a[i].startsWith("-F")) { sep = a[i].slice(2); continue; } if (prog == null) prog = a[i]; else files.push(a[i]); }
      const m = (prog || "").match(/^\s*(?:\/(.*)\/|\$(\d+)\s*==\s*"([^"]*)")?\s*\{\s*print\s*(.*?)\s*;?\s*\}\s*$/);
      if (!m) { ctx.err("awk: aquí solo funciona la forma: awk -F: '{print $1}'\n"); return 2; }
      const src = await inputs(this, files, ctx, "awk"); const out = []; let NR = 0;
      for (const [, c] of src) for (const l of lines(c)) {
        NR++; const F = sep ? l.split(sep) : l.trim().split(/\s+/);
        if (m[1] && !new RegExp(m[1]).test(l)) continue; if (m[2] && F[+m[2] - 1] !== m[3]) continue;
        const expr = m[4] || "$0";
        out.push(expr.split(/\s*,\s*/).map(t => t === "$0" ? l : /^\$\d+$/.test(t) ? F[+t.slice(1) - 1] || "" : t === "NR" ? NR : t === "NF" ? F.length : t.replace(/^"|"$/g, "")).join(" "));
      }
      if (out.length) ctx.out(out.join("\n") + "\n"); return 0;
    },
    async useradd(a, ctx) {
      const u = a.filter(x => !x.startsWith("-")).pop(); if (!u) { ctx.err("useradd: falta el nombre de usuario\n"); return 2; }
      if (this.fs["/etc/passwd"].c.split("\n").some(l => l.split(":")[0] === u)) { ctx.err(`useradd: el usuario «${u}» ya existe\n`); return 9; }
      const id = 1000 + lines(this.fs["/etc/passwd"].c).length; this.fs["/etc/passwd"].c += `${u}:x:${id}:${id}::/home/${u}:/bin/bash\n`;
      if (a.includes("-m") || a.includes("adduser")) this.fs["/home/" + u] = { d: 1 }; return 0;
    },
    async adduser(a, ctx) { return CMDS.useradd.call(this, ["-m", ...a], ctx); },
    async userdel(a, ctx) { const u = a.filter(x => !x.startsWith("-")).pop(); const L = lines(this.fs["/etc/passwd"].c); if (!L.some(l => l.split(":")[0] === u)) { ctx.err(`userdel: el usuario «${u}» no existe\n`); return 6; } this.fs["/etc/passwd"].c = L.filter(l => l.split(":")[0] !== u).join("\n") + "\n"; if (a.includes("-r")) CMDS.rm.call(this, ["-rf", "/home/" + u], ctx); return 0; },
    async passwd(a, ctx) { ctx.out("passwd: contraseña actualizada correctamente\n"); return 0; },
    async sudo(a, ctx) { return this.call(a.filter((x, i) => !(i === 0 && x.startsWith("-"))), ctx); },
    async who(a, ctx) { ctx.out("alumno   tty2         2026-12-11 08:30 (tty2)\n"); return 0; },
    async ps(a, ctx) { ctx.out("    PID TTY          TIME CMD\n   4242 pts/0    00:00:00 bash\n   4250 pts/0    00:00:00 ps\n"); return 0; },
    async df(a, ctx) { ctx.out("S.ficheros     Tamaño Usados  Disp Uso% Montado en\n/dev/sda2         50G    18G   30G  38% /\n"); return 0; },
    async free(a, ctx) { ctx.out("               total       usado       libre\nMem:         8000000     3100000     4900000\n"); return 0; },
    async ping(a, ctx) { const h = a.filter(x => !x.startsWith("-") && !/^\d+$/.test(x)).pop() || ""; ctx.out(`PING ${h} 56(84) bytes of data.\n64 bytes from ${h}: icmp_seq=1 ttl=64 time=0.42 ms\n\n--- ${h} ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss\n`); return 0; },
    async rev(a, ctx) { const src = await inputs(this, a, ctx, "rev"); ctx.out(src.flatMap(([, c]) => lines(c)).map(l => [...l].reverse().join("")).join("\n") + "\n"); return 0; },
    async nl(a, ctx) { const src = await inputs(this, a, ctx, "nl"); let n = 0; ctx.out(src.flatMap(([, c]) => lines(c)).map(l => String(++n).padStart(6) + "\t" + l).join("\n") + "\n"); return 0; }
  };
  CMDS["["] = BUILTINS["["];
  async function headTail(a, ctx, head) {
    let n = 10; const files = [];
    for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === "-n") { n = parseInt(a[++i], 10); continue; } if (/^-n\d+$/.test(x)) { n = +x.slice(2); continue; } if (/^-\d+$/.test(x)) { n = +x.slice(1); continue; } files.push(x); }
    let src; try { src = await inputs(this, files, ctx, head ? "head" : "tail"); } catch (e) { ctx.err(e.msg + "\n"); return 1; }
    const L = src.flatMap(([, c]) => lines(c)); const o = head ? L.slice(0, n) : L.slice(Math.max(0, L.length - n));
    if (o.length) ctx.out(o.join("\n") + "\n"); return 0;
  }
  async function mvcp(a, ctx, move) {
    const [f, r] = flagsOf(a, "rRfivn"); const cmd = move ? "mv" : "cp";
    if (r.length < 2) { ctx.err(`${cmd}: falta el operando\n`); return 1; }
    const dest = r.pop(); let st = 0;
    if (r.length > 1 && !this.isDir(dest)) { ctx.err(`${cmd}: el destino '${dest}' no es un directorio\n`); return 1; }
    for (const s of r) {
      const sa = this.abs(s), e = this.fs[sa];
      if (!e) { ctx.err(`${cmd}: no se puede efectuar \`stat' sobre '${s}': ${ERRF}\n`); st = 1; continue; }
      if (e.d && !move && !(f.r || f.R)) { ctx.err(`cp: -r no especificado; se omite el directorio '${s}'\n`); st = 1; continue; }
      let da = this.abs(dest); if (this.isDir(dest)) da = (da === "/" ? "" : da) + "/" + sa.split("/").pop();
      const par = da.slice(0, da.lastIndexOf("/")) || "/";
      if (!this.fs[par]) { ctx.err(`${cmd}: no se puede efectuar \`stat' sobre '${dest}': ${ERRF}\n`); st = 1; continue; }
      if (da === sa) continue;
      const keys = Object.keys(this.fs).filter(k => k === sa || k.startsWith(sa + "/"));
      for (const k of keys) { this.fs[da + k.slice(sa.length)] = JSON.parse(JSON.stringify(this.fs[k])); if (move) delete this.fs[k]; }
      if (f.v) ctx.out(`'${s}' -> '${dest}'\n`);
    }
    return st;
  }

  MiniBash.parse = src => { try { parse(src); return null; } catch (e) { if (e instanceof SynErr) return { line: e.line, msg: e.msg }; throw e; } };
  MiniBash.baseFS = baseFS;
  MiniBash.commands = () => Object.keys(BUILTINS).concat(Object.keys(CMDS));
  G.MiniBash = MiniBash;
  if (typeof module !== "undefined" && module.exports) module.exports = MiniBash;
})(typeof window !== "undefined" ? window : globalThis);

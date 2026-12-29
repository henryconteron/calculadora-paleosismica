/*
 * Entrada por fichas: una pregunta por pantalla. Aquí no hay fórmulas propias: todo sale de calc.js,
 * y lo que se escribe pasa a los campos de la sección completa («Más detalle»).
 */
(function () {
  "use strict";
  var P = window.Paleo, C = window.Calculadora;
  var TINTA = "#1c1a3a";
  function $(id) { return document.getElementById(id); }
  function un(x, d) { return isFinite(x) ? x.toFixed(d) : "—"; }
  function miles(v) { return String(v).replace(/\B(?=(\d{3})+$)/g, "\u202f"); }
  // Dos o tres cifras: lo que se puede leer de un vistazo.
  function corto(v) {
    if (!isFinite(v)) return "—";
    if (v >= 1000) return miles(Math.round(v / 10) * 10);
    if (v >= 20) return String(Math.round(v));
    if (v >= 1) return String(+v.toFixed(1));
    return String(+v.toPrecision(2));
  }
  function porciento(p) { var v = p * 100; return v >= 10 ? String(Math.round(v)) : v >= 0.1 ? String(+v.toFixed(1)) : "< 0.1"; }
  function redondear(v) {
    var paso = v < 1 ? 0.01 : v < 10 ? 0.1 : v < 100 ? 1 : v < 1000 ? 5 : v < 10000 ? 50 : 500;
    return +(Math.round(v / paso) * paso).toFixed(2);
  }
  function rango(a, b) { return "Rango probable: " + un(a, 1) + " a " + un(b, 1) + "."; }
  var MECANISMO = { id: "tipo", nombre: "Tipo de falla", ops: [["SS", "De rumbo"], ["R", "Inversa"], ["N", "Normal"]] };

  // ---------------------------------------------------------------------------
  // Dibujos. Lienzo de 380 × 170; responden a los valores.
  // ---------------------------------------------------------------------------
  function lienzo(dentro, alto) {
    return "<svg viewBox='0 0 380 " + (alto || 170) + "' preserveAspectRatio='xMidYMax meet' aria-hidden='true'>" + dentro + "</svg>";
  }
  function camino(d, relleno) { return "<path d='" + d + "' fill='" + relleno + "'/>"; }
  function trazo(d, g) { return "<path d='" + d + "' fill='none' stroke='" + TINTA + "' stroke-width='" + (g || 7) + "' stroke-linecap='round' stroke-linejoin='round'/>"; }
  function acotar(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var DIBUJOS = {
    ruptura: function (c) {
      return camino("M0 90 380 40V170H0Z", c[0]) + camino("M0 118 380 68V170H0Z", c[1]) + trazo("M40 122 92 104 122 116 178 90 214 102 270 74 338 78");
    },
    trinchera: function (c, v, tipo) {
      var s = acotar(8 + 34 * Math.log10(1 + 2 * (v || 1)), 6, 52);
      if (tipo === "SS") { // vista en planta: un canal cortado y corrido
        return camino("M-400 -40H780V170H-400Z", c[0]) + camino("M-400 " + (62 - s / 2) + "H190V" + (102 - s / 2) + "H-400ZM190 " + (62 + s / 2) + "H780V" + (102 + s / 2) + "H190Z", c[1]) + trazo("M190 8V162");
      }
      var baja = tipo === "R" ? -s : s, k = tipo === "R" ? 34 : -34;   // el techo queda a la derecha
      var x = function (y) { return 190 + k * (85 - y) / 85; };
      function capa(y0, y1) {
        return "M-400 " + y0 + "H" + x(y0) + "L" + x(y1) + " " + y1 + "H-400Z" +
          "M" + x(y0 + baja) + " " + (y0 + baja) + "H780V" + (y1 + baja) + "H" + x(y1 + baja) + "Z";
      }
      return camino(capa(62, 240), c[0]) + camino(capa(94, 116), c[1]) + trazo("M" + x(14) + " 14L" + x(166) + " 166");
    },
    escarpe: function (c, h, buz) {
      var e = Math.min(46, 104 / (h || 3)), H = (h || 3) * e, y0 = 150 - H, p = 1.7 * e, y = 150;
      var ancho = Math.max(26, H * 1.2), x0 = 170 - ancho / 2, x1 = 170 + ancho / 2;
      var t = Math.tan((buz || 60) * Math.PI / 180), xf = Math.min(376, x1 + 20 / t);
      // La persona mide 1.7 m a la misma escala que el escarpe.
      return camino("M-400 " + y0 + "H" + x0 + "C" + (x0 + ancho * 0.35) + " " + y0 + " " + (x1 - ancho * 0.35) + " " + y + " " + x1 + " " + y + "H780V240H-400Z", c[1]) +
        "<path d='M" + x1 + " 150L" + xf + " 170' stroke='" + TINTA + "' stroke-width='5' stroke-dasharray='1 9' stroke-linecap='round'/>" +
        "<g fill='" + TINTA + "'><circle cx='300' cy='" + (y - p * 0.88) + "' r='" + p * 0.12 + "'/><rect x='" + (300 - p * 0.13) + "' y='" + (y - p * 0.73) + "' width='" + p * 0.26 + "' height='" + p * 0.73 + "' rx='" + p * 0.12 + "'/></g>" +
        trazo("M40 " + (y0 + 5) + "V" + (y - 5) + "M30 " + (y0 + 5) + "H50M30 " + (y - 5) + "H50", 4);
    },
    marcador: function (c, D) {
      var s = acotar(14 + 26 * Math.log10(1 + (D || 10)), 14, 78);
      return camino("M-400 -40H780V170H-400Z", c[0]) + camino("M-400 85H0C60 60 120 100 190 " + (85 - s / 2) + "V" + (113 - s / 2) + "C120 130 60 90 0 115H-400ZM190 " + (85 + s / 2) + "C250 " + (105 + s / 2) + " 320 80 380 96H780V126H380C320 110 250 " + (133 + s / 2) + " 190 " + (113 + s / 2) + "Z", c[1]) +
        trazo("M190 8V162") + trazo("M214 " + (99 - s / 2) + "V" + (99 + s / 2) + "M204 " + (89 + s / 2) + "L214 " + (99 + s / 2) + " 224 " + (89 + s / 2), 5);
    },
    recurrencia: function (c, T) {
      var n = T ? Math.floor(10000 / T) : 3, d = "", i, paso = T ? 340 * T / 10000 : 100;
      for (i = 1; i <= Math.min(n, 60); i++) d += "M" + (20 + i * paso).toFixed(1) + " 112V" + (i % 5 ? 66 : 48);
      return camino("M-400 112H780V240H-400Z", c[1]) + trazo("M-400 112H780", 7) + (d ? trazo(d, n > 30 ? 2.5 : n > 12 ? 4 : 7) : "") +
        (T ? "<text x='190' y='147' text-anchor='middle' class='f-letra'>" + (n > 60 ? "más de 60" : n) + (n === 1 ? " sismo" : " sismos") + " en 10\u202f000 años</text>" : "");
    },
    probabilidad: function (c, p) {
      var s = "", i, llenos = p == null ? 7 : Math.round(p * 100);
      for (i = 0; i < 100; i++) s += "<circle cx='" + (28 + (i % 20) * 17) + "' cy='" + (40 + Math.floor(i / 20) * 24) + "' r='6.4' fill='" + (i < llenos ? TINTA : c[0]) + "'/>";
      return s;
    },
    magnitud: function (c, M) {
      var r = acotar(((M || 7) - 4.6) * 40, 16, 160);
      return "<path d='M" + (190 - r) + " 170A" + r + " " + r + " 0 0 1 " + (190 + r) + " 170Z' fill='" + c[0] + "'/><path d='M" + (190 - r * 0.62) + " 170A" + r * 0.62 + " " + r * 0.62 + " 0 0 1 " + (190 + r * 0.62) + " 170Z' fill='" + c[1] + "'/>" +
        trazo("M-400 132H" + (190 - r * 0.62) + "L" + (190 - r * 0.32) + " " + (132 - r * 0.4) + " " + (190 - r * 0.08) + " " + Math.min(164, 132 + r * 0.2) + " " + (190 + r * 0.16) + " " + (132 - r * 0.72) + " " + (190 + r * 0.38) + " " + Math.min(160, 132 + r * 0.16) + " " + (190 + r * 0.62) + " 132H780");
    },
    plano: function (c, L, W) {
      var k = Math.min(250 / (L || 60), 96 / (W || 15), 5), l = Math.max(24, (L || 60) * k), w = Math.max(9, (W || 15) * k), x = 190 - l / 2 - w * 0.25, y = 86 - w / 2;
      return "<path d='M" + x + " " + y + "h" + l + "l" + w * 0.5 + " " + w + "h" + -l + "Z' fill='" + c[1] + "' stroke='" + TINTA + "' stroke-width='6' stroke-linejoin='round'/>" +
        trazo("M" + x + " " + (y - 18) + "h" + l + "M" + x + " " + (y - 25) + "v14M" + (x + l) + " " + (y - 25) + "v14", 4);
    }
  };

  // ---------------------------------------------------------------------------
  // Fichas
  // ---------------------------------------------------------------------------
  // campos[0] es la pregunta principal. «en» es el campo de la sección completa donde queda el valor.
  var F = {
    ruptura: {
      nombre: "Una ruptura", da: "Te da la magnitud", tono: ["#ff9f6b", "#ffd0b3", "#ffb68c"], panel: "magnitud", ademas: "el ancho, el área y los desplazamientos de la ruptura", clase: "terreno",
      campos: [{ id: "L", pregunta: "¿Cuánto mide la ruptura en superficie?", u: "km", en: "m-SRL", ini: 60, min: 1, max: 400, falta: "el largo de la ruptura" }],
      otros: ["m-RLD", "m-RW", "m-RA", "m-MD", "m-AD"],
      chips: Object.assign({ en: "m-tipo" }, MECANISMO),
      calc: function (v, t) {
        var r = P.magnitudWC94("SRL", t, v.L, C.num("m-SRL-s"));
        if (!r) return null;
        return { titulo: "Magnitud", valor: un(r.M, 1), nota: rango(r.M - r.sigma, r.M + r.sigma),
          aviso: r.avisos.join(" ") };
      }
    },
    trinchera: {
      nombre: "Un desplazamiento", da: "Te da la magnitud", tono: ["#ffd84d", "#fff0ad", "#f5b700"], panel: "trinchera", ademas: "la posición de la trinchera y el rango de magnitudes",
      campos: [{ id: "d", pregunta: "¿Cuánto se movió la falla en ese punto?", u: "m", en: "k-d", ini: 1.2, min: 0.1, max: 10, falta: "el desplazamiento" }],
      chips: Object.assign({ en: "k-tipo" }, MECANISMO), lento: true,
      calc: function (v, t) {
        var b = C.num("k-b"), a = C.num("k-mmin"), z = C.num("k-mmax"), x = C.num("k-xl"), s = C.num("k-d-s"), m = $("k-modelo").value;
        if (s < 0 || !(b > 0) || !isFinite(a) || !isFinite(z) || x < 0 || x > 0.5) return null;
        var c = P.evaluarTrinchera(v.d, { tipo: t, modelo: m === "auto" ? null : m, xL: isFinite(x) ? x : null, sigmaD: s > 0 ? s : 0,
          Mmin: a, Mmax: z, bGR: b, ruptura: $("k-rup").value === "si", extrapolar: $("k-extrapolar").checked, apriori: $("k-apriori").value });
        if (!c || !c.resultado) return null;
        return { titulo: "Magnitud", valor: un(c.resultado.mediana, 1), nota: rango(c.resultado.p16, c.resultado.p84) + " Es amplio porque un solo punto no muestra toda la ruptura.",
          aviso: (t === "R" ? "En fallas inversas usa solo la parte vertical del movimiento. " : "") + (c.fuera && $("k-extrapolar").checked ? "Se permitió extrapolar. Revisa el rango en Más detalle." : "") };
      },
      dibujo: function (c, v, t) { return DIBUJOS.trinchera(c, v.d, t); }
    },
    escarpe: {
      nombre: "Un escarpe", da: "Te da el desplazamiento", tono: ["#8fdc9a", "#c8f0cd", "#4fb863"], panel: "campo", ademas: "medirlo con un perfil topográfico",
      campos: [{ id: "h", pregunta: "¿Qué altura tiene el escarpe?", u: "m", en: "s-alt", ini: 3, min: 0.3, max: 30, falta: "la altura" },
        { id: "buz", pregunta: "Buzamiento de la falla", u: "°", en: "s-buz", ini: 60, min: 10, max: 90, lineal: 1, supuesto: true }],
      otros: ["s-perfil"],
      calc: function (v) {
        var r = P.netoDesdeSeparacion(v.h, v.buz, 0);
        return r && { titulo: "La falla se movió", valor: corto(r.neto), u: "m", crudo: r.neto, nota: "Si el terreno a ambos lados es casi plano y el movimiento sigue el buzamiento." };
      },
      dibujo: function (c, v) { return DIBUJOS.escarpe(c, v.h, v.buz); },
      sigue: { a: "marcador", texto: "¿A qué ritmo se mueve?", pasa: "D" }
    },
    marcador: {
      nombre: "Un rasgo desplazado", da: "Te da la tasa", tono: ["#63d8c8", "#bdf1ea", "#1fa896"], panel: "tasa", ademas: "el error de cada dato",
      campos: [{ id: "D", pregunta: "¿Cuánto se desplazó el rasgo?", u: "m", en: "t-D-1", ini: 12, min: 0.5, max: 500, falta: "el desplazamiento" },
        { id: "E", pregunta: "Edad, en miles de años", u: "ka", en: "t-E-1", ini: 8, min: 0.2, max: 500, falta: "la edad" }],
      calc: function (v) {
        var r = v.D / v.E;
        return { titulo: "La falla se mueve", valor: corto(r), u: "mm al año", crudo: r, nota: "Un canal, una terraza o una morrena sirven, si sabes su edad." };
      },
      dibujo: function (c, v) { return DIBUJOS.marcador(c, v.D); },
      sigue: { a: "recurrencia", texto: "¿Cada cuánto rompe?", pasa: "v" }
    },
    recurrencia: {
      nombre: "Una tasa", da: "Te da cada cuánto rompe", tono: ["#7cc8ff", "#bfe4ff", "#3d9ee8"], panel: "recurrencia", ademas: "el balance de momento y los sismos datados",
      campos: [{ id: "v", pregunta: "¿A qué ritmo se mueve la falla?", u: "mm/año", en: "r-T-1", ini: 1, min: 0.05, max: 40, falta: "la tasa" },
        { id: "D", pregunta: "Movimiento en cada sismo", u: "m", en: "r-D-1", ini: 2, min: 0.1, max: 10, falta: "el movimiento en cada sismo" }],
      otros: ["e-edades", "e-curva", "b-M"],
      calc: function (v) {
        var T = v.D * 1000 / v.v;
        return { titulo: "Rompe cada", valor: corto(T), u: "años", crudo: T, nota: "En promedio, si todo el movimiento ocurre en sismos de ese tamaño." };
      },
      dibujo: function (c, v, t, r) { return DIBUJOS.recurrencia(c, r.crudo); },
      sigue: { a: "probabilidad", texto: "¿Y el próximo sismo?", pasa: "mu" }
    },
    probabilidad: {
      nombre: "El último sismo", da: "Te da la probabilidad", tono: ["#c9a7ff", "#ebdfff", "#9b6bf0"], panel: "probabilidad", ademas: "el error de cada dato y la comparación con Poisson",
      campos: [{ id: "mu", pregunta: "¿Cada cuánto se repite?", u: "años", en: "p-mu", ini: 1000, min: 50, max: 20000, falta: "cada cuánto se repite" },
        { id: "te", pregunta: "Años desde el último", u: "años", en: "p-te", ini: 600, min: 1, max: 20000, falta: "los años desde el último" }],
      leer: function (c) { return c.id === "te" && $("p-modo").value !== "te" ? NaN : C.num(c.en); },
      calc: function (v) {
        var a = C.num("p-alfa"), dt = C.num("p-dt"); if (!(a > 0 && a <= 2 && dt > 0)) return null;
        var b = P.probabilidadBPT(v.mu, a, v.te, dt), q = P.probabilidadPoisson(v.mu, dt);
        if (b === null || !isFinite(b)) return null;
        return { titulo: "En los próximos " + corto(dt) + " años", valor: porciento(b), u: "%", crudo: b,
          nota: "Sin contar cuándo fue el último sería " + porciento(q) + "\u00a0%. Es una probabilidad, no una predicción." };
      },
      dibujo: function (c, v, t, r) { return DIBUJOS.probabilidad(c, r.crudo); }
    },
    magnitud: {
      nombre: "Una magnitud", da: "Te da el tamaño de la ruptura", tono: ["#ff9ec4", "#ffd1e3", "#f0609a"], panel: "inversa", ademas: "cada relación publicada, con su rango",
      campos: [{ id: "M", pregunta: "¿Qué magnitud tuvo?", u: "", en: "i-M", ini: 7, min: 5.5, max: 8, lineal: 0.1, falta: "la magnitud" }],
      chips: Object.assign({ en: "i-tipo" }, MECANISMO),
      calc: function (v, t) {
        var l = P.parametrosDesdeM(v.M, t), uno = function (p) { return l.filter(function (r) { return r.param === p && !r.noSig; })[0]; };
        var s = uno("SRL"), w = uno("RW"), d = uno("AD");
        if (!s) return null;
        return { titulo: "Ruptura en superficie", valor: corto(s.valor), u: "km", nota: "Rango probable: " + corto(s.menos1s) + " a " + corto(s.mas1s) + "\u00a0km." +
          (w && d ? " De ancho, unos " + Math.round(w.valor) + "\u00a0km. Movimiento promedio, " + corto(d.valor) + "\u00a0m." : ""),
          aviso: s.fuera ? "Esta magnitud sale del rango de sismos con que se hizo la relación." : "" };
      },
      dibujo: function (c, v) { return DIBUJOS.magnitud(c, v.M); }
    },
    plano: {
      nombre: "Un plano de falla", da: "Te da la magnitud", tono: ["#ff8f87", "#ffcdc9", "#ee5f55"], panel: "momento", ademas: "la rigidez, el error y la conversión entre Mw y M0",
      campos: [{ id: "L", pregunta: "¿Cuánto mide de largo?", u: "km", en: "o-L", ini: 60, min: 1, max: 500, falta: "el largo" },
        { id: "W", pregunta: "Ancho", u: "km", en: "o-W", ini: 15, min: 1, max: 150, falta: "el ancho" },
        { id: "D", pregunta: "Movimiento promedio", u: "m", en: "o-D", ini: 2, min: 0.05, max: 20, falta: "el movimiento promedio" }],
      calc: function (v) {
        var mu = C.num("o-mu"), r = P.momentoConIncertidumbre({ L: v.L, W: v.W, D: v.D, mu: mu * 1e9 });
        return r && { titulo: "Magnitud", valor: un(r.mw, 1), nota: "Sale del momento sísmico: área por movimiento por rigidez de la roca (" + corto(mu) + "\u00a0GPa)." };
      },
      dibujo: function (c, v) { return DIBUJOS.plano(c, v.L, v.W); }
    }
  };

  // Terreno de la primera ficha: la ruptura se arrastra.
  var TERRENO = "<svg class='f-cerros' viewBox='0 0 640 420' preserveAspectRatio='xMidYMax slice' aria-hidden='true'>" +
    "<circle cx='500' cy='58' r='32' fill='#fff3b0'/>" +
    "<path d='M0 215 70 165 120 192 215 108 270 150 340 82 372 108 408 72 470 145 520 122 590 178 640 150V420H0Z' fill='#6fbcd6'/>" +
    "<path d='M215 108 194 127 209 131 221 122 235 132 246 132ZM340 82 316 103 332 107 344 97 354 106 370 107ZM408 72 382 98 398 101 411 89 424 104 436 100Z' fill='#fff'/>" +
    "<path d='M0 262 65 220 145 250 215 205 305 253 390 210 465 250 545 213 640 252V420H0Z' fill='#2f8fa3'/>" +
    "<path d='M0 292C100 262 165 300 260 282S440 266 520 285 600 288 640 278V420H0Z' fill='#8ccf4d'/>" +
    "<path d='M78 282v-15h-8l11-17 11 17h-8v15ZM104 286v-11h-6l8-13 8 13h-6v11ZM560 281v-15h-8l11-17 11 17h-8v15ZM590 284v-11h-6l8-13 8 13h-6v11Z' fill='#1d6b3a'/>" +
    "<path d='M436 276v-12l11-9 11 9v12Z' fill='#fff'/><path d='M432 266l15-13 15 13Z' fill='#ff5a1f'/></svg>";
  var GRIETA = "<svg viewBox='0 0 1184 60' preserveAspectRatio='xMinYMid slice' aria-hidden='true'><path d='M0 24 38 16 74 30 122 14 168 28 214 18 262 32 318 14 360 26 408 16 452 32 506 18 548 28 600 14 642 30 690 18 738 30 792 14 836 28 884 18 930 32 984 16 1030 28 1078 18 1130 30 1184 22V42L1130 46 1078 34 1030 46 984 34 930 50 884 36 836 46 792 32 738 48 690 36 642 48 600 32 548 46 506 36 452 50 408 34 360 44 318 32 262 50 214 36 168 46 122 32 74 48 38 34 0 40Z' fill='" + TINTA + "'/></svg>";

  // ---------------------------------------------------------------------------
  // Inicio
  // ---------------------------------------------------------------------------
  var ORDEN = ["ruptura", "trinchera", "escarpe", "marcador", "recurrencia", "probabilidad", "magnitud", "plano"];
  $("fichas").innerHTML = ORDEN.map(function (k) {
    var x = F[k], c = [x.tono[1], x.tono[2]], d = DIBUJOS[k];
    var arte = k === "trinchera" ? d(c, 1.2, "N") : k === "escarpe" ? d(c, 3, 60) : d(c);
    return "<button type='button' class='ficha' data-ficha='" + k + "' style='--tono:" + x.tono[0] + "'><span class='ficha-nombre'>" + x.nombre + "</span><span class='ficha-da' data-da>" + x.da + "</span>" +
      lienzo(arte).replace("meet", "slice") + "</button>";
  }).join("");
  // Qué hay escrito de cada ficha. Solo cuenta lo que puso la persona: los números de ejemplo no.
  // No convertir un modelo del modo completo a otro al abrir o recorrer las fichas.
  function soloDetalle(k) {
    var x = F[k], t = tipoDe(x);
    if (x.chips && !x.chips.ops.some(function (o) { return o[0] === t; })) return "El mecanismo elegido se consulta en el modo completo.";
    if (k === "probabilidad" && ($("p-modo").value === "ap" || C.vinculada() || ["p-mu-s", "p-te-s", "p-alfa-s"].some(C.dado)))
      return "Consulta las edades AP, el vínculo y las incertidumbres en el modo completo.";
    if (x.campos.some(function (c) { return C.dado(c.en) && !valido(c, C.num(c.en)); })) return "Hay datos fuera de rango en el modo completo.";
    if (k === "ruptura" && !$("m-usar-WC94").checked) return "La ficha usa Wells y Coppersmith y esa relación está desactivada.";
    if (k === "escarpe" && (C.num("s-buz-s") < 0 || !(C.num("s-buz") > 0 && C.num("s-buz") <= 90))) return "Revisa el buzamiento en el modo completo.";
    if (k === "escarpe" && C.dado("s-perfil")) return "El perfil del escarpe se analiza en el modo completo.";
    if (k === "marcador" && $("t-medida").value === "vertical") return "La separación vertical requiere el buzamiento.";
    if (k === "marcador" || k === "recurrencia") {
      var ps = k === "marcador" ? ["t-D", "t-E"] : ["r-T", "r-D"];
      if (ps.some(function (p) { return $(p + "-tipo").value === "uniforme" || C.num(p + "-2") !== 0 && C.dado(p + "-2"); }))
        return "El cálculo con distribuciones se hace en el modo completo.";
    }
    if (k === "plano" && ["o-L-s", "o-W-s", "o-D-s", "o-mu-s"].some(function (id) { return C.num(id) < 0; }))
      return "Revisa las incertidumbres del plano.";
    return "";
  }
  function valido(c, n) { return isFinite(n) && (n > 0 || c.id === "te" && n === 0); }
  function leer(k) {
    var x = F[k], v = {}, dado = {};
    x.campos.forEach(function (c) {
      var n = x.leer ? x.leer(c) : C.num(c.en);
      dado[c.id] = C.dado(c.en) && valido(c, n);
      v[c.id] = dado[c.id] || (c.supuesto && n > 0) ? n : NaN;
    });
    return { v: v, dado: dado };
  }
  function tipoDe(x) { return x.chips ? $(x.chips.en).value : null; }
  function faltan(x, dado) { return x.campos.filter(function (c) { return !c.supuesto && !dado[c.id]; }); }
  function estado(k) {
    var x = F[k], l = leer(k), f = faltan(x, l.dado), alguno = x.campos.some(function (c) { return l.dado[c.id] && !c.supuesto; });
    var otros = (x.otros || []).some(C.dado), completa = !f.length, r = null;
    if (soloDetalle(k)) otros = otros || x.campos.some(function (c) { return C.dado(c.en); });
    else if (completa) { try { r = x.calc(l.v, tipoDe(x)); } catch (e) { r = null; } }
    return { hay: completa || otros, otros: otros, parcial: alguno && !completa && !otros, faltan: f.map(function (c) { return c.falta; }), res: r };
  }
  function unir(l) { return l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l.join(""); }
  function marcarInicio() {
    ORDEN.forEach(function (k) {
      var x = F[k], b = $("fichas").querySelector("[data-ficha=" + k + "]"), e = estado(k), t = b.querySelector("[data-da]");
      b.classList.toggle("lista", e.hay); b.classList.toggle("parcial", e.parcial);
      t.textContent = e.hay ? (e.res ? e.res.titulo + " " + e.res.valor.replace("< ", "menos de ") + (e.res.u ? (e.res.u === "%" ? "\u00a0" : " ") + e.res.u : "") : "Con datos en el modo completo") :
        e.parcial ? "Falta " + unir(e.faltan) : x.da;
    });
  }
  document.addEventListener("vista", function (ev) { if (ev.detail === "inicio") marcarInicio(); });

  // Cada sección del modo completo abre con el nombre y el color de su ficha.
  ORDEN.forEach(function (k) {
    var x = F[k], p = $(x.panel), b = document.createElement("div");
    b.className = "banda"; b.style.setProperty("--tono", x.tono[0]);
    b.innerHTML = "<div><p class='banda-nombre'>" + x.nombre + "</p><p>" + x.da + ". Aquí también: " + x.ademas + ".</p></div><button type='button' class='boton' data-menos='" + k + "'>Menos detalle</button>";
    p.insertBefore(b, p.firstChild);
    b.querySelector("button").addEventListener("click", function () { abrir(k); });
  });
  $("fichas").addEventListener("click", function (ev) { var b = ev.target.closest("[data-ficha]"); if (b) abrir(b.dataset.ficha); });

  // ---------------------------------------------------------------------------
  // Una ficha abierta
  // ---------------------------------------------------------------------------
  var actual = null, valores = {}, dado = {}, tipo = null, res = null, derivado = {}, otro = null;
  function posDe(c, v) { return Math.round(1000 * acotar(c.lineal ? (v - c.min) / (c.max - c.min) : Math.log(v / c.min) / Math.log(c.max / c.min), 0, 1)); }
  function valorDe(c, p) {
    if (c.lineal) return +(Math.round((c.min + (c.max - c.min) * p / 1000) / c.lineal) * c.lineal).toFixed(2);
    return redondear(c.min * Math.pow(c.max / c.min, p / 1000));
  }
  // El campo mide lo que mide su texto, para que la unidad quede pegada.
  var regla = document.createElement("canvas").getContext("2d");
  function ancho(e) {
    var c = getComputedStyle(e);
    regla.font = c.fontWeight + " " + c.fontSize + " " + c.fontFamily;
    e.style.width = Math.ceil(regla.measureText(String(e.value || "0")).width + parseFloat(c.fontSize) * 0.08) + "px";
  }
  function anchos() { document.querySelectorAll("#vista-ficha input[type=number]").forEach(ancho); }
  window.addEventListener("resize", anchos);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(anchos);

  function abrir(k, desdeHistoria, traidos) {
    var x = F[k]; if (!x) return false;
    actual = k; valores = {};
    var motivo = soloDetalle(k);
    if (motivo) traidos = null;
    var l = leer(k); dado = l.dado; otro = null;
    x.campos.forEach(function (c) {
      var v = l.v[c.id];
      // Un valor que viene de la ficha anterior no pisa uno que la persona haya escrito.
      if (traidos && traidos[c.id] > 0 && (!dado[c.id] || v === derivado[c.en])) { v = derivado[c.en] = traidos[c.id]; dado[c.id] = true; }
      else if (traidos && traidos[c.id] > 0 && traidos[c.id] !== v) otro = { c: c, v: traidos[c.id] };
      valores[c.id] = valido(c, v) ? v : c.ini;
    });
    tipo = tipoDe(x);
    var p = x.campos[0], terreno = x.clase === "terreno";
    var deslizador = function (c) {
      return "<input type='range' min='0' max='1000' data-c='" + c.id + "' aria-label='" + c.pregunta + "'>";
    };
    var numero = function (c) {
      return "<span class='f-num'><input type='number' inputmode='decimal' step='any' min='0' data-n='" + c.id + "' aria-label='" + c.pregunta + (c.u ? ", en " + c.u : "") + "'>" + (c.u ? "<span class='f-u" + (c.u === "°" ? " grado" : "") + "'>" + c.u + "</span>" : "") + "<span class='f-ej' data-ej='" + c.id + "'>" + (c.supuesto ? "supuesto" : "ejemplo") + "</span></span>";
    };
    var v = $("vista-ficha");
    v.style.setProperty("--tono", x.tono[0]);
    var sig = ORDEN[ORDEN.indexOf(k) + 1];
    v.innerHTML = "<nav class='f-ruta' aria-label='Fichas'>" + ORDEN.map(function (o) {
      return "<button type='button' data-paso='" + o + "' style='--tono:" + F[o].tono[0] + "'" + (o === k ? " aria-current='step'" : "") + " title='" + F[o].nombre + "'></button>";
    }).join("") + "</nav>" +
      "<div class='f-caja" + (terreno ? " terreno" : "") + "'><div class='f-datos'>" + (terreno ? TERRENO : "") +
      "<h2 tabindex='-1'>" + p.pregunta + "</h2>" +
      "<div class='f-principal'>" + numero(p) + (terreno ? "" : deslizador(p)) + "</div>" +
      (x.chips ? "<div class='f-chips' role='group' aria-label='" + x.chips.nombre + "'>" + x.chips.ops.map(function (o) { return "<button type='button' data-tipo='" + o[0] + "'>" + o[1] + "</button>"; }).join("") + "</div>" : "") +
      x.campos.slice(1).map(function (c) { return "<div class='f-otro'><div><span class='f-et'>" + c.pregunta + "</span>" + numero(c) + "</div>" + deslizador(c) + "</div>"; }).join("") +
      (terreno ? "<div class='f-suelo'><div class='f-grieta'>" + GRIETA + "</div>" + deslizador(p) + "</div>" : "<div class='f-dibujo'></div>") +
      "</div><div class='f-res' aria-live='polite'></div><div class='f-mas'><p class='f-estado'><span></span> <button type='button' data-quitar hidden>Quitar</button><button type='button' data-usar hidden></button></p>" +
      "<button type='button' class='boton claro' data-sigue>" + (x.sigue ? x.sigue.texto : sig ? "Siguiente: " + F[sig].nombre.toLowerCase() : "Ver el informe") + "</button>" +
      "<button type='button' class='boton contorno' data-detalle>Más detalle</button></div></div>";
    if (motivo) {
      res = null; clearTimeout(espera);
      v.querySelectorAll(".f-principal, .f-otro, .f-suelo, .f-chips, .f-dibujo, [data-sigue]").forEach(function (e) { e.style.display = "none"; });
      var hecho = null; try { hecho = window.Informe && window.Informe.resultado(k); } catch (e) { hecho = null; }
      if (hecho) {
        v.querySelector("h2").textContent = x.nombre;
        var l = document.createElement("dl"); l.className = "f-puesto";
        hecho.medido.forEach(function (m) { ["dt", "dd"].forEach(function (e, i) { var n = document.createElement(e); n.textContent = m[i]; l.appendChild(n); }); });
        v.querySelector(".f-principal").after(l);
        v.querySelector(".f-res").innerHTML = "<p class='f-tit'>" + hecho.titulo + "</p><p class='f-valor'>" + hecho.valor + (hecho.u ? "<small> " + hecho.u + "</small>" : "") + "</p><p class='f-nota'>" +
          (hecho.rango ? "Rango: " + hecho.rango + ". " : "") + "Calculado en el modo completo con todos tus datos.</p>";
        v.querySelector(".f-estado span").textContent = "Para cambiarlos, abre Más detalle.";
      } else {
        v.querySelector(".f-res").textContent = motivo;
        v.querySelector(".f-estado span").textContent = "Abre Más detalle para revisar los datos sin cambiar los supuestos.";
      }
    }
    v.querySelectorAll("input[type=range]").forEach(function (e) {
      var c = x.campos.filter(function (q) { return q.id === e.dataset.c; })[0];
      e.addEventListener("input", function () { valores[c.id] = valorDe(c, +e.value); dado[c.id] = true; pintar(c.id, "barra"); });
      e.addEventListener("change", pasar);
    });
    v.querySelectorAll("input[type=number]").forEach(function (e) {
      var c = x.campos.filter(function (q) { return q.id === e.dataset.n; })[0];
      e.addEventListener("input", function () { valores[c.id] = parseFloat(e.value); dado[c.id] = valido(c, valores[c.id]); ancho(e); pintar(c.id, "numero"); });
      e.addEventListener("change", function () { if (valido(c, valores[c.id])) pasar(); else { C.borrar(c.en); C.guardar(); } });
      e.addEventListener("focus", function () { e.select(); });
      e.addEventListener("keydown", function (ev) { if (ev.key === "Enter") e.blur(); });
    });
    v.querySelectorAll("[data-tipo]").forEach(function (b) { b.addEventListener("click", function () { tipo = b.dataset.tipo; pintar(); C.poner(x.chips.en, tipo); C.guardar(); }); });
    v.querySelector("[data-detalle]").addEventListener("click", function () { pasar(); C.abrir(x.panel); });
    v.querySelector("[data-sigue]").addEventListener("click", function () {
      pasar();
      if (!sig) return window.Informe.abrir();
      var t = {}; if (x.sigue && res && !faltan(x, dado).length) t[x.sigue.pasa] = redondear(res.crudo);
      abrir(sig, false, t); pasar();
    });
    v.querySelector("[data-usar]").addEventListener("click", function () {
      valores[otro.c.id] = derivado[otro.c.en] = otro.v; dado[otro.c.id] = true; otro = null; pintar(); pasar();
    });
    v.querySelector("[data-quitar]").addEventListener("click", function () {
      x.campos.forEach(function (c) { C.borrar(c.en); }); C.guardar(); abrir(k, true);
    });
    v.querySelectorAll("[data-paso]").forEach(function (b) { b.addEventListener("click", function () { pasar(); abrir(b.dataset.paso); }); });
    C.vista("ficha", "ficha-" + k, desdeHistoria);
    if (!motivo) pintar();
    else v.querySelectorAll("[data-paso]").forEach(function (b) { b.setAttribute("aria-label", F[b.dataset.paso].nombre); });
    v.querySelector("h2").focus({ preventScroll: true });
    return true;
  }

  var espera;
  function pintar(id, origen) {
    var x = F[actual], v = $("vista-ficha");
    x.campos.forEach(function (c) {
      var n = v.querySelector("[data-n=" + c.id + "]"), b = v.querySelector("[data-c=" + c.id + "]"), val = valores[c.id];
      if (!(c.id === id && origen === "numero")) { n.value = val; ancho(n); }
      if (!(c.id === id && origen === "barra") && valido(c, val)) b.value = val === 0 ? 0 : posDe(c, val);
      b.style.setProperty("--p", b.value / 1000);
      b.setAttribute("aria-valuetext", val + " " + c.u);
      v.querySelector("[data-ej=" + c.id + "]").hidden = !!dado[c.id];
      if (x.clase === "terreno") v.querySelector(".f-suelo").style.setProperty("--p", b.value / 1000);
    });
    v.querySelectorAll("[data-tipo]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tipo === tipo ? "true" : "false"); });
    var f = faltan(x, dado), nada = f.length === x.campos.filter(function (c) { return !c.supuesto; }).length;
    v.querySelector(".f-estado span").textContent = !f.length ? "Ya está en tu informe." : nada ? ((x.otros || []).some(C.dado) ? "En el modo completo ya hay datos de esta sección." : "Es un ejemplo: pon tu dato y entra al informe.") : "Para el informe falta " + unir(f.map(function (c) { return c.falta; })) + ".";
    v.querySelector("[data-quitar]").hidden = nada;
    if (otro && valores[otro.c.id] === otro.v) otro = null;
    var u = v.querySelector("[data-usar]"); u.hidden = !otro;
    if (otro) u.textContent = "Usar " + otro.v + "\u00a0" + otro.c.u + ", de la ficha anterior";
    v.querySelectorAll("[data-paso]").forEach(function (b) {
      var o = b.dataset.paso, hay = o === actual ? !f.length : (id ? b.classList.contains("lista") : estado(o).hay);
      b.classList.toggle("lista", hay); b.setAttribute("aria-label", F[o].nombre + (hay ? ", con datos" : ""));
    });
    clearTimeout(espera);
    if (x.lento && origen) espera = setTimeout(resultado, 50); else resultado();
  }
  function resultado() {
    var x = F[actual], v = $("vista-ficha"), bien = !soloDetalle(actual) && x.campos.every(function (c) { return valido(c, valores[c.id]); });
    try { res = bien ? x.calc(valores, tipo) : null; } catch (e) { res = null; }
    v.querySelector(".f-res").innerHTML = res ? "<p class='f-tit'>" + res.titulo + "</p><p class='f-valor'>" + res.valor + (res.u ? "<small> " + res.u + "</small>" : "") + "</p><p class='f-nota'>" + res.nota + "</p>" + (res.aviso ? "<p class='f-aviso'>" + res.aviso + "</p>" : "")
      : "<p class='f-tit'>" + (bien ? "Con ese dato no hay relación publicada que sirva." : "Escribe un número mayor que cero.") + "</p>";
    if (!res && bien) v.querySelector(".f-estado span").textContent = "Revisa los valores y las opciones en Más detalle.";
    var s = v.querySelector("[data-sigue]"); if (s) s.disabled = !res;
    if (x.dibujo && res) v.querySelector(".f-dibujo").innerHTML = lienzo(x.dibujo([x.tono[1], x.tono[2]], valores, tipo, res));
  }
  // Lleva a la sección completa lo que escribió la persona. Los números de ejemplo se quedan aquí.
  function pasar() {
    if (soloDetalle(actual)) return;
    var x = F[actual], l = x.campos.filter(function (c) { return dado[c.id] && valido(c, valores[c.id]); });
    if (!l.length) return;
    l.forEach(function (c) {
      if (C.dado(c.en) && C.num(c.en) === valores[c.id]) return;
      var t = String(valores[c.id]);
      C.poner(c.en, t); if (!C.dado(c.en)) C.poner(c.en, valores[c.id].toFixed(1)); // igual al valor por defecto, pero confirmado
    });
    // C.poner ya notifica la edición. Visitar la ficha no debe iniciar un guardado.
  }
  window.Fichas = { abrir: abrir, existe: function (k) { return !!F[k]; }, actual: function () { return actual; }, lista: ORDEN, estado: estado, unir: unir, corto: corto, datos: function (k) { return F[k]; } };
})();

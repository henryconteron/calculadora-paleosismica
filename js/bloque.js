/*
 * Bloque diagrama de la ruptura: muestra dónde se mide cada parámetro y escribe el valor del usuario
 * en su sitio. Es un esquema sin escala; el buzamiento y el sentido cambian con el tipo de falla.
 */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var X = 330, Y = 230, H = 112;                    // largo, ancho y profundidad del bloque
  var TIPOS = {
    R:   { buz: 42, y0: 78, z: 84, d: [0, -0.74, -0.67], m: 24, nombre: "falla inversa" },
    N:   { buz: 60, y0: 88, z: 84, d: [0, 0.5, 0.87], m: 24, nombre: "falla normal" },
    SS:  { buz: 89, y0: 112, z: 84, d: [1, 0, 0], m: 34, nombre: "falla de rumbo" },
    ALL: { buz: 65, y0: 92, z: 84, d: [0.8, 0.25, 0.54], m: 28, nombre: "falla oblicua" },
    SZ:  { buz: 20, y0: 34, z: 52, d: [0, -0.94, -0.34], m: 26, nombre: "interfase de subducción" }
  };
  var CAPAS = [[0, 24, "c1"], [24, 50, "c2"], [50, 58, "guia"], [58, 86, "c3"], [86, H, "c4"]];

  function pr(x, y, z) { return [104 + x * 0.86 + y * 0.6, 106 - x * 0.27 + y * 0.3 + z]; }
  function lista(ps) { return ps.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }

  function dibujar(cont, op) {
    var t = TIPOS[op.tipo] || TIPOS.R, cot = 1 / Math.tan(t.buz * Math.PI / 180);
    var s = [t.d[0] * t.m, t.d[1] * t.m, t.d[2] * t.m], partes = [];
    // Donde el plano sale por el costado del bloque (fallas muy tendidas) se corta el dibujo.
    var zF = Math.min(H, (Y - t.y0) / cot), capas = [];
    CAPAS.forEach(function (c) {
      if (zF <= c[0] || zF >= c[1]) capas.push(c);
      else capas.push([c[0], zF, c[2]], [zF, c[1], c[2] + " sigue"]);
    });
    var yf = function (z) { return Math.min(Y, t.y0 + z * cot); };
    var tec = function (x, y, z) { return pr(x + s[0], y + s[1], z + s[2]); };       // bloque desplazado
    function pol(ps, clase) { partes.push("<polygon points='" + lista(ps) + "' class='" + clase + "'/>"); }

    // Bloque fijo: superficie y corte
    pol([pr(0, 0, 0), pr(X, 0, 0), pr(X, t.y0, 0), pr(0, t.y0, 0)], "b-sup");
    capas.forEach(function (c) { pol([pr(0, 0, c[0]), pr(0, yf(c[0]), c[0]), pr(0, yf(c[1]), c[1]), pr(0, 0, c[1])], "b-" + c[2]); });
    // Plano de falla y parte que rompe
    pol([pr(0, yf(0), 0), pr(X, yf(0), 0), pr(X, yf(zF), zF), pr(0, yf(zF), zF)], "b-plano");
    pol([pr(0, yf(0), 0), pr(X, yf(0), 0), pr(X, yf(t.z), t.z), pr(0, yf(t.z), t.z)], "b-ruptura");
    // Bloque que se mueve, translúcido para que se vea el plano
    pol([tec(0, yf(0), 0), tec(X, yf(0), 0), tec(X, Y, 0), tec(0, Y, 0)], "b-sup techo");
    pol([tec(0, Y, 0), tec(X, Y, 0), tec(X, Y, zF), tec(0, Y, zF)], "b-frente techo");
    if (zF < H) pol([pr(0, Y, zF), pr(X, Y, zF), pr(X, Y, H), pr(0, Y, H)], "b-frente");
    capas.forEach(function (c) {
      if (c[0] < zF) pol([tec(0, yf(c[0]), c[0]), tec(0, Y, c[0]), tec(0, Y, c[1]), tec(0, yf(c[1]), c[1])], "b-" + c[2] + " techo");
    });
    partes.push("<polyline points='" + lista([pr(0, yf(0), 0), pr(X, yf(0), 0)]) + "' class='b-traza'/>");
    partes.push("<polyline points='" + lista([pr(0, yf(0), 0), pr(0, yf(zF), zF)]) + "' class='b-traza'/>");

    // Cotas
    function valor(p) {
      var v = op.valores && op.valores[p];
      return v && v.v > 0 ? " <tspan class='b-v'>" + v.texto + "</tspan>" : "";
    }
    function cota(p, a, b, tx, ty, ancla) {
      var hay = valor(p);
      partes.push("<g class='cota" + (hay ? " con" : "") + "' data-p='" + p + "'>" +
        (a ? "<line x1='" + a[0].toFixed(1) + "' y1='" + a[1].toFixed(1) + "' x2='" + b[0].toFixed(1) + "' y2='" + b[1].toFixed(1) + "' marker-start='url(#b-tope)' marker-end='url(#b-tope)'/>" : "") +
        "<text x='" + tx.toFixed(1) + "' y='" + ty.toFixed(1) + "' text-anchor='" + (ancla || "middle") + "'>" + p + hay + "</text></g>");
    }
    var a = pr(0, -14, 0), b = pr(X, -14, 0);
    cota("SRL", a, b, (a[0] + b[0]) / 2 - 6, (a[1] + b[1]) / 2 - 12, "end");
    a = pr(0, yf(t.z), t.z); b = pr(X, yf(t.z), t.z);
    cota("RLD", a, b, a[0] + (b[0] - a[0]) * 0.62, a[1] + (b[1] - a[1]) * 0.62 + 19, "start");
    a = pr(X + 14, yf(0), 0); b = pr(X + 14, yf(t.z), t.z);
    cota("RW", a, b, Math.max(a[0], b[0]) + 10, (a[1] + b[1]) / 2 + 4, "start");
    a = pr(X * 0.6, yf(t.z * 0.42), t.z * 0.42);
    cota("RA", null, null, a[0], a[1] + 5);
    // Desplazamiento: del estrato guía en el bloque fijo a su par en el bloque movido
    var zg = 54; a = pr(0, yf(zg), zg); b = tec(0, yf(zg), zg);
    partes.push("<circle cx='" + a[0].toFixed(1) + "' cy='" + a[1].toFixed(1) + "' r='3.5' class='b-pin'/><circle cx='" + b[0].toFixed(1) + "' cy='" + b[1].toFixed(1) + "' r='3.5' class='b-pin'/><line x1='" + a[0].toFixed(1) + "' y1='" + a[1].toFixed(1) + "' x2='" + b[0].toFixed(1) + "' y2='" + b[1].toFixed(1) + "' class='b-desliz'/>");
    var base = pr(0, 0, H);
    partes.push("<polyline points='" + lista([a, [base[0] + 26, base[1] + 34], [base[0] + 14, base[1] + 34]]) + "' class='b-guialinea'/>");
    cota("MD", null, null, base[0] + 8, base[1] + 30, "end");
    cota("AD", null, null, base[0] + 8, base[1] + 51, "end");

    cont.innerHTML = "<svg viewBox='0 0 620 318' class='bloque' role='img' xmlns='" + NS + "'><title>Bloque diagrama de una " + t.nombre +
      " con las medidas de la ruptura</title><defs><marker id='b-tope' viewBox='0 0 8 8' refX='4' refY='4' markerWidth='7' markerHeight='7' orient='auto'><path d='M4 0V8' class='b-tope'/></marker></defs>" +
      partes.join("") + "</svg>";
    marcar(cont, op.foco);
  }
  function marcar(cont, p) {
    cont.querySelectorAll(".cota").forEach(function (g) { g.classList.toggle("foco", g.dataset.p === p); });
  }
  root.Bloque = { dibujar: dibujar, marcar: marcar };
})(this);

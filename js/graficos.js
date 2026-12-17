/*
 * Gráficos SVG sin dependencias para la calculadora paleosísmica.
 * Los colores vienen de clases CSS, así que respetan el modo claro y oscuro.
 */
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var ANCHO = 640, ALTO = 340;
  var M = { izq: 62, der: 18, arr: 16, aba: 46 };

  function el(tag, attrs, padre, texto) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (texto !== undefined) e.textContent = texto;
    if (padre) padre.appendChild(e);
    return e;
  }

  function lienzo(cont, titulo, alto) {
    cont.innerHTML = "";
    var h = alto || ALTO;
    var svg = el("svg", { viewBox: "0 0 " + ANCHO + " " + h, role: "img", class: "grafico", preserveAspectRatio: "xMidYMid meet" }, cont);
    if (titulo) el("title", {}, svg, titulo);
    return { svg: svg, x0: M.izq, x1: ANCHO - M.der, y0: h - M.aba, y1: M.arr, alto: h };
  }

  // ---- Escalas ----
  function lineal(d0, d1, r0, r1) {
    var f = function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); };
    f.dominio = [d0, d1]; f.log = false;
    return f;
  }
  function logaritmica(d0, d1, r0, r1) {
    var l0 = Math.log10(d0), l1 = Math.log10(d1);
    var f = function (v) { return r0 + (Math.log10(v) - l0) / (l1 - l0) * (r1 - r0); };
    f.dominio = [d0, d1]; f.log = true;
    return f;
  }
  function pasoBonito(rango, n) {
    var bruto = rango / n, mag = Math.pow(10, Math.floor(Math.log10(bruto))), r = bruto / mag;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  }
  function marcasLineales(d0, d1, n) {
    var p = pasoBonito(d1 - d0, n || 6), out = [];
    for (var v = Math.ceil(d0 / p) * p; v <= d1 + p * 1e-9; v += p) out.push(Math.abs(v) < p * 1e-9 ? 0 : v);
    return out;
  }
  function marcasLog(d0, d1) {
    var out = [], e0 = Math.floor(Math.log10(d0)), e1 = Math.ceil(Math.log10(d1));
    var decadas = e1 - e0;
    var mult = decadas <= 2 ? [1, 2, 5] : decadas <= 4 ? [1, 3] : [1];
    for (var e = e0; e <= e1; e++) mult.forEach(function (m) {
      var v = m * Math.pow(10, e);
      if (v >= d0 * 0.999 && v <= d1 * 1.001) out.push(v);
    });
    return out;
  }
  function fmtEje(v) {
    var a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 1e5 || a < 1e-3) return v.toExponential(0).replace("e+", "e");
    if (a >= 1) return String(+v.toFixed(2));
    return String(+v.toPrecision(2));
  }
  function extremosLog(vals, margen) {
    var v = vals.filter(function (x) { return x > 0 && isFinite(x); });
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    var m = margen || 0.15, l0 = Math.log10(lo), l1 = Math.log10(hi);
    if (l1 - l0 < 0.5) { l0 -= 0.25; l1 += 0.25; }
    return [Math.pow(10, l0 - m), Math.pow(10, l1 + m)];
  }
  function extremosLin(vals, margen) {
    var v = vals.filter(isFinite);
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
    if (hi === lo) { lo -= 0.5; hi += 0.5; }
    var m = (hi - lo) * (margen === undefined ? 0.08 : margen);
    return [lo - m, hi + m];
  }

  function ejes(L, ex, ey, etqX, etqY) {
    var g = el("g", { class: "ejes" }, L.svg);
    var mx = ex.log ? marcasLog(ex.dominio[0], ex.dominio[1]) : marcasLineales(ex.dominio[0], ex.dominio[1], 7);
    var my = ey.log ? marcasLog(ey.dominio[0], ey.dominio[1]) : marcasLineales(ey.dominio[0], ey.dominio[1], 6);
    mx.forEach(function (v) {
      var x = ex(v);
      el("line", { x1: x, x2: x, y1: L.y0, y2: L.y1, class: "rejilla" }, g);
      el("text", { x: x, y: L.y0 + 16, "text-anchor": "middle", class: "marca" }, g, fmtEje(v));
    });
    my.forEach(function (v) {
      var y = ey(v);
      el("line", { x1: L.x0, x2: L.x1, y1: y, y2: y, class: "rejilla" }, g);
      el("text", { x: L.x0 - 6, y: y + 4, "text-anchor": "end", class: "marca" }, g, fmtEje(v));
    });
    el("rect", { x: L.x0, y: L.y1, width: L.x1 - L.x0, height: L.y0 - L.y1, class: "marco" }, g);
    if (etqX) el("text", { x: (L.x0 + L.x1) / 2, y: L.alto - 8, "text-anchor": "middle", class: "etiqueta" }, g, etqX);
    if (etqY) el("text", { x: 14, y: (L.y0 + L.y1) / 2, "text-anchor": "middle", class: "etiqueta", transform: "rotate(-90 14 " + (L.y0 + L.y1) / 2 + ")" }, g, etqY);
  }

  function camino(pts, ex, ey) {
    return pts.map(function (p, i) { return (i ? "L" : "M") + ex(p[0]).toFixed(1) + "," + ey(p[1]).toFixed(1); }).join("");
  }
  function leyenda(L, items) {
    var g = el("g", { class: "leyenda" }, L.svg), x = L.x0 + 8, y = L.y1 + 14;
    items.forEach(function (it, i) {
      var yy = y + i * 16;
      el("line", { x1: x, x2: x + 18, y1: yy - 4, y2: yy - 4, class: it.clase }, g);
      el("text", { x: x + 24, y: yy, class: "marca" }, g, it.texto);
    });
  }

  // ---------------------------------------------------------------------------
  // Diagrama de bosque: cada estimación de M con ±1σ (grueso) y ±2σ (fino).
  // filas: [{ etiqueta, M, sigma, clase }]
  function bosque(cont, filas) {
    if (!filas.length) { cont.innerHTML = ""; return; }
    var h = Math.max(150, 46 + 26 * filas.length + 30);
    var L = lienzo(cont, "Estimaciones de magnitud con ±1σ y ±2σ", h);
    L.x0 = 220;
    var vals = [];
    filas.forEach(function (f) { vals.push(f.M); if (f.sigma) { vals.push(f.M - 2 * f.sigma, f.M + 2 * f.sigma); } });
    var d = extremosLin(vals, 0.05);
    var ex = lineal(d[0], d[1], L.x0, L.x1);
    var ey = function (i) { return L.y1 + 18 + i * 26; };
    ey.log = false; ey.dominio = [0, 1];
    var g = el("g", { class: "ejes" }, L.svg);
    marcasLineales(d[0], d[1], 7).forEach(function (v) {
      el("line", { x1: ex(v), x2: ex(v), y1: L.y1, y2: L.y0, class: "rejilla" }, g);
      el("text", { x: ex(v), y: L.y0 + 16, "text-anchor": "middle", class: "marca" }, g, fmtEje(v));
    });
    el("rect", { x: L.x0, y: L.y1, width: L.x1 - L.x0, height: L.y0 - L.y1, class: "marco" }, g);
    el("text", { x: (L.x0 + L.x1) / 2, y: L.alto - 8, "text-anchor": "middle", class: "etiqueta" }, g, "Magnitud (Mw)");
    filas.forEach(function (f, i) {
      var y = ey(i), gg = el("g", { class: "serie " + (f.clase || "s0") }, L.svg);
      el("text", { x: L.x0 - 8, y: y + 4, "text-anchor": "end", class: "marca" }, gg, f.etiqueta);
      if (f.sigma) {
        el("line", { x1: ex(f.M - 2 * f.sigma), x2: ex(f.M + 2 * f.sigma), y1: y, y2: y, class: "bigote" }, gg);
        el("line", { x1: ex(f.M - f.sigma), x2: ex(f.M + f.sigma), y1: y, y2: y, class: "barra" }, gg);
      }
      el("circle", { cx: ex(f.M), cy: y, r: 5, class: f.sinSigma ? "punto hueco" : "punto" }, gg);
    });
  }

  // ---------------------------------------------------------------------------
  // Regresión: curvas M(X) en escala log-X con banda ±1σ y el punto del usuario.
  // curvas: [{ etiqueta, puntos: [[x, M]], sigma, clase, rango: [xmin, xmax] }]
  // punto: { x, sx, M } (opcional)
  function regresion(cont, curvas, punto, etqX) {
    if (!curvas.length) { cont.innerHTML = ""; return; }
    var L = lienzo(cont, "Relaciones de escalamiento");
    var xs = [], ys = [];
    curvas.forEach(function (c) { c.puntos.forEach(function (p) { xs.push(p[0]); ys.push(p[1] - (c.sigma || 0), p[1] + (c.sigma || 0)); }); });
    if (punto) { xs.push(punto.x); if (punto.sx) xs.push(Math.max(punto.x - punto.sx, punto.x * 0.1), punto.x + punto.sx); }
    var dx = extremosLog(xs, 0.05), dy = extremosLin(ys, 0.04);
    var ex = logaritmica(dx[0], dx[1], L.x0, L.x1), ey = lineal(dy[0], dy[1], L.y0, L.y1);
    ejes(L, ex, ey, etqX, "Mw");
    var clip = "c" + Math.random().toString(36).slice(2, 8);
    var defs = el("defs", {}, L.svg);
    el("rect", { x: L.x0, y: L.y1, width: L.x1 - L.x0, height: L.y0 - L.y1 }, el("clipPath", { id: clip }, defs));
    var g = el("g", { "clip-path": "url(#" + clip + ")" }, L.svg);
    curvas.forEach(function (c) {
      var gg = el("g", { class: "serie " + c.clase }, g);
      if (c.sigma) {
        var arriba = c.puntos.map(function (p) { return [p[0], p[1] + c.sigma]; });
        var abajo = c.puntos.map(function (p) { return [p[0], p[1] - c.sigma]; }).reverse();
        el("path", { d: camino(arriba.concat(abajo), ex, ey) + "Z", class: "banda" }, gg);
      }
      // Fuera del rango de datos se dibuja punteado.
      var dentro = c.rango ? c.puntos.filter(function (p) { return p[0] >= c.rango[0] && p[0] <= c.rango[1]; }) : c.puntos;
      el("path", { d: camino(c.puntos, ex, ey), class: "linea extrapolada" }, gg);
      if (dentro.length > 1) el("path", { d: camino(dentro, ex, ey), class: "linea" }, gg);
    });
    if (punto && punto.x > 0) {
      var gp = el("g", { class: "usuario" }, g);
      el("line", { x1: ex(punto.x), x2: ex(punto.x), y1: L.y0, y2: L.y1, class: "guia" }, gp);
      if (punto.sx) {
        var lo = Math.max(punto.x - punto.sx, dx[0]);
        el("rect", { x: ex(lo), y: L.y1, width: ex(punto.x + punto.sx) - ex(lo), height: L.y0 - L.y1, class: "franja" }, gp);
      }
      (punto.estimaciones || []).forEach(function (e) {
        var ge = el("g", { class: "serie " + e.clase }, g);
        if (e.sigma) el("line", { x1: ex(punto.x), x2: ex(punto.x), y1: ey(e.M - e.sigma), y2: ey(e.M + e.sigma), class: "barra" }, ge);
        el("circle", { cx: ex(punto.x), cy: ey(e.M), r: 4.5, class: "punto" }, ge);
      });
    }
    leyenda(L, curvas.map(function (c) { return { clase: "serie-l " + c.clase, texto: c.etiqueta }; }));
  }

  // ---------------------------------------------------------------------------
  // Histograma de densidad con líneas de mediana y percentiles.
  // marcas: [{ x, texto, clase }]
  function histograma(cont, bins, marcas, etqX) {
    if (!bins.length) { cont.innerHTML = ""; return; }
    var L = lienzo(cont, "Distribución de la simulación de Monte Carlo");
    var ymax = Math.max.apply(null, bins.map(function (b) { return b.densidad; }));
    var ex = lineal(bins[0].x0, bins[bins.length - 1].x1, L.x0, L.x1);
    var ey = lineal(0, ymax * 1.12, L.y0, L.y1);
    ejes(L, ex, ey, etqX, "Densidad");
    var g = el("g", { class: "barras" }, L.svg);
    bins.forEach(function (b) {
      el("rect", { x: ex(b.x0), y: ey(b.densidad), width: Math.max(0.5, ex(b.x1) - ex(b.x0) - 0.6), height: L.y0 - ey(b.densidad) }, g);
    });
    (marcas || []).forEach(function (m) {
      if (m.x < ex.dominio[0] || m.x > ex.dominio[1]) return;
      var gm = el("g", { class: "marcador " + (m.clase || "") }, L.svg);
      el("line", { x1: ex(m.x), x2: ex(m.x), y1: L.y0, y2: L.y1 + 14 }, gm);
      if (m.texto) el("text", { x: ex(m.x), y: L.y1 + 10, "text-anchor": "middle", class: "marca" }, gm, m.texto);
    });
  }

  // ---------------------------------------------------------------------------
  // Curvas XY lineales con un área sombreada opcional.
  // series: [{ etiqueta, puntos, clase }], sombra: { puntos, clase }, guias: [{ x, texto }]
  function curvas(cont, series, opciones) {
    opciones = opciones || {};
    var L = lienzo(cont, opciones.titulo || "");
    var xs = [], ys = [0];
    series.forEach(function (s) { s.puntos.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var dx = opciones.dominioX || [Math.min.apply(null, xs), Math.max.apply(null, xs)];
    var dy = opciones.dominioY || [0, Math.max.apply(null, ys) * 1.1 || 1];
    var ex = lineal(dx[0], dx[1], L.x0, L.x1), ey = lineal(dy[0], dy[1], L.y0, L.y1);
    ejes(L, ex, ey, opciones.etqX, opciones.etqY);
    if (opciones.sombra && opciones.sombra.puntos.length > 1) {
      var s = opciones.sombra.puntos;
      var d = "M" + ex(s[0][0]).toFixed(1) + "," + ey(0).toFixed(1) +
        s.map(function (p) { return "L" + ex(p[0]).toFixed(1) + "," + ey(p[1]).toFixed(1); }).join("") +
        "L" + ex(s[s.length - 1][0]).toFixed(1) + "," + ey(0).toFixed(1) + "Z";
      el("path", { d: d, class: "sombra" }, L.svg);
    }
    series.forEach(function (s) {
      el("path", { d: camino(s.puntos, ex, ey), class: "linea " + (s.trazo || "") }, el("g", { class: "serie " + s.clase }, L.svg));
    });
    (opciones.guias || []).forEach(function (m) {
      if (m.x < dx[0] || m.x > dx[1]) return;
      var gm = el("g", { class: "marcador" }, L.svg);
      el("line", { x1: ex(m.x), x2: ex(m.x), y1: L.y0, y2: L.y1 + 14 }, gm);
      el("text", { x: ex(m.x), y: L.y1 + 10, "text-anchor": "middle", class: "marca" }, gm, m.texto);
    });
    if (series.length > 1) leyenda(L, series.map(function (s) { return { clase: "serie-l " + s.clase + " " + (s.trazo || ""), texto: s.etiqueta }; }));
  }

  root.Graficos = { bosque: bosque, regresion: regresion, histograma: histograma, curvas: curvas };
})(window);

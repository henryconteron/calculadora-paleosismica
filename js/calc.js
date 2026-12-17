/*
 * Calculadora paleosísmica: relaciones empíricas y cálculos.
 * Funciones puras, sin dependencias. Se usan en el navegador (window.Paleo)
 * y en Node (module.exports) para las pruebas.
 *
 * Todos los logaritmos son en base 10.
 * Tipos de falla: "SS" rumbo, "R" inversa, "N" normal, "ALL" todos los tipos.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Paleo = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // Referencias
  // ---------------------------------------------------------------------------
  var REFS = {
    WC94: {
      corta: "Wells y Coppersmith (1994)",
      completa:
        "Wells, D. L., y Coppersmith, K. J. (1994). New empirical relationships among magnitude, rupture length, rupture width, rupture area, and surface displacement. Bulletin of the Seismological Society of America, 84(4), 974–1002.",
      doi: "https://doi.org/10.1785/BSSA0840040974"
    },
    L10: {
      corta: "Leonard (2010)",
      completa:
        "Leonard, M. (2010). Earthquake fault scaling: Self-consistent relating of rupture length, width, average displacement, and moment release. Bulletin of the Seismological Society of America, 100(5A), 1971–1988.",
      doi: "https://doi.org/10.1785/0120090189"
    },
    HB02: {
      corta: "Hanks y Bakun (2002)",
      completa:
        "Hanks, T. C., y Bakun, W. H. (2002). A bilinear source-scaling model for M–log A observations of continental earthquakes. Bulletin of the Seismological Society of America, 92(5), 1841–1846.",
      doi: "https://doi.org/10.1785/0120010148"
    },
    HK79: {
      corta: "Hanks y Kanamori (1979); IASPEI (2013)",
      completa:
        "Hanks, T. C., y Kanamori, H. (1979). A moment magnitude scale. Journal of Geophysical Research, 84(B5), 2348–2350. Forma estándar IASPEI (2013): Mw = (2/3)(log10 M0 − 9.1), con M0 en N·m.",
      doi: "https://doi.org/10.1029/JB084iB05p02348"
    }
  };

  // ---------------------------------------------------------------------------
  // Wells y Coppersmith (1994), tablas 2A y 2B.
  // M = a + b·log(X). s = desviación estándar de la regresión.
  // rangoX = rango de los datos usados (km, km² o m). rangoM = rango de magnitud.
  // noSig = la propia fuente indica que la regresión no es significativa al 95 %.
  // ---------------------------------------------------------------------------
  var WC94_M = {
    SRL: { // longitud de ruptura superficial, km
      SS:  { a: 5.16, b: 1.12, s: 0.28, n: 43, rangoX: [1.3, 432], rangoM: [5.6, 8.1] },
      R:   { a: 5.00, b: 1.22, s: 0.28, n: 19, rangoX: [3.3, 85],  rangoM: [5.4, 7.4] },
      N:   { a: 4.86, b: 1.32, s: 0.34, n: 15, rangoX: [2.5, 41],  rangoM: [5.2, 7.3] },
      ALL: { a: 5.08, b: 1.16, s: 0.28, n: 77, rangoX: [1.3, 432], rangoM: [5.2, 8.1] }
    },
    RLD: { // longitud de ruptura en el subsuelo, km
      SS:  { a: 4.33, b: 1.49, s: 0.24, n: 93,  rangoX: [1.5, 350], rangoM: [4.8, 8.1] },
      R:   { a: 4.49, b: 1.49, s: 0.26, n: 50,  rangoX: [1.1, 80],  rangoM: [4.8, 7.6] },
      N:   { a: 4.34, b: 1.54, s: 0.31, n: 24,  rangoX: [3.8, 63],  rangoM: [5.2, 7.3] },
      ALL: { a: 4.38, b: 1.49, s: 0.26, n: 167, rangoX: [1.1, 350], rangoM: [4.8, 8.1] }
    },
    RW: { // ancho de ruptura buzamiento abajo, km
      SS:  { a: 3.80, b: 2.59, s: 0.45, n: 87,  rangoX: null, rangoM: [4.8, 8.1] },
      R:   { a: 4.37, b: 1.95, s: 0.32, n: 43,  rangoX: null, rangoM: [4.8, 7.6] },
      N:   { a: 4.04, b: 2.11, s: 0.31, n: 23,  rangoX: null, rangoM: [5.2, 7.3] },
      ALL: { a: 4.06, b: 2.25, s: 0.41, n: 153, rangoX: null, rangoM: [4.8, 8.1] }
    },
    RA: { // área de ruptura, km²
      SS:  { a: 3.98, b: 1.02, s: 0.23, n: 83,  rangoX: [3, 5184],   rangoM: [4.8, 7.9] },
      R:   { a: 4.33, b: 0.90, s: 0.25, n: 43,  rangoX: [2.2, 2400], rangoM: [4.8, 7.6] },
      N:   { a: 3.93, b: 1.02, s: 0.25, n: 22,  rangoX: [19, 900],   rangoM: [5.2, 7.3] },
      ALL: { a: 4.07, b: 0.98, s: 0.24, n: 148, rangoX: [2.2, 5184], rangoM: [4.8, 7.9] }
    },
    MD: { // desplazamiento máximo en superficie, m
      SS:  { a: 6.81, b: 0.78, s: 0.29, n: 43, rangoX: [0.01, 14.6], rangoM: [5.6, 8.1] },
      R:   { a: 6.52, b: 0.44, s: 0.52, n: 21, rangoX: [0.11, 6.5],  rangoM: [5.4, 7.4], noSig: true },
      N:   { a: 6.61, b: 0.71, s: 0.34, n: 16, rangoX: [0.06, 6.1],  rangoM: [5.2, 7.3] },
      ALL: { a: 6.69, b: 0.74, s: 0.40, n: 80, rangoX: [0.01, 14.6], rangoM: [5.2, 8.1] }
    },
    AD: { // desplazamiento promedio en superficie, m
      SS:  { a: 7.04, b: 0.89, s: 0.28, n: 29, rangoX: [0.05, 8.0], rangoM: [5.6, 8.1] },
      R:   { a: 6.64, b: 0.13, s: 0.50, n: 15, rangoX: [0.06, 1.5], rangoM: [5.8, 7.4], noSig: true },
      N:   { a: 6.78, b: 0.65, s: 0.33, n: 12, rangoX: [0.08, 2.1], rangoM: [6.0, 7.3] },
      ALL: { a: 6.93, b: 0.82, s: 0.39, n: 56, rangoX: [0.05, 8.0], rangoM: [5.6, 8.1] }
    }
  };

  // Regresiones inversas de Wells y Coppersmith (1994): log(X) = a + b·M.
  // s es la desviación estándar en unidades de log(X).
  var WC94_X = {
    SRL: {
      SS: { a: -3.55, b: 0.74, s: 0.23 }, R: { a: -2.86, b: 0.63, s: 0.20 },
      N: { a: -2.01, b: 0.50, s: 0.21 }, ALL: { a: -3.22, b: 0.69, s: 0.22 }
    },
    RLD: {
      SS: { a: -2.57, b: 0.62, s: 0.15 }, R: { a: -2.42, b: 0.58, s: 0.16 },
      N: { a: -1.88, b: 0.50, s: 0.17 }, ALL: { a: -2.44, b: 0.59, s: 0.16 }
    },
    RW: {
      SS: { a: -0.76, b: 0.27, s: 0.14 }, R: { a: -1.61, b: 0.41, s: 0.15 },
      N: { a: -1.14, b: 0.35, s: 0.12 }, ALL: { a: -1.01, b: 0.32, s: 0.15 }
    },
    RA: {
      SS: { a: -3.42, b: 0.90, s: 0.22 }, R: { a: -3.99, b: 0.98, s: 0.26 },
      N: { a: -2.87, b: 0.82, s: 0.22 }, ALL: { a: -3.49, b: 0.91, s: 0.24 }
    },
    MD: {
      SS: { a: -7.03, b: 1.03, s: 0.34 }, R: { a: -1.84, b: 0.29, s: 0.42, noSig: true },
      N: { a: -5.90, b: 0.89, s: 0.38 }, ALL: { a: -5.46, b: 0.82, s: 0.42 }
    },
    AD: {
      SS: { a: -6.32, b: 0.90, s: 0.28 }, R: { a: -0.74, b: 0.08, s: 0.38, noSig: true },
      N: { a: -4.45, b: 0.63, s: 0.33 }, ALL: { a: -4.80, b: 0.69, s: 0.36 }
    }
  };

  // Leonard (2010), tabla 6: Mw = a·log(X) + b. La tabla no da desviación estándar.
  // DS = deslizamiento según buzamiento (inversa y normal), SS = rumbo,
  // SCR = región continental estable.
  var L10 = {
    RA:  { DS: { a: 1.0, b: 4.00 }, SS: { a: 1.0, b: 3.99 }, SCR: { a: 1.0, b: 4.19 } },
    RLD: { DS: { a: 1.67, b: 4.24 }, SS: { a: 1.67, b: 4.17 }, SCR: { a: 1.67, b: 4.32 } },
    SRL: { DS: { a: 1.52, b: 4.40 }, SS: { a: 1.52, b: 4.33 }, SCR: { a: 1.67, b: 4.32 } }
  };

  var NOMBRES = {
    SRL: "Longitud de ruptura superficial",
    RLD: "Longitud de ruptura en el subsuelo",
    RW: "Ancho de ruptura",
    RA: "Área de ruptura",
    MD: "Desplazamiento máximo",
    AD: "Desplazamiento promedio"
  };
  var UNIDADES = { SRL: "km", RLD: "km", RW: "km", RA: "km²", MD: "m", AD: "m" };
  var TIPOS = { SS: "rumbo", R: "inversa", N: "normal", ALL: "todos los tipos" };

  function log10(x) { return Math.log(x) / Math.LN10; }
  function esPositivo(x) { return typeof x === "number" && isFinite(x) && x > 0; }

  // ---------------------------------------------------------------------------
  // Magnitud a partir de un parámetro de ruptura
  // ---------------------------------------------------------------------------

  // Wells y Coppersmith (1994). Devuelve null si el valor no es válido.
  function magnitudWC94(param, tipo, valor) {
    var c = WC94_M[param] && WC94_M[param][tipo];
    if (!c || !esPositivo(valor)) return null;
    var M = c.a + c.b * log10(valor);
    var avisos = [];
    if (c.noSig) avisos.push("La fuente indica que esta regresión no es significativa al 95 %.");
    if (c.rangoX && (valor < c.rangoX[0] || valor > c.rangoX[1])) {
      avisos.push("Valor fuera del rango de datos de la regresión (" + c.rangoX[0] + "–" + c.rangoX[1] + " " + UNIDADES[param] + ").");
    }
    return {
      ref: "WC94", param: param, tipo: tipo, M: M, sigma: c.s, n: c.n,
      ecuacion: "M = " + c.a.toFixed(2) + " + " + c.b.toFixed(2) + "·log(" + param + ")",
      avisos: avisos
    };
  }

  // Leonard (2010). clase: "DS", "SS" o "SCR".
  function magnitudL10(param, clase, valor) {
    var c = L10[param] && L10[param][clase];
    if (!c || !esPositivo(valor)) return null;
    var M = c.a * log10(valor) + c.b;
    var avisos = ["La tabla 6 de la fuente no reporta desviación estándar."];
    if (clase === "SS" && (param === "RLD" || param === "SRL") && (valor < 3.4 || valor > 45)) {
      avisos.push("Para rumbo, la relación con la longitud se planteó para unos 3.4–45 km; fuera de ese rango la fuente propone otro régimen de escalamiento.");
    }
    if (clase === "DS" && (param === "RLD" || param === "SRL") && valor < 5.5) {
      avisos.push("Para fallas según buzamiento, la relación con la longitud aplica a rupturas de más de unos 5.5 km.");
    }
    if (clase === "SCR" && param === "SRL") {
      avisos.push("Para SCR la fuente asume SRL ≈ RLD y prefiere las relaciones basadas en M0.");
    }
    return {
      ref: "L10", param: param, tipo: clase, M: M, sigma: null,
      ecuacion: "Mw = " + c.a.toFixed(2) + "·log(" + param + ") + " + c.b.toFixed(2),
      avisos: avisos
    };
  }

  // Hanks y Bakun (2002), modelo bilineal para sismos continentales de rumbo.
  function magnitudHB02(area) {
    if (!esPositivo(area)) return null;
    var M, ec, err;
    if (area <= 537) { M = log10(area) + 3.98; ec = "M = log(A) + 3.98"; err = 0.03; }
    else { M = (4 / 3) * log10(area) + 3.07; ec = "M = (4/3)·log(A) + 3.07"; err = 0.04; }
    return {
      ref: "HB02", param: "RA", tipo: "SS", M: M, sigma: null,
      ecuacion: ec,
      avisos: ["La fuente reporta solo el error del intercepto (±" + err.toFixed(2) + "), no la dispersión de los datos."]
    };
  }

  // Calcula todas las magnitudes aplicables.
  // entradas: { SRL, RLD, RW, RA, MD, AD } (cualquiera puede faltar)
  // tipo: SS | R | N | ALL ; scr: booleano (región continental estable)
  function magnitudes(entradas, tipo, scr) {
    var res = [];
    var params = ["SRL", "RLD", "RW", "RA", "MD", "AD"];
    var claseL10 = scr ? "SCR" : (tipo === "SS" ? "SS" : (tipo === "R" || tipo === "N" ? "DS" : null));
    params.forEach(function (p) {
      var v = entradas[p];
      if (!esPositivo(v)) return;
      var r = magnitudWC94(p, tipo, v);
      if (r) res.push(r);
      if (claseL10 && L10[p]) {
        var l = magnitudL10(p, claseL10, v);
        if (l) res.push(l);
      }
      if (p === "RA" && tipo === "SS" && !scr) {
        var h = magnitudHB02(v);
        if (h) res.push(h);
      }
    });
    return res;
  }

  // ---------------------------------------------------------------------------
  // Parámetros esperados a partir de M (regresiones inversas de WC94)
  // ---------------------------------------------------------------------------
  function parametrosDesdeM(M, tipo) {
    if (typeof M !== "number" || !isFinite(M)) return [];
    var res = [];
    Object.keys(WC94_X).forEach(function (p) {
      var c = WC94_X[p][tipo];
      if (!c) return;
      var lg = c.a + c.b * M;
      res.push({
        param: p,
        valor: Math.pow(10, lg),
        menos1s: Math.pow(10, lg - c.s),
        mas1s: Math.pow(10, lg + c.s),
        sigmaLog: c.s,
        ecuacion: "log(" + p + ") = " + c.a.toFixed(2) + " + " + c.b.toFixed(2) + "·M",
        noSig: !!c.noSig
      });
    });
    return res;
  }

  // ---------------------------------------------------------------------------
  // Momento sísmico
  // ---------------------------------------------------------------------------
  // M0 = μ·A·D (N·m). largo y ancho en km, desplazamiento en m, mu en Pa.
  function momentoSismico(largoKm, anchoKm, despM, mu) {
    if (![largoKm, anchoKm, despM, mu].every(esPositivo)) return null;
    return mu * (largoKm * 1000) * (anchoKm * 1000) * despM;
  }
  // Mw = (2/3)(log10 M0 − 9.1), M0 en N·m (forma IASPEI de Hanks y Kanamori, 1979).
  function mwDesdeM0(m0) {
    if (!esPositivo(m0)) return null;
    return (2 / 3) * (log10(m0) - 9.1);
  }
  function m0DesdeMw(mw) {
    if (typeof mw !== "number" || !isFinite(mw)) return null;
    return Math.pow(10, 1.5 * mw + 9.1);
  }

  // ---------------------------------------------------------------------------
  // Desplazamiento neto a partir de la separación vertical
  // ---------------------------------------------------------------------------
  // Para falla de deslizamiento puro según buzamiento.
  function netoDesdeVertical(sepVertical, buzamientoGrados) {
    if (!esPositivo(sepVertical) || !esPositivo(buzamientoGrados) || buzamientoGrados > 90) return null;
    var rad = buzamientoGrados * Math.PI / 180;
    return {
      neto: sepVertical / Math.sin(rad),
      horizontal: buzamientoGrados === 90 ? 0 : sepVertical / Math.tan(rad)
    };
  }

  // ---------------------------------------------------------------------------
  // Tasa de deslizamiento y recurrencia
  // ---------------------------------------------------------------------------
  // Error relativo combinado de un cociente (propagación lineal, errores independientes).
  function errorCociente(q, x, sx, y, sy) {
    var rx = esPositivo(sx) ? sx / x : 0;
    var ry = esPositivo(sy) ? sy / y : 0;
    return Math.abs(q) * Math.sqrt(rx * rx + ry * ry);
  }

  // Tasa = desplazamiento (m) / edad (ka) → mm/a (1 m/ka = 1 mm/a).
  function tasaDeslizamiento(despM, sDesp, edadKa, sEdad) {
    if (!esPositivo(despM) || !esPositivo(edadKa)) return null;
    var t = despM / edadKa;
    var st = errorCociente(t, despM, sDesp, edadKa, sEdad);
    // Rango extremo: mínimo desplazamiento / máxima edad, y al revés.
    var dMin = despM - (esPositivo(sDesp) ? sDesp : 0);
    var dMax = despM + (esPositivo(sDesp) ? sDesp : 0);
    var eMin = edadKa - (esPositivo(sEdad) ? sEdad : 0);
    var eMax = edadKa + (esPositivo(sEdad) ? sEdad : 0);
    return {
      tasa: t,
      sigma: st,
      minimo: dMin > 0 ? dMin / eMax : 0,
      maximo: eMin > 0 ? dMax / eMin : Infinity
    };
  }

  // Intervalo de recurrencia = desplazamiento por evento (m) / tasa (mm/a) → años.
  function recurrenciaPorTasa(despEventoM, sDesp, tasaMmA, sTasa) {
    if (!esPositivo(despEventoM) || !esPositivo(tasaMmA)) return null;
    var ri = (despEventoM * 1000) / tasaMmA;
    return { intervalo: ri, sigma: errorCociente(ri, despEventoM, sDesp, tasaMmA, sTasa) };
  }

  // Intervalo medio a partir de n eventos datados (edades en años antes del presente).
  function recurrenciaPorEventos(edades) {
    var e = (edades || []).filter(esPositivo).slice().sort(function (a, b) { return a - b; });
    if (e.length < 2) return null;
    var intervalos = [];
    for (var i = 1; i < e.length; i++) intervalos.push(e[i] - e[i - 1]);
    var media = (e[e.length - 1] - e[0]) / (e.length - 1);
    var sd = null;
    if (intervalos.length >= 2) {
      var suma = intervalos.reduce(function (s, x) { return s + (x - media) * (x - media); }, 0);
      sd = Math.sqrt(suma / (intervalos.length - 1));
    }
    return {
      media: media,
      desviacion: sd,
      cov: sd !== null ? sd / media : null, // coeficiente de variación (aperiodicidad)
      intervalos: intervalos,
      ultimo: e[0]
    };
  }

  return {
    REFS: REFS, WC94_M: WC94_M, WC94_X: WC94_X, L10: L10,
    NOMBRES: NOMBRES, UNIDADES: UNIDADES, TIPOS: TIPOS,
    log10: log10,
    magnitudWC94: magnitudWC94, magnitudL10: magnitudL10, magnitudHB02: magnitudHB02,
    magnitudes: magnitudes, parametrosDesdeM: parametrosDesdeM,
    momentoSismico: momentoSismico, mwDesdeM0: mwDesdeM0, m0DesdeMw: m0DesdeMw,
    netoDesdeVertical: netoDesdeVertical,
    tasaDeslizamiento: tasaDeslizamiento,
    recurrenciaPorTasa: recurrenciaPorTasa, recurrenciaPorEventos: recurrenciaPorEventos
  };
});

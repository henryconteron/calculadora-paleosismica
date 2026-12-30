/*
 * Calculadora paleosísmica: coeficientes publicados y cálculos.
 * Funciones puras, sin dependencias. Se usan en el navegador (window.Paleo)
 * y en Node (module.exports) para las pruebas.
 *
 * Convenciones
 *   log = logaritmo en base 10.
 *   Tipos de falla: "R" inversa, "N" normal, "SS" rumbo, "ALL" todos los tipos,
 *                   "SZ" interfase de subducción.
 *   Parámetros: SRL longitud de ruptura superficial (km), RLD longitud de ruptura
 *               en el subsuelo (km), RW ancho de ruptura (km), RA área (km²),
 *               MD desplazamiento máximo (m), AD desplazamiento promedio (m).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Paleo = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var LN10 = Math.LN10;
  function log10(x) { return Math.log(x) / LN10; }
  function esPositivo(x) { return typeof x === "number" && isFinite(x) && x > 0; }
  function esNumero(x) { return typeof x === "number" && isFinite(x); }

  // ===========================================================================
  // Referencias
  // ===========================================================================
  var REFS = {
    WC94: {
      corta: "Wells y Coppersmith (1994)",
      completa: "Wells, D. L., y Coppersmith, K. J. (1994). New empirical relationships among magnitude, rupture length, rupture width, rupture area, and surface displacement. Bulletin of the Seismological Society of America, 84(4), 974–1002.",
      doi: "https://doi.org/10.1785/BSSA0840040974"
    },
    L10: {
      corta: "Leonard (2010)",
      completa: "Leonard, M. (2010). Earthquake fault scaling: Self-consistent relating of rupture length, width, average displacement, and moment release. Bulletin of the Seismological Society of America, 100(5A), 1971–1988.",
      doi: "https://doi.org/10.1785/0120090189"
    },
    L12: {
      corta: "Leonard (2012)",
      completa: "Leonard, M. (2012). Erratum to Earthquake fault scaling: Self-consistent relating of rupture length, width, average displacement, and moment release. Bulletin of the Seismological Society of America, 102(6), 2797.",
      doi: "https://doi.org/10.1785/0120120249"
    },
    L14: {
      corta: "Leonard (2014)",
      completa: "Leonard, M. (2014). Self-consistent earthquake fault-scaling relations: Update and extension to stable continental strike-slip faults. Bulletin of the Seismological Society of America, 104(6), 2953–2965."
    },
    LA22: {
      corta: "Lavrentiadis et al. (2022)",
      completa: "Lavrentiadis, G., Wang, Y., Abrahamson, N. A., Bozorgnia, Y. y Goulet, C. (2022). A seismologically consistent surface rupture length model for unbounded and width-limited events. arXiv:2209.10401.",
      doi: "https://doi.org/10.48550/arXiv.2209.10401"
    },
    HB02: {
      corta: "Hanks y Bakun (2002)",
      completa: "Hanks, T. C., y Bakun, W. H. (2002). A bilinear source-scaling model for M–log A observations of continental earthquakes. Bulletin of the Seismological Society of America, 92(5), 1841–1846.",
      doi: "https://doi.org/10.1785/0120010148"
    },
    TMG17: {
      corta: "Thingbaijam et al. (2017)",
      completa: "Thingbaijam, K. K. S., Mai, P. M., y Goda, K. (2017). New empirical earthquake source-scaling laws. Bulletin of the Seismological Society of America, 107(5), 2225–2246.",
      doi: "https://doi.org/10.1785/0120170017"
    },
    HK79: {
      corta: "Hanks y Kanamori (1979)",
      completa: "Hanks, T. C., y Kanamori, H. (1979). A moment magnitude scale. Journal of Geophysical Research, 84(B5), 2348–2350.",
      doi: "https://doi.org/10.1029/JB084iB05p02348"
    },
    MER02: {
      corta: "Matthews et al. (2002)",
      completa: "Matthews, M. V., Ellsworth, W. L., y Reasenberg, P. A. (2002). A Brownian model for recurrent earthquakes. Bulletin of the Seismological Society of America, 92(6), 2233–2250.",
      doi: "https://doi.org/10.1785/0120010267"
    },
    E99: {
      corta: "Ellsworth et al. (1999)",
      completa: "Ellsworth, W. L., Matthews, M. V., Nadeau, R. M., Nishenko, S. P., Reasenberg, P. A., y Simpson, R. W. (1999). A physically-based earthquake recurrence model for estimation of long-term earthquake probabilities. U.S. Geological Survey Open-File Report 99-522.",
      doi: "https://doi.org/10.3133/ofr99522"
    },
    BR09: {
      corta: "Bronk Ramsey (2009)",
      completa: "Bronk Ramsey, C. (2009). Bayesian analysis of radiocarbon dates. Radiocarbon, 51(1), 337–360.",
      doi: "https://doi.org/10.1017/S0033822200033865"
    },
    B68: {
      corta: "Brune (1968)",
      completa: "Brune, J. N. (1968). Seismic moment, seismicity, and rate of slip along major fault zones. Journal of Geophysical Research, 73(2), 777–784.",
      doi: "https://doi.org/10.1029/JB073i002p00777"
    },
    W86: {
      corta: "Wesnousky (1986)",
      completa: "Wesnousky, S. G. (1986). Earthquakes, Quaternary faults, and seismic hazard in California. Journal of Geophysical Research: Solid Earth, 91(B12), 12587–12631.",
      doi: "https://doi.org/10.1029/JB091iB12p12587"
    },
    C95: {
      corta: "Caskey (1995)",
      completa: "Caskey, S. J. (1995). Geometric relations of dip slip to a faulted ground surface: new nomograms for estimating components of fault displacement. Journal of Structural Geology, 17, 1197–1202.",
      doi: "https://doi.org/10.1016/0191-8141(95)00023-7"
    },
    BW06: {
      corta: "Biasi y Weldon (2006)",
      completa: "Biasi, G. P., y Weldon, R. J., II (2006). Estimating surface rupture length and magnitude of paleoearthquakes from point measurements of rupture displacement. Bulletin of the Seismological Society of America, 96(5), 1612–1623.",
      doi: "https://doi.org/10.1785/0120040172"
    },
    Y03: {
      corta: "Youngs et al. (2003)",
      completa: "Youngs, R. R., Arabasz, W. J., Anderson, R. E., Ramelli, A. R., Ake, J. P., Slemmons, D. B., et al. (2003). A methodology for probabilistic fault displacement hazard analysis (PFDHA). Earthquake Spectra, 19(1), 191–219.",
      doi: "https://doi.org/10.1193/1.1542891"
    },
    M22: {
      corta: "Moss et al. (2022)",
      completa: "Moss, R. E. S., Thompson, S. C., Kuo, C.-H., Younesi, K., y Baumont, D. (2022). Reverse fault PFDHA. Informe GIRS-2022-05, B. John Garrick Institute for the Risk Sciences, University of California, Los Angeles.",
      doi: "https://doi.org/10.34948/N3F595"
    },
    F14: {
      corta: "Field et al. (2014)",
      completa: "Field, E. H., Arrowsmith, R. J., Biasi, G. P., Bird, P., Dawson, T. E., Felzer, K. R., et al. (2014). Uniform California Earthquake Rupture Forecast, version 3 (UCERF3): The time-independent model. Bulletin of the Seismological Society of America, 104(3), 1122–1180.",
      doi: "https://doi.org/10.1785/0120130164"
    },
    WC93: {
      corta: "Wells y Coppersmith (1993)",
      completa: "Wells, D. L., y Coppersmith, K. J. (1993). Likelihood of surface rupture as a function of magnitude. Seismological Research Letters, 64(1), 54."
    },
    ZF09: {
      corta: "Zechar y Frankel (2009)",
      completa: "Zechar, J. D., y Frankel, K. L. (2009). Incorporating and reporting uncertainties in fault slip rates. Journal of Geophysical Research: Solid Earth, 114.",
      doi: "https://doi.org/10.1029/2009JB006325"
    }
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
  var TIPOS = { R: "Inversa", N: "Normal", SS: "Rumbo", ALL: "Todos los tipos", SZ: "Interfase de subducción" };
  var PARAMS = ["SRL", "RLD", "RW", "RA", "MD", "AD"];

  // ===========================================================================
  // Coeficientes
  // ===========================================================================

  // Wells y Coppersmith (1994), tablas 2A y 2B. M = a + b·log(X).
  // s: desviación estándar; n: número de eventos; rangoX y rangoM: rango de datos.
  // noSig: la fuente indica que la regresión no es significativa al 95 %.
  var WC94_M = {
    SRL: {
      SS:  { a: 5.16, b: 1.12, s: 0.28, n: 43, rangoX: [1.3, 432], rangoM: [5.6, 8.1] },
      R:   { a: 5.00, b: 1.22, s: 0.28, n: 19, rangoX: [3.3, 85],  rangoM: [5.4, 7.4] },
      N:   { a: 4.86, b: 1.32, s: 0.34, n: 15, rangoX: [2.5, 41],  rangoM: [5.2, 7.3] },
      ALL: { a: 5.08, b: 1.16, s: 0.28, n: 77, rangoX: [1.3, 432], rangoM: [5.2, 8.1] }
    },
    RLD: {
      SS:  { a: 4.33, b: 1.49, s: 0.24, n: 93,  rangoX: [1.5, 350], rangoM: [4.8, 8.1] },
      R:   { a: 4.49, b: 1.49, s: 0.26, n: 50,  rangoX: [1.1, 80],  rangoM: [4.8, 7.6] },
      N:   { a: 4.34, b: 1.54, s: 0.31, n: 24,  rangoX: [3.8, 63],  rangoM: [5.2, 7.3] },
      ALL: { a: 4.38, b: 1.49, s: 0.26, n: 167, rangoX: [1.1, 350], rangoM: [4.8, 8.1] }
    },
    RW: {
      SS:  { a: 3.80, b: 2.59, s: 0.45, n: 87,  rangoX: null, rangoM: [4.8, 8.1] },
      R:   { a: 4.37, b: 1.95, s: 0.32, n: 43,  rangoX: null, rangoM: [4.8, 7.6] },
      N:   { a: 4.04, b: 2.11, s: 0.31, n: 23,  rangoX: null, rangoM: [5.2, 7.3] },
      ALL: { a: 4.06, b: 2.25, s: 0.41, n: 153, rangoX: null, rangoM: [4.8, 8.1] }
    },
    RA: {
      SS:  { a: 3.98, b: 1.02, s: 0.23, n: 83,  rangoX: [3, 5184],   rangoM: [4.8, 7.9] },
      R:   { a: 4.33, b: 0.90, s: 0.25, n: 43,  rangoX: [2.2, 2400], rangoM: [4.8, 7.6] },
      N:   { a: 3.93, b: 1.02, s: 0.25, n: 22,  rangoX: [19, 900],   rangoM: [5.2, 7.3] },
      ALL: { a: 4.07, b: 0.98, s: 0.24, n: 148, rangoX: [2.2, 5184], rangoM: [4.8, 7.9] }
    },
    MD: {
      SS:  { a: 6.81, b: 0.78, s: 0.29, n: 43, rangoX: [0.01, 14.6], rangoM: [5.6, 8.1] },
      R:   { a: 6.52, b: 0.44, s: 0.52, n: 21, rangoX: [0.11, 6.5],  rangoM: [5.4, 7.4], noSig: true },
      N:   { a: 6.61, b: 0.71, s: 0.34, n: 16, rangoX: [0.06, 6.1],  rangoM: [5.2, 7.3] },
      ALL: { a: 6.69, b: 0.74, s: 0.40, n: 80, rangoX: [0.01, 14.6], rangoM: [5.2, 8.1] }
    },
    AD: {
      SS:  { a: 7.04, b: 0.89, s: 0.28, n: 29, rangoX: [0.05, 8.0], rangoM: [5.6, 8.1] },
      R:   { a: 6.64, b: 0.13, s: 0.50, n: 15, rangoX: [0.06, 1.5], rangoM: [5.8, 7.4], noSig: true },
      N:   { a: 6.78, b: 0.65, s: 0.33, n: 12, rangoX: [0.08, 2.1], rangoM: [6.0, 7.3] },
      ALL: { a: 6.93, b: 0.82, s: 0.39, n: 56, rangoX: [0.05, 8.0], rangoM: [5.6, 8.1] }
    }
  };

  // Wells y Coppersmith (1994), regresiones inversas: log(X) = a + b·M.
  var WC94_X = {
    SRL: { SS: { a: -3.55, b: 0.74, s: 0.23 }, R: { a: -2.86, b: 0.63, s: 0.20 }, N: { a: -2.01, b: 0.50, s: 0.21 }, ALL: { a: -3.22, b: 0.69, s: 0.22 } },
    RLD: { SS: { a: -2.57, b: 0.62, s: 0.15 }, R: { a: -2.42, b: 0.58, s: 0.16 }, N: { a: -1.88, b: 0.50, s: 0.17 }, ALL: { a: -2.44, b: 0.59, s: 0.16 } },
    RW:  { SS: { a: -0.76, b: 0.27, s: 0.14 }, R: { a: -1.61, b: 0.41, s: 0.15 }, N: { a: -1.14, b: 0.35, s: 0.12 }, ALL: { a: -1.01, b: 0.32, s: 0.15 } },
    RA:  { SS: { a: -3.42, b: 0.90, s: 0.22 }, R: { a: -3.99, b: 0.98, s: 0.26 }, N: { a: -2.87, b: 0.82, s: 0.22 }, ALL: { a: -3.49, b: 0.91, s: 0.24 } },
    MD:  { SS: { a: -7.03, b: 1.03, s: 0.34 }, R: { a: -1.84, b: 0.29, s: 0.42, noSig: true }, N: { a: -5.90, b: 0.89, s: 0.38 }, ALL: { a: -5.46, b: 0.82, s: 0.42 } },
    AD:  { SS: { a: -6.32, b: 0.90, s: 0.28 }, R: { a: -0.74, b: 0.08, s: 0.38, noSig: true }, N: { a: -4.45, b: 0.63, s: 0.33 }, ALL: { a: -4.80, b: 0.69, s: 0.36 } }
  };

  // Thingbaijam, Mai y Goda (2017), tablas 1 y 2: log(X) = a + b·Mw.
  // Regresión ortogonal general (GOR): según los autores, las relaciones son
  // invariantes al intercambiar variables, así que se pueden usar en ambos sentidos.
  // L, W, A y D provienen de modelos de ruptura de falla finita (no de superficie).
  // D = deslizamiento promedio sobre el plano de falla (m).
  var TMG17 = {
    R: {
      rangoM: [5.59, 7.69],
      RLD: { a: -2.693, b: 0.614, s: 0.083, rangoX: [4.9, 108.0] },
      RW:  { a: -1.669, b: 0.435, s: 0.087, rangoX: [4.8, 45.0] },
      RA:  { a: -4.362, b: 1.049, s: 0.121, rangoX: [23.5, 4860.0] },
      AD:  { a: -3.156, b: 0.451, s: 0.149, rangoX: null }
    },
    SZ: {
      rangoM: [6.68, 9.19],
      RLD: { a: -2.412, b: 0.583, s: 0.107, rangoX: [29.2, 1420.0] },
      RW:  { a: -0.880, b: 0.366, s: 0.099, rangoX: [29.2, 260.0] },
      RA:  { a: -3.292, b: 0.949, s: 0.150, rangoX: [852.6, 318080.0] },
      AD:  { a: -4.226, b: 0.552, s: 0.171, rangoX: null }
    },
    N: {
      rangoM: [5.86, 8.39],
      RLD: { a: -1.722, b: 0.485, s: 0.128, rangoX: [9.0, 262.5] },
      RW:  { a: -0.829, b: 0.323, s: 0.128, rangoX: [6.0, 112.5] },
      RA:  { a: -2.551, b: 0.808, s: 0.181, rangoX: [54.0, 29531.3] },
      AD:  { a: -4.967, b: 0.693, s: 0.195, rangoX: null }
    },
    SS: {
      rangoM: [5.38, 8.70],
      RLD: { a: -2.943, b: 0.681, s: 0.151, rangoX: [6.0, 580.0] },
      RW:  { a: -0.543, b: 0.261, s: 0.105, rangoX: [6.5, 50.0] },
      RA:  { a: -3.486, b: 0.942, s: 0.184, rangoX: [39.0, 29000.0] },
      AD:  { a: -4.032, b: 0.558, s: 0.227, rangoX: null }
    }
  };

  // Leonard (2010), tabla 6: Mw = a·log(X) + b. Sin desviación estándar en la tabla.
  var L10 = {
    RA:  { DS: { a: 1.0, b: 4.00 }, SS: { a: 1.0, b: 3.99 }, SCR: { a: 1.0, b: 4.19 } },
    RLD: { DS: { a: 1.67, b: 4.24 }, SS: { a: 1.67, b: 4.17 }, SCR: { a: 1.67, b: 4.32 } },
    // En SRL se usa la constante del texto y de la tabla 5, no la impresa en la tabla 6. El texto (Mw = 1.67·log L + 4.24 = 1.52·log SRL + 4.66 en DS;
    // 4.17 y 4.58 en SS), la relación log SRL = 1.1·log RLD − 0.275 y la tabla 5 (log M0 = 2.27·log SRL + 9.25 y + 9.15, SRL en m)
    // dan b; la tabla 6 imprime bTabla6, 0.25 menos. En 58 rupturas reales según buzamiento de más de 5 km, el error medio
    // es de −0.02 ± 0.04 con b y de +0.24 ± 0.04 con bTabla6 (tests/verificar-leonard.js).
    SRL: { DS: { a: 1.52, b: 4.66, bTabla6: 4.40 }, SS: { a: 1.52, b: 4.58, bTabla6: 4.33 }, SCR: { a: 1.67, b: 4.32 } }
  };

  // ===========================================================================
  // Propagación de la incertidumbre de la entrada
  // ===========================================================================
  // Para M = a + k·log(X), con X ± σX (1σ), a primer orden:
  //   σ_log X = σX / (X·ln10),  σ_M,entrada = |k|·σ_log X,
  //   σ_M,total = sqrt(σ_regresión² + σ_M,entrada²).
  function sigmaEntrada(k, valor, sValor) {
    if (!esPositivo(sValor) || !esPositivo(valor)) return 0;
    return Math.abs(k) * sValor / (valor * LN10);
  }
  function combinar(sReg, sEnt) {
    if (sReg === null) return sEnt > 0 ? sEnt : null;
    return Math.sqrt(sReg * sReg + sEnt * sEnt);
  }

  function fueraDeRango(rango, v) {
    return !!rango && (v < rango[0] || v > rango[1]);
  }
  function txtRango(r, u) { return r[0] + "–" + r[1] + (u ? " " + u : ""); }

  // ===========================================================================
  // Magnitud a partir de un parámetro de ruptura
  // ===========================================================================
  // Cada función devuelve un objeto:
  //   { ref, param, tipo, M, sigmaReg, sigmaEnt, sigma, pendiente, ecuacion, avisos[] }
  // pendiente = dM/dlog(X), usada para los gráficos y la propagación.

  // sigma se conserva para clientes anteriores. Las salidas usan sigmaTotal
  // solo cuando hay dispersión del modelo y una σ de medición declarada.
  function clasificar(r, x, sx, fuera, cautela) {
    var medida = esNumero(sx) && sx >= 0;
    var modelo = r.sigmaReg !== null;
    r.sigmaTotal = modelo && medida ? r.sigma : null;
    r.incertidumbre = modelo ? (medida ? "Combinada" : "Solo regresión")
      : (medida ? "Solo entrada" : "Desconocida");
    r.sigmaVisible = modelo ? r.sigma : null;
    r.estado = r.noSig ? "No significativa" : fuera ? "Extrapolación"
      : cautela ? "Uso condicionado" : "Principal";
    r.principal = r.estado === "Principal";
    if (esPositivo(sx) && sx / x >= 0.3) {
      r.avisos.push("Error relativo ≥ 30 %. La aproximación lineal puede ser imprecisa.");
    }
    if (r.rangoX && esPositivo(sx) && !fuera &&
        (x - sx < r.rangoX[0] || x + sx > r.rangoX[1])) {
      r.avisos.push("El intervalo de entrada ±1σ rebasa el rango observado.");
    }
    return r;
  }

  function magnitudWC94(param, tipo, valor, sValor) {
    if (sValor < 0) return null;
    var c = WC94_M[param] && WC94_M[param][tipo];
    if (!c || !esPositivo(valor)) return null;
    var M = c.a + c.b * log10(valor);
    var sEnt = sigmaEntrada(c.b, valor, sValor);
    var avisos = [];
    if (c.noSig) avisos.push("La fuente indica que esta regresión no es significativa al 95 %.");
    if (fueraDeRango(c.rangoX, valor)) avisos.push("Valor fuera del rango de datos de la regresión (" + txtRango(c.rangoX, UNIDADES[param]) + ").");
    if (fueraDeRango(c.rangoM, M)) avisos.push("M fuera del rango de magnitudes de la regresión (" + txtRango(c.rangoM) + ").");
    if (!c.rangoX) avisos.push("Sin límite de X confirmado. Solo se comprueba M.");
    return clasificar({
      ref: "WC94", param: param, tipo: tipo, M: M,
      sigmaReg: c.s, sigmaEnt: sEnt, sigma: combinar(c.s, sEnt), n: c.n,
      a: c.a, pendiente: c.b, rangoX: c.rangoX, rangoM: c.rangoM, noSig: !!c.noSig,
      ecuacion: "M = " + c.a.toFixed(2) + " + " + c.b.toFixed(2) + "·log " + param,
      avisos: avisos
    }, valor, sValor, fueraDeRango(c.rangoX, valor) || fueraDeRango(c.rangoM, M));
  }

  // tipo (opcional): tipo de falla elegido, para avisar si SCR se aplica a rumbo.
  function magnitudL10(param, clase, valor, sValor, tipo) {
    if (sValor < 0) return null;
    var c = L10[param] && L10[param][clase];
    if (!c || !esPositivo(valor)) return null;
    var M = c.a * log10(valor) + c.b;
    var sEnt = sigmaEntrada(c.a, valor, sValor);
    var avisos = ["La tabla 6 de la fuente no reporta desviación estándar; σ solo refleja la entrada."];
    var rango = null;
    if (clase === "SS" && (param === "RLD" || param === "SRL")) {
      // Tabla 5 de la fuente: RLD entre 3.4 y 45 km; SRL entre 3.4 y 65 km.
      rango = param === "RLD" ? [3.4, 45] : [3.4, 65];
      if (fueraDeRango(rango, valor)) avisos.push("Para rumbo, la fuente plantea esta relación para " + txtRango(rango, "km") + "; fuera de ese rango propone otro régimen de escalamiento.");
    }
    var corta = clase === "DS" && (param === "RLD" || param === "SRL") && valor <= 5;
    if (corta) {
      avisos.push("Para fallas según buzamiento, la fuente aplica la relación con la longitud a rupturas de más de 5 km.");
    }
    if (clase === "DS" && param !== "RA" && valor > 500) {
      corta = true;
      avisos.push("Para fallas según buzamiento, la fuente aplica la relación con la longitud hasta 500 km.");
    }
    if (clase === "SCR" && param !== "RA" && valor <= 2.5) {
      corta = true;
      avisos.push("Para SCR, la fuente aplica la relación con la longitud a rupturas de más de 2.5 km.");
    }
    if (c.bTabla6) avisos.push("Se usa la constante del texto y la tabla 5 del artículo (" + c.b.toFixed(2) + "). Su tabla 6 imprime " + c.bTabla6.toFixed(2) + ", que no cuadra con sus propias ecuaciones y daría Mw = " + (c.a * log10(valor) + c.bTabla6).toFixed(2) + ".");
    if (clase === "SCR" && param === "SRL") avisos.push("Para SCR la fuente supone SRL ≈ RLD porque los sismos son someros, y no prefiere esta relación.");
    if (clase === "SCR" && tipo === "SS") avisos.push("Las relaciones SCR de Leonard (2010) salen de sismos de falla según buzamiento; Leonard (2014) señala que no hay datos de rumbo en SCR.");
    return clasificar({
      ref: "L10", param: param, tipo: clase, M: M,
      sigmaReg: null, sigmaEnt: sEnt, sigma: combinar(null, sEnt),
      a: c.b, pendiente: c.a, rangoX: rango, rangoM: null,
      ecuacion: "Mw = " + c.a.toFixed(2) + "·log " + param + " + " + c.b.toFixed(2),
      avisos: avisos
    }, valor, sValor, corta || fueraDeRango(rango, valor),
      clase === "SCR" && (tipo === "SS" || param === "SRL"));
  }

  function magnitudHB02(area, sArea) {
    if (!esPositivo(area) || sArea < 0) return null;
    var M, ec, err, k;
    if (area <= 537) { k = 1; M = log10(area) + 3.98; ec = "M = log A + 3.98"; err = 0.03; }
    else { k = 4 / 3; M = (4 / 3) * log10(area) + 3.07; ec = "M = (4/3)·log A + 3.07"; err = 0.04; }
    var sEnt = sigmaEntrada(k, area, sArea);
    var avisos = ["Solo se conoce el error del intercepto (±" + err.toFixed(2) + "). Falta la dispersión del modelo."];
    if (esPositivo(sArea) && area - sArea <= 537 && area + sArea > 537) {
      avisos.push("El intervalo ±1σ cruza 537 km². La propagación lineal usa solo la pendiente del valor central.");
    }
    return clasificar({
      ref: "HB02", param: "RA", tipo: "SS", M: M,
      sigmaReg: null, sigmaEnt: sEnt, sigma: combinar(null, sEnt),
      a: M - k * log10(area), pendiente: k, rangoX: null, rangoM: null, bilineal: true,
      ecuacion: ec,
      avisos: avisos
    }, area, sArea);
  }

  // Thingbaijam et al. (2017) invertida: Mw = (log X − a)/b; σ_M = σ/b.
  function magnitudTMG17(param, tipo, valor, sValor) {
    if (sValor < 0) return null;
    var cat = TMG17[tipo];
    var c = cat && cat[param];
    if (!c || !esPositivo(valor)) return null;
    var M = (log10(valor) - c.a) / c.b;
    var sReg = c.s / c.b;
    var k = 1 / c.b;
    var sEnt = sigmaEntrada(k, valor, sValor);
    var avisos = [];
    if (fueraDeRango(c.rangoX, valor)) avisos.push("Valor fuera del rango de datos de la regresión (" + txtRango(c.rangoX, UNIDADES[param]) + ").");
    if (fueraDeRango(cat.rangoM, M)) avisos.push("Mw fuera del rango de la regresión (" + txtRango(cat.rangoM) + ").");
    if (param === "AD") avisos.push("D de esta relación es el deslizamiento promedio sobre el plano de falla (modelos de falla finita), no el desplazamiento medido en superficie.");
    else avisos.push("Dimensiones de modelos de falla finita, comparables a la ruptura en el subsuelo.");
    return clasificar({
      ref: "TMG17", param: param, tipo: tipo, M: M,
      sigmaReg: sReg, sigmaEnt: sEnt, sigma: combinar(sReg, sEnt),
      a: -c.a / c.b, pendiente: k, rangoX: c.rangoX, rangoM: cat.rangoM,
      ecuacion: "log " + param + " = " + c.a.toFixed(3) + " + " + c.b.toFixed(3) + "·Mw (invertida)",
      avisos: avisos
    }, valor, sValor, fueraDeRango(c.rangoX, valor) || fueraDeRango(cat.rangoM, M));
  }

  // Todas las magnitudes aplicables.
  // entradas: { SRL: {v, s}, RLD: {v, s}, ... } o { SRL: número, ... }
  // opciones: { scr: bool, usar: { WC94, L10, HB02, TMG17 } } (o un booleano = scr)
  function magnitudes(entradas, tipo, opciones) {
    if (typeof opciones === "boolean") opciones = { scr: opciones };
    opciones = opciones || {};
    var usar = opciones.usar || { WC94: true, L10: true, HB02: true, TMG17: true };
    var scr = !!opciones.scr;
    var claseL10 = tipo === "SZ" ? null : scr ? "SCR" : (tipo === "SS" ? "SS" : (tipo === "R" || tipo === "N" ? "DS" : null));
    var res = [];
    PARAMS.forEach(function (p) {
      var e = entradas[p];
      var v = (e && typeof e === "object") ? e.v : e;
      var s = (e && typeof e === "object") ? e.s : NaN;
      if (!esPositivo(v)) return;
      var r;
      if (usar.WC94 && (p !== "AD" || opciones.origenAD === "superficie") && (r = magnitudWC94(p, tipo, v, s))) res.push(r);
      if (usar.L10 && claseL10 && L10[p] && (r = magnitudL10(p, claseL10, v, s, tipo))) res.push(r);
      if (usar.HB02 && p === "RA" && tipo === "SS" && !scr && (r = magnitudHB02(v, s))) res.push(r);
      if (usar.TMG17 && (p !== "AD" || opciones.origenAD === "plano") && (r = magnitudTMG17(p, tipo, v, s))) res.push(r);
    });
    return res;
  }

  // Curva M(X) de una relación, para graficar. Devuelve puntos [[x, M], ...].
  function curva(ref, param, tipo, xMin, xMax, n) {
    n = n || 60;
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var x = Math.pow(10, log10(xMin) + (log10(xMax) - log10(xMin)) * i / n);
      var r = ref === "WC94" ? magnitudWC94(param, tipo, x)
        : ref === "L10" ? magnitudL10(param, tipo, x)
        : ref === "HB02" ? magnitudHB02(x)
        : magnitudTMG17(param, tipo, x);
      if (r) pts.push([x, r.M]);
    }
    return pts;
  }

  // ===========================================================================
  // Parámetros esperados a partir de M
  // ===========================================================================
  function parametrosDesdeM(M, tipo) {
    if (!esNumero(M)) return [];
    var res = [];
    function agregar(ref, p, c, rangoM) {
      var lg = c.a + c.b * M;
      var dec = ref === "TMG17" ? 3 : 2;
      res.push({
        ref: ref, param: p,
        valor: Math.pow(10, lg),
        menos1s: Math.pow(10, lg - c.s), mas1s: Math.pow(10, lg + c.s),
        sigmaLog: c.s,
        ecuacion: "log " + p + " = " + c.a.toFixed(dec) + " + " + c.b.toFixed(dec) + "·M",
        noSig: !!c.noSig,
        fuera: rangoM ? fueraDeRango(rangoM, M) : false
      });
    }
    PARAMS.forEach(function (p) {
      var c = WC94_X[p] && WC94_X[p][tipo];
      if (c) agregar("WC94", p, c, WC94_M[p][tipo].rangoM);
      var t = TMG17[tipo] && TMG17[tipo][p];
      if (t) agregar("TMG17", p, t, TMG17[tipo].rangoM);
    });
    return res;
  }

  // ===========================================================================
  // Momento sísmico
  // ===========================================================================
  // M0 = μ·A·D (N·m); largo y ancho en km, D en m, μ en Pa.
  function momentoSismico(largoKm, anchoKm, despM, mu) {
    if (![largoKm, anchoKm, despM, mu].every(esPositivo)) return null;
    return mu * (largoKm * 1000) * (anchoKm * 1000) * despM;
  }
  // Forma estándar IASPEI de Hanks y Kanamori (1979): Mw = (2/3)(log M0 − 9.1), M0 en N·m.
  function mwDesdeM0(m0) {
    if (!esPositivo(m0)) return null;
    return (2 / 3) * (log10(m0) - 9.1);
  }
  function m0DesdeMw(mw) {
    if (!esNumero(mw)) return null;
    return Math.pow(10, 1.5 * mw + 9.1);
  }
  // Incertidumbre de Mw por propagación lineal en log: σ_logM0² = Σ (σi/(xi·ln10))².
  function momentoConIncertidumbre(e) {
    if ([e.sL, e.sW, e.sD, e.smu].some(function (s) { return s < 0; })) return null;
    var m0 = momentoSismico(e.L, e.W, e.D, e.mu);
    if (m0 === null) return null;
    var s2 = 0;
    [["L", "sL"], ["W", "sW"], ["D", "sD"], ["mu", "smu"]].forEach(function (k) {
      if (esPositivo(e[k[1]])) { var r = e[k[1]] / (e[k[0]] * LN10); s2 += r * r; }
    });
    var sLog = Math.sqrt(s2);
    return { m0: m0, mw: mwDesdeM0(m0), sigmaLogM0: sLog, sigmaMw: (2 / 3) * sLog };
  }
  // Ancho de ruptura a partir del espesor sismogénico y el buzamiento.
  function anchoDesdeProfundidad(zTope, zBase, buzGrados) {
    if (!esNumero(zTope) || zTope < 0 || !esPositivo(zBase) || zBase <= zTope || !esPositivo(buzGrados) || buzGrados > 90) return null;
    return (zBase - zTope) / Math.sin(buzGrados * Math.PI / 180);
  }

  // ===========================================================================
  // Geometría del desplazamiento
  // ===========================================================================
  // Falla de deslizamiento puro según buzamiento: neto = Sv/sen δ, horizontal = Sv/tan δ.
  function netoDesdeVertical(sepVertical, buzamientoGrados) {
    if (!esPositivo(sepVertical) || !esPositivo(buzamientoGrados) || buzamientoGrados > 90) return null;
    var rad = buzamientoGrados * Math.PI / 180;
    return {
      neto: sepVertical / Math.sin(rad),
      horizontal: buzamientoGrados === 90 ? 0 : sepVertical / Math.tan(rad)
    };
  }

  // ===========================================================================
  // Números aleatorios y estadística (Monte Carlo reproducible)
  // ===========================================================================
  function generador(semilla) { // mulberry32
    var a = (semilla >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normalEstandar(rnd) { // Box-Muller
    var u = 0;
    while (u === 0) u = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  }
  // Distribución: { tipo: "normal", media, sigma } | { tipo: "uniforme", min, max } | { tipo: "fijo", valor }
  // Las normales se truncan en > 0 (desplazamientos, edades y tasas son positivos).
  function muestreador(dist, rnd, minimoEdad) {
    if (dist.tipo === "uniforme") {
      return function () { return dist.min + (dist.max - dist.min) * rnd(); };
    }
    if (dist.tipo === "normal" && esPositivo(dist.sigma)) {
      return function () {
        for (var k = 0; k < 1000; k++) {
          var x = dist.media + dist.sigma * normalEstandar(rnd);
          if (minimoEdad === undefined ? x > 0 : x >= minimoEdad) return x;
        }
        return NaN;
      };
    }
    if (dist.tipo === "curva") {
      // Densidad tabulada (p. ej., una edad calibrada de OxCal): inversa de la CDF
      // con interpolación lineal entre puntos.
      var xs = dist.x, ps = dist.p, cdf = [0], tot = 0;
      for (var i = 1; i < xs.length; i++) { tot += 0.5 * (ps[i] + ps[i - 1]) * (xs[i] - xs[i - 1]); cdf.push(tot); }
      return function () {
        var u = rnd() * tot, lo = 0, hi = cdf.length - 1;
        while (hi - lo > 1) { var m = (lo + hi) >> 1; if (cdf[m] < u) lo = m; else hi = m; }
        var w = cdf[hi] - cdf[lo];
        // Invertir la integral de la densidad lineal, con raíz racionalizada.
        var q = w > 0 ? (u - cdf[lo]) / w : 0;
        var a = ps[lo], b = ps[hi];
        var den = a + Math.sqrt((1 - q) * a * a + q * b * b);
        var t = den ? q * (a + b) / den : 0;
        return xs[lo] + t * (xs[hi] - xs[lo]);
      };
    }
    if (dist.tipo === "muestras") {
      var vals = dist.valores;
      return function () { return vals[Math.floor(rnd() * vals.length)]; };
    }
    var v = dist.tipo === "fijo" ? dist.valor : dist.media;
    return function () { return v; };
  }
  function validarDist(d) {
    if (!d) return false;
    if (d.tipo === "uniforme") return esNumero(d.min) && esNumero(d.max) && d.max > d.min && d.min >= 0;
    if (d.tipo === "normal") return esPositivo(d.media) && (!esNumero(d.sigma) || d.sigma >= 0);
    if (d.tipo === "fijo") return esPositivo(d.valor);
    if (d.tipo === "muestras") return Array.isArray(d.valores) && d.valores.length > 0;
    if (d.tipo === "curva") {
      if (!Array.isArray(d.x) || !Array.isArray(d.p) || d.x.length < 2 || d.x.length !== d.p.length) return false;
      for (var i = 1; i < d.x.length; i++) if (!(d.x[i] > d.x[i - 1])) return false;
      return d.p.every(function (v) { return v >= 0; }) && d.p.some(function (v) { return v > 0; });
    }
    return false;
  }
  function percentil(ordenado, p) {
    var n = ordenado.length;
    if (!n) return NaN;
    var h = (n - 1) * p, i = Math.floor(h);
    return i + 1 < n ? ordenado[i] + (h - i) * (ordenado[i + 1] - ordenado[i]) : ordenado[i];
  }
  function resumen(muestras) {
    var arr = Float64Array.from(muestras.filter(function (x) { return isFinite(x); }));
    arr.sort();
    var n = arr.length, suma = 0, suma2 = 0;
    for (var i = 0; i < n; i++) { suma += arr[i]; suma2 += arr[i] * arr[i]; }
    var media = suma / n;
    return {
      n: n, media: media,
      desviacion: Math.sqrt(Math.max(0, suma2 / n - media * media)),
      mediana: percentil(arr, 0.5),
      p025: percentil(arr, 0.025), p16: percentil(arr, 0.16),
      p84: percentil(arr, 0.84), p975: percentil(arr, 0.975),
      ordenado: arr
    };
  }
  function histograma(ordenado, nClases, xMin, xMax) {
    var n = ordenado.length;
    if (!n) return [];
    xMin = esNumero(xMin) ? xMin : ordenado[0];
    xMax = esNumero(xMax) ? xMax : ordenado[n - 1];
    if (xMax <= xMin) xMax = xMin + 1;
    var ancho = (xMax - xMin) / nClases, c = new Array(nClases).fill(0);
    for (var i = 0; i < n; i++) {
      var k = Math.floor((ordenado[i] - xMin) / ancho);
      if (k >= 0 && k < nClases) c[k]++;
      else if (ordenado[i] === xMax) c[nClases - 1]++;
    }
    return c.map(function (cnt, k) { return { x0: xMin + k * ancho, x1: xMin + (k + 1) * ancho, densidad: cnt / (n * ancho) }; });
  }

  // ===========================================================================
  // Tasa de deslizamiento
  // ===========================================================================
  // Error de un cociente a primer orden (errores independientes).
  function errorCociente(q, x, sx, y, sy) {
    var rx = esPositivo(sx) ? sx / x : 0;
    var ry = esPositivo(sy) ? sy / y : 0;
    return Math.abs(q) * Math.sqrt(rx * rx + ry * ry);
  }
  // Tasa = desplazamiento (m) / edad (ka) → mm/a (1 m/ka = 1 mm/a). Primer orden.
  function tasaDeslizamiento(despM, sDesp, edadKa, sEdad) {
    if (!esPositivo(despM) || !esPositivo(edadKa)) return null;
    var t = despM / edadKa;
    var sD = esPositivo(sDesp) ? sDesp : 0, sE = esPositivo(sEdad) ? sEdad : 0;
    return {
      tasa: t,
      sigma: errorCociente(t, despM, sDesp, edadKa, sEdad),
      minimo: despM - sD > 0 ? (despM - sD) / (edadKa + sE) : 0,
      maximo: edadKa - sE > 0 ? (despM + sD) / (edadKa - sE) : Infinity
    };
  }
  // Monte Carlo: tasa = D/t, y D = Sv/sen δ si se da la distribución del buzamiento.
  // distD en m, distEdad en ka, opciones.distBuz en grados (opcional).
  function tasaMonteCarlo(distD, distEdad, opciones) {
    opciones = opciones || {};
    if (!validarDist(distD) || !validarDist(distEdad)) return null;
    var n = opciones.n || 100000;
    var rnd = generador(opciones.semilla || 12345);
    var sD = muestreador(distD, rnd), sE = muestreador(distEdad, rnd);
    var conBuz = opciones.distBuz && validarDist(opciones.distBuz);
    var sB = conBuz ? muestreador(opciones.distBuz, rnd) : null;
    var tasas = new Array(n), netos = conBuz ? new Array(n) : null;
    for (var i = 0; i < n; i++) {
      var d = sD(), e = sE();
      if (sB) {
        var b = sB();
        if (!(b > 0 && b <= 90)) { tasas[i] = NaN; netos[i] = NaN; continue; }
        d = d / Math.sin(b * Math.PI / 180);
        netos[i] = d;
      }
      tasas[i] = d / e;
    }
    var r = resumen(tasas);
    r.descartadas = n - r.n;
    if (netos) r.neto = resumen(netos);
    return r;
  }

  // ===========================================================================
  // Recurrencia
  // ===========================================================================
  // Intervalo = desplazamiento por evento (m) / tasa (mm/a) → años. Primer orden.
  function recurrenciaPorTasa(despEventoM, sDesp, tasaMmA, sTasa) {
    if (!esPositivo(despEventoM) || !esPositivo(tasaMmA)) return null;
    var ri = (despEventoM * 1000) / tasaMmA;
    return { intervalo: ri, sigma: errorCociente(ri, despEventoM, sDesp, tasaMmA, sTasa) };
  }
  function recurrenciaMonteCarlo(distD, distTasa, opciones) {
    opciones = opciones || {};
    if (!validarDist(distD) || !validarDist(distTasa)) return null;
    var n = opciones.n || 100000;
    var rnd = generador(opciones.semilla || 54321);
    var sD = muestreador(distD, rnd), sT = muestreador(distTasa, rnd);
    var m = new Array(n);
    for (var i = 0; i < n; i++) m[i] = sD() * 1000 / sT();
    return resumen(m);
  }
  // Intervalo medio a partir de n eventos datados (años antes del presente).
  // μ = (t_más antiguo − t_más reciente)/(n − 1); error estándar de la media = s/√(n−1).
  function recurrenciaPorEventos(edades, opciones) {
    opciones = opciones || {};
    var anio = opciones.anioRef ?? new Date().getFullYear();
    var e = (edades || []).slice();
    if (!Number.isInteger(anio) || e.length < 2 || !e.every(function (x) {
      return esNumero(x) && x >= 1950 - anio;
    })) return null;
    if (opciones.orden !== "lista") e.sort(function (a, b) { return a - b; });
    if (e.some(function (x, i) { return i && x <= e[i - 1]; })) return null;
    var intervalos = [];
    for (var i = 1; i < e.length; i++) intervalos.push(e[i] - e[i - 1]);
    var media = (e[e.length - 1] - e[0]) / (e.length - 1);
    var sd = null;
    if (intervalos.length >= 2) {
      var suma = intervalos.reduce(function (s, x) { return s + (x - media) * (x - media); }, 0);
      sd = Math.sqrt(suma / (intervalos.length - 1));
    }
    return {
      media: media, desviacion: sd,
      errorMedia: sd !== null ? sd / Math.sqrt(intervalos.length) : null,
      cov: sd !== null ? sd / media : null,
      intervalos: intervalos, ultimo: e[0], n: e.length
    };
  }

  // ===========================================================================
  // Probabilidad condicional de ocurrencia
  // ===========================================================================
  // erfc en forma logarítmica (aproximación de Chebyshev de Numerical Recipes,
  // error relativo < 1.2e-7), útil para colas lejanas sin desbordamiento.
  function logErfc(z) { // z >= 0
    var t = 1 / (1 + 0.5 * z);
    return Math.log(t) - z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
      t * (-0.82215223 + t * 0.17087277))))))));
  }
  function erfc(z) {
    return z >= 0 ? Math.exp(logErfc(z)) : 2 - Math.exp(logErfc(-z));
  }
  function phi(x) { return 0.5 * erfc(-x / Math.SQRT2); }     // Φ(x)
  function logPhiNeg(x) { return Math.log(0.5) + logErfc(x / Math.SQRT2); } // log Φ(−x), x ≥ 0

  // Brownian Passage Time (Matthews et al., 2002): μ = intervalo medio, α = aperiodicidad.
  //   f(t) = sqrt(μ / (2π α² t³)) · exp(−(t − μ)² / (2 μ α² t))
  //   F(t) = Φ(u1) + exp(2/α²) · Φ(−u2),
  //   u1 = (√(t/μ) − √(μ/t))/α,  u2 = (√(t/μ) + √(μ/t))/α
  function bptPdf(t, mu, alfa) {
    if (!(t > 0) || !esPositivo(mu) || !esPositivo(alfa)) return 0;
    return Math.sqrt(mu / (2 * Math.PI * alfa * alfa * t * t * t)) *
      Math.exp(-((t - mu) * (t - mu)) / (2 * mu * alfa * alfa * t));
  }
  function bptCdf(t, mu, alfa) {
    return 1 - bptSupervivencia(t, mu, alfa);
  }
  // Supervivencia S(t) = 1 − F(t) = Φ(−u1) − exp(2/α²)·Φ(−u2), sin cancelación para t grandes.
  function bptSupervivencia(t, mu, alfa) {
    if (!(t > 0)) return 1;
    var r = Math.sqrt(t / mu), q = Math.sqrt(mu / t);
    var u1 = (r - q) / alfa, u2 = (r + q) / alfa;
    var s1 = u1 >= 0 ? Math.exp(logPhiNeg(u1)) : 1 - Math.exp(logPhiNeg(-u1));
    var s2 = Math.exp(2 / (alfa * alfa) + logPhiNeg(u2));
    return Math.min(1, Math.max(0, s1 - s2));
  }
  // P(te < T ≤ te + Δt | T > te)
  function probabilidadBPT(mu, alfa, te, dt) {
    if (!esPositivo(mu) || !esPositivo(alfa) || !esNumero(te) || te < 0 || !esPositivo(dt)) return null;
    var S0 = bptSupervivencia(te, mu, alfa), S1 = bptSupervivencia(te + dt, mu, alfa);
    if (S0 < 1e-200) {
      // Cola extrema: S(t) no es representable; se usa la tasa de riesgo asintótica
      // h(t) ≈ 1/(2μα²) + 3/(2t), evaluada a la mitad de la ventana.
      var h = 1 / (2 * mu * alfa * alfa) + 3 / (2 * (te + dt / 2));
      return 1 - Math.exp(-h * dt);
    }
    return Math.min(1, Math.max(0, (S0 - S1) / S0));
  }
  // Poisson (sin memoria): P = 1 − exp(−Δt/μ).
  function probabilidadPoisson(mu, dt) {
    if (!esPositivo(mu) || !esPositivo(dt)) return null;
    return 1 - Math.exp(-dt / mu);
  }

  // ===========================================================================
  // Escarpes: separación vertical desde un perfil topográfico
  // ===========================================================================
  // Ajuste por mínimos cuadrados z = a + b·x, con el error estándar de la predicción.
  function ajusteLineal(pts) {
    var n = pts.length;
    if (n < 2) return null;
    var sx = 0, sz = 0;
    pts.forEach(function (p) { sx += p[0]; sz += p[1]; });
    var xm = sx / n, zm = sz / n, sxx = 0, sxz = 0;
    pts.forEach(function (p) { sxx += (p[0] - xm) * (p[0] - xm); sxz += (p[0] - xm) * (p[1] - zm); });
    if (!(sxx > 0)) return null;
    var b = sxz / sxx, a = zm - b * xm, sse = 0;
    pts.forEach(function (p) { var e = p[1] - a - b * p[0]; sse += e * e; });
    var s2 = n > 2 ? sse / (n - 2) : 0;
    return {
      a: a, b: b, n: n, s2: s2, xm: xm, sxx: sxx,
      z: function (x) { return a + b * x; },
      se: function (x) { return Math.sqrt(s2 * (1 / n + (x - xm) * (x - xm) / sxx)); },
      seB: Math.sqrt(s2 / sxx)
    };
  }
  // Desplazamiento neto en el plano de falla a partir de la separación vertical VS,
  // el buzamiento δ y la pendiente del terreno θ medida en la dirección de buzamiento
  // (positiva si el terreno sube hacia el bloque colgante). Geometría en un plano
  // perpendicular al rumbo (Caskey, 1995):
  //   VS = D (sen δ + cos δ · tan θ) = D sen(δ + θ) / cos θ
  //   D = VS cos θ / sen(δ + θ);  salto vertical = D sen δ;  componente horizontal = D cos δ.
  function netoDesdeSeparacion(vs, buzGrados, thetaGrados) {
    thetaGrados = esNumero(thetaGrados) ? thetaGrados : 0;
    if (!esPositivo(vs) || !esPositivo(buzGrados) || buzGrados > 90 || Math.abs(thetaGrados) >= 90) return null;
    var d = buzGrados * Math.PI / 180, t = thetaGrados * Math.PI / 180;
    var den = Math.sin(d + t);
    if (!(den > 1e-6)) return null;
    var D = vs * Math.cos(t) / den;
    return { neto: D, salto: D * Math.sin(d), horizontal: D * Math.cos(d) };
  }
  // perfil: [[x, z], ...] en metros. rangos: { izq: [x0, x1], der: [x0, x1], cara: [x0, x1] o null }.
  // opciones.colgante: "izq" o "der" (lado del bloque colgante); opciones.buzamiento: distribución (°).
  function analizarEscarpe(perfil, rangos, opciones) {
    opciones = opciones || {};
    if (!Array.isArray(perfil) || perfil.length < 4 || !rangos || !rangos.izq || !rangos.der) return null;
    function tramo(r) {
      var lo = Math.min(r[0], r[1]), hi = Math.max(r[0], r[1]);
      return perfil.filter(function (p) { return p[0] >= lo && p[0] <= hi; });
    }
    var fI = ajusteLineal(tramo(rangos.izq)), fD = ajusteLineal(tramo(rangos.der));
    if (!fI || !fD) return { error: "Cada superficie necesita al menos dos puntos dentro de su rango." };
    var fC = rangos.cara ? ajusteLineal(tramo(rangos.cara)) : null;
    var x1, x2;
    if (fC && Math.abs(fC.b - fI.b) > 1e-9 && Math.abs(fC.b - fD.b) > 1e-9) {
      x1 = (fI.a - fC.a) / (fC.b - fI.b);   // cara ∩ superficie izquierda
      x2 = (fD.a - fC.a) / (fC.b - fD.b);   // cara ∩ superficie derecha
    } else {
      x1 = Math.max(rangos.izq[0], rangos.izq[1]);
      x2 = Math.min(rangos.der[0], rangos.der[1]);
    }
    var xm = (x1 + x2) / 2;
    function vsEn(x) { return fI.z(x) - fD.z(x); }  // + si la izquierda está más alta
    var vsM = vsEn(xm);
    var signo = vsM >= 0 ? 1 : -1;
    var altura = Math.abs(fI.z(x1) - fD.z(x2));
    var pendCara = fC ? Math.atan(Math.abs(fC.b)) * 180 / Math.PI : Math.atan(altura / Math.max(Math.abs(x2 - x1), 1e-9)) * 180 / Math.PI;
    var colIzq = opciones.colgante === "izq";
    var bMed = (fI.b + fD.b) / 2;
    var theta = Math.atan(colIzq ? -bMed : bMed) * 180 / Math.PI;
    var colganteAlto = colIzq ? signo > 0 : signo < 0;
    var r = {
      izq: fI, der: fD, cara: fC, xCresta: signo > 0 ? x1 : x2, xBase: signo > 0 ? x2 : x1, x1: x1, x2: x2, xMedio: xm,
      vs: Math.abs(vsM), vsX1: Math.abs(vsEn(x1)), vsX2: Math.abs(vsEn(x2)),
      altura: altura, pendienteCara: pendCara, theta: theta,
      pendientes: [Math.atan(fI.b) * 180 / Math.PI, Math.atan(fD.b) * 180 / Math.PI],
      tipo: colganteAlto ? "inversa" : "normal",
      paralelas: Math.abs(Math.atan(fI.b) - Math.atan(fD.b)) * 180 / Math.PI
    };
    if (opciones.buzamiento && validarDist(opciones.buzamiento)) {
      var n = opciones.n || 50000, rnd = generador(opciones.semilla || 31);
      var sB = muestreador(opciones.buzamiento, rnd);
      var lo = Math.min(x1, x2), hi = Math.max(x1, x2);
      var vsS = new Array(n), dS = new Array(n), tS = new Array(n), hS = new Array(n);
      for (var i = 0; i < n; i++) {
        var x0 = lo + (hi - lo) * rnd();
        var se = Math.sqrt(fI.se(x0) * fI.se(x0) + fD.se(x0) * fD.se(x0));
        var v = Math.abs(vsEn(x0) + se * normalEstandar(rnd));
        var bI = fI.b + fI.seB * normalEstandar(rnd), bD = fD.b + fD.seB * normalEstandar(rnd);
        var th = Math.atan(colIzq ? -(bI + bD) / 2 : (bI + bD) / 2) * 180 / Math.PI;
        var res = netoDesdeSeparacion(v, sB(), th);
        vsS[i] = v;
        dS[i] = res ? res.neto : NaN; tS[i] = res ? res.salto : NaN; hS[i] = res ? res.horizontal : NaN;
      }
      r.mc = { vs: resumen(vsS), neto: resumen(dS), salto: resumen(tS), horizontal: resumen(hS) };
      r.mc.descartadas = n - r.mc.neto.n;
    }
    return r;
  }
  // Lee un perfil pegado como texto: dos columnas (distancia y cota) por línea.
  function leerPerfil(texto, errores, esCurva) {
    var pts = [], vistas = new Map(), fallos = [];
    var numero = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
    String(texto || "").split(/\r\n?|\n/).forEach(function (linea, i) {
      var l = linea.trim(), fila = "Línea " + (i + 1) + ". ";
      if (!l) return;
      var c = l.includes(";") ? l.split(";")
        : l.includes("\t") ? l.split("\t")
        : /^[^,\s]+, *[^,\s]+$/.test(l) ? l.split(",") : l.split(/\s+/);
      c = c.map(function (x) { return x.trim().replace(",", "."); });
      if (c.length !== 2 || !c.every(function (x) { return numero.test(x) && isFinite(Number(x)); })) {
        fallos.push(fila + "Se esperan dos números sin unidades.");
        return;
      }
      var x = Number(c[0]), y = Number(c[1]);
      if (esCurva && y < 0) fallos.push(fila + "Densidad negativa.");
      if (vistas.has(x)) fallos.push(fila + "Primera columna repetida de la línea " + vistas.get(x) + ".");
      else vistas.set(x, i + 1);
      pts.push([x, y]);
    });
    if (errores) fallos.forEach(function (e) { errores.push(e); });
    return fallos.length ? [] : pts.sort(function (a, b) { return a[0] - b[0]; });
  }

  // ===========================================================================
  // Magnitud desde un desplazamiento puntual en trinchera (Biasi y Weldon, 2006)
  // ===========================================================================
  // Un desplazamiento medido en un punto, d, es el desplazamiento promedio de la
  // ruptura (AD) por un factor r = D/AD que depende de dónde cayó la trinchera:
  //   d = AD · r,  log AD | M ~ N(a + b·M, σ)  (Wells y Coppersmith, 1994, tabla 2B;
  //   para inversas, Moss et al., 2022)
  //   P(M | d) ∝ P(M) · P(ruptura | M) · ∫ p(r) · N(log d − log r; a + b·M, σ) dr
  // Modelos para r = D/AD:
  //   "youngs": gamma con forma y escala según x/L (Youngs et al., 2003; fallas normales):
  //             a = exp(−0.193 + 1.628 x/L), b = exp(0.009 − 0.476 x/L), 0 ≤ x/L ≤ 0.5.
  //   "moss":   gamma con forma 2.542 y escala 0.3934, todas las posiciones (Moss et al., 2022; inversas).
  //   "sen":    perfil medio √sen(πx/L) normalizado a promedio 1 (usado en UCERF3; Field et al., 2014).
  // Si no se da x/L, se promedia sobre x/L uniforme (posición desconocida).
  function lnGamma(z) { // Lanczos, g = 7
    var c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
    z -= 1;
    var x = c[0];
    for (var i = 1; i < 9; i++) x += c[i] / (z + i);
    var t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function gammaPdf(x, forma, escala) {
    if (!(x > 0)) return 0;
    return Math.exp((forma - 1) * Math.log(x) - x / escala - lnGamma(forma) - forma * Math.log(escala));
  }
  // Moss et al. (2022), inversas y oblicuo-inversas, rupturas completas (n = 29):
  // log AD = −2.87 + 0.416·M; error estándar 0.133, σ recomendada 0.2.
  var MOSS22_AD = { a: -2.87, b: 0.416, s: 0.2 };
  var MEDIA_RAIZ_SEN = 0.7627597635; // ∫₀¹ √sen(πu) du
  function probRupturaSuperficial(M) { // Wells y Coppersmith (1993), 276 sismos
    var f = -12.51 + 2.053 * M;
    return 1 / (1 + Math.exp(-f));
  }
  // Densidad de log10 d para un M dado (la constante común a todos los M se omite).
  function verosimilitudTrinchera(logd, M, coef, sigma, modelo, xL) {
    var mu = coef.a + coef.b * M, k = 1 / (2 * sigma * sigma);
    function normalLog(logr) { var e = logd - logr - mu; return Math.exp(-e * e * k); }
    var posiciones = esNumero(xL) ? [Math.min(0.5, Math.max(0, xL))] : null;
    var nx = 40, total = 0;
    if (modelo === "sen") {
      // r(u) = √sen(πu)/0.76276; posición u en (0, 0.5] por simetría.
      var us = posiciones || Array.from({ length: 400 }, function (_, i) { return 0.5 * (i + 0.5) / 400; });
      us.forEach(function (u) { total += normalLog(log10(Math.sqrt(Math.sin(Math.PI * Math.max(u, 1e-6))) / MEDIA_RAIZ_SEN)); });
      return total / us.length;
    }
    // Gamma: integración en ln r (de 1e-4 a 20), regla del trapecio.
    var pos = modelo === "youngs" ? (posiciones || Array.from({ length: nx }, function (_, i) { return 0.5 * (i + 0.5) / nx; })) : [null];
    var nr = 500, l0 = Math.log(1e-4), l1 = Math.log(20), h = (l1 - l0) / (nr - 1);
    pos.forEach(function (x) {
      var forma = 2.54199, escala = 0.393391;
      if (modelo === "youngs") { forma = Math.exp(-0.193 + 1.628 * x); escala = Math.exp(0.009 - 0.476 * x); }
      var suma = 0;
      for (var i = 0; i < nr; i++) {
        var lr = l0 + i * h, r = Math.exp(lr);
        var w = (i === 0 || i === nr - 1) ? 0.5 : 1;
        suma += w * gammaPdf(r, forma, escala) * r * normalLog(lr / Math.LN10);
      }
      total += suma * h;
    });
    return total / pos.length;
  }
  // opciones: { tipo: "SS"|"R"|"N"|"ALL", modelo, xL, sigmaD (m), apriori: "uniforme"|"gr",
  //             bGR, Mmin, Mmax, ruptura: true|false }
  function magnitudDesdeTrinchera(d, opciones) {
    opciones = opciones || {};
    if (!esPositivo(d) || opciones.sigmaD < 0) return null;
    var tipo = opciones.tipo || "ALL";
    if (!["N", "R", "SS", "ALL"].includes(tipo)) return null;
    if (opciones.xL != null && !(esNumero(opciones.xL) && opciones.xL >= 0 && opciones.xL <= 0.5)) return null;
    // AD–M: para inversas, la regresión de Moss et al. (2022) para rupturas completas
    // (la de inversas de WC94 no es significativa); para el resto, WC94 tabla 2B.
    var tipoAD = tipo === "R" ? "R" : (WC94_X.AD[tipo] ? tipo : "ALL");
    var fuenteAD = tipo === "R" ? "M22" : "WC94";
    var coef = tipo === "R" ? MOSS22_AD : WC94_X.AD[tipoAD];
    var modelo = opciones.modelo || (tipo === "R" ? "moss" : tipo === "N" ? "youngs" : "sen");
    var sMed = esPositivo(opciones.sigmaD) ? opciones.sigmaD / (d * Math.LN10) : 0;
    var sigma = Math.sqrt(coef.s * coef.s + sMed * sMed);
    var Mmin = esNumero(opciones.Mmin) ? opciones.Mmin : 5.5, Mmax = esNumero(opciones.Mmax) ? opciones.Mmax : 8.2;
    // Cuadratura de puntos medios con celdas completas dentro del soporte.
    var ancho = Mmax - Mmin;
    if (ancho < 0.01 - 1e-12 || ancho > 20) return null;
    var bGR = esPositivo(opciones.bGR) ? opciones.bGR : 1;
    var n = Math.max(10, Math.ceil(ancho / 0.01 - 1e-10));
    var paso = ancho / n, Ms = [], post = [], suma = 0, logd = log10(d);
    for (var celda = 0; celda < n; celda++) {
      var M = Mmin + (celda + 0.5) * paso;
      var pr = opciones.apriori === "gr" ? Math.pow(10, -bGR * (M - Mmin)) : 1;
      if (opciones.ruptura !== false) pr *= probRupturaSuperficial(M);
      var v = pr * verosimilitudTrinchera(logd, M, coef, sigma, modelo, opciones.xL);
      Ms.push(M); post.push(v); suma += v;
    }
    if (!(suma > 0)) return null;
    var cdf = [], acc = 0, iModa = 0;
    for (var i = 0; i < post.length; i++) {
      post[i] /= suma * paso;         // densidad
      acc += post[i] * paso; cdf.push(acc);
      if (post[i] > post[iModa]) iModa = i;
    }
    function cuantil(p) {
      for (var j = 0; j < cdf.length; j++) if (cdf[j] >= p) {
        var c0 = j ? cdf[j - 1] : 0;
        var fraccion = (p - c0) / Math.max(cdf[j] - c0, 1e-300);
        return Math.min(Mmax, Math.max(Mmin, Mmin + (j + fraccion) * paso));
      }
      return Ms[Ms.length - 1];
    }
    var media = 0;
    for (var k = 0; k < post.length; k++) media += Ms[k] * post[k] * paso;
    return {
      paso: paso, M: Ms, densidad: post, moda: Ms[iModa], media: media,
      mediana: cuantil(0.5), p025: cuantil(0.025), p16: cuantil(0.16), p84: cuantil(0.84), p975: cuantil(0.975),
      modelo: modelo, tipoAD: tipoAD, fuenteAD: fuenteAD, coef: coef, sigma: sigma,
      enBorde: post[0] > 0.05 * post[iModa] || post[post.length - 1] > 0.05 * post[iModa]
    };
  }

  // Calcula la masa diagnóstica sobre el soporte solicitado antes de restringirlo.
  // En Moss se deducen los extremos a partir de los eventos retenidos (§4.2).
  function evaluarTrinchera(d, opciones) {
    var o = opciones || {}, tipo = o.tipo || "ALL";
    var completa = magnitudDesdeTrinchera(d, o);
    if (!completa) return null;
    var rango = tipo === "R" ? [4.7, 8.02] : WC94_M.AD[tipo].rangoM;
    var min = o.Mmin ?? 5.5, max = o.Mmax ?? 8.2;
    var ini = Math.max(min, rango[0]), fin = Math.min(max, rango[1]);
    var fuera = min < rango[0] || max > rango[1];
    var masa = 0;
    if (fin <= ini) masa = 1;
    else if (fuera) {
      completa.densidad.forEach(function (densidad, i) {
        var izq = min + i * completa.paso, der = izq + completa.paso;
        var dentro = Math.max(0, Math.min(der, fin) - Math.max(izq, ini));
        masa += densidad * (completa.paso - dentro);
      });
    }
    var limitar = fuera && !o.extrapolar;
    var resultado = limitar ? (fin - ini < 0.01 - 1e-12 ? null :
      magnitudDesdeTrinchera(d, Object.assign({}, o, { Mmin: ini, Mmax: fin }))) : completa;
    return {
      rango: rango, masaFuera: Math.min(1, Math.max(0, masa)),
      soporte: limitar ? [ini, fin] : [min, max], fuera: fuera, resultado: resultado,
      componente: tipo === "R" ? "desplazamiento vertical" : "desplazamiento superficial"
    };
  }

  // ===========================================================================
  // Edades calibradas: recurrencia con incertidumbre de las dataciones
  // ===========================================================================
  // Lee una curva de probabilidad pegada (dos columnas: año y probabilidad), por
  // ejemplo exportada de OxCal. escala "ap": años AP; "dc": años calendario d.C.
  // (a.C. negativos), que se pasan a AP con AP = 1950 − año.
  function leerCurva(texto, escala, errores) {
    var pts = leerPerfil(texto, errores, true);
    if (escala === "dc") pts.reverse();
    var d = { tipo: "curva", x: [], p: [] };
    pts.forEach(function (q) {
      d.x.push(escala === "dc" ? 1950 - q[0] : q[0]);
      d.p.push(q[1]);
    });
    if (!validarDist(d)) return null;
    // Normalizar evita desbordar el cuadrado de los pesos en la inversión.
    var maximo = d.p.reduce(function (a, b) { return Math.max(a, b); }, 0);
    d.p = d.p.map(function (y) { return y / maximo; });
    return d;
  }
  // Interpreta una línea de edad: "1250", "1250 ± 50", "1250+-50", "1200-1350", "1200 – 1350", "1200 a 1350".
  // modoRango: "uniforme" (el rango 2σ como uniforme) o "normal" (media al centro, σ = rango/4).
  // Escala de una edad escrita a mano: años AP, años de calendario (d.C., AD, a.C., BC) o miles de años (ka).
  // No hay año 0: 1 d.C. es 1949 AP y 1 a.C. es 1950 AP.
  var DESPUES = "(?:d\\.?\\s?C\\.?|A\\.?D\\.?|C\\.?E\\.?)", ANTES = "(?:a\\.?\\s?C\\.?|B\\.?C\\.?(?:E\\.?)?)";
  function anioAP(d, antes) {
    function ap(v) { return antes ? 1949 + v : 1950 - v; }
    if (d.tipo === "fijo") return d.valor >= 1 && (antes || d.valor <= 2200) ? { tipo: "fijo", valor: ap(d.valor) } : null;
    if (d.tipo === "normal") return d.media >= 1 && (antes || d.media <= 2200) ? { tipo: "normal", media: ap(d.media), sigma: d.sigma } : null;
    return d.min >= 1 && (antes || d.max <= 2200) ? { tipo: "uniforme", min: Math.min(ap(d.min), ap(d.max)), max: Math.max(ap(d.min), ap(d.max)) } : null;
  }
  function deRango(a, b, modoRango) {
    if (a === b) return { tipo: "fijo", valor: a };
    return modoRango === "normal" ? { tipo: "normal", media: (a + b) / 2, sigma: Math.abs(b - a) / 4 } : { tipo: "uniforme", min: Math.min(a, b), max: Math.max(a, b) };
  }
  function leerEdad(txt, modoRango) {
    var t = String(txt == null ? "" : txt).replace(/\u2212/g, "-").trim(), m, d, k = 1;
    if (!t) return null;
    // De antes a después de Cristo: «100 a.C. - 50 d.C.».
    m = t.match(new RegExp("^(\\d+)\\s*" + ANTES + "\\s*(?:-|–|—|a)\\s*(\\d+)\\s*" + DESPUES + "$", "i"));
    if (m) return +m[1] >= 1 && +m[2] >= 1 && +m[2] <= 2200 ? deRango(1949 + +m[1], 1950 - +m[2], modoRango) : null;
    [[ANTES, true], [DESPUES, false]].some(function (q) {
      m = t.match(new RegExp("^(?:cal\\.?\\s*)?" + q[0] + "\\s*(\\d.*)$", "i")) || t.match(new RegExp("^(\\d.*?)\\s*(?:cal\\.?\\s*)?" + q[0] + "$", "i"));
      if (m) d = { interior: m[1], antes: q[1] };
      return !!m;
    });
    if (d) {
      var c = leerEdad(d.interior, "uniforme");
      c = c && /^[\d\s±+\/a–—-]+$/.test(d.interior) ? anioAP(c, d.antes) : null;
      return c && c.tipo === "uniforme" ? deRango(c.min, c.max, modoRango) : c;
    }
    // Miles de años: el punto y la coma son decimales («1.250 ka» son 1250 años).
    m = t.match(/^(\d.*?)\s*(?:cal\.?\s*)?ka$/i) || t.match(/^(\d.*?)\s*(?:cal\.?\s*ka\s*|ka\s*cal\.?\s*)(?:BP|AP)\.?$/i);
    if (m) { k = 1000; t = m[1].replace(/,/g, "."); }
    else {
      // «cal BP» o «cal AP» al final se acepta; «BP» solo no, porque suele ser radiocarbono sin calibrar.
      t = t.replace(/\s*cal\.?\s*(?:BP|AP)\.?$/i, "").replace(/\s*años$/i, "").trim();
      // «1.200» y «1,200» pueden ser mil doscientos o 1,2 años: no se adivina.
      if (/(?:^|[^\d.,])[1-9]\d{0,2}[.,]\d{3}(?!\d)/.test(t)) return null;
      t = t.replace(/(\d),(\d)/g, "$1.$2");
    }
    function num(v) { return +(+v * k).toPrecision(12); }
    m = t.match(/^([+-]?\d+(?:\.\d+)?)\s*(?:±|\+\/?-)\s*(\d+(?:\.\d+)?)$/);
    if (m) {
      var mu = num(m[1]), sd = num(m[2]);
      if (!Number.isFinite(mu) || !Number.isFinite(sd)) return null;
      return sd > 0 ? { tipo: "normal", media: mu, sigma: sd } : { tipo: "fijo", valor: mu };
    }
    m = t.match(/^([+-]?\d+(?:\.\d+)?)\s*(?:-|–|—|a)\s*([+-]?\d+(?:\.\d+)?)$/);
    if (m) return Number.isFinite(num(m[1])) && Number.isFinite(num(m[2])) ? deRango(num(m[1]), num(m[2]), modoRango) : null;
    return /^[+-]?\d+(?:\.\d+)?$/.test(t) && Number.isFinite(num(t)) ? { tipo: "fijo", valor: num(t) } : null;
  }
  function centroDist(d) {
    if (d.tipo === "uniforme") return (d.min + d.max) / 2;
    if (d.tipo === "normal") return d.media;
    if (d.tipo === "curva") {
      var masa = 0, momento = 0;
      for (var i = 1; i < d.x.length; i++) {
        var x = d.x[i - 1], h = d.x[i] - x, a = d.p[i - 1], b = d.p[i];
        var w = h * (a + b) / 2;
        masa += w;
        momento += x * w + h * h * (a + 2 * b) / 6;
      }
      return momento / masa;
    }
    return d.valor;
  }
  // Monte Carlo de la recurrencia: muestrea cada edad, conserva solo los juegos que
  // respetan el orden estratigráfico (rechazo, equivalente a una secuencia ordenada)
  // y calcula μ = (más antigua − más reciente)/(n − 1), el CoV de los intervalos y
  // los años transcurridos desde el último evento hasta anioRef.
  function recurrenciaEdadesMonteCarlo(eventos, opciones) {
    opciones = opciones || {};
    var ev = (eventos || []).slice();
    var n = opciones.n || 20000, anio = opciones.anioRef ?? new Date().getFullYear();
    if (ev.length < 2 || !Number.isInteger(anio)) return null;
    var minimo = 1950 - anio;
    // AP puede ser negativo. Las demás magnitudes conservan su validación positiva.
    var fijas = new Set();
    for (var d of ev) {
      if (!d) return null;
      var inicio;
      if (d.tipo === "fijo") {
        inicio = d.valor;
        if (fijas.has(inicio)) return { error: "Hay edades fijas duplicadas." };
        fijas.add(inicio);
      } else if (d.tipo === "normal" && esNumero(d.sigma) && d.sigma >= 0) inicio = d.media;
      else if (d.tipo === "uniforme" && esNumero(d.max) && d.max > d.min) inicio = d.min;
      else if (d.tipo === "curva" && validarDist(d) && d.x.every(esNumero) && d.p.every(esNumero)) inicio = d.x[0];
      else return null;
      if (!esNumero(inicio)) return null;
      if (inicio < minimo) return { error: "La fecha o el rango incluye años posteriores a " + anio + "." };
    }
    if (opciones.orden !== "lista") ev.sort(function (a, b) { return centroDist(a) - centroDist(b); });
    // Comprobar primero que los soportes admiten un orden estricto.
    var limite = -Infinity;
    for (var dato of ev) {
      var libre = dato.tipo === "normal" && dato.sigma > 0;
      var inferior = libre ? minimo : dato.tipo === "uniforme" ? dato.min : dato.tipo === "curva" ? dato.x[0] : centroDist(dato);
      var superior = libre ? Infinity : dato.tipo === "uniforme" ? dato.max : dato.tipo === "curva" ? dato.x[dato.x.length - 1] : inferior;
      if (superior <= limite) return { error: "El orden solicitado es incompatible con las edades." };
      limite = Math.max(limite, inferior);
    }
    var rnd = generador(opciones.semilla || 1950);
    var sm = ev.map(function (d) { return muestreador(d, rnd, minimo); });
    var mus = [], covs = [], tes = [], ints = ev.slice(1).map(function () { return []; }), edades = ev.map(function () { return []; });
    var intentos = 0, maxIntentos = n * 200;
    while (mus.length < n && intentos < maxIntentos) {
      intentos++;
      var e = sm.map(function (f) { return f(); }), ok = true;
      for (var i = 1; i < e.length; i++) if (!(e[i] > e[i - 1])) { ok = false; break; }
      if (!ok || !(e[0] >= minimo)) continue;
      var mu = (e[e.length - 1] - e[0]) / (e.length - 1);
      mus.push(mu);
      tes.push(e[0] + (anio - 1950));
      for (var k = 1; k < e.length; k++) ints[k - 1].push(e[k] - e[k - 1]);
      e.forEach(function (x, j) { edades[j].push(x); });
      if (e.length >= 3) {
        var s2 = 0;
        for (var j = 1; j < e.length; j++) { var dlt = e[j] - e[j - 1] - mu; s2 += dlt * dlt; }
        covs.push(Math.sqrt(s2 / (e.length - 2)) / mu);
      }
    }
    if (mus.length < n) return { error: "Solo se aceptaron " + mus.length + " de las " + n + " simulaciones solicitadas. Revisa el orden y el solapamiento." };
    return {
      n: mus.length, aceptacion: mus.length / intentos, eventos: ev.length,
      mu: resumen(mus), cov: covs.length ? resumen(covs) : null, te: resumen(tes),
      ordenados: ev, muestrasMu: mus, muestrasTe: tes, intervalos: ints.map(resumen), edades: edades.map(resumen)
    };
  }

  // Probabilidad con incertidumbre: Monte Carlo sobre μ, α y te (años desde el
  // último evento). Cada muestra da una probabilidad BPT y una de Poisson; se
  // reporta la distribución de esas probabilidades. La media de la distribución
  // es la probabilidad marginal (promedio sobre la incertidumbre de los parámetros).
  function probabilidadMonteCarlo(distMu, distAlfa, distTe, dt, opciones) {
    opciones = opciones || {};
    if (!validarDist(distAlfa) || !esPositivo(dt)) return null;
    var pares = opciones.pares;
    if (pares) {
      if (!Array.isArray(pares.muestrasMu) || !Array.isArray(pares.muestrasTe) ||
          !pares.muestrasMu.length || pares.muestrasMu.length !== pares.muestrasTe.length ||
          !pares.muestrasMu.every(esPositivo) ||
          !pares.muestrasTe.every(function (x) { return esNumero(x) && x >= 0; })) return null;
    } else if (!validarDist(distMu) || !distTe ||
        !(distTe.tipo === "fijo" && distTe.valor === 0 || validarDist(distTe))) return null;
    var n = pares ? pares.muestrasMu.length : opciones.n || 50000;
    var rnd = generador(opciones.semilla || 777);
    var sM = !pares && muestreador(distMu, rnd), sA = muestreador(distAlfa, rnd), sT = !pares && muestreador(distTe, rnd);
    var pb = new Array(n), pp = new Array(n);
    for (var i = 0; i < n; i++) {
      var m = pares ? pares.muestrasMu[i] : sM(), a = sA(), t = pares ? pares.muestrasTe[i] : sT();
      var b = probabilidadBPT(m, a, t, dt), q = probabilidadPoisson(m, dt);
      pb[i] = b === null ? NaN : b;
      pp[i] = q === null ? NaN : q;
    }
    var r = { bpt: resumen(pb), poisson: resumen(pp) };
    r.descartadas = n - r.bpt.n;
    return r;
  }

  // ===========================================================================
  // Recurrencia por balance de momento (Brune, 1968; Wesnousky, 1986)
  // ===========================================================================
  // Tasa de momento de la falla: dM0/dt = c · μ · L · W · v  (N·m/a), con c el
  // coeficiente de acoplamiento sísmico (fracción de la tasa liberada en sismos).
  // Si toda esa tasa se libera en sismos de magnitud Mmax:
  //   T = M0(Mmax) / (dM0/dt)   y   D = M0(Mmax) / (μ L W)  (desplazamiento promedio por evento).
  // Unidades: L y W en km, v en mm/a, μ en GPa.
  function tasaMomento(L_km, W_km, v_mmA, mu_GPa, c) {
    c = esNumero(c) ? c : 1;
    if (!esPositivo(L_km) || !esPositivo(W_km) || !esPositivo(v_mmA) || !esPositivo(mu_GPa) || !(c > 0 && c <= 1)) return null;
    return c * mu_GPa * 1e9 * L_km * 1e3 * W_km * 1e3 * v_mmA * 1e-3;
  }
  function recurrenciaPorMomento(Mw, L_km, W_km, v_mmA, mu_GPa, c) {
    var tasa = tasaMomento(L_km, W_km, v_mmA, mu_GPa, c);
    if (tasa === null || !esNumero(Mw)) return null;
    var m0 = m0DesdeMw(Mw);
    return {
      intervalo: m0 / tasa, tasaMomento: tasa, m0: m0,
      desplazamiento: m0 / (mu_GPa * 1e9 * L_km * 1e3 * W_km * 1e3)
    };
  }
  // Monte Carlo: distribuciones de Mw, L, W, v y μ; c fijo.
  function recurrenciaMomentoMonteCarlo(dists, opciones) {
    opciones = opciones || {};
    var claves = ["Mw", "L", "W", "v", "mu"];
    for (var k = 0; k < claves.length; k++) if (!validarDist(dists[claves[k]])) return null;
    var c = esNumero(opciones.c) ? opciones.c : 1;
    if (!(c > 0 && c <= 1)) return null;
    var n = opciones.n || 100000;
    var rnd = generador(opciones.semilla || 4242);
    var s = {};
    claves.forEach(function (q) { s[q] = muestreador(dists[q], rnd); });
    var T = new Array(n), D = new Array(n);
    for (var i = 0; i < n; i++) {
      var r = recurrenciaPorMomento(s.Mw(), s.L(), s.W(), s.v(), s.mu(), c);
      T[i] = r ? r.intervalo : NaN;
      D[i] = r ? r.desplazamiento : NaN;
    }
    var res = resumen(T);
    res.desplazamiento = resumen(D);
    res.descartadas = n - res.n;
    return res;
  }

  return {
    REFS: REFS, NOMBRES: NOMBRES, UNIDADES: UNIDADES, TIPOS: TIPOS, PARAMS: PARAMS,
    WC94_M: WC94_M, WC94_X: WC94_X, TMG17: TMG17, L10: L10, MOSS22_AD: MOSS22_AD,
    log10: log10,
    magnitudWC94: magnitudWC94, magnitudL10: magnitudL10, magnitudHB02: magnitudHB02,
    magnitudTMG17: magnitudTMG17, magnitudes: magnitudes, curva: curva,
    parametrosDesdeM: parametrosDesdeM,
    momentoSismico: momentoSismico, mwDesdeM0: mwDesdeM0, m0DesdeMw: m0DesdeMw,
    momentoConIncertidumbre: momentoConIncertidumbre, anchoDesdeProfundidad: anchoDesdeProfundidad,
    netoDesdeVertical: netoDesdeVertical,
    generador: generador, resumen: resumen, histograma: histograma, percentil: percentil,
    tasaDeslizamiento: tasaDeslizamiento, tasaMonteCarlo: tasaMonteCarlo,
    recurrenciaPorTasa: recurrenciaPorTasa, recurrenciaMonteCarlo: recurrenciaMonteCarlo,
    recurrenciaPorEventos: recurrenciaPorEventos,
    erfc: erfc, phi: phi,
    bptPdf: bptPdf, bptCdf: bptCdf, bptSupervivencia: bptSupervivencia,
    probabilidadBPT: probabilidadBPT, probabilidadPoisson: probabilidadPoisson,
    probabilidadMonteCarlo: probabilidadMonteCarlo,
    tasaMomento: tasaMomento, recurrenciaPorMomento: recurrenciaPorMomento,
    recurrenciaMomentoMonteCarlo: recurrenciaMomentoMonteCarlo,
    ajusteLineal: ajusteLineal, netoDesdeSeparacion: netoDesdeSeparacion,
    analizarEscarpe: analizarEscarpe, leerPerfil: leerPerfil,
    lnGamma: lnGamma, gammaPdf: gammaPdf, probRupturaSuperficial: probRupturaSuperficial,
    verosimilitudTrinchera: verosimilitudTrinchera, magnitudDesdeTrinchera: magnitudDesdeTrinchera, evaluarTrinchera: evaluarTrinchera,
    centroDist: centroDist, leerCurva: leerCurva, leerEdad: leerEdad, recurrenciaEdadesMonteCarlo: recurrenciaEdadesMonteCarlo
  };
});

/*
 * Pruebas de la calculadora. Ejecutar con: node tests/pruebas.js
 * Usa valores calculados a mano y ejemplos de sismos conocidos.
 */
"use strict";
const assert = require("assert");
const P = require("../js/calc.js");

let ok = 0;
function cerca(a, b, tol, msg) {
  assert.ok(Math.abs(a - b) <= tol, `${msg}: obtenido ${a}, esperado ${b} ± ${tol}`);
  ok++;
}

// --- Wells y Coppersmith (1994) contra cálculo directo ---
cerca(P.magnitudWC94("SRL", "SS", 100).M, 5.16 + 1.12 * 2, 1e-9, "WC94 SRL SS 100 km");
cerca(P.magnitudWC94("RA", "R", 1000).M, 4.33 + 0.90 * 3, 1e-9, "WC94 RA R 1000 km²");
cerca(P.magnitudWC94("MD", "N", 1).M, 6.61, 1e-9, "WC94 MD N 1 m");
cerca(P.magnitudWC94("AD", "ALL", 10).M, 6.93 + 0.82, 1e-9, "WC94 AD ALL 10 m");
assert.ok(P.magnitudWC94("MD", "R", 2).avisos.some(a => a.includes("no es significativa"))); ok++;
assert.ok(P.magnitudWC94("SRL", "N", 100).avisos.some(a => a.includes("fuera del rango"))); ok++;
assert.strictEqual(P.magnitudWC94("SRL", "SS", -5), null); ok++;
assert.strictEqual(P.magnitudWC94("SRL", "SS", 0), null); ok++;

// --- Sismos conocidos (comprobación de orden de magnitud) ---
// Landers 1992, Mw 7.3, rumbo, SRL ≈ 85 km, MD ≈ 6 m.
cerca(P.magnitudWC94("SRL", "SS", 85).M, 7.3, 0.1, "Landers SRL");
cerca(P.magnitudWC94("MD", "SS", 6).M, 7.3, 0.2, "Landers MD");
// Hector Mine 1999, Mw 7.1, rumbo, SRL ≈ 48 km.
cerca(P.magnitudWC94("SRL", "SS", 48).M, 7.1, 0.1, "Hector Mine SRL");

// --- Coherencia directa/inversa de WC94 (la regresión no es exactamente invertible) ---
const inv = P.parametrosDesdeM(7.0, "SS").find(r => r.param === "SRL");
cerca(P.log10(inv.valor), -3.55 + 0.74 * 7, 1e-9, "Inversa SRL SS M7");
cerca(P.magnitudWC94("SRL", "SS", inv.valor).M, 7.0, 0.15, "Ida y vuelta SRL SS");

// --- Leonard (2010) ---
cerca(P.magnitudL10("RA", "DS", 1000).M, 7.0, 1e-9, "L10 RA DS");
cerca(P.magnitudL10("RA", "SS", 100).M, 5.99, 1e-9, "L10 RA SS");
cerca(P.magnitudL10("RLD", "SS", 10).M, 1.67 + 4.17, 1e-9, "L10 RLD SS");
assert.ok(P.magnitudL10("SRL", "SS", 100).avisos.some(a => a.includes("65 km"))); ok++;

// --- Hanks y Bakun (2002): continuidad en A = 537 km², M ≈ 6.71 ---
cerca(P.magnitudHB02(537).M, 6.71, 0.01, "HB02 rama baja en 537");
cerca(P.magnitudHB02(537.0001).M, 6.71, 0.01, "HB02 rama alta en 537");
cerca(P.magnitudHB02(10000).M, (4 / 3) * 4 + 3.07, 1e-9, "HB02 10000 km²");

// --- Selección de relaciones ---
const tipos = P.magnitudes({ RA: 500 }, "SS", false).map(r => r.ref).sort();
assert.deepStrictEqual(tipos, ["HB02", "L10", "TMG17", "WC94"]); ok++;
const inversa = P.magnitudes({ SRL: 30, MD: 2 }, "R", false);
assert.strictEqual(inversa.length, 3); ok++; // WC94 SRL, L10 SRL (DS), WC94 MD
assert.strictEqual(P.magnitudes({ SRL: 30 }, "ALL", false).length, 1); ok++;
assert.strictEqual(P.magnitudes({ SRL: 30 }, "ALL", true).length, 2); ok++;

// --- Momento sísmico ---
// Mw 6.0 ↔ M0 = 10^(9.0 + 9.1) N·m
cerca(P.log10(P.m0DesdeMw(6.0)), 18.1, 1e-9, "M0 de Mw 6");
cerca(P.mwDesdeM0(P.m0DesdeMw(7.3)), 7.3, 1e-9, "Ida y vuelta Mw");
const m0 = P.momentoSismico(85, 15, 2.5, 3e10); // tipo Landers
cerca(m0, 3e10 * 85e3 * 15e3 * 2.5, 1, "M0 = μLWD");
cerca(P.mwDesdeM0(m0), 7.25, 0.02, "Mw tipo Landers");

// --- Tasa de deslizamiento ---
const t = P.tasaDeslizamiento(10, 1, 5, 0.5); // 10 ± 1 m en 5 ± 0.5 ka
cerca(t.tasa, 2, 1e-12, "Tasa 10 m / 5 ka");
cerca(t.sigma, 2 * Math.sqrt(0.01 + 0.01), 1e-12, "σ tasa");
cerca(t.minimo, 9 / 5.5, 1e-12, "Tasa mínima");
cerca(t.maximo, 11 / 4.5, 1e-12, "Tasa máxima");
cerca(P.tasaDeslizamiento(3, NaN, 10, NaN).sigma, 0, 1e-12, "Sin incertidumbre");

// --- Separación vertical a neto ---
const c = P.netoDesdeVertical(1, 30);
cerca(c.neto, 2, 1e-12, "Neto con buzamiento 30°");
cerca(c.horizontal, Math.sqrt(3), 1e-12, "Horizontal con buzamiento 30°");
cerca(P.netoDesdeVertical(1, 90).neto, 1, 1e-12, "Falla vertical");
assert.strictEqual(P.netoDesdeVertical(1, 95), null); ok++;

// --- Recurrencia ---
const r1 = P.recurrenciaPorTasa(2, 0, 1, 0); // 2 m por evento a 1 mm/a
cerca(r1.intervalo, 2000, 1e-9, "Recurrencia 2 m a 1 mm/a");
const r2 = P.recurrenciaPorEventos([7800, 1200, 3400, 5100]);
cerca(r2.media, (7800 - 1200) / 3, 1e-9, "Intervalo medio");
assert.deepStrictEqual(r2.intervalos, [2200, 1700, 2700]); ok++;
cerca(r2.desviacion, 500, 1e-9, "Desviación de intervalos");
cerca(r2.ultimo, 1200, 0, "Evento más reciente");
assert.strictEqual(P.recurrenciaPorEventos([1000]), null); ok++;


// --- Thingbaijam et al. (2017): relación invertida ---
// log RLD = −2.943 + 0.681·Mw (rumbo) → Mw = (log RLD + 2.943)/0.681
cerca(P.magnitudTMG17("RLD", "SS", 100).M, (2 + 2.943) / 0.681, 1e-9, "TMG17 RLD SS 100 km");
cerca(P.magnitudTMG17("RLD", "SS", 100).sigmaReg, 0.151 / 0.681, 1e-9, "TMG17 σ_M = σ/b");
cerca(P.magnitudTMG17("RA", "R", 1000).M, (3 + 4.362) / 1.049, 1e-9, "TMG17 RA inversa");
cerca(P.magnitudTMG17("RW", "SZ", 100).M, (2 + 0.880) / 0.366, 1e-9, "TMG17 RW subducción");
// Ida y vuelta exacta (regresión ortogonal, invertible)
const tm = P.parametrosDesdeM(7.0, "N").find(r => r.ref === "TMG17" && r.param === "RA");
cerca(P.magnitudTMG17("RA", "N", tm.valor).M, 7.0, 1e-9, "TMG17 ida y vuelta");
assert.strictEqual(P.magnitudTMG17("SRL", "SS", 50), null); ok++; // TMG17 no usa SRL
assert.ok(P.magnitudTMG17("AD", "R", 1).avisos.some(a => a.includes("plano de falla"))); ok++;
// Tohoku 2011 (Mw ~9.0), interfase, ruptura ~ 500 km × 200 km: dentro de ~2σ (σ_M ≈ 0.16)
cerca(P.magnitudTMG17("RA", "SZ", 500 * 200).M, 9.0, 0.35, "Tohoku área");

// --- Propagación de la incertidumbre de la entrada ---
const pe = P.magnitudWC94("SRL", "SS", 50, 10);
cerca(pe.sigmaEnt, 1.12 * 10 / (50 * Math.LN10), 1e-12, "σ de entrada");
cerca(pe.sigma, Math.sqrt(0.28 * 0.28 + pe.sigmaEnt * pe.sigmaEnt), 1e-12, "σ total");
const pl = P.magnitudL10("RA", "DS", 1000, 100);
cerca(pl.sigma, 100 / (1000 * Math.LN10), 1e-12, "L10 σ solo de entrada");
const pobj = P.magnitudes({ SRL: { v: 50, s: 10 } }, "SS", { usar: { WC94: true } });
assert.strictEqual(pobj.length, 1); ok++;
cerca(pobj[0].sigma, pe.sigma, 1e-12, "Entradas como {v, s}");

// --- Momento con incertidumbre y ancho desde profundidad ---
const mi = P.momentoConIncertidumbre({ L: 100, sL: 10, W: 20, sW: 0, D: 2, sD: 0.5, mu: 3e10, smu: 0 });
const sl = Math.sqrt(Math.pow(0.1 / Math.LN10, 2) + Math.pow(0.25 / Math.LN10, 2));
cerca(mi.sigmaLogM0, sl, 1e-12, "σ log M0");
cerca(mi.sigmaMw, (2 / 3) * sl, 1e-12, "σ Mw");
cerca(P.anchoDesdeProfundidad(0, 15, 30), 30, 1e-9, "Ancho = espesor / sen δ");
assert.strictEqual(P.anchoDesdeProfundidad(10, 5, 30), null); ok++;

// --- Función de error y normal ---
cerca(P.erfc(0), 1, 2e-7, "erfc(0)");
cerca(P.erfc(0.5), 0.479500122, 2e-7, "erfc(0.5)");
cerca(P.erfc(1), 0.157299207, 2e-7, "erfc(1)");
cerca(P.erfc(-1), 1.842700793, 2e-7, "erfc(−1)");
cerca(P.phi(1.959964), 0.975, 1e-6, "Φ(1.96)");

// --- BPT (Matthews et al., 2002) ---
// La CDF analítica debe coincidir con la integral numérica de la densidad (Simpson).
function integrar(f, a, b, n) {
  const h = (b - a) / n; let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return s * h / 3;
}
for (const [mu, al, t] of [[1000, 0.5, 800], [1000, 0.5, 2500], [300, 0.3, 350], [5000, 0.8, 1200]]) {
  const num = integrar(x => P.bptPdf(x, mu, al), 1e-6, t, 20000);
  cerca(P.bptCdf(t, mu, al), num, 2e-5, `BPT CDF μ=${mu} α=${al} t=${t}`);
}
cerca(integrar(x => x * P.bptPdf(x, 1000, 0.5), 1e-6, 20000, 200000), 1000, 1, "Media BPT = μ");
// Recién ocurrido el evento (te = 0) la condicional es la incondicional.
cerca(P.probabilidadBPT(1000, 0.5, 0, 100), P.bptCdf(100, 1000, 0.5), 1e-12, "BPT te = 0");
// Condicional = (F(te+Δt) − F(te)) / (1 − F(te))
const F = (x) => P.bptCdf(x, 1000, 0.5);
cerca(P.probabilidadBPT(1000, 0.5, 900, 50), (F(950) - F(900)) / (1 - F(900)), 1e-12, "BPT condicional");
// Al crecer te, la tasa de riesgo h = f/S tiende a 1/(2μα²) (≈ 1/(2μα²) + 3/(2t)).
const hz = (x) => P.bptPdf(x, 1000, 0.5) / P.bptSupervivencia(x, 1000, 0.5);
cerca(hz(40000), 1 / 500 + 3 / 80000, 5e-6, "BPT tasa de riesgo asintótica");
cerca(P.probabilidadBPT(1000, 0.5, 20000, 50), 1 - Math.exp(-50 * hz(20025)), 1e-4, "BPT en la cola");
// Muy lejos en la cola (S ≈ 0 numéricamente) se usa la tasa asintótica.
cerca(P.probabilidadBPT(1000, 0.5, 1e6, 50), 1 - Math.exp(-50 * (1 / 500 + 3 / 2e6)), 1e-6, "BPT cola extrema");
cerca(P.probabilidadPoisson(1000, 50), 1 - Math.exp(-0.05), 1e-15, "Poisson");
assert.strictEqual(P.probabilidadBPT(1000, 0.5, 100, 0), null); ok++;

// --- Monte Carlo ---
const mc = P.tasaMonteCarlo({ tipo: "normal", media: 10, sigma: 0.5 }, { tipo: "fijo", valor: 5 }, { n: 50000, semilla: 7 });
cerca(mc.media, 2, 0.01, "MC media de tasa (D normal, t fijo)");
cerca(mc.desviacion, 0.1, 0.005, "MC σ de tasa");
const mc2 = P.tasaMonteCarlo({ tipo: "normal", media: 10, sigma: 0.5 }, { tipo: "fijo", valor: 5 }, { n: 50000, semilla: 7 });
assert.strictEqual(mc.mediana, mc2.mediana); ok++; // reproducible con la misma semilla
const mcu = P.tasaMonteCarlo({ tipo: "fijo", valor: 1 }, { tipo: "uniforme", min: 1, max: 2 }, { n: 100000, semilla: 3 });
cerca(mcu.media, Math.LN2, 0.005, "MC E[1/U(1,2)] = ln 2");
const mcb = P.tasaMonteCarlo({ tipo: "fijo", valor: 1 }, { tipo: "fijo", valor: 1 }, { n: 100, distBuz: { tipo: "fijo", valor: 30 } });
cerca(mcb.mediana, 2, 1e-12, "MC con buzamiento 30°");
const rmc = P.recurrenciaMonteCarlo({ tipo: "fijo", valor: 2 }, { tipo: "fijo", valor: 1 }, { n: 10 });
cerca(rmc.mediana, 2000, 1e-9, "MC recurrencia");
assert.strictEqual(P.tasaMonteCarlo({ tipo: "uniforme", min: 3, max: 1 }, { tipo: "fijo", valor: 1 }), null); ok++;
cerca(P.recurrenciaPorEventos([7800, 1200, 3400, 5100]).errorMedia, 500 / Math.sqrt(3), 1e-9, "Error de la media");
const h = P.histograma(Float64Array.from([0, 0.5, 1, 1.5, 2]), 4, 0, 2);
cerca(h.reduce((s, b) => s + b.densidad * (b.x1 - b.x0), 0), 1, 1e-12, "Histograma normalizado");

// --- Validación con casos publicados (ver pestaña Metodología, sección 8) ---
// Baize et al. (2020), falla Pallatanga: SRL 150 km → Mw 7,5+; AD 2–8,6 m → Mw 7,3–7,9.
cerca(P.magnitudWC94("SRL", "SS", 150).M, 7.6, 0.05, "Pallatanga SRL");
cerca(P.magnitudWC94("AD", "SS", 2).M, 7.3, 0.05, "Pallatanga AD mínimo");
cerca(P.magnitudWC94("AD", "SS", 8.6).M, 7.9, 0.05, "Pallatanga AD máximo");
// Igualata: 68 m en 33 ka y 78 m en 14 ka → 2,1 y 5,6 mm/a.
cerca(P.tasaDeslizamiento(68, 0, 33, 0).tasa, 2.1, 0.05, "Igualata tasa mínima");
cerca(P.tasaDeslizamiento(78, 0, 14, 0).tasa, 5.6, 0.05, "Igualata tasa máxima");
// Wald y Heaton (1994), Landers: L 65 km, W 15 km, potencia 2,3–2,7 km³, μ 30 GPa → M0 7–8e19 N·m, Mw 7,2.
for (const pot of [2.3, 2.7]) {
  const m0 = P.momentoSismico(65, 15, pot * 1e9 / (65e3 * 15e3), 3e10);
  cerca(m0 / 1e19, 7.5, 0.65, "Landers M0 (potencia " + pot + ")");
  cerca(P.mwDesdeM0(m0), 7.2, 0.05, "Landers Mw (potencia " + pot + ")");
}
// González et al. (2005), Parkfield: BPT μ 24,62 años, α 0,3759; probabilidad anual a largo plazo ≈ 13 %.
cerca(1 - Math.exp(-1 / (2 * 24.62 * 0.3759 * 0.3759)), 0.134, 0.001, "Parkfield asíntota analítica");
cerca(P.probabilidadBPT(24.62, 0.3759, 25, 1), 0.0925, 0.0075, "Parkfield P anual a 25 años (8,5–10 %)");
// Neely et al. (2023), Mojave: μ 135 años, α 0,54, te 165 años, 30 años → ≈ 34 % BPT, 20 % Poisson.
// La CDF cerrada de la gaussiana inversa da 35,64 %; se exige ese valor y ±2 puntos respecto al publicado.
cerca(P.probabilidadBPT(135, 0.54, 165, 30), 0.3564, 0.001, "Mojave BPT contra fórmula cerrada");
cerca(P.probabilidadBPT(135, 0.54, 165, 30), 0.34, 0.02, "Mojave BPT contra lo publicado");
cerca(P.probabilidadPoisson(135, 30), 0.20, 0.005, "Mojave Poisson");
// Monte Carlo contra integración numérica exacta del cociente D/T (D ~ N(3, 0,3) m, T ~ N(10, 1) ka).
const mcv = P.tasaMonteCarlo({ tipo: "normal", media: 3, sigma: 0.3 }, { tipo: "normal", media: 10, sigma: 1 }, { n: 200000, semilla: 7 });
cerca(mcv.p025, 0.2263, 0.002, "MC p2,5 contra integración");
cerca(mcv.mediana, 0.3000, 0.002, "MC mediana contra integración");
cerca(mcv.p975, 0.3976, 0.003, "MC p97,5 contra integración");

// --- Probabilidad con incertidumbre (Monte Carlo) ---
const pf = P.probabilidadMonteCarlo({ tipo: "fijo", valor: 135 }, { tipo: "fijo", valor: 0.54 }, { tipo: "fijo", valor: 165 }, 30, { n: 50 });
cerca(pf.bpt.mediana, P.probabilidadBPT(135, 0.54, 165, 30), 1e-12, "MC probabilidad sin incertidumbre = determinista");
cerca(pf.poisson.mediana, P.probabilidadPoisson(135, 30), 1e-12, "MC Poisson sin incertidumbre");
// μ ~ N(135, 15): la media de P debe igualar la integral ∫ P(μ) φ(μ) dμ (cuadratura de Simpson).
(function () {
  let suma = 0; const a = 135 - 8 * 15, b = 135 + 8 * 15, n = 2000, hh = (b - a) / n;
  for (let i = 0; i <= n; i++) {
    const m = a + i * hh, w = (i === 0 || i === n) ? 1 : (i % 2 ? 4 : 2);
    suma += w * P.probabilidadBPT(m, 0.54, 165, 30) * Math.exp(-0.5 * ((m - 135) / 15) ** 2) / (15 * Math.sqrt(2 * Math.PI));
  }
  const exacta = suma * hh / 3;
  const pm = P.probabilidadMonteCarlo({ tipo: "normal", media: 135, sigma: 15 }, { tipo: "fijo", valor: 0.54 }, { tipo: "fijo", valor: 165 }, 30, { n: 200000, semilla: 11 });
  cerca(pm.bpt.media, exacta, 0.002, "MC probabilidad media contra cuadratura");
})();
const pmu = P.probabilidadMonteCarlo({ tipo: "fijo", valor: 100 }, { tipo: "fijo", valor: 0.5 }, { tipo: "muestras", valores: [50, 80] }, 30, { n: 40000, semilla: 5 });
cerca(pmu.bpt.media, (P.probabilidadBPT(100, 0.5, 50, 30) + P.probabilidadBPT(100, 0.5, 80, 30)) / 2, 0.005, "MC con muestras de te");
assert.strictEqual(P.probabilidadMonteCarlo({ tipo: "fijo", valor: 100 }, null, { tipo: "fijo", valor: 1 }, 30), null); ok++;

// --- Recurrencia por balance de momento ---
// L 100 km, W 15 km, v 5 mm/a, μ 30 GPa → dM0/dt = 2,25e17 N·m/a; Mw 7,2 → M0 = 10^19,9 → T ≈ 353 a, D ≈ 1,76 m.
cerca(P.tasaMomento(100, 15, 5, 30), 2.25e17, 1e6, "Tasa de momento");
const rm = P.recurrenciaPorMomento(7.2, 100, 15, 5, 30);
cerca(rm.intervalo, Math.pow(10, 19.9) / 2.25e17, 1e-6, "Recurrencia por momento");
cerca(rm.desplazamiento, Math.pow(10, 19.9) / (3e10 * 1.5e9), 1e-9, "Desplazamiento implícito");
cerca(rm.desplazamiento * 1000 / 5, rm.intervalo, 1e-6, "Consistencia T = D/v");
cerca(P.recurrenciaPorMomento(7.2, 100, 15, 5, 30, 0.5).intervalo, 2 * rm.intervalo, 1e-6, "Acoplamiento 0,5 duplica T");
assert.strictEqual(P.recurrenciaPorMomento(7.2, 100, 15, 5, 30, 1.5), null); ok++;
const rmm = P.recurrenciaMomentoMonteCarlo({ Mw: { tipo: "fijo", valor: 7.2 }, L: { tipo: "fijo", valor: 100 }, W: { tipo: "fijo", valor: 15 }, v: { tipo: "fijo", valor: 5 }, mu: { tipo: "fijo", valor: 30 } }, { n: 10 });
cerca(rmm.mediana, rm.intervalo, 1e-6, "MC momento sin incertidumbre");
// Con Mw ~ N(7,2, 0,1) la mediana de T es la de Mw (T es monótona en Mw).
const rmn = P.recurrenciaMomentoMonteCarlo({ Mw: { tipo: "normal", media: 7.2, sigma: 0.1 }, L: { tipo: "fijo", valor: 100 }, W: { tipo: "fijo", valor: 15 }, v: { tipo: "fijo", valor: 5 }, mu: { tipo: "fijo", valor: 30 } }, { n: 100000, semilla: 9 });
cerca(Math.log10(rmn.mediana), Math.log10(rm.intervalo), 0.005, "MC momento mediana");
cerca(Math.log10(rmn.p84 / rmn.mediana), 0.15, 0.005, "MC momento 1σ en log = 1,5·σ_Mw");

// --- Escarpes: perfil sintético con D, δ y θ conocidos ---
cerca(P.netoDesdeSeparacion(2, 60, 0).neto, 2 / Math.sin(Math.PI / 3), 1e-12, "θ = 0 equivale a VS/sen δ");
function perfilSintetico(D, buz, theta, normal) {
  const d = buz * Math.PI / 180, t = Math.tan(theta * Math.PI / 180), pts = [];
  const zF = x => x * t;                                       // bloque de piso (izquierda)
  const zH = normal ? x => (x - D * Math.cos(d)) * t - D * Math.sin(d) : x => (x + D * Math.cos(d)) * t + D * Math.sin(d);
  for (let x = -60; x <= 60; x += 1) {
    let z;
    if (x <= -5) z = zF(x); else if (x >= 5) z = zH(x);
    else z = zF(-5) + (zH(5) - zF(-5)) * (x + 5) / 10;           // cara degradada
    pts.push([x, z]);
  }
  return pts;
}
for (const [th, normal] of [[-6, true], [4, true], [-6, false], [8, false], [0, true]]) {
  const e = P.analizarEscarpe(perfilSintetico(3, 55, th, normal), { izq: [-60, -10], der: [10, 60], cara: [-3, 3] }, { colgante: "der", buzamiento: { tipo: "fijo", valor: 55 }, n: 200 });
  cerca(e.theta, th, 1e-9, "Escarpe θ (" + th + "°)");
  cerca(e.mc.neto.mediana, 3, 1e-6, "Escarpe recupera D = 3 m (θ " + th + "°, " + (normal ? "normal" : "inversa") + ")");
  assert.strictEqual(e.tipo, normal ? "normal" : "inversa"); ok++;
}
// Perfil espejado (bloque colgante a la izquierda) da lo mismo.
const esp = perfilSintetico(3, 55, -6, true).map(p => [-p[0], p[1]]).sort((a, b) => a[0] - b[0]);
cerca(P.analizarEscarpe(esp, { izq: [-60, -10], der: [10, 60], cara: [-3, 3] }, { colgante: "izq", buzamiento: { tipo: "fijo", valor: 55 }, n: 50 }).mc.neto.mediana, 3, 1e-6, "Escarpe espejado");
cerca(P.leerPerfil("0;10,5\n1;11,25").length, 2, 0, "Perfil con coma decimal");
cerca(P.leerPerfil("1\t2,5\n0 3,5")[0][1], 3.5, 1e-12, "Perfil ordenado por x");
cerca(P.leerPerfil("0,10.5\n1,11")[1][1], 11, 1e-12, "Perfil CSV");

// --- Magnitud desde desplazamiento en trinchera ---
cerca(P.lnGamma(5), Math.log(24), 1e-12, "lnΓ(5)");
cerca(P.lnGamma(0.5), 0.5 * Math.log(Math.PI), 1e-12, "lnΓ(1/2)");
(function () { // la gamma de Moss et al. integra 1 y su media es ≈ 1
  let s0 = 0, s1 = 0; const h = 0.0005;
  for (let x = h / 2; x < 15; x += h) { const p = P.gammaPdf(x, 2.54199, 0.393391); s0 += p * h; s1 += x * p * h; }
  cerca(s0, 1, 1e-4, "Gamma D/AD integra 1"); cerca(s1, 1.0, 0.002, "Gamma D/AD media 1");
})();
cerca(P.probRupturaSuperficial(12.51 / 2.053), 0.5, 1e-12, "P(ruptura) = 0.5 en M = 6.09");
// Contra una simulación independiente (6 millones de sismos: M uniforme, ruptura, AD de WC94, r del modelo,
// conservando los d a ±0.02 en log de d0); percentiles 2.5, 50 y 97.5 de M.
for (const [d, t, m, ref] of [[3, "N", "youngs", [6.45, 7.57, 8.17]], [3, "SS", "sen", [6.92, 7.55, 8.12]], [2, "ALL", "moss", [6.36, 7.43, 8.15]]]) {
  const r = P.magnitudDesdeTrinchera(d, { tipo: t, modelo: m });
  cerca(r.p025, ref[0], 0.03, "Trinchera p2.5 (" + m + ")");
  cerca(r.mediana, ref[1], 0.03, "Trinchera mediana (" + m + ")");
  cerca(r.p975, ref[2], 0.03, "Trinchera p97.5 (" + m + ")");
  cerca(r.densidad.reduce((a, b) => a + b * 0.01, 0), 1, 1e-9, "Posterior normalizada (" + m + ")");
}
const tGR = P.magnitudDesdeTrinchera(1, { tipo: "N", apriori: "gr" }), tU = P.magnitudDesdeTrinchera(1, { tipo: "N" });
assert.ok(tGR.mediana < tU.mediana); ok++;
assert.strictEqual(P.magnitudDesdeTrinchera(0, {}), null); ok++;

// --- Edades calibradas ---
assert.deepStrictEqual(P.leerEdad("1250 ± 50"), { tipo: "normal", media: 1250, sigma: 50 }); ok++;
assert.deepStrictEqual(P.leerEdad("1250+-50"), { tipo: "normal", media: 1250, sigma: 50 }); ok++;
assert.deepStrictEqual(P.leerEdad("1350 – 1200"), { tipo: "uniforme", min: 1200, max: 1350 }); ok++;
assert.deepStrictEqual(P.leerEdad("1200-1400", "normal"), { tipo: "normal", media: 1300, sigma: 50 }); ok++;
assert.deepStrictEqual(P.leerEdad("800"), { tipo: "fijo", valor: 800 }); ok++;
assert.strictEqual(P.leerEdad("abc"), null); ok++;
(function () { // curva de OxCal en d.C.: normal de -700 (2650 AP), σ 60
  let txt = "";
  for (let y = -1000; y <= -400; y += 5) txt += y + "\t" + Math.exp(-0.5 * Math.pow((y + 700) / 60, 2)) + "\n";
  const cv = P.leerCurva(txt, "dc");
  cerca(cv.x[0], 2350, 1e-9, "Curva: a.C./d.C. a AP");
  const m = P.recurrenciaEdadesMonteCarlo([cv, { tipo: "fijo", valor: 5000 }], { n: 40000 });
  cerca(m.edades[0].media, 2650, 2, "Curva: media muestreada");
  cerca(m.edades[0].desviacion, 60, 1.5, "Curva: σ muestreada");
})();
(function () { // edades fijas: igual que el cálculo directo
  const m = P.recurrenciaEdadesMonteCarlo([7800, 1200, 3400, 5100].map(v => ({ tipo: "fijo", valor: v })), { n: 100, anioRef: 2026 });
  cerca(m.mu.mediana, 2200, 1e-9, "Edades fijas: μ");
  cerca(m.cov.mediana, P.recurrenciaPorEventos([7800, 1200, 3400, 5100]).cov, 1e-9, "Edades fijas: CoV");
  cerca(m.te.mediana, 1276, 1e-9, "Edades fijas: te");
})();
(function () { // sin traslape: μ = (más antigua − más reciente)/(n − 1), σ_μ = √(σ1² + σn²)/(n − 1)
  const ev = [P.leerEdad("1200-1350"), P.leerEdad("3400 ± 100"), P.leerEdad("5100 ± 150"), P.leerEdad("7800 ± 200")];
  const m = P.recurrenciaEdadesMonteCarlo(ev, { n: 50000 });
  cerca(m.mu.media, (7800 - 1275) / 3, 2, "Edades: media de μ");
  cerca(m.mu.desviacion, Math.sqrt(150 * 150 / 12 + 200 * 200) / 3, 1.5, "Edades: σ de μ");
})();
(function () { // dos edades idénticas N(1000, 100): el orden impuesto da E|Δ| = σ√2·√(2/π)
  const m = P.recurrenciaEdadesMonteCarlo([{ tipo: "normal", media: 1000, sigma: 100 }, { tipo: "normal", media: 1000, sigma: 100 }], { n: 50000 });
  cerca(m.mu.media, 100 * Math.SQRT2 * Math.sqrt(2 / Math.PI), 2, "Edades traslapadas: orden impuesto");
  cerca(m.aceptacion, 0.5, 0.01, "Edades traslapadas: aceptación");
})();

// --- Auditoría: coeficientes verificados contra las tablas originales ---
(function () {
  // Thingbaijam et al. (2017), tabla 2: log D = a + b·Mw
  const D = { R: [-3.156, 0.451, 0.149], SZ: [-4.226, 0.552, 0.171], N: [-4.967, 0.693, 0.195], SS: [-4.032, 0.558, 0.227] };
  for (const t in D) { const c = P.TMG17[t].AD; assert.deepStrictEqual([c.a, c.b, c.s], D[t]); ok++; }
  // Leonard (2010), tabla 6
  const L = { RA: { DS: [1.0, 4.00], SS: [1.0, 3.99], SCR: [1.0, 4.19] }, RLD: { DS: [1.67, 4.24], SS: [1.67, 4.17], SCR: [1.67, 4.32] }, SRL: { DS: [1.52, 4.40], SS: [1.52, 4.33], SCR: [1.67, 4.32] } };
  for (const p in L) for (const c in L[p]) { assert.deepStrictEqual([P.L10[p][c].a, P.L10[p][c].b], L[p][c]); ok++; }
  // Leonard (2010): la tabla 6 y el resto del artículo no coinciden en SRL. Con log SRL = 1.1·log RLD − 0.275 y la relación
  // en RLD sale la constante del texto; con la tabla 5 (log M0 = 2.27·log SRL + b, SRL en m, Mw = (log M0 − 9.05)/1.5), también.
  for (const [c, m0] of [["DS", 9.25], ["SS", 9.15]]) {
    const k = P.L10.SRL[c], rld = P.L10.RLD[c];
    cerca(rld.a * 0.275 / 1.1 + rld.b, k.bTexto, 0.01, "L10 SRL " + c + " desde RLD");
    cerca((2.27 * 3 + m0 - 9.05) / 1.5, k.bTexto, 0.03, "L10 SRL " + c + " desde M0");
    assert.ok(k.bTexto - k.b > 0.2); ok++;
    const m = P.magnitudL10("SRL", c, 30, 0, c === "SS" ? "SS" : "R");
    assert.ok(!m.principal && m.estado === "Uso condicionado" && m.avisos.some(a => a.includes(k.bTexto.toFixed(2)) && a.includes((1.52 * Math.log10(30) + k.bTexto).toFixed(2)))); ok++;
  }
  assert.ok(P.magnitudL10("RLD", "DS", 30).principal && !P.magnitudL10("RLD", "DS", 600).principal && !P.magnitudL10("RLD", "SCR", 2).principal && P.magnitudL10("RLD", "SCR", 3).principal); ok++;
  // Coeficientes contra OpenQuake 3 (hazardlib/scalerel): log A y log L o W en función de M, y M en función de log A
  const OQ = { TMG17: { SZ: [-3.292, 0.949, -2.412, 0.583, -0.880, 0.366], SS: [-3.486, 0.942, -2.943, 0.681, -0.543, 0.261], N: [-2.551, 0.808, -1.722, 0.485, -0.829, 0.323], R: [-4.362, 1.049, -2.693, 0.614, -1.669, 0.435] },
    WC94: { ALL: [-3.49, 0.91, 4.07, 0.98, -3.22, 0.69], SS: [-3.42, 0.90, 3.98, 1.02, -3.55, 0.74], R: [-3.99, 0.98, 4.33, 0.90, -2.86, 0.63], N: [-2.87, 0.82, 3.93, 1.02, -2.01, 0.50] } };
  for (const t in OQ.TMG17) { const c = P.TMG17[t]; assert.deepStrictEqual([c.RA.a, c.RA.b, c.RLD.a, c.RLD.b, c.RW.a, c.RW.b], OQ.TMG17[t]); ok++; }
  for (const t in OQ.WC94) { const x = P.WC94_X, m = P.WC94_M; assert.deepStrictEqual([x.RA[t].a, x.RA[t].b, m.RA[t].a, m.RA[t].b, x.SRL[t].a, x.SRL[t].b], OQ.WC94[t]); ok++; }
  // Moss et al. (2022): AD–M de inversas en la trinchera
  const r = P.magnitudDesdeTrinchera(1.1, { tipo: "R" });
  assert.strictEqual(r.fuenteAD, "M22"); assert.strictEqual(r.coef.a, -2.87); assert.strictEqual(r.coef.b, 0.416); ok += 3;
  assert.strictEqual(P.magnitudDesdeTrinchera(1.1, { tipo: "N" }).fuenteAD, "WC94"); ok++;
  // Leonard: rango de SRL en rumbo hasta 65 km; RLD hasta 45 km
  assert.ok(!P.magnitudL10("SRL", "SS", 55).avisos.some(a => /fuera|régimen/.test(a))); ok++;
  assert.ok(P.magnitudL10("RLD", "SS", 55).avisos.some(a => /régimen/.test(a))); ok++;
  // SCR con rumbo avisa; subducción nunca usa Leonard
  assert.ok(P.magnitudL10("RA", "SCR", 100, 0, "SS").avisos.some(a => /2014/.test(a))); ok++;
  assert.ok(!P.magnitudes({ RA: 5000 }, "SZ", { scr: true }).some(r => r.ref === "L10")); ok++;
})();

console.log(`Todas las pruebas pasaron (${ok} comprobaciones).`);

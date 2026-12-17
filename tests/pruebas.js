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
assert.ok(P.magnitudL10("SRL", "SS", 100).avisos.some(a => a.includes("45 km"))); ok++;

// --- Hanks y Bakun (2002): continuidad en A = 537 km², M ≈ 6.71 ---
cerca(P.magnitudHB02(537).M, 6.71, 0.01, "HB02 rama baja en 537");
cerca(P.magnitudHB02(537.0001).M, 6.71, 0.01, "HB02 rama alta en 537");
cerca(P.magnitudHB02(10000).M, (4 / 3) * 4 + 3.07, 1e-9, "HB02 10000 km²");

// --- Selección de relaciones ---
const tipos = P.magnitudes({ RA: 500 }, "SS", false).map(r => r.ref).sort();
assert.deepStrictEqual(tipos, ["HB02", "L10", "WC94"]); ok++;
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

console.log(`Todas las pruebas pasaron (${ok} comprobaciones).`);

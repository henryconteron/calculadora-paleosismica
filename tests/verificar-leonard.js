/* Compara las relaciones longitud superficial–magnitud con rupturas reales. Necesita internet: node tests/verificar-leonard.js
   Datos: catálogo de Lavrentiadis, Wang, Abrahamson, Bozorgnia y Goulet (2022, GIRS 2022-09), que reúne sismos de FDHI,
   Wells y Coppersmith (1994) y Baize et al. (2020). No se copia aquí porque su repositorio tiene licencia GPL-3. */
"use strict";
const P = require("../js/calc.js"), URL = "https://raw.githubusercontent.com/NHR3-UCLA/LWABC22_SRL_model/main/Data/flatfiles/event_rupture_length_augmented.csv";
(async () => {
  const [cab, ...filas] = (await (await fetch(URL)).text()).trim().split(/\r?\n/).map((l) => l.split(","));
  const datos = filas.map((f) => Object.fromEntries(cab.map((c, i) => [c, f[i]]))).map((r) => ({ L: +r.event_len, M: +r.magnitude, sof: +r.sof, falta: +r.flag_missing })).filter((r) => r.L > 0 && r.M > 0 && !r.falta);
  const ds = datos.filter((r) => Math.abs(r.sof) >= 0.5 && r.L > 5 && r.L <= 500), ss = datos.filter((r) => Math.abs(r.sof) < 0.5 && r.L >= 3.4 && r.L <= 65);
  const linea = (nombre, v, f) => { const e = v.map((r) => r.M - f(r)), m = e.reduce((a, b) => a + b, 0) / e.length, s = Math.sqrt(e.reduce((a, b) => a + (b - m) ** 2, 0) / (e.length - 1)); console.log(nombre.padEnd(46), "n = " + e.length, "media", m.toFixed(2), "±", (s / Math.sqrt(e.length)).toFixed(2), "desv.", s.toFixed(2)); return m; };
  const k = P.L10.SRL, log = Math.log10, wc = (t) => (r) => P.WC94_M.SRL[t].a + P.WC94_M.SRL[t].b * log(r.L);
  const a = linea("Leonard DS, texto y tabla 5", ds, (r) => k.DS.a * log(r.L) + k.DS.b), b = linea("Leonard DS, tabla 6", ds, (r) => k.DS.a * log(r.L) + k.DS.bTabla6);
  linea("Wells y Coppersmith DS (inversa o normal)", ds, (r) => wc(r.sof > 0 ? "R" : "N")(r));
  linea("Leonard rumbo, texto y tabla 5", ss, (r) => k.SS.a * log(r.L) + k.SS.b); linea("Leonard rumbo, tabla 6", ss, (r) => k.SS.a * log(r.L) + k.SS.bTabla6); linea("Wells y Coppersmith rumbo", ss, wc("SS"));
  if (!(Math.abs(a) < 0.1 && b > 0.15)) process.exit(1);
})();

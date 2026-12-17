/* Interfaz de la calculadora paleosísmica. La lógica está en calc.js. */
(function () {
  "use strict";
  var P = window.Paleo;

  function $(id) { return document.getElementById(id); }
  function num(id) {
    var v = parseFloat(String($(id).value).replace(",", "."));
    return isFinite(v) ? v : NaN;
  }
  function f(x, d) { return (x === null || !isFinite(x)) ? "—" : x.toFixed(d); }
  function sig(x) {
    if (x === null || !isFinite(x)) return "—";
    if (x === 0) return "0";
    var a = Math.abs(x);
    if (a >= 100) return String(Math.round(x));
    if (a >= 10) return x.toFixed(1);
    if (a >= 1) return x.toFixed(2);
    return x.toPrecision(2);
  }
  function exp(x) {
    if (!isFinite(x)) return "—";
    var e = Math.floor(Math.log10(x));
    return (x / Math.pow(10, e)).toFixed(2) + " × 10<sup>" + e + "</sup>";
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // Pestañas
  document.querySelectorAll(".pestanas button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".pestanas button").forEach(function (x) { x.classList.remove("activa"); });
      document.querySelectorAll(".panel").forEach(function (x) { x.classList.remove("activo"); });
      b.classList.add("activa");
      $(b.dataset.panel).classList.add("activo");
    });
  });

  // ---------------- Magnitud ----------------
  function calcMagnitud() {
    var tipo = $("m-tipo").value;
    var scr = $("m-scr").checked;
    var ent = {};
    ["SRL", "RLD", "RW", "RA", "MD", "AD"].forEach(function (p) { ent[p] = num("m-" + p); });
    var res = P.magnitudes(ent, tipo, scr);
    var out = $("m-res");
    if (!res.length) { out.innerHTML = ""; return; }
    var filas = res.map(function (r) {
      var rango = r.sigma !== null
        ? f(r.M - r.sigma, 2) + " – " + f(r.M + r.sigma, 2) + "<br><span class='ec'>±2σ: " + f(r.M - 2 * r.sigma, 2) + " – " + f(r.M + 2 * r.sigma, 2) + "</span>"
        : "—";
      var avisos = r.avisos.map(function (a) { return "<span class='aviso'>" + esc(a) + "</span>"; }).join("");
      return "<tr><td>" + esc(P.NOMBRES[r.param]) + " (" + r.param + ")</td>" +
        "<td>" + esc(P.REFS[r.ref].corta) + "<br><span class='ec'>" + esc(r.ecuacion) + " · " + esc(r.tipo) + "</span>" + avisos + "</td>" +
        "<td class='num grande'>" + f(r.M, 2) + "</td>" +
        "<td class='num'>" + (r.sigma !== null ? f(r.sigma, 2) : "—") + "</td>" +
        "<td class='num'>" + rango + "</td></tr>";
    }).join("");
    var conSigma = res.filter(function (r) { return r.sigma !== null; });
    var resumen = "";
    if (res.length > 1) {
      var ms = res.map(function (r) { return r.M; });
      resumen = "<p>Rango de valores centrales: <b>" + f(Math.min.apply(null, ms), 2) + " – " + f(Math.max.apply(null, ms), 2) + "</b> (" + res.length + " estimaciones" +
        (conSigma.length ? ", " + conSigma.length + " con σ" : "") + ").</p>";
    }
    out.innerHTML = resumen + "<div class='tabla'><table><thead><tr><th>Parámetro</th><th>Relación</th><th>M</th><th>σ</th><th>±1σ</th></tr></thead><tbody>" + filas + "</tbody></table></div>";
  }
  ["m-tipo", "m-scr", "m-SRL", "m-RLD", "m-RW", "m-RA", "m-MD", "m-AD"].forEach(function (id) {
    $(id).addEventListener("input", calcMagnitud);
    $(id).addEventListener("change", calcMagnitud);
  });

  // ---------------- Desde M ----------------
  function calcInversa() {
    var M = num("i-M");
    var res = P.parametrosDesdeM(M, $("i-tipo").value);
    var out = $("i-res");
    if (!res.length) { out.innerHTML = ""; return; }
    if (M < 4.8 || M > 8.1) {
      out.innerHTML = "<p class='aviso'>M fuera del rango de datos de Wells y Coppersmith (1994), 4.8–8.1.</p>";
    } else out.innerHTML = "";
    var filas = res.map(function (r) {
      return "<tr><td>" + esc(P.NOMBRES[r.param]) + " (" + r.param + ")</td>" +
        "<td class='num grande'>" + sig(r.valor) + " " + P.UNIDADES[r.param] + "</td>" +
        "<td class='num'>" + sig(r.menos1s) + " – " + sig(r.mas1s) + "</td>" +
        "<td><span class='ec'>" + esc(r.ecuacion) + " · σ = " + f(r.sigmaLog, 2) + "</span>" +
        (r.noSig ? "<span class='aviso'>No significativa al 95 % según la fuente.</span>" : "") + "</td></tr>";
    }).join("");
    out.innerHTML += "<div class='tabla'><table><thead><tr><th>Parámetro</th><th>Esperado</th><th>±1σ</th><th>Ecuación</th></tr></thead><tbody>" + filas + "</tbody></table></div>";
  }
  ["i-M", "i-tipo"].forEach(function (id) {
    $(id).addEventListener("input", calcInversa);
    $(id).addEventListener("change", calcInversa);
  });

  // ---------------- Momento ----------------
  function calcMomento() {
    var m0 = P.momentoSismico(num("o-L"), num("o-W"), num("o-D"), num("o-mu") * 1e9);
    $("o-res").innerHTML = m0 === null ? "" :
      "<p>M0 = <b>" + exp(m0) + " N·m</b></p><p>Mw = <span class='grande'>" + f(P.mwDesdeM0(m0), 2) + "</span></p>";
  }
  ["o-L", "o-W", "o-D", "o-mu"].forEach(function (id) { $(id).addEventListener("input", calcMomento); });
  $("o-Mw").addEventListener("input", function () {
    var m0 = P.m0DesdeMw(num("o-Mw"));
    $("o-res2").innerHTML = m0 === null ? "" : "<p>M0 = <b>" + exp(m0) + " N·m</b></p>";
  });

  // ---------------- Tasa ----------------
  function calcTasa() {
    var modo = $("t-modo").value;
    $("t-buz-l").hidden = modo !== "vertical";
    var D = num("t-D"), sD = num("t-sD"), E = num("t-E"), sE = num("t-sE");
    var extra = "";
    if (modo === "vertical") {
      var buz = num("t-buz");
      var conv = P.netoDesdeVertical(D, buz);
      if (!conv) { $("t-res").innerHTML = isFinite(D) ? "<p class='aviso'>Ingresa un buzamiento entre 0 y 90°.</p>" : ""; return; }
      var factor = conv.neto / D;
      extra = "<p>Desplazamiento neto según buzamiento: <b>" + sig(conv.neto) + " m</b> · componente horizontal: <b>" + sig(conv.horizontal) + " m</b></p>";
      var rv = P.tasaDeslizamiento(D, sD, E, sE);
      if (rv) extra += "<p>Tasa vertical: " + sig(rv.tasa) + " ± " + sig(rv.sigma) + " mm/a</p>";
      D = conv.neto;
      sD = isFinite(sD) ? sD * factor : sD;
    }
    var r = P.tasaDeslizamiento(D, sD, E, sE);
    if (!r) { $("t-res").innerHTML = extra; return; }
    $("t-res").innerHTML = extra +
      "<p>Tasa de deslizamiento" + (modo === "vertical" ? " neta" : "") + ": <span class='grande'>" + sig(r.tasa) + "</span> ± " + sig(r.sigma) + " mm/a (1σ)</p>" +
      "<p class='nota'>Rango extremo con los límites de ±1σ: " + sig(r.minimo) + " – " + (isFinite(r.maximo) ? sig(r.maximo) : "∞") + " mm/a</p>";
    // Lleva la tasa a la pestaña de recurrencia
    $("r-T").value = r.tasa.toFixed(3);
    $("r-sT").value = r.sigma > 0 ? r.sigma.toFixed(3) : "";
    calcRecTasa();
  }
  ["t-modo", "t-D", "t-sD", "t-E", "t-sE", "t-buz"].forEach(function (id) {
    $(id).addEventListener("input", calcTasa);
    $(id).addEventListener("change", calcTasa);
  });

  // ---------------- Recurrencia ----------------
  function calcRecTasa() {
    var r = P.recurrenciaPorTasa(num("r-D"), num("r-sD"), num("r-T"), num("r-sT"));
    $("r-res").innerHTML = r === null ? "" :
      "<p>Intervalo de recurrencia: <span class='grande'>" + sig(r.intervalo) + "</span> ± " + sig(r.sigma) + " años (1σ)</p>";
  }
  ["r-D", "r-sD", "r-T", "r-sT"].forEach(function (id) { $(id).addEventListener("input", calcRecTasa); });

  $("r-edades").addEventListener("input", function () {
    var edades = $("r-edades").value.split(/[\s,;]+/).map(function (x) { return parseFloat(x); });
    var r = P.recurrenciaPorEventos(edades);
    if (!r) { $("r-res2").innerHTML = ""; return; }
    var html = "<p>Intervalo medio: <span class='grande'>" + sig(r.media) + "</span> años (" + (r.intervalos.length + 1) + " eventos)</p>" +
      "<p class='nota'>Intervalos individuales: " + r.intervalos.map(sig).join(", ") + " años</p>";
    if (r.desviacion !== null) {
      html += "<p>Desviación estándar: " + sig(r.desviacion) + " años · coeficiente de variación: " + f(r.cov, 2) +
        " <span class='nota'>(&lt; 1 más periódico, ≈ 1 aleatorio, &gt; 1 agrupado)</span></p>";
    }
    html += "<p class='nota'>Evento más reciente: " + sig(r.ultimo) + " años AP, que equivale a " + f(r.ultimo / r.media, 2) + " veces el intervalo medio.</p>";
    $("r-res2").innerHTML = html;
  });

  // ---------------- Referencias ----------------
  $("lista-refs").innerHTML = Object.keys(P.REFS).map(function (k) {
    var r = P.REFS[k];
    return "<li>" + esc(r.completa) + " <a href='" + r.doi + "' target='_blank' rel='noopener'>DOI</a></li>";
  }).join("");

  calcInversa();
})();

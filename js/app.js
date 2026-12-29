/* Interfaz de la calculadora paleosísmica. Los cálculos están en calc.js y los gráficos en graficos.js. */
(function () {
  "use strict";
  var P = window.Paleo, G = window.Graficos;
  var ANIO = new Date().getFullYear();

  // ---------------------------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------------------------
  function $(id) { return document.getElementById(id); }
  function num(id) {
    var e = $(id);
    if (!e) return NaN;
    var v = parseFloat(String(e.value).replace(",", "."));
    return isFinite(v) ? v : NaN;
  }
  function f(x, d) { return (x === null || x === undefined || !isFinite(x)) ? "—" : x.toFixed(d); }
  function sig(x) {
    if (x === null || x === undefined || !isFinite(x)) return "—";
    if (x === 0) return "0";
    var a = Math.abs(x);
    if (a >= 100) return String(Math.round(x));
    if (a >= 10) return x.toFixed(1);
    if (a >= 1) return x.toFixed(2);
    return x.toPrecision(2);
  }
  function cient(x, html) {
    if (!isFinite(x) || x <= 0) return "—";
    var e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    if (m >= 9.995) { m /= 10; e += 1; }
    return html ? m.toFixed(2) + " × 10<sup>" + e + "</sup>" : m.toFixed(2) + "e" + e;
  }
  function pct(p) {
    if (p === null || !isFinite(p)) return "—";
    var v = p * 100;
    return (v >= 0.1 ? v.toFixed(1) : v.toPrecision(2)) + " %";
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function demorar(fn, ms) {
    var t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }
  function escuchar(ids, fn) {
    ids.forEach(function (id) {
      var e = typeof id === "string" ? $(id) : id;
      if (!e) return;
      e.addEventListener("input", fn);
      e.addEventListener("change", fn);
    });
  }
  function avisoBoton(boton, texto) {
    var original = boton.textContent;
    boton.textContent = texto;
    setTimeout(function () { boton.textContent = original; }, 1400);
  }
  function copiar(texto, boton) {
    function respaldo() {
      var t = document.createElement("textarea");
      t.value = texto; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); avisoBoton(boton, "Copiado"); } catch (e) { avisoBoton(boton, "No se pudo copiar"); }
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () { avisoBoton(boton, "Copiado"); }, respaldo);
    } else respaldo();
  }
  function descargar(nombre, texto) {
    var blob = new Blob(["\ufeff" + texto], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function csvCelda(v) {
    var s = String(v === null || v === undefined ? "" : v);
    return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function tabla(cabecera, filas) {
    return "<thead><tr>" + cabecera.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>" +
      filas.map(function (fila) { return "<tr>" + fila.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>";
  }
  function marcarInvalido(id, malo) { var e = $(id); if (e) e.classList.toggle("invalido", !!malo); }

  // ---------------------------------------------------------------------------
  // Pestañas
  // ---------------------------------------------------------------------------
  function abrir(panel, sinPaso) {
    document.querySelectorAll(".pestanas button").forEach(function (x) {
      var activo = x.dataset.panel === panel;
      x.classList.toggle("activa", activo);
      x.tabIndex = activo ? 0 : -1;
      x.setAttribute("aria-selected", activo ? "true" : "false");
      if (activo) setTimeout(function () { var c = x.parentElement; c.scrollLeft = x.offsetLeft - c.offsetLeft - (c.clientWidth - x.offsetWidth) / 2; }, 0);
    });
    var cambia = !$(panel).classList.contains("activo");
    document.querySelectorAll(".panel").forEach(function (x) { x.classList.toggle("activo", x.id === panel); });
    vista("detalle", panel, sinPaso);
    if (cambia && !sinPaso && !cargando) window.scrollTo(0, 0);
  }
  // Tres vistas: inicio (fichas), ficha (una pregunta) y detalle (todas las secciones). Entrar a una ficha
  // o al detalle suma un paso al historial, así el botón «atrás» del celular vuelve a donde estabas.
  function vista(cual, ancla, sinPaso) {
    var antes = document.body.dataset.vista, igual = antes === cual && cual !== "ficha";
    document.body.dataset.vista = cual;
    document.dispatchEvent(new CustomEvent("vista", { detail: cual }));
    if (sinPaso || !history.pushState) return;
    if (cargando && desdeEnlace) return;
    if (igual || cargando) history.replaceState(null, "", "#" + ancla);
    else { history.pushState(null, "", "#" + ancla); window.scrollTo(0, 0); }
  }
  var cargando = true;
  document.querySelectorAll(".pestanas button").forEach(function (b) {
    var panel = b.dataset.panel;
    b.id = "tab-" + panel;
    b.tabIndex = b.getAttribute("aria-selected") === "true" ? 0 : -1;
    b.setAttribute("aria-controls", panel);
    $(panel).setAttribute("aria-labelledby", b.id);
    b.addEventListener("click", function () { abrir(panel); });
    b.addEventListener("keydown", function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var tabs = b.parentNode.querySelectorAll("[role=tab]"), i = Array.prototype.indexOf.call(tabs, b);
      switch (ev.key) {
        case "ArrowRight": i = (i + 1) % tabs.length; break;
        case "ArrowLeft": i = (i + tabs.length - 1) % tabs.length; break;
        case "Home": i = 0; break;
        case "End": i = tabs.length - 1; break;
        default: return;
      }
      ev.preventDefault();
      abrir(tabs[i].dataset.panel);
      tabs[i].focus();
    });
  });

  // ---------------------------------------------------------------------------
  // Widgets de distribución (normal o uniforme)
  // ---------------------------------------------------------------------------
  document.querySelectorAll(".dist").forEach(function (d) {
    var p = d.dataset.prefijo, u = d.dataset.unidad;
    d.innerHTML =
      "<div class='dist-cab'><span>" + esc(d.dataset.nombre) + " (" + esc(u) + ")</span>" +
      "<select id='" + p + "-tipo' aria-label='Distribución'><option value='normal'>Normal</option><option value='uniforme'>Uniforme</option></select></div>" +
      "<div class='dist-campos'>" +
      "<label class='campo'><span id='" + p + "-e1'>Media</span><input type='number' id='" + p + "-1' step='any' inputmode='decimal'></label>" +
      "<label class='campo'><span id='" + p + "-e2'>± 1σ</span><input type='number' id='" + p + "-2' step='any' min='0' inputmode='decimal'></label>" +
      "</div>";
    $(p + "-tipo").addEventListener("change", function () {
      var uni = this.value === "uniforme";
      $(p + "-e1").textContent = uni ? "Mínimo" : "Media";
      $(p + "-e2").textContent = uni ? "Máximo" : "± 1σ";
    });
  });
  // Devuelve { dist, error } con la distribución leída del widget.
  function leerDist(p) {
    var tipo = $(p + "-tipo").value, a = num(p + "-1"), b = num(p + "-2");
    marcarInvalido(p + "-1", false); marcarInvalido(p + "-2", false);
    if (!isFinite(a)) return { dist: null };
    if (tipo === "uniforme") {
      if (!isFinite(b) || b <= a || a < 0) { marcarInvalido(p + "-2", true); return { dist: null, error: "El máximo debe ser mayor que el mínimo, y ambos positivos." }; }
      return { dist: { tipo: "uniforme", min: a, max: b } };
    }
    if (a <= 0) { marcarInvalido(p + "-1", true); return { dist: null, error: "La media debe ser positiva." }; }
    if (isFinite(b) && b < 0) { marcarInvalido(p + "-2", true); return { dist: null, error: "σ no puede ser negativa." }; }
    if (!isFinite(b) || b === 0) return { dist: { tipo: "fijo", valor: a } };
    return { dist: { tipo: "normal", media: a, sigma: b } };
  }
  function textoDist(d, u) {
    if (!d) return "—";
    if (d.tipo === "uniforme") return "U(" + sig(d.min) + ", " + sig(d.max) + ") " + u;
    if (d.tipo === "normal") return sig(d.media) + " ± " + sig(d.sigma) + " " + u;
    return sig(d.valor) + " " + u;
  }
  function textoResumen(r, u, dec) {
    return "mediana " + f(r.mediana, dec) + " " + u + "; 68 %: " + f(r.p16, dec) + "–" + f(r.p84, dec) + "; 95 %: " + f(r.p025, dec) + "–" + f(r.p975, dec);
  }
  function bloqueResumen(r, u, dec, titulo) {
    return "<div class='cifras'>" +
      "<div class='cifra'><span>" + titulo + " (mediana)</span><b>" + f(r.mediana, dec) + " <small>" + u + "</small></b></div>" +
      "<div class='cifra'><span>Intervalo 68 %</span><b>" + f(r.p16, dec) + " – " + f(r.p84, dec) + "</b></div>" +
      "<div class='cifra'><span>Intervalo 95 %</span><b>" + f(r.p025, dec) + " – " + f(r.p975, dec) + "</b></div>" +
      "<div class='cifra'><span>Media ± σ</span><b>" + f(r.media, dec) + " ± " + f(r.desviacion, dec) + "</b></div>" +
      "</div>";
  }
  function histogramaMC(cont, r, u) {
    var o = r.ordenado;
    var lo = P.percentil(o, 0.002), hi = P.percentil(o, 0.998);
    var bins = P.histograma(o, 50, lo, hi);
    G.histograma(cont, bins, [
      { x: r.p025, texto: "2.5 %", clase: "punteado" },
      { x: r.mediana, texto: "mediana" },
      { x: r.p975, texto: "97.5 %", clase: "punteado" }
    ], u);
  }

  // ---------------------------------------------------------------------------
  // Magnitud
  // ---------------------------------------------------------------------------
  var REF_CORTA = { WC94: "WC94", L10: "L10", HB02: "HB02", TMG17: "TMG17" };
  var ultimoMag = [];
  $("m-entradas").innerHTML = P.PARAMS.map(function (p) {
    return "<div class='campo-doble'><span><b>" + p + "</b>" + esc(P.NOMBRES[p]) + " (" + P.UNIDADES[p] + ")</span>" +
      "<input type='number' id='m-" + p + "' min='0' step='any' inputmode='decimal' aria-label='" + esc(P.NOMBRES[p]) + "'>" +
      "<input type='number' id='m-" + p + "-s' min='0' step='any' inputmode='decimal' placeholder='± 1σ' aria-label='Incertidumbre de " + p + "'></div>";
  }).join("");
  // El dibujo señala la medida que se está escribiendo, y tocar una medida lleva a su campo.
  function paramDe(e) { var m = /^m-([A-Z]+)(-s)?$/.exec(e.id || ""); return m ? m[1] : null; }
  $("m-entradas").addEventListener("focusin", function (ev) { Bloque.marcar($("m-bloque"), paramDe(ev.target)); });
  $("m-entradas").addEventListener("focusout", function () { Bloque.marcar($("m-bloque"), null); });
  $("m-bloque").addEventListener("click", function (ev) { var g = ev.target.closest(".cota"); if (g) $("m-" + g.dataset.p).focus(); });
  function dibujarBloque(tipo, ent) {
    var v = {};
    Object.keys(ent).forEach(function (p) { v[p] = { v: ent[p].v, texto: Number(ent[p].v.toPrecision(5)) + " " + P.UNIDADES[p] }; });
    Bloque.dibujar($("m-bloque"), { tipo: tipo, valores: v, foco: paramDe(document.activeElement || {}) });
  }

  function relacionesAplicables(tipo, scr) {
    var t = [];
    if (P.WC94_M.SRL[tipo]) t.push("Wells y Coppersmith (1994)");
    if (P.TMG17[tipo]) t.push("Thingbaijam et al. (2017)");
    if (tipo !== "SZ" && (scr || tipo === "SS" || tipo === "R" || tipo === "N")) t.push("Leonard (2010)");
    if (tipo === "SS" && !scr) t.push("Hanks y Bakun (2002)");
    return t;
  }

  function origenDato(r) {
    if (r.param === "AD") return r.ref === "TMG17" ? "Promedio en el plano de falla" : "Promedio superficial";
    if (r.ref === "TMG17") return "Modelo de falla finita";
    return P.NOMBRES[r.param];
  }
  function sigmaTexto(x) {
    if (x == null || !isFinite(x)) return "—";
    return x === 0 ? "0" : String(Number(x.toPrecision(3)));
  }
  var ESCENARIO = "https://henryconteron.github.io/escenario-sismico/";
  function calcMagnitud() {
    var tipo = $("m-tipo").value, scr = $("m-scr").checked;
    var usar = {};
    ["WC94", "L10", "HB02", "TMG17"].forEach(function (r) { usar[r] = $("m-usar-" + r).checked; });
    $("m-aplica").textContent = "Para este tipo de falla aplican: " + relacionesAplicables(tipo, scr).join(", ") + "." +
      (tipo === "SZ" ? " Para interfase de subducción solo hay relaciones de Thingbaijam et al. (2017) y usan RLD, RW, RA y AD." : "");
    var ent = {}, errores = [], origen = $("m-origen").value;
    P.PARAMS.forEach(function (p) {
      var id = "m-" + p, v = num(id), s = num(id + "-s");
      var invalido = v <= 0 || $(id).validity.badInput;
      var malError = s < 0 || $(id + "-s").validity.badInput;
      marcarInvalido(id, invalido);
      marcarInvalido(id + "-s", malError);
      if (invalido || malError) {
        errores.push(p + " excluido. Usa una medida positiva y una σ no negativa.");
      } else if (v > 0) ent[p] = { v: v, s: s };
    });
    dibujarBloque(tipo, ent);
    $("m-origen-campo").hidden = !ent.AD;
    var res = P.magnitudes(ent, tipo, { scr: scr, usar: usar, origenAD: origen });
    Object.keys(ent).forEach(function (p) {
      if (res.some(function (r) { return r.param === p; })) return;
      if (p === "AD" && !origen) errores.push("Elige el origen de AD antes de estimar la magnitud.");
      else if (p === "AD" && origen === "puntual") errores.push("Una medida local, como la de una trinchera, va en «Un desplazamiento». No se usa como AD.");
      else errores.push(p + " sin relación compatible con el mecanismo, el dato y las fuentes seleccionadas.");
    });
    $("m-alerta").textContent = errores.join(" ");
    $("m-alerta").hidden = !errores.length;
    ultimoMag = res;
    $("m-salida").hidden = !res.length;
    var principales = res.filter(function (r) { return r.principal; });
    $("m-principales").hidden = !principales.length;
    var ms = principales.map(function (r) { return r.M; });
    var lo = Math.min.apply(null, ms), hi = Math.max.apply(null, ms);
    var rango = ms.length ? f(lo, 2) + (ms.length > 1 ? " – " + f(hi, 2) : "") : "Sin estimaciones principales";
    $("m-resumen").innerHTML = "<div class='cifras'>" +
      "<div class='cifra'><span>Magnitud de momento</span><b>" + rango + "</b></div>" +
      "<div class='cifra'><span>Estimaciones principales</span><b>" + ms.length + "</b></div></div>" +
      (res.length > ms.length ? "<p class='aviso'>" + (res.length - ms.length) + " solo para consulta. Revisa el motivo en la tabla.</p>" : "") +
      "<p class='nota'>El rango muestra diferencias entre relaciones. No se promedian estimaciones correlacionadas.</p>" +
      (ms.length && lo >= 4 && hi <= 9.5 ? "<div class='acciones'><a class='boton suave' id='m-escenario' target='_blank' rel='noopener' href='" + ESCENARIO + "?mw=" + ((lo + hi) / 2).toFixed(1) + "'>Ver la sacudida de un sismo de " + f((lo + hi) / 2, 1) + "</a></div>" +
        "<p class='nota'>Abre el escenario sísmico con el centro de ese rango. Allí eliges la falla y el lugar.</p>" : "");
    G.bosque($("m-bosque"), principales.map(function (r) {
      return { etiqueta: REF_CORTA[r.ref] + " · " + r.param + " (" + r.tipo + ")", M: r.M, sigma: r.sigmaVisible, clase: "s-" + r.ref, sinSigma: r.sigmaReg === null };
    }));
    var sel = $("m-reg-param"), previo = sel.value;
    var params = P.PARAMS.filter(function (p) { return principales.some(function (r) { return r.param === p; }); });
    sel.innerHTML = params.map(function (p) { return "<option value='" + p + "'>" + esc(P.NOMBRES[p]) + " (" + P.UNIDADES[p] + ")</option>"; }).join("");
    if (params.includes(previo)) sel.value = previo;
    graficarRegresion();

    var filas = res.map(function (r) {
      var av = r.avisos.map(function (a) { return "<span class='aviso'>" + esc(a) + "</span>"; }).join("");
      return [
        esc(r.param) + "<br>" + esc(origenDato(r)) + "<br>" + esc(r.estado),
        esc(P.REFS[r.ref].corta) + "<br><span class='ec'>" + esc(r.ecuacion) + " · " + esc(r.tipo) + "</span>" + av,
        "<b class='grande'>" + f(r.M, 2) + "</b>",
        sigmaTexto(r.sigmaReg),
        isFinite(num("m-" + r.param + "-s")) ? sigmaTexto(r.sigmaEnt) : "—",
        r.incertidumbre + (r.sigmaTotal === null ? "" : " " + sigmaTexto(r.sigmaTotal)),
        r.sigmaVisible === null ? "—" : f(r.M - 2 * r.sigmaVisible, 2) + " – " + f(r.M + 2 * r.sigmaVisible, 2)
      ];
    });
    $("m-tabla").innerHTML = tabla(["Dato y uso", "Relación", "M", "σ reg.", "σ entrada", "Incertidumbre", "±2σ"], filas);
  }
  function graficarRegresion() {
    var p = $("m-reg-param").value, tipo = $("m-tipo").value;
    var rs = ultimoMag.filter(function (r) { return r.principal && r.param === p; });
    if (!rs.length) { $("m-reg").innerHTML = ""; return; }
    var x = num("m-" + p), sx = num("m-" + p + "-s");
    var xmin = x / 4, xmax = x * 4;
    rs.forEach(function (r) { if (r.rangoX) { xmin = Math.min(xmin, r.rangoX[0]); xmax = Math.max(xmax, r.rangoX[1]); } });
    var curvas = rs.map(function (r) {
      return {
        etiqueta: P.REFS[r.ref].corta + (r.ref === "L10" ? " (" + r.tipo + ")" : ""),
        puntos: P.curva(r.ref, p, r.ref === "HB02" ? tipo : r.tipo, xmin, xmax, 80),
        sigma: r.sigmaReg, clase: "s-" + r.ref, rango: r.rangoX
      };
    });
    G.regresion($("m-reg"), curvas, {
      x: x, sx: isFinite(sx) ? sx : 0,
      estimaciones: rs.map(function (r) { return { M: r.M, sigma: r.sigmaVisible, clase: "s-" + r.ref }; })
    }, P.NOMBRES[p] + " (" + P.UNIDADES[p] + ")");
  }
  function textoMagnitud() {
    var tipo = $("m-tipo").value;
    var l = ["Magnitud a partir de la ruptura · tipo de falla: " + P.TIPOS[tipo] + ($("m-scr").checked ? " (SCR)" : "")];
    if ($("m-alerta").textContent) l.push($("m-alerta").textContent);
    ultimoMag.forEach(function (r) {
      var id = "m-" + r.param, sx = num(id + "-s");
      l.push([r.estado, P.REFS[r.ref].corta, r.tipo, origenDato(r),
        r.param + " = " + num(id) + (isFinite(sx) ? " ± " + sx : "") + " " + P.UNIDADES[r.param],
        r.ecuacion, "M = " + f(r.M, 2), r.incertidumbre,
        "σ reg. " + sigmaTexto(r.sigmaReg), "σ entrada " + sigmaTexto(isFinite(sx) ? r.sigmaEnt : null),
        "σ total " + sigmaTexto(r.sigmaTotal)].concat(r.avisos).join(" · "));
    });
    return l.join("\n");
  }
  $("m-copiar").addEventListener("click", function () { copiar(textoMagnitud(), this); });
  $("m-csv").addEventListener("click", function () {
    var filas = [["parametro", "valor", "sigma_valor", "unidad", "relacion", "tipo", "ecuacion", "M", "sigma_reg", "sigma_entrada", "sigma_total", "incertidumbre", "origen", "uso", "avisos", "mecanismo", "datos_excluidos"]];
    ultimoMag.forEach(function (r) {
      var id = "m-" + r.param, sx = num(id + "-s");
      filas.push([r.param, num(id), isFinite(sx) ? sx : "", P.UNIDADES[r.param], P.REFS[r.ref].corta, r.tipo,
        r.ecuacion, r.M, r.sigmaReg ?? "", isFinite(sx) ? r.sigmaEnt : "", r.sigmaTotal ?? "",
        r.incertidumbre, origenDato(r), r.estado, r.avisos.join(" | "), P.TIPOS[$("m-tipo").value], $("m-alerta").textContent]);
    });
    descargar("magnitud.csv", filas.map(function (x) { return x.map(csvCelda).join(","); }).join("\n"));
  });
  $("m-ejemplo").addEventListener("click", function () {
    // Landers 1992 (Mw 7.3): valores de referencia aproximados para probar la herramienta.
    $("m-tipo").value = "SS"; $("m-scr").checked = false;
    var v = { SRL: [85, 5], RLD: [], RW: [], RA: [], MD: [6.0, 0.5], AD: [] };
    P.PARAMS.forEach(function (p) { $("m-" + p).value = v[p][0] || ""; $("m-" + p + "-s").value = v[p][1] || ""; });
    marcarEjemplos(["m-SRL","m-SRL-s","m-MD","m-MD-s"], true);
    calcMagnitud();
  });
  escuchar(["m-tipo", "m-origen", "m-scr", "m-usar-WC94", "m-usar-L10", "m-usar-HB02", "m-usar-TMG17"], calcMagnitud);
  P.PARAMS.forEach(function (p) { escuchar(["m-" + p, "m-" + p + "-s"], calcMagnitud); });
  escuchar(["m-reg-param"], graficarRegresion);

  // ---------------------------------------------------------------------------
  // Desde M
  // ---------------------------------------------------------------------------
  function calcInversa() {
    var M = num("i-M"), tipo = $("i-tipo").value;
    marcarInvalido("i-M", isFinite(M) && (M < 4 || M > 9.6));
    var res = P.parametrosDesdeM(M, tipo);
    $("i-salida").hidden = !res.length;
    $("i-tabla").innerHTML = tabla(["Parámetro", "Fuente", "Esperado", "±1σ", "Ecuación"], res.map(function (r) {
      var notas = (r.noSig ? "<span class='aviso'>No significativa al 95 % según la fuente.</span>" : "") +
        (r.fuera ? "<span class='aviso'>M fuera del rango de datos de la regresión.</span>" : "");
      return [esc(origenDato(r)) + " (" + r.param + ")", esc(P.REFS[r.ref].corta) + notas,
        "<b>" + sig(r.valor) + "</b> " + P.UNIDADES[r.param], sig(r.menos1s) + " – " + sig(r.mas1s),
        "<span class='ec'>" + esc(r.ecuacion) + " · σ = " + r.sigmaLog + "</span>"];
    }));
  }
  $("i-copiar").addEventListener("click", function () {
    var M = num("i-M"), tipo = $("i-tipo").value;
    copiar(["Parámetros esperados para Mw " + M + " · " + P.TIPOS[tipo]].concat(P.parametrosDesdeM(M, tipo).map(function (r) {
      return origenDato(r) + " · " + r.param + " (" + P.REFS[r.ref].corta + "): " + sig(r.valor) + " " + P.UNIDADES[r.param] + " [±1σ: " + sig(r.menos1s) + "–" + sig(r.mas1s) + "]" + (r.noSig ? " · No significativa" : "") + (r.fuera ? " · Extrapolación" : "");
    })).join("\n"), this);
  });
  escuchar(["i-M", "i-tipo"], calcInversa);

  // ---------------------------------------------------------------------------
  // Momento
  // ---------------------------------------------------------------------------
  var ultimoMom = null;
  function calcMomento() {
    var e = { L: num("o-L"), sL: num("o-L-s"), W: num("o-W"), sW: num("o-W-s"), D: num("o-D"), sD: num("o-D-s"), mu: num("o-mu") * 1e9, smu: num("o-mu-s") * 1e9 };
    ["o-L", "o-W", "o-D", "o-mu"].forEach(function (id) { var v = num(id); marcarInvalido(id, isFinite(v) && v <= 0); });
    ["o-L-s","o-W-s","o-D-s","o-mu-s"].forEach(function (id) { marcarInvalido(id, num(id) < 0); });
    var r = P.momentoConIncertidumbre(e);
    ultimoMom = r;
    $("o-salida").hidden = !r;
    if (!r) return;
    var ic = r.sigmaMw > 0 ? " ± " + f(r.sigmaMw, 2) : "";
    $("o-res").innerHTML = "<div class='cifras'>" +
      "<div class='cifra'><span>Mw</span><b>" + f(r.mw, 2) + ic + "</b></div>" +
      "<div class='cifra'><span>M0 (N·m)</span><b>" + cient(r.m0, true) + "</b></div>" +
      "<div class='cifra'><span>M0 (dyn·cm)</span><b>" + cient(r.m0 * 1e7, true) + "</b></div>" +
      (r.sigmaLogM0 > 0 ? "<div class='cifra'><span>Factor 1σ en M0</span><b>× " + f(Math.pow(10, r.sigmaLogM0), 2) + "</b></div>" : "") +
      "</div><p class='nota'>Área A = " + sig(e.L * e.W) + " km². " + (e.D > 0 ? "Relación D/L = " + cient(e.D / (e.L * 1000), true) + "." : "") + "</p>";
  }
  $("o-copiar").addEventListener("click", function () {
    if (!ultimoMom) return;
    copiar("M0 = " + cient(ultimoMom.m0, false) + " N·m; Mw = " + f(ultimoMom.mw, 2) + (ultimoMom.sigmaMw > 0 ? " ± " + f(ultimoMom.sigmaMw, 2) : "") +
      " (L = " + num("o-L") + " km, W = " + num("o-W") + " km, D = " + num("o-D") + " m, μ = " + num("o-mu") + " GPa)", this);
  });
  function calcAncho() {
    var w = P.anchoDesdeProfundidad(num("o-zt"), num("o-zb"), num("o-buz"));
    $("o-Wcalc").textContent = w ? "W = " + sig(w) + " km" : "Indica tope, base (mayor que el tope) y buzamiento entre 0 y 90°.";
    return w;
  }
  $("o-calcW").addEventListener("click", function () { var w = calcAncho(); if (w) { $("o-W").value = +w.toFixed(2); calcMomento(); } });
  escuchar(["o-zt", "o-zb", "o-buz"], calcAncho);
  escuchar(["o-L", "o-L-s", "o-W", "o-W-s", "o-D", "o-D-s", "o-mu", "o-mu-s"], calcMomento);
  function calcConv() {
    var mw = num("o-Mw"), m0 = P.m0DesdeMw(mw);
    $("o-conv").innerHTML = m0 ? "M0 = " + cient(m0, true) + " N·m = " + cient(m0 * 1e7, true) + " dyn·cm" : "";
  }
  escuchar(["o-Mw"], calcConv);

  // ---------------------------------------------------------------------------
  // Tasa de deslizamiento
  // ---------------------------------------------------------------------------
  var ultimaTasa = null;
  function calcTasa() {
    var vertical = $("t-medida").value === "vertical";
    $("t-buz").hidden = !vertical;
    var D = leerDist("t-D"), E = leerDist("t-E"), B = vertical ? leerDist("t-B") : { dist: null };
    var errores = [D.error, E.error, B.error].filter(Boolean);
    if (vertical && B.dist) {
      var bmax = B.dist.tipo === "uniforme" ? B.dist.max : (B.dist.media || B.dist.valor);
      if (bmax > 90) { errores.push("El buzamiento debe estar entre 0 y 90°."); B.dist = null; }
    }
    var listo = D.dist && E.dist && (!vertical || B.dist);
    $("t-salida").hidden = !listo && !errores.length;
    if (!listo) { $("t-res").innerHTML = errores.map(function (e) { return "<p class='error'>" + esc(e) + "</p>"; }).join(""); $("t-hist").innerHTML = ""; ultimaTasa = null; return; }
    var r = P.tasaMonteCarlo(D.dist, E.dist, { n: +$("t-n").value, semilla: num("t-semilla") || 1, distBuz: vertical ? B.dist : null });
    ultimaTasa = r;
    var html = bloqueResumen(r, "mm/a", 3, "Tasa");
    if (vertical && r.neto) html += "<p class='nota'>Desplazamiento neto: mediana " + f(r.neto.mediana, 2) + " m (95 %: " + f(r.neto.p025, 2) + "–" + f(r.neto.p975, 2) + " m).</p>";
    // Aproximación de primer orden, solo con distribuciones normales o fijas.
    if (D.dist.tipo !== "uniforme" && E.dist.tipo !== "uniforme" && !vertical) {
      var d0 = D.dist.media || D.dist.valor, e0 = E.dist.media || E.dist.valor;
      var pr = P.tasaDeslizamiento(d0, D.dist.sigma, e0, E.dist.sigma);
      html += "<p class='nota'>Primer orden: " + f(pr.tasa, 3) + " ± " + f(pr.sigma, 3) + " mm/a. La diferencia con Monte Carlo muestra la asimetría del cociente.</p>";
    }
    if (r.descartadas) html += "<p class='nota'>" + r.descartadas + " muestras descartadas por buzamiento fuera de 0–90°.</p>";
    html += "<p class='nota'>Entradas: D = " + textoDist(D.dist, "m") + (vertical ? " (separación vertical), δ = " + textoDist(B.dist, "°") : "") + ", t = " + textoDist(E.dist, "ka") + ". N = " + r.n + ".</p>";
    $("t-res").innerHTML = html;
    histogramaMC($("t-hist"), r, "Tasa de deslizamiento (mm/a)");
  }
  var calcTasaDemorada = demorar(calcTasa, 200);
  escuchar(["t-medida", "t-n", "t-semilla", "t-D-tipo", "t-D-1", "t-D-2", "t-E-tipo", "t-E-1", "t-E-2", "t-B-tipo", "t-B-1", "t-B-2"], calcTasaDemorada);
  $("t-copiar").addEventListener("click", function () {
    calcTasa();
    if (!ultimaTasa) return;
    copiar("Tasa de deslizamiento (Monte Carlo, N = " + ultimaTasa.n + "): " + textoResumen(ultimaTasa, "mm/a", 3), this);
  });
  $("t-csv").addEventListener("click", function () {
    calcTasa();
    if (!ultimaTasa) return;
    var o = ultimaTasa.ordenado, paso = Math.max(1, Math.floor(o.length / 100000)), l = ["tasa_mm_a"];
    for (var i = 0; i < o.length; i += paso) l.push(o[i].toPrecision(6));
    descargar("tasa_muestras.csv", l.join("\n"));
  });
  $("t-ejemplo").addEventListener("click", function () {
    $("t-medida").value = "vertical";
    $("t-D-tipo").value = "normal"; $("t-D-1").value = 3; $("t-D-2").value = 0.3;
    $("t-E-tipo").value = "normal"; $("t-E-1").value = 10; $("t-E-2").value = 1;
    $("t-B-tipo").value = "uniforme"; $("t-B-1").value = 40; $("t-B-2").value = 60;
    ["t-D-tipo", "t-E-tipo", "t-B-tipo"].forEach(function (id) { $(id).dispatchEvent(new Event("change")); });
    marcarEjemplos(["t-D-1","t-D-2","t-E-1","t-E-2","t-B-1","t-B-2"], true);
    calcTasa();
  });

  // ---------------------------------------------------------------------------
  // Escarpe: separación vertical y desplazamiento neto desde un perfil
  // ---------------------------------------------------------------------------
  var ultimoEscarpe = null;
  // Conservar los decimales de precisión milimétrica y avisar si parecen millares.
  function avisoDecimal(id, soloAnio) {
    var ambiguo = $(id).value.split(/\r?\n/).some(function (linea) {
      var dato = soloAnio ? linea.trim().split(/[;\s]/)[0] : linea;
      return /(?:^|[;\s])[+-]?[1-9]\d{0,2}\.\d{3}(?=$|[;,\s])/.test(dato);
    });
    return ambiguo ? "Se interpretó el punto como decimal. Escribe los miles sin separador." : "";
  }
  function calcEscarpe() {
    var errores = [], perfil = P.leerPerfil($("s-perfil").value, errores);
    var r0 = [num("s-i0"), num("s-i1")], r1 = [num("s-d0"), num("s-d1")], rc = [num("s-c0"), num("s-c1")];
    var buz = num("s-buz"), sbuz = num("s-buz-s");
    marcarInvalido("s-buz", isFinite(buz) && (buz <= 0 || buz > 90));
    $("s-usar").hidden = true; ultimoEscarpe = null;
    if (errores.length) {
      $("s-res").innerHTML = "<p class='error'>" + esc(errores.join(" ")) + " Revisa el perfil completo.</p>";
      $("s-graf").innerHTML = "";
      return;
    }
    marcarInvalido("s-buz-s", sbuz < 0);
    if (sbuz < 0) {
      $("s-res").innerHTML = "<p class='error'>La σ del buzamiento debe ser no negativa.</p>";
      $("s-graf").innerHTML = "";
      return;
    }
    var listo = perfil.length >= 4 && r0.every(isFinite) && r1.every(isFinite);
    var alt = num("s-alt");
    marcarInvalido("s-alt", alt <= 0);
    if (!listo && !$("s-perfil").value.trim() && alt > 0 && buz > 0 && buz <= 90) {
      var directo = P.netoDesdeSeparacion(alt, buz, 0);
      if (!directo) {
        $("s-res").innerHTML = "<p class='error'>El buzamiento es demasiado pequeño para convertir la separación.</p>";
        $("s-graf").innerHTML = "";
        return;
      }
      ultimoEscarpe = { directo: directo, vs: alt, buz: buz };
      $("s-graf").innerHTML = "";
      $("s-res").innerHTML = "<div class='cifras'><div class='cifra destacada'><span>Desplazamiento neto D</span><b>" + f(directo.neto, 2) + " <small>m</small></b></div>" +
        "<div class='cifra'><span>Componente horizontal</span><b>" + f(directo.horizontal, 2) + " <small>m</small></b></div></div>" +
        "<p class='nota'>D = VS / sen δ, con el terreno casi plano a ambos lados. Con un perfil también salen la pendiente del terreno y el intervalo.</p>" +
        (sbuz > 0 ? "<p class='aviso'>Sin perfil, la incertidumbre del buzamiento no se propaga.</p>" : "");
      $("s-usar").hidden = false;
      return;
    }
    if (!listo) {
      $("s-res").innerHTML = $("s-perfil").value.trim() && perfil.length < 4 ? "<p class='error'>El perfil necesita al menos 4 puntos con dos números por línea.</p>" : "";
      $("s-graf").innerHTML = ""; return;
    }
    var dBuz = buz > 0 && buz <= 90 ? (sbuz > 0 ? { tipo: "normal", media: buz, sigma: sbuz } : { tipo: "fijo", valor: buz }) : null;
    var r = P.analizarEscarpe(perfil, { izq: r0, der: r1, cara: rc.every(isFinite) ? rc : null }, { colgante: $("s-colgante").value, buzamiento: dBuz, n: 50000, semilla: 2026 });
    if (!r || r.error) { $("s-res").innerHTML = "<p class='error'>" + esc(r ? r.error : "No se pudo analizar el perfil.") + "</p>"; $("s-graf").innerHTML = ""; return; }
    ultimoEscarpe = r;
    var html = "<div class='cifras'>" +
      "<div class='cifra destacada'><span>Separación vertical (mitad de la cara)</span><b>" + f(r.vs, 2) + " <small>m</small></b></div>" +
      "<div class='cifra'><span>VS en cresta y base</span><b>" + f(Math.min(r.vsX1, r.vsX2), 2) + " – " + f(Math.max(r.vsX1, r.vsX2), 2) + "</b></div>" +
      "<div class='cifra'><span>Altura del escarpe</span><b>" + f(r.altura, 2) + " <small>m</small></b></div>" +
      "<div class='cifra'><span>Pendiente máxima de la cara</span><b>" + f(r.pendienteCara, 1) + "°</b></div>" +
      "<div class='cifra'><span>Pendiente del terreno θ</span><b>" + f(r.theta, 1) + "°</b></div>" +
      "</div>";
    if (r.mc) {
      html += "<div class='cifras'>" +
        "<div class='cifra destacada'><span>Desplazamiento neto D (mediana)</span><b>" + f(r.mc.neto.mediana, 2) + " <small>m</small></b></div>" +
        "<div class='cifra'><span>D, intervalo 95 %</span><b>" + f(r.mc.neto.p025, 2) + " – " + f(r.mc.neto.p975, 2) + "</b></div>" +
        "<div class='cifra'><span>Salto vertical</span><b>" + f(r.mc.salto.mediana, 2) + " <small>m</small></b></div>" +
        "<div class='cifra'><span>Componente horizontal</span><b>" + f(r.mc.horizontal.mediana, 2) + " <small>m</small></b></div>" +
        "</div>";
      $("s-usar").hidden = false;
    }
    html += "<p class='nota'>El bloque colgante está " + (r.tipo === "normal" ? "hundido: geometría de falla normal" : "levantado: geometría de falla inversa") + ". θ se mide en la dirección de buzamiento (positivo si el terreno sube hacia el bloque colgante). " +
      "D = VS·cos θ / sen(δ + θ). El intervalo incluye dónde se mide VS sobre la cara, el error de los ajustes y la incertidumbre del buzamiento.</p>";
    if (r.paralelas > 3) html += "<p class='aviso'>Las dos superficies difieren en " + f(r.paralelas, 1) + "° de pendiente: VS cambia mucho según dónde se mida. Revisa los tramos o si el escarpe es compuesto.</p>";
    if (r.mc && r.mc.descartadas) html += "<p class='aviso'>" + r.mc.descartadas + " muestras dan δ + θ ≤ 0 y se descartaron.</p>";
    var aviso = avisoDecimal("s-perfil", false);
    $("s-res").innerHTML = html + (aviso ? "<p class='aviso'>" + aviso + "</p>" : "");
    // Gráfico: perfil y rectas ajustadas
    var xs = perfil.map(function (p) { return p[0]; }), zs = perfil.map(function (p) { return p[1]; });
    var xa = Math.min.apply(null, xs), xb = Math.max.apply(null, xs);
    var zmin = Math.min.apply(null, zs), zmax = Math.max.apply(null, zs), pad = (zmax - zmin) * 0.15 || 1;
    var series = [
      { etiqueta: "Perfil", puntos: perfil, clase: "s-WC94" },
      { etiqueta: "Superficie izquierda", puntos: [[xa, r.izq.z(xa)], [Math.max(r.x1, r.x2), r.izq.z(Math.max(r.x1, r.x2))]], clase: "s-TMG17", trazo: "discontinua" },
      { etiqueta: "Superficie derecha", puntos: [[Math.min(r.x1, r.x2), r.der.z(Math.min(r.x1, r.x2))], [xb, r.der.z(xb)]], clase: "s-L10", trazo: "discontinua" }
    ];
    if (r.cara) series.push({ etiqueta: "Cara", puntos: [[r.x1, r.cara.z(r.x1)], [r.x2, r.cara.z(r.x2)]], clase: "s-HB02", trazo: "discontinua" });
    G.curvas($("s-graf"), series, {
      titulo: "Perfil del escarpe", etqX: "Distancia (m)", etqY: "Cota (m)",
      dominioX: [xa, xb], dominioY: [zmin - pad, zmax + pad],
      guias: [{ x: r.xMedio, texto: "VS" }]
    });
  }
  escuchar(["s-alt", "s-perfil", "s-i0", "s-i1", "s-c0", "s-c1", "s-d0", "s-d1", "s-colgante", "s-buz", "s-buz-s"], demorar(calcEscarpe, 250));
  $("s-ejemplo").addEventListener("click", function () {
    // Escarpe normal sintético: D = 2.5 m, δ = 60°, terreno que baja 5° hacia el bloque colgante, cara degradada.
    var d = 60 * Math.PI / 180, t = Math.tan(-5 * Math.PI / 180), D = 2.5, lin = [];
    for (var x = 0; x <= 80; x += 2) {
      var zF = 1000 + (x - 40) * t, zH = 1000 + (x - 40 - D * Math.cos(d)) * t - D * Math.sin(d), z;
      if (x <= 34) z = zF; else if (x >= 46) z = zH;
      else z = 1000 + (34 - 40) * t + ((1000 + (46 - 40 - D * Math.cos(d)) * t - D * Math.sin(d)) - (1000 + (34 - 40) * t)) * (x - 34) / 12;
      lin.push(x + " " + (z + 0.03 * Math.sin(x * 1.7)).toFixed(2));
    }
    $("s-perfil").value = lin.join("\n");
    $("s-i0").value = 0; $("s-i1").value = 30; $("s-c0").value = 37; $("s-c1").value = 43; $("s-d0").value = 50; $("s-d1").value = 80;
    $("s-colgante").value = "der"; $("s-buz").value = 60; $("s-buz-s").value = 5;
    marcarEjemplos(["s-perfil","s-i0","s-i1","s-c0","s-c1","s-d0","s-d1","s-buz-s"], true);
    calcEscarpe();
  });
  $("s-usar").addEventListener("click", function () {
    calcEscarpe();
    var r = ultimoEscarpe;
    if (!r || !(r.mc || r.directo)) return;
    $("t-medida").value = "neto"; $("t-medida").dispatchEvent(new Event("change"));
    $("t-D-tipo").value = "normal"; $("t-D-tipo").dispatchEvent(new Event("change"));
    $("t-D-1").value = (r.mc ? r.mc.neto.mediana : r.directo.neto).toFixed(2);
    $("t-D-2").value = r.mc ? ((r.mc.neto.p84 - r.mc.neto.p16) / 2).toFixed(2) : "";
    abrir("tasa");
    calcTasa();
    marcarEjemplos(["t-D-1", "t-D-2"], hayEjemplo("s-"));
  });

  // ---------------------------------------------------------------------------
  // Magnitud desde un desplazamiento en trinchera
  // ---------------------------------------------------------------------------
  var NOMBRE_MODELO = { youngs: "gamma según posición (Youngs et al., 2003)", moss: "gamma empírica de inversas (Moss et al., 2022)", sen: "perfil medio √sen (UCERF3; Field et al., 2014)" };
  var ultimaTrin = null;
  function calcTrinchera() {
    ultimaTrin = null;
    var d = num("k-d"), sd = num("k-d-s"), tipo = $("k-tipo").value, xl = num("k-xl");
    var mmin = num("k-mmin"), mmax = num("k-mmax");
    var extrapolar = $("k-extrapolar").checked;
    $("k-etiqueta").textContent = tipo === "R" ? "Desplazamiento vertical d" : "Desplazamiento superficial d";
    $("k-dominio").textContent = tipo === "R" ? "Moss usa la componente vertical de rupturas completas. Revisa la medida si cambiaste el mecanismo." :
      "El cálculo se limita al rango de M de la regresión AD–M salvo que permitas extrapolar.";
    var malRango = !isFinite(mmin) || !isFinite(mmax) || mmax - mmin < 0.01 - 1e-12 || mmax - mmin > 20;
    var malX = $("k-xl").validity.badInput || xl < 0 || xl > 0.5;
    var malS = $("k-d-s").validity.badInput || sd < 0;
    marcarInvalido("k-d", d <= 0);
    marcarInvalido("k-d-s", malS);
    marcarInvalido("k-xl", malX);
    marcarInvalido("k-mmax", malRango);
    marcarInvalido("k-b", !(num("k-b") > 0));
    $("k-graf").innerHTML = ""; $("k-comp").innerHTML = "";
    function fallo(msg) { $("k-res").innerHTML = msg ? "<p class='error'>" + esc(msg) + "</p>" : ""; }
    if (!(d > 0)) return fallo(isFinite(d) ? "Escribe un desplazamiento positivo." : "");
    if (malRango) return fallo("La amplitud del intervalo debe estar entre 0,01 y 20 unidades de M.");
    if (malX || malS || !(num("k-b") > 0)) return fallo("Revisa x/L (0–0,5), σ (no negativa) y b (positivo).");
    var sel = $("k-modelo").value;
    var base = { tipo: tipo, modelo: sel === "auto" ? null : sel, xL: isFinite(xl) ? xl : null, sigmaD: sd > 0 ? sd : 0,
      Mmin: mmin, Mmax: mmax, bGR: num("k-b"), ruptura: $("k-rup").value === "si", extrapolar: extrapolar };
    var opc = Object.assign({}, base, { apriori: $("k-apriori").value });
    var control = P.evaluarTrinchera(d, opc);
    if (!control) return fallo("No se pudo calcular con estos valores.");
    var r = control.resultado;
    var diagnostico = "Rango de M de AD–M " + control.rango.join("–") + ". Masa posterior fuera de ese rango al evaluar " +
      mmin + "–" + mmax + " con la previa elegida, " + pct(control.masaFuera) + ".";
    if (!r) return fallo(diagnostico + " El intervalo admisible es vacío o mide menos de 0,01. Ajusta los límites o permite extrapolar.");
    ultimaTrin = { r: r, control: control, d: d, sd: sd > 0 ? sd : 0, tipo: tipo, base: opc };
    var html = "<p class='" + (control.fuera ? "aviso" : "nota") + "'>" +
      (control.fuera && extrapolar ? "<b>Extrapolación solicitada.</b> " : "") + diagnostico +
      " Cálculo sobre " + control.soporte.join("–") + " con " + control.componente + ".</p>";
    if (sd >= 0.3 * d) html += "<p class='aviso'>La aproximación lineal del error de d puede ser imprecisa.</p>";
    if ((r.modelo === "moss" && tipo !== "R") || (r.modelo === "youngs" && tipo !== "N")) {
      html += "<p class='aviso'>El modelo de D/AD elegido procede de otro mecanismo. Interpreta la comparación como exploratoria.</p>";
    }
    html += "<div class='cifras'>" +
      "<div class='cifra destacada'><span>Mw (mediana)</span><b>" + f(r.mediana, 2) + "</b></div>" +
      "<div class='cifra'><span>Más probable</span><b>" + f(r.moda, 2) + "</b></div>" +
      "<div class='cifra'><span>Intervalo 68 %</span><b>" + f(r.p16, 2) + " – " + f(r.p84, 2) + "</b></div>" +
      "<div class='cifra'><span>Intervalo 95 %</span><b>" + f(r.p025, 2) + " – " + f(r.p975, 2) + "</b></div>" +
      "</div><p class='nota'>D/AD: " + NOMBRE_MODELO[r.modelo] + (r.modelo === "moss" ? ", todas las posiciones" : base.xL !== null ? ", en x/L = " + base.xL : ", posición desconocida") +
      ". AD–M: " + (r.fuenteAD === "M22" ? "Moss et al. (2022), inversas, rupturas completas" : "Wells y Coppersmith (1994), " + P.TIPOS[r.tipoAD]) +
      " (log AD = " + r.coef.a + " + " + r.coef.b + "·M; σ en log AD = " + sigmaTexto(r.sigma) + ")." +
      (r.fuenteAD === "M22" ? " La regresión AD–M de inversas de Wells y Coppersmith (1994) no es significativa al 95 %." : "") + "</p>";
    if (r.enBorde) html += "<p class='aviso'>La distribución llega a los límites del rango de M, así que el resultado depende de ellos. Fija la M máxima con la longitud de la falla (sección «Una ruptura») y compara con la previa de Gutenberg-Richter.</p>";
    if (base.xL !== null && r.modelo === "moss") html += "<p class='nota'>La gamma de Moss et al. (2022) usada aquí agrupa todas las posiciones; x/L no cambia el resultado.</p>";
    $("k-res").innerHTML = html;
    var puntos = r.M.map(function (m, i) { return [m, r.densidad[i]]; });
    var sombra = puntos.filter(function (p) { return p[0] >= r.p16 && p[0] <= r.p84; });
    G.curvas($("k-graf"), [{ etiqueta: "P(M | d)", puntos: puntos, clase: "s-TMG17" }], {
      titulo: "Distribución de la magnitud dado d = " + d + " m", etqX: "Mw", etqY: "Densidad",
      dominioX: control.soporte, sombra: { puntos: sombra }, guias: [{ x: r.mediana, texto: "mediana" }]
    });
    // Comparación: previas y lectura directa de la regresión
    var otra = P.magnitudDesdeTrinchera(d, Object.assign({}, base, { Mmin: control.soporte[0], Mmax: control.soporte[1], apriori: opc.apriori === "gr" ? "uniforme" : "gr" }));
    var filas = [
      [(opc.apriori === "gr" ? "Gutenberg-Richter" : "Uniforme") + " (elegida)", f(r.mediana, 2), f(r.p025, 2) + " – " + f(r.p975, 2)],
      [(opc.apriori === "gr" ? "Uniforme" : "Gutenberg-Richter (b = " + base.bGR + ")"), otra ? f(otra.mediana, 2) : "—", otra ? f(otra.p025, 2) + " – " + f(otra.p975, 2) : "—"]
    ];
    if (tipo !== "R") {
      ["AD", "MD"].forEach(function (p) {
        var directa = P.magnitudWC94(p, tipo, d, sd);
        var nota = "Tomando d como " + p + " (WC94, " + P.TIPOS[tipo].toLowerCase() + "). " + directa.avisos.join(" ");
        filas.push([esc(nota), f(directa.M, 2), f(directa.M - 2 * directa.sigma, 2) + " – " + f(directa.M + 2 * directa.sigma, 2)]);
      });
    }
    $("k-comp").innerHTML = "<caption>Previas sobre " + control.soporte.join("–") + ". " +
      (tipo === "R" ? "Se omiten las comparaciones de WC94 porque d es vertical." :
        "Las dos últimas filas son hipótesis de promedio o máximo, con límites ±2σ.") + "</caption>" +
      tabla(["Estimación", "Mw", "Intervalo 95 % o ±2σ"], filas);
  }
  var actualizarTrinchera = demorar(calcTrinchera, 200);
  escuchar(["k-d", "k-d-s", "k-tipo", "k-modelo", "k-xl", "k-apriori", "k-b", "k-mmin", "k-mmax", "k-rup", "k-extrapolar"], function () {
    $("k-res").innerHTML = ""; $("k-graf").innerHTML = ""; $("k-comp").innerHTML = "";
    actualizarTrinchera();
  });

  // ---------------------------------------------------------------------------
  // Recurrencia
  // ---------------------------------------------------------------------------
  var ultimaRec = null;
  function calcRecurrencia() {
    var D = leerDist("r-D"), T = leerDist("r-T");
    var errores = [D.error, T.error].filter(Boolean);
    $("r-usar").hidden = true;
    if (!D.dist || !T.dist) { $("r-res").innerHTML = errores.map(function (e) { return "<p class='error'>" + esc(e) + "</p>"; }).join(""); $("r-hist").innerHTML = ""; ultimaRec = null; return; }
    var r = P.recurrenciaMonteCarlo(D.dist, T.dist, { n: 100000, semilla: 2026 });
    ultimaRec = r;
    $("r-res").innerHTML = bloqueResumen(r, "años", 0, "Intervalo");
    histogramaMC($("r-hist"), r, "Intervalo de recurrencia (años)");
    $("r-usar").hidden = false;
  }
  escuchar(["r-D-tipo", "r-D-1", "r-D-2", "r-T-tipo", "r-T-1", "r-T-2"], demorar(calcRecurrencia, 200));
  $("r-usar").addEventListener("click", function () {
    calcRecurrencia();
    if (!ultimaRec) return;
    usarMediana(ultimaRec.mediana);
    marcarEjemplos(["p-mu"], hayEjemplo("r-"));
    calcProbabilidad();
    abrir("probabilidad");
  });

  // Lee un par valor ± 1σ y devuelve una distribución normal o fija.
  function leerDoble(id) {
    var v = num(id), sd = num(id + "-s");
    marcarInvalido(id, isFinite(v) && v <= 0);
    marcarInvalido(id + "-s", isFinite(sd) && sd < 0);
    if (!(v > 0) || sd < 0) return null;
    return sd > 0 ? { tipo: "normal", media: v, sigma: sd } : { tipo: "fijo", valor: v };
  }

  var ultimoBalance = null;
  function calcBalance() {
    var d = { Mw: leerDoble("b-M"), L: leerDoble("b-L"), W: leerDoble("b-W"), v: leerDoble("b-v"), mu: leerDoble("b-mu") };
    var c = num("b-c");
    var cOk = c > 0 && c <= 1;
    marcarInvalido("b-c", isFinite(c) && !cOk);
    $("b-usar").hidden = true; ultimoBalance = null;
    var listo = d.Mw && d.L && d.W && d.v && d.mu && cOk;
    if (!listo) {
      $("b-res").innerHTML = (isFinite(c) && !cOk) ? "<p class='error'>El acoplamiento debe estar entre 0 y 1.</p>" : "";
      $("b-hist").innerHTML = ""; return;
    }
    var r = P.recurrenciaMomentoMonteCarlo(d, { c: c, n: 100000, semilla: 2026 });
    if (!r || !r.n) { $("b-res").innerHTML = "<p class='error'>No se pudo calcular con estos valores.</p>"; $("b-hist").innerHTML = ""; return; }
    ultimoBalance = r;
    var mw0 = d.Mw.media || d.Mw.valor, L0 = d.L.media || d.L.valor, W0 = d.W.media || d.W.valor, v0 = d.v.media || d.v.valor, mu0 = d.mu.media || d.mu.valor;
    var det = P.recurrenciaPorMomento(mw0, L0, W0, v0, mu0, c);
    var html = bloqueResumen(r, "años", 0, "Intervalo") +
      "<div class='cifras'>" +
      "<div class='cifra'><span>Tasa de momento</span><b>" + cient(det.tasaMomento, true) + " <small>N·m/a</small></b></div>" +
      "<div class='cifra'><span>M0 de Mmax</span><b>" + cient(det.m0, true) + " <small>N·m</small></b></div>" +
      "<div class='cifra'><span>Desplazamiento por evento (mediana)</span><b>" + f(r.desplazamiento.mediana, 2) + " <small>m</small></b></div>" +
      "<div class='cifra'><span>D, intervalo 95 %</span><b>" + f(r.desplazamiento.p025, 2) + " – " + f(r.desplazamiento.p975, 2) + "</b></div>" +
      "</div><p class='nota'>D = M0/(μLW) es el desplazamiento promedio que implica Mmax sobre ese plano; compáralo con lo que ves en trinchera. " +
      "El intervalo es un límite superior de la frecuencia de Mmax: si parte del momento se libera en sismos menores o en creep, T crece. N = " + r.n + ".</p>";
    if (det.desplazamiento > 20) html += "<p class='aviso'>El desplazamiento implícito pasa de 20 m: revisa que Mmax sea coherente con L y W.</p>";
    $("b-res").innerHTML = html;
    histogramaMC($("b-hist"), r, "Intervalo de recurrencia (años)");
    $("b-usar").hidden = false;
  }
  escuchar(["b-M", "b-M-s", "b-L", "b-L-s", "b-W", "b-W-s", "b-v", "b-v-s", "b-mu", "b-mu-s", "b-c"], demorar(calcBalance, 200));
  $("b-usar").addEventListener("click", function () {
    calcBalance();
    if (!ultimoBalance) return;
    usarMediana(ultimoBalance.mediana);
    marcarEjemplos(["p-mu"], hayEjemplo("b-"));
    calcProbabilidad();
    abrir("probabilidad");
  });

  var ultimosEventos = null;
  // Una edad por línea; una línea con comas o espacios entre números simples
  // se separa en varias (formato de la versión anterior: "1200, 3400, 5100").
  function leerEdades(txt, modo) {
    var ev = [], malas = [];
    txt.split(/[\n;]+/).forEach(function (linea) {
      // «0,8 ka» no se confunde con dos eventos.
      var enKa = /ka\b/i.test(linea) && P.leerEdad(linea, modo);
      if (enKa) { ev.push(enKa); return; }
      // Una coma sin espacio puede ser decimal o separar dos eventos.
      if (/\d,\d/.test(linea)) {
        malas.push(linea.trim() + " (usa punto decimal o separa eventos con coma y espacio)");
        return;
      }
      linea.split(",").forEach(function (pieza) {
        pieza = pieza.trim();
        if (!pieza) return;
        if (/^\d{1,2} \d{3}$/.test(pieza)) { malas.push(pieza + " (si es un solo número, quita el espacio; si son dos eventos, ponlos en líneas distintas)"); return; }
        var d = P.leerEdad(pieza, modo);
        if (d) { ev.push(d); return; }
        var partes = pieza.split(/\s+/), ds = partes.map(function (x) { return P.leerEdad(x, modo); });
        if (partes.length > 1 && ds.every(Boolean)) ev.push.apply(ev, ds);
        else malas.push(pieza + (/\d\.\d{3}(?!\d)/.test(pieza) ? " (escribe los miles sin separador)" :
          /\b(BP|AP)\b/i.test(pieza) ? " (si es radiocarbono sin calibrar, calíbralo primero; si ya está calibrado, escribe solo el número o «cal BP»)" : ""));
      });
    });
    return { eventos: ev, malas: malas };
  }
  function textoEdad(d) {
    if (d.tipo === "uniforme") return Math.round(d.min) + "–" + Math.round(d.max);
    if (d.tipo === "normal") return Math.round(d.media) + " ± " + Math.round(d.sigma);
    if (d.tipo === "curva") return "curva OxCal";
    return String(Math.round(d.valor));
  }
  var CLASES_EV = ["s-WC94", "s-TMG17", "s-L10", "s-HB02", "s-BPT", "s-POI"];
  function calcEventos() {
    var txt = $("e-edades").value.trim(), modo = $("e-rango").value;
    var lec = leerEdades(txt, modo), eventos = lec.eventos.slice();
    var orden = $("e-orden").value, lista = orden === "lista";
    var tCurva = $("e-curva").value, errores = [], curva = null;
    $("e-pos-campo").hidden = !lista;
    if (tCurva.trim()) {
      curva = P.leerCurva(tCurva, $("e-escala").value, errores);
      if (!curva && !errores.length) errores.push("La curva necesita al menos dos filas y densidad positiva en algún punto.");
      if (curva) {
        var pos = lista && $("e-pos").value !== "" ? num("e-pos") : eventos.length + 1;
        if (!Number.isInteger(pos) || pos < 1 || pos > eventos.length + 1 || (lista && $("e-pos").validity.badInput)) {
          errores.push("La posición debe estar entre 1 y " + (eventos.length + 1) + ".");
        } else eventos.splice(pos - 1, 0, curva);
      }
    }
    $("e-curva-nota").textContent = curva ? curva.x.length + " puntos, de " + curva.x[0] + " a " + curva.x[curva.x.length - 1] + " AP. " + avisoDecimal("e-curva", true) : "";
    ultimosEventos = null; $("e-usar").hidden = true;
    ["e-graf", "e-hist"].forEach(function (id) { $(id).innerHTML = ""; });
    $("e-tabla").innerHTML = "";
    if (lec.malas.length) errores.push("Edades sin interpretar: " + lec.malas.join(", ") + ".");
    if (!Number.isInteger(ANIO)) errores.push("Revisa el año de referencia.");
    if (eventos.length < 2 && (txt || tCurva.trim())) errores.push("Necesitas al menos dos eventos.");
    if (errores.length || eventos.length < 2) {
      $("e-res").innerHTML = errores.length ? "<p class='error'>" + esc(errores.join(" ")) + "</p>" : "";
      return;
    }
    var aviso = "<p class='nota'>" + (lista ? "Orden declarado en la lista." : "Orden inferido por edad central. Comprueba que coincida con la estratigrafía.") + "</p>";
    var conInc = eventos.some(function (d) { return d.tipo !== "fijo"; });
    if (!conInc) {
      var r = P.recurrenciaPorEventos(eventos.map(function (d) { return d.valor; }), { anioRef: ANIO, orden: orden });
      if (!r) {
        $("e-res").innerHTML = "<p class='error'>Revisa fechas posteriores a " + ANIO + ", edades repetidas o un orden incompatible.</p>";
        return;
      }
      ultimosEventos = { fijo: r };
      $("e-usar").hidden = false;
      $("e-res").innerHTML = "<div class='cifras'>" +
        "<div class='cifra'><span>Intervalo medio μ</span><b>" + Math.round(r.media) + " <small>años</small></b></div>" +
        "<div class='cifra'><span>Desviación estándar</span><b>" + (r.desviacion !== null ? Math.round(r.desviacion) : "—") + "</b></div>" +
        "<div class='cifra'><span>CoV</span><b>" + f(r.cov, 2) + "</b></div>" +
        "<div class='cifra'><span>Error de la media</span><b>" + (r.errorMedia !== null ? "± " + Math.round(r.errorMedia) : "—") + "</b></div>" +
        "</div><p class='nota'>" + r.n + " eventos, intervalos: " + r.intervalos.join(", ") + " años. " +
        "Último evento: " + r.ultimo + " años AP, es decir " + (r.ultimo + ANIO - 1950) + " años antes de " + ANIO + " (" + f((r.ultimo + ANIO - 1950) / r.media, 2) + " veces μ)." +
        (r.cov !== null ? " CoV menor que 1 sugiere comportamiento cuasiperiódico; cercano a 1, aleatorio; mayor que 1, agrupado." : "") +
        (r.n < 5 ? " Con menos de 5 eventos, el CoV está muy mal restringido." : "") + "</p>" + aviso;
      return;
    }
    var m = P.recurrenciaEdadesMonteCarlo(eventos, { n: 20000, semilla: 1950, anioRef: ANIO, orden: orden });
    if (!m || m.error) { $("e-res").innerHTML = "<p class='error'>" + esc(m ? m.error : "Revisa las edades.") + "</p>" + aviso; return; }
    ultimosEventos = { mc: m };
    $("e-usar").hidden = false;
    var html = "<div class='cifras'>" +
      "<div class='cifra destacada'><span>Intervalo medio μ (mediana)</span><b>" + Math.round(m.mu.mediana) + " <small>años</small></b></div>" +
      "<div class='cifra'><span>μ, intervalo 95 %</span><b>" + Math.round(m.mu.p025) + " – " + Math.round(m.mu.p975) + "</b></div>" +
      "<div class='cifra'><span>CoV (mediana)</span><b>" + (m.cov ? f(m.cov.mediana, 2) : "—") + "</b></div>" +
      "<div class='cifra'><span>Desde el último evento</span><b>" + Math.round(m.te.mediana) + " <small>años</small></b></div>" +
      "</div><p class='nota'>" + m.eventos + " eventos, " + m.n + " simulaciones que respetan el orden seleccionado" +
      (m.aceptacion < 0.999 ? " (se descartó el " + f(100 * (1 - m.aceptacion), 1) + " % por edades traslapadas)" : "") +
      ". μ = (evento más antiguo − más reciente)/(n − 1); te se cuenta hasta " + ANIO + "." +
      (m.eventos < 5 ? " Con menos de 5 eventos, el CoV está muy mal restringido." : "") + "</p>";
    if (m.aceptacion < 0.05) html += "<p class='aviso'>Menos del 5 % de las simulaciones respetan el orden: las edades se traslapan mucho y el resultado depende del orden que asumes.</p>";
    $("e-res").innerHTML = html + aviso;
    // Densidad de cada edad tal como entra en la simulación (ya ordenada)
    var lo = Infinity, hi = -Infinity;
    m.edades.forEach(function (r) { lo = Math.min(lo, P.percentil(r.ordenado, 0.001)); hi = Math.max(hi, P.percentil(r.ordenado, 0.999)); });
    var pad = (hi - lo) * 0.04;
    G.curvas($("e-graf"), m.edades.map(function (r, i) {
      var bins = P.histograma(r.ordenado, 80, lo - pad, hi + pad);
      return { etiqueta: "Evento " + (i + 1), puntos: bins.map(function (b) { return [(b.x0 + b.x1) / 2, b.densidad]; }), clase: CLASES_EV[i % CLASES_EV.length] };
    }), { titulo: "Edades de los eventos (con el orden impuesto)", etqX: "Edad (años AP)", etqY: "Densidad", dominioX: [lo - pad, hi + pad] });
    histogramaMC($("e-hist"), m.mu, "Intervalo medio de recurrencia (años)");
    var ord = m.ordenados;
    $("e-tabla").innerHTML = "<caption>Evento 1 es el más reciente. Las edades simuladas ya respetan el orden.</caption>" +
      tabla(["Evento", "Entrada (años AP)", "Mediana simulada", "Intervalo 95 %", "Intervalo al siguiente (mediana)"], m.edades.map(function (r, i) {
        return [String(i + 1), textoEdad(ord[i]), String(Math.round(r.mediana)), Math.round(r.p025) + " – " + Math.round(r.p975), i < m.intervalos.length ? String(Math.round(m.intervalos[i].mediana)) : "—"];
      }));
  }
  var vinculo = null;
  function actualizarAnio() {
    var campo = $("e-anio"), actual = new Date().getFullYear();
    campo.placeholder = String(actual);
    var valor = campo.value === "" && !campo.validity.badInput ? actual : num("e-anio");
    ANIO = Number.isSafeInteger(valor) && valor > 0 ? valor : NaN;
    $("e-ref").textContent = isFinite(ANIO) ? "Cálculo referido a " + ANIO + ". El año se conserva al guardar." : "Introduce un año entero positivo.";
    marcarInvalido("e-anio", !isFinite(ANIO));
  }
  function desvincular() {
    vinculo = null;
    $("p-origen").textContent = "Modo manual. Las incertidumbres se consideran independientes.";
    $("p-te-fuente").textContent = "";
  }
  function borrarTransferencia() {
    desvincular();
    ["p-mu","p-mu-s","p-te","p-te-s"].forEach(function (id) { $(id).value = ""; });
    $("p-origen").textContent = "La serie cambió. Vuelve a usar las edades en la probabilidad o introduce valores manuales.";
    calcProbabilidad();
  }
  function usarMediana(valor) {
    desvincular();
    $("p-mu-s").value = "";
    $("p-mu").value = valor;
  }
  function vincularEventos() {
    var u = ultimosEventos;
    if (!u) return;
    vinculo = u;
    $("p-mu-s").value = ""; $("p-te-s").value = "";
    $("p-modo").value = u.fijo ? "ap" : "te";
    $("p-mu").value = u.fijo ? u.fijo.media : Number(u.mc.mu.mediana.toPrecision(8));
    $("p-te").value = u.fijo ? u.fijo.ultimo : Number(u.mc.te.mediana.toPrecision(8));
    $("p-origen").textContent = "Edades vinculadas al año " + ANIO + ". " +
      (u.mc ? "Los gráficos usan las medianas. El promedio simulado conserva cada par de μ y te. " : "") +
      "Editar μ, el último evento o sus incertidumbres activa el modo manual.";
    if (u.mc) $("p-inc").open = true;
    calcProbabilidad();
  }
  actualizarAnio();
  var diferirEventos = demorar(calcEventos, 200);
  escuchar(["e-edades", "e-curva", "e-rango", "e-escala", "e-orden", "e-pos", "e-anio"], function (ev) {
    ultimosEventos = null;
    $("e-usar").hidden = true;
    if (ev.target.id === "e-anio") actualizarAnio();
    if (vinculo) borrarTransferencia();
    else if (ev.target.id === "e-anio") calcProbabilidad();
    diferirEventos();
  });
  $("e-usar").addEventListener("click", function () {
    if (!ultimosEventos) return;
    vincularEventos();
    abrir("probabilidad");
    marcarEjemplos(["p-mu", "p-te"], hayEjemplo("e-"));
  });

  // ---------------------------------------------------------------------------
  // Probabilidad condicional
  // ---------------------------------------------------------------------------
  var ultimaProb = null;
  function actualizarModo() {
    var ap = $("p-modo").value === "ap";
    $("p-te").min = ap && isFinite(ANIO) ? 1950 - ANIO : 0;
    $("p-te-etq").textContent = ap ? "Edad del último evento (años AP)" : "Años transcurridos te";
  }
  function calcProbabilidad() {
    actualizarModo();
    var mu = num("p-mu"), alfa = num("p-alfa"), dt = num("p-dt"), te0 = num("p-te");
    var ap = $("p-modo").value === "ap";
    var te = ap ? te0 + (ANIO - 1950) : te0;
    marcarInvalido("p-alfa", isFinite(alfa) && (alfa <= 0 || alfa > 2));
    marcarInvalido("p-mu", isFinite(mu) && mu <= 0);
    $("p-te-nota").textContent = ap && isFinite(te0) ? "te = " + te0 + " + (" + ANIO + " − 1950) = " + te + " años." : "";
    marcarInvalido("p-te", isFinite(te) && te < 0);
    var alfaOk = alfa > 0 && alfa <= 2;
    var pb = alfaOk ? P.probabilidadBPT(mu, alfa, te, dt) : null, pp = P.probabilidadPoisson(mu, dt);
    if (pb === null || pp === null) {
      $("p-res").innerHTML = ""; $("p-pdf").innerHTML = ""; $("p-curva").innerHTML = ""; $("p-sens").innerHTML = ""; $("p-mc").innerHTML = ""; $("p-mc-hist").innerHTML = ""; ultimaProb = null; ultimaProbMC = null; return;
    }
    ultimaProb = { mu: mu, alfa: alfa, te: te, dt: dt, bpt: pb, poisson: pp };
    var html = "<div class='cifras'>" +
      "<div class='cifra destacada'><span>BPT (α = " + alfa + ")</span><b>" + pct(pb) + "</b></div>" +
      "<div class='cifra'><span>Poisson</span><b>" + pct(pp) + "</b></div>" +
      "<div class='cifra'><span>BPT / Poisson</span><b>" + f(pb / pp, 2) + "</b></div>" +
      "<div class='cifra'><span>te / μ</span><b>" + f(te / mu, 2) + "</b></div>" +
      "</div><p class='nota'>Probabilidad de al menos un evento entre " + Math.round(te) + " y " + Math.round(te + dt) + " años después del último.</p>";
    if (te / mu > 5) html += "<p class='aviso'>El tiempo transcurrido supera con mucho el intervalo medio; revisa μ y la edad del último evento.</p>";
    $("p-res").innerHTML = html;

    // Densidad BPT con la ventana sombreada
    var tmax = Math.max(3 * mu, (te + dt) * 1.15), pdf = [], sombra = [];
    for (var i = 1; i <= 240; i++) { var t = tmax * i / 240; pdf.push([t, P.bptPdf(t, mu, alfa)]); }
    for (var k = 0; k <= 60; k++) { var ts = te + dt * k / 60; sombra.push([ts, P.bptPdf(ts, mu, alfa)]); }
    G.curvas($("p-pdf"), [{ etiqueta: "Densidad BPT", puntos: pdf, clase: "s-BPT" }], {
      titulo: "Densidad del tiempo entre eventos", etqX: "Tiempo desde el último evento (años)", etqY: "Densidad",
      dominioX: [0, tmax], sombra: { puntos: sombra }, guias: [{ x: te, texto: "hoy" }, { x: mu, texto: "μ" }]
    });
    // Probabilidad contra la ventana
    var wmax = Math.max(4 * dt, Math.min(mu, 1000)), sb = [], sp = [];
    for (var j = 0; j <= 120; j++) {
      var w = wmax * j / 120;
      sb.push([w, j ? P.probabilidadBPT(mu, alfa, te, w) : 0]);
      sp.push([w, j ? P.probabilidadPoisson(mu, w) : 0]);
    }
    G.curvas($("p-curva"), [
      { etiqueta: "BPT", puntos: sb, clase: "s-BPT" },
      { etiqueta: "Poisson", puntos: sp, clase: "s-POI", trazo: "discontinua" }
    ], { titulo: "Probabilidad según la ventana", etqX: "Ventana Δt (años)", etqY: "Probabilidad", dominioX: [0, wmax], dominioY: [0, Math.min(1, Math.max(sb[120][1], sp[120][1]) * 1.1) || 1], guias: [{ x: dt, texto: "Δt" }] });

    calcProbMC(mu, alfa, te, dt);

    // Sensibilidad a α
    var alfas = [0.3, 0.5, 0.7, 0.9];
    if (alfas.indexOf(alfa) < 0) alfas.push(alfa);
    alfas.sort(function (a, b) { return a - b; });
    $("p-sens").innerHTML = tabla(["Aperiodicidad α", "P (BPT) en " + dt + " años"], alfas.map(function (a) {
      var t = pct(P.probabilidadBPT(mu, a, te, dt));
      return [a === alfa ? "<b>" + a + "</b>" : String(a), a === alfa ? "<b>" + t + "</b>" : t];
    }));
  }
  // Las edades vinculadas mantienen μ y te de la misma simulación.
  var ultimaProbMC = null;
  function escalar(r, k) {
    var o = new Float64Array(r.ordenado.length);
    for (var i = 0; i < o.length; i++) o[i] = r.ordenado[i] * k;
    return { ordenado: o, mediana: r.mediana * k, p025: r.p025 * k, p975: r.p975 * k };
  }
  function calcProbMC(mu, alfa, te, dt) {
    var smu = num("p-mu-s"), sal = num("p-alfa-s"), ste = num("p-te-s");
    ["p-mu-s", "p-alfa-s", "p-te-s"].forEach(function (id) { marcarInvalido(id, num(id) < 0); });
    var dMu = smu > 0 ? { tipo: "normal", media: mu, sigma: smu } : { tipo: "fijo", valor: mu };
    var dAl = sal > 0 ? { tipo: "normal", media: alfa, sigma: sal } : { tipo: "fijo", valor: alfa };
    var pares = vinculo && vinculo.mc;
    var dTe = ste > 0 ? { tipo: "normal", media: te, sigma: ste } : { tipo: "fijo", valor: te };
    $("p-te-fuente").textContent = pares ? "Se usan " + pares.n + " pares de la cronología aceptada." : "";
    ultimaProbMC = null;
    if (smu < 0 || sal < 0 || ste < 0 || (ste > 0 && te === 0)) {
      $("p-mc").innerHTML = "<p class='error'>Revisa las incertidumbres. Con tiempo transcurrido cero usa una edad fija o una curva de edades.</p>";
      $("p-mc-hist").innerHTML = "";
      return;
    }
    if (!(smu > 0 || sal > 0 || ste > 0 || pares)) { $("p-mc").innerHTML = "<p class='nota'>Escribe al menos una incertidumbre para simular.</p>"; $("p-mc-hist").innerHTML = ""; return; }
    var r = P.probabilidadMonteCarlo(dMu, dAl, dTe, dt, { n: 50000, semilla: 2026, pares: pares });
    if (!r || !r.bpt.n) { $("p-mc").innerHTML = ""; $("p-mc-hist").innerHTML = ""; return; }
    ultimaProbMC = r;
    var b = r.bpt;
    $("p-mc").innerHTML = "<div class='cifras'>" +
      "<div class='cifra destacada'><span>BPT promedio</span><b>" + pct(b.media) + "</b></div>" +
      "<div class='cifra'><span>Mediana</span><b>" + pct(b.mediana) + "</b></div>" +
      "<div class='cifra'><span>Intervalo 68 %</span><b>" + pct(b.p16) + " – " + pct(b.p84) + "</b></div>" +
      "<div class='cifra'><span>Intervalo 95 %</span><b>" + pct(b.p025) + " – " + pct(b.p975) + "</b></div>" +
      "<div class='cifra'><span>Poisson promedio</span><b>" + pct(r.poisson.media) + "</b></div>" +
      "</div><p class='nota'>N = " + b.n + (r.descartadas ? " (" + r.descartadas + " muestras descartadas)" : "") + ".</p>";
    histogramaMC($("p-mc-hist"), escalar(b, 100), "Probabilidad BPT (%)");
  }
  escuchar(["p-mu", "p-mu-s", "p-te", "p-modo", "p-te-s"], desvincular);
  escuchar(["p-mu-s", "p-alfa-s", "p-te-s"], demorar(calcProbabilidad, 150));
  escuchar(["p-mu", "p-alfa", "p-modo", "p-te", "p-dt"], demorar(calcProbabilidad, 120));
  $("p-copiar").addEventListener("click", function () {
    calcProbabilidad();
    var p = ultimaProb;
    if (!p) return;
    var t = "Probabilidad condicional en " + p.dt + " años (μ = " + p.mu + " años, α = " + p.alfa + ", te = " + Math.round(p.te) + " años): BPT " + pct(p.bpt) + "; Poisson " + pct(p.poisson);
    if (ultimaProbMC) t += ". Con incertidumbre (Monte Carlo): BPT promedio " + pct(ultimaProbMC.bpt.media) + ", intervalo 95 % " + pct(ultimaProbMC.bpt.p025) + " – " + pct(ultimaProbMC.bpt.p975);
    if (vinculo) t += ". Edades de referencia " + ANIO + (vinculo.mc ? ", con pares de μ y te." : ", con fechas fijas.");
    copiar(t, this);
  });

  // ---------------------------------------------------------------------------
  // Metodología: tablas de coeficientes y referencias desde calc.js
  // ---------------------------------------------------------------------------
  (function () {
    var filas = [];
    P.PARAMS.forEach(function (p) {
      ["SS", "R", "N", "ALL"].forEach(function (t) {
        var c = P.WC94_M[p][t];
        filas.push([p, P.TIPOS[t], c.a.toFixed(2), c.b.toFixed(2), c.s.toFixed(2), c.n, c.rangoX ? c.rangoX.join("–") : "—", c.rangoM.join("–") + (c.noSig ? " *" : "")]);
      });
    });
    $("met-wc94").innerHTML = "<caption>Wells y Coppersmith (1994), tablas 2A y 2B: M = a + b·log X. * No significativa al 95 %.</caption>" +
      tabla(["X", "Tipo", "a", "b", "σ", "n", "Rango de X", "Rango de M"], filas);
    var inversas = [];
    P.PARAMS.forEach(function (p) {
      ["SS", "R", "N", "ALL"].forEach(function (t) {
        var c = P.WC94_X[p][t];
        inversas.push([p + " (" + P.UNIDADES[p] + ")", P.TIPOS[t], c.a.toFixed(2), c.b.toFixed(2),
          c.s.toFixed(2), P.WC94_M[p][t].rangoM.join("–"), c.noSig ? "No significativa" : "—"]);
      });
    });
    $("met-wc94-x").innerHTML = "<caption>WC94, tablas 2A y 2B. log₁₀ X = a + b·M. AD es el promedio superficial.</caption>" +
      tabla(["X", "Mecanismo", "a", "b", "σ (log)", "Rango de M", "Aviso"], inversas);
    var f2 = [];
    ["R", "N", "SS", "SZ"].forEach(function (t) {
      ["RLD", "RW", "RA", "AD"].forEach(function (p) {
        var c = P.TMG17[t][p];
        f2.push([P.TIPOS[t], p, c.a.toFixed(3), c.b.toFixed(3), c.s.toFixed(3), c.rangoX ? c.rangoX.join("–") : "—", P.TMG17[t].rangoM.join("–")]);
      });
    });
    $("met-tmg17").innerHTML = "<caption>Thingbaijam et al. (2017), tablas 1 y 2: log X = a + b·Mw.</caption>" +
      tabla(["Tipo", "X", "a", "b", "σ (log)", "Rango de X", "Rango de Mw"], f2);
    var f3 = [];
    ["SRL", "RLD", "RA"].forEach(function (p) {
      ["DS", "SS", "SCR"].forEach(function (c) { var k = P.L10[p][c]; f3.push([p, c, k.a.toFixed(2), k.b.toFixed(2)]); });
    });
    $("met-l10").innerHTML = "<caption>Leonard (2010), tabla 6. Mw = a·log X + b. Las constantes de SRL en DS y SS no coinciden con el texto del artículo: ver abajo.</caption>" + tabla(["X", "Clase", "a", "b"], f3);
    var refs = Object.keys(P.REFS).map(function (k) { return P.REFS[k]; });
    refs.push({ completa: "IASPEI (2013). Summary of Magnitude Working Group recommendations on standard procedures for determining earthquake magnitudes from digital data." });
    refs.push({ completa: "Press, W. H., Teukolsky, S. A., Vetterling, W. T., y Flannery, B. P. (2007). Numerical Recipes: The Art of Scientific Computing (3.ª ed.). Cambridge University Press." });
    refs.sort(function (a, b) { return a.completa.localeCompare(b.completa, "es"); });
    $("met-refs").innerHTML = refs.map(function (r) {
      return "<li>" + esc(r.completa) + (r.doi ? " <a href='" + esc(r.doi) + "' rel='noopener'>" + esc(r.doi.replace("https://", "")) + "</a>" : "") + "</li>";
    }).join("");
  })();

  // Ecuaciones con KaTeX (local). Si no carga, se ven en texto LaTeX.
  function renderizarEcuaciones() {
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, {
        delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
        throwOnError: false
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Guardar datos (navegador y enlace) e informe imprimible
  // ---------------------------------------------------------------------------
  var CLAVE = "calculadora-paleosismica-v1";
  var desdeEnlace = location.hash.indexOf("#d=") === 0;
  var ejemplos = new Set();
  function marcarEjemplos(ids, activo) {
    ids.forEach(function (id) {
      if (activo && cambiado($(id)) && $(id).value !== "") ejemplos.add(id);
      else ejemplos.delete(id);
    });
  }
  function hayEjemplo(prefijo) {
    return Array.from(ejemplos).some(function (id) { return id.indexOf(prefijo) === 0; });
  }
  function campos(raiz) {
    return Array.prototype.filter.call((raiz || document.querySelector("main")).querySelectorAll("input[id], select[id], textarea[id]"),
      function (e) { return e.type !== "button" && e.type !== "file" && e.id !== "n-incluir"; });
  }
  function porDefecto(e) {
    if (e.tagName === "SELECT") {
      var d = Array.prototype.filter.call(e.options, function (o) { return o.defaultSelected; })[0] || e.options[0];
      return d ? d.value : "";
    }
    return e.defaultValue;
  }
  function esMarca(e) { return e.type === "checkbox" || e.type === "radio"; }
  function cambiado(e) { return esMarca(e) ? e.checked !== e.defaultChecked : e.value !== porDefecto(e); }
  function valorDe(e) { return esMarca(e) ? (e.checked ? 1 : 0) : e.value; }
  function panelActivo() {
    if (document.body.dataset.vista === "inicio" || document.body.dataset.vista === "informe") return document.body.dataset.vista;
    if (document.body.dataset.vista === "ficha" && window.Fichas) return "ficha-" + window.Fichas.actual();
    var a = document.querySelector(".panel.activo"); return a ? a.id : "magnitud";
  }
  function estado() {
    var d = {};
    campos().forEach(function (e) { if (cambiado(e)) d[e.id] = valorDe(e); });
    if (isFinite(ANIO) && (d["e-edades"] || d["e-curva"] || d["p-modo"] === "ap")) d["e-anio"] = String(ANIO);
    var o = { v: 2, s: 1, d: d, p: panelActivo() };
    if (vinculo) o.origen = "edades";
    if (ejemplos.size) o.ejemplos = Array.from(ejemplos);
    return o;
  }
  function codificar(o) {
    var b = btoa(unescape(encodeURIComponent(JSON.stringify(o))));
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodificar(t) {
    try {
      var b = t.replace(/-/g, "+").replace(/_/g, "/");
      while (b.length % 4) b += "=";
      var o = JSON.parse(decodeURIComponent(escape(atob(b))));
      return o && typeof o.d === "object" ? o : null;
    } catch (err) { return null; }
  }
  function guardar() {
    try {
      var o = estado();
      if (Object.keys(o.d).length) localStorage.setItem(CLAVE, JSON.stringify(o));
      else localStorage.removeItem(CLAVE);
    } catch (err) { $("i-nota").textContent = "No se pudieron guardar los datos en este navegador. Conserva una copia del enlace en un lugar privado."; }
  }
  // Un enlace con algo ilegible se rechaza entero. La sesión propia recupera lo que se pueda y dice qué faltó.
  var perdidos = [];
  function aplicar(o, propia) {
    if (!o || !o.d || typeof o.d !== "object" || Array.isArray(o.d) || (o.v !== 1 && o.v !== 2)) return false;
    var ids = Object.keys(o.d).filter(function (id) { return $(id) && campos().indexOf($(id)) >= 0; });
    // Validar antes de escribir. El navegador vacía en silencio un select o número incompatible.
    if (!ids.length || !propia && ids.length !== Object.keys(o.d).length) return false;
    function malo(id) {
      var e = $(id), v = o.d[id];
      if (esMarca(e)) return [0, 1, true, false].indexOf(v) < 0;
      if (typeof v !== "string" && typeof v !== "number") return true;
      if (id === "m-reg-param") return v !== "" && P.PARAMS.indexOf(v) < 0;
      if (e.tagName === "SELECT") return !Array.prototype.some.call(e.options, function (op) { return op.value === String(v); });
      var prueba = e.cloneNode(false);
      prueba.value = v;
      return v !== "" && (prueba.value === "" || (e.type === "number" && !isFinite(prueba.valueAsNumber)));
    }
    perdidos = Object.keys(o.d).filter(function (id) { return ids.indexOf(id) < 0 || malo(id); });
    if (perdidos.length && !propia) return false;
    ids = ids.filter(function (id) { return perdidos.indexOf(id) < 0; });
    if (!ids.length) return false;
    // Primero las listas (cambian etiquetas y modos), luego los valores.
    function primero(e) { return e.tagName === "SELECT" || esMarca(e) ? 0 : 1; }
    ids.sort(function (a, b) { return primero($(a)) - primero($(b)); });
    ids.forEach(function (id) {
      var e = $(id);
      if (esMarca(e)) e.checked = !!o.d[id];
      else e.value = String(o.d[id]);
      e.dispatchEvent(new Event(primero(e) === 0 ? "change" : "input", { bubbles: true }));
    });
    if (Array.isArray(o.ejemplos)) marcarEjemplos(o.ejemplos.filter(function (id) { return ids.indexOf(id) >= 0; }), true);
    if (o.d["p-mu-s"] || o.d["p-alfa-s"] || o.d["p-te-s"]) $("p-inc").open = true;
    if (o.d["e-curva"]) $("e-oxcal").open = true;
    if (o.v === 2 && o.origen === "edades") {
      calcEventos();
      if (ultimosEventos) vincularEventos();
      else borrarTransferencia();
    } else if (o.te) {
      borrarTransferencia();
      $("p-origen").textContent = "Datos de una versión anterior. Revisa el año y vuelve a transferir las edades para aplicar el cálculo conjunto.";
    }
    // Antes el desplazamiento y la probabilidad iban dentro de otras secciones: se abre donde está el dato.
    if (!o.s && o.p === "campo" && o.d && o.d["k-d"] && !o.d["s-perfil"]) o.p = "trinchera";
    if (!o.s && o.p === "recurrencia" && o.d && o.d["p-mu"]) o.p = "probabilidad";
    if (o.p && $(o.p) && $(o.p).classList.contains("panel")) abrir(o.p);
    else if (/^ficha-\w+$/.test(o.p || "")) fichaInicial = o.p.slice(6);
    else if (o.p === "informe") fichaInicial = "informe";
    return true;
  }
  var fichaInicial = null;
  // Guardar la última edición incluso si se recarga durante el retardo.
  var pendienteGuardar = false;
  function guardarPendiente() {
    if (!pendienteGuardar) return;
    pendienteGuardar = false;
    guardar();
  }
  var diferirGuardado = demorar(guardarPendiente, 400);
  function guardarLuego(ev) {
    if (cargando || ev && ev.target.id === "n-incluir") return;
    if (ev && ev.target.id) ejemplos.delete(ev.target.id);
    if (desdeEnlace) {
      if (ev && !ev.target.id) return;
      if (desdeEnlace === "temporal") return;
      try {
        if (localStorage.getItem(CLAVE) && !window.confirm("¿Reemplazar el trabajo guardado en este navegador por los datos del enlace y tus cambios?")) {
          desdeEnlace = "temporal";
          $("i-nota").textContent = "El trabajo anterior sigue guardado. Conserva tus cambios con Copiar enlace.";
          return;
        }
      } catch (err) { /* guardar informa del fallo */ }
      desdeEnlace = false;
      if (location.hash.indexOf("#d=") === 0) history.replaceState(null, "", "#" + panelActivo());
    }
    pendienteGuardar = true;
    diferirGuardado();
  }
  window.addEventListener("pagehide", guardarPendiente);
  document.querySelector("main").addEventListener("input", guardarLuego);
  document.querySelector("main").addEventListener("change", guardarLuego);
  // La navegación, copiar o imprimir no son ediciones.
  document.querySelectorAll("#o-calcW, #s-usar, #e-usar, #r-usar, #b-usar, #m-ejemplo, #s-ejemplo, #t-ejemplo").forEach(function (b) {
    b.addEventListener("click", function () { guardarLuego(); });
  });

  $("i-enlace").addEventListener("click", function () {
    var o = estado();
    if (!Object.keys(o.d).length) { $("i-nota").textContent = "Todavía no hay datos que guardar en el enlace."; return; }
    var url = location.href.split("#")[0] + "#d=" + codificar(o);
    copiar(url, this);
    $("i-nota").textContent = url.length > 8000 ? "Enlace copiado, pero es largo (" + url.length + " caracteres, por la curva o el perfil pegado); algunas apps de mensajería lo cortan." : "Enlace copiado: abre la calculadora con estos datos.";
  });
  $("i-borrar").addEventListener("click", function () {
    if (!window.confirm("¿Borrar todos los datos escritos en la calculadora?")) return;
    pendienteGuardar = false;
    try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE + "-sin-leer"); } catch (err) { /* nada */ }
    var p = panelActivo();
    location.href = location.href.split("#")[0] + "#" + p;
    location.reload();
  });

  // Informe: solo se imprimen las pestañas y tarjetas con datos, con fecha, enlace y referencias.
  // Cuenta como dato lo que se escribe; las listas y casillas solo eligen opciones.
  function primeroDato(e) { return e.tagName !== "SELECT" && !esMarca(e); }
  var abiertosAntes = [];
  function prepararInforme() {
    calcEventos();
    calcProbabilidad();
    calcTrinchera();
    var conDatos = false;
    document.querySelectorAll(".panel").forEach(function (panel) {
      if (panel.id === "metodologia") return;
      var tarjetas = panel.querySelectorAll(".tarjeta"), hayPanel = false;
      tarjetas.forEach(function (t) {
        var cs = campos(t), hay = cs.some(function (e) { return primeroDato(e) && cambiado(e); });
        // El selector de regresión es una opción del gráfico, no una entrada.
        if (t.id === "m-salida") hay = ultimoMag.length > 0;
        t.classList.toggle("sin-datos", cs.length > 0 && !hay);
        if (hay) hayPanel = true;
      });
      panel.classList.toggle("sin-datos", !hayPanel);
      if (hayPanel) conDatos = true;
    });
    if (!conDatos) { limpiarInforme(); return false; }
    abiertosAntes = [];
    document.querySelectorAll("main details").forEach(function (dd) {
      if (!dd.open && campos(dd).some(function (e) { return primeroDato(e) && cambiado(e); })) { dd.open = true; abiertosAntes.push(dd); }
    });
    $("i-cab").innerHTML = "<h2>Detalle de los cálculos</h2>";
    document.body.classList.add("informe");
    return true;
  }
  function limpiarInforme() {
    document.body.classList.remove("informe");
    document.querySelectorAll(".sin-datos").forEach(function (x) { x.classList.remove("sin-datos"); });
    abiertosAntes.forEach(function (dd) { dd.open = false; });
    abiertosAntes = [];
  }
  // Al imprimir sale primero el informe. El detalle va detrás si se pidió, o si se imprime desde el modo completo.
  var tituloAntes = null;
  function alImprimir() {
    if (tituloAntes !== null || !window.Informe) return;
    var listo = window.Informe.pintar();
    if (!listo) return;
    tituloAntes = document.title;
    document.title = window.Informe.titulo();
    document.body.classList.add("imprime");
    if (document.body.dataset.vista === "detalle" || $("n-anexo").checked) prepararInforme();
  }
  function trasImprimir() {
    if (tituloAntes !== null) document.title = tituloAntes;
    tituloAntes = null;
    document.body.classList.remove("imprime");
    limpiarInforme();
  }
  window.addEventListener("beforeprint", alImprimir);
  window.addEventListener("afterprint", trasImprimir);

  // ---------------------------------------------------------------------------
  // Diseño: aviso de "sin resultados", ejemplos y unidades dentro de los campos
  // ---------------------------------------------------------------------------
  function seVe(n, tope) {
    for (var x = n; x && x !== tope; x = x.parentElement) {
      if (x.hidden || x.classList.contains("vacio")) return false;
    }
    return true;
  }
  function revisarVacio(col) {
    var hay = Array.prototype.some.call(col.querySelectorAll("svg, .cifras, tbody tr, .error, .aviso"), function (n) { return seVe(n, col); });
    col.classList.toggle("con-res", hay);
  }
  document.querySelectorAll(".col-res").forEach(function (col) {
    revisarVacio(col);
    if (window.MutationObserver) {
      new MutationObserver(function () { revisarVacio(col); })
        .observe(col, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    }
  });

  function poner(id, v) {
    var e = $(id); if (!e) return;
    e.value = v;
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  }
  var EJEMPLOS = {
    magnitud: function () { $("m-ejemplo").click(); },
    escarpe: function () { $("s-ejemplo").click(); },
    momento: [["o-L", 85], ["o-W", 15], ["o-D", 2.5], ["o-D-s", 0.5]],
    tasa: [["t-D-1", 12], ["t-D-2", 2], ["t-E-1", 8], ["t-E-2", 1]],
    rtasa: [["r-D-1", 2], ["r-D-2", 0.5], ["r-T-1", 1], ["r-T-2", 0.2]],
    balance: [["b-M", 7], ["b-L", 60], ["b-W", 15], ["b-v", 2]],
    trinchera: [["k-d", 2], ["k-d-s", 0.3]],
    eventos: [["e-edades", "1250 ± 50\n2400 ± 80\n3600-3900\n5100 ± 120"]],
    probabilidad: [["p-modo", "te"], ["p-mu", 1000], ["p-te", 600], ["p-dt", 50]]
  };
  document.querySelectorAll("[data-ejemplo]").forEach(function (b) {
    b.addEventListener("click", function () {
      var ej = EJEMPLOS[b.dataset.ejemplo];
      if (typeof ej === "function") ej();
      else if (ej) {
        ej.forEach(function (par) { poner(par[0], par[1]); });
        marcarEjemplos(ej.map(function (par) { return par[0]; }), true);
      }
      $("i-nota").textContent = "Cargué valores de ejemplo. Cámbialos por tus datos.";
    });
  });

  var menu = document.querySelector(".menu-informe");
  if (menu) {
    menu.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { menu.open = false; }); });
    document.addEventListener("click", function (ev) { if (menu.open && !menu.contains(ev.target)) menu.open = false; });
  }

  var UNIDAD_OK = /^(km|km²|m|°|GPa|mm\/a|ka)$/;
  function ponerUnidad(inp, u) {
    if (!inp || inp.parentElement.classList.contains("con-unidad")) return;
    var s = document.createElement("span");
    s.className = "con-unidad";
    s.setAttribute("data-u", u);
    inp.parentNode.insertBefore(s, inp);
    s.appendChild(inp);
    inp.style.paddingRight = (1.3 + 0.6 * u.length) + "em";
  }
  document.querySelectorAll(".campo-doble").forEach(function (c) {
    var et = c.querySelector("span");
    if (!et) return;
    var cola = et.lastChild, m = et.textContent.match(/\s*\(([^()]+)\)\s*$/);
    if (!m || !cola || !UNIDAD_OK.test(m[1])) return;
    cola.textContent = cola.textContent.replace(/\s*\([^()]+\)\s*$/, "");
    c.querySelectorAll("input").forEach(function (i) { ponerUnidad(i, m[1]); });
  });
  // Nombre accesible para los campos de .campo-doble que no lo tienen.
  document.querySelectorAll(".campo-doble").forEach(function (c) {
    var et = c.querySelector("span:not(.con-unidad)"), i = c.querySelector("input");
    if (et && i && !i.getAttribute("aria-label")) i.setAttribute("aria-label", et.textContent.trim());
  });
  document.querySelectorAll(".dist").forEach(function (d) {
    var u = d.dataset.unidad, et = d.querySelector(".dist-cab span");
    if (!u || !UNIDAD_OK.test(u)) return;
    if (et) et.textContent = d.dataset.nombre;
    d.querySelectorAll("input").forEach(function (i) { ponerUnidad(i, u); });
  });

  // Estado inicial: datos del enlace (#d=...), si no los guardados en el navegador.
  var hash = (location.hash || "").slice(1), restaurado = false;
  if (hash.indexOf("d=") === 0) {
    restaurado = aplicar(decodificar(hash.slice(2)));
    if (restaurado) $("i-nota").textContent = "Datos cargados desde el enlace. Tu trabajo guardado se conserva hasta que edites.";
    else $("i-nota").textContent = "No pude leer los datos del enlace. Revisa la versión y los valores de los campos.";
  } else {
    if (hash && $(hash) && $(hash).classList.contains("panel")) abrir(hash);
    var habiaDatos = false;
    try {
      var previo = localStorage.getItem(CLAVE);
      habiaDatos = !!previo;
      restaurado = aplicar(JSON.parse(previo || "null"), true);
      // Copia de lo que no se pudo leer entero: la próxima edición sobrescribe la sesión.
      if (previo && (!restaurado || perdidos.length)) try { localStorage.setItem(CLAVE + "-sin-leer", previo); } catch (lleno) { /* sin espacio */ }
    } catch (err) { restaurado = false; }
    if (restaurado) $("i-nota").textContent = perdidos.length ? "Se recuperó tu última sesión, menos " + perdidos.length + (perdidos.length === 1 ? " campo que no se pudo leer." : " campos que no se pudieron leer.") : "Se recuperaron los datos de tu última sesión en este navegador.";
    else if (habiaDatos) $("i-nota").textContent = "No se pudo recuperar la sesión anterior. Verifica sus datos antes de editar.";
    if (restaurado && hash && $(hash) && $(hash).classList.contains("panel")) abrir(hash);
  }
  calcMagnitud(); calcInversa(); calcConv(); calcProbabilidad(); calcTrinchera();
  cargando = false;
  // Lo que usan las fichas (fichas.js) y el arranque (inicio.js).
  window.Calculadora = {
    num: num, poner: poner, vista: vista, guardar: guardarLuego, hayEjemplo: hayEjemplo, marcarEjemplos: marcarEjemplos,
    // Dato escrito por la persona, no un valor por defecto.
    dado: function (id) { var e = $(id); return !!e && cambiado(e) && String(e.value).trim() !== ""; },
    borrar: function (id) { var e = $(id); if (e) poner(id, porDefecto(e)); },
    enlace: function () { return location.href.split("#")[0] + "#d=" + codificar(estado()); },
    copiar: copiar, esc: esc, sig: sig, pct: pct, cient: cient, dist: function (p) { return leerDist(p).dist; },
    // Resultados vigentes de todas las secciones, recalculados en el momento.
    resultados: function () {
      calcMagnitud(); calcTrinchera(); calcEscarpe(); calcTasa(); calcRecurrencia(); calcBalance(); calcMomento();
      if (!vinculo) calcEventos();
      calcProbabilidad();
      return { mag: ultimoMag, alertaMag: $("m-alerta").textContent, trin: ultimaTrin, esc: ultimoEscarpe, tasa: ultimaTasa, rec: ultimaRec, balance: ultimoBalance,
        eventos: ultimosEventos, prob: ultimaProb, probMC: ultimaProbMC, mom: ultimoMom, anio: ANIO };
    },
    avisoDecimal: avisoDecimal,
    vinculada: function () { return !!vinculo; },
    fichaInicial: function () { return fichaInicial; },
    enlaceConDatos: hash.indexOf("d=") === 0,
    abrir: function (panel, campo, sinPaso) {
      abrir(panel, sinPaso);
      var e = campo && $(campo);
      if (e) (e.closest(".tarjeta") || e).scrollIntoView({ block: "start" });
    }
  };
  if (document.readyState === "complete") renderizarEcuaciones();
  else window.addEventListener("load", renderizarEcuaciones);
})();

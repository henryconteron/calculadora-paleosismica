/*
 * Datos de la falla y el informe final. Aquí no se calcula nada: se leen los resultados de las
 * secciones (Calculadora.resultados) y se ordenan. Solo entra lo que escribió la persona, así que
 * el informe sale igual con un dato que con todos.
 */
(function () {
  "use strict";
  var P = window.Paleo, C = window.Calculadora, Fichas = window.Fichas, esc = C.esc, num = C.num, dado = C.dado;
  function $(id) { return document.getElementById(id); }
  function un(x, d) { return isFinite(x) ? x.toFixed(d) : "—"; }
  var corto = Fichas.corto;
  function entre(a, b, fmt) { var x = fmt(a), y = fmt(b); return x === y ? x : x + " a " + y; }
  function con(id, u) { var s = num(id + "-s"); return num(id) + (s > 0 ? " ± " + s : "") + "\u00a0" + u; }
  function textoDist(p, u) { // tal como se escribió, sin inventar decimales
    var a = $(p + "-1").value, b = $(p + "-2").value;
    return ($(p + "-tipo").value === "uniforme" ? a + " a " + b : a + (b && num(p + "-2") > 0 ? " ± " + b : "")) + (u === "°" ? "" : "\u00a0") + u;
  }
  function m1(x) { return un(x, 1); }
  function m2(x) { return un(x, 2); }

  // ---------------------------------------------------------------------------
  // Datos de la falla
  // ---------------------------------------------------------------------------
  function texto(id) { return $(id).value.trim().replace(/\s+/g, " "); }
  function falla() { var n = texto("f-falla"); return !n ? "" : /\bfalla\b/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1) : "Falla " + n; }
  function titulo() { return "Informe" + (falla() ? " " + falla() : " paleosísmico") + (texto("f-seccion") ? ", " + texto("f-seccion") : ""); }
  function pintarTipo() { document.querySelectorAll("[data-ftipo]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.ftipo === $("f-tipo").value ? "true" : "false"); }); }
  document.querySelectorAll("[data-ftipo]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = $("f-tipo").value === b.dataset.ftipo ? "" : b.dataset.ftipo;
      C.poner("f-tipo", t); pintarTipo();
      if (t) ["m-tipo", "k-tipo", "i-tipo"].forEach(function (id) { C.poner(id, t); });
      C.guardar();
    });
  });
  function fecha(d) { return d.toLocaleDateString("es", { year: "numeric", month: "long", day: "numeric" }); }

  // ---------------------------------------------------------------------------
  // Contenido. Un bloque por ficha con datos: lo medido, lo que resulta y de dónde sale.
  // ---------------------------------------------------------------------------
  var MODELO = { youngs: ["Youngs et al. (2003)", "Y03"], moss: ["Moss et al. (2022)", "M22"], sen: ["Field et al. (2014)", "F14"] };
  function mc(r, fmt, u) { // mediana y, si hubo incertidumbre, su intervalo del 68 %
    var hay = r.p84 - r.p16 > 1e-9 * Math.abs(r.mediana);
    return { valor: fmt(r.mediana), u: u, rango: hay ? fmt(r.p16) + " a " + fmt(r.p84) : "" };
  }
  function linea(que, x, como, extra) { return Object.assign({ que: que, como: como }, x, extra); }

  function reunir() {
    var r = C.resultados(), B = [], sup = [], sinError = [], refs = {}, mags = [], cifras = [];
    function citar() { for (var i = 0; i < arguments.length; i++) refs[arguments[i]] = 1; }
    function bloque(k, medido, res, avisos) {
      var prefijos = { ruptura: ["m"], trinchera: ["k"], escarpe: ["s"], marcador: ["t"], recurrencia: ["r", "b", "e"], probabilidad: ["p"], magnitud: ["i"], plano: ["o"] };
      var ejemplo = prefijos[k].some(function (p) { return C.hayEjemplo(p + "-"); });
      B.push({ k: k, x: Fichas.datos(k), medido: medido, res: res, avisos: (avisos || []).filter(Boolean), ejemplo: ejemplo });
    }

    // Ruptura
    var ps = P.PARAMS.filter(function (p) { return dado("m-" + p) && num("m-" + p) > 0; });
    if (ps.length) {
      var tipoM = $("m-tipo").value, ppal = r.mag.filter(function (q) { return q.principal; }), fuera = r.mag.length - ppal.length;
      var med = ps.map(function (p) { if (!(num("m-" + p + "-s") > 0)) sinError.push(P.NOMBRES[p].toLowerCase()); return [P.NOMBRES[p], con("m-" + p, P.UNIDADES[p])]; });
      med.push(["Tipo de falla", P.TIPOS[tipoM]]);
      bloque("ruptura", med, ppal.map(function (q) {
        citar(q.ref);
        var s = q.sigmaVisible, sinS = q.sigmaReg === null;
        mags.push({ k: "ruptura", et: (ps.length > 1 ? P.NOMBRES[q.param] : "Ruptura") + ", " + P.REFS[q.ref].corta, M: q.M, a: s ? q.M - s : q.M, b: s ? q.M + s : q.M, punto: !s || sinS });
        return linea("Magnitud", { valor: m2(q.M), u: "", rango: s && !sinS ? m2(q.M - s) + " a " + m2(q.M + s) : "" }, P.REFS[q.ref].corta + (ps.length > 1 ? ", con " + P.NOMBRES[q.param].toLowerCase() : ""), { nota: sinS ? "La fuente no publica su dispersión." : "" });
      }), [r.alertaMag, ppal.map(function (q) {
        return q.avisos.filter(function (a) { return /Error relativo|intervalo de entrada/.test(a); }).join(" ");
      }).filter(function (a, i, l) { return a && i === l.indexOf(a); }).join(" "), !ppal.length ? "Ninguna relación aplica dentro del rango de datos con que se hizo. El modo completo muestra las estimaciones de consulta." : fuera ? (fuera > 1 ? fuera + " relaciones quedaron fuera" : "Una relación quedó fuera") + " por salir de su rango o no ser significativa." : ""]);
    }

    // Desplazamiento en trinchera
    if (dado("k-d") && num("k-d") > 0) {
      var t = r.trin, vert = $("k-tipo").value === "R";
      var mt = [[vert ? "Desplazamiento vertical en el punto" : "Desplazamiento en el punto", con("k-d", "m")], ["Tipo de falla", P.TIPOS[$("k-tipo").value]]];
      if (isFinite(num("k-xl"))) mt.push(["Posición en la ruptura (x/L)", String(num("k-xl"))]); else sup.push("La trinchera pudo estar en cualquier parte de la ruptura.");
      if (!(num("k-d-s") > 0)) sinError.push("desplazamiento en trinchera");
      if (t) {
        var q = t.r, mo = MODELO[q.modelo];
        citar("BW06", mo[1], q.fuenteAD === "M22" ? "M22" : "WC94"); if (t.base.ruptura) citar("WC93");
        mags.push({ k: "trinchera", et: "Desplazamiento en un punto", M: q.mediana, a: q.p16, b: q.p84 });
        sup.push("Para el desplazamiento en trinchera, magnitudes " + (t.base.apriori === "gr" ? "según Gutenberg-Richter con b = " + t.base.bGR : "igual de probables") + " entre " + t.control.soporte.map(function (z) { return +z.toFixed(2); }).join(" y ") + ".");
        bloque("trinchera", mt, [linea("Magnitud", mc(q, m2, ""), "Biasi y Weldon (2006), con la variación de " + mo[0])],
          [t.sd >= 0.3 * t.d ? "La aproximación lineal del error de d puede ser imprecisa." : "",
            (q.modelo === "moss" && t.tipo !== "R") || (q.modelo === "youngs" && t.tipo !== "N") ? "El modelo de D/AD procede de otro mecanismo. Resultado exploratorio." : "",
            q.enBorde ? "El resultado toca el límite de magnitudes supuesto y depende de él." : "", t.control.fuera && t.base.extrapolar ? "Se pidió extrapolar fuera del rango de la relación." : "", "Un solo punto no muestra toda la ruptura: el rango es amplio."]);
      } else bloque("trinchera", mt, [], ["No salió un resultado con estos valores. Revisa la sección en el modo completo."]);
    }

    // Escarpe
    if (r.esc) {
      var e = r.esc, me, re; citar("C95");
      var buz = num("s-buz") > 0;
      if (e.directo) { me = [["Separación vertical", num("s-alt") + "\u00a0m"]]; re = [linea("Desplazamiento neto", { valor: m2(e.directo.neto), u: "m", rango: "" }, "Separación vertical / sen(buzamiento)")]; sinError.push("altura del escarpe"); sup.push("Terreno casi plano a ambos lados del escarpe."); }
      else { me = [["Separación vertical, del perfil", m2(e.vs) + "\u00a0m"], ["Pendiente del terreno", un(e.theta, 1) + "°"]]; re = e.mc ? [linea("Desplazamiento neto", mc(e.mc.neto, m2, "m"), "Perfil topográfico, corregido por pendiente y buzamiento")] : []; }
      if (buz) me.push(["Buzamiento de la falla", con("s-buz", "").replace(/\u00a0$/, "") + "°" + (dado("s-buz") ? "" : " (supuesto)")]);
      if (buz && !dado("s-buz")) sup.push("Buzamiento de " + num("s-buz") + "° para el escarpe: es el valor inicial, no una medida.");
      sup.push("El movimiento en el escarpe sigue el buzamiento, sin componente de rumbo.");
      if (re.length) cifras.push({ k: "escarpe", et: "Movimiento en el escarpe", v: corto(e.directo ? e.directo.neto : e.mc.neto.mediana), u: "m" });
      bloque("escarpe", me, re, [C.avisoDecimal("s-perfil", false),
        e.directo && num("s-buz-s") > 0 ? "Sin perfil, la incertidumbre del buzamiento no se propaga." : "",
        e.paralelas > 3 ? "Las superficies a cada lado no son paralelas: la separación cambia según dónde se mida." : ""]);
    }

    // Rasgo desplazado
    if (r.tasa) {
      var vertical = $("t-medida").value === "vertical", dD = C.dist("t-D"), dE = C.dist("t-E"), mm = [[vertical ? "Separación vertical del rasgo" : "Desplazamiento del rasgo", textoDist("t-D", "m")], ["Edad", textoDist("t-E", "ka")]];
      if (vertical) mm.push(["Buzamiento", textoDist("t-B", "°")]);
      if (dD.tipo === "fijo") sinError.push("desplazamiento del rasgo"); if (dE.tipo === "fijo") sinError.push("edad del rasgo");
      citar("ZF09"); cifras.push({ k: "marcador", et: "Tasa", v: corto(r.tasa.mediana), u: "mm/año" });
      sup.push("La tasa fue pareja desde que se formó el rasgo.");
      bloque("marcador", mm, [linea("Tasa de deslizamiento", mc(r.tasa, corto, "mm/año"), "Desplazamiento / edad")]);
    }

    // Recurrencia
    var Ts = [], mr = [], rr = [];
    if (r.rec) {
      var rD = C.dist("r-D"), rT = C.dist("r-T");
      mr.push(["Tasa", textoDist("r-T", "mm/año")], ["Movimiento en cada sismo", textoDist("r-D", "m")]);
      if (rD.tipo === "fijo") sinError.push("movimiento por sismo"); if (rT.tipo === "fijo") sinError.push("tasa usada en la recurrencia");
      rr.push(linea("Intervalo entre sismos", mc(r.rec, corto, "años"), "Movimiento por sismo / tasa")); Ts.push(r.rec.mediana);
      sup.push("Todo el movimiento de la falla ocurre en sismos de ese tamaño.");
    }
    if (r.balance) {
      mr.push(["Balance de momento", "Mw " + con("b-M", "").trim() + ", L " + con("b-L", "km") + ", W " + con("b-W", "km") + ", tasa " + con("b-v", "mm/año")]);
      rr.push(linea("Intervalo entre sismos", mc(r.balance, corto, "años"), "Balance de momento, Brune (1968) y Wesnousky (1986)")); Ts.push(r.balance.mediana); citar("B68", "W86");
      sup.push("Acoplamiento sísmico de " + num("b-c") + " y rigidez de " + num("b-mu") + " GPa en el balance de momento.");
    }
    if (r.eventos) {
      var ev = r.eventos, n = ev.fijo ? ev.fijo.n : ev.mc.eventos;
      mr.push(["Sismos datados", n + ", edades en años AP: " + $("e-edades").value.trim().split(/[\n;]+/).filter(Boolean).join("; ") + (dado("e-curva") ? " y una curva de OxCal" : "")]);
      rr.push(linea("Intervalo medio entre sismos", ev.fijo ? { valor: corto(ev.fijo.media), u: "años", rango: "" } : mc(ev.mc.mu, corto, "años"), "Edades de " + n + " sismos", { nota: n < 5 ? "Con menos de cinco sismos, la regularidad queda mal definida." : "" }));
      Ts.push(ev.fijo ? ev.fijo.media : ev.mc.mu.mediana); if (ev.mc) citar("BR09");
      sup.push("La serie de sismos está completa" + ($("e-orden").value === "lista" ? "." : " y su orden es el de las edades."));
    }
    if (rr.length) {
      cifras.push({ k: "recurrencia", et: "Rompe cada", v: entre(Math.min.apply(null, Ts), Math.max.apply(null, Ts), corto), u: "años" });
      bloque("recurrencia", mr, rr, [r.eventos && C.avisoDecimal("e-curva", true)]);
    }

    // Probabilidad
    if (r.prob && dado("p-mu") && dado("p-te") && !$("p-mc").querySelector(".error")) {
      var p = r.prob, M = r.probMC, pc = function (z) { return C.pct(z).replace(" %", ""); };
      citar("MER02", "E99");
      cifras.push({ k: "probabilidad", et: "Otro sismo en " + corto(p.dt) + " años", v: pc(M ? M.bpt.media : p.bpt), u: "%" });
      sup.push("Aperiodicidad α de " + p.alfa + (dado("p-alfa") ? "." : ", un valor genérico (Ellsworth et al., 1999)."));
      if (!M) sinError.push("intervalo y último sismo en la probabilidad");
      bloque("probabilidad", [["Intervalo medio", corto(p.mu) + "\u00a0años"], ["Desde el último sismo", corto(p.te) + "\u00a0años"], ["Ventana", corto(p.dt) + "\u00a0años"]], [
        linea("Probabilidad de otro sismo", { valor: pc(M ? M.bpt.media : p.bpt), u: "%", rango: M ? pc(M.bpt.p16) + " a " + pc(M.bpt.p84) : "" }, "BPT, Matthews et al. (2002)" + (M ? ", promedio de la simulación" : "")),
        linea("Sin contar el último sismo", { valor: pc(M ? M.poisson.media : p.poisson), u: "%", rango: "" }, "Poisson")
      ], ["Es una probabilidad, no una predicción."]);
    }

    // Una magnitud conocida
    if (dado("i-M") && num("i-M") > 0) {
      var vistos = {}, l = P.parametrosDesdeM(num("i-M"), $("i-tipo").value).filter(function (z) { if (z.noSig || vistos[z.param]) return false; vistos[z.param] = 1; return true; });
      l.forEach(function (z) { citar(z.ref); });
      var srl = l.filter(function (z) { return z.param === "SRL"; })[0];
      if (srl) cifras.push({ k: "magnitud", et: "Ruptura para M " + num("i-M"), v: corto(srl.valor), u: "km" });
      bloque("magnitud", [["Magnitud", String(num("i-M"))], ["Tipo de falla", P.TIPOS[$("i-tipo").value]]], l.map(function (z) {
        return linea(P.NOMBRES[z.param], { valor: corto(z.valor), u: P.UNIDADES[z.param], rango: corto(z.menos1s) + " a " + corto(z.mas1s) }, P.REFS[z.ref].corta, { nota: z.fuera ? "La magnitud sale del rango de la relación." : "" });
      }), [!l.length ? "Ninguna relación aplica a esa magnitud." : ""]);
    }

    // Plano de falla
    if (r.mom && dado("o-L") && dado("o-W") && dado("o-D")) {
      var o = r.mom; citar("HK79");
      [["o-L", "largo del plano"], ["o-W", "ancho del plano"], ["o-D", "movimiento promedio del plano"]].forEach(function (z) { if (!(num(z[0] + "-s") > 0)) sinError.push(z[1]); });
      if (!dado("o-mu")) sup.push("Rigidez de la roca de " + num("o-mu") + " GPa para el plano de falla.");
      mags.push({ k: "plano", et: "Plano de falla", M: o.mw, a: o.mw - o.sigmaMw, b: o.mw + o.sigmaMw, punto: !(o.sigmaMw > 0) });
      bloque("plano", [["Largo", con("o-L", "km")], ["Ancho", con("o-W", "km")], ["Movimiento promedio", con("o-D", "m")], ["Rigidez", con("o-mu", "GPa") + (dado("o-mu") ? "" : " (supuesta)")]], [
        linea("Magnitud", { valor: m2(o.mw), u: "", rango: o.sigmaMw > 0 ? m2(o.mw - o.sigmaMw) + " a " + m2(o.mw + o.sigmaMw) : "" }, "Momento sísmico, Hanks y Kanamori (1979)"),
        linea("Momento sísmico", { valor: C.cient(o.m0, false).replace("e", " × 10^"), u: "N·m", rango: "" }, "Rigidez × área × movimiento")
      ]);
    }
    if (mags.length) {
      var ms = mags.map(function (z) { return z.M; });
      cifras.unshift({ k: mags[0].k, et: "Magnitud", v: entre(Math.min.apply(null, ms), Math.max.apply(null, ms), m1), u: "" });
    }
    var orden = Fichas.lista, faltan = [];
    B.sort(function (a, b) { return orden.indexOf(a.k) - orden.indexOf(b.k); });
    orden.forEach(function (k) {
      if (B.some(function (b) { return b.k === k; })) return;
      var s = Fichas.estado(k);
      if (s.parcial) faltan.push(Fichas.datos(k).nombre + ": falta " + Fichas.unir(s.faltan) + ".");
      else if (s.hay) faltan.push(Fichas.datos(k).nombre + ": los datos están incompletos o tienen un error. Revísalos en el modo completo.");
    });
    return { B: B, cifras: cifras, mags: mags, sup: sup.filter(function (z, i) { return sup.indexOf(z) === i; }), sinError: sinError, refs: refs, faltan: faltan, revisar: comparar(r, mags, Ts) };
  }

  // Dónde los datos no cuadran entre sí. Solo señala; no decide cuál está bien.
  function lejos(a, b) { return a > 0 && b > 0 && Math.abs(Math.log(a / b)) > Math.log(1.25); }
  function comparar(r, mags, Ts) {
    var l = [], k = {}; mags.forEach(function (z) { k[z.k] = 1; });
    if (Object.keys(k).length > 1) {
      // Se comparan los rangos. Una estimación sin dispersión publicada es un punto: basta con que caiga dentro.
      var con1s = mags.filter(function (z) { return z.b > z.a; }), puntos = mags.filter(function (z) { return !(z.b > z.a); });
      if (con1s.length) {
        var a = Math.max.apply(null, con1s.map(function (z) { return z.a; })), b = Math.min.apply(null, con1s.map(function (z) { return z.b; }));
        var dentro = puntos.every(function (q) { return con1s.every(function (z) { return q.M >= z.a - 0.005 && q.M <= z.b + 0.005; }); });
        l.push(a <= b && dentro ? { bien: true, t: "Las magnitudes son compatibles dentro de ±1σ" + (con1s.length > 1 ? ": los rangos coinciden " + (m1(a) === m1(b) ? "cerca de " + m1(a) : "entre " + m1(a) + " y " + m1(b)) : "") + "." } :
          { t: "Las magnitudes no coinciden dentro de ±1σ. Puede que sean sismos distintos, que una medida no represente toda la ruptura o que falte incertidumbre." });
      } else {
        var ms = mags.map(function (z) { return z.M; });
        l.push({ t: "Las magnitudes difieren en " + m1(Math.max.apply(null, ms) - Math.min.apply(null, ms)) + ". Sin dispersión no se puede decir si son compatibles." });
      }
    }
    var tipos = {}, usados = [["m-tipo", P.PARAMS.some(function (p) { return dado("m-" + p); })], ["k-tipo", dado("k-d")], ["i-tipo", dado("i-M")]];
    usados.forEach(function (z) { if (z[1]) tipos[$(z[0]).value] = 1; });
    var lt = Object.keys(tipos).map(function (t) { return P.TIPOS[t].toLowerCase(); });
    if (lt.length > 1) l.push({ t: "Usaste tipos de falla distintos según el dato: " + Fichas.unir(lt) + "." });
    if (r.tasa && r.rec && dado("r-T-1") && $("r-T-tipo").value === "normal" && lejos(r.tasa.mediana, num("r-T-1"))) l.push({ t: "La recurrencia usa " + num("r-T-1") + " mm/año, pero el rasgo desplazado da " + corto(r.tasa.mediana) + "." });
    if (Ts.length > 1 && lejos(Math.max.apply(null, Ts), Math.min.apply(null, Ts))) l.push({ t: "El intervalo entre sismos cambia según el método: de " + corto(Math.min.apply(null, Ts)) + " a " + corto(Math.max.apply(null, Ts)) + " años." });
    if (Ts.length && r.prob && dado("p-mu") && Ts.every(function (t) { return lejos(t, r.prob.mu); })) l.push({ t: "La probabilidad usa un intervalo de " + corto(r.prob.mu) + " años, pero la recurrencia da " + entre(Math.min.apply(null, Ts), Math.max.apply(null, Ts), corto) + "." });
    if (r.rec && dado("k-d") && $("r-D-tipo").value === "normal" && lejos(num("r-D-1"), num("k-d"))) l.push({ t: "La recurrencia supone " + num("r-D-1") + " m por sismo y en el punto mediste " + num("k-d") + " m." });
    if (dado("i-M") && mags.length) {
      var lo = Math.min.apply(null, mags.map(function (z) { return z.a; })), hi = Math.max.apply(null, mags.map(function (z) { return z.b; }));
      if (num("i-M") < lo - 0.05 || num("i-M") > hi + 0.05) l.push({ t: "La magnitud " + num("i-M") + " que escribiste sale del rango que dan tus medidas, " + m1(lo) + " a " + m1(hi) + "." });
    }
    if (r.prob && dado("p-te") && r.prob.te > r.prob.mu) l.push({ t: "Desde el último sismo pasó más tiempo que el intervalo medio." });
    return l;
  }

  // ---------------------------------------------------------------------------
  // Hoja
  // ---------------------------------------------------------------------------
  function eje(mags) { // barras en porcentajes: el texto no se encoge en el celular
    var a = Math.min.apply(null, mags.map(function (z) { return z.a; })), b = Math.max.apply(null, mags.map(function (z) { return z.b; }));
    a = Math.floor(a * 2 - 0.1) / 2; b = Math.ceil(b * 2 + 0.1) / 2;
    var x = function (v) { return (100 * (v - a) / (b - a)).toFixed(2) + "%"; }, marcas = [];
    for (var m = a; m <= b + 1e-9; m += 0.5) marcas.push(m);
    return "<div class='cmp'>" + mags.map(function (z) {
      return "<div class='cmp-fila' style='--tono:" + Fichas.datos(z.k).tono[0] + "'><p>" + esc(z.et) + " <b>" + m1(z.M) + "</b></p><div class='cmp-eje'>" +
        marcas.map(function (q) { return "<s style='left:" + x(q) + "'></s>"; }).join("") +
        (z.b > z.a ? "<i style='left:" + x(z.a) + ";right:" + (100 - parseFloat(x(z.b))).toFixed(2) + "%'></i>" : "") + "<b class='" + (z.punto ? "hueco" : "") + "' style='left:" + x(z.M) + "'></b></div></div>";
    }).join("") + "<div class='cmp-num' aria-hidden='true'>" + marcas.map(function (q) { return "<span style='left:" + x(q) + "'>" + q.toFixed(1) + "</span>"; }).join("") + "</div></div>";
  }
  function lista(l) { return "<ul>" + l.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }
  function potencia(t) { return esc(t).replace(/\^(\d+)/, "<sup>$1</sup>"); }
  function ficha(D) { // datos de cabecera que sí están
    var t = $("f-tipo"), l = [["Sección", texto("f-seccion")], ["Lugar", texto("f-lugar")], ["Tipo de falla", t.value ? t.options[t.selectedIndex].text : ""], ["Midió", texto("f-autor")],
      ["Fecha de campo", $("f-fecha").value ? fecha(new Date($("f-fecha").value + "T12:00")) : ""], ["Fecha del informe", fecha(new Date())]];
    return l.filter(function (z) { return z[1]; });
  }
  function referencias(D) {
    return Object.keys(D.refs).map(function (k) { return P.REFS[k]; }).sort(function (a, b) { return a.completa.localeCompare(b.completa, "es"); });
  }
  var ultimo = null;
  function pintar() {
    var D = ultimo = reunir(), h = $("hoja"), ok = D.B.length > 0;
    document.querySelectorAll("#n-pdf, #n-copiar, #n-enlace").forEach(function (b) { b.disabled = !ok; });
    if (!ok) {
      h.innerHTML = "<h2 class='inf-tit'>" + esc(falla() || "Tu informe") + "</h2><p>Todavía no hay datos. Con uno solo ya sale el informe.</p>" + (D.faltan.length ? lista(D.faltan) : "") +
        "<p><button type='button' class='boton' data-volver>Elegir qué mediste</button></p>";
      return false;
    }
    // Con la misma dirección y otro «#», el navegador lo toma por un salto interno y el PDF pierde el enlace.
    var url = $("n-incluir").checked ? C.enlace().replace(/(\?[^#]*)?#/, "?informe#") : "", hayRango = D.B.some(function (b) { return b.res.some(function (z) { return z.rango; }); });
    h.innerHTML = "<header><p class='inf-sub'>Informe paleosísmico</p><h2 class='inf-tit'>" + esc(falla() || "Falla sin nombre") + "</h2><dl class='inf-datos'>" +
      ficha(D).map(function (z) { return "<div><dt>" + z[0] + "</dt><dd>" + esc(z[1]) + "</dd></div>"; }).join("") + "</dl></header>" +
      (D.B.some(function (b) { return b.ejemplo; }) ? "<p class='aviso'>Este informe contiene datos de ejemplo. Los resultados que los usan son ilustrativos.</p>" : "") +
      (D.cifras.length ? "<div class='inf-cifras'>" + D.cifras.map(function (z) { return "<div style='--tono:" + Fichas.datos(z.k).tono[0] + "'><span>" + esc(z.et) + "</span><b>" + z.v + (z.u ? "<small> " + z.u + "</small>" : "") + "</b></div>"; }).join("") + "</div>" : "") +
      (D.mags.length > 1 || D.revisar.length ? "<section><h3>" + (D.revisar.length ? "¿Cuadran los datos?" : "Magnitud según cada relación") + "</h3>" + (D.mags.length > 1 ? eje(D.mags) + "<p class='nota'>La barra es ±1σ; el punto hueco no tiene dispersión. No se promedian, porque comparten datos y relaciones.</p>" : "") +
        D.revisar.map(function (z) { return "<p class='" + (z.bien ? "inf-bien" : "aviso") + "'>" + esc(z.t) + "</p>"; }).join("") + "</section>" : "") +
      "<section><h3>Medidas y resultados</h3>" + (hayRango ? "<p class='nota'>Los rangos son de ±1σ o del 68 %.</p>" : "") + D.B.map(function (b) {
        return "<div class='inf-bloque' style='--tono:" + b.x.tono[0] + "'><h4>" + b.x.nombre + (b.ejemplo ? " (con datos de ejemplo)" : "") + "</h4><dl class='inf-med'>" + b.medido.map(function (z) { return "<div><dt>" + esc(z[0]) + "</dt><dd>" + esc(z[1]) + "</dd></div>"; }).join("") + "</dl>" +
          b.res.map(function (z) {
            return "<div class='inf-res'><p>" + esc(z.que) + "<small>" + esc(z.como) + (z.nota ? ". " + esc(z.nota) : "") + "</small></p><p class='inf-val'><b>" + potencia(z.valor) + "</b>" + (z.u ? "\u00a0" + z.u : "") + (z.rango ? "<small>" + z.rango + "</small>" : "") + "</p></div>";
          }).join("") + b.avisos.map(function (a) { return "<p class='nota'>" + esc(a) + "</p>"; }).join("") + "</div>";
      }).join("") + "</section>" +
      ($("f-notas").value.trim() ? "<section><h3>Notas</h3><p class='inf-notas'>" + esc($("f-notas").value.trim()) + "</p></section>" : "") +
      (D.sup.length || D.sinError.length ? "<section><h3>Qué se supuso</h3>" + lista(D.sup.concat(D.sinError.length ? ["Sin error de medida en: " + D.sinError.filter(function (z, i, a) { return a.indexOf(z) === i; }).join(", ") + ". Los rangos no lo incluyen."] : [])) + "</section>" : "") +
      (D.faltan.length ? "<section><h3>Qué falta</h3>" + lista(D.faltan) + "</section>" : "") +
      "<section><h3>Referencias</h3><ul class='referencias'>" + referencias(D).map(function (q) { return "<li>" + esc(q.completa) + (q.doi ? " <a href='" + esc(q.doi) + "' rel='noopener'>" + esc(q.doi.replace("https://", "")) + "</a>" : "") + "</li>"; }).join("") + "</ul></section>" +
      "<p class='inf-pie'>Estimaciones con incertidumbre, hechas con la calculadora paleosísmica. " + (url && url.length <= 4000 ? "<a href='" + esc(url) + "'>Abrir este informe con sus datos</a>." : "") + "</p>";
    return true;
  }
  function comoTexto() {
    var D = ultimo, l = [titulo()].concat(ficha(D).map(function (z) { return z[0] + ": " + z[1]; }));
    D.B.forEach(function (b) {
      l.push("", b.x.nombre.toUpperCase() + (b.ejemplo ? " (con datos de ejemplo)" : ""));
      b.medido.forEach(function (z) { l.push(z[0] + ": " + z[1]); });
      b.res.forEach(function (z) { l.push("→ " + z.que + ": " + z.valor + (z.u ? " " + z.u : "") + (z.rango ? " (" + z.rango + ")" : "") + ". " + z.como + "." + (z.nota ? " " + z.nota : "")); });
      b.avisos.forEach(function (a) { l.push(a); });
    });
    if (D.revisar.length) l = l.concat(["", "¿CUADRAN LOS DATOS?"], D.revisar.map(function (z) { return z.t; }));
    if ($("f-notas").value.trim()) l.push("", "NOTAS", $("f-notas").value.trim());
    if (D.sup.length || D.sinError.length) l = l.concat(["", "QUÉ SE SUPUSO"], D.sup, D.sinError.length ? ["Sin error de medida en: " + D.sinError.join(", ") + "."] : []);
    if (D.faltan.length) l = l.concat(["", "QUÉ FALTA"], D.faltan);
    return l.concat(["", "REFERENCIAS"], referencias(D).map(function (q) { return q.completa + (q.doi ? " " + q.doi : ""); }), ["", "Los rangos son de ±1σ o del 68 %. Hecho con la calculadora paleosísmica."]).join("\n").replace(/\u202f|\u00a0/g, " ");
  }

  function abrir(sinPaso) { C.vista("informe", "informe", sinPaso); pintar(); }
  function contar() { return Fichas.lista.filter(function (k) { return Fichas.estado(k).hay; }).length; }
  document.addEventListener("vista", function (ev) {
    if (ev.detail !== "inicio") return;
    var n = contar(), b = $("ini-informe"), m = ["f-lugar", "f-autor", "f-fecha", "f-tipo", "f-notas"].filter(dado).length; pintarTipo();
    document.querySelector("#f-mas summary").textContent = "Más datos" + (m ? " (" + m + ")" : "");
    b.classList.toggle("con", n > 0);
    b.innerHTML = "<p>" + (n ? "<b>" + n + " de " + Fichas.lista.length + "</b> con datos" : "Tu informe se arma con lo que pongas. Un dato basta.") + "</p>" + (n ? "<button type='button' class='boton claro' data-informe>Ver el informe</button>" : "");
  });
  $("ini-informe").addEventListener("click", function (ev) { if (ev.target.closest("[data-informe]")) abrir(); });
  $("hoja").addEventListener("click", function (ev) { if (ev.target.closest("[data-volver]")) C.vista("inicio", "inicio"); });
  $("v-informe").addEventListener("click", function () { abrir(); });
  $("i-imprimir").addEventListener("click", function () { abrir(); });
  $("n-incluir").addEventListener("change", pintar);
  $("n-pdf").addEventListener("click", function () {
    $("i-nota").textContent = "En el diálogo de impresión elige «Guardar como PDF».";
    window.print();
  });
  $("n-copiar").addEventListener("click", function () { pintar(); C.copiar(comoTexto(), this); });
  $("n-enlace").addEventListener("click", function () { C.copiar(C.enlace(), this); });
  // Primer resultado del modo completo para una ficha: lo que ya calcula, con los errores que escribió la persona.
  function resultado(k) {
    var b = reunir().B.filter(function (z) { return z.k === k && z.res.length; })[0], z = b && b.res[0];
    return z ? { medido: b.medido, titulo: z.que, valor: potencia(z.valor), u: z.u, rango: z.rango } : null;
  }
  window.Informe = { resultado: resultado, abrir: abrir, pintar: pintar, titulo: titulo };
})();

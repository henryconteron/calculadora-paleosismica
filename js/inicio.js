/* Arranque y navegación entre el inicio, las fichas y el modo completo. */
(function () {
  "use strict";
  var C = window.Calculadora, Fichas = window.Fichas;
  function esPanel(h) { var e = document.getElementById(h); return !!(e && e.classList.contains("panel")); }

  // Dibuja lo que dice la dirección, sin sumar pasos al historial.
  function ruta() {
    var h = (location.hash || "").slice(1);
    if (h.indexOf("ficha-") === 0 && Fichas.existe(h.slice(6))) Fichas.abrir(h.slice(6), true);
    else if (h === "informe") window.Informe.abrir(true);
    else if (esPanel(h)) C.abrir(h, null, true);
    else if (h.indexOf("d=") !== 0) C.vista("inicio", "inicio", true);
  }
  document.getElementById("v-inicio").addEventListener("click", function () { C.vista("inicio", "inicio"); });
  document.querySelectorAll("[data-ir]").forEach(function (b) { b.addEventListener("click", function () { C.abrir(b.dataset.ir); }); });
  window.addEventListener("popstate", ruta);
  // Con la página ya abierta, tocar un enlace solo cambia el ancla. Hay que volver a cargar para leerlo.
  window.addEventListener("hashchange", function () { if (location.hash.indexOf("#d=") === 0) location.reload(); });

  var h = (location.hash || "").slice(1), f = C.fichaInicial();
  if (h.indexOf("ficha-") === 0 || h === "informe") ruta();
  else if (h === "inicio") C.vista("inicio", "inicio", true);
  else if (f === "informe") window.Informe.abrir(true);
  else if (f && Fichas.existe(f)) Fichas.abrir(f, true);
  if (document.body.dataset.vista === "inicio") C.vista("inicio", "inicio", true);
})();

// Prueba de la página completa en Chrome sin ventana. No necesita instalar nada: solo Node 22 y Chrome.
// Uso: node tests/pagina.mjs   (CHROME=/ruta/al/navegador si no lo encuentra)
// Recorre todas las pestañas en escritorio y en celular y falla si hay errores de JavaScript, archivos
// propios que no cargan, bloqueos de la política de seguridad o contenido más ancho que la pantalla.
// Los servicios externos (mapas de fondo, USGS…) pueden fallar sin que falle la prueba.
import { createServer } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".geojson": "application/geo+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const servidor = createServer(async (req, res) => {
  let ruta = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\]|\.\.)+/, "");
  if (!ruta || /[/\\]$/.test(ruta)) ruta += "index.html";
  if (ruta === "favicon.ico") { res.writeHead(204); return res.end(); }
  try {
    const datos = await readFile(join(raiz, ruta));
    res.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream" }); res.end(datos);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const base = "http://127.0.0.1:" + servidor.address().port + "/";

const candidatos = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"];
const chrome = candidatos.find((c) => c && existsSync(c));
if (!chrome) { console.error("No encontré Chrome. Indica su ruta en la variable CHROME."); process.exit(2); }
const perfil = await mkdtemp(join(tmpdir(), "pagina-"));
const proceso = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0",
  "--user-data-dir=" + perfil, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const direccion = await new Promise((ok, mal) => {
  let texto = "";
  proceso.stderr.on("data", (d) => { texto += d; const m = /ws:\/\/\S+/.exec(texto); if (m) ok(m[0]); });
  proceso.on("exit", () => mal(new Error("Chrome se cerró al iniciar")));
  setTimeout(() => mal(new Error("Chrome no respondió")), 30000).unref();
});
const ws = new WebSocket(direccion);
await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
let numero = 0; const espera = new Map(), oyentes = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const p = espera.get(m.id); espera.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); }
  else oyentes.forEach((f) => f(m));
};
const pedir = (method, params = {}, sessionId) => new Promise((ok, mal) => { espera.set(++numero, [ok, mal]); ws.send(JSON.stringify({ id: numero, method, params, sessionId })); });
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const fallos = []; let pestanas = 0, fichas = 0;
async function revisar(nombre, ancho, alto, movil) {
  const { targetId } = await pedir("Target.createTarget", { url: "about:blank" });
  const { sessionId: s } = await pedir("Target.attachToTarget", { targetId, flatten: true });
  const oir = (m) => {
    if (m.sessionId !== s) return;
    if (m.method === "Runtime.exceptionThrown") { const e = m.params.exceptionDetails; fallos.push(nombre + ": " + (e.exception?.description || e.text).split("\n").slice(0, 2).join(" ")); }
    if (m.method === "Network.responseReceived" && m.params.response.url.startsWith(base) && m.params.response.status >= 400) fallos.push(nombre + ": " + m.params.response.status + " en " + m.params.response.url.slice(base.length));
    if (m.method === "Log.entryAdded" && /Content Security Policy/.test(m.params.entry.text)) fallos.push(nombre + ": " + m.params.entry.text.slice(0, 260));
  };
  oyentes.push(oir);
  for (const d of ["Page", "Runtime", "Network", "Log"]) await pedir(d + ".enable", {}, s);
  await pedir("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: 1, mobile: movil }, s);
  const evaluar = async (expression) => {
    const r = await pedir("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, s);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await pedir("Page.navigate", { url: base }, s);
  for (let i = 0; i < 100 && (await evaluar("document.readyState")) !== "complete"; i++) await pausa(100);
  await pausa(1500);
  const sobra = () => evaluar("document.documentElement.scrollWidth - document.documentElement.clientWidth");
  if (!(await evaluar("document.title"))) fallos.push(nombre + ": la página no tiene título");
  const botones = "[...document.querySelectorAll('[role=tab], .pestanas button')]", n = await evaluar(botones + ".length");
  for (let i = -1; i < n; i++) {
    let cual = "inicio";
    if (i >= 0) { cual = await evaluar(`(() => { const b = ${botones}[${i}]; b.click(); return b.textContent.trim(); })()`); await pausa(350); pestanas++; }
    const x = await sobra();
    if (x > 1) fallos.push(`${nombre}: «${cual}» se sale ${x} px de la pantalla`);
  }
  // Fichas: abrir cada una, mover el dato, llevarlo al modo completo y volver atrás.
  const claves = await evaluar("Fichas.lista");
  for (const k of claves) {
    await evaluar("document.getElementById('v-inicio').click()"); await pausa(60);
    await evaluar(`document.querySelector('[data-ficha=${k}]').click()`); await pausa(250);
    if (await sobra() > 1) fallos.push(`${nombre}: la ficha «${k}» se sale de la pantalla`);
    const r = await evaluar(`(async () => {
      const v = document.getElementById('vista-ficha'), lee = () => v.querySelector('.f-valor')?.textContent || '';
      const b = v.querySelector('input[type=range]'), pon = async (p) => { b.value = p; b.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((x) => setTimeout(x, 400)); };
      await pon(300); const antes = lee(); await pon(700);
      b.dispatchEvent(new Event('change', { bubbles: true }));
      return { antes, despues: lee(), numero: v.querySelector('input[type=number]').value };
    })()`);
    if (!/\d/.test(r.antes) || !/\d/.test(r.despues) || r.antes === r.despues) fallos.push(`${nombre}: la ficha «${k}» no responde (${r.antes} → ${r.despues})`);
    fichas++;
  }
  // El valor llega al campo de la sección completa y «atrás» devuelve a la ficha y al inicio.
  const paso = await evaluar(`(async () => {
    const e = (ms) => new Promise((x) => setTimeout(x, ms)), id = (x) => document.getElementById(x), vista = () => document.body.dataset.vista;
    document.querySelectorAll('main input[id]').forEach((x) => Calculadora.borrar(x.id));
    id('v-inicio').click(); document.querySelector('[data-ficha=marcador]').click(); await e(100);
    const v = id('vista-ficha'), n = v.querySelectorAll('input[type=number]');
    n[0].value = '30'; n[0].dispatchEvent(new Event('input', { bubbles: true })); n[1].value = '10'; n[1].dispatchEvent(new Event('input', { bubbles: true }));
    const tasa = v.querySelector('.f-valor').textContent; v.querySelector('[data-sigue]').click(); await e(150);
    const pasa = v.querySelector('input[type=number]').value; v.querySelector('[data-detalle]').click(); await e(400);
    const s = [vista(), id('t-D-1').value, id('t-E-1').value, id('r-T-1').value, document.querySelector('.panel.activo').id];
    history.back(); await e(300); s.push(vista(), Fichas.actual()); history.back(); await e(300); s.push(Fichas.actual()); history.back(); await e(300); s.push(vista());
    return [tasa, pasa, ...s].join('|');
  })()`);
  if (paso !== "3 mm al año|3|detalle|30|10|3|recurrencia|ficha|recurrencia|marcador|inicio") fallos.push(nombre + ": recorrido de fichas distinto del esperado: " + paso);
  // Informe: vacío sin datos, los números de ejemplo no entran, sale con un solo dato y con todos, y escapa lo que se escribe.
  const inf = await evaluar(`(async () => {
    const e = (ms) => new Promise((x) => setTimeout(x, ms)), id = (x) => document.getElementById(x), malas = [], bloques = () => [...document.querySelectorAll('.inf-bloque h4')].map((x) => x.textContent).join();
    const quitar = () => { document.querySelectorAll('main input[id], main textarea[id]').forEach((x) => Calculadora.borrar(x.id)); };
    const abre = async (k) => { id('v-inicio').click(); document.querySelector('[data-ficha=' + k + ']').click(); await e(30); return id('vista-ficha'); };
    const pon = (v, i, x) => { const n = v.querySelectorAll('input[type=number]')[i]; n.value = x; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); };
    quitar();
    for (const k of Fichas.lista) { const v = await abre(k); if (v.querySelector('.f-ej').hidden) malas.push('ejemplo sin marcar en ' + k); v.querySelector('[data-sigue]').click(); await e(30); }
    if (document.body.dataset.vista !== 'informe' || bloques() || !id('n-pdf').disabled) malas.push('entran números de ejemplo: ' + bloques());
    let v = await abre('marcador'); pon(v, 0, '12'); Informe.abrir();
    if (bloques() || !/falta la edad/.test(id('hoja').textContent)) malas.push('dato a medias: ' + id('hoja').textContent.slice(0, 80));
    quitar(); v = await abre('escarpe'); pon(v, 0, '4'); v.querySelector('[data-sigue]').click(); await e(30);
    if (Calculadora.num('t-D-1') !== 4.6 || Calculadora.dado('t-E-1')) malas.push('paso de escarpe a rasgo: ' + Calculadora.num('t-D-1'));
    Informe.abrir(); if (bloques() !== 'Un escarpe' || !/4\\.62/.test(id('hoja').textContent) || !/supuesto/.test(id('hoja').textContent)) malas.push('informe de un dato: ' + bloques());
    v = await abre('marcador'); pon(v, 0, '20'); v = await abre('escarpe'); v.querySelector('[data-sigue]').click(); await e(30);
    if (Calculadora.num('t-D-1') !== 20) malas.push('la ficha anterior pisa un dato escrito');
    id('vista-ficha').querySelector('[data-usar]').click(); if (Calculadora.num('t-D-1') !== 4.6) malas.push('no deja usar el valor de la ficha anterior');
    quitar(); Calculadora.poner('f-falla', '<b id=malo>X'); Calculadora.poner('f-notas', '<img src=x>');
    const todos = { ruptura: ['60'], trinchera: ['1.8'], escarpe: ['3', '60'], marcador: ['12', '8'], recurrencia: ['1.5', '2'], probabilidad: ['1300', '600'], magnitud: ['7'], plano: ['60', '15', '2'] };
    for (const k in todos) { v = await abre(k); todos[k].forEach((x, i) => pon(v, i, x)); }
    if (id('s-buz').value !== '60.0') malas.push('el buzamiento confirmado sigue como supuesto');
    const sac = (id('m-escenario') || { href: '' }).href.split('escenario-sismico/?mw='); if (!(+sac[1] > 6 && +sac[1] < 8)) malas.push('enlace al escenario: ' + sac);
    id('v-inicio').click(); if (document.querySelectorAll('.ficha.lista').length !== 8) malas.push('marcas del inicio');
    Informe.abrir(); await e(100);
    if (bloques().split(',').length !== 8) malas.push('informe completo: ' + bloques());
    if (id('malo') || document.querySelector('#hoja img') || !Informe.titulo().includes('<b')) malas.push('texto sin escapar');
    if (/NaN|undefined|null|Infinity/.test(id('hoja').textContent)) malas.push('valor vacío en el informe');
    if (document.documentElement.scrollWidth > innerWidth + 1) malas.push('el informe se sale de la pantalla');
    quitar(); return malas;
  })()`);
  inf.forEach((m) => fallos.push(nombre + ": " + m));
  // El modo completo repite nombre, orden y color de las fichas, y «Menos detalle» vuelve a la misma.
  const orden = await evaluar(`(async () => {
    const e = (ms) => new Promise((x) => setTimeout(x, ms)), malas = [];
    const pes = [...document.querySelectorAll('.pestanas button')], nombres = [...document.querySelectorAll('.ficha')].map((f) => [f.dataset.ficha, f.querySelector('.ficha-nombre').textContent, getComputedStyle(f).backgroundColor]);
    const paneles = [...document.querySelectorAll('.panel')].map((x) => x.id).join();
    if (paneles !== pes.map((b) => b.dataset.panel).join()) malas.push('secciones en otro orden: ' + paneles);
    for (let i = 0; i < nombres.length; i++) {
      const [k, n, c] = nombres[i], b = pes[i]; b.click(); await e(30);
      const banda = document.querySelector('.panel.activo .banda'), caja = banda.getBoundingClientRect(), boton = banda.querySelector('button').getBoundingClientRect();
      if (b.textContent.trim() !== n || banda.querySelector('.banda-nombre').textContent !== n) malas.push(n + ' ≠ ' + b.textContent.trim());
      if (getComputedStyle(b).backgroundColor !== c || getComputedStyle(banda).backgroundColor !== c) malas.push('color de ' + n);
      if (boton.right > caja.right || boton.left < caja.left) malas.push('botón fuera en ' + n);
      banda.querySelector('button').click(); await e(30);
      if (document.body.dataset.vista !== 'ficha' || Fichas.actual() !== k) malas.push('«Menos detalle» de ' + n);
      document.querySelector('[data-detalle]').click(); await e(30);
      if (document.querySelector('.panel.activo').id !== b.dataset.panel) malas.push('«Más detalle» de ' + n);
    }
    return malas;
  })()`);
  orden.forEach((m) => fallos.push(nombre + ": " + m));
  // Con un error escrito en el modo completo, la ficha enseña ese resultado y no uno simplificado ni un hueco.
  const conError = await evaluar(`(async () => {
    const e = (ms) => new Promise((x) => setTimeout(x, ms)), id = (x) => document.getElementById(x);
    for (const [k, v] of [['t-D-tipo', 'normal'], ['t-E-tipo', 'normal'], ['t-D-1', '20'], ['t-D-2', '2'], ['t-E-1', '10'], ['t-E-2', '1']]) Calculadora.poner(k, v);
    id('v-inicio').click(); document.querySelector('[data-ficha=marcador]').click(); await e(80);
    const t = id('vista-ficha').querySelector('.f-res').textContent; document.querySelectorAll('main input[id]').forEach((x) => Calculadora.borrar(x.id));
    return t;
  })()`);
  if (!/2\.0|2 mm|2,0/.test(conError) || !/Rango/.test(conError)) fallos.push(nombre + ": ficha con error de medida: " + conError);
  // La sesión propia se recupera aunque traiga un campo desconocido; un enlace así se rechaza y no la toca.
  const recarga = async (hash) => { await pedir("Page.navigate", { url: "about:blank" }, s); await pausa(100); await pedir("Page.navigate", { url: base + hash }, s);
    for (let i = 0; i < 100 && !(await evaluar("document.readyState === 'complete' && !!window.Calculadora").catch(() => false)); i++) await pausa(100); await pausa(300); };
  const malo = { v: 2, s: 1, d: { "t-D-1": "12", "campo-que-no-existe": "5" }, p: "tasa" };
  await pausa(600); // que termine el guardado pendiente
  await evaluar(`localStorage.setItem('calculadora-paleosismica-v1', ${JSON.stringify(JSON.stringify(malo))})`);
  await recarga("");
  if (await evaluar("Calculadora.num('t-D-1')") !== 12) fallos.push(nombre + ": no recupera la sesión propia con un campo desconocido");
  await recarga("#d=" + Buffer.from(JSON.stringify(Object.assign({}, malo, { d: { "t-D-1": "99", otro: "1" } }))).toString("base64url"));
  if (await evaluar("Calculadora.dado('t-D-1')")) fallos.push(nombre + ": acepta a medias un enlace dañado");
  if (!/"12"/.test(await evaluar("localStorage.getItem('calculadora-paleosismica-v1')"))) fallos.push(nombre + ": un enlace dañado pisa la sesión");
  await evaluar("localStorage.clear()");
  oyentes.splice(oyentes.indexOf(oir), 1);
  await pedir("Target.closeTarget", { targetId });
}
try {
  await revisar("escritorio", 1366, 850, false);
  await revisar("celular", 360, 740, true);
} catch (e) { fallos.push(e.message); }
ws.close(); proceso.kill(); servidor.close(); servidor.closeAllConnections();
await new Promise((ok) => { if (proceso.exitCode !== null) ok(); else { proceso.on("exit", ok); setTimeout(ok, 3000).unref(); } });
await rm(perfil, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
[...new Set(fallos)].forEach((f) => console.log("FALLA " + f));
console.log(fallos.length ? fallos.length + " fallos" : `Página OK: ${pestanas} pestañas y ${fichas} fichas revisadas en escritorio y celular`);
process.exit(fallos.length ? 1 : 0);

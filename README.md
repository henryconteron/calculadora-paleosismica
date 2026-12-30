# Calculadora paleosísmica

Español · [English](README.en.md)

Página web para estimar la magnitud de paleosismos y parámetros de actividad de fallas a partir de datos de campo y de trinchera. Funciona en el navegador (también en el celular), sin instalar nada y sin servidor.

**Usar en línea:** https://henryconteron.github.io/calculadora-paleosismica/

La página abre con ocho fichas: eliges lo que mediste, mueves el dato y ves la respuesta. **Más detalle** pasa ese dato al modo completo, con todas las relaciones, incertidumbres, tablas e informe.

## Qué calcula el modo completo

Las secciones siguen el orden, el nombre y el color de las fichas.

| Sección | Qué hace |
|---|---|
| Una ruptura | M a partir de longitud de ruptura superficial (SRL), longitud en el subsuelo (RLD), ancho (RW), área (RA), desplazamiento máximo (MD) y promedio (AD). Propaga la incertidumbre del dato medido junto con la de la regresión, muestra un gráfico de comparación entre relaciones y la curva de regresión con tu dato, y avisa cuando el dato sale del rango de la regresión. Exporta a CSV. |
| Un desplazamiento | Magnitud desde un desplazamiento medido en trinchera, con probabilidad bayesiana (Biasi y Weldon, 2006). |
| Un escarpe | Separación vertical desde un perfil topográfico pegado como texto, con ajuste de las superficies y la cara, y desplazamiento neto corregido por la pendiente del terreno y el buzamiento (Monte Carlo). |
| Un rasgo desplazado | Tasa de deslizamiento por Monte Carlo (distribuciones normal, uniforme o fija para desplazamiento, edad y buzamiento), con mediana, intervalos de 68 % y 95 % e histograma. Convierte separación vertical a desplazamiento neto. |
| Una tasa | Intervalo = desplazamiento por evento / tasa (Monte Carlo), intervalo de Mmax por balance de momento (Monte Carlo), o intervalo medio a partir de edades de eventos: valores fijos, edades con error, rangos calibrados 2σ o curvas de OxCal, con Monte Carlo que respeta el orden indicado o inferido (μ, CoV y años desde el último evento). |
| El último sismo | Probabilidad condicional de un evento en los próximos Δt años con el modelo BPT y comparación con Poisson, con gráficos, sensibilidad a la aperiodicidad α y Monte Carlo sobre la incertidumbre de μ, α y la edad del último evento. |
| Una magnitud | Longitud, ancho, área y desplazamientos esperados para una magnitud dada, con rango ±1σ. |
| Un plano de falla | M0 = μ·L·W·D y Mw con propagación de incertidumbre; ancho de ruptura desde profundidades y buzamiento; conversión Mw → M0. |
| Cómo se calcula | Ecuaciones, supuestos, tablas de coeficientes y referencias completas. |

Los datos que escribes se guardan en tu navegador y se recuperan al volver. **Copiar enlace con los datos** genera una dirección que abre la calculadora con los mismos valores, e **Informe** abre el informe de tu falla.

## Informe de una falla

Al inicio puedes poner el nombre de la falla, la sección, el lugar, quién midió, la fecha y tus notas. Luego recorres las fichas con lo que tengas. El informe reúne lo medido, los resultados con su rango y su fuente, si las magnitudes son compatibles entre sí, lo que se supuso, lo que quedó a medias y solo las referencias usadas. Sale igual con un dato que con todos.

Los números de ejemplo de las fichas no entran al informe: solo lo que tú escribes. Se guarda en PDF desde el diálogo de impresión, con los gráficos y tablas del modo completo si lo marcas, o se copia como texto. El enlace que genera incluye el nombre de la falla, el autor y las notas.

## Relaciones y métodos

- **Wells y Coppersmith (1994)**, tablas 2A y 2B: SRL, RLD, RW, RA, MD y AD para rumbo, inversa, normal y todos los tipos. Las relaciones de desplazamiento para fallas inversas no son significativas al 95 % según la propia fuente; la calculadora lo advierte.
- **Thingbaijam, Mai y Goda (2017)**: RLD, RW, RA y AD para fallas inversas, normales, de rumbo y de subducción (regresión ortogonal general, invertible).
- **Leonard (2010)**, tabla 6: área, longitud en el subsuelo y longitud superficial para fallas según buzamiento (DS), de rumbo (SS) y regiones continentales estables (SCR). La tabla no reporta σ. En longitud superficial se usan las constantes del texto y la tabla 5 (4.66 y 4.58), no las impresas en la tabla 6. Las relaciones SCR salen de fallas según buzamiento; si se eligen con rumbo, la calculadora avisa (Leonard, 2014).
- **Hanks y Bakun (2002)**: modelo bilineal M–log A para sismos continentales de rumbo (cambio de pendiente en A = 537 km²).
- **Hanks y Kanamori (1979)**, en la forma estándar IASPEI: Mw = (2/3)(log10 M0 − 9.1), con M0 en N·m.
- **Incertidumbre**: propagación de primer orden, σ_total = √(σ_regresión² + σ_entrada²), y Monte Carlo con semilla reproducible (Zechar y Frankel, 2009).
- **Probabilidad**: modelo BPT de Matthews et al. (2002), con α = 0,5 como valor genérico (Ellsworth et al., 1999), y modelo de Poisson. La incertidumbre de μ, α y del último evento se propaga por Monte Carlo y se reporta la probabilidad promedio con su intervalo.
- **Trinchera**: P(M | d) con la relación AD–M de Wells y Coppersmith (1994) (para inversas, la de Moss et al., 2022), la distribución de D/AD a lo largo de la ruptura (Youngs et al., 2003; Moss et al., 2022; perfil √sen de UCERF3, Field et al., 2014) y la probabilidad de ruptura en superficie (Wells y Coppersmith, 1993), según Biasi y Weldon (2006).
- **Escarpes**: separación vertical desde un perfil topográfico (rectas ajustadas a cada superficie y a la cara) y desplazamiento neto corregido por la pendiente del terreno, D = VS·cos θ / sen(δ + θ) (Caskey, 1995).
- **Edades calibradas**: cada edad se muestrea de su distribución (normal, uniforme o curva de OxCal; Bronk Ramsey, 2009) y solo se conservan los juegos que respetan el orden de los eventos. Cada simulación aceptada aporta un par de intervalo medio y tiempo desde el último evento a la probabilidad condicional.
- **Balance de momento**: T = M0(Mmax) / (c·μ·L·W·v) (Brune, 1968; Wesnousky, 1986), con el desplazamiento por evento que implica.

Las referencias bibliográficas están en Metodología.

| Relación | Fuente y sentido | Alcance del cotejo |
|---|---|---|
| WC94 | [Tablas 2A y 2B](https://doi.org/10.1785/BSSA0840040974) | Ajustes distintos en ambas direcciones. Para RW falta confirmar los límites de X. |
| TMG17 | [Tablas 1 y 2](https://research-information.bris.ac.uk/files/148850349/BSSA_D_17_00017_R1_2.pdf#page=68) | log X en función de Mw. Se admite inversión de la recta. El área se deriva de longitud y ancho. |
| HB02 | [Modelo bilineal](https://doi.org/10.1785/0120010148) | M en función de log A. Solo se dispone del error de intercepto. |
| L10 | [Tablas 5 y 6](https://doi.org/10.1785/0120090189) | Cotejadas con el artículo. En SRL, la tabla 6 (4,40 y 4,33) no coincide con el texto ni con la tabla 5 (4,66 y 4,58): se usa la del texto, que además ajusta mejor a 58 rupturas reales según buzamiento (`node tests/verificar-leonard.js`, con internet). |
| Youngs 2003 | [Apéndice de distribuciones](https://www.resolutionmineeis.us/sites/default/files/references/youngs-et-al-2003.pdf#page=26) | Gamma para D/AD en normales. Los parámetros logísticos de WC93 se cotejaron en esta fuente secundaria para esa relación. |
| Moss 2022 | [Capítulo 4, revisión 2024](https://static1.squarespace.com/static/54628adae4b0f587f5d3e03f/t/65a8514a8ea1dd1a28228bdd/1705529682389/GIRS-2022-05_REV%2B1.17.2024.pdf) | Tabla 4.4, AD vertical dado M, rupturas completas. Forma y escala gamma según los momentos de la ec. 4.4. |
| UCERF3 | [Figura 13](https://pubs.usgs.gov/of/2013/1165/pdf/ofr2013-1165.pdf#page=51) | Perfil medio de raíz de seno. La aplicación al sitio puntual es una hipótesis. |

## Cómo interpretar las estimaciones

Para AD selecciona el origen del dato. WC94 usa el promedio superficial. TMG17 usa el promedio sobre el plano de falla. Si la medición es puntual, usa «Un desplazamiento». Una sesión antigua sin origen de AD requiere elegirlo. El resumen y los gráficos principales excluyen extrapolaciones detectadas, relaciones no significativas y usos condicionados. La tabla, el texto y el CSV conservan los motivos.

La σ combinada requiere la dispersión de la regresión y una σ de entrada declarada. Una casilla vacía indica que falta ese dato. Escribir 0 indica una medida tratada como fija. Si solo se conoce el error de entrada, se presenta por separado y no se dibuja una barra de dispersión total. El aviso de error relativo del 30 % es orientativo. En HB02 la aproximación lineal usa la rama del valor central y avisa si ±1σ cruza 537 km².

En trinchera se calcula la masa posterior fuera del intervalo de calibración antes de restringir la estimación. Por defecto se vuelve a integrar en la intersección. Para explorar todo el rango solicitado activa la extrapolación. Con falla inversa se requiere desplazamiento vertical. El muestreo de M usa celdas de hasta 0,01 y un mínimo de diez celdas. Se admiten amplitudes de 0,01 a 20 por resolución y coste numérico. Estas cotas técnicas no delimitan magnitudes físicamente plausibles.

Para uso desde JavaScript, `magnitudes` requiere `origenAD` con valor `superficie` o `plano` para incluir AD. Usa `principal`, `estado`, `incertidumbre` y `sigmaTotal` al presentar resultados. El atributo histórico `sigma` puede representar solo el error de entrada. `evaluarTrinchera` aplica la política de dominio y devuelve el diagnóstico y el resultado. La rutina de bajo nivel `magnitudDesdeTrinchera` integra todo el rango que recibe.

## Cronología y probabilidad

Escribe las edades en años AP, donde 0 corresponde a 1950 y −50 a 2000. Usa el signo menos del teclado y punto decimal. Se admite una edad por línea, por ejemplo `-50`, `1250 ± 50`, `1200-1350`, `1797 d.C.`, `300 a.C.` o `0.8 ka`; los años de calendario y los miles de años se convierten a años AP. Para listas antiguas, separa con coma y espacio. Revisa el año de referencia antes de guardar. Una fecha fija, un límite uniforme o un punto de curva posterior al año elegido impide el cálculo. Las normales se condicionan a fechas no futuras y requieren una media admisible.

Si conoces la secuencia, selecciona el orden de la lista del más reciente al más antiguo. Para insertar una curva, indica su posición empezando en 1. Dejarla vacía sitúa el evento al final. Si eliges el orden inferido, comprueba la secuencia por edades centrales en la tabla. Se exige que los intervalos sean positivos. El cálculo requiere completar 20 000 simulaciones en un máximo de 4 millones de intentos.

Para perfiles y curvas pega dos columnas numéricas sin encabezados, unidades ni abscisas repetidas. Usa espacio, tabulador o punto y coma para admitir coma decimal. También puedes usar CSV con punto decimal. Las curvas requieren densidades no negativas y se interpolan linealmente.

«Usar en la probabilidad» sustituye los datos anteriores de μ y del último evento. Las gráficas usan estimaciones centrales y el promedio de Monte Carlo usa los pares completos. Modificar la cronología invalida la transferencia. Modificar μ, te, su escala o sus incertidumbres activa el modo manual independiente. Los enlaces de la versión anterior que usaban muestras de edades requieren volver a transferirlas.

## Estructura

```
index.html          interfaz
css/estilo.css      estilos (modo claro y oscuro)
js/calc.js          coeficientes y cálculos (funciones puras)
js/graficos.js      gráficos SVG sin dependencias
js/app.js           lógica de la interfaz
js/fichas.js        las ocho fichas: dibujo, deslizadores y resultado
js/informe.js       datos de la falla e informe final
js/inicio.js        pantalla de inicio, rutas y botón «atrás»
vendor/katex/       KaTeX 0.19.1 para las ecuaciones (licencia MIT)
vendor/letras/      letras Fredoka y Nunito Sans (licencia OFL 1.1)
tests/pruebas.js    pruebas de los cálculos
tests/*.cjs         cronología, dominio y flujos de navegador
```

## Pruebas

Con Node.js instalado:

```
node tests/pruebas.js
node tests/cronologia.cjs
node tests/dominio.cjs
node tests/version.cjs
node tests/sinconexion.cjs
```

La primera batería contiene 210 comprobaciones: cada ecuación contra su cálculo directo, sismos conocidos (Landers 1992, Hector Mine 1999, Tohoku 2011), la CDF de BPT contra integración numérica, la probabilidad Monte Carlo contra cuadratura de Simpson, el balance de momento contra el cálculo a mano, perfiles de escarpe sintéticos con desplazamiento conocido, la magnitud desde trinchera contra una simulación independiente, las edades con incertidumbre contra sus fórmulas analíticas (incluido el orden impuesto a edades traslapadas), y la media y desviación de las simulaciones Monte Carlo.

La segunda batería verifica el orden, las fechas, la lectura de datos, las densidades y el cálculo conjunto. La prueba de interfaz `node tests/flujo.cjs` requiere Playwright Core y Chromium disponibles en el entorno de desarrollo. Para WebKit usa `node tests/flujo.cjs --webkit`. Se puede indicar la ruta del paquete en `PW_CORE` y el ejecutable de WebKit en `WEBKIT_BIN`. Ninguna de estas herramientas se carga en la aplicación.

`node tests/version.cjs` comprueba que `index.html` pide los archivos con la huella de su contenido, para que el navegador no mezcle dos versiones. Después de cambiar un `.js` o el `.css` se actualiza con `node tests/version.cjs --poner`.

La tercera batería contrasta selección de relaciones, incertidumbre, malla, masa posterior y límites. La prueba `node tests/salidas.cjs` comprueba en modo sin conexión las salidas de magnitud y trinchera. Admite también `--webkit` y las mismas variables de desarrollo que la prueba de flujo.

## Validación con casos publicados

La calculadora reproduce cálculos de artículos publicados: magnitudes y tasas de la falla Pallatanga en Ecuador (Baize et al., 2020), el momento sísmico de Landers 1992 (Wald y Heaton, 1994) y probabilidades BPT de Parkfield (González et al., 2005) y de la sección Mojave de San Andreas (Neely et al., 2023). El ejemplo de Pallatanga supone que el desplazamiento por evento representa AD. Los 8,6 m exceden los 8 m observados en el ajuste de rumbo. La comparación ilustra una extrapolación. La tabla completa está en «Cómo se calcula».

## Uso local

Descarga el repositorio y abre `index.html` en el navegador.

## Licencia

MIT. Ver [LICENSE](LICENSE).

## Sin conexión

Abre [la página](https://henryconteron.github.io/calculadora-paleosismica/) una vez con internet. Después abre también sin conexión, y el navegador ofrece instalarla («Agregar a pantalla de inicio» en el celular). Todos los cálculos se hacen en el equipo.

`sw.js` guarda la copia. La lista de archivos y la versión las escribe `node tests/version.cjs --poner`: córrelo después de cambiar cualquier archivo de la página. `node tests/sinconexion.cjs` comprueba que la copia está completa, que no mezcla versiones y que no toca las de otras páginas del mismo dominio.

## Citar y cambios

Los datos para citar están en [CITATION.cff](CITATION.cff) (GitHub los muestra en «Cite this repository») y los cambios, en [CHANGELOG.md](CHANGELOG.md). Cada cambio corre las pruebas de cálculo y `node tests/pagina.mjs`, que abre la página en Chrome y recorre todas las secciones (necesita Node 22, sin instalar nada más).

Para avisar de un error o proponer un cambio, mira [CONTRIBUTING.md](CONTRIBUTING.md).

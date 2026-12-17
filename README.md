# Calculadora paleosísmica

Página web para estimar la magnitud de paleosismos y parámetros de actividad de fallas a partir de datos de campo y de trinchera. Funciona en el navegador (también en el celular), sin instalar nada y sin servidor.

**Usar en línea:** https://henryconteron.github.io/calculadora-paleosismica/

## Qué calcula

| Pestaña | Qué hace |
|---|---|
| Magnitud | M a partir de longitud de ruptura superficial (SRL), longitud en el subsuelo (RLD), ancho (RW), área (RA), desplazamiento máximo (MD) y promedio (AD), según el tipo de falla. Muestra σ, rango ±1σ y ±2σ, y avisos cuando el dato sale del rango de la regresión. |
| Desde M | Longitud, ancho, área y desplazamientos esperados para una magnitud dada (regresiones inversas). |
| Momento | M0 = μ·L·W·D y Mw; también conversión Mw → M0. |
| Tasa | Tasa de deslizamiento = desplazamiento / edad, con propagación de incertidumbre. Convierte separación vertical a desplazamiento neto usando el buzamiento. |
| Recurrencia | Intervalo = desplazamiento por evento / tasa, o intervalo medio a partir de eventos datados (con desviación estándar y coeficiente de variación). |

## Relaciones usadas

- **Wells y Coppersmith (1994)**, tablas 2A y 2B: SRL, RLD, RW, RA, MD y AD para rumbo, inversa, normal y todos los tipos. Las relaciones de desplazamiento para fallas inversas no son significativas al 95 % según la propia fuente; la calculadora lo advierte.
- **Leonard (2010)**, tabla 6: área, longitud en el subsuelo y longitud superficial para fallas según buzamiento (DS), de rumbo (SS) y regiones continentales estables (SCR). La tabla no reporta σ.
- **Hanks y Bakun (2002)**: modelo bilineal M–log A para sismos continentales de rumbo (cambio de pendiente en A = 537 km²).
- **Hanks y Kanamori (1979)**, en la forma estándar IASPEI: Mw = (2/3)(log10 M0 − 9.1), con M0 en N·m.

### Referencias

- Hanks, T. C., y Bakun, W. H. (2002). A bilinear source-scaling model for M–log A observations of continental earthquakes. *Bulletin of the Seismological Society of America*, 92(5), 1841–1846. https://doi.org/10.1785/0120010148
- Hanks, T. C., y Kanamori, H. (1979). A moment magnitude scale. *Journal of Geophysical Research*, 84(B5), 2348–2350. https://doi.org/10.1029/JB084iB05p02348
- Leonard, M. (2010). Earthquake fault scaling: Self-consistent relating of rupture length, width, average displacement, and moment release. *Bulletin of the Seismological Society of America*, 100(5A), 1971–1988. https://doi.org/10.1785/0120090189
- Wells, D. L., y Coppersmith, K. J. (1994). New empirical relationships among magnitude, rupture length, rupture width, rupture area, and surface displacement. *Bulletin of the Seismological Society of America*, 84(4), 974–1002. https://doi.org/10.1785/BSSA0840040974

## Estructura

```
index.html        interfaz
css/estilo.css    estilos (modo claro y oscuro)
js/calc.js        coeficientes y cálculos (funciones puras)
js/app.js         lógica de la interfaz
tests/pruebas.js  pruebas de los cálculos
```

## Pruebas

Con Node.js instalado:

```
node tests/pruebas.js
```

Las pruebas comparan los resultados con cálculos directos de cada ecuación y con sismos conocidos (Landers 1992, Hector Mine 1999).

## Uso local

Descarga el repositorio y abre `index.html` en el navegador.

## Licencia

MIT. Ver [LICENSE](LICENSE).

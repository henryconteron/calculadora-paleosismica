# Paleoseismic calculator

[Español](README.md) · English

A web page that estimates paleoearthquake magnitude and fault activity parameters from field and trench data. It runs in the browser, also on a phone, with no installation and no server.

Page: https://henryconteron.github.io/calculadora-paleosismica/

**The interface is in Spanish.** The table below gives the English name of each section.

| On screen | Input | Output |
|---|---|---|
| Una ruptura | A rupture: surface length (SRL), subsurface length (RLD), width (RW), area (RA), maximum (MD) or average displacement (AD) | Magnitude from each published relation, with regression and input uncertainty |
| Un desplazamiento | One displacement measured in a trench | Magnitude distribution (Biasi and Weldon, 2006) |
| Un escarpe | A scarp profile or its vertical separation | Net displacement, corrected for far-field slope and fault dip |
| Un rasgo desplazado | An offset feature and its age | Slip rate by Monte Carlo |
| Una tasa | A slip rate, or the ages of past events | Recurrence interval, with the order of events respected |
| El último sismo | Time since the last event and mean interval | Conditional probability with BPT, compared with Poisson |
| Una magnitud | A magnitude | Expected rupture length, width, area and displacement |
| Un plano de falla | Length, width and slip | Seismic moment and Mw |
| Cómo se calcula | | Equations, assumptions, coefficient tables and references |

*De rumbo*, *inversa* and *normal* are strike-slip, reverse and normal faults. *Modo completo* opens the full sections. *Copiar enlace con los datos* copies a link that carries all fields, notes included.

## Relations and methods

- Wells and Coppersmith (1994), tables 2A and 2B. Displacement relations for reverse faults are not significant at 95 % according to the source, and the page says so.
- Thingbaijam, Mai and Goda (2017), including subduction interface.
- Leonard (2010), table 6. For surface rupture length, table 6 (4.40 and 4.33) disagrees with the text and table 5 (4.66 and 4.58). The page uses 4.66 and 4.58. They follow from the paper's own equations, and for 58 real dip-slip ruptures they leave a mean error of −0.02 ± 0.04, against +0.24 ± 0.04 with table 6.
- Hanks and Bakun (2002) for continental strike-slip earthquakes.
- Moment magnitude in the IASPEI form, Mw = (2/3)(log10 M0 − 9.1), M0 in N·m.
- Trench displacements: Youngs et al. (2003), Moss et al. (2022) and the UCERF3 profile for the variation of slip along the rupture; Wells and Coppersmith (1993) for the probability of surface rupture.
- BPT model of Matthews et al. (2002), with α = 0.5 as a generic value (Ellsworth et al., 1999).
- Moment balance recurrence (Brune, 1968; Wesnousky, 1986).

The page keeps estimates from different relations apart and shows their range. It does not average them, because they are correlated. Estimates outside the range of a regression, relations that are not significant and conditional uses stay in the table, with the reason, and out of the summary.

## Input notes

Ages are in years BP, where 0 is 1950. One age per line: `1250 ± 50`, `1200-1350`, `1797 d.C.` or `AD 1797`, `300 a.C.` or `300 BC`, `0.8 ka`. Use a decimal point and no thousands separator.

A single trench measurement is not an average displacement. Use *Un desplazamiento* for it.

## Checks

Published cases reproduced by the calculator: magnitudes and slip rates for the Pallatanga fault, Ecuador (Baize et al., 2020); the seismic moment of Landers 1992 (Wald and Heaton, 1994); BPT probabilities for Parkfield (González et al., 2005) and for the Mojave section of the San Andreas fault (Neely et al., 2023). The full table is in *Cómo se calcula*. The test commands are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Citation and contributions

Citation data are in [CITATION.cff](CITATION.cff). Issues in English are welcome. Issues are public, so please leave out data you do not want to share.

[MIT license](LICENSE).

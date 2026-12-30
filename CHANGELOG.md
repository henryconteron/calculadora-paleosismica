# Cambios

Lo más reciente va primero. En negrita, lo que puede cambiar un resultado anterior.

## Sin publicar

- **Leonard (2010) con la longitud de ruptura en superficie vuelve al resumen, con la constante del texto del artículo** (4,66 en inversas y normales; 4,58 en rumbo). Da unos 0,25 más que la versión anterior al 29 de diciembre de 2026. Se decidió con 97 rupturas reales: la constante de la tabla 6 se queda corta 0,24 en fallas inversas y normales.

## 2026-12-29

- La página abre sin conexión después de la primera visita y se puede instalar en el celular o en el computador.
- **Leonard (2010) con la longitud de ruptura en superficie ya no entra en el resumen de magnitud (fallas inversas, normales y de rumbo).** La tabla 6 del artículo da una constante 0,25 menor que su propio texto y su tabla 5. La fila sigue en la tabla, con las dos magnitudes. Las demás relaciones no cambian.
- Leonard (2010) avisa también para longitudes de más de 500 km (inversas y normales) y de menos de 2,5 km (SCR), según su tabla 5.
- Los coeficientes de Wells y Coppersmith (1994) y de Thingbaijam et al. (2017) para área y longitud se compararon con los de OpenQuake: son iguales.
- Las edades admiten años de calendario y miles de años: `1797 d.C.`, `AD 1797`, `300 a.C.`, `0.8 ka`. Se convierten a años AP.
- Desde «Magnitud» puedes abrir el escenario sísmico con el centro del rango de magnitud.
- Tocar un enlace con la calculadora ya abierta ahora lo aplica. Antes no pasaba nada.
Las ecuaciones no cambian. Con los mismos datos, `calc.js` da los mismos números.

- **Una ficha ya no muestra un cálculo simplificado cuando en el modo completo escribiste errores, edades AP u otra distribución.** Enseña el resultado del modo completo.
- **El informe usaba un resultado anterior si copiabas o descargabas justo después de cambiar un dato.** Ahora recalcula antes.
- Las fichas ya no redondean a cuatro cifras un dato que escribiste ni cambian el tipo de medida o de distribución al abrirlas.
- Se rechazan un error del buzamiento negativo y supuestos no válidos en trinchera, probabilidad y plano.
- Abrir un enlace ya no reemplaza tu trabajo guardado: pregunta antes de hacerlo. Un enlace con datos que no se pueden leer se rechaza entero.
- Los datos de ejemplo van marcados en el informe.
- El PDF solo incluye el enlace con todos los datos si lo pides.
- El informe avisa si una σ es grande, si la relación viene de otro mecanismo o si `1.234` se leyó como decimal.
- Las secciones se recorren con las flechas del teclado.

## 2026-12-25

- Al actualizarse, el navegador ya no puede mezclar archivos de dos versiones. Ningún cálculo cambia.

## 2026-12-23

- Entrada nueva por fichas: eliges lo que mediste, respondes una pregunta y la respuesta queda a la vista mientras mueves el dato. Funciona igual en celular y computadora, y el botón «atrás» vuelve a la ficha anterior.
- Las fichas usan las mismas funciones de `calc.js` y pasan sus valores al modo completo, donde siguen todas las secciones, las incertidumbres, las tablas, la metodología y el informe. Ningún cálculo cambia. Los enlaces con datos y los datos guardados de antes se abren igual.
- El modo completo usa el mismo orden, nombre y color que las fichas. El desplazamiento en trinchera y la probabilidad pasan a tener sección propia; los enlaces anteriores abren donde está el dato.
- Informe por falla: pones el nombre y la sección al inicio, recorres las fichas y sale un informe con lo que haya, aunque sea un solo dato. Compara las magnitudes entre sí, dice qué se supuso y cita solo las fuentes usadas.
- Los números de ejemplo de las fichas van marcados y ya no pasan al modo completo ni al informe.
- «Un escarpe» acepta la separación vertical directa, sin perfil.
- En el modo completo, un bloque de falla muestra dónde se mide cada parámetro.
- Las letras Fredoka y Nunito Sans (licencia OFL) vienen en el repositorio: la página sigue sin cargar nada de otros sitios.

## 2026-12-21

- La cronología conserva los pares de intervalo medio y tiempo transcurrido, y admite el orden estratigráfico.
- Las edades «1.200», «1 200» y «BP» sin calibrar se rechazan con explicación; se aceptan «cal BP», 0 y negativas.
- El promedio AD pide su origen: superficie o plano de falla. Las extrapolaciones salen del resumen principal.
- Vista en celular sin desbordes.
- Política de seguridad de contenido en la página y pruebas automáticas en cada cambio.

# Reproducir el estudio impreso

Los [documentos terminados](../README.md) funcionan fuera del proyecto. No se necesita un servidor. Los PDF se han generado en Windows con Python 3.12.16, ReportLab 4.4.10 y las fuentes de sistema Calibri, Georgia y Palatino Linotype. La validación utiliza pypdf 6.21.4. Los experimentos numéricos de la carpeta superior usan solo la biblioteca estándar de Python y tienen [sus propias instrucciones](../evidencia.md).

Las rutas siguientes parten de la raíz del proyecto. Los generadores escriben copias en **output/pdf** sin sobrescribir las ediciones de **publicados**. La composición utiliza medidas tipográficas en puntos y dibujos vectoriales. No hay mapas extraídos del juego ni datos de partidas.

~~~powershell
$imp = "docs/rules/laboratorio/imprenta"
python -B "$imp/cruce.py"
python -B "$imp/cuaderno.py"
python -B "$imp/hojas.py"
python -B "$imp/jugadores.py"
python -B "$imp/informe.py"
python -B "$imp/mara.py"
python -B "$imp/bran.py"
python -B "$imp/bran_movil.py"
python -B "$imp/verificar.py" "output/pdf"
python -B "$imp/verificar.py"
python -B "$imp/paquete.py"
~~~

**Qué hace cada generador.** El cruce es la primera página del cuaderno. El cuaderno produce también el extracto del muelle de cuatro páginas. Las hojas comparten el dibujo de la ficha y el diario. La edición para participantes usa la misma ficha, el mapa y la tienda. Tiene su propio espacio de notas, enlaza cada página con las otras siete y se genera sin las rutas. El informe obtiene resultados del CSV y resuelve las URL desde la [lista de fuentes](../referentes.md). La ronda de Mara llama al [control de las decisiones](../ronda.py) antes de componer los seis finales. El anexo de dos páginas sobre el dado del arma se coteja con el [estudio de los repartos](../reparto.py). Las dos páginas finales del cuaderno llevan una situación del dragón. El generador comprueba el movimiento y los pagos a partir del [estudio del ancla](../dragon.py). La semilla de las vetas de madera es fija.

**Comprobación.** El primer pase de verificar revisa las copias recién generadas y el segundo las guardadas. Se comprueban paginación, marcadores de lectura, destinos de enlaces internos, referencias al documento de fuentes, zonas interactivas, texto de los extractos y todos los caminos de la ronda. Las hojas se rellenan en memoria, se vuelven a abrir y se comprueban campos, marcas y apariencias. Los documentos originales quedan vacíos. También se revisan los enlaces locales del estudio. Esto no comprueba disponibilidad futura de páginas externas ni sustituye la revisión visual.

Las dos ediciones de [Bran en la cantera](../bran/README.md) se distribuyen por separado. El PDF para el móvil tiene 28 páginas enlazadas. Las cinco hojas de mesa incluyen una regla de 25 mm para revisar la escala de impresión, un mapa sin respuestas y el segundo reto con el hacha. El validador comprueba ambas ediciones junto al estudio anterior.

El último comando crea **output/Velada-Prueba-de-mesa.zip** con las siete copias del estudio original de **publicados** y comprueba su integridad. Incluye una guía de preparación. Solo la carpeta de jugadores está pensada para entregarse al grupo antes de la partida. El ZIP completo contiene soluciones del máster.

Para revisar las páginas con Poppler, por ejemplo, ejecuta desde la raíz en PowerShell.

~~~powershell
$previas = "tmp/pdfs/revision-velada"
New-Item -ItemType Directory -Force -Path $previas | Out-Null
Get-ChildItem -LiteralPath "output/pdf" -File | Where-Object {
  $_.Name -match '^(Velada-|El-ultimo-cruce).*\.pdf$'
} | ForEach-Object {
  pdftoppm -r 100 -png $_.FullName (Join-Path $previas $_.BaseName)
}
~~~

Revisa especialmente la lectura en la pantalla pequeña, los tamaños de las casillas, el texto de cada compra y si las elecciones se pueden pulsar en toda su anchura. Si cambian las reglas, revisa las cifras publicadas en texto y en las tablas. Algunas son resultados comentados a mano.

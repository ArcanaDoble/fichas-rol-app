Original prompt: Perfecto. Ahora necesito que vayas implementando cada cambio que ya hicimos antes, pero lo haremos poco a poco.

## 2026-12-15 · Investigación de jugabilidad

Arcana pidió replantear el juego desde cero, con el maestro como referencia. [Resultados, pruebas y próximos pasos](docs/rules/laboratorio/README.md) · [Ronda con seis finales](docs/rules/laboratorio/publicados/Velada-El-dos-de-Mara.pdf) · [Guion para probarlo con personas](docs/rules/laboratorio/pruebas.md). No se ha adoptado ningún cambio de reglas. Conservar como prioridades las casillas, los dados de rol, la compra deliberada, las diez salas con élite opcional y la progresión por clase. Antes de rehacer el combate, contrastar el mismo turno del maestro en papel y Canvas. Al volver al inventario, pedirle a Arcana que explique su observación pendiente sobre los tres nodos del cofre.

## 2026-12-15 · Gaveta para todo y ensayo de reparto

**Elección de Arcana.** Usar la gaveta para buscar y repartir, en el PC y en móvil. El yunque la recoge en el marco. Se conserva el astrolabio en el taller por su originalidad y la bandolera para estudiar equipamiento. El último dibujo de Arcana sustituye al forro conectado por tres aros independientes. Confirmó que aparezcan al abrir la tapa o acercar botín. La cerradura deja bajar las piezas al interior, cogerlas allí o consultar la reserva en privado. Tres huecos es una hipótesis de interfaz. El cuarto objeto se puede probar con dos grupos de tres.

**Prueba de dos puestos.** [Sala de reparto](http://127.0.0.1:43244/reparto?guia=1) · [Vídeo de la entrega y la rectificación](docs/design/references/velada-estudio/forja/Del-cofre-al-cinturon.mp4) · [Guía, controles, Blender y comprobaciones](scripts/blender/forja/README.md) · [Notas de inventario](docs/design/velada-inventario.md). Para volver a abrirla en Windows, ejecutar `python -B scripts/blender/forja/abrir.pyw --sala --guia` desde la raíz. El [estudio visual de la gaveta](http://127.0.0.1:43243/?guia=1) sigue aparte y recargarlo reinicia la muestra.

El máster prepara F2 y ofrece una pieza en E3, F3 o G3. Al tocar la peana de F4 se abre el cliente de Bran. **Aparte** lo abre con su propio permiso en otra pestaña. La misma poción de la loseta entra en el cinturón vacío sin gastar acción ni dar vida. Para usarla, llevarla de nuevo a Bran, pagar con un dado de Acción y tirar el d4 del frasco. Para rectificar, devolver el frasco y el dado. Sólo la poción de curación se ha llevado a ese hueco. Los demás objetos aún van a Mi alforja. Se trabaja en un archivo de prueba local, sin incorporar la gaveta al libro ni cambiar las reglas de las partidas.

[Engastes.blend](docs/design/references/velada-estudio/forja/Engastes.blend) conserva aros, sol, luna, cartela, montura, rodillo y yunque. En móvil se agrupa la geometría estática y se emplean copias reducidas de cinco mallas. En los navegadores que admiten la compilación en paralelo se preparan los materiales de Bran mientras el máster trabaja con la gaveta. Al entrar de inmediato en frío puede quedar una espera. Las pruebas táctiles son simuladas.

## 2026-12-14 · Orden de trabajo confirmado tras ver los instrumentos

Cambio de orden del 15 de diciembre en [el plan de Velada](docs/design/velada-plan.md#orden-acordado-con-arcana--14-de-diciembre-de-2026). Arcana pide investigar ya la jugabilidad. Queda en pausa el prototipo. Al volver al inventario, retomar con Arcana su cuestión sobre los tres nodos del cofre. Elegir la gaveta deja abierta la valoración del recorrido completo.

## 2026-12-14 · Propuestas para la Forja del máster · histórico

**Primera comparación, superada tras la prueba.** El forro A unido al cofre y la combinación de gaveta y bandolera quedaron descartados para el uso actual del máster. El taller conserva los originales como referencia.

[Abrir la prueba en Windows](scripts/blender/forja/README.md) · [Pluma guiada](http://127.0.0.1:43243/?guia=1#gaveta) · [Vídeo con sonido](docs/design/references/velada-estudio/forja/Forja-en-la-mesa.mp4) · [Comparativa en Blender](docs/design/references/velada-estudio/forja/tres-instrumentos.png) · [Criterios y dudas](docs/design/velada-inventario.md). La prueba usa 136 muestras de la copia local, siete tallas individualizadas y medallones para el resto. El tirador cambia seis piezas y el astrolabio admite giro. Con **G** alternar guía y puntero. Con **B** comparar visualmente el cofre de F2 y las losetas de la fila 3 desde el lado de Bran.

La tapa es pública y el cierre es privado en la propuesta. A dos toques sobre el forro cerrado se reordenan los bolsillos sin abrir la tapa. Al levantar una pieza con el cofre abierto, el cuero deja libre la loseta de destino. Al desplegarse sobre un frasco, dos brazos lo mantienen por encima. Comprobados Escape, deshacer, devolución, tres bolsillos llenos, filtros homónimos, tacto simulado y ausencia de escrituras. [Prueba del visor](scripts/blender/forja/probar.cjs) en Chrome, Firefox y Edge, 24 capturas por navegador. El cliente de juegos comprobó el depósito con la tapa cerrada. Pasaron 243 suites de NOMA, 1.749 pruebas correctas y una omitida con `npm.cmd test -- --watchAll=false --runInBand --testTimeout=30000`.

**Siguiente decisión.** Comparar la búsqueda de «Guante blanco» con una entrega repetida de la llave. La vista del ojo representa la escena pública en una sola pestaña. Falta valorar el gesto en teléfono físico y, tras elegir el diseño, verificarlo a dos puestos con un ejemplar de botín que pueda llegar al cinturón de Bran sin consumirse al recogerlo.

## 2026-12-14 · Los gestos de cura y la lectura del golpe

**Preferencia confirmada tras probarlo.** Arcana prefiere llevar el frasco a la peana, pagar con un dado de Acción y lanzar personalmente el d4 que sale del frasco. Conservar este recorrido y la devolución manual de las piezas al estudiar el botín. La entrega desde el cofre sigue pendiente de diseño.

Arcana eligió **A**, el forro de cuero unido al cofre. Mantener el inventario en fase de diseño. Se retiraron las piedras que expulsaban las peanas enemigas. [Captura del golpe](docs/design/references/velada-estudio/lectura-del-golpe.png). El paño conserva la presión y muestra la Vida perdida al contactar. Comprobados el rebote, la herida, la rotura y la lectura en dos puestos.

[Práctica libre a 4 de 8](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&inicio=cura) · [Guía del cinturón en cinco pasos](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=equipo) · [Grabación con sonido](docs/design/references/velada-estudio/Bran-pocion-a-mano.mp4). En el turno de Bran, el jugador lleva la poción a su peana y paga con un dado de Acción. Puede invertir el orden. El d4 sale del frasco y queda en la mesa hasta que se lance a mano. Sólo cuenta la última cara al repetir.

Basta el acuerdo verbal con el máster. Para repetir, llevar el d4 a Bran. Para rectificar, devolver el frasco al cinturón y recuperar el pago de Gastados a Acción en gestos independientes. Una edición posterior de Vida se conserva. Al pasar turno, el frasco usado desaparece y el que estaba a medias vuelve al cinturón. [Repetir y devolver las piezas](docs/design/references/velada-estudio/Bran-rectificar.mp4). Se ha verificado el recorrido en dos puestos de la misma sala, incluido volver a cargar el navegador antes y después de lanzar.

## 2026-12-14 · El cinturón de Bran y los límites del inventario

**Cinturón.** [Instrucciones, tallas de Blender y pruebas](scripts/blender/README.md#estudio-de-velada). La guía empieza recibiendo el golpe y llevando las huellas a Bran. El talento vuelve boca abajo al confirmar el gasto. Una vez en la peana, el frasco se puede pagar arrastrando el 2 o tocando primero la poción y luego el dado. La botella B conserva el movimiento del líquido, suelta el tapón y vierte sobre el borde de la peana. El corazón sale de Vida perdida al caer la primera gota y la cifra grabada cambia al asentarse. El estado de la sala y el lector de pantalla reciben el resultado al confirmarse.

**Arte para revisar.** [Vendaje](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=vendaje&lupa=1) de lino con hilos sueltos, [pergamino](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=pergamino&lupa=1) hueco con lacre y [cuatro talentos](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=atletismo&lupa=1) de bronce con esmalte. El reverso lleva tres incisiones. La lupa compara las tallas A y B con el mismo ángulo. Se verificaron los cuatro archivos de Blender 4.5 con sus texturas dentro. [Láminas y generación](docs/design/references/velada-estudio/pigmentos.md). La poción B está aprobada. Queda por saber si las tres incisiones comunican bien el gasto a tamaño de juego. El vendaje y el pergamino conservan su comportamiento previo.

**Sólo propuestas.** [Estudio de inventario](docs/design/velada-inventario.md) · [La Forja independiente](docs/design/references/velada-estudio/forja-al-canto.png) · [Dos ideas para la reserva](docs/design/references/velada-estudio/reserva-del-cofre.png). Arcana pidió estudiar el flujo antes de implementarlo. El libro del máster actual no le convence. La práctica del cinturón consume la poción propia. En la partida compartida la poción recogida de F2 queda en la alforja. Arcana prefiere que la reserva salga en el forro del propio cofre. Queda por discutir la entrega, la unión de ambos recorridos y qué ocurre al llenar los tres huecos. En vertical tres piezas de 44 px taparían 2,34 losetas en 390 px de ancho. Valorar una posición alternativa en el canto sólo cuando el forro tape la escena. Pendiente de hablarlo con Arcana antes de hacer cambios.

**Verificación.** Los recorridos `cinturon`, `cinturonTacto`, `toques`, `cura`, `curaLibre` y `curaLibreTacto` de `scripts/test_velada_estudio.cjs` retienen la confirmación y comprueban un único gasto. En la prueba compartida los dos puestos conservan el mismo resultado al recargar y el que usa movimiento reducido ve el estado final directamente. La emulación táctil cubre ventanas pequeñas, queda por validar el tacto en un teléfono físico. `node --test scripts/test_velada_impacto.cjs` prueba el rebote, la herida, la rotura, el apoyo junto al muro y el reposo sin solicitar fotogramas de más.

## 2026-12-14 · Cómo se resuelve el golpe de Bran

Arcana ha dado vía libre al ritmo de los impactos y al trabajo de Blender en el cinturón y los talentos. **El inventario queda en investigación y propuestas para discutir** antes de programar cambios. El libro del máster actual no convence. Mantener el acceso a la Forja independiente de la vista del cofre.

[Ensayo con el turno de Bran](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&inicio=ataque) · [Tres resultados grabados con su sonido](docs/design/references/velada-estudio/Bran-contacto.mp4). Arrastrar una cara de Acción al duende y el d6 del hacha al mismo objetivo. Las tiradas son reales. El dado que cae sobre el retrato busca un apoyo sin cambiar su cara. En el contacto, el paño de Acción indica la Vida perdida sin soltar piezas en la loseta. Una derrota mantiene el contacto 145 ms antes de partir la peana. Verificados el bloqueo, la herida, el golpe mortal y la conexión máster / Bran con recarga y movimiento reducido. Prueba automatizada `node scripts/test_velada_estudio.cjs impacto`. Los gestos y la regla de daño se mantienen.

## 2026-12-14 · Pistas de Bran en la madera

**Decisión de Arcana.** Seguir con la ficha de Bran. En partida libre quiere una pista breve al coger una pieza o al equivocarse. Retirar «Sin daño», la notificación de juego sobre la pantalla y las cifras flotantes. La pluma sigue siendo propia de las lecciones. [Prueba sin tutorial](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1) y [defensa grabada](docs/design/references/velada-estudio/Bran-defensa.mp4).

**En prueba.** El último corazón se levanta con la presión inicial de 8. Acercar el 2 a Bran reduce la previsión a 6 y asienta el corazón. Retirar el dado recupera el aviso físico. Soltarlo sobre el duende durante la defensa lo devuelve intacto. Volver al paño cancela en silencio. Soltarlo en Bran y tocar su peana resuelve la defensa. También sirve Intro con Bran seleccionado. El excedente conserva los dados de reacción aprobados. Tras defender, probar 4 a la funda y 6 al duende. Al levantar el dado del mandoble se alza el puño que aún se puede usar. Arrastrar Fuerza y luego el dado del arma al mismo rival. El total se lee en Acción. Se conservan las reglas.

**Comprobaciones.** La pista se coloca sobre el canto superior o junto a Equipo. Si el cajón llena el ancho y la cabecera queda fuera de campo, se aprovecha el cuero vacío del cinturón. Devolver una pieza a su propio hueco cancela el gesto en silencio. Se mantiene el aviso técnico de desconexión y la lectura accesible. Al retener una entrega de Furia, el dado debe permanecer sobre el destino y el hueco de origen debe quedar libre de pistas y segundos agarres, incluso con movimiento reducido. Hay 16 recorridos en `scripts/test_velada_estudio.cjs` para Edge y Chrome, 11 para Firefox. El tacto está simulado. Falta valorar la lectura en un móvil físico y recoger la impresión de Arcana sobre el gesto de cerrar la defensa. [Plan y pruebas](docs/design/velada-plan.md).

## 2026-12-14 · Estudio de Velada

Arcana eligió B para el fresno de B4. Sustituye la talla visible de Verde B3, sin modificar su huella, la visión ni otras especies. El generador está en `scripts/blender/estudio/fresno.py`. Se puede comprobar con `/velada/?escena=paso&estudio=arbol&lupa=1`. Edge cargó el fresno nuevo también en la partida sin la lupa y sin controles extra. La sala local de ensayos está aislada en el puerto 43241.

Arcana eligió también la poción B con cristal, lino y cordel. Especialmente importante la sensación de movimiento dentro del vidrio, que viene de la refracción y del menisco en la luz de la mesa. Conservar su acabado en el cinturón. Referencia de trabajo y láminas en `docs/design/references/velada-estudio/pigmentos.md`. El comparador conserva el frasco anterior.

Arcana descartó el dado especial y el sello. Aprobó que la reacción conserve los dados de la defensa con la cara del excedente. En el ensayo, el 6 y el 4 contra 8 dejan el d6 en 2. Invirtiendo el orden, el d8 gira al 2. Si se añaden más dados se mueven juntos. La tirada original de cada dado sigue registrada y la sala los considera gastados.

El cambio de arma por arrastre está en prueba. El lanzador `scripts/blender/abrir_estudio_velada.pyw` admite `defensa` para probarlo y abre Reacción por defecto. El 4 sobre el mandoble anticipa la CD y viaja a Gastados solo si la sala acepta el cambio. Volver a Acción cancela el gesto. El broche sigue disponible. Comprobar si se entiende el coste antes de extenderlo. Mantener el lanzamiento del golpe con el dado del arma. [Decisiones y procedimientos](scripts/blender/README.md#estudio-de-velada).

[Funda y contraataque](docs/design/references/velada-estudio/Bran-funda-y-reaccion.mp4) · [Desplazamiento](docs/design/references/velada-estudio/Bran-desplazamiento.mp4). La prueba de relevo comparte la defensa entre dos clientes. Comprobados el mismo excedente tras recarga, el pago desde el invitado y el bloqueo de un segundo agarre durante una respuesta lenta. La lupa de comparación conserva el botón para centrar la pieza, incluso en vertical. En el teléfono falta validación real de agarres y rendimiento. El cambio de arma sigue a la espera de la opinión de Arcana.

## 2026-12-14 · Antecedentes de la ficha de Bran

- [Indicaciones de Arcana tras probar la ficha](docs/design/velada-plan.md). Las dos alternativas de reacción y el pago del cambio se probaron en el estudio descrito arriba.
- `scripts/blender/abrir_bran.pyw` abre la guía de cinco capítulos en 43238. El tutorial inicial con bosque y pluma se abre desde `/velada/compartir`. No guardar enlaces con claves de sala. Las mallas de la ficha se generan con `scripts/blender/bran/crear.py` para `services/patio-de-ceniza/relieve/talla-bran.json`. La variante de ensayo se prepara en `original/fuente/ensayo_bran.py`.
- Guía recorrida con ratón y tacto simulado en vertical y horizontal. Corregido el encuadre del invitado en `ficha-bran.js`. En 43240 se comprobó la devolución del rojo colocado por el máster desde el puesto de Bran a 1250 × 840. Pendiente el móvil real. No trasladar aún los tres dados de ensayo al reglamento.

## Velada · 13 de diciembre · tablero D aprobado

[Recorrido de 27 segundos](docs/design/references/velada-losas/Tablero-D.mp4). En una sala de ensayo de 6 × 4 se ve el gesto completo de Zonas, Medir, Señalar, movimiento de ficha, Mapa y giro. Al sujetar las ruedas se prueba el encaje de la pizarra, las zonas y las fichas dentro del marco original. Las graduaciones siguen la medida propuesta. La previsualización se descarta con **Esc**. La malla de las losas se prepara por bloques con índices compartidos para que ajustar el ancho cueste menos en mapas grandes.

Arcana eligió la [pizarra y la rosa B](docs/design/references/velada-losas/rosa-ab.png), las cantoneras de C y «D y sus curvas». La [mesa actual](docs/design/references/velada-losas/mesa-d.png) conserva esa combinación por defecto. Los cuatro herrajes se asientan en la moldura. La madera conserva su forma desde el primer fotograma incluso si tarda en llegar la veta. Al abrir Mapa, Ancho y Alto sustituyen a Medir y Señalar. En la consulta de jugador se mantienen los permisos de cada puesto.

Las ramas dejan [libres los instrumentos](docs/design/references/velada-losas/claros-d.png) delante de la cámara. La sombra y la visión de partida se conservan. Se comprobó el sentido de ambas ruedas cada 45 grados de órbita. La ayuda del ratón sigue la dirección proyectada. En la mesa vertical, Ancho y Alto se corresponden con los ejes que tienes delante.

[Comprobación de dos puestos](docs/design/references/velada-losas/dos-puestos-d.png). Al cambiar de 6 × 4 a 8 × 4 el invitado mantiene 24 casillas hasta soltar la rueda. Recibe 32 al confirmar, con las mismas tres casillas de río. Al ensayar un recorte a dos columnas se ve sólo una casilla de río y **Esc** recupera las tres. Se ha añadido esta comprobación a `scripts/test_velada_losas.cjs` en la mesa de ensayo.

En este equipo el [arranque de prueba](scripts/blender/abrir_tablero.pyw) separa las salas de trabajo del servidor normal. [Versión D](http://127.0.0.1:43236/velada/) y [comparación C/D](http://127.0.0.1:43236/velada/?mandos=tallados) con **B** o toque en la cabecera. [Fuente de Blender, controles y comprobaciones](scripts/blender/tablero/README.md). Las pruebas de móvil usan ventanas y tacto emulados. Queda medir el rendimiento en el teléfono de Arcana y hacer la partida en varios aparatos. Mantener como referencia la [hoja de ruta](docs/design/velada-plan.md).

## Patio de Ceniza · apoyo del d6 y pasador de turno

La prueba `carga-en-tablillas.cjs` suelta el d6 en la junta del mandoble y a caballo entre dos losetas de Vida. Mide cuánto se desplaza, cuándo entra en reposo y si la imagen cambia al alternar el contacto. El pasador comparte el canto de nogal con Gastados. La prueba de navegador `pasador-de-turno.cjs` comprueba su posición y compara la inscripción fija y el recorrido de la pieza de nogal por separado al pulsar, arrastrar y soltar en escritorio y en móvil, tanto en vertical como en horizontal.

## Patio de Ceniza · sombra del dado sobre las cartas de equipo

El parpadeo se reproducía con las dos piezas inmóviles al alternar el contacto físico. La mesa dirigida proyecta ahora la sombra sobre la cara de la carta y sobre el tablero al cruzar el canto. La prueba de navegador `sombras-en-cartas.cjs` compara los píxeles durante el agarre y al soltar el dado en horizontal y vertical.

## Bloqueo intermitente de copiar/pegar, Edge y Firefox (22/10/2026)

- Reproducida una causa concreta en Edge: Tab entraba en inputs del sidebar cerrado; los atajos se ignoraban porque el foco permanecía en un campo de edición invisible. El ensayo previo de Firefox no cubría esa secuencia.
- Sidebar cerrado inerte y oculto a accesibilidad, liberación del foco al cerrar y foco del Canvas en la interacción directa con el mapa. Se respetan campos y botones. Portapapeles interno inmediato mediante ref y atajos normalizados para mayúsculas; copia válida evita el comportamiento nativo.
- Verificación visual detecta scroll programático del contenedor durante el foco en el inspector que aún se desliza. El espacio de juego usa recorte no desplazable para conservar su encuadre; no cambia el scroll propio de paneles. Comprobación por navegador de `scrollLeft`/`scrollTop` nulos tras cada ciclo.
- Regresiones integradas: editar/cerrar Inspector, restaurar foco, Ctrl/Cmd+C/V en mayúsculas y seguidos, proteger texto y repetir el pegado. 20 pruebas dirigidas y 231 suites completas: 1607 correctas y una omitida. Compilación correcta.
- Edge y Firefox con teclado/ratón reales y datos en memoria: 35 pasos Tab sin foco en panel oculto, cuatro ciclos de editar/cerrar/copiar y nueve pegados por navegador sin recargar. Evidencia y publicación en `docs/maintenance/cursor-paste/focus-release.json`.

## Pegar tokens en la posición actual del ratón (22/10/2026)

- Sustituido el desplazamiento fijo de +40 px por colocación en el cursor del mapa. Se conservan coordenadas de pantalla y se convierten al pegar con zoom/paneo actuales. Respeta snap por ficha/rejilla y conserva formación de selecciones múltiples; sin cursor en el mapa usa el centro de la vista. Traslada también extremos de muros copiados.
- El pegado es creación en destino, sin validación de camino ni costes de movimiento. No modifica el original ni los muros del recinto.
- Canvas integrado con cuatro muros cerrados, teclado y ratón, con/sin zoom y paneo; grupos y snap probados. 18 pruebas dirigidas, 231 suites completas: 1605 correctas y una omitida. Compilación correcta. Navegador 1280×900: dos pegados dentro del recinto con cámara cambiada, verificando centro bajo el cursor y combate/recursos íntegros. Evidencia y publicación en `docs/maintenance/cursor-paste/`.

## Imágenes de habilidades de enemigos en el encuentro (22/10/2026)

- La imagen se conservaba en el payload de despliegue, pero el resolvedor del inspector ignoraba `image`/`imageSource` y solo usaba iconos/catálogo. Corregida la lectura de imágenes explícitas de los elementos, conservando las rutas de reserva. Repara también la visualización de tokens ya guardados sin alterar su documento.
- Regresión integrada de despliegue directo, persistencia, render y reapertura para Campaña/Roguelite. Se mantienen armas ilustradas, habilidades sin arte y sus reglas. 26 pruebas dirigidas, 230 suites completas: 1600 correctas y una omitida. Compilación correcta.
- Navegador con componentes y CSS reales a 1280×1000 y 390×844: añadir/reabrir y comprobar carga de imágenes, ausencia de errores JS y de desbordamiento. Datos solo en memoria. Evidencia y publicación en `docs/maintenance/enemy-ability-images/`.

## Fantasma del jugador y salto al origen del máster (22/10/2026)

- Corrección del usuario: recuperar el fantasma anterior para jugadores; el máster arrastra directamente sin fantasma. Conservados los dos pasos de Fin de turno y el icono compacto sin coste.
- Reproducido el salto al origen: la suelta llega al viewport y al listener global; la segunda llamada encuentra el guardado activo y restaura erróneamente el origen. Añadida protección durante la suelta y limpieza local inmediata del arrastre. El guardado mantiene el destino.
- Recuperado el fantasma del jugador y su línea anteriores; la rotación ausente se trata como 0° para evitar un transform inválido. No se recuperan las guías y contadores nuevos rechazados.
- Regresiones con suelta duplicada de ratón/toque y escritura pendiente; Canvas real con jugador/máster y confirmación en dos pasos; render exclusivo del fantasma para jugadores. 229 suites, 1598 pruebas correctas y una omitida. Navegador PC/móvil: dos arrastres de máster con latencia de 650 ms, muestreo de frames sin retorno al origen y combate intacto; fantasma del jugador y dos confirmaciones comprobados. Evidencia en `docs/design/prototypes/forced-movement/README.md`.

## Corrección del movimiento solicitada por el usuario (22/10/2026)

- El usuario rechaza las guías, círculo/contador, franja y botón grande de la propuesta anterior. Desplazamiento ahora sustituye a Rotar 45° mediante un icono compacto con estado, y habilita el arrastre normal de esa ficha en PC/móvil. Permanece activo hasta desmarcarlo; respeta estados, recursos, turno y colisiones. Sin selección de destino por clic ni adornos de movimiento.
- Recuperado el primer Fin turno para confirmar solo el movimiento pendiente; la siguiente pulsación cierra la activación. El HUD y el panel de iniciativa comparten la misma comprobación; evita finalizar por una segunda pulsación durante el guardado.
- Retirados TacticalMovementPreview y la copia fantasma/línea de fichas de Canvas; permanecen indicadores de movimiento anteriores. La ficha propia durante la previsualización cruza la niebla como ficha real, manteniendo la visión en el origen hasta confirmar.
- Verificación: 228 suites, 1594 pruebas correctas y una omitida; 30 pruebas dirigidas finales. Compilación correcta. Navegador PC y móvil: arrastre del máster con ratón/dedo, mantener/desmarcar icono y comparar estado de combate completo; jugador PC con primer clic confirma y segundo finaliza, móvil con dos pulsaciones mantenidas de reloj verificadas. Evidencia y publicación en `docs/design/prototypes/forced-movement/drag-release.json`.

## Desplazamiento forzado del máster (22/10/2026)

- Implementada la acción contextual **Desplazar** del Canvas, con clic/toque de destino, X/Escape, guía y respeto de muros/ocupación. Área táctil de 44 px independiente del zoom; pan/pinch no colocan fichas. Sin costes, cambios de turno ni retirada de Derribado; acceso exclusivo del máster.
- Persistencia por campos de posición + marca de sincronización, sin escribir combate o runtime de las fichas. Los movimientos locales aún sin confirmar se reubican al recibir la nueva posición del máster conservando acciones pendientes. La selección de una ficha derribada no lanza el aviso de movimiento normal al máster.
- 228 suites correctas: 1592 pruebas y una omitida; compilación correcta. Canvas real con Firebase en memoria, escritorio y toque CDP 390×844 con pan/pinch, comparando el combate completo antes/después. Sin nuevos errores de consola. Evidencia y alcance en `docs/design/prototypes/forced-movement/README.md`; publicación en su `release.json`.

## Barrera como estado removible y CD temporal (2026-10-09)

- Petición: convertir la protección en un estado, reemplazar uno excluido del maestro y mostrar el aumento temporal de CD en una casilla dorada como Vida temporal.
- Fuente: último DOCX de Descargas, documento_maestro_ttrpg_roguelite_v0_2_42.docx. §5.2 descarta expresamente Herido. Sustituido por Barrera, con configuración remota compatible y SVG de catálogo; no migrar antiguas heridas a protección.
- Unificado estado/metadata en utils/arcaneBarrierStatus: aplicación automática, corrección manual sin inventar rasgos de Catalizador, retirada desde Estados/cifra/casilla, sin acumulación. Conserva metadata-only antigua y estado-only manual. El controlador Canvas reconcilia todas las ediciones de estados; revisiones de escena impiden resucitar una Barrera retirada mediante snapshots/borradores viejos.
- Inspector: +1 y casilla dorada adicional con el estilo de Vida temporal, sin cambiar CD base y con llegada compartida 1450/600 ms. El medallón entre estados sigue sin aro interior y no se duplica ni desaparece en overflow. La membrana existente se conserva.
- activeRun/hoja filtran Barrera; sync conserva la protección local del mismo encuentro y limpia al cambiar de aventura/escena o reset. El final de combate retira estado y metadata juntos.
- Revisión adicional: editar Sangrado/Veneno u otro estado migra Barrera antigua (metadata-only) sin revocarla. El listener de una ficha con nueva revisión conserva la protección del mismo encuentro aunque reemplace Vida/CD/equipo; preserveEncounterBarrier separa esa conservación del reset de estadísticas. Traslado/relink/reset siguen limpiándola.
- Verificación final: npm test completo, 193 suites y 1401 pruebas pasan (1 omitida); producción compila. Actualizada expectativa obsoleta del test de nombre para el desplazamiento de separación ya existente, sin cambiar el nombre. Cliente obligatorio develop-web-game ejecutado tras la corrección y estado/imagen inspeccionados. Playwright verifica 14 recorridos: aplicación, llegada, retirada por selector/cifra/bloque, corrección manual, CD base, edición de estados en Barrera antigua, final de combate, dueño móvil recibiendo el lanzamiento del máster, movimiento reducido y privacidad de espectadores. Detector de diseño sin hallazgos. Evidencias en output/barrier-state-*.log/png y docs/design/references/barrier-state-*.png.

## Lanzamiento de Niebla arcana mejorado (2026-10-08)

- Petición: mejorar la animación de lanzamiento conservando las reglas 2×2/3×3 y los efectos aprobados. Revisadas la galería y las fuentes primarias Fog/Fumes de TokenMagic; composición propia con los helpers de ruido Fire v2 ya atribuidos.
- Secuencia: tres hilos de vapor giratorio alrededor del lanzador, pequeñas motas, estela curva de vapor, sello breve y volúmenes marfil/lila que se abren por todo el cuadrado y se funden con la nube persistente. El Humo lógico sigue activo inmediatamente; el fundido solo afecta a su presentación. WebGL local, sin imágenes/descargas, 30 fps, superficie máxima 896 px, ruido omitido fuera de cada volumen, recursos liberados al terminar. Alternativa CSS, pérdida de contexto y movimiento reducido.
- El origen usa la misma visibilidad real del Canvas, incluida la selección y el botón de mostrar ocultos del máster. Si el observador no ve al Mago, la nube se forma únicamente en el destino: sin coordenadas del origen en superficie/estela. Se conserva el reloj local completo para recepción tardía, fin a 4,4 s y ausencia de repetición al reconectar. Sin cambios en costes, duración, bloqueo de visión ni conjuros previos.
- Verificación final: npm.cmd test con CI y watchAll=false, 189 suites / 1326 pruebas pasan y 1 omitida; producción compila y diff sin errores de formato. Regresiones para límites/geometría rectangular, origen oculto, coincidencia, limpieza GPU y privilegios del observador. Navegador real: máster, jugador táctil 390×844, espectador con origen oculto y retraso, máster receptor con 2 s de retraso (reloj local 122 ms), WebGL real/error GL 0, alternativa sin GPU, pérdida de contexto, movimiento reducido y reconexión. Cliente develop-web-game ejecutado; captura/estado inspeccionados, sin excepciones JS nuevas. Detector visual: solo bordes de fichas existentes fuera del alcance, conservados.
- Demo grabada desde el navegador, 77 fotogramas, en output/playwright/fireball/niebla-arcana-lanzamiento.gif; revisados remolino, estela, apertura y nube persistente. README, DESIGN y atribuciones actualizados. El usuario aprueba expresamente el lanzamiento («Muy muy bien»); aprobación y fotogramas duraderos registrados en DESIGN y docs/design/references. Sin escrituras en partidas reales, commit ni despliegue.
## Niebla arcana 2×2 y Extensión 3×3 (2026-10-08)

- El usuario autoriza actualizar la regla y el maestro: área cuadrada de 2×2 de base, 3×3 con Extensión por 1 Maná. Esta revisión sustituye la geometría de una casilla y segunda adyacente de la implementación anterior registrada abajo.
- Nuevo maestro en Descargas: documento_maestro_ttrpg_roguelite_v0_2_42.docx, desde v0.2.41 conservada. Actualizados 9.5.9, validación, hoja de trabajo, portada/metadatos y registro 14.29; mantenidas entradas históricas y estado PROVISIONAL. Solo cambian document.xml y core.xml. Renderizado completo de 62 páginas con Word instalado (el renderer del skill no encuentra LibreOffice en Windows), inspección visual; comparación de píxeles confirma cambios únicamente en 1, 35, 36, 48, 59 y 60, revisadas a tamaño completo.
- Canvas: una única selección cuadrada por clic/toque, sin segunda casilla ni rosa de direcciones. Todas las casillas deben quedar dentro del tablero/alcance y ser visibles para el Mago, tanto en preview como en la transacción. Una sola zona continua y un solo efecto de sello/niebla de tamaño completo. Panel, registro y avisos reflejan 2×2/3×3. Se conservan copia, dado sin Presión, Maná, Conservación, duración y humo neutral; compatibilidad con nubes guardadas anteriores.
- Verificación: 188 suites / 1318 pruebas correctas y 1 omitida; producción compila. Navegador real en escritorio (base en práctica, Extensión en combate y expiración) y móvil táctil 390×844 (rechazo fuera de alcance, un toque, nueve casillas, un único coste y nube). Cliente develop-web-game ejecutado y captura/estado inspeccionados; sin excepciones JS nuevas. README y DESIGN actualizados; demo local y grabación ajustadas al nuevo tamaño. Sin cambios en partidas remotas, commit ni despliegue.

## Niebla arcana en Canvas (2026-10-08)

- Petición: programar el conjuro de la niebla. Releído el documento maestro vigente en Descargas documento_maestro_ttrpg_roguelite_v0_2_41.docx, 9.5.9 y Humo 6.4: una copia + un dado de acción (valor ignorado), una casilla dentro del alcance del Catalizador hasta el final del combate; Extensión 1 Maná añade una casilla adyacente. Sin Presión, Cobertura ni cambios a Oculto. Conservación compatible. Diagonales cuentan una casilla según rangos generales.
- Implementación: alias del conjuro existente; panel ilustrado de Clase, Maná real y Extensión; selección de casilla + segunda adyacente sobre mapa y rosa táctil/teclado. Plantilla de dos celdas exactas, incluso diagonal. Visión del Mago validada en cliente y escena fresca antes de pagar. Misma nube explícita para ambas celdas. Resolución atómica sin ataque/RNG defensivo, coste y aventura enlazada, recibo idempotente y registro propio. Preserva Oculto. Zonas Humo hasta fin real del combate; conserva bombas y áreas manuales. Presentación de sello/niebla con shader procedural existente y movimiento reducido.
- Verificación terminada: suite completa 188 suites / 1325 pruebas pasan y 1 omitida; 6 suites específicas / 75 pruebas correctas tras el ajuste final, compilación de producción correcta y diff sin errores de formato. Navegador real: escritorio, móvil táctil 390×844 y horizontal 844×390; lanzamiento de máster y jugador, selección sobre el mapa/rosa, Extensión+Conservación, coste único y copia bloqueada, Humo persistente y limpieza al finalizar. Corregido desbordamiento de Extensión en móvil, manteniendo acciones y direcciones dentro del marco aprobado. Máster y espectador reciben el efecto compartido; movimiento reducido sin giro, sin panel de defensa, sin excepciones JS nuevas. Cliente develop-web-game ejecutado; captura/estado inspeccionados en output/playwright/fireball/mist-client. Capturas y verificaciones en output/playwright/fireball/mist-*. README y DESIGN actualizados. Sin escrituras en partidas reales, commit ni despliegue.

- Demo solicitada el 08/10: grabación del lanzamiento real con Extensión (dos casillas) en niebla-arcana-demo.gif; fotogramas de inicio/fin inspeccionados, humo persistente y sin excepciones JS. Vista interactiva local abierta en Codex, con datos de prueba; servidor mantenido para permitir probarla.

## Mejora del efecto de Proyectil arcano (2026-10-08)

- Aprobación estética del usuario tras mostrar el GIF del lanzamiento completo: «Muy bien, mejorado incluso». Registrada en DESIGN; conservar este acabado para futuras iteraciones de Proyectil/Cadena.
- Petición: mejorar la animación inicial, que el usuario valora, usando TokenMagic u otra fuente. Revisados la galería y los shaders primarios Electric/Magic Field; reutilizado el ruido Fire v2 ya atribuido para una composición propia. Sello de carga, núcleo marfil con envoltura violeta, filamentos irregulares y polvo, destello breve, onda y sello fracturado con fragmentos. No cambia reglas, costes, visión, selector aprobado, armas ni Bola de fuego.
- Renderer WebGL local sin descargas ni texturas, 30 fps/896 px máximos, longitudes y uniforms cacheados. La estela inserta cada esquina de la ruta validada; si hay más esquinas que slots, acorta la cola sin cortar muros. Alternativa CSS actualizada, pérdida de contexto retorna a ella y movimiento reducido mantiene señal estática. Conserva reloj 3 s/4,4 s y ambas secuencias de Cadena.
- Verificación: 187 suites correctas / 1303 pruebas pasan y 1 omitida; compilación final correcta. Cuatro regresiones para esquinas, ruta densa, origen coincidente y superficie. Capturas inspeccionadas de carga, vuelo con quiebro, destello, fractura, escritorio 1280×900 y móvil táctil 390×844; cliente develop-web-game ejecutado, captura/estado revisados. WebGL real, alternativa sin GPU, pérdida de contexto y movimiento reducido confirmados sin excepciones JS. Máster lanzador y jugador receptor con 2 s de latencia: secuencia nueva completa, resolución diferida localmente 3 s y cola del espectador conservada; superficies retiradas al terminar. Superficie máxima 896×896, error GL 0 y recursos eliminados al destruir. README/DESIGN/licencias actualizados. Evidencia temporal en output/playwright/fireball/arcane-polish-*. Sin tareas funcionales pendientes.
- Comprobada también la dirección inversa: jugador lanzador y máster receptor con retraso, WebGL antes del panel y resolución tras su reloj local. Informe de navegador guardado en arcane-polish-verification.log. Navegador/servidor de revisión cerrados y diff sin errores de formato; sin escrituras en partidas reales, commit ni despliegue.

## Visión de Proyectil arcano y Cadena (2026-10-08)

- Petición: el selector aprobado permitía elegir enemigos bajo niebla de guerra o fuera de visión. Causa: la localización comprobaba Humo y segmentos de muros, pero ignoraba hasVision y visionRadius. Extraído el cálculo existente de los efectos del Canvas a canvasVision: radio real, centro renderizado y polígonos de sombra del viewport, incluidas esquinas ampliadas, ventanas y puertas abiertas. Proyectil utiliza la misma comprobación por Mago/aliado; no concede la visión del máster ni del primer objetivo de Cadena. Sin cambios al acabado aprobado.
- Releído el DOCX vigente de Descargas v0.2.41, 9.5.7: conserva la excepción de enemigo localizado por un aliado que realmente pueda verlo. La transacción revalida con la configuración actual de la escena antes de tirar o gastar; no basta la configuración antigua del cliente. El filtro común protege lista, clic/toque y ambas confirmaciones. La pérdida de visión retira la selección.
- Regresiones: radio frente a alcance, visión desactivada o ausente con niebla, aliados sin visión/radio o Cegados, luces/visión oscura, esquinas de sombras y ventanas/puertas, Cadena sin visión adicional, configuración de niebla cambiada antes de confirmar y pérdida de visión tras seleccionar. Intentos rechazados sin tiradas ni copia/Maná/dado gastados.
- Verificación: 4 suites específicas / 55 pruebas correctas; suite completa 186 / 1299 pasan, 1 omitida, compilación correcta. Navegador real de jugador/máster y móvil táctil: solo Duende visible en el menú, Pícaro no seleccionable bajo niebla ni plantilla revelada, aparece al ampliar visión o localizarlo un aliado, desaparece al perderla; ataque táctil válido resuelve al objetivo correcto. Cliente develop-web-game, capturas y estado inspeccionados en output/playwright/fireball/projectile-vision-*. Sin errores JS nuevos. README/DESIGN actualizados, aprobación estética y referencia guardadas. Navegador y servidor de prueba cerrados; sin tareas pendientes.

## Selector rápido de objetivos (2026-10-08)

- Petición: mejorar el menú de selección rápida de Proyectil arcano, priorizando la estética. Eliminada la franja suelta de nombres; retratos del token, nombre y distancia en una fila dentro del mismo marco que estado y acciones. Selección mediante aro dorado y marca, desplazamiento horizontal y seguimiento del objetivo elegido sobre el mapa; alternativa sin imagen, teclado y movimiento reducido.
- Ajuste limitado a Proyectil/Cadena. No modifica reglas, costes, disponibilidad de enemigos ni el selector protegido de armas. Preferencia registrada en DESIGN y README.
- Si el objetivo desaparece o deja de ser válido mientras se elige, se retira la selección y se bloquea el lanzamiento. Regresión cubierta con un enemigo que sale de alcance antes de confirmar y vuelve a seleccionarse sin gasto previo.
- Verificación final: 3 suites / 19 pruebas existentes correctas; compilación de producción correcta y detector de diseño sin hallazgos. Navegador real: escritorio 1280×850, móvil 390×844, horizontal 844×390, máster y jugador táctil; retratos cargados, selección por teclado, 13 enemigos con scroll al seleccionado, nombres largos, alternativa sin imagen, estado vacío y movimiento reducido. El jugador selecciona y lanza al objetivo correcto, gastando un único dado. Capturas y estados del cliente develop-web-game revisados en output/playwright/fireball/target-selector-*. Sin excepciones JS nuevas; navegador y servidor de prueba cerrados. Sin tareas funcionales pendientes.

## Proyectil arcano en Canvas (2026-10-08)

- Petición: implementar la siguiente habilidad del Mago. Leído de nuevo el DOCX vigente de Descargas, v0.2.41; Proyectil mágico, 9.5.7, y costes comunes 9.5.5. Alias con Proyectil arcano del catálogo. Panel ilustrado reutilizado, sin cuarto botón, con el color de Maná configurado, dado de acción y Catalizador; Cadena arcana y Conservación independientes.
- Validación de enemigo, alcance desde la fuente correspondiente, localización directa o por aliado, Oculto, Cegado y Duelo. Grafo de trayectorias alrededor de extremos de muros; no cruza puertas o recintos cerrados. Selección en mapa, toque o botones accesibles, con alcance y recorrido.
- Resolución atómica común a conjuros, copias/Maná/aventura vinculada y tiradas estables ante reintentos. Proyectil impide defensa activa en interfaz y runtime, conserva protección pasiva y rasgos compatibles. Cadena persiste tras la primera resolución, mide desde ese objetivo, vuelve a tirar el Catalizador con el mismo dado y no duplica costes; puede terminarse sin lanzar otro impacto. Bloquea otro ataque o ronda mientras esté pendiente.
- Efecto propio Canvas2D de carga/estela/impacto violeta, 30 fps y lienzo máximo de 896 px por lado, con alternativa CSS y movimiento reducido. Reloj local compartido con la resolución: 3 s antes del panel, 4,4 s para terminar; segunda secuencia desde el primer objetivo. Bola de fuego conservada.
- Verificación final: 186 suites correctas, 1292 pruebas pasan y 1 omitida; compilación de producción correcta. Revisado en navegador real: máster en modo de prueba, jugador móvil en combate activo y máster receptor con 2 s de retraso; ambos impactos se muestran antes de resolver, Cadena vuelve a tirar el Catalizador y los costes solo se descuentan una vez. Movimiento reducido y alternativa CSS sin Canvas2D comprobados. Capturas y estados del cliente develop-web-game inspeccionados en output/playwright/fireball/projectile-*. Sin excepciones JS. README y DESIGN actualizados; navegador y servidor de prueba cerrados. Sin tareas funcionales pendientes.

## Color del Maná en la preparación de conjuros (2026-10-08)

- Retirado el dorado fijo del indicador. Texto, cifras, bloques llenos y contorno de los vacíos siguen `token.stats.recurso.color`, con el mismo respaldo violeta del inspector del Canvas. El máximo mantiene contraste atenuado dentro de ese color. Ajuste limitado al indicador del conjuro.
- README y DESIGN actualizados. Verificación: 2 suites / 9 pruebas existentes correctas y fixture compilada. Navegador real en escritorio y móvil, jugador y máster, con recursos violeta y azul: color calculado de texto/cifras/bloques coincide con la configuración; los vacíos usan ese tono al 25 %. Capturas y estado del cliente develop-web-game inspeccionados en output/playwright/fireball/mana-color-*. Sin excepciones JS; sin cambios en consumo, armas ni otros indicadores.

## Corrección de dirección: letra grande y centrada del jugador (2026-10-08)

- El usuario rechaza el ajuste anterior a Times New Roman y confirma que se tomó la referencia al revés. Prefiere el acabado con letra más grande y centrada de jugadores; debe trasladarse a ambos roles. Esa indicación sustituye la referencia visual de la entrada anterior.
- Recuperada Cinzel, peso 700, aumentando la letra a 12 px con interlineado de 18 px y centrado horizontal/vertical. Conserva el rótulo de 23 px unido al rombo y las dimensiones independientes del zoom. Fuente local WOFF2 con alias privado de puntero, preparada al entrar al Canvas; no cambia la tipografía global. Licencia OFL incluida y procedencia en THIRD_PARTY_NOTICES.
- Verificación final: máster y jugador, 1280×850 / 390×844, zoom 0,3/1/3; texto Bruno de 46,70×16,67 px, centrado horizontal y vertical con desviaciones inferiores a 0,001 px y uniones de 0 px. Fuente local de 15.184 bytes cargada antes de Ctrl incluso anulando las fuentes externas. 4 suites / 16 pruebas correctas y compilación de producción correcta; licencia incluida en build. Cliente develop-web-game ejecutado en ambos roles, estados y capturas reales revisados en large-centered-game-client y large-centered-master-game-client. Los recortes del CLI pueden quedar vacíos al expirar las señales mientras espera otras fuentes; usar esas capturas del cliente como referencia visual. Navegador y servidor de prueba cerrados; sin tareas pendientes.

## Tipografía del puntero igual en ambas vistas — acabado rechazado después (2026-10-08)

- Petición: igualar el tamaño y disposición de la letra del máster a los de jugadores. Causa reproducida en navegador: al cargar la importación de Cinzel del menú del máster, el mismo nombre Bruno pasa de 31,24×10,67 a 39,58×14 px y cambia su posición vertical. Los jugadores sin esa fuente muestran la serif de respaldo.
- Fijada Times New Roman únicamente en el rótulo del puntero, conservando el aspecto del jugador: 10 px, peso 700, interlineado 12 px, tracking 0,8 px, alineación izquierda y sin transformaciones de mayúsculas heredadas. Mantiene la unión al rombo y compensación de zoom. No se cambian fuentes globales ni pings.
- Verificación: máster y jugador en 1280×850 y 390×844, con Cinzel ausente y cargada desde la URL del menú, zoom 0,3/1/3. El mismo nombre mantiene 31,24×10,67 px, offsets vertical 6,17 / horizontal 21 px y uniones de 0 px en todos los casos. Capturas inspeccionadas y sin excepciones JS; cliente develop-web-game ejecutado con estado/captura revisados. 4 suites / 16 pruebas existentes correctas y fixture compilada. Reproducción y verificación en output/playwright/shared-signals/font-*. Navegador y servidor cerrados. No quedan tareas pendientes.

## Unión del nombre al rombo del puntero (2026-10-08)

- Petición: los bordes superior e inferior del nombre deben conectar con el rombo. Alineados con sus vértices ±11 px y el mismo color del contorno; el rótulo comienza en el eje del rombo. Aparición conjunta por opacidad para conservar la unión durante la entrada, manteniendo tamaño constante con zoom y movimiento reducido.
- Ajuste exclusivo de CSS; controles, colores y pings conservados. Preferencia registrada en DESIGN y README. Pruebas existentes: 4 suites / 16 pruebas correctas. Cliente develop-web-game ejecutado, captura y estado revisados; comprobación en escritorio, móvil y zoom 0,3/1/3: las tres separaciones de unión son 0 px y el rombo permanece de 24 px. Movimiento reducido verificado y ninguna excepción JS. Capturas en output/playwright/shared-signals/join-*. Navegador y servidor de prueba cerrados; sin tareas pendientes.

## Puntero y pings de Ctrl (2026-10-08)

- Petición: mejorar las señales compartidas y asignar colores aleatorios sin coincidencias entre participantes. El usuario aprueba expresamente el efecto de Bola de fuego anterior; registrado en DESIGN.md.
- Rombo facetado y rótulo integrado; interpolación de movimiento remoto, respuesta local inmediata. Ping con destello, tres ondas, esquinas de destino y nombre, 2,2 s; dimensiones constantes en pantalla con cualquier zoom. CSS sin bucle de render propio; movimiento reducido muestra una señal estática.
- Reserva aleatoria persistente por escena mediante transacción Firestore en sharedPointerPalette/assignments; selecciona tonos separados y amplía la paleta sin reutilizar colores. Dorado reservado para máster. Las publicaciones esperan la reserva y descartan movimientos retirados/pings caducados; reintenta al recuperar conexión.
- Pruebas específicas: 4 suites / 16 pruebas correctas, incluidas entrada simultánea, recarga, reintento de transacción, 100 colores distintos, liberación de Ctrl, eco local, pings consecutivos y zoom/latencia sin repetir animaciones.
- Verificación visual con los componentes reales: escritorio 1280×850, móvil 390×844, zoom 0,3/1/3 (rombo de 24 px), dos clientes, colores recibidos/recarga, salida de Ctrl, tres pings consecutivos y clic normal preservado. Movimiento reducido sin animaciones, pings caducados retirados y ninguna excepción JS. Capturas inspeccionadas en output/playwright/shared-signals; cliente develop-web-game ejecutado con estado y captura revisados.
- Verificación final: 185 suites completas correctas, 1279 pruebas pasan y 1 omitida; compilación de producción correcta (+1,09 kB JS y +582 B CSS comprimidos). El smoke test de creación de ficha aísla la reserva de color para conservar sus comprobaciones de transacciones del token/aventura. README y DESIGN actualizados. Navegador y servidor de prueba cerrados. Sin escrituras en partidas reales ni despliegue. No quedan tareas funcionales; pendiente únicamente la valoración estética del usuario.

## Descontar Vida temporal desde el inspector (2026-09-28)

- Los segmentos dorados eran spans de solo lectura. Ahora cada bloque disponible permite descontar 1 Vida temporal con ratón, toque o teclado mediante `setCurrentStat` / `updateItem`, preservando máximo, origen y Vida normal. Los gastados quedan deshabilitados; no se pueden curar. También se muestran si el máximo normal es cero. Guarda por Confirmar cambios, como los demás recursos.
- Regresión cubierta para jugador y enemigo: 2→1→0, no regeneración al pulsar gastados, conservación de metadatos y Vida normal.

## Indicadores de estado legibles (2026-09-28)

- Petición: ampliar los estados minúsculos y adaptarlos a coronas, retratos circulares y siluetas. `TokenStatusBadges` sustituye los iconos de 7px dentro del marco seleccionado por medallones de 26–40px en pantalla, arco lateral/columna, contrarrotación, colores semánticos y contador de excedentes. No cambia reglas ni permisos de visibilidad; conserva `isPresentedPoisoned` y aparece sin selección.
- Playwright: seis escenarios (PC, móvil, varios estados, 0.25, 2x2, rotación), sin errores JS; dimensiones verificadas y capturas inspeccionadas. Cliente develop-web-game ejecutado. Demo local en 4219, artefactos `output/silhouette-review/status-*`.
- Pruebas existentes: 6 pasan; persiste el fallo previo de `boardTokenCrowns` que espera offset 58px y recibe 66px (geometría de coronas no modificada aquí).

## Gasto de Maná de nivel 1 (2026-09-28)

- Mismo alcance acordado para recursos: generación manual; implementada la potenciación de Descarga arcana, no el catálogo de conjuros ni recargas por ronda. `canvasMana.js` valida clase/reserva/Catalizador único, coste 0 o 1 y dado base homogéneo. Un punto añade un solo dado base; no concede Crítico, pero hereda el rasgo activo y sus cadenas.
- Preparar ataque tiene toggle accesible y táctil, reserva y remanente. Maná a cero permite Descarga normal; si la reserva cambia mientras está seleccionado, bloquea confirmar hasta desactivar. Consumo transaccional comparte la ruta de Furia y actualiza aventura vinculada. Resultado/registro separan Maná con paleta violeta arcana.
- 112 pruebas / 9 suites relevantes pasan; compilación de producción correcta. Playwright PC y móvil sin errores JS, reserva 1→0, un dado adicional, capturas inspeccionadas. Cliente develop-web-game ejecutado e inspeccionado. Demo temporal en 4222 `?mode=mana&start=confirm`.

- 2026-09-28: usuario solicita explicar el flujo base del Pícaro y distinguir dados por color. Implementada apariencia común `combatDieAppearance`: Furia rojo, Crítico ámbar, modificadores azul en preparación/resultados y registro Canvas. Oro base y rojo Amenaza preservados. Golpe sucio revisado contra documento: 1 Astucia, repetir un dado de arma tras verlo y elegir resultado; no automatizado en este cambio de color.

## Furia ofensiva de nivel 1 (2026-09-28)

- Petición autorizada: integrar únicamente el gasto de Furia en el ataque automático; generación manual, sin progresión nueva. `canvasFury.js` valida reserva y armas cuerpo a cuerpo/Arrojadizas. Cada punto añade un dado de perfil; Crítico respeta supresión y protecciones existentes. Perfiles mixtos bloqueados con explicación hasta cerrar su referencia reglamentaria.
- Preparar ataque incorpora contador táctil −/+ con reserva, dados añadidos y remanente; confirmación definitiva paga. La transacción revalida Furia/equipo/permisos/dados y escribe combate, ficha y aventura vinculada; cancelar no consume. Tirada separa Furia de arma/modificadores; registro identifica dados y coste. Probado también en práctica.
- 78 pruebas pasan en 7 suites relacionadas. Build de producción correcto. Revisión Playwright escritorio/móvil: 2 Furia gastada, 2 dados adicionales, reserva restante 1, sin errores JS. Preview temporal `output/fury-review`, servidor 4222 con recursos públicos; capturas inspeccionadas.
- La ejecución global detectó un fallo ajeno en `boardTokenCrowns.test.jsx`: esperaba 58px, el ribbon actual da 66px. No se modifica geometría de coronas en esta tarea. Dos expectativas antiguas de argumentos de confirmación se preservaron evitando enviar `furySpend: 0`.

- 2026-09-27: Veneno de siluetas deja de usar la atenuación radial de retratos circulares. Campo compartido de nubes y onda móvil sobre toda la imagen, recortado por su alfa; los retratos conservan el campo anterior. Solo calcula el campo adicional si hay siluetas suscritas. Verificación de navegador durante 8 s: alfa superior/central/inferior cambia entre [155,85,41], [112,133,76], [42,53,121], [52,55,41]; todas las zonas participan. Capturas temporales y cliente develop-web-game inspeccionados en output/silhouette-review/poison-drift-*.png. Sin errores JS.

## Siluetas transparentes y recursos (2026-09-27)

- Petición: recortar todos los efectos al token no circular y adaptar las coronas. Máscara alfa CSS compartida (`tokenSilhouette.js`, contain/center/no-repeat y prefijos WebKit) para Veneno, Brea, impacto, Oculto, curación, Antídoto, Presteza/Vitalidad y highlights/correr. Los efectos en capas flotantes reciben imagen, forma y rotación desde TacticalViewport. La animación se mantiene dentro de una máscara fija; indicadores externos quedan legibles.
- Tokens estándar no circulares usan TokenResourceCrown como los de Canvas/Tablero: cinta inferior de Vida, superior de Postura/Hambre, una sola etiqueta de nombre. Segmentos dimensionados según tamaño/zoom; colores temporales/veneno y feedback preservados. Se corrigen separación del marco, avisos de recogida y captions de pociones.
- 88 pruebas dirigidas en 11 suites y build correctos. Preview aislado puerto4219 con silueta SVG asimétrica y huecos, proporción 100x160 dentro de caja cuadrada; comparación con retrato circular. Capturas revisadas para escritorio/móvil emulado, rotación35 grados, Veneno/Brea/Oculto/daño/pociones. Antídoto comprobado específicamente con remove-poison; sin errores JS. Cliente develop-web-game ejecutado y captura inspeccionada. Evidencia output/silhouette-review.
- Pendiente valoración estética del usuario. Sin commit ni despliegue.

- 2026-09-27: aviso de recogida unificado con las etiquetas de nombre, a petición del usuario: misma clase de texto (Alegreya 14), superficie CSS compartida, borde tenue y fondo azul oscuro. Eliminado separador vertical; «Soltar» en cursiva dorada. Revisión visual en navegador y separación de 8.2 px conservada en zoom 0.3–4.

- 2026-09-27: corregido solapamiento de «Soltar · Nombre» con la etiqueta de Vida. El aviso usa el desplazamiento real de la corona, reserva 26 px para la etiqueta y 8 px de separación en pantalla; sustituye el margen fijo en coordenadas del mapa. Verificación visual y medición en navegador a zoom 0.3/0.5/1/2/4: separación de 8.2 px en todos. Captura output/pickup-cursor-review/spacing.png. Sin cambios en la recogida ni sus permisos.

## Recogida con cursor en duelo y formación (2026-09-27)

- Petición: evitar entregas accidentales al token vecino al arrastrar objetos. La previsualización y la entrega usan el mismo worldPoint del ratón/toque y las posiciones visuales de combate. Selección por retrato y proximidad al centro, sin priorizar el solapamiento del objeto arrastrado; margen pequeño de borde y controles de propiedad preservados.
- La ficha resaltada muestra «Soltar» y su nombre en Alegreya. No se alteran reglas de inventario, equipamiento ni recogida por movimiento.
- 40 pruebas dirigidas correctas en 4 suites; build correcto. Navegador: 8 arrastres verificados (ambos destinatarios en duelo y formación, ratón y toque emulado), con agarre descentrado y entrega junto al límite entre retratos; previsualización e inventario coinciden, sin errores JS. Capturas desktop/móvil y cliente develop-web-game inspeccionados en output/pickup-cursor-review.
- Sin commit ni despliegue. Vista aislada en http://127.0.0.1:4218/.

## Corrección urgente del playtest: sincronización de ronda

- La captura señala `canvasCombat.participants.<token>.defensiveReposition` con valor `undefined`. Movimiento y deshacer generaban esa propiedad sin reposicionamiento activo.
- Se utiliza `null` en ambos casos y se sanea el estado al persistir combate y práctica. Prueba de regresión para movimiento ordinario, deshacer y preservación del segundo jugador.
- El ajuste visual de rasgos permanece en el árbol de trabajo; el bloqueo de sincronización tiene prioridad.
- Build correcto y despliegue de Hosting completado en `base-de-datos-noma`. Suite completa: 97 correctas y un timeout de la ficha maestra bajo carga; repetición focal de esa suite y las dos de combate: 29 pruebas correctas. Se requiere recargar los clientes abiertos para cargar el arreglo.

## 2026-09-08 — Selección defensiva y contraataque

- Selector de armas compartido con retrato, nombre, perfil/alcance, rasgos y marca de selección independiente. El contraataque abre una lista ilustrada y conserva el arma elegida visible con miniatura.
- Acciones de excedente con jerarquía para casillas y Presión, apiladas a 320 px y desplazamiento acotado cuando se abre la lista.
- Verificados 10 tests del modal y selección/defensa/contraataque/reposicionamiento a 1280, 390 y 320 px en el harness local. Capturas inspeccionadas y cliente de la skill ejecutado; no verifica sincronización Firebase real.

- Tarjetas de previsualización e información de objetos en el suelo (`CanvasLootVisual`, `RogueliteInventoryCard`):
  1. Detección completa de rareza y acento cromático (`resolveRarityAccent`): las tarjetas en el suelo ahora respetan la paleta de rarezas del juego (`rarityColorMap`, sin importar mayúsculas, minúsculas, tildes o género gramatical) aplicando el tono exacto en bordes, sombras, brillos, título y líneas decorativas.
  2. Integración con el Glosario de Rasgos (`glossary`): los rasgos de las armas y objetos (como "AGUDEZA", "DESTREZA", "SIN GUARDIA") heredan sus colores definidos en el glosario junto a sus respectivos símbolos `◆`.
  3. Limpieza de guiones y rasgos vacíos: se eliminó el renderizado residual de viñetas huérfanas (`♦ -`) filtrando descripciones o rasgos con valor `-` o vacíos.
  4. Ilustraciones personalizadas: integración con `useCustomEquipmentImages` para que la tarjeta del mapa muestre la misma ilustración asignada en el catálogo o inventario del token.
- Sincronización instantánea de equipamiento entre Ficha de Clase y Token en Canvas (`rogueliteTokenSheetSync`, `equipmentPool`, `ClassList`):
  1. Actualización reactiva al equipar (`ClassList`): al equipar o desequipar cualquier objeto o habilidad en los slots de la ficha, se emite inmediatamente la notificación en tiempo real (`{ notify: true }`).
  2. Mapeo de estado en tiempo real en el Token (`rogueliteTokenSheetSync`): se recalcula `isEquipped`, `isPrepared` y `equippedSlots` para cada objeto del inventario del token (incluyendo botín y objetos recogidos del suelo), actualizando de inmediato `equippedItems` y `equipmentLoadout` del token sin resetear la vida ni los recursos consumidos en combate.
  3. Soporte transparente en `equipItemInSlot` (`equipmentPool`): compatibilidad completa con ranuras directas y `weaponSets` de combate.
- Depuración y ajuste estético de la elevación de token (`createSceneItemRenderer`):
  1. Se eliminó la sombra ovalada externa adicional que quedaba desalineada y poco armónica con la forma de la ficha.
  2. La sombra de elevación ahora se ciñe con precisión matemática al contorno nativo de la ficha (`rounded-full` para circulares o `rounded-sm` para cuadradas) junto a un sutil anillo dorado (`ring-2 ring-[#c8aa6e]/80 shadow-[0_12px_24px_rgba(0,0,0,0.85)]`), logrando un efecto limpio, profesional y perfectamente integrado con la estética del juego.
- Elevación en capa superior y semitransparencia de objetos arrastrados (`createSceneItemRenderer`, `TacticalViewport`):
  1. Capa superior garantizada (`zIndex: 1000`): durante el arrastre de cualquier objeto (o botín del suelo), el elemento se promueve al nivel superior por encima de todos los tokens del canvas, evitando que quede oculto por debajo de las fichas al pasar sobre ellas.
  2. Semitransparencia táctil (`opacity: 0.72` y `scale: 1.15`): el objeto arrastrado adopta una suave transparencia que permite ver con nitidez la ficha que se encuentra debajo, reforzando la sensación de sujetar el objeto en la mano antes de soltarlo.
- Feedback físico y elegante de selección de token objetivo (`createSceneItemRenderer`):
  1. Se eliminó todo elemento gráfico superpuesto (sin retículas, etiquetas de texto ni badges flotantes que saturen la pantalla).
  2. Sensación física de tablero/videojuego: al aproximar un objeto a una ficha para entregárselo, el token objetivo **se alza físicamente** (`y: -12px, scale: 1.08`) con una transición elástica natural (`spring`), proyectando una sombra de contacto suave en el suelo. Al mover el cursor hacia la otra ficha en el duelo/formación, la primera desciende suavemente y la otra se alza.
- Corrección de precisión en selección múltiple y navegación del inspector en PC (`CanvasLootVisual`, `createTacticalTokenController`, `useTacticalInteractionController`, `TacticalSectionCore`):
  1. Event Propagation en el Inspector Portal (`CanvasLootVisual`): se aislaron todos los eventos de puntero, mouse y touch (`stopPropagation`) en la tarjeta y panel de navegación multiselección, y se estabilizó la `key` del portal. Ahora hacer clic en las flechas `< >` o en las pastillas de los objetos no deselecciona los elementos ni detecta un clic fuera.
  2. Modificador Ctrl / Shift / Cmd en Tokens y Objetos (`createTacticalTokenController`, `TacticalSectionCore`): se unificó la lógica de selección con modificadores tanto para fichas como para objetos en el suelo (`isScenePickup`). Ahora hacer Ctrl+clic o Shift+clic añade o quita objetos/fichas de la selección de forma precisa sin resetear a un único objeto.
  3. Selección por Recuadro Fina y Precisa (`useTacticalInteractionController`): la prueba de colisión AABB del recuadro de selección ahora evalúa las coordenadas de pantalla exactas de cada slot visual renderizado (`getScenePickupRenderPlacement` y `getCombatRenderPlacement`), permitiendo seleccionar con precisión quirúrgica elementos individuales o múltiples agrupados en una casilla.
- Resolución y feedback visual de entrega a fichas en duelo o formación (`canvasInventoryTransfer`, `createSceneItemRenderer`, `useCanvasFeatureController`):
  1. Detección espacial exacta para tokens compartiendo casilla en duelo o formación: ahora `resolveCanvasLootRecipient` utiliza la posición y slot visual renderizado (`getCombatRenderPlacement`) y la distancia relativa al centro de cada ficha en lugar de las coordenadas base idénticas de la casilla.
  2. Si arrastras un objeto (desde el inventario o desde el suelo del canvas) sobre la ficha izquierda o la ficha derecha, se selecciona de forma precisa y diferenciada la ficha sobre la que estás situado.
  3. Indicador visual inmediato de destino de entrega: la ficha receptora objetivo se ilumina en verde esmeralda con un anillo pulsante y un distintivo flotante (`📥 Entregar a [Nombre]`), eliminando cualquier ambigüedad.
  4. Entrega directa desde el modal de inventario: al soltar un objeto directamente encima de una ficha controlada, se añade de inmediato a su inventario con notificación de confirmación.
- Inspector unificado y limpio para selección múltiple de objetos en el suelo (`CanvasLootVisual`, `createSceneItemRenderer`):
  1. Al seleccionar varios objetos a la vez (por ejemplo mediante recuadro de selección o selección por turnos), se elimina el apilamiento y solapamiento de tarjetas individuales.
  2. Se muestra un único panel inspector de selección múltiple con cabecera de conteo (`📦 N Objetos Seleccionados`), botones de navegación rápida (`‹ 1 / N ›`), una fila de chips/pestañas con código de color por rareza para alternar al instante entre los objetos seleccionados, y la ficha completa del objeto activo.
- Ajustado el tamaño de objetos a 0.32 y sistema de formaciones/slots para múltiples objetos en la misma casilla (`canvasInventoryTransfer`, `canvasModeDefinition`, `createSceneItemRenderer`):
  1. Tamaño de los objetos en el suelo configurado en proporción `0.32` del tamaño de celda (`CANVAS_LOOT_SIZE_RATIO = 0.32`).
  2. Implementada distribución ordenada y dinámica de slots multi-objeto en la misma casilla (1 centrado, 2 laterales, 3 en triángulo, 4 en cuadrícula 2x2, 5 en patrón de dado y N en cuadrícula) con espacio y separación visual óptima entre ellos para que nunca se superpongan.
  3. Los objetos de la casilla se pueden seleccionar, inspeccionar por hover o arrastrar de manera 100% independiente.
- Perfeccionado el hover continuo e indicador visual de selección de objetos en el suelo (`CanvasLootVisual`, `createSceneItemRenderer`):
  1. La tarjeta aparece al situar el ratón encima y se mantiene visible de forma continua todo el tiempo que el cursor permanezca sobre el objeto, ocultándose al instante tan pronto como el ratón sale del objeto (sin parpadeos, timeouts fantasma ni cortes).
  2. Al hacer clic para seleccionar el objeto, se muestra un indicador visual dorado con esquinas iluminadas y realce resplandeciente (`ring-2 ring-[#c8aa6e]`, marco con esquinas blancas/doradas y sombra `shadow-[0_0_14px_rgba(200,170,110,0.65)]`), manteniendo la tarjeta abierta de forma persistente.
  3. Se corrigió un overlay que capturaba eventos en el contenedor padre asegurando que todos los eventos del cursor lleguen sin interrupciones a la ficha del suelo.
- Estabilizado el hover y previsualización de objetos en el suelo (`CanvasLootVisual`): implementado puente de eventos de puntero entre el icono en el tablero y la tarjeta flotante.
- Optimizado el hover de objetos en el suelo (`CanvasLootVisual`): ampliada el área de captura con holgura (`-inset-3.5`) y eliminada la restricción estricta de `matchMedia` que bloqueaba el hover en entornos de PC/Windows con soporte táctil secundario o digitalizadores. La tarjeta de información ahora responde de manera inmediata y fluida al pasar el ratón por encima sin requerir puntería milimétrica.
- Apertura directa del inspector de token con doble clic en PC (`createSceneItemRenderer`): al hacer doble clic sobre un token controlado (o sobre cualquier token siendo Master), se selecciona automáticamente la ficha, se fija la pestaña en `INSPECTOR` y se abre el panel lateral de ajustes (`setShowSettings(true)`).
- Recogida automática de objetos en el suelo al mover tokens (`canvasInventoryTransfer`, `useCanvasFeatureController`, `createTacticalTokenController`, `TacticalSectionCore`):
  1. Si un token controlado por el jugador (o cualquier token si es Master) finaliza su movimiento —bien sea por arrastre en PC/móvil o mediante el desplazamiento táctil por cuadrícula— en la misma casilla que un objeto del suelo (`scenePickup`), el token recoge automáticamente el objeto y lo almacena en su inventario.
  2. El objeto se retira del escenario, el inventario se actualiza y persiste de inmediato y se notifica con un toast (`Objeto recogido`).
- Corregida la selección y el doble tap de tokens en móvil (`useTacticalInteractionController`, `createTacticalTokenController`, `createSceneItemRenderer`):
  1. `handleTouchEnd` ahora solo limpia la selección cuando el toque se originó en el fondo vacío del canvas (`isBackgroundPanTouchRef.current`), impidiendo que un toque simple sobre un token deseleccione la ficha inmediatamente al levantar el dedo.
  2. Unificadas las comprobaciones de permisos de token (`hasPermission` / `isOwner`) para soportar arrays, strings (`controlledBy`) y `ownerName`, permitiendo que tanto jugadores como Master seleccionen y abran el inspector con doble tap táctil.
- Corregida la apertura del inspector por doble toque en móvil (`createSceneItemRenderer` y `TacticalWorkspaceShell`): implementada detección de doble tap táctil directo (`lastTokenTapTimesRef` < 350ms) y protegida la capa de fondo (`backdrop`) contra clics fantasma producidos al soltar el segundo toque (`lastSidebarOpenTimeRef` < 400ms), evitando que el inspector se cierre inmediatamente después de abrirse.
- Ajustada la interacción táctil en móvil para objetos en el suelo (`CanvasLootVisual` y `useCanvasInteractionController`): la detección por hover queda restringida exclusivamente a dispositivos de puntero fino (`hover: hover and pointer: fine`), impidiendo que eventos sintéticos táctiles abran o dejen anclada la tarjeta al pulsar fuera. Al pulsar en el fondo del canvas en pantalla táctil, la selección se limpia de inmediato (`setSelectedTokenIds([])`), de modo que la tarjeta solo se abre al tocar directamente el objeto.
- Mejorada la interacción y previsualización de objetos en el suelo (`CanvasLootVisual`): ampliada el área de detección de puntero (`hit area`) con `pointer-events-none` en capas decorativas superiores, activada la visualización persistente de la tarjeta tanto por hover fluido como por selección (`isSelected`), y adaptada la previsualización en móviles como tarjeta inferior flotante (bottom-sheet con botón de cierre) que se oculta automáticamente durante el arrastre hacia una ficha.
- Corregida la alineación del arrastre de objetos del inventario al canvas (`canvasInventoryTransfer`): el cálculo de celda, ocupación y previsualización dorada ahora contempla el origen y offset de cuadrícula (`getGridWorldRect`), evitando que el objeto y su recuadro queden desfasados en el punto medio (2x2) de las casillas.

- Creado un bestiario Roguelite aislado del bestiario tradicional mediante un selector de modo en `Fichas de enemigos`.
- Las tarjetas nuevas reutilizan la composición visual de Talentos: cabecera con arte/rareza, estadísticas compactas, ranuras abiertas de equipo y habilidades, y acción final de encuentro.
- Añadidas colecciones propias `rogueliteEnemies` y `rogueliteEnemyAbilities`, editor de retrato/iconos con recorte WebP, catálogo unificado de equipo y biblioteca reutilizable de habilidades.
- `Añadir al encuentro` resuelve exclusivamente `canvasVisibility` y añade un token `rogueliteEnemy` al documento activo de `canvas_scenarios`; Board no participa en ese recorrido.
- El inspector Canvas admite Vida, CD, Movimiento, Iniciativa y Base ofensiva del enemigo, además de su inventario y habilidades, sin tratarlo como ficha de clase personal.
- Validación del primer corte: la suite completa dejó 77 suites y 298 tests pasando; después se añadieron y validaron de forma focalizada dos coberturas más para borrado de equipo enemigo y saneamiento de Firebase. `npm run build` compila. Las advertencias de `act(...)` y de persistencia IndexedDB ya existían y no hacen fallar la suite.
- Pendiente de validación visual por el usuario: ajuste fino de densidad/tamaños con datos reales e imágenes definitivas.
- Refinado el acceso al bestiario Roguelite: el selector reutiliza la composición de la Biblioteca de encuentros y el registro adopta una cabecera compacta coherente con el bestiario tradicional.
- Las tarjetas de enemigo muestran nombre y descripción en lectura limpia hasta activar su edición; guardar o clicar fuera restaura la presentación final.
- Las estadísticas del bestiario representan ahora cada punto como un bloque y las cinco comparten edición actual/base; los inputs permiten borrar, reemplazar y normalizar ceros iniciales sin producir valores como `02`.
- Las habilidades enemigas incorporan daño, alcance y rasgos reutilizables. El equipo muestra rasgos y sustituye el coste textual por uno, dos o tres iconos de dado.
- El inspector usa el rótulo `Inventario` para todos los perfiles Roguelite y evita `Preparada` en las habilidades de enemigos; Iniciativa y Base ofensiva actuales se reflejan en los campos de ejecución del token.
- Corregida la duplicación temporal al guardar por primera vez una tarjeta de enemigo: la reconciliación excluye el borrador local cuando Firebase ya devuelve el mismo identificador y conserva únicamente otros borradores pendientes.
- Añadido encuadre asistido al arte de enemigos Roguelite: `smartcrop` analiza la saliencia enteramente en el navegador, la composición desplaza el foco hacia la zona visible de la cabecera y el máster puede marcar manualmente rostro o silueta con un toque. Se generan y persisten por separado el retrato cuadrado del token y la cabecera 2:1, junto con recorte y foco responsive; las tarjetas antiguas conservan su presentación previa hasta editar el arte.
- Validación del encuadre: 80 suites correctas, 316 tests superados y 1 omitido; incluidos composición de sujetos laterales, retrato seguro, saneamiento Firebase y fallback visual legacy. El build de producción compila; la ruta autenticada no pudo revisarse en el navegador integrado sin iniciar sesión de máster, por lo que la comprobación visual definitiva queda para la sesión del usuario.

- Peticion actual: revisar y mejorar a fondo la experiencia, fisica y fiabilidad de los dados 3D del tablero de cartas, conservando su estetica.
- Auditoria inicial de dados 3D: detectadas escalas inconsistentes con zoom/tamano, mezcla del salto en el desplazamiento persistido, RAF 3D permanente en reposo, ausencia de timeout/cancelacion robusta y falta de colision con dados posados.
- Iniciado un modulo puro `boardDicePhysics` con gesto de lanzamiento, escalado fisico, conversion de limites y criterios de reposo verificables por tests.
- Playtest completado en el tablero real: el tirachinas entra y sale del estado de tirada, recorre el tablero y reposa correctamente; el disparo desde inspector tambien se estabiliza al 110% de zoom. El dado temporal de Firebase se elimino al terminar.
- Validacion final: 43 suites y 133 tests pasan (1 omitido), `npm run build` compila correctamente y el navegador no registra errores durante el flujo probado.
- Ajuste solicitado: eliminado el salto a una orientacion aleatoria al iniciar la tirada y sustituido el giro angular extremo en tres ejes por un rodamiento controlado, principalmente perpendicular a la trayectoria.
- Ajuste de giro validado visualmente fotograma a fotograma en el tablero: transiciones legibles, reposo correcto y cero errores de navegador. El dado temporal se elimino; 43 suites y 135 tests pasan (1 omitido) y el build compila.
- Segundo ajuste solicitado: velocidad angular llevada a un punto medio de aproximadamente 5,4-9,5 rad/s segun potencia y tipo de dado, conservando el eje de giro controlado y la continuidad del primer fotograma.
- Punto medio validado con el mismo gesto del playtest anterior: giro visiblemente mas vivo sin recuperar la rotacion multieje frenetica, reposo correcto, sin errores de navegador y dado temporal eliminado. 43 suites/135 tests y build pasan.
- Colisiones multi-dado implementadas en una simulacion compartida: dados en reposo pasan a cuerpos dinamicos dormidos, reciben impulso/giro, pueden encadenar impactos y se guardan juntos. La primera prueba detecto un arco demasiado alto, reducido para favorecer golpes laterales realistas sobre la mesa.
- Validacion final de colisiones: pruebas reales con dos y tres dados confirman transferencia de impulso, giro, desplazamiento y propagacion en cadena; todos reposan y se persisten juntos sin errores. Dados temporales eliminados. 43 suites/138 tests y build pasan.
- Recalibrada la respuesta al choque entre dados: friccion de mesa y restitucion entre cuerpos diferenciadas, umbral de 0,9 m/s para no amplificar roces y refuerzo de impulso conservativo, limitado y dependiente de ambas masas.
- Playtest de la nueva respuesta completado con impacto medio, fuerte y cadena de tres dados: el receptor se desplaza y rueda de forma proporcional, la energia se atenúa al propagarse y no aparecen errores de navegador. Todos los dados temporales se eliminaron al finalizar.
- Validacion final de la recalibracion: 43 suites y 141 tests pasan (1 omitido), `npm run build` compila y `git diff --check` no detecta errores.
- Redisenado `card-back-default.svg` a peticion del usuario: eliminado el marmol, las filigranas, el ojo, los rombos laterales y los cuatro acentos de color; el reverso queda reducido a fondo carbon, marco dorado fino y sello geometrico central neutral.
- Previsualizacion del nuevo reverso comprobada en navegador a resolucion completa: proporciones equilibradas, contraste legible y SVG sin fallos de renderizado.
- El cliente Playwright de la skill sigue bloqueado porque el entorno no resuelve el paquete `playwright`; se uso la previsualizacion del navegador integrado. XML valido, 3/3 tests de `cardImages` pasan y el build de produccion compila.
- Implementado proyecto editable versionado para el constructor de cartas: el PNG exportado recibe un bloque `iTXt` con toda la configuracion y se anade importacion desde el propio PNG o desde un respaldo `.carta.json`.
- La restauracion cubre nombre, tipos, orden y claves de contenedores, textos y estilos, rasgos, dano/consumo por bloque, fondos y colores, imagen/encuadre de cabecera, dados, alcance, recursos, minion, accion y atributo.
- Validado un PNG real descargado desde la interfaz: el metadato recupera `PROYECTO EDITABLE`, su descripcion Unicode, alcance lejano, rasgo `RECUPERABLE` y los seis contenedores. Los nuevos controles se revisaron visualmente y el navegador no registro errores.
- Validacion final del proyecto editable: 44 suites y 145 tests pasan (1 omitido), el build de produccion compila y el archivo temporal de prueba fue eliminado de Descargas.
- Reorganizada la cabecera responsive del constructor de cartas: en movil, Volver/Subir ocupan la primera fila y las cuatro utilidades se reparten por igual en la segunda; desde `sm` las utilidades se mantienen como un grupo indivisible y la cabecera solo vuelve a enfrentar titulo y acciones desde `xl`.
- Validacion responsive real en navegador a 390, 1024 y 1440 px: sin desbordamiento horizontal, solapamientos ni saltos aislados; las filas y anchos de los controles coinciden con la distribucion prevista.
- Validacion final del ajuste responsive: 44 suites y 145 tests pasan (1 omitido), y el build de produccion compila correctamente.
- Implementadas pilas visuales para cartas de atributo en el constructor de barajas: Cuerpo, Mente y Hambre muestran imagen representativa, color propio y contador, manteniendo cada copia como una carta real independiente.
- Anadidos modos `Agrupadas / Todas`, apertura exclusiva de una pila, regreso al resumen, gestion individual dentro de la pila y reasignacion ciclica del subtipo de cartas antiguas o mal clasificadas.
- Corregida la copia desde colecciones base para preservar `attributeType`; las copias antiguas intentan recuperar el subtipo mediante plantilla, URL de imagen o nombre, con una pila `Sin clasificar` como salida segura.
- Playtest con la baraja real de 32 cartas: las 21 de atributo se recuperan como Cuerpo x7, Mente x6 y Hambre x8; apertura, regreso, vista completa, filtro de atributo y layout movil a 390 px funcionan sin desbordamiento ni escrituras de prueba en Firebase.
- Validacion final de pilas de atributo: 45 suites y 148 tests pasan (1 omitido), los 3 tests nuevos de agrupacion cubren normalizacion, recuperacion legacy y orden, y el build de produccion compila correctamente.

- Rehecho el bloque del HUD de combate sobre `d5520d5`.
- Quitado `Ayudar` del HUD y la vista `Acciones` queda con `Atacar`, `Correr` y `Esquivar`.
- Los tres botones de `Acciones` ahora se reparten a todo el ancho disponible tanto en movil como en PC.
- Quitados los iconos dentro de las vistas `Clase` y `Objetos` para que el texto quede centrado.
- Eliminado el tooltip hover de las acciones.
- Intento de validacion visual bloqueado: `web_game_playwright_client.js` no resuelve el paquete `playwright` en este repo/entorno.
- Corregido detalle pendiente del HUD: eliminados tambien los iconos de estado vacio en Clase y Objetos.
- Rehecho el bloque del inspector de equipamiento en `CanvasSection.jsx`.
- Las armas equipadas se muestran siempre primero, por encima de armaduras, habilidades, accesorios y objetos.
- Las cards de armadura ya no muestran `Coste`.
- El borrado sigue apuntando al item correcto porque el listado se ordena visualmente conservando el indice original.
- Reimplementado el sistema de armaduras.
- `savePlayer` sincroniza bloques de armadura automaticamente al equipar, desequipar o cambiar de armadura sin volver a pisar cambios manuales mientras la armadura activa no cambie.
- `syncTokenWithSheet` ahora mapea armaduras/armas/poderes de la ficha al token, resetea armadura cuando cambia la fuente y conserva el estado actual del token al enriquecerlo para combate.
- El flujo de combate del canvas filtra rasgos anulados por la armadura antes de tirar, guarda `negatedTraits` y muestra el aviso en `CombatReactionModal`.
- `AttackModal` desactiva visualmente los rasgos anulados por la armadura del objetivo y `DefenseModal` muestra el aviso de proteccion activa.
- La CD de armadura ya no queda fija a `Vigor`: si la armadura equipada lleva rasgo `Destreza`, `Intelecto` o `Voluntad`, el umbral de sus bloques y el `Dx` mostrado en el inspector pasan a usar ese atributo.
- `MapCanvas` ahora mantiene una cola local de animaciones de daño pendientes para no perder el primer popup tras recargar si el token o el stage todavia no estan listos.
- `MapCanvas` ahora interpola los movimientos remotos de tokens para que otros clientes vean el desplazamiento hasta la nueva posicion en vez de un teletransporte instantaneo, sin afectar al arrastre o movimiento local.
- Corregido el canvas correcto para el tablero SVG: `CanvasSection` ahora renderiza los tokens con `motion.div` y anima los desplazamientos remotos A->B, mientras que las fichas manipuladas localmente siguen moviendose sin retardo.
- `CombatReactionModal` ahora aplica a `Parar` la misma restriccion de velocidad que a `Evadir` (`V.Diff <= 1`), tanto al mostrar la opcion como al confirmar la reaccion.
- Añadido el rasgo `Derribo` al flujo de combate del `CanvasSection`: si un ataque o contraataque hace perder al menos 1 bloque de `Postura`, fuerza 1 bloque adicional de `Postura`; el rasgo tambien se puede inyectar desde el panel compartido de modificadores de ataque y parada.
- Ajustado el panel de modificadores para que `Derribo` se vea en verde y use icono de martillo.
- Ajustado el panel de modificadores para que `Crítico` use acento rojo.
- Añadido el rasgo `Hendir` al flujo de combate del `CanvasSection`: si un golpe hace perder al menos 1 bloque de `Armadura`, fuerza 1 bloque adicional de `Armadura`; tambien se puede activar desde el panel compartido de modificadores de ataque y parada.
- El resultado de combate y el registro lateral del canvas SVG ahora guardan y muestran los rasgos efectivos usados en el ataque y en la parada, con pills discretas integradas en la misma estetica del log.
- Ajustada la presentacion de rasgos en el sidebar del registro de combate: deja de usar pills y pasa a mostrarse como una linea compacta de texto, mas acorde al tono visual del historial.
- Las perdidas de bloques del sidebar ahora separan la perdida base y la perdida extra por rasgo, mostrando un bloque independiente para `Derribo` o `Hendir` cuando ese extra realmente entra.
- El rasgo ofensivo de postura se muestra ya como `Derribo` en UI de combate y modificadores, aunque la logica sigue aceptando tambien `derribado` y `derribar` para no romper datos antiguos.
- Corregida una perdida intermitente de animaciones en el canvas SVG cuando se tardaba en confirmar un resultado: al escribir `combat_log` se refresca el `clientTimestamp`, evitando que el filtro de recencia descarte el impacto por una marca vieja.
- Rehecha la seccion de rasgos del `CombatModifiersPanel`: ahora muestra solo dos accesos rapidos en el panel principal y mueve el catalogo completo a un overlay con grid grande, mejor para movil y para escalar a muchos rasgos.
- Corregido el selector completo de rasgos para que no quede recortado dentro del modal de arma: ahora se monta en un portal sobre `document.body` y en movil se comporta como una hoja inferior amplia.
- Ajustados los microindicadores de atributo del selector de ataque para que no se entrecorten por `line-height` o redondeo de subpixeles en ciertos navegadores, manteniendo el mismo diseño.
- Ajustada la regla de alcance al contraataque del canvas SVG: la parada ya no compara el arma defensiva contra la del atacante, sino el alcance del arma defensiva contra la distancia real entre tokens capturada al lanzar el ataque; si no llega, anula el daño pero no devuelve golpe y el modal lo explica con esa distancia.
- La animacion del canvas SVG distingue ya ese caso con el texto `Parada sin contraataque`, en vez de reutilizar `Bloqueo Perfecto`.
- Ajustada la secuencia de `FloatingCombatEffects`: si hay `Contraataque` o `Resiste`, ese texto sale primero y el popup de daño/bloques junto con el flash del token esperan `1.5s` antes de arrancar.
- Corregida la medición de distancia para limitar el contraataque por alcance en el canvas SVG: `getTokenDistanceInCells` ahora usa la misma fórmula en celdas que el HUD de selección de arma, así que un arma de `Toque` ya no podrá contraatacar erróneamente a 2 casillas.
- Añadido el flujo completo de `Derribado` al canvas SVG: quedarse sin `Postura` o recibir daño a `Armadura`/`Vida` sin `Postura` aplica el estado; mientras dura, el token no puede moverse en combate ni usar otra acción que `Levantarse`, y los ataques solo muestran `Recibir golpe`.
- El HUD sustituye `Correr` por `Levantarse` con icono ascendente, habilitado solo para fichas derribadas; al finalizar turno tras esa acción, el token pierde el estado `derribado` y recupera la `Postura` al máximo.
- El `combat_log` del canvas SVG ahora guarda qué estado se acaba de aplicar en la resolución (`Derribado`), y `FloatingCombatEffects` lo muestra al final de la secuencia de `Resiste`/daño con el color real del estado.
- La duración de las animaciones de combate del canvas SVG deja de ir fija a `5.5s`: ahora se calcula según la secuencia real para no cortar antes ni los bloques escalonados ni el nuevo popup de estado final.
- Corregida la inferencia de `Derribado` por `Postura = 0` manual: HUD, reaction modal y restricciones del canvas SVG ya solo consideran derribado a un token si el estado está presente de verdad.
- Ajustado el timing del popup final de `Derribado`: deja de esperar al final visual completo del último flyoff y pasa a salir ~`1.5s` después del último bloque perdido lanzado.
- Añadido el rasgo `Conmocionante` al combate del canvas SVG y a los modificadores: si el ataque derriba, aplica `Conmocionado` como estado alternativo de caída, lo oculta del selector manual de estados y hace que `Levantarse` cueste `2` de velocidad mientras ese estado siga activo.
- Corregido el inspector de estados: cuando el token tiene `Conmocionado`, `EstadoSelector` reutiliza la casilla de `Derribado` para mostrarla activa con nombre e info de `Conmocionado`, y al limpiarse vuelve al estado base.
- Ajustado el icono del modificador `Conmocionante` para que use la flecha hacia abajo, igual que la iconografía de caída.
- Añadido `Fluida` al flujo real del canvas SVG: ya existe en modificadores, el coste del ataque/parada puede bajar `-1` contra el mismo objetivo y con la misma arma, se persiste `fluidaState` por token para encadenar el efecto entre resoluciones y el descuento se rompe al cambiar de objetivo, cambiar de arma, usar otra acción o quedar completamente parado.
- Ajustado `Fluida` para separar la versión manual de la versión nativa: el modificador manual solo reduce el coste actual si el arma vale más de `1`, mientras que la `Fluida` propia del arma mantiene la cadena automática entre ataques y paradas.
- Blindada la resolución de `combat_events` del canvas SVG: si una parada falla durante `resolveCombatEvent`, el evento vuelve a su estado pendiente y deja de quedarse colgado en `procesando`.
- Corregido el envío de reacciones de combate: `handleReaction` serializa `reaction.data` antes de `updateDoc` y ya no traga silenciosamente el error, para evitar que `Parar` se quede en `Procesando...` con ciertas armas como las de `Fluida`.
- Añadido un modo `Mantener tamaño total` en la configuración del canvas SVG para mapas finitos, de modo que columnas, filas y tamaño de celda puedan reajustarse automáticamente sin hacer proporciones manuales.
- Al cambiar el tamaño de celda en el canvas SVG, los items con `snapToGrid` ahora se reescalan y recolocan siguiendo la nueva rejilla para que no se descuadren respecto a las casillas.
- En mapas finitos del canvas SVG, las casillas quedan cuadradas por regla interna y el `snap` se calcula respecto al origen real del mapa finito, evitando que tokens nuevos o movidos nazcan medio descuadrados entre celdas.
- En mapas finitos, `rows` y `columns` ya no quedan en decimales durante los reajustes automáticos, evitando celdas cortadas en los bordes del grid.
- Extendida la misma lógica a mapas con fondo en el canvas SVG: el frame de la imagen se mantiene intacto, la rejilla se calibra encima sin generar medias celdas y el ajuste usa siempre casillas cuadradas completas.
- Al recalibrar mapas con fondo en el canvas SVG ya no se autoajustan los items existentes, evitando mover muros y luces mientras se corrige la grid sobre la imagen.
- Ajustada la calibración de mapas con fondo para que columnas, filas y tamaño de celda salten siempre al preset exacto más cercano que cubre toda la imagen con casillas cuadradas completas, evitando que la grid se desprenda del fondo.
- Añadida una barra de densidad para mapas con fondo en el canvas SVG: recorre los presets exactos compatibles del fondo y facilita aumentar o reducir la cantidad de casillas sin pelearse con columnas, filas o escala.
- Compactada la barra de `Velocidad` del inspector: conserva la lectura por casillas, pero limita la vista a 10 segmentos y resume el resto en un acumulado `+N` para que valores altos no se salgan del panel.
- Añadido un estado de carga visual para imágenes de equipamiento en el canvas SVG: mientras llegan desde Firebase, las cards del inspector muestran un loader elegante en lugar de dejar ver texto o saltos feos del navegador.
- Añadido el rasgo `Sangrado` al flujo real del canvas SVG y al panel de modificadores: cuando un ataque o contraataque hace perder vida, aplica el estado `Sangrado` y reutiliza la animación final de estados con el color propio del efecto.
- Ajustada la secuencia de estados finales en `FloatingCombatEffects`: si una misma resolución aplica `Derribado`/`Conmocionado` y otro estado como `Sangrado`, ahora se ordenan y se muestran separados por `1.5s` en vez de solaparse.
- `Sangrado` ya no se queda solo como estado pasivo en combate: al gastar velocidad real en final de turno, reacciones o movimiento directo del máster, descuenta automáticamente la misma cantidad de bloques de `Vida` y lanza la animación flotante correspondiente.
- Corregido el render visual del drenaje por `Sangrado`: `FloatingCombatEffects` ya no exige `finalDamage > 0` para pintar pérdidas de bloques, por lo que el gasto de velocidad sangrante muestra su `-X Vida` correctamente.
- En reacciones tipo `Parar`, el drenaje por `Sangrado` se incrusta ahora dentro de la secuencia principal del resultado: sale después del daño/resiste/contraataque y antes de los estados, manteniendo visible el `-X Vida`.
- Corregido el etiquetado del tramo integrado de `Sangrado` en paradas: el helper de flyoffs ya usa los bloques propios de ese tramo y deja de pintarlo como `Postura` cuando en realidad era `Vida`.
- Ajustado `FloatingCombatEffects` para que cualquier intro de reacción del objetivo (`Resiste`, `Bloqueo Perfecto`, `Parada sin contraataque`, `Evasión Perfecta/Parcial`) se muestre primero y el daño/bloques espere siempre `1.5s`; además, el drenaje integrado por `Sangrado` en reacciones usa ahora el mismo look de daño con etiqueta `Sangrado`, y se amplió el margen de vida del efecto para que las secuencias largas no corten la última animación.
- Corregido un bug visual del contraataque: los bloques perdidos y estados del atacante ya no se reutilizan por error para pintar también daño sobre el defensor cuando una parada devuelve golpe.
- El HUD principal del combate del canvas SVG cambia `Esquivar` por `Controlar`, y la nueva acción básica `Controlar Sangrado` añade mitigación `1:1`: cada punto invertido ahí reduce en `1` la vida que el estado `Sangrado` drena automáticamente al cerrar el turno.
- Restaurada la visibilidad compartida del drenaje por `Sangrado` que viaja por `combat_log`: todos los clientes activos del canvas vuelven a ver ese popup sobre la ficha afectada.
- Corregido el arranque del drag en combate para jugadores: si la ficha ya tenía posición pendiente, el nuevo arrastre usa esa posición visual como baseline real y la línea/ghost del movimiento durante el drag deja de tomar referencias desincronizadas.
- Ajustado el remanente del drag en combate para jugadores: se separa la base real del arrastre de su ancla visual, de modo que el token sigue arrastrando desde la posicion pendiente actual pero el ghost/linea permanecen fijos en la casilla inicial del turno.
- Corregida la interrupcion del movimiento previsto por el master en vista jugador: al romperse el turno pendiente, el snapshot remoto ya no conserva la posicion local en ese mismo ciclo y la ficha se recoloca inmediatamente donde la movio el master.
- El ghost del drag en combate deja de montar un `<img>` nuevo al aparecer y pasa a reutilizar la imagen del token como `background-image`, reduciendo el retardo visual al empezar el arrastre.
- Corregido un bug intermitente al arrastrar una ficha de vuelta a su casilla inicial en combate: el cierre del drag usa ya la posicion real de soltado, evitando que se recupere la posicion pendiente anterior y que la linea del remanente salga disparada hacia una referencia desfasada.
- Blindado `pendingTurnState` en el canvas SVG: si llega con `x/y/startX/startY` no numericos, se limpia y deja de usarse en el render, el merge remoto y la proyeccion local del token para evitar lineas del remanente apuntando a la esquina superior izquierda.
- El drenaje de vida por `Sangrado` al gastar velocidad en combate deja de usar una cola puramente local y pasa a publicarse en `combat_effects`, para que todos los clientes activos del canvas SVG vean la misma animacion del tick automatico.
- Añadida la habilidad base `Barrido` al HUD de `Clase` del canvas SVG: filtra armas cuerpo a cuerpo de coste `2+`, cobra el arma `+1🟡` y abre una plantilla de 3 casillas laterales alrededor del token para elegir el frente del golpe.
- `Barrido` ya resuelve con una sola tirada de ataque compartida entre hasta 3 objetivos del frente elegido, dispara un `combat_event` por objetivo usando el mismo total y anula los rasgos especiales del arma durante esa resolución.
- Los `combat_log` y `CombatReactionModal` del canvas SVG ya distinguen visualmente los ataques que vienen de `Barrido`, indicando la habilidad y el arma origen sin mezclarlos con un ataque básico normal.
- La pestaña `Clase` del HUD de combate del canvas SVG reserva ahora 3 huecos fijos de habilidad: `Barrido` queda centrado y los laterales se muestran como placeholders desactivados para conservar una composición estable.
- La plantilla de `Barrido` consume ahora los eventos `mouse/pointer/touch` dentro del frente elegido y en la `X`, evitando que el clic se filtre al token de debajo o cancele la habilidad al pulsar sobre su propia área.
- El selector de `Barrido` reemplaza el popup textual de cancelación por una `X` flotante con el mismo lenguaje visual que los controles de rotar/eliminar token.
- La `X` de cancelación de `Barrido` se centra sobre el token atacante y, junto con la plantilla de área, baja a la misma capa visual del contenido del canvas para integrarse con luces, niebla y controles flotantes existentes.
- `CombatHUD` deja de renderizar texto/alt feo mientras cargan miniaturas remotas de arma: `ItemImage` espera a `onLoad`, muestra un spinner dorado durante la carga y solo revela la imagen cuando está lista.
- `Barrido` deja de usar un resolvedor parcial de imagen y pasa a reutilizar exactamente el mismo que el selector de ataque normal, manteniendo tanto las artes locales del proyecto como el loader de carga en ambos flujos.
- Corregido `Controlar Sangrado` al cerrar turno: el coste de la propia acción deja de contar como velocidad que drena vida y cada uso sigue mitigando además `1` tick extra del resto de velocidad gastada en ese turno.
- `rollAttack` deja de convertir armas con daño base `0` o `1d0` en un `1d20` por defecto: ahora esas armas tiran solo los dados extra o de atributo que procedan, manteniendo el fallback `1d20` únicamente cuando el arma no define daño en absoluto.
- Añadido `Sin guardia` como rasgo negativo del combate SVG: ya se puede aplicar desde modificadores, se normaliza en logs/resultados y cualquier arma que lo tenga queda bloqueada para `Parar`, con aviso visual en el modal de reacción.
- La grid del canvas SVG adopta una metrica base estable de `12x8` con casilla objetivo `256x256`: los escenarios nuevos nacen ya en finito, los mapas con fondo se recalibran al preset cuadrado mas cercano a ese objetivo y los ajustes manuales de columnas/filas conservan mucho mejor la sensacion visual entre mapas.
- Los campos numericos de la configuracion de grid pasan a editarse con borrador de texto: ya no convierten el valor en cada pulsacion y solo aplican el cambio al confirmar con `blur` o `Enter`, haciendo mucho mas comodo ajustar columnas, filas y escala a mano.
- El canvas SVG introduce alianzas tacticas por `controlledBy` compartido con excepciones por `teamId`: si un token tiene `teamId`, ese valor manda sobre `controlledBy` y el campo queda visible solo para el master en el inspector.
- Los tokens nuevos del combate SVG pasan a crearse con tamano compacto de `0.5x0.5` casillas; solo esas fichas compactas pueden compartir casilla y generar `Duelo` o `Formacion`, mientras que una ficha de `1x1` bloquea por completo la casilla.
- El drag de combate del canvas SVG ya valida ocupacion maxima por casilla en tiempo real y al soltar, evitando meter mas de 2 ocupantes en una misma celda o entrar en una casilla ocupada por una ficha grande.
- El render de combate SVG separa visualmente los 2 ocupantes de una misma casilla para que no se solapen, y el `CombatReactionModal` bloquea `Evadir` cuando el defensor esta en `Duelo`, mostrando un aviso especifico.
- El reparto visual de `Duelo` y `Formacion` dentro de una misma casilla se invierte para que la posicion base visible quede a la derecha en vez de a la izquierda.
- El HUD de combate SVG ajusta sus alcances tacticos a la nueva lectura: `Toque` solo misma casilla, `Cercano` misma o adyacente, `Intermedio` hasta 2 casillas, `Lejano` hasta 3 y `Extremo` sin limite practico.
- La validacion de alcance en el canvas SVG permite ahora usar `Toque` contra cualquier ficha grande que no quepa en `Duelo` desde una casilla adyacente, y esa misma excepcion se aplica tambien a los contraataques de `Parar`.
- El `snap` del canvas SVG deja de centrar automaticamente cualquier item pequeno: solo las fichas de combate compactas se recolocan al centro de la casilla, mientras muros, luces y elementos especiales recuperan su alineacion previa sobre la rejilla.
- Las fichas pequenas del canvas SVG, definidas como menores de `0.5x0.5` casillas, ya no quedan bloqueadas por la regla general de `Duelo`: pueden seguir usando `Evadir`, mientras las fichas normales en duelo siguen limitadas a `Parar` o `Recibir`.
- El `reaction` del canvas SVG ya muestra tambien el banner de `Duelo` para fichas pequenas, aclarando que la excepcion de tamano les permite `Evadir`.
- El render tactico del canvas SVG deja de centrar fichas grandes multicasilla como si fueran compactas: un `2x2` o `3x3` se ancla ahora correctamente a su esquina de celda y ocupa visualmente todo su bloque de casillas.
- La ocupacion tactica del canvas SVG pasa a evaluar todas las casillas cubiertas por un token, no solo su celda principal, bloqueando correctamente cualquier intento de entrar en cualquiera de las celdas que ocupe una ficha grande.
- El modal de reaccion del canvas SVG pasa a trabajar con presupuesto de reaccion igual al coste real del ataque recibido: `Evadir` ya no puede seleccionar mas dados de los permitidos y `Parar` puede encadenar varias armas/usos mientras no se pase del mismo limite.
- Las paradas acumuladas del canvas SVG se muestran y resuelven por pasos, y el contraataque global ya no mezcla rasgos de forma indiscriminada: cada arma mantiene sus rasgos de tirada propios, mientras que solo los rasgos globales compatibles de las armas que alcanzan al atacante suben al computo final.
- Las armas que superan la reaccion disponible ya no muestran un aviso separado al intentar anadirse: ahora quedan bloqueadas en el propio selector de armas con el mismo patron visual que `Sin guardia` y con un mensaje rojo explicando el motivo.
- La antigua condicion fija de `V.Diff <= 1` queda sustituida por una ventana de reaccion dinamica: `reactionBudget = velocidad final del atacante - velocidad actual del defensor`, y si ese valor es `0` o menor solo queda `Recibir golpe`.
- Los ataques normales repetidos del mismo atacante contra el mismo objetivo ya se fusionan en un unico `combat_event`, evitando que el defensor vea varias ventanas de reaccion para una misma ventana ofensiva; el modal marca esos casos como ataques acumulados.
- Las ventanas simultaneas de distintos atacantes ya comparten una lectura efectiva de velocidad del defensor: si una reaccion pendiente/resuelta ya gasto velocidad, las demas ventanas la descuentan aunque el resultado aun no se haya cerrado, y los indicadores superiores permiten saltar entre ataques pendientes.
- La regla de bloqueo de evasion por `Duelo` deja de mirar solo si el defensor esta en una casilla de duelo y ahora compara contra el atacante de la ventana activa: un ataque externo a ese duelo no hereda el bloqueo de evasion.
- El indicador superior de ventanas multiples ya pinta la ventana activa como resuelta con tick verde cuando el evento pasa a `resuelto`, aunque aun no se haya pulsado `Continuar`.
- El modal de reaccion compacta el aviso de `Duelo`, el presupuesto de reaccion y las paradas anadidas para que encajen mejor con la estetica del reaction y ocupen menos altura en movil.
- Los avisos de `Armadura activa` y de estados defensivos como `Derribado` o `Conmocionado` se alinean ahora con el mismo estilo compacto y neutro del aviso de `Duelo`.
- El drag en modo combate del canvas SVG ya comunica los destinos tacticos bloqueados: pinta la casilla en rojo con una `X`, cambia la linea del movimiento a rojo y muestra un motivo compacto cuando no cabe por ocupacion, duelo o ficha grande.
- Ajustado el feedback bloqueado del drag: la silueta roja se centra sobre la casilla invalida y la ficha arrastrada vuelve a ocultarse durante el drag rechazado, aunque se conserva internamente la posicion invalida para poder volver animada al origen al soltar.
- Ajustado de nuevo el feedback bloqueado del drag: al pasar de una casilla valida a una bloqueada, ya no queda pillada la previsualizacion valida anterior y el render de `Duelo`/`Formacion` ignora la posicion invalida temporal para que los ocupantes no se superpongan; si se suelta en la casilla ocupada, el token vuelve con el mismo flujo visual que el choque con muros y se restaura el coste pendiente del movimiento rechazado.
- Subido el apilado visual del aviso de destino bloqueado para que en vista master tambien quede por encima de tokens grandes y no se oculte bajo la ficha.
- Subido tambien el SVG del feedback de destino bloqueado para que la `X` y el contorno rojo de la casilla ocupada no queden tapados por fichas grandes en vista master.
- Corregido el parpadeo del nombre/coste del HUD durante el drag: el estado pendiente provisional ahora conserva `x/y`, no se crea para coste 0 y se ignora mientras el destino tactico esta bloqueado.
- La plantilla de area de `Barrido` se alinea con esa estetica: celdas rojas con borde discontinuo, `X` interior y brillo suave al hacer hover.
- No se ha lanzado `npm test -- --watchAll=false` por peticion explicita del usuario.
- Sustituidas las pilas automáticas exclusivas de atributos por agrupaciones manuales persistentes: aceptan cualquier carta, se crean con nombre propio y una carta solo puede pertenecer a una agrupación a la vez.
- Las agrupaciones muestran la carta frontal completa y dejan asomar detrás hasta dos cartas reales del grupo, sin capas ficticias cuando solo contienen un ejemplar.
- Añadidos los flujos para arrastrar cartas dentro, abrir la agrupación, sacar cartas individualmente, eliminar la carpeta sin borrar sus cartas y alternar entre las vistas `Agrupadas` y `Todas`.
- Conservado `Agrupar atributos` como atajo opcional para crear o completar carpetas de `Cuerpo`, `Mente` y `Hambre`, sin desplazar cartas que el usuario ya haya organizado manualmente.
- Verificado el flujo real en navegador con creación, drag, apertura, extracción y eliminación, incluida la composición responsive a 390 px; las agrupaciones temporales se eliminaron al terminar.
- Refinado el diseño de las agrupaciones: las cartas posteriores forman una corona escalonada más visible, ligeramente reducida y con rotación contenida para no solaparse con las agrupaciones vecinas.
- Eliminados los colores propios y el campo `accent` de las agrupaciones; tanto la pila como la cabecera abierta usan ahora un tratamiento neutro coherente.
- Añadida reordenación persistente entre agrupaciones mediante un asa dedicada, evitando confundir ese gesto con arrastrar una carta dentro de la carpeta.
- Retirado el icono anatómico del selector `Cuerpo / Mente / Hambre`, que conserva únicamente el texto y el indicador de cambio.
- Comprobado el nuevo aspecto en navegador con tres columnas y a 1024 px con dos columnas, sin solapamientos; el intercambio Cuerpo/Mente funcionó y se restauró el orden original al terminar la prueba.
- Sustituida el asa dedicada de ordenación por arrastre directo de toda la agrupación: un umbral de 6 px separa el clic que abre del gesto que intercambia posiciones, sin cambiar la semántica de soltar una carta dentro.
- Añadido feedback completo al arrastrar agrupaciones: una copia flotante de toda la pila acompaña al cursor, el origen se atenúa y el destino muestra `Intercambiar posición`.
- Las agrupaciones usan animación de layout con muelle al cambiar de hueco, manteniendo sus nodos e imágenes montados durante el intercambio.
- Protegida la actualización optimista de `cardGroups` frente al snapshot remoto anterior: la interfaz conserva el orden recién soltado hasta recibir la misma versión confirmada, evitando el parpadeo de ida/vuelta y la aparente recarga de imágenes.
- Unificado el feedback de arrastre de cartas con el de agrupaciones: la carta flotante pasa a ser semitransparente, identifica si va a intercambiarse o entrar en una carpeta y el destino de carta muestra una capa explícita de `Intercambiar posición`.
- Las cartas normales usan ahora animación de layout con muelle y protegen su orden optimista frente al snapshot remoto anterior, evitando el rebote visual tras intercambiarlas.
- Rediseñado el filtro de tipos como un índice de baraja de placas oscuras con esquinas recortadas, tipografía Cinzel, latón y marcas cromáticas mínimas; se eliminan las píldoras multicolor genéricas conservando iconos, contadores, estados vacíos y filtrado.
- La primera captura del índice detectó nombres truncados en la fila de nueve; cada placa pasó a una composición de dos niveles con símbolo/contador arriba y nombre completo debajo.
- Playtest real completado en `Iné`: se capturó el drag de carta sobre carta y sobre `Cuerpo`, con el fantasma al 78 %, el destino inferior legible y el rótulo flotante indicando el nombre exacto. El orden original y la pertenencia de la carta se restauraron al terminar; no hubo errores de consola.
- El orden restaurado se mantuvo idéntico al soltar y tras 40, 100, 250 y 600 ms, confirmando que el snapshot remoto anterior ya no provoca rebote visual.
- Validación final del arrastre e índice: 45 suites y 151 tests pasan (1 omitido), `npm run build` compila, `git diff --check` no detecta errores y el navegador no registró errores durante los flujos probados.
- Retirados los marcos exteriores que aparecían al señalar un destino durante el drag, tanto el halo de cartas normales como el contorno y ring de agrupaciones; se mantienen las capas internas con `Intercambiar posición` y `Soltar dentro`.
- Reforzado el color del índice de tipos mediante degradados suaves que tiñen toda cada placa según su categoría, con una iluminación adicional al pasar el cursor y una versión mucho más tenue para filtros vacíos.
- Validación visual en `Iné`: las capturas intermedias de carta sobre carta y agrupación sobre agrupación conservan los rótulos internos sin mostrar ningún marco exterior; los degradados permiten distinguir mejor General, Acción y Atributo. Se restauraron los órdenes originales y el navegador no registró errores.
- Validación final del ajuste: 45 suites y 151 tests pasan (1 omitido), el build de producción compila y `git diff --check` no detecta errores.
- Sustituido el degradado CSS de los filtros por una superficie SVG real por categoría: tinte plano, grano fractal, trama diagonal y remates vectoriales inspirados en el marco de una carta.
- Recompuesta la vista de agrupación como una única pila animada: frontal y cartas posteriores se elevan juntas, y al recibir una carta o intercambiar posición todas las cartas visibles se oscurecen y desaturan con la misma intensidad.
- Validado en navegador el flujo real de `impulsiva(1)` hacia `Cuerpo`: la copia flotante deja leer el aviso, la agrupación acepta la carta como conjunto y pasa de 7 a 8 elementos; después se extrajo la carta y se confirmó la restauración a 7. La consola permaneció sin errores.
- Compactada la cabecera responsive del detalle de baraja: en móvil, volver, título y propietario forman una sola ficha horizontal; el borde exterior redundante desaparece y el índice conserva su propio cierre visual.
- Reorganizada la franja de colección como una única barra: contador a la izquierda y `Agrupadas / Todas` más acciones cuadradas a la derecha, recuperando las etiquetas completas desde `sm`.
- Validado a 390 y 320 px sin desbordamiento horizontal: cabecera y controles permanecen en una fila, la primera agrupación aparece antes y el formulario de nueva agrupación sigue siendo usable. A 1280 px el título y el índice vuelven a enfrentarse; cero errores de navegador y build correcto.
- Eliminado el salto visual al desplegar `Nueva agrupación`: el hueco permanece montado y anima su pista de `0fr` a `1fr`, mientras el formulario acompaña con un desplazamiento corto; la cuadrícula avanza de forma continua y el foco se asigna en el siguiente frame.
- Añadida inspección ampliada a todas las cartas de la colección mediante un botón de lupa aislado del drag. El visor ofrece ajuste completo, zoom de lectura con scroll, cierre por botón/fondo/Escape y bloqueo del scroll de fondo.
- Validado el desplazamiento del primer grupo en navegador: 374.8 → 405.3 → 450.7 → 459.4 px sin retrocesos durante la apertura. El visor se probó a 390 y 1280 px, incluido zoom, scroll y cierre, sin iniciar arrastres ni alterar cartas.
- Sustituido el visor enmarcado de cartas por una inspección limpia: solo aparece la carta suelta con sombra sobre un fondo difuminado, sin cabecera, pie, botones ni contenedor de aplicación.
- La rueda del ratón ajusta la carta de forma progresiva entre el 72 % y el 235 %; en móvil, una pulsación de 480 ms sobre la carta abre una vista temporal que se cierra al soltar, mientras desplazar más de 12 px cancela la inspección y conserva el arrastre.
- El antiguo botón circular de lupa se convierte en una placa recortada con icono de ojo enfocado y la etiqueta `Inspeccionar` al señalarla, separando con claridad la acción de lectura del zoom interno del visor.
- Corregido el bajo contraste de `Inspeccionar` sobre cuerpos de carta claros: la placa usa ahora petróleo opaco `#07141b`, texto latón claro `#f5d98d`, borde dorado y una silueta negra exterior que la separa también de imágenes oscuras.
- La combinación alcanza contraste 13.51:1 para icono/texto y 9.01:1 para el borde; el estado hover conserva 13.54:1. El cliente visual continúa bloqueado por la dependencia `playwright` ausente.
- Añadido un estado móvil explícito para `Inspeccionar`: placa táctil permanente de 40x40 px, ojo de 19 px con trazo reforzado, subrayado dorado y feedback al pulsar; la palabra queda fuera del DOM visual móvil y el despliegue solo se activa cuando `pointerType` es realmente `mouse`, evitando el hover pegado en pantallas táctiles grandes.
- Validación final del control táctil: 45 suites y 151 tests pasan (1 omitido), y el build de producción compila correctamente.
- Unificada la botonera interna de las cartas con el lenguaje de `Inspeccionar`: tipo, visibilidad y eliminar abandonan los círculos translúcidos por placas recortadas, opacas y con doble contorno; los iconos móviles pasan a 18 px dentro de objetivos táctiles de 40 px.
- El tipo revela su categoría y eliminar su intención solo con `pointerType: mouse`; en táctil permanecen compactos y ofrecen feedback `active`. Visibilidad conserva forma compacta y diferencia claramente publicada/oculta mediante verde o pizarra.
- Rediseñados `Cuerpo / Mente / Hambre` y `Sacar de…` como fichas de archivo de ancho completo, con etiqueta contextual, acento lateral, alto táctil de 40 px y animaciones discretas de refresco/salida.
- Validación final de la botonera unificada: 45 suites y 151 tests pasan (1 omitido), el build de producción compila y `git diff --check` no detecta errores.
- Simplificados de nuevo los controles superiores según feedback: solo `Inspeccionar` conserva despliegue; tipo y eliminar vuelven a ser iconos fijos y sus recortes se espejan para seguir los chaflanes superiores del marco real de la carta.
- Retirada la raya cromática vertical del selector de tipo. El botón mantiene el color de categoría únicamente en borde, icono y el pequeño indicador móvil.
- Compactados los controles de agrupación: atributo y `Sacar de…` pasan de dos fichas verticales de 40 px y ancho completo a una sola fila flexible de botones de 28 px, sin las líneas laterales ni los subtítulos `Atributo / Agrupación`.
- Validación final de la simplificación: 45 suites y 151 tests pasan (1 omitido), el build de producción compila y `git diff --check` no detecta errores.
- Corregida la geometría de los controles superiores de carta: tipo recorta solo la esquina inferior derecha y eliminar solo la inferior izquierda, manteniendo rectas las otras tres esquinas.
- Eliminados los segundos marcos interiores de los controles compactos de atributo y salida de agrupación, responsables de las líneas claras que cruzaban visualmente los botones.
- Validación de este ajuste: las 45 suites pasan (151 tests, 1 omitido), el build de producción compila correctamente y el cliente visual del skill continúa bloqueado únicamente por la ausencia de `playwright` en su propio entorno.
- Ajustados los controles a la geometría real de cada frontal: el selector de tipo se desplaza 4 px a la izquierda en cartas normales, mientras las cartas de atributo reciben insets específicos para alinear tipo, eliminar e inspeccionar con su marco interior.
- Dentro de una agrupación, las cartas de atributo ocultan el selector `Cuerpo / Mente / Hambre` y centran `Sacar de…`; la reclasificación continúa disponible para atributos sin agrupar.
- Validación del ajuste de controles: 45 suites y 151 tests pasan (1 omitido), el build de producción compila y `git diff --check` queda limpio. El cliente Playwright del skill sigue sin su dependencia y el navegador integrado alcanzó la pantalla de acceso, pero no se introdujeron ni buscaron credenciales de máster.
- Recalibrados los controles contra las líneas doradas medidas en las capturas: el tipo de atributo entra 6 px y baja 1 px, eliminar conserva su alineación correcta, inspeccionar sube 5 px y el selector de tipo de las cartas normales vuelve 4 px a la derecha.
- Validación de la alineación medida: las clases arbitrarias de 7/9 px compilan en producción, pasan las 45 suites (151 tests, 1 omitido) y `git diff --check` no detecta errores.
- Afinado el selector de tipo de cartas convencionales al punto medio solicitado: pasa de 10 px a 8 px de inset izquierdo, un desplazamiento sutil de 2 px sin modificar ningún control de atributo.
- Validación del ajuste intermedio: build de producción correcto, 45 suites y 151 tests pasan (1 omitido), y `git diff --check` queda limpio; el cliente visual sigue bloqueado por su dependencia `playwright` ausente.
- Subido 2 px el selector de tipo de las cartas convencionales, pasando su inset superior de 10 px a 8 px; la posición horizontal intermedia y todos los offsets de atributo permanecen intactos.
- Corregido el último ajuste a petición del usuario: el selector convencional baja 1 px y queda definitivamente en 9 px de inset superior, conservando los 8 px horizontales.
- Validación del ajuste final de 1 px: build correcto, 45 suites y 151 tests pasan (1 omitido); el cliente visual continúa bloqueado por la dependencia `playwright` ausente.
- Desplazado el selector de tipo de las cartas convencionales 1 px hacia abajo y 1 px hacia la derecha: queda en 9 px de inset horizontal y 10 px vertical, sin alterar los offsets de atributo.
- Validación del desplazamiento 1+1 px: build de producción correcto y 45 suites con 151 tests superados (1 omitido). La inspección automatizada sigue bloqueada porque el cliente oficial no encuentra su dependencia `playwright`.
- Ajustados únicamente los controles de las cartas de atributo 1 px hacia la izquierda: tipo pasa a 6 px desde el borde izquierdo; eliminar e inspeccionar pasan a 5 px desde el borde derecho. Las cartas convencionales no cambian.
- Validación de los tres offsets de atributo: build de producción correcto y 45 suites con 151 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Reajustados solo los controles de atributo: tipo y eliminar bajan 1 px y se desplazan 1 px a la izquierda; inspeccionar se desplaza 1 px a la izquierda sin variar su altura. Los controles convencionales permanecen intactos.
- Validación del reajuste selectivo: build correcto y 45 suites con 151 tests superados (1 omitido). El cliente visual oficial continúa sin arrancar por la dependencia `playwright` ausente.
- Añadidos recortes superiores solo a los controles de atributo: superior izquierda en el selector y superior derecha en eliminar, conservando sus cortes inferiores opuestos y adaptando también los filetes interiores. Las cartas normales no cambian.
- Validación de los nuevos chaflanes: build correcto y 45 suites con 151 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Movidos únicamente tipo y eliminar de las cartas de atributo 1 px hacia arriba y 1 px hacia la izquierda, preservando los chaflanes y dejando inspeccionar y las cartas normales sin cambios.
- Validación del último desplazamiento: build correcto y 45 suites con 151 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Movido únicamente el botón eliminar de las cartas de atributo 1 px a la derecha, pasando su inset derecho de 7 a 6 px; altura, chaflanes y demás controles no cambian.
- Validación del ajuste derecho de eliminar: build correcto y 45 suites con 151 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Afinado únicamente eliminar en atributos 0,5 px hacia abajo y 0,5 px hacia la izquierda; queda a 6,5 px del borde derecho y 8,5 px desde arriba, sin variar forma ni otros controles.
- Validación del ajuste fraccionario: build correcto y 45 suites con 151 tests superados (1 omitido); Tailwind genera los offsets de medio píxel. El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Bajado únicamente eliminar en atributos otros 0,5 px: conserva 6,5 px desde la derecha y queda a 9 px desde arriba; forma y demás controles permanecen intactos.
- Validación del descenso adicional: build correcto y 45 suites con 151 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Eliminado el rótulo `Moviendo …` del fantasma de arrastre de cartas individuales. La copia semitransparente permanece limpia durante el movimiento libre y los avisos solo aparecen al señalar una carta para intercambio o una agrupación como destino; el feedback de arrastre de carpetas no cambia.
- Validación de la limpieza del arrastre individual: build correcto y 45 suites con 151 tests superados (1 omitido); `Moviendo …` solo permanece en el feedback propio de agrupaciones. El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Eliminados también los rótulos `Soltar …` del fantasma de arrastre de cartas individuales. La copia flotante no muestra ningún texto en ningún estado; el destino sigue comunicando por sí mismo el intercambio o la entrada en una agrupación y el feedback de carpetas permanece intacto.
- Validación del fantasma individual sin rótulos: build correcto y 45 suites con 151 tests superados (1 omitido); el preview de carta contiene únicamente la carta inclinada. El cliente visual oficial continúa bloqueado por la dependencia `playwright` ausente.
- Rediseñado `Sacar de agrupación` como pie de carta inspirado en las carpetas: nombre y estado `Carta agrupada` a la izquierda, más una acción circular con icono `FolderOutput` a la derecha. Se elimina la placa rectangular centrada sin cambiar la función ni la accesibilidad.
- Corregido el primer concepto del pie por redundante: ahora toda la franja es el botón y comunica directamente `Sacar carta / de <agrupación>`, conservando el icono circular a la derecha y eliminando el estado sin utilidad `Carta agrupada`.
- Validación del pie de salida revisado: build correcto y 45 suites con 151 tests superados (1 omitido). La comprobación visual automatizada quedó limitada por el acceso de máster y el cliente oficial continúa bloqueado por la dependencia `playwright` ausente.
- Rediseñado el bloque `Cartas disponibles` como archivo coherente con la colección: panel y entradas con chaflanes, textura SVG, jerarquía Cinzel, miniaturas enmarcadas y acento cromático según el tipo de carta. El buscador muestra recuento, estado vacío útil y permite limpiar con botón o Escape.
- Extraída la búsqueda a `cardTemplateSearch`: ignora tildes, mayúsculas, signos y espacios repetidos; acepta palabras en cualquier orden y busca sobre nombre, tipo y colección. Añadidas 5 pruebas unitarias específicas, todas correctas.
- Validación final del archivo lateral: build correcto y 46 suites con 156 tests superados (1 omitido). La aplicación carga sin errores de compilación; la inspección de la vista concreta quedó detenida en el acceso de máster, sin introducir credenciales. El cliente visual oficial continúa bloqueado por su dependencia `playwright` ausente.
- Sustituida la barra nativa blanca del archivo `Cartas disponibles` por `archive-scrollbar`: carril carbón con filete lateral, pulgar estrecho de latón envejecido, hover más luminoso, sin flechas nativas y con reglas equivalentes para Firefox.
- Validación de la barra temática: build correcto y 46 suites con 156 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por su dependencia `playwright` ausente.
- Corregido el flickering al filtrar cartas: `DeckCardItem` usa una dependencia de layout basada solo en el orden y la pertenencia a agrupaciones, por lo que cambiar de filtro compacta directamente la cuadrícula sin lanzar desplazamientos de muelle. La transición CSS raíz deja de incluir `all` para no competir con el `transform` calculado por Framer Motion; conserva únicamente opacidad y escala para el feedback de arrastre.
- Validación del filtrado estable: build correcto y 46 suites con 156 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por su dependencia `playwright` ausente; la ruta concreta permanece detrás del acceso de máster.
- Implementada una entrada cohesionada a las colecciones: hover, foco y primer toque precalientan y decodifican las imágenes críticas de la baraja, vistas de agrupación y primeras cartas del archivo lateral. Al abrir se inicializan cartas y grupos en el mismo batch que `activeDeck`, eliminando el primer render vacío; el resto de imágenes continúa en segundo plano y existe un timeout de 1,4 s para recursos lentos o rotos.
- Validación de la apertura cohesionada: build correcto y 46 suites con 156 tests superados (1 omitido). El cliente visual oficial continúa bloqueado por su dependencia `playwright` ausente y la colección real permanece tras el acceso de máster.
- Petición actual: permitir reordenar libremente las cartas de la mano en PC y móvil, con previsualización continua, sin tearing y sin romper el gesto existente de jugar una carta hacia el tablero.
- Diseño acordado: el arrastre horizontal dentro de la mano calcula un índice de inserción y anima el abanico localmente; soltar dentro persiste `handOrder`, mientras que soltar fuera conserva la salida a mesa. El orden se limita a la mano/seat activos y debe mantenerse estable frente a snapshots remotos.
- Implementado el primer bloque: `cardBoard` incorpora reordenación pura por índice y persistencia limitada a los IDs visibles de la mano; el HUD muestra una ranura de inserción que se desplaza con muelles mientras la carta original queda sustituida por el hueco.
- El fantasma de arrastre se mueve de forma imperativa con `requestAnimationFrame`, evitando rerenderizar el `CanvasSection` completo por cada píxel. La geometría de inserción se captura al iniciar el gesto para que las propias animaciones no cambien los umbrales ni provoquen oscilación/tearing.
- Ajuste visual solicitado: retirados los rótulos `Colocar aquí`, `Ordenar mano` y `Jugar carta`, junto con halos y cambios cromáticos del fantasma. La posición de destino se comunica únicamente mediante el hueco plano que deja la carta.
- Durante cualquier arrastre de mano, todas las cartas del abanico desactivan `pointer-events`, elevación, brillo y sombra de hover; cruzar el puntero sobre ellas ya no puede disparar animaciones competidoras ni flicker.
- Validación final del orden de mano: en escritorio se verificaron desplazamiento de principio a fin, asentamiento sin rebote, cancelación con Escape y restauración del orden original; en viewport táctil real de 390 × 844 se comprobó la inserción entre cartas solapadas, cero estados `hover`, fantasma sin texto, ausencia de errores de consola y persistencia estable. La suite completa supera 47 suites y 169 tests (1 omitido), y el build de producción compila correctamente.
- Petición actual: eliminar la breve pausa visual al arrastrar una carta desde la mesa hasta la mano.
- Diagnóstico reproducido en `mansion 2`: la carta podía conservar temporalmente su versión de mesa porque el listener remoto aún veía `draggedTokenIdRef` activo durante el mismo gesto y priorizaba la posición arrastrada frente al cambio optimista de `zone`. El doble cierre del evento (`onMouseLeave`/`mouseup` global) también podía preparar dos persistencias iguales.
- Implementado el corte síncrono de las referencias de arrastre antes de convertir la carta, un guard por interacción contra cierres duplicados y la actualización inmediata de `activeScenarioRef`. La transformación mesa → mano se extrajo a `moveBoardCardPileToHand`, que mueve también la pila, limpia el contenedor y devuelve todos los IDs realmente modificados.
- Primera validación de escritorio: al cruzar la mano, el nodo de mesa desaparece y el de mano nace en la misma transición; durante el segundo posterior no reaparece ninguna copia de mesa, no hay errores de consola y el orden original se restauró al terminar. El motor de cartas supera sus 14 tests específicos.
- Corregida también la ruta táctil: los eventos que nacen sobre una carta ya no alcanzan el manejador de paneo del fondo; `touch-action: none` evita el gesto nativo y un bloqueo de 500 ms descarta el ratón emulado sin llamar a `preventDefault` desde listeners pasivos.
- Validación táctil final a 390 × 844: en el mismo retorno de `touchend` la carta ya no existe en mesa y sí en la mano; permanece estable durante el segundo posterior, la consola queda sin errores y la mano real se restauró al orden exacto previo a las pruebas.
- Validación final de la recogida inmediata: 47 suites y 170 tests superados (1 omitido), build de producción correcto, cliente visual oficial ejecutado y capturas reales de escritorio/móvil inspeccionadas. No quedan cartas ni órdenes de prueba persistidos.
- Revisión adicional solicitada por parpadeo intermitente con ratón: la traza por fotograma confirmó que la transferencia puede cerrarse al cruzar el borde de la mano, antes del `mouseup`; la carta recién insertada quedaba bajo el cursor todavía pulsado y activaba el `hover` normal del abanico, generando un fogonazo visual aunque `zone` ya fuese correcto.
- Añadida una guarda visual de entrega: mientras el ratón sigue pulsado y hasta que vuelve a moverse tras soltar, toda la mano mantiene su estado neutral sin elevación, brillo ni `pointer-events`. La referencia de transferencia también impide renderizar de nuevo la copia de mesa ante cualquier snapshot intermedio; se libera al iniciar una nueva interacción con esa carta.
- Validación ratón/móvil del guard: la secuencia observada es únicamente `mesa → mano`, con cero cartas en `hover` durante la entrega y sin reaparición durante el segundo posterior. En táctil, el cambio sigue siendo inmediato en `touchend`, sin errores de consola. El orden real de la mano se restauró tras ambas pruebas.
- Validación final del parpadeo de entrega: 47 suites y 170 tests superados (1 omitido), build de producción correcto y capturas reales inspeccionadas mediante el cliente visual oficial.
- Petición actual: mejorar el realismo de la iluminación de tokens y focos del tablero sin degradar el rendimiento cuando existen muchas luces simultáneas.
- Diagnóstico de iluminación: el resplandor actual mantiene una intensidad casi plana hasta el borde, extiende el color al 150% del alcance y anima cada círculo mediante escala; además, todos los focos usan exactamente el mismo ciclo, por lo que las antorchas parecen pulsar sincronizadas.
- Implementado un perfil compartido para focos y tokens luminosos: núcleo estable, transición gradual a penumbra y borde tenue, resplandor coloreado reducido al 112% del alcance e intensidad normalizada. Cada gradiente visual se define una sola vez por luz y se reutiliza entre perspectivas.
- El parpadeo deja fija el área realmente revelada y anima únicamente la intensidad cromática con fases y duraciones deterministas distintas. Se eliminó el escalado SVG, se respeta `prefers-reduced-motion` y solo diez focos pueden animarse a la vez; las luces restantes siguen iluminando de forma estática.
- Primera validación en `mansion 2`: los tres focos reales comparten la nueva caída de cinco tramos, no existen definiciones visuales duplicadas ni círculos animados dentro de las máscaras de niebla/oscuridad, y la consola permanece sin errores.
- Validación final de iluminación: 48 suites y 174 tests superados (1 omitido), build de producción correcto y capturas del tablero real inspeccionadas. No se añadieron filtros de desenfoque ni capas extra por luz; el aumento del bundle queda limitado a 496 B gzip de JavaScript y 63 B de CSS respecto al build anterior.
- Petición actual: perfilar el último parpadeo de milisegundos al recoger una carta desde la mesa y mejorar la sensación de entrada en la mano.
- Diagnóstico en una partida real de `mansion 2`: mesa y mano ya cambiaban de zona en el mismo commit, pero la representación saltaba en un fotograma desde 184 × 258 px hasta su hueco de 122 × 176 px mientras el abanico recolocaba las cartas existentes. Además, el callback inicial de Framer podía resolverse después de localizar el destino y revelar prematuramente la carta real.
- Implementado un relevo visual por fases aisladas: una copia neutra parte de la geometría exacta de la carta de mesa, viaja durante 180 ms hasta el hueco final reduciendo tamaño y adoptando su inclinación, y se funde durante 80 ms con la carta real. Las fases `locating`, `moving` y `blending` montan nodos independientes, por lo que ningún callback atrasado puede adelantar la siguiente fase.
- Validación visual en escritorio: los fotogramas muestran continuidad desde mesa hasta el cuarto hueco de la mano, sin palabras, halos, duplicados ni reaparición en tablero; el orden original de cuatro cartas y la carta externa usada durante el perfilado quedaron restaurados al terminar, sin errores de consola.
- Validación final del relevo: 48 suites y 174 tests superados (1 omitido), build de producción correcto y cliente visual oficial ejecutado. El incremento queda limitado a 1,01 kB gzip de JavaScript y 21 B de CSS respecto al build anterior.
- Reversión solicitada: el relevo visual de 180/80 ms aumentaba el flickering percibido, así que se eliminó por completo junto con el ocultamiento temporal de la carta en el HUD. Se conserva el comportamiento anterior basado en transferencia optimista, bloqueo de snapshots intermedios y supresión de `hover`.
- Validación de la reversión: el bundle pierde exactamente los 1,01 kB gzip de JavaScript y 21 B de CSS introducidos por el relevo, las 48 suites siguen pasando con 174 tests correctos (1 omitido), el build de producción compila y el cliente visual oficial carga sin errores.
- Aclaración del fallo persistente: el parpadeo descrito es un rebote real `mesa → mano → mesa → mano`, no una transición visual. La traza del DOM confirma que el gesto normal cambia una sola vez, por lo que el caso intermitente procede de una escritura retrasada posterior a la primera confirmación remota.
- Añadido un bloqueo temporal específico por carta: mientras la transferencia siga protegida, cualquier snapshot que intente devolverla a `zone: board` conserva exclusivamente los campos locales de pertenencia a mano. Los snapshots ya confirmados en mano pasan intactos y jugar la carta de nuevo elimina inmediatamente el bloqueo.
- Añadidas dos pruebas de regresión para cubrir la escritura retrasada, la confirmación correcta y la expiración del bloqueo. El test específico de `cardBoard` supera 16 casos.
- Validación real inicial en `mansion 2`: la secuencia observada durante 3,5 s es únicamente `mesa → mano`, sin reaparición del nodo de tablero ni errores de consola; la mano original de cuatro cartas y la posición de la carta de prueba quedaron restauradas al finalizar.
- Validación final del bloqueo de snapshot: 48 suites y 176 tests superados (1 omitido), build de producción correcto, cliente visual oficial ejecutado y captura real del tablero inspeccionada. La protección añade 194 B gzip de JavaScript y ningún CSS.
- Corrección tras feedback: conservar solo los campos de pertenencia evitaba el regreso a mesa, pero dejaba entrar desde el snapshot antiguo otros campos visuales y reconstruía el objeto de la carta, trasladando el flicker a la mano.
- El bloqueo devuelve ahora la misma instancia local completa mientras el remoto siga diciendo `board`; no cambian imagen, cara, giro, tamaño, clase ni identidad DOM. La traza real registra un único montaje en mano con `opacity-100`, imagen ya cargada y cero reemplazos durante 3,8 s.
- Estado de prueba restaurado: la carta externa vuelve a mesa en 373 × 291 px y las tres manos comprobadas conservan respectivamente sus órdenes originales de 4, 3 y 3 cartas; la consola queda sin errores.
- Validación final de la identidad local: 48 suites y 176 tests superados (1 omitido), build de producción correcto y cliente visual oficial ejecutado. El bundle principal queda en 1,08 MB gzip y no se añade CSS.
- Auditoría posterior al refactor de `CanvasSection`: corregidos el icono `LayoutGrid` no importado, la caché compartida de imágenes perdida durante la extracción y el catálogo de estados no importado por el controlador de escenarios.
- La prueba de humo de canvas/tablero ahora abre una entrada realista desde la biblioteca y monta el editor con token, Sangrado, geometría y carta; el análisis `no-undef` pasa sobre todo `src` y la correspondencia de dependencias entre los siete controladores/componentes extraídos queda completa.
- Validación final de la auditoría del refactor: abiertos en navegador real `MANSION 1` del canvas y `mansion 2` del tablero con cero errores de consola; capturas inspeccionadas, 51 suites/184 tests correctos (1 omitido), build de producción correcto y `git diff --check` limpio.
- Petición actual: separar canvas y tablero como sistemas raíz independientes para permitir futuros cambios sustanciales de combate, iniciativa e interfaz sin arrastrar el otro modo.
- Creados `CanvasSection` y `BoardSection` como entradas distintas; `App` deja de pasar `mode="board"`. Cada entrada inyecta una definición propia con colecciones, visibilidad, shell, controlador de funciones específicas, adaptador de combate e iniciativa.
- La iniciativa ya está físicamente separada: `canvasInitiative` usa velocidad y control, mientras `boardInitiative` cuenta cartas de mano por token/asiento. El canvas no importa ni inicializa `useBoardController`.
- El antiguo orquestador se convierte en `tactical-shared/TacticalSectionCore`, reservado para sesión, cámara y persistencia comunes; el baseline actual de combate también queda detrás de adaptadores independientes de canvas y tablero.
- Validación final de la separación: 52 suites correctas, 187 tests superados (1 omitido), build de producción compilado y comprobación visual automatizada inspeccionada. En navegador real se abrieron `MANSION 1` del canvas y `mansion 2` del tablero: ambos cargan con sus iniciativas distintas y cero errores de consola.
- Siguiente pauta arquitectónica: los cambios exclusivos de combate, iniciativa o interfaz deben empezar en `features/canvas` o `features/board`; solo se promueve código a `tactical-shared` cuando sea realmente neutral para ambos productos.
- Petición actual en `codex/roguelite`: primera vertical del nuevo modo sin tocar combate ni BoardSection. Se añade acceso roguelite por usuario, IDs de clases desbloqueadas, sección condicional en `Mis personajes` y una ficha de clase básica propia.
- Implementado el modelo compatible `gameAccess.roguelite` con acceso desactivado por defecto y colección independiente `rogueliteClasses`. `UsersView` permite activar el modo y conceder clases; los personajes tradicionales continúan leyendo únicamente `characters`.
- La biblioteca de personajes acepta una sección adicional sin mezclar sus documentos: solo los usuarios habilitados ven `Clases de aventura`; una clase desbloqueada abre `RogueliteClassSheet` con imagen, nivel, dados, Vida, CD, Movimiento, iniciativa y recurso normalizados. Preparación y entrada al Canvas quedan explícitamente reservadas para la siguiente fase.
- Validación de la primera vertical roguelite: 54 suites correctas, 193 tests superados (1 omitido), build de producción compilado, cliente visual oficial ejecutado y gestión real de usuarios inspeccionada sin escrituras. El nuevo control aparece correctamente y la consola no registra errores.
- Feedback de la primera vertical: el encabezado roguelite no coincidía exactamente con `PERSONAJES DISPONIBLES` y las clases antiguas no aparecían porque solo se consultaba `rogueliteClasses`.
- El catálogo roguelite combina ahora `classes` y `rogueliteClasses`, ordena por nombre y elimina duplicados por identificador. Una definición específica puede ampliar una clase antigua sin perder su imagen; si una de las dos fuentes falla, la otra sigue siendo utilizable.
- `Clases de aventura`, `Modo Roguelite`, los estados y los controles de desbloqueo usan Cinzel; el separador copia la intensidad `/30` y el degradado transparente de `PERSONAJES DISPONIBLES`.
- Pruebas específicas: 3 suites y 9 tests roguelite superados. Por petición expresa del usuario, esta iteración no abre ni controla el navegador; la revisión visual queda a su cargo.
- Validación final de la compatibilidad con clases antiguas: 55 suites correctas, 196 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. No se abrió el navegador.
- Feedback posterior: eliminar el texto redundante `Clase desbloqueada`, igualar por completo el hover de las tarjetas de personajes sin mostrar sus acciones, representar diez niveles mediante estrellas y sustituir la ficha roguelite provisional por la ficha real de `Mis personajes`.
- Extraída `LibraryCharacterCard` para que personajes y clases compartan literalmente marco, zoom, elevación, sombra y esquinas de hover. Las clases roguelite no reciben callbacks de retrato/eliminación, muestran diez estrellas según nivel y conservan la etiqueta `Nivel N`.
- Eliminada `RogueliteClassSheet`: `ClassList` admite ahora que una sección adicional abra su misma ficha completa. La persistencia de esa ficha puede apuntar a una colección externa sin contaminar `characters`, incluida la edición de retrato.
- Añadido el modelo `profileClass`: ignora nivel y configuración personal de la definición global, inicia cada desbloqueo en nivel 1 con atributos, estadísticas, equipo, Talentos y progresión limpios, y restaura únicamente la configuración de `players/{perfil}/rogueliteClasses/{clase}`. Los niveles personales se limitan al rango 1–10.
- Validación intermedia: 4 suites y 13 tests roguelite superados; build de producción correcto. Se mantiene la petición del usuario de no abrir el navegador.
- Validación final de tarjetas, ficha compartida y configuración personal: 56 suites correctas, 200 tests superados (1 omitido), build de producción compilado y sin comprobación en navegador por petición del usuario.
- Error posterior comunicado: React recibía un tipo `undefined` al renderizar `ClassList` después de extraer la tarjeta compartida. El bundle servido sí contenía tanto el componente como su `default export`, y una reproducción aislada de la sección no bastaba para cubrir la integración con la ficha.
- `LibraryCharacterCard` usa ahora una única exportación nombrada en ambos consumidores, evitando que Fast Refresh conserve una identidad ambigua del `default export` tras añadir el archivo durante una sesión activa.
- Añadida una prueba de humo permanente que monta `CharacterListView`, carga acceso y clase roguelite, renderiza la tarjeta y la abre en la ficha real de `ClassList`. Validación final: 57 suites correctas, 201 tests superados (1 omitido), build compilado y bundle de desarrollo actualizado; no se abrió el navegador.
- Petición actual: ajustar exclusivamente `Resumen` de la ficha de clase del jugador sin sustituir la ficha ni modificar Colección, Mazo inicial, Reliquias o Cartas.
- `ClassList` distingue explícitamente una clase abierta desde la biblioteca roguelite mediante `detailPersistence.mode === 'roguelite'`. En ese modo conserva el layout y el hover del retrato, pero nombre, subtítulo y leyenda dejan de ser editables, desaparece `Editar retrato` y los cuatro atributos se sustituyen por exactamente tres dados de acción de solo lectura.
- Las estadísticas del resumen roguelite muestran barras con iconos para Vida, CD, Movimiento, Iniciativa y el recurso propio de la clase. Todos sus valores proceden de la definición normalizada del máster, incluido el valor inicial del recurso.
- `createRogueliteProfileClass` vuelve a imponer los campos autorales y de combate de la definición global sobre cualquier copia almacenada en el perfil; el nivel y la configuración personal siguen siendo independientes por jugador.
- Validación intermedia: 3 suites específicas y 9 tests pasan; el build de producción compila. La revisión visual en navegador queda a cargo del usuario por petición expresa.
- Ajuste visual posterior: en el resumen roguelite del jugador se elimina únicamente el `mt-auto` de la zona de acciones. `Jugar aventura` queda inmediatamente bajo los tres dados de acción y desaparece el espacio heredado de la cuadrícula antigua de cuatro atributos; las demás fichas conservan su distribución original.
- Petición actual: dejar pendiente el espacio del resumen y sustituir únicamente `Colección · Baraja` por `Progresión · Nivel` para las clases Roguelite, mostrando la progresión documental del Bárbaro y permitiendo al máster administrarla.
- Extraídos estructuralmente del documento maestro los diez niveles provisionales del Bárbaro: Vida, Movimiento, Furia máxima y beneficio de nivel 1 a 10. El render del DOCX no fue posible porque LibreOffice no está disponible en el entorno; la tabla se leyó directamente de la estructura del documento mediante `python-docx`.
- Añadido un modelo autoritativo de progresión: el Bárbaro recibe la tabla documental como base hasta que el máster realiza su primera modificación. Después, `rogueliteProgressionConfigured` preserva altas, bajas y ediciones deliberadas sin volver a inyectar los valores iniciales.
- La ficha del jugador vuelve a imponer siempre `classLevels` desde la definición global, por lo que una copia antigua del perfil no puede ocultar cambios del máster. El nivel alcanzado continúa siendo individual por jugador.
- Rediseñada `ProgressionView` con la estética azul-negra y dorada existente: barra horizontal, nivel actual, obtenidos y pendientes, lista completa de beneficios y métricas; la variante del máster añade edición en línea y controles discretos de alta y eliminación.
- Los personajes tradicionales conservan `Colección · Baraja` y `DeckBuilderView`; solo las clases Roguelite usan `Progresión · Nivel`. No se modificó el espacio pendiente del Resumen ni ninguna otra pestaña.
- Validación final de la progresión: 59 suites correctas, 208 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. Por petición del usuario no se abrió el navegador; la comprobación visual queda a su cargo.
- Feedback visual posterior: el Resumen de la biblioteca del máster seguía mostrando los cuatro atributos y las estadísticas antiguas; los `input type="number"` de Progresión exponían spinners nativos pequeños y la composición móvil desplazaba Eliminar y rompía la alineación de métricas.
- El Resumen del máster comparte ahora el esquema Roguelite del jugador, manteniendo su capacidad de editar retrato, nombre, subtítulo, leyenda, tres dados de acción, Vida, CD, Movimiento, Iniciativa y nombre/inicio/máximo del recurso. Cada cambio de combate se refleja simultáneamente en campos normalizados y en `roguelite`, de modo que el catálogo del jugador recibe lo guardado.
- Creado `NumberStepper`: control numérico sin flechas nativas, con entrada manual y botones −/+ de 40 px preparados para interacción táctil. Se reutiliza en las estadísticas del máster y en Vida, Movimiento y recurso máximo de la progresión.
- Reorganizada la progresión móvil: métricas en una columna con separadores y alineación estable, tres columnas desde `sm`, título con reserva lateral y botón Eliminar absoluto de 40 px en la esquina superior derecha.
- Validación final de esta iteración: 60 suites correctas, 209 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. Por petición del usuario no se abrió el navegador.
- Feedback responsive: con ciertos anchos efectivos o escalado de pantalla, las tres métricas editables de Progresión entraban en columnas demasiado pronto y sus etiquetas quedaban bajo el `NumberStepper`; además, las tres categorías resultaban visualmente demasiado similares.
- Vida, Movimiento y recurso reciben superficies degradadas muy tenues en carmesí, azul verdoso y violeta. La cuadrícula solo pasa a tres columnas desde `lg` y en ese estado cada métrica apila etiqueta y controles, eliminando la competencia horizontal independientemente de la longitud del nombre del recurso.
- Validación del ajuste cromático y responsive: 60 suites correctas, 209 tests superados (1 omitido), build de producción compilado y clases Tailwind generadas. No se abrió el navegador conforme a la preferencia del usuario; la revisión visual queda a su cargo.
- Feedback del Resumen del máster: el `mt-auto` mantenía Jugar aventura y Editar retrato demasiado lejos de los dados; los `NumberStepper` resultaban desproporcionados y Vida, CD, Movimiento e Iniciativa solo exponían un valor frente a máximos implícitos o fijos.
- Las acciones del Resumen Roguelite ya no se anclan al fondo. Cada estadística usa ahora el editor compacto inspirado en los controles anteriores, con Inicio y Máx. independientes; Furia comparte exactamente el mismo patrón. Las barras representan la proporción real y los máximos nuevos se guardan en la definición global y se sincronizan con los perfiles.
- Compatibilidad de datos: las clases antiguas usan su valor existente como inicio y máximo. Los nuevos campos autoritativos son `lifeInitial`, `maxDefenseClass`, `maxMovement` y `maxInitiative`, duplicados también dentro de `roguelite` al guardar.
- Validación final del Resumen compacto: 60 suites correctas, 210 tests superados (1 omitido), build de producción compilado y sin comprobación visual en navegador por petición del usuario.
- Feedback visual inmediato en Progresión: la cuadrícula seguía estirando Vida, Movimiento y recurso hasta ocupar tercios completos del nivel, generando paneles demasiado altos y anchos pese a contener solo icono, etiqueta y cifra.
- Sustituida la cuadrícula por una fila flexible compacta: los indicadores de jugador quedan limitados a 152 px y los editables a 176 px, con altura basada en contenido, separación de 10 px y salto automático de línea sin solapamientos.
- Validación final del tamaño de métricas: 60 suites correctas, 210 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. No se abrió el navegador.
- Petición visual: integrar los tres dados de acción con el lenguaje del Resumen, eliminando su apariencia de tarjetas genéricas y el resplandor blanco de los recursos actuales.
- Los dados Roguelite se agrupan ahora en una sola bandeja de 88 px de alto, con bordes horizontales, separadores verticales, acabado champán sin halo y rótulos compactos. El jugador no recibe estados interactivos; el máster conserva selector contextual con el mismo tratamiento angular.
- Validación final de la bandeja de dados: 60 suites correctas, 210 tests superados (1 omitido), selector del máster y vista estática del jugador cubiertos, build de producción compilado. No se abrió el navegador por petición del usuario.
- Revertido íntegramente, a petición del usuario, el experimento visual de dados: tanto las tres tarjetas de dados de acción Roguelite como el selector compartido y la cuadrícula de atributos vuelven a su presentación anterior. No se han modificado otros bloques de las fichas.
- Validación de la reversión: 60 suites correctas, 210 tests superados (1 omitido) y build de producción compilado. No se abrió el navegador por petición expresa del usuario.
- Rediseñada la pestaña `Progresión` tomando como referencia los hitos verticales proporcionados: marco oscuro biselado, medallón circular de nivel, marca verde para niveles obtenidos y estado visible para el actual o pendiente. Se eliminó la guía horizontal redundante y las métricas de Vida, Movimiento y recurso pasan a ser lecturas lineales y compactas con color semántico; el máster conserva edición directa de texto, métricas, altas y bajas.
- Validación final del rediseño de Progresión: 60 suites correctas, 210 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Afinado el emblema de nivel de Progresión para igualar la referencia: sustituido el borde CSS por un arco SVG abierto en el cuadrante derecho y una marca verde vectorial unida al arco, sin recuadro ni icono de fondo. Validado con la prueba específica de Progresión y build de producción; no se abrió el navegador por petición expresa del usuario.
- Corregida la regresión visual del emblema de nivel: el SVG no respetaba la escala del diseño previo, por lo que se retiró íntegramente y se restauró la composición original de círculo y marca verde. Validado con la prueba específica de Progresión y build; no se abrió el navegador por petición expresa del usuario.
- Iniciada la progresión flexible: cada nivel admite ahora una lista de efectos con objetivo (`Vida`, `CD`, `Movimiento`, `Iniciativa`, recurso de clase o personalizado), operación (`sumar`/`fijar`) y valor. Las progresiones antiguas con valores absolutos se convierten en diferencias entre niveles sin modificar el documento original.
- Añadido el cálculo de estadísticas efectivas por nivel personal. La definición global permanece autoritativa y el perfil obtiene sus máximos acumulando únicamente los efectos alcanzados; se conserva el rango heredado de diez niveles para no rebajar copias antiguas incompletas.
- Sustituidas las tres métricas rígidas del editor de Progresión por filas de mejora dinámicas. El máster puede añadir, quitar y cambiar objetivo, operación y valor; el jugador solo ve las mejoras existentes. El recurso usa siempre el nombre configurado por la clase y se añadieron CD e Iniciativa como objetivos reales.
- Añadida gestión individual en Usuarios: cada clase desbloqueada muestra su nivel personal, controles táctiles de bajar/subir, próximo hito y una confirmación integrada con las mejoras que se obtienen o retiran. La escritura afecta exclusivamente a `players/{jugador}/rogueliteClasses/{clase}`.
- Corregida la normalización del recurso para que una definición dedicada con reglas vacías no oculte el nombre y valores guardados en el nivel superior de la clase.
- Validación final de la progresión flexible y los niveles individuales: 61 suites correctas, 215 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Ajustado el editor de efectos de Progresión tras feedback visual: se elimina el `flex-wrap` que enviaba Eliminar a una línea inferior y cada fila usa una cuadrícula responsive con cabecera estable, campos compactos y controles táctiles de 40 px. En móvil, nombre y controles aprovechan todo el ancho inferior sin competir con icono o borrado.
- El recurso de clase usa ahora su color configurado también en Progresión y puede cambiarse desde cualquier efecto de recurso; la escritura reutiliza la definición global del Resumen. Las mejoras personalizadas guardan además un color hexadecimal propio y lo muestran en borde, icono, etiqueta y valor.
- Validación final del editor responsive y los colores: 61 suites correctas, 217 tests superados (1 omitido), build de producción compilado, nuevas cuadrículas presentes en el CSS generado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Unificado el editor de etiquetas de Bestiario y `ClassList`: ambas vistas usan ahora `EditableTag`, con texto realmente editable, paleta persistente que no se desmonta por `blur`, seis colores predefinidos, selector multicolor y campo HEX validado. Se conserva el formato `nombre|#rrggbb` para los datos existentes.
- Las fichas de jugador muestran etiquetas autorales en solo lectura y ya no ofrecen `Añadir etiqueta`; el gestor de estados sigue siendo personal. La ficha del máster recibe el mismo gestor de estados y conserva el bloqueo de clase como una acción independiente.
- Validación final de etiquetas y estados: 63 suites correctas, 220 tests superados (1 omitido), build de producción compilado, copias antiguas de la paleta retiradas y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Separadas las etiquetas autorales Roguelite de los estados personales: las primeras se heredan siempre desde la definición actual del máster (`classTags`) y los segundos se guardan por perfil (`personalStatusTags`). Se incluye migración de documentos anteriores sin conservar copias obsoletas de etiquetas globales.
- Las etiquetas vacías se eliminan al confirmar con Enter o al perder el foco en el editor compartido de clases y Bestiario, sin botones adicionales. Se añadieron coberturas para herencia, renombrado/eliminación global, persistencia personal de Sangrado y ambos mecanismos de borrado.
- Validación de la separación de etiquetas: 63 suites correctas, 223 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Implementada la primera vertical de Talentos Roguelite dentro de `Mazo inicial`: recurso autoral con nombre, descripción e imagen; catálogo global editable por el máster; tres ranuras personales para el jugador y selector responsive sin duplicados.
- Añadido editor de encuadre 1:1 para recurso y talentos con rejilla, arrastre, zoom, sustitución de archivo y subida separada de fuente/recorte. Las herramientas solo aparecen en la ficha del máster.
- El modelo nuevo guarda `talentCatalog` en la definición de clase y únicamente `equippedTalentIds` en el perfil. Migra reacciones antiguas y slots con objetos, mantiene las selecciones al renombrar talentos y descarta referencias eliminadas. Las competencias pasan a heredarse desde la definición sin cambios visuales; Reliquias no se modifica.
- Validación final de Talentos: 5 suites afectadas correctas, 23 tests superados, build de producción compilado y `git diff --check` limpio. La suite global del repositorio quedó bloqueada sin resumen incluso con cinco minutos de margen; no se abrió el navegador por petición expresa del usuario.
- Corregido el primer feedback de Talentos: las tres ranuras personales aceptan ahora repeticiones del mismo talento tanto en el selector como en la migración/persistencia; la presentación del jugador recupera filas abiertas y discretas sin paneles visibles permanentes.
- Los editores de talento, selección e imagen se montan mediante portal directamente en `document.body`. El recortador utiliza el nivel de apilado máximo y un contexto aislado, por lo que inventario, textos, inputs y controles de la ficha ya no pueden aparecer sobre la imagen.
- Validación de la corrección: 6 suites afectadas correctas, 24 tests superados —incluidas repetición real y ubicación del recortador fuera del contexto de la ficha—, build de producción compilado. No se abrió el navegador conforme a la indicación del usuario.
- Ajustada la columna de Talentos por rol: el jugador deja de tener `max-height` y `overflow` internos que capturaban la rueda con scrollbar oculto; el máster conserva el scroll para su catálogo y herramientas de edición.
- El editor de imagen mantiene el portal global pero reduce el oscurecimiento a una capa translúcida con desenfoque mínimo y añade entrada breve de fondo/panel, respetando `prefers-reduced-motion`.
- El pipeline común de subida usa ahora un preset explícito para `roguelite-class-assets` y aplica el preset correspondiente también a `uploadDataUrl`; fuente y recorte se guardan con extensión y contenido WebP optimizado.
- Las fichas de clase del jugador sustituyen Resistencia máxima y Carga del equipamiento por las competencias activas configuradas por el máster. La presentación es de solo lectura; el editor del máster mantiene todos sus controles.
- Validación de esta iteración: 5 suites afectadas correctas, 16 tests superados, build de producción compilado, clases responsive y animaciones presentes en el CSS generado y `git diff --check` limpio. No se abrió el navegador por indicación del usuario.
- Feedback de Competencias: se retira el estilo alternativo introducido para jugadores. Máster y jugador comparten ahora la misma función visual; el primero conserva botones y el segundo recibe lecturas no interactivas.
- Las seis competencias permanecen siempre visibles: dorado para las concedidas y gris para las no concedidas. Armas y Armaduras usan cuadrículas idénticas de tres columnas para mantener títulos y etiquetas sobre el mismo eje, y el bloque sube 16 px respecto al separador sin alterar ningún otro componente de Equipamiento.
- Validación del ajuste visual de Competencias: las dos pruebas integradas de ficha máster/jugador pasan, el build de producción compila y la revisión no incluye cambios en Talentos, recurso, inventario ni otras zonas de la ficha. No se abrió el navegador.
- Inventario roguelite en curso: la definición maestra pasa a ser la fuente de la pool inicial; las copias antiguas guardadas en perfiles dejan de imponerse sobre ella, mientras los `equippedItems` personales permanecen intactos.
- Añadida identidad estable de catálogo y metadato `handsRequired` con migración automática del rasgo legado `Dos manos`. La vista de Equipables no se ha modificado.
- La ficha del jugador reutiliza el buscador y las categorías como filtros locales, sin consultar los catálogos de objetos ni mostrar acciones de agregar/eliminar. Las tarjetas de Inventario muestran imagen más reconocible, coste mediante dado de acción y empuñadura.
- Validación final de la pool inicial: 67 suites correctas, 236 tests superados y 1 omitido; el build de producción compila y `git diff --check` queda limpio. No se abrió el navegador por petición expresa del usuario.
- Adaptada la gestión maestra del catálogo al Roguelite: armas con coste explícito en dados, competencia y empuñadura; armaduras con CD y competencia; accesorios sin cargas heredadas; habilidades sin Cuerpo/Mente y con coste de 0 a 3 dados.
- Añadida migración no destructiva de registros antiguos. Al guardar se retiran carga física, carga mental, tecnología y tipo de daño, manteniendo `consumo` y `defensa` como alias temporales para los consumidores existentes.
- El catálogo de accesorios ya forma parte del repositorio seleccionable para la pool inicial de clase. `Equipables` no se ha modificado.
- Validación final del catálogo: 68 suites correctas, 240 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Implementada la ocupación real de armas a dos manos en `Equipables`: al equiparlas se limpia la mano contraria y la ranura secundaria queda bloqueada, sin duplicar el objeto persistido.
- Añadida representación visual enlazada: imagen atenuada del arma, estado `ARMA A DOS MANOS`, nombre del objeto ocupante, indicador `OCUPADA` y conector entre ambas ranuras. La ranura bloqueada no abre el selector ni acepta interacción.
- Las configuraciones antiguas que guardaban otra arma junto a un arma de dos manos se normalizan al cargar tanto definiciones del máster como perfiles personales. Las ranuras de armadura, accesorios y cinturón permanecen intactas.
- Validación final de ocupación a dos manos: 68 suites correctas, 245 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Corregido el fallo al equipar con la mano opuesta vacía: `resolveEquipmentHandsRequired` acepta ahora explícitamente `null`, evitando acceder a `handsRequired` sobre una ranura sin objeto. Añadida regresión directa para equipar una Daga con ambas manos vacías.
- Iteración visual aislada para el Inventario Roguelite: las tarjetas pasan a una composición tipo tooltip de RPG con imagen integrada en cabecera, identidad y rareza coloreadas, reglas en franjas, descripción separada y remate cromático. El render vive en `RogueliteInventoryCard`, por lo que puede retirarse sin tocar Equipables ni el modelo de datos.
- Validación de la iteración de tarjetas: prueba específica con imagen y rareza personalizada correcta, 68 suites globales y 247 tests superados (1 omitido), build de producción compilado. No se abrió el navegador conforme a la preferencia indicada por el usuario; la valoración visual queda a su cargo.
- Afinado solicitado de las ilustraciones del Inventario: cada imagen cuadrada recibe una máscara horizontal progresiva en su borde izquierdo para fundirse con la cabecera, eliminando el corte vertical visible sin cambiar encuadre, tamaño ni contenido de las tarjetas.
- Validación del difuminado: las 4 pruebas específicas del Inventario pasan, el build de producción compila y `git diff --check` queda limpio. No se modificó `Equipables` ni se abrió el navegador.
- Corregidos los costes residuales de armadura: catálogo, pool de clase y tarjeta eliminan `actionCost`, `consumo`, `consumption`, `cost` y `coste` para armaduras, mientras armas y habilidades conservan sus dados de acción.
- `Equipables` aplica competencias en Roguelite: armas y armaduras incompatibles siguen visibles, muestran advertencia y estado `No equipable`, quedan deshabilitadas y el manejador rechaza también cualquier intento indirecto. El modo de personajes tradicional no cambia.
- Validación final de costes y competencias: 68 suites correctas, 248 tests superados (1 omitido), build de producción compilado y `git diff --check` limpio. No se abrió el navegador conforme a la preferencia del usuario.
- Ajuste final de la columna de Talentos: el jugador comparte la composición visual y el espaciado del máster, conservando sus diferencias funcionales y sin recuperar scroll interno. Se retiró el rótulo redundante `Dominio de clase` y también la segunda línea ornamental que se superponía al separador de Competencias.
- Corregida la identificación del separador de Competencias: se restaura el remate dorado corto y se elimina el borde horizontal completo que atravesaba el título del bloque.
- Identificada finalmente la línea exclusiva del Bárbaro maestro: era el borde inferior del marco interior del panel, fijado sobre el contenido al superar el alto desplazable. Se conserva el adorno de Competencias y se retira únicamente ese borde inferior en paneles maestros.
- Implementados dos conjuntos de armas Roguelite sin duplicar ranuras: Equipables mantiene Mano Hábil y Mano Torpe y añade selector compacto I/II con conjunto visible y activo separados. Armadura, accesorios y cinturón siguen compartidos.
- El modelo persiste `weaponSets` y `activeWeaponSet`, migra las manos antiguas al conjunto I y conserva `mainHand/offHand` como alias del conjunto activo para compatibilidad con Canvas e inspector. Dos manos y competencias se evalúan dentro de cada conjunto.
- Validación de conjuntos de armas: 68 suites correctas, 254 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador conforme a la preferencia expresa del usuario.
- Iniciada la separación estricta entre Canvas y Board: eliminadas todas las importaciones directas entre ambos modos y también las dependencias del host compartido hacia implementaciones concretas de cualquiera de ellos.
- La infraestructura táctica existente se ha congelado bajo `features/tactical-shared`; `legacyCombatRules` conserva el comportamiento previo del Board y el Canvas mantiene reexports compatibles mientras recibe su motor Roguelite por etapas.
- Añadida una prueba de arquitectura que inspecciona imports de producción y falla ante cualquier cruce Canvas/Board o ante dependencias de modo introducidas en `tactical-shared`. Prueba específica correcta y build de producción compilado; no se abrió el navegador por petición del usuario.
- Siguiente paso recomendado: crear el modelo de estado temporal de run y el adaptador de entrada `Jugar aventura` dentro de `features/canvas`, sin modificar el host legado del Board.
- Validación final de la frontera: 68 suites correctas, 255 tests superados y 1 omitido; `npm run build` compila, `git diff --check` queda limpio y las pruebas de humo montan tanto Canvas como Board con sus contratos separados. No se abrió el navegador.
- Implementada la primera conexión ficha de clase → Canvas: `Jugar aventura` entrega el perfil Roguelite completo y, si existe un encuentro activo autorizado, crea automáticamente un único token vinculado mediante `linkedClassId`.
- El adaptador propio del Canvas hereda retrato, nivel, dados de acción, estados y las cinco estadísticas nuevas. Vida, CD, Movimiento, Iniciativa y recurso de clase admiten edición independiente de valor actual y máximo dentro del inspector, conservando el estado de la room al volver a sincronizar.
- El token recibe solo el equipamiento activo: conjunto de armas seleccionado, armadura, accesorios y cinturón. El inspector usa una variante compacta de `RogueliteInventoryCard`; no copia la pool completa ni permite editarla en esta primera vertical.
- La reserva de creación se realiza antes de la lectura asíncrona para impedir tokens duplicados bajo la doble ejecución de efectos de React en desarrollo.
- Cobertura añadida para payload de `Jugar aventura`, conversión de estadísticas, selección del set activo, persistencia real del token en un encuentro simulado, edición de máximos y frontera Canvas/Board. Validación final: 70 suites correctas, 261 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Ajustado el inspector Roguelite tras revisión visual: se retiran los dos steppers por estadística, el máximo conserva un contador compacto y el valor actual vuelve a editarse tocando bloques coloreados, como en el inspector previo y con mejor interacción móvil.
- Corregida la apertura desde retrato: los tokens con `linkedClassId` envían un destino tipado al overlay y `RogueliteClassSection` abre directamente la clase desbloqueada correspondiente. Los vínculos tradicionales continúan abriendo personajes por nombre.
- Validación del ajuste: 70 suites correctas, 262 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador.
- Implementada la persistencia de `activeRun` por clase personal: estadísticas, estados, inventario completo, equipamiento, conjunto activo, dinero, escenario y revisión se guardan bajo `players/{jugador}/rogueliteClasses/{clase}` sin escribir en la definición maestra.
- El Canvas vuelve a cargar la clase personal desde Firebase antes de crear el token y repite el auto-spawn al cambiar de encuentro. Cada sala nueva nace desde la última run; las anteriores conservan snapshots y quedan bloqueadas por escenario/revisión para no pisar el progreso vigente.
- El inspector Roguelite muestra ahora el inventario completo con las tarjetas compactas actuales, diferencia los objetos equipados y permite retirar un objeto actualizando también su loadout y la run persistida.
- La ficha personal proyecta los valores de la run activa y conserva `runReference` con los máximos base calculados desde la definición del máster. Guardar la ficha incrementa la revisión y sincroniza de forma explícita el token actual.
- Pruebas específicas iniciales: 5 suites y 26 tests correctos, incluida persistencia real en el smoke test, inventario completo y rechazo de snapshots pertenecientes a encuentros antiguos. Pendiente ejecutar suite global, build y diff-check; no se abrirá navegador por petición del usuario.
- Validación final del estado de run: 73 suites correctas, 270 tests superados y 1 omitido; `npm run build` compila y `git diff --check` queda limpio. Se añadió cobertura del inventario del inspector y del borrado coordinado con las ranuras equipadas. No se abrió el navegador por petición expresa del usuario.
- Corregida la regresión de sincronización ficha personal → token: guardar la ficha actualiza ahora también `activeRun.stats`, y la carga del Canvas conserva los valores ya resueltos desde la definición maestra en lugar de sustituirlos por campos personales antiguos.
- Separada la pool maestra del inventario runtime mediante `classEquipmentPool`, snapshot de ids base y registro de retiradas. Las runs legacy con inventario vacío se reparan desde la pool vigente; las nuevas conservan botín adquirido sin reintroducir objetos base descartados. Regresiones específicas e integradas: 9 suites y 43 tests correctos.
- Validación final de la corrección: 73 suites correctas, 276 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. Se añadió una regresión end-to-end del adaptador que demuestra que la sincronización explícita reemplaza en el token sus estadísticas antiguas por las guardadas en la ficha personal.
- Primera iteración del ciclo plantilla → ficha personal → token, posteriormente simplificada: las definiciones maestras reciben revisión y `Finalizar aventura` restablece solo ese perfil conservando nivel y talentos.
- La confirmación del Canvas conserva en una sola acción el encuentro y, cuando corresponde, estadísticas, estados, inventario, equipo y dinero del token Roguelite. El Board conserva su comportamiento independiente.
- Añadidos estados visuales compactos `Preparada`, `Aventura activa` y `Hay cambios pendientes`, junto con cobertura de rebase, conservación de daño/botín y finalización individual por el máster.
- Validación final del ciclo de sincronización: 73 suites correctas, 279 tests superados y 1 omitido; build de producción compilado. No se abrió el navegador por petición expresa del usuario.
- Simplificado el ciclo tras la primera revisión: restaurado `Confirmar cambios` como única acción. Si el token Roguelite tiene cambios de partida, el mismo guardado persiste el encuentro y actualiza su ficha personal; el aviso queda integrado debajo de `Vinculación de ficha` y desaparece el bloque independiente de progreso.
- Restaurado el estado de carga compacto `Guardando...`, en una sola línea y con el icono de giro protegido frente a deformaciones.
- Las modificaciones de una clase maestra se propagan ahora automáticamente a las runs personales existentes de esa clase, conservando daño, estados y botín. En Usuarios solo permanece `Finalizar aventura` como restablecimiento total de una clase concreta.
- Validación final del flujo simplificado: 74 suites correctas, 280 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador por petición expresa del usuario.
- Corregida la actualización de fichas Roguelite abiertas: la suscripción de catálogo y perfil permanece montada durante la vista de detalle y entrega cada nueva proyección a `ClassList`, por lo que estadísticas, recurso, estados e inventario cambian sin recargar tras confirmar Canvas, guardar la clase maestra o finalizar la aventura.
- Las actualizaciones remotas no pisan un borrador local: se posponen mientras el jugador está editando y se aplican al confirmar o descartar sus cambios. Añadida una regresión que mantiene abierta la ficha mientras una run remota cambia Vida de 8/8 a 5/8 y Furia de 0/3 a 1/3.
- Validación final de la actualización en vivo: 74 suites correctas, 281 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. No se abrió el navegador conforme a la preferencia del usuario.
- Las habilidades disponibles y equipadas del sidebar resuelven ahora el mismo arte que sus tarjetas de inventario, incluida la colección `equipment_images` y los campos legacy `imagen`/`imageUrl`; el rayo solo aparece si no existe imagen. Regresión focal: 2 suites y 8 tests correctos.
- Retirado el modo experimental de encuadre amplio tras la prueba visual con ilustraciones cuadradas: los límites rectangulares seguían percibiéndose y reducían la calidad de la cabecera. Se conserva exclusivamente el encuadre clásico con autoanálisis, foco manual y guía de la zona reservada, sin tocar el degradado, rareza, hover ni retrato del token. Validación: 80 suites correctas, 316 tests superados y 1 omitido; build de producción compilado.
- Ajuste del bestiario Roguelite: todas las estadísticas quedan limitadas a 20 bloques tanto en edición como al normalizar datos antiguos. Las tarjetas admiten orden persistente, arrastre en escritorio y flechas accesibles para móvil/teclado. El coste del equipo pasa al icono compacto `Dices` en color neutro y los rasgos dejan de repetir el rótulo `Rasgos`.
- Validación de este ajuste: 80 suites correctas, 321 tests superados y 1 omitido; build de producción compilado. El cliente Playwright solo alcanza el selector de rol sin una sesión de máster, por lo que la comprobación visual autenticada de las flechas y el arrastre queda para el usuario.
- Implementada la primera mecánica de intercambio físico del inventario en Canvas: las tarjetas del inspector se reordenan con arrastre y pueden soltarse sobre el mapa mediante un gesto de puntero compatible con ratón y pantalla táctil.
- Soltar un objeto desmonta de forma coordinada armas, armaduras o habilidades preparadas, crea una entidad `scenePickup` pequeña en la casilla libre más cercana y persiste el cambio tanto en `canvas_scenarios` como en la `activeRun` personal. Las piezas del suelo quedan excluidas de iniciativa, colisiones y HUD de combate.
- Al pulsar el objeto se abre un inspector propio con arte, rareza, procedencia y botón `Recoger`; la recogida elige la ficha de clase controlada más cercana, añade el objeto sin equiparlo y elimina la pieza para todos los participantes.
- La integración se inyecta mediante el contrato del modo Canvas (`isScenePickupItem`, visual e inspector). Board no registra esas extensiones y la prueba de frontera lo verifica explícitamente.
- Validación final: 81 suites correctas, 326 tests superados y 1 omitido; build de producción compilado y `git diff --check` limpio. La comprobación visual autenticada del gesto queda para el usuario si el cliente local continúa detenido en el selector de rol.
- Revisada la transferencia física de inventario del Canvas: tanto clases como enemigos pueden dejar objetos, la celda de destino se ilumina en dorado y la pieza nace a media casilla sin la etiqueta ni el marco duplicados del primer prototipo.
- Eliminado el inspector propio del botín. Las piezas se arrastran como elementos del mapa y se recogen únicamente al soltarlas sobre la ficha destinataria; el permiso se valida contra esa ficha concreta y un intento sobre una ficha ajena revierte el movimiento.
- El hover del botín reutiliza la tarjeta Roguelite completa en un portal animado sobre el Canvas. Soltarlo sin destinatario lo recentra en su celda y soltarlo sobre una clase personal persiste también la run; los enemigos pueden dejar y recibir equipo sin depender de una ficha de clase vinculada.
- Validación final de la revisión: 81 suites correctas, 329 tests superados y 1 omitido; `npm run build` compila y `git diff --check` queda limpio. El cliente visual oficial abre correctamente la aplicación, pero la sesión automatizada queda en el selector de rol sin credenciales; la captura generada para comprobarlo fue inspeccionada y eliminada.
- Corregida la reconstrucción del inventario tras intercambios en Canvas: una run persistida desde un token pasa a ser la fuente autoritativa y ya no se vuelve a mezclar con la selección personal anterior ni con la pool maestra. Soltar un objeto equipado permanece reflejado como retirada y recoger un objeto se conserva incluso si su plantilla también pertenece a la pool inicial de la clase.
- El modelo `activeRun` sube a versión 2. Las runs v1 que ya incluyen `lastTokenId` se reconocen como instantáneas reales para recuperar los intercambios efectuados antes de esta corrección; las runs legacy sin instantánea siguen usando la reparación anterior.
- Regresiones añadidas para el recorrido real Canvas → `activeRun` → ficha personal: objeto base arrojado, botín recogido con identidad de la pool y configuración personal obsoleta que no debe imponerse. Validación focal: 4 suites y 49 tests correctos.
- Validación final de la corrección: 81 suites correctas, 338 tests superados y 1 omitido; `npm run build` compila y `git diff --check` queda limpio. El cliente Playwright oficial se ejecutó y la captura fue inspeccionada, pero la sesión automatizada sigue detenida en el selector de rol sin credenciales, por lo que el gesto autenticado queda para la prueba del usuario.
- Corregida la invariante inventario–equipables del intercambio físico: al retirar un objeto se limpian las ranuras por identidad de instancia o plantilla aunque falte `isEquipped`; la persistencia de `activeRun` vuelve a podar cualquier referencia obsoleta antes de proyectar la ficha personal.
- Los objetos transferidos se normalizan al soltarlos, entregarlos y recogerlos. Nombre/`nombre`, rareza, descripción, datos anidados e imagen pasan a una forma canónica; el arte usado por la pieza del suelo queda almacenado también en el objeto recogible y las fichas ya guardadas recuperan sus alias legacy al cargarse.
- Las fichas antiguas que solo conservaron un loadout materializan ese equipo en el inventario al iniciar una nueva aventura, pero esta compatibilidad no se utiliza para revivir objetos retirados durante una run existente.
- Validación final: 81 suites correctas, 342 tests superados y 1 omitido; `npm run build` compila y `git diff --check` queda limpio. El cliente Playwright oficial se ejecutó sin errores visibles; la captura inspeccionada confirma que la sesión automatizada continúa en el selector de rol, por lo que el intercambio autenticado queda para la prueba del usuario.
- Eliminado el asset local `public/armas/la_sanguinaria.webp` y purgados los fallbacks estáticos de 'sanguinaria' en todo el código (`TacticalAssetImage`, `CombatHUD`, `CombatReactionModal`, `LoadoutView`, `EquipmentImageManager`).
- Corregida la resolución de imágenes personalizadas en `CanvasLootVisual` (resolución canónica por clave/nombre contra `useCustomEquipmentImages`).
- `EquipmentImageManager` y `useCustomEquipmentImages` garantizan ahora prioridad absoluta a las imágenes subidas por el usuario, registrando metadatos de reemplazo para no depender más de assets estáticos locales.
- Rediseñado el agarre de arrastre del inventario en el inspector de tokens: eliminado el tirador rectangular exterior que sobresalía por el lateral izquierdo. Se integró un botón de agarre sutil (`⠿`) en la cabecera superior derecha junto a la acción de eliminar, con soporte de arrastre directo desde toda la cabecera de la tarjeta y navegación accesible por teclado.
- Alineado el efecto de feedback visual de reordenación de inventario con el estándar del Bestiario Roguelite: la tarjeta en movimiento aplica `.is-dragging` (`opacity: 0.48, scale: 0.992`) y la tarjeta destino activa `.is-drop-target` (`border-color` e `inset shadow` sutil de acento), sin etiquetas de posición ni líneas adicionales.
- Validación final: 81 suites correctas, 345 tests pasando (1 omitido).

## 2026-08-14 — Dados de acción e iniciativa Roguelite del Canvas

- Añadido un modelo de combate exclusivo de `features/canvas/combat` con fases de preparación, tiradas, turnos, fin de ronda y final de combate.
- Las fichas de clase aportan directamente `actionDice`; la tirada inicial calcula `iniciativa base + resultado mayor` y se conserva como pool de acciones de la ronda 1.
- Añadidas tiradas digitales y entrada de resultados físicos, con validación individual por dado (`d4`, `d6`, `d8`, etc.).
- La iniciativa agrupa aliados consecutivos en bloques flexibles, prioriza enemigos en empates (`enemies` antes que `players`) y agrupa enemigos del mismo perfil.
- Creado el panel lateral Canvas `Ronda`, con estado visible de dados (disponible, reservado y gastado) tanto para jugadores como para el máster, activaciones, siguiente ronda, deshacer y finalizar combate.
- Creada una línea de iniciativa Canvas propia y compacta; BoardCards conserva su adaptador y su interfaz sin importar módulos del Canvas.
- El estado se persiste en `canvas_scenarios.canvasCombat` y se fusiona por el listener en tiempo real. Las mutaciones de ronda usan transacciones para evitar que dos tiradas simultáneas se sobrescriban.
- Rediseñado el formato de los dados de acción en el panel Ronda: disposición vertical elegante que aprovecha el ancho completo para evitar que las etiquetas se corten en escritorio (`DISPONIBLE`, `RESERVADO`, `GASTADO`).
- Incorporados los retratos de los personajes en la fase de ronda activa (`RoundParticipant`) con indicador visual al actuar.
- Añadido soporte interactivo de acciones para enemigos (`Movimiento` y `Ataque`) para que el máster pueda desmarcar, reservar o agotar acciones antes de terminar el turno.
- Optimizado el flujo de sincronización en tiempo real del combate (`useCanvasCombatRuntime` y `TacticalSectionCore`): estado optimista síncrono local (`localCombatRef`), cola de escritura secuencial (`writeQueueRef`) y protección contra sobrescritura por snapshots remotos desfasados (`updatedAt`). Los clics rápidos sobre dados de jugadores y acciones de enemigos transicionan de inmediato sin retraso ni reversiones involuntarias.
- Implementado saneamiento automático de participantes eliminados (`pruneCombatState`) y persistencia directa con `updateDoc` en lugar de `merge: true` en mapas de Firestore, asegurando que cuando se borran tokens del canvas se purguen inmediatamente del estado de combate y no queden fichas fantasma en encuentros posteriores.
- Especializada la «Mesa de Dados (Tirada Libre)» en el Canvas adaptando la identidad visual de `BoardCards`: soporte de dados críticos/explosivos independientes por tipo de dado (D4..D20) con rebotes automáticos ante valores máximos, estilización con brillos dorados/rojos, modificador fijo graduable (con botones `−5 / −1 / +1 / +5` e input directo) que se suma al cómputo final sin aplicar crítico, texto limpio en el botón de lanzamiento («Lanzar reserva») y posibilidad interactiva de anular/reactivar dados individuales desde el historial de tiradas recalculando el total efectivo en tiempo real.
- Integrado el nuevo sistema de iniciativa por bloques (`canvasCombat`) en las restricciones de turno de fichas y en la activación del HUD de combate: corregida la resolución de participantes del bloque activo en `canCombatTokenActNow` usando `memberIds` y `actedIds`, permitiendo a los jugadores seleccionar e interactuar fluidamente con su personaje cuando les corresponde según el orden de iniciativa de la barra superior sin bloqueos ni falsos avisos de turnos por velocidad.
- Preservadas las formaciones y duelos de fichas compartiendo casilla de forma permanente aunque se desactive el modo combate en configuración: los tokens mantienen su colocación lado a lado en la casilla sin encimarse ni juntarse en un único punto.
- Validación final: 86 suites correctas, 381 tests superados y 1 omitido; `npm run build` compila y `git diff --check` queda limpio.

## 2026-08-15 — Movimiento directo y confirmación integrada en Canvas

- Eliminado el selector `Mover` y la tarjeta flotante de desplazamiento, que ocupaban demasiado espacio sobre el tablero.
- Recuperado el gesto directo: arrastrar el token en escritorio o tocar una casilla alcanzable en móvil.
- El desplazamiento del jugador se mantiene provisional sin mostrar una interfaz adicional y se confirma automáticamente al pulsar `Fin Turno`.
- En móvil se conserva únicamente un pequeño control circular para cancelar y volver al origen; el escritorio permite cancelar arrastrando de vuelta a la casilla inicial.
- Los modificadores manuales de Movimiento continúan disponibles en `Ronda`, por lo que bonificaciones, penalizaciones y juego híbrido siguen sin exigir automatizar cada regla.
- La lógica se activa únicamente en el combate `canvasCombat`; BoardCards mantiene intacto su flujo de movimiento y turno.
- Validación: 88 suites correctas, 386 tests superados y 1 omitido; `npm run build` compila correctamente. La comprobación visual automatizada alcanza el selector de rol, pero el Canvas autenticado queda para la prueba manual del usuario.

## 2026-08-15 — Ataques y defensa activa Roguelite en Canvas

- Adaptado el HUD existente al Canvas sin alterar la variante de BoardCards: detecta exclusivamente armas equipadas y explica cuándo su coste no puede pagarse con los dados de acción disponibles.
- Añadido un resolutor propio de reglas del Canvas para perfiles completos de arma, costes Pesados, críticos, Perforante, Arrojadiza, alcance, Duelo y ataques de Toque a una casilla.
- Sustituido el panel táctico paralelo por un modal central coherente con el flujo de reacción existente: arma y objetivo llegan ya seleccionados, el atacante solo compromete sus dados de acción y confirma.
- El perfil completo del arma y cualquier dado de crítico se tiran automáticamente al confirmar el ataque; se eliminan los controles manuales de tirada del arma.
- Añadida defensa sincronizada usando cualquier dado no gastado, cálculo por múltiplos completos de CD, pérdida de bloques de Vida y aviso de excedente defensivo pendiente de movimiento o contraataque.
- El defensor recibe el ataque en ese mismo lenguaje de modal, puede comprometer dados o recibirlo directamente; el dado de Amenaza enemigo queda reservado salvo que el máster decida gastarlo de forma explícita.
- Los dados ofensivos y defensivos quedan gastados en la ronda, los enemigos consumen su acción de Ataque y el daño se persiste también en la run vinculada de una ficha de clase.
- Los resultados se publican en `combat_log` para reutilizar el historial y las animaciones ya existentes.
- Cobertura añadida para costes, perfiles, alcance, Duelo, críticos, CD, excedente y transición sincronizada ataque-defensa.
- Validación final: 87 suites correctas, 385 tests superados y 1 omitido; `npm run build` compila y `git diff --check` queda limpio.

## 2026-09-04 — Lenguaje visual y rarezas de la Forja Roguelite

- Retirada la chispa decorativa de `Vista en inventario` y eliminados los pictogramas de Armas, Armaduras, Habilidades, Objetos y Accesorios en la navegación principal.
- Sustituidas las cajas doradas de categoría por pestañas tipográficas con separador activo. Tras la revisión visual, volver, crear, cargar y guardar recuperan el dorado característico mediante texto, líneas, bordes finos y fondos oscuros, evitando el anterior aspecto de bloque amarillo; cancelar permanece neutro y eliminar conserva su rojo semántico.
- Trasladada la gestión de rarezas a la propia Forja mediante un panel lateral en escritorio y una hoja inferior táctil en móvil, con creación, edición, color y borrado directo.
- El gestor de rarezas comparte el dorado contenido de la Forja en bordes, foco, edición y confirmación, mientras cada muestra conserva su color semántico propio.
- Trasladado el gestor del glosario a la Forja con buscador, alta, edición y borrado en una hoja inferior móvil o panel lateral de escritorio; el antiguo formulario duplicado de ajustes generales queda retirado.
- Añadida una inicialización persistente de una sola ejecución para Común, Poco común, Rara, Épica, Legendaria y Mítica. El marcador de inicialización evita que una rareza eliminada voluntariamente vuelva a aparecer.
- Añadida cobertura focal para la navegación sin pictogramas y la creación de rarezas desde la Forja.
- Validación final: 95 suites correctas, 444 tests superados y 1 omitido; la cobertura específica de Forja añade 3 pruebas correctas, `npm run build` compila y `git diff --check` queda limpio. El cliente visual arranca sin errores, aunque la ruta autenticada de la Forja permanece detrás de la selección de rol para la sesión automatizada.
## 2026-09-05 — Catálogo visual de la Forja

- Entradas ilustradas compactas con reglas y rasgos visibles, menú de acciones de 48 px y eliminación de la marca Arcana Vault de las cabeceras.
- Editor móvil con alternancia entre campos y previsualización; escritorio mantiene ambas regiones.
- Pruebas específicas de Forja: 4 correctas.
- Revisión del catálogo tras feedback: sustituida la miniatura cuadrada por cabecera ilustrada 4:3 a todo el ancho, con identidad sobre degradado inferior. Requiere revisión visual en sesión autenticada.
- Ajuste posterior: cabecera compacta de 116 px con la distribución lateral del arte de la previsualización. El botón de entrada usa flex con alineación superior para evitar centrado vertical y huecos sobre el arte entre entradas de distinta altura.

## 2026-09-05 — Defensa activa de enemigos en Canvas

- La ventana de ataque inminente ya no permite descartar el ataque; «Recibir ataque» ocupa la acción principal cuando no se defiende.
- Un enemigo puede defenderse fuera de su turno si conserva Ataque y empuña un arma o equipo con perfil defensivo válido. Defender gasta Ataque inmediatamente.
- La defensa tira el perfil completo del equipo sin sumar Base ofensiva y admite una sola Amenaza: la disponible de la ronda o un dado personalizado d4–d20 para esa resolución.
- Empate anula el ataque; una defensa superior exige dedicar todo el Excedente a reposicionarse o contraatacar. El reposicionamiento usa una reserva separada y no gasta Movimiento.
- Rediseñada la ventana para móvil y escritorio: la Presión entrante desglosa visualmente dados de acción, arma, críticos, Amenaza y Base; el equipo defensivo usa tarjetas con imagen, perfil y rasgos; la Amenaza emplea opciones táctiles y dados d4–d20, sin mostrar valores `null`.
- Sustituida la tabla plana de resultados por tres indicadores temáticos y responsive: Defensa en azul acero, Presión restante en rojo y Excedente en dorado, con iconos ambientales, acento superior y números de mayor jerarquía.
- Rediseñada la tarjeta de arma de «Preparar ataque»: usa el arte real del catálogo o su recurso clásico, integra nombre, coste, perfil, alcance y rasgos sobre degradados legibles, y sustituye «contra» por un separador `VS`.

## 2026-09-05 — Revisión completa del interior de los modales de combate

- Se conserva el marco exterior y los botones principales aprobados por el usuario. El interior sustituye insignias, iconos decorativos y paneles azules/morados por tipografía contenida, separadores y dorado de selección.
- `CanvasCombatDetails.jsx` y su CSS comparten el desglose de presión, dados seleccionables, cartas de equipo, Amenaza y resultado entre preparación y las dos defensas. El arma atacante aparece ilustrada detrás de sus dados; las armas defensivas usan el mismo tratamiento panorámico de la carta aprobada.
- La Amenaza distingue sin amenaza, reserva y dado puntual; sus tamaños solo aparecen al elegir la opción personalizada. La preparación enemiga reutiliza el selector de reserva, sin introducir Amenaza personalizada ofensiva.
- La presión restante ocupa la primera jerarquía del resultado, con Defensa total y Excedente en una línea secundaria. Se mantienen las acciones y cálculos existentes. El desglose compartido incluye críticos legacy, Amenaza y penalización Arrojadiza; la forma del dado de Amenaza utiliza el perfil del atacante cuando está disponible.
- Corregida la superposición del título sobre el botón X y ampliada su zona táctil. Las acciones de Excedente se apilan por debajo de 380 px para evitar textos superpuestos.
- Validación: 36 pruebas de modal/reglas/estado superadas y compilación de producción correcta. Revisión de 21 escenarios de los componentes reales en 1440×1000, 390×844 y 320×640, con selección de dados, reserva/puntual, recepción, defensa, excedente y cancelación; sin errores de navegador ni desbordamiento horizontal del contenido.
- Capturas abiertas e inspeccionadas, incluida la resolución completa a 1280×720 con el cliente de la skill. Harness y evidencias en `output/combat-ui-review`; usa datos locales y sustituye únicamente el hook de imágenes de Firebase. Esta comprobación visual no verifica sincronización multicliente ni escrituras reales de combate.

## 2026-09-05 — Opciones de arma del selector de ataque

- Sustituidos los tres microcomponentes anteriores de cada opción: el coste usa ahora `Dices`, igual que la tarjeta del inventario; el daño adopta un rojo hierro más contenido; la antigua inicial del atributo desaparece y se muestra la lista real de rasgos.
- Los rasgos comparten una sola línea y se recortan con elipsis cuando el ancho se agota. Así siempre queda visible al menos el primero sin crear scroll horizontal ni desplazar el control de selección.
- Las opciones usan un borde más sobrio, imagen de 58 px, franja lateral en selección y una jerarquía tipográfica compacta. El selector móvil pasa de 200 px a un ancho máximo de 360 px limitado al 92 % del viewport.
- Añadida cobertura de render para coste, daño y rasgos. El harness de `output/attack-selector-review` verificó las tres opciones a 1280×720, 390×844 y 320×640, incluida selección, expansión y cancelación, sin errores de navegador ni desbordamiento horizontal.

## 2026-09-05 — Amenaza personalizada en ataques enemigos

- La preparación de un ataque enemigo reutiliza el selector completo de Amenaza: sin Amenaza, reserva actual cuando existe, o dado puntual d4, d6, d8, d10, d12 o d20 aunque la criatura no tenga una reserva configurada.
- `rollCanvasThreatDie` centraliza la elección para ataque y defensa. La reserva aporta su valor ya obtenido y queda consumida; la opción personalizada tira el dado elegido para esa resolución y conserva intacta cualquier reserva.
- El ataque pendiente guarda el dado y su número de caras para que la ventana defensiva explique correctamente de dónde proviene la Presión.
- Añadidas pruebas del cálculo de Amenaza vacía, almacenada y personalizada, además del flujo del modal sin reserva. Resultado focal: 38 pruebas superadas.
- La revisión visual cubre reserva y dado puntual a 1440×1000, 390×844 y 320×640. El harness confirma selección, d20 personalizado, confirmación y cancelación en 27 escenarios, sin errores de navegador ni desbordamientos.

## 2026-09-05 — Nueva geometría del d20

- Sustituida la antigua silueta hexagonal por las diez facetas triangulares separadas de la referencia, conservando el número centrado y las paletas de estado del combate.
- La misma construcción se aplica al dado ornamentado de acciones y al componente genérico para evitar representaciones distintas del d20 dentro de la aplicación.
- Validación: 16 pruebas focales correctas, incluidas geometría y modal de combate; 27 escenarios responsive sin errores ni desbordamiento y revisión visual del selector de Amenaza en móvil y escritorio.

## 2026-09-05 — Jerarquía visual de la defensa del jugador

- La antigua mención secundaria `CD N` se sustituye por una tarjeta de protección con el arte y nombre de la armadura equipada, un sello de CD dominante y una explicación breve de su efecto sobre la Vida.
- Cuando `Perforante` altera el valor, la tarjeta diferencia la CD base de la CD efectiva. El resultado mantiene visible `CD N` junto a la Presión restante, incluso al desplazarse por el contenido en móvil.
- Los dados de defensa se centran y pasan a controles con borde completo, acento superior, iluminación contenida y estados textuales `Disponible`/`En defensa`. El mismo componente usa `Seleccionado` cuando aparece en la preparación ofensiva.
- Validación focal: 16 pruebas correctas. El harness recorrió 27 combinaciones en 1440×1000, 390×844 y 320×640 sin errores de navegador ni desbordamiento horizontal; las capturas finales se inspeccionaron con y sin selección.

## 2026-09-05 — Serialización de ataques sin Amenaza

- Corregido el rechazo de Firestore provocado por `pendingAttack.threatDieSides: undefined`: el campo solo se crea cuando el ataque utiliza realmente un dado de Amenaza.
- La cola de ataques elimina además cualquier propiedad superior indefinida antes de incorporar el ataque al estado persistente.
- Añadida una regresión que encola un ataque normal con el campo indefinido y comprueba que no llegue a `pendingAttack`. Validación focal: 38 pruebas correctas.

## 2026-09-05 — Arte y proporción de la armadura defensiva

- El resolvedor compartido incorpora las armaduras locales del catálogo por nombre, por lo que `Armadura acolchada` y el resto de piezas clásicas muestran su arte aunque no guarden una URL explícita.
- La tarjeta de defensa reduce su altura y adopta la estructura horizontal de Presión entrante: datos y regla a la izquierda, imagen panorámica de fondo y CD en una columna derecha con divisor vertical.
- Validación: 16 pruebas focales correctas, incluida la resolución automática del arte. Revisión de 27 escenarios en 1440×1000, 390×844 y 320×640 sin errores de navegador ni desbordamiento horizontal.

## 2026-09-08 — Reglas y lore en las tarjetas del inventario

- La Forja separa ahora `Reglas y efecto` de `Lore` para armas, armaduras, habilidades, objetos y accesorios. Los registros antiguos conservan íntegra su descripción como texto mecánico y pueden incorporar lore sin migración destructiva.
- La tarjeta real del inventario presenta el efecto con tipografía directa y el lore como un fragmento editorial en serif cursiva, separado por una línea y un acento vertical de la rareza. El contenedor mantiene el scroll interno de las tarjetas fijas en PC.
- La búsqueda de la Forja y de la mochila incluye ambos textos. La serialización conserva las claves compatibles en español e inglés.
- La incorporación de equipo a una clase conserva el lore en la copia de inventario. Las copias anteriores que aún no lo contienen lo recuperan del catálogo actual por identificador o nombre, también en la vista del jugador.
- Los campos de la Forja y los textos finales de la tarjeta comparten Alegreya: peso medio para las reglas y cursiva para el lore. Sustituye el aspecto genérico de Lato sin sacrificar legibilidad en móvil.
- Validación: 10 pruebas focales correctas y compilación de producción satisfactoria. El harness `output/inventory-copy-review` verificó el componente real a 820×720, 390×844 y 320×640 sin errores de navegador ni desbordamiento horizontal.

## 2026-09-08 — Presentación y recogida del botín

- Petición: pulir los objetos del suelo y su recogida por tokens con una presentación propia de juego.
- Marcador compacto con arte de catálogo, apoyo sobre el tablero, rareza y nombre contextual; eliminados brillo difuso y marco facetado.
- Destinatario estable, anillo semántico verde y mensaje antes de soltar; confirmación temporal de entradas al inventario sin mutar datos del juego.
- Vista previa alcanzable con cursor, apertura/cierre por teclado, imagen alternativa y controles móviles dentro del panel.
- Validación: 95 suites / 465 pruebas existentes correctas; 23 pruebas focales posteriores, incluidas dos regresiones de la confirmación. Compilación de producción correcta. Harness de componentes reales en output/loot-review: hover, teclado, móvil, destino y caducidad de confirmación; no sustituye una sesión multijugador con Firebase.

## 2026-09-08 — Corrección visual del botín según capturas

- Objetos rectos y eliminado el verde de destino y confirmación.
- Aviso único de recogida con la geometría compacta, negro y oro del HUD. El nombre del objeto arrastrado se oculta sobre el token; el mismo aviso cambia de Soltar a confirmación sin + ni segunda línea.
- Regresión añadida para que un destino nuevo sustituya una confirmación previa, sin dos mensajes simultáneos.

## 2026-09-08 — Ataque inminente y selección defensiva

- Panel ofensivo alineado con la defensa: nombre del arma, composición compartida y sello numérico de la misma escala. Base fija alineada con las caras de los dados y operadores centrados.
- Eliminados los contenedores de tarjeta de los dados seleccionables; selección sobre el dado con desplazamiento corto, indicador y estado textual.
- Resultado con columna numérica común y explicación de defensa total y excedente.
- Sin capturas ni revisión visual por petición explícita del usuario. Validación mediante pruebas del modal y compilación.

## 2026-09-08 — Excedente defensivo funcional

- Restaurada la altura de defensa a 126 px; Presión entrante en rojo.
- Elección obligatoria de excedente para jugadores y enemigos: reposicionamiento o contraataque con arma equipada de alcance legal. El contraataque no tira dados ni crea otro ataque pendiente; se persiste la Vida del atacante y su pérdida en el registro compartido.
- Reserva de reposicionamiento acumulable, consumible sin gastar movimiento ordinario y visible en el contador del token, también en combates de prueba. La salida de Duelo no genera reacción de oportunidad en el motor actual.
- Animaciones compartidas desde combat_log: Contraataque y daño o Resiste, Bloqueo Perfecto con empate y ráfaga de Reposicionamiento.
- Añadidas regresiones del runtime, selector y animaciones. Sin capturas según petición del usuario.

## 2026-09-08 — Equipo defensivo y CD enemiga visible

- Dados de preparación centrados. Arma defensiva con composición de armadura: ilustración, identidad, separación de rasgos y columna de tirada.
- La CD ya intervenía en resolveCanvasAttackDamage; faltaba en la interfaz enemiga. Ahora muestra CD base/efectiva y daño previsto, recalculados con el mismo resolvedor del runtime.
- Regresión: 13 de Presión menos 2 de defensa deja 11; contra CD 5 muestra 2 bloques de Vida. Sin capturas por petición del usuario.

## 2026-09-08 — Botón contextual de defensa activa

- Eliminado el par ambiguo «Recibir ataque» + «Defender».
- El mismo botón pasa a «Confirmar defensa» cuando el enemigo tiene equipo defensivo seleccionado y ejecuta equipo/Amenaza; sin defensa elegible conserva «Recibir ataque».
- Actualizada la regresión del modal.

## 2026-09-08 — Selección reversible del equipo defensivo

- Restaurado el color rojo del botón de acción.
- La primera arma se muestra seleccionada por defecto, pero se puede desmarcar pulsándola de nuevo o sustituir por otra; el botón cambia a «Recibir ataque» cuando no queda ninguna seleccionada.
- Añadida regresión de marcado, cambio y desmarcado del arma defensiva.

## 2026-09-08 — Señal visual de equipo defensivo seleccionado

- Simplificada la tarjeta seleccionada: una única marca ✓ circular en la esquina, sin barra lateral ni marco interior.
- Las tarjetas siguen siendo botones accesibles y conservan el foco visible; no cambia la lógica de selección ni el tamaño de la tarjeta.

## 2026-09-15 — Copias físicas e indicador sutil de manos

- El equipamiento Roguelite distingue plantilla y copia física; una misma instancia no puede ocupar dos manos ni dos conjuntos, mientras dos copias iguales sí permiten combatir con doble arma.
- Tras la revisión visual, las ranuras recuperan los rótulos discretos `HÁBIL` y `TORPE`. Izquierda/derecha deja de mostrarse como texto visible.
- El selector representa la ocupación con dos manos inclinadas en V: cada mano se ilumina de forma independiente y las armas a dos manos encienden ambas.
- Las tarjetas del inventario eliminan las etiquetas textuales de copia/ubicación y solo muestran el indicador de manos cuando esa copia está equipada.
- Pruebas focales: 25 correctas para selector, tarjetas, armas a dos manos, copias repetidas y conjuntos independientes.
- Revisión visual completada con el componente real a 1366 y 390 px: selector y mochila sin errores de navegador ni desbordamiento horizontal; el cliente automatizado de juego confirmó el estado esperado.
- Validación final: 98 suites correctas, 494 pruebas superadas y 1 omitida; `npm run build` compila correctamente.

### Revisión del indicador de copias

- Eliminada definitivamente la fila textual `Copia N de N · Libre` del cuerpo de la tarjeta.
- Las repeticiones se comunican con `Layers2` y el total, junto al indicador independiente de manos; una copia libre no añade ningún texto de estado.
- Reubicados los indicadores de copias y manos en un único grupo gráfico, sin fondo ni rótulos, en la esquina inferior derecha del cuerpo de la tarjeta. La cabecera queda reservada para arrastrar o eliminar.
- Revisión visual repetida a 1366 y 390 px con dos dagas físicas: composición estable, sin desbordamiento ni errores de navegador.

### Integración visual de manos y controles

- `TORPE`, `HÁBIL` y `OCUPADA` abandonan la placa rectangular y se integran en la esquina de la ilustración mediante un fundido oscuro, una línea fina semántica y texto con sombra contenida.
- La acción de desequipar deja de ser un botón rojo flotante: ocupa el remate opuesto de la imagen, permanece discretamente visible y refuerza su estado al pasar el cursor o recibir foco.
- El indicador de manos ya no acumula opacidad en sus contenedores. La mano inactiva conserva lectura tenue y la activa gana trazo, luz y contraste para seguir distinguiéndose en pantallas oscuras o poco contrastadas.
- Revisión visual del componente real a 1366 y 390 px: los remates se funden con arte claro y fondo oscuro, la X permanece localizable y la mano activa mantiene una lectura inequívoca. El harness y el cliente automatizado no registraron errores ni desbordamiento horizontal.
- Validación final: 98 suites correctas, 494 pruebas superadas y 1 omitida; la compilación de producción termina correctamente.
- Refinada la acción de desequipar tras la revisión: desaparece el guion lateral, la `X` pierde dureza y el oscurecimiento pasa de una cuña marcada a un halo radial más amplio y transparente, integrado con el arte.
- Ajuste comprobado a 1366 y 390 px sin errores ni desbordamiento; las 11 pruebas focales pasan y el build de producción compila correctamente.
- `HÁBIL`, `TORPE` y `OCUPADA` adoptan el mismo halo radial suave de la acción de desequipar: desaparece también su guion y el texto queda integrado directamente en la esquina del arte.
- Corregido el conector de armas a dos manos: la ranura bloqueada dirige ahora la línea hacia la ranura propietaria, tanto desde la izquierda hacia la derecha como en el caso inverso.
- Verificación final en los conjuntos I y II a 1366 y 390 px: el conector cruza el hueco interior en la dirección correcta, los rótulos se funden con el arte y no hay errores ni desbordamiento. Las 12 pruebas focales pasan y el build compila.

### Defensa pasiva de armaduras

- El documento maestro establece que la armadura aporta principalmente la CD, que cada múltiplo completo de CD en la Presión restante cuesta un bloque de Vida y que ciertas piezas neutralizan un rasgo ofensivo de forma permanente mientras estén equipadas.
- La armadura equipada sustituye `Defensa: N` por una lectura compuesta: escudo `CD N`, regla `1 bloque cada N de Presión` y protección explícita `Neutraliza ...`; `Conmocionante` se interpreta defensivamente como `Neutraliza Conmoción`.
- La `X` de armaduras reutiliza exactamente el fundido radial discreto de las armas y el selector pasa de `Defensa` a `CD`.
- Revisión visual completada con el componente real a 1366 y 390 px, incluida la apertura del selector: composición estable, sin errores del navegador ni desbordamiento horizontal.
- Validación final: 98 suites correctas, 496 pruebas superadas y 1 omitida; la compilación de producción termina correctamente.
- Refinada la lectura de armadura: `CD` y su valor quedan contenidos dentro de la silueta del escudo, sin invadir su corona. Se elimina el escudo redundante de la fila inferior.
- La armadura muestra como máximo tres rasgos usando exactamente las etiquetas, colores y tooltips del glosario compartido por las armas; el cuarto rasgo se oculta para conservar la densidad de la tarjeta.
- Revisión visual repetida a 1366 y 390 px, con tooltip real activado por hover, sin errores de navegador ni desbordamiento horizontal.
- Validación posterior al refinamiento: 98 suites correctas, 496 pruebas superadas y 1 omitida; el build de producción compila correctamente.
- Microajuste del emblema defensivo: `CD` y el valor suben dentro del escudo, aumentando a la vez el aire vertical entre ambos.

### Sincronización en vivo de clases en preparación

- El catálogo maestro ya llegaba mediante listeners de Firebase, pero la ficha abierta ignoraba sus cambios en cuanto el jugador tenía un borrador local de preparación.
- Las clases sin aventura activa fusionan ahora cada actualización de plantilla con el borrador personal: la pool, reglas y presentación se refrescan sin cerrar la ficha, mientras manos, talentos, habilidades y demás selección personal se conservan.
- Antes de reconciliar el equipo se liberan las identidades efímeras de preparación; así una copia sigue equipada si la plantilla conserva ese objeto, aunque la nueva pool haya rematerializado sus instancias.
- Las runs activas no entran en esta fusión de preparación y mantienen el documento personal de la aventura como fuente de verdad.
- Prueba de integración añadida: con una espada ya equipada, el máster añade un arco; el arco aparece en la ficha abierta y la espada continúa equipada.
- Validación final: 98 suites correctas, 497 pruebas superadas y 1 omitida; el build de producción compila correctamente. La regresión visual del mazo no registra errores de navegador.

## 2026-09-17 — Banda de nombre del puntero compartido

- Petición: probar un nombre que nazca detrás del rombo del puntero, inspirado en una banda enrollada, conservando el color individual y omitiendo la pieza inferior de la referencia.
- Primer corte: rombo ligeramente reforzado por delante de una banda negra compacta con la tipografía existente y un remate plegado en el extremo derecho.
- La primera captura mostró que el rombo perdía jerarquía frente a la banda; se aumentó a 18 px para recuperar la proporción dominante de la referencia sin agrandar el nombre.
- Revisión visual final con Máster, un nombre corto y uno largo sobre la cuadrícula: banda legible, rombo por delante, pliegue derecho estable y sin pieza inferior. El cliente de playtest no registró errores; prueba focal y build correctos.
- Corregida una excepción al mover con `Ctrl` antes del primer ping: el estado local `null` ahora se trata como una colección vacía. Añadida regresión específica.
- Retirado el pliegue del extremo derecho: el nombre queda en una banda rectangular limpia.
- Separada la presencia del cursor de la vida de sus pings. Soltar `Ctrl`, salir del Canvas, perder foco u ocultar la pestaña marca el cursor como oculto y conserva en Firestore las ondas activas hasta su caducidad individual; después se elimina el documento efímero.
- Tras detectar una regresión de sincronización entre clientes, el cursor recupera su documento efímero original y cada ping pasa a un documento temporal independiente en `sharedPings`. El cursor vuelve a actualizarse y borrarse en tiempo real sin poder cancelar las ondas ya iniciadas.

## 2026-09-17 — Edición de imagen desde la biblioteca de clases

- El botón de imagen de la tarjeta abre ahora la ficha directamente en modo de encuadre, reutilizando el editor de portada/avatar, zoom, desplazamiento, guías y sustitución de archivo.
- Las clases sin imagen muestran una acción explícita para seleccionar el archivo, evitando un editor vacío sin controles.
- La regresión de biblioteca confirma que el botón abre el editor con modos Portada/Avatar y una acción de guardado habilitada. El cliente visual alcanzó la pantalla inicial; la navegación automatizada de máster quedó detenida esperando la carga de fuentes, por lo que la vista autenticada se cubre con el componente real bajo prueba.

## 2026-09-17 — Estado Oculto y visión por Team ID

- Sustituido `Ensordecido` por `Oculto` en los estados por defecto, selector, sincronización de ficha y tracker heredado. La lectura de `status_effects_config` descarta el ID antiguo y añade el nuevo aunque Firebase conserve una configuración previa.
- Centralizada la regla del Canvas: un jugador accede a la visión de sus tokens controlados y de los tokens con el mismo `Team ID`, pero el equipo no concede control.
- Los tokens ocultos quedan fuera del render, máscaras de visión, selección, objetivos, efectos flotantes y cronología para espectadores sin acceso. El máster conserva sus tokens sin controlador, pero no ve los controlados exclusivamente por jugadores.
- Regresiones focales: 10 pruebas correctas para estado, equipo, control separado, visibilidad de jugador/máster y actualización de visión; `npm run build` compila.
- Revisión visual mediante harness local sin fuentes externas: aliado ve el token oculto, rival y máster no; ningún estado registra control por Team ID. El cliente de juego no emitió errores. La app completa continúa bloqueando la captura automática mientras espera fuentes remotas.
- La primera batería completa detectó una importación prohibida desde el núcleo compartido hacia Canvas; la regla pura se trasladó a `tactical-shared` y permanece activada únicamente fuera de Board mediante `isBoardMode`.
- Validación final: 105 suites correctas, 519 pruebas superadas y 1 omitida; `npm run build` compila correctamente.

### Detección, colisiones y representación mágica de Oculto

- Los tokens visibles para propietario o aliados muestran ahora una distorsión translúcida con dos ondas desfasadas y un barrido refractado; se conserva el indicador lateral de estado existente.
- Añadido al Canvas el toggle local del máster `Mostrar ocultos`. Permite inspeccionar todos los ocultos como siluetas no interactivas y no altera estado, permisos ni detección.
- La detección de `Oculto` recorre el trayecto casilla por casilla y compara las celdas ocupadas completas, incluyendo criaturas Grandes. Funciona al mover cualquiera de los dos bandos y detiene la ruta en el primer contacto hostil.
- La previsualización de ocupación excluye enemigos ocultos. Tras el contacto se revela primero y se recalcula después: una Formación completa bloquea la entrada, conserva la última posición válida y gasta el paso; una casilla que admite Duelo acepta la entrada.
- La revelación de estado se persiste de inmediato sin confirmar por accidente una posición pendiente. La confirmación de movimiento acepta la instantánea ya revelada para evitar que el runtime restaure un estado antiguo.
- Un enemigo oculto no puede seleccionarse como objetivo directo; los aliados sí conservan acceso. El atacante pierde `Oculto` únicamente después de resolver el ataque. Queda disponible la regla pura `actionRevealsHidden` para acciones futuras con `revelaOculto`; mover normalmente no revela salvo contacto.
- Revisión visual con el cliente de juego: toggle apagado sin pistas; toggle encendido con token translúcido, tres frentes de onda legibles e indicador lateral. El estado textual confirmó que la inspección no muta `Oculto` y no aparecieron errores de navegador.
- Validación final: 106 suites correctas, 527 pruebas superadas y 1 omitida; las pruebas focales de ocultación/movimiento/ataque pasan y `npm run build` compila correctamente.
- TODO futuro: cuando se incorporen acciones de Canvas distintas de ataque, hacer que su resolvedor consulte `actionRevealsHidden(action)` después de resolverlas.

### Revisión visual de Oculto: efecto Fog

- Sustituidas las ondas violetas por una interpretación CSS del efecto `16-Fog.gif` de TokenMagic: tres bancos de bruma con recorridos, escalas y velocidades independientes más un velo irregular muy tenue.
- El retrato oculto queda parcialmente desaturado y translúcido. Se retiró el primer halo uniforme porque parecía una burbuja; el acabado final concentra la niebla dentro de la silueta sin introducir recursos remotos ni modificar el icono lateral.
- Revisión visual sobre una ilustración real y comparación de estados con el toggle del máster. El token normal conserva contraste y el oculto se reconoce por la bruma gris móvil.
- Validación final: 106 suites correctas, 527 pruebas superadas y 1 omitida; el cliente de juego conserva `hiddenStateMutated: false` y el build de producción compila correctamente.

### Recorte continuo del Fog y coste real del descubrimiento

- El Fog queda recortado dentro del retrato (`2px` en tokens circulares), por debajo del aro exterior de selección. Se retiraron `backdrop-filter` y los modos de mezcla que hacían variar el brillo al seleccionar.
- Las tres capas recorren órbitas lineales cuyos fotogramas inicial y final son equivalentes, con duraciones y retrasos negativos distintos. No existe salto de reinicio ni pausa de `ease-in-out` al completar el ciclo.
- Descubrir un enemigo antes de entrar ya no cobra la casilla fallida: `spentCost` cuenta únicamente los pasos anteriores realmente recorridos. Si la casilla admite entrada, sí se cobra y se forma Duelo; en ambos casos la ruta se detiene al descubrir.
- La composición de Formación usa ahora la lista visible para cada espectador. Un enemigo no ve desplazarse al miembro visible por culpa de su compañero oculto; al revelarse, ambos recuperan inmediatamente la distribución normal.
- Añadidas regresiones para choque en el primer paso (coste 0), choque tras dos casillas válidas (coste 2), criatura Grande y ocultación del desplazamiento de Formación.
- Validación final: 106 suites correctas, 529 pruebas superadas y 1 omitida; el build de producción compila correctamente y la revisión visual confirma que el Fog permanece dentro del retrato incluso con el token seleccionado.

## 2026-09-18 — Rebote del puntero al soltar Ctrl

- El salto no procedía del ping: al limpiar `localPointer`, el snapshot propio de `sharedPointers` dejaba de excluirse durante los milisegundos que Firebase tardaba en confirmar `deleteDoc`, por lo que reaparecía en su última coordenada publicada.
- El actor local se excluye ahora siempre del canal remoto. Mientras Ctrl está pulsado se representa con el estado local inmediato; al soltarlo desaparece sin esperar a la red y las ondas independientes continúan.
- Añadida una regresión que conserva deliberadamente el documento remoto propio durante el borrado pendiente y confirma que no se vuelve a renderizar el cursor.
- Revisión visual con el cliente de juego: con `ownRemoteEchoCount: 1` y borrado aún pendiente se mantienen `visibleCursorCount: 0` y el ping activo, sin errores de navegador.
- Validación final: 106 suites correctas, 530 pruebas superadas y 1 omitida; `npm run build` compila correctamente.

## 2026-09-19 — Uso genérico de objetos y colocación de áreas

- Añadidos los núcleos puros `ItemUseSystem` y `AreaPlacementSystem`. El primero encadena fases declarativas y el segundo resuelve huella, snap, alcance Chebyshev, límites y validadores personalizados sin depender de ningún objeto.
- `Bomba de humo` queda descrita como una receta: seleccionar dado, colocar área, confirmar, consumir recursos y resolver efectos. Su plantilla es rectangular 2×2 y permite alcance 0 sobre la propia casilla.
- Primeras regresiones focales: 7 pruebas correctas para encadenado configurable, validación de fases, detección de objeto, snap 2×2, cuerpo a cuerpo, fuera de alcance/límites y creación de áreas persistentes.
- Pendiente en este bloque: conectar el orquestador React al HUD/viewport, commit atómico, visual de Humo, reglas derivadas de Oculto y selector del máster.
- Integrado el flujo completo en el HUD: selector de dado con la estética y dimensiones de Correr, plantilla 2×2 con alcance visible, recolocación/cancelación, confirmación explícita y soporte de `Escape`. Jugadores gastan dados de acción y enemigos gastan Amenaza.
- El commit final valida control y disponibilidad, consume dado y objeto, limpia cinturón/equipables, persiste la run y crea la zona en el mismo cambio optimista. El arrastre `Soltar objeto en mapa` no se ha reutilizado ni alterado.
- `Humo` es ahora un tipo de área del máster y una fuente ambiental de `Oculto` mientras un token la solape. Conserva una representación de bruma animada alineada 2×2 y las zonas creadas por jugadores declaran borrado exclusivo del master.
- Revisión visual del flujo real mediante harness: selector → plantilla válida 4/6 → confirmar/recolocar/cancelar → zona persistente. El estado textual verificó inventario 1→0, dado disponible→gastado, efecto `oculto` y `deletableBy: master`; la pasada final no registró errores de navegador.
- Validación final: 110 suites correctas, 549 pruebas superadas y 1 omitida. El build de producción compila correctamente; los avisos de `act(...)`, Firebase y `window.alert` proceden de pruebas heredadas que ya terminan en PASS.

### Corrección: Humo reutiliza exactamente el Fog de Oculto

- Eliminadas las animaciones y capas propias `canvas-smoke-zone__bank` que diferenciaban visualmente la zona del estado `Oculto`.
- Primer intento ya sustituido: `HiddenFogEffect` compartía las mismas capas CSS entre token y área, pero seguía siendo una aproximación visual y no el preset procedural solicitado.
- Se conserva únicamente el borde, división 2×2 y rótulo funcional de la zona; no existe un segundo efecto de bruma.
- Añadida regresión que compara ambas salidas y prohíbe que vuelva a aparecer `canvas-smoke-zone__bank`.
- Primer ajuste descartado: dividir la zona en cuatro gradientes evitaba el estiramiento, pero seguía sin reproducir el preset real de TokenMagic.
- Corrección definitiva a partir de los archivos enlazados del preset `fog`: retirada la aproximación de gradientes y órbitas CSS. `HiddenFogEffect` aloja ahora un canvas WebGL común para token y zona, configurado con color negro, densidad `0.65`, dimensiones `1×1` y tiempo a velocidad `2.2`.
- Tras la autorización expresa para adoptar GPL v3, el fragment shader `innerFog` de TokenMagic se incorpora literalmente desde la revisión `0999bb9f2f4d4b5e41135913a67bc73a4fc2cc1d`. Se añadió la licencia GPL v3 completa, atribución y procedencia; el adaptador WebGL suministra `uSampler` y el tiempo en milisegundos como hace la animación `move` original.
- Revisión visual en dos fotogramas separados: token y zona usan el mismo campo procedural normalizado y el patrón cambia con el tiempo; el navegador no registró errores WebGL.
- Validación final: 110 suites correctas, 551 pruebas superadas y 1 omitida; el build de producción compila correctamente.
- Revisión posterior con el shader GPL literal: el Fog muestra ahora las nubes suaves y contrastadas del preset original en el token y en la zona continua 2×2. Ambos canvas obtienen contexto WebGL sin fallback ni errores.
- Verificación de procedencia: el GLSL local es idéntico al archivo de TokenMagic fijado y comparte SHA-256 `6979adfb0bc6ca25f7aa51afe167f5271a1355548b6ad1e68603eafe617565aa`.
- Validación GPL final: 110 suites correctas, 552 pruebas superadas y 1 omitida; `npm run build` compila correctamente.


## 2026-09-19 — Rendimiento del Fog y visión aislada del humo

- Petición: aligerar varias zonas y entrada/salida de tokens, ralentizar la nube y aplicar visión aislada con excepciones de control/equipo, perspectiva seleccionada y niebla de guerra.
- Sustituidos los contextos y compilaciones por instancia por un renderer WebGL compartido, con snapshots por preset, precalentamiento ocioso, resolución 128×128 y límite de 24 actualizaciones/s. No se cargan ni suben retratos a GPU al entrar. Se detiene el bucle sin suscriptores, fuera de pantalla o con pestaña oculta.
- Velocidad 0.75; GLSL vendorizado intacto. Las copias 2D se componen sobre el retrato existente.
- Caché por snapshot de escenario para zonas, pertenencia, equipos y perspectivas. La selección fuerza visión local; la vista general combina controlados/equipo y las piezas propias del máster. El toggle de inspección conserva su excepción.
- Máscara inmediata de humo tanto en la niebla como sobre los resplandores; las fuentes internas se recortan a la zona. Sin niebla se conserva el entorno. Rayos/indicadores de objetivos respetan visibilidad.
- Separado el humo ambiental de la detección por contacto y de la prohibición de atacar a un Oculto explícito: permite ataques dentro y bloquea ataques a través de la frontera.
- Añadidas nueve regresiones de visión/niebla/movimiento. Primera validación completa: 111 suites, 561 pruebas correctas y 1 omitida; build compilado.
- Harness local con el viewport real en output/smoke-performance-review: 25 zonas/30 canvas visibles conservan 1 contexto y 2 compilaciones (vértice/fragmento), alrededor de 40 llamadas al shader/s entre los dos presets. Cruce, retirada y reposición de humo no recompilan. Capturas verificadas con/sin niebla y viewport móvil con CPU 4×; sin errores de navegador. No se ha medido en un teléfono físico.
- Validación final tras snapshots por preset y caché de equipos: 111 suites, 561 pruebas superadas y 1 omitida; producción compilada correctamente. Repetida la revisión visual y la prueba de 25 zonas sin errores, con pausa/reanudación verificadas al ocultar/mostrar los canvas. Sin tareas pendientes dentro del alcance solicitado.


## 2026-09-19 — Correcciones de humo tras capturas del usuario

- Las capturas muestran dos problemas reales que el fixture anterior no detectaba: la máscara extra ocultaba la nube como un bloque negro desde fuera y encerraba la vista dentro de un rectángulo; el renderer trataba todos los ocultos como siluetas pasivas al activar el toggle del máster.
- Eliminado el negro rectangular y el recorte de fuentes a la zona: el entorno usa el radio/degradado y las sombras normales; el aislamiento sigue aplicado a los tokens y al targeting. La nube se reconoce desde fuera dentro de visión normal.
- La visión exclusiva dentro del humo aplica bruma al 20 % sobre retratos a contraste normal. `Oculto` explícito conserva su efecto. Retirada la transición de opacidad de 500 ms en tokens Canvas y sustituido useEffect por useLayoutEffect para copiar la textura antes de pintar; las fichas circulares no vuelven a cargar una máscara de imagen.
- Precarga acotada de retratos de residentes (cuatro solicitudes simultáneas, sin duplicados ni reintentos en cada movimiento). Su visibilidad lógica no cambia.
- Corregidos el bloqueo del toggle y la pérdida de selección al mover una ficha de jugador como máster: la limpieza y los observadores consultan la perspectiva seleccionada.
- Nuevas regresiones para máscara, intensidad y movimiento mediante handlers reales de ratón/táctil; tests de precarga. Fixture output/smoke-followup-review usa CanvasViewport y createSceneItemRenderer reales. Comprobados arrastres consecutivos de fichas propias y de jugador, vista externa/interna y móvil con CPU 4×. Un contexto WebGL, dos compilaciones, sin errores. Capturas revisadas: nube legible desde fuera, campo radial más amplio desde dentro y retratos claros.
- Validación final de la corrección: 113 suites correctas, 572 pruebas superadas y 1 omitida; build de producción compilado. Cliente de juego ejecutado y capturas completas verificadas con el renderer real; sin errores de navegador. Prueba móvil simulada, no realizada en teléfono físico.

## 2026-09-19 — Velo exterior del humo al 30 %

- Añadida una cobertura del 30 % en la máscara existente de niebla cuando todos los observadores están dentro del humo. Se compone con el degradado radial sin revelar nuevas zonas; los interiores compartidos se recortan después y mantienen su claridad. No añade efectos WebGL ni modifica la visibilidad de tokens.
- Actualizada la regresión de la máscara para comprobar la intensidad parcial solicitada.
- Verificación: 12 regresiones de visión correctas y revisión visual con el viewport/renderizador reales; exterior atenuado, interior claro, tokens exteriores ocultos y arrastre operativo. Cliente de juego y prueba de navegador sin errores.

## 2026-09-19 — Velo del 50 % con entrada y salida progresivas

- Aumentado el velo exterior a 50 %. El rectángulo SVG permanece montado y transiciona fill-opacity durante 450 ms, tanto al entrar como al salir, al eliminar la última nube y al activar la excepción del máster. La animación revierte desde su valor actual sin añadir bucles JavaScript. Movimiento reducido desactiva la transición.
- Se conserva la visibilidad inmediata de tokens y el recorte limpio del interior.
- Verificado: 12 pruebas de visión correctas. Navegador real: entrada y salida con valores intermedios, intensidad final 0.5/0, inversión rápida estable y movimiento reducido inmediato; tokens ocultos desde el primer cambio. Cliente de juego ejecutado, captura revisada y sin errores de navegador.

## 2026-09-19 — Pestaña de combate del máster

- Sustituido el pulsador redondeado con flecha por MasterCombatHUDLauncher: placa SVG con biseles recortados, doble grabado tenue, dorado NOMA, símbolo de combate y etiqueta compacta Cinzel. Sin desenfoque, resplandor ni gradientes. Se conserva la misma acción de apertura y ubicación central inferior.
- Área táctil 176×50 en móvil y 196×56 en escritorio, margen seguro inferior, foco de teclado, estados de presión/hover y movimiento reducido.
- Verificado con el componente real y CombatHUD: tamaños 1440×900, 390×844, 320×568 y 844×390; apertura con Enter y toque, cierre/reapertura y sin errores de navegador. Cliente de juego ejecutado; capturas de escritorio y móvil revisadas en output/master-hud-launcher-review. Build de producción compilado correctamente.

## 2026-09-19 — Apertura compacta y plegado discreto del HUD

- Reducidas las espadas a 15 px y la apertura a 176×50 px en escritorio / 160×48 en móvil.
- Añadido MasterCombatHUDCollapse: muesca de 34×25 px con área táctil real 44×44, una flecha pequeña y sin texto. Se integra al lado de las categorías mediante el slot opcional collapseControl, sin acoplar CombatHUD a un modo concreto; eliminado el antiguo botón fijo inferior. El estado vacío usa el mismo cierre.
- Pruebas de navegador a 1440, 390, 320 y 844 px: apertura, plegado, reapertura, Enter y toque correctos. Cliente de juego y revisión de capturas realizados, sin errores de navegador. 13 pruebas focales de CombatHUD y límites entre modos correctas.

## 2026-09-19 — Bordes continuos y controles alineados del HUD

- Simplificada la apertura a una única flecha hacia arriba, sin espadas, etiqueta ni marcos SVG recortados. Tamaño 56×48 px y borde continuo con el fondo y dorado del HUD.
- Integrado el cierre dentro de la barra de categorías: comparte el borde exterior, fondo y altura de Acciones, Clase y Objetos; área táctil mínima 44×44 px. Se conservan foco visible, teclado, toque y área segura inferior.
- Verificación con componentes reales a 1440, 390, 320 y 844 px: alineación exacta con las categorías, apertura/cierre/reapertura y teclado/toque correctos, sin errores de navegador. Capturas revisadas y cliente de juego ejecutado. 13 pruebas focales correctas y build de producción compilado correctamente.

## 2026-09-19 — Altura del desplegador

- Elevado el botón de apertura 22 px: margen inferior de 32 px, igual al de las instrucciones rápidas del canvas, conservando el centrado y el área segura móvil.
- Verificado en navegador a 1440, 390, 320 y 844 px, con apertura/cierre, teclado y toque correctos; sin errores. Cliente de juego ejecutado y captura móvil revisada.

## 2026-09-19 — Cinturón automático al recoger

- addCanvasLootToInventory asigna objetos compatibles al primer hueco habilitado y vacío; respeta capacidad explícita, capacidad heredada, copias e inventario completo. No sustituye equipo ni amplía el cinturón. Los enemigos mantienen su sistema de equipo sin cinturón.
- Compartido resolveBeltSlotCount con LoadoutView y reutilizada la clasificación de la aventura. Se actualizan loadout, lista equipada y marcas de la copia adquirida en una sola actualización, usando la persistencia existente.
- Verificación: 5 suites, 81 pruebas correctas, incluidas capacidad, categorías incompatibles, persistencia de copias y cambio/desequipado manual. Build compilado correctamente. Recogida real y aparición en CombatHUD verificadas en navegador a 1440 y 390 px; cliente de juego ejecutado y captura móvil revisada, sin errores de JavaScript.

## 2026-09-19 — Dados de prueba para objetos fuera de combate

- Añadida preparación explícita de recursos al iniciar ItemUseSystem: tiradas temporales del perfil del token, 3d6 como fallback o amenaza del enemigo. Permanecen estables durante el selector y se renuevan al comenzar otro intento. Se indica Dados de prueba en el HUD.
- Confirmar fuera de combate valida el dado temporal, consume la copia disponible y persiste los cambios de inventario y el área con safePersistItems. No escribe canvasCombat ni canvasPracticeCombat. Rechaza recursos caducados, fichas ajenas y objetos desaparecidos. Preparación de combate y combate activo mantienen recursos reales.
- Pruebas: 6 suites / 55 tests correctos (flujo completo real de los hooks, alcance, consumo único, cancelación, renovación, transición de escena/combate, permisos y regresiones de combate). Build compilado correctamente. Dos lanzamientos consecutivos con hooks, HUD, plantilla y renderizador reales a 1440 y 390 px (toque), sin errores de navegador. Capturas revisadas tras esperar la apertura del selector; cliente de juego ejecutado. Persistencia de backend simulada en el fixture.

## 2026-09-19 — Trayectoria y colocación táctil de humo

- Añadida curva cuadrática entre borde del token renderizado y centro de plantilla, con distancia/alcance sobre el arco e indicador central conservado. Trazo SVG sin escalado y etiquetas con zoom compensado; colores dorado/rojo según validez y sin animación continua.
- Separados controles de la capa de mundo: barra de pantalla fija, botones de 48 px con texto y cancelación disponible desde el inicio. El HUD se aparta durante colocación/confirmación y vuelve después.
- Captura de eventos en CanvasViewport para colocar incluso encima de fichas: arrastre de un dedo actualiza la vista previa y fija al soltar, dos dedos delegan zoom sin colocar al terminar. Se suprime el clic sintético posterior. El ratón conserva paneo central/Alt y Escape cancela. Se evitan actualizaciones de plantilla dentro de la misma casilla sin cambios.
- Validación: 4 suites / 23 tests correctos, build de producción compilado. Navegador con CanvasViewport, hooks, HUD y controles reales a 1440×900 (zoom .3 y 1), 390×844 (.5), 320×568 (1) y 844×390 (2). Comprobados tamaño constante de etiqueta, controles dentro de pantalla, arrastre táctil, pinch, recolocar, cancelar, repetir y lanzar; sin errores. Cliente de juego ejecutado y capturas revisadas. Backend y manejador de zoom del fixture simulados; delegación de gestos verificada.

## 2026-09-19 — Confirmación coherente con CombatHUD

- Ajustado el panel de confirmación al ancho del bloque central de CombatHUD: hasta 672 px en escritorio y viewport menos 32 px en móvil. Mismos botones de 96/64 px, iconos de 32/18 px, separaciones, fondo, borde dorado y radios. Cabecera integrada superior con estado e indicación de uso.
- Verificado visualmente en escritorio y móvil; el navegador compara ancho y alto de ambos paneles en cinco combinaciones de viewport/zoom. Repetido el flujo de colocar, recolocar, pinch, cancelar y confirmar sin errores. Cliente de juego ejecutado. Cambio exclusivamente de presentación.

## 2026-09-19 — Objetos centrados en móvil

- La fila de Objetos usa márgenes automáticos en sus extremos para centrar 1–3 objetos tanto en móvil como en escritorio, sin recortar el inicio cuando hay desbordamiento. Se mantienen los tamaños de ranura y el desplazamiento horizontal.
- Verificado en navegador con 1, 2, 3 y 6 objetos a 320, 390 y 1440 px: centrado exacto y ambos extremos alcanzables. Cliente de juego ejecutado y captura móvil revisada.

## 2026-09-20 — Reglas de habilidades y equipo sin metadatos repetidos

- Eliminada la concatenación de Alcance/Rasgos en buildAbilityEntry. getItemRulesPresentation separa el pie legado, mantiene los metadatos accesibles y deja intacto el cuerpo de reglas. Se aplica a tarjetas, selector y descripción de habilidades equipadas.
- ItemRulesText ofrece extractos delimitados por frases cuando es posible y texto íntegro bajo Ver reglas completas, con estado accesible y área táctil. En el selector, lectura y equipamiento son botones independientes; la metadata se muestra en la cabecera.
- Validación final: 5 suites / 25 pruebas correctas. Build de producción compilado y fixture final compilado. Navegador con tarjetas y RogueliteTalentsPanel reales a 1200 y 390 px: limpieza del pie, reglas íntegras al desplegar, no equipar al leer, selección operativa; sin errores. Cliente de juego ejecutado y capturas revisadas.
## 2026-09-20 — Descripciones completas con scroll en tarjetas

- Restaurado el texto íntegro de armas y conjuros en RogueliteInventoryCard, usando el área de desplazamiento existente y eliminando el botón «Ver reglas completas» de estas tarjetas. Se conserva la limpieza de alcance/rasgos duplicados y el selector mantiene su presentación compacta.
- Validación: 15 pruebas correctas en 2 suites de inventario y resumen de clase. Fixture de navegador compilado y comprobado a 1200 y 390 px: texto completo, sin desplegable en tarjetas, scroll funcional en escritorio y selector operativo. Cliente de juego ejecutado y captura revisada.

## 2026-09-20 — Jerarquía de Daño, Alcance y Coste

- Petición: afinar los tres campos de las armas equipadas conservando el diseño apreciado por el usuario. Sustituida la línea apretada por una lista descriptiva: etiquetas Cinzel discretas, valores Alegreya, colores semánticos y separadores dorados tenues. Sin cambiar ilustraciones, bordes exteriores ni controles.
- Contenedor adaptable: tres columnas en cartas amplias y tres filas cuando el espacio interior baja de 190 px, evitando palabras partidas en móvil.
- Validación: fixture del LoadoutView real a 1366, 390 y 320 px, campos visibles sin desbordamiento y selector funcional; capturas revisadas y cliente de juego ejecutado sin errores. 13 pruebas de LoadoutView correctas.

## 2026-09-20 — Carta compartida para armas a dos manos

- Petición: mejorar la representación de un arma que ocupa ambas manos manteniendo la estética del equipamiento. Sustituidas la tarjeta bloqueada y la conexión entre dos paneles por una sola carta ilustrada que abarca ambas columnas. Línea inferior de agarre Torpe / A dos manos / Hábil con el indicador compartido de manos, sin resplandor.
- Se conserva el slot de origen para seleccionar o desequipar, así como la ocupación real y la independencia de conjuntos. Retirar el arma recupera las dos ranuras. Estado accesible con nombre de arma y ambas manos.
- Validación: 13 pruebas correctas; actualizadas las regresiones de dos manos y comprobada la retirada desde mano torpe. Navegador en 1366, 390 y 320 px para ambos slots de origen: selector, cambio de conjuntos, retirada y recuperación de ranuras; sin errores ni desbordamiento. Capturas revisadas y cliente de juego ejecutado.

## 2026-09-20 — Dos ranuras siempre visibles

- Corrección del usuario: no quiere fusionar las ranuras; quiere ver siempre la otra mano ocupada. Restauradas ambas tarjetas independientes y retirado el diseño panorámico. La mano de apoyo muestra la imagen atenuada, el nombre del arma, el indicador de dos manos y la marca Ocupada. Conexión fina con rombo centrado entre ambas cartas.
- Se conserva el bloqueo de la mano de apoyo y la retirada desde el slot original. Verificadas 13 pruebas y navegador a 1366/390/320 px con ambas orientaciones, cambio de conjunto, selector, bloqueo y retirada. Cliente de juego ejecutado y capturas revisadas.

## 2026-09-20 — Ataque vacío con coste 0

- La captura muestra un arma sin nombre, daño ni rasgos. Causa reproducida: el adaptador heredado recorría weaponSets y activeWeaponSet como si fueran objetos equipados, generando armas falsas. Ahora excluye metadatos y normaliza las manos del conjunto activo. También rechaza entradas sin nombre, arrays y primitivas no válidas durante la conversión.
- CombatHUD descarta ataques sin nombre en snapshots ya guardados. Se conserva el coste real del equipo válido.
- Regresiones: 3 pruebas nuevas fallaron antes del arreglo; después pasan las 21 pruebas de sincronización y HUD. Navegador a 1366/390 px comprueba que el equipo válido se muestra y confirma, que el ataque falso desaparece y que una lista solo contaminada queda vacía. Cliente de juego ejecutado y captura revisada.

## 2026-09-20 — Rediseño de ventanas de ataque y defensa

- Dirección: jerarquía de juego densa, fondo oscuro y oro existente, título contenido, ataque y CD en una cabecera de dos columnas en escritorio; pila compacta móvil. Se eliminan el aviso gigante, resplandores y cartas de selección sobredimensionadas.
- Resultado fijo junto a las acciones: bloques de Vida que se perderían, ataque, defensa, presión restante, CD y excedente. Se usa lifeLost del motor (incluido límite por Vida actual); diferencia entre presión anulada y presión insuficiente para causar daño. En defensa enemiga sin tirar se presenta como escenario si se recibe el ataque.
- Selección de armas en filas con ilustración, perfil y marca; Recibir ataque disponible directamente aunque haya equipo defensivo seleccionado. Excedente compacto, arma elegida visible y selector superpuesto para no desplazar los botones. Preparar ataque adopta la misma presentación del arma.
- Accesibilidad: diálogo modal, foco inicial/restauración, ciclo Tab contenido y recuperación del foco tras resolver una tirada. Selecciones aria-pressed y resultado anunciado al cambiar.
- Validación: 23 pruebas correctas de ventana y reglas; añadidas comprobaciones de cambio de daño previsto/excedente. 36 escenarios de navegador en 1440/390/320 px y horizontal 844x390; defensa, amenazas, selección, recibir, confirmar, contraataque y reposición. Sin errores ni desbordamiento; verificación de foco y capturas finales revisadas. Cliente de juego ejecutado.
- Build de producción final: compilado correctamente. Capturas y comprobaciones en output/combat-clarity-review.

## 2026-09-20 — Acabado de combate coherente con el equipamiento

- El usuario sigue percibiendo las ventanas como CSS genérico. Comparados los estilos con RogueliteInventoryCard y los selectores de RogueliteTalentsPanel: tipografía Cinzel/Lato/Alegreya, fondo #080c17, bordes discretos y selección contenida.
- Ajuste exclusivamente visual de CanvasCombatDetails.css: marco casi recto, títulos Cinzel espaciados, texto y números Alegreya, ataque/armadura como una franja ilustrada, filas de equipo menos encajonadas, controles oscuros sin grandes bloques de oro/rojo. El color distingue selección y peligro. Cálculo alineado en móvil incluso con etiquetas de dos líneas.
- Verificación con las fuentes cargadas desde los mismos enlaces de public/index.html: 12 vistas en 1280/390/320 px, sin desbordamiento y con pie accesible. Repetidos selección defensiva, cambio de arma, contraataque y reposición en los tres anchos. Cliente de juego ejecutado y capturas revisadas en output/combat-clarity-review/aesthetic-*.png. No cambia la lógica de combate.


## 2026-09-20 — Ajuste visual y recuperación del registro de combate

- Petición: recuperar títulos centrados rojos y confirmación roja, armas atractivas centradas, imagen del enemigo, quitar recepción directa mientras hay equipo seleccionado y rescatar el log detallado anterior sin revelar CD enemiga.
- Historial local: `03e9ede^:src/components/CanvasSection.jsx` contenía el esquema completo (attackerDice/defenderDice/defenderSteps, evadedDiceIds, efectos); el panel extraído por 03e9ede/b06ddf9 conserva DiceSvg y evasión/Elusión. El runtime Canvas escribía otro esquema reducido: corregida la causa, conservada la estética histórica.
- buildCanvasCombatLog guarda tiradas reales y procedencia, resultados y gasto, arma defensiva y de contraataque, bloques perdidos y diferencias de estados. CD/snapshots privados no se incluyen en nuevas entradas. attackThreatUsed conserva la Amenaza ofensiva aunque el defensor tire la suya.
- El listener estaba limitado a 3 entradas globales: ahora filtra scenarioId y ordena el historial de la escena sin necesitar índice compuesto. No reconstruye dados nunca almacenados. Las fechas pendientes del servidor usan clientTimestamp.
- Validación: 25 pruebas pasadas (modal, builder, panel, runtime de excedente), 36 escenarios responsive a 1440/390/320 px y apaisado 844×390, foco de teclado y selección/confirmación. Inspección visual con fuentes reales y cliente develop-web-game para el registro. Compilación de producción correcta. No commit ni despliegue.


## 2026-09-20 — Ataque dual y armas de inventario enemigas

- Petición: enemigos usan armas del inventario sin equipar y pueden combinar varias por una acción; jugadores combinan dos armas físicas de una mano del conjunto activo por exactamente dos dados visibles, según el texto adjunto.
- Reutilizados CombatHUD/modificadores, CanvasCombatActionModal, alcance/Duelo, dados/Crítico, presión/defensa/CD/excedente y registro existentes. canvasAttackSelection resuelve cada copia antes de unir rasgos ofensivos; no transfiere Duelista, no acumula Perforación y no combina conjuros.
- Confirmación mediante transacción Firestore: revalida control, armas, objetivo, perfiles y recursos; doble clic bloqueado, consumo y resultado compartidos en una operación. Cancelación gratuita solo durante preparación.
- Ajuste cambia un dado comprometido antes de defensa, devuelve el original y conserva ambas tiradas de arma. Registros con identidades de cada copia y dado, críticos vinculados y modificadores separados; no añaden CD pública.
- Validación inicial: 78 tests/9 suites, 12 flujos completos en navegador con runtime real y Firestore simulado (1280, 390, 320 y 844x390), capturas inspeccionadas, compilación de producción correcta. Últimas comprobaciones amplían cobertura a identidad de clase y procedencia de modificadores.
- Pendiente por respuesta explícita del usuario («Luego te respondo»): qué arma determina «un dado de arma» de Furia con perfiles distintos. No elegir el mayor ni duplicar perfiles; tampoco introducir dual + Barrido o nuevas reglas de oportunidad. No commit ni despliegue.

- Verificación final: 81 tests/9 suites correctos, 12 flujos completos de selección → preparación → confirmación → defensa → log (Firestore simulado) sin errores de navegador; revisadas capturas móvil/PC y cliente develop-web-game. Build de producción correcto; aviso preexistente de tamaño de bundle.
- Archivos de esta entrega: `src/features/canvas/combat/canvasAttackRules.js`, `canvasAttackSelection.js`, `canvasAttackAdjustment.js`, `canvasCombatState.js`, `useCanvasCombatRuntime.js`, `canvasCombatLog.js`; `src/features/canvas/components/CanvasCombatActionModal.jsx`, `CanvasCombatDetails.jsx`, `CanvasCombatDetails.css`; `src/features/canvas/rogueliteTokenSheetSync.js`; `src/components/CombatHUD.jsx`; `src/features/tactical-shared/components/TacticalWorkspaceShell.jsx`, `sidebar/CombatLogDetails.jsx`; pruebas `canvasDualAttack.test.js`, `dualAttackRuntime.test.jsx`, `canvasCombatLog.test.js`, `rogueliteTokenSheetSync.test.js`; README y este seguimiento. Harness/capturas locales en `output/dual-combat-review/`.


## 2026-09-20 — Reglas básicas v0.2.40 y oclusión del humo

- Petición activa: priorizar humo visible que bloquee como muro, Pesada, armadura sin durabilidad, Derribado/Cegado y doble Varita; aplazar automatizaciones de clase.
- SmokeOcclusion comparte la proyección de sombras de muros pero excluye la superficie de la nube de su propia sombra. Las sombras físicas siguen aplicándose. tokenVisibilityAccess comprueba intersección de segmento y agrupa zonas continuas en la caché de escena; overview/foco/revelado del máster conservados. Interior conserva el velo de orientación 50 % y retratos 20 %.
- canvasAttackSelection calcula coste antes de suprimir rasgos y rechaza combinar catalizadores para jugadores/enemigos. canvasArmorRules sustituye la protección legacy; elección mutable explícita, transaccional, una vez hasta preparar nuevo combate, desde Ronda. Las armaduras no se activan por estar en inventario ni requieren bloques.
- Cegado aplicado en legalidad de ataques/contraataques y revalidación al confirmar. Derribado deja atacar/defender, bloquea Sprint/movimiento/reposición; selector Levantarse reutiliza el panel de dados y permite Movimiento básico completo o un dado. Board conserva sus reglas. Conmocionado deja de ser alias de Derribado en estos controles Canvas.
- Contraataque usa las mismas neutralizaciones; opción de renunciar al excedente evita bloquear la resolución si no puede moverse ni alcanzar con un arma.
- Validación: compilación de producción correcta (aviso de tamaño de bundle existente); suite completa 122 suites/647 pruebas correctas, 1 omitida. Se actualizó la expectativa accesible antigua de Barrera arcana (su botón ya no incorpora la descripción) tras repetir el fallo aislado.
- Navegador: 12 flujos anteriores dual/múltiple/ajuste conservados; humo PC/móvil, entrada/salida gradual y movimiento reducido, sin niebla, retirada/reaplicación y 24 nubes con un único contexto WebGL. Capturas inspeccionadas y cliente de develop-web-game ejecutado. Harness usa Firebase simulado: no comprueba concurrencia en servidor real ni rendimiento en hardware móvil real.
- Artefactos: output/core-smoke-review y output/core-combat-review; logs output/core-all-tests.log y output/core-rules-build.log. Sin commit ni despliegue. Pendientes de próximas iteraciones: automatizaciones de clase expresamente aplazadas; Barrido con reparto, lanzamiento/recuperación física de armas y automatizaciones de estados más amplias no forman parte de esta pasada. La aclaración de Furia/At. furtivo dual está registrada en la conversación para cuando se aborden clases.

## 2026-09-20 — Nueva composición de las ventanas de combate

- Petición: rehacer la estética general de ataques/defensa por falta de composición y coherencia con NOMA; priorizar intuición, arte existente, PC y móvil, sin cambiar reglas.
- Dirección: ventana de equipo y decisiones en dos zonas. Una ilustración de referencia conserva protagonismo, opciones de arma en filas compactas con miniatura y selección clara, dados de acción con estados legibles. Cabecera centrada roja con identidad de ambos participantes. Ajuste comparte esta composición.
- Defensa: resultado (Vida perdida o ataque anulado) destacado junto al cálculo y la confirmación. Excedente y arma del contraataque agrupados en el pie. En móvil los controles de defensa preceden al detalle de la tirada; cuerpo desplazable y acciones accesibles. Selector inicial, modificadores y selector de rasgos reciben bordes/fondos coherentes solo en Canvas, sin afectar Board.
- Archivos: CanvasCombatActionModal.jsx, CanvasCombatDetails.jsx/css, CombatHUD.jsx, CombatModifiersPanel.jsx, expectativa de copy en CanvasCombatActionModal.test.jsx y README. Se conserva lógica de recursos, alcance, dados, daño, neutralizaciones y registro.
- Validación: suite completa 122 suites, 647 pruebas correctas y 1 omitida; tras ajustes finales de copy y accesibilidad, 29 pruebas/3 suites afectadas correctas. Compilación de producción correcta (aviso preexistente de tamaño de bundle). 36 escenarios responsive (1440x1000, 390x844, 320x640 y 844x390), 12 flujos completos dual/múltiple/ajuste con runtime real y Firebase simulado, cambio de arma defensiva/contraataque/reposición, teclado y selector/modificadores/rasgos sin errores de navegador. Cliente develop-web-game ejecutado y capturas inspeccionadas.
- Artefactos: output/combat-folio-review (capturas, checks, dual-checks, build.log y focused-tests.log). Verificación móvil por viewport de Chromium; no prueba física en teléfono ni sesión Firebase compartida. Sin commit ni despliegue.

## 2026-09-20 — Rechazo de la propuesta visual y restauración del selector

- El usuario rechaza el rediseño y pide detener implementaciones para acordar una dirección visual. No seguir iterando interfaces sin acordarla.
- Restaurados exclusivamente el selector de armas del HUD Combat y sus modificadores a su estado previo a la última propuesta: retiradas clases/overrides Canvas y variante añadida a CombatModifiersPanel. Se preservan los cambios funcionales anteriores de ataque dual/inventario enemigo.
- El selector del HUD Combat queda explícitamente excluido de futuros cambios estéticos salvo nueva petición del usuario.
- Las ventanas principales conservan por ahora la propuesta rechazada; pendientes de conversación, sin nuevos cambios estéticos. Validación dirigida de selector y modificadores correcta.

## 2026-09-20 — Dirección artística persistente y skills

- El usuario autoriza preparar herramientas y preferencias entre conversaciones de Codex. Prioriza sensaciones de juego RPG/JRPG medieval, personalidad, diversión, elegancia, efectos de interacción y comodidad móvil; no estética futurista.
- Instaladas en el perfil personal de Codex: impeccable 4.3.1 desde pbakaus/impeccable, commit f2c7051853848826aac2f4646581d62a732155ad, mediante Skill Installer; creada noma-art-direction con selección implícita permitida y alcance exclusivo NOMA. Ambas estructuras validadas. En Windows el validador de Impeccable requiere python -X utf8.
- Nuevo DESIGN.md como referencia visual canónica, PRODUCT.md con contexto y AGENTS.md enlazándolos para futuras tareas. Corregida ambigüedad de las reglas genéricas sobre glow y móvil. Copiadas las cinco capturas originales a docs/design/references para no depender de Temp. README actualizado.
- Elementos protegidos: selector de armas HUD Combat/modificadores restaurados. La propuesta de dos columnas sigue marcada como rechazada; lo siguiente es discutir una maqueta, no aplicar otro rediseño. Las referencias de juego no determinan reglas mecánicas ni autorizan automatizaciones.
- Impeccable se instala como apoyo; no se añadieron hooks ni dependencias al proyecto. Figma y Frontend Design no se instalan por no ser necesarios en esta fase. No se modificaron archivos de interfaz ni reglas durante esta configuración.

## 2026-09-20 — Prueba implementada solo en Preparar ataque

- El usuario autoriza probar una única ventana, corrige la maqueta generada y pide volver a los colores de Ataque inminente, evitar cajas, dados originales con elevación y luz inferior, rostros laterales fundidos y confirmación vinculada al dorado del HUD.
- Nueva presentación CanvasAttackPreparation.jsx/css, aislada mediante attack-preparation-frame. Reutiliza ActionDieSvg, imágenes reales de equipo y retratos normalizados del token. No modifica el selector del HUD, sus modificadores, defensa, ajuste o resolución.
- La extracción conserva estado/selección de dados, elegibilidad, selección múltiple enemiga, Amenaza, callback de confirmación y cancelación. No se añaden reglas ni automatizaciones. Footer accesible y cuerpo desplazable, hover solo en dispositivos adecuados y movimiento reducido.
- Verificación: 32 pruebas dirigidas correctas (modal, reglas y runtime dual); producción compila correctamente con aviso preexistente de tamaño del bundle. 28 escenarios de navegador con Firebase simulado: PC, móvil390 y320, horizontal844, teclado, selección/deselección, cancelación, busy, amenaza y armas múltiples. Cliente develop-web-game ejecutado por harness.
- Artefactos y revisión: output/prepare-attack-review, servidor local127.0.0.1:4213. La opinión estética del usuario sigue pendiente; no extender aún a otras ventanas. DESIGN.md recoge las nuevas preferencias explícitas. Sin commit ni despliegue.
- Cierre visual: cabecera y arma se compactan solo en escritorio con poca altura; 1280x720 verificado con dados y etiquetas visibles sin scroll inicial. Retratos del harness encuadrados desde capturas del usuario; producción sigue usando los del token. Revisión de alcance sin fugas de CSS a otras ventanas; conservada también la distancia actual en casillas. Capturas finales prepare-desktop-detail.png, prepare-mobile-detail.png y portátil.png; preview interactiva abierta en Codex.

## 2026-09-20 — Afinado de la preparación aprobada

- El usuario aprueba la mejora, animación de dados, retratos y especialmente el botón dorado. Pide acercar el arma a Equipables, disolver la separación de retratos/arma, simplificar el texto de selección y dar a la nota final tratamiento cursivo.
- Reutilizadas las clases noma-loadout-weapon-stats y noma-loadout-traits. Nombre en Cinzel700 y valores Alegreya; dados del perfil compactados solo visualmente (2d8), coste con puntos desde draft.actionCost y colores de rasgos desde el glosario ya cargado (sin nuevas consultas). Se conserva la suma efectiva y la distancia en casillas.
- Fundidos solapados en cabecera/cuerpo, con scroll-padding para el foco. Sustituido párrafo de ayuda por Elige N dados / Dados preparados y contador discreto. Botón y animación de selección intactos.
- Validación: 10 pruebas del modal correctas y 28 escenarios de navegador correctos; capturas PC, móvil y portátil inspeccionadas, hover y movimiento reducido comprobados, cliente develop-web-game ejecutado. Harness recompilado y capturas actualizadas en output/prepare-attack-review. Sin cambios en reglas, defensa, resolución o selector HUD. Sin commit ni despliegue.

## 2026-09-20 — Coste en dados y continuidad de la ilustración

- Petición: sustituir bolitas de coste, recuperar colores del glosario en rasgos y eliminar cortes amplios entre retratos, arma y pie de la ilustración.
- Preparar ataque usa un solo fondo de arma bajo cabecera y estadísticas, con retratos disueltos lateralmente. Se eliminan los fundidos horizontales enfrentados y el sombreado propio de la antigua sección de arma. La pequeña franja de rasgos permanece, tal como pidió el usuario.
- Coste: Dices del inventario + cantidad real; enemigos siguen indicando una acción principal. Glosario: prioridad a entrada exacta, luego etiqueta antes de dos puntos y base sin multiplicador final; color/hex. La preview recibe colores verificados del glosario real. Rasgos a 11px con iluminación para facilitar lectura en el fondo oscuro.
- Cabecera y escena se desplazan en el mismo cuerpo; cierre y confirmación permanecen accesibles. No se modifica el selector HUD, defensa, resolución ni reglas.
- Verificación: 10 pruebas existentes del modal pasan; 28 escenarios del harness pasan sin errores de consola. Comprobados coste, color heredado, cierre y confirmación tras scroll, PC, móvil, horizontal y portátil; hover y reduced motion. Ajuste final de contraste con capturas PC/móvil actualizadas. Sin commit ni despliegue.

## 2026-09-20 — Prueba de Preparar ataque sin retratos

- El usuario pide probar la composición sin caras: solo se retiran los dos retratos decorativos y su CSS, conservando arma, nombres, medidas, fundidos, controles y reglas.
- README y DESIGN recogen esta prueba vigente, que sustituye los retratos laterales previamente aprobados. La presentación de doble empuñadura queda para una iteración posterior.
- Preview recompilada y recargada en 127.0.0.1:4213. Capturas PC y móvil inspeccionadas: solo arte del arma, nombres conservados y dados/botón intactos; final-review y cliente develop-web-game ejecutados. Sin commit ni despliegue.

## 2026-09-20 — Preparación del Ataque dual

- El usuario aprueba la preparación de un arma sin retratos y autoriza implementar y mostrar la variante dual. Se conserva la elección en el HUD: objetivo, arma individual o Ataque dual, preparación de dados y confirmación definitiva. El primer botón del HUD dice «Preparar ataque» solo en Canvas; no cambia su estilo ni sus modificadores.
- La presentación dual integra las dos ilustraciones con sus nombres, mano, perfil y rasgos efectivos en una misma escena. Coste común de dos dados, selección y confirmación únicas. La suma diferencia cada arma y los dados adicionales de modificadores. Se reutilizan tipografías, colores del glosario, dados y botón aprobados. Sin cambios en reglas ni automatizaciones de clase, selección de arsenal enemigo, defensa o resolución.
- La preview aislada añade Espada corta + Estoque, dos copias distintas de Daga a Toque, nombres largos, ausencia de una ilustración y dados de modificadores. Cerrar o confirmar vuelve a un menú de pruebas; no guarda cambios en una partida. Se mantienen ambas armas visibles a la vez en móvil.
- Corregidos dos casos responsive detectados en navegador: el fondo de los rasgos se salía 2px del cuerpo; los nombres largos repetidos en la suma ocupaban demasiado pie. El fondo queda dentro del panel y solo los nombres duplicados del pie se eliden, conservando los completos en la cabecera, el título y el árbol accesible. El cuerpo permite scroll y el cierre y la confirmación siguen accesibles.
- Validación: 46 pruebas dirigidas de HUD, modal, reglas duales y runtime correctas; tras el último ajuste de marcado, las 12 pruebas del modal vuelven a pasar. Compilación de producción correcta, con aviso previo de tamaño del bundle. Matriz de 20 escenarios de navegador sin errores (1440×1000, 390×844, 320×640 y 844×390): identidad de copias, coste, selección/deselección, teclado, bloqueo del tercer dado, cancelación/confirmación, suma de perfiles y modificadores, scroll y navegación de retorno. Capturas PC, móvil, nombres largos, dos dagas y falta de arte inspeccionadas.
- Artefactos: output/prepare-attack-review/dual-checks.json y capturas dual-*.png. Preview interactiva abierta en 127.0.0.1:4213/?mode=dual, pendiente de valoración estética del usuario. Pruebas móviles por viewport de Chromium, sin dispositivo físico ni partida Firebase compartida. Sin commit ni despliegue.
- Cierre: final-review.cjs verifica también la variante de un arma, hover y movimiento reducido. Cliente develop-web-game ejecutado sobre el bundle final y captura skill-client-dual-final/shot-0.png inspeccionada. Se comprobó además la preview visible en Codex: un dado mantiene la confirmación deshabilitada, dos la habilitan y bloquean el tercero.

## 2026-09-20 — Avisos integrados en Preparar ataque

- El usuario aprueba la estética dual y pide acortar e integrar los mensajes, especialmente el de Duelo. Duelo y Toque ahora se muestran como notas breves bajo las estadísticas del arma, con contexto Cinzel discreto y explicación Alegreya en cursiva, sin cajas. La nota global bajo los dados desaparece; en dual cada arma presenta solo su propia nota y evita duplicarla con «Sin rasgos activos».
- Ayudas de preparación y Amenaza comparten tipografía y tonos cálidos. La falta de recursos indica directamente «Falta 1 dado de acción» o su cantidad plural. Se mantiene el texto original de cualquier nota desconocida. El motor y las reglas no cambian.
- Validación: 12 pruebas existentes del modal correctas; 9 escenarios de navegador aprobados, sin errores ni desbordamiento horizontal. Comprobados Duelo individual y dual en PC, móvil390 y320; Toque a1casilla, dados insuficientes, Amenaza y nota por arma en ataque enemigo combinado. Capturas inspeccionadas y cliente develop-web-game ejecutado. La preview visible queda en ?mode=single-duel.
- Artefactos: output/prepare-attack-review/notes-checks.json, notes-*.png y skill-client-notes-final. README y DESIGN actualizados. Sin commit ni despliegue.

## 2026-09-20 — Prueba de defensa básica: Ataque inminente

- El usuario autoriza continuar con la defensa básica tras aprobar Preparar ataque. Nuevo CanvasAttackDefense.jsx/css: ilustración del arma, Presión y dados reales del atacante, protección, selección defensiva y pérdida prevista de Vida junto a la confirmación. Comparte tipografías, dados con luz inferior y botón dorado de la preparación aprobada. Recibir ataque queda como acción sin defensa seleccionada, con tono rojo discreto.
- Extraído IncomingAttackDice desde el resumen existente para reutilizar sus dados, críticos y modificadores. El estado, elegibilidad, resolución y callbacks permanecen en CanvasCombatActionModal. Los jugadores seleccionan sus dados comprometidos; los enemigos eligen equipo y Amenaza según las reglas existentes. Antes de tirar la defensa enemiga se muestra una previsión explícita sin defensa, no un resultado definitivo.
- La CD del enemigo se oculta también cuando un jugador controla ese token; el máster conserva el dato. Excedente, contraataque, reposicionamiento, ajuste y registro mantienen su funcionamiento previo y quedan fuera de este rediseño.
- Verificación: 35 pruebas correctas en cuatro suites (modal, excedente, reglas básicas y registro). Compilación de producción correcta con aviso preexistente de tamaño. Matriz final de navegador: 22/22 escenarios sin errores de consola ni desbordamiento horizontal, incluyendo PC, móvil390 y320, horizontal844, teclado, movimiento reducido, privacidad, selección, equipo, Amenaza y confirmación. Regresión corta de Preparar ataque y cliente develop-web-game correctos.
- Capturas finales PC y móvil inspeccionadas. Corregidos el recorte heredado de la imagen de armadura, su fundido, la fila de tres dados a320 y la especificidad de movimiento reducido. Preview visible en 127.0.0.1:4213/?mode=defense-player, con d6 seleccionado: Presión17 menos Defensa6 deja11 y prevé perder1 bloque de Vida. Artefactos defense-checks.json y defense-*-detail-*.png en output/prepare-attack-review.
- README y DESIGN actualizados. Revisión móvil mediante viewports de Chromium, sin dispositivo físico ni escrituras en Firebase. La estética de defensa queda pendiente de valoración del usuario. Sin commit ni despliegue.

## 2026-09-20 — Afinado de equipo y Amenaza defensiva

- El usuario valora el planteamiento de defensa y pide selección directa de dados de Amenaza, mejor encuadre del equipo, rasgos como Preparar ataque y tipografía de estadísticas para Presión entrante.
- EnemyDefenseThreatDice sustituye las pestañas solo en defensa enemiga: reserva con su valor real y dados puntuales d4/d6/d8/d10/d12/d20 sin resultado hasta tirar. Pulsar el mismo dado deselecciona; elegir otro sustituye la selección. Máximo uno, sin selección no se añade Amenaza, sin equipo los dados quedan deshabilitados. Runtime y costes conservados. ActionDieButton acepta etiquetas opcionales sin cambiar sus valores por defecto.
- Ilustraciones defensivas cuadradas con contain y texto fundido, evitando el recorte apaisado del arma. CombatWeaponTraits comparte la presentación y búsqueda de colores del glosario de Preparar ataque; se mantiene intacta su apariencia allí. Presión entrante usa el mismo patrón tipográfico de las estadísticas del arma. README y DESIGN actualizados.
- Validación: 52 tests correctos en cinco suites, incluyendo reserva vacía/cero, sustitución, deselección, callbacks, privacidad y dual. Compilación de producción correcta. Matriz enfocada de navegador con 15 casos y cero errores; selección, consumo real, encuadre, glosario, teclado, movimiento reducido y viewports PC1440, móvil390/320 y horizontal844. Regresión de preparación y cliente develop-web-game ejecutados.
- Inspeccionadas capturas PC y móvil de la primera ronda, sin necesidad de otra iteración visual. Artefactos refinements-checks.json y refined-defense-enemy-*.png en output/prepare-attack-review. Preview de defensa enemiga recargada en Codex con un d6 puntual seleccionado. Pruebas aisladas, sin escrituras en Firebase, sin dispositivo físico, commit ni despliegue.

## 2026-09-20 — Numerales de Amenaza y presión horizontal

- Corrección solicitada: Presión entrante recupera la fila con cifra a la izquierda y texto a la derecha, manteniendo las tipografías Alegreya/Cinzel. Perfil del arma defensiva en rojo #e6aaa2.
- Dados puntuales de Amenaza con su número de caras dentro del SVG y sin repetir dN debajo. Conservan «Por tirar» y el nombre accesible; el número identifica el tipo y no simula un resultado. La reserva sigue mostrando su valor real y tipo.
- D20 de Amenaza con contorno cerrado y facetas unidas mediante variante connectedFaces de ActionDieSvg; no modifica el d20 legado de otros lugares ni los demás dados. La variante también se aplica si la reserva es d20.
- Verificación: 19 tests del modal y 13 del SVG correctos; 4 casos de navegador aprobados sin errores, PC1440, móvil390/320 y defensa del jugador. Se comprobó que seleccionar el numeral20 genera una tirada real (11 en la fixture determinista) y conserva la reserva5. Regresión de preparación correcta; capturas PC/móvil inspeccionadas sin otra iteración visual. Artefactos defense-numerals-*.png y numerals-check.cjs en output/prepare-attack-review.
- README y DESIGN actualizados; preview recargada con d20 seleccionado. Sin cambios de reglas, Firebase, commit ni despliegue.

## 2026-09-21 — Amenaza compartida en preparación enemiga

- Petición: aplicar en Preparar ataque enemigo el diseño de Amenaza ya afinado en defensa. EnemyThreatDice y su CSS compartido sustituyen las pestañas de preparación: número dentro de cada dado puntual, d20 conectado, luz inferior, reserva diferenciada y selección exclusiva. En ataque se usa «En ataque»; pulsar otra vez desmarca y ningún dado significa sin Amenaza.
- Se conservan los valores reales de reserva, los dados por tirar y todos los callbacks de confirmación. Sin cambios en reglas, HUD, arte del arma, defensa ni excedente. README y DESIGN actualizados.
- Validación: 36 tests del modal y ActionDieSvg correctos; 7 casos de navegador correctos, sin errores, con PC1440 y móvil390/320, reserva/cero/sin reserva, selección y deselección, teclado, movimiento reducido, cancelación y regresión defensiva. Capturas PC y móvil inspeccionadas sin otra iteración visual; cliente develop-web-game completado.
- Preview abierta en 127.0.0.1:4213/?mode=enemy-threat con d20 seleccionado. Artefactos threat-attack-checks.json y attack-threat-*.png en output/prepare-attack-review. Pruebas aisladas, sin escrituras en Firebase, dispositivo físico, commit ni despliegue.

## 2026-09-21 — Presión roja y equipo defensivo único

- Petición: igualar el color de «Presión entrante» al de su número y corregir la composición de defensa enemiga con una sola arma disponible.
- Ambos elementos de Presión heredan #e6aaa2. La opción defensiva única ocupa las dos columnas y se centra con un máximo de280px y proporción cuadrada; con varias opciones se conserva la distribución existente. Solo CSS de defensa, sin cambios en reglas o controles.
- README y DESIGN actualizados. Fixture aislada con equipment=single para revisar Daga sin reserva. Compilación de preview correcta;4casos de navegador sin errores: PC1440, móvil390/320 y regresión con dos armas. Centrado, color, selección/deselección de equipo, Amenaza y confirmación comprobados. Capturas PC/móvil inspeccionadas en una ronda.
- Preview abierta en 127.0.0.1:4213/?mode=defense-enemy&equipment=single&reserve=none. Artefactos single-defense-checks.json y single-defense-*.png en output/prepare-attack-review. Sin escrituras en Firebase, commit ni despliegue.

## 2026-09-21 — Dados del resultado defensivo

- Petición: centrar y ampliar los dados ya tirados de la defensa. Estilos limitados a combat-defense-roll dentro de la ventana de defensa: grupos centrados, SVG74px en PC y70px en móvil como los seleccionables de Preparar ataque; tipo y procedencia en Alegreya con tamaño legible. Operador entre Equipo y Amenaza alineado con los dados.
- Sin cambios en tiradas, valores, interacciones ni dados entrantes. README y DESIGN actualizados.
- Verificación: preview recompilada;6casos de navegador correctos con/sin Amenaza en1440/390/320, sin errores ni desbordamiento. Valores y Aplicar ataque conservados; resultados sin botones seleccionables. Capturas PC/móvil inspeccionadas en una ronda y cliente develop-web-game completado.
- Preview visible en el resultado de Daga sin Amenaza, dado3 centrado. Capturas defense-result-*.png en output/prepare-attack-review. Sin escrituras en Firebase, commit ni despliegue.

## 2026-09-21 — Arma defensiva sin seleccionar más oscura

- Petición: reforzar visualmente la diferencia entre equipo defensivo seleccionado y disponible. Solo CSS de defensa: ilustración al30% sin seleccionar frente al90% seleccionado; nombre discreto y texto/rasgos menos saturados. Hover/foco indican disponibilidad con42%, sin recuperar el brillo de selección. Selección aprobada intacta; transiciones respetan movimiento reducido.
- README y DESIGN actualizados. Preview recompilada,2casos PC1440/móvil390 correctos, sin errores. Verificados contraste entre estados, teclado, movimiento reducido, reselección, Recibir/Confirmar ataque y bloqueo de Amenaza sin equipo. Capturas seleccionada/deseleccionada inspeccionadas en una ronda; cliente develop-web-game completado.
- Preview visible con Daga desmarcada. Artefactos defense-card-selected/unselected-*.png en output/prepare-attack-review. Sin cambios de reglas, escrituras en Firebase, commit ni despliegue.

## 2026-09-21 — Precarga del arte de protección

- Petición: evitar la aparición brusca de la imagen junto a CD al pasar de Preparar ataque a Ataque inminente.
- LoadingImage expone preloadImage y comparte su registro de fuentes decodificadas con el render. Deduplica peticiones simultáneas, espera decode y libera las entradas pendientes al terminar; un fallo permite reintentar. Se reutiliza el componente existente sin skeleton ni recuadro de error para protección, con key por URL y movimiento reducido.
- El modal siempre montado prepara arte de los participantes y objetivos draft/pending antes de abrir la defensa, incluido el cliente defensor sin draft. Precarga y render usan el mismo resolver de armadura/imagen enemiga y actualizan URLs personalizadas tardías. La imagen pendiente entra con fundido; datos, geometría y acciones no esperan a la red. README y DESIGN actualizados.
- Validación:32tests correctos en3suites (LoadingImage, precarga del modal, modal).3casos de navegador con petición retenida: solicitud anterior a confirmar, entrada inmediata con recurso preparado, fundido tras carga tardía en móvil y fallo invisible sin bloquear controles ni mover la composición. Capturas PC/móvil inspeccionadas; cliente develop-web-game completado.
- Preview abierta en 127.0.0.1:4213/?mode=enemy-threat&transition=defense-player para probar Confirmar ataque→Ataque inminente. Artefactos armor-*.png y comprobación de precarga en output/prepare-attack-review. Sin escrituras en Firebase, commit ni despliegue.

## 2026-09-21 — Prueba del texto centrado en arma defensiva única

- Petición: probar nombre, Defensa y rasgos en el centro de la imagen. CSS limitado a la opción defensiva única: contenido centrado verticalmente, sombra radial local sin marco y línea dorada junto al grupo de texto. Ilustración, dimensiones y estados claros/atenuados conservados; varias opciones mantienen la composición anterior.
- README y DESIGN registran la prueba pendiente de valoración. Preview recompilada;3comprobaciones de navegador correctas, sin errores: centrado exacto y selección en PC1440/móvil390, más regresión de dos armas. Capturas comparativas inspeccionadas en una ronda.
- Preview abierta en defense-enemy&equipment=single&reserve=none con Daga seleccionada. Artefactos centered-defense-*.png en output/prepare-attack-review. Sin cambios de reglas, escrituras en Firebase, commit ni despliegue.

## 2026-09-21 — Suma centrada entre los dados entrantes

- Ajustado únicamente el signo entre grupos del ataque entrante: ocupa el hueco completo y centra el texto, con separación compartida de 22 px en escritorio y 18 px en móvil.
- README y DESIGN actualizados. Preview recompilada; 2 comprobaciones de navegador correctas (1440 y 390 px), desviación de centrado de 0 px y sin errores. Recorte inspeccionado; preview visible actualizada.
- Artefactos incoming-plus-centered-1440.png e incoming-plus-checks.json en output/prepare-attack-review. Sin cambios de reglas, commit ni despliegue.

## 2026-09-21 — Evitar arrastre accidental de imágenes en defensa

- Añadido draggable={false} al arte del equipo defensivo, arma entrante y protección. Se mantiene el comportamiento del componente LoadingImage y la selección por clic; no afecta al inventario ni al HUD.
- README actualizado. Preview recompilada y comprobación PC correcta: un gesto real de arrastre sobre Daga no inicia drag nativo, dos clics alternan y restauran la selección, confirmación habilitada y sin errores de consola.
- Preview visible actualizada. Informe combat-image-drag-checks.json en output/prepare-attack-review. Sin cambios de reglas, commit ni despliegue.

## 2026-09-21 — Fundido dual compartido en Ataque inminente

- Petición: corregir el corte central y desequilibrio entre las ilustraciones del ataque dual recibido usando la composición aprobada de Preparar ataque.
- Extraídas sin alterar valores las reglas de arte dual a CanvasCombatWeaponArt.css, compartidas por preparación y defensa de dos armas: capas del 57% con superposición simétrica, máscaras enfrentadas y el mismo encuadre. La variante de una arma conserva sus reglas. README y DESIGN actualizados.
- Preview recompilada. Tres comprobaciones correctas: defensa/preparación en PC 1440 y móvil 390, más regresión de una arma. Misma anchura por arma, sin desbordamiento; recortes PC/móvil inspeccionados y sin corte central abrupto. No cambian reglas ni controles.
- Preview visible en defense-dual&equipment=single&reserve=none. Capturas dual-defense-header-1440/390.png y referencias de preparación en output/prepare-attack-review. Sin commit ni despliegue.

## 2026-09-21 — Preparación de varias armas enemigas

- Petición: acercar la preparación del ataque dual enemigo al diseño aprobado de jugador y eliminar las tarjetas ilustradas duplicadas entre resumen y selección.
- Dos armas enemigas usan ahora el arte simétrico compartido, perfiles de Daño/Alcance y rasgos efectivos del glosario. Tres o más mantienen todas las armas visibles; los ejemplares iguales se distinguen por identidad, sin asignar manos a enemigos.
- «Elegir armas» abre un selector compacto plegable con selección accesible, mínimo una arma y bloqueo durante confirmación. Al cerrarlo queda inerte y fuera del recorrido del teclado; movimiento reducido soportado. Una acción principal y Amenaza siguen usando el runtime existente. La suma distingue armas y modificadores y usa el fallback de Base ofensiva del token.
- README y DESIGN actualizados; la nueva propuesta queda pendiente de valoración estética. No se altera el HUD.
- Validación: 25/25 pruebas en las suites nueva de selección enemiga y modal existente. Cinco casos de navegador correctos, sin errores: dos Dagas PC/móvil, dos armas distintas, tres armas con cambios y tránsito a defensa, y regresión del dual jugador. Revisadas capturas de selector cerrado/abierto en escritorio y móvil; único ajuste final de especificidad para la nota del coste en cursiva.
- Preview abierta en ?mode=enemy-dual&reserve=none&transition=defense-player, con Confirmar ataque conectado a defensa en el entorno aislado. Capturas enemy-dual-detail-*.png y enemy-dual-open-detail-*.png en output/prepare-attack-review. Sin escrituras en Firebase, commit ni despliegue.
- Confirmación final acotada: nota de coste en Alegreya cursiva en PC/móvil, apertura por teclado, panel cerrado inerte y cancelación correctos; objetivos táctiles de 46/60 px. Cliente develop-web-game completado e inspeccionado. Informes enemy-combined-checks.json y enemy-combined-final-checks.json, sin errores.

## 2026-09-21 — Nombre y daño juntos en Elegir armas

- El usuario valora el selector plegable y pide acercar el perfil al nombre. Agrupados nombre y daño en una línea con 12 px de separación y alineación de texto; Ejemplar permanece debajo. Se conserva toda la superficie seleccionable y el ajuste de nombres largos.
- README y DESIGN actualizados. Preview recompilada; PC 1440 y móvil 390 verificados sin desbordamiento ni errores, con 12 px reales entre nombre y perfil. Selección/desmarcado correctos. Recortes enemy-selector-inline-*.png e informe enemy-selector-inline-checks.json en output/prepare-attack-review.
- Preview visible con selector desplegado. Sin cambios de reglas, nuevas pruebas unitarias, commit ni despliegue.

## 2026-09-21 — Recuperar equilibrio izquierda/derecha en Elegir armas

- El usuario rechaza nombre y daño pegados; aclara que sí aprecia las dos alineaciones, pero no el hueco excesivo. Restaurados nombre/Ejemplar a la izquierda y daño a la derecha dentro de un selector centrado de máximo 300 px, frente a los 420 px iniciales. Eliminadas las reglas de la prueba anterior.
- README y DESIGN actualizados con la corrección de preferencia. Preview recompilada y selector abierto. Tres comprobaciones correctas: PC 1440, móvil 390 y nombre largo en móvil; centrado exacto, sin solapamiento ni desbordamiento y selección intacta. Recortes inspeccionados.
- Evidencias enemy-selector-compact-*.png y enemy-selector-compact-checks.json en output/prepare-attack-review. Sin cambios de reglas, nuevas pruebas unitarias, commit ni despliegue.

## 2026-09-21 — Amenaza múltiple en ataque y defensa

- Petición: seleccionar varios dados de Amenaza en general y concretar la siguiente fase visual. Eliminado el límite de uno en preparación y defensa enemigas, con tipos combinables, repeticiones mediante controles +/− de 44 px y reserva independiente. Sin selección no se añade Amenaza; se conservan SVG, numerales y luz inferior.
- Selección canónica threatSelection con useStored/customDice; arrays attackThreatDice/defenseThreatDice guardan cada tirada real. La reserva conserva su valor (incluido 0), se consume una sola vez y los puntuales no la gastan. Ataque y defensa revalidan recursos al confirmar; defensa transaccional y bloqueada mientras guarda, sin repetir resultados en reintentos. Compatibilidad con combates anteriores.
- Presión, defensa, pérdida de Vida y logs suman y muestran cada dado sin duplicar. Los jugadores mantienen sus dados de acción. README y DESIGN actualizados con la nueva petición; siguiente fase: excedente defensivo (contraataque y reposicionamiento).
- Verificación funcional: 81 pruebas correctas en 8 suites dirigidas (46 reglas/runtime, 25 UI, 10 desglose/logs). Cinco casos de navegador correctos en PC1440, móvil390 y320 sin reserva, sin errores; reserva5 + 2d6 + d4 suma16 de Amenaza,33 de Presión y19 de Defensa en las fixtures. Corregido el operador entre grupos del resultado móvil al apilarlos.
- Preview actualizada y visible con 1d4 + 2d6 seleccionados en enemy-dual&reserve=none&transition=defense-player. Sin commit ni despliegue.
- Confirmación final acotada: operador móvil centrado entre grupos, sin recorte ni desbordamiento. Cliente develop-web-game ejecutado e inspeccionado, sin errores. Evidencias multi-threat-checks.json, multi-threat-final-checks.json y capturas multi-threat-* en output/prepare-attack-review.

## 2026-09-21 — Propuesta de excedente defensivo

- El usuario aprueba Amenaza múltiple y autoriza rediseñar contraataque/reposicionamiento siguiendo Preparar ataque. Se mantiene el HUD protegido y las reglas de combate.
- Sustituido DefensiveExcessChoice legado por CanvasDefensiveExcess. Resultado y decisiones viven en el cuerpo desplazable; el pie conserva la confirmación dorada y continuar sin gastar excedente. Opciones sin recuadros, arte fundido del arma, Cinzel/Alegreya, Presión roja y casillas doradas. El perfil del arma no se presenta como una nueva tirada.
- Elegir respuesta/arma solo prepara; el CTA confirma la defensa. Selector plegable por identidad real de arma, copias diferenciadas, ausencia de selector si solo existe una. Arte precargado, imágenes no arrastrables, controles táctiles y movimiento reducido. La confirmación bloquea también los dados de defensa; evita confirmaciones duplicadas y recupera controles al devolver false.
- Derribado impide reposición; sin arma legal sigue disponible movimiento y descartar, y con ambas opciones bloqueadas puede descartarse. No se revela CD enemiga. Retiradas las reglas CSS del componente legado ya sin consumidores.
- README y DESIGN registran la nueva propuesta pendiente de valoración. 60/60 pruebas en cuatro suites de UI/runtime/estado; seis de la nueva suite repetidas tras corregir el desplegado. Siete escenarios de navegador PC/móvil/320 pasan sin errores ni desbordamiento.
- Revisión visual acotada: las opciones de armas podían quedar debajo del pie al abrir. Corregido para traer el desplegable a la vista al finalizar su animación, con desplazamiento inmediato en movimiento reducido. No se desplaza automáticamente al elegir dados.
- Vista de prueba abierta en ?mode=defense-excess-player, con defensa9 frente a ataque4 (excedente5). Sin commit ni despliegue.
- Confirmación final: la lista abierta queda completamente visible de forma natural (0 px ocultos) en PC/móvil y movimiento reducido. Cliente develop-web-game ejecutado, capturas nativas y estado verificados sin errores. Bundle final servido y preview recargada con cinco puntos de excedente. Informes excess-checks.json y excess-final-checks.json; capturas excess-counterattack/reposition/weapons-final-* en output/prepare-attack-review.

## 2026-09-21 — Continuidad del arte y arma predeterminada del contraataque

- Petición: eliminar popping al cambiar arma y preseleccionar el arma usada para defender o en el último ataque propio, manteniendo el cambio manual.
- Ilustraciones en capas persistentes con fundido de 220 ms. La imagen previa permanece hasta que la candidata está decodificada; las respuestas tardías de selecciones abandonadas no sustituyen la selección actual. Si falla el recurso, se retira el arte anterior para no mostrar otra arma. Se mantiene el comportamiento de movimiento reducido y el bloqueo de arrastre.
- Preferencia por identidad de ejemplar y solo entre contraarmas legales. La defensa actual tiene prioridad; los ataques confirmados recuerdan las armas participantes del actor. La elección manual válida prevalece. No se implementan aún las reglas de doble defensa enemiga ni escudo revisadas en el turno anterior.
- README y DESIGN actualizados. 86 pruebas dirigidas correctas (37 interfaz/precarga, 49 reglas/estado/runtime). Navegador PC1440 y móvil390: preferencia no primera, carga demorada mantiene arte previo, fundido con ambas capas, cambio rápido descarta imágenes tardías y confirmación conserva la elección manual; sin errores ni desbordamiento. Capturas counter-art-final-1440/390.png inspeccionadas y evidencia en counter-art-checks.json. Preview abierta con Estoque preseleccionado y selector desplegado. Sin commit ni despliegue.
- Cliente develop-web-game completado en skill-client-counter-art: estado confirma la preferencia por Estoque; las capturas nativas desplazadas documentan el contraataque completo en PC y móvil.

## 2026-09-21 — Defensa enemiga con dos armas y escudo pasivo

- El usuario autoriza implementar la defensa enemiga revisada y mostrar el escudo junto al equipo, seleccionado por defecto. Una acción reactiva tira el perfil completo de una arma o dos de una mano, sin Base ofensiva; conserva el gasto hasta la siguiente ronda y no gasta Movimiento. Jugadores y HUD protegidos conservan su flujo.
- Selección por identidad de ejemplar, máximo dos manos y un escudo. La segunda arma o el arma a dos manos sustituye el escudo; elegir escudo conserva como máximo una arma de una mano. Escudo solo aporta +1 CD, sin tirar su daño configurado ni gastar acción o Amenaza; sigue disponible cuando la acción principal ya está gastada. La CD guardada permanece como base, con bono separado para esta resolución y compatible con Perforante.
- Encontrados Escudo (sheet-weapon-granescudo), Rodela (sheet-weapon-escudo) y Escudo de torre en el catálogo existente mediante lectura. Se reconoce también el identificador legado de Rodela; Escudo tiene ilustración propia y se utiliza en la preview. No se modifica el catálogo. La regla de escudo se limita a enemigos.
- Runtime revalida equipo, manos, perfiles y recursos en la transacción; congela armas, escudo y bono con la tirada. Resultado muestra dados por arma y el registro incluye ambas armas/escudo sin revelar CD enemiga. El contraataque mantiene una resolución directa del excedente y solo conserva escudo del enemigo atacado si el ataque de origen dejó una mano libre.
- Interfaz mantiene ilustraciones fundidas, daño rojo, selección luminosa y ejemplares diferenciados. Escudo muestra Protección +1 CD / Pasivo · Sin dados; no introduce tarjeta de armadura ni dados ficticios. README y DESIGN actualizados.
- Validación dirigida: 71 pruebas de reglas/selección, 51 de runtime/registros y 42 de interfaz correctas. Cinco escenarios de navegador pasan sin errores ni desbordamiento: selección y tirada dual PC/móvil, escudo solo con/sin acción, y regresión de jugador. Cliente develop-web-game ejecutado; sus bandas virtuales conocidas no aparecen en capturas nativas, inspeccionadas en PC y móvil.
- Preview actualizada en ?mode=defense-enemy-hands con Daga + Escudo por defecto. Evidencia en output/prepare-attack-review/defense-hands-checks.json y capturas defense-hands-shield/dual-1440/390.png. Sin escrituras de prueba en Firebase, commit ni despliegue.

## 2026-09-22 — Modificadores del HUD reflejados en el ataque

- El usuario pide que los dados adicionales elegidos desde el HUD y los rasgos manuales Crítico/Perforante funcionen para jugadores y enemigos y se distingan en las ventanas posteriores. Restricción de opciones solo en Canvas; se mantienen diseño, pliegues, rasgos propios del equipo y otros modos de juego.
- Corregida selección de reglas: los rasgos manuales se aplican por arma antes de alcance/competencia/armadura. Crítico no se transfiere de una mano a otra que no lo tenga; la protección de una sola arma tampoco neutraliza toda la combinación. Los dados extra siguen sin generar Crítico, conservan su origen Modificador y se suman una única vez. Perforante reduce CD una sola vez. El HUD conserva el rasgo manual explícito aunque ya estuviera presente en otra arma del dual.
- Preparación separa el perfil base del arma y muestra dados adicionales bajo Modificadores con los SVG aprobados, nota de tirada y rasgos coloreados. La suma distingue su aporte. Ataque inminente separa resultados de Modificador también con arma única; rasgos añadidos y anulados siguen visibles. No se introduce selección de modificadores en estas ventanas.
- Verificación dirigida: 74 pruebas de reglas/selección, 44 de HUD/transporte/runtime/registro y 34 de interfaz correctas. El test nuevo de UI necesitó declarar bandos distintos en la fixture; corregida la fixture y sus cinco casos pasan. El helper conserva strings de rasgos sin comas añadidas cuando no hay rasgos nuevos, comprobado con 10 pruebas. README y DESIGN actualizados.
- Navegador: cuatro flujos completos correctos (HUD real jugador/enemigo y dual jugador/enemigo) hasta defensa y Vida, en PC/móvil, sin errores ni desbordamiento. Capturas manual-modifiers-*-prepare/defense.png inspeccionadas; dados extra separados, rasgos efectivos coloreados y anulación en Duelo visible. Informe manual-modifiers-checks.json y cliente develop-web-game completado. El servidor aislado 4213 se reanudó tras comprobar libre el puerto; no se abrió otro puerto.
- Preview abierta con Estilete, +2d6, Crítico y Perforante y un dado de acción elegido en ?mode=single-modifier&modifiers=manual&transition=defense-enemy. Confirmar permite probar el paso a defensa. Sin escrituras de prueba en Firebase, commit ni despliegue.

## 2026-09-22 — Poción de curación (en curso)
- Regla contrastada con documento maestro v0.2.40 §10.2 y entrada real Forja `customItems/0Ett8V_mcWfUanXRRIPCG`: uso propio, 1d4 bloques de Vida hasta máximo, una copia; en combate dado de acción cuyo valor se ignora. Enemigos usan su acción principal; exploración no crea dados ni combate.
- Nuevo flujo de confirmación/resultado ilustrado con arte real, acceso desde Objetos y selector de coste del HUD conservado. Cancelar no consume. Envenenado/0Vida bloquean el uso; Vida completa permite gasto consciente con aviso.
- Primera comprobación: 22 tests de definición, modal y regresión de humo pasan. Persistencia transaccional y QA PC/móvil en curso en arnés aislado, sin escrituras reales a Firebase.

### Poción — implementación y validación final
- Consumo transaccional en escena: una copia (incluidas pilas y payloads), Vida, dado de acción/acción principal, run vinculado, recibo idempotente y registro. No escribe datos de prueba en Firebase. Recursos de humo conservan su política anterior.
- Revalida control, turno/bloque, ronda/combate, ataque pendiente, Vida, veneno, identidad y revisión de aventura antes de aplicar. Una confirmación repetida usa la misma tirada; cambiar de escena durante un fallo descarta la sesión antigua. Limpiar cinturón al agotar la última copia impide rematerializarla.
- Definición explícita healing-potion o nombre exacto Poción de curación; objetos genéricos como Poción menor/Poción no se convierten en curativos. No administra a aliados, no levanta caídos y no implementa todavía aplicación de veneno ni antídoto.
- Comprobación final: 108 pruebas aprobadas en 9 suites (reglas, sesión, runtime, modal, humo, economía y registro). Regresiones adicionales del HUD/área: 40 pruebas aprobadas en 6 suites; un aviso jsdom scrollTo preexistente en HUDMovement, sin fallo de test.
- Arte y UI comprobados visualmente en capturas PC 1440 y móvil 390. Preview aislada http://127.0.0.1:4214/?start=confirm; ruta sin query permite flujo completo desde HUD. Build completo inicial compila correctamente; reconstrucción final tras revisión de concurrencia en curso.
- Siguiente iteración: valoración visual de esta poción. Después elegir el siguiente consumible; si es antídoto, implementar antes el flujo de Envenenado completo sin automatizar clases. No desplegado ni commit.
- Cierre: build final de producción compilado correctamente. Revisión responsive adicional 320×640 y 844×390 sin desbordamiento; botón de confirmación visible y contenido desplazable en horizontal.
- QA cerrado: 7 escenarios funcionales y 2 tamaños compactos pasan, cero errores de navegador. Cliente develop-web-game ejecutado e imágenes/estado inspeccionados. Rebuild final del arnés tras ajustes de concurrencia completado; revisión queda disponible en 4214.

## 2026-09-22 — Poción en HUD, tirada compartida y Vida del token

- El usuario autoriza implementar la dirección discutida: preparación compacta desde Objetos, resultado d4 animado sobre el token compartido, registro integrado y Vida por bloques legible con zoom. Prioridad estética y continuidad con el retrato circular, aro dorado y controles actuales. README y DESIGN recogen la preferencia para otras tareas.
- Coste enemigo confirmado expresamente: un recurso a elegir entre principal, Movimiento, reserva de Amenaza o Amenaza manual para ese uso; dado ignorado, curación siempre 1d4. Jugador gasta un dado de acción. Combate OFF utiliza recursos de práctica, no free-use.
- Nuevas copias del generador/recogida con instanceId; normalización de pociones legacy en el consumo. El HUD distingue ejemplares antes de cruzar catálogo/nombre para evitar duplicar la copia del cinturón y ocultar otra. Se preservan consumo único, límites de Vida y revisión de escena/run.
- CanvasPotionPreparation sustituye el modal de poción; elección/cambio/deselección/cancelación sin gasto, confirmación dorada. Tras commit la sesión se cierra y deja el resultado al tablero. Header ilustrado con máscara; Vida segmentada; acceso manual a Amenaza mediante despliegue.
- CanvasTokenLife se limita a perfiles roguelite de Canvas: arco inferior segmentado, lectura exacta seleccionada y tamaño mínimo con zoom; contrarrotación, transiciones por bloques y reduced motion. Renderer mantiene retrato, aro, controles y permisos originales. Los HUD de sistemas antiguos conservan sus recursos.
- Primer lote visual PC/móvil detectó imagen en flujo (LoadingImage no acepta wrapper className); corregido con capa explícita. Horizontal requería reservar 210px para HUD al calcular alto del despliegue; corregido. QA final y build pendientes al escribir esta entrada.
- Pruebas dirigidas iniciales: 35 UI/sesión/humo/HUD, 135 reglas/runtime/inventario/registro y 33 efectos/visibilidad/registro correctas. Suite completa en ejecución, sin escrituras de prueba en Firebase ni despliegue.
- Cierre: suite completa con 142 suites correctas, 884 pruebas aprobadas y una omitida. Tras los últimos ajustes de visibilidad, costes y colocación se repitieron seis suites relevantes: 73 pruebas correctas. Build final de producción compilado; se mantiene el aviso de tamaño del bundle preexistente.
- QA final: 11 escenarios correctos y cero errores de navegador, incluidos costes alternativos, práctica, cancelación, consumo único, límite de Vida y receptor oculto; PC, móvil, 320px y horizontal. Cliente develop-web-game ejecutado y captura/estado inspeccionados. El dado evita los controles y bordes del viewport; el arco de Vida queda dentro del aro para separar los segmentos del tirador de tamaño.
- Preview final en http://127.0.0.1:4214/?start=confirm. Evidencia en output/healing-potion-review/compact-checks.json, capturas compact-*, log-player-* y skill-client-compact/shot-0.png con state-0.json. Dos receptores locales muestran el mismo resultado confirmado; queda pendiente probar una partida real entre clientes Firebase. Sin commit ni despliegue.

## 2026-09-22 — Encaje de la poción y nombres al inspeccionar enemigos

- El usuario aprueba corona, nombres legibles y animación/halo de curación. Pide que el panel de poción quede incrustado en la fila Acciones/Clase/Objetos, como Correr, sin sobresalir; aplicar las nuevas etiquetas también al hover de enemigos no controlados.
- La poción se ancla al tamaño intrínseco de las pestañas, con margen interior en escritorio y ajuste al ancho en móvil. Mantiene pliegue, arte, selección y confirmación; dados en rejilla flexible para conservar tres opciones en pantallas estrechas. Los paneles de armas/modificadores y Correr mantienen su implementación.
- README y DESIGN recogen aprobación y preferencia. 24 pruebas focales de HUD/modificadores/poción/sesión pasan. Revisión visual y ajuste del nombre con permisos en curso.
- Nombres: readout compartido para dueño y enemigo visible, con compensación de zoom y rotación. El modo solo nombre no recibe stats. Separado permiso de ver recursos del permiso de apuntar; enemigos ocultos no montan etiquetas. 16 pruebas de nombres/permisos/corona/humo correctas (40 focales junto al lote del HUD).
- QA detectó poco espacio móvil si se conservaba el ancho estrecho de pestañas. Durante el despliegue de la poción, móvil amplía conjuntamente fila y panel hasta 320px (288px en pantalla320), con ancho idéntico y cierre que conserva la unión. PC mantiene 16px de margen interior. Ocho escenarios y cero errores; hover y Correr correctos. Se está comprobando una última compactación horizontal para que la fila de dados quepa completa.
- Cierre: 9 escenarios de navegador correctos, cero errores. Separación panel/pestañas de 0px; fila completa de dados en horizontal (99.39px dentro de 102.20px), confirmación de 44px. Revisión PC/móvil320/390/horizontal844 y cliente develop-web-game final inspeccionados. Capturas fit-* e informe fit-checks.json en output/healing-potion-review; cliente en skill-client-fit-final. Build final de producción correcto. Sin commit, despliegue ni escrituras de prueba Firebase.

## 2026-09-22 — Recuperar la corona exterior de Vida

- El usuario precisa que aprobó la corona exterior anterior y rechaza su colocación posterior dentro del aro. Restaurados el diámetro screenWidth + 12 y la colocación inferior .27, antes cambiados a -10 y .35 para evitar el tirador. No se cambia color, segmentos de Vida, nombres, panel ni lógica de curación.
- README y DESIGN corrigen la referencia aprobada. Diez pruebas existentes de Vida/nombres/permisos pasan; comprobación visual de zoom y preview en curso.
- La revisión a zoom4.6 detectó que el antiguo límite de 180px también metía los extremos dentro del retrato. Eliminado ese máximo; se conserva el mínimo de lectura. La etiqueta se coloca debajo del arco exterior y su grosor con 4px de separación, para que no tape los segmentos al ampliar. No cambia el nombre de enemigos sin corona.
- Cierre: diez pruebas correctas y revisión visual de la corona en PC/móvil, seleccionada/sin selección, zoom0.6/1.4/4.6. Capturas crown-*.png y cliente skill-client-crown-final inspeccionados; etiqueta separada de la corona, sin errores. Preview4214 reconstruida. Sin cambios de reglas ni despliegue.

## 2026-09-22 — Corrección de sincronización de pociones y geometría de Vida

- Informe real: Vida distinta entre jugador/máster, segunda curación desde estado aparente antiguo, objetos que no vuelven a ocupar huecos del cinturón, parpadeo del HUD y segmentos adelantados al d4. La corona externa aprobada necesita centro exacto al ampliar y segmentos proporcionados en2×2.
- Causas corregidas: identidad duplicada al pegar loot; runItemId sintético distinto de instanceId; refresco de metadatos reconstruía cinturón desde activeRun anterior; locks se registraban después de confirmarse el snapshot; persistencia secundaria publicaba el token capturado antes de curar. Los commits transaccionales de curación ya tiraban1–4; el0 era recuperación efectiva a Vida completa.
- Reconciliación compartida descarta snapshots de versión anterior, limpia protecciones de runtime superadas y persiste hojas editadas de objetos anidados. Guardado de aventura relee escena y vincula revisión de perfil/escena en transacción. Un perfil adelantado espera el estado de escena para no anticipar Vida.
- Presentación desde metadata en el mismo commit de escena: d4/corona comparten1300ms de revelado y3200ms de duración; no se anima de nuevo por el log independiente. La corona conserva el aro dorado y bloques rosados, con centro exacto, grosor4px y segmentos limitados.
- Pruebas: regresiones focales correctas; primera suite completa detectó dos ajustes pendientes (mock de suscripción de creación y límite de importación Canvas/shared), ambos corregidos. QA de dos clientes independientes en curso; sin datos de prueba en Firebase ni despliegue.
- Cierre técnico: 145 suites correctas; 928 pruebas aprobadas y una omitida. Build de producción compilado correctamente. Se añadió regresión de guardado de aventura atrasado y de pickup concurrente que no debe resucitar una copia consumida.
- QA con dos estados React independientes y listeners separados: recogida→consumo→recogida→consumo conserva belt_0, reutiliza belt_1 y ambos clientes llegan3→7→8 pese a snapshots retrasados, invertidos y repetidos, perfiles adelantados y locks antiguos. Los segmentos permanecen3/7 antes del revelado y pasan7/8 después. Curaciones rápidas forman una cola visual de un dado por token.
- Diez vistas geométricas revisadas: PC/móvil,1×1/2×2, seleccionado/sin seleccionar y zoom cercano4.6; centro exacto, trazo4px, huecos2,5px y bloques hasta16px. Informes/capturas en output/healing-potion-review/sync-checks.json y geometry-checks.json. Es transporte local de pruebas con lógica de producción, no E2E Firebase real. Sin commit ni despliegue.

## 2026-09-22 — Proporciones de corona y continuidad móvil de poción

- El usuario confirma que sincronización, recogida y curación funcionan bien. Rechaza corona exagerada al alejar y minúscula al acercar; prefiere proporciones al30%en2×2. Pide animar el ancho móvil al abrir/cerrar poción y cerrar huecos de esquinas entre panel y pestañas. Pregunta el motivo del dado lateral, sin pedir cambiarlo.
- Corona: abandona4px y16px fijos, conserva arco de120grados y escala grosor/márgenes/separaciones con el retrato, con pequeña compensación suave de distancia. No hay radio mínimo de27,5px que la despegue.26pruebas de geometría/presentación pasan; QA de tamaños reales768unidades y porcentajes reales en curso.
- Posición del dado verificada en getCanvasDieOutcomeOffset: prioridad superior derecha, después izquierda/laterales y alternativas centradas, para despejar herramientas sobre el token y bordes de pantalla. Se conserva en esta petición.
- Cierre visual:20configuraciones revisadas con tokens50/100/256/768unidades y zoom10/30/50/100/460%; arco120grados y margen exterior positivo. Capturas proporcional-crown (nombre de archivo proportional-crown-*) muestran referencia768al30%=230,4px y su escalado.
- Móvil: width numérico medido cerrado y transición320ms coordinada con pliegue; unión opaca con esquinas rectas mientras se muestra panel. En390px anima226,47→320→226,47; en320px llega288px.18–20anchos intermedios observados y hueco0px; PC1440 y horizontal844 no cambian ancho. Capturas motion-* e informe de revisión en output/healing-potion-review.
-60pruebas focales correctas: geometría, sincronización de revelado, nombres, poción, HUD/modificadores y dado. Sin cambios de reglas, consumo, sincronización o colocación del dado. Build final en output/crown-mobile-polish-build.log.

## 2026-09-22 — Apertura móvil estable y Vida en tokens pequeños

- El usuario detecta un salto al abrir la poción en móvil y aprueba Vida1×1, pero pide reforzar0,5y0,25.
- Reproducido el salto: el ancho animado cambiaba los saltos de línea y la altura del panel 23–26px durante el pliegue. Corregido con contenido a su ancho final desde el inicio, medición de pestañas fuera de pantalla y pliegue móvil sin traslación ni escala. Escritorio conserva su animación.
- La corona recibe cellSize real desde el renderer. Para tamaños subcasilla se refuerza solo el grosor tomando como referencia 1×1; 0,5≈80% y 0,25≈70% del grosor de 1×1, con compensación de distancia. Radio sigue el retrato; 1×1 y 2×2 conservan exactamente su geometría previa.
- Cierre: 63 pruebas focales correctas y build de producción compilado. QA móvil a 320/390px confirma altura constante de 441px y separación de 0px respecto a las pestañas durante apertura, cierre y reapertura. Doce combinaciones de tamaño/zoom revisadas; cliente oficial sin errores. Artefactos en output/healing-potion-review/dock-final-traces.json, subcell-crown-checks.json y skill-client-subcell-final/. Sin cambios en reglas ni sincronización.

## 2026-09-22 — Remate de la unión móvil de poción

- El usuario señala una línea fina que todavía parece un hueco. Reproducido a 320/390px con DPR 1/2: los rectángulos se tocan, pero el borde superior dorado de las pestañas dibuja una raya distinta del fondo del panel.
- Solo en móvil y mientras existe el despliegue, ese borde toma el fondo opaco de la poción; el panel solapa además 1px para evitar rendijas por rasterizado fraccional. Se conservan alturas, animación y escritorio. README actualizado.
- Validación visual a 320/390px y DPR 1/2: unión continua, solape de 1px, sin raya dorada. Capturas seam-final-* e informe seam-final.json en output/healing-potion-review. Cliente oficial ejecutado en skill-client-seam-final/: selección y consumo correctos (Vida 3→4, una poción restante, una transacción local de prueba).

## 2026-09-22 — Humo por huella en fichas grandes

- Petición: resolver fichas 2×2 y 3×3 parcialmente dentro de Humo sin convertir el contacto parcial en un estado binario de toda la criatura.
- Regla implementada: la huella se divide por los bordes reales de las áreas de Humo. Cada porción interior o expuesta aporta un punto válido de visión; dos porciones en la misma nube continua se ven entre sí y dos porciones exteriores se ven si el segmento no cruza Humo. Interior↔exterior y nubes distintas continúan bloqueados.
- Una ficha parcial participa tanto dentro como fuera; una ficha completamente cubierta conserva el comportamiento de residente interior. `Oculto` vuelve a ser exclusivamente un estado explícito y las zonas nuevas ya no lo declaran.
- Presentación: el Humo sigue dibujándose sobre sus casillas, pero una intersección parcial no aplica niebla, opacidad o desaturación a todo el retrato. La oclusión exterior se conserva mientras exista una porción expuesta.
- Pruebas focales: 10 suites, 118 pruebas correctas, incluidas huellas 2×2/3×3, cobertura completa, alcance real de ataque, render y compatibilidad de objetos. Tras la limpieza final se repitieron las 4 suites directamente afectadas: 42 pruebas correctas.
- Cierre: build de producción correcto. Revisión visual aislada con lógica de producción y cliente oficial `develop-web-game`: 2×2 a media cobertura visible desde exterior e interior, bloqueado al mirar a través de la nube; 3×3 con 4/9 cubiertas visible desde su parte expuesta. El retrato permanece completo y el área cubre únicamente su región geométrica. Estados y capturas en `output/smoke-footprint-review/skill-client*`; sin errores de navegador, commit ni despliegue.

## 2026-09-22 — Integración de la corona de Vida dentro del Humo

- El usuario detecta que la Vida mantiene demasiado color y contraste frente al retrato cubierto, por lo que parece una capa separada.
- Solo con la huella completamente dentro se transmite la densidad de Humo a `CanvasTokenLife`: velo suave en perspectiva interior y más marcado en la inspección general. Se conserva el socket oscuro y el conteo de bloques.
- Hover y selección recuperan parte de la lectura; los bloques que cambian por curación o daño ganan claridad durante el feedback. Los solapes parciales no atenúan toda la corona.
- Cierre: 54 pruebas focales correctas, incluida propagación de densidad, cobertura parcial y timeline de curación. Build de producción correcto. Revisión visual final con el componente de producción y cliente oficial en `output/smoke-footprint-review/skill-client-life-veil-final`: siete bloques siguen contables, corona integrada en la bruma y estado textual coherente. Sin commit ni despliegue.

## 2026-09-22 — Visión estable durante el movimiento en Humo

- Arrastrar una ficha conserva sombras, niebla, Humo y visibilidad de objetivos desde la huella de partida. En combate, la posición de visión se mantiene durante todo el movimiento pendiente hasta confirmar el turno; fuera de combate cambia al soltar.
- El retrato móvil permanece como previsualización. Máscaras SVG, filtro de fichas, indicadores y efectos consultan la misma posición de visión comprometida; se evita tanto el apagón temporal como el vistazo gratuito fuera de la nube.
- Pruebas focales de Humo, render, movimiento y Canvas: 44/44. Revisión visual de arrastre, pendiente y confirmación con la skill develop-web-game y estado render_game_to_text. Build final correcto.


## 2026-09-22 — Humo y Oculto con el mismo aspecto en móvil

- El efecto compartido conserva el shader TokenMagic original en WebGL, con precisión alta cuando el dispositivo la admite, buffer preservado y comprobación de imagen vacía. Se retiró la aproximación 2D porque cambiaba la estética.
- Como respaldo visual se capturaron doce fotogramas reales del mismo shader, en dos densidades (zona y retrato). Dos sprites WebP de 76 y 87 KB los animan si el navegador no puede ejecutar o copiar el shader. En el harness móvil forzando WebGL desactivado, la captura completa muestra la misma niebla; en el navegador normal ambos canvases usan WebGL. Pendiente de comprobación física en el teléfono del usuario.

## 2026-09-22 — Registro ilustrado de curación

- La imagen de la poción ocupa la superficie completa de la entrada del registro y se funde hacia el fondo azul noche, con el texto, la tirada y el coste por encima. Las entradas sin imagen mantienen su disposición anterior.
- Prueba del panel: 6/6. Build de producción correcto. Capturas del componente real a 1440 y 390 px en `output/log-art-review/log-1440.png` y `log-390.png`; imagen cargada, arte del tamaño de la entrada y sin errores de consola.
- Pendiente: valoración estética del usuario antes de extender este tratamiento a nuevos tipos de registro con imágenes.

## 2026-09-22 — Impacto visual al perder Vida

- Un descenso confirmado de Vida dispara un destello cálido rojizo sobre el retrato, coordinado con la pérdida de bloques de la corona. La imagen no se remonta ni se mueve, y los controles quedan libres.
- El efecto se monta solo para una pérdida nueva; no se repite al cargar una escena, se cancela al curar, se reinicia ante otro golpe y se omite con movimiento reducido. Puede mostrarse en una ficha enemiga visible sin revelar su cifra de Vida.
- Prueba focal de componentes y render de Humo: 28/28. Build correcto. Capturas de impacto en escritorio y móvil en `output/token-damage-review/`; revisión de estado y consola sin errores. Pendiente de valoración estética del usuario.

### Simulador de revisión

- Vista aislada en `http://127.0.0.1:4214/?review=damage`, abierta en el navegador integrado. Permite repetir el golpe y elegir velocidad Normal (0,85 s), Lento (2,4 s) o Muy lento (5 s); la partida no cambia.
- Se comprobó la repetición, la Vida 8→6, la imagen y corona en escritorio y móvil de 390 px, sin desbordamiento ni errores de consola. Capturas en `output/token-damage-review/simulator-1440.png` y `simulator-390.png`.

## 2026-09-23 — Bomba explosiva

- Uso integrado: se selecciona dado y casilla de impacto sin alcance máximo; en ese momento se consume una bomba y el dado y se tiran una sola vez 2d8. La Presión compartida es `máx(0, dado + 2d8 − distancia a impacto)`. Después se elige una de cuatro orientaciones 2×2 que contienen el impacto.
- El área alcanza aliados, enemigos y lanzador; una criatura grande solapada resuelve una sola defensa y CD. Los tokens decorativos sin ficha de criatura no detienen la resolución. La cadena usa las defensas activas existentes y conserva tirada, Presión y costes entre objetivos, clientes y recargas.
- Se guarda el origen y la distancia del lanzamiento para que el selector siga mostrando los valores comprometidos. Un blanco retirado se salta sin interrumpir la cadena, incluso si su eliminación llega por snapshot remoto. Otra acción no sustituye una bomba pendiente en práctica.
- Verificación: 151 suites, 974 pruebas correctas (1 omitida), incluida la ruta completa multiobjetivo y la recuperación remota; build de producción correcto. Se ejecutó el cliente oficial de `develop-web-game` y se inspeccionó su captura, pero el navegador aislado solo alcanzó la pantalla inicial porque la escena requiere una sesión con acceso; queda una revisión manual de la secuencia visual en una partida real de máster y jugador.

## 2026-09-23 — Alcance legal de Arrojadiza

- La regla nueva sustituye el lanzamiento ilimitado de la entrada anterior: el dado de acción visible fija el alcance, el mayor si se comprometen varios; los enemigos usan su Base ofensiva. Una casilla fuera de alcance no puede confirmarse, no consume recursos ni dispara tiradas; la distancia sigue restando una vez de la Presión legal.
- La Bomba explosiva muestra en la plantilla y parábola la distancia frente al alcance, tiñe el lanzamiento inválido y valida otra vez los valores recientes dentro de la transacción. El alcance comprometido se conserva al orientar o reanudar la explosión.
- Los ataques con arma Arrojadiza muestran el alcance del dado elegido en Preparar ataque y bloquean su confirmación cuando no llega. Ajuste tampoco puede sustituir el dado por otro que deje el objetivo fuera de alcance.
- Verificación: 151 suites, 980 pruebas correctas y 1 omitida en ejecución secuencial; build de producción correcto. La primera ejecución paralela agotó el tiempo de una prueba ajena al cambio y la repetición secuencial pasó completa.


## 2026-09-23 — Bomba de brea
- Fuente leída: `documento_maestro_ttrpg_roguelite_v0_2_40.docx` (Bomba de brea, Bombas de zona sin Presión, Terreno difícil, Fuego e Inflamable). Se mantiene la regla más reciente del usuario para alcance enemigo = Base ofensiva.
- Definición tar-bomb; impacto legal, parábola existente y cuatro orientaciones 2×2; consumo transaccional de copia/dado y sincronización de aventura vinculada. Práctica sin crear combate.
- Terreno difícil cobra cada casilla atravesada de la ruta recta del Canvas, por huella completa y sin sumar manchas; integrado en previsualización PC, opciones móvil y validación del runtime; excepcional ignora recargo.
- Ignición ortogonal y expansión de ataques Fuego con Presión compartida, defensa independiente y deduplicación. Conserva Ajuste en blancos posteriores. Limpia brea al concluir cadena o combate; control del máster para Fuego sin Presión.
- TarGroundEffect: textura procedural Canvas2D compartida de 256px, reflejos viscosos lentos, pausa con documento oculto y movimiento reducido; no añade contextos WebGL ni modifica la visión del humo.
- Revisión aislada `output/tar-bomb-review`, puerto 4216. Flujo real de selección/colocación con confirmación simulada; runtime transaccional comprobado mediante pruebas. PC 1280 y móvil 390 sin errores de navegador. No se ha verificado en un móvil físico ni una partida real autenticada.

- Validación: batería completa 153 suites / 989 pruebas aprobadas / 1 omitida. Tras cerrar el caso de contraataque de Fuego y limpieza de cola, pruebas focalizadas: 5 suites / 36 pruebas aprobadas. Build final de producción aprobado, incluido el ajuste de cola. Oficial web_game_playwright_client ejecutado y capturas inspeccionadas en `output/tar-bomb-review/skill-final` y capturas PC/móvil.
- Contraataques Fuego: Excedente compartido sin otra tirada, excluye blanco ya resuelto y difiere su propagación si hay otra área resolviéndose; manchas incendiándose no se disparan repetidamente.

- Cierre: 33 pruebas de reglas/runtime/fin de combate aprobadas tras el último ajuste. Colocación táctil comprobada a 390px sin errores. Prueba visual disponible en http://127.0.0.1:4216/.

## 2026-09-23 — Retratos manchados de brea
- Overlay SVG ligero con salpicaduras y brillo viscoso, recortado al retrato y separado de borde/corona. Intensidad por proporción de huella cubierta; no se acumulan zonas superpuestas. Transición de entrada/salida y movimiento reducido. No cambia reglas ni añade estados persistentes. Simulador 4216 actualizado para entrar/salir.
- Validación del retrato: 19 pruebas relevantes aprobadas, build de producción correcto, capturas PC/móvil inspeccionadas. Entrada y salida táctil verificadas (opacidad 1 dentro / 0 fuera), sin errores en el simulador.

## 2026-09-23 — Brea orgánica en retratos grandes
- Sustituido SVG de gotas fijas por el material animado del suelo, compartiendo textura y bucle de dibujo; máscara procedural 512px con detalle fino, bordes suaves y menor cobertura en la cara. Conserva proporción de contacto y fundido al salir. Los retratos fuera de brea dejan de suscribirse a la animación.
- Simulador con tamaño ampliado, pruebas de entrada/salida táctil y capturas desktop/móvil; sin errores de navegador.
- Validación final: 19 pruebas relevantes aprobadas y build de producción correcto. Captura ampliada a 320px inspeccionada; entrada/salida táctil conserva opacidades 1/0. El aspecto no usa paths SVG ni siluetas fijas.

## Brea en todo el perímetro del retrato
- Corregido el corte heredado del borde cuadrado del charco: el retrato toma únicamente el interior opaco de la textura. Máscara radial alrededor de toda la circunferencia, independiente del tamaño; las fichas rectangulares usan su propio contorno. Conserva detalle, rostro visible y transición al salir.
- Validación: compilación del simulador correcta, captura ampliada inspeccionada, controles táctiles de entrada/salida correctos y sin errores de navegador; cliente oficial web-game ejecutado.

## Brea: recuperar reparto irregular
- El usuario rechaza la franja alrededor de toda la circunferencia. Restaurada la máscara de manchas irregular anterior, conservando el muestreo del interior opaco de la textura que elimina los cortes cuadrados. Sin cambios de reglas, recursos o interacción.


- Ignición de brea: presentación persistida de 5200 ms en todas las rutas de consumo (manual, ataque, explosión sin objetivos, contraataque y objetivo ausente). Canvas2D procedural compartiendo el reloj del evento; no añade daño ni terreno. Limpieza transaccional del máster y caducidad visual local. Corregida retirada accidental de brea en nextRound.
- Simulador en puerto 4216: botón Prender brea repetible, capturas ignition-flames/embers; revisión desktop, caducidad y replay sin errores. Tests de reglas/runtime y build en output/tar-ignition-*.log.


- 2026-09-24: Antídoto + Envenenado. Usuario confirmó aplicación ofensiva únicamente tras perder >=1 Vida. Documento: sin daño periódico, bloqueo de recuperación de Vida, no acumulable, fin de combate; Antídoto a uno mismo o Toque (misma casilla). No se implementa una regla de resurrección pendiente del documento.
- Reutilizado panel plegable de poción con selector de destinatario, recursos y copia transaccionales; persistencia de ambos activeRun cuando procede. Revalidación fresca y recibo idempotente. Venenosa disponible en modificadores, nativa vía aliases, aplicada en ataques/contraataques y registrada. Inspector admite status/statusEffects y retira ambos formatos.
- Efecto de retrato procedural verde compartido entre fichas; corregida acumulación alfa limpiando canvas entre fotogramas. Preview puerto4214 ?item=antidote&start=confirm; Playwright desktop1280 y mobile390: estado eliminado, Vida intacta, una copia consumida, sin errores JS. Arte del Antídoto en el preview leído de Forja (solo lectura); producción resuelve el arte del propio objeto.
- Tests de Antídoto: self/enemy, target linked runs, stale target/move/removal, transaction failure, duplicate confirm; veneno modificación HUD ambos bandos, daño cero/positivo, contraataque, rondas y fin. Logs output/antidote-*.log.

- Verificación final: 155 suites, 1012 pruebas aprobadas y 1 omitida; compilación de producción correcta. No se han desplegado cambios.


## Presteza y Vitalidad (2026-09-27)

- Implementadas con consumo transaccional y HUD de pociones, tanto para jugadores como enemigos (principal, Movimiento, Amenaza o Amenaza manual). Presteza +4 este turno y +1 base hasta final de combate; confirmado por el usuario que el +1 no se acumula. Vitalidad reemplaza su reserva por 2 bloques, absorbe antes que Vida normal, no se cura ni se acumula y persiste entre rondas hasta finalizar combate.
- Los bloques temporales tienen color dorado, revelado sincronizado con la pocion y fases separadas de perdida temporal/normal. Registro ilustrado distingue ambos recursos. Imagen precargada para observadores.
- El catalogo real tiene Presteza y el nombre antiguo "Balsamo de vitalidad menor"; reconocido tambien como Vitalidad sin modificar datos remotos.
- Validacion: 220 pruebas dirigidas en 16 suites, integracion de ataque y guardado comprobada; build de produccion correcto. Playwright en 1280 y 390 px para ambos consumibles, con arte real, sin errores. Vista local: puerto 4214, ?item=haste&start=confirm o ?item=vitality&start=confirm.
- No commit ni despliegue. Se preservan cambios previos del repositorio.

### Revisión visual de pociones y Vida temporal (2026-09-27)

- Unificada la fuente del +2 de la corona con los números de Vida. El inspector representa la misma reserva vidaTemporal con contador y segmentos dorados; mantiene independiente el máximo de Vida normal y actualiza consumo y retirada de la reserva.
- Sustituida la animación reutilizada de Antídoto para estos dos consumibles: Presteza adapta Air Field y Vitalidad adapta Magic Field de TokenMagic. GLSL atribuido y con licencia en src/vendor/tokenmagic/potionFields.js y THIRD_PARTY_NOTICES.md. Efectos transitorios de 3200 ms sobre el retrato, sin cargar imágenes, con movimiento reducido y contexto WebGL compartido.
- Validación: 57 pruebas en 5 suites, build de producción correcto, inspección de capturas desktop y móvil 390x844 para ambas pociones. Shader renderizado sin errores; tipografía del contador temporal comprobada en navegador. Evidencia y scripts en output/potion-fx-review. Vista con inspector: puerto 4214, ?item=vitality&start=confirm&zoom=3&inspector=1.
- Pendiente únicamente valoración estética del usuario. Sin commit ni despliegue.

### Estoque y competencias — 28/09/2026
- Revisada la definición remota weapons/Estoque: tenía Crítico, Destreza y Perforante, sin competencia ni Duelista. Actualizada solo esa entrada a v0.2.40 con precondición de updateTime; copia anterior y posterior en output/estoque-catalog-*.json. No se ha reactivado la entrada eliminada sheet-weapon-estoque.
- Confirmadas las competencias Simple y Marcial del Pícaro maestro. Corregida la falsa pérdida de rasgos cuando category contiene weapon/weapons en vez de una competencia; soporta nombres españoles e ingleses.
- Duelista visible en el selector individual mediante displayTraits, sin transferirlo a la otra mano ni a la resolución ofensiva. La sincronización Canvas refresca inventario y loadout con la Forja conservando recursos e identidades de copias.
- Validación: 69 pruebas en 6 suites, build de producción, cliente de develop-web-game e interacción selector → preparar → confirmar en 1280x900 y 390x844 sin errores de página. Perforante comprobado fuera y dentro de Duelo, con y sin Duelista; pérdida real de competencia respetada. Evidencias en output/estoque-review. Sin commit ni despliegue de código.

### Golpe sucio del Pícaro — 28/09/2026
- Implementado el gasto base de Astucia pendiente: Confirmar ataque tira y compromete dados; si hay Astucia y un dado original de arma Toque/Duelista/Arrojadiza, abre awaiting-cunning antes de defensa. Permite continuar gratis o pagar 1 una sola vez, repetir un dado y conservar original/nuevo en awaiting-cunning-choice. Respeta elegibilidad por mano, excluye acción/modificadores/furtivo y conserva/reemplaza únicamente la cadena crítica del dado elegido.
- Transacción de escena + activeRun, autoridad de control/reserva remota, bloqueo de doble clic, tirada estable al reintentar y decisión guardada compartida. APIs y ventana defensiva bloqueadas hasta decidir. Brea prendida por un ataque espera la decisión para fijar la Presión compartida definitiva.
- Ventana reutiliza arte fundido y composición del combate aprobado. Dados de Astucia en verde azulado, comparación con Presión final por opción, coste y registro explícitos. No implementa generación de Astucia, Furtivo ni habilidades de niveles posteriores.
- Vista aislada: http://127.0.0.1:4222/?mode=cunning&start=confirm . Elegir d6, confirmar, repetir y elegir resultado. Capturas y prueba completa desktop/móvil en output/cunning-review.
- Validación: 146 pruebas dirigidas en 11 suites; cobertura de gasto, rechazo por reserva/control/dado inválidos, defensa bloqueada, Astucia cero, no gastar, conservar original, críticos, doble clic y reintento de transacción con guardado atómico de aventura. Revisión visual final 1280x900 y 390x844 sin errores de página, con fundido continuo, botones legibles y comparación de Presión. Código local, sin commit ni despliegue.
- Compilación de producción completada correctamente (`output/status-build.log`). Cambios locales, sin despliegue.
- Verificado: 21 pruebas / 3 suites correctas (recursos, buffs y confirmación del escenario). Playwright ratón y móvil táctil: 2→1→0 reflejado en inspector y token, Vida normal intacta, sin errores JS; captura móvil inspeccionada. Cliente develop-web-game ejecutado.

## Alineación sobre el marco rectangular (2026-09-28)
- Solicitud: estados centrados en el borde izquierdo como Compartido; Vida inferior alineada igual que Postura superior. Anclajes a 3 unidades fuera del token, centro del trazo de selección. Sigue los bordes girados manteniendo iconos derechos. Diseño circular conservado.
- 31 pruebas / 3 suites pasan, incluida la prueba de coronas antes obsoleta ahora actualizada al nuevo anclaje. Revisión visual PC/móvil, 0.25, 2x2, rotación y múltiples estados; cliente develop-web-game ejecutado y capturas inspeccionadas. Sin cambios de reglas.

## Corrección y retirada de Vida temporal (2026-09-28)
- Nueva petición sustituye la restricción previa del inspector: los bloques vacíos ahora permiten restaurar manualmente hasta el bloque pulsado; «Retirar extra» elimina stats.vidaTemporal y sus huecos. Mantiene Vida normal y reglas de curación automática. Respeta el guardado existente mediante Confirmar cambios.
- 72 pruebas / 4 suites correctas, incluyendo curación automática. Playwright PC y móvil: gastar 2→1→0, restaurar 2, retirar reserva y comprobar desaparición; sin errores JS. Captura móvil inspeccionada y cliente develop-web-game ejecutado.

## Vida temporal: edición discreta (2026-09-28)
- Usuario rechaza la fila de ayuda y el botón Retirar extra. Eliminados. La cifra dorada +N existente pasa a ser el acceso para retirar la reserva, con tooltip y nombre accesible; los segmentos conservan gastar/restaurar. Sin nuevos elementos visibles.
- 8 pruebas del inspector pasan. Revisión Playwright ratón y táctil conserva gastar/restaurar/retirar; cliente develop-web-game ejecutado.

## Vendaje y Sangrado (2026-09-28)
- Fuente: documento_maestro_ttrpg_roguelite_v0_2_40.docx, párrafos 423–430, 868 y 1764–1765; artículo Vendaje y su imagen de Forja comprobados mediante lectura del catálogo, sin escrituras remotas.
- Vendaje integrado en HUD y flujo de consumibles: un dado sin importar el resultado, objetivo propio o criatura a Toque, consumo de una unidad, eliminación exclusiva de Sangrado, aventura enlazada y registro atómicos/idempotentes. Enemigos usan el sistema de pagos de consumibles existente. Imagen precargada y animación de entrega con tonos de lino.
- Sangrado obliga a elegir al comienzo de la activación entre 1 Vida (temporal primero) y renunciar al Movimiento básico. Correr sigue permitido; quitar Sangrado después de elegir no devuelve ese Movimiento. No acumula; una aplicación durante la propia activación espera a la siguiente. Se elimina al terminar combate. El inspector permite aplicación/retirada; armas y modificadores Sangrado requieren daño real de Vida y respetan la supresión de rasgos. El distintivo espera a su fase del resultado. Se desactiva para perfiles Canvas el antiguo daño por gastar Velocidad del sistema de rol.
- Elección protegida por transacción y clave de activación, control de ficha, revisión de aventura y rechazo de acuses antiguos; guarda movimiento/vida y registro juntos. Ataques, consumibles, Correr, movimiento y fin de activación esperan la elección pendiente.
- Verificación final: 177 suites completas correctas, 1217 pruebas pasan y 1 omitida; compilación de producción correcta. Playwright escritorio 1280×900 y móvil 390×844: elección, panel ilustrado, pago, consumo único, retirada del estado y Vida intacta; sin errores JS. Capturas revisadas en output/bandage-review, cliente develop-web-game ejecutado. Prueba aislada disponible en http://127.0.0.1:4230/?item=bandage&zoom=3. No se ha desplegado ni modificado una partida real.

## Efecto de Sangrado y cura de Vendaje (2026-09-28)
- Petición: un estado visual reconocible sobre el token como Envenenado y una cura de Vendaje comparable a Presteza/Vitalidad. Añadido TokenBleedingEffect: manchas y regueros carmesí animados, textura Canvas compartida a 24 fps, círculo o máscara alfa fija de la figura; pausa con pestaña oculta, fotograma estático con movimiento reducido y limpieza al retirar estado. Respeta isPresentedBleeding para no anticipar la fase del ataque.
- Vendaje usa modo propio del shader de campos existente: bandas luminosas entrelazadas color lino, barrido y cierre; sin botella ni imagen descargada en la animación. Mantiene la conexión entre criaturas cuando el origen es visible. El reloj del evento llega también al efecto de Sangrado: empieza a retirarlo a los 1050 ms y termina con fundido. Reaplicar interrumpe correctamente la retirada.
- 100 pruebas / 7 suites pasan: reloj y no repetición de la cura, eliminación/recuperación del estado visual, máscaras, transferencia visible y consumo. Producción compila. Playwright confirma shader real ready, limpieza, reaplicación y ausencia de errores en círculo 2×2, figura 2×2 y móvil; consumo real revisado de nuevo en escritorio/móvil. Capturas inspeccionadas en output/bleeding-fx-review. Cliente develop-web-game ejecutado e inspeccionado.
- Revisión repetible: http://127.0.0.1:4230/?item=bandage&combat=off&selected=0&review=bleeding&zoom=4 ; añadir cutout=1 para figura transparente. Botones Aplicar Sangrado / Ver Vendaje exclusivos de la maqueta. Pendiente únicamente de valoración estética del usuario, sin cambios en reglas ni despliegue.

## Bola de fuego: efecto y tiempo para resolver (2026-10-07)
- Petición: mejorar lanzamiento y explosión usando TokenMagic u otros efectos como referencia; el máster y el jugador que resuelve deben ver el efecto antes del panel. Se revisan Fire v2, Sparks y Shockwave, con carga, vuelo, expansión y brasas; reloj local compartido entre efecto y resolución, sin reactivar sucesos antiguos.

- Implementado ruido Fire v2 GPL de TokenMagic, vuelo con estela, explosión turbulenta, onda y brasas/humo, con GPU acotada a 896 px por eje y 30 fps. Origen alineado con el render real de la ficha; fallback CSS y señal estática breve para movimiento reducido. Licencia/origen en THIRD_PARTY_NOTICES.md.
- Reloj único del workspace: cada cliente observa el lanzamiento una vez y ve 3 s antes de su panel de defensa, con cola hasta 4,4 s para espectadores. No reproduce escenas iniciales, duplicados, cambios de escena o reconexiones; no reinicia con cada objetivo. No cambia costes, daño, área ni tiradas.
- Verificación: 184 suites pasan, 1273 pruebas correctas y 1 omitida; producción compila. Playwright confirma máster lanzador, jugador defensor con 2,2 s de retraso y espectador, resolución posterior, móvil táctil 390×844, WebGL real, fallback sin GPU y pérdida de contexto, movimiento reducido y limpieza sin superficies ni RAF pendientes. Sin errores JS. Cliente develop-web-game ejecutado dos veces y capturas/estado inspeccionados; evidencia en output/playwright/fireball-fx. Sin escrituras remotas, commit ni despliegue.

## Barrera rúnica (2026-10-09)
- Petición: «Okei dale» a implementar el siguiente conjuro recomendado tras la Niebla aprobada. Leído de nuevo el maestro más reciente en Descargas: documento_maestro_ttrpg_roguelite_v0_2_42.docx, 9.5.4/9.5.7. Una copia + un dado ignorado, Mago/aliado visible al alcance, +1 CD hasta el final del combate, sin acumulación. Primera prueba: resonancia de Crítico/Veneno y Adaptación contra Conmoción por 1 Maná. No inventar el catálogo ampliado pendiente ni modificar el maestro.
- Confirmación transaccional con revalidación de control, recursos, alcance, visión/configuración vigente, aliado, inmunidad existente y ausencia de Barrera; sincronización de costes y acuse idempotente. CD y protecciones temporales residen en la escena, sin alterar estadísticas base de aventura. Finalizar combate retira todas las Barreras. Compatibilidad con Conservación, práctica, escudo, Perforante y neutralización pasiva de rasgos. No elimina Oculto ni cura veneno existente.
- Panel y tres ranuras aprobadas, imagen heredada reconocida por nombre canónico, selector de retratos Mago/aliados, detalle de CD temporal en inspector/defensa y registro de apoyo. Efecto procedural propio: filamentos de luz, envoltura y escritura de runas, sello estático persistente y respuesta breve a ataques de 0 o más daño. Superficie WebGL limitada a 896 px, 30 fps, fallback CSS/contexto perdido y movimiento reducido. Origen/objetivo ocultos no revelados; seguimiento de posición y reloj local completo, sin repetir montajes ni impactos históricos.
- Verificación: suite completa de 191 suites correcta (1343 pruebas pasan, 1 omitida), más la comprobación final del alias de imagen. Producción compila. Playwright escritorio 1280×1000 y móvil 390×844: coste, selección, imágenes/panel, sin desbordamiento y 0 errores JS; WebGL real, pérdida de contexto a fallback, seguimiento sin reiniciar reloj, receptor tardío, origen/objetivo ocultos, movimiento reducido, retirada al finalizar y respuesta a golpe. Cliente develop-web-game ejecutado, captura/estado inspeccionados. Demo y vídeo locales en output/barrier-*; sin escrituras remotas, commit ni despliegue. Valoración estética de Barrera pendiente.

## Mejora del efecto de Barrera rúnica (2026-10-09)
- Petición: «Mejora el efecto ya sabes». Mantiene las reglas, recursos y reloj del conjuro; refina la carga, el vuelo mediante tres filamentos dorados entrelazados, la piel luminosa con pliegues y la onda de cierre. Las runas se dibujan progresivamente y los golpes emiten una onda breve; el sello persistente conserva el retrato legible y permanece quieto.
- Consultada la galería TokenMagic (Magic Field/Waves). Reutiliza los helpers de ruido Fire v2 ya atribuidos, con composición propia y sin distribuir medios del repositorio. Superficie limitada a 896 px y 30 fps, alternativa CSS con tres estelas y velo; al perder WebGL se oculta el canvas averiado. Movimiento reducido desactiva todas las animaciones de lanzamiento y conserva una señal estática breve.
- Verificación: 51 pruebas / 3 suites correctas y producción compilada. Playwright confirma WebGL real sin errores, móvil de 390 px sin desbordamiento, alternativa tras pérdida de contexto sin rectángulo blanco, cero animaciones y retirada en movimiento reducido. Cliente develop-web-game ejecutado y captura/estado inspeccionados. Vídeo y GIF en output/barrier-fx2-*, demo existente actualizada en 4206. README, DESIGN y atribuciones actualizados. Valoración estética pendiente del usuario; sin commit ni despliegue.

## Barrera persistente sin runas (2026-10-09)
- El usuario rechaza las runas y pide una protección en movimiento continuo sobre el token, como Sangrado/Envenenado/Oculto, conservando la reacción al impacto. Eliminados todos los glifos del lanzamiento y del estado; sustituido el sello quieto por luz dorada con pliegues, corrientes por el contorno y destellos. Cada golpe ilumina la piel y reinicia una onda breve, sin parar el flujo persistente ni repetir golpes guardados.
- Texturas Canvas 2D compartidas de 256 px, 24 fps para círculo y figura; el recorte alfa permanece fijo en el token. Un solo ciclo para las fichas activas, pausa al ocultar la pestaña y liberación al retirar la última Barrera. Movimiento reducido conserva un fotograma estático y un aviso de impacto breve. Sin cambios de costes, CD, alcance o duración.
- 52 pruebas / 4 suites correctas, incluido ciclo compartido, pausa/reanudación, liberación y versión estática; conserva pruebas de costes y relojes de lanzamiento. Playwright: píxeles cambian tras finalizar el lanzamiento y tras el impacto, cero glifos, retirada al finalizar combate, móvil 390 px sin desbordamiento, máscara de figura con huecos transparente y estático en movimiento reducido. Sin errores JS. Cliente develop-web-game ejecutado; capturas y estado inspeccionados. Evidencia en output/barrier-flow-*; referencias durables del acabado rechazado y la revisión en docs/design/references/barrier-*.png. Demo existente de 4206 actualizada con Barrera activa; nuevo acabado pendiente de valoración. Sin commit ni despliegue.
- Compilación final de producción correcta (output/barrier-flow-build-final.log); comprobación de diferencias sin errores. La demo abierta conserva la protección activa y el control Probar impacto.

## Barrera persistente con campos TokenMagic (2026-10-09)
- El usuario rechaza el acabado 2D por su calidad y pide aprovechar realmente TokenMagic u otra librería, al nivel de la aplicación del bálsamo. Revisados el renderer de Vitalidad/Presteza, la galería oficial y forcefield.js de TokenMagic en la revisión ya atribuida. La nueva piel llama directamente a noisy (Magic Field del bálsamo) y surface4d (Air Field de Presteza); ambas funciones y sus helpers proceden de src/vendor/tokenmagic/potionFields.js.
- Sustituido el material 2D por una membrana WebGL dorada con turbulencia, vetas luminosas y halo irregular, sin glifos. El golpe modifica las coordenadas del campo, aumenta la luminosidad y expande una onda; al terminar vuelve al material permanente. GPU compartida de 320 px a 24 fps, un render por forma/preferencia para fichas en reposo y render individual breve durante el golpe. Pausa con pestaña oculta, limpieza de recursos al retirar el último token, fallback y recuperación tras pérdida de contexto. Máscara alfa fija en figuras y versión estática con aviso breve en movimiento reducido.
- 53 pruebas / 4 suites y compilación de producción correctas. Playwright confirma shader ready real, glError 0, dos fichas con un único contexto, pérdida a fallback y recuperación de ambos materiales, movimiento tras lanzamiento/impacto, retirada al finalizar, móvil 390 px, máscara transparente y modo reducido. Sin errores JS. Cliente develop-web-game ejecutado; captura y estado revisados. Vídeo/GIF y comprobaciones en output/barrier-magic-*, referencia durable en docs/design/references/barrier-magic-review.png. README/DESIGN/atribuciones actualizados, efecto anterior marcado como rechazado; nueva valoración pendiente. Demo existente actualizada con protección activa. Sin commit ni despliegue.

## Barrera: carga, impacto y llegada sincronizados (2026-10-09)
- El usuario acepta el material TokenMagic («mucho mejor») y pide tres correcciones: carga del Mago similar al receptor, impacto más sutil y no anticipar la protección ni +1 CD durante el vuelo. ArcaneBarrierSurface comparte la membrana Magic Field/Air Field entre carga y protección, con círculo o máscara alfa fija. Retirado el material distinto del lanzamiento; conserva los filamentos y una onda de llegada suave. Menos distorsión/luz en el golpe, decaimiento más rápido y onda de 650 ms.
- Reloj de llegada común entre shader y presentación del token (1450 ms; 600 ms con movimiento reducido). La membrana y +1 CD aparecen juntos con fundido breve al llegar; recepción tardía usa su propio inicio local. Barreras guardadas sin lanzamiento vigente aparecen inmediatamente; duplicados no reinician ni ocultan otras protecciones. La protección lógica y sus costes siguen confirmándose atómicamente, sin cambiar reglas. Retirar el conjuro limpia los temporizadores.
- Verificación: 61 pruebas / 5 suites pasan; producción compila y diff sin errores de formato. Playwright confirma carga GPU real, ausencia de protección antes de llegar, aparición conjunta, jugador receptor tardío, movimiento sin reinicio, lanzador/objetivo ocultos, aplicación propia, fallback tras pérdida de contexto, limpieza, impacto que vuelve al reposo, máscara de figura, movimiento reducido y móvil 390×844 sin desbordamiento. Sin errores JS. Cliente obligatorio develop-web-game ejecutado; captura y estado inspeccionados. Demo existente de 4206 actualizada; vídeo y GIF en output/barrier-sync-*, fotogramas duraderos en docs/design/references/barrier-sync-*.png. README/DESIGN/atribuciones actualizados. Pulido pendiente de valoración estética; sin commit ni despliegue.

## Barrera: +1 CD integrado con el nombre (2026-10-09)
- Petición: mejorar únicamente el marcador y su integración estética al seleccionar/interactuar con el token, considerando nombres y marcadores existentes. Retirado el rótulo superior del efecto. TokenReadout comparte ahora un segmento dorado con Shield y +1 CD; en reposo muestra únicamente ese segmento y al seleccionar/hover reúne nombre, Vida autorizada y bonificación. Misma familia/cifras que la corona, tamaño inverso al zoom y orientación compensada. CanvasTokenName recibe solo identidad, Barrera y reloj; sin Vida/CD privados, y funciona sin nombre y en perfiles heredados.
- useArcaneBarrierPresentation comparte el reloj entre membrana y nueva etiqueta; sigue esperando 1450 ms o 600 ms con movimiento reducido. La banda deja espacio bajo el tirador de tamaño (medidas reales de escritorio/móvil) y compensa el contorno de una figura girada. No altera las coronas, controles ni nombres de tokens sin Barrera. Conserva costes y reglas.
- 70 pruebas / 7 suites pasan, incluyendo reloj de llegada local para etiqueta+membrana, receptor tardío, retirada, nombre pasivo/sin nombre, coronas Canvas/Board y límites de modo. Producción compila. Playwright usa la factory real de tokens: reposo, hover, clic/selección, deselección, nombre largo + Vida temporal en móvil 390×844, observador sin recursos, figura 2×2 a 45°, zoom lejano, movimiento reducido y retirada al finalizar combate. Sin errores JS; captura y estado revisados. Verificación normal adicional registra ausencia antes de llegar y aparición conjunta. Cliente obligatorio ejecutado e inspeccionado (captura aislada del canvas del lanzador; las capturas completas del renderer se revisan con CLI). Evidencia en output/barrier-marker-*, referencias duraderas en docs/design/references/barrier-cd-*.png.
- Detector mecánico ejecutado una vez: separadores/esquinas existentes del renderer conservados, fuera de alcance; pliegue de anchura de 160 ms intencional, limitado a la banda absoluta en selección/hover y desactivado con movimiento reducido. No mueve mapa, retrato ni corona. El sandbox exige caché de Jest dentro de output y ejecución de Chrome de prueba fuera del aislamiento, autorizada por revisión automática. Demo existente actualizada; acabado pendiente de valoración. Sin commit, despliegue ni escritura de partidas reales.

## Barrera: alternativa elegida entre los estados (2026-10-09)
- El usuario elige el medallón entre los estados tras comparar tres propuestas y pide quitar su línea interior. TokenStatusBadges presenta un escudo con +1, sin aro interior ni pequeño trazo ornamental. Es un marcador derivado de la protección, no una condición nueva; reserva su lugar junto a los estados habituales sin desplazar su capacidad ni cambiar +N. Se retira el segmento de bonificación del nombre. Conserva escala de pantalla, contrarrotación, máscaras y controles existentes, lectura pública sin recursos y reloj local de llegada compartido con la membrana.
- 79 pruebas / 8 suites pasan y producción compila. Se actualizan los casos de llegada normal/reducida, receptor tardío, snapshots y retirada; se añade conservación del contador de estados agrupados. Playwright comprueba ausencia antes de llegar, medallón con un único contorno de escudo y sin sombra interior, selección/deselección, overflow, impacto, móvil, observador tardío sin cifras, figura 2×2 a 45°, movimiento reducido y retirada al finalizar. Sin errores JS; detector de los componentes modificados sin hallazgos. Cliente develop-web-game ejecutado, captura y estado inspeccionados, además de vistas completas del renderer con CLI. Evidencia en output/barrier-states-*. README y DESIGN actualizados con la elección expresa; demo existente de 4206 actualizada. Sin commit, despliegue ni escritura de partidas reales.

## Tokens desde imágenes — sistema del encuentro (2026-10-15)
- Causa: addTokenToCanvas solo guardaba imagen y geometría, sin perfil de combate; abría recursos antiguos y no entraba en Ronda.
- Canvas inicializa el perfil editable de enemigo/PNJ del modo guardado mediante su contrato de modo; imagen, geometría y creación del Tablero de cartas se conservan. Sin enlace artificial al bestiario. Campaña incorpora RD y Defensa; Roguelite conserva CD. Las estadísticas se mantienen separadas al alternar sistemas.
- Verificación: 17 pruebas pasan en 3 suites, incluyendo clic real del componente de biblioteca, inspector y preparación de Ronda para ambos sistemas, separación del Tablero y uso del modo guardado. Datos de Firebase simulados; sin desplegar ni modificar partidas remotas.


## Correcciones tras la sesión de Campaña (2026-10-16)
- Informe del usuario: PNJ aliados manuales separados en iniciativa, dificultad al correr/ver destino, último token inaccesible en la barra y bloqueo al reabrir una activación. Inspección de PLAYTEST en solo lectura: Henry y Dan tienen teamId aliados pero sus bloques se separaban por profileId; Vito también conserva teamId enemies. No se modifican documentos remotos.
- Campaña agrupa participantes consecutivos por equipo explícito, manteniendo side mecánico de PNJ y sus acciones/estadísticas. La reconciliación de rondas existentes mantiene los turnos realizados, recursos y personaje activo. Roguelite conserva la agrupación anterior por clase de enemigo/iniciativa. El timeline y los permisos usan el mismo combate reconciliado.
- La barra incorpora desplazamiento horizontal con controles, rueda, teclado y gesto táctil, más seguimiento del bloque activo/selección. Mantiene la composición y estética original.
- Reabrir turno consulta y actualiza transaccionalmente el combate remoto reciente. Al completar una activación reabierta se saltan los bloques ya completados. Las escrituras en cola capturan su estado e items, sin sustituirlos por referencias que una instantánea tardía pueda sobrescribir. Un dado ya sumado a Correr informa de ello sin volver a sumarlo.
- Confirmado por estructura de capas y revisión visual: el destino y las opciones táctiles quedaban debajo de la niebla. La guía propia (contorno, recorrido, coste/disponible) y las casillas táctiles se muestran encima, con visión en el origen hasta confirmar. No revela contenido del mapa ni enemigos. No se puede reconstruir con certeza el incidente exacto de Yuuzu: el historial guardado no contiene su secuencia completa ni registraba reaperturas anteriores.
- Verificación: 950 pruebas / 103 suites de Canvas, componentes tácticos, CanvasSectionSmoke y CombatHUDMovement pasan. Se añade después un caso de instantánea tardía y se vuelven a pasar los 4 casos de runtime (951 casos distintos en conjunto). Producción compila y diff check sin errores. Pruebas de reapertura como máster y jugador con servidor simulado, Correr, movimiento y avance tras bloques completados.
- Playwright: componentes reales de timeline y viewport en fixture aislada sin Firebase real; 16 participantes, controles/rueda/Home, seguimiento y selección del último, swipe táctil CDP a 390x844, destino 6/8 después de Correr sobre niebla. Capturas desktop/mobile inspeccionadas, sin errores JS en la ejecución final. Evidencias: output/playwright/campaign-session*, incluida la compilación. Los dos errores iniciales correspondían al montaje incompleto del fixture y se corrigieron antes de validar.
- README actualizado. Todo en local, sin commit ni despliegue.

## Iniciativa — arrastre con ratón (2026-10-16)
- Petición: añadir pulsar y arrastrar en PC; el usuario confirma que ya ha corregido el equipo de Vito.
- La barra captura el puntero del ratón desde la pulsación izquierda, conserva el clic normal sobre retratos y diferencia el arrastre a partir de 5 px. Desplaza la barra desde retratos o huecos, continúa fuera del contorno y evita seleccionar tokens al soltar. Cursor grab/grabbing; las imágenes no inician un arrastre nativo. El gesto táctil sigue siendo nativo.
- Verificado con Playwright sobre el componente real: arrastre, clic con temblor de 2 px, ausencia de selección accidental, salida del contorno, liberación, teclado y gesto táctil a 390 px. Sin errores JS. Las 2 pruebas existentes del timeline pasan y el fixture compila; diff check sin errores. README y DESIGN actualizados; solo local, sin commit ni despliegue.


## Laboratorio Foundry · Roguelite (2026-10-16)
- Autorización: experimentar con el Foundry instalado, sistema Roguelite propio, sin compras ni módulos de pago. Solo local; mundo separado de Prueba y de Campaña. No se edita la aplicación web ni Firebase.
- Código aislado en integrations/foundry. Sistema nativo para v14.361, modelos y fichas Actor/Item, catálogo con arte original, escenario SVG propio, muros/luces nativas, tokens circulares y coronas, inspector y dock NOMA en español. Compilador reutiliza reglas puras y ActionDieSvg existentes.
- Combate: iniciativa y agrupación, reservas, movimiento/Correr, reapertura, Presión/CD/Vida, defensa enemiga consumiendo acción principal, sobrante y conjuntos. Solicitudes de jugador comprobadas por autor de ChatMessage y propiedad de Actor.
- Comprobado en Foundry real con GM y Jugador de prueba: reserva sincronizada, carrera, arrastre, ataque inmediato después del movimiento, defensa, guardado de ficha, creación de armadura y movimiento tras reabrir turno. Pruebas puras pasan. Corregidos centro interpolado al atacar y adaptación de selección de defensa enemiga (IDs frente a selección validada).
- Capturas completas inspeccionadas. Cliente develop-web-game ejecutado con estado correcto; captura aislada negra, por lo que la comprobación visual se hace con navegador completo. No se afirma verificación móvil ni equivalencia completa. Efectos específicos, progreso y generación de run aún manuales/pendientes; detalles en integrations/foundry/README.md.
- Fuentes: maestro roguelite v0.2.42, export local de solo lectura e ilustraciones configuradas. Empates de iniciativa favorables a héroes solo en adaptador Foundry. Datos importados no son validación de balance. Sin commit ni despliegue.

## 10/11/2026 · Bloqueo de visión y destino de los PNJ

- El máster puede activar «Bloquea la visión» en el inspector de las fichas del Canvas. Se guarda el contorno de las imágenes transparentes y se transforma con la ficha. La niebla conserva el arte de la criatura en su propia sombra y respeta los obstáculos que tiene delante.
- El usuario confirmó que «Gran canal» admitió enemigos tras cambiar el modo a Campaña. El aviso de despliegue indica junto al botón el nombre del mapa en transmisión y, cuando procede, el ajuste de sistema. La escritura consulta la transmisión dentro de la transacción.
- Verificados el muro de carne, los tokens delante y detrás, el giro, el cambio de tamaño y el interruptor en escritorio y móvil emulado. Se comprobó el despliegue en un encuentro aislado con y sin el sistema correcto.
- Pasaron 235 suites de Jest y la compilación de producción. Se publicaron y verificaron los archivos de entrada y estilos en los dos sitios de Hosting.

## 10/11/2026 · Refuerzos e iniciativa de Campaña

- Las fichas habilitadas que se añaden durante los turnos aparecen como refuerzos pendientes y entran en la siguiente ronda. El máster puede incorporarlas a la actual desde el inspector o el panel de Ronda. El bloque activo y las activaciones resueltas se conservan.
- Los PJ que entran en la ronda preparan su iniciativa con dados digitales o anotados. Los PNJ reciben acciones y Amenaza al incorporarse. «Participa en combate» se guarda por ficha. Una ficha con turno concedido sale de la iniciativa al avanzar de ronda.
- La preparación inicial de Campaña se confirma con «Empezar combate». Las incorporaciones y el cambio de ronda se resuelven con el encuentro actualizado en Firestore.
- Verificado con dos clientes en Edge, incluido el panel táctil del jugador y el interruptor del máster en móvil emulado. Pasaron 236 suites de Jest y la compilación de producción. Verificado el despliegue en ambos sitios de Hosting.

## 17/11/2026 · Abrojos en el terreno peligroso

- Campaña y Roguelike permiten elegir «Abrojos» desde el inspector de una zona de peligro. «Rayado» es el aspecto inicial. El WebP original de Forgotten Adventures ocupa 43.854 bytes y se repite por casilla. La confirmación aparece al completarse el guardado del aspecto.
- Comprobados el guardado, la recarga y la recepción del cambio por el jugador en dos ventanas. Probados los tamaños de 1×1, 2×2 y 3×1 con ratón, y la creación, selección y redimensión táctil a 2×1 en móvil emulado. Los botones de edición del Canvas quedan por encima de la regla de zoom en móvil.
- Pasaron 236 suites de Jest y 25 pruebas de las suites afectadas en la compilación final. Publicado y verificado el contenido de JavaScript, CSS y WebP en ambos sitios de Hosting.

- El usuario detectó juntas en el patrón de una pieza por casilla. El Canvas compone una dispersión continua con las tres variantes oxidadas de la misma biblioteca. Las piezas cruzan las divisiones de la rejilla y conservan posición y tamaño al cambiar las dimensiones. Se comprobó el recorte al redimensionar en PC y móvil y la coincidencia de la distribución en dos clientes. Pasaron 236 suites y la compilación. La corrección y los tres WebP están publicados y verificados en los dos sitios.

- En la revisión manual el usuario señaló montones en la dispersión. Se usa únicamente la pieza individual y se aplica una separación mínima también en la unión de los bordes de la textura. Verificados la ampliación a 4×3, la posición estable al redimensionar en ratón y táctil y las 20 pruebas de distribución y Canvas. Revisión disponible en localhost.

- El usuario señaló piezas cortadas en los límites. Una máscara elimina las piezas incompletas del perímetro y conserva la posición del resto. Se compararon los cuatro bordes ampliados en Edge y Firefox, se verificó el redimensionado en escritorio y móvil emulado y pasaron 24 pruebas. Revisión disponible en localhost.

## 19/11/2026 · Parry libre al volver al móvil

- El bloqueo del teléfono podía dejar la sala mostrando una parada anterior hasta recargar. La sala restablece la escucha al volver al primer plano o recuperar la red y renueva la presencia inmediatamente. Una respuesta tardía de la conexión anterior se descarta. Solo el dispositivo que guarda la elección fijada puede completar su revelación.
- Se reprodujo el fallo anterior para ambos roles. En Edge con móvil emulado y Firestore Emulator se congeló la pestaña y se desconectó la red en tres paradas. Se verificaron la confirmación del rival durante el bloqueo, el cambio de ronda y la conservación de una selección múltiple pendiente. La sesión de máster del ordenador mantuvo Parry cerrado y el espectador recibió el resultado tras las dos confirmaciones.
- Compilación de producción correcta. Pasaron las 238 suites de Jest, con 1670 pruebas correctas y una omitida. La corrección está disponible en local.

## 20/11/2026 · Movimiento del máster en el Canvas de Campaña

- Se reprodujo el retroceso con ratón y táctil en un encuentro aislado. El Canvas y la ventana confirmaban el mismo gesto. La primera transacción guardaba la casilla y el gasto. La segunda fallaba por la revisión de combate y restauraba el origen en la vista del máster. La copia de octubre protegía solo el desplazamiento forzado. La comprobación de revisión aparece en la versión de refuerzos del 10 de noviembre.
- El Canvas procesa cada arrastre del máster una vez. La transacción comprueba la casilla de origen, la ronda, el estado de la ficha y la movilidad disponibles al guardar. Dos arrastres distintos pueden resolverse en orden aunque siga pendiente la primera confirmación. Si se rechaza el movimiento, la vista recupera la última posición sincronizada.
- En Edge se probaron dos movimientos consecutivos con ratón y entrada táctil, en escritorio, tableta y teléfono emulados. También se comprobó el movimiento por casilla en el teléfono y dos arrastres enviados antes de recibir la primera respuesta. Las pruebas de regresión cubren el fallo de conexión, el cambio de ronda, una ficha movida por otro cliente, el desplazamiento forzado y la confirmación en dos pasos del jugador.
- Pasaron las 238 suites, con 1678 pruebas correctas y una omitida. Se publicó la compilación `main.9fbc8529.js` y se verificaron los 271 archivos de cada sitio de Hosting, además del HTML, el manifiesto, JavaScript y CSS servidos por ambos enlaces.

## Canvas 3D de Roguelike · 25/11/2026

Se integró una mesa independiente en las entradas de Máster y Jugador. La sala conserva los puestos, las piezas encajadas y sueltas, las tiradas y el equipo dejado en cada escenario. El libro del máster permite preparar el escenario, supervisar un puesto y deshacer jugadas. El servidor filtra los secretos y los píxeles del mapa para cada personaje.

La prueba de navegador incluye Firefox, cuatro sesiones de jugador, dos de la misma clase, arrastre táctil emulado, lanzamiento y recuperación de un hacha, visión a través del tronco, reconexión y viaje de ida y vuelta. También se abrió una copia de «Nuevo Encuentro» y se verificó su fondo individual. La prueba se reproduce con el servidor de desarrollo en marcha, Playwright en el entorno y `node scripts/test_canvas3d_browser.cjs`. `CANVAS3D_TEST_SCENARIO` permite incluir un escenario del catálogo en ese recorrido. El servicio y sus pruebas se describen en [su guía](services/canvas3d/README.md).

### Recuperación del Patio de Ceniza original

La mesa compartida usa la taracea, las losetas de piedra, los cercos de las peanas, los moldes y materiales de los dados y la ficha con cajón del laboratorio. La copia individual de `Mesa.html` se puede abrir en `/canvas3d/patio-original.html`. La casilla de destino se levanta al arrastrar una peana y mantiene su posición mientras llega la confirmación de la sala. Se comprobó con medio segundo de retraso en Firefox con ratón y Chromium con entrada táctil emulada mediante `node scripts/test_canvas3d_movement.cjs`.

Desde Trazado, el máster puede unir extremos para colocar muros, puertas y ventanas, desplazar un tramo por su punto medio y ajustar el centro y el radio de los focos. El humo utiliza el efecto del Canvas. El campo de visión de cada puesto recorta también las partes ocultas de una casilla. Se repitió el recorrido multijugador con cuatro puestos, incluida la recogida táctil del hacha caída junto al duende, y pasó la prueba del servicio con Firestore emulado.

### Gestos del Patio de Ceniza y acceso desde la clase · 27/11/2026

El chat «Prototipa fichas 3D y ataques» enlaza el proyecto local `patio-de-ceniza`. Su `Mesa.html` coincide con la prueba individual archivada en NOMA. La física del agarre, el giro y la caída parte de `fuente/juego.js`, `fuente/agarre.js` y `fuente/dados.js`. La peana continúa su descenso mientras llega la confirmación de la sala. La loseta se alza desde la superficie y mantiene visible el retrato. El máster despliega el dado de una criatura al tocar su peana.

«Canvas 3D» abre la mesa de prueba desde las etiquetas de la clase de Roguelike. La invitación vincula el puesto y la caja presenta la clase elegida para sentarse. El retroceso vuelve a esa ficha.

### Botín del Patio de Ceniza en la sala compartida · 27/11/2026

La secuencia se contrastó con `Jugar.html?botin=mesa` de la prueba original. Se integraron sus moldes y materiales, las nueve piezas de la fractura, la salida de los objetos por impulso y el plegado articulado del cuero. El encuentro de prueba suelta el vendaje, el pergamino y la poción del original. El oro mantiene la recompensa de dos monedas por puesto.

La sala calcula y conserva la pose final. Las manos comparten la recogida y la retirada de una pieza entre jugadores y máster. La prueba de navegador `scripts/test_canvas3d_loot.cjs` recorre el golpe, la caída, los bolsillos, la retirada y la reconexión con ratón y tacto.

### Integración del Patio de Ceniza original · 27/11/2026

Arcana pidió incorporar el prototipo completo de «Prototipa fichas 3D y ataques». Las entradas del máster y de la ficha de clase ahora sirven la mesa dirigida y la prueba individual originales. NOMA abre cada página a pantalla completa en una pestaña propia. Se copiaron y contrastaron por SHA-256 las páginas, el código, los recursos y las pruebas del Patio.

El servidor de desarrollo pasa las peticiones de la mesa al servidor Python original. Las invitaciones, la partida y el cuaderno usan sus rutas nativas. Los enlaces de salas de la versión anterior conservan su ruta y su modelo de datos.

Verificado en localhost 3000 y en el puerto nativo 4182. Las pruebas originales comprueban la ficha y el arrastre en ambos puestos con Firefox y Chromium, además del libro del máster por ratón, teclado y tacto emulado. Se reprodujo «Botín de un golpe» en su HTML original y se guardó una moneda en la bolsa. El servidor original pasó sus 65 pruebas.

Se probó el agarre en el Patio original y en dos puestos de NOMA. Ambos puestos vieron la loseta elevada y recibieron la misma cara del dado. Pasaron los gestos de ratón y tacto emulado con retraso de red, la partida de cuatro puestos y las 242 suites de la aplicación.

### Carril de paño del Mandoble

La mesa individual y la dirigida usan la montura elegida en «Prototipa fichas 3D y ataques». La tablilla toma la textura, los fundidos y los dos encajes en vertical del Taller. Bran empieza con el Mandoble en la funda en la partida normal.

La captura de la tablilla individual coincide píxel a píxel con la del Taller. Se retiraron y devolvieron ambos d8 con ratón y tacto emulado, y en una sala dirigida se comprobó el mismo resultado desde el puesto del máster y el del jugador. Pasaron las pruebas del Patio de Barrido, grabado de dados y servidor de dirección.

### Caída y reposo de los dados del Patio de Ceniza

Las tiradas libres de arma y los dados recolocados colisionaban con el borde de la mesa exterior. Ahora los cuerpos sueltos rebotan en el marco de las losas y se comprueba que su volumen quede dentro del tablero. La recolocación conserva la cara anterior y dibuja el descenso desde la pose de agarre. Un d4 inclinado vuelve a rodar hasta tener apoyo legible. En la mesa dirigida, la vista de la tirada se conserva hasta que llega su resultado confirmado.

Se verificaron lanzamientos hacia varias esquinas, la recuperación de un d4 puesto deliberadamente de canto, la recolocación de un dado de acción y un ataque compartido con la confirmación retrasada. La regresión de física se ejecuta con `node --test pruebas/fisica-en-mesa.cjs` desde el Patio y la mesa abierta.

### Contacto entre dados, peanas y tablillas

El cuerpo de un dado soltado entra en la simulación desde la caída. Las superficies lo sostienen cuando hay contacto y la sombra se proyecta sobre ese apoyo. Al bajar sobre un dado, la peana cede mientras el dado se desliza hacia un borde. Los cuerpos de las peanas vuelven a activarse al moverlas después de un periodo de reposo.

Se probaron la caída sobre una peana o tablilla, el empuje de un dado debajo y la retirada de su apoyo. En mesa dirigida se movió una peana sobre un dado con tacto emulado y se volvió a colocar el mismo dado encima con ratón. Los dos puestos recibieron la posición final y la misma cara.

### Resolución de ataques y rotura de peanas

La mesa dirigida lanza los dados de Crítico y Furia desde el puesto que inició el ataque. El último dado colocado inicia el Barrido. Los duendes tiran su d4 automáticamente cuando tienen acción y el golpe los derribaría. El servidor aplica cada golpe al terminar la defensa y deja las decisiones de defensa y excedente en manos de su titular.

Los fragmentos de las peanas chocan con los cuerpos de la mesa. Los dados pueden deslizarse con su cara intacta y las peanas cercanas ceden y vuelven al centro de su casilla. Las pruebas cubren Barrido con ratón y tacto emulado, defensa automática compartida, y el contacto y la retirada de los fragmentos en horizontal y vertical.

### Ataque normal al asentarse el dado

El ataque normal inicia la embestida en el mismo paso de simulación en que se asienta el último dado necesario. La tirada de hacha y los dos d8 del mandoble a un objetivo se comprobaron en la mesa individual. En la mesa dirigida, el golpe contra el duende también se resuelve durante la práctica y se anima en ambos puestos al recibir el resultado público.

Se verificaron el ataque clásico, la rotura física, el Barrido y el recorrido de dos puestos con tacto simulado. Pasaron las 66 pruebas de reglas del Patio.

### Ataque normal contra el bestiario de la mesa dirigida

El mismo flujo se aplica a cualquier enemigo en la mesa dirigida. La prueba con el trol cubre el golpe compartido al asentar el dado del hacha en práctica y el d4 de defensa automático ante un golpe letal en combate. Pasaron las 66 pruebas de reglas del Patio.

### Reposo al sostener una peana

El agarre alcanza una posición de reposo a menos de un píxel de su objetivo. En ese punto, la mesa deja de simularlo y redibujarlo continuamente. El siguiente movimiento retoma el muelle y conserva el agarre local para los contactos con los dados. El canto de la peana reutiliza sus colores y proyecta una vez cada anillo compartido por dos bandas.

En la mesa dirigida, la prueba de pausa pasó a cero redibujados con el encuadre completo y a tres aumentos. Se comparó el aspecto de la peana levantada píxel a píxel con el encuadre completo. Pasaron las pruebas de peanas con ratón y tacto simulado, cámara, contacto y caída de dados, y las 66 pruebas de reglas del Patio.

### Marcas integradas en las peanas del Patio

El sello de latón y esmalte indica el turno. Dos grapas del bisel muestran la selección local y el ojo grabado distingue a las criaturas ocultas del máster. La marca sigue la proyección de la cara, tanto en reposo como en la mano.

Se verificaron el traspaso del turno, la selección independiente de cada puesto, la visibilidad de las criaturas ocultas y las marcas a escala de escritorio y móvil. Pasaron las pruebas de peanas con Chromium y Firefox, cinco pruebas de física y las 66 pruebas de reglas. [Vista de la mesa](docs/design/references/patio-peanas-turno-seleccion.webp)

### Reflejo en el canto para el turno

Arcana aprobó las grapas de selección y pidió revisar el sello de turno. El nuevo acabado aplica luz al canto frontal y conserva el matiz de cada metal. Se comprobó el traspaso entre Bran y el duende en escritorio y móvil, también al sostener la peana. La captura del duende seleccionado coincide píxel a píxel con la anterior. Las 66 pruebas de reglas y las pruebas de peanas en Chromium y Firefox pasaron.

### Lectura del turno con el tablero completo

Arcana señaló que el reflejo frontal no bastaba para encontrar la peana activa de un vistazo. La nueva banda ocupa todo el bisel y una ranura oscura aumenta el contraste junto al retrato. Se verificó a escala natural en escritorio y móvil con varios duendes cobrizos, uno activo. La peana del duende seleccionado con Bran en turno coincide píxel a píxel con la revisión anterior.

### Luz sobre la piedra para el turno

Arcana pidió otra dirección estética para el turno tras probar el bisel claro. La versión de ensayo proyecta una luz difusa bajo la peana activa y reutiliza una sola textura. Se verificaron el traspaso de la luz entre los puestos, el arrastre de la peana, su lectura entre varias fichas iguales en escritorio y móvil y el recorte exacto de la losa cubierta por la niebla en la vista del jugador.

### Cartela y banderín para el turno

Arcana indicó que la luz difusa tampoco le convence. Se prepararon una cartela de nombre y un banderín físico para el mismo encuentro, con varios duendes iguales. Las dos propuestas se capturaron en escritorio y móvil y están pendientes de elección. [Comparativa en el tablero](docs/design/references/patio-propuestas-indicador-turno.webp)

### Banderín de turno integrado

Arcana pidió llevar el banderín a la mesa. El asta y la tela se preparan en una sola textura y se dibujan detrás de la peana activa. Su posición e inclinación acompañan al agarre. Se verificó el traspaso del turno entre puestos, su visibilidad en la fila superior y el reposo del dibujo al sostener una peana quieta. Se comprobó la mesa dirigida en Chromium y Firefox y con tacto simulado. [Banderín en el Patio](docs/design/references/patio-peanas-turno-seleccion.webp)

### Alineación del asta con la peana

Arcana señaló que el asta quedaba a la derecha del eje de la ficha. La montura se centra en la peana y el ajuste superior trabaja sobre ese eje. Se midió la alineación en escritorio a escala normal y con zoom 3×, en la fila superior y en móvil.

### Encajes y dados auxiliares de la mesa dirigida

La vista del máster usa la ficha de Bran con un carril de recurso y desplazamiento manual durante la prueba. Las losetas de Vida se hunden en su rebaje y se recuperan desde la cazoleta o desde el mapa. La bandeja móvil usa las geometrías físicas del Patio y los acabados del estuche original. Es posible colocar un dado auxiliar en un encaje libre y devolverlo a su cajón. Su uso es manual en la pestaña del máster. Falta definir las reglas para incorporar mejoras temporales o transferir una pieza entre puestos.

Se comprobaron los encajes, el lanzamiento físico del d20, la recogida desde el mapa, la visibilidad por puesto y el golpe automático del Trol. Pasaron 67 pruebas del motor. El ensayo móvil del contraataque pasó en la repetición con trazas y mostró la misma intermitencia con el HTML previo cuando la ficha de excedente cambió de posición entre la lectura y el gesto.

### Relieve y recorrido de la mesa del máster

La salida de las losetas mantiene su posición horizontal hasta librar el canto. El reencaje alinea la pieza antes de bajar. Vida perdida forma dos pilas con las fichas superiores accesibles. La boca de cada encaje de defensa se calcula a partir del dado y el soporte tiene paredes físicas. El estuche, sus cajones y la ficha viajan con la cámara. El máster puede recorrer la superficie al 100 % y recoger piezas también en la madera exterior.

Se verificó en escritorio el desplazamiento a escala normal, el movimiento del estuche, el regreso de un dado a su cajón y seis losetas en las dos pilas. Con tacto se recorrió la mesa y se encajó un d20. Pasaron las 67 pruebas de reglas y el flujo compartido de dados y ataque automático contra el Trol. El paquete verificado está disponible en localhost.

### Tres encajes en el paño de Bran

El máster tiene tres encajes para los dados de acción y la reserva de defensa. El d8, el d6 y el d4 se alojan en rebajes del propio cuerpo físico de la ficha. El estuche aprovecha un hueco libre. El arrastre del asa mantiene el destino en coordenadas de la ficha hasta convertirlo al espacio de la mesa.

En localhost se comprobaron el arrastre con ratón en Chromium y Firefox, la tecla Inicio, el arrastre táctil, la profundidad de los tres rebajes y la extracción y devolución de una loseta de Vida. Pasaron las 67 pruebas del motor, las 242 suites de NOMA y el flujo dirigido de dados compartidos.

### Acabado y suelta en los encajes de Bran

Los tres encajes del máster se acercaron un 20 %. El área de suelta cubre todo el ancho de la fila y deja margen sobre el canto. El dado de acción baja por el hueco de su forma. El dado auxiliar elige el hueco libre más cercano. Los fondos llevan paño tintado, con veta en los biseles y sombra interior. Las dos cavidades de Vida perdida tienen su propio forro granate.

Se comprobó la suelta fuera del antiguo límite con ratón, con zoom y con tacto simulado. También se probó la devolución de una loseta desde Vida perdida y se añadió a la prueba dirigida la suelta aproximada del d4 con sincronización al segundo puesto. Pasaron las 67 pruebas del Patio y las 242 suites de NOMA. La comprobación de cámara se completó al repetir el toque de apertura del visor móvil. La ruta de localhost sirve el paquete probado.

### Paño en los laterales de los encajes

El fondo de Vida usa el mismo paño granate que Vida perdida. Las paredes de ambas zonas y las de la reserva proyectan la trama a lo largo de cada canto y hacia el fondo. La sombra bajo el borde deja visible la textura de la pared.

Se comparó el acabado a 3× en el Canvas. Se comprobó la extracción y devolución de una loseta con ratón y tacto simulado y el encaje de un dado de defensa. Pasaron las 67 pruebas del Patio.

### Paño de la ficha de Bran

La ficha de Bran en la mesa del máster usa la misma trama de los encajes en todo su fondo verde. La textura se integra con el fundido del retrato y se oscurece bajo los cantos del marco. Se revisó al 100 %, con zoom y en móvil. Se verificaron el arrastre de la ficha, su vuelta al origen y la tirada de acción. Pasaron las 67 pruebas del Patio.

### Acabado de materiales de la ficha

La trama continúa en Gastados, Recurso, los encajes de equipo y el cajón. El marco y la corredera de turno llevan veta de nogal. El grano de la bolsa se aplica a las asas y el de la cara de Vida al canto de sus losetas. El latón del pasador da el acabado a la juntura y los remaches.

Se revisó la ficha con el cajón abierto y cerrado en escritorio y móvil. Se comprobaron el arrastre, la bolsa, las losetas y los dados de acción y reserva. Pasaron las 67 pruebas del Patio y el flujo de dados entre dos puestos.

### Tablillas y encajes de equipo de Bran

El hueco de accesorio queda forrado de paño tostado de borde a borde. Los seis encajes del cajón y los de manos y funda tienen el mismo contorno biselado que sus tablillas. La veta del nogal continúa por el marco, el pie, el reverso y los cantos de las piezas. Se mantuvo la composición del Mandoble con sus dos dados en vertical sobre el paño verde.

Se midió la profundidad de los nueve encajes físicos en escritorio y tres tamaños táctiles, en vertical y horizontal. Se probó mover y devolver el Guante Blanco con ratón y tacto, y sacar el Hacha de la ficha y devolverla. Pasaron las 67 pruebas del Patio y la prueba del flujo de dados y botín entre dos puestos. [Ficha con el cajón abierto](docs/design/references/patio-ficha-equipo.webp)

### Bordes y asas de la ficha de Bran

Los cantos exteriores de la ficha y del cajón comparten veta de nogal, biseles a inglete y una junta oscura junto al paño. El frente de Equipo muestra el grosor y la sombra de la guía al abrirse. Las dos asas tienen cuero cosido y tornillos de latón. Solo el centro de la correa se eleva durante el agarre. El indicador de foco aparece al usar el teclado.

Se compararon los bordes y las asas en reposo y en tensión. Se comprobó la apertura del cajón con ratón, teclado y toque, y el arrastre de la ficha con ratón y tacto simulado. En horizontal, el cajón se abrió por el lateral. Pasaron las 67 pruebas del Patio. [Ficha con el cajón abierto](docs/design/references/patio-ficha-equipo.webp)

### Revisión de los agarres de Bran

Tras la observación de Arcana sobre la perspectiva y la posición, el asa se centra sobre el retrato. El cuero tiene una empuñadura doblada, dos hombros curvos y remaches fijos al canto de nogal. El tirador de Equipo usa la anilla ilustrada de latón con un giro sobre sus goznes. Se comprobó el arrastre y la apertura frontal y lateral en una sala de prueba, con ratón, teclado, tacto simulado y movimiento reducido.

### Nogal de la mesa y herrajes de Equipo

El agarre sobre Bran pasa a ser una hendidura tallada. La anilla de Equipo muestra el espesor del latón plegado y comparte el borde del cajón con el resto del compartimento. Vida y Vida perdida llevan veta en los biseles y los cantos frontales. En una sala de prueba se sacaron y devolvieron el Hacha a la mano y el Mandoble a la funda, comprobando el encaje y la ausencia de resalte durante el arrastre. Se recorrió la superficie continua de nogal con la cámara alejada en escritorio y en los dos formatos móviles. [Vista general](docs/design/references/patio-ficha-manual.webp) · [Detalle del cajón](docs/design/references/patio-ficha-equipo.webp)

### Vida encajada en el paño de Bran

Se retiraron las dos molduras exteriores de Vida. El paño verde continúa entre las losetas y el forro granate aparece al vaciar cada hueco. La boca de las dos pilas queda a ras y su fondo conserva la altura anterior. En una sala de prueba se vaciaron y repusieron las ocho vidas con ratón y se trasladó una loseta de ida y vuelta con tacto simulado en formato móvil. [Detalle de la ficha](docs/design/references/patio-vida-en-pano.webp)

### Cantos de las tarjetas y encajes de reserva

Las tarjetas de equipo llevan la luz en la arista superior y la sombra en el espesor de la madera. El corte del paño de Vida se comparte con los encajes de equipo y defensa. Se probó sacar y devolver el hacha y el mandoble, lanzar los tres dados y recuperar un d4 con su valor en la reserva. [Detalle con dos huecos libres](docs/design/references/patio-tarjetas-reserva.webp)

### Retrato de la ficha compacta

El retrato de Bran gana una segunda fila hasta Gastados. En horizontal estrecho, el rótulo de Recurso queda sobre su hueco para dejar sitio al contador de Vida perdida. Se comprobó el cajón con tacto simulado y teclado, la apertura de la bolsa y una tirada con devolución del d4 a la reserva. [Captura de la mesa dirigida](docs/design/references/patio-ficha-compacta.webp)

### Bandeja de dados gastados

El máster puede gastar un dado al soltarlo en la bandeja de nogal y paño, moverlo entre los otros y devolverlo a la reserva con la cara original. Se comprobó el gasto, la devolución con tacto simulado y teclado y la persistencia al recargar. Se revisó el agarre sobre el retrato en tres formatos de pantalla.

### Gastados dentro de la ficha

La ficha del máster recoge los tres dados de acción en una cavidad de paño verde. Se comprobó su capacidad al cambiar de orientación, el desplazamiento de un dado al recibir otro y la devolución a la reserva con el valor original. El fondo común está en el cajón de Equipo. Se probó que sacar y guardar una moneda desde el cajón actualiza también el puesto de jugador.

### Bandeja de nogal en el canto de la ficha

Arcana precisó que le gustaba la bandeja de madera y pidió integrar la unión con el borde. El perfil del listón frontal se ensancha alrededor del hueco de paño castaño. En escritorio y en los dos formatos móviles se comprobó que acompaña a la ficha y admite los tres dados a escala de tablero. Se probó la devolución con tacto y teclado y se actualizó la referencia de la ficha compacta.

### Reserva de defensa libre

En la mesa dirigida, cada dado conserva sus coordenadas relativas en el paño de Bran. El máster puede prestar dados del estuche y recuperarlos. La inscripción de Defensa suma también los préstamos. La bandeja de Gastados admite sueltas que rozan su labio y tiene en cuenta la altura de los dados que ya contiene.

## Patio de Ceniza · dados sobre paño (29/11/2026)

La reserva y Gastados usan la geometría convexa, masa y contactos de los dados de la mesa. La cara jugada se conserva al caer, girar y empujar otra pieza. La reserva comparte la posición de reposo y descarta una actualización física que llegue después de mover o gastar el dado. Los huecos proyectan la sombra de su canto en el forro y los dados proyectan sombra sobre el paño y las caras que alcanzan.

Verificado en Chromium con dos puestos, ratón y tacto emulado. Probados el choque sobre otro dado, el préstamo antes y después de la tirada, el regreso al estuche y el retorno de Gastados. La recarga conserva la posición de reserva. Pasaron las 70 pruebas del servidor y la prueba de combate entre dos puestos. [Captura de ambas bandejas](docs/design/references/patio-dados-sobre-pano.png).

## Patio de Ceniza · Dados de acción individuales

Cada dado inicial se puede lanzar por separado y repetir su tirada con un gesto rápido sobre una losa libre. Gastados comparte el agarre de la mesa y permite devolver directamente al tablero dados principales, préstamos del estuche y dados de equipo. Se comprobó la suelta suave conservando la cara y la sincronización entre dos puestos, también con entrada táctil y después de recargar.

## Patio de Ceniza · Dados como marcadores de equipo

En la mesa dirigida se puede apoyar un dado de acción, de arma o del estuche sobre las cartas, las losetas de Vida y el paño de la ficha. La posición se guarda respecto a la pieza que lo sostiene para compartirla entre distintos tamaños de pantalla. Al recolocar el dado en Gastados se aplica la suelta local hasta que llega la confirmación del servidor.

Se probaron con ratón la recolocación repetida en Gastados con latencia añadida, el paso a una armadura abierta en el cajón y dos dados apoyados uno sobre otro. Se comprobó la recarga y el movimiento de un dado bonificador entre cartas con tacto emulado desde el puesto de jugador.

## Patio de Ceniza · Transporte de dados sobre cartas

Al coger una tablilla se identifican los dados que descansan sobre ella por sus contactos físicos. El rozamiento estático conserva su posición sobre la carta durante un traslado suave y al encajarla. Una sacudida libera el dado y el motor resuelve su deslizamiento, sus choques y la caída. El apoyo final se comparte entre puestos.

Se probó el traslado de la funda a la mano con un d6 encima del hacha, la suelta con retraso en la confirmación del cambio de conjunto y la caída del dado al sacudirla. Se comprobó el resultado desde el puesto de jugador con otro tamaño de pantalla y se añadió la regresión a la prueba de mesa dirigida.

Al retirar el hacha rápidamente, el canto transmitía al dado la velocidad de la carta guiada por el cursor. Ahora el impulso de contacto se limita según el peso y la velocidad de aproximación del dado. La carta sigue pasando bajo el dado mientras este cruza el borde. En Chromium, al repetir el mismo tirón desde reposo, el d6 pasó de recorrer 2,05 casillas a 0,06. También se probaron el d4, el d8 y un cambio brusco de dirección. La regresión de dos puestos mide el recorrido y la altura durante la caída.

## Patio de Ceniza · Visibilidad del dado al cruzar una carta

La mesa ordenaba ambas piezas por sus centros y dibujaba el dado sostenido en una pasada final. Al coincidir sus siluetas, ahora compara las superficies visibles sobre el mismo rayo de cámara y dibuja primero la pieza más alejada. El gesto remoto usa la misma comparación. Una prueba de píxeles en Chromium cubre d4, d6 y d8, dados sostenidos y sueltos, en horizontal y vertical. Al repetirla con el orden anterior se reproduce la desaparición del d4 apoyado en el borde trasero del hacha. Pasaron las 72 pruebas Python y la partida de dos puestos. En dos ejecuciones previas de esa partida falló de forma intermitente la comprobación de colisión del d6 con el d4 en Defensa.

## Patio de Ceniza · Peanas, banderín y dados sobre las cartas

La peana participa en la comparación de profundidad con cartas y dados usando el perfil del medallón y su inclinación. El mástil y la tela se recortan donde otra pieza pasa por delante. La prueba de píxeles comprueba ambos extremos del mástil con una misma carta en horizontal y en vertical.

El dado conserva el punto y la orientación de apoyo al levantar la carta, trasladarla y depositarla. El juego reconoce la sacudida por el recorrido y la velocidad del puntero. Al dejar la carta en la mesa, el apoyo y el rozamiento acompañan al dado incluso si la madera queda algo inclinada sobre una peana. En Chromium se trasladaron d4, d6 y d8 desde la ficha al patio y después al borde de una peana. En la partida de dos puestos se verificaron el traslado entre funda y mano y la caída al sacudir el hacha. Pasaron las tres pruebas de navegador y las 72 de Python. Una ejecución anterior volvió a mostrar el fallo intermitente de la prueba del d6 y el d4 en Defensa.

## Patio de Ceniza · Inercia del dado al soltar la carta

En una sacudida con el hacha ya en movimiento, el dado conservaba la velocidad que lo mantenía en su punto de apoyo. Ahora adquiere su propia inercia lateral durante el traslado. Al separarse, empieza la caída desde su altura real. La prueba de carga reproduce un tirón en plena marcha y un cambio de sentido con d4, d6 y d8. Con el mismo gesto de prueba, el d6 pasó de recorrer 3,02 casillas en los primeros 0,6 segundos a 0,57 y conservó el cinco. También se verificaron la colocación inclinada sobre una peana y la partida de dos puestos.

## Patio de Ceniza · Apoyo y roce de los dados

El sonido de roce se calcula por movimiento relativo en el contacto. Una carta sostenida y su carga viajan en silencio. Reproduje el patinaje con un d6 que caía ligeramente inclinado. Al tocar la mesa o el bastidor ahora recupera la base de su cara jugada y el rozamiento lo detiene. La suelta sobre el centro visible del d6 del hacha usa el centro físico de su cara superior. Si se retira ese d6, se despierta el bonificador que sostenía. La prueba de navegador comprueba la altura de la pila, la retirada del apoyo y el reposo después de caer inclinado sobre ambas superficies.

## Patio de Ceniza · Dado en la junta del escudo

Al soltar el d6 junto al mandoble, el contacto descentrado en el escudo generaba un impulso lateral. En la prueba recorrió hasta 0,23 casillas tras el primer contacto. El cálculo de la colisión ahora respeta los ejes de giro que tiene libres el dado colocado. El apoyo guarda cuánto sobresale el centro del canto. En seis puntos de suelta de la junta, el desplazamiento medido tras tocar la madera quedó por debajo de 0,001 casillas. Se comprobó también que el máster puede recargar la sala y que el puesto de jugador en formato móvil recibe la misma cara en el mismo punto de la carta.

Pasaron las 72 pruebas de sala. La prueba general de combate entre dos puestos volvió a fallar en la separación del d6 y el d4 dentro de Defensa. La prueba específica de la junta sí pasó en ambos puestos.

## Patio de Ceniza · Dados en Defensa

Al soltar un dado de atributo en el paño antes de su primera tirada, la mesa descartaba el agarre y volvía a generar la pieza en su posición inicial. Ahora el cuerpo físico recoge la suelta de inmediato y la sala guarda su posición como dado pendiente de jugar. Una confirmación tardía de otra ronda o colocación no puede recuperar ese dado.

El choque del d6 con el d4 guarda la posición de ambos sobre toda la superficie del paño. Cuando cambia el tamaño de la ficha entre puestos, la proyección ajusta el espacio libre entre las piezas. La prueba con dos navegadores suelta los dados en ambos órdenes, compara su cara y su separación y vuelve a abrir el puesto móvil. También retrasa la respuesta de la sala durante la suelta de un atributo y comprueba su presencia durante 24 fotogramas. En 48 sueltas físicas con distintas caras, bordes y anchos de paño, el dado inferior se desplazó y ambos terminaron sobre el fondo. Pasaron 73 pruebas del servicio y 44 del Canvas 3D de React.

## Patio de Ceniza · Choque en directo en Defensa

El puesto que suelta el dado comparte las posiciones y los giros de los cuerpos del paño durante la caída y el contacto. El otro puesto interpola esas muestras al dibujar su propia ficha. La sala sigue guardando el reposo para las reconexiones.

La prueba con dos navegadores retiene la escritura de reposo mientras observa el dibujo en el otro puesto. Comprobó la caída del d6 sobre el d4 desde un móvil simulado y la del d4 sobre el d6 desde el máster con ratón. En ambos casos se dibujaron varias alturas del dado que caía y el desplazamiento del inferior. También comprobó las posiciones finales al reconectar. Pasaron 74 pruebas del servicio y 44 del Canvas 3D de React.

## Patio de Ceniza · Estuche de seis grados

El catálogo anterior solo ofrecía d4, d6 y d8 en Acción, Arma y Crítico. Mesa concentraba los tres grados superiores. El nuevo estuche abre un cajón tirando de su asa o tocándola y muestra los seis grados juntos, con un encaje físico por pieza. La prueba de sala presta y devuelve las 24 combinaciones de familia y grado. En dos puestos se comprueba que al prestar el d20 crítico el jugador conserva su material, que el máster ve el hueco vacío y que el dado vuelve a su cajón aunque esté abierta otra familia. En Chromium móvil se comprobó también el arrastre del tirador y el agarre del d20 con tacto simulado.

## 1 de diciembre de 2026 · Estuche de la mesa dirigida

Cada extracción crea un dado independiente del ejemplar expuesto. El servicio conserva su familia, grado, cara y apoyo al guardarlo o volver a entrar. Reposo admite también piezas de la ficha. Descarte recoge el dado suelto por su identificador y ambos puestos ven su caída por la boca. La ficha y el estuche se detienen al tocar sus cantos.

Se comprobó en Chromium con una sala temporal. Máster y jugador sacaron varios d4, un jugador lanzó uno al mapa y un segundo personaje recuperó su dado tras recargar en un ancho de 393 px. Se movió la ficha hacia el estuche y se llevó el d6 del hacha a Reposo y de vuelta a su arma. Pasaron 76 pruebas de servidor, 44 pruebas de Canvas 3D y la prueba de interacción entre los dos puestos.


### Patio de Ceniza · ficha de Bran junto al estuche de dados

Al levantar la ficha con la cámara alejada, la máscara del cajón de Equipo recortaba la madera del estuche en las coordenadas del encuadre inicial. La máscara usa ahora la zona visible de la cámara. Ambos muebles comparten el límite del contorno de Bran, incluido el saliente de Ceder turno, la bandeja de Gastados y el cajón de Equipo.

Se reprodujo la pérdida de píxeles antes del cambio. Las pruebas nuevas de Chromium comprueban la madera durante el agarre, los topes de ambos muebles y la extracción de un dado después del contacto. Pasaron con ratón y tacto simulado, junto con las pruebas de cámara, la partida de dos puestos, las 76 pruebas de servidor y las 44 de Canvas 3D. También se ensayó un arrastre diagonal seguido de cuatro cambios de tamaño de ventana.

### Patio de Ceniza · presión del estuche contra la ficha

En Chromium, con una ventana de 1140 × 826, el estuche levantado se superponía unos 9 px al frente de Gastados. El tope ahora incluye el espesor de las dos piezas, sus biseles y la elevación de cada agarre. El movimiento del ratón se resuelve en los pasos de la simulación desde el último apoyo libre. Las pruebas muestrean la presión mantenida en el canto, el pasador y la esquina de Gastados. También comprueban que un d6 dejado en Reposo acompañe al estuche, quede quieto al hacer tope y permita deslizar el mueble a lo largo de la ficha.

### Patio de Ceniza · contacto con el retrato

Con Bran desplazado y el estuche a su izquierda, un roce inferior al umbral de repintado dejaba los cuerpos ligeramente encajados. El siguiente empujón podía introducir toda la columna del d8 y del d20 en el retrato. La simulación ahora aplica también esas correcciones pequeñas y usa la posición medida de la ficha para el siguiente contacto. La prueba reproduce el roce con el cuerpo físico, empuja el mueble 95 píxeles con el ratón y extrae ambos dados por separado.

### Empujar con la ficha de Bran

Al sujetar a Bran, una presión diagonal ligeramente desviada hacía resbalar la ficha unos 6 píxeles por la esquina del estuche. El bisel aplica ahora el mismo rozamiento en ambos sentidos. En Chromium y Firefox se probó el lateral del d8 y la esquina del d20, manteniendo la presión, separando las piezas y soltando la ficha tras un segundo contacto. La prueba comprueba la posición de ambos muebles, los seis dados dibujados y la extracción del dado más cercano.

### Empujar con Equipo desplegado

El estuche encontraba un tope invisible al acercarse a una esquina del cajón. Ahora el contacto sigue los biseles de la bandeja, el listón y la lengüeta de Equipo. En Chromium y Firefox se probó la apertura superior y la lateral, sujetando a Bran por su agarre. La prueba comprueba que el cajón llega primero, que el contacto se mantiene bajo presión, que la ficha se separa al retirarla y que los seis dados siguen visibles.

### Caída en Descarte

El marco del mapa arrastraba hasta una loseta el cuerpo que debía caer por el estuche. El conducto usa ahora su propia boca para guiar el dado y la gravedad de la mesa para hundirlo. Se reprodujo el fallo con un d6 y se probó la corrección soltándolo despacio y lanzándolo desde el mapa. La prueba de dos puestos sigue también el descenso de un d20 compartido hasta su retirada.

### Sombras del estuche al levantarlo

Las seis muestras proyectan la sombra en el fondo de su encaje y en el paño a la altura del labio. El cajón conserva esa proyección al elevarse, al desplazarse y al cambiar de familia. La sombra de la madera sobre la mesa se desplaza y suaviza con la altura. Se comprobó el gesto completo en Chromium, el cambio de cajón y la extracción de un d4.

### Puñados en la mesa dirigida

Cada toque recoge un dado suelto o saca una copia del estuche. La mano conserva las piezas individuales y transmite sus posiciones durante el agarre y el vuelo. El servidor guarda la tirada completa en una sola operación y comprueba si otro puesto movió alguno de los dados. En dos ventanas de Chromium se comprobó la colocación de dos d6 y un d4 con sus caras originales, y el lanzamiento de dados recogidos de la mesa junto con una nueva copia. Se probó con ratón y con entrada táctil simulada en vertical.

Al acercar el cursor con un dado recogido por clic, la mano empujaba el siguiente antes de pulsar. En una prueba con los tres dados de acción de Bran, el d6 se desplazó 0,84 casillas. Ahora el puñado viaja elevado mientras se eligen las piezas. Se repitió el recorrido con el d8, el d6 y el d4 ya jugados. Cada dado siguió en su posición hasta el clic y ambos puestos recibieron la nueva tirada con los mismos tres dados.

### Cartografía en el marco del Patio

La regla del máster ajusta la cuadrícula de 2 a 24 losetas por eje. La lámina conserva el original para poder cambiar entre mapa entero y recorte centrado. La cámara mantiene el norte del mapa en el móvil. Las pruebas compararon píxeles de las mismas casillas en dos puestos, con niebla y con los dos encajes. Se probó la regla con ratón, tacto simulado y objetos de equipo debajo del pliego.

Se comparó «Bosque llano» en el mismo encuadre de 24 × 24 a 4,67×. La muestra pasó de 1600 × 1524 a 5376 × 5120 y el detalle se dibuja a la escala de la cámara. Las pruebas del servidor comprueban la niebla en coordenadas de la imagen original y el acceso de cada puesto a la versión que puede ver. Se comprobó el nuevo pliego de pergamino con reglas de latón en escritorio y en una pantalla táctil simulada de 390 × 844.

### Relieve de Bran y del mandoble

El retrato y el mandoble usan mapas de profundidad preparados a partir de las dos ilustraciones originales. El desplazamiento es continuo y se atenúa en los bordes. El fundido, las letras y la madera se imprimen sobre la ilustración. En la carta, la postura del cuerpo físico determina el punto de vista. Se probó el gesto de recoger, desplazar y soltar en la mesa dirigida, en la individual y con tacto simulado, además de la vista con movimiento reducido.

Se reforzó la respuesta del mandoble a las inclinaciones pequeñas y se limitó la amplitud en diagonal. Al reproducir la inclinación de un arrastre suave, el desplazamiento de la pintura fue 2,66 veces mayor y la imagen en reposo coincidió píxel por píxel. Se revisaron el filo y la guarda en ambas diagonales y se probó el agarre con ratón y tacto simulado.

### Relieve en las peanas del Patio

El retrato de cada peana sigue la inclinación de la base al levantarla, moverla y apoyarla. Bran reutiliza el mapa de su ilustración con el recorte de la moneda. El goblin de la mesa individual y el duende del bestiario tienen mapas propios. Los demás retratos utilizan una superficie redondeada. La pintura se atenúa al llegar al aro y las peanas quietas reutilizan su imagen en caché.

Se probaron el agarre, el cambio de casilla y el reposo de Bran y del duende en la mesa dirigida con ratón y tacto simulado. Se compararon el centro y los extremos de inclinación en la mesa individual. El metal y las marcas coincidieron píxel por píxel entre los extremos. También se comprobó el gesto con movimiento reducido.


## Copia visual de Canvas a Patio

El puente exporta fichas con imagen y zonas simples como capas independientes en la copia privada de direccion, con posicion y escala en casillas. No sincroniza actores, equipo, estados ni reglas del combate. Las capas y sus imagenes no se entregan a jugadores. Jest y el test HTTP del importador pasan. El ensayo 6x16 se reviso visualmente en Chrome por la ruta local 43200. Falta repetir con el mapa de campana Gran Canal.


### Gran Canal: retratos y piezas de mapa

El selector prefiere el retrato disponible, permite excluir figuras cenitales y conserva una ilustracion como pieza del mapa si se elige explicitamente. Se puede aportar un archivo si la imagen remota no carga. Se verifico el selector en Jest y un tablero privado con el retrato y el muro originales en Chrome. Sin cambios en la campana.


### Gran Canal: fichas manipulables

Caligula es una peana nativa de criatura 3x3 con el retrato proporcionado. El muro y las zonas son piezas de escenario independientes que se pueden arrastrar, girar y redimensionar. Las piezas del escenario no bloquean pasos automaticamente. La prueba es una reconstruccion privada que no modifica la campana. HTTP y Chrome verificaron movimiento, edicion del muro y persistencia.


### Construccion nativa del suelo del Patio

Zonas por rectangulo, elipse y pincel con materiales dibujados por losa, seleccion directa y recorte, orden, movimiento y guardado. La roca maciza interrumpe movimiento y vision. Los puestos no reciben material ni coordenadas de zonas cubiertas por niebla. Prueba interactiva en Chrome sin fondo importado, con recarga y pruebas HTTP completas.


### Acabado del Taller de terreno

Materiales procedurales integrados con el nogal y la iluminacion calida del Patio: piedra biselada, vetas y uniones escalonadas de madera, agua continua con bordes, tierra granular y roca facetada. Bandeja de muestras del mismo material y controles compactados durante el trazo. Se comprobaron dibujo, seleccion, recarga y cancelacion en Chrome, tambien con viewport tactil.


### Gran Canal: prueba de maqueta WebGL

Prueba aparte en docs/design/prototypes/gran-canal-3d, sin tocar las salas de campana. Suelo de piedra con mapas de superficie, orillas de malla, agua rebajada y pasarela de madera. Verificadas arrastre, rechazo del agua, paso por la pasarela, persistencia, pintura y deshacer, vista cenital y zoom en Chrome.


### Zonas de playtest en el Patio de Ceniza original

Se conserva la perspectiva original; el taller WebGL separado no es la direccion de este trabajo. Acceso Zonas a las plantillas existentes, nombres, pincel y cambios de tipo. Arte y distribucion de abrojos y shader de humo compartidos con el Canvas 2D. Agua, muro y peligro como marcas. Probados Chrome, captura, persistencia y recorte para jugadores sin cambiar escenarios existentes.

### Acabados de las zonas del Patio
Se probaron texturas de zonas en el Patio original: canal con reflejos, muro continuo en L, peldanos de caliza y suelo agrietado. No se modificaron humo, niebla, abrojos ni reglas. Pruebas de Chrome: render de las cuatro texturas, persistencia, edición y recorte por niebla, y capturas en escritorio y vista estrecha. 86 pruebas Python de Patio correctas.

### Capa Zonas, aviso genérico y corriente del Patio
Peligro deja el material agrietado y toma el rayado translúcido del Canvas 2D. Agua se recorta a la huella y comparte la técnica de composición WebGL del humo, con un shader de corriente propio. Capa Zonas separa gestos de edición y de juego: clic, arrastre de la huella exacta, Supr, restaurar, y los pinceles para retocar.

### Velada · 11 de diciembre de 2026

Petición de Arcana. Plan y prototipo web 3D del Canvas de Roguelite, con especial atención a los dados, la mesa física y el lugar de cada participante, incluido el máster. Consultados el maestro de Descargas v0.2.42, §§4–6 y 9, las referencias del Patio y su cuaderno. Se conserva el servicio del Patio y se añade una vista opcional con archivo de ensayo independiente al lanzar npm run velada. Campaña queda fuera.

Velada, primer ensayo en Chromium. Vista general y estuche WebGL comprobados con el cliente de develop-web-game. Corregir el solape de los dados con la inscripción de la reserva y las etiquetas bajo el d4/d6/d8. Se comparten los troqueles originales del Patio. Se proyecta la mano de los invitados solo al máster para dirigir defensas fuera de turno.

El recorrido de dos navegadores ya ha pasado con movimiento, d20, combate, defensa, gasto persistente, campamento y cuatro puestos. Se han corregido la altura de rotulación, la ficha de móvil y el cuarto atril que se salía del encuadre. En mano usa los modelos de juego y rota en tres dimensiones. Las 87 pruebas de Python pasan. La primera pasada de Jest en paralelo agotó los cinco segundos de una prueba de Campaña. En serie pasan las 243 suites, con una prueba omitida.

Revisión final de Velada. Probadas las 60 caras, 30 lanzamientos físicos de ensayo, el giro de inspección, el bosque con piezas, la niebla, la pantalla completa y los encuadres de 390 × 844 y 844 × 390 en Chromium. Con el máster y cuatro jugadores en contextos separados se registraron doce resultados únicos y la misma iniciativa al lanzar a la vez. Ante una revisión desfasada el cliente conserva las caras y comprueba que la reserva siga vacía y pendiente en la misma ronda. Las capturas del plan están en docs/design/references/velada-*.png. Verificada también la entrada independiente en el puerto 43218.

Pendientes para el ensayo con personas y teléfonos físicos, medir la lectura de la reserva y probar reconexión en plena tirada. Las siguientes fases del plan incluyen editor completo, botín, magia y talentos, revisión del maestro con ejemplos de juego y evaluación de escritorio.

Reapertura de Velada en Windows. El servidor de la terminal se había cerrado. Se añadió abrir_velada.pyw para iniciar o reutilizar el servicio y comprobar las dos partes de la aplicación antes de abrir el navegador. Ensayados el arranque en frío y la segunda apertura con el mismo proceso en 43222, y verificada la mesa en Chromium en 43218.

### Patio de Ceniza · revisión 3D del 11 de diciembre de 2026

Arcana descartó la primera Velada por su pérdida de calidad y detalles. La entrada local y el acceso de escritorio cargan ahora la mesa dirigida original con renderizado WebGL 2 para los dados, las peanas y la piedra. La primera maqueta se conserva en /velada/ensayo/. Se respetan los gestos y encajes del Patio, las invitaciones y el archivo de ensayo. Tallas examina un modelo sin enviar operaciones. El visor incluye inclinación y encuadres de tablero, ficha y estuche. El botón de retorno del móvil comprueba que la caja esté dentro de la pantalla.

Pruebas superadas en la revisión. Chromium con dos puestos, equipo, Tallas, inclinación, extracción del d20 de críticos, lectura compartida, invitación anterior, retorno táctil y recarga. Verificadas las vistas de Firefox y Chromium en el puerto de entrega. La captura automática de un solo lienzo toma el nogal del fondo, por lo que se revisaron las capturas completas del navegador. Pasan las 243 suites de Jest en serie con 1749 pruebas y una omitida, y las 87 de Python. Ver docs/design/velada-plan.md. Pendientes la valoración visual de Arcana y las pruebas en dispositivos físicos.

### Velada · mesa en volumen

Arcana quiere girar alrededor de la mesa y conservar el detalle del Patio, el d20, las peanas de moneda y las juntas sombreadas. Ha pedido mejorar marco, esquinas, cartografía, materiales y paralaje. Reproduje la mezcla de retratos en Chromium en una sala de ensayo alternando a Bran y el Duende. El lienzo auxiliar de paralaje tenía una sola identidad de textura. Ahora cada ilustración conserva su propia textura y la malla de relieve sigue la basculación hasta el reposo. La huella usa escuadras interiores a escala de cámara y respeta los píxeles existentes. Comprobados el arrastre de ambos y la imagen ampliada al posar la peana.

Se ha tallado el marco de nogal con filetes, cantoneras, rosetas y una nueva taracea de fresno. La placa de Mapa comparte ejes con el tablero e incorpora una brújula, dos goznes y la medida. Se despliega desde su propio canto. Verificados sobre piedra y con fondo Bosque llano de 16 × 12. Se ha añadido la cámara orbital WebGL con un único búfer de profundidad, mallas de la ficha y cajones recortadas por sus perfiles, tablero de losas independientes, pasador, tiradores, herrajes, materiales y sombra direccional. Primeras capturas completas en output/playwright/patio-relieve/orbita*.png. La primera pasada mostraba el fondo de la mesa a través de Gastados. Se ha añadido holgura bajo el mueble. En prueba la manipulación de las piezas desde diferentes ángulos.

## Detalles de la mesa y pruebas de sala

La vista de juego y la vuelta de 360° comparten ahora las mismas piezas, con acceso independiente a la vista clásica. Al revisar las cuatro nuevas capturas de Arcana se detectó una placa clara en la cara del d6 y un recorte incompleto al cerrar Equipo. La piedra de los dados se muestrea en tres dimensiones, cubriendo también los biseles. Sólo los números, filetes y cavidades tienen su propio acabado. Los enseres del cajón, su sombra y sus zonas de contacto terminan juntos al cruzar el carril. Revisados cierres parciales, también a ras del tablero. Se han reajustado las cantoneras, agujas de la escala y brotes del fresno. Las cantoneras asientan sobre el larguero y el nogal se escalona por debajo de las losas.

Mapa tiene una brújula de latón con aguja articulada, pliego, regla y dos tiradores físicos que previsualizan la distribución futura de las losetas y las peanas. Dos navegadores en la misma sala han confirmado que arrastrar y cancelar mantiene el plano en 6 × 4, que el invitado no recibe estados de tanteo y que confirmar 8 × 4 deja 32 losetas a ambos lados. Evidencias en output/playwright/patio-relieve, series pulido, ajuste, fresno, llave y propuesta.

## Segundo pase de interacción

Arcana ha precisado que el paralaje sólo debe activarse al coger una peana y que no puede deformarse el retrato. Retirados la reacción al puntero libre y el desplazamiento por píxel. La estampa plana se mueve rígidamente bajo el aro de una pieza sostenida, según su inclinación. Prueba de capturas a ambos lados del Duende con idénticos píxeles en reposo. El d20 y el resto de acabados quedan como en la revisión pulido. En el estuche se expuso el canto del d4 para que entren sus tres cifras.

Al comenzar a mover las tarjetas se saltaba de la altura de la ficha a la de la mesa antes de salir del alvéolo. Confirmado con secuencias de lecturas de WebGL en pulso/pulso2 y corregido en pulso3 para hacha, mandoble y poción. La superficie de apoyo se prolonga hasta soltar la pieza fuera de su alojamiento. El tablero conserva una elevación por losa, que comparten textura, bisel, escuadras, sombra y apoyo de los objetos. Se eleva 1/16 de lado y vuelve a ras al soltar. Confirmado en piedra y en Bosque llano 16 × 12. Las cantoneras tienen perfil, remaches y rosa de ocho puntas geométricos. Las cartas de Forja, dados a Gastados, botín y fragmentos se incorporan a la pasada de volumen. Corregida la detención prematura de una carta de Forja al soltarla en órbita. La prueba de Patio pasa en Edge acelerado y Chromium por software.

## La selección y el pliego de Cartografía

Arcana ha descartado el borde dorado. La prueba actual hace que el disco de la moneda descubra un creciente de nácar al levantar la piedra. El creciente se fija a la huella de la pieza, incluso si cubre varias losas. El material y la sombra siguen su altura hasta que el encaje vuelve a ras. Las capturas lunar-agarre y lunar-huella y la grabación real luna-y-equipo.webm muestran el cambio. El desplazamiento interior de un retrato se corta al perder el agarre. La caída sigue la física del Patio.

El atlas se despliega desde los pasadores de la brújula. El compás de dibujo, la madera, los cursores y los herrajes son volúmenes dentro de la escena. El papel queda debajo de los campos nativos, que comparten su proyección. Verificados apertura y cambios en dos puestos independientes. Confirmado el fallo de Escape al deshabilitar temporalmente el campo para guardar. Se recupera el foco. En los ensayos táctiles de 320 × 568 y 390 × 844 se ajustó el emplazamiento de la brújula al espacio junto a Partida y se adoptó una lectura en paralelo si la perspectiva sacaba los controles de la pantalla. Evidencias cartabon-abre, ajustar-mapa2, pliego-doble, mini2-pliego y movil2-pliego.


## Colocación de la escenografía y puesto del máster

Añadidos perfiles y volumen al agarre de Bran, al cofre, los árboles estándar, la iluminación, los muros y las hojas de las puertas del máster. Una pieza que comparta casilla con una peana se recoge en el rincón libre. Se mantienen los gráficos de árboles personalizados y de Zonas. En las pruebas de niebla con dos puestos se ocultan el árbol, el botín y las puertas de las cuatro casillas cubiertas, junto con sus sombras. Los gestos de señalar y medir se proyectan también sobre la mesa girada.

La bandeja que se abre al tocar una criatura tenía en órbita una zona activa sin dibujo. Ahora es un objeto en 3D con dados extraíbles, huecos y acceso a la página de Fichas. Se hace sitio junto a la peana, evitando el borde del estuche y el banderín. Se comprobó a mano en las cuatro esquinas de 6 × 4 y en 3 × 3 y 2 × 2. El cierre con Escape conserva el ángulo de la mesa.

En la órbita del director hay un libro encuadernado en piel. La tapa o la tecla L vuelven a la última hoja y las cintas saltan a las cuatro secciones del cuaderno existente. Verificado el paso del puntero entre libro y mundo. Con azimut de 117° el nuevo Duende entra en F1, la moneda en E1 y el d6 cae en el tablero. Las muestras mano3, maestre2 y privacidad recogen el ensayo en habitaciones aisladas. El puesto de jugador carece del objeto y la tecla.

La imagen de Bosque llano se conserva en una textura nativa de 5376 × 5120 en sobremesas compatibles, con las marcas de terreno y la niebla aparte. En 24 × 22 se ha repetido tres veces el cambio de la lámina. Se recupera el mismo recuento de mallas y texturas al cerrar. Recorridos de Edge y Chromium por software, inspección de Firefox y capturas resolucion2 y resolucion3. El montaje del HTML común separa las ilustraciones de las sustituciones y conserva una copia invalidada por revisión de los ficheros. Se comprobó la igualdad de SHA-256 antes y después de ese cambio.

## Validación de la revisión del 12 de diciembre

Con el Duende sujeto y el puntero quieto se eliminaron las subidas repetidas de las texturas del tablero. Al moverlo en diagonal sobre Bosque llano de 24 × 24 a 2560 × 1440, la losa de destino alcanzó 1/16 de lado. Al soltar la peana todas volvieron a ras. Coincidieron la casilla apuntada, la elevada y la confirmada por el Patio en ambos sentidos, con giros de 28° y 102°. Las imágenes diagonal-final-ida y diagonal-final-vuelta y el recorrido de 34 segundos velada-final.webm están en output/playwright/patio-relieve.

Pasan los recorridos test_patio_relieve y test_patio_orbita tanto en Edge con Direct3D 11 como en Chromium con SwiftShader. Probadas dos ventanas con sesiones distintas, invitación, recarga, cierre y cambio de manos, pantallas táctiles emuladas, pérdida y recuperación del contexto WebGL y la vista de reserva. En Firefox se revisaron las capturas del agarre, Equipo y Cartografía. Indica que el filtrado de la sombra puede variar entre dispositivos. El cliente genérico de pruebas de juego toma sólo el primer lienzo del nogal. Las capturas de comprobación se hicieron sobre la página completa. Se verificaron el lanzador y las páginas de máster y jugador en 43218 y 43223 sin tocar la sala del usuario.

npm test en serie pasa las 243 suites con 1749 pruebas correctas y una omitida. Las 87 pruebas de Python del Patio pasan. Las referencias actualizadas acompañan a docs/design/velada-plan.md. Quedan la valoración de la propuesta de nácar por Arcana y el uso en móviles físicos.

## Farol de Velada · 12 de diciembre

Arcana ha autorizado otro pase de mejoras libres y actualizar skills si ayuda. La skill personal noma-art-direction recoge ya los gestos y rechazos del Patio. Validador de skill-creator correcto. Las pruebas nuevas se hacen en una copia de trabajo aislada en el puerto 43224. El farol de latón cambia de Día a Ocaso y a Luna por puesto. Lleva emblemas grabados por dentro del vidrio, una estructura de meridianos y un pie torneado. La ventana y la sombra de las piezas siguen la dirección del sol. Se protege la legibilidad de ilustraciones y dados. Capturas luz-1 y luz-2 en output/playwright/patio-relieve. El cliente genérico de la skill lee 103 sólidos y captura el primer lienzo. Pendientes el contraste en espacios pequeños, el comportamiento de las luces de las losas y el instrumento de medición.

## Luz de las losas y espacio táctil

Brasa toma los braseros del plano visible y calcula la luz sobre los materiales. Una compuerta cerrada corta la luz. El cerrojo del máster gira, la puerta se recoge en el marco y el invitado ve la nueva abertura sin recibir el mando. Verificadas las dos cámaras, dos puestos y la igualdad píxel a píxel al quitar dos braseros detrás de la niebla. Se redujo el halo delantero tras comparar lumbre y lumbre2. En la revisión de tamaños de 320 × 568 a 1920 × 1080 se reservó la fila inferior del móvil al estuche, zonas y farol. Se separó el tirador de Equipo del marco en horizontal. Las capturas huecos-b muestran los nuevos márgenes y el título a 320 px. Pendiente comprobar junto con el carrete y la pluma.

## Gastados · corrección solicitada con cinco capturas

Reproducción real del d6 de Defensa a Gastados en Edge con 610 ms de espera forzada. Antes quedaban vacíos ambos huecos. Ahora se da de alta el mismo cuerpo en la cubeta cuando se suelta y se concilia la operación con la respuesta de la sala. El d6 tiene valor 5 desde el primer cuadro de ida y llega con 5 de vuelta a la reserva. Se probó también un d6 del estuche con tres dados sin tirar en reposo. Durante el préstamo sólo se vieron el d6 inicial y el prestado en la ficha. Capturas gastados-2-click y gastados-3-click. Pendientes las pruebas de fallo y regresión. Las nuevas flechas de Arcana priorizan el bastidor, las cuatro cantoneras, el remate de las dos ramas, los mandos de tamaño y el extremo de Mapa.

## Ebanistería y Cartografía

El marco se mecaniza con un contracanto real, molduras de nogal, ranuras, una escala con rombos y cuatro escuadras de bronce con tornillos, esmalte y una estrella. Se reemplazó el brote suelto por un cuarto de luna y dos ramas grabadas en la losa. La placa de Mapa incluye su ventanilla de marfil, bisagras y un pasador al final. Cuando se abre Cartografía aparecen dos rodillos centrados en vez de las pestañas. El pliego comparte hueco con la mesa en horizontal y queda debajo en vertical. Las pruebas calibre-mob2 de 320 a 1920 px revelaron un problema al leer el contador a 24 × 24. Se está adaptando el radio y verificando la restitución de la cámara.

## El carrete y el sello de la mesa

Probados el tendido a dos toques desde 320 px hasta 1024 px, el arrastre en órbita a 35°, el teclado de invitado y la coexistencia de una medición privada con la pluma que le envía el máster. La losa oculta de la esquina sólo recibió el lacre en la pantalla del director. Dos placas independientes tapaban el nogal y se veían de hierro. En cordel-c se unifican en una caja baja con filete y dos tornillos. Al salir del tintero la pluma se ve sólo en la losa. T mide y P señala. M sigue dedicado a Cartografía. El d6 de una tablilla también sufría el parpadeo. El encaje ya queda vacío durante la petición free y el mismo cuerpo se consolida con castKey. Se probó un rechazo explícito en el tray, un camino de vuelta visible para el d6 sin tirar y la ausencia de tiradas ficticias.

## Segundo pase de Cartografía y escenografía

Una carta de 24 columnas hacía que las molduras se perdieran en el zoom de conjunto. El marco y el encuadre se ajustan ahora a la longitud del lado mayor. Al desplegar Cartografía, el puesto aparta el estuche y encuadra el mapa con el pliego al costado. Al cerrar restaura el enfoque. Probado a 5 × 4, 10 × 8, 24 × 4, 4 × 24 y 24 × 24, con y sin zoom. El roble se construye con raíces, ramas, copas y láminas plegadas con pigmentos del árbol de la escena. El cofre tiene duelas, herrajes, asas y una rosa de esmalte. Las miniaturas dejan paso a la peana y buscan el lado libre según los muros y puertas visibles. El cordel reserva otra esquina. Se ha probado la superposición con el enemigo al lado de una compuerta en el puesto y en órbita.

## Una segunda hoja para preparar la escena

El máster puede abrir Mapa y cambiar de Cartografía a Escena. El muestrario de paño utiliza las mallas reales de roble, brasero, cofre, muro y puerta, junto con una brocha de retirada. Se han probado arrastre, dos toques, flechas, R para elegir la junta, Intro y Escape, con una respuesta de red retrasada 525 ms. Sobre una losa ocupada se avisa y se conserva la pieza anterior. Las piezas especiales y ocultas siguen a cargo del libro. Las muestras permanecen locales hasta soltar y el servidor recibe los comandos existentes prop y edge. Al girar la cámara, la carta tapaba parte del mapa. La nueva proyección encuadra los cuatro vértices sin alterar la vista guardada y se ha comprobado el retorno al mismo píxel a 320, 390, 844, 1300 y 1440 px.

## Continuidad en el paño y renderizado por software

Se ha delimitado el último cuadro en mano y el primero tras pointerup en Defensa. La prueba recorre Reserva, Gastados, la devolución por rechazo, el préstamo del estuche y el d6 de una tablilla. Con 610 ms de espera forzada y 92 muestras en Chromium por software, el valor de Defensa y la ubicación del dado cambian juntos. La ruta de renderizado por software reduce las lecturas de sombras y calcula la iluminación de los vértices antes de interpolar. En las máquinas sin aceleración, una valla de WebGL evita encolar cuadros ya obsoletos. Las pruebas de iluminación privada, puertas, foco, ocultación y Cartografía con ratón, teclado y tacto pasaron también en esta ruta.


## Lupa, cantos y cuaderno en el puesto

La lupa de cartógrafo usa una segunda cámara de la misma escena, sin la peana de la mano local y con la altura y el relieve del destino. Se ha probado un bosque de 24 × 24 con puntero de ratón y contacto táctil emulado, incluso en la órbita. La montura evita los mandos de Partida y Máster. V recorre Auto, Al coger y Apagada. La preferencia queda en el navegador. La prueba táctil mueve a Bran a O17 y cancela el siguiente gesto hacia I8. El perímetro de la mesa ahora se vuelve a tallar al cambiar sus propias dimensiones. El paño bajo la mesa cubre la vista lejana. Se han corregido el cruce entre la pestaña Escena y el cierre en horizontal y la fila recortada con imagen a 568 × 320.

Cuando queda madera suficiente a la izquierda, el libro en 3D del máster ocupa ese puesto. La cubierta aprovecha el mismo botón del lomo y cada cinta coincide con su propia página. En vistas pequeñas se conserva el lomo. Comprobados los cuatro destinos y la reapertura de la última hoja con ratón. El foco y las pulsaciones del teclado se conservan.


## 12 de diciembre · reserva, giro y acceso por wifi

Los cantos ahora llevan coordenadas legibles A–X y 1–24 en cuatro tiras de textura. En el paño de Defensa hay un escudo estampado y en las cubetas de Gastados, Reposo y Descarte un forro de una sola pieza. Al arrastrar un dado aún sin resultado sobre Gastados aparece «Lanza primero». El aviso termina con el siguiente gesto. La devolución desde la perspectiva usa la posición proyectada del paño. La prueba a 342 y 27 grados verifica que el d6 de valor cinco devuelve cinco a Defensa. Un rechazo artificial de la sala reveló un único cuadro sin dado entre pasos físicos. Ahora se repone el cuerpo en ese mismo turno.

Arcana pidió jugar desde el móvil. Una prueba LAN con el servidor original de Python en su propia base de datos recibió la conexión del teléfono y Arcana confirmó que vio la mesa. La entrada directa de Firefox sigue separada de las mesas locales del PC. Se añadió el lanzador velada_movil.py para probar como máster en la red local con código de un uso. Corregida la política de referencia del formulario para que Chrome envíe el origen al propio servidor. No guardar en este documento el código, el enlace de emparejamiento, las claves de sala ni la dirección privada.

En el teléfono se notificó muy poca fluidez. En la emulación de 390 por 844 con pantalla de alta densidad, había 182 222 triángulos antes de la pasada de sombra. Ahora se dibujan 74 450 en la misma disposición. Se ha reducido el número de cortes en la zona lisa del dado, el muestreo de los arcos pequeños y el tamaño de las estampas. La proyección recupera resolución tras soltar el dedo. Encuadre muestra el ritmo de los últimos cuadros con movimiento y el tiempo del sondeo normal de sala. Son medidas locales, sin telemetría añadida a la red. Falta contrastar la sensación en el teléfono del usuario.

## Estudio de zonas

Arcana ha pedido seguir el proceso de la moneda, con una imagen de diseño antes del modelado. El estudio del cauce plantea una zona continua de losetas que se hunden, una orilla de rocas y juncos que sólo aparece en el contorno y piezas de muestra en el mueble. Mantener el contrato de util.area, la selección por el máster y la visibilidad de cada puesto.

El primer prototipo de la nueva capa salió en la sala local y en el ensayo por wifi. Z abre un muestrario de diez piezas, con trazo manual, rectangular y elíptico. Arrastrar una sola pieza desde la caja sólo afecta al destino. Una pausa de 184 ms fija el inicio del trazo largo. Probado con ratón, tacto, cámara libre y lupa. La proyección del jugador recibió seis de las ocho losas del máster y luego cuatro al cubrir dos con niebla. Se conserva la API de áreas.

Arcana pidió terminar Turquesa y añadir una versión neutra. Río emplea una segunda estampa de cauce gris con cantos. Una vez asentadas, ambas superficies usan exactamente la misma Z que las losas de piedra, incluido el bisel y la elevación por selección. En el acercamiento se detectaron juncos atravesando el aro de una ficha. Se añadió una banda de contacto al mapa de alturas de 24 por 24 para apartar sólo los detalles que pisan las peanas. Prueba de caída desde B3 a C3 en dos masas de cinco y cuatro losas, con onda breve sólo en las cinco conectadas. Comparaciones en output/playwright/patio-relieve con prefijos entrada-1, entrada-2 y entrada-3.

## Relevo de Velada 3D · 12 de diciembre de 2026 antes del apagado

Arcana aprueba Medir, Señalar, la iluminación y la bandeja de dados. Conservar su estética. Se centró el conjunto de los dos instrumentos en el canto inferior, a mitad del ancho real del tablero. Comprobado en Edge a 10×8 en output/playwright/patio-relieve/centrado-noche-mesa.png. El cambio está en services/patio-de-ceniza/relieve/instrumentos.js. La copia de wifi se actualizó antes del apagado. Para volver a abrir en PC usar el acceso NOMA - Velada 3D. Para probar en la misma red lanzar npm run velada:movil y usar el nuevo PIN de un solo uso. La sesión de prueba es independiente de las partidas reales.

Río neutro y Turquesa ya están en Zonas con nivel común a la piedra, orillas conectadas, ondas por contacto y etiquetas. Se optimizaron mallas, arranque y resolución en movimiento. El rendimiento real en el teléfono sigue por medir en Encuadre, con FPS y latencia. Las medidas anteriores fueron de emulación.

Para mañana, por orden
1. Probar de nuevo Medir y Señalar con el tablero centrado, zoom, órbita y distintos anchos. Mantener el par centrado y libre de solapes con Equipo. La idea de integrar Zonas como tercera pieza es sólo una prueba en output/playwright/patio-relieve/taller (instrumentos.js, muestrario.js y mesa.css). Sin publicar. No copiar el taller encima de la versión buena.
2. Medir en el teléfono y revisar ambas aguas en mapa grande desde un ángulo bajo. Comprobar la recuperación al perder WebGL y la interfaz táctil.
3. Completar pruebas del PIN, repetir scripts/test_patio_{terrenos,instrumentos,orbita,relieve}.cjs en serie, las pruebas Python de Patio y npm test. Actualizar el plan y las referencias en docs/design. Evitar tocar campaña, reglas y HUD de combate.

## Velada · 12 de diciembre de 2026, vuelta al PC

Se inició el acceso local de Velada y se abrió Firefox como Máster. Las pruebas usan otro proceso y otro SQLite en el puerto de bucle local 43224. Se descartó desplazar el carrete y la pluma para añadir un tercer instrumento abajo. En un tablero ancho Zonas comparte el larguero superior con Mapa y utiliza una miniatura real del terreno seleccionado. Tocar abre el muestrario y tirar directamente de la muestra permite repetir el material. Soltar fuera cancela. Sigue disponible Z y el botón accesible en pantallas estrechas.

Al reabrir sin mover el puntero, el bucle de dibujo borraba la petición del siguiente fotograma y quedaban pozos negros. Se ha corregido la altura inicial y se pide el siguiente cuadro tras el render hasta completar la entrada. Probado el arrastre en Firefox y Edge, reapertura inmóvil, cancelación táctil, trazo de varias losas y órbita. Primer recorrido completo de terrenos con invitado y niebla aprobado. Capturas en output/playwright/patio-relieve con prefijos zona-tiro-1, zona-dedo-1 y zona-muestras-sol.

## Velada · 12 de diciembre de 2026, pruebas con dos puestos

Cartografía conserva la bisagra al aumentar y reducir. En el ensayo que antes llevaba el canto a −95 px de su apoyo, la separación quedó a 12 px. La tablilla mantiene los 151 px de alto durante el gesto medido. Se recuperó el muestrario después de perder el contexto WebGL y se ensayó la vuelta con siete losetas, incluida una añadida durante la recuperación.

En la emulación de 390 × 844 se descartaron grupos fuera del encuadre en los pases de luz y color, por separado. De cerca, con seis casillas de río, se pasó de 228 envíos y 150 808 triángulos a 27 y 18 969. En el encuadre grande con 195 ríos y 68 muros, la división por sectores y la sombra en reposo dejaron 11 217 triángulos. La comparación de las capturas fue idéntica o difería en un nivel de canal de 255. Son costes del dibujado en un PC, falta medir el teléfono real.

Se está probando en el servidor aislado el relieve acumulado de las escaleras, la retirada sin sombra de retorno de los muros, tres aguas, la bruma animada por estratos, los abrojos con volumen y la brea. La muestra durante el trazo es local. Sólo hay inscripción cuando el máster escribe. En el servicio se verifican Vacío y las texturas proyectadas por puesto en zonas_velada_test.py. El siguiente paso es el editor de zonas y las piezas de la escena.


## Velada · 12 de diciembre de 2026, versiones 01 a 03

La sala de demostración en bucle local admite actualización entre gestos. Se han publicado tres entregas, cada una comprobada primero en la sala aislada. El ejecutable normal sigue sirviendo la vista sin el recargador. Vacío, textura local de Zona, Goma de la capa superior y Deshacer de la última edición trabajan con el servidor. Se conserva la ocultación por puesto. La animación de humo y niebla se resuelve en varias capas con ruido independiente y pausa con movimiento reducido. Agua conserva una alternativa sin orillas, junto a Río y Turquesa. Los muros no reaparecen al mover y los tramos contiguos de escaleras suman altura. Se sustituyeron el muro, la puerta, el cofre, el roble y la luz de Escena por modelos con materiales y siluetas inspirados en el estudio de ruinas.

94 pruebas Python de la mesa aprobadas. Pasaron los recorridos WebGL de órbita, terrenos y relieve. La prueba de Gastados con retraso simulado tuvo un fallo intermitente con el equipo bajo carga y dos recorridos posteriores completos sin reproducirlo, incluido el rechazo del servidor. Pendiente comprobar confirmación por estado, relieve de mapas ilustrados, cierre de regresiones y capturas finales.

## Velada · 12 de diciembre de 2026, versiones 04 a 06

La escalera puede usar el dibujo del mapa como huella de cada peldaño y respetar los niveles visuales de los tramos contiguos. El segundo agarre del mismo dado entre Gastados y la reserva se conserva aunque el primer viaje esté esperando confirmación. Se verificaron también el rechazo y el recuento en cada fotograma. Zonas permite recorrer superposiciones tocando la misma casilla y eligiendo Otra capa, o crear con + Nueva. La bruma se desvanece en los extremos del tablero. Los controles de cabecera evitan los instrumentos de canto. Las pruebas de terrenos e instrumentos han pasado con GPU en las respectivas entregas, igual que las siete de la pasarela móvil. Se ensayó la oclusión de Humo y Niebla entre dos puestos reales de una sala SQLite aislada con visión activada. Próximo paso, poder consultarla desde Máster sin transmitir acciones.


## Velada · 12 de diciembre de 2026, versiones 07 a 09

La lupa de Visión del máster consulta el mapa proyectado por el servidor para cada participante. Cambios de personaje, publicación, movimiento, puertas, foco y humo respetan la vista del puesto elegido. La brea usa una textura negra propia y reflejos. El servidor normal y la prueba de móvil sirven aparte los materiales compartidos. «Unir trazos» permite rectificar pasadas en privado y aplicar un solo cambio. La sala de prueba con recarga automática va por 09. La referencia de cada edición se conserva en output/playwright/patio-relieve.

## Continuidad pedida por Arcana · revisión de las 16:23 UTC

- En curso antes de su comentario. Terminar la observación desde dentro y fuera de nubes, gestos y señales visibles por puesto, máscaras de luz y nombres que no coincidan con el asta. Ya pasan 98 pruebas del servidor, faltan las verificaciones de navegador con el nuevo humo y publicar la versión 10.
- Enseñar la vista real de un jugador distinta de la consulta del máster. Mantener una mesa compartida, cámaras y permisos individuales, jugador sin editores y cuarto asiento de jugador además del máster.
- Comparar el arbolado del catálogo del Canvas 2D y los cofres de la biblioteca de Arcana. Modelar con volumen desde arriba y en órbita. Primero un solo cofre y pedirle valoración antes de diseñar variantes. Afinar el brasero y los detalles de escena.
- Cambiar las herramientas de zonas para editar directamente en mesa. Tiradores de esquina, desplazamiento, cambio de nombre claro, eliminación inequívoca y reversible, sin exigir guardar tras un gesto. Conservar rápida la pintura.
- Animar las tres aguas y la brea en reposo, con movimiento reducido y coste acotado. Probar respuesta y huella de brea bajo la peana. Dar textura a los abrojos.
- Localizar la fortaleza de los mapas de Arcana. Calibrar el mapa y trazar paredes, puertas normales, ventanas, vallas y verjas. Resolver paso, luz y vista con puertas practicables por jugadores. Añadir focos sin soporte para dibujos y antorchas. Ensayar tanto con fondo como sobre el tablero vacío.
- Mostrarle las entregas y recoger respuestas en este hilo sin detener el resto. Mantener la campaña y sus datos aparte. Al terminar, revisar README, plan y pruebas.


### Velada, entregas 10–12
- Ensayo aislado de sala con tres clientes. Bran y Gala ven superficies y señales distintas, cada uno en su propio puesto. El criterio elegido por Arcana admite abrir y cerrar cualquier puerta visible sin candado aunque la ficha esté lejos. Candado solo del máster. Puerta visible por una cara al borde del campo visual. Servidor de dirección con 100 pruebas en verde, incluidas nubes contiguas, hechizos, información por puesto y señales. Versión 10 en el mostrador de prueba.
- Nogal inspirado en Chest Large Wood Walnut B1 2×1 de FA Objects B. Observación sobre 11 de Arcana, muy alargado y poco reconocible. Versión 12 más compacta, con caja, asa, cierre y tapa curva ajustados en geometría, dibujo menos brillante y hierro envejecido. NO ampliar la familia sin su visto bueno.
- En curso, arboleda, zonas, agua y brea, Escena y edición de muros sobre mapas. Se mantiene la lista anterior.


### Velada · 13 y 14
- El árbol de copa ancha usa el arbolario existente de Canvas y ramas modeladas. Una ventana sobre las fichas visibles alivia la oclusión de la copa. No se han añadido variantes del cofre tras la primera muestra de nogal revisada.
- Zonas permite estirar cuatro tiradores, cancelar el gesto, renombrar al salir del campo, cambiar Material expresamente, recortar la selección con la goma, devolver piezas a la ranura o usar Supr y deshacer con Ctrl+Z. Pruebas de terrenos con GPU y revisión en pantalla táctil estrecha.
- Una petición de imagen 503 aislada en el ensayo concurrente. La repetición de 84 solicitudes a la vez que varias entradas no reprodujo el fallo. Pendientes líquidos, arquitectura sobre mapa, luces y comprobación de extremo a extremo.


### Velada · 15
- Tres aguas con corriente propia en coordenadas mundiales. Reacción a la pisada, refracción, crestas filtradas y tar con menisco sobre el borde de la moneda. Pátinas en los abrojos. Corrección en la prueba de niebla al transmitir la visibilidad al renderizador interno. No se repinta cuando la cámara abandona las superficies o hay movimiento reducido. 13 pruebas de terrenos con GPU superadas, incluido el cotejo de las cuatro superficies en capturas por separado.
- Ampliada la cola local de conexiones pendientes de cinco a un mínimo de 64 para las entradas simultáneas. Aún no se ha demostrado una causa única del 503.


### Velada · 16
- Nuevo Mapa > Escena > Muros. Muro y valla de un trazo, colocación de huecos en muros sin retirarlos, puerta pequeña con hoja abatible y retirada al umbral si hay dos peanas, ventana con parteluz y arcos, valla y verja. Piezas conserva el portón. Deshacer el último gesto de piezas con Ctrl+Z o la flecha. Los trazos largos conservan entradas. Ventana, valla y verja cerrada dejan pasar luz y visión, no una peana. Dos pruebas de servidor nuevas, 102 superadas. Instrumentos GPU prueba huecos y trazado real con teclado/ratón y controles en móvil y órbita. QA Python 39268 y previa Python 39504.


### Velada 17 · focos y muro de loseta
- Publicada 17 en mostrador local 43225 y sincronizada en relieve. Servidor de pruebas aislado 43224. Luces separadas de utilería, foco cálido y frío con desplazamiento bajo la cuadrícula, radio, antorcha, bombilla, brasero con poses y chispas. El editor enseña el anclaje y al cerrar queda la iluminación.
- Decisión de Arcana. El Muro de Zonas corta movimiento, luz y visión. Se toma la última superficie física y se valida cada cambio también en Goma y Deshacer para impedir que se materialice un muro bajo una ficha. Línea visual y barrera en el servidor más proyección de luz en cliente.
- Verificado con 105 pruebas Python, instrumentos en Edge D3D11, vistas de Edge y Firefox, móvil 390x844. Resuelto fallo del compilador de Direct3D al apagar chispas fuera de cuadro.
- Siguiente prioridad. Probar trazado libre de paredes sobre Asentamiento de bandidos y Campamento de bandidos interior. Mantener el único cofre de nogal hasta el visto bueno de Arcana.


### Velada 18 · plano a pulso
- Escena → Plano. Hilo, agujas de esquina y pestillo en 3D. Línea independiente de los cantos de cuadrícula. Se puede encadenar, insertar ventana, puerta o verja sobre la pared, mover un extremo o desplazar, retirar y deshacer un gesto. El zoom deja aparcado el estuche cuando el gozne saldría del visor. La rueda sobre una puerta acerca el cerrojo.
- Colisiones y visión en el servidor, proyección de fragmentos descubiertos por puesto, rayos de luz subcelulares en WebGL. Pruebas sobre las ilustraciones de Arcana Asentamiento de bandidos y Campamento de bandidos interior en salas aisladas. Sin mapas privados en archivos de distribución. En la segunda escena, una puerta de pasillo cerrada y abierta vía puesto invitado. La prueba incluyó luz fría y cálida, más la cámara de ambos puestos por separado.
- Verificados 108 tests del Patio y recorrido instrumentos de Edge, calco y zoom de Firefox con otro puesto, trazado táctil 390 × 844. Capturas fort-1-hilo, interior-f0-desde/hacia, calco-touch0-puerta. Producción y vista previa en 18. Pendientes las pruebas completas del conjunto después de las siguientes mejoras. Conservar cofre de nogal único, ampliar el herbario y probar más gestos con mapas.


### 19 · Herbario y encuadre del estuche
- Los quince árboles del Canvas 2D se eligen en M → Escena → Flora con tamaño y visión por Copa o Tronco. El pino se forma con pisos de ramas, las palmeras con hojas partidas y los tres secos con ramas trazadas siguiendo sus siluetas originales. En llamas avanza por poses.
- Ajustado el encuadre de Escena al cambiar de pestaña sin perder zoom manual. Comprobado en 320×568, Firefox y Edge. Recuperar un árbol con deshacer comprueba que el tronco siga libre. Pasan 109 pruebas de Python y la prueba de edición aislada de instrumentos.


### 20 · Uniones del plano
- Plano → Ajustar mueve los cabos de una esquina juntos y desliza los vanos rectos dentro de la pared. El servidor reconstruye el nudo y comprueba la longitud, solapes y peanas antes de guardar. Se conservan las llaves. Una sola operación de deshacer restaura los lados.
- 111 pruebas Python, arrastre de esquina y vano en prueba de instrumentos, ensayo de Asentamiento de bandidos sobre el plano con ventana corrediza. Pasadas las cuatro baterías de GPU de la entrega 19, incluida Vista clásica. Pendiente reconocimiento de escala de mapas ilustrados, verificación sin aceleración y documentación.


### 21 · Escala y 26 columnas
- Cartografía propone medidas con píxeles cuadrados antes de Encajar, con flechas entre medidas compatibles y bloqueo si se recortaría niebla manual. Se mantiene la decisión de tamaño en manos del máster. Alternativa JPEG para láminas grandes que el servidor convertía a RGB. La carga muestra su fase en el botón.
- Ampliado a A…Z y 26 filas en servidor, importador y placa, escala física y bandas del sombreador. En zoom lejano la brújula conserva su extremo y al acercarse se limita su tamaño. Se evita el salto de roseta al otro canto y se deja el menú arriba a la derecha.
- Asentamiento de bandidos BEST 21 × 20, Campamento interior BEST 17 × 10 y Forest road 2 BEST 26 × 15 probados en navegadores aislados. Pruebas de ajuste de escala, órbita hasta Z, cabecera a seis distancias, 112 pruebas de servidor. Archivos privados fuera del producto. En curso pruebas por software y repaso final de interacción e imágenes.


### 22 · Cofre B1 y expositor
- Arcana quiere seguir con este único nogal. No desarrollar variantes hasta que lo apruebe. Referencia local de trabajo Chest_Large_Wood_Walnut_B1_2x1 de FA Objects B. El fichero de referencia permanece fuera del juego. En arqueta.js se dibujan las tallas, las fajas romboidales y los cierres sobre madera. Secciones de tapa curva con pivote de bisagra, asa a cada lado y forro gofrado en el expositor.
- Versión 22 publicada. Tallas → Cofre con posición cenital y frontal, rotación y apertura local sin cambiar la sala. Comprobado en Edge y Firefox, 320 × 568 y 568 × 320 emulados y mapas con y sin lámina. Prueba de relieve comprueba el dibujo del interior, la vuelta a dados y la revisión de la sala. Capturas nogal-5-cofre, nogal-5-abre, nogal-5j-orbita. Pendiente completar regresiones y cotejar sombra de copas grandes con las reglas.


### 23 · Sombra por puesto y umbral
- Las huellas de las copas y las peanas que obstruyen la visión alimentan el cálculo de luz del puesto. Recortar siempre por niebla del puesto. Bran ve al enemigo desde dentro de la copa o en modo Tronco, queda oculto desde fuera en modo Copa. Verificado en sala separada de dos clientes con sonda de energía del foco real, capturas sombra23b. El recorte parcial aún se notaba cuadrado en la primera captura.
- El cierre de una puerta de cuadrícula ocupada por una peana de varias losas ahora mantiene el umbral libre. Sin distancia mínima. Servidor 114 pruebas OK. Suite de instrumentos y relieve sin GPU de 22 completa. Versión 23 publicada. Revisar la vegetación parcial sobre el borde de la visión y los pasadores de zonas en giro y táctil.


### 24 · Recortes de hojas, tiradores y dirección de Arcana
- El jugador y la consulta del máster muestran los fragmentos de una copa sin dar acceso a la parte oculta. Ramilletes de hojas plegadas a partir de los píxeles recibidos, sin sustituir el acabado de los árboles completos. Comprobado en prueba canopy con G, un invitado y un enemigo que queda oculto hasta entrar en la copa.
- Al redimensionar una zona, nombre, número de losas y medidas siguen el arrastre en privado. Continua el mismo ensayo al girar 227°, en 390×844 y 844×390 táctil. Verificado en prueba corners, cancelación y confirmación. Versión 24 publicada.
- Arcana aprueba los árboles, especialmente hojas. Prioridad seguir terminando un SOLO cofre. Después, Escena como capa activa al igual que Zonas, eliminar el aro al arrastrar, manipular piezas en mesa y con giro, borrar con Supr y arrastrando, recolocar sin ajuste al centro y también a cuadrícula, gestión cómoda en móvil. Preservar permisos, deshacer y visión.


### 25 · Caja más honda y bóveda
- Arcana señaló que la caja resultaba chata y preguntó si el interior de la tapa debería ser hueco. Mantener el único nogal B1. Misma planta, altura de caja .109 → .181, borde del paño .026 → .021. Bóveda real con testas de madera, cámara interior, dos costillas y remaches, escudete, herrajes y asas recolocados. La pregunta sobre apertura compartida aún no tiene permiso de puesto definido. En Tallas la tapa se mueve con el dedo sobre el cierre, botón o Intro, sin modificar la sala.
- Probado tirando hasta mitad de recorrido en Edge y Firefox, gesto de cancelación táctil de vuelta al ángulo inicial, comprobación de revisión intacta. Prueba de relieve completa OK. Versión 25 publicada. Siguiente objetivo edición directa de escena a petición de Arcana.


### 26–27 · Apoyo de las piezas y límites de Escena
- Eliminados el aro segmentado bajo una muestra y la doble línea bajo las juntas. La sombra y el descenso comunican la altura. Comparativa en colocar-nogal.png.
- Corredera de latón Centro / Libre en el cajón. Alt invierte. Árboles, cofres y luminarias admiten punto exacto. Los focos sin soporte conservan precisión. El Plano opera en coordenadas libres y los cantos siguen las juntas.
- Nuevo gesto de servidor scene-piece, todavía sin recogida directa en 27. Mueve o retira en un único paso, preserva orientación, variante de árbol y cerrojo, rechaza una copia obsoleta y una losa ocupada, admite luz superpuesta. Deshacer restaura la pieza entera. 117 pruebas de servidor, edición GPU y gesto táctil 320×568 correctos. Publicada 27.
- Próximo trabajo en 28. Coger en el mapa, tocar para abrir controles contextuales en el propio cajón, Supr / retirar en móvil, giro / tamaño / luz, cancelar y probar al girar y al ampliar la mesa. El nogal B1 sigue siendo el único modelo de cofre.

### 28 · Recoger la escenografía en la mesa
- Se abre Escena y se coge directamente la pieza visible. La mano intersecta su volumen desde la cámara, conserva el punto de contacto y usa la pose mostrada. La copia local cambia al arrastrar, se envía la orden al soltar. Volver cancela la selección. Los otros puestos solo reciben el resultado.
- Al tocar una pieza el cajón cambia de uso. Giro (R, Mayús+R), tamaño, radio, Retirar y devolver sobre el hueco, Supr, flechas, Deshacer. Focos visibles solo al editar Luces, puertas y obra se mueven por juntas. Cámara y gestos de pinza conservados.
- Comprobado en Edge y Firefox, con toques y cancelación de devolución por CDP a 320×568, 390×844, dos dedos y cámara 227° para pino y cofre. QA mover-28a…h. Publicada 28. Próximo pulido visual de la manipulación, cobertura de regresión, documentación y revisión completa.

### 29–31 · Mecanismos y plano
- Tornillos de latón y lecturas para Giro, Tamaño y Radio. El valor se puede arrastrar sin escribir cada paso. Cancelar revierte y un gesto terminado se deshace de una vez. En el hueco de devolución aparece la propia pieza. Probado con ratón, tacto y teclado. Publicada 29.
- El mostrador de pruebas ahora conserva la hoja de Escena, página y tamaño de Flora, ajustes de encaje y luz entre publicaciones. La escucha comienza antes de que la cámara capture el gesto. Probado con publicación simulada al arrastrar un pino, dos recargas y giro. Publicada 30.
- Plano permite arrastrar directamente un extremo, un nudo, un vano o todo el tramo. Seleccionar y Supr o devolver al estuche funciona también con los hilos del plano. El compás sigue disponible. El cerrojo se conserva al deslizar puerta y al deshacer. Publicada 31. Pruebas físicas en 390×844 y escritorio, revisión de controles en 320×568, test tracing ampliado en scripts/test_patio_instrumentos.cjs. Todas las pruebas GPU pasaron en 29, tracing en 31.

### 32 · Una brocha para cada capa
- Pruebas sobre la versión 31 con software. Instrumentos y Relieve completados sin fallos. Mesa 117/117, móvil 8/8, aplicación 243 suites con 1749 pruebas aprobadas y una omitida. Diales y devolución táctil también en horizontal 568×320 y 844×390.
- Caso real reproducido. El cofre desplazado al borde de la casilla compartía sitio con un foco frío y un muro. Retirar quitaba el muro, incluso al pulsar el cofre. La brocha usa ya el mismo cálculo de contacto espacial que la mano y valida en el servidor la identidad de lo retirado. Se preserva el trazo de obra. La caja respeta los muros y el borde exterior. Al levantar una pared se alzan sus apoyos libres. En Luces la lente de posición se distingue también bajo otra pieza y desaparece al salir.
- Pruebas brush, handling, editing (GPU), tacto 390×844, 568×320 y órbita a 227°. Comparación en prueba-tres-piezas.png. Publicación local 32. No se ha tocado el inventario ni la partida del usuario.

### 33 · Plegar y seguir trabajando
- El tirador recoge el estuche de Escena al canto, en vertical para un teléfono apaisado o en horizontal por debajo en retrato. El puesto de trabajo conserva la pieza seleccionada, la capa, sus mandos de encaje y deshacer. Devolver una pieza al hueco central mantiene la previsualización y una cancelación no borra nada.
- El encuadre del editor retira los muebles laterales y sus contactos solo de esa vista. En órbita sigue existiendo el conjunto. El apoyo visible de una miniatura desplazada por un muro sirve de referencia para volver a levantarla.
- Mismo 6×4 en 568×320, 200→415 px. Pruebas folding, handling, brush, tracing, foco de teclado, Firefox, tacto CDP (390×844 → 844×390 → 390×844) y restauración simulada del mostrador en Flora página 2 y ajuste Libre. Pruebas en canto35t, canto35p, abrir-cerrar-33. Publicada 33.

- 34. Tallas gira ahora alrededor de los ejes de pantalla en las tres piezas. El cierre y los detalles siguen el arrastre en horizontal y vertical. Pruebas en Edge y Firefox, recorrido gráfico de relieve y regresión que pulsa el broche después de girar el nogal. Decisión de Arcana para la mesa: solo el máster abre y cierra cofres y gestiona su botín. Ningún cambio a las puertas visibles y desbloqueadas.
- 35. A raíz de la captura de Portón D4 N, se retiraron el panel, Girar 90°, Horizontal y el bloque de acciones. La junta determina la orientación. Se conserva el catálogo al seleccionar, con una inscripción en el canto y Ajustar solo cuando haya giro, escala o radio. Pueden retirarse piezas con el dedo devolviéndolas al estuche o con Supr y se mantiene Ctrl+Z. Corregido desborde de dos píxeles que desactivaba el relieve del cajón con ratón. Comprobados Edge, Firefox, 320 × 568, Plano, plegado y brocha. Publicada en 43225.
- 36. Nogal B1 en el tablero compartido. El máster toca el cofre al jugar o usa el canto del estuche al editar. La tapa gira sobre el mismo eje que en Tallas. Se reserva espacio para la apertura, se conserva la posición del fondo y se acentúa la luz rebotada del forro. El estado lo confirma el servidor y se oculta junto con la pieza al velarla. Ni control del invitado ni reparto al abrir. 118 pruebas Python, interacción invitado en Firefox, 320 × 568 táctil y órbita en Edge. Publicada en 43225 y comprobada la página de 43218. Pendiente la decisión sobre retiro y visibilidad del contenido.
- Confirmado por Arcana tras 36. El contenido siempre queda en secreto, aunque el cofre esté abierto. El máster elige qué sacar. Únicamente al dejarlo en la mesa se incorpora al juego como objeto o moneda. En pruebas, cofres_mesa.py, stock interno omitido por visible_piece, scene.reserves solo máster. Instancias reales de Forja, sin sustituir el equipo de ficha. 121 pruebas de servidor con dos jugadores, historial reversible y protección frente a duplicados. Las cuatro suites gráficas en GPU completas pasaron sobre 36.
- 37 publicada en 43225. Compartimento de botín en Escena con previsión privada, cuatro modelos de mesa, rueda de cantidad y colocación por arrastre, toque o teclas. Al deshacer conserva el compartimento. Una pieza suelta vuelve a la caja abierta al devolverla sobre ella. Comprobados en Edge la cancelación táctil a 320 × 568, la devolución de moneda y poción y en Firefox dos navegadores con recogida por Bran. El puesto invitado no recibe ni la revisión privada. Nueva prueba gráfica privateLoot superada. El inventario extendido de las fichas y la distribución de monedas a cada puesto siguen como decisiones de sistema separadas.
- 38. Prueba de fortaleza. El postigo quedaba bajo los dos tramos de escalera y la zona de toque se desactivaba en pantallas pequeñas. Apoyo mediante zócalos de piedra, perfiles por peldaño para trazo y selección, zona física de encuentro con la puerta, cierre largo cancelado al formar la pinza. Giro 390 × 778 a 778 × 390, ampliación de 64 a 114 px con el primer dedo en el gozne. Pruebas gráficas threshold, tracing, privateLoot y coffer. La segunda página de la reserva admite cartas reales de Partida → Material → Forja, probado con Linterna. En curso ajuste de esa página y del acceso desde el cofre.
- 39 publicada. Búsqueda privada en Botín → Forja y entrada directa al estuche cerrado. Coincidencias por nombre, tipo y rareza sin distinguir acentos. La M al escribir «armadura» ya no cierra el pliego. Botones, teclado y cambio de alto probados con Edge y Firefox, incluida la vista de 320 × 349. El arrastre desde el libro sigue disponible.
- 40 publicada. La consulta G usa la misma proyección de monedas, miniaturas y cartas que el invitado. La prueba de dos puestos recoge la poción en directo y oculta dos losas. El servidor y la vista previa rechazan sacar a una losa ocupada por una peana. Prueba gráfica en output/playwright/patio-relieve/prueba-visor40.png. Pasan los recorridos con GPU de instrumentos, terrenos, órbita y relieve.
- 41 publicada. Enlace ?escena=paso para crear una sala de prácticas independiente con postigo, ventanal, dos aguas, bruma, antorchas y el nogal cerrado. La prueba de dos navegadores confirma que desde D5 al abrir el postigo se descubre el enemigo de D1 y desde F4 se ve el cofre de F2 sin acceder a su reserva. Volver a la ruta normal en la misma pestaña recupera la sala previa. 123 pruebas de servidor y ocho de acceso móvil. Edge y Firefox correctos. Captura en output/playwright/patio-relieve/puerta-ventana41.png.

### Velada 42 · Equipo en horizontal y nombre del cofre
- Publicada en la vista previa y el servidor local. A 568 × 320 la anchura de la losa de la práctica pasa de 21 a 34 píxeles. La brújula, el equipo y las cartas pasan por delante del decorado. Al abrir el mapa en una pantalla pequeña se recoge la ficha sin tocar la partida.
- Probado con ratón, invitado y tacto simulado en 320 × 568, 568 × 320, 390 × 844 y 844 × 390. Capturas en output/playwright/patio-relieve/prueba-equipo42.png y giro42.png. Regresión de ambos giros en test_patio_instrumentos.cjs.
- Arcana pide llamarlo «cofre» siempre. Tallas y los textos de uso ya emplean ese nombre. Siguiente paso, entrar al botín en privado con un gesto en el propio cofre. Conservar la apertura pública exclusiva del máster y la entrega individual.


### Velada 43–44 · Cofre del máster
- Se abre la reserva con clic derecho, Mayús + Intro o presión larga desde la mesa. El toque corto del máster mueve la tapa para los puestos que la ven. En Firefox hubo que recoger Mayús en el teclado porque se perdía al generar el clic de Intro. Dos dedos cancelan la consulta y pasan a la cámara sin enviar comandos.
- Al entrar por Botín o por el gesto directo, la copia del cofre de Tallas se abre en el puesto, con mandos en las correas y forro de terciopelo cosido. Paño y modelo tienen sus propias sombras. Interior 3D con existencias reales agrupadas de tres en tres. Los frascos conservan el líquido al cambiar la escala de la cámara. Deshacer dentro de la reserva respeta las últimas piezas de Escena.
- 42: las cuatro suites de navegador con GPU pasaron. 43 y 44: pruebas privateLoot y passage con invitado pasaron. Edge con pinza y presión en las dos orientaciones, Firefox con clic secundario, entrega y devolución, 320 × 568, 568 × 320, 390 × 844 y órbita en móvil y escritorio. Capturas en output/playwright/patio-relieve/estudio44z390-en-mesa.png, mano44-dejo.png.
- Próximo trabajo en la Forja: poder encontrar objetos entre 158 opciones sin tener que avanzar de dos en dos. Mantener el secreto, los nombres y los controles precisos de la cantidad.


### Velada, versiones 45 y 46
- Arcana pide llamarlo siempre cofre y preparar el botín con una interacción directa en el propio mueble. El máster mantiene el secreto incluso con la tapa abierta y revela solamente lo que deja en la mesa.
- 45. La Forja despliega hasta cinco piezas con ilustración sobre el terciopelo del cofre. Rueda, flechas, pulsación lateral y arrastre horizontal recorren las familias del catálogo. Bajar una pieza la guarda sin salir de la consulta. Tocar el centro la reserva y vuelve al cofre. Confirmado con ratón, Firefox, tacto y giro de pantalla.
- 46. Nueve grabados originales en sellos.webp para las 29 entradas sin ilustración. La vista del libro, la reserva y el mapa comparten los motivos. La textura espera a que la imagen esté decodificada. Nombres de dos líneas y aviso de cantidad al deshacer. Tras arrastrar, el toque de deshacer funciona aunque el navegador suprima el clic sintético.
- Publicadas 45 y 46 en 43225. Puertos 43218 y 43225 al día. Prueba añadida a privateLoot para cancelar, guardar y deshacer con consulta intacta ante un invitado real. Las cuatro suites de navegador con GPU, 123 pruebas de servidor y ocho de acceso móvil pasaron. Comparativa en output/playwright/patio-relieve/cofre-tactil46.png.
- Próximo trabajo en 47. Cinco monedas en el mismo sitio se tapaban. Darles apoyo propio y una entrega en grupo que se pueda contar sin mostrar lo que se queda dentro.


### Versión 47. Repartir oro dentro del cofre
- Se detectó una superposición real al colocar cinco monedas en la misma losa. Ahora cada pieza tiene identidad y apoyo propios. La entrega ignora los huecos ocupados y se rechaza completa si no cabe. Al separar un grupo, la reserva y la vista de los invitados solo cambian al soltarlo. El historial admite también las entregas guardadas en el formato anterior.
- Arrastrar una sola moneda sigue funcionando. Tocar el montón de la caja abierta permite pasar el dedo por una hilera de hasta nueve. Se puede elegir con las teclas 1 a 9. Pruebas de ratón en Firefox y Edge, toque de 320 × 568, giro a 568 × 320, demora de red, losa ocupada, devolución y recogida parcial. Publicado en 43225 y comprobado el montaje en 43218.
- Servidor con 125 pruebas superadas y recorrido privateLoot con dos puestos. En docs/design/references se guardan las vistas del cofre, el reparto táctil y la Forja.

### Versión 48. Comparar objetos dentro del cofre
- Publicada en la sala local de pruebas y montada en la entrada normal. En Forja, subir la carta, pulsar ↑ o usar el botón secundario abre la lectura. Una pasada lateral conserva la misma búsqueda para comparar el tipo, la rareza, la defensa y el contenido actual del cofre. Bajarla o pulsar ↓ con la carta enfocada añade una unidad. La comprobación de las 158 entradas a 320 × 568 y 568 × 320 no detecta recortes en los textos.
- Pruebas de ratón en Firefox y Edge, cancelación táctil, giro de pantalla, guardado y lectura en dos puestos. Se probó El paso del Fresno con cinco navegadores a la vez. Tras colocar cinco monedas en F3, Bran veía el oro, Gala el oro y el cofre por la ventana, Teo solo el cofre y Ena solo su propia ficha en la niebla. La reconexión de Gala mantuvo su vista. Se conservan las secuencias en docs/design/references. Se añadió una prueba de cuatro puestos al servidor. 126 pruebas de servidor y ocho de acceso móvil superadas.

### Versión 49. Botín mixto en una losa
- Antes, E5 con cinco monedas, dos pociones y una linterna mostraba cuatro monedas y las pociones se atravesaban. La presentación local mantiene los apoyos del oro cuando caben y sitúa los otros objetos en los huecos. La mano privada, la visión de otro puesto y la vista de juego usan el mismo reparto con las piezas visibles de cada uno.
- Probado con ratón en Firefox y Edge y en órbita. Bran tomó la linterna y una poción por separado sin llevarse el resto del oro ni el segundo frasco. La prueba anterior del estuche privado y El paso del Fresno también pasaron. Publicada en 43225.

### Versión 50. Fondo común desde cualquier puesto
- Arcana deja el criterio a diseño. Cualquier jugador puede recoger oro que el máster ha puesto en el tablero desde el cofre o el libro y que su propia ficha puede ver. Los otros puestos no pueden retirar del fondo ni mover la reserva. Se filtran también los gestos de monedas ocultas. Si coinciden dos personas sobre una moneda, el saldo aumenta una sola vez.
- Se reposicionaron el fondo, el estuche, el farol y la cinta de medir en móvil. Prueba de dos invitados, reconexión de Gala, pellizco, toque cancelado y toque real. Pruebas de servidor con dos recogidas simultáneas. 129 aprobadas.

### Versión 51. Boca de Equipo
- Reproducida la franja oscura señalada por Arcana. El frente y la pared del cajón se dibujaban por encima de la ficha al darles prioridad sobre el decorado. Ahora el canto, la bandeja y las piezas terminan en la boca del cajón. En órbita manda la profundidad geométrica. Comparación de las dos posiciones con zoom en Edge y Firefox, órbita y cajón en ambos sentidos a 320 × 568, 568 × 320, 390 × 844 y 844 × 390. Publicada en la vista previa.
- Se añade comprobación de imagen del paño bajo los títulos en test_patio_relieve.cjs. Captura en output/playwright/patio-relieve/prueba-canto51.png.

### Versión 52. Sala de ensayo con cuatro puestos
- El paso del Fresno admite ?escena=grupo para preparar la prueba de Bran, Gala, Teo y Ena. Solo esta sala de prueba ofrece jugar como el puesto seleccionado desde el visor G. Las invitaciones solo se resuelven al pulsar y no se copian al HTML. La nueva pestaña usa un enlace de jugador y se abre sin ventana de origen. Se conserva la partida habitual e incluso al recargar las credenciales de máster siguen fuera de la pestaña invitada.
- Probado en Edge y Firefox con entrega de cinco monedas en F3, depósito por Gala y selección táctil en pantalla estrecha. En 320 píxeles los cuatro nombres y la inscripción de la pestaña se ven completos. Confirmada la separación al volver a entrar en la sala. Pruebas de servidor y acceso móvil. Vista previa y lanzador normal actualizados.

### Versión 53. Puesto del jugador
- Publicada la bandeja de Gala, Teo y Ena en las dos entradas locales. El retrato abre Mi alforja, el oro reacciona al depósito y Orbitar permite enfocar Ficha. Los dados dejan una impresión de la tirada en el hueco. En la vista habitual se mantienen alineados los botones accesibles. Se conserva el puesto original de Bran.
- Verificados en Firefox y Edge el lanzamiento desde Ficha y el retorno a la vista normal. Ocho ciclos de cancelación y lanzamiento con dos cambios de orientación en emulación táctil. Resueltos el arrastre nativo de la ilustración, el cambio de foco, la invalidación de las medidas entre pasadas de dibujo y la escala del medidor a 320 píxeles. Captura en docs/design/references/patio-velada-gala.png.
- Ampliado sharedPractice en scripts/test_patio_instrumentos.cjs. Comprueba el acceso de Gala, la cancelación, el d8 arrastrado, el d6 desde Ficha, el d4 desde el puesto, la entrada a la alforja y la recuperación del máster. Pasan sharedPractice y sharedGold por separado. La evaluación en un teléfono físico queda pendiente de Arcana.

### Versión 54. Elección de una pieza entre las monedas
- La prueba ampliada de Gala descubrió que el volumen de la poción alcanzaba el centro aparente de la linterna en órbita. Las piezas que comparten loseta se distinguen por el centro visible cuando se solapan sus zonas de contacto. Se conserva la profundidad frente a cualquier otro elemento de la mesa. Se comprobó el antes y el después con cuatro monedas, una poción y la linterna. El servidor y la alforja de Gala confirman que solo se movió la linterna.
- Se incorporaron la prueba con botín mixto y la reproducción del zoom sobre el tirador de Equipo. Incluye la comprobación de imagen durante el cierre, al reposar, al abrir y al volver a acercar. Las dos entradas locales sirven la misma corrección.

### Versión 55. Guardar sobre el retrato
- En los puestos adicionales llevar un hallazgo al retrato tiene el mismo destino que llevarlo a su peana. El rótulo de la clase cambia a Guardar y solo confirma la entrega después de aceptarla la sala. El arrastre usa la posición proyectada del puesto en órbita y la del borde en lectura. Al cancelar tras detenerse, se reactiva la vuelta del cuerpo a su loseta.
- Probado en Edge y Firefox con dos pestañas del paso del Fresno. En ensayo táctil a 320 píxeles, una cancelación seguida de entrega conserva la poción en la losa en el primer intento, la guarda en el segundo y mantiene el oro de la losa y del fondo. La misma interacción desde la vista orbital y con ratón llega al mismo inventario.
- Durante la comprobación de acceso móvil apareció un cierre WinError 10053 con un formulario de origen rechazado en Windows. Reproducido enviando primero las cabeceras y luego el cuerpo. Se descarta el contenido corto del formulario tras responder. Nueve pruebas de entrada local y 129 pruebas Python del Patio correctas. En las 15 pruebas a distintos intervalos se obtuvo el rechazo previsto sin consumir un intento.
- Comprobación final de la edición 55. Con el zoom bajo el tirador, tres aperturas y cierres con ratón en Firefox mantienen la misma posición y los títulos libres. Los estados de reposo y transición se documentan en docs/design/references/patio-velada-equipo.png. Se verificaron los cuatro recorridos de navegador de Velada en Edge, 46 archivos JavaScript, 129 pruebas del servidor, 9 del acceso móvil y la batería de React con 1749 correctas y una omitida. En el teléfono se ha probado la emulación táctil. Falta medir en el teléfono de Arcana.
- Vista de pruebas local en http://127.0.0.1:43225/velada/ con actualización en reposo y entrada normal en http://127.0.0.1:43218/velada/. La práctica con cuatro puestos se abre añadiendo ?escena=grupo a cualquiera de los dos enlaces. Los archivos de las salas y las credenciales se mantienen separados. No se ha abierto un acceso externo.

### Versión 56. El paso del Fresno a dos vistas

- Arcana quiere probar la visión y la gestión del cofre antes de continuar punto a punto con las fichas. El acceso local http://127.0.0.1:43218/velada/compartir arranca dos clientes de la misma sala de práctica. Cada participante conserva su cámara y recibe su propia información. La pluma sigue los cambios reales de la puerta, visión, cofre y alforja. Repetir prepara otra sala. La pantalla doble es privada para el anfitrión.
- En la comparación el máster dirige el escenario y Bran tiene el tablero de clase. El máster de la mesa habitual conserva la disposición anterior. En el ensayo de grupo, las bandejas de Gala, Teo y Ena siguen siendo provisionales. Siguiente punto acordado para revisar por etapas en docs/design/velada-plan.md, sección Prioridades de Arcana. Comenzar por una ficha adicional completa y comprobar la propiedad de cada pieza antes de extenderla. Los seis pendientes y la propuesta de medir una versión del cofre en Blender quedan registrados allí.
- Se comprobó el paso de D5 a F4, la pérdida de visión del duende, la ventana, la reserva exclusiva del máster y la entrega F2 → E5 → alforja de Bran. Misma identidad de objeto en mesa e inventario. Ver docs/design/references/patio-velada-practica.mp4 y patio-velada-entrega.png. Guía de uso en docs/design/velada-plan.md.
- Pruebas de navegador con scripts/test_velada_compartir.cjs en Edge, Firefox y tacto simulado en Chromium a 390 × 844. También pasó scripts/test_patio_relieve.cjs fuera de la práctica. Aprobadas las 129 pruebas del servidor y 9 de acceso móvil. Tras agotar el tiempo en paralelo, npm test -- --watchAll=false --runInBand --testTimeout=30000 completó las 243 suites con 1749 pruebas correctas y una omitida. Todavía falta una partida con varios dispositivos físicos.

### Versión 57. Un cofre de Blender en Tallas

- Revisión de Arcana del 13 de diciembre de 2026. Se adelanta la prueba de Blender a la ampliación de las fichas. Se trabajó sobre un solo cofre B1 por pasadas, sin extender el cambio al resto de la mesa. Usar el nombre «cofre». El modelo jugable anterior se conserva para comparar. El acabado de esta prueba está pendiente de valoración.
- Para continuar tras apagar el equipo, abrir scripts/blender/abrir_tallas.pyw. Servidor de ensayo en http://127.0.0.1:43231/velada/?escena=paso&talla=cofre&modelo=blender con su propio archivo de salas en output/velada-blender. El puerto habitual y las salas compartidas no necesitan reinicio. Alternar modelo en la misma postura, abrir el cofre y cerrar Tallas para probar F2. La apertura en Tallas es independiente del estado de la partida. Se ha ensayado el cursor marfil de la guía en los botones del comparador.
- Blender portátil 4.5.17 LTS en %LOCALAPPDATA%\NOMA\Herramientas. Modelo paramétrico, cámaras, exportación y comandos en scripts/blender/README.md. Volumen, taracea, biseles, hueco de la llave, veta sobre la bóveda y oclusión de contacto revisados. Vídeo de 199 fotogramas, imágenes de estudio, capturas reales de la web y fuente editable empaquetada en docs/design/references/cofre-b1/. Los resultados provisionales siguen en output/velada-blender/paso1, paso2 y paso3.
- Se comprobó el .blend volviéndolo a abrir, las seis cámaras, la textura empacada y la animación. Dos nuevas exportaciones dieron el mismo SHA-256 del binario E7538A77C3D0C8E65AE04F3D72E618D85E67021AD357235464B7A7ECF2C44273. El visor usa 21.244 triángulos y un atlas WebP. La descarga comprimida local mide 470.994 bytes y sólo se solicita al optar por Blender. Las pruebas de scripts/test_velada_blender.cjs pasaron en Edge, Firefox y tacto simulado 390 × 844. También pasó scripts/test_patio_relieve.cjs. La cadencia observada en Edge está en scripts/blender/README.md. Falta medir el móvil físico.
- Antes de extender a árboles, peanas, losas y tablero, revisar con Arcana las diferencias entre el estudio, Tallas y la pieza a escala de juego. Conviene contrastar la ornamentación de la tapa con B1 y probar un encargo puntual. Mantener el avance por iteraciones con muestras visibles.
- Para retomar inventario, leer docs/design/velada-manipulacion.md y docs/design/velada-plan.md. Conservar la pluma y la guía. Explorar una penumbra más continua con permisos intactos. Probar Forja independiente → cofre → losa → peana → cajón de clase, sin exigir Material. Tres huecos visibles y miniatura por familia son hipótesis. El máster mantiene el secreto del contenido. Revisar más adelante libro y controles del máster. Siguen anotados los seis frentes, las referencias de juegos y las dudas de permisos. No se han cambiado reglas de combate ni conectado la base de datos de la Forja.

### Versión 58. Prueba de pátina y estudio de proporciones del B1

- Arcana reconoce en Sunderfolk la referencia conceptual más cercana. Su revisión de los dos cofres queda recogida en DESIGN.md. Ninguno está aprobado. Prioriza la madera y el grabado del modelo anterior, el detalle de asas y cierre de Blender, proporciones verosímiles y un acabado envejecido comparable al de los dados.
- Para reproducir la comparación de acabados, iniciar el taller y abrir http://127.0.0.1:43231/velada/?escena=paso&talla=cofre&modelo=blender&acabado=patina. Ambos usan la primera malla de Blender. La pátina sólo se activa en este enlace. Probada la alternancia en Edge, Firefox y tacto simulado, con vuelta al cofre de F2 y prueba de la ruta habitual.
- Se han contrastado B1, Open_B1 y Open_Lid_B1, y las medidas exteriores de dos piezas documentadas en CER.es. El estudio de volumen se ha trazado desde cero en scripts/blender/estudio_forma.py. Es una propuesta cerrada en arcilla con un nuevo frente y perfil, independiente de la comparación interactiva. Vistas y decisiones pendientes en scripts/blender/README.md. Antes de pasar a otras familias, contrastar el grabado del B1 y el anclaje real del cierre y mantener el interior vacío de madera.

### Cofre B1. Segundo estudio en Blender

- El 13 de diciembre Arcana eligió «B tal cual, más oscuro y mate» y dio el visto bueno tras probarlo en la mesa. Es el cofre habitual de Velada. Mantener `--tinte .51` y la denominación **Cofre**. Este visto bueno corresponde a un único modelo.
- Rehecho en `scripts/blender/b1` a partir de las tres vistas de B1 de Arcana. Cuerpo de 570 × 305 × 320 mm sin herrajes, tapa hueca, aldaba separada y cierre calado. Resuelto el cruce entre bisagras de la primera maqueta. La prueba final no detectó intersecciones entre los tres conjuntos en 121 posiciones tanto en la geometría de trabajo como en la malla de juego. F12 encuadra la pieza a lo largo de los 61 fotogramas de la apertura. El estudio y la secuencia de 300 fotogramas están en `docs/design/references/cofre-b1/tallado`.
- Abrir `services/patio-de-ceniza/abrir_velada.pyw` y [Tallas](http://127.0.0.1:43218/velada/?escena=paso&talla=cofre). Tirar del cierre, girar y ampliar. Esc devuelve al mapa de práctica, con el cofre en F2. La tapa admite la pulsación aunque esté levantada. En la misma loseta que una peana, el cofre busca una esquina despejada. La [práctica compartida](http://127.0.0.1:43218/velada/compartir) deja la apertura y la reserva en manos del máster.
- [Comparador cenital](scripts/blender/comparar.html) con la referencia local en el equipo de Arcana, las dos tallas y el modelo previo a Blender. [Guía de pruebas y fuentes](scripts/blender/README.md). `scripts/blender/abrir_cofre.pyw` conserva la comparación 3D separada en el puerto 43232. `scripts/blender/abrir_estudio.pyw` abre el archivo de trabajo con ambas texturas empaquetadas.
- La primera aparición solicita la malla una vez. Se comprobó en Edge, Firefox y tacto simulado con una sala vacía y dos puestos con distinta visión. Tras una descarga truncada o una conexión interrumpida se mantiene la pieza anterior. Al reintentar en Tallas se conserva la posición de la tapa. Si la descarga termina a mitad de una apertura, el modelo espera a que acabe el gesto. Verificado el ángulo durante el recorrido en F2 y en el expositor. La versión autónoma incluye el mismo binario.
- En una escena con solo cofres, se evitó subir y descartar la textura general de madera en cada dibujo. Con ocho B1 la mediana de 120 intervalos en Edge de escritorio bajó de 27,4 a 4,2 ms en el ensayo de redibujado. Comparadas las ocho piezas antes y después, la variación máxima en las losetas fue 1 de 255. Repetir con `scripts/test_velada_materiales.cjs` en la instancia de ensayo. En las 18 combinaciones de perfil, modelo y cantidad se registraron cero subidas de textura durante la medición tras el calentamiento. Pasaron los recorridos de Tallas, sala compartida, instrumentos, relieve y órbita, los diez controles del servidor móvil y las 243 suites de la aplicación (1749 pruebas correctas y una omitida).
- Queda la medición en un teléfono físico. Antes de extender el acabado a otros objetos, elegir su referencia y validar la silueta. Ver [el plan de Velada](docs/design/velada-plan.md) y [el inventario se juega en la ficha](docs/design/velada-manipulacion.md) para retomar los demás puntos.

### 20 de diciembre de 2026 · Ensayo de Bran al nivel 1

- Arcana quiere probar más antes de decidir. Para el Bárbaro busca fuerza e iniciativa ofensiva desde el primer turno. Arrollar y las dos alternativas a la Furia están en estudio. Conservar la Presión y la opción de varios ataques. El documento maestro, el Canvas y los datos de las partidas quedan al margen.
- En `docs/rules/laboratorio/bran` se comparan las decisiones de una sola escena y la posición para Barrido. Hay un recorrido para móvil y hojas para jugar con dados, generados con `imprenta/bran_movil.py` e `imprenta/bran.py`. Siguiente comprobación en una mesa local independiente con la misma mano, posiciones alternativas y tiradas repetibles.
- La primera mesa autónoma se genera con `node docs/rules/laboratorio/bran/empaquetar.cjs`. En Chromium se arrastraron Bran, el mandoble y los cuatro dados del Barrido, con 9 y 5 de Presión. En una pantalla táctil emulada de 390 × 844 se completó el hachazo con el 4 y un rojo, con una vida tras la última flecha. La revisión visual mostró un salto de fila en el cuarto dado de escritorio y el panel demasiado alto en móvil. Queda mejorar la recogida directa de los dados colocados y validar los demás recorridos.
- Ya se pueden recuperar y redistribuir los dados en el mapa. Se ha reducido el alto de la ficha en vertical, unificado el dibujo de los dados y separado las peanas en Duelo. `Colocar` permite recomponer la galería. En 60 posiciones distintas, Arrollar habilita 7 Barridos antes imposibles y añade un ángulo en otras 11. Estos recuentos se limitan a esta disposición y se comprueban con `node --test docs/rules/laboratorio/bran/validar.cjs`. También se cubren 500 series de tiradas y los finales con Furia. La hoja 4 y las páginas 19 a 23 del libro de móvil incluyen las otras posiciones.
- Se pueden jugar cinco escenas en [Bran en la cantera](docs/rules/laboratorio/publicados/Velada-Bran.html) sin conexión. El sorteo de La brecha recorre 58 formaciones con algún Barrido posible. La verja, con hacha y sin Furia, compara usar el último dado para rematar o defenderse. En las 64 parejas de resultados del d8, las rutas estudiadas abren 35 veces sin empujar y 61 empujando. Si hay que derribar a ambos enemigos, las dos llegan a 35. El detalle y las condiciones están en [las notas](docs/rules/laboratorio/bran/README.md).
- Verificados los dos PDF de Bran (28 páginas de móvil, 130 saltos y cinco hojas A4) y la mesa local. Pasaron 5 comprobaciones en Python y 10 en Node. El recorrido de `comprobar_mesa.cjs` pasó en Chromium y Firefox con ratón, y en Chromium con tacto emulado. En 320 × 568, 568 × 320, 375 × 667 y 640 × 360 se arrastraron el dado y el hacha sin mover la página. Las 243 suites de la aplicación pasaron en serie (1749 pruebas y una omitida).
- Pendiente de juego humano. Dejar que Arcana repita con libertad antes de dar nada por elegido. Observar si le apetece abrirse paso cuando también puede ganar rodeando o atacando. Probar La carga para valorar qué concede la clase fuera del combate. Volver a la Furia por separado. Sin validación en teléfono físico.

## 20 de diciembre · Furia contra rivales autónomos en Velada

- Se ha conectado la ficha física del Bárbaro a una sala de práctica independiente con dos encuentros. El servidor declara la intención, decide el movimiento y gestiona los dados de Furia. La mesa WebGL de Velada lanza con Cannon. Primer recorrido de motor con dos golpes, tres dados rojos en la reserva y turno de Bran. Pendiente comprobar el recorrido completo en los navegadores y el encuadre estrecho.
- El estudio local se abre con [abrir_furia.pyw](scripts/blender/abrir_furia.pyw). [Reglas y gestos](docs/rules/laboratorio/bran/furia.md#prueba-en-la-mesa-3d). Siguen como hipótesis de esta práctica la ausencia de ganancia al sacar un máximo, el crecimiento de cada dado lleno y la generación por Vida sin el tope de dos por ronda. El maestro y las partidas normales conservan su propio flujo.
- Se han comprobado en Edge el arrastre al arquero, la defensa, el cambio de arma, el reparto del Barrido sobre los dos goblins, los máximos encadenados, las fusiones, la victoria y la derrota contra el ogro. Se probaron también la recarga con la defensa abierta, la repetición y el cambio de encuentro. Se han corregido la pose tardía del dado usado en defensa y la Furia asignada al segundo blanco del Barrido. El listón muestra ambas sumas sin tapar las caras. En Firefox se jugó la primera ronda contra los goblins. Vista táctil simulada de 390 × 844 y revisión en horizontal de 844 × 390. Falta validación en un móvil físico.
- Verificación con las 161 pruebas de Python del Patio, incluidas 10 de esta práctica, y las 243 suites de la aplicación con 1749 pruebas correctas y una omitida. Los recorridos de gestos están en [test_velada_furia.cjs](scripts/test_velada_furia.cjs). Las capturas y el archivo de las pruebas automáticas quedan en `output/playwright/furia-ia`. Pendiente la valoración de Arcana sobre el incentivo para guardar o gastar Furia.

## 20 de diciembre · Leer el combate de Bran sobre la mesa

- En la práctica de Furia, el atacante presenta su dado y Bran puede prestarle el d4 rojo. El grupo de ataque viaja hasta la peana. Los dados con que Bran se cubre descansan al otro lado y pueden volver a Acción antes del impacto. Tocar el ataque acepta el resultado. Una pérdida real deja la cifra sobre quien la sufrió. Solo caen corazones físicos de Bran. El d4 pendiente y los grados posibles se muestran al fusionar.
- Se puede dejar la Furia sobre el mapa y recogerla. La poción y su d4 van juntos a Descarte con opción de rectificar durante el turno. Las peanas en duelo comparten casilla sin cambiar su huella de reglas. Ronda conserva el cálculo de los golpes con sus dueños. Mantener el ataque combinado del §4.3 y distinguirlo de los lanzamientos independientes.
- La victoria observada terminó en cinco rondas con 5/8 de Vida. Se comprobó contra el registro que el ogro empleó una sola defensa en el remate de 37 menos 4. La prioridad es distinguir de dónde sale cada dado antes de ajustar el equilibrio de salas consecutivas. No cambiar el maestro por una única victoria.
- Probadas emboscada y defensa con ratón y vista estrecha de Edge y Firefox, Barrido, Descarte y la recuperación del frasco. Continúa la revisión de la réplica cuando se cubre de más y de las huellas en movimiento.
- Se completó la revisión de la réplica con el arquero. Con 10 de Defensa frente a 9, el dado que conserva 1 puede volver a Acción o llevar a Bran una casilla. Las huellas marcan los destinos y el borde muestra los pasos. Gasto y rectificación de la poción se conservan al recargar la misma sala.
- El d4 de Exponerse espera en el cuenco rojo entre Pérdida y Furia. La reserva de tres dados se mantiene aparte. Con la reserva llena, el d4 que sobra llega a ese cuenco al recibir el golpe y se puede fusionar después de recoger la Vida. Los dados que pueden subir indican d8 o d12. El aterrizaje y el agarre de los rojos usan la altura de su losa y de su cara inferior. El grabado del tutorial clásico también se apoya en la piedra.
- La edición de los dados sigue siendo reversible. Una losa admite varios dados sueltos, separados para poder recogerlos. Se comprobó el agarre después de recargar la sala, girarla a vertical, llevar tres dados al ogro y retirarlos en horizontal. Al cancelar con Esc o al interrumpir el gesto táctil vuelve el dado rojo a su último apoyo. Revisada la cámara a 8° y comprobadas las seis bases en un golpe de tres Acciones y tres dados de Furia.
- Al apoyar la Furia en una losa, la madera indica «Furia libre». Si se asigna al ogro antes de colocar la Acción, indica «Tu Furia → Ogro» y el dado que corresponde. El resultado identifica a quien ataca y a quien recibe el golpe. La pista se retira al preparar el siguiente ataque.
- Queda registrado el cálculo de las decisiones en docs/rules/laboratorio/bran/remate_ogro.py. Para el ogro, la jugada final da un 87,29 % antes de tirar y añadir el 1 la habría llevado al 90,98 %. Esa estimación vale para el remate de esa sala, sin extrapolar a diez encuentros. El siguiente dato útil de partida es si se distingue el d4 prestado del que se puede fusionar sin recurrir a la guía.

## 21 de diciembre de 2026 · Velada · Lectura de la tirada y tamaño de las peanas

- Arcana quiere distinguir al atacante y saber qué dado tocar para aceptar un ataque. Rechaza que las peanas cambien de tamaño al entrar en duelo. La ficha de Bran y los rivales normales ocupan ½. El diámetro visible es un 55 % de loseta y el agarre táctil conserva un mínimo de 42 px.
- Un pendón de tela roja lleva el nombre y el arma de quien ataca. La flecha llega al defensor. La pluma se posa junto a los dados, con «Tirar» antes de lanzarlos, «Aceptar» después y «Sin réplica» para renunciar al excedente. El dado y el texto admiten el mismo toque. Al señalar uno de los dados cambia el cursor y se iluminan sus compañeros. El máster o el puesto defensor también pueden aceptar el golpe en mesa compartida. Se mantienen los gestos de la guía anterior.
- Antes de soltar a Bran sobre otro rival de ½, se apartan a dos esquinas opuestas. Escape o cancelar con el dedo restaura el sitio de ambos sin pagar movimiento. En el impacto se usan el radio real del bisel y el perfil de las garras de bronce. Si el otro cae, la embestida vuelve al centro de la losa.
- El ogro y el trol salen del Bestiario con 1×1, el cíclope con 2×2. Desde 1×1 hasta 4×4 el Duelo del §6.1 se calcula en el perímetro, incluidas las diagonales practicables. Una puerta cerrada corta el contacto. La base admite varios duelos simultáneos. El mandoble conserva las dos manos y el coste de dos Acciones, pierde Crítico y Barrido. La Furia repite sus propios máximos. La estimación del remate de esa sala cambia del 87,29 % al 86,99 % al aplicar el Duelo al arma. El §6.3 sobre ataques de oportunidad y destrabarse sigue pendiente. Documento maestro intacto.
- Las pruebas viven en scripts/test_velada_furia.cjs, scripts/test_velada_estudio.cjs, scripts/test_velada_impacto.cjs y original/pruebas/cantera_test.py. Usar VELADA_URL de pruebas y VELADA_SOFTWARE=1 para la serie de Furia. La sala de Arcana se sirve en 43241. El lanzador es scripts/blender/abrir_furia.pyw. F5 conserva la partida si la pestaña incluye la clave de la sala.
- Windows se reinició de forma inesperada durante la verificación. La causa quedó sin determinar. Se reinició el servidor, se comprobó la integridad de la base de estudio en lectura y se probaron las conversiones de escala en memoria. Las pruebas siguientes emplean render por software y una base de datos independiente.
- Cierre por petición de Arcana. Orbitar permite tirar, aceptar y recoger la Vida perdida sin salir de la vista. Al girar se oculta la pluma y reaparece al dibujar la perspectiva nueva, incluso con WebGL por software. Ver output/playwright/furia-ia/orbita-arma-orbitaTactil.png. Pasaron los recorridos de victoria y derrota, los dos tamaños de duelo en ratón y tacto, el ataque en mesa compartida como invitado y las 8 pruebas de impacto. Pasaron 170 pruebas Python y se comprobaron por separado dos casos adicionales de perímetro y restauración. Sin commit. Queda para la siguiente sesión volver a ejecutar la batería completa y revisar con Arcana las sensaciones del combate antes de cambiar más reglas.

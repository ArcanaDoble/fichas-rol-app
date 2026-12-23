# Patio de Ceniza en NOMA

## Velada · mesa en tres dimensiones

En el [estudio de Bran](../../scripts/blender/README.md#estudio-de-velada), `inicio=ataque` deja preparado el turno del bárbaro, `inicio=cura` empieza con 4 de 8 de Vida y `guia=equipo` abre la prueba de Atletismo y curación. El apartado `estudio` de `relieve/texturas.json` enumera las mallas y pigmentos públicos de la lupa y de la mesa. Lo comparten los servidores local y móvil y la versión incrustada. Cuando la malla tarda en llegar, el encaje conserva la talla anterior.

El cofre de [Tallas y F2](http://127.0.0.1:43218/velada/?escena=paso&talla=cofre) y de la [práctica con el máster y Bran](http://127.0.0.1:43218/velada/compartir) usa la talla B1 oscura y mate. La tapa del expositor es local. La de la mesa sigue los permisos y la visibilidad de la sala. [Instrucciones y modelo](../../scripts/blender/README.md) · [Lanzar el taller de comparación](../../scripts/blender/abrir_cofre.pyw). El taller guarda sus ensayos por separado.

[Práctica a dos vistas](http://127.0.0.1:43218/velada/compartir) · [Recorrido](../../docs/design/velada-plan.md#práctica-a-dos-vistas). El anfitrión crea un paso del Fresno de dos puestos. Se inicia el cliente dirigido y el cliente de jugador con sus credenciales respectivas. La guía usa los cambios que cada cliente recibe del servidor. La vista doble es local y contiene la perspectiva privada del máster. Para separar el puesto del jugador se abre su invitación con `noopener,noreferrer`.

En una instancia de ensayo con `VELADA_ARCHIVE` independiente, ejecuta `node scripts/test_velada_compartir.cjs` con `VELADA_URL` y `PLAYWRIGHT_MODULE` igual que en los otros recorridos. Admite `--firefox`, `--movil` (tacto en Chromium) o `--video` para grabar el recorrido. Comprueba qué llega a cada cliente, la identidad de la poción al guardarla en la alforja, la apertura independiente del jugador y la repetición desde cero.

Desde la raíz, `npm run velada` levanta [la mesa local](http://127.0.0.1:43218/velada/) con un archivo distinto del Patio habitual. Para una prueba automatizada se pueden definir `VELADA_PORT` y `VELADA_ARCHIVE`. Las invitaciones usan el mismo fragmento de acceso que las páginas originales. La ruta `/velada/Jugador.html` recibe a los jugadores. [Plan y recorrido de juego](../../docs/design/velada-plan.md).

El puesto de lectura y **Orbitar** comparten la escena WebGL 2. El HTML autónomo de la mesa dirigida mantiene la simulación, los puestos y la autorización de gestos. `relieve/pagina.cjs` comprueba cada punto de montaje al integrar el dibujo de Velada. Revisa esos puntos al actualizar el HTML. La ruta `/velada/?vista=clasica` permite comparar el puesto con el dibujo en lienzo. Si falla la creación de la escena, esa representación queda disponible automáticamente.

Para una prueba de máster en el móvil, `npm run velada:movil` muestra en el PC un PIN de un solo uso durante 15 minutos. El ensayo usa una sala temporal en la red local. Para probar varios puestos desde equipos de confianza, usa `npm run velada -- --lan` y entra por la IP del equipo que sirve la partida antes de copiar las invitaciones.

El servidor entrega la página comprimida a los clientes compatibles. Sólo las ilustraciones y materiales públicos que enumera `relieve/texturas.json` se sirven como recursos independientes con caché. Los mapas y las texturas que carga el máster se piden con la credencial del puesto y la proyección de su sala. Para comprobar el acceso móvil, ejecuta `python -B -m unittest discover -s services/patio-de-ceniza -p "test_velada_movil.py"`. El acceso móvil comprueba también los envíos en los que las cabeceras llegan antes que el contenido. Un formulario rechazado devuelve su respuesta sin consumir el PIN.

En **Escena**, `paisaje.js` monta el catálogo, `colocacion.js` toma el volumen visible del objeto y `torno.js` dibuja el mecanismo en el hueco de las muestras. El ajuste provisional modifica una copia de la escena local. Al soltar, `scene-piece` valida el original y cambia una única lista de piezas. Si otra mano ha cambiado la pieza, la operación se rechaza. Los hilos de **Plano** usan `line` para resolver las uniones y conservar el estado de cada puerta. El último cambio de construcción se deshace por completo. Las decisiones de luz, visión, paso y permisos se validan en el servidor.

El tirador de `plegar.js` recoge el estuche sin salir de la capa. Conserva los botones originales, la selección y la última operación reversible. La cámara de trabajo deja fuera el mobiliario y sus zonas táctiles al plegar. La órbita permite seguir viendo la mesa completa. El encaje de una pieza junto a los muros se calcula en la geometría que conoce el puesto.

El catálogo permanece abierto al seleccionar. Las juntas indican la orientación, sin un panel intermedio. **Ajustar** da acceso a los rodillos de los objetos regulables. La altura del canto se reserva explícitamente para que la altura mínima de un botón no obligue a convertir la escena en un pliego plano.

En la mesa, el máster acciona la tapa del cofre con un toque. `scene-piece` valida el original y un booleano `open`, sin admitir un cambio de posición en el mismo gesto. Los invitados solo reciben la pose si ven la pieza. La mesa y **Tallas** comparten la caja, la tapa y la aldaba de la talla B1. El expositor sigue operando en local.

La malla B1 se pide al mostrar el cofre. Si falla la descarga, se puede seguir jugando con la pieza anterior. Al entrar de nuevo en Tallas se reintenta la carga, manteniendo el estado de la tapa en la mesa. Si la nueva pieza llega en pleno gesto, espera a que la tapa esté en reposo. Se puede forzar el modelo de respaldo con `?modelo=anterior` o alternarlos en el visor con `?modelo=tallado`. En la versión autónoma la malla va integrada en el HTML.

Con el servidor levantado se pueden ejecutar cuatro recorridos con Playwright desde la raíz. Apunta `VELADA_URL` al origen de una instancia de ensayo para mantener estas salas separadas de las partidas. Los recorridos usan Chromium con WebGL por software o Edge con GPU en Windows si se indica `VELADA_GPU=1`.

- `node scripts/test_velada_materiales.cjs` usa el taller local del puerto 43232 o la instancia elegida mediante `VELADA_URL`. Comprueba con uno, cuatro y ocho cofres que, tras el calentamiento, la cámara deja de enviar a la GPU texturas que nadie usa. Incluye los perfiles **Detalle**, **Fluido** y **Ahorro**. [Mediciones y entorno](../../scripts/blender/README.md#coste-de-varios-cofres-en-la-mesa).
- `node scripts/test_patio_relieve.cjs` prueba Equipo, las tres familias de Tallas (dados, peanas y el cofre con tapa articulada), el visor, el estuche, una tirada compartida, la invitación, el acceso táctil y la recarga. Verifica que la inspección no altera la revisión de la sala. También comprueba los píxeles de la cabecera de la ficha con Equipo abierto y cerrado.
- `node scripts/test_patio_terrenos.cjs` recorre las capas de zonas, el apoyo de las peanas, el relieve de mapas propios, la consulta del máster desde dos puestos, la animación de niebla, la ocultación de texturas y la recuperación del contexto WebGL.
- `node scripts/test_patio_instrumentos.cjs` registra las mallas del d6 y el rótulo de Defensa alrededor de cada suelta. Introduce 610 ms de espera y un rechazo de la sala. También prueba la luz local, el cordel privado, el lacre, la niebla, los focos compartidos, los huecos en muros, el trazo libre sobre el plano y la apertura de puertas desde otro puesto. Las sondas sólo se montan en la página de Playwright. Incluye la recogida de piezas, el ajuste libre, la regulación continua con una sola confirmación, la cancelación de un arrastre sobre el cajón y la retirada del hilo con Supr. Incluye la apertura del cofre en pantalla táctil pequeña, el cambio de visibilidad en el otro puesto y la separación entre seleccionar y abrir. También compara dos puestos desde el estuche privado hasta que el jugador entrega la pieza a su peana.

El contenido del cofre se guarda en la escena. El servidor omite `stock` en la identidad de cada pieza y proyecta `scene.reserves` solo al máster. La operación `chest` vincula cada gesto a la escena, posición y estado del cofre. Solo `take` crea una moneda o un objeto de la Forja sobre el tablero. `put` permite al máster devolver una pieza suelta a la caja abierta. El historial valida que esa pieza conserve su identidad y estado al deshacer.

En `take`, únicamente el oro admite `amount` de 1 a 9. Por defecto se coloca una moneda en el punto indicado. Si ya hay metal en ese punto, la entrega se distribuye sobre los huecos libres de la misma losa. La mano privada anticipa el resultado en `relieve/reparto.js`. El servidor lo calcula de nuevo en `cofres_mesa.py` y confirma el grupo como una sola operación. Si falta espacio se conserva toda la reserva. Si alguien recoge o mueve una moneda, deshacer la entrega completa deja de ser válido.

El buscador **Botín → Forja** filtra el catálogo local del máster. La búsqueda y la comparación de piezas se realizan en el navegador. Subir una carta o pulsar ↑ abre su lectura. Solo la confirmación de una entrega o un cambio de existencias envía una operación de botín. Cuando se deja una pieza, el servidor valida la losa y la superficie que ocupa cada peana. **Visión** reconstruye los objetos y las monedas desde la proyección del puesto consultado. Lee sólo las posiciones autorizadas y no les asigna contactos ni cuerpos físicos.

En el mapa, clic secundario, pulsación larga y Mayús + Intro abren el compartimento privado sin cambiar la tapa de la escena. `alijo.js` coloca el forro y los controles en la talla de la caja. `fichero.js` comparte los filtros entre teclado, rueda y tacto. El desplazamiento lateral cambia la selección local. La carta cruza el borde inferior para confirmar el depósito al soltar. El control de cantidad se aplica al soltarlo. Un gesto cancelado deja la reserva intacta. Las entradas sin ilustración usan la lámina local `relieve/sellos.webp`.

[El paso del Fresno](http://127.0.0.1:43218/velada/?escena=paso) inicia un ejercicio local de dos puestos. Se solicita únicamente al crear una sala de máster sin credenciales en el enlace. El servidor aplica las operaciones del encuentro, descarta el historial del montaje y publica una primera revisión. El fragmento conserva la práctica al recargar. El acceso original de la pestaña queda intacto.

[El paso del Fresno en grupo](http://127.0.0.1:43218/velada/?escena=grupo) crea cuatro invitaciones independientes con `grupo-del-fresno`. La respuesta al máster identifica esta práctica mediante `practiceSeats`. Solo en ella el visor **G** ofrece abrir el puesto seleccionado en una pestaña independiente. Al abrir se usa la invitación actual con `noopener,noreferrer`. La pulsación del ojo por sí sola mantiene el modo de observación.

Los puestos adicionales usan `relieve/asiento.js` para componer la bandeja del personaje. En juego los contactos de teclado y tacto siguen los huecos de los dados. En órbita el rayo apunta a las mismas piezas y **Ficha** encuadra el conjunto. Una actualización de la sala conserva el agarre si el dado no ha cambiado. El retrato abre **Mi alforja** y la moneda reacciona al confirmar el ingreso en el fondo común. La ficha de Bran conserva su cajón de Equipo y su paño de defensa.

Para recoger una pieza basta con arrastrarla al retrato del puesto. La acción usa `util.mover` y la identidad de la propia ficha. Solo se confirma al recibir la respuesta del servidor. Cancelar el gesto reactiva el retorno de la pieza a su posición de origen incluso si llevaba un rato quieta. En una loseta con varios objetos, la mano distingue los centros proyectados cuando los volúmenes de contacto se solapan.

El servidor distingue el oro entregado desde el cofre o el libro con `shared`. En los puestos adicionales, el oro suelto y los gestos se proyectan según la visión de la propia ficha. Para ingresar una moneda, `loot/pocket` comprueba el identificador, la visibilidad y la revisión dentro de la transacción. El fondo es común. El resto del botín visible se ordena en huecos libres de la misma losa para elegir una pieza concreta en vista normal o en órbita.

La prueba de instrumentos también comprueba la pinza sobre una puerta elevada, la búsqueda por teclado, la recogida de un objeto mientras el máster consulta el puesto y el retorno a la sala original tras visitar el escenario de prácticas. En la alforja de Gala se comprueba la selección de una linterna y una poción entre monedas en una sola loseta. Además se cancela la entrega sobre el retrato y se repite con éxito en pantalla de 320 píxeles.
- `node scripts/test_patio_orbita.cjs` compara píxeles del retrato en reposo y muestrea la ilustración de tres tarjetas durante su extracción. Prueba los giros, la elevación de la piedra, el carril del enemigo, los cajones, el d20, las reglas de Cartografía, un bosque de 26 × 26 en dos puestos, dos anchuras táctiles y la vista clásica. Desde el libro se comprueban las cintas, la colocación de una criatura a 117° y la separación del puesto del invitado.

Cada recorrido abre salas nuevas y escribe capturas en `output/playwright/patio-relieve`. Usa un archivo de pruebas con `VELADA_ARCHIVE` al iniciar el servicio. Indica el origen en `VELADA_URL` y, si hace falta, la instalación de Playwright en `PLAYWRIGHT_MODULE`. Por defecto las pruebas usan Chromium con SwiftShader. En Windows, `VELADA_GPU=1` selecciona Edge con Direct3D 11. Las reglas y la privacidad se comprueban con `python -B -m unittest discover -s services/patio-de-ceniza/original/pruebas -p "*_test.py"`. Los recorridos `scripts/test_velada.cjs` y `scripts/test_velada_grupo.cjs` corresponden al ensayo archivado en `/velada/ensayo/`.

## Mesa original

`original/` contiene la versión de «Prototipa fichas 3D y ataques», incluidas las páginas listas para jugar, el código, el arte, el cuaderno y las pruebas. El servidor de desarrollo de NOMA entrega los HTML originales y usa el servidor de dirección de Python para las salas.

| Entrada local | Prototipo |
| --- | --- |
| `/canvas-3d?direccion` | `Mesa dirigida.html`, libro del máster y expedición compartida |
| `/Jugador.html#…` | Puesto de una expedición, abierto con la invitación de **Partida → Puestos** |
| `/canvas-3d` | `Mesa.html`, mesa individual de Bran |
| `/canvas-3d/Jugar.html?botin=mesa` | «Botín de un golpe» con Yerma |
| `/canvas-3d/Taller.html` y `/canvas-3d/Muestrario.html` | Pruebas de encajes y monturas del mandoble |

Para ensayar una dirección de arte con Juice‑1, el [encargo del Patio](../../docs/design/proposals/patio-juice-1.txt) incluye cuatro fragmentos del renderizador. Acompáñalo, en este orden, con la [mesa del máster](../../docs/design/references/patio-ficha-manual.webp), la [peana de Bran](../../docs/design/references/patio-peanas-turno-seleccion.webp) y el [mandoble con sus dos d8](original/arte/muestras-mandoble/pano-con.webp). El HTML que devuelva sirve para probar el gesto y comparar la propuesta con la mesa local.

Desde esta carpeta, `python probar_juice.py ensayo.json` reúne el encargo y las imágenes en un archivo local. Para ejecutar una generación con saldo disponible, configura `JUICE_API_KEY` en el entorno y ejecuta `python probar_juice.py --enviar ensayo.html`. La prueba de diseño es independiente del juego. [Generaciones y créditos de Juice](https://tryjuice.ai/platform/docs/generations)

La [maqueta generada por Juice‑1](../../docs/design/proposals/patio-juice-1.html) se puede abrir directamente en el navegador. Arrastra la peana de Bran a una casilla libre o mueve el puntero sobre el mandoble para probar el relieve. El archivo incluye las seis ilustraciones de la generación.

El [segundo ensayo de Juice‑1, con dirección artística libre](../../docs/design/proposals/patio-juice-direccion-libre.html), presenta un duelo entre Bran y el Duende de la Brecha. Puedes arrastrar y soltar los dados o pulsar «Lanzar dados». Al asentarse, la suma determina la reacción del duende. «Otro golpe» prepara el siguiente lance.

Arranca NOMA con `npm start`. El primer acceso a la mesa inicia el servidor original. Hace falta Python 3 con Pillow, que se puede instalar desde la raíz del proyecto con `python -m pip install -r services/patio-de-ceniza/requirements.txt`.

En Windows, las salas se guardan en `%LOCALAPPDATA%\NOMA\Patio de Ceniza\salas.sqlite3`, la ruta del prototipo original. Las invitaciones emitidas desde NOMA usan el mismo puerto que la web y el servidor del Patio también escucha en su puerto nativo 4182. `NOMA_PATIO_ARCHIVE` permite indicar una base SQLite de ensayo y `NOMA_PATIO_PYTHON` permite elegir otro intérprete. Las expediciones alojadas con el servicio anterior siguen disponibles por sus enlaces de sala. [Documentación original](original/README.md)

### Zonas de ensayo en la mesa dirigida

El boton **Zonas** permite marcar, nombrar y editar casillas sin mapa de fondo. Agua, muro, peligro y escalera son marcas, no reglas nuevas de movimiento. Las cuatro usan un atlas WebP propio generado con ImageGen, recortado al contorno de las casillas y dibujado en la capa de suelo que ya se guarda en memoria. Humo, niebla y abrojos conservan el acabado existente.

La **Capa Zonas** separa la edición del terreno de los gestos para jugar. Clic para seleccionar, arrastra para desplazar, **Supr** o **Borrar** para retirar y **Deshacer borrado** para recuperar la última zona retirada. Los botones **+ Casillas** y **− Casillas** editan su forma. **Peligro** es una señal gráfica sin reglas. **Agua** usa una animación WebGL aparte del humo, recortada a las casillas de la zona y estática con movimiento reducido.

### Acceso local fijo a la mesa de pruebas

En este PC, **NOMA - Patio de pruebas** en el Escritorio abre Chrome en http://localhost:43213/patio y arranca el servidor si está apagado. Para revisar una modificación, recarga la misma pestaña. La mesa y sus cambios se guardan aparte de las salas de juego. La ruta corta sólo existe al habilitar la vista previa en el servidor local; no va incluida en una publicación ni se comparte por red.

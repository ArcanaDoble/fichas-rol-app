# El Canvas de Roguelike en mesa

## Qué estamos construyendo

El máster diseña lugares y decide cuándo los descubre el grupo. La misma mesa debe admitir un patio de piedra sin fondo, un bosque ilustrado con una senda estrecha y un campamento donde se comercia. El fondo, su proporción, la cuadrícula, la luz y el reparto dan identidad a cada lugar. El libro, los dados y la manera de coger una pieza dan continuidad a toda la expedición.

Una puerta explica cómo guardaría la partida. En tu **escenario original**, la dibujaste cerrada. En **esta expedición**, Bran la abrió. En **el móvil de cada jugador**, se ve lo que su peana alcanza a ver desde donde está. Si el grupo vuelve, encuentra la puerta abierta. Otro grupo que estrene tu diseño la encuentra cerrada. El oro que llevaba Bran viaja con él. El cofre que dejó en la sala conserva su lugar. Esta continuidad al regresar es una propuesta para el prototipo.

## Decisiones de dirección

1. **Crear en NOMA, jugar sobre una copia.** Conservar el editor, las ilustraciones, la biblioteca de criaturas, las fichas de clase, la Forja y los permisos existentes. El prototipo debe aprender a leer esas preparaciones. El siguiente ensayo utilizará una copia de un mapa hecho en el Canvas, con sus proporciones y una zona que solo conozca el máster. Para una primera prueba, una lectura en un solo sentido es suficiente.
2. **Preparar la siguiente sala mientras la actual sigue viva.** En el atlas del máster, una cinta marcaría la lámina **En juego**. Hojear otra o preparar allí un refuerzo solo cambiaría lo que ve el máster. Una vez resuelta la acción pendiente, podría tender esa lámina sobre la mesa o tocar **Llevar al grupo**. La ficha, las heridas y los objetos propios acompañarían a sus jugadores. En móvil, acercarse para leer una zona solo cambiaría el encuadre de quien la mira.
3. **Hacer tangible lo que el jugador decide.** Para atacar, colocar el dado de acción junto al objetivo y lanzar el dado del arma. Para defender, elegir cuántos dados gastar de la reserva. El jugador decide el gasto y la mesa comprueba alcance, coste y CD. Una tirada libre puede rodar, chocar y quedarse sobre una carta. Calibrar una imagen sigue siendo un ajuste preciso. La física aporta información cuando la posición de una pieza expresa una decisión.
4. **Probar el viaje durante la exploración.** Una cripta puede contener varias estancias y dos encuentros. Un campamento puede ocupar su propio escenario y jugarse entero sin iniciativa. El máster debería poder llevar al grupo a otra localización mientras explora. El traslado por sí solo daría cero oro y cero curación. Superar una sala o descansar seguirían siendo decisiones con sus propias consecuencias. Esta es la primera variación que probaría en relación con el reglamento.

**Dónde invertir ahora.** El primer esfuerzo va a la fidelidad del mapa, al secreto por jugador y a la continuidad entre salas. Usaría las físicas para las piezas sueltas. Una pared, una zona de peligro o la escala de la cuadrícula deben mantenerse donde las puso el autor. Un rasgo infrecuente se puede arbitrar con una tirada libre y un ajuste registrado. La automatización de todos los talentos, el catálogo completo de tiendas y otro rediseño de las fichas pueden esperar a que funcione ese recorrido.

## Qué reveló la prueba con dos escenarios

En copias aisladas de **Patio de Ceniza** (6 × 4) y **Umbral del aljibe** (7 × 5), consultar el archivo mantuvo el dado reservado y la vista del jugador. Al abrir las fichas archivadas, el jugador pasó a «Mesa en preparación». Al abrir de nuevo el Umbral, su puerta recuperó la posición del diseño original. En cambio, viajar tras superar un encuentro conservó una herida de Bran, el oro y la misma copia del objeto que llevaba. El juego ya sabe transportar al grupo. Aún necesita distinguir entre editar la próxima sala y sustituir la que se está jugando.

El Canvas original también permite ajustar el fondo a la cuadrícula y trabajar con mapas finitos de hasta 100 filas o columnas, además del modo infinito. El Patio admite de 2 a 24 por eje y extiende la imagen sobre esa superficie. Un mapa grande o una ilustración apaisada con casillas ya dibujadas son buenas pruebas de fidelidad. Cuando falte una capa, la escala o una regla de visión, la copia debería identificarla al máster antes de jugar.

## Un recorrido para probar con el dedo

1. Abre el lomo **Máster** y toca **Trol** en el índice del **Bestiario**. Puedes consultar cuantos retratos quieras. Para incorporar el elegido, coge su medallón de **Colocar en el mapa** y déjalo en una losa, o toca el medallón y la losa por separado. **Entrada** guarda el tamaño, el secreto y los refuerzos.
2. En **Partida → Encuentro**, abre el encuentro. Desde la ficha de Bran, arrastra los dados de acción sobre el patio. En el carril de iniciativa se ve quién actúa. Si hay más aventureros, cada uno tira su propia reserva.
3. En tu turno, acerca la peana. Deja un dado de acción junto al rival y lanza el dado del arma equipada. Para defender, recoge un dado que conserves y llévalo sobre tu peana. El máster maneja los dados del enemigo desde su canto.
4. En **Partida → Material**, toma una pieza de la Forja. Déjala sobre una losa o entrégala sobre una peana. El jugador puede comprobar qué lleva, sacar la pieza y pasarla a un compañero.
5. En **Partida → Puestos**, prepara otro aventurero y toca la losa de entrada. Abre su invitación en otro navegador del móvil para ver su mano y su línea de visión. Cada persona entra con su propio enlace. La sala admite un máster y cuatro aventureros.
6. Termina la sala cuando caiga el último enemigo participante. El fondo común recibe el botín reglado. En el campamento puedes descansar. En **Encuentro → Viajar a otra sala**, elige en el atlas **Entrar con el grupo actual**. Los aventureros llegan con sus heridas, oro, talentos, equipo y alforjas. El máster descubre la nueva sala cuando está preparada. Para retomar el encuentro que dejaste a medias, vuelve a abrir tu invitación.

Para probar un ataque contra dos peanas, equipa el mandoble de Bran y deja un dado de acción junto a cada rival. Cuando salga un máximo puedes colocar el dado de Fractura en cualquiera de los dos. [Probar un Barrido paso a paso](Barrido%20en%20mesa.md)

## Las cuatro cintas del máster

El **Bestiario** contiene los originales que puedes consultar y llevar al mapa. **Fichas** contiene los ejemplares que ya están allí. Dos troles pueden compartir ilustración y tener vidas y turnos distintos. **Mapa** reúne las decisiones sobre las losas, la niebla y la escenografía. **Partida** reúne las decisiones del grupo durante el encuentro, su material, la magia y los puestos.

El dedo o el ratón arrastran la hoja hacia un lado. Un gesto vertical recorre su contenido. Las dos esquinas pasan una hoja y cada cinta permite saltar de capítulo. Al coger una peana, el libro se aparta y deja libre el lugar donde vas a soltarla. La ficha de Bran, el mapa y los dados conservan su sitio.

## Dónde vive cada decisión

| Lo que quieres hacer | Qué coges o abres | Qué debe quedar a la vista |
| --- | --- | --- |
| Preparar o arbitrar en secreto | El cuaderno de Máster | El mapa sigue situado en el mismo punto. El máster distingue el reverso de una peana oculta y el refuerzo en espera. |
| Actuar o reaccionar | Una peana, un dado o el encaje del arma | Dueño, cara y destinatario acompañan al dado. El coste se puede comprobar mirando el hueco que ha quedado en la ficha. |
| Dar una recompensa | La tablilla del objeto o una moneda | La tablilla viaja del suelo a un portador. Las monedas se oyen al entrar en el fondo común. |
| Resolver una excepción de clase | La talla, la brasa o la copia preparada en su propio puesto | Al gastarla se ve el encaje consumido. El máster puede reconstruir lo ocurrido sin enseñar el resto del inventario. |
| Cambiar quién interviene | El carril de iniciativa o el puesto de jugador | Se distinguen turno, participación como refuerzo, derecho a manejar una ficha y visibilidad de la escena. Son decisiones independientes. |
| Cambiar de sala o volver mañana | El atlas y la invitación de cada puesto | Viajar mantiene al grupo. Empezar con las fichas archivadas recupera el reparto guardado. Volver por la misma invitación recupera también un ataque que esté a medias. |

## Inventario funcional del Canvas

La comparación parte del Canvas de NOMA, su infraestructura táctica compartida y el documento maestro de Roguelite v0.2.42. En esta tabla, **jugable** significa que la acción tiene una entrada en el Patio. **Parcial** identifica el límite concreto que aún necesita trabajo.

| Familia del Canvas | Qué se puede probar en el Patio | Alcance que queda por adaptar |
| --- | --- | --- |
| Escenas y cuadrícula | **Jugable.** Mapa fijo de 2 a 24 casillas por eje, fondo propio, tamaño de peana de ½ a 4 × 4, archivo y recuperación de preparaciones. Cada participante puede acercarse a una losa o a su ficha de clase con dos dedos o con la rueda. Ambas comparten el encuadre con las piezas físicas. Tocar el porcentaje recupera la mesa completa. | Calibrar una imagen por dos puntos y conservar su escala en píxeles. |
| Apariencia, geometría y escenografía | **Jugable.** Juntas, grosor, color, oscuridad, áreas, orientación, luces, abrojos, puertas y paredes. Se pueden plantar los 15 árboles originales y ajustar por separado la copa y el tronco. La regla mide distancias y permite señalar una losa. | Imágenes de escenografía arbitrarias, trazado libre de muros, perfiles avanzados de iluminación y calibración del mapa. Los detalles están en el pliego de preparación. |
| Niebla y control de información | **Jugable.** Pintar o descubrir losas, revelar un enemigo, abrir una puerta, publicar la escena y ver desde cada puesto. Se recortan fondo, piezas y gestos enviados al jugador. | Reproducir todos los perfiles raciales de visión, fuentes de luz portátiles y alianzas de visión compartida. |
| Biblioteca, propietarios y acceso | **Jugable.** Criaturas del bestiario, peanas con varios tamaños, refuerzos y cuatro enlaces independientes. Se puede ceder o recuperar el control de cada aventurero. | Vincular o desvincular una ficha oficial de la cuenta, importar retratos personales y resolver la propiedad compartida de varias fichas desde un mismo puesto. |
| Vida, equipo, bolsa y botín | **Jugable.** Ficha física de Bran, armas de una o dos manos, dados encajados, vida extraíble, botín, inventarios personales y entrega de objetos del catálogo de la Forja. | Visualizar los encajes específicos de todas las clases y equipar o activar automáticamente cada objeto del catálogo según sus rasgos. Los otros aventureros tienen una ficha abreviada. |
| Iniciativa y economía de acciones | **Jugable.** Reserva de cada aventurero, bloques de iniciativa, movimiento, Sprint, defensa y cesión de turno. El carril señala el bloque abierto y los dados asignados conservan su cara. | Incorporación tardía con todas las opciones del Canvas, deshacer una activación completa y contabilidad de todos los terrenos especiales. |
| Combate y reacciones | **Parcial.** Marcado del rival, alcance, dados de arma y defensa. En Barrido se pueden marcar dos peanas y asignar cada resultado entero, incluido el Crítico rojo. El defensor que obtiene Excedente decide sobre las piezas del mapa. | Completar Formación, oportunidad, el equipo defensivo y todos los casos de varios Duelos y criaturas Grandes. |
| Clases, consumibles y recursos | **Parcial.** Bran dispone de Furia, Exponerse, talentos, rescate y curación. Los conjuros preparados tienen un pliego propio en los puestos compatibles. | Astucia, formas de arma, armaduras mutables y otras características de clase necesitan sus propias piezas y comprobaciones de coste. |
| Hechizos y terreno reactivo | **Parcial.** El pliego de hechizos detalla cada efecto disponible, su coste, su visibilidad y el gesto que lo resuelve. | Los efectos de proyectil, explosión o ignición necesitan validar objetivos, obstáculos y crédito del daño con varias personas conectadas. |
| Expedición, recuperación y progresión | **Parcial.** Sala superada, oro común, campamento, descanso y viaje a otra sala con el grupo actual. La mesa en curso sobrevive al cierre del navegador. | Tienda, subidas de nivel, mejoras, selección inicial por clase y guardado de la expedición en las fichas oficiales. |
| Historial y sincronización | **Parcial.** El cuaderno guarda el registro de golpes y tiradas. Las operaciones repetidas se reconocen, los enlaces tienen permisos propios y las preparaciones quedan en el PC anfitrión. | Historial completo por actor para efectos de clase y hechizos, auditoría de ajustes y sincronización con las cuentas y expediciones de NOMA. |

## Criterio para llevarlo al Canvas real

Estas son propuestas de interacción para las funciones que aún faltan en el Patio. La prueba de cada propuesta se puede jugar con un máster y dos teléfonos.

| Decisión pendiente | Gesto que probaría | Prueba de aceptación |
| --- | --- | --- |
| Comprar y repartir una recompensa | El máster abre el paño de mercancías sobre un extremo de la mesa. Al levantar una tablilla se ve su precio junto a la bolsa común. Al encajarla en una alforja se intercambian el objeto y las monedas. Para una recompensa gratuita el gesto es el mismo. | Si dos jugadores levantan la última copia, sólo uno la recibe. Si la bolsa de destino está llena, el objeto vuelve al paño y las monedas siguen en el fondo común. |
| Subir de nivel y conservar una clase | Colocar la mejora elegida en la muesca del retrato de la ficha oficial. Antes de soltarla, el hueco muestra qué dado, recurso o espacio se gana. Un cambio de carga se hace encajando el propio objeto. | El jugador puede probar la colocación y retirarla antes de soltar. Tras volver a entrar aparecen la misma mejora y la misma instancia de su arma. |
| Dirigir varias criaturas y aplicar una condición | El máster rodea peanas con la cuerda de selección para preparar un grupo. En juego deposita la condición en la peana concreta. Su duración queda junto al canto y la marca viaja con la criatura. | Un refuerzo oculto puede pertenecer al grupo sin aparecer en el puesto de Bran. Al agotar la duración, todos los que ven a la criatura ven retirarse la misma marca. |

**Primer ensayo.** Montar un escenario creado en NOMA y cotejar su imagen, escala, obstáculos y visión desde dos puestos distintos. Con un dado reservado en la primera sala, el máster prepara la segunda. Ambos jugadores siguen viendo la primera hasta que el máster da paso al grupo. Al viajar, el objeto acompaña a quien lo llevaba. Si la expedición regresa, una puerta abierta sigue abierta. Al estrenar la misma preparación vuelve a estar cerrada.

**Cuándo abrir «Prototipo Canvas» en NOMA.** Cuando se pueda completar ese recorrido y recargar ambos móviles conservando el estado y el secreto de cada puesto, habilitaría una entrada opcional desde la biblioteca del Canvas. La siguiente partida probaría **tirar → comprometer → atacar → defender → recoger botín → guardar** sobre ese mapa. Ampliaría después el repertorio de clases, tiendas y excepciones según lo que se eche en falta al dirigir.

## Fuentes de trabajo

La definición de modo en `src/features/canvas/canvasModeDefinition.js` identifica las funciones reales del Canvas. `components/TacticalSidebar.jsx` en `src/features/tactical-shared` reúne sus herramientas de dirección. `src/features/canvas/combat`, `src/features/canvas/spells` y `src/features/roguelite` contienen los controladores de combate, conjuros y expedición. El maestro consultado está en `docs/rules/bardo-informe-trabajo/maestro-v0242-texto.txt`. Los pliegos de preparación, encuentro y magia identifican las funciones y los límites de cada recorrido.

Para la dirección de escenarios se contrastaron la creación y la carga en `createTacticalScenarioController.js`, la selección del escenario transmitido en `TacticalSectionCore.jsx` y los límites de la cuadrícula en `tactical-shared/grid.js`. En el prototipo se comprobaron la apertura de una preparación y el traslado del grupo en `fuente/escenarios_mesa.py`, usando una base temporal con copias de los dos escenarios de ensayo.

# Velada · El inventario se juega en la ficha

**Estudio del 14 de diciembre.** [El forro, el cajón y la Forja independiente](velada-inventario.md) confronta este recorrido con el límite de tres consumibles del maestro 0.2.42, mide el espacio en móvil y distingue la alforja de la práctica y el frasco que hoy usa el Bárbaro. La decisión está abierta. Conservar la entrega y los permisos vigentes mientras se comparan las propuestas.

Revisión de Arcana tras probar [El paso del Fresno a dos vistas](velada-plan.md#práctica-a-dos-vistas), 13 de diciembre de 2026. Este registro distingue lo que se pidió de lo que queda por probar. Las propuestas de interacción siguen abiertas.

**Objetivo.** Que alguien pueda ver una poción en el suelo, cogerla, guardarla, saber dónde ha quedado y volver a cogerla desde su puesto, sin apartarse de la mesa. El juego digital se ocupa de sincronizar la pieza, aplicar los permisos y enseñar lo que ha ocurrido.

**Prioridad inmediata.** Probar Blender antes de ampliar las interfaces. Trabajar por pasadas, comparar con la referencia y con el modelo jugable actual, enseñar resultados y corregir los fallos visibles sin esperar a que Arcana pida cada iteración. Conservar los archivos, las vistas comparables y los pendientes para poder retomar el trabajo. Arcana ha dado el visto bueno a la [segunda talla B1 con el acabado B](../../scripts/blender/README.md) tras el trabajo persistente. Ya se puede repetir una vista puntual desde el script de Blender. Sigue pendiente comparar qué se consigue trabajando desde el principio en una única pasada. La elección de la talla no decide el flujo del botín. El [plan de Velada](velada-plan.md#prioridades-de-arcana-para-las-siguientes-revisiones) conserva los seis frentes de trabajo.

## La ficha de clase y el valor del 3D

Revisión del 14 de diciembre de 2026. La [brújula de diseño del reglamento](../rules/maestro-0.2.42-defensa.docx) pide pocas operaciones y decisiones visibles. Para juzgar un gesto de la mesa, conviene probar a quitarlo. ¿Qué deja de poder decidir el jugador? ¿Qué pierde de vista quien le acompaña? ¿Se ha perdido un momento que apetecía repetir? El retrato también cumple una función, aunque nunca se pulse.

### Decisiones de Arcana

- Conservar la continuidad del retrato y su fundido sobre el paño. Dar protagonismo al conjunto empuñado y mantener reconocibles la funda y el equipo. La primera mirada debe bastar para saber qué llevo, qué puedo usar y qué me queda.
- Los dados de acción sin gastar conservan su valor para los usos permitidos durante la ronda. El jugador elige en el momento de reaccionar, incluso antes de su turno. Se retira el paso de reservar para defensa. El hueco de Gastados sigue explicando un coste real. La CD sigue siendo visible junto al equipo que la determina.
- El jugador decide qué pieza compromete y dónde termina la jugada. La mesa hace las cuentas y recoge las piezas gastadas. Evitar el trabajo de devolver a su sitio un dado que nunca se ha usado.
- Queda abierta la revisión del Bárbaro. Arcana ha planteado ganar dados de Furia o empezar con ellos y recuperarlos. En el historial del maestro, la versión 0.2.22 cambió el d6 fijo por un dado del perfil del arma. Como ensayo futuro, una pieza de Furia podría adoptar ese dado al acercarla al conjunto activo. El apartado 9.3 sigue vigente. La cantidad, la recuperación y el diseño de las demás clases quedan pendientes.

### Una jugada para comparar con Canvas 2D

Bran tiene CD 7, ocho bloques de Vida y cero de Furia. Antes de su turno recibe Presión 8. Su tirada es 6, 4 y 2. La Furia se rige por el apartado 9.3.3 actual.

| Decisión de Bran | Qué ocurre en el mapa | Vida | Furia | Dados al comenzar su turno |
| --- | --- | --- | --- | --- |
| Aceptar el golpe | Se queda en B3 | 7 de 8 | 1 | 6, 4 y 2 |
| Gastar el 2 | La Presión baja a 6 y se queda en B3 | 8 de 8 | 0 | 6 y 4 |
| Gastar el 6 y el 4 y elegir movimiento | Invierte los dos puntos de excedente en ir de B3 a B1 | 8 de 8 | 0 | 2 |

Comprobación de reglas del 14 de diciembre. En tres salas temporales del servidor de Velada se fijaron iniciativa 9 y ofensiva 4 al oponente de prueba y una tirada de 4. Máster y Bran recibieron la misma posición, Vida, Furia y dados en cada caso. El catálogo permanece intacto.

En una cuarta sala con el duende habitual, Bran gastó el 4 en Sprint, cedió el turno y pudo defenderse de Presión 7 con el 2 sin reservarlo. El servidor rechazó reutilizar tanto el 4 como el 2. Falta valorar la facilidad de jugarlo con personas. En [Canvas 2D](../../src/features/canvas/combat/canvasAttackRules.js) la defensa aún exige dados reservados. En Velada persiste la distinción al [lanzar conjuros](../../services/patio-de-ceniza/original/fuente/hechizos_mesa.py).

**Riesgo de equilibrio.** Si antes se exigía comprometer un dado a ciegas, elegir al conocer la Presión da más información al defensor. Interesa alternar quién actúa primero y comparar cuántas veces conviene encajar el golpe, gastar un dado o buscar excedente. Si siempre compensa soltar el dado menor, conviene revisar esa decisión antes de dedicar más tiempo a su animación.

### Propuesta de ensayo, pendiente de jugar

1. **Desde el puesto.** Probar los dos conjuntos a la vista. Asentar el activo más cerca de la mano y el otro un poco más abajo en su encaje. Que se distinga cuál da la CD actual incluso sin color. Mostrar las siluetas y cantidades de los consumibles. Dejar los textos largos para inspección voluntaria.
2. **Desde el mapa.** Con la cámara cerca de B3, probar a traer el canto de la ficha al borde próximo manteniendo B3 y el destino visibles. Conservar el orden y la orientación de las piezas y la misma tirada. Evitar saltos de cámara y viajes largos con el ratón. En móvil comprobar también la secuencia de tocar dado y destino. Cada puesto conserva su propio encuadre.
3. **Durante la defensa.** Probar a llevar el 2 hacia la peana. Antes de soltar, el defensor ve qué costaría aceptar esa jugada y puede retirar la mano. Con 6 y 4, el excedente permite elegir movimiento o contraataque. El resto de la mesa ve la consecuencia confirmada según su visión. Evitar revelar tanteos, equipo privado o casillas ocultas.
4. **Si Bran acepta el golpe.** Ensayar un mecanismo junto a Vida. Al hundirse el bloque perdido, un trinquete libera una pieza de Furia que cae al alcance de la mano. Los tres dados de acción siguen quietos. La mesa solo suelta la pieza si la regla concede Furia, respetando los límites de reserva y generación. Así se puede ver a la vez el precio, la recompensa y las opciones que conserva el Bárbaro. La animación no debe bloquear el siguiente gesto.
5. **Criterio para seguir.** Con la misma regla en las dos versiones, alternar cuál se juega primero. Comprobar sin tutorial si Bran distingue el conjunto activo, sabe qué le queda y puede defenderse sin mover la cámara. Pedir a quien le acompaña que cuente qué ha pasado. Repetir tras varias rondas y registrar errores, tiempo, reajustes de cámara y qué gesto quieren repetir. Si solo mejora la primera impresión, revisar el gesto antes de extenderlo a otras clases.

## Qué pide Arcana

- **El puesto de clase es el inventario.** Cualquier participante que gestione un personaje debe poder consultar y manipular sus pertenencias desde su ficha. El recorrido obligatorio por **Partida → Material → Mi alforja** le saca de la partida. La ficha de Bran en el tutorial sirve para comprobar la entrega. Queda por contrastarla con la ficha completa y revisar el resto de puestos.
- **El máster accede a la Forja de Roguelite por sí sola.** Debe poder buscar una pieza, levantarla y llevarla al cofre elegido. El cofre sirve para guardar y sacar botín. La complejidad de administrar todo el catálogo en su interior estorba.
- **Un clic mueve la tapa.** Conservar ese gesto. En ordenador, priorizar el arrastre continuo del objeto desde su origen hasta el lugar donde se suelta. Elegir pieza y después tocar destino sigue siendo una alternativa útil en móvil. Mantener el arrastre táctil, la navegación con teclado y una consulta accesible sin pasar el ratón.
- **La recogida tiene que verse.** Hoy se entiende que la poción ha llegado al personaje, pero falta ver su peso, el contacto y el destino. Evitar que desaparezca al tocar la peana y que haya que abrir una página para averiguar si ha llegado.
- **Revisar el puesto de dirección más adelante.** Replantear tanto el aspecto como la organización del [libro del máster](references/patio-velada-libro.png), sus mandos y las secciones Partida, Material, Magias y Puestos. Antes de rehacerlas, distinguir las tareas de preparación, las acciones repetidas durante una ronda y las consultas ocasionales.

## Punto de partida y permisos

En la [prueba grabada](references/patio-velada-practica.mp4), el máster consulta el [compartimento privado y la Forja](references/patio-velada-forja.png). Ya hay un gesto desde el libro hasta el cofre abierto y se puede devolver al cofre una pieza del suelo. La guía enseña a pulsar la poción y después la losa. Al final pide abrir Material. Esos pasos documentan la prueba actual. El próximo ensayo debe evaluar si se pueden omitir.

El prototipo lee una [copia local del catálogo](../../services/patio-de-ceniza/original/arte/utiles/forja.json). La integración con la base de datos de la Forja de Roguelite sigue pendiente. Distinguir la definición del catálogo, la cantidad preparada en un cofre y cada ejemplar que ya circula por la mesa. En el [servidor actual](../../services/patio-de-ceniza/original/fuente/cofres_mesa.py), sacar una unidad crea una pieza identificable. Recogerla conserva su identidad. Devolver una unidad al cofre vuelve a sumar existencias. Antes de admitir objetos con cambios individuales habrá que resolver cómo conservar esos cambios al guardarlos.

**Regla vigente del cofre.** Solo el máster abre, cierra y conoce la reserva. Quien tenga visión del cofre ve la tapa. La cantidad, las miniaturas privadas y los gestos de preparación permanecen fuera de los datos del jugador. La entrega al suelo se ve según la visión de cada puesto. Las puertas visibles sin llave tienen sus propios permisos.

**Decisión pendiente.** Arcana ha planteado que un jugador pueda abrir, consultar o retirar botín. Son tres permisos separables. Conservar la privacidad anterior mientras se decide si algún cofre admite acceso del jugador, qué podría revelar el máster y a quién. Pasar el ratón sobre una caja nunca debería descubrir existencias privadas por accidente.

## Propuesta para probar con una sola poción

El recorrido siguiente es una hipótesis de diseño. Se puede evaluar en el mismo encuentro sin cambiar las reglas.

1. **Preparar.** Un tirador de Forja en el puesto del máster despliega las muestras sobre el canto. Buscar «poción» y tomar el frasco por su ilustración. Al separarlo del muestrario queda la pieza 3D bajo la mano. Conservar la búsqueda al soltar para poder abastecer varios cofres seguidos.
2. **Guardar.** Al acercar el frasco a F2, el máster ve el encaje en la boca del cofre. Al soltar, el frasco baja y se suma una unidad cuando la sala lo confirma. Si la tapa está cerrada durante la preparación, probar un encaje privado que permita cargar existencias sin abrirla ante los jugadores. Devolver un objeto ya en juego sigue requiriendo la tapa abierta.
3. **Consultar.** Probar una bandeja de tres huecos que asome del borde de la caja al posar el puntero o enfocar el cierre. En táctil, abrirla mediante un contacto accesible y mantenerla a la vista al levantar el dedo. Los tres huecos son una ventana sobre la reserva. Si hay más clases de objeto, desplazar el contenido. Mostrar la cantidad sobre cada pila. Mantener la bandeja estable al pasar del cierre al frasco y apartarla de las peanas y del destino.
4. **Repartir.** Con la tapa abierta, tirar de una unidad hasta E5. La losa sube bajo la pieza y la sombra se aproxima al apoyo. Al soltar, el frasco se asienta. La cámara del jugador solo muestra la llegada autorizada. El recorrido del puntero del máster podría revelar de dónde procede un objeto escondido.
5. **Recoger.** Bran toma el frasco de E5 y lo deja sobre su peana en F4. El frasco apoya un instante en el canto de la moneda. Al confirmar la sala, el cajón de Equipo se entreabre y el frasco entra en un hueco visible. Mantener el retrato y el cajón como destinos directos. Si el puesto queda fuera de campo, probar una señal breve sobre el acceso a la ficha sin mover la cámara. Con movimiento reducido, marcar el hueco y la cantidad recibida.
6. **Volver a usarlo.** Abrir Equipo y retirar el mismo frasco. La prueba termina cuando el jugador puede encontrarlo y levantarlo otra vez sin acceder a Material. El uso, el consumo y el intercambio siguen sujetos a las reglas de la partida.

Un gesto debería dar lugar a una sola operación. Si se cancela antes de soltar, la pieza vuelve a su origen. Si la sala rechaza la entrega, mostrar el motivo y recuperar el último estado válido. Si otra persona ya se llevó la pieza, respetar ese resultado. La animación nunca decide la propiedad de un objeto.

## Cuándo conviene una tablilla

**Propuesta.** Que un objeto cambie de presentación según la tarea y conserve su identidad. Evaluar primero una poción, después dos objetos de la misma familia con propiedades distintas.

| Momento | Representación a ensayar | Qué comprobar |
| --- | --- | --- |
| Suelo, traslado o entrega | Miniatura propia cuando exista. Para catálogos grandes, pieza 3D reconocible por familia, como un frasco o una armadura. | Se distingue por silueta y se agarra entre varias piezas sin cubrir una loseta entera. |
| Inspección | Al posar el ratón, enfocar o tocar, mostrar la ilustración exacta de la Forja y los datos permitidos. | Dos piezas de la misma familia se pueden comparar sin recogerlas. Un jugador solo recibe lo que puede conocer. |
| Manos, funda y consulta de reglas | Conservar la tablilla ilustrada cuando ayude a leer el nombre, las propiedades o el carril de dados. Probar huecos físicos para consumibles en el cajón. | Se mantiene el detalle de la [ficha de Equipo](references/patio-velada-equipo.png) y la jerarquía del [inventario ilustrado](references/inventory.png). |

Una tablilla se lee bien de cerca y puede alojar dados. En el suelo ocupa espacio y dificulta distinguir piezas apiladas. Una miniatura por familia facilita ampliar el catálogo, pero necesita una forma rápida de distinguir variantes. Arcana citó el botín de *Path of Exile* como analogía. Falta comparar ambas opciones en la propia mesa. La posibilidad de representar un lanzamiento con una pieza es una idea de interacción. Cualquier cambio de combate se revisará aparte con el documento maestro vigente. Se mantiene la protección del selector de armas del HUD y sus modificadores.

## Tutoría, cursores y visión

- Arcana valoró la guía paso a paso, la pluma roja y el puntero marfil. La [pluma](../../services/patio-de-ceniza/relieve/practica.js) señala el siguiente gesto del tutorial. El [puntero marfil](../../scripts/test_velada_compartir.cjs) se añade al grabar. Probar en navegador un cursor opcional para la mesa, con punta precisa, respuesta al agarrar y alternativa del sistema. Conservar el cursor de escritura al editar y la guía táctil sin un ratón ficticio.
- Le gustó el funcionamiento de la visión compartida. En comparación con el Canvas 2D, la oscuridad se percibe como losas que se alternan. Probar una transición de luz más continua dentro del terreno visible y comparar la misma puerta y ventana en ambas versiones. Mantener el límite de información de cada puesto, también durante el arrastre y al girar la cámara. La penumbra debe seguir permitiendo leer el relieve y los apoyos.

## Cómo decidir si mejora

1. **Primero, Blender.** Comparar un solo cofre con su referencia, abierto y cerrado, de frente, desde arriba y a escala de juego. Separar las imágenes de estudio de las capturas del navegador. Antes de aplicar el método al árbol, la peana, las losetas o el tablero, comprobar qué detalle sobrevive al tamaño real y cuánto cuesta dibujarlo.
2. **Después, ficha y entrega.** Probar el recorrido sin instrucciones y repetirlo con la pluma. Anotar dónde duda cada persona, cuántas veces cambia de vista y si puede decir dónde quedó la poción. Contrastar el [reparto actual](references/patio-velada-entrega.png) con el gesto propuesto.
3. **Comprobar fallos.** Cancelar el arrastre, intentar dejar la pieza en una losa inválida, retrasar la confirmación y hacer que dos participantes recojan la misma unidad. Verificar que queda un solo ejemplar, que las cantidades cuadran y que nadie ve reservas ajenas. Revisar la primera imagen del agarre y la última del cierre del cajón.
4. **Contrastar puestos.** Repetir con dos jugadores y el máster, con cámaras independientes y un móvil real en ambas orientaciones. Comparar a distancia normal, en órbita y con un mapa ilustrado. Registrar por separado la respuesta del servidor y la fluidez de la escena. La emulación táctil y las dos vistas en un PC cubren solo parte de esta prueba.

## Seis referentes para comparar en el paso del Fresno

Después de conocer las referencias, Arcana identificó **Sunderfolk** como la más próxima al concepto de mesa que busca. Para el próximo ensayo de puestos conviene observar cómo se pasa de la atención compartida a la gestión individual sin cortar la partida. El uso obligatorio de un teléfono sigue fuera de las decisiones tomadas.

Las fuentes describen cada juego. La última columna propone ensayos para Velada pendientes de validar. Cambiar una sola cosa por pasada y conservar el mismo encuadre.

| Juego | Qué documenta su equipo | Qué comparar en Velada |
| --- | --- | --- |
| [Tabletop Simulator](https://kb.tabletopsimulator.com/game-tools/snap-point-tool/) | Los puntos de encaje pueden moverse con el objeto que los sostiene. | Mover el cofre de F2 y comparar el panel actual con tres huecos ligados a la caja. Probar a sacar la cuarta pieza sin perder de vista dónde cae. |
| [Demeo](https://blog.playstation.com/2022/09/13/demeo-reinvents-game-night-on-playstation-in-2023/) | En PS VR2 el mando responde al levantar una miniatura. | Con ratón, comparar la recogida actual con una sombra que se separa al levantar el frasco y un sonido de contacto al apoyarlo en la peana. |
| [Backpack Hero](https://store.steampowered.com/app/1970580/Backpack_Hero/) | La posición del objeto en la mochila afecta a su poder. | Mantener las reglas y comparar cuánto se tarda en recuperar la poción desde Material y desde un hueco estable en Equipo. |
| [Sunderfolk](https://www.dreamhaven.com/games/sunderfolk) | El teléfono permite manejar al héroe y consultar su inventario durante la partida compartida. | Comparar el cambio de vista en un móvil con dejar la mesa en el PC y la ficha abierta en el teléfono del jugador. Contar cuántas veces pierde de vista la entrega. |
| [TaleSpire](https://talespire.com/vision-limits) | El máster puede previsualizar lo que ve el grupo. | Contrastar la vista previa de Bran con su pantalla real al abrir la puerta y pasar a F4. Repetir con penumbra continua y comprobar que la sombra del duende tampoco lo delata. |
| [Table of Tales: The Crooked Crown](https://store.steampowered.com/app/1030310/Table_of_Tales_The_Crooked_Crown/) | El tablero se transforma durante la aventura. | Comparar dos formas de revelar una zona. En una sube el relieve y en otra solo cambia la luz. Preguntar al jugador si entendió que cambió el terreno o que ahora podía verlo. |

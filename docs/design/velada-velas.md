# Velada · Una luz por jugador

**Ensayo jugable desde el 22 de diciembre de 2026.** El usuario pidió construirlo. Las reglas de la luz siguen siendo una hipótesis: no cambian el maestro ni las demás mesas.

[Jugar la noche de velas](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=velas) con `npm run velada`.

> El mundo llega hasta donde llega la luz. Cada jugador trae la suya.

![Bran junto al brasero encendido en E2](references/velada-velas/mesa-lumbre.jpg)

[Ver el encendido y el giro de las fichas](references/velada-velas/lumbre.mp4) · [La antorcha](references/velada-velas/tea-de-viaje.jpg) · [El farol](references/velada-velas/farol.jpg) · [El brasero](references/velada-velas/brasero-encendido.jpg) · [Detalle del retrato](references/velada-velas/bran-patina.jpg)

Para repetir la escena, abre la puerta, toca la tea junto a la ficha de clase y lleva a Bran desde B3 hasta D3. Toca el brasero de E2. **O** abre la órbita y **Esc** vuelve al puesto. El vídeo se capturó en el motor de la mesa mediante una cámara de detalle, sin los controles superpuestos.

Como referencia se conservan [la primera versión del fuego](references/velada-velas/luces-y-brasero.mp4), [el herraje antiguo](references/velada-velas/herraje.jpg) y [la loseta oculta en la vista del invitado](references/velada-velas/loseta-oculta.jpg).

Primer estudio, con velas fijas: [puesto de Bran](references/velada-velas/puesto.png) · [órbita](references/velada-velas/orbita.png) · [La mesa actual con la misma luz](references/velada-velas/hoy.png)

## Qué falla hoy

1. **Los muebles tienen más identidad que el mundo.** El libro, el marco, los dados y las peanas están muy trabajados. El lugar donde ocurre la historia es una pizarra igual en todas las salas.
2. **El tablero ocupa poco.** Las losas son el 18 % de la pantalla en el paso del ogro, el 26 % en la mesa del máster y el 33 % en el puesto de Bran (1440 × 900). La peana de Bran mide unos 55 px sobre 1280, así que el detalle nuevo sólo se aprecia en la lupa.
3. **El volumen no decide nada.** Si se quita el 3D, se juega igual.
4. **La luz es un adorno.** La regla existe en `cartografia_mesa.py`: se ve lo que está iluminado y a la vista. El paso del Fresno la anula con un radio de visión de 8 en un mapa de 8 × 6.
5. **Lo oculto no se distinguía de lo vacío.** Corregido el 22 de diciembre. Bran recibe 22 losas ocultas, pero en reposo no se pintan. `escena.js:771` sólo dibuja esa capa durante una animación o con una zona de tipo libre. Ya ocurría en el commit `e4a73dc`.

| Radio de visión de Bran en D5 | Losas que ve | Sin luces | Aportan las luces |
| --- | ---: | ---: | ---: |
| 8 (actual) | 25 | 25 | 0 |
| 3 | 25 | 21 | 4 |
| 2 (ensayo) | 24 | 12 | 12 |

Calculado con `effective_fog` sobre la sala de práctica.

## La propuesta

1. **La pizarra es lo desconocido.** Las losas sin descubrir descansan hundidas y frías, con una carta del cielo grabada. Al llegar la luz suben y toman su material. Da sentido a la pizarra B y a la loseta que se levanta, ya elegidas.
2. **Una vela por puesto.** Encendida, el jugador está en la mesa. Crece en su turno. La cera baja con su Vida, para leer a los compañeros sin abrir su ficha. Se apaga si cae. El banderín sigue marcando el turno en el tablero.
3. **La luz cuesta algo.** Hipótesis de regla: la linterna ocupa la mano del escudo. Bran ve más y baja de CD 7 a 6. El maestro 0.2.42 no regula la luz. Sólo esta sala tiene una luz que se mueve con la peana.
4. **La mesa recuerda.** Cada sala superada queda como taracea en el nogal vacío, hasta dibujar la expedición. Donde cae un enemigo queda ceniza. Así el nombre de Patio de Ceniza se ve en la mesa.
5. **El tablero manda.** Acercarlo al 45 % de la pantalla del jugador. El estuche de dados se recoge en su puesto, porque los dados de Acción ya están en la ficha.

**Se conserva.** Tablero D, losetas B, marco C, cofre B1, dados, peanas, ficha, farol y gestos.

## La loseta oculta

El usuario pidió mejorarla el 22 de diciembre. La anterior repetía la misma estrella gris en cada losa y se leía como un sello.

Ahora lo oculto es un solo dibujo que cruza todo el tablero: una carta del cielo grabada en pizarra, con círculos que nacen de la rosa, constelaciones cortas y estrellas de latón. La misma sirve para la cripta y para cualquier mesa con losas ocultas. El máster la ve translúcida sobre su mapa. Se mantiene igual al arrastrar una ficha.

El dibujo sale sólo de las medidas del tablero. Así no puede delatar lo que tapa, y hay una prueba que lo comprueba.

| Acabado | Resultado | Estado |
| --- | --- | --- |
| Carta del cielo | La más rica. El latón brilla cerca de una llama. | Puesta, a falta del juicio del usuario. |
| Obsidiana | Sobria. Cuesta ver dónde acaba lo conocido. | `&losa=obsidiana`, sólo en la cripta. |
| Lacería | Ordenada, pero repite el motivo. | `&losa=laceria`, sólo en la cripta. |

## Llevar, emitir y ver

**La luz da color y es de todos. La visión da plata y es de quien la tiene.** De ahí sale todo lo demás.

| Luz | En el tablero | En la ficha | Regla |
| --- | --- | --- | --- |
| Farol | Seis reflejos quietos en el canto. Los montantes dibujan una rueda de sombras en las losas. | Cuelga de un herraje en el canto izquierdo. Se mece con los pasos de Bran. | 3 losas. No se gasta. |
| Antorcha | Dos reflejos cortos en el metal. La llama oscila y con ella se mueven las sombras. | Va en las argollas del mismo herraje y arde de verdad. Entonces el farol se cierra. | 5 losas. Pierde una por ronda y a la tercera se consume. Un brasero la deja como nueva. |
| Farol en el suelo | La pieza en su losa. Se puede llevar la antorcha a la vez. | El gancho queda vacío. | Un goblin puede apagarlo. Encenderlo cuesta un paso. |

La luz no ocupa manos ni toca el escudo: el CD de Bran es siempre 7. Se enciende tocando la luz que se quiere y el farol se arrastra hasta la losa. Al señalarla, arriba se lee qué hace.

**La luz va clavada a la peana.** Sale de su misma posición en cada fotograma, también mientras se arrastra, y una prueba exige retraso cero. Las losas que alcanza se desperezan al pasar.

**De quien no se ve no se dice nada.** Ni silueta, ni aviso, ni cuántos quedan. Los turnos de quien no se ve pasan deprisa. Esta sala es de un solo jugador: no hay vista de máster.

**Lo que el usuario ha rechazado, 22 de diciembre. No volver a ello.**

| Idea | Sus palabras | Qué fallaba |
| --- | --- | --- |
| Antorcha de pie, sujeta a la peana | «no me gusta como se ve o funciona la antorcha» | La mesa se mira casi desde arriba. Se quedaba en un palillo con una mancha. |
| Ojos verdes y ojo engastado | «no entiendo lo de los ojos verdes» | No se explicaban solos. |
| Peana rodeada de fuego | «no me gusta el fuego, el concepto, pero sí el farol» | |
| Farol como carta sobre el escudo | «no me gusta para nada» | Tapaba otra pieza y no era un objeto. |
| Silueta del goblin oculto | «hace spoiler del enemigo en sí» | Lo que no se ve no se sabe. |
| Luz que sigue a la ficha con un muelle | «se mueve con delay» | |

## Farol, antorcha y braseros

En el [primer boceto](references/velada-velas/estudio-lumbre.png) la antorcha parecía demasiado regia. Arcana aprobó la tea tradicional de mango de fresno y estopa anudada. El soporte de hierro deja un hueco visible entre el vástago y la mano que la cogería. Al encenderla se consume primero la parte alta de la tela. El farol se balancea por su asa y la mecha de la vela se ve a través de los seis cristales.

El brasero tiene tres pies, dos asas, un labio de latón y dieciséis calados en el hierro. En el cuenco hay cuatro leños y una cama de carbón. Al prender, las brasas se avivan bajo la leña y saltan pavesas. El movimiento de la llama lo calcula [velas.js](../../services/patio-de-ceniza/relieve/velas.js) en cada fotograma. Nueve columnas curvas se entrelazan entre los troncos y otras cuatro nacen de la estopa. Al orbitar, la leña oculta las partes del fuego que quedan detrás. Al reducir el movimiento se conservan la forma y el color y se detienen el vaivén y las chispas. El montaje anterior de dos láminas de vídeo queda fuera de las descargas del juego.

Arcana eligió **D, bronce y madera**, para Bran. La cripta abre con ese acabado, llamado Pátina en Tallas. En los demás encuentros se aplica a la ficha original de Bran y se respetan los demás moldes. El relieve está en la madera y el metal. La pintura descansa en un plano para mantener la forma del rostro incluso al girarlo. Cuando se superponen varias luces, el brillo se limita para conservar la barba, la mirada y las sombras. El farol deja seis reflejos en el bisel. Con la antorcha encendida, dos destellos se mueven con la llama sobre la propia malla. El acabado deja a la vista la veta del lateral.

[Comparar A y D dentro de la cripta](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=velas&peanas=patina). Alterna con **B** o tocando el nombre del acabado. Se conserva la cámara. En la imagen, A lleva cobre estriado y D tiene [el lateral de madera con dos labios de bronce](references/velada-velas/bran-perfil.jpg).

![A a la izquierda y D a la derecha, con la antorcha de Bran encendida](references/velada-velas/bran-cantos.jpg)

[Vídeo del encendido](references/velada-velas/lumbre.mp4) · [Doce fotogramas de la secuencia](references/velada-velas/vistazo-lumbre.jpg) · [Ver a Bran en Tallas en formato móvil](references/velada-velas/bran-tallas.png) · [Cómo reconstruir los modelos y los archivos de la mesa](../../scripts/blender/README.md#fuego-de-la-cripta).

En una prueba local de Chromium con la GPU de la Steam Deck, ventana de 1280 × 800, modo detalle y cámara quieta, con la antorcha y el brasero de E2 encendidos, se pasó de 443 691 a 284 147 triángulos por imagen y de 12 a 30 redibujados por segundo. Con sólo el farol se mantienen unos 12. El navegador ejecutaba 60 llamadas de animación por segundo en ambos casos. El contador de redibujados se midió en el lienzo WebGL durante 4,9 segundos. Con movimiento reducido y sin tocar la mesa, el fuego queda visible y no hubo redibujados durante ese intervalo. La medida se limita a este encuadre y no permite inferir la duración de la batería.

## Mover a Bran

«No puedo coger o mover las fichas.» Sus partidas se quedaban antes de la puerta. Ahí Bran no se movía y la mesa no lo decía. Al abrir, empezaban los goblins y tampoco.

- Con la puerta cerrada, Bran anda libre por la antesala, sin turnos ni pasos.
- La puerta se abre desde cualquier losa, tocándola o empujando a Bran contra ella.
- Al abrir empieza Bran. Quien abre elige el momento.
- Se arrastra, o se toca y después se toca una losa con huellas.
- Si no puede moverse, un aviso dice qué falta por hacer.

En la app, cada ficha ya guarda `light` (radio, penumbra y color) y `vision` (alcance). El porte de la peana puede leer esos campos. Aún no está conectado.

**Hipótesis de Claude, no del maestro:** los alcances, que la antorcha se consuma, que un brasero la renueve, que el lancero lleve farol y que Bran empiece al abrir.

## Referencias

| Referencia | Qué tomar | Qué evitar |
| --- | --- | --- |
| [Table of Tales](https://en.wikipedia.org/wiki/Table_of_Tales:_The_Crooked_Crown) | La mesa cambia de superficie según la aventura. | Que la transformación sea sólo un decorado. |
| [Ten Candles](https://en.wikipedia.org/wiki/Ten_Candles) | La vela es a la vez luz y estado de la partida. | Que apagarse sea inevitable. |
| [Shadowdark](https://www.enworld.org/threads/shadowdark-tips-for-a-new-gm.709758/) | La luz es un recurso que se gestiona. | El reloj en tiempo real, que divide a sus jugadores. |
| [Hitman GO](https://www.gamedeveloper.com/design/for-square-enix-designing-i-hitman-i-as-a-board-game-just-made-sense) | La maqueta como identidad completa. | |
| [Project Sigil](https://www.gamesradar.com/tabletop-gaming/project-sigil-is-officially-dead-and-i-cant-believe-d-and-d-fumbled-its-best-idea-in-years) | Aviso: la mesa 3D de D&D se canceló y la prensa le reprochó no aportar nada propio. | Competir en cantidad de detalle. |

Ninguna de las piezas es nueva por separado. Lo propio sería que la misma vela sea presencia, Vida y trozo de mundo de cada jugador.

## El ensayo jugable

| Momento | Regla | Qué se ve |
| --- | --- | --- |
| Umbral | Bran anda libre. La puerta se abre cuando el jugador quiere, y empieza él. | La antesala iluminada. Al otro lado, pizarra hundida con la carta del cielo. |
| Farol o antorcha | El farol alumbra 3 y no se gasta. La antorcha, 5, 4 y 3. No ocupan manos. | La luz va clavada a Bran. Muros, pilares y puerta hacen sombra. |
| Farol en una losa contigua | Alumbra desde allí. El lancero puede ir a pisarlo. | El farol se queda en el suelo. |
| Luz apagada | Encenderla cuesta un paso. | Humo. Bran vuelve a tantear. |
| Brasero | Bran lo enciende desde una losa contigua, con un toque. Arde toda la noche y no gasta la vela. | Esa parte de la sala ya no se hunde. |
| Rivales | Ven a oscuras. El arquero busca tiro fuera de la luz. | Nada hasta que se ven. Al atacar, un destello descubre a quien dispara. |
| Vida y turno | Sin regla nueva. | La luz mengua con la Vida y crece un poco en el turno de Bran. |
| Final | Sin regla nueva. | Amanece o la vela se apaga. Queda ceniza donde cayó cada goblin. |

La sala superada queda como taracea en el nogal, con el camino de Bran. Se guarda en ese navegador, hasta cuatro, y sólo se dibuja si hay madera libre a la derecha.

**Dónde está.** `original/fuente/noche_de_velas.py` decide la luz y lo que se ve. `relieve/velas.js` dibuja las losas, la llama y la sombra. Fuera de su enlace, el módulo no existe y el sombreador es el de siempre.

**Simulación sin navegador.** Un jugador automático ganó 60 de 60 noches con cada luz, en unas 4 rondas y con unos 6 de Vida al acabar. Con la antorcha el arquero sorprende mucho menos: 23 emboscadas frente a 86.

**Falta.** Un farol por puesto en una mesa compartida, que era la idea completa. Conectar el porte con las fichas de la app. Ajustar el sonido de oído. Decidir si la regla del escudo merece pasar al maestro.

**Pruebas.** `python -m unittest services/patio-de-ceniza/test_noche_de_velas.py` y `scripts/test_velada_velas.cjs`.

El [primer parche](references/velada-velas/ensayo.patch) se conserva como antecedente. Sus velas eran fijas.

**En la Steam Deck.** El 22 de diciembre un programa ganó cuatro noches a 1280 de ancho sin usar ninguna tecla: dos con toques en la pantalla y dos imitando el panel táctil, con pulso irregular y pausas a mitad de arrastre. No sustituye a una mano real. De ahí salieron dos arreglos: con el dedo la luz cae en la losa que se toca, no en la de arriba, y mantener pulsada una pieza ya no abre el menú del navegador.

**Primera prueba con una persona.** Jugar una noche sin explicar nada. Preguntar qué cree que hay en las losas hundidas y cuándo soltaría la vela para recuperar el escudo. Si siempre hace lo mismo, la regla de la luz no merece la pena y el resto se puede conservar.

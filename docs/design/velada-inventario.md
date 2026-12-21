# Velada · ¿Dónde ha quedado mi poción?

## Decisión actual de Arcana · 15 de diciembre

**Gaveta para todo.** El yunque abre un único cajón para buscar, comparar y coger piezas. La primera reacción de Arcana destacó especialmente la originalidad del astrolabio. Se conserva el modelo y su buscador fijo en la comparación del taller. La bandolera queda como referencia de equipamiento. Prepararla en la gaveta duplicaba el gesto y las correas no convencieron.

**Cofre.** Tras probar el forro de cuero unido a la caja, Arcana prefirió tres aros independientes por encima de la tapa, como en su dibujo. Aparecen al abrir el cofre o acercarle botín. Retirarse antes de soltar recoge los que aparecieron por proximidad. La cerradura deja consultar la reserva con la tapa cerrada o bajar las miniaturas al interior con la tapa abierta. El máster decide qué unidad sale al tablero. El jugador puede ver la tapa abierta sin conocer el contenido ni el número de huecos usados.

**Tres a la vista.** En el [ensayo visual del cuarto objeto](http://127.0.0.1:43243/?ejemplo=1&capacidad=6), soltarlo en la caja llena mueve el rodillo al segundo grupo. La sala de reparto se limita por ahora a una fila de tres. La capacidad del cofre en campaña sigue sin decidirse.

[Probar el reparto con dos puestos](http://127.0.0.1:43244/reparto?guia=1) · [Verlo en 41 segundos](references/velada-estudio/forja/Del-cofre-al-cinturon.mp4) · [Guía y controles](../../scripts/blender/forja/README.md)

![Poción, capa y llave sobre el cofre del ensayo](references/velada-estudio/forja/gaveta-en-el-marco.png)

[Los aros en vertical](references/velada-estudio/forja/gaveta-vertical.png) · [Las mismas piezas en el interior](references/velada-estudio/forja/interior-vertical.png) · [Vuelo al cinturón](references/velada-estudio/forja/frasco-al-cinturon.png)

La prueba distingue **recoger** y **usar**. El máster suelta el frasco en una loseta delante de F2. Bran lo arrastra a su peana. La unidad que había en el suelo viaja hasta el cinturón. La vida y los dados se mantienen hasta que el jugador decide usarla, paga con un dado de Acción y lanza el d4. Puede rectificar devolviendo las piezas. Los demás objetos aún siguen el recorrido de Mi alforja.

**Pendiente de valoración.** La elección de la gaveta resuelve el acceso a la Forja. Falta que Arcana dé el visto bueno al conjunto de inventario y cofres. Por indicación de Arcana, la investigación de jugabilidad empieza ahora. Tras ella hay que preguntarle qué quería comentar sobre la gestión de los tres nodos del cofre antes de cambiar el flujo. Ver el [orden de trabajo acordado](velada-plan.md#orden-acordado-con-arcana--14-de-diciembre-de-2026).

## Punto de partida anterior al ensayo

[Captura real de la entrega a dos puestos](references/velada-estudio/entrega-actual.png) · [Prueba real del cinturón](references/velada-estudio/Bran-pocion-a-mano.mp4) · [Referencias y textos de los bocetos](references/velada-estudio/bocetos.md)

En [El paso del Fresno a dos vistas](http://127.0.0.1:43241/velada/compartir), el máster abre F2, deja una de dos pociones en E5 y Bran la recoge en F4. [El recorrido automatizado](../../scripts/test_velada_compartir.cjs) verifica que llega el mismo ejemplar y que la otra vista desconoce el contenido del cofre. Para encontrar el frasco hay que ir a Partida → Material → Mi alforja.

En [la práctica del cinturón](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=equipo), el jugador coloca en su peana la poción de la ficha, paga con un dado de Acción y lanza a mano el d4 de ámbar. Los dos ensayos funcionan por separado. La [recogida](../../services/patio-de-ceniza/original/fuente/utiles_canvas.py) registra al portador del hallazgo. La [curación](../../services/patio-de-ceniza/original/fuente/pocion_mesa.py) busca la pieza fija de la [ficha de combate](../../services/patio-de-ceniza/original/fuente/material_mesa.py). **Hoy no se puede beber desde el cinturón el ejemplar que acaba de salir de F2.**

El [maestro 0.2.42, apartados 3.2 y 10.2](../rules/maestro-0.2.42-defensa.docx), da tres espacios para consumibles, una unidad por espacio. Se empieza con uno de la selección inicial y dos huecos vacíos. Los tres objetos de la práctica permiten inspeccionar las tallas. La armadura, los dos accesorios iniciales y los dos conjuntos de manos tienen encajes propios. Llevar algo guardado no activa una pasiva de equipo.

## Primer estudio de instrumentos · histórico

![Tres instrumentos de la Forja en una toma de Blender](references/velada-estudio/forja/tres-instrumentos.png)

[Ver las tres acciones en 37 segundos](references/velada-estudio/forja/Forja-en-la-mesa.mp4) · [Abrir el estudio en el PC](../../scripts/blender/forja/README.md) · [Láminas y texturas originales](references/velada-estudio/forja/laminas.md)

| Propuesta de Forja | Gesto que la distingue | Coste durante la partida |
| --- | --- | --- |
| [I · Gaveta](http://127.0.0.1:43243/?guia=1#gaveta) | Comparar seis muestras, escribir en el pergamino o tirar del asa. | Ocupa más espacio que una selección corta. Buscar entre 136 piezas sólo con el tirador lleva hasta 23 tandas. |
| [II · Astrolabio](http://127.0.0.1:43243/?comparar=1&guia=1#astrolabio) | Girar el disco para ampliar una pieza en su centro. | El giro añade un gesto si ya se reconoce el objeto. En un teléfono conviene poder tocar también cada muestra. |
| [III · Bandolera](http://127.0.0.1:43243/?guia=1#bandolera) | Tocar el zorro, cambiar una de tres piezas y volver al tablero. | Exige decidir antes qué se usará a menudo. Durante la preparación, la bandolera ocupa temporalmente el lugar del cofre en la maqueta. |

**Alternativa descartada para el máster.** Preparar la sesión con la gaveta y mantener tres muestras en la bandolera requería volver al cajón para cambiar de pieza. [Grabación del gesto en la correa](references/velada-estudio/forja/preparacion.png).

Para decidir, preparar primero una entrega imprevista buscando «Guante blanco». Después repetir una entrega conocida con la llave. Por último, abrir el cofre con un objeto aún dentro y usar el ojo para comprobar si se entiende qué ve Bran. El ensayo guarda el estado al cambiar de instrumento y lo olvida al recargar la página.

### Boceto inicial

![Boceto de la Forja independiente. Las ilustraciones permiten comparar y el frasco del paño es la pieza que se arrastra.](references/velada-estudio/forja-al-canto.png)

Al tirar de **Forja**, asoman las últimas muestras. Se puede escribir en el pergamino o recorrer las ilustraciones. El frasco sobre el paño se puede levantar. Arrastrar directamente desde la ilustración produce el mismo gesto. Al salir del muestrario la pieza toma la escala del tablero. Si se suelta sobre el cierre del cofre de F2, este recibe una unidad en privado. Preparar otra caja conserva la búsqueda. El tirador recoge el conjunto y deja despejada la mesa.

El tamaño del frasco en el dibujo ayuda a identificarlo de cerca. En juego debe caber dentro de la caja. Si ver la ilustración **y** la miniatura resulta redundante, probaría primero a retirar el hueco grande y convertir la ilustración en miniatura al levantarla.

La [copia local de Forja](../../services/patio-de-ceniza/original/arte/utiles/forja.json) reúne 157 entradas, incluidas 21 habilidades. Hay 128 con imagen asignada. Dos entradas «Guante blanco» comparten ilustración y rareza. Una es un accesorio y otra pertenece a armas. Por eso enseñaría el tipo y el rasgo que las distingue junto al nombre. Una pieza genérica de su familia permite coger algo que carezca de arte. Preparar un cofre requiere distinguir qué se puede entregar. Queda por acordar qué categorías del catálogo de Roguelite son botín válido.

## Bocetos del cierre · históricos

[Reserva del máster](references/velada-estudio/forja/reserva.png) · [Después de soltar en F3, vista de Bran](references/velada-estudio/forja/entrega.png) · [Preparación en vertical](references/velada-estudio/forja/vertical.png)

En la primera maqueta, tocar la cerradura o mantener pulsada la caja mostraba un forro de cuero. Al levantar una pieza se recogía para despejar F3. El ojo permitía comparar la lectura de la escena en la misma pestaña. Arcana reconsideró esa solución después de verla desplegarse, dibujó tres aros separados y eligió el gesto de apertura y proximidad.

![Dos posibles vistas privadas. Arriba, forro unido al cofre. Abajo, cajón fuera de la cuadrícula.](references/velada-estudio/reserva-del-cofre.png)

Un clic en la **tapa** abre o cierra la caja ante quienes pueden verla. El **cierre** sirve al máster para consultar la reserva. Pasar por él con el ratón, enfocarlo o tocarlo permite mirar dentro en privado. En una pantalla pequeña usaría una pulsación mantenida sobre la caja para evitar tener que acertar en la cerradura. Sólo con la tapa abierta se puede sacar una pieza a la mesa. Los jugadores ven el objeto en la primera loseta que les corresponde ver. El puntero, la trayectoria privada y la cantidad restante se quedan en el puesto del máster.

| Prueba | A · Forro de cuero | B · Cajón del marco |
| --- | --- | --- |
| Reconocer qué cofre estoy vaciando | El cuero nace de la caja. | Repetir el grabado de la cerradura y la coordenada F2 en el tirador. |
| Dejar algo justo delante | El cuero ocupa ese sitio. Debe recogerse al levantar la pieza. | La losa permanece libre. El recorrido del ratón puede ser más largo. |
| Varias retiradas seguidas | Hay que desplegar el forro una y otra vez. | Se puede mantener el cajón abierto. |
| Tablero con peanas y árboles | Probar si queda un lado libre para abrir. Evitar que salte de lado mientras se elige. | No tapa figuras. Cerca del canto necesita espacio fuera del mapa. |
| Tacto | El dedo puede ocultar la pieza y el destino. | El cajón inferior deja los destinos a la vista. |

Mantener el vínculo de A a cualquier tamaño. **Evitar que el control cambie de sitio al hacer zoom.** Los tres huecos del cofre muestran tres tipos a la vez. El cofre puede tener más existencias. El dibujo de la linterna ilustra el volumen. Su aspecto en partida debería seguir la variante de Forja, incluida la linterna eléctrica del catálogo.

### Prueba de espacio, antes de modelar

Medí la separación entre centros de losetas en el navegador, en píxeles CSS, desde la vista general de El paso del Fresno. Las ventanas pequeñas usan emulación táctil. Tomé 44 píxeles como tamaño de ensayo para cada pieza. Tres en fila necesitan al menos 132 píxeles, sin contar costuras ni márgenes.

| Ventana | Ancho de loseta | Anchura mínima del forro en losetas | Distancia directa F2 a E5 |
| --- | ---: | ---: | ---: |
| 1480 × 928 | 97,8 | 1,35 | 251 px |
| 1140 × 840 | 86,8 | 1,52 | 223 px |
| 390 × 844 | 56,5 | 2,34 | 175 px |
| 320 × 568 | 35,2 | 3,75 | 90 px |

En vertical el tablero puede girar. Las medidas corresponden al eje horizontal de la pantalla. Estas cifras miden espacio disponible. La rapidez y la comodidad de A y B todavía necesitan una prueba con personas.

## Propuestas iniciales para Bran

**Propuesta para distinguir recoger de usar.** La misma peana puede recibir el frasco dos veces. Si viene del suelo, el cuero del cinturón se levanta para recibirlo. Si viene del cinturón, el frasco se apoya junto a Bran y espera el pago o, si ya está pagado, deja salir el d4. Este segundo gesto es el que Arcana prefiere tras la prueba. Para evaluar el primero, probar con Bran herido y un hueco libre. Al recoger la poción, el jugador debería poder localizarla y volver a cogerla con la Vida y los dados de Acción intactos.

1. **Recoger.** Arrastrar la poción de E5 a la peana de F4, al retrato o directamente al cinturón. El primer hueco libre levanta el cuero mientras sostienes la pieza. Si eliges otro hueco libre, se respeta tu elección.
2. **Confirmar.** Al aceptar la sala, el frasco roza el metal de la peana y se asienta en el encaje elegido. Si la ficha queda fuera de campo, suena el vidrio y aparece una pista breve en la madera. La cámara se mantiene. Con movimiento reducido basta con mostrar el frasco en su sitio.
3. **Usar.** Aplicar al botín el gesto probado con el frasco de la ficha. Llevarlo a Bran, pagar con un dado de Acción y lanzar el d4 que sale de la boca. Hasta que termine el turno, poder repetir la tirada y devolver las piezas con el acuerdo verbal del máster. Una devolución debe conservar la identidad del ejemplar que salió del cofre.
4. **Pasar.** Para entregar algo que ya se posee, levantarlo por el cuerpo y dejarlo sobre la peana visible de un compañero. Si el destino requiere una decisión de equipo, la pieza espera su aceptación. Una pieza ajena nunca reemplaza automáticamente lo equipado.
5. **Si está lleno.** Probaría que el objeto siga en la loseta y se oiga el cuero tensarse. En la madera se lee «Cinturón lleno». Se puede dejar algo, gastarlo si es legal o pasarlo a un compañero. Un intercambio de una sola vez con el objeto del suelo sería una segunda prueba, si las reglas lo permiten. Evitar una alforja invisible que regale un cuarto espacio.

Para los objetos de campaña que sirven de pista o de recuerdo, primero decidiría si pertenecen al grupo o a un personaje. El oro ya tiene fondo común. Una pista narrativa no debería consumir por accidente uno de los huecos del combate.

**Una misma pieza conserva su identidad al cambiar de representación.** El suelo pide una miniatura reconocible. El foco, el toque o el puntero permiten consultar la ilustración y el texto exactos. La tablilla de equipo conserva sentido cuando sostiene dados o explica una propiedad equipada. En el [cofre actual](../../services/patio-de-ceniza/original/fuente/cofres_mesa.py) devolver algo aumenta el contador de su tipo. Antes de guardar piezas con cargas o modificaciones propias hay que preservar el ejemplar concreto.

## Referentes que cambian la decisión

- [Sunderfolk](https://play.google.com/store/apps/details?id=com.dreamhaven.sunderfolk) lleva la gestión privada al dispositivo personal. [Su versión 2.0 para PC](https://dreamhaven.com/sunderfolk/sunderfolk-update-5---2-0-patch-notes-summary) también permite jugar con ratón y teclado. Aplicaría la separación entre mesa común y puesto personal sin exigir una segunda pantalla.
- [Resolution Games sobre Demeo](https://www.resolutiongames.com/blog/demeo-one-year-anniversary-a-look-at-the-evolving-uxui-of-demeo) explica cómo trasladó gestos físicos a pantalla plana y tuvo que prever el crecimiento del catálogo. El forro de cuero puede bastar para tres huecos. Para buscar entre 157 referencias hace falta poder escribir.
- [Las manos de Tabletop Simulator](https://kb.tabletopsimulator.com/host-guides/player-hands/) permiten ocultar cartas y revelar el destino al llevar una pieza. De ahí tomaría el encaje que reacciona al objeto sostenido.
- [Item Piles para Foundry](https://foundryvtt.com/packages/item-piles) distingue estados del recipiente y admite sonidos diferentes. Aquí enseñaría la tapa públicamente y reservaría incluso la indicación de vacío para el máster.
- [Backpack Hero](https://store.steampowered.com/app/1970580/Backpack_Hero) da consecuencias tácticas a la distribución del espacio. El maestro de Roguelite ya da valor a elegir tres consumibles. Añadir rotaciones y encajes de puzle introduciría una decisión distinta.
- La [guía del W3C sobre arrastres](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) recomienda una alternativa de puntero sin arrastrar. Conservaría tanto los dos toques como la selección por teclado y Escape para cancelar.

## Qué comprobar antes de aplicarlo a una partida

En la sala separada se ensaya F2 → E3 → F4 para reducir el recorrido en móvil. Desde E3 también se puede pasar por E5 antes de recoger la poción. Se comprueban el cinturón ocupado, dos gestos simultáneos sobre una sola unidad, la respuesta perdida, la recarga antes de confirmar y la vuelta de las piezas para rectificar. El estudio aparte permite revisar los homónimos y la cuarta pieza. Aún falta probar en teléfonos físicos, resolver los objetos que no ocupan el lugar del frasco y valorar los intercambios entre personajes.

Una operación cambia de dueño una sola vez. Si alguien tiene que abrir Material para averiguar quién posee la pieza, la prueba sigue pendiente.

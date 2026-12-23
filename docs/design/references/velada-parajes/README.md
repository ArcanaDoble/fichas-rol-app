# Velada · El tablero sin mapa

Ensayo visual del 23 de diciembre de 2026. **Pendiente de la elección de Arcana.** El tablero habitual mantiene su pizarra, su rosa de los vientos y el marco D.

![Ruinas en el mapa de seis por cuatro con Bran y el duende](ruinas.jpg)

## Qué probar

Tras arrancar `npm run velada`, abre [Ruinas](http://127.0.0.1:43218/velada/?suelo=ruinas&muestra=suelos). Toca la letra de la barra superior o pulsa **B**. **Mayús+B** retrocede. El selector solo afecta a esta vista.

1. Pasa de **G** a **A** y luego a **B** sin mover las piezas. Las esquinas describen el mismo claro. Cambia la razón para mirar al centro.
2. Deja una ficha en C2 y otra en D3. Prueba a contar las casillas y a distinguir el canto de las dos peanas antes de fijarte en el dibujo.
3. Cruza el camino con una zona de río. Cambia a hielo y a roca con la zona puesta. Las zonas del máster conservan su posición y sus reglas.
4. Abre **Mapa** y carga **Bosque llano**. La ilustración sustituye el fondo y se oculta el selector.

Para ir directamente a un acabado sin la barra de comparación, usa el enlace de la primera columna. Las capturas muestran la mesa 3D con las mismas piezas y la misma cámara.

| Mesa | Captura | Uso que probaría |
| --- | --- | --- |
| [A · Claro](http://127.0.0.1:43218/velada/?suelo=claro) | [Tierra y luz de hojas](claro.jpg) | Improvisar una escena en la que el máster vaya a colocar muchas piezas. |
| [B · Calzada](http://127.0.0.1:43218/velada/?suelo=calzada) | [Losas entre la tierra](calzada.jpg) | Camino, emboscada o encuentro abierto. La diagonal se entiende aunque se tape una parte. |
| [C · Rastro](http://127.0.0.1:43218/velada/?suelo=rastro) | [Huella](rastro.jpg) | Anticipar una criatura grande si el grupo ya puede saber que anda cerca. |
| [D · Hielo](http://127.0.0.1:43218/velada/?suelo=hielo) | [Lago helado](hielo.jpg) | Burbujas bajo la superficie y escarcha en las orillas. El reflejo responde al ángulo de la cámara. |
| [E · Roca](http://127.0.0.1:43218/velada/?suelo=roca) | [Fósil en la roca](roca.jpg) | Una cantera o una cueva. La espiral, el helecho y los cristales salen de la misma piedra. |
| [F · Lava](http://127.0.0.1:43218/velada/?suelo=lava) | [Basalto](lava.jpg) | Una caldera. Las grietas incandescentes se concentran en los extremos y el suelo es transitable. |
| [G · Ruinas](http://127.0.0.1:43218/velada/?suelo=ruinas) | [Dragón semienterrado](ruinas.jpg) | Vestigio de un paso antiguo. Un resto de oro sobrevive en el cuerno, mientras la tierra se come la cola y el ala. |

## En partida

Abre el [encuentro con los goblins](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=goblins&suelo=ruinas&muestra=suelos). Antes de tocar el dado del arquero, pasa de G a B con dos pulsaciones. La acción se mantiene sobre las dos versiones.

| [Con la talla](combate-ruinas.jpg) | [Con el camino](combate-calzada.jpg) |
| --- | --- |
| ![Ataque del arquero sobre las ruinas](combate-ruinas.jpg) | ![Mismo ataque sobre la calzada](combate-calzada.jpg) |

[Vista completa a 1280 × 800](deck.jpg) · [Móvil simulado a 390 × 844](movil.jpg) · [Vista en órbita](orbita.jpg)

| [Ruinas con seis losetas de río](rio.jpg) | [Roca bajo el brasero de la cripta](cripta.jpg) |
| --- | --- |
| ![El agua reemplaza la piedra en las casillas pintadas](rio.jpg) | ![La luz del brasero y las zonas sin descubrir](cripta.jpg) |

En la [prueba de la cripta](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=velas&suelo=roca), el fósil apenas se ve cuando Bran está encima. Las vetas y la orilla sí permiten leer la roca. Reservaría la tierra para exteriores porque parte de la luz entre las ramas está pintada en la lámina.

## Criterio

La pregunta útil al colocar algo en el centro es **qué dejó esa marca**. Alrededor del claro, la raíz, las hojas, las flores y la roca ya dan un lugar a las fichas. Para una mesa de viaje probaría Calzada. Para una localización que merezca ser recordada, Ruinas. Me parece útil que el máster pueda dejar el centro tranquilo sin perder el carácter de las esquinas.

En el [primer grabado sobre pizarra](../velada-dragon/viento.jpg), el dragón gustó como dibujo, pero costaba justificarlo en el suelo y reconocer los adornos repetidos. En la [primera calzada con el dragón entero](dragon-entero.jpg) ya se leía el lugar, aunque el relieve ocupaba demasiado espacio. La prueba G conserva la cabeza y deja que las piedras rotas interrumpan el contorno.

## Referencias

- En las [arenas de Freljord](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/tft-new-arena-skins/), Riot distingue varias facciones en un mismo entorno helado. La [arena Dracónica](https://tftskins.com/cosmetic/draconic-arena) me interesó por la continuidad entre la tierra del campo y su motivo central. En Velada, la calzada, la huella y la talla cuentan historias distintas en el mismo claro.
- [Riot explica cómo comprueba sus arenas en ordenador y móvil](https://teamfighttactics.leagueoflegends.com/en-au/news/dev/bringing-the-festival-to-life/). En Velada, mantener la misma luz y las mismas piezas permite juzgar si el fondo se come los objetos. El [criterio de claridad de Riot](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) también orienta el contraste relativo entre terreno y acciones.
- En [Demeo Battles](https://www.resolutiongames.com/blog/how-we-approached-map-making-in-demeo-battles), la lava avanza, causa daño y fuerza la posición. En esta prueba el brillo se concentra en los márgenes. Si el máster quiere marcar peligro, lo hace con una zona de juego.

## Material y límites

Las siete pinturas son originales de este ensayo, generadas con ImageGen. Ruinas parte de la nueva calzada y del [dragón propio de Velada](../velada-dragon/viento.png). Las referencias externas sirven para estudiar composición y legibilidad.

Cada lámina WebP de 1536 × 1024 se aplica a la malla tallada de las losetas. Las juntas, la luz, la elevación y las zonas siguen a cargo del motor 3D. No se crean objetos de colisión, privilegios de movimiento, luces de juego ni casillas con efectos. El dibujo pertenece al tablero y se orienta con él. Los pasillos largos toman el tono de la lámina y el grano de la losa para rellenar la distancia entre centro y orillas.

La prueba es local por URL. Un cambio de suelo no se guarda en la campaña ni se transmite a otros puestos. En el servidor web se solicita el acabado elegido y se mantiene el anterior mientras llega el siguiente. El HTML autónomo incluye los materiales. Para comprobar los cálculos, ejecuta `node --test scripts/test_velada_parajes.cjs`. Con Playwright y `VELADA_URL` apuntando a una mesa de ensayo se ejecuta también la prueba en navegador.

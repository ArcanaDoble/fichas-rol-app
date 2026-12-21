# Patio de Ceniza

Prototipo de mesa de NOMA. La prueba de Bran en solitario se abre en `Mesa.html`. El acabado elegido para el d8 de Crítico es granate con fractura cobriza.

La [dirección del Canvas de Roguelike](diseno/El%20Canvas%20de%20Roguelike%20en%20mesa.md) fija la siguiente prueba con escenarios diseñados en NOMA, preparación privada y continuidad del grupo entre salas. Se puede leer desde el móvil en la guía de la mesa.

## Dirigir un encuentro

El máster y el jugador de Bran comparten el retrato, los encajes y el movimiento de las peanas. Al levantar una peana, la loseta de destino se alza bajo su sombra. El máster abre el libro del canto izquierdo para dirigir el escenario.

Cada participante encuadra su parte de la mesa. En móvil, un dedo coge las piezas, dos dedos juntos recorren la mesa y separarlos acerca el punto entre ambos. En PC, usa la rueda sobre la pieza y el botón central para desplazarte. **Encuadre de la mesa**, junto al sonido, reúne **−**, **+** y el porcentaje, que devuelve la vista completa. Con el foco en el mapa o en la ficha también funcionan **+**, **−**, **Mayús + flechas** y **0**.

Abre **Mesa de dirección.cmd** en el PC. La dirección completa de tu pestaña de máster recupera la misma sala. El lomo **Máster**, en el canto izquierdo del Patio, abre el cuaderno sobre la mesa de Bran. Pasa una hoja arrastrando el papel hacia un lado o toca una cinta para saltar a **Bestiario**, **Mapa**, **Fichas** o **Partida**. El separador **Partida** del otro canto abre directamente ese capítulo. En **Partida → Puestos** puedes copiar la invitación de cada jugador para un navegador o un móvil conectado a la misma wifi. [Abrir el puesto del máster](http://127.0.0.1:4182/Master.html)

**Para probar un encuentro**, toca el nombre del Trol en el índice. La lámina muestra su retrato, arma, vida, CD y pasos. Saca el medallón de **Colocar en el mapa** y suéltalo en una losa. También puedes tocar primero el medallón y luego la losa. En **Entrada** puedes elegir el tamaño, colocarlo a la vista o dejarlo como refuerzo. Sobre el mapa, toca su peana para desplegar el carril de su arma. Toca **Ficha** en el carril para revelarlo, ajustar su vida o darle el turno. El doble toque en la peana también abre la ficha. **Actualizar bestiario** vuelve a leer las definiciones de Roguelike.

Para atacar, toca una criatura revelada y lleva el dado de su arma hasta la peana que recibe el golpe. También puedes tocar el dado y después el objetivo. Suéltalo en una losa libre para hacer una tirada libre. El ataque normal contra cualquier enemigo se resuelve al asentarse el último dado, también durante la práctica previa a la iniciativa. Si el golpe lo derribaría y puede defenderse, el enemigo lanza su d4 automáticamente. Bran puede arrastrar sus dados sobre su peana para defenderse y tocarla para encajar antes de gastar toda la reserva. Las caras, el propietario y el resultado del daño se comparten. Los dados se pueden volver a coger. El cajón, la bolsa, el equipo y las losetas de vida utilizan los gestos de la prueba de Bran.

### Qué hace el máster del Canvas y dónde vive en el Patio

| Tarea de dirección | Cómo se prueba en la mesa |
| --- | --- |
| Preparar y recuperar escenarios | En **Mapa**, cambia el nombre y las dimensiones, coloca una ilustración de fondo y archiva la preparación. Recuperarla restaura mapa, peanas, vida y equipo, inicia la ronda 1 y deja la escena oculta hasta que decidas mostrarla. |
| Construir el espacio y arbitrar distancias | Coloca árboles, antorchas, abrojos o cofres sobre losas. Los muros y las puertas se colocan en sus cantos. Una puerta cerrada corta el paso y la visión. La regla mide en casillas. Señalar una losa visible deja una marca breve en el otro puesto. |
| Controlar la información y el acceso | En **Mapa**, pinta o levanta niebla. En **Partida → Puestos → Acceso y visibilidad**, ajusta la visión, muestra la escena o renueva la invitación de Bran. El servidor proyecta lo que puede ver cada puesto, incluidos los píxeles del fondo. |
| Traer criaturas y arbitrar cada copia | Arrastra una peana del **Bestiario**. Puedes colocarla en secreto, dejarla como refuerzo, cambiar su tamaño entre media casilla y 4 × 4, editar estadísticas o hacer que corte la visión. La ficha permite deshacer su último desplazamiento. |
| Dirigir rondas y resolver golpes | **Partida → Encuentro** lleva la iniciativa y las acciones de la ronda. **Fichas** reúne las peanas presentes, sus heridas, armas y refuerzos. Para arbitrar una excepción, abre **Ajustar turno y ronda** o **Tirada libre**. |
| Entregar y recoger botín | En **Mapa → Botín**, lleva una moneda de oro a una losa. El jugador puede cogerla, soltarla en la bolsa de Bran y volver a sacarla. El fondo común se actualiza en ambos puestos. |
| Supervisar lo que pasó | El registro accesible desde el cuaderno recoge las acciones de la sala. Los resultados conservan su dueño al desplazarlos. Una colocación privada queda fuera del historial del jugador. |

## Roguelike en el Patio de Ceniza

La mesa dirigida comparte un escenario y una expedición entre el máster y hasta cuatro aventureros. Desde el móvil, el canto **Máster** abre el bestiario y la cartografía. **Partida → Encuentro** abre la iniciativa, los recursos de clase y el campamento. **Material** contiene las plantillas y las tablillas de la Forja. **Puestos** permite sentar, invitar y ceder el control de cada aventurero. [Ver el bestiario en el móvil](diseno/Bestiario%20en%20el%20m%C3%B3vil.webp)

Los dados de acción y de arma usan los cuerpos, caras grabadas y sonidos de la mesa del jugador. Los inventarios y la visión se proyectan por puesto. Abrir el mismo enlace recupera la partida. Al terminar una sala, **Viajar a otra sala** lleva el grupo y sus pertenencias a una preparación guardada. **Empezar con las fichas archivadas** recupera la composición inicial de la preparación.

Las salas de esta prueba se guardan en `%LOCALAPPDATA%\NOMA\Patio de Ceniza\salas.sqlite3`. La cara de cada dado sale de la simulación del navegador que lo lanzó. El servidor comprueba el puesto, el coste, las caras admitidas y si el resultado ya se ha consumido.

El [cuaderno de diseño](diseno/El%20Canvas%20de%20Roguelike%20en%20mesa.md) recoge la correspondencia con el Canvas y los límites del ensayo. También se lee desde el teléfono en la ruta `/Guia.html` del mismo servidor. Para reconstruir la mesa dirigida se usa `python -B preparar.py --direccion`. El acceso desde móvil está en el mismo puerto mostrado por **Mesa de dirección.cmd**.


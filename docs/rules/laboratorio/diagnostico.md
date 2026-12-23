# Qué mantendría y qué pondría en duda

[Guía de lectura](README.md) · [Antecedentes](referentes.md) · [Cifras y límites](evidencia.md)

**Decisión que sigue abierta.** Para la próxima partida probaría primero un turno del sistema actual con toda la información al alcance. Después probaría un turno en el que otra persona pueda salvar *tu* tirada, sabiendo qué le costará hacerlo. Solo sustituiría una regla que ya gusta si el grupo echa de menos la alternativa al volver atrás.

## 1. De qué juego partimos

He utilizado el [documento maestro 0.2.42 con la revisión de defensa de 14 de diciembre](../maestro-0.2.42-defensa.docx). Secciones citadas por título o número para que la paginación de Word no importe. Su propio apartado 1 pide gestos, decisiones y legibilidad física. La diferencia entre este estudio y el documento está en cuánto conviene cargar sobre una sola tirada y qué sucede **entre** los turnos.

| Lo que ya funciona o tiene valor | Qué me preocupa | Qué conservaría en la prueba |
|---|---|---|
| §§1–3. De 1 a 4 jugadores y máster, unas diez salas, equipo preparado, talentos y recompensas. | Pedir tres talentos, equipamiento y un plan de progreso antes de entender un solo peligro puede convertir la creación en el tutorial. | Enseñar con una situación ya empezada. Después elegir un rasgo y decidir qué comprar. Poder jugar las diez salas sin una aplicación. |
| §§4.1–4.2. Bloques aliados y rivales, tiradas visibles y enemigos de iniciativa fija. | Compartir la primera tirada para orden y acciones puede hacer que una mala mano sea también la que se enfrenta antes a la defensa. | Que todo el grupo lea una amenaza juntos antes de escoger el orden. En el control se conserva el orden original. |
| §§4.3, 5 y 14.30. Tres dados de Acción y defensa al recibir, sin reserva previa. | Es muy buena la tensión entre gastar y sobrevivir. Al mismo tiempo, repetir el perfil del arma por ataque premia trocear algunas apuestas. | Un mismo dado puede pagar ataque, defensa, desplazamiento, cambio o interacción. Nunca hace falta declararlo «para defensa». |
| §§5–6. Vida a bloques, excedente, Duelo, Formación, cinco distancias, cobertura, oportunidad y efectos de posición. | Mover una casilla puede cambiar demasiadas reglas a la vez. Irse de una casilla ocupada y retirarse desde la adyacente tienen consecuencias muy distintas. | Casillas y diagonales, posición y alcance reales. En la variante inicial se sacrifica compartir casilla, con una prueba de recuperación si se pierde el interés por proteger el frente. |
| §§7–8. Rasgos, perfiles completos, manos, conjuntos, armadura y escudo. | Un golpe puede requerir comprobar manos, alcance, rasgos, oposición, múltiplos y consecuencias. Es un coste alto si la misma persona dirige varios enemigos. | Mantener el gesto de cambiar de conjunto pagando un dado. Un rasgo del equipo cambia una decisión visible. Contrastar la pérdida de identidad del arma si todas lanzan un d12. |
| §9. Bárbaro, Pícaro, Mago y Guerrero tienen recursos y reservas de dados diferentes. | Explicar Furia, Astucia, Maná y Técnica antes de saber qué hace un dado pequeño eleva el coste de cambiar de papel. | Un gesto personal por héroe desde el principio. En el control se preservan recursos distintos. Más adelante, probar qué clase merece una segunda regla. |
| §§9.1 y 10. Victoria que hace crecer la clase, equipo elegido en tienda y azar para descubrir combinaciones. | Una clase nueva podría quedarse atrás. Un fondo común puede convertir cada compra en un debate de grupo. | Compra deliberada temprana, crecimiento de la clase tras ganar y una mejora intensa que termina con la expedición. Alternar bolsa personal y común. |
| §11. Categoría contextual, perfiles, comportamiento, Defensa y Amenaza. | El máster puede llegar a decidir si cada adversario se defiende, cuándo gasta dados de Amenaza y si deja de atacar. | Elegir la intención significativa una vez y cumplirla. Un monstruo se reconoce por lo que obliga a cambiar en el mapa. |
| §13. Se propone una prueba con tres goblins y un **troll**, y otra del cíclope. | Según Arcana, la prueba que sus jugadores recuerdan era con goblins y **ogros**. No conocemos tiradas, orden exacto ni número de sesiones. | Usar el ogro en el ensayo breve. Reservar la prueba de regeneración del troll como problema distinto. |

### La crítica de los jugadores merece una prueba propia

Los **90–120 minutos** son una estimación retrospectiva de una prueba que incluyó explicación, turnos y aprendizaje del Canvas 2D. La recepción general fue positiva. No hay un registro que permita aislar cuánto duró el combate ni evidencia de que los jugadores pidiesen acortarlo a una duración concreta.

He cotejado cuatro rutas del prototipo. [CanvasCombatPanel](../../../src/features/canvas/components/CanvasCombatPanel.jsx) separa Combate y Tirada libre e incluye entrada manual. [TokenInspectorPanel](../../../src/features/tactical-shared/components/sidebar/TokenInspectorPanel.jsx) sitúa la inspección en otro lugar. [CanvasCombatActionModal](../../../src/features/canvas/components/CanvasCombatActionModal.jsx) incluye la confirmación de acciones. Y [canvasAttackRules](../../../src/features/canvas/combat/canvasAttackRules.js) distingue en sus selectores los dados disponibles para atacar de los comprometidos para defender. Esto último responde a una distinción anterior a la revisión de defensa. Debe anotarse si interviene en la prueba. Es evidencia de rutas y diferencias posibles. Desconozco qué versión exacta vieron los jugadores.

Hay una prueba barata. Con las mismas caras y posiciones, resolver una acción del maestro en la interfaz ya conocida y luego con dados reales colocados junto al retrato en papel. En otra pareja invertir el orden. Si basta con juntar los datos para que la gente se sitúe, esa mejora le pertenece a la presentación y beneficia también al reglamento actual.

## 2. Cinco preguntas anteriores al combate

**¿Dónde está la diversión si la tirada sale mal?** Un mal resultado ha de dejar alguna decisión *distinta* de volver a tirar. Moverse, asegurar una salida, hacer sitio al aliado o ayudar después de ver la tirada de otra persona son opciones. Si siempre interesa convertir el dado bajo en carrera, hemos creado un impuesto en lugar de una elección.

**¿Cuándo importa la casilla?** Antes, durante y después del ataque. Antes eliges a quién puedes alcanzar. Al resolver el golpe compruebas quién puede ayudar desde donde está. Después puedes exponerte o salir de la trayectoria. Si todas las figuras pudiesen colaborar desde cualquier sitio, el mapa perdería parte de su razón de ser.

**¿Por qué tener un máster humano?** Para plantear consecuencias, representar adversarios con motivos, aceptar un trato y preparar sorpresas. Ejemplo del cementerio. El espectro exige que alguien recuerde su nombre. Sellar su urna puede ser válido, igual que comprometerse a entregar su carta. El coste anunciado fija qué cambia en la sala diez. El combate deja al máster atención para escuchar la segunda idea.

**¿Qué debería romper una combinación poderosa?** Dejar a un héroe hacer algo que el equipo antes tenía que resolver entre dos, durante el tramo final. Ejemplo, cubrir la salida mientras se impide al guardián regenerarse. Evitar permitir una cadena que gane la sala sin volver a elegir casilla.

**¿Qué significa volver a jugar?** Distinguir «quiero subir otro nivel» de «con la misma clase quiero probar otro plan y volver a jugar con ella». Preguntar qué cambiarían antes de anunciar la recompensa permanente. Medir más tarde si llegaron a intentarlo.

## 3. Cuatro prototipos que compiten entre sí

Se pueden probar sobre el mismo dibujo. El primero es el control. Los demás son propuestas reversibles. Las cifras de los personajes cambian de escala entre propuestas. Ningún daño de una columna debe importarse sin conversión.

| Decisión | A · Presión del maestro | B · Golpes por parejas | C · Vida lineal | D · Órdenes enemigas |
|---|---|---|---|---|
| Qué está visible | Tres caras de clase, CD, alcance, iniciativa y acciones | Tres caras, cifra rival, blanco y pérdida | Tres caras, Vida en puntos y amenazas | Qué ocurrirá en cada casilla y el dado que lo impediría |
| Resolver un ataque | Uno o más dados más el perfil de arma, defensa, múltiplos de CD | Un golpe por turno. Un d12 y las caras elegidas. Individuales y parejas | Un golpe. Sumar caras y d12, restar puntos directamente | Gastar las caras en apartar o anular órdenes. Para vencer, cumplir el objetivo espacial |
| Quién interrumpe | Defensa del atacado y posibles respuestas | Otro héroe puede completar un dado corto. Quien recibe decide después si se cubre | Un aliado suma una cara si llega al blanco. La defensa resta puntos | Se juega por turnos de una intervención, vuelta a la mesa |
| Qué aporta una clase | Recursos diferentes, perfil de dados y progresión | Un permiso distintivo. Equipo de libre elección | El modo de convertir puntos de daño en curación o control | Ninguna clase obligatoria. Elegir un oficio y un instrumento |
| Qué paga la mesa | Varias operaciones, rasgos y excepciones | Hacer parejas y comunicar una ayuda. Un 10 puede valer lo mismo que un 6 | Restas de dos cifras, curas reescaladas, cifras altas tienden a mandar | Más trabajo al escribir cada encuentro y menos protagonismo de la tirada de arma |
| Motivo para elegirlo | Si la mesa recuerda las respuestas, armas y excedentes como lo mejor | Si se ofrecen dados, se mueve para ayudar y apetece repetir | Si los jugadores aman sumar golpes grandes y cuentan sin esfuerzo | Si el grupo quiere resolver una catástrofe antes que reducir Vida |
| Motivo para retirarlo | Si aun sin interfaz las resoluciones frenan la conversación | Si acaba hablando una sola persona, nadie distingue armas o se discuten grupos mínimos | Si el máster erra al restar a varios enemigos o se regalan siempre los valores más altos | Si dirigir exige preparar una solución correcta y el grupo solo intenta adivinarla |

### Una situación de control para A

Bran tiene CD 7, Vida 8, dos casillas gratis para su próximo turno y dados 6, 4 y 2. En la segunda ronda un goblin con arco que le precede y ya está en alcance suma 3 y saca 5. Con Presión 8 el 2 deja 6. No pierde Vida y siguen el 6 y el 4. Es el caso de §14.30. No hay excedente porque 2 no supera 8.

En su turno tiene una maza de prueba y un ogro adyacente de CD 7 sin acción disponible para defender. Decide entre dos golpes y uno comprometido. Prefijad 4 y 3 en las sucesivas tiradas d8. Separados, 6 + 4 y 4 + 3 hacen 1 + 1. Juntos, 6 + 4 + 4 hace 2. Parad ahí para comparar únicamente el cálculo de Vida. El ogro Grande está en Duelo con Bran por adyacencia. La maza de alcance Cercano pierde su Conmoción en ese Duelo según §6.1. Si el mismo jugador pide probar otra distribución, registrad el motivo.

**Variante mínima A′ que sí probaría aunque se descarte B.** Conservar todo el reglamento y separar la tirada inicial de iniciativa de la de acciones. Comparar una pelea corta contra el arquero. Si al grupo le gusta la presión de salir tarde y con mala mano, mantenerla. Si lo que molesta es repetir un arma, en una sesión distinta permitir una sola descarga de arma por turno y conservar la defensa actual. Recalibrar Vida antes de juzgar la duración. Cambiar ambas cosas a la vez impide aprender cuál ayudó.

### A con ayuda, la primera modificación que probaría

Volved a los dados y al orden del maestro. Conservad las cartas de perfil o las fichas que describan a cada héroe y enemigo. Montad la reja del [cruce](publicados/El-ultimo-cruce.pdf) con un ogro de CD 7 al que le quedan dos bloques. Bran usa una maza. Probemos un solo cambio.

> Si al iniciar un golpe de tu turno el único blanco ya gastó su acción principal y no puede defenderse, acerca los dados al blanco antes de quitar Vida. Si queda un resto de Presión, un aliado que pueda alcanzar y ver a ese blanco puede pagar un dado de Acción libre suficiente para completar el siguiente bloque. Decide quien da el dado. Solo una vez por turno del atacante.

Para aislarlo, la aportación no tira arma, no abre otra reacción y solo completa ese bloque. Ignorad lo que sobre. No se aplica a un área, contraataque, activación enemiga ni efecto secundario. Para esta comparación aparcad Conmoción y talentos que se disparen con el daño. Si el 2 solo elevaría la Presión de 11 a 13 frente a 7 de CD, no lo podéis gastar. Si ya era múltiplo exacto, tampoco. Si el enemigo se defendió en este golpe, el siguiente golpe ya puede optar a ayuda. El [control de la defensa del ogro](evidencia.md) explica por qué. El grupo no tiene que esperar un turno de preguntas. Quien tenga interés lo ofrece mientras se resuelve el ataque. Haced una pausa explícita solamente en la primera demostración.

Con 6 y 4 pagados y un 2 en el d8 de la maza, la Presión es 12. Mara podría cerrar 14 con su 2 o guardarlo para abrir la reja. Es el problema de la página 19 del [cuaderno](publicados/Velada-Cuaderno-de-juego.pdf). En las condiciones del [cálculo exacto](evidencia.md), de 1.536 combinaciones de la mano de Bran y su maza, 330 dejan la decisión del remate en ese 2. Aún hay que ver si el coste de interrumpir lo compensa.

### Una prueba de B en noventa segundos

Con el ogro en D3, Bran en C3 y Mara en F3 con arco, el alcance de ambos es legal. Quedan dos heridas para vencerlo, cifra 6. El 6 de Bran ya le quita una. Dejad caer el d12. Un 4 admite el 2 de Mara. Un 3 exige al menos un 3. Un 6 ya acaba el combate. En el [cruce imprimible](publicados/El-ultimo-cruce.pdf) hay otro uso para el 2. Pedid a Mara que elija. Si ambos hablan exclusivamente de números, preguntad a quién salvaron y qué hará la barquera por ellos después.

**Ejemplo que B resuelve peor.** Un 12 del arma y un 10 de Acción hacen dos heridas contra cifra 6, igual que dos 6. En A, antes de defensas, 22 frente a CD 6 da tres. La diferencia es real. Si la gente echa de menos celebrarlo, dar al 12 natural una consecuencia espacial opcional, como mover al aliado que ayudó o desplazar al rival, y repetir el ensayo. No añadir de entrada una segunda tabla de críticos.

### Una prueba jugable de C en la misma pasarela

Usad las posiciones, alcances y turnos de B. El ogro tiene 12 puntos restantes. Bran tiene 24 y va a perder 18 si el ogro vive. Las caras invertidas y el d12 se suman tal cual. Un único aliado a alcance puede añadir un dado. La defensa gasta dados y resta sus caras a la pérdida, con mínimo cero. Las posiciones e interacción con el torno no cambian. Para un ensayo más largo, multiplicad por seis la Vida y el daño fijo de cada criatura de B. No incorporéis aún objetos ni curación.

Con 6 y 4 hacen falta dos puntos. La escena parece idéntica a B hasta que probamos 11 y 1, que en lineal bastan y en parejas solo causan una herida. Tras dos ataques de 7 y 5, en lineal el ogro está vencido y el sistema de múltiplos de 6 solo anotaría una herida. Hay que medir la resta **entre** golpes, no solo el remate de un único golpe. La acumulación de restos es la razón para preferir C si la gente detesta que un impacto parezca perdido.

### Una sala jugable de D, sin puntos de Vida ni clases

Usad el dibujo de la pasarela. Dos jugadores, un máster y dos rondas. Ignorad la letra O del dibujo. Tachad D3 y E2, que se han hundido. Situad a Bran en C3, Mara en F3 y a Lía en G2. El ogro está en la orilla, fuera del mapa. La reja de F2 se acciona desde encima o al lado. El embarque está en C2. Solo se transita por las tablas y por G2 una vez abierta la reja. Se permite compartir casilla y cruzar en diagonal entre tablas, incluso entre D2 y E3. Son el único puente.

1. Al comienzo de cada ronda ambos tiran d6, d8 y d10. En la primera ronda el máster pone un d6 mostrando 6 en E3 y un d8 mostrando 5 en D2. Esas dos casillas caerán al final de la ronda si nadie las asegura. Los héroes solos pueden cruzar antes. Lía solo puede entrar en tablas seguras.
2. Alternad una intervención por persona hasta pasar. Gastad un dado para mover hasta dos casillas, para abrir la reja desde F2 o al lado, o para asegurar una tabla adyacente o sobre la que se está. Asegurar exige igualar o superar el aviso con una cara o con dos propias juntas. Quitad el aviso. Una tabla asegurada ya no recibe aviso en la siguiente ronda. Marcadla con lápiz.
3. Al abrir la reja, Lía entra en F2. Desde su casilla o junto a ella cualquiera puede gastar un dado para conducirla hasta dos casillas contadas desde Lía. Quien la conduce termina sobre la misma casilla. Cada persona elige antes de empezar entre poder conducirla tres casillas por dado o asegurar una tabla desde dos casillas. No hay otras habilidades.
4. Si una tabla cede, tachadla. Quien estuviera encima se salva gastando un dado libre para ir a una casilla legal adyacente. Lía puede salir con quien la llevaba. Sin dado se pierde a quien estaba encima. En la segunda ronda el ogro apunta al embarcadero. Si todavía no han embarcado los tres, poned el d6 en C2 mostrando 6. Hay que asegurar C2 para que zarpe el barco, aunque Lía ya esté allí. Se gana si los tres llegan a C2 antes de la partida del barco al acabar la segunda ronda. Si llegan solo los héroes es una huida con coste.

Esta variante obliga a observar qué ocurre cuando la solución puede ser escapar y bloquear, sin lanzar el dado de arma. Si gusta el problema pero se echa de menos el golpe final, integraría sus avisos en una sala de B. Prueba de legalidad con Bran y Mara. Bran asegura D2 con 5 desde C3. Mara asegura E3 con 6 desde F3. Bran mueve a C2. Mara abre. Con su último dado puede escoltar tres pasos por E3 y D2 hasta C2 si eligió esa especialidad. Si el 6 exigió dos dados, el embarque puede aplazarse a la segunda ronda. Es una prueba de escenario, no una comparación numérica de combate.

## 4. Qué se perdería al simplificar

- **La personalidad del dado.** En el maestro se reconoce la clase por lo que suena en la mano. B iguala las manos para enseñar una vez y usar un juego de dados de rol común. Como contrapropuesta se puede devolver a Bran su d8, d6 y d4. La posibilidad de parar un 6 con un solo dado de la mano inicial cae del 73,96 % al 47,92 %. No es un cambio cosmético. Habría que resolver también el uso simultáneo del d4 de Furia. No lo mezclaría con la primera prueba.
- **El excedente de defensa.** En A el 8 que supera una Presión de 6 puede convertirse en 2 de movimiento o Presión. B pierde esa decisión. Si se echa en falta, probar solo en el Guerrero que superar la cifra con un único dado permita desplazar un paso. Usar el propio dado como recordatorio. Evitar una segunda ventana de contraataque.
- **La diferencia entre armaduras y entre armas ligeras y pesadas.** En B todo el mundo tira un d12. Dos equipos cobran sentido si abren posiciones, protegen a otro o cambian la forma de agrupar. Si al ocultar las ilustraciones nadie acierta qué arma ha usado, probar un segundo perfil de arma antes de ampliar el catálogo.
- **La magia preparada.** El prototipo pone a prueba una decisión de control espacial. El repertorio, gestión de copias, extensión y maná del maestro son una experiencia más rica que queda fuera de esta prueba. Si se quiere recuperar, el primer módulo sería escoger dos efectos antes de entrar en una sala y tachar uno al usarlo. Medir si anticipar la elección resulta divertido antes de añadir Maná.
- **La posición a Toque.** Si un corredor no puede ser defendido con una sola figura por casilla, probad compartir una casilla entre dos aliados a cambio de recibir también ambos el efecto de área. En una segunda prueba diferente, comparad volver al Duelo actual con permitir que una figura detenga el primer paso de una salida cuando paga un dado. El control de zonas puede dominar un pasillo estrecho. No juntéis ambas variantes.
- **El contrajuego del máster.** En las reglas actuales importa decidir si un enemigo gasta su acción para defender. Con ataques anunciados y fijos el director puede convertirse en lector de perfiles. Probar dos intenciones en el jefe y permitir que el máster elija una *antes* del plan del grupo. Preguntarle después qué decisión suya cambió el resultado.

## 5. Qué evidencia me haría cambiar de opinión

Si tras dos encuentros los jugadores comprenden mejor A en papel y echan de menos sus armas, conservaría A y probaría únicamente ayuda y anuncio en pruebas separadas. Si B se entiende pero la ayuda frena todos los lanzamientos, pasaría a ayuda ofrecida antes de tirar y compararía si aún hay ganas de dar un dado. Si todos prefieren C desde el segundo impacto, mantendría Vida lineal y reconsideraría la escala, incluyendo el coste de escribirla en cada enemigo. Si D genera las mejores historias, alternaría objetivos de rescate y combate desde el inicio de la expedición.

La condición decisiva es volver a jugar una vez desaparecida la novedad. Por eso la próxima inversión sería [probar en mesa y registrar las decisiones](pruebas.md), antes de cerrar el maestro o modelar otra ficha.

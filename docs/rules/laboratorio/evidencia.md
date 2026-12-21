# Qué he medido y qué no se puede deducir

[Guía de lectura](README.md) · [Diagnóstico](diagnostico.md) · [Ensayo con personas](pruebas.md)

Hay tres tipos de evidencia. Las partidas de Arcana son un testimonio retrospectivo. Las combinaciones de dados son un recuento exacto condicionado a unas reglas. Los combates son trayectorias de un programa que sigue instrucciones deliberadamente sencillas. No hay aquí entrevistas nuevas con jugadores ni observaciones de partidas humanas del sistema propuesto.

## 1. Comprobaciones sobre el documento actual

Base de cálculo en [maestro.py](maestro.py) y [comparar.py](comparar.py). Dados justos, independientes, con resultados del 1 al número de caras. Las secciones corresponden al [maestro revisado](../maestro-0.2.42-defensa.docx). Se distingue una probabilidad de perder Vida de lo que costaría impedirlo por completo. Un jugador puede aceptar una herida por un motivo excelente.

### La primera tirada puede cobrar dos veces

En §§4.1–4.2 se habla de tirar para la iniciativa y tirar al abrir cada ronda. [submitActionDice](../../../src/features/canvas/combat/canvasCombatState.js) crea los dados de Acción y calcula la iniciativa inicial con los mismos valores. Comparo esa lectura con una primera mano independiente. Gana el héroe en empate contra una criatura. Sin equipo, sorpresa ni ajustes de escenario.

| Clase | Base y reserva | Antes de Iniciativa 6 | Antes de Iniciativa 8 |
|---|---|---:|---:|
| Bárbaro | 2 + mayor de d8, d6, d4 | 85,94 % | 47,92 % |
| Pícaro | 4 + mayor de tres d6 | 99,54 % | 87,50 % |
| Mago | 3 + mayor de dos d6 y d4 | 94,44 % | 55,56 % |
| Guerrero | 3 + mayor de d8, d6, d6 | 97,22 % | 77,78 % |

**El arquero.** Bran tiene CD 7 y el goblin de §11.4.1 dispara con base 3 + d8, sin cobertura ni Amenaza. Si Bran pierde ante Iniciativa 8, las tres caras tienen como máximo 5. Son 100 de sus 192 manos. De esas 100 × 8 combinaciones, 300 disparos no causarían daño y 500 sí. En 400 de los que harían daño basta un dado para evitarlo todo. En 84 hacen falta dos, en 11 hacen falta tres y en 5 ni siquiera bastan los tres.

Entre disparos que dañarían, la proporción que exige dos o más dados o que resulta imposible de anular es **100/500 = 20 %**. Si la mano se tirase aparte una vez perdida la iniciativa, sería **100/960 = 10,42 %**. La diferencia se refiere solo a esa condición. No es el porcentaje de todos los turnos perdidos.

**El ogro.** Contra CD 7, un impacto completo de 4 + 2d8, sin repartir, promedia 91/64 = 1,422 bloques antes de defensa. Si Bran pierde ante Iniciativa 6, las tres caras tienen como máximo 3. De 27 × 64 resultados, 1.493 requieren al menos dos dados o resultan imposibles de anular. Es el 86,40 %. Con mano independiente son 7.614 de 12.288, el 61,96 %. Aquí el denominador incluye impactos que de por sí no harían perder Vida. No he modelado Barrido, Empuje, Conmoción ni el valor futuro de un dado. En el Duelo por adyacencia del Grande, el arma de alcance Cercano pierde los rasgos de resolución según §6.1.

**Por qué probaría separarlas.** Hay una causa común identificable, la misma cara baja. Separar las tiradas conserva la ventaja del Pícaro sin condicionar a la vez la capacidad de cubrirse. También supone una tirada más al empezar. Probaría el cambio solo si en mesa se vive como frustración.

### Por qué acumular puede ser menos atractivo de lo que parecía

En §§4.3 y 7, al iniciar cada ataque se lanza el perfil completo. Un ejemplo limpio es una maza d8 de una mano a distancia válida. Se aísla el daño sin Conmoción, estados ni oposición. Invertimos exactamente las mismas caras de Acción x e y en ambos planes, con el blanco ya a alcance.

- Juntos se cuenta la parte entera de (x + y + d8) / CD.
- Separados se cuentan la parte entera de (x + d8) / CD y la de (y + otro d8) / CD. Los dos d8 son independientes.
- Antes de limitar por Vida, separar da más daño medio en **cada una de las 48 parejas ordenadas de d8 y d6**, para cada CD entre 4 y 8. Ejemplo frente a CD 7 con 6 y 4, la media es 1,875 por separado frente a 1,625 juntos.

El criterio cambia si el objetivo es rematar. Para cada CD, cada par y cada Vida restante de 1 a 5, he comparado la probabilidad de alcanzar esa Vida. Cada situación cuenta una vez. No es una distribución observada de monstruos.

| CD | Mejor separar | Empate | Mejor juntar |
|---:|---:|---:|---:|
| 4 | 141 | 87 | 12 |
| 5 | 123 | 103 | 14 |
| 6 | 93 | 132 | 15 |
| 7 | 75 | 144 | 21 |
| 8 | 57 | 152 | 31 |
| **Total** | **489** | **618** | **93** |

Con dos 2 contra CD 6 y un último bloque, juntar da 7/8 = 87,5 %. Separar da 55/64 = 85,94 %. Con CD 7, 4 y 2, un solo golpe garantiza ese último bloque y dos golpes lo alcanzan el 87,5 %. El enemigo podría gastar su acción para defender un golpe, y el jugador podría ahorrarse el segundo dado si ya remató. Ambas decisiones quedan fuera de esta comparación local. Tampoco se extrapola a armas Pesadas, duales o al Arco con sus restricciones.

**La misma mano con una decisión distinta.** Con la maza d8, el 4 y el 2 contra CD 7, sin defensa ni efectos adicionales, juntar deja entre 7 y 14 de Presión. Separar exige sacar al menos 3 con el primer d8 y al menos 5 con el segundo para quitar dos bloques. Ninguno de los golpes separados puede quitar dos por sí solo.

| Vida que le queda al blanco | Probabilidad de rematar con 4 y 2 juntos | Probabilidad de rematar empezando por el 4 y usando el 2 si hace falta |
|---|---:|---:|
| 1 bloque | 8 de 8 (100 %) | 56 de 64 (87,5 %) |
| 2 bloques | 1 de 8 (12,5 %) | 24 de 64 (37,5 %) |

Con un bloque restante, empezar solo con el 4 permite conservar el 2 en seis de las ocho tiradas iniciales. Se elige entre asegurar la baja y dejar un dado disponible para otra necesidad. Con dos bloques, el segundo lanzamiento de arma pesa más. Esto ilustra el interés de conservar ambas opciones en esta situación. No determina el equilibrio de otras armas.

### ¿Cuánto espacio ocupa una sola decisión de movimiento?

Con los dos pasos gratuitos de §4.3 y un solo Sprint, Bran alcanza al menos 6 casillas en el 85,94 % de sus manos y al menos 8 en el 47,92 %. En recta despejada, con dos Sprint, llega a 8 el 88,02 %. Un tablero de ocho columnas solo tiene siete intervalos entre extremos. Al diseñar una sala pequeña, una carrera basada en el valor entero puede resolverla de golpe. Dos pasos de pago fijos dejan más sitio al terreno y dan trabajo a los unos. Se pierde el placer de una carrera excepcional, que volvería a ofrecer como efecto de una pieza.

## 2. Separar la escala del daño y la decisión de colaborar

Para no favorecer a un sistema cambiando a la vez el arma, aquí **todas** las variantes usan d6 + d8 + d10, comprometen la mayor cara, las dos mayores o las tres, y lanzan un d12 independiente. La fila de múltiplos usa la operación del maestro con esta mano artificial. No reproduce un personaje oficial. Hay 5.760 resultados equiprobables. El objetivo está a dos heridas de caer, con cifra 6. En el caso lineal se le asignan 12 puntos restantes. Sin ayudas, reacciones ni equipo.

| Criterio | Fallar con un dado de Acción | Rematar con uno | Rematar con dos | Rematar con tres |
|---|---:|---:|---:|---:|
| Suma y múltiplos de 6 | 1,74 % | 64,74 % | 89,51 % | 94,36 % |
| Restar a 12 puntos | 0 % | 64,74 % | 89,51 % | 94,36 % |
| Solo caras individuales de 6 o más | 10,85 % | 43,14 % | 54,43 % | 54,43 % |
| Caras o parejas de dos cortas | 1,74 % | 43,14 % | 81,67 % | 88,44 % |

El empate entre suma y lineal en el remate de un único ataque se sigue de la definición. En varios impactos, los restos de la división se pierden y los puntos lineales permanecen. La fila de caras solas hace que un tercer dado nunca cambie este remate con la política de escoger las dos mayores. Es uno de los motivos para conservar las parejas.

### Qué compra un dos

Una cara propia que llegue a la cifra hiere por sí sola. Dos cortas pueden formar una pareja. Cada dado se usa una sola vez. Un aliado en alcance puede completar **un** dado corto libre con un dado de Acción aún disponible. Se puede organizar la mano para dejar el mejor hueco. No añade una herida si no queda un dado propio que completar. Una cara ajena grande solo cubre lo que falta.

| Acción propia contra 6 | Sin ayuda, dos heridas | Con un 2 ya conocido si remata | Ganancia |
|---|---:|---:|---:|
| La cara mayor | 43,14 % | 67,38 % | 24,24 puntos |
| Las dos mayores | 81,67 % | 89,51 % | 7,85 puntos |
| Las tres | 88,44 % | 90,17 % | 1,74 puntos |

Diferencias redondeadas tras restar las fracciones. El 2 no se ha generado gratis. La comparación supone que alguien ya lo tiene, alcanza al rival y está dispuesto a gastarlo. El ataque máximo deja muy poco margen al resto. Del mismo modo, si el objetivo está a una sola herida, el golpe de dos dados más d12 ya remata el 99,10 % de las veces frente a 6. El exceso de inversión es un coste real.

**Comprobación de las parejas.** El algoritmo retira éxitos individuales. Si la menor cara restante no llega con la mayor, no puede aportar. Si llegan, emparejar ambas conserva una solución óptima. Si estaban con otras parejas, los otros dos valores también llegan juntos porque el compañero de la mayor no es menor que la cara más baja. [comparar.py](comparar.py) verifica el máximo y la existencia de una ayuda útil por fuerza bruta. Se cotejan 1.628 configuraciones sin importar orden, de una a cinco caras y cifras 4 a 7. Las caras por encima del umbral se equiparan al umbral para este cálculo. La regla de pareja exacta de equipo se calcula aparte.

## 3. Un combate entero, bajo decisiones programadas

[Escenario y reglas simuladas](muelle.py) · [Lotes y comprobaciones](ensayo.py) · [78 filas de resultados agregados](resultados.csv)

**156.000 trayectorias**, repartidas en 78 condiciones de 2.000 tiradas iniciales y secuencias por condición. Dentro de cada tamaño de grupo, las condiciones se enfrentan a las mismas tiradas posibles para cada asiento y ronda, incluso si se descarta un dado. Por eso hay 8.000 secuencias iniciales distintas en este lote y no 156.000 muestras independientes. Se usaron semillas distintas en la fase de exploración y se mantuvo el registro completo del lote de comparación, incluidas las variantes que salieron mal.

### Qué juega el programa

- Cuadrícula de 8 × 6, pilares sólidos en D2 y D5, centros visibles salvo contacto con el pilar, diagonales de un paso sin cortar la esquina del pilar. Las figuras bloquean ocupación y tránsito por su casilla, no la visión. Héroes en B3, B4, B2 y B5 según tamaño de grupo, con Vida 6 y alternando alcance 1 y alcance de 2 a 4. Un solo héroe juega de cerca por defecto.
- Ogro en E3, cifra 6, Vida 2 + 2 por héroe, movimiento 2, alcance 1, pérdida 3. Si hay dos héroes se añaden Arco en G4 y Lanza en E4, ambos con cifra 5, Vida 3, movimiento 2 y pérdida 2. Sus alcances van de 1 a 4 y de 1 a 2. El tercero añade Cuchillo en F1, cifra 4, Vida 2, movimiento 3 y alcance 1. El cuarto añade Honda en F6, cifra 5, Vida 3, movimiento 2 y alcance de 1 a 3. También causan 2. Son perfiles experimentales, más pequeños que los del maestro.
- En ese orden, cada rival elige entre los héroes con menos amenazas, al más próximo en casillas. Empate, menos Vida y luego asiento inicial. Al resolver tras el grupo, se desplaza lo mínimo para poder atacar al blanco anunciado. Si resulta imposible se acerca. Empata por coordenada alfabética y fila. Si la víctima cayó, pierde la intervención. No cambia de blanco en secreto.
- Cada héroe camina hasta dos casillas antes del ataque. Paga el dado menor para avanzar dos más si de otro modo no atacaría. Si la retirada tras el golpe reduce el peligro estimado, puede pagar un dado para mover hasta dos. Con una sola amenaza prefiere guardarse una defensa válida. Evalúa esa amenaza con las posiciones alcanzables al principio de la ronda. Es una aproximación. Cuando actúan los enemigos, el programa recalcula el camino real desde la posición actual.
- Elige primero rivales con hasta dos de Vida, después baja el peligro propio y prioriza quitarse de encima al agresor, una Vida baja y un recorrido corto. Conserva dados para una defensa si la puede pagar y sigue pudiendo golpear, excepto ante un posible remate de esa misma amenaza. Compromete hasta dos dados altos de los demás, o solo uno si al objetivo le quedan hasta dos de Vida. Ante el ataque defiende con un dado o una pareja, priorizando menor número de dados y menor suma. El estado se recalcula entre ataques.
- En la pauta de referencia, si hay una ayuda que **remata**, elige el menor dado útil entre participantes que alcanzan al enemigo. Antes de que su propietario actúe no pide su último dado. Es una pauta de los agentes simulados. Las personas pueden decidir otra cosa.
- En cuatro rondas debe quedar el muelle libre y al menos un héroe en pie. Si quedan ambos bandos se registra «límite». Si nadie del grupo sigue en pie, «derrota». Se para al alcanzar el primer desenlace. Los porcentajes de caída cuentan partidas con al menos un héroe caído. La pérdida de Vida suma la de **todo el grupo**.
- Sin clases, Furia, objetos, barreras mágicas, curación, levantamientos, progresión, incertidumbre de información, ayuda verbal ni errores al mover piezas. En una partida humana se elige el orden. En el ensayo se fija para poder aislar cuánto importa. La prioridad de un agente puede ser torpe y su movimiento puede perjudicar a otro.

### Qué cambió en la pareja del muelle

| Política de ayuda | Muelle libre | Llegó el límite | Derrota | Al menos una caída | Vida perdida | Ayudas medias |
|---|---:|---:|---:|---:|---:|---:|
| Nunca | 46,95 % | 53,05 % | 0 % | 1,50 % | 1,82 | 0 |
| Solo remate con el criterio anterior | 82,15 % | 17,85 % | 0 % | 8,45 % | 2,79 | 1,25 |
| Siempre que aumente el daño útil | 87,70 % | 12,05 % | 0,25 % | 20,25 % | 4,63 | 2,87 |

La segunda política mejoró el resultado respecto de la primera en 726 pares de partidas y lo empeoró en 22. Diferencia neta de 704 entre 2.000, 35,2 puntos porcentuales. Dar siempre mejoró 241 desenlaces frente al remate y empeoró 130. Se ganaron 5,55 puntos de despeje, mientras que las partidas con caídas aumentaron 11,8 puntos. El orden inverso deja despejes de 66,55 %, 85,20 % y 94,95 %, respectivamente. El tamaño de la ventaja cambia incluso con el mismo mapa. Es una razón para que la ayuda siga siendo voluntaria.

**¿Se usó el dos?** En el 21,0 % de las partidas de referencia con dos personajes se prestó un 1 o un 2 al menos una vez. Hubo alguna ayuda en el 81,4 %. Los números bajos no son siempre protagonistas. El programa selecciona el menor dado válido, por lo que este 21 % tampoco es una predicción de lo que elegirá una mesa.

**¿Y la defensa?** Sin cambiar la regla de ayuda, un agente que invierte hasta tres dados sin proteger una parada de antemano despeja el 80,4 %, pero pierde 7,52 de Vida entre ambos y sufre alguna caída el 42,9 %. Uno que usa únicamente una acción de ataque y prioriza cubrirse despeja el 34,7 %, pierde 1,64 de Vida y sufre alguna caída el 3,1 %. Falta medir con personas qué riesgo aceptarían según lo que venga en la sala siguiente.

### El orden y la misión cambian el resultado tanto como las cifras

- **Cuándo mover al enemigo.** Si primero se coloca y después espera quieto para golpear, en el 95,4 % de las pruebas de dos nadie sufre daño. Si anuncia a quién perseguirá pero se mueve al resolver, ese valor baja al 20,9 %. Ambas políticas muestran intención. Una es adecuada para un golpe de área sobre casilla fija y otra para un perseguidor. Diferenciar las dos en voz alta.
- **Repartir los blancos.** En una configuración alternativa para dos, Cuchillo sustituye a Lanza. Elegir primero opciones alcanzables y después concentrarse según coste de movimiento deja un 13,1 % de despejes y alguna caída en el 98,2 %. Entre los mismos blancos alcanzables, favorecer a los que tienen menos amenazas da un 80,1 % de despejes y alguna caída en el 11,95 %. Con Lanza, la diferencia de despejes de esas dos pautas es pequeña y apunta al otro lado. El problema aparece por la combinación de posición, alcance y prioridades.
- **Reloj.** Para el grupo de dos, el 24,7 % termina en tres rondas, el 82,15 % en cuatro y el 96,3 % en cinco. Cambiar una sola ronda altera mucho lo que significa llegar a tiempo. En una prueba de enseñanza dejaría acabar la pelea si el grupo lo desea y anotaría qué se perdió al salir el barco.

| Héroes | Despeje en cuatro rondas | Despeje sin ayuda | Alguna caída | Ningún daño sufrido | Turnos de héroe medios |
|---:|---:|---:|---:|---:|---:|
| 1 | 94,20 % | No aplica | 2,05 % | 74,95 % | 3,05 |
| 2 | 82,15 % | 46,95 % | 8,45 % | 20,90 % | 7,02 |
| 3 | 96,75 % | 82,10 % | 2,45 % | 56,35 % | 9,95 |
| 4 | 99,35 % | 95,35 % | 4,15 % | 51,95 % | 12,92 |

**La sala no está equilibrada para todos los tamaños.** A cuatro se ganan casi todas las pruebas sin colaboración y la iniciativa inversa cambia la pérdida media de Vida de 1,58 a 5,38. Un único porcentaje de victorias escondería esa diferencia. Para una persona, el interés se desplaza a la posición y a lo que decide arriesgar por la misión. La ayuda voluntaria desaparece. Una persona que busque la parte cooperativa puede llevar a dos personajes con dos juegos de dados.

## 4. Intento de mejorar la sala sin engordar al ogro

[Programa de los tornos](tornos.py) · [35 condiciones](tornos.csv) · 70.000 trayectorias adicionales. Un lote distinto de 2.000 secuencias por tamaño de grupo, emparejadas entre variantes. El control de este lote tiene por eso una cifra ligeramente distinta de la anterior.

Se añaden dos tornos en las filas 1 y 6 de la misma columna. Hay que gastar un dado en cada uno desde encima o al lado, además de despejar el mapa en cuatro rondas. Se asignan los héroes de las dos salidas exteriores, o ambos si solo hay dos. Dan prioridad al torno. Se reasigna su tarea si caen. En «directo» corren si pueden llegar. En «camino» evitan correr hacia el torno hasta la ronda tres. Para elegir ruta usan distancia mínima sobre el mapa sin cuerpos, con las posiciones legales del turno limitadas por los cuerpos reales.

| Grupo y objetivo | Completa por orden inicial | Por orden inverso | Hay ayuda en orden inicial | Vida perdida en orden inicial |
|---|---:|---:|---:|---:|
| Dos, sin tornos | 83,65 % | Sin medir | 79,75 % | 2,68 |
| Dos, G1 y G6, directo | 50,05 % | Sin medir | 38,10 % | 5,63 |
| Tres, sin tornos | 96,55 % | 98,60 % | 74,50 % | 1,57 |
| Tres, G1 y G6, directo | 93,85 % | 91,20 % | 59,90 % | 2,95 |
| Cuatro, sin tornos | 99,55 % | 99,20 % | 72,20 % | 1,70 |
| Cuatro, G1 y G6, directo | 97,25 % | 99,40 % | 85,65 % | 5,72 |
| Cuatro, H1 y H6, directo | 90,15 % | 74,10 % | 73,60 % | 3,94 |
| Cuatro, H1 y H6, camino | 89,10 % | 74,45 % | 78,75 % | 2,91 |

El caso más raro se conserva en el CSV. Con dos personajes y tornos en D1 y D6, se activan los dos en el 100 % y solo el 10,10 % despeja a tiempo. Acercar un objetivo a las salidas puede desviar la primera ronda entera alrededor de pilares. El programa antepone esa tarea incluso si estratégicamente debería esperar. Sería engañoso culpar solo a la dificultad del mapa.

**Decisión de prueba.** Sin tornos al aprender. Con tres o cuatro, probar G1 y G6 para rescatar a la tripulación como objetivo adicional. H1 y H6 quedan para una mesa que quiera probar qué cambia al repartirse los turnos. No escalar por distancia sin ver si el grupo lo resuelve de una forma que el programa no contempla. En papel anotaría por separado si salvaron a la gente, si despejaron y si los jugadores se dieron una razón para coordinarse. Solo la conjunción de los dos primeros cuenta en la columna «Completa».

## 5. Qué cuesta y qué cambia comprar una pieza

[comercio.py](comercio.py) enumera los resultados locales. Son pruebas de oportunidades, sin campañas inventadas. La tabla compara **exactamente** las mismas manos. Se comprometen los dos dados más altos contra 6 y se tira d12. El d4, cuando aparece, se añade al grupo y puede costar 1 de Vida si muestra 1. Se elige primero el mayor daño, después si hay pareja propia y después la exactitud. No hay ayuda. Se ignoran remates, exceso de curación y el coste futuro de protegerse.

| Equipo y decisión | Daño medio bruto | Alguna pareja propia | Al menos tres heridas |
|---|---:|---:|---:|
| Sin ventaja del arma | 1,966 | 37,19 % | 15,80 % |
| Con Crisol | 1,966 | 67,33 % | 15,80 % |
| Con Furia | 2,321 | 65,89 % | 40,58 % |
| Con Crisol y Furia | 2,321 | 91,47 % | 40,58 % |
| Mandoble | 2,076 | 37,19 % | 22,01 % |
| Mandoble y Furia | 2,667 | 65,89 % | 63,64 % |
| Mandoble, Crisol y Furia | 2,779 | 91,47 % | 69,87 % |

**El Crisol no aumenta por sí solo el daño del arma normal.** Bajar una cara del d12 que ya ha alcanzado la cifra a un punto por debajo permite recuperar esa misma herida formando pareja con un dado corto. Abre así una oportunidad de curación o fuego. La diferencia entre 37,19 y 67,33 % mide esa oportunidad, sin suponer que haya Vida que recuperar o un segundo blanco. Es justo la clase de objeto que puede ser interesante sin añadir otro +1.

**Prueba de abuso.** Si el Colmillo curase siempre que se produce una pareja, Crisol más Furia permitiría intentar curarse casi en cada golpe, frente a una pérdida esperada de 0,25 de Vida por el d4. La combinación podría convertir al último enemigo en una fuente de curación. Por eso en la versión jugable el Colmillo requiere que al comenzar el golpe al adversario le queden al menos dos de Vida y exige una pareja propia que le quite Vida. No cura por daño secundario. Se limita la duración de cada escena. Probaría el combo antes de recortarlo más. Una herida de Furia se paga antes de esa curación y un personaje caído no se cura así.

**El pago más alto no es siempre el mejor.** Contra 6 y sin Furia, con el mandoble e idéntico coste de dos dados, comprometer 6 y 4 produce 2 heridas de media y 91,67 % de remate si faltan dos. Comprometer 4 y 2 produce una pareja exacta que activa la ventaja del mandoble, 31/12 de media y 100 % de remate. El 6 sigue disponible para parar. Con un hacha y el rival a una herida quizá convenga solo el 6 y dejar 4 y 2 para una parada exacta que active las espinas.

**La defensa como construcción.** Frente a 6 y un atacante adyacente, conservar un d6 y un d8 independientes al azar permite parar con uno o dos en el 79,17 % de los casos. Un pago exacto es posible en el 37,50 %. Con el Peto, que puede rebajar una cara en un punto, en el 56,25 %. No aumenta la probabilidad de parar con estos dados. Cambia la posibilidad de devolver el golpe con la Rosa de hierro. En juego los dados guardados dependen de la decisión anterior, por lo que estos porcentajes son una referencia sin selección.

### La prenda y el precio de la flexibilidad

Un corredor abierto explica por qué no dejaría la funda en prenda indefinidamente. Cada número es el mínimo de dados de Acción necesarios para golpear ahora, incluyendo el pago del golpe, la carrera y el posible cambio. Se presuponen dos pasos gratis y espacio para retroceder. Se ignoran los rasgos, las amenazas y el valor de terminar en una casilla mejor.

| En mano y en funda | A 1–3 | A 4–5 | A 6 | A 7 | Encerrado junto al enemigo |
|---|---:|---:|---:|---:|---:|
| Hacha y arco | 1 | 2 | 2 | 3 | 1 |
| Solo hacha | 1 | 2 | Imposible | Imposible | 1 |
| Arco y hacha | 1 | 1 | 1 | 2 | 2 |
| Solo arco | 1 | 1 | 1 | 2 | Imposible |

En demasiadas posiciones, renunciar al segundo equipo no cuesta nada a corto plazo. En la tienda 3 se paga 1 y se entrega la funda para probar una alhaja de 4. En la tienda 6 recuperas la funda. Si pagas 3 te quedas la alhaja. Si la devuelves, se pierde el oro de prueba. Si alguien entrega siempre la funda sin importarle si recupera el equipo, eliminaría este contrato y pasaría a un alquiler sencillo. Qué dos conjuntos se han preparado, la posición y las amenazas importan más que contar combinaciones teóricas.

### ¿Hay motivo para escoger caras bajas o se juega solo?

[concentracion.py](concentracion.py) enumera las 480 manos de d6, d8 y d10. En cada mano compara los tres pagos de dos dados posibles por su **media antes de tirar** el d12 y, si corresponde, el d4 adicional. En empate elige el dado libre mayor. Cuando una pareja tiene algún resultado que mejora la media, el jugador podría no ver esa oportunidad durante una partida. Mido si la posibilidad existe.

| Dos Acciones sobre un rival de cifra 6 | Daño por golpe | Conserva una cara de 6 o más | Elige valores diferentes de los dos mayores |
|---|---:|---:|---:|
| Mandoble, dos mayores sin comparar | 2,076 | 3,125 % | 0 % |
| Mandoble, elección por media | 2,206 | 12,50 % | 27,92 % |
| Mandoble y Crisol, elección por media | 2,287 | 12,50 % | 39,79 % |
| Mandoble y Furia, elección por media | 2,707 | 13,54 % | 25,21 % |
| Mandoble, Furia y Crisol, elección por media | 2,812 | 5,00 % | 22,92 % |

Hay una oportunidad interesante con el mandoble sencillo. Sin cambiar el coste, 134 de las 480 manos llevan a un pago diferente. En algunos casos lo que mejora es la cara que se guarda. La mayor media del daño con Furia y Crisol **reduce** la frecuencia con que este criterio guarda una parada completa respecto al mandoble con Furia. No sabemos si un jugador querrá renunciar al daño para conservarla.

### Intentar romper a la jefa antes de imprimir más enemigos

Gruna tiene 6, 11, 16 o 21 de Vida. Se estudian dos rondas completas **ya en contacto**, una ofensiva por persona y vuelta. Convolución exacta de las distribuciones anteriores. Las cadenas tensas restan una herida por ronda a la suma del grupo, hasta cero. También pruebo una hipotética protección de dos, ausente del cuaderno. No hay ayudas, coste de llegar, curación, caída, movimiento de Gruna, objetivos alternativos ni ataques rivales. Se omite la herida propia del d4 porque solo se mide el daño saliente.

| Grupo | Romper toda su Vida en dos rondas sin protección | Con la protección del cuaderno | Si absorbiera dos |
|---|---:|---:|---:|
| Dos Bárbaros, mandoble, Furia, Crisol y dos dados elegidos | 72,66 % | 17,38 % | 0,44 % |
| Cuatro con lo mismo | 84,84 % | 51,56 % | 14,86 % |
| Cuatro con lo mismo, apostando los tres sin defender | 99,20 % | 95,66 % | 83,45 % |
| Cuatro distintos, pagos de dos | 6,74 % | 0,33 % | 0 % |

Para el grupo mixto se usa un Bárbaro con el conjunto completo de la primera fila, un mandoble sin Furia ni alhajas y dos atacantes con los dos dados más altos sin ventajas. Todas las filas son una prueba de potencia local bajo condiciones fijadas. «En dos rondas» no incluye llegar desde B hasta F, y lo normal es que los cuatro que se lanzan sin defensa reciban consecuencias. La partida dura hasta cinco rondas y se puede ganar hablando. No son probabilidades de victoria.

**Qué probaría.** El monopolio de una clase es el fallo a buscar. Preguntaría si alguien quiere dejar de jugar su favorita para poder cooperar en este final. Antes de endurecer una cadena para todos, daría a otro personaje una oportunidad de resolver una parte de la misión que no compita con ese golpe. Si el grupo de cuatro quiere reventar a Gruna a costa de quedar totalmente expuesto durante la preparación, también me interesa dejarle intentarlo.

## 6. ¿Hace falta reemplazar el combate para que importe el dos?

**Primer control.** [puentes.py](puentes.py) mantiene la mano de Bran del maestro. Conserva los dados más altos de d8, d6 y d4. Elige antes de ver la tirada independiente del arma. Hay un solo ataque en alcance y sin defensa disponible. Los bloques restantes son dos en los tres casos. El segundo cálculo solo cambia si se puede completar el siguiente múltiplo con un 2 ajeno, sin volver a tirar ni disparar efectos. Presupone que ese 2 existe y que su portador ve al objetivo, llega y quiere usarlo.

| Golpe | Casos equiprobables | Remata sin ayuda | Remata con la opción del 2 | Cambio en puntos |
|---|---:|---:|---:|---:|
| Maza d8, una Acción, ogro CD 7 | 1.536 | 10,68 % | 29,75 % | +19,08 |
| Maza d8, dos Acciones, ogro CD 7 | 1.536 | 46,09 % | 67,58 % | +21,48 |
| Hacha d6, dos Acciones, ogro CD 7 | 1.152 | 33,68 % | 58,07 % | +24,39 |
| Maza d8, dos Acciones, goblin CD 4 | 1.536 | 94,79 % | 98,96 % | +4,17 |

El ejemplo central se puede revisar con un lápiz. Sumad las dos caras más altas y el d8 de la maza. Hay 708 sumas de 14 o más y 330 de 12 o 13. El primer grupo ya remata. El segundo puede hacerlo con el 2. Así salen 708/1.536 y 1.038/1.536. Las diferencias se redondean al final. El 23,70 % que también imprime el programa incluye las ocasiones en las que el 2 permite la **primera** herida sin acabar con el objetivo. La cifra del cuadro exige que caiga.

### ¿Dónde queda el máster si el ogro todavía puede defenderse?

En el apartado 5 del maestro, un enemigo que conserva su acción principal puede gastarla para restar el perfil defensivo completo, sin Base. El ogro de §11.4.3 tiene 2d8. Por tanto **46,09 % y 67,58 % son cifras contra un ogro ya expuesto**. No las usaría para anunciar la potencia de una clase.

He hecho el cálculo de nuevo en [respuesta.py](respuesta.py). Mismos dos bloques restantes, CD 7, maza, dos dados altos de acción de Bran, sin modificadores y Mara en alcance con un 2 disponible. Hay 1.536 × 64 = 98.304 ramas ponderadas por igual por política. Las tiradas de defensa que no llegan a usarse se cuentan para mantener el mismo denominador. Mara paga cuando remata. Los resultados «vivo con acción» y «cae» son excluyentes. También puede vivir y haber gastado la acción.

| Orden y conducta del ogro con acción disponible | Cae | Se defiende | Mara paga | Vive con acción |
|---|---:|---:|---:|---:|
| Sin ayuda. Solo se cubre de un golpe letal. | 2,14 % | 46,09 % | 0 % | 53,91 % |
| Puede entrar el 2 al final. El ogro solo mira la tirada de Bran. | 27,42 % | 46,09 % | 25,28 % | 32,42 % |
| Puede entrar el 2 al final. El ogro prevé la ayuda y se cubre si podría morir. | 5,94 % | 67,58 % | 3,79 % | 32,42 % |
| Mara paga antes si completa el remate. El ogro ve el pago y se cubre del golpe letal. | 2,14 % | 67,58 % | 21,48 % | 32,42 % |

¿Por qué importa? Con Presión 12, Mara puede llegar a 14. Si el máster teme esa ayuda, el ogro gastará la acción en protegerse. Incluso el mínimo de 2d8 deja la Presión en 10 o menos. El 2 ya no remata y Mara lo conserva. La posibilidad de prestarlo ha cambiado la decisión del máster sin gastar nada. En la última fila solo se paga antes si la suma iba a completar el segundo bloque. El ataque queda en 14 y el ogro resta al menos dos. No se repite el pago después.

**Decisión provisional.** En la primera prueba del maestro, ofrecer ayuda únicamente si al empezar el ataque el enemigo ya había empleado su acción principal y no puede defenderse. Para un rival que todavía conserva la acción, aplicar el procedimiento antiguo. Si el primer ataque lo fuerza a cubrirse, el siguiente ya puede recibir apoyo. Se conserva así una decisión de preparación y se evita calcular en cada defensa qué harán otros tres jugadores. El coste es que un grupo que siempre actúe antes que los monstruos quizá apenas vea oportunidades. Anotad esa frecuencia antes de generalizar.

Esta es una prueba de sensibilidad a dos políticas de dirección, sin modelo de comportamiento humano. Tener acción tampoco garantiza llegar al objetivo o atacar. No asigno una probabilidad a la intención del máster. El excedente puede afectar a Bran, pero no cambia si este golpe derrota al ogro. No se están evaluando los demás efectos fuera de ese golpe.

### ¿Habrá ocasión de hacerlo fuera del tutorial?

**Ensayo de disponibilidad.** Para ser honesto con la escena de Mara, he quitado dos facilidades de la demostración. En [disponibilidad.py](disponibilidad.py) Mara usa la reserva del Pícaro y conserva los tres d6. Bran usa las dos Acciones más altas y una maza d8. El ogro de iniciativa 6 tiene dos bloques restantes y ambos héroes lo ven a su alcance. Solo contamos las veces en que el apoyo **cambiaría que cayese ese ogro**. El divisor incluye también todas las aperturas en que faltan las condiciones. No cuenta cualquier ayuda que haga un punto de daño.

| ¿Qué hace que se le pueda ayudar? | El ogro está expuesto | Si Mara tuviera siempre un 2 | Que tenga un 2 y sirva | Que tenga alguna cara suficiente |
|---|---:|---:|---:|---:|
| Se construye la posición con el ogro ya sin acción | 100 % | 21,48 % | 9,05 % | 43,17 % |
| Solo ha gastado la acción si fue antes. Iniciativa y mano coinciden | 14,06 % | 2,54 % | 1,07 % | 7,68 % |
| Lo mismo separando iniciativa y mano | 14,06 % | 3,02 % | 1,27 % | 6,07 % |

Con la tirada compartida, para que el ogro actúe antes, ninguna cara de Bran puede pasar de 3. De las 1.536 combinaciones de Bran y su maza, quedan 216. De estas, 23 dan 12 de Presión y 16 dan 13. La mano de Mara contiene algún 2 en 91 de sus 216 resultados. El producto **39/1.536 × 91/216** produce el 1,07 %. Un 3 o un 4 también pueden cubrir lo que falta. Si un 5 o un 6 se gastan a propósito, aparecen remates desde una Presión mucho menor. Al comparar todas las caras la correlación cambia de signo. Salir tarde con una mano débil ofrece más oportunidades a quienes quieran arriesgar un dado alto.

La segunda y la tercera fila aíslan un caso artificial. El ogro usa su acción cuando le toca sin modificar las manos de los héroes. Por ejemplo, ha corrido para llegar. Nadie lo ha forzado a gastar la acción al defenderse y no ha reaccionado a otro aliado. Si recibimos golpes, usamos un dado para llegar, no vemos al objetivo, actuamos dos veces o atacamos a otro tipo de rival, cambia la cuenta. Un aliado puede preferir guardarse el dado. Ninguna fila mide la frecuencia a lo largo de una sala real.

**Qué cambia en mi propuesta.** Prepararía la situación para enseñar el gesto. Después jugaría un encuentro libre sin forzarla. Por cada ataque basta una raya si el enemigo ya estaba sin acción, otra si una cara ajena realmente podía completar un bloque y un círculo si se ofreció. Si el primer recuento es bajo, probar en otra sala el combate B, donde la ayuda no espera a que se gaste una acción enemiga. Si el segundo es alto y el tercero casi nulo, preguntar qué otra cosa querían hacer con el dado antes de facilitar aún más la ayuda. Un rechazo deliberado también puede ser una buena decisión.

### Control del mismo combate con corrección propia

**Segundo control.** El aliado quizá solo esté proporcionando un seguro. ¿Qué ocurre si puede hacerlo el atacante solo? [Resultados de 48 condiciones](puentes.csv), 2.000 secuencias por grupo, emparejadas entre reglas, 96.000 trayectorias adicionales. Todos usan las manos, los perfiles, el ritmo y la escala de Vida **del muelle B**. La variante de suma solo importa la operación de los múltiplos y su resto. No lleva los dados, la iniciativa, la defensa ni las clases del maestro. Comparo la probabilidad simulada de despejar el mapa en cuatro rondas.

| Héroes, orden y operación | Sin ayuda | Aliado en alcance | Atacante con su propio dado | Cualquier aliado sin medir |
|---|---:|---:|---:|---:|
| 2, normal, parejas | 50,40 % | 82,40 % | 84,20 % | 82,40 % |
| 2, inverso, parejas | 67,55 % | 86,40 % | 91,40 % | 89,45 % |
| 3, normal, parejas | 82,10 % | 96,95 % | 98,60 % | 98,40 % |
| 4, normal, parejas | 95,60 % | 99,55 % | 99,90 % | 99,95 % |
| 4, inverso, parejas | 94,65 % | 99,15 % | 99,50 % | 99,55 % |
| 2, normal, suma | 94,05 % | 99,00 % | 98,90 % | 99,00 % |

En las tres columnas de corrección solo se paga si remata. Se usa el menor dado suficiente, sin quitar el último a quien aún no ha actuado. En la columna propia el atacante está ya en su turno. Ninguna estrategia anticipa ese gasto al decidir cuántos dados comprometer de entrada. «Sin medir» también prescinde de línea de visión. El efecto simulado del alcance no se puede interpretar como una medida directa del valor del posicionamiento para personas reales.

**Lectura de diseño.** Los porcentajes altos no identifican la mejor regla. En pareja, el seguro propio funciona al menos tan bien en estas secuencias. Además, con cuatro en orden inverso, permitir una ayuda sin posición sube muy poco la frecuencia de completar el mapa y la proporción con alguna caída pasa de 11,20 % con alcance a 22,90 % sin él. Hay más manos a las que quitar la defensa. Si Mara no está tomando decisiones interesantes, no basta con que el grupo gane a menudo para justificar pedirle un dado.

El efecto de sumar sobre las nuevas escalas es demasiado grande para convertirlo en un sustituto directo. A la inversa, el beneficio de salvar una tirada del maestro ya es apreciable con la maza. **Primero probaría A con ayuda y luego, por separado, la regla de parejas.** La página 19 del cuaderno propone los gestos. Comparad también la voz del dueño del dado y la del que inició el ataque.

## 7. Lo que cambia al mover dos obstáculos

[planos.py](planos.py) comprueba por búsqueda en anchura que todas las casillas de suelo de los tres mapas están conectadas y que los puestos son legales. Coteja la visibilidad exacta entre centros con el cálculo del muelle para sus 46 × 46 parejas de casillas, incluidas las diagonales que tocan una esquina. Verifica los caminos con y sin los ocupantes iniciales. La prueba cuenta pasos y posiciones, sin simular el daño de la expedición.

| Terreno | Suelos conectados | Casillas de tiro contra E3 desde B4 con 0, 1 o 2 pasos | Una consecuencia |
|---|---:|---:|---|
| Muelle | 46 | 8 | B4 ya tiene tiro. |
| Salmuera | 44 | 2 | Con las demás figuras quietas, solo A2 y A3. Hacia atrás también se gana alcance. |
| Remache | 42 | 8 | El agua deja ver, aunque a pie corta las rutas laterales. |

Para esa columna hay cuatro héroes y las cinco figuras rivales iniciales. Los cuerpos detienen el movimiento, no la vista. En Salmuera, sin cuerpos bloqueando, abrir la urna de F3 desde al lado y llevarla a B3 requiere respectivamente 6, 7, 6 u 8 pasos desde B3, B4, B2 y B5. Caben en cuatro rondas a dos pasos, con el dado para el mecanismo y respetando cuándo se puede mover. Con el ogro y el lancero ocupando el centro puede convenir despejar, correr, retirarse o rodear por el sur.

**Una decisión descubierta al comprobar el mapa.** En Remache con dos a cuatro héroes y los ocupantes iniciales quietos, ninguno puede operar G1 ni G6. Si sale el ogro de E3 o el lancero de E4, los trayectos vuelven a existir. El grupo puede provocar esa salida. Otra opción es gastar la Llave de la sala 2 para secar D1 en el rescate. Con cuatro héroes, B2 → C1 → D1 → E1 → F2 basta para actuar sobre G1. Si llevas la Llave al final, una cadena de Gruna se afloja automáticamente. Esta diferencia de recorrido sí tiene una prueba geométrica, su atractivo y dificultad no.

La hoja de resultados de tornos de la sección 4 usa **el muelle**, dos tornos y obligación de acabar con todos. La sala 7 de Remache permite terminar al completar el rescate, incluso si queda un enemigo en pie. Para uno y dos héroes se exige un solo torno. No trasladéis a la ruta los porcentajes de esa prueba.

## 8. ¿Qué ocurre si el dado más grande vuelve a la mano?

En la [prueba al dorso del cuaderno](publicados/Velada-Cuaderno-de-juego.pdf#page=21) la persona elige qué dado de su juego de rol no tira hasta haber comprometido sus acciones. Funciona con d6, d8, d10 y d12. El d4 y el d20 no intervienen. Un solo cambio frente a B. Los dados de Acción son ahora los tres restantes. Esta versión mantiene el número de piezas, deja una elección visible y protege la información ya revelada. Nunca se cambia un dado después de tirar.

**El mapa obliga a escoger a qué renunciar.** Dos instantes sobre la misma pasarela, jugados por separado. Sin clase, rasgos de equipo, Furia, heridas en cadena, ayuda ajena ni reacción que cambie la posición. Se conserva el libre desplazamiento de dos casillas y el pago adicional de un dado por dos más.

1. Desde B3 hay que llegar a F3, abrir el torno de F4 y rematar al ogro de G3 con dos heridas. Correr y abrir consumen dos dados. Para causar dos heridas con una sola Acción y el arma, ambas caras tienen que ser de 6 o más.
2. Desde D3 basta caminar gratuitamente. Hay que abrir, herir una vez y detener un ataque de 6. El ogro tiene tres de Vida. Con una Acción y el arma nos aseguramos de que seguirá en pie, por lo que habrá que parar con el tercer dado.

[reparto.py](reparto.py) recorre las **5.760 combinaciones** de d6 × d8 × d10 × d12 en cada reparto y usa dos métodos independientes para comprobar los dos retos. Para el primero se conserva la mayor Acción para atacar. Para el segundo se aparta la mayor si alcanza 6, se paga el torno con la menor y se golpea con la intermedia. Reservar aquí significa que el jugador decide conservar esa cara en su mano en esta situación. No hay que marcarla ni comprometerse antes de que el enemigo ataque. La selección de la mano nunca consulta la cara oculta. La comprobación alternativa enumera todas las parejas legales de defensa y pago antes de cada posible resultado del arma.

| Se deja para el final | Rematar desde B3 | Herir y parar desde D3 | Solo una Acción para el golpe y un 2 ajeno disponible para rematar | Hacer dos heridas con dos Acciones y parar con la otra |
|---|---:|---:|---:|---:|
| d6 | 14,50 % | 79,17 % | 45,19 % | 39,50 % |
| d8 | 30,99 % | 75,87 % | 56,75 % | 39,50 % |
| d10 | 39,15 % | 72,57 % | 63,32 % | 39,50 % |
| d12 | 43,14 % | 69,27 % | 67,38 % | 39,50 % |

Las dos últimas columnas son controles adicionales. En la tercera se mantiene el recorrido de B3, pero hay un aliado a alcance dispuesto a dar un 2. La cuarta elimina la carrera y el torno. Se pretende herir dos veces a un rival de al menos tres de Vida y detener su respuesta. No se aplica ninguna otra ventaja. Todas las cifras son oportunidades con dados justos. No son las tasas de éxito de jugadores.

### Una simetría útil y un peligro

- **Gastar todo.** En cualquier reparto, invertir las tres Acciones acaba poniendo los mismos cuatro dados en la mesa. Frente a 6 dan **2,2885 heridas de media** en todos los casos. Se conserva cada resultado posible, más allá de la media. Tener más información antes puede cambiar la voluntad de apostarlo todo, aunque no cambie lo que produce el mismo conjunto una vez comprometido.
- **Dos heridas y una parada.** Si cuatro dados pueden formar tres grupos de al menos 6, necesariamente al menos dos dados llegan por sí solos. Como solo un dado está oculto, al menos uno debe estar en la mano. Se conserva el mayor para parar. Las otras caras aún permiten causar dos heridas. A la inversa, conseguir ambas cosas exigiría esos tres grupos. Así se explica la igualdad del 39,50 %. Con distinta cifra de ataque y defensa, esta prueba ya no basta.
- **Cuando el equipo modifica el dado.** Si la regla del Crisol se aplicase al dado elegido para el arma, la posibilidad de tener pareja propia con todos los dados pasaría del 69,84 % con d6 al 88,39 % con d12. No se han aplicado otras ventajas ni efectos de clase. El resultado depende del criterio de preferir daño y después presencia de pareja. Para el primer ensayo retirad la tienda. Si se incorporan objetos, hay que volver a evaluar el Crisol y el Salmo antes de fijar la redacción.

### ¿Ofrecer dos posibilidades o las cuatro?

Para comprobar que las intermedias no están dominadas por una sola, supongamos que escogemos **una vez a ciegas**, antes de saber qué reto saldrá. El éxito de cada reto vale lo mismo. Si la fracción de primeros retos es p, la opción se valora como p por su éxito en el primero más el resto de la probabilidad por su éxito en el segundo. No es una estimación de la frecuencia de estas escenas en juego real.

| Cuánto se repite el reto de remate | d6 | d8 | d10 | d12 |
|---|---:|---:|---:|---:|
| 10 % | **72,70 %** | 71,38 % | 69,23 % | 66,66 % |
| 25 % | 63,00 % | **64,65 %** | 64,21 % | 62,74 % |
| 40 % | 53,30 % | 57,92 % | **59,20 %** | 58,82 % |
| 50 % | 46,83 % | 53,43 % | 55,86 % | **56,21 %** |

Los cortes matemáticos son 1/6, 19/66 y 19/42. Hay un tramo para cada opción. En las dos filas del medio, la ventaja sobre la siguiente opción es menor de medio punto porcentual. Esto apenas justifica por sí solo cuatro posibilidades para quien empieza. Elijo **d6 o d12** para la hoja. Jugad primero con un reto conocido. En otra sesión, si les interesa, dejad que los héroes decidan al ver la sala pero antes de tirar y que mantengan esa elección hasta que salgan. Cambiar de equipo durante el turno nunca cambia las caras ni permite repetir la tirada.

**Señal para abandonar esta variante.** Si en situaciones distintas todo el mundo deja el mismo dado en el arma por inercia o hay que preguntar repetidamente cuál es el dado de Acción, conservad el d12 fijo. Si la gente recuerda haber cambiado su forma de prepararse por lo que iba a hacer otra persona, merece una segunda prueba. No hace falta convertirlo en una regla por clase ni añadir una rueda nueva al tablero.

## 9. El día en que los arqueros dejaron sin turno al dragón

**El fallo que encontré al probar el diseño.** Protegerse durante una ronda leyendo bien el fuego resulta atractivo. Aprender cuatro movimientos que convierten cualquier mano en una victoria casi segura y sin un solo ataque recibido puede convertir la sala 5 en una parada de cobro. En esta prueba hay un camino así para cada tamaño de grupo, de uno a cuatro. La elección de tienda y de clase corre el riesgo de perder peso si basta con llevar el arco de salida.

### Reproducir la jugada en pareja

Páginas 3 y 12 del [cuaderno](publicados/Velada-Cuaderno-de-juego.pdf#page=12). Misma Vida para ambos, dos arcos activos. Quitad los adversarios del muelle, dejad los pilares y poned al dragón en F3 con 9 de Vida. Usad primero la versión sin ancla. El puesto 1 actúa antes que el 2 en cada ronda. Cada héroe dedica las caras más bajas a los pasos que va a pagar. Compromete todas las demás al disparo antes de saber qué dará el d12. Ninguno ayuda, cambia de conjunto ni usa su clase, poción o joya.

En cada ruta de la tabla, la casilla en **negrita** es la de disparo. Entre paréntesis, cuántos dados de Acción quedan para ese disparo, además del d12. Si aún vive el dragón, se completa la retirada y se resuelven los avisos después de los héroes. El fuego se decide al principio y permite cruzar caminando. El puesto 1 es la presa en las cuatro rondas. Está más cerca en la tercera y gana el desempate en las demás.

| Ronda | Fuego anunciado | Puesto 1 | Puesto 2 | Persecución |
|---|---|---|---|---|
| 1 | Fila 3 o 4 | B3–A4–**B5** (3) | **B4**–C5 (2) | F3 a D3 |
| 2 | Fila 5 y columna B | B5–C6–D6–E6–**F6**–G5–H6 (1) | C5–B5–**A6** (3) | D3 a F4 |
| 3 | Fila 6 | H6–G5–F5–E4–**D4**–C4–B5 (1) | A6–A5–**B4** (3) | F4 a D3 |
| 4 | Fila 4 o 5 y columna B | B5–C6–D6–E6–**F6**–G5–H6 (1) | B4–**A3** (3) | D3 a F4 |

**El truco.** En las rondas 2 a 4 un héroe emplea dos dados en cruzar el tablero antes y después del disparo. El otro encuentra cada vez un ángulo de tiro a dos pasos o menos. La coordinación permite que uno atraiga el peligro y el otro conserve todas sus caras altas. Sería una pena prohibir esta jugada. Lo que quiero evitar es que parezca obligatorio repetirla.

### Comprobación exacta

El [verificador del dragón](dragon.py) comprueba cuatro rutas distintas y una quinta con un dragón más rápido. Por turno verifica ocupación, pasos legales, alcance, visión, retirada, precio en dados, elección de presa, filas, columna, avance y ausencia de mordida. Si hay empate en la fila que incendia el máster, el grupo acaba fuera de **todas** las filas empatadas. Al aproximarse, el dragón usa distancia mínima y después coordenada menor. En los casos de la tabla, desempatar antes por coste de desplazamiento da la misma casilla.

Para cada cantidad de dados de Acción se enumeran 5.760 manos y tiradas de arma. Se contrasta el cálculo de heridas con la enumeración exhaustiva de parejas. Se combinan las distribuciones turno a turno con enteros, acumulando todas las bajas del dragón una sola vez. Los recorridos no dependen de ver las futuras tiradas. No se asigna una probabilidad a descubrirlos.

| Puestos | Vida del dragón | Derrotarlo antes de acabar la ronda 2, inclusive | Hasta la 3 | Hasta la 4 |
|---|---:|---:|---:|---:|
| Uno | 4 | 59,96 % | 98,46 % | 99,96585 % |
| Dos | 9 | 34,02 % | 97,73 % | 99,98873 % |
| Tres | 14 | 20,73 % | 99,08 % | 99,99968 % |
| Cuatro | 19 | 9,12 % | 99,72 % | 99,99999 % |
| Dos, el dragón mueve 3 | 9 | 23,78 % | 97,85 % | 99,99603 % |

Los decimales finales distinguen un desenlace muy probable de una garantía. El dragón puede sobrevivir a los cuatro turnos por malas tiradas. El precio en ese caso es la cura gratuita de la siguiente tienda y el premio extra perdido. Que una pareja consiga evadir a una criatura de movimiento 3 por **otra ruta** descarta la idea de que añadir un paso baste para arreglar la sala. Tampoco demuestra que la mayor velocidad favorezca al grupo.

### Probar el ancla

La [variante de la página 12](publicados/Velada-Cuaderno-de-juego.pdf#page=12) cambia el premio extra de 2 por héroe a 1. Para conseguir la segunda moneda alguien debe retirar su d6 de Acción **antes de ver la tirada**, ponerlo junto al dragón y atraer la primera mordida. Si el ataque llega y se mantiene en pie al resolverlo, recuperan el premio completo al vencer. Vale pararlo por uno mismo o con un aliado. Apartarse antes de que llegue sigue siendo legal y se renuncia a esa moneda. Con o sin éxito, el dado vuelve al acabar la primera ronda. El dragón abatido antes de morder deja solo la primera moneda. Se mantienen las dos monedas por héroe por salir de la sala con alguien en pie. No se combina esta prueba con la elección de dado de arma.

| Coste mínimo de parar contra 6 | Con d6, d8 y d10 | Con d8 y d10 |
|---|---:|---:|
| Una cara | 355 de 480 | 55 de 80 |
| Se necesitan dos | 102 de 480 | 15 de 80 |
| No hay parada | 23 de 480 | 10 de 80 |

En la columna derecha, un portador sin otras ventajas que se coloca a alcance y no quiere perder Vida se queda en 15 de las 80 manos sin un dado para atacar. Y en diez ni con la mano entera lograría parar por sí mismo. Puede pedir cobertura, cambiar de plan o aceptar el coste. Con un Guerrero adyacente y ambas manos sin gastar, solo en 230 de 38.400 combinaciones independientes ninguno de los dos puede cubrir la mordida. En la primera ronda contra dos arqueros, desde B3 y B4, hay sitio para acabar en D4 y C4 si arde la fila 3, o en D3 y C3 si arde la 4. En ambos casos se puede disparar, salir del fuego y dejar que el dragón alcance al portador. El 0,60 % de manos sin solución ignora qué dados decidieron gastar. **No es una tasa de caída.**

Las [páginas 23 y 24](publicados/Velada-Cuaderno-de-juego.pdf#page=23) hacen visible el precio de la cobertura. Usad la primera como tablero y reservad la segunda para el máster. En esta jugada la ventaja de atacar con el 2 de Ivo en vez del 1 depende exactamente de una cara del d12. Elegí esa tirada para que se pueda ver. En la siguiente partida dejad los dados libres. Contad si alguien emplea pasos o deja de atacar para que otra persona pueda actuar y si el portador pudo decir que no.

**Qué me haría retirarla.** Esta variante mantiene la posibilidad de vencer sin riesgo con una ruta conocida. Solo cambia qué se obtiene. Si el oro extra carece de valor, si el grupo exige que siempre pague la misma persona o si solo se recuerda al acabar la sala, quitaría el ancla. Probaría que el máster pueda escoger entre dos conductas públicas del dragón antes de tirar. No encadenaría esa prueba con una subida de Vida.

## 10. Repetir y auditar

Desde la raíz del proyecto, con Python 3.10 o posterior y sin dependencias externas para los cálculos. Las tablas se generaron con Python 3.12.16. Los tres comandos de lotes aceptan archivos de salida alternativos. No afectan a la web ni usan datos de partidas. Las rutas de salida del ejemplo suponen que se ha creado una carpeta temporal.

~~~powershell
$lab = "docs/rules/laboratorio"
$destino = Join-Path ([System.IO.Path]::GetTempPath()) "velada-pruebas"
New-Item -ItemType Directory -Force -Path $destino | Out-Null
python -B "$lab/maestro.py"
python -B "$lab/comparar.py"
python -B "$lab/comercio.py"
python -B "$lab/planos.py"
python -B "$lab/dragon.py"
python -B "$lab/respuesta.py"
python -B "$lab/disponibilidad.py"
python -B "$lab/ronda.py"
python -B "$lab/reparto.py"
python -B "$lab/concentracion.py"
python -B "$lab/puentes.py" --local
python -B "$lab/ensayo.py" --grupo 2 --caso base --traza 0
python -B "$lab/ensayo.py" -n 2000 --salida "$destino/resultados.csv"
python -B "$lab/tornos.py" -n 2000 --salida "$destino/tornos.csv"
python -B "$lab/puentes.py" -n 2000 --salida "$destino/puentes.csv"
Get-FileHash "$lab/resultados.csv", "$destino/resultados.csv"
Get-FileHash "$lab/tornos.csv", "$destino/tornos.csv"
Get-FileHash "$lab/puentes.csv", "$destino/puentes.csv"
~~~

**Cómo leer las columnas.** Cada fila informa de medias por trayectoria. Una variable de sí o no aparece como fracción de 0 a 1. En resultados, «referencia» identifica la condición emparejada. En tornos es siempre la condición sin objetivos con el mismo orden y número de héroes. En puentes es la condición sin ayuda para ese grupo, orden y operación. En conjunto son 322.000 trayectorias sobre 20.000 secuencias base de semilla, sin partida humana alguna. Los totales «mas» y «menos» cuentan secuencias cuya métrica aumentó o bajó. Un aumento de caídas es malo. «delta» es la diferencia media y «se» el error estándar de Monte Carlo de las diferencias. Por ejemplo, al retirar ayuda se pierde 0,352 de despeje con error estándar 0,0112. Ese cálculo no cuantifica cuánto se equivoca el modelo acerca de la conducta humana.

«liquida» significa despejar en dos rondas o menos. «limpia» exige despejar sin perder Vida, mientras que «intacto» solo exige no perder Vida. «posible» cuenta si hubo alguna ayuda legal que aumentase el daño, «hubo» si se utilizó, «una_baja» si se usó al menos una cara de 1 o 2 y «cayo_alguien» si cayó algún héroe. «sin_turno» registra que se prestó el último dado antes de actuar. Aún se puede mover. «hubo_sin» indica que se inició alguna activación sin dados. Para conteos de ataques, ayudas o pérdidas mirad la media por combate. Los decimales en el CSV usan punto.

Una reproducción que cambie la distribución de posiciones, el orden, la prioridad de remate o el coste de ataque puede dar resultados muy distintos. No he estimado la probabilidad de ganar una expedición, su duración real, el entusiasmo de un grupo ni la novedad jurídica de las reglas. Para lo primero harían falta datos de elecciones, habilidad, tienda, clases y persistencia entre salas. Para lo demás, las pruebas o evaluaciones que correspondan.

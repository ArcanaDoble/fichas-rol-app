# Barrido del Mandoble en el Patio compartido

## Cómo probarlo con dos teléfonos

El máster coloca dos rivales revelados a una casilla de Bran. Puede usar dos ejemplares del Duende del bestiario. Son las dos peanas que hacen de Mella y Bronce en el taller individual. El jugador equipa el Mandoble, espera su turno y deja un dado de acción ya lanzado sobre cada rival. Esas dos colocaciones declaran el Barrido. Si ambos dados van al mismo rival se usa el ataque concentrado habitual.

1. Saca un d8 de la tablilla del Mandoble y échalo sobre el mapa. Salen físicamente los dos d8 del arma. Los dados de acción que pagaron el ataque siguen al pie de sus peanas.
2. Un máximo natural lanza automáticamente un dado rojo de Fractura desde el resultado que lo generó. Cada nuevo máximo continúa la tirada. Cuando los dados se asientan, puedes repartirlos.
3. Lleva cada resultado a una de las peanas declaradas. El borde de cada peana muestra su nombre y la suma recibida. También puedes cambiar un dado de peana o dejarlo de nuevo sobre una losa mientras se organiza el golpe. Mover un crítico conserva el dado que lo originó en su sitio.
4. Cuando ambas peanas tienen algún dado y el último resultado ya tiene destino, empieza el primer golpe. Un duende con acción tira su d4 si el golpe lo derribaría. La segunda peana recibe después su propia presión y defensa. Ambas pantallas comparten los resultados y cada rival conserva su propia vida.

## Reglas y decisiones de interacción

| Situación | Comportamiento en la prueba |
| --- | --- |
| Coste y alcance | El Mandoble ha de estar en las manos. Pesada exige los dados de acción del ataque. Los dos rivales tienen que estar revelados, vivos, al alcance y con línea de visión al declarar. Se tienen en cuenta peanas grandes, muros, humo y obstáculos de visión. |
| Duelo | Dentro de Duelo se conserva el coste y la ocupación del arma. El ataque a dos rivales queda descartado. |
| Despiece | Un dado aporta toda su cara a un rival. Los resultados de arma, de acción, de Furia y los críticos tienen identidad propia. La adjudicación envía su identificador, sin generar otro dado ni valorar su rotación como una tirada nueva. |
| Trazabilidad del crítico | Cada explosión conserva el identificador de su dado de origen. El jugador puede asignar la pieza roja libremente, según la variante elegida por Arcana. |
| Defensa | Se usa el procedimiento compartido de defensa, CD y excedente de la mesa para cada objetivo. El Mandoble puede dar Furia una vez por el ataque con máximo aunque haya dos blancos. |
| Permisos y niebla | Bran o el máster pueden adjudicar. Los demás puestos observan el reparto visible. El servidor comprueba la visibilidad de ambos rivales y de todas las piezas antes de proyectar el reparto a cada puesto. |
| Correcciones | Mientras se reúnen los resultados se puede cambiar un dado de peana tantas veces como haga falta. El máster puede retirar el golpe. Una orden tardía con un identificador de otra tirada queda rechazada. |

La declaración mediante un dado de acción por peana traduce la elección previa a un gesto de mesa. La combinación excepcional de la talla Fuerza, un solo dado de acción pagado y dos blancos requeriría un segundo gesto de declaración. En este recorrido la vía de un único dado de acción ya disponible en el prototipo sirve para un rival.

## Fuentes y verificación

- Texto maestro v0.2.42, sección de propiedades de armas, «Pesada», «Dos manos» y «Barrido», y apartado de Duelo. El maestro considera provisional el reparto de resultados. [Transcripción del reglamento](../../fichas-rol-app/docs/rules/bardo-informe-trabajo/maestro-v0242-texto.txt)
- El taller individual fija el antecedente de manipular el Crítico de Fractura independientemente de su d8. [Reglas del ensayo](../fuente/reglas-barrido.js) y [prueba de ratón y dedo](../pruebas/critico-en-mesa.cjs)
- El cálculo compartido consume y adjudica los cuerpos confirmados por el servidor, encadena ambas defensas y aplica los permisos del puesto. [Reglas compartidas](../fuente/reparto_mesa.py) y [gestos en mesa](../fuente/reparto-mesa.js)
- Cinco circuitos de reglas cubren críticos encadenados, distribución de todos los dados, un único premio de Furia, defensa con excedente, secreto y rechazo de declaraciones ilegales. El recorrido de navegador emplea dos pantallas táctiles de 390 × 844, la bandeja física del arma y el lanzamiento del crítico con Cannon. [Pruebas de reglas](../pruebas/reparto_test.py) y [recorrido táctil](../pruebas/reparto-movil.cjs)


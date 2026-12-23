# Losetas de aventura de Velada

[Ver los cinco tableros en el plano de juego](../../../docs/design/references/velada-canteras/README.md).

Desde la raíz del proyecto, con Blender 4.5 en el PATH, este comando genera los archivos de trabajo en `docs/design/references/velada-canteras`, las cuatro mallas VEL1 en `services/patio-de-ceniza/relieve/estudio` y la textura de grano en la carpeta superior.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/blender/parajes/crear.py
```

Para revisar una variante sin reemplazar los archivos del juego, elige entre `ruinas`, `roca`, `hielo` y `lava`. El bosque comparte el archivo de ruinas. La opción `--rapido` omite el cálculo de oclusión y el guardado del archivo de Blender.

```sh
blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/blender/parajes/crear.py -- \
  --web output/relieve/estudio --destino output/relieve hielo
```

## De Blender a la mesa

- Una unidad equivale al lado de una casilla. Las cinco primeras colecciones de cada modelo son el centro y las cuatro esquinas en sentido horario, empezando en la superior izquierda. Bosque usa las colecciones 6, 7, 3, 8 y 5 de Ruinas. Solo se pide el archivo correspondiente al terreno elegido.
- `oficio.py` construye la geometría, deja espacio para la regla del marco y calcula la oclusión por vértice. Al colocar fragmentos de mineral, hielo o musgo, `apoyo()` mide la superficie de la roca con rayos verticales en Blender. `encajar()` deja las bases de piedra por debajo de las depresiones del terreno incluso en una mesa pequeña. La tabla de materiales coincide con los índices de `piedraTalla` en `canteras.js`. `grano.py` prepara datos periódicos de textura que comparten todos los acabados.
- `flora.py` y `botania.py` tallan los troncos, helechos, flores, hongos y enredaderas. `monte.py` los coloca alrededor de las columnas y los tocones. `piedras.py` se ocupa de la roca y sus cristales. `elementos.py` reúne las formas del hielo y la lava.
- `canteria.js` conserva los biseles de la loseta y elige una de las ocho orientaciones de superficie según la casilla y el giro de la pantalla. Al encajar una esquina entera en una casilla, `canteras.js` reutiliza los índices del modelo. El centro y las partes que atraviesan una junta se cortan por los límites exactos de las losetas. El levantamiento, la posición de las fichas y la cobertura de las zonas se resuelven al dibujar, también en las sombras.
- La mesa guarda el terreno en la URL de prueba. El servidor de partida, la visibilidad y las reglas de movimiento se mantienen independientes del acabado.

## Comprobar el resultado

```sh
node --test scripts/test_velada_canteras.cjs
```

Para la prueba de interacción, arranca una instancia de ensayo con `npm run velada`. Ajusta el puerto si ha cambiado. La prueba abre salas nuevas en Chromium con Playwright.

```sh
VELADA_URL=http://127.0.0.1:43218 node --test scripts/test_velada_canteras.cjs
```

En [la muestra del juego](http://127.0.0.1:43218/velada/?tablero=ruinas&muestra=relieve) prueba la tecla **B** y **Mayús+B**. Para abrir solo un terreno, usa por ejemplo `?tablero=hielo`. La comparación en el móvil utiliza el plano habitual de juego con zoom y desplazamiento.

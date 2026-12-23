# Velada · Taller de Blender

**Gaveta y cofre.** [Guía de la prueba con Bran](forja/README.md) · [Aros, cartela y yunque en Blender](../../docs/design/references/velada-estudio/forja/Engastes.blend) · [Del cofre al cinturón, 41 s](../../docs/design/references/velada-estudio/forja/Del-cofre-al-cinturon.mp4) · [Vídeo](../../docs/design/references/velada-estudio/forja/La-gaveta-del-master.mp4). El puesto del máster usa la gaveta para toda la Forja. El estudio del puerto 43243 conserva [el astrolabio](http://127.0.0.1:43243/?comparar=1#astrolabio) y [los tres diseños originales](../../docs/design/references/velada-estudio/forja/Tres%20instrumentos.blend). En el puerto 43244 se puede ensayar el reparto con dos puestos. [ligero.py](forja/ligero.py) genera las mallas reducidas para móvil.

## Estudio de Velada

**Combates de Furia.** [Abrir la prueba](abrir_furia.pyw) inicia el estudio y abre la mesa contra dos goblins. Para empezar contra el ogro ejecuta `python -B scripts/blender/abrir_estudio_velada.pyw ogro`. Hay un selector de rival en la propia mesa. [Gestos y reglas de la prueba](../../docs/rules/laboratorio/bran/furia.md#prueba-en-la-mesa-3d).

Con el servidor abierto, `node scripts/test_velada_furia.cjs` prueba la mesa mediante gestos de ratón y tacto. Se pueden pasar uno o varios casos como argumentos, entre `goblins`, `tactil`, `barrido`, `combate` y `derrota`. El caso de combate admite ambos desenlaces porque usa los resultados de la física. Para probar tiradas fijas y desenlaces controlados, ejecuta `python -B services/patio-de-ceniza/original/pruebas/cantera_test.py`. El navegador se configura con `VELADA_URL` y `PLAYWRIGHT_MODULE` si usas otro puerto o una instalación externa de Playwright. Con `GECKO=1` utiliza Firefox.

[Defensa sin tutorial](../../docs/design/references/velada-estudio/Bran-defensa.mp4) · [Funda y contraataque](../../docs/design/references/velada-estudio/Bran-funda-y-reaccion.mp4) · [Movimiento](../../docs/design/references/velada-estudio/Bran-desplazamiento.mp4). Grabaciones del navegador sin sonido a velocidad de juego. El segundo vídeo incluye dos prácticas independientes.

En Windows, [abrir el estudio](abrir_estudio_velada.pyw) inicia el servidor local en el puerto 43241 y abre la guía de reacción. Las salas de prueba se guardan en `output/velada-estudio/estudio.sqlite3`. Para empezar de cero usa uno de estos enlaces sin claves de sesión.

- [Reacción](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=reaccion). Arrastra el 6 y el 4 a Bran. Quedan dos puntos del segundo dado. Llévalo al duende o a una loseta próxima. Repite con el 4 primero para ver girar el d8 verde.
- [Sin tutorial](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1). Lleva el 2 al duende durante la defensa para ver su regreso. Acércalo a Bran, observa el último corazón y apártalo antes de soltar. Volver al paño cancela. La pista se retira al reintentar.
- [Cambio de arma](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=defensa). Defiende con el 2 y toca la peana de Bran para cerrar la defensa. Acerca el 4 al mandoble para ver la CD prevista. Suéltalo en la funda para pagar o vuelve a Acción para cancelar. El 6 permite volver a empuñar el conjunto anterior.
- [Fresno](http://127.0.0.1:43241/velada/?escena=paso&estudio=arbol&lupa=1) y [poción](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=pocion&lupa=1). La lupa mantiene la cámara al comparar. Arrastra para girar, usa la rueda o dos dedos para acercarte y pulsa **B** para alternar con la pieza anterior. **Ver en mesa** conserva la elección hasta salir del estudio. **Centrar** lleva la cámara de juego a la pieza. En partida se usa B directamente, sin botones de comparación.

- [Golpe](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&inicio=ataque). Lleva el 4 al duende y suelta sobre él el d6 del hacha. Para sumar Furia, coloca los dados rojos antes del dado del arma. La Vida perdida se indica sobre Acción. [Bloqueo, herida y derrota con audio](../../docs/design/references/velada-estudio/Bran-contacto.mp4).
- [Cinturón](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=equipo). Toca a Bran. Arrastra las huellas y luego el frasco a su peana. Lleva el 2 al frasco y lanza el d4 al mapa. Para repetir, vuelve a llevarlo a Bran. Para rectificar, devuelve el frasco al cinturón y el pago a Acción. [Recorrido con sonido](../../docs/design/references/velada-estudio/Bran-pocion-a-mano.mp4).
- [Prueba libre con cuatro heridas](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&inicio=cura). Sin pluma ni ataque previo. Mueve el frasco a Bran, paga con el 4 de Acción y lanza el d4 de ámbar. Lleva el resultado a la peana para repetir. Con 4 de 8 de Vida, leerás entre 5 y 8 en función de la última cara. [Ver una rectificación](../../docs/design/references/velada-estudio/Bran-rectificar.mp4).
- [Lino](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=vendaje&lupa=1), [vitela](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=pergamino&lupa=1) y [talentos](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=atletismo&lupa=1). En la lupa de bronce, pulsa **Reverso** para comprobar cómo quedan los cuatro motivos cuando se han usado. El talento de Supervivencia está en reserva.

El lanzador acepta `reaccion`, `defensa`, `golpe`, `cinturon`, `cura`, `arbol`, `pocion`, `vendaje`, `pergamino`, `fuerza`, `atletismo`, `intimidacion`, `supervivencia` o `libre`. Utiliza `python -B scripts/blender/abrir_estudio_velada.pyw cura` para volver a la mesa con cuatro heridas. [Así queda el d4 antes de lanzarlo](../../docs/design/references/velada-estudio/listo-para-curar.png) · [En vertical](../../docs/design/references/velada-estudio/listo-para-curar-movil.png).

Para ejecutar las pruebas desde la raíz con Playwright instalado o con `PLAYWRIGHT_MODULE` apuntando a su módulo, usa estos comandos. La variable `VELADA_GPU=1` selecciona Edge en Windows.

```powershell
python -B scripts/blender/abrir_estudio_velada.pyw --solo-servidor
node scripts/test_velada_estudio.cjs
node scripts/test_velada_estudio.cjs --chrome
node scripts/test_velada_estudio.cjs --firefox
```

Para repetir la comprobación general en PowerShell, usa `npm.cmd test '--' --watchAll=false --runInBand --silent`. La cabecera de `react-scripts test` debe incluir `--runInBand`. El separador entre comillas evita que PowerShell consuma el argumento y Jest ejecute varios editores pesados a la vez.

La prueba `relevo` comparte una mesa temporal entre dos sesiones. El máster usa el 6, Bran pone el 4, el máster mueve la peana con los dos puntos sobrantes y Bran usa el d4 que conservaba para cambiar de equipo. La prueba `funda` retrasa la respuesta de la sala e intenta recoger otra vez el dado que acaba de pagar. Las variantes táctiles usan la emulación de Chromium. Para repetir solo estas dos pruebas en Chrome usa `node scripts/test_velada_estudio.cjs --chrome relevo funda`.

Para comprobar las pistas sin guía con ratón, tacto simulado y teclado, usa `node scripts/test_velada_estudio.cjs avisos avisosTacto teclado golpe fuerza`. Los dos primeros casos abren Equipo y devuelven la armadura y el pergamino a su sitio. En vertical la pista puede ocupar el hueco del cinturón si todos sus objetos ya han subido al cajón. La prueba de golpe contrasta la suma del paño con la tirada que resolvió la sala, incluidos los críticos. El caso `fuerza` cubre el mandoble con un solo dado disponible y el puño de Talentos. Firefox usa los recorridos de ratón y teclado.

El caso `impacto` coteja el resultado, la cara del dado y el apoyo en dos puestos. Para probar los tres desenlaces con un reloj controlado, ejecuta `node --test scripts/test_velada_impacto.cjs`. Los casos `cinturon`, `cinturonTacto` y `toques` detienen la confirmación de Atletismo y de la bebida para comprobar que un segundo gesto no gasta otra pieza. El caso `cura` comparte el gasto entre dos puestos y verifica que tras recargar sólo queda un d4 de curación. En `curaLibre` y `curaLibreTacto` se contrasta cada cara superior con la Vida de Bran y se devuelven las piezas por separado. Los casos `tallas` y `tallasTacto` recorren las dos caras de cada sello y comparan las mallas del cinturón en las dos orientaciones.

### Cobre y Pátina

La [ficha de Bran en Tallas](http://127.0.0.1:43218/velada/?talla=peanas) usa D de serie. Desde el 23 de diciembre lo llevan todas las fichas, y al cambiar de canto cambia en todas, también en la cripta y en los dos enlaces de comparación.

En **Tallas → Peanas** compara [A · Cobre](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&peanas=cobre) con [D · Pátina](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&peanas=patina). Arrastra para inclinar la pieza y pulsa **B** para cambiar de canto. En **Tamaños** Bran mide media casilla y el adversario de la derecha admite ½, 1×1, 2×2, 3×3 y 4×4. Cerrar la lupa devuelve al mismo encuentro.

El [estudio de Blender](../../docs/design/references/velada-estudio/Monedas.blend) muestra cobre estriado y madera oscura con bronce. El óleo de Bran está incrustado. En Cycles, el material de D lee la sombra guardada en la coordenada U y sigue la veta de la madera. El visor de la mesa calcula ambos acabados en `pigmentos.js`. Cada archivo VEL1 conserva tres mallas en ese orden, contando el disco plano de pintura como tercera. La mesa coloca en él el retrato correspondiente y sólo desplaza la ilustración al levantar la pieza. Así se conservan las facciones al cambiar de cámara y los retratos propios usan el mismo soporte. La malla de detalle ocupa 469 KiB y la ligera 139 KiB. La ranura de bronce de D pertenece al perfil de ambas. [Ver a Bran en la cripta](../../docs/design/references/velada-velas/bran-patina.jpg) · [Ver la ficha en vertical](../../docs/design/references/velada-velas/bran-tallas.png) · [Comparar los perfiles de A y D](../../docs/design/references/velada-velas/bran-perfil.jpg).

Para regenerar las dos densidades de la malla, ejecuta desde la raíz con Blender 4.5.

```bash
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/estudio/monedas.py
node --test scripts/test_velada_peanas.cjs
```

El [giro con bajorrelieve](../../docs/design/references/velada-estudio/Cobre-y-relieve.mp4) y la [lámina anterior](../../docs/design/references/velada-estudio/Cobre-y-relieve.png) quedan como referencia. Para consultar esos seis moldes ocultos en el archivo de Blender, añade `-- --estudio-relieve` al comando. Sólo ese estudio necesita [las cotas](estudio/cotas_peanas.npz). [profundidad_peanas.py](estudio/profundidad_peanas.py) permite recalcularlas con una copia local de [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small/tree/4472b7362082ad9968fee890ca0f1e5aca36b93d). Este paso es opcional.

### Canto del bestiario

En [Tallas junto a Bran](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&huella=1&peanas=bestiario&acabado=completa) pulsa **B** o elige [1 · liso](../../docs/design/references/velada-peanas/ogro-liso.jpg), [2 · paisaje de jefe](../../docs/design/references/velada-peanas/ogro-grabado.jpg), [3 · nombre](../../docs/design/references/velada-peanas/ogro-nombre.jpg), [4 · vida](../../docs/design/references/velada-peanas/ogro-vida.jpg) o [5 · conjunto](../../docs/design/references/velada-peanas/ogro-conjunto.jpg). En el conjunto, la corona o **J** alterna la muestra de [jefe](../../docs/design/references/velada-peanas/ogro-jefe.jpg). El giro y la posición se conservan. Bran mantiene su canto D de bronce y madera. El visor aprovecha el paño en [vertical](../../docs/design/references/velada-peanas/vertical.png) cuando puede ampliar ambas fichas al menos un 10 % y las compara [lado a lado](../../docs/design/references/velada-peanas/horizontal.png) en la Deck.

La lupa permite tocar una división del esmalte para ensayar una herida o una cura. La vida real se toma de la vista de cada puesto. Si es secreta queda el nombre solo. Las criaturas de 1×1 o más usan hasta veinte divisiones. Con más vida, el canal se llena de forma proporcional. Solo los jefes llevan el paisaje, incluso si miden media casilla. Cada rival visible conserva su propio ensayo aunque comparta retrato con otro. [Escalas en mesa](../../docs/design/references/velada-peanas/tamanos.jpg) · [Perfil](../../docs/design/references/velada-peanas/perfil.jpg) · [Detalle](../../docs/design/references/velada-peanas/canal.jpg).

[Bestiario.blend](../../docs/design/references/velada-estudio/Bestiario.blend) incluye [el retrato del ogro](../../docs/design/references/velada-peanas/ogro-taller.png), el paisaje y tres placas intercambiables. Cambia la propiedad **Jefe** de **Moneda de bestiario** para probar el grabado en vista de materiales. Para cambiar el esmalte, activa en el esquema solo una placa en el visor y en el render. El [script de Blender](estudio/bestiario.py) exporta cinco mallas por calidad. La mesa dibuja el cuerpo de radio 0,43, el óleo plano y como máximo una de las placas. El diámetro y el espesor conservan la misma proporción desde ½ hasta 4×4.

[La sierra](estudio/sierra.svg) da una vuelta completa a la madera. En el archivo VEL1, U guarda la oclusión del perfil y V recorre el intervalo de 0 a 0,25. La unión trasera comparte posición y normal. El material WebGL reconstruye la altura con la coordenada Z de la pieza. En Blender, la segunda capa de UV permite editar el paisaje independientemente de la veta.

Las texturas vienen preparadas. Si se modifica el paisaje, regenera el WebP con librsvg y FFmpeg. Si se modifica el rotulado, regenera las tres muestras de Blender con [esmalte.cjs](estudio/esmalte.cjs) y Chromium de Playwright. El juego pinta sus propias placas en vivo. Después exporta con Blender 4.5 y comprueba la mesa con el servidor en marcha.

```bash
rsvg-convert scripts/blender/estudio/sierra.svg | ffmpeg -y -v error -i - -c:v libwebp -lossless 1 services/patio-de-ceniza/relieve/estudio/sierra.webp
node scripts/blender/estudio/esmalte.cjs
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/estudio/bestiario.py
node --test scripts/test_velada_peanas.cjs
```

### Fuego de la cripta

[Farol y antorcha](../../docs/design/references/velada-estudio/Luces%20de%20Bran.blend) · [Brasero](../../docs/design/references/velada-estudio/Brasero.blend) · [Encendido en el tablero](../../docs/design/references/velada-velas/lumbre.mp4)

```bash
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/estudio/luces_mesa.py
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/estudio/brasero.py
```

Para ver las piezas en Blender usa la vista renderizada. [Los materiales de taller](estudio/acabados_taller.py) reproducen la fibra del mango, la tela chamuscada y el desgaste del hierro y del bronce. El farol se guarda apagado para poder examinar la mecha a través del cristal. El fuego se anima en la mesa.

[forja_lumbre.py](estudio/forja_lumbre.py) guarda en las coordenadas UV del hierro y del latón la sombra de contacto y el desgaste. En el vidrio, la estopa y la leña se conservan las coordenadas de superficie. El orden de exportación importa para la animación.

- `luces.bin` contiene soporte, farol con mecha y cera, vidrio, mango y estopa. El asa es el origen del farol. La llama se apoya en la mecha y lo acompaña al balancearse.
- `brasero.bin` contiene cuenco, cama de brasas y leña. Cada columna de fuego nace en una posición de esa cama. Si cambia la altura de los troncos, revisar también `boca` y `hogares` en [velas.js](../../services/patio-de-ceniza/relieve/velas.js).

Los archivos de Blender sirven para editar el modelo. El vidrio, la luz y las llamas se ven en el navegador. Los scripts de la antigua simulación de 64 fotogramas se conservan como referencia.

### Peanas de héroes y enemigos

En [Tallas → Peanas con Alas y Fauce](http://127.0.0.1:43218/velada/?talla=peanas&peanas=alas) elige una ficha de la mesa, inclina el retrato y acerca la cámara con la rueda o con dos dedos. **Voltear** (`V`) muestra el reverso. En las fichas de ½, **Ver con gemas** y **Ver sin gemas** (`B`) alternan los engastes sin cambiar el ángulo ni la ampliación. La elección también se ve al cerrar Tallas y sólo dura en esa pestaña hasta recargar. Usa `&peanas=gemas` para empezar con las piedras montadas o `&peanas=anterior` para comparar el aro original con la talla sin gemas.

**Tamaños** muestra el mismo retrato en cinco peanas. También se puede entrar directamente con [el ogro en 1×1](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&huella=1) o [el muestrario en 4×4](http://127.0.0.1:43218/velada/?talla=peanas&huella=4). Usa `huella=0.5`, `1`, `2`, `3` o `4` junto a `talla=peanas`. Al cambiar el tamaño se mantienen el giro y la ampliación. **Fichas** vuelve a las piezas visibles. El muestrario nunca mueve ni redimensiona al actor de la partida.

En la cara frontal de las figuras grandes, arrastra las escamas o pulsa **Mayús + ←/→** para girar sólo la serpiente. El aro tiene 40 posiciones. **Centrar** restaura el giro, la escala y la inclinación. El gesto del borde se desactiva de canto y del revés. En la mesa la serpiente se desplaza un poco al levantar la peana y vuelve a su sitio al soltarla. La preferencia de movimiento reducido desactiva ese movimiento y la inercia en la lupa.

[Escena editable](../../docs/design/references/velada-estudio/Peanas.blend) · [Alas y Fauce en Cycles](../../docs/design/references/velada-estudio/Peanas.png) · [Ouroboros en Cycles](../../docs/design/references/velada-estudio/Ouroboros.png) · [Giro y tamaños en la lupa](../../docs/design/references/velada-estudio/Ouroboros.mp4) · [Generador](estudio/peanas.py)

- [Alas y Fauce](estudio/labra_peanas.py) corresponden a las fichas de ½. Las plumas combinan nervaduras centrales y dos surcos. Los colmillos nacen de una mandíbula continua de cobre. Los engastes opcionales, los reversos y las grapas de selección son piezas independientes.
- [Ouroboros](estudio/orlas_peanas.py) lleva tres filas de escamas de bronce, un perfil estriado y una cabeza por cada casilla de lado entre 1×1 y 4×4. En Blender, abre la escena **Ouroboros**, selecciona **Aro de la serpiente** y ajusta la propiedad personalizada **Cabezas** entre 1 y 4. Gira ese objeto sobre Z para mover la orla con el retrato fijo. El navegador reconstruye el torno a partir de un cuadrante y la trenza a partir de un octavo. Comparte las mallas entre criaturas y conserva el radio de contacto de 0,43 en [las embestidas](../../services/patio-de-ceniza/relieve/asiento-duelo.js).

El material 222 recibe el retrato. Los metales usan los índices 211–221 y 223–233. En la capa UV «Luz de la talla», U es la oclusión precalculada. V mide el avance de las incisiones en las plumas (por encima de 0,53) o la posición en el bisel de los colmillos (por debajo de 0,46). El resto del metal conserva 0,5. El material atenúa el rayado al alejar la cámara. Fluido y Ahorro usan `peanas-ligeras.bin` sin reversos. La lupa carga `peanas.bin` con los dos sellos. Si falla la carga, queda el aro anterior.

Regenera sólo estas piezas con Blender 4.5 desde la raíz del proyecto. El generador reescribe el archivo de estudio y los dos moldes. Guarda antes en otro archivo las ediciones manuales que quieras conservar.

```sh
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/estudio/peanas.py
node --test scripts/test_velada_peanas.cjs
```

La prueba verifica el contorno en 64 direcciones, el cierre de la malla, los retratos, las dos resoluciones y la ausencia de descargas repetidas. Para probar también el cambio de cuño y el tacto simulado con Chromium, define `VELADA_URL` con el origen de una mesa de prueba ya iniciada, por ejemplo `http://127.0.0.1:43241`, y vuelve a ejecutar la prueba con Playwright disponible.

### Regenerar las tallas

Se pueden editar el [fresno B4](../../docs/design/references/velada-estudio/Fresno%20B4.blend), la [poción](../../docs/design/references/velada-estudio/Poci%C3%B3n%20de%20Bran.blend), el [vendaje](../../docs/design/references/velada-estudio/Vendaje%20de%20Bran.blend), el [pergamino](../../docs/design/references/velada-estudio/Pergamino%20de%20Bran.blend) y los [cuatro talentos](../../docs/design/references/velada-estudio/Talentos%20de%20Bran.blend). Conserva una copia si los retocas a mano. Los generadores de Blender 4.5 vuelven a escribir las escenas y sus mallas binarias. [Láminas, referencias y textos de generación](../../docs/design/references/velada-estudio/pigmentos.md).

```powershell
node scripts/blender/estudio/pigmentos.cjs ramas corteza peltre tapiz elixir cinto
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/estudio/fresno.py
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/estudio/pocion.py
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/estudio/cinto.py
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/estudio/talentos.py
```

[malla.py](estudio/malla.py) prepara coordenadas UV, normales y materiales. La [carga de tallas](../../services/patio-de-ceniza/relieve/esculturas.js) recupera los recursos de cada pieza cuando se necesitan. El [sombreado de la mesa](../../services/patio-de-ceniza/relieve/pigmentos.js) da profundidad al vidrio y al menisco del líquido sin simular fluidos. Al revisar el resultado final, comprobarlo con la luz y el tamaño real del cinturón.

## Tablero D

La [mesa de juego](../../docs/design/references/velada-losas/mesa-d.png) lleva la pizarra de B, el marco de C y las cajas curvas de D. [Abrir el servidor de prueba](abrir_tablero.pyw) · [Ver una partida de prueba](../../docs/design/references/velada-losas/Tablero-D.mp4) · [Comparar C y D](http://127.0.0.1:43236/velada/?mandos=tallados) · [Escenas editables de Partida y Cartografía](../../docs/design/references/velada-losas/Tablero-D.blend) · [Reproducir la talla y las pruebas](tablero/README.md).

### Losetas con relieve

[Generar los cinco tableros](parajes/README.md) y [verlos en el plano habitual de juego](../../docs/design/references/velada-canteras/README.md). La prueba se abre con `?tablero=ruinas&muestra=relieve`.

### Dragón de Velada

[Abrir el comparador](http://127.0.0.1:43218/velada/?centro=dragon&muestra=dragon) con Velada en marcha. Se alterna con **B** o con un toque en la letra junto a Partida. Para observar el dibujo entero en la mesa inicial, mueve el duende de D2 a E1. Cambiar de acabado conserva la posición de las fichas y la cámara.

La talla vive en el [material de las losas](../../services/patio-de-ceniza/relieve/dragon.js). Reutiliza la malla de Blender y el canal de textura de la rosa. [El estudio del dragón](../../docs/design/references/velada-dragon/viento.png) es una ilustración original generada con ImageGen. [Las tres esquinas](losas/dragon-esquinas.svg) son trazados propios. [El generador](losas/dragon.cjs) convierte ambos en un atlas WebP sin pérdida. La mitad izquierda codifica sombra, altura y latón. La derecha almacena la normal y el pulido. Las cuatro esquinas reflejan también las normales. Al cambiar las dimensiones, el tablero busca la orientación más cercana a la original que libre el ojo, la ceja y el hocico de las juntas.

El juego ya incluye el atlas. Para regenerarlo desde la raíz se necesitan Node, FFmpeg, `rsvg-convert` y `cwebp`. Para probar el navegador, inicia Velada y deja Playwright disponible en el proyecto o indica su ruta en `PLAYWRIGHT_MODULE`.

```bash
node scripts/blender/losas/dragon.cjs
node --test scripts/test_velada_dragon.cjs
VELADA_URL=http://127.0.0.1:43218 node --test --test-concurrency=1 scripts/test_velada_centro.cjs scripts/test_velada_dragon.cjs
```

## Cofre B1 tallado

Arcana ha elegido el acabado B de esta segunda talla, oscuro y mate. El parámetro que lo reproduce es `--tinte .51`. La pieza se modeló de nuevo en Blender a partir de las vistas de referencia cerrada, abierta y de la tapa en escorzo. En la mesa la dibuja el motor WebGL de Velada. El navegador no necesita Blender.

- [Vista de estudio](../../docs/design/references/cofre-b1/tallado/cerrado.png) · [Cuatro detalles](../../docs/design/references/cofre-b1/tallado/estudio.png) · [Secuencia de 12,5 segundos](../../docs/design/references/cofre-b1/tallado/Cofre-B1-tallado.mp4).
- [Comparación en Tallas](../../docs/design/references/cofre-b1/tallado/tallas.png). Arriba aparecen el cofre jugable anterior a la izquierda y la nueva talla a la derecha. Abajo se ve la apertura del nuevo. [F2 en la mesa con zoom](../../docs/design/references/cofre-b1/tallado/mesa.png).
- [Fuente editable](../../docs/design/references/cofre-b1/tallado/Cofre-B1-tallado.blend). En este PC, hacer doble clic en [abrir_estudio.pyw](abrir_estudio.pyw). El archivo incluye el pigmento y el relieve del grabado. La [vista de trabajo](../../docs/design/references/cofre-b1/tallado/banco.png) muestra la veta al girar. Con la barra espaciadora se reproduce la apertura. F12 muestra el acabado completo de Cycles en el fotograma elegido. La [cámara Apertura](../../docs/design/references/cofre-b1/tallado/apertura.png) sigue la tapa. Al usar `--guardar --comprobar 120` se proyecta la caja completa en cada fotograma para verificar al menos un 5 % de margen por lado. También hay 14 cámaras fijas y tres conjuntos articulados. La caja se mantiene quieta. En los fotogramas 1, 12 y 61 se ven la postura cerrada, la liberación de la aldaba y la apertura completa.

### Usar el cofre en Velada

El acabado B es el habitual. Arranca [Velada](../../services/patio-de-ceniza/abrir_velada.pyw) y entra en [Tallas](http://127.0.0.1:43218/velada/?escena=paso&talla=cofre) o en [la práctica compartida](http://127.0.0.1:43218/velada/compartir). La pieza anterior sigue disponible como respaldo automático si la descarga falla. Se puede elegir con `modelo=anterior` en la URL.

El [comparador cenital](comparar.html) funciona sin servidor. Desplaza la línea con el puntero o las flechas. Se iguala el ancho de las cajas y se conserva la proporción de cada vista. La referencia de Foundry se lee del archivo local de Arcana en `output/playwright/patio-relieve/referencias-locales`. Si falta, la comparación parte del modelo jugable anterior. El botón **Probar en 3D** requiere que Velada esté en marcha.

### Comparar en el taller independiente

1. Hacer doble clic en [abrir_cofre.pyw](abrir_cofre.pyw) en Windows. El [enlace directo](http://127.0.0.1:43232/velada/?escena=paso&talla=cofre&modelo=tallado) sirve mientras esté activo el taller. Trabaja en el PC local con un archivo independiente en `output/velada-blender/b1/taller.sqlite3`.
2. Pulsar **Desde arriba** y **Ver anterior** para comparar la talla y el ancho. **Ver B1** recupera el acabado B. Con **Centrar** se vuelve a la postura inicial. Arrastrar una parte de la caja para girar. Al mantener pulsada la cerradura, se separa la lengüeta. Tirar de ella para mover la tapa y soltar a mitad del recorrido. También se puede pulsar **Abrir cofre** o Intro con el foco en el modelo.
3. Ampliar hasta 3,75 veces con la rueda o separando dos dedos. Para desplazar el detalle, usar el botón derecho, Mayús y arrastre o los dos dedos juntos. Con el foco en el modelo, las flechas giran, + y − ajustan la escala y 0 restablece el encuadre.
4. Cerrar Tallas con Esc y probar la tapa de **F2**. Se puede pulsar sobre la caja o la misma tapa levantada. Si se vuelve a pulsar durante la apertura, el regreso dura lo que corresponde al trecho recorrido. [Al compartir loseta con una peana](../../docs/design/references/cofre-b1/tallado/esquina.png), el cofre aprovecha la esquina más despejada entre los muros y los árboles. La apertura del expositor es independiente de la partida. En la mesa se conserva la regla de que solo el máster abre y cierra el cofre.
5. [Ensayar la misma talla en dos puestos](http://127.0.0.1:43232/velada/compartir?modelo=tallado). Seguir la pluma. Cada pestaña tiene su propia cámara y selección de modelo. La reserva sigue siendo privada. El máster decide qué saca de ella. La práctica crea una sala nueva y la vista de ambos puestos es para el PC del máster.

### Descarga y recuperación

La mesa solicita la malla cuando tiene un cofre visible o se examina uno en Tallas. Ambas vistas comparten esa descarga. El modelo previo sirve de respaldo durante la espera. Si la textura se termina de decodificar al levantar la tapa, la pieza detallada entra en reposo al terminar el movimiento. La misma precaución se aplica al sujetar la caja en el expositor. Así se conserva el giro aunque la segunda talla dedique el primer tramo del gesto a liberar la aldaba. Una descarga fallida se reintenta al volver a abrir el cofre en Tallas.

El servidor local y el de móvil comprimen la respuesta y permiten la caché privada de la versión con fecha y tamaño. El comparador solicita una copia nueva. El HTML autónomo incluye la malla. El archivo de referencia de Arcana se usa únicamente en su comparador local.

### Repetir el modelado

Los comandos parten de la raíz del proyecto. La opción de generar una vista puntual sirve para revisar un cambio con rapidez. Sin `--tinte` se obtiene el estudio en arcilla. La segunda orden construye el archivo completo, las imágenes y el modelo para la web.

```powershell
$blender = "$env:LOCALAPPDATA\NOMA\Herramientas\blender-4.5.17-windows-x64\blender.exe"
$salida = 'output/velada-blender/b1/ensayo'
& $blender -b --factory-startup --python-exit-code 1 --python scripts/blender/b1/crear.py -- --salida "$salida/puntual" --tinte .51 --ancho 900 --muestras 8 --vistas cerrado
& $blender -b --factory-startup --python-exit-code 1 --python scripts/blender/b1/crear.py -- --salida $salida --tinte .51 --comprobar 120 --malla --guardar --vistas cenital,cerrado,talla,abierto,mesa,cierre,medio,perfil,rasante,asa,bisagras,planta,lengueta,frontal --ancho 1800 --muestras 32
```

[El modelado](b1/ebanisteria.py) sigue las proporciones de 570 × 305 × 320 mm sin herrajes del [ejemplo del Museo de Albacete](https://ceres.mcu.es/pages/Main?idt=124645&inventary=CE00150&museum=MAB&table=FMUS). Los laterales, la altura de la bóveda y la parte baja del cierre se interpretan a partir de las vistas superiores. [La veta](b1/madera.py) y [la talla](b1/grabado.py) se construyen por separado. El dibujo sigue la curva de la tapa. El render de Cycles desplaza la superficie. La web calcula las normales a partir del relieve almacenado en el canal alfa de la textura de 2048 × 2048.

[La comprobación](b1/comprobar.py) muestrea 121 posiciones con ambos extremos incluidos y busca cruces entre los tres conjuntos. Se ejecuta sobre la geometría de trabajo antes del desplazamiento de Cycles y sobre la [malla de juego](b1/visor.py) tras simplificar los biseles y cuantizar los vértices. Este control discreto permite detectar choques visibles sin certificar la mecánica entre dos muestras. La malla de juego del acabado B tiene 32.194 triángulos. La geometría, los dos ejes y el WebP ocupan 2.635.360 bytes, unos 1,56 MB comprimidos.

La [secuencia](b1/secuencia.py) se genera desde el archivo guardado con 300 fotogramas individuales. Para comprobar primero quince encuadres se añade `--prueba` tras el último `--` de la primera orden. El [codificador](secuencia.py) usa PyAV y escribe un MP4 H.264 de 1536 × 1080 a 24 fotogramas por segundo.

```powershell
& $blender -b --factory-startup "$salida/Cofre.blend" --python-exit-code 1 --python scripts/blender/b1/secuencia.py --
python -B scripts/blender/secuencia.py $salida --tallado
```

Para llevar un cambio al taller, revisar el resultado y copiar el archivo `$salida/cofre-tallado.bin` a `services/patio-de-ceniza/relieve/cofre-tallado.bin` antes de recargar. El exportador parte de [crear.py](b1/crear.py). Los cambios manuales del archivo editable se conservan en Blender. Los recorridos necesitan Playwright accesible desde Node, por ejemplo con `PLAYWRIGHT_MODULE`. Se puede fijar `VELADA_GPU=1` para ejecutar los de Chromium en Edge con la GPU de Windows.

```powershell
python -B scripts/blender/abrir_cofre.pyw --solo-servidor
node scripts/test_velada_blender.cjs --tallado --medir
node scripts/test_velada_blender.cjs --tallado --firefox --medir
node scripts/test_velada_blender.cjs --tallado --movil
node scripts/test_velada_compartir.cjs --tallado
```

En este PC se tomaron 120 intervalos entre fotogramas por pieza, tras el calentamiento, al girar en Tallas. En los ensayos de referencia, el cofre anterior y la talla B dieron la misma mediana de 4,2 ms en Edge y 12,5 ms en Firefox. El percentil 95 osciló entre 4,2 y 4,3 ms en Edge y entre 16,7 y 20,8 ms en Firefox. Se mide la cadencia del navegador en el expositor. La prueba táctil emula gestos y tamaño de pantalla. Falta medir la mesa en un móvil físico.

### Coste de varios cofres en la mesa

Con el taller del puerto 43232 abierto, [la prueba de materiales](../test_velada_materiales.cjs) crea salas de ensayo, coloca uno, cuatro y ocho cofres y guarda las vistas en `output/velada-blender/b1/medidas`. Las sondas se añaden solo en la copia de Playwright. Cada muestra solicita un redibujado del tablero con cámara fija. Tras el calentamiento se miden 120 intervalos y las transferencias de textura. Si la gráfica tiene contador de tiempo, también se mide el pase de color de la cámara principal. La columna GPU excluye la generación de sombras y las tareas del navegador. Los tiempos se expresan en milisegundos.

```powershell
$env:VELADA_GPU = '1'
node scripts/test_velada_materiales.cjs
```

En la prueba de Edge del 13 de diciembre con el perfil **Detalle**, el lienzo mide 1944 × 1215 píxeles. En una escena que solo tenía cofres se transfería en cada dibujo una textura general de madera que las piezas descartaban. Después de solicitarla solo al usarla, estos fueron los intervalos entre dibujos de la misma escena con el cofre B1.

| Cofres en el mapa | Mediana antes | Mediana después | Percentil 95 después |
| --- | ---: | ---: | ---: |
| 1 | 27,5 | 4,2 | 4,7 |
| 4 | 27,2 | 4,2 | 4,6 |
| 8 | 27,4 | 4,2 | 4,7 |

En el pase de color, las medianas de GPU con ocho cofres fueron 0,520 ms con el modelo anterior y 0,606 ms con la talla B1. Es una medición local de esta escena. Donde ya se usaba la madera general para otras piezas, esa transferencia redundante podía no existir. Los perfiles táctiles usan la GPU del PC y un tamaño de pantalla simulado.

## Primer ensayo de Blender

Ensayo local del 13 de diciembre de 2026. La pregunta es qué detalle del cofre sobrevive al pasar de Blender a la mesa. El original del comparador es **el modelo jugable anterior**. La imagen B1 de Foundry, vista desde arriba, se consultó como referencia. Las proporciones se ajustaron a la pieza de Velada y la ornamentación de la tapa se dibujó de nuevo.

## Forma y acabado por separado

Tras la primera revisión se han separado dos pruebas. El objetivo es que un material poco convincente no decida por sí solo si compensa modelar en Blender.

- **Misma malla, distinto acabado.** [Abrir el ensayo de pátina](http://127.0.0.1:43231/velada/?escena=paso&talla=cofre&modelo=blender&acabado=patina) y alternar **Ver inicial** y **Ver pátina**. Ambas vistas usan el mismo binario, luz, bisagra, relieve y cámara. La opción de pátina cambia el sombreado local de madera e hierro, el color del cierre y el aspecto del interior. El grano se atenúa a distancia. [Comparación en Tallas](../../docs/design/references/cofre-b1/patina.png) · [Interior](../../docs/design/references/cofre-b1/interior-patina.png). Se conservan el relieve anterior de la tapa y los nervios interiores. Repetir con `node scripts/test_velada_blender.cjs --patina`. La prueba habitual sin `acabado=patina` conserva la comparación anterior con el modelo jugable.
- **Volumen independiente.** [Estudio en arcilla](../../docs/design/references/cofre-b1/forma.png) · [Alzados a la misma escala](../../docs/design/references/cofre-b1/perfiles.png) · [Archivo editable](../../docs/design/references/cofre-b1/Volumen.blend). Se ha dibujado de nuevo la forma con [estudio_forma.py](estudio_forma.py). Usa como guía 57 cm de ancho, 30,5 de fondo y 32 de alto del [cofre del Museo de Albacete](https://ceres.mcu.es/pages/Main?idt=124645&inventary=CE00150&museum=MAB&table=FMUS). La [arqueta del Museo Nacional de Artes Decorativas](https://ceres.mcu.es/pages/Main?idt=2903&inventary=CE02896&museum=MNAD&table=FMUS) da otra relación comparable de 50 × 26,5 × 24,5 cm. El primer cofre de Blender mide 49,8 × 30,4 × 27,5 cm sin herrajes. Conservar su anchura y aplicar la primera proporción daría unos 26,6 cm de fondo y 28 de alto. Es un estudio exterior cerrado. Faltan el vaciado, la articulación y la ornamentación. Sigue fuera del tablero.

Las referencias de Arcana están en FA Objects B, serie Desert, Chests. Usar juntas las versiones `B1`, `Open_B1` y `Open_Lid_B1` de `Chest_Large_Wood_Walnut`. La caja abierta enseña madera, la tapa en escorzo revela un rombo plateado y volutas, y el B1 cerrado determina la colocación de los cuatro flejes y la talla. Faltan vistas frontales y laterales. El perfil de la caja, las asas y la mitad inferior del cierre son interpretaciones. Antes de modelar otras familias, contrastar la vista superior y el objeto apoyado en F2 con Arcana.

Repetir el estudio con `& $blender -b --factory-startup --python-exit-code 1 --python scripts/blender/estudio_forma.py -- output/velada-blender/forma` tras definir el ejecutable como se indica más abajo.

## Probarlo en el PC

1. Abrir [abrir_tallas.pyw](abrir_tallas.pyw) con doble clic. Con el servidor ya iniciado, sirve el [enlace directo](http://127.0.0.1:43231/velada/?escena=paso&talla=cofre&modelo=blender). Utiliza el mismo Node, Python y Pillow que el lanzador habitual de Velada. La prueba web funciona sin arrancar Blender.
2. En **Desde arriba**, alternar **Ver original** y **Ver Blender**. Mirar el relieve, el límite de la tapa y la sombra que dejan los aros. La postura y la luz se mantienen al cambiar. Girar arrastrando la pieza o usando las flechas.
3. Pulsar **Centrar** y tirar del cierre. También se puede pulsar **Abrir cofre** o Intro con el foco en el modelo. Comparar el interior. En ordenadores con puntero fino, probar el cursor marfil al pulsar los botones.
4. Dejar seleccionado Blender, cerrar Tallas y abrir el cofre de **F2** en el tablero. La apertura del expositor es una previsualización independiente. En la mesa siguen vigentes los permisos de la sala. Volver a **Tallas** para cambiar la pieza. Abrir una práctica nueva con el enlace directo deja atrás el estado de la anterior.

El taller escucha en el propio PC por el puerto 43231. Su archivo de práctica es `output/velada-blender/ensayos.sqlite3`. El lanzador puede volver a iniciarlo después de apagar el equipo. La sesión compartida habitual queda aparte. La opción de modelo es local a la pestaña. La descarga de esta primera malla se limita a `modelo=blender`.

## Qué mirar

| Contexto | Material de revisión | Criterio |
| --- | --- | --- |
| Estudio con Cycles | [Vídeo](../../docs/design/references/cofre-b1/Cofre-B1.mp4) · [Cerrado](../../docs/design/references/cofre-b1/cerrado.png) · [Abierto](../../docs/design/references/cofre-b1/abierto.png) · [Cierre](../../docs/design/references/cofre-b1/detalle.png) | Luz sobre el bisel y el metal, silueta desde arriba y hueco interior. |
| Navegador | [Original a la izquierda y Blender a la derecha](../../docs/design/references/cofre-b1/comparacion.png) · [Tres cuartos](../../docs/design/references/cofre-b1/tallas.png) · [Mesa](../../docs/design/references/cofre-b1/mesa.png) | Legibilidad a distancia, grosor del borde, continuidad de la bisagra y control con el puntero. |
| Fuente editable | [Cofre-B1.blend](../../docs/design/references/cofre-b1/Cofre-B1.blend) | Seis cámaras, textura de madera empaquetada y giro de la tapa en los fotogramas 1 a 48. |

**Pasadas.** Primero se fijaron el volumen, el fondo y el eje. En la segunda se ajustó el brillo y se trazó la taracea sobre la bóveda. En la tercera se corrigieron los cruces del adorno y se vació la bocallave. Para la cuarta se trasladaron la veta y las sombras de contacto de la madera al visor. El estudio mantiene una iluminación más rica. En Tallas se simplifican los biseles, el reflejo del metal y la fibra del forro. A la distancia de F2 se aprecia sobre todo el contorno y la separación de las bandas.

## Repetir con Python

Blender es [software libre](https://www.blender.org/about/license/). Se ha usado la [distribución portátil oficial 4.5.17 LTS](https://download.blender.org/release/Blender4.5/) para Windows de 64 bits, verificada con la [suma SHA-256 publicada](https://download.blender.org/release/Blender4.5/blender-4.5.17.sha256). Los comandos parten de la raíz del proyecto. Sustituir la ruta del ejecutable en otro equipo.

```powershell
$blender = "$env:LOCALAPPDATA\NOMA\Herramientas\blender-4.5.17-windows-x64\blender.exe"
$salida = 'output/velada-blender/ensayo'
& $blender -b --factory-startup --python-exit-code 1 --python scripts/blender/cofre.py -- --salida $salida --guardar --malla --ancho 1800 --muestras 32 --vistas cerrado,abierto,frente,planta,detalle,bisagra
```

Para una prueba puntual se pueden omitir `--guardar` y `--malla`, elegir una carpeta distinta y usar `--ancho 800 --muestras 8 --vistas cerrado`. Solo se genera la imagen elegida. Para conservar una versión nueva de la muestra web, revisar las vistas, copiar el binario resultante y recargar la pestaña de ensayo. El archivo editable queda en la carpeta de salida. Modificar a mano el .blend no actualiza la web. El exportador parte del modelo definido en [cofre.py](cofre.py).

```powershell
Copy-Item -LiteralPath "$salida/cofre-b1.bin" -Destination 'services/patio-de-ceniza/relieve/cofre-b1.bin'
python -B scripts/blender/abrir_tallas.pyw --solo-servidor
```

La vuelta de cámara se genera con la propia bisagra 3D en [expositor.py](expositor.py). Para revisar nueve encuadres antes de la secuencia completa, añadir `-- --prueba` al comando de Blender. El [codificador](secuencia.py) utiliza PyAV en el Python del sistema y necesita los 199 fotogramas. El resultado es un MP4 H.264 de 1440 × 1008 a 24 fotogramas por segundo.

```powershell
& $blender -b --factory-startup "$salida/Cofre-B1.blend" --python-exit-code 1 --python scripts/blender/expositor.py
python scripts/blender/secuencia.py $salida
```

## Medidas y pruebas

La caja tiene 498 × 304 mm de planta, 181 mm hasta la junta y una bóveda de 94 mm, sin contar los herrajes. La bisagra común está en (0, −157, 182) mm y abre 1,77 radianes. La web emplea el renderizador WebGL de Velada. La caja aporta 7.184 triángulos y la tapa 14.060. El atlas WebP de 1536 × 1536 contiene color y oclusión de contacto. La luz y los reflejos responden al visor. El archivo completo pesa 1.171.108 bytes y la respuesta local con gzip midió 470.994 bytes.

[La prueba de navegador](../test_velada_blender.cjs) necesita Playwright accesible desde Node. Admite `PLAYWRIGHT_MODULE` y `VELADA_URL` para otra instalación. Genera capturas en `output/velada-blender`. Comprueba la alternancia, el giro, la apertura, el regreso al tablero y que la primera malla de Blender solo se descargue al elegirla.

```powershell
$env:VELADA_GPU = '1'
node scripts/test_velada_blender.cjs --medir
node scripts/test_velada_blender.cjs --firefox
node scripts/test_velada_blender.cjs --movil
```

En Edge con aceleración gráfica y ventana de 1480 × 950 se observaron 4,2 ms de mediana y 4,3 ms de percentil 95 entre solicitudes de animación en ambos modelos al girar en Tallas. Se descartaron 24 intervalos iniciales y se tomaron 120 por pieza. Esto mide la cadencia del navegador en el equipo de prueba. Queda por medir el coste de GPU en una escena con varias piezas y en un teléfono real. La prueba táctil de 390 × 844 es emulada.

El [registro de diseño](../../docs/design/velada-manipulacion.md) recoge por separado la valoración del cofre, la reserva privada y el futuro recorrido de una pieza de la Forja hasta la ficha de clase.

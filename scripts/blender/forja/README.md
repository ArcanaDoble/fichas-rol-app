# La gaveta del máster

[Seguir la pluma y jugar con Bran](http://127.0.0.1:43244/reparto?guia=1) · [Ver el reparto hasta la cura, 41 s](../../../docs/design/references/velada-estudio/forja/Del-cofre-al-cinturon.mp4) · [Gaveta y aros, 31 s](../../../docs/design/references/velada-estudio/forja/La-gaveta-del-master.mp4) · [El cuarto objeto, 11 s](../../../docs/design/references/velada-estudio/forja/El-cuarto-objeto.mp4)

Arcana eligió **la gaveta para toda la Forja**. El yunque abre un solo cajón con el catálogo, sus muestras y su buscador. Al abrir el cofre o acercar botín aparecen tres aros independientes. El máster puede preparar la entrega en privado, incluso con la tapa abierta.

## Abrir en el PC

En Windows, haz doble clic en [Reparto guiado.pyw](Reparto%20guiado.pyw) después de encender el PC. Arranca el servidor local si hace falta y abre la guía en el navegador. Cada pestaña nueva del ensayo comienza con un cofre vacío.

También puedes iniciarlo desde la raíz con las dependencias de NOMA, Node y Python instalados.

```powershell
python -B scripts/blender/forja/abrir.pyw --sala --guia
```

[abrir.pyw](abrir.pyw) comprueba si el servidor local ya está en marcha. En otros sistemas, ejecuta `node scripts/blender/forja/servidor-sala.cjs` desde la raíz y abre el enlace en un navegador con WebGL 2. La sala de ensayo escucha en el propio PC. Para cambiar el puerto usa `PUERTO_REPARTO`.

## De F2 al cinturón

1. **Pulsa el yunque** del marco. Está a la izquierda en horizontal y abajo en vertical. Busca «poción» o coge el primer frasco rojo. El asa cambia de seis en seis. El buscador admite nombres, tipos y rarezas.
2. **Acerca el frasco al cofre** de F2 sin soltarlo. Aparecen los aros. Si te alejas vuelven a ocultarse. Suelta sobre uno de ellos para elegir el lugar o sobre la caja para ocupar el primero libre. También puedes tocar la muestra y después el destino.
3. **Abre la tapa**. El jugador ve el cofre abierto y el máster ve además la reserva. Toca la cerradura para que las miniaturas bajen al interior. Desde ahí también puedes cogerlas. Con la tapa cerrada, la cerradura permite consultar los tres aros sin abrir el cofre.
4. **Entrega la poción** arrastrándola desde el aro o el interior a E3, F3 o G3. Lo que queda en la caja sigue en secreto. Puedes reordenar dos aros arrastrando una pieza sobre otra. Una copia nueva de la gaveta requiere un aro vacío.
5. **Toca a Bran en F4** o pulsa el ojo para entrar en su puesto. Arrastra la poción de la loseta a su peana. Cuando la sala confirme la recogida, el frasco llegará al cinturón y Bran seguirá con 4 de 8 de vida.
6. **Úsala cuando quieras**. Vuelve a llevar el frasco del cinturón a Bran. Arrastra el d6 de Acción al frasco y lanza el d4 que sale de él sobre el mapa. Para rectificar, devuelve el frasco al cinturón y el d6 de Gastados a Acción.

**Dos ventanas.** Dentro del puesto de Bran, pulsa **Aparte**. En la primera pestaña pulsa **Gaveta** y deja la segunda con Bran. Cada puesto recibe su propia vista del mismo ensayo. Pulsar el ojo en el navegador del máster es una forma de probar ambos puestos en el mismo PC. Para probar los permisos del jugador usa la pestaña independiente.

**Continuidad.** Recargar la pestaña del máster vuelve a abrir la misma sala. La flecha circular comienza otro ensayo. El enlace limpio crea una sala nueva si se abre en otra pestaña. La apertura de la tapa es pública. La ordenación de la reserva y su historial son privados. Recoger una pieza invalida el historial anterior para impedir que el máster la duplique al deshacer.

**Alcance.** El máster tiene a la vista D1–H4 y Bran juega sobre el mapa completo. La poción de curación conserva el mismo identificador desde la loseta hasta el cinturón. Si no cabe, se queda en el suelo. En esta prueba los demás objetos recogidos siguen en **Mi alforja**. La Forja lee una copia local del catálogo. La sala usa `output/velada-estudio/forja/sala/ensayos.sqlite3`, aparte de las partidas. Los flujos de intercambio y el inventario completo siguen abiertos en el [estudio de diseño](../../../docs/design/velada-inventario.md).

## Taller visual

Abre [abrir.pyw](abrir.pyw) sin argumentos o usa `node scripts/blender/forja/servidor.cjs`. Esta [maqueta](http://127.0.0.1:43243/?guia=1) se reinicia al recargar la página. El ojo simula la vista pública en la misma pestaña. Para cambiar su puerto define `PUERTO_FORJA`.

- [Ver las miniaturas dentro del cofre](http://127.0.0.1:43243/?ejemplo=1). Alterna entre el interior y los aros con **R**. Prueba «guante blanco» para comparar los engastes que distinguen dos piezas homónimas.
- [Ensayar una cuarta pieza](http://127.0.0.1:43243/?ejemplo=1&capacidad=6). El primer grupo empieza lleno. Deja una cuarta pieza sobre la caja. El rodillo pasa al segundo grupo y puedes girarlo para regresar. Se ensayan tres posiciones visibles, sin fijar el límite de botín de una campaña.
- [Volver a la comparación de instrumentos](http://127.0.0.1:43243/?comparar=1#astrolabio). Pulsa **1** o **2** para alternar sin perder la reserva. En el astrolabio, el pergamino y la lupa permanecen quietos al girar el disco.

El lanzador ofrece `--guia` para la pluma. En la maqueta también admite `--detalle` para el encuadre de nueve losetas, `--seis` para la cuarta pieza y `--comparar` para recuperar las dos vistas.

## Controles

- **M** recoge o despliega la Forja desde el marco. **G** alterna la pluma y el puntero. **V** inclina la mesa. **B** cambia de perspectiva.
- **R**, el cierre o una pulsación mantenida sobre la caja muestran u ocultan los aros. **Av Pág** y **Re Pág** cambian de grupo en el ensayo de seis.
- **/** enfoca la búsqueda por nombre, tipo o rareza. Admite varias palabras y búsquedas sin tildes. Las flechas de madera cambian de tanda. La rueda del ratón y las flechas del teclado recorren el instrumento.
- **Tab** y **Entrar** permiten coger y depositar. **Esc** cancela. **Supr** devuelve la pieza seleccionada a la Forja. **Ctrl+Z** deshace el último cambio de contenido. La flecha circular reinicia la muestra o abre otra sala, según la prueba.

## Qué está modelado

El [catálogo local](../../../services/patio-de-ceniza/original/arte/utiles/forja.json) tiene 157 entradas. Dejamos fuera las 21 habilidades para este ensayo. De las 136 piezas restantes, siete tienen talla propia, 111 usan su ilustración en un medallón y 18 llevan iniciales porque carecen de lámina. No es una decisión de reglas sobre el botín admisible.

La [lámina de trabajo](../../../docs/design/references/velada-estudio/forja/laminas.md) conserva referencias y pigmentos. [modelar.py](modelar.py) exporta 13 grupos, incluidos el asa, la lente y los pasadores. [presentar.py](presentar.py) coloca las miniaturas en el archivo editable. El navegador usa Three.js, los mismos perfiles y el cofre B1 con la tapa y la aldaba articuladas. El frasco, el vendaje y el pergamino proceden del [estudio de Bran](../README.md).

[engastes.py](engastes.py) modela el aro, el sol, la luna, la cartela, la montura, el rodillo y el sello. [Escena editable](../../../docs/design/references/velada-estudio/forja/Engastes.blend) · [Yunque](../../../docs/design/references/velada-estudio/forja/sello.png). Las texturas de la gaveta permanecen ancladas al buscador. [entorno.mjs](entorno.mjs) agrupa las losetas inmóviles por material y conserva la elevación individual de las tres que reciben objetos. [ligero.py](ligero.py) reduce exclusivamente las mallas pequeñas para móvil. Se pueden comparar `&calidad=alta` y `&calidad=movil` antes de la almohadilla en la misma URL.

El primer estudio conserva los [tres diseños originales](../../../docs/design/references/velada-estudio/forja/tres-instrumentos.png) y la [escena editable](../../../docs/design/references/velada-estudio/forja/Tres%20instrumentos.blend). La [bandolera](http://127.0.0.1:43243/#bandolera) queda como referencia de equipamiento y fuera de la Forja actual.

## Repetir las comprobaciones

Para comprobar el visor sólo hacen falta los archivos exportados. En un PC con Playwright instalado, identifica el módulo con `PLAYWRIGHT_MODULE` si queda fuera del proyecto. La opción de Edge usa la aceleración gráfica de Windows.

```powershell
python -B scripts/blender/forja/abrir.pyw --solo-servidor
python -B scripts/blender/forja/abrir.pyw --solo-servidor --sala
python -B scripts/blender/forja/test_reparto.py -v
$env:VELADA_GPU = '1'
node scripts/blender/forja/probar.cjs
node scripts/blender/forja/probar.cjs --chrome
node scripts/blender/forja/probar.cjs --firefox
node scripts/blender/forja/probar.cjs --medidas
node scripts/blender/forja/probar-reparto.cjs
node scripts/blender/forja/probar-reparto.cjs --chrome
node scripts/blender/forja/probar-reparto.cjs --firefox
```

Sin `VELADA_GPU`, la primera línea de Node usa el Chromium de Playwright. [probar.cjs](probar.cjs) guarda capturas y estados en `output/velada-estudio/forja/pruebas/`. Comprueba las dos vistas, el archivo de la bandolera, la apertura, el acercamiento, la retirada sin soltar, el intercambio, los homónimos, el cuarto objeto, la guía, el teclado y el uso táctil simulado. `--medidas` revisa por separado 34 tamaños por cada vista y las dos inclinaciones. Los arrastres táctiles se comprueban en Chromium. Firefox recibe toques y arrastres con el ratón. Falta valorar la comodidad con personas en teléfonos físicos.

[probar-reparto.cjs](probar-reparto.cjs) recorre los dos puestos, la recogida, la cura, la rectificación, una respuesta incompleta y una recarga durante la confirmación. [test_reparto.py](test_reparto.py) usa una base temporal para comprobar además las revisiones públicas, los permisos, el identificador de la poción y la competición entre dos gestos sobre la misma pieza.

Con WebGL 2 y compilación en paralelo, [acabados.cjs](acabados.cjs) compone los materiales del puesto de Bran a partir de las fuentes de Velada. El navegador los prepara mientras el máster usa la gaveta. Si se entra inmediatamente o el navegador carece de la extensión, la primera entrada puede tardar varios segundos.

Para reconstruir la geometría con Blender 4.5, ejecuta desde la raíz los pasos que correspondan a lo que se esté modificando. El primero sólo hace falta si cambian los pigmentos. Guarda aparte los cambios manuales de los modelos antes de regenerarlos.

```powershell
node scripts/blender/forja/pigmentos.cjs
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/forja/modelar.py
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/forja/engastes.py
blender -b --factory-startup --python-exit-code 1 --python scripts/blender/forja/ligero.py
```

El segundo paso regenera `pigmentos/forjas.bin`, `pigmentos/forjas.json` y `Tres instrumentos.blend`. El tercero regenera las dos exportaciones de engastes y `Engastes.blend`. El último produce las copias de bolsillo en `pigmentos/ligero`. En las escenas editables se puede repetir la toma con F12.

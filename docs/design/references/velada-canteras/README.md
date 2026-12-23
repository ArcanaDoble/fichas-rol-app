# Velada · Cinco tableros con relieve

Estudio de losetas del 23 de diciembre de 2026. La mesa y las dos fichas mantienen la misma escala en las cinco vistas. El acabado está pendiente de valoración.

| Tablero | Centro | Esquinas |
| --- | --- | --- |
| [Ruinas](ruinas.jpg) | Dragón esculpido en las piedras rotas de una calzada | Columnas estriadas y rotas, aros de bronce, raíces y hiedra |
| [Bosque](bosque.jpg) | Sendero de tierra con pequeñas piedras y hojas a los lados | Corteza quebrada, anillos de crecimiento, setas, helechos y campanillas |
| [Roca](roca.jpg) | Espiral de un fósil incrustado en la piedra | Geoda abierta, vetas de pirita y puntas de cuarzo entre láminas de esquisto |
| [Hielo](hielo.jpg) | Fractura ramificada entre las placas de hielo | Agujas de hielo, abeto con bayas y cornisas de nieve |
| [Lava](lava.jpg) | Grietas encendidas entre bloques de basalto | Columnas de basalto partidas, coladas con costra oscura y grietas incandescentes |

[Ver seis detalles de las esquinas en la vista normal de juego](esquinas.jpg). Las hojas, las piedras y las raíces son parte de la malla de cada terreno y proyectan su propia sombra.

## En el móvil

La [vista inicial](vertical.jpg) y la [ampliación](ampliado.jpg) usan el ángulo habitual de juego. En el visor de comparación se puede hacer zoom con dos dedos, arrastrar con uno y alternar los cinco terrenos conservando el encuadre. Un doble toque acerca el punto elegido. Con la mesa ampliada, otro doble toque o el control central de zoom recuperan la vista general.

El visor muestra una primera imagen del tablero mientras carga los modelos. Si empiezas a moverlo durante la carga, conserva el encuadre hasta que levantes los dedos. Con el modelo cargado, el navegador desplaza la última vista y vuelve a dibujar el detalle en 3D al soltar. Si el dispositivo pierde el contexto gráfico, se puede seguir recorriendo la vista fija hasta que vuelva.

Para comparar una misma esquina, abre el visor con `?suelo=bosque&detalle=2` y cambia el terreno abajo. Los valores del 1 al 4 siguen el sentido horario desde la esquina superior izquierda en horizontal. Al girar el teléfono, el visor sigue mostrando la misma loseta.

Las imágenes de este directorio son capturas para revisar los diseños. Los modelos editables de Blender están en [Ruinas.blend](Ruinas.blend), que incluye el bosque en el mismo archivo, [Roca.blend](Roca.blend), [Hielo.blend](Hielo.blend) y [Lava.blend](Lava.blend).

### Qué se ha comprobado

En Chromium con una pantalla móvil simulada, el visor cargó unos 2,4 MB de recursos para Ruinas y 2,3 MB para Bosque. Al alternar entre ambos reutiliza las dos esquinas comunes. En 60 fotogramas de arrastre y zoom se desplazó el último dibujo sin volver a enviar la escena a WebGL.

En los cinco terrenos se compararon diez encuadres por orientación. Descartar las piezas que quedan fuera de la vista al ampliar mantuvo los mismos píxeles en los cien encuadres y redujo en conjunto un 65 % los triángulos enviados en esa pasada. Las sombras se calculan con la mesa completa. Estas mediciones son del visor de comparación en la Steam Deck. La fluidez en el teléfono y en una partida con animaciones se debe valorar por separado.

## Dentro del juego

Con `npm run velada`, abre [el ensayo de losetas](http://127.0.0.1:43218/velada/?tablero=ruinas&muestra=relieve). Usa **B** y **Mayús+B** o toca la letra en la parte superior. Desplaza una ficha por el centro para ver el corte de una pieza al levantar su loseta. Una ilustración de Cartografía oculta el terreno y el selector. El aspecto elegido es local al puesto.

[Generar las mallas y repetir las pruebas](../../../../scripts/blender/parajes/README.md)

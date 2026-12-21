# Gran Canal: prueba de maqueta
Tramo WebGL independiente. No lee ni cambia Firestore, la campaña, el Canvas, ni las salas del Patio.
Desde la raíz del proyecto: node docs/design/prototypes/gran-canal-3d/servir.cjs
Abrir en el mismo PC: http://127.0.0.1:43210/

- Arrastrar una peana sobre suelo accesible. El agua no es transitable; la pasarela conecta las plataformas.
- Construir: pintar piedra, pasarela o agua. Se recompone la geometría y se guarda en el navegador; deshacer durante la sesión.
- Rueda para acercar, botón derecho para girar, cuadrícula y cámara cenital opcionales.
- No implementa combate, sincronización entre puestos ni importación desde la campaña.

Arte:
- Los mapas de textura de piedra, mampostería y tablones proceden de [Stone Tiles](https://polyhaven.com/a/stone_tiles), [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) y [Dark Wooden Planks](https://polyhaven.com/a/dark_wooden_planks), de Poly Haven (CC0).
- Nogal y retrato de Bran, recursos del Patio local. Calígula usa la imagen aportada por el usuario, solo para la prueba local.
- Las mallas, luces, proyección de cuadrícula y agua se componen en tiempo real; no usa una imagen del mapa como fondo.

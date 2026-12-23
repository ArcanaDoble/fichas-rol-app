# Velada · Tablero D

[Abrir el taller local](../abrir_tablero.pyw) · [Jugar en el navegador](http://127.0.0.1:43236/velada/) · [Ver el recorrido en vídeo](../../../docs/design/references/velada-losas/Tablero-D.mp4) · [Abrir el modelo en Blender](abrir_en_blender.pyw)

![La mesa de Velada en el navegador](../../../docs/design/references/velada-losas/mesa-d.png)

## En la mesa

En Windows, haz doble clic en `scripts/blender/abrir_tablero.pyw`. El taller escucha en el puerto local 43236 y guarda las partidas de ensayo en `output/velada-blender/tablero/mandos.sqlite3`. Para seguir en una partida ya abierta, recarga su pestaña conservando la dirección completa. Para invitar a alguien usa el enlace de su puesto en Partida. Conserva en privado la dirección del máster.

1. En **Zonas**, coge la muestra de agua y arrástrala hasta una loseta. Detente un instante y recorre las casillas contiguas para dibujar un río. Cierra Zonas.
2. En **Medir**, señala dos casillas para tender el cordel. Sólo lo ves tú. Recógelo con **Esc**. La pluma de **Señalar** deja una marca para quienes ven esa casilla.
3. Pulsa la brújula de **Mapa**. El carrete y la pluma ceden su lugar a las ruedas de **Ancho** y **Alto**. Desde la vista inicial, arrastra hacia la izquierda para ensanchar o hacia abajo para añadir altura. Si orbitas, deja el puntero sobre la rueda para consultar el sentido de arrastre. Si giras la pantalla, la medida horizontal y la vertical siguen los lados visibles del tablero. También puedes usar las reglas del pliego.
4. Mientras sujetas una rueda, observa el cambio en la pizarra, las letras, los números, las zonas y las fichas. La medida provisional cabe en el marco original, así que las casillas pueden verse rectangulares. Una peana roja avisa de que quedaría fuera. **Esc** antes de soltar recupera la medida anterior. Soltar envía la nueva medida al juego. Haz la prueba de recorte en una sala de ensayo.
5. Cierra el pliego. Entra en **Orbitar → Tablero** y gira para ver el perfil de las cantoneras, las cajas de los mandos y el canto de las piedras.

El [vídeo](../../../docs/design/references/velada-losas/Tablero-D.mp4) se grabó en una sala de prueba de 6 × 4. La pluma del tutorial hace visible el puntero durante la grabación. La aguja de la brújula, el carrete y la pluma del tintero forman parte de la mesa interactiva.

En la [prueba de dos puestos](../../../docs/design/references/velada-losas/dos-puestos-d.png), el máster ensayó un cambio de 6 × 4 a 8 × 4. El invitado vio 24 casillas hasta soltar la rueda y recibió 32 al confirmar. Las tres losas de río se conservaron. Se usaron dos sesiones de navegador en el mismo PC.

## Acabados

D es la versión habitual. Los siguientes enlaces abren comparaciones locales. Pulsa **B** o toca la piedra de la cabecera para alternar las versiones. Sólo cambia tu vista.

| Comparación | Qué observar |
| --- | --- |
| [B y A](http://127.0.0.1:43236/velada/?losas=talladas) | [La veta de la pizarra, la rosa y las juntas](../../../docs/design/references/velada-losas/rosa-ab.png) |
| [C y B](http://127.0.0.1:43236/velada/?marco=tallado) | La sección de nogal, las reglas embutidas y las cantoneras de latón |
| [D y C](http://127.0.0.1:43236/velada/?mandos=tallados) | [Las curvas del larguero y el encaje de los instrumentos](../../../docs/design/references/velada-losas/mandos-d.png) |

Los controles dependen del puesto. El máster tiene Mapa, Zonas y Señalar. Cada jugador conserva Medir. Los mapas ilustrados mantienen su propio soporte. En pantallas estrechas los rótulos se abrevian y Zonas puede pasar al borde de la pantalla.

Las copas dejan [un claro sobre cada mando](../../../docs/design/references/velada-losas/claros-d.png) cuando se interponen ante la cámara. Siguen proyectando su sombra completa y conservan la misma posición y las reglas de visión. Conviene revisar El Paso del Fresno en vertical y de nuevo al girar 180 grados.

## En Blender

El [archivo editable](../../../docs/design/references/velada-losas/Tablero-D.blend) incluye las cinco texturas, la tipografía y su licencia. El lanzador abre la instalación portátil de Blender 4.5 en Windows. También se puede abrir el archivo directamente.

![Montaje en Blender](../../../docs/design/references/velada-losas/estudio-d.png)

- En el selector de escenas, cambia entre **01 · Partida** y **02 · Cartografía**. Ambas comparten las piedras, el marco y los mandos superiores. En la segunda se ven las dos ruedas.
- En la colección **02 · Veinticuatro losas**, selecciona **Pizarra C3**. Pulsa **G**, **Z**, escribe `3.125mm` y confirma. Sólo se eleva [su cuarto de rosa](../../../docs/design/references/velada-losas/alzado-d.png). Usa **Ctrl+Z** para devolver la piedra a su asiento.
- **F12** renderiza la cámara de la escena. El paso entre centros es de 50 mm. La escala del modelo sirve para comprobar juntas y apoyos. El tablero del navegador se adapta al tamaño de cada mapa.

## De la talla al navegador

El taller produce los perfiles de dos piedras, la rosa, las cantoneras, las cajas de esmalte y latón y las dos ruedas. En el juego se reutilizan esas piezas con WebGL 2. La sección de nogal se prolonga según el número de casillas, el puesto y los instrumentos que se estén usando. Los caracteres y cifras variables se estampan en las placas. La aguja conserva su eje propio. Las animaciones y los gestos se resuelven en el navegador.

- [Piedra y rosa](../losas/crear.py). La pizarra tiene nueve cortes de veta. El modelo cercano usa 226 triángulos por piedra y el ligero, 70. Se utiliza el ligero en el modo económico y a partir de 97 casillas. La cara, el bisel y el canto comparten el dibujo. Los índices se preparan una vez por perfil y se reutilizan por bloques. En [el grabado](../losas/imprimir.py), el color, las normales y el metal de la rosa permiten que el brillo siga a la cámara sin dibujar todo el relieve de Blender en cada fotograma.
- [Bastidor](../marco/crear.py). La madera y su perfil incluyen la regla interior. Las cuatro cantoneras comparten una fundición con tornillos, estrella y hojas. Un acabado provisional de la misma mesa cubre la moldura durante la descarga de la veta.
- [Instrumentos](../mandos/crear.py). El alojamiento determina tanto la curva del listón como el apoyo del útil. El carrete, el tintero y la muestra de Zonas conservan sus gestos. Las áreas de contacto siguen a los mandos al girar y al cambiar de escala.
- [Montaje](crear.py). El [patrón](patron.cjs) recoge las mallas y el asentamiento de las piezas en una sala de ensayo de 6 × 4. El estudio reúne esos datos, el modelo completo de la rosa y las texturas que utiliza el juego. Guarda dos escenas en el mismo archivo. El modelo sirve para inspeccionar y renderizar. Editar el archivo de estudio por sí solo no modifica el navegador.

### Reconstrucción en Windows

Desde la raíz del proyecto, en PowerShell. Se utilizó Blender 4.5.17 portátil, Python con FontTools, Brotli y Skia PathOps, más el Node y Playwright del entorno local. La carpeta de resultados se mantiene separada de los recursos del juego.

```powershell
$blender = "$env:LOCALAPPDATA\NOMA\Herramientas\blender-4.5.17-windows-x64\blender.exe"
$lab = "output/velada-blender"
$out = "$lab/tablero/talla-D"
python -m pip install --target "$lab/tools" fonttools brotli skia-pathops
$previo = $env:PYTHONPATH
try {
    $env:PYTHONPATH = "$lab/tools"
    python -B scripts/blender/mandos/fundir.py --salida "$out/letras.ttf"
} finally {
    $env:PYTHONPATH = $previo
}
function Invoke-TallaVelada([string]$modulo, [string[]]$opciones) {
    & $blender -t 6 -b --factory-startup --python-exit-code 1 -P "scripts/blender/$modulo.py" -- --salida $out @opciones
    if ($LASTEXITCODE) { throw "Falló $modulo" }
}
Invoke-TallaVelada "losas/crear" @()
Invoke-TallaVelada "marco/crear" @()
Invoke-TallaVelada "mandos/crear" @("--nogal","$out/moldura.webp","--fuente","$out/letras.ttf")
Invoke-TallaVelada "losas/imprimir" @("--grabar")
```

Antes de llevar cambios al juego, comparar `loseta.json`, `guarnicion.json`, `mandos.json`, `pizarra.webp`, `rosa.webp` y `moldura.webp` con los aprobados en [relieve](../../../services/patio-de-ceniza/relieve). El muestreo de Cycles puede producir diferencias en algunos píxeles. La segunda fase toma el patrón y las texturas de la versión **instalada en el juego**. Repetirla si cambia el encaje.

```powershell
python -B scripts/blender/abrir_tablero.pyw --solo-servidor
$env:VELADA_URL = "http://127.0.0.1:43236"
$env:NODE_PATH = "$env:USERPROFILE\.codex\skills\develop-web-game\node_modules"
$env:VELADA_GPU = "1"
node scripts/blender/tablero/patron.cjs $out
Invoke-TallaVelada "tablero/crear" @("--ancho","2016","--muestras","68","--vistas","Velada","Medir","Regla","Mapa","Zonas","Canto","Alzado")
& $blender --disable-autoexec -b "$out/Tablero-D.blend" --python-exit-code 1 -P scripts/blender/tablero/comprobar.py
```

Para generar sólo el modelo, omitir `--vistas` y la lista de cámaras. El archivo de referencia y los renders elegidos se conservan en [velada-losas](../../../docs/design/references/velada-losas).

### Comprobaciones

```powershell
python -B scripts/blender/tablero/abrir_en_blender.pyw --comprobar
node scripts/test_velada_losas.cjs
node scripts/test_velada_losas.cjs --firefox
```

El primer comando reabre el archivo de referencia, comprueba los apoyos y eleva C3 en memoria. Los otros dos necesitan el taller y las variables de la fase anterior. Abren salas de prueba y revisan la carga de la madera, las tres comparaciones, el puesto invitado, el alzado de C3, el giro, el río al cambiar el ancho, la cancelación, el mapa de 26 × 26 y el soporte ilustrado. Se prueba el arrastre en perspectiva y la cancelación en dos orientaciones. Los tamaños de teléfono y los toques están emulados. La prueba de cancelación táctil se ejecuta en Chromium. La prueba de rendimiento en un móvil físico sigue pendiente.


# 🎮 Fichas Rol App

**Acceso a NOMA: [nomarol.web.app](https://nomarol.web.app).** Enlace gratuito corto, añadido el 04/11/2026 dentro del mismo proyecto de Firebase. Conserva la base de datos, imágenes y campañas; [el enlace anterior](https://base-de-datos-noma.web.app) sigue operativo. La publicación habitual de Hosting actualiza ambos sitios. [Configuración y comprobaciones](docs/maintenance/short-hosting/README.md).

El [sistema de Roguelite para Foundry](integrations/foundry/README.md) incluye un catálogo offline con las ilustraciones empaquetadas. Se puede abrir el catálogo directamente desde un clon del proyecto.

Para importar armas y armaduras desde tu hoja de Google Sheets, configura `REACT_APP_GOOGLE_SHEETS_ID` en un archivo `.env` local. [Plantilla de configuración](.env.example).

### Steam Deck y Linux · Canvas 2D y Velada 3D

En modo escritorio, abre Konsole con Git, Node.js 22, npm y Python 3 con `venv` y `pip`. Ambos proyectos se descargan juntos. El primer bloque instala también el servicio auxiliar de las salas y deja Python aislado en tu carpeta personal.

```bash
git clone --depth 1 --branch codex/steam-deck https://github.com/ArcanaDoble/fichas-rol-app.git
cd fichas-rol-app
npm ci
npm --prefix services/canvas3d ci
python3 -m venv "$HOME/.venvs/noma"
source "$HOME/.venvs/noma/bin/activate"
python3 -m pip install -r services/patio-de-ceniza/requirements.txt
```

- **Velada 3D** · Ejecuta `npm run velada` y abre [la mesa](http://127.0.0.1:43218/velada/), [Bran contra los goblins](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=goblins) o [el ogro](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro). Los lanzadores `.pyw` de Windows usan otro puerto. La práctica local funciona sin Firebase y guarda los ensayos en ese equipo.
- **NOMA y Canvas 2D** · Copia de forma privada el `.env` del PC a la raíz del proyecto o completa las variables de [la plantilla](.env.example) en un nuevo `.env`. Ejecuta `npm start` y abre [NOMA](http://localhost:3000/). Mantén el archivo de configuración fuera de Git.

En nuevas terminales, entra en `fichas-rol-app` y activa de nuevo el entorno con `source "$HOME/.venvs/noma/bin/activate"`. Para actualizar la copia utiliza `git pull --ff-only` antes de empezar. Repite la instalación de las dependencias cuyos archivos de versiones hayan cambiado.

### Canvas 3D de Roguelike · Prototipo local

**Ficha de Bran.** El acabado elegido es [D · Pátina, bronce y madera](docs/design/references/velada-velas/bran-patina.jpg). [Ver los dos perfiles](docs/design/references/velada-velas/bran-perfil.jpg). Para probarlos también sobre los retratos del bestiario, abre el encuentro del ogro con [A · Cobre](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&peanas=cobre) o [D · Pátina](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&peanas=patina). En **Tallas**, arrastra la ficha y pulsa **B** o toca **Ver A** / **Ver D**. Cambia el canto y se mantienen la pose y el retrato plano. **Tamaños** compara las cinco bases, de ½ a 4×4. Cierra la lupa para luchar. Los enlaces anteriores con `peanas=relieve` abren D. [Moldes y archivos de Blender](scripts/blender/README.md#cobre-y-pátina).

**Furia de Bran.** [Propuesta de nivel 1](docs/rules/laboratorio/bran/furia.md) con d4 por herida, Exponerse con d4 y fusiones hasta d12. Incluye la recomendación de separar Crítico de la generación de Furia y las variantes estudiadas. Se mantienen el maestro y las pruebas publicadas.

**Furia contra la IA en la mesa 3D.** En Windows, haz doble clic en [abrir_furia.pyw](scripts/blender/abrir_furia.pyw). Juegas con Bran en una sala de práctica local. Empieza por [los dos goblins](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&combate=goblins) o prueba [el ogro](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro) para comparar el gasto y la fusión de dados. [Cómo jugar y qué se está probando](docs/rules/laboratorio/bran/furia.md#prueba-en-la-mesa-3d).

El estandarte rojo lleva el nombre del atacante. La pluma señala el dado que puedes tocar. **Tirar** permite que el rival lance. Si prefieres exponerte, arrástrale antes el **d4 del cuenco rojo** que hay entre Pérdida y Furia. Cuando los dados lleguen a Bran, arrastra una Acción a su peana si quieres defenderte. Toca un dado del ataque o la palabra **Aceptar** para resolver el golpe completo. **Sin réplica** renuncia al excedente de defensa y deja a Bran en su sitio.

En la mesa 3D compartida, la pluma también permite aceptar el golpe a quien controla la ficha atacada y al máster. Al pasar el ratón, el dado que vas a tocar se ilumina junto con los demás dados de ese ataque. Para verlo de cerca pulsa **Orbitar → Tablero**. La pluma sigue los dados al cambiar de perspectiva. Puedes resolver la tirada en esa vista y volver con **Mi puesto**.

**Duelo y tamaños.** Levanta a Bran y busca las espadas cruzadas. Señalan los destinos que te dejan en duelo. Al acercarlo a un rival normal (½), este le hace sitio. Suelta para compartir la loseta en diagonal o cancela para volver sin gastar pasos. Ambas peanas conservan su tamaño. El ogro y el trol (1×1) y el cíclope (2×2) ocupan toda su base. Para trabarte con un Grande, deja a Bran junto a cualquier casilla de su perímetro, incluidas las esquinas. En duelo, el hacha conserva sus rasgos y el mandoble mantiene el coste de dos Acciones, pero pierde Crítico y Barrido. La Furia repite sus propios máximos.

Si tienes los tres huecos de Furia llenos, el d4 sobrante se posa en el cuenco. Arrástralo al dado que quieras mejorar. Toca **Ronda** para ver quién lanzó cada dado, los críticos, la defensa y la Vida perdida. La ficha de prácticas tiene un hueco de Descarte para la poción y su d4.

La Furia puede descansar en una losa sin gastarse. Al soltar un dado sobre un rival, se coloca junto a la peana. Puedes retirarlo o cambiarlo de sitio hasta que lances el arma. Pulsa **Esc** mientras lo arrastras para devolverlo a su punto de partida.

**Bran de nivel 1 en papel o en 2D.** Abre [la cantera](docs/rules/laboratorio/publicados/Velada-Bran.html) en un navegador o usa [la hoja 4 para imprimir](docs/rules/laboratorio/publicados/Velada-Bran-mesa.pdf#page=4) y [el reto del móvil](docs/rules/laboratorio/publicados/Velada-Bran-movil.pdf#page=17). En esta prueba local de reglas se pueden repetir posiciones con y sin Arrollar, mover los dados del Barrido y comparar dos variantes de Furia con el maestro. [Cómo jugar, supuestos y resultados](docs/rules/laboratorio/bran/README.md). Las dos decisiones siguen abiertas. La prueba funciona por separado del Canvas 3D y de las partidas.

**Estudio de jugabilidad.** [¿Me dejas tu dos?](docs/rules/laboratorio/README.md) compara cuatro formas de jugar sobre las mismas casillas. La revisión del 20 de diciembre mantiene la Presión como referencia. El ensayo de daño por parejas, incluida la ronda interactiva [El dos de Mara](docs/rules/laboratorio/publicados/Velada-El-dos-de-Mara.pdf), se conserva como material de investigación descartado para el reglamento.

**La gaveta del máster.** En Windows, `python -B scripts/blender/forja/abrir.pyw --sala --guia` abre [el ensayo local con Bran](http://127.0.0.1:43244/reparto?guia=1). Despliega la gaveta con el yunque. Al abrir el cofre o acercarle una pieza aparecen tres aros separados. Deja una poción delante del cofre, toca a Bran en F4 para entrar en su puesto y arrastra el frasco desde la loseta hasta su peana. Vuelve a cogerla del cinturón, paga con un dado de Acción y lanza el d4 del frasco. La prueba usa un archivo local independiente. [Del cofre al cinturón, 41 s](docs/design/references/velada-estudio/forja/Del-cofre-al-cinturon.mp4) · [Guía y modelos de Blender](scripts/blender/forja/README.md) · [Gaveta y cofre en 31 segundos](docs/design/references/velada-estudio/forja/La-gaveta-del-master.mp4) · [El cuarto objeto](docs/design/references/velada-estudio/forja/El-cuarto-objeto.mp4).

**La poción de Bran.** Abre el [estudio de Velada](scripts/blender/README.md#estudio-de-velada) y sigue la pluma en [El cinturón](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=equipo). Toca a Bran, lleva las huellas a su peana y después la poción. Paga con el 2 de Acción. El [d4 de ámbar](docs/design/references/velada-estudio/listo-para-curar.png) sale del frasco y espera junto a Bran. Lánzalo al mapa para curarte. [Ver el recorrido con sonido](docs/design/references/velada-estudio/Bran-pocion-a-mano.mp4) · [Lupa 3D del pergamino](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&estudio=pergamino&lupa=1).

[Prueba libre con Bran a 4 de 8](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&inicio=cura). Arrastra el frasco a la peana de Bran. Lleva un dado de Acción al frasco y lanza el d4 al mapa. [Ver cómo se repite y se devuelven las piezas en 18 segundos](docs/design/references/velada-estudio/Bran-rectificar.mp4).

**Rectificar durante tu turno.** Con el visto bueno verbal del máster, lleva el d4 a Bran para repetir. El último resultado sustituye al anterior. Devolver el frasco al cinturón revierte la cura salvo que la Vida haya cambiado después. Recupera el dado pagado arrastrándolo de Gastados a Acción. Son dos gestos independientes.

En el [turno de ataque](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&inicio=ataque), lleva un dado de Acción al duende y suelta después el dado del hacha sobre él. Lee el golpe y la Vida que perdió el rival en la ficha. [Ver bloqueo, herida y derrota](docs/design/references/velada-estudio/Bran-contacto.mp4). Arcana eligió el forro de cuero unido al cofre en el [estudio de inventario](docs/design/velada-inventario.md). La propuesta sigue en fase de diseño.

**Pistas de Bran en la madera.** En el [duelo sin tutorial](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1), mueve el 2 entre el duende y la peana de Bran. El último corazón muestra si peligra y la presión prevista cambia al acercar el dado. Suéltalo sobre Bran y toca la peana para cerrar la defensa. Si lo devuelves al paño, conservas el dado. [Ver el gesto en vídeo](docs/design/references/velada-estudio/Bran-defensa.mp4).

**Estudio de Velada.** [Abrir la práctica en Windows](scripts/blender/abrir_estudio_velada.pyw) inicia una mesa local separada de la campaña. En [Reacción](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=reaccion), defiende a Bran con el 6 y el 4. El mismo dado gira al 2 sobrante. Arrástralo al duende o a una loseta. En [Defensa y cambio de arma](http://127.0.0.1:43241/velada/?ficha=bran&duelo=1&detalle=1&guia=defensa), acerca un dado libre al mandoble para anticipar la CD y suéltalo para pagar. El fresno B y la poción B ya están en la mesa. [Lupa 3D y pruebas](scripts/blender/README.md#estudio-de-velada).

**Bran en la mesa 3D.** [Iniciar la prueba en PC](scripts/blender/abrir_bran.pyw) abre el tutorial de Furia en una sala de ensayo local. Acumula dados rojos sobre el duende, añade un dado de Acción y arrastra el del arma al duende para resolver el golpe. La guía también recorre defensa, reacción, equipo y recuperación de dados. [Piezas de Blender](scripts/blender/bran/crear.py) · [Decisiones y próximos ensayos](docs/design/velada-plan.md) · [Tutorial de dos vistas con el servidor de prueba activo](http://127.0.0.1:43238/velada/compartir).

**Ficha de clase y defensa.** La [revisión de trabajo del maestro 0.2.42](docs/rules/maestro-0.2.42-defensa.docx) permite defenderse con los dados de acción sin gastar, sin reserva previa. La [prueba de Bran](docs/design/velada-manipulacion.md#una-jugada-para-comparar-con-canvas-2d) recoge tres resultados comprobados en Velada y las diferencias pendientes con el combate de Canvas 2D.

**Tablero D de Velada.** La pizarra verde, la rosa y el marco curvo de nogal son el acabado habitual de la [mesa 3D](http://127.0.0.1:43218/velada/). Mapa, Zonas, Medir y Señalar se apoyan en el propio listón. Al abrir Mapa, las ruedas de Ancho y Alto ocupan el lugar del carrete y la pluma. La mesa habitual carga las nuevas piezas al reiniciar su servidor. Para probarlo sin tocar las salas habituales, arranca [el taller local](scripts/blender/abrir_tablero.pyw) y abre [la comparación C/D](http://127.0.0.1:43236/velada/?mandos=tallados). Pulsa **B** o toca la piedra de la cabecera. Sólo cambia tu vista. [Mesa en juego](docs/design/references/velada-losas/mesa-d.png) · [Recorrido en vídeo](docs/design/references/velada-losas/Tablero-D.mp4) · [Tablero editable](docs/design/references/velada-losas/Tablero-D.blend) · [Cómo probarlo y reproducir la talla](scripts/blender/tablero/README.md).

**Cofre de Velada.** La mesa 3D ya usa la talla B1 de Blender en madera oscura y mate. Inicia [Velada](services/patio-de-ceniza/abrir_velada.pyw) y [acércate al cofre](http://127.0.0.1:43218/velada/?escena=paso&talla=cofre). Puedes girar la pieza, ampliar el grabado y tirar de la cerradura. Sal con Esc para probar el cofre de la casilla F2. La tapa conserva su recorrido incluso si el modelo termina de cargar a mitad del gesto. Se ha eliminado la transferencia repetida de una textura en las [escenas con varios cofres](scripts/blender/README.md#coste-de-varios-cofres-en-la-mesa). La [práctica con el máster y Bran](http://127.0.0.1:43218/velada/compartir) permite ver qué recibe cada puesto. [Comparar la talla con la referencia](scripts/blender/comparar.html) · [Vídeo](docs/design/references/cofre-b1/tallado/Cofre-B1-tallado.mp4) · [Abrir en Blender](scripts/blender/abrir_estudio.pyw) · [Modelo editable y pruebas](scripts/blender/README.md).

**Primer ensayo de Blender.** Haz doble clic en [abrir_tallas.pyw](scripts/blender/abrir_tallas.pyw) o entra en [Tallas](http://127.0.0.1:43231/velada/?escena=paso&talla=cofre&modelo=blender) si el taller ya está activo. Gira el cofre, abre la tapa y pulsa **Ver original**. Se mantiene la postura. Al cerrar Tallas puedes probarlo en F2 de una sala local independiente. [Vídeo de estudio](docs/design/references/cofre-b1/Cofre-B1.mp4) · [Modelo editable](docs/design/references/cofre-b1/Cofre-B1.blend) · [Cómo repetir la prueba](scripts/blender/README.md).

**Prueba compartida.** [El paso del Fresno a dos vistas](http://127.0.0.1:43218/velada/compartir) abre una sala nueva para el máster y Bran en el mismo PC. Una pluma guía la apertura de la puerta, el cambio de visión desde la ventana y la entrega de una poción desde la reserva privada del cofre. [Instrucciones y prioridades](docs/design/velada-plan.md#práctica-a-dos-vistas) · [Ver la partida grabada](docs/design/references/patio-velada-practica.mp4).

**Prueba de acabado del B1.** Con el taller activo, [alternar Inicial y Pátina](http://127.0.0.1:43231/velada/?escena=paso&talla=cofre&modelo=blender&acabado=patina) conserva exactamente la misma geometría de Blender. [Ver ambos acabados](docs/design/references/cofre-b1/patina.png). El [estudio de volumen sin textura](docs/design/references/cofre-b1/forma.png) es una propuesta independiente.

**Abrir Velada en Windows.** Haz doble clic en [abrir_velada.pyw](services/patio-de-ceniza/abrir_velada.pyw). El lanzador inicia el servidor local si está apagado, comprueba el servicio de salas y abre la mesa en el navegador predeterminado. Para retomar una partida anterior, usa después su dirección completa guardada.

**Patio de Ceniza en 3D.** Ejecuta `npm run velada` y abre [la mesa dirigida](http://127.0.0.1:43218/velada/). Usa las dependencias de NOMA y Python 3 con Pillow. WebGL 2 dibuja sobre la misma mesa las losetas, la ficha, los cajones, el equipo, las peanas y los dados. Sin WebGL 2 se conserva el dibujo clásico del Patio. El archivo de ensayo sigue en `%LOCALAPPDATA%\NOMA\Velada\ensayos.sqlite3`. Guarda en privado el enlace completo del máster y usa **Partida → Puestos** para invitar.

**[Jugar El paso del Fresno](http://127.0.0.1:43218/velada/?escena=paso)** abre una sala de prácticas independiente. Desde **D5**, Bran puede abrir el postigo que corona los escalones. Desde **F4** ve el cofre de **F2** por la ventana. Compara los dos puntos con **G**. La tapa y el botín son cosa del máster. Recarga para seguir en esa misma práctica o abre [la ruta habitual](http://127.0.0.1:43218/velada/) en la misma pestaña para recuperar la partida previa.

**[Probar los cuatro puestos](http://127.0.0.1:43218/velada/?escena=grupo)** prepara a Bran, Gala, Teo y Ena en una sala nueva. Pulsa **G** o el ojo, elige a Gala y usa **Jugar como Gala** para abrir una pestaña independiente. En la del máster, sal del visor con **Esc**. Abre el cofre de **F2** y deja cinco monedas en **F3**. Bran ve el oro, Gala ve el cofre y el oro, Teo solo ve el cofre y Ena está en la niebla. En la partida habitual el visor sigue siendo de consulta.

En **Gala, Teo y Ena** la ficha queda al alcance del pulgar. Arrastra una pieza visible sobre tu peana o sobre [el retrato de tu ficha](docs/design/references/patio-velada-alforja.png). El rótulo **Guardado** confirma que la sala ha recibido la pieza. Toca el retrato para abrir **Mi alforja**. Toca un dado para tirarlo o arrástralo hacia el mapa. El hueco conserva su valor mientras el dado está en la mesa. Usa **Orbitar → Ficha** para jugar desde [la bandeja en relieve](docs/design/references/patio-velada-gala.png). En la ficha de Bran se ha corregido el canto del cajón de Equipo que ocultaba parte de los títulos al acercar la cámara.

La vista inicial conserva la orientación de lectura. Con **Orbitar** o **O** puedes rodear la mesa, inclinarte sobre el borde y jugar desde otro ángulo. Arrastra la madera para girar, usa la rueda para acercarte y vuelve con **Mi puesto**. En **Tallas** puedes girar el [d20 de obsidiana](http://127.0.0.1:43218/velada/?talla=d20), comparar materiales y examinar la [peana de Bran](http://127.0.0.1:43218/velada/?talla=bran). [Controles, capturas y límites](docs/design/velada-plan.md).

**Tallas → Peanas.** En el [muestrario](http://127.0.0.1:43218/velada/?talla=peanas), todas las fichas llevan D de serie. El canto que se elige vale para todas las de ese navegador. También se puede abrir el [muestrario de Alas y Fauce](http://127.0.0.1:43218/velada/?talla=peanas&peanas=alas) para ver las plumas de latón y los colmillos de cobre en las fichas de ½. Pulsa **Tamaños** para ver la misma ilustración desde ½ hasta 4×4 sin modificar la partida. En pantallas estrechas busca el icono de cuadrícula. **Fichas** vuelve a las piezas de la mesa. [Ver los cinco tamaños en el tablero](docs/design/references/velada-estudio/Peanas-en-mesa.png) · [Ver el giro en la lupa](docs/design/references/velada-estudio/Ouroboros.mp4)

**Fichas grandes del bestiario, en prueba.** Abre [el ogro de 1×1 junto a Bran](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&huella=1&peanas=bestiario&acabado=completa). Toca el esmalte para probar una herida o usa **Re Pág** y **Av Pág**. Arrastra para inclinar y pulsa la corona o **J** para ver el paisaje de jefe. **B** recorre los acabados y **1–5** eligen liso, paisaje, nombre, vida o conjunto. Pulsa **Fichas** para cambiar de criatura. **Esc** vuelve al combate sin aplicar las heridas del ensayo.

En [la mesa de prueba](http://127.0.0.1:43218/velada/?peanas=bestiario), el máster puede marcar [**Jefe** al preparar la entrada](docs/design/references/velada-peanas/marcar-jefe.jpg) de una criatura. El grabado en madera distingue a los jefes con independencia del tamaño. Desde 1×1, el anverso lleva el nombre y la vida que pueda ver cada puesto. Si Bran queda debajo del ogro, [su banderín se aparta por el canto](docs/design/references/velada-peanas/duelo.jpg) para dejar la vida a la vista. [Duelo en vertical](docs/design/references/velada-peanas/duelo-movil.jpg) · [Ver el giro](docs/design/references/velada-peanas/giro.mp4) · [Cinco escalas](docs/design/references/velada-peanas/tamanos.jpg) · [Vista vertical](docs/design/references/velada-peanas/vertical.png) · [Taller de Blender](scripts/blender/README.md#canto-del-bestiario).

**La serpiente de bronce (retirada).** Ya no sale en la mesa. Para compararla, abre [el ogro en la lupa](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=ogro&talla=peanas&huella=1&peanas=aros). Desde 1×1 el aro es circular y lleva una cabeza por casilla de lado. Arrastra las escamas para girar sólo el aro o el retrato para inclinar la pieza completa. Acerca con la rueda o separando dos dedos. **Voltear** (V) enseña el reverso y **Centrar** restaura la pose. En el tablero, el aro se mueve al levantar la pieza. Las casillas ocupadas y las reglas de duelo se conservan. [Taller de Blender y pruebas](scripts/blender/README.md#peanas-de-héroes-y-enemigos).

**La noche de velas (ensayo).** [Entra en la cripta](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=velas) con Bran. Toca la puerta, prende la antorcha junto a la ficha, mueve a Bran dos casillas a la derecha hasta D3 y toca el brasero de E2. Con **O** puedes orbitar y con **Esc** volver al puesto. El farol se puede arrastrar a una losa vecina. Alumbra tres losas y no se gasta. La antorcha alumbra cinco y pierde una por ronda. Un brasero encendido la repone y alumbra toda la noche. Las losas hundidas suben al recibir luz. Al ganar, la sala queda en la madera de ese navegador. En la cripta, el brillo del farol y de la antorcha recorre el canto de bronce de Bran. Para [comparar los cantos con el fuego encendido](http://127.0.0.1:43218/velada/?ficha=bran&duelo=1&detalle=1&combate=velas&peanas=patina), pulsa **B** o toca el nombre del acabado. La partida normal oculta ese control. Las reglas de luz siguen en prueba. [Vídeo del encendido](docs/design/references/velada-velas/lumbre.mp4) · [Concepto y reglas](docs/design/velada-velas.md).

**Losetas con relieve de Velada (en prueba).** Con `npm run velada`, abre [los cinco tableros 3D](http://127.0.0.1:43218/velada/?tablero=ruinas&muestra=relieve). Toca la letra o usa **B** y **Mayús+B** para comparar Ruinas, Bosque, Roca, Hielo y Lava. Las piezas del centro y las esquinas suben con sus losetas. Para ocultar el selector abre, por ejemplo, `?tablero=roca`. La elección es local y cede el sitio a la imagen de Cartografía. [Vistas del juego](docs/design/references/velada-canteras/README.md) · [Taller de Blender y pruebas](scripts/blender/parajes/README.md).

**Terrenos de Velada sin mapa (en prueba).** Con `npm run velada`, abre [las ruinas del dragón](http://127.0.0.1:43218/velada/?suelo=ruinas&muestra=suelos). Toca la letra de arriba o pulsa **B** para avanzar. **Mayús+B** vuelve al anterior. Puedes [comparar los siete acabados](docs/design/references/velada-parajes/README.md) con las mismas piezas y zonas. Cargar una ilustración en Cartografía oculta el terreno y su selector. La elección es visual y local a esa vista. La mesa normal conserva su acabado.

**Dragón de Velada (ensayo anterior).** Con `npm run velada`, abre [la comparación en el tablero](http://127.0.0.1:43218/velada/?centro=dragon&muestra=dragon). Pulsa **B** o toca la letra en la parte superior para pasar por [A · Viento](docs/design/references/velada-dragon/viento.jpg), [B · Ceniza](docs/design/references/velada-dragon/ceniza.jpg) y [C · Marfil](docs/design/references/velada-dragon/marfil.jpg). Para jugar sin el selector, usa `?centro=dragon`, `?centro=dragon&trazo=ceniza` o `?centro=dragon&trazo=marfil`. Es un acabado local. Conserva la partida, el marco D y el mapa que cargues. [Material y pruebas](scripts/blender/README.md#dragón-de-velada).

**Ondas y esquinas del tablero (en prueba).** Añade `centro=agua` a la dirección de Velada para ver las ondas talladas en la pizarra con un filo de latón que crece hasta la octava ronda. Posar una ficha no añade ningún efecto. Sin el parámetro `centro` la mesa conserva la rosa de los vientos. El dibujo está en `services/patio-de-ceniza/relieve/centro.js` y su prueba en `scripts/test_velada_centro.cjs`. Las propuestas anteriores siguen en `centro=luna`, `centro=onda` y `centro=veta` hasta que se elija.

**Cartas del máster (en prueba).** Añade `sitios=1&cartas=1` a la dirección de Velada. El libro desaparece y un mazo reparte las criaturas. Toca una carta para leerla por detrás. Llévala al tablero y [su ficha se suelta](docs/design/references/velada-master/cartas-nuevas-pasos.jpg); la carta se queda con el hueco. Desde el dorso se cambia la Vida, se usa una habilidad, se lleva el dado de un arma al rival, se oculta o se retira. Muros, puertas y niebla siguen en el libro, que vuelve al quitar `cartas=1`. Las caras se dibujan en `relieve/naipes.js` y el juego está en `relieve/cartas.js`. Prueba: `scripts/test_velada_cartas.cjs`.

**La luna de los dados (en prueba).** Con `luna=1` la caja de dados deja paso a [media luna en el canto del tablero](docs/design/references/velada-master/cartas-y-luna.jpg). Tócala para sacar la bandeja y suelta un dado en ella para guardarlo. Incluye la colección de `coleccion=1`; los enlaces de jugador conservan `sitios`, `coleccion`, `luna` y `centro`. Está en `relieve/luna.js`. Prueba: `scripts/test_velada_luna.cjs`.

**Fichas sin aro trenzado.** Desde el 23 de diciembre todas las fichas llevan el canto liso de Bran, [también las grandes](docs/design/references/velada-peanas/sin-borde.jpg). Los moldes anteriores se comparan con `peanas=aros`.

**Colección de dados (en prueba).** Añade `coleccion=1` a la dirección de Velada, también en la del jugador. Las piedras que guarda cada puesto quedan [engastadas en el pie del estuche](docs/design/references/velada-dados/coleccion-escritorio.jpg). Toca una para sacar su bandeja y otra vez para guardarla. Donde falta un dado se ve su huella. Mantén pulsado un dado para verlo de cerca, arrástralo a cualquier parte del tablero o lánzalo. Para guardarlo, llévalo a su bandeja o a Descarte. Cada jugador ve y coge sólo los suyos, uno de cada. El máster dispone de todos sin límite y regala uno soltándolo sobre el retrato del jugador. Hielo, Fuego, Rayo y Veneno sólo cambian la piedra y no conceden ninguna regla. Una sala nueva empieza con cuatro dados de muestra para Bran. La colección se guarda en la sala: `original/fuente/coleccion_mesa.py`. El servidor abierto antes de esta versión necesita reiniciarse. [En el móvil](docs/design/references/velada-dados/coleccion-movil.jpg) · [Vídeo](docs/design/references/velada-dados/coleccion.mp4). Pruebas: `coleccion_test.py` y `node --test scripts/test_velada_coleccion.cjs`.

**Mesa sin botones y códice del máster (en prueba).** Añade `sitios=1` a la dirección de Velada. El códice quedó descartado el 23 de diciembre y se busca [otra forma para el máster](docs/design/references/velada-master/2-mazo.jpg); sigue aquí sólo hasta que se elija. [La barra desaparece](docs/design/references/velada-sitios/mesa-de-verdad.jpg): la gente se sienta en una barandilla (toca un medallón para mirar con sus ojos), la campana abre el encuentro y el libro abre [un códice iluminado](docs/design/references/velada-sitios/codice-abierto.jpg) del que se arrastran las criaturas al tablero. Al abrirlo, la mesa se aparta. El material se reparte desde la gaveta del equipo, y mantener pulsada una ficha o un dado la examina de cerca. En el móvil, el libro, los dados y la campana asoman por abajo. Sin ese dato no cambia nada. Prueba: `scripts/test_velada_sitios.cjs`.

**Losas ocultas.** En la mesa de piedra, lo que un jugador no ha descubierto se ve como una carta del cielo grabada en pizarra, con estrellas de latón. Es un solo dibujo para todo el tablero y sale sólo de sus medidas, así que no da pistas. El máster la ve translúcida sobre su mapa.

**Tallas → Cofre.** Gira el [cofre](http://127.0.0.1:43218/velada/?talla=cofre), compáralo desde arriba o de frente y levanta el cierre de latón. Al girar una talla, el detalle que agarras sigue al ratón o al dedo en los dos ejes. A media altura se aprecian el fondo de la caja y los nervios interiores de la bóveda. También puedes pulsar **Abrir cofre**. Esta inspección es local.

**Cofre en el mapa.** El máster lo coloca en **Mapa → Escena → Piezas**. Con el editor cerrado, toca la caja para abrirla o cerrarla. Dentro del editor, un toque la selecciona. Solo los puestos que ven la caja ven el movimiento de la tapa.

**Botín privado.** Haz clic derecho en el cofre, mantén el dedo encima o usa **Mayús + Intro** con el cierre enfocado. En **Escena** puedes tocar el cofre y elegir **Botín**. Se despliega una copia de la caja solo en el puesto del máster. Puedes prepararla con la tapa del mapa cerrada. La reserva sigue siendo privada al abrir la tapa.

**Forja.** Elige una familia o busca por nombre, tipo o rareza. Desliza las cartas a los lados, gira la rueda o usa las flechas. Toca la central para añadir una pieza y volver al cofre. Para seguir eligiendo, baja la carta y suéltala cuando aparezca **Suelta para guardar**. Usa **−** y **+** en la reserva o desliza sobre la cantidad. Los grabados distinguen las piezas sin ilustración propia.

**Comparar antes de guardar.** Sube la carta, haz clic derecho sobre ella o pulsa **↑**. Verás su nombre, rareza, datos disponibles y cuántas hay en el cofre. Desliza a los lados para compararla con la siguiente. **Esc** vuelve al abanico conservando la búsqueda. Si pulsas **Esc** otra vez, vuelves a la reserva. [Ver el gesto en la Forja](docs/design/references/patio-velada-comparar.png).

Para revelar una pieza abre el cofre y arrástrala a una losa libre. También puedes tocar la pieza y luego su destino. Si una peana ocupa esa losa, el objeto sigue en la caja. **Deshacer** conserva abierto el compartimento y respeta lo que otros ya hayan recogido.

**Repartir oro.** Arrastra una moneda para entregar una. Para sacar varias, con la tapa abierta toca el montón y desliza sobre la fila de monedas. También puedes usar las teclas **1–9**. Las elegidas suben por el forro. Toca una losa para dejarlas todas juntas. Si no caben, prueba otra o pulsa **Volver**. [Vista del máster](docs/design/references/patio-velada-cofre.png) · [Reparto en móvil](docs/design/references/patio-velada-reparto-movil.png) · [Cartas de la Forja](docs/design/references/patio-velada-forja.png).

En **Partida → Material → Forja** puedes arrastrar una pieza al cofre abierto. En la mesa también puedes devolver a la caja una pieza suelta. Un jugador puede llevar un objeto visible a su peana para guardarlo en su alforja. Cuando hay varios objetos en una losa, toca o arrastra el que quieres. Cada jugador puede ingresar en el **fondo común** una moneda visible que el máster haya dejado desde el libro o el cofre. Si dos personas la recogen a la vez, se suma una sola vez. En los puestos adicionales se ve el saldo junto a Vida.

**Probar desde el teléfono.** Con el móvil y el PC en la misma red doméstica, ejecuta `npm run velada:movil`. En el navegador del teléfono escribe la dirección corta que aparece en el PC e introduce los ocho dígitos en los siguientes 15 minutos. El código se usa una vez. Recarga la misma pestaña para continuar. Esta prueba abre una mesa temporal de máster, independiente de las guardadas. Se descarta al cerrar el proceso con **Ctrl+C**. Utiliza HTTP local en una red de confianza. En horizontal, la ficha y el tirador de Equipo quedan al lado del tablero. Al desplegar Cartografía en una pantalla pequeña, la ficha se retira hasta que cierres el pliego.

**Jugar con otros puestos.** La escucha predeterminada de `npm run velada` es local. En una red de confianza, `npm run velada -- --lan` habilita los otros equipos. Entra desde el PC anfitrión usando su IP de red para que los enlaces copiados funcionen en los móviles. Si ya ejecutas NOMA con `npm start`, la ruta `/velada/` usa el servicio de salas de ese servidor. No hay publicación ni escritura en las fichas de Campaña.

**Visión de los jugadores.** Cada puesto tiene cámara propia. En el libro del máster, activa **Visión desde las fichas** para aplicar el alcance y la oclusión de muros, puertas, humo y niebla. Pulsa el ojo **Visión** o **G** para consultar el mapa de otro puesto sin cambiar su cámara ni enviar jugadas. Cambia de personaje por el nombre o con las flechas. **Esc** vuelve al encuadre del máster. Puedes mirar también con el alcance desactivado para comprobar las zonas ocultas a mano. Las monedas y los objetos que hay en el suelo aparecen solo mientras sean visibles para ese puesto. Al recoger una pieza, también desaparece de la consulta.

**Encajar una ilustración.** En **Mapa → Cargar imagen**, elige una lámina. Si su proporción admite losetas cuadradas, Cartografía propone una medida de hasta 26 × 26. Las flechas muestran las alternativas. Pulsa **Encajar** para cambiar los dos ejes a la vez. También puedes conservar el tamaño actual y calcar las paredes entre casillas.

**Preparar el encuentro.** Abre **Mapa → Escena**. En **Muros**, arrastra por una junta para construir con piezas en relieve. En una ilustración usa **Plano → Pared** para seguir el contorno de la casa. Coloca una puerta o una ventana en el trazo. Guarda la herramienta con **Esc** y arrastra el hilo, una unión o una jamba. En **Luces**, coloca un foco cálido o frío sobre una lámpara dibujada. En **Flora** elige la especie y el diámetro. Decide si la visión se corta en la copa o en el tronco.

**Jugar con puertas.** Cualquier jugador con control puede abrir y cerrar las puertas visibles sin llave, a cualquier distancia. El máster bloquea con clic derecho o una pulsación larga y desbloquea tocando el candado. Ventanas, vallas y verjas dejan pasar luz y visión. Una verja cerrada detiene a las fichas. El muro de loseta y las paredes opacas cortan paso, luz y visión. El umbral debe estar libre para poder cerrar. En escaleras, tanto el zócalo de cada puerta como las líneas de Plano se apoyan a la altura de los peldaños. Puedes empezar a ampliar con dos dedos sobre la puerta sin abrirla.

**Pintar el suelo.** Pulsa **Z** y arrastra una muestra o elige una forma. Toca una zona para editarla, arrastra sus esquinas para cambiar su tamaño y repite el toque para recorrer las capas. **Goma** recorta la zona elegida o recoge la capa superior si no hay selección. **Deshacer** recupera el último cambio. Una escalera puede conservar los escalones de la imagen de fondo. **Vacío** impide apoyar peanas y **Zona** admite una textura propia.

En Velada, al coger una peana, el retrato se desplaza levemente bajo el aro de la moneda. Al soltarla vuelve a quedar fijo. La piedra de destino sube, proyecta sombra y descubre una media luna clara. Una criatura grande señala toda su huella con una sola luna. Las ilustraciones de Equipo permanecen fijas en sus tablillas. Los dos d8 del **Mandoble** viajan sobre el carril de paño.

**Cartografía en la mesa dirigida.** En Velada, la brújula de **Mapa** o **M** abre el pliego del máster. El encuadre deja libres las losas y vuelve a su posición al cerrar. Arrastra los rodillos de marfil para probar otra distribución. Suelta para aplicarla o cancela con **Esc**. Las reglas del pliego permiten ajustar una loseta cada vez. **Bosque llano** coloca el mapa de Arcana y **Cargar imagen…** permite usar uno propio. **Mapa entero** conserva los límites de la ilustración y **Llenar tablero** recorta desde el centro. El jugador recibe el mapa con la niebla de su puesto.

**Mover decorado.** Con **Escena** abierta, toma una pieza directamente de la mesa y suéltala en su nuevo sitio. La corredera **Centro / Libre** cambia el ajuste. Mantén **Alt** para invertirlo durante un gesto. Las piezas de muro y las puertas de cuadrícula cambian de orientación al soltarlas en una junta perpendicular. Al seleccionarlas, el catálogo queda a mano y el canto indica la posición. Los focos del dibujo se sitúan en el punto exacto. Los cambios se comparten al soltar.

**Plegar el estuche.** El tirador de la esquina superior izquierda de **Escena** despeja la mesa y mantiene activa la edición. Toca una miniatura para elegirla. El nombre aparece en el tirador. Tócalo de nuevo para desplegar el catálogo con la pieza elegida. Para retirar una pieza puedes arrastrarla al hueco central del estuche plegado. La brocha de **Muros** respeta las luces y los objetos de la misma losa. En **Luces**, una pequeña lente marca el origen incluso cuando hay una pieza encima.

| Si quieres… | En el tablero | Con teclado |
| --- | --- | --- |
| Ajustar una miniatura | Tócala, elige **Ajustar** y desliza sobre el valor de giro, tamaño o radio. Los tornillos ajustan por pasos. | Flechas para desplazar, **R** o **Mayús + R** para girar y **+** o **−** para cambiar el tamaño |
| Retirar una pieza | Devuélvela al hueco del cajón o elige **Retirar** y toca la pieza | **Supr** |
| Cancelar el gesto | Suelta fuera del tablero y del hueco de retirada | **Esc** |
| Recuperar el último cambio de Escena | Pulsa la flecha curva del estuche | **Ctrl + Z** o **Cmd + Z** |
| Volver a jugar | Cierra el pliego de Mapa | **Esc** sale del ajuste, de la selección y finalmente del pliego |

**Zonas en relieve.** El tirador conserva el último material elegido y puedes arrastrarlo directamente al tablero con el estuche cerrado. Para cubrir más, mantenlo un instante en el punto de partida y desliza. **Agua** ofrece una superficie neutra sin rocas. **Río** lleva cantos de piedra y **Turquesa**, juncos. Al elegir una muestra empiezas una zona nueva. Para cambiar el acabado de una zona existente, tócala y usa **Material**.

En **Encuadre** puedes alternar la lupa de precisión con **V**. En móvil también puedes activar **Ahorro gráfico** y consultar los fotogramas por segundo del último movimiento y la respuesta reciente de la sala en milisegundos. La cámara recupera el detalle al soltar. El libro del máster se abre con **L** o tocando su cubierta o el lomo lateral, según el espacio del puesto.

**Instrumentos del tablero.** Medir y Señalar comparten un soporte centrado en el canto inferior del mapa. Con el carrete **Medir** o **T** marca dos losas para contar la distancia en privado. El máster puede señalar una casilla con la pluma o **P**. El lacre sólo llega a los puestos que pueden verla. El farol o **J** alterna Día, Ocaso y Luna en este navegador. La elección de luz se guarda en el dispositivo.

**Dados de acción.** Un dado con resultado conserva la cara al pasar de Defensa a Gastados y al volver. El contador de Defensa sigue las piezas del paño mientras responde la sala. Si el dado aún no se ha tirado, aparece **Lanza primero** y vuelve a su sitio.

La cámara dibuja el mapa a la escala del zoom. **Bosque llano** conserva los 5376 × 5120 píxeles de la ilustración de Arcana, también en salas que ya usaban la muestra. Velada adapta la resolución de la textura a la capacidad de cada puesto. Para recuperar el detalle de una imagen propia importada con el límite anterior de 1600 píxeles, vuelve a cargar el original. [Detalle al mismo zoom](docs/design/references/patio-cartografia-nitidez.webp) · [Pliego de Cartografía](docs/design/references/patio-pliego-cartografia.webp).

**Lanzar un puñado en la mesa dirigida.** Haz un clic corto o un toque sobre cada dado suelto que quieras recoger. Los dados recogidos viajan por encima del cursor, de modo que puedes apuntar al siguiente aunque estén muy juntos. En el estuche, cada toque sobre una muestra añade otra copia. Puedes combinar hasta doce dados. Toca una losa libre para apoyarlos conservando sus caras, o arrastra desde una losa y suelta en movimiento para lanzarlos juntos. Jugador y máster ven la misma tirada mientras rueda.

Canvas 3D abre el **Patio de Ceniza original**. En el menú del máster, el último acceso abre la mesa dirigida. En una ficha de clase de Roguelike, la etiqueta **Canvas 3D** abre la prueba individual con Bran. Las dos entradas usan una pestaña propia, así puedes volver a NOMA dejando la mesa abierta.

En el Canvas local, como máster, abre **Configuración → Patio de Ceniza → Copiar mapa a la mesa 3D**. Crea una sala independiente, sin publicar la escena, y conserva el fondo, la cuadrícula, los muros y puertas alineados y la activación de niebla. Esta prueba admite mapas finitos de 2 a 24 casillas cuadradas por eje; no sincroniza el combate ni el equipo. En **Elegir imágenes para la copia** se pueden excluir las figuras cenitales, elegir los retratos o conservar una ilustración como parte del mapa. Si el navegador no puede leer una imagen remota, se puede escoger el archivo original. Las piezas y zonas del escenario se arrastran y se ajustan desde **Piezas** como máster. **Criatura con retrato** crea una peana nativa de huella cuadrada (oculta y sin turno al importar): puede moverse y editar Vida, atributos y tamaño. El escenario y el equipo originales no se modifican. La visibilidad usa las reglas del Patio, no las de cada ficha del Canvas original. En el Patio, la rueda agrupa los pasos de zoom por fotograma y recupera la nitidez al dejar de girarla; la casilla bajo el cursor se conserva cuando el encuadre lo permite.

**Zonas** marca las losetas del Patio original sin cambiar su acabado. Hay zona libre, agua, muro, peligro, escaleras, abrojos, humo y niebla. Se puede poner nombre y corregir el contorno con el pincel. Los abrojos y el shader de humo se toman del Canvas 2D; agua, muro y peligro son marcas de playtest. Para un muro físico sigue estando la herramienta de cantos del mapa.


En la mesa de máster, **Construir** permite dibujar suelo sin una imagen: rectángulo, círculo/elipse o pincel, con piedra, madera, tierra, agua o roca maciza. Clic en una zona para seleccionarla; clic en suelo libre para deseleccionarla. Las zonas pueden cambiar de material, moverse, recortarse u ordenarse. La roca maciza bloquea paso y visión; los jugadores solo reciben los materiales de las losas visibles.


Al acercar el estuche de dados a la ficha de Bran, su canto de madera hace tope contra «Ceder turno» y «Gastados», también mientras lo sostienes levantado. Si lo apoyas contra el lateral del retrato, puedes seguir ese borde y sacar el d8 o el d20 de la última columna. Si sujetas a Bran y empujas contra una esquina del estuche, los biseles hacen tope y los seis dados siguen a la vista. Con Equipo desplegado, el cajón viaja con la ficha y su esquina también hace tope contra el estuche. Puedes aprovechar el espacio libre bajo el retrato.

La tablilla de dos manos del Mandoble usa en ambas mesas el carril de paño verde del Taller, con la ilustración a la izquierda y los dos d8 encajados en vertical a la derecha.

En la ficha del máster, la bandeja de Gastados nace del canto inferior de nogal y lleva un fondo de paño castaño. El dado entra a tamaño real, choca con los que ya están dentro y se puede levantar para devolverlo al paño de defensa con el mismo valor. El oro se guarda y se saca desde el inventario del cajón de Equipo. [Ver la ficha compacta](docs/design/references/patio-ficha-compacta.webp)

En Defensa puedes recolocar un dado de atributo antes de tirarlo. Conserva su sitio en el paño y solo empieza a sumar cuando tiene un resultado jugado. Cuando sueltas un dado sobre otro, el jugador y el máster ven la caída, el choque y cómo se aparta el dado que estaba en el paño. Al volver a abrir la sala, ambos dados conservan la posición y la cara con las que se asentaron.

Las tiradas físicas rebotan contra el marco del tablero. Los d4 se asientan sobre su base antes de mostrar el resultado y los dados de acción conservan su valor al volver a soltarlos. Los dados de arma admiten relanzamientos.

Los dados chocan con las peanas y las tablillas al caer y pueden quedar apoyados sobre ellas. Un dado puede quedar a caballo entre el escudo y el mandoble o sobre varias losetas de Vida. Al volver a la mesa, conserva su posición aunque el centro sobresalga del canto de la carta. Cuando una pieza baja sobre un dado suelto, lo empuja hacia el canto y termina de asentarse. Al mover un dado sobre una carta de equipo, su sombra sigue la inclinación de la madera y se proyecta sobre la mesa al rebasar el canto.

Al sostener quieta una peana, el agarre queda en reposo y vuelve a animarse en cuanto se mueve el ratón o el dedo. El dibujo reutiliza el cálculo del relieve durante el arrastre.

Un banderín de tela con el asta de latón centrada sobre la peana indica quién tiene el turno. Dos grapas laterales señalan la selección de cada puesto. El máster identifica las criaturas ocultas por el ojo tachado grabado en el bisel. En la ficha de Bran, «Ceder turno» está grabado en el canto de nogal, a la izquierda de Gastados. Desliza la pieza de nogal por el rebaje situado encima del nombre, toca el grabado o pulsa `Enter` con el control enfocado. [Ver el pasador en la ficha](docs/design/references/patio-ceder-turno.png)

En la vista del máster, arrastra la hendidura tallada en el borde sobre el retrato de Bran para mover su ficha. Con el agarre enfocado, las flechas la desplazan e `Inicio` la devuelve a su sitio. El paño verde cubre la ficha y la reserva. Deja cada dado en el punto que elijas del paño. Al soltarlos, los dados caen, chocan entre sí y hacen sitio en el paño. El grabado de Defensa indica cuántos hay y cuánto suman. La reserva guarda dónde acabó cada pieza tras el choque. Gastados comparte el rebote y la sombra proyectada de los dados. Las losetas de Vida encajan a ras del paño. Al pasar una a Vida perdida se descubre el forro granate del hueco. [Detalle de Vida y Vida perdida](docs/design/references/patio-vida-en-pano.webp)

El cajón de Equipo se abre tirando de la anilla abatible de latón integrada en su borde. Las tablillas de equipo muestran su canto de nogal al levantarlas. El forro tostado de las manos, la funda y el cajón se aprecia al sacar una tarjeta. Una superficie continua de nogal cubre el fondo de la mesa dirigida durante el zoom y el desplazamiento. [Vista general](docs/design/references/patio-ficha-manual.webp) · [Detalle de Equipo](docs/design/references/patio-ficha-equipo.webp) · [Tarjetas y reserva](docs/design/references/patio-tarjetas-reserva.webp)

En la mesa dirigida, el d8, el d6 y el d4 de acción se lanzan por separado. Un gesto rápido sobre una losa libre vuelve a tirar el dado. Una suelta suave conserva su cara. Puedes llevar un dado directamente de Gastados al tablero, también si procede del estuche o de un arma. Para marcar un bonificador, suéltalo sobre una carta de equipo, una loseta de Vida o el paño libre de la ficha. Conserva su cara y cada puesto lo ve sobre la misma pieza. Al mover el hacha por el tablero o pasarla de la funda a la mano, el dado conserva su sitio sobre la ilustración. Una sacudida rápida puede hacerlo resbalar. Al perder el apoyo, cae junto a la carta con algo de inercia lateral, incluso si acababas de levantarla. Una vez en la ficha o en la mesa, el dado vuelve a apoyar su cara y se detiene. El traslado en el aire es silencioso. Puedes apilar un bonificador soltándolo sobre el centro del d6 encajado en el hacha. Al retirar el d6 inferior, el de arriba cae sobre la carta. Si levantas la carta sobre otro dado, la madera oculta la parte que queda debajo. Un dado que viaja encima sigue visible hasta el borde. Al cruzar una peana, su retrato, el dado y la carta se ven según su altura. Una carta puede tapar el pie del mástil y dejar visible la punta de la bandera. Gastados recuerda el punto de suelta en ambos ejes al recolocar un dado.

El estuche de nogal está al alcance del máster y de cada puesto de jugador. Abre un cajón de Acción, Arma, Crítico o Mesa con su tirador. Cada uno suministra d4, d6, d8, d10, d12 y d20. Puedes sacar varias copias del mismo grado, lanzarlas al patio o apoyarlas en una carta. En **Reposo** puedes dejar también dados que traigas de la ficha y volver a cogerlos. Al soltar un dado adicional en **Descarte**, cae por la boca del estuche hasta perderse de vista. Si el dado ya estaba en juego, ambos puestos ven la caída en su propio estuche. Los dados propios de la ficha y del equipo se conservan en Reposo. Al levantarlo desde el canto de madera, las sombras de los dados permanecen pegadas al paño y la del estuche se separa sobre la mesa. Arrastra una zona libre de madera, usa el botón central o desplaza dos dedos para recorrer el espacio. La rueda o el pellizco amplían el encuadre y la tecla `0` devuelve la cámara al tablero. El desplazamiento de las peanas sigue las paredes.

El ataque normal arranca al asentarse su último dado. En la mesa dirigida se resuelve automáticamente contra cualquier enemigo, también durante la práctica previa a la iniciativa. Si el golpe puede derribarlo y aún tiene acción, el enemigo lanza su d4 de defensa. Las tiradas adicionales de Crítico se encadenan y el Barrido se desencadena al colocar el último resultado. Una peana que se rompe lanza fragmentos físicos que empujan los dados y hacen ceder las peanas que alcanzan.

Para jugar en grupo, abre **Partida → Puestos** en el libro del Patio y usa sus invitaciones. Los móviles y el PC deben estar en la misma red. Los escenarios, las fichas y el equipo se guardan en la base local del Patio.

Arranca con `npm start` y abre `/canvas-3d?direccion` para dirigir, `/canvas-3d` para la prueba individual o `/canvas-3d/Jugar.html?botin=mesa` para «Botín de un golpe». La mesa dirigida requiere Python con Pillow. Los accesos se sirven en desarrollo y se pueden ocultar con `REACT_APP_SHOW_CANVAS_3D_MENUS=false`. [Archivos y arranque del Patio](services/patio-de-ceniza/README.md)

## Novedades

- **Cambio de mapa con el inspector abierto.** Al abrir un escenario desde la biblioteca, el inspector espera a que lleguen sus fichas y muestra la seleccionada si pertenece a ese mapa.

- **Retratos en el inspector del Canvas.** La ilustración ocupa todo el ancho. Los laterales y la parte superior se funden con el azul del panel, el rostro queda nítido y el nombre se lee sobre un degradado corto al pie. Si usas una figura cenital en el mapa, el inspector muestra el retrato asignado.

- **Retrato y token en Campaña.** En la ficha, «Editar retrato y token» → «Token» guarda la figura para el Canvas. Yuuzu tiene su propia figura y la ficha compartida de Yerma, Taiga y Tundra guarda una por personalidad. En el inspector, «Aspecto en este escenario» permite al jugador elegir «Retrato» o «Token» para su pieza y al máster hacerlo para cualquier PJ vinculado. «Subir token» desde el inspector guarda la figura y la aplica al momento a esa pieza.

- **Parry libre al desbloquear el móvil.** Al volver a la pestaña o recuperar la conexión, la sala actualiza la parada en curso y tu presencia. Puedes dejar el Canvas a la vista en el ordenador y fijar tus zonas en el móvil. Si el rival confirma durante la pausa, el mismo navegador recupera tu elección fijada y completa la revelación.

- **Abrojos en el Canvas de Campaña y Roguelike.** En el inspector de un «Terreno Peligroso», el máster puede elegir «Rayado» o «Abrojos» en «Aspecto del peligro». Las zonas empiezan con el rayado habitual. Los abrojos individuales se distribuyen con separación sobre la rejilla y aparecen cuando caben enteros en la zona. Al redimensionar quedan a la vista más o menos piezas del mismo tamaño. El aspecto se guarda y sincroniza al pulsar la miniatura.

- **Refuerzos e iniciativa de Campaña.** «Participa en combate» está activo por defecto para las fichas nuevas y las que todavía no tienen una preferencia guardada. Las fichas nuevas habilitadas se incorporan al empezar la siguiente ronda. El máster encuentra el interruptor e «Incorporar a esta ronda» en el inspector, justo antes de «Campaña · Estadísticas». También puede incorporar refuerzos desde «Ronda». Los PJ preparan sus dados y los PNJ reciben sus acciones y Amenaza. La preparación inicial termina al pulsar «Empezar combate».

- **Fichas que bloquean la visión en el Canvas.** El máster puede activar «Bloquea la visión» en el inspector, dentro de «Visión y Niebla». La sombra sigue la silueta de las imágenes transparentes o la forma de la ficha al moverla, girarla y cambiar su tamaño. Con la niebla activa, la criatura sigue visible desde el lado expuesto y oculta lo que queda detrás.

- **Destino de «Añadir al encuentro».** La ficha indica el nombre del mapa en transmisión junto al botón. Si el mapa está en otro sistema, el aviso indica dónde elegir Campaña y confirmar el cambio.

- **Árboles podrido, calcinado y en llamas:** sustituidas sus ilustraciones y miniaturas por los tres PNG proporcionados. WebP transparentes optimizados y nuevos contornos de bloqueo derivados del alfa. Se conservan los identificadores, así que los árboles ya colocados reciben el arte y contorno nuevos al recargar. Comprobados giro, tamaño y bloqueo por copa o tronco. [Capturas y publicación](docs/maintenance/tree-replacements/README.md).

- **Retratos de Yerma renovados:** sustituidas únicamente las imágenes de Yerma, Taiga y Tundra por las nuevas de Descargas. WebP optimizados, con resolución y encuadre originales, entre 60 y 93 KB por retrato. Publicados en ambos enlaces mediante una actualización de solo tres archivos, conservando el resto de la aplicación. [Detalle y verificación](docs/maintenance/yerma-portraits/README.md).

- **Tamaño de armas con Truco:** mantienen la altura habitual de las cartas de Manos tanto en PC como en móvil. En móvil se ajusta el espacio interior para encajar las flechas al pie sin estirar las cartas; PC conserva el contenido centrado.

- **Truco solo desde Equipables:** las flechas preparan la forma del arma y «Guardar cambios» la aplica al inventario, la copia equipada y el token del Canvas visible. El inspector recibe imagen, daño, alcance y rasgos actualizados. No hay acceso directo de Truco en el Canvas ni selección o gasto automático de dados; la transformación desde el combate queda aplazada. Se conserva el icono centrado abajo y el área táctil de 44 px en móvil. [Referencia visual aprobada](docs/design/prototypes/trick-weapon-sheet/README.md).

- **Etiquetas en armas con Truco:** se conservan las comas y los espacios mientras escribes los rasgos de cada forma. Las previsualizaciones y el guardado usan la lista de etiquetas sin separadores vacíos.

- **Armas con Truco · Forja:** el rasgo literal **Truco** habilita dos perfiles con imagen, daño, alcance, manos, coste y rasgos independientes. La forja muestra ambas cartas y permite editar cada forma. La misma copia conserva la forma elegida desde Equipables al guardar, reconectar y refrescar el catálogo. **Sin guardia** impide parar con esa forma; el Canvas utiliza el perfil guardado. El acceso de transformación en combate queda pendiente para una fase futura. [Referencia visual y alcance](docs/design/prototypes/trick-weapon/README.md).

- **Lectura del refuerzo:** etiqueta, nombre y «+1 RD» forman un bloque centrado horizontal y verticalmente en su tarjeta, sin icono de escudo. En móvil se integra en el borde inferior del atuendo; vacío muestra solo «Sin refuerzo» y «Equipar».

- **Campaña — refuerzo físico en Cuerpo:** el atuendo conserva su carta principal y comparte fila con una protección complementaria ilustrada; en móvil, el refuerzo se integra debajo como franja compacta. Se identifican exclusivamente por el rasgo **Refuerzo** en una armadura; también se admiten accesorios antiguos marcados **Armadura, Refuerzo**. Conserva los dos accesorios y las categorías del catálogo. Muestra la RD total, conserva la copia equipada al guardar o cambiar de conjunto y ajusta su aportación al equipar, quitar o eliminar la pieza. [Uso y comprobaciones locales](docs/design/prototypes/campaign-protection/README.md).

- **Nombres de tarjetas sin saltos al escribir:** el editor de aliados y enemigos permite vaciar el nombre y escribir espacios con normalidad. El recorte de espacios exteriores y el nombre de reserva se aplican al guardar, conservando los espacios entre palabras. Corregido en Campaña y Bestiario Roguelite. [Comprobaciones](docs/maintenance/encounter-name-editing/README.md).

- **Borde de enemigos en el Canvas:** las fichas con `teamId: enemies` muestran el aro, su luz y el contorno de selección en rojo. Al cambiar a cualquier otro equipo recuperan el dorado habitual, para máster y jugadores en PC y móvil. [Comprobaciones](docs/maintenance/enemy-token-border/README.md).

- **Copiar y pegar sin bloqueo por foco oculto:** el panel cerrado deja de recibir el foco y se libera el campo al cerrarlo; al interactuar con el mapa, el teclado vuelve al Canvas. El portapapeles está disponible inmediatamente y Ctrl/Cmd+C/V acepta mayúsculas. Reproducido el bloqueo anterior en Edge y comprobada la corrección en Edge y Firefox con ediciones y pegados repetidos sin recargar. [Detalle y comprobaciones](docs/maintenance/cursor-paste/README.md#bloqueo-intermitente-por-foco-oculto).

- **Pegar fichas bajo el cursor:** Ctrl/Cmd+V coloca la copia en el punto del mapa señalado por el ratón, con el zoom y paneo actuales y el ajuste a rejilla existente. Permite pegar dentro de recintos cerrados sin arrastrar la ficha a través de muros. Una selección múltiple conserva su distribución; sin cursor sobre el mapa se usa el centro de la vista. [Comprobaciones](docs/maintenance/cursor-paste/README.md).

- **Imágenes de habilidades enemigas en el encuentro:** el inspector reconoce la ilustración guardada en cada habilidad, además de los iconos y el catálogo. Corrige las habilidades sin imagen al añadir enemigos o PNJ al Canvas y al reabrir tokens existentes, tanto en Campaña como en Roguelite. Se conservan las ilustraciones de armas y el icono de reserva de habilidades sin arte. [Comprobaciones](docs/maintenance/enemy-ability-images/README.md).

- **Movimiento de fichas en el Canvas.** En Campaña, el máster arrastra la ficha hasta su destino con el ratón o el dedo. Cada movimiento aceptado guarda juntos la posición y el gasto de movilidad. Si falla el guardado, la ficha recupera su última posición guardada. El desplazamiento forzado sigue siendo gratuito, incluso con la ficha derribada. El jugador ve su fantasma de movimiento, confirma con el primer **Fin de turno** y finaliza su activación con el segundo. [Uso y comprobaciones](docs/design/prototypes/forced-movement/README.md).

- **Parry libre — varias zonas:** Una zona mantiene la selección directa anterior; Varias zonas permite marcar/desmarcar las puntas con un toque y Todas selecciona las cinco. Jugadores y máster pueden atacar o defender en varias zonas. Se conserva el secreto del conjunto y su cantidad hasta ambas confirmaciones, con huella completa, recuperación local y compatibilidad con las paradas anteriores. El resultado y las últimas paradas muestran coincidencias parciales; dados y daño siguen en mesa. [Funcionamiento](src/features/parry-free/README.md#una-o-varias-zonas) · [Publicación y comprobaciones](docs/design/prototypes/parry-free/multiple-zones-release.json).

- **Rasgos de habilidades — comas al escribir:** corregido el editor compartido de PNJ de Campaña y enemigos Roguelite. Conserva las comas y espacios durante la edición y normaliza los rasgos al aplicar la habilidad. Regresión con escritura carácter a carácter, guardado y reapertura en ambos modos. [Publicación](docs/maintenance/ability-traits-commas-release.json).

- **Fundido envolvente en las tarjetas cuadradas:** recuperado el fundido lateral azul noche junto al inferior del título, con transición más suave y el centro de la ilustración despejado. Mantiene el formato 1:1 y su encuadre. [Captura](docs/design/prototypes/campaign-roster/evidence/art-fade-desktop.png) · [Publicación](docs/design/prototypes/campaign-roster/art-fade-release.json).

- **Ilustraciones de encuentro completas y enemigos en rojo:** Cambiar arte permite elegir **Ilustración completa (1:1)** o **Panorámica (2:1)**. La primera conserva los originales cuadrados de borde a borde, funde el texto por debajo y mantiene el ancho de las columnas. Las fichas existentes conservan su formato; las nuevas parten en cuadrado. En Campaña, el bando Enemigo activa el distintivo y acentos rojos de rareza, conservando la rareza guardada para cuando vuelva a ser aliado. Comprobados guardado/reapertura, PC/móvil, compilación y 226 suites (1574 pruebas correctas, una omitida). [Prueba y capturas](docs/design/prototypes/campaign-roster/art-format.md) · [Publicación verificada](docs/design/prototypes/campaign-roster/art-format-release.json).

- **PNJ y enemigos de Campaña — bando automático:** la ficha permite elegir **Aliado / Enemigo** y guarda la elección. Al añadirla al Canvas adopta el equipo de los jugadores o un bando contrario, sin ajustar Team ID a mano; las fichas anteriores siguen como aliadas. Comprobados PC/móvil, compilación y 226 suites (1572 pruebas correctas, una omitida). [Captura](docs/design/prototypes/campaign-roster/evidence/enemy-desktop.png) · [Publicación verificada](docs/design/prototypes/campaign-roster/release.json).

- **Sistema de Velocidad retirado y publicado:** eliminados su pantalla, rutas, accesos de fichas/tokens, permiso y sincronización con Firebase, junto con las pruebas exclusivas. Los modales tradicionales ya no calculan ni acumulan su coste de velocidad; el consumo de Ingenio conserva su utilidad independiente. Parry libre sigue en las fichas y herramientas del máster; Canvas y Tablero conservan sus motores propios de iniciativa. Compilación y 225 suites correctas (1566 pruebas, una omitida). Las referencias del changelog a la herramienta retirada son históricas. [Publicación verificada](docs/maintenance/speed-system-removal/release.json).

- **Parry — botones centrados y flechas coherentes:** el texto de «Otra ronda» y «Cambiar rival» queda centrado en su propio botón, sin desplazarse por la flecha. Conserva el diseño tipográfico anterior y el mismo tamaño de 24 px en PC/móvil, con la flecha alineada a «ronda» incluso en dos líneas. [Captura](docs/design/prototypes/parry-free/evidence/button-labels-centered-detail.png) · [Publicación verificada](docs/design/prototypes/parry-free/button-labels-centered-release.json).

- **Parry — participantes en móvil:** durante la parada, dos filas compactas alinean retrato y nombre a la izquierda y función/confirmación a la derecha. Evita los saltos desiguales entre atacante y defensor. El escritorio amplio conserva las dos columnas. [Captura](docs/design/prototypes/parry-free/evidence/participants-rows-mobile.png) · [Publicación verificada](docs/design/prototypes/parry-free/participants-rows-release.json).

- **Parry — indicación de cabecera:** frase conservada bajo el título, alineada con él, en Alegreya cursiva y oro suave. Se elimina «Campaña · Sala compartida» tanto en PC como en móvil. [Captura](docs/design/prototypes/parry-free/evidence/header-simple-desktop.png) · [Publicación verificada](docs/design/prototypes/parry-free/header-simple-release.json).

- **Parry — identidad ilustrada:** publicado con la imagen de «Tu personaje» como fondo fundido a la derecha y el nombre editable sobre la zona oscura. Se sustituye la miniatura cuadrada por el acabado de objetos y ventanas de ataque. Verificados PC/móvil, caso sin imagen y ocho pruebas dirigidas. [Captura](docs/design/prototypes/parry-free/evidence/identity-art-mobile.png) · [Publicación](docs/design/prototypes/parry-free/identity-art-release.json).

- **Parry — salida centrada:** publicado con «Salir de la sala» en rojo y centrado, sin fondo, recuadro ni subrayado al interactuar. El foco de teclado se distingue con tono y peso del texto. Comprobados PC/móvil y publicación. [Registro actual](docs/design/prototypes/parry-free/leave-plain-release.json).

- **Parry — Cambiar rival:** publicado con un botón dorado delineado junto a las acciones del resultado; en móvil ocupa una fila completa. Abre Participantes y lleva el foco y el desplazamiento a la lista para elegir a quién atacar. Verificados PC/móvil y once pruebas dirigidas. [Captura](docs/design/prototypes/parry-free/evidence/change-rival-mobile.png) · [Publicación](docs/design/prototypes/parry-free/change-rival-release.json).

- **Parry — historial compacto:** publicado con un máximo de tres paradas; cada nueva elimina la más antigua. Se recortan también los registros anteriores al entrar o renovar presencia. Verificados PC/móvil, diez pruebas dirigidas, compilación y archivos publicados. [Registro](docs/design/prototypes/parry-free/history-three-release.json).

- **Parry sin aviso flotante:** publicado sin la notificación superpuesta de ataque pendiente o resultado, tanto para el máster como para los jugadores. La sala se vuelve a abrir desde sus accesos habituales. Seis pruebas de integración correctas, compilación y publicación verificada: [registro](docs/design/prototypes/parry-free/no-notice-release.json).

- **Tag Parry en móvil:** publicado con el mismo tamaño, relleno y tipografía de las demás etiquetas de la ficha, sin altura especial en pantallas táctiles. Comprobado a 390 px con el componente real y estilos compilados; dos pruebas de ficha correctas. [Captura](docs/design/prototypes/parry-free/evidence/tag-size-mobile-detail.png) · [Publicación verificada](docs/design/prototypes/parry-free/tag-size-release.json).

- **Parry libre: sala compartida en [NOMA](https://base-de-datos-noma.web.app):** al abrir **Parry** entras con tu personaje y ves a los demás. Pulsa **Atacar** junto a cualquier participante para iniciar directamente, sin invitaciones ni aceptación. Máster y jugadores pueden atacarse en ambos sentidos; quienes observan ven la parada y la revelación, con las elecciones secretas hasta confirmar los dos. Una parada activa, últimos tres resultados (cada nuevo borra el más antiguo), cambio directo de rival, repetición e intercambio de roles. Lista lateral en PC y pestañas Participantes/Parada en móvil. **Parry** sigue sustituyendo al tag **Velocidad** de las fichas de Campaña; también hay acceso desde PNJ y herramientas del máster. Se corrige la reapertura desde el menú del máster y se ajustan los textos a «parada», con salida roja y respuesta al ratón/foco. No consume recursos ni calcula daño. [Funcionamiento y comprobaciones](src/features/parry-free/README.md).

- **Parry libre — acabado visual publicado:** retratos reales fundidos en las filas, identidad propia ilustrada y medallones de los miembros al esperar. El defensor protagoniza la parada, con su retrato de fondo y dos arcos rojo/azul que muestran únicamente quién ha confirmado; el historial reproduce las lanzas del resultado verificado. Conserva textos, secreto y recorrido. Verificados PC (1280 × 720), móvil (390 × 844) y 320 × 740 con desplazamiento vertical, compilación y 21 pruebas dirigidas. [Dirección y capturas](docs/design/prototypes/parry-free/visual-direction.md) · [Publicación y hashes](docs/design/prototypes/parry-free/visual-release.json).

- **Parry libre — corrección de controles publicada:** X aislada y centrada, foco del nombre limitado al subrayado y «Otra ronda» con el dorado sólido del flujo de ataque. Verificados PC/móvil, compilación y 11 pruebas dirigidas. [Capturas](docs/design/prototypes/parry-free/visual-direction.md#corrección-de-controles--21102026) · [Publicación y hashes](docs/design/prototypes/parry-free/controls-release.json).

- **Previa original de Parry libre, aprobada:** [prueba interactiva local](http://127.0.0.1:4173/output/playwright/parry-free-preview.html), conservada como referencia del diseño y recorrido aprobados el 20/10/2026. Simula ambos lados alternando Jugador/Máster, con las mismas lanzas y ventana que la integración actual. Incluye otra ronda, intercambio de roles, cierre con ronda conservada y formato PC/móvil. Esta muestra local no escribe Firebase ni datos de las fichas. [Fuentes, ejecución y comprobaciones](docs/design/prototypes/parry-free/README.md).

- **Campaña — selección de armas en móvil:** publicado en [NOMA](https://base-de-datos-noma.web.app) y recompilado en las previas locales. Se consume también el evento de ratón que el navegador puede emitir después de tocar un token. Antes alcanzaba el fondo del Canvas, cancelaba el objetivo recién seleccionado y dejaba el menú abierto con el aviso de falta de alcance. La selección táctil conserva ahora el objetivo y las mismas armas válidas que PC, sin modificar el alcance ni la presentación del HUD. Las regresiones reproducen el fallo anterior, comprueban máster y jugador y permiten continuar hasta «Preparar ataque»; los objetivos realmente fuera de alcance siguen excluidos. Compilación y 220 suites correctas (1540 pruebas correctas, una omitida).

- **Muros — arrastre completo sin retorno al origen:** publicado en [NOMA](https://base-de-datos-noma.web.app) y recompilado en la previa local. Al mover un muro desde el centro se guardan también sus dos extremos, junto con la posición de su caja. El movimiento final se calcula al soltar el puntero, aunque falte el último evento de arrastre. Las instantáneas remotas conservan la geometría durante la interacción y el guardado protege todos sus campos; mover un muro afectado por el fallo anterior vuelve a alinear su caja con la línea. Cubierto con pruebas de ratón, toque, selección múltiple, sincronización y retorno al origen sin escritura intermedia. La regresión reproduce el fallo anterior y pasa con la corrección; compilación y 219 suites correctas (1537 pruebas correctas, una omitida).

- **Amenaza inicial de Campaña:** publicado en [NOMA](https://base-de-datos-noma.web.app). El inspector del Canvas y la ficha de PNJ usan también la fila compacta compartida de dados, sin desplegable. Permite varias copias por grado, quitar una o vaciar la reserva. Conserva el aviso de aplicación al siguiente combate y recuperación por ronda, así como los permisos del máster. La previa local del Canvas se recompila con los mismos componentes. Compilación y 218 suites correctas (1530 pruebas correctas, una omitida).

- **Campaña — Amenaza directa y zonas reveladas:** publicado en [NOMA](https://base-de-datos-noma.web.app). Se elimina el desplegable nativo de Amenaza puntual de preparación y defensa. Una fila compacta de dados, siguiendo el acceso directo de Roll20 y con el arte de NOMA, permite añadir copias, retirarlas por grado y vaciar la selección; se tiran al confirmar. Tras resolver, las lanzas muestran ataque rojo y parry azul para máster y jugador, con ambos colores si coinciden y leyenda textual. Los controles finales permanecen accesibles al recorrer el panel. Se conservan la ocultación previa de zonas y los valores reservados del rival. Verificados PC, móvil vertical y horizontal, compilación y 218 suites (1527 pruebas correctas, una omitida). [Capturas y verificación](docs/design/prototypes/campaign-polish/README.md).

- **Campaña — acabado integrado y publicado (20/10/2026):** desplegado en [NOMA](https://base-de-datos-noma.web.app) por petición del usuario. El Canvas real incorpora el panel de arma fundida, dados habituales, lanzas con selección precisa y sombra, evasión sobre el token y su destino condicional. Conserva la información reservada por controlador, las reservas múltiples de Amenaza y los controles protegidos del HUD. La previa importa los mismos componentes de producción; únicamente sus datos y servicios de demostración son locales. Verificados la compilación, las 217 suites de pruebas y los archivos publicados en Hosting.

- **Campaña — información de combate por controlador y Amenaza múltiple:** el máster conserva todos los valores; cada jugador ve sus recursos y los de los PNJ que controla, sin revelar acciones, dados ni desglose del rival por compartir bando. La vista de ronda, el inspector y el registro de jugadores respetan esta separación. Una evasión insuficiente ya no se descarta antes de pagar: el éxito se compara al resolver y un fallo no desplaza la ficha. PNJ y enemigos admiten reservas iniciales con varias copias y grados, recuperadas al abrir cada ronda, y el máster puede añadir Amenaza puntual al ataque o a la defensa con el selector del roguelite. La ficha del PNJ guarda su perfil inicial; el inspector permite configurar el siguiente combate. La previa ofrece «Ver como jugador/máster» y «Reserva múltiple». **Límite actual:** esto evita spoilers en la interfaz; Firestore sigue compartiendo datos con reglas permisivas y sin autenticación individual, por lo que no constituye confidencialidad frente a inspección de datos.

- **Previa de acabado del combate de Campaña (20/10/2026):** propuesta interactiva pendiente de revisión visual del usuario, con el mismo Canvas, controlador, motor y validadores del juego. Ensaya el panel ilustrado azul noche/dorado, el dado habitual para el valor fijo de PNJ, una rosa compacta de evasión y áreas de selección que siguen las lanzas completas. Conserva la referencia aprobada de Kingdom Come 1 y los controles protegidos del HUD. El candidato vive en `docs/design/prototypes/campaign-polish/`; los servicios Firebase de la escena local se sustituyen por adaptadores de prueba. [Abrir previa local](http://127.0.0.1:4173/output/playwright/campaign-polish-preview.html?stage=aim&token=portrait) · [Alcance, ejecución y capturas](docs/design/prototypes/campaign-polish/README.md). Su aplicación a la interfaz real queda pendiente de la valoración del usuario.

- **Combate direccional de Campaña en Canvas:** integrado en los encuentros de Campaña para PJ, PNJ y enemigos, incluidos ataques dentro del mismo bando. Conserva el recorrido Atacar → objetivo → arma → preparación y los menús ilustrados del roguelite. La estrella aprobada de Kingdom Come: Deliverance 1 sitúa cinco lanzas finas doradas y selección roja sobre el token real: Arriba, Izquierda, Derecha, Abajo (las dos puntas inferiores) y Centro. Admite clic, toque y teclado, con áreas de zona de al menos 56 × 56 px y adaptación a móvil vertical y horizontal. El selector de armas del HUD y sus modificadores conservan su apariencia e interacción. Ver [alcance y evidencia](docs/design/prototypes/campaign-directional.md).

- **Resolución de ataques de Campaña:** usa los recursos reales, Vida en puntos y RD; ofrece Recibir, Parry y Evasión a una casilla legal. Parry anula los golpes de las zonas cubiertas aunque su valor sea menor; cubrir todo el ataque cuerpo a cuerpo e igualar o superar la acción permite una única respuesta con el recurso defensivo ya gastado. El ataque dual resuelve daño y RD por mano; Mandoble o un perfil con reparto explícito permite pagar, tirar y repartir dados completos entre dos zonas exteriores adyacentes. Se respetan Crítico/Perforante configurados y el equipo apto para parar proyectiles. Otros perfiles, capacidades, efectos al impactar y munición siguen pendientes de su implementación específica; estados y capacidades ajenos a este flujo conservan sus herramientas o resolución manual.

- **Elección secreta y recuperación:** la escena comparte solo el hash del compromiso; las zonas y el nonce permanecen en el navegador atacante y se publican después de pagar la defensa. Transacciones y recibos por ataque evitan repetir gasto, daño o registro. La elección secreta se conserva en ese navegador para reconectar; debe volver para revelarla. El máster puede cancelar un intercambio sin resolver y devolver sus recursos. Se mantienen los permisos de Firestore existentes.

- **Escena local de comprobación:** `output/playwright/campaign-canvas-preview.html` monta el controlador, shell y motor de producción; solo sustituye Firebase por un adaptador en memoria. Permite recorrer el flujo completo con cifras ilustrativas sin escribir datos reales. Recargar o «Reiniciar prueba» restaura la escena. Esta página es una herramienta local de prueba, no un encuentro de producción.

- **Fundido de las copas:** la transparencia del follaje entra suavemente en 300 ms y recupera la opacidad en 450 ms al salir el último token. Funciona con y sin niebla, y respeta la preferencia de movimiento reducido.

- **Visión bajo los árboles:** entrar parcialmente bajo una copa ya no encierra la visión del personaje; desde debajo se conserva el bloqueo del tronco. El follaje pasa al 38 % de opacidad cuando una base visible se solapa con la copa en una zona transitable, sea aliada o enemiga y esté seleccionada o no. Recupera su opacidad al salir el último token. Respeta el giro, tamaño, forma de la base y contorno del árbol; los personajes ocultos, fuera de alcance o tras obstáculos no activan la transparencia del jugador.

- **Árboles como escenografía del Canvas:** en el panel del encuentro, **Tokens → Árboles** ofrece los 15 árboles de Descargas. Elige **Copa completa** o **Solo tronco** y pulsa una imagen para colocarla; se abre su inspector y se activa la capa **Tapete / Áreas**. Allí puedes cambiar el modo de visión, grosor del tronco, ancho/alto en casillas, giro y ajuste a rejilla. Los cambios se guardan en el encuentro. También se pueden mover, girar y redimensionar directamente en el mapa; la imagen, su contorno y las sombras usan la misma transformación. El tronco bloquea el paso en ambos modos, y el árbol no participa como combatiente. La niebla y la iluminación respetan el contorno; los jugadores ven la superficie del árbol sin revelar lo que hay detrás ni árboles tras otros muros. Los personajes que pueden verse bajo la copa permanecen legibles. Los PNG originales se conservan en Descargas; el catálogo usa WebP y miniaturas locales. Para regenerarlo: `python scripts/import_tree_scenery.py --downloads <carpeta-descargas>` (Pillow).

- **Ajuste de extremos de muros:** al editar un extremo se excluye el propio muro del magnetismo, para que los movimientos cortos sigan al puntero. Se mantiene el ajuste a otros muros y a la rejilla.

- **Selector ilustrado de fichas de enemigos:** los tres archivos (Roguelite, PNJ y enemigos de Campaña y Rol tradicional) se presentan como accesos ilustrados sin iconos superpuestos, con foco visible, fundidos de lectura y adaptación a escritorio y móvil. El encabezado y los destinos se conservan.

- **PNJ y enemigos de Campaña:** `Fichas de enemigos` incluye un archivo propio con elección **Aliado / Enemigo** guardada en cada ficha. Reutiliza el editor ilustrado del bestiario con Vida por puntos, RD, Movilidad, Iniciativa, valor fijo de acción, Amenaza, equipamiento y habilidades. Las fichas y habilidades se guardan aparte de Roguelite. `Añadir al encuentro` guarda primero los cambios pendientes y crea una copia controlada por el máster, con estadísticas y equipamiento independientes de la plantilla. Aliado adopta el bando de los PJ, o «aliados» si todavía no lo tienen; Enemigo usa un bando separado, evitando coincidencias con los identificadores de los jugadores. Las fichas anteriores siguen siendo aliadas. Solo se despliegan en encuentros de Campaña.

- **Laboratorio local de Foundry VTT:** sistema propio Roguelite con interfaz NOMA, catálogo editable y un encuentro de demostración. Reutiliza cálculos de combate y dados de la web; incorpora iniciativa, movimiento, ataque y defensa. Los efectos específicos de habilidades y la generación de runs siguen pendientes. Ver [alcance y uso](integrations/foundry/README.md). Se instala en un mundo separado y no sincroniza ni modifica los datos de producción.


- **Correcciones de sesión en Campaña:** los participantes consecutivos con el mismo `teamId` comparten bloque de iniciativa, incluidos los PNJ creados desde imágenes; los PNJ conservan sus acciones y estadísticas. Los encuentros guardados se reagrupan sin reiniciar los turnos completados ni sus recursos. La iniciativa independiente se conserva.
- **Barra de iniciativa accesible:** si no cabe completa, aparecen controles laterales y se puede recorrer arrastrando con el botón izquierdo del ratón, con rueda, gesto táctil o teclado (flechas, Inicio/Fin). El arrastre también puede empezar sobre un retrato y no selecciona el token al soltar; un clic normal conserva la selección. El bloque activo y el token seleccionado se llevan a la vista.
- **Reabrir turno y Correr:** la reapertura del máster usa el estado guardado más reciente. El jugador puede continuar con sus recursos restantes y al finalizar se saltan los bloques ya completados. Las escrituras pendientes conservan el movimiento que se confirmó aunque llegue una instantánea anterior. Un dado ya aplicado a Correr no vuelve a sumar casillas.
- **Previsión bajo niebla:** el destino propio, el recorrido y su coste quedan visibles sobre la niebla durante el arrastre y hasta confirmar, usando el movimiento restante incluido Correr. La visión del mapa sigue en el origen hasta confirmar; la guía no revela enemigos. Las casillas táctiles de movimiento también quedan por encima de la niebla.

- **Tokens desde imágenes:** al añadirlos desde la biblioteca del Canvas reciben el perfil editable del sistema guardado del encuentro: CD en Roguelite o RD e Impacto en Campaña, corona de Vida y participación en Ronda. Usan las acciones de enemigo/PNJ (incluida Defensa en Campaña) sin vincularse a una ficha del bestiario. Conservan la imagen y colocación elegidas; el Tablero de cartas mantiene su creación anterior.

- **Ronda de Campaña al reabrir encuentros:** la biblioteca y la suscripción recuperan el sistema guardado del encuentro. Preparar combate incluye los personajes de Campaña y permite tirar su iniciativa; se evita iniciar inadvertidamente una ronda roguelite al abrir un encuentro de Campaña.
- **Ajuste del inspector de Campaña:** Yermo aparece como una estadística debajo de RD, con entrada directa y controles −/+ del mismo estilo. Los dados se configuran desde la ficha y se retiran del inspector. La Vida del token usa la misma corona curva del roguelite, con relleno continuo proporcional a sus puntos y sin segmentos.

- **Canvas con sistema por encuentro:** Configuración permite seleccionar Roguelite o Campaña y aplicarlo con «Confirmar Cambios». El modo guardado es común para máster y jugadores; cambiarlo reinicia la preparación del combate y conserva mapa y tokens. Los enemigos guardan sus estadísticas separadas por sistema, sin convertir CD en RD. Los encuentros anteriores siguen en Roguelite.
- **Entrada y recursos de Campaña:** «Jugar aventura» guarda la ficha y entra al encuentro activo autorizado con Vida/Mente en puntos, dados propios, Movilidad, RD, equipo y talentos. El inspector guarda los recursos en la ficha y personalidad correspondientes; Yermo permanece compartido y Karma es exclusivo de Yuuzu. La corona de Vida es continua. «Impacto» descuenta la RD una vez y resta el daño en puntos. Las fichas de otro sistema no se incorporan al combate.
- **Sesión de combate de Campaña:** reutiliza iniciativa, tiradas, acciones y movimiento del Canvas. Los enemigos tienen Defensa independiente, disponible al principio y recuperada al comenzar su turno. Los dados de los jugadores conservan por ahora la recarga por ronda del Canvas. El flujo direccional descrito arriba automatiza los ataques compatibles; las demás reglas de objetos, habilidades y estados requieren sus herramientas existentes o resolución manual.

- **Yermo compartido:** Yerma, Taiga y Tundra tienen una reserva manual debajo de los dados de acción, dentro de una caja con el mismo acabado y con el color Oscuridad. Permite escribir la cantidad o sumar/restar con controles compactos, empieza en cero y se guarda con la ficha. No tiene máximo de juego; el valor se conserva como texto decimal para mantener exactitud incluso en cifras grandes. La barra mantiene diez segmentos y amplía su escala, indicada en «por tramo». Esta entrega incorpora únicamente el contador solicitado.

- **Descripción de la clave:** en Campaña se presenta como texto, o «Añadir descripción…» si está vacía. El campo de edición aparece al pulsar y se cierra al salir de él; conserva el guardado habitual de la ficha.

- **Personalidades de Yerma:** los retratos de Yerma, Taiga y Tundra seleccionan configuraciones independientes de Vida, Mente, Movilidad y dados de acción. Los valores existentes se conservan en la personalidad que estaba abierta; las otras empiezan sin definir. Cambiar de retrato conserva los borradores y «Guardar» persiste las tres configuraciones y la selección. Comparten armadura/RD, equipo, inventario, claves y talentos. Los retratos personalizados también se conservan por personalidad. Karma sigue siendo exclusivo de Yuuzu.

- **Campaña para todos los personajes:** se elimina la lista fija de cuatro IDs; cualquier ficha de la biblioteca de personajes abre el sistema de Campaña. Lind, Gara y los personajes nuevos conservan sus dueños, retratos, equipo y talentos. Los perfiles roguelite siguen usando su ruta propia.
- **Creación de personajes actualizada:** conserva el editor de Portada/Avatar y utiliza el selector de dados de la ficha, con tres dados de acción y valores iniciales de Vida, Mente, Movilidad y RD. Vida y Mente empiezan al máximo indicado; los valores pueden quedar sin definir. Personaje y estadísticas se guardan juntos y después se abre la ficha para completar equipo, claves y talentos. Un error conserva el formulario para reintentar.

- **Talentos y rasgos de Campaña:** Reliquias recupera la guía y las cartas originales, con su editor habitual. Las modificaciones de talentos siguen sincronizadas con Equipo y conservan sus datos y ranuras.

- **Cabecera de personaje:** las fichas de personajes muestran «Ficha de personaje» bajo el nombre en el sidebar.

- **Activación de talentos de Campaña:** reutiliza la marca compacta del inspector del Canvas. Al desactivar un talento se tacha el nombre y se atenúa su entrada; se retiran las etiquetas repetidas «Activo/Inactivo». Se mantiene la edición y el máximo de tres activos.

- **RD del equipo:** la tarjeta de la armadura de Campaña muestra la RD registrada en el objeto, incluido `0`; la RD manual del personaje ya no sustituye este valor. El cero también se conserva al añadir equipo y en la mochila; los valores ausentes siguen mostrándose como pendientes.

- **Marcas de mano:** «Torpe» y «Hábil» utilizan un fundido elíptico que termina dentro de su área para evitar cortes visibles sobre ilustraciones claras.

- **Talentos de Campaña en una sola lista:** «Talentos equipados» reúne creación, edición y activación. Los inactivos permanecen visibles; se conservan como máximo tres activos. El sidebar ya no repite los mismos talentos en un catálogo y en unas ranuras separadas.

- **Equipables de Campaña:** reutiliza el sidebar ilustrado de clases con edición de la clave y del repertorio por el jugador, talentos preparados y las ranuras de habilidades existentes. Inventario conserva categorías y búsqueda en la base de datos para añadir equipo libremente. Los conjuntos I/II comparten las reglas de ocupación de manos y la identidad de cada copia; las fichas antiguas conservan sus objetos y claves al guardar. La RD muestra el valor manual de Campaña, sin aplicar la fórmula de bloques del roguelite. La ilustración de armadura del resumen incorpora un fundido también por la izquierda.

- **Movilidad y RD en Campaña:** el resumen muestra un bloque azul por casilla de movimiento y una franja de 168 px para la armadura equipada: ilustración a la izquierda, nombre en Cinzel en el centro y RD editable a la derecha. Todas las armaduras, incluida la Gabardina de cuero, muestran la imagen configurada del equipo y reciben sus actualizaciones; si no hay una imagen personalizada en el catálogo, se utiliza la del objeto. La ilustración conserva el fundido, se adapta al ancho disponible y no calcula la RD. Movimiento agrupa cifras altas con «+N» después de doce marcadores. Vida y Mente siguen usando barras continuas.

- **Fichas de Campaña (Yerma, Yuuzu, Lind y Gara):** conservan el retrato, su editor integrado y la navegación original de NOMA. El resumen sigue la distribución del roguelite: tres dados de acción en una fila, «Jugar aventura» debajo y estadísticas a la derecha. Vida y Mente usan barras continuas proporcionales que admiten valores como 53/60, con vapor sutil reproducido mediante CSS desde `fog-shader-zone.webp` y alternativa estática para movimiento reducido. Tienen controles compactos «−»/«+» para el valor actual y entrada numérica directa. Sus máximos, Movilidad y RD se editan en campos compactos sin flechas nativas; Mente usa un icono de cerebro. No se inventan máximos para Movilidad ni RD. Los valores se guardan en `campaignCharacterSheets/{id}` sin convertir los bloques ni atributos antiguos y quedan sin asignar hasta que el grupo los indique. Los retratos, dueños y equipos existentes siguen en `characters/{id}`. El repertorio de talentos es personal: cada jugador puede crear, editar y preparar tres, con sus usos anotados; los rasgos previos se conservan aparte. Karma permanece editable y exclusivo de Yuuzu; Yerma, Taiga y Tundra comparten el contador manual de Yermo descrito arriba. «Jugar aventura» abre el Canvas del sistema guardado en el encuentro; los ataques compatibles usan el flujo direccional de Campaña descrito arriba.

- **Exploración de la clase Bardo:** [registro de conceptos y valoraciones](docs/rules/bardo-exploracion.md) e [informe de decisión del 23 de octubre](docs/rules/bardo-informe-2026-10-23.md), con veinticuatro direcciones, análisis independientes y crítica cruzada. Recomienda una reserva finita de apoyo a acciones pagadas, declarada antes del arma, y documenta una alternativa temporal más singular. Incluye ejemplos individuales favorables y desfavorables, costes de instrumento y desacuerdos; ninguna propuesta está aprobada ni implementada.

- **Barrera como estado temporal:** sustituye a Herido, descartado expresamente en el maestro de Descargas v0.2.42 (§5.2). Lanzar Barrera activa el estado del token y su medallón aprobado. Puede retirarse desde Estados o desde el «+1»/bloque dorado de CD en el inspector; ambas acciones eliminan juntos la condición, las protecciones del Catalizador y la membrana, conservando la CD base y los demás estados. El bloque aparece al llegar el conjuro, como el marcador y el material. Se limpia al finalizar el combate y no se exporta a la ficha/activeRun ni se importa a otro encuentro. Las configuraciones antiguas incorporan Barrera y omiten Herido sin convertir antiguas heridas en protecciones. [Inspector](docs/design/references/barrier-state-inspector.png) · [Estado activo](docs/design/references/barrier-state-selector.png).

- **Marcador de Barrera aprobado:** el usuario elige el escudo con «+1» entre los estados. Se integra en la columna lateral, sin aro interior ni trazo ornamental y sin repetir CD en el nombre. Tiene su propio lugar y conserva la capacidad de estados y su contador «+N». Aparece junto a la membrana al llegar el conjuro, se retira al finalizar la protección y conserva tamaño, orientación y lectura pública en escritorio, móvil y vista pasiva. [Referencia](docs/design/references/barrier-states-selected.png).

- **Barrera sincronizada:** la carga del Mago y la protección del receptor comparten el mismo material Magic Field/Air Field de TokenMagic. La membrana persistente y el «+1 CD» aparecen juntos al llegar el proyectil, con un fundido breve y el reloj local de cada participante, también si recibe el lanzamiento tarde. La reacción al golpe tiene menos deformación, luz y expansión, y vuelve antes al flujo habitual. Conserva el lanzamiento entrelazado, las máscaras, visión y movimiento reducido.

- **Barrera rúnica con TokenMagic:** el efecto persistente combina Magic Field del Bálsamo de Vitalidad con Air Field de Presteza: superficie dorada turbulenta, vetas luminosas y halo irregular en movimiento continuo. Cada impacto deforma el material, lo ilumina y expande una onda antes de recuperar su flujo habitual. Comparte una superficie WebGL de 320 px a 24 fps entre fichas, respeta la máscara alfa fija de las figuras y conserva el retrato legible. Pausa al ocultar la pestaña, libera los recursos al retirar la última Barrera y recupera el shader tras pérdida de contexto; incluye alternativa sin GPU y versión estática con movimiento reducido. El lanzamiento conserva sus tres filamentos entrelazados y envoltura, sin runas. Mantiene duración, costes, visión y CD temporal.

- **Barrera rúnica en Canvas:** implementa el conjuro del maestro de Descargas v0.2.42 (9.5.4 y 9.5.7), reconociendo también las copias antiguas de «Barrera arcana» y reutilizando su ilustración. Desde Clase permite elegir al Mago o a un aliado visible dentro del alcance del Catalizador. Gasta una copia y un dado de acción cuyo valor se ignora; no genera Presión. Otorga +1 CD hasta el final del combate, sin acumular Barreras ni alterar la CD base de la aventura. La resonancia Crítico/Veneno del Catalizador neutraliza esos rasgos; Adaptación cuesta 1 Maná y añade Conmoción para la primera prueba expresamente definida en el maestro, cuyo catálogo ampliado sigue pendiente. Conservación mantiene su coste/límite. La selección, los costes y la protección se revalidan y confirman juntos; los reintentos no duplican consumos. Funciona en práctica y muestra la CD adicional en el inspector y la defensa. El lanzamiento forma una envoltura dorada mediante filamentos; la luz persiste en movimiento sobre el token y responde a los ataques incluso sin pérdida de Vida. Cada observador recibe la animación completa, respetando visión, movimiento reducido y alternativa sin WebGL; no reproduce impactos guardados al cargar una escena. El final del encuentro retira la protección.

- **Niebla arcana en Canvas:** disponible en las tres ranuras de Clase con su ilustración y el panel de conjuros aprobado. Crea Humo en un área de 2×2 completamente visible y dentro del alcance del Catalizador hasta el final del combate; consume una copia y un dado de acción cuyo valor se ignora, sin tirar daño ni generar Presión. Extensión cuesta 1 Maná y amplía el área a 3×3; el cuadrado completo se fija en el mapa con un clic o un toque. Conservación arcana puede combinarse con ella. El humo bloquea la visión entre dentro y fuera para ambos bandos, permite visión dentro de la misma nube y no altera Cobertura ni Oculto. Persiste en la escena, sincroniza los costes con la aventura y funciona en modo de prueba. El lanzamiento reúne vapor alrededor del Mago, lo lleva al destino mediante una estela curva y despliega la nube por todo el cuadrado antes de fundirse con el Humo persistente. Usa WebGL sin imágenes ni descargas, alternativa CSS y movimiento reducido; cada participante conserva su reloj local y el origen solo se muestra si puede verlo. Finalizar el combate retira estas zonas sin cambiar las bombas de humo. Reglas: documento maestro de Descargas v0.2.42, 9.5.9 y 6.4 (cambio de área autorizado el 8 de octubre de 2026).

- **Nuevo efecto de Proyectil arcano:** carga mediante sello, núcleo marfil/violeta, filamentos y polvo luminoso durante el vuelo, destello de impacto y sello que se fractura en fragmentos. Inspirado en TokenMagic y renderizado sin descargar imágenes, con WebGL acotado, alternativa CSS y movimiento reducido. La estela conserva las esquinas de la ruta física; cada participante sigue viendo el impacto antes de resolverlo, también en Cadena arcana.

- **Visión de Proyectil arcano y Cadena:** la selección y la confirmación respetan la visión activa, radio y sombras de la niebla de guerra del Mago o de un aliado que localice realmente al enemigo. La vista general del máster y el primer impacto no conceden visión adicional. Perder la visión retira la selección; la transacción comprueba también la configuración vigente antes de tirar o gastar recursos. Comparte el cálculo de visión de las animaciones del Canvas.

- **Selección rápida de objetivos:** Proyectil arcano y Cadena arcana muestran retratos con nombre y distancia dentro de un único marco del HUD. El aro dorado y la marca indican el objetivo seleccionado; la fila se desplaza en móvil y mantiene visible la selección hecha sobre el mapa. Incluye alternativa cuando falta una imagen, teclado y movimiento reducido.

- **Proyectil arcano en Canvas:** implementa Proyectil mágico del documento maestro v0.2.41 (9.5.7) desde Clase, con ilustración, preparación y Maná del personaje. Consume una copia y un dado de acción; tira el Catalizador y suma el valor del dado, ignora Cobertura e impide la defensa activa, conservando CD y protección pasiva. Puede rodear muros abiertos por sus extremos y alcanzar un enemigo localizado por un aliado; no atraviesa recintos cerrados, puertas cerradas ni Oculto. Cadena arcana cuesta 1 Maná: tras resolver el primer impacto, elige otro enemigo dentro del alcance medido desde ese objetivo, reutiliza el dado de acción y vuelve a tirar el Catalizador sin otro gasto de copia o acción. Conservación arcana mantiene su coste y límite. El modo de prueba recorre el mismo flujo; las confirmaciones son transaccionales y los reintentos conservan las tiradas. Carga, estela e impacto arcanos compartidos, con tiempo para ver cada impacto antes de resolverlo y movimiento reducido.

- **Bola de fuego en Canvas Roguelite:** revisada contra el documento maestro v0.2.41 de Descargas (9.5.5, 9.5.8–9.5.9 y 8.1). En HUD Combat → Clase aparecen las tres copias preparadas del Mago, con disponibilidad independiente incluso al repetir un conjuro. Bola de fuego permite elegir un Catalizador del conjunto activo, comprometer un dado y colocar un área 2×2 completamente dentro de su alcance; una única tirada de Presión alcanza a aliados, enemigos y al propio Mago si queda dentro, con defensa individual. Intensificación añade un dado base por 1 Maná sin ampliar el área; Conservación arcana, desde nivel 2, cuesta otro Maná y conserva la copia una vez por combate. El Fuego propaga esa misma tirada por brea conectada y aplica Debilidad: Fuego solo cuando está expresamente definida y el impacto causa Vida; no crea Ardiendo. Cancelar la preparación no gasta recursos y los reintentos no repiten tiradas ni consumos. Incluye colocación táctil, animación de lanzamiento y movimiento reducido.

- **Fuego visible antes de resolver:** carga, proyectil con estela, explosión turbulenta, onda y brasas, con ruido de Fire v2 de TokenMagic adaptado a NOMA. La defensa del máster o jugador aparece después de 3 s; los espectadores conservan el efecto hasta 4,4 s. Cada cliente inicia su secuencia al recibir el lanzamiento para tolerar latencia; abrir una escena o reconectar no repite efectos guardados. Render limitado al área del lanzamiento, sin descargas de imágenes, con alternativa sin WebGL y señal estática breve para movimiento reducido.

- **Conjuros ilustrados y modo de prueba:** HUD Combat → Clase muestra las tres ranuras de conjuros preparados con sus imágenes existentes y solo el nombre, sin subtítulos de copia o disponibilidad; cada copia conserva su uso independiente. Descarga arcana se realiza desde Acciones → Atacar → elegir Catalizador, con su potenciación de Maná en la preparación existente. Bola de fuego también funciona con el combate desactivado: genera dados de práctica, permite elegir uno y aplica la misma área, Presión y defensas. Confirmar consume el dado, la copia elegida y el Maná opcional, con persistencia en la aventura vinculada; cancelar o abrir otra preparación no recarga copias ni Maná. Los reintentos conservan también los dados de defensa de práctica.

- **Arte del HUD preparado de antemano:** el Canvas precarga y decodifica las ilustraciones de conjuros y objetos antes de seleccionar al personaje, también en modo de prueba. El catálogo comparte una suscripción y conserva su última versión al remontar el HUD; una caché acotada mantiene vivas las imágenes decodificadas para reutilizarlas sin otra petición remota, indicadores de carga ni un fundido de aparición lento. Objetos comparte el arte de fondo completo, fundido y nombre integrado de Clase, con controles táctiles de 80 px de altura en móvil.

- **Pliegue de conjuros en el HUD:** la preparación de Bola de fuego emerge desde Clase y se recoge al cerrar con la misma animación de los despliegues del HUD. En móvil acompaña el cambio de ancho de las pestañas y mantiene el texto estable y la unión continua. Respeta movimiento reducido.

- **Panel de conjuros con el acabado de consumibles:** comparte los estilos de pociones para el arte fundido, nombre del personaje, título Cinzel, efecto y notas Alegreya, dados dorados con selección iluminada y botón de confirmación con esquina recortada y flecha. El indicador de Maná usa el color configurado para el recurso del Mago, en texto, cifras y bloques; la preparación conserva sus Catalizadores y potenciaciones, el pie visible y el pliegue animado. El panel omite el aviso de modo de prueba y muestra el coste junto a la fórmula de Presión: dados del Catalizador, incluida Intensificación, más el valor del dado de acción elegido.

- **Ciclo de conjuros y Maná del Mago:** las copias gastadas se guardan en la aventura vinculada y se recuperan al finalizar el encuentro, manteniendo la preparación; iniciar otro combate no las recarga. El Maná comienza en 1 (2 desde nivel 5), recupera 1 por ronda hasta 3 y se pierde al finalizar. Durante un combate activo, Bola de fuego exige el turno del Mago y un dado disponible. El modo de prueba no define un nuevo ciclo de exploración, que sigue pendiente de concretar en el documento maestro. Los demás conjuros preparados se muestran en Clase, con su resolución automática pendiente.

- **Efectos de Sangrado y Vendaje:** manchas y pequeños regueros carmesí animados sobre la figura, recortados por su transparencia o retrato circular. El Vendaje usa un campo de bandas entrelazadas color lino, siguiendo el sistema de shaders de Presteza/Vitalidad y sin cargar una imagen durante el efecto. Las marcas se desvanecen al llegar la cura; la entrega entre criaturas conserva una conexión visible. Respeta la fase de estado del ataque, la visibilidad del tablero y movimiento reducido.

- **Vendaje y Sangrado en Canvas:** el Vendaje de Forja gasta un dado de acción sin usar su valor y elimina Sangrado del usuario o de otra criatura a Toque; se consume una unidad y mantiene la Vida. Reutiliza el panel ilustrado, la selección de destinatario y la animación de entrega, con colores de lino. Al comenzar una activación con Sangrado se elige perder 1 Vida o renunciar al Movimiento básico de ese turno; Correr sigue disponible. No se acumula y termina al finalizar el combate o al usar el remedio. Los ataques con el rasgo Sangrado, incluidos modificadores manuales, lo aplican cuando causan al menos un bloque de Vida; su indicador se revela en la fase de estado del resultado. La elección y el consumo se sincronizan con la aventura y se registran sin duplicarse por reintentos.

- **Alineación de fichas rectangulares:** los estados se centran sobre el borde izquierdo de selección; Postura y Vida se apoyan simétricamente en los bordes superior e inferior. Los anclajes siguen el marco al girarlo y los iconos permanecen derechos. Retratos circulares sin cambios.

- **Vida temporal en el inspector:** pulsa un bloque dorado disponible para descontar uno, o uno vacío para corregir manualmente la reserva. Pulsar la cifra dorada «+N» junto a Vida elimina toda la reserva, incluidos los huecos, sin añadir filas ni botones visibles. Funciona en jugadores y enemigos, se guarda con Confirmar cambios y no modifica la Vida normal ni las reglas de curación de las pociones.

- **Estados sobre los tokens:** medallones de 26–40 px en pantalla, con color e icono propios, visibles también sin seleccionar. Siguen el lateral curvo de los retratos o una columna junto a las fichas rectangulares, permanecen derechos al rotar y dejan libres las coronas. Cuando no caben todos, un contador indica los adicionales; el inspector conserva la lista completa. Se mantiene la revelación sincronizada del veneno.

- **Maná en Descarga arcana (nivel 1):** potenciación opcional de 1 Maná para añadir un dado base del Catalizador, sin conceder Crítico nuevo. Se puede lanzar sin Maná. El gasto se confirma junto al dado de acción y actualiza token/aventura vinculada; cancelar no consume. Dados arcanos y coste identificados en tirada/registro. La recarga del Mago sigue el ciclo del encuentro; las potenciaciones de los conjuros se implementan individualmente.

- **Dados por origen:** Furia en rojo, Crítico en ámbar y modificadores en azul, compartiendo colores entre la tirada de Canvas y su registro. Acción/arma conservan el oro y Amenaza su rojo previo; los rótulos siguen identificando cada grupo.

- **Furia en ataques de Canvas (nivel 1):** el Bárbaro elige cuánto gastar en Preparar ataque. Cada punto añade un dado del perfil del arma y concede Crítico, sujeto a las restricciones del ataque. Confirmar descuenta la reserva y los dados de acción en una sola transacción y sincroniza la aventura vinculada; cancelar no consume. Tirada y registro distinguen los dados y el coste de Furia. Funciona también en práctica; la generación sigue siendo manual. Los perfiles de dados distintos mantienen el gasto bloqueado hasta concretar el dado de referencia.

- **Veneno en siluetas:** las manchas recorren toda la figura y alternan su intensidad entre zonas, incluido el centro; ya no se concentran en el borde circular. Se mantiene el recorte por transparencia y el efecto existente de los retratos circulares.

- **Fichas con silueta transparente:** Veneno, Brea, daño y los efectos sobre la figura de curación, Antídoto, Presteza y Vitalidad respetan el canal alfa y el encaje de la imagen. El recorte permanece fijo mientras la animación ocurre dentro y acompaña la rotación del token. Las fichas no circulares usan Vida segmentada bajo la figura y Postura/Hambre arriba, con una única etiqueta de nombre y recursos; conservan colores de veneno y Vida temporal.

- **Aviso de recogida:** situado debajo del nombre y la Vida, con separación constante en pantalla y ajuste a la corona, sin superponerse al alejar el zoom. Comparte la tipografía Alegreya, tamaño, fondo y borde de las etiquetas de nombre; «Soltar» se distingue en cursiva dorada.

- **Recogida precisa en Canvas:** al arrastrar un objeto manda el cursor o el punto de toque sobre el retrato visible, también en duelo y formación. El tamaño del objeto y el punto por donde se agarró no desvían la entrega al vecino. La ficha destinataria se resalta y muestra su nombre antes de soltar; se mantienen los permisos de control.

- **Presentación de Presteza y Vitalidad:** el +2 de la corona comparte la tipografía de Vida. El inspector refleja automáticamente los bloques temporales en dorado, separados del máximo normal y sin controles de curación para ellos. Al consumir, Presteza usa corrientes de Air Field y Vitalidad una envoltura dorada de Magic Field, adaptadas desde los shaders de TokenMagic, con duración limitada, reloj del evento y movimiento reducido; ya no muestran la botella del Antídoto.

- **Presteza y Vitalidad en Canvas:** las dos pociones usan el panel ilustrado del HUD, con pago, consumo, aventura y registro sincronizados. Presteza concede 4 casillas para ese turno y +1 Movimiento básico hasta terminar el combate; otra dosis concede otras 4 casillas sin acumular el +1. Vitalidad concede 2 bloques temporales dorados que absorben antes que la Vida normal, no pueden curarse ni acumularse y desaparecen al terminar el combate. La corona revela su ganancia y su pérdida siguiendo la animación; los registros distinguen Vida temporal de normal. Compatible con el nombre antiguo de Forja «Bálsamo de vitalidad menor». Los enemigos pueden pagar con acción principal, Movimiento o Amenaza, incluida Amenaza manual.

- **Oculto en Tablero:** utiliza las mismas reglas de visibilidad y el mismo efecto de niebla interior que Canvas. Sólo lo ven sus controladores y jugadores de su equipo; el máster ve sus propios tokens y puede inspeccionar los demás con «Mostrar ocultos», sin revelarlos. Nombre, coronas, selección, iniciativa e indicadores se ocultan junto con el token. El primer contacto enemigo durante un desplazamiento descubre al oculto y detiene la ruta, también en móvil; los ataques confirmados y contraataques efectivos lo revelan. Humo sigue siendo una zona de visión independiente: entrar o salir de ella no cambia el estado Oculto.

- **Coronas y terreno en Tablero:** los tokens comparten la corona de Vida de Canvas y añaden un arco verde superior para Postura (o Hambre si el token guarda ese recurso). Ambas muestran los bloques disponibles, reaccionan a sus cambios y se adaptan al zoom; los retratos rectangulares usan segmentos rectos. Desde las herramientas de Mapa, el máster puede añadir Humo y Brea, moverlos y ajustar sus dimensiones. Humo utiliza el mismo efecto, oclusión y visibilidad por huella que Canvas; Brea conserva la textura y las manchas sobre los tokens, y el indicador de desplazamiento cuenta el terreno difícil. Estas zonas manuales permanecen hasta retirarlas.

- **Montones de cartas (solo Tablero):** clic derecho sobre una carta, o botón con el icono de cartas al seleccionarla, abre sus acciones. El máster puede añadir de 1 a 500 copias de esa misma carta directamente al montón y **Barajar boca abajo**. Se mezclan todas las cartas, incluida la superior; mantienen sus imágenes, reversos y uso normal. Arrastra otras cartas encima para incorporarlas. **Robar** saca de 1 a 100 cartas a la mesa, boca arriba, sin duplicarlas ni calcular Tiempo o eventos. No se reciclan cartas automáticamente al agotarse el montón.
- **Gestión y orden del montón:** acceso con un icono dorado integrado en la barra de la carta, del mismo tamaño y espaciado que Voltear, sin recuadro propio. La barra mantiene su centrado visual sobre la carta al cambiar el zoom. Menú con controles −/+, cantidades rápidas y teclado numérico, sin flechas nativas diminutas; en móvil se abre junto al borde inferior. En el inspector, el máster ve las ilustraciones y el orden de robo, incluida la carta superior: arrastra el asa de una carta para cambiar su posición, con desplazamiento automático al llegar a los bordes. También hay botones Subir/Bajar y flechas de teclado. Tocar selecciona; **Sacar carta** extrae la elegida. La lista tiene su propio desplazamiento para que el montón no alargue indefinidamente el inspector.
- **Robo progresivo:** los robos múltiples se confirman juntos y se presentan carta a carta, separadas por 180 ms, con salida y volteo desde el montón. Los demás jugadores conectados ven la misma secuencia. No se repiten al cargar el tablero; con movimiento reducido se conserva la aparición progresiva sin desplazamiento ni giro.
- **Contenido del montón:** barajar oculta a los jugadores las miniaturas, nombres e inspector del contenido restante y permite robar sin elegir una carta concreta. El máster puede volver a permitir su consulta desde el mismo menú. Los robos se confirman mediante transacciones sobre el tablero compartido para que los jugadores no saquen la misma carta a la vez; se necesita conexión. Esta ocultación corresponde a la interfaz del tablero: sus datos siguen en el documento compartido de Firebase, igual que las demás cartas.

- **Bomba de brea (manual v0.2.40):** desde Objetos se elige un dado, una casilla de impacto dentro del alcance y la orientación del área 2×2. Dado, copia del inventario, aventura vinculada y zona se confirman juntos. No genera Presión al caer. La brea es Terreno difícil: cada paso que entra en ella cuesta 2 de Movimiento, sin acumular manchas; el movimiento excepcional no paga el recargo. Los retratos sobre brea reciben la misma textura viscosa del suelo, con manchas procedurales irregulares repartidas por el retrato y bordes suaves, sin heredar el recorte cuadrado del charco y reflejos tenues, con intensidad proporcional a la huella cubierta y retirada suave al salir; el aro y la corona de Vida se conservan. El charco utiliza una textura procedural oscura y viscosa, con reflejos suaves compartidos entre zonas y el mismo acabado en PC y móvil. No bloquea visión. Desaparece al terminar el combate o al arder.
- **Fuego e Inflamable:** un ataque con Fuego que alcanza la brea o una casilla ortogonalmente adyacente extiende su Presión original a toda la brea conectada por lados. Se mantienen la tirada y los ajustes originales, con defensa/CD individuales, fuego amigo y una resolución por criatura aunque ocupe varias casillas. La brea se retira al finalizar la resolución. El máster puede usar «Prender brea sin Presión» en sus controles de mapa para fuentes sin tirada; consume la mancha conectada sin inventar daño. La Bomba explosiva solo prende brea si su objeto tiene el rasgo Fuego.


- **Daño sincronizado en Canvas:** al perder Vida por un ataque o contraataque, la escena guarda la pérdida de inmediato, pero la corona espera al número flotante del resultado. En ese instante el retrato recibe un destello cálido breve y una estela roja tenue; se elimina el antiguo halo rojo superpuesto para estos combates. La prueba visual aislada permite repetir un impacto directo o uno tras la defensa, con cámara lenta para inspeccionar el retrato y la corona.

- **Sincronización de pociones y cinturón:** las copias recogidas conservan una identidad física única entre inventario, equipo y aventura; se reutiliza el primer hueco libre del cinturón al recoger. Los cambios confirmados de Vida e inventario prevalecen sobre actualizaciones locales antiguas. El guardado de la aventura vuelve a leer el token confirmado para no restaurar Vida previa. El d4 siempre obtiene 1–4; la recuperación efectiva puede ser menor por el máximo de Vida.

- **Corona y revelado de curación:** el arco exterior comparte el centro real del retrato y conserva sus proporciones al ampliar. Los tokens de media y cuarta casilla reciben un refuerzo de grosor basado en el de una casilla completa, sin ampliar el arco a otro tamaño de retrato; se mantiene una compensación suave al alejar el mapa. Corona, dado y halo usan el mismo evento y momento de revelado; la Vida se guarda inmediatamente y su presentación espera al resultado del dado.

- **Poción de curación en Canvas:** preparación ilustrada compacta desde Objetos del HUD, con elección del coste y «Beber poción». Jugadores gastan un dado de acción cuyo valor se ignora; enemigos eligen un único recurso: acción principal, Movimiento, reserva de Amenaza o un dado de Amenaza añadido manualmente. La Amenaza usada como coste no se tira ni aumenta la curación. Con combate desactivado se usan recursos de práctica, manteniendo el recorrido de selección y gasto. Recupera 1d4 bloques hasta el máximo y consume una sola copia, incluidas las copias antiguas sin identidad individual. Envenenado y 0 de Vida impiden beber. Consumo, Vida, recurso, aventura y registro se guardan juntos, con protección frente a doble confirmación y cambios de turno.

- **Encaje de consumibles y nombres:** la poción se despliega desde la propia fila Acciones/Clase/Objetos, ajustada a su ancho y unida a ella. En móvil, la fila se ensancha y contrae suavemente junto al pliegue; la unión queda opaca y continua, sin esquinas transparentes ni una línea de borde que separe el panel de las pestañas. Los nombres de enemigos visibles al pasar el ratón comparten la etiqueta adaptada al zoom de los tokens controlados, sin mostrar su Vida privada.

- **Tirada de curación compartida:** el d4 aparece sobre el token, desacelera hasta el resultado confirmado y muestra los bloques realmente recuperados. Usa el mismo resultado para todos los clientes, respeta la visibilidad del tablero y no reproduce el historial al volver a una escena. El registro mantiene la hora a la izquierda, la ilustración de la poción y el dado SVG, separando tirada, recuperación efectiva y coste. No hay una segunda ventana de resultado.

- **Vida de los tokens de NOMA:** bloques separados en la corona exterior inferior del retrato circular, con un tamaño mínimo legible al alejar el mapa y lectura de nombre/Vida al seleccionar. La corona acompaña el tamaño del retrato al acercar el zoom y mantiene el nombre por debajo de sus segmentos. Los tokens no circulares utilizan segmentos rectos. Se conserva el aro dorado y la disposición de rotar, giro libre, eliminar, tamaño y control compartido; los sistemas de recursos antiguos permanecen en sus modos. Daño y curación resaltan los bloques afectados, con alternativa de movimiento reducido.

- **Modificadores del HUD en Canvas:** los dados extra y los rasgos manuales Crítico/Perforante llegan a preparación, tirada, defensa y registro, tanto para jugadores como enemigos. Los dados añadidos se muestran como Modificadores, separados del perfil del arma y de Amenaza, y se suman una sola vez en ataques duales o combinados. Se mantienen los rasgos propios del equipo y las restricciones de alcance, competencia y armadura; los dados adicionales conservan su exclusión de Crítico.

- **Defensa enemiga con armas y escudo:** una acción principal reactiva permite tirar el perfil completo de una arma o de dos armas de una mano, sin Base ofensiva. El escudo aparece junto al equipo, seleccionado por defecto, y aporta +1 CD pasivo aunque tenga daño configurado o la acción esté gastada. Elegirlo conserva como máximo una arma de una mano; una segunda arma o una de dos manos lo sustituye. La CD de la ficha permanece como base, la Amenaza múltiple sigue disponible y los jugadores mantienen su defensa con dados reservados.

- **Continuidad del contraataque:** las ilustraciones se preparan y se funden al cambiar de arma; la anterior permanece hasta que la nueva está decodificada. La selección inicial prioriza el arma usada en la defensa y después una del último ataque del defensor que siga siendo legal. Se conserva la elección manual y se distinguen ejemplares de la misma arma.

- **Excedente defensivo:** propuesta visual integrada con Preparar ataque. Resultado, elección de contraataque/reposicionamiento y arma ilustrada comparten el contenido desplazable; la confirmación dorada queda accesible abajo. Elegir respuesta o arma no consume recursos hasta confirmar. Contraataque muestra la Presión del excedente, sin simular otra tirada; reposición indica las casillas disponibles para mover después en el tablero. Se conservan alcance, Derribado y la opción de continuar sin gastar excedente.

- **Varios dados de Amenaza:** preparación enemiga y defensa permiten combinar tipos, repetirlos con «+» / «−» y añadir la reserva existente. Sin selección no se añade Amenaza. Los dados puntuales se tiran al confirmar; la reserva conserva su valor y se consume una sola vez. Resultado y registro muestran cada dado individual, con compatibilidad para combates anteriores y controles táctiles de 44 px.

- **Preparar ataque con varias armas enemigas:** dos armas usan la misma composición ilustrada y fundida del ataque dual de jugador. «Elegir armas» abre una lista estrecha y centrada, con nombre a la izquierda y daño alineado a la derecha; distingue ejemplares iguales y conserva al menos un arma. Se mantienen las combinaciones de más de dos armas, una acción principal y la Amenaza opcional.

- **Ilustraciones del ataque dual recibido:** Ataque inminente comparte el fundido simétrico de Preparar ataque; ambas armas tienen el mismo ancho y se suavizan hacia el centro.

- **Imágenes de defensa:** desactivado el arrastre nativo de las ilustraciones para evitar arrastres accidentales al seleccionar equipo con el ratón.

- **Dados del ataque entrante:** el signo de suma queda centrado en el espacio entre los grupos, ajustándose a la separación de escritorio y móvil.

- **Prueba de equipo defensivo único:** nombre, perfil y rasgos centrados sobre la ilustración, con sombreado suave para conservar la lectura y la línea de selección bajo el contenido.

- **Transición a Ataque inminente:** el arte de protección se precarga y decodifica para los participantes del combate y el objetivo preparado, también en el cliente defensor. Si la imagen llega tarde, aparece con un fundido suave sin bloquear CD, dados ni acciones; los fallos no muestran un recuadro de carga.

- **Selección defensiva más clara:** las armas sin seleccionar se ven más oscuras, con nombre discreto y rasgos atenuados; al elegirlas recuperan la ilustración y el acento dorado. Conservan respuesta al ratón, teclado y toque.

- **Resultado de la tirada defensiva:** dados centrados bajo su título, del mismo tamaño que los dados seleccionables de Preparar ataque, con etiquetas integradas en su tipografía y adaptación móvil.

- **Defensa con una sola arma:** el equipo defensivo único queda centrado y conserva un tamaño contenido, también en móvil. «Presión entrante» usa el mismo rojo que su cifra.

- **Amenaza en Preparar ataque enemigo:** comparte el selector visual de defensa: dados con número interior, selección con luz inferior y reserva diferenciada. Pulsar el dado elegido lo desmarca; sin selección no se gasta Amenaza. Se elimina el selector de pestañas y se mantienen las tiradas y costes existentes.

- **Afinado de defensa enemiga:** Amenaza se elige directamente sobre sus dados, con la reserva ya tirada distinguida de los dados por tirar; repetir la selección la elimina. Los dados puntuales muestran su número de caras dentro del SVG, sin repetir d4/d6/etc. debajo, y el d20 de Amenaza tiene sus caras unidas. El equipo defensivo conserva el encuadre cuadrado y comparte los rasgos coloreados del glosario con Preparar ataque; su perfil aparece en rojo. Presión entrante mantiene cifra y etiqueta en una línea con la tipografía de las estadísticas de arma. Sin cambios en costes o resolución.

- **Prueba de defensa básica — Ataque inminente:** la ilustración y los dados del ataque preceden a la protección y la elección defensiva, con el estilo aprobado de preparación. La pérdida prevista de Vida y su cálculo permanecen junto a la confirmación. La defensa enemiga distingue el daño sin defender del resultado pendiente de tirar; su CD queda oculta en la vista de jugador. Se conservan las reglas y elecciones de excedente existentes.

- **Avisos de Preparar ataque:** las notas de Duelo y Toque se presentan abreviadas junto al arma afectada, también en ataque dual. Los textos de ayuda y la falta de dados comparten la tipografía y los tonos de la preparación, sin añadir recuadros ni cambiar las reglas.

- **Preparación del Ataque dual:** ambas armas se muestran juntas con sus nombres, manos, perfiles y rasgos activos; el coste de dos dados y la confirmación son comunes. La suma distingue cada arma y los dados adicionales de modificadores. La elección se mantiene en el selector del HUD, cuyo primer botón ahora dice «Preparar ataque» en Canvas. La composición de un arma permanece igual; la variante dual se prueba en PC y móvil.

- **Afinado de Preparar ataque:** estadísticas y rasgos reutilizan el estilo del equipo; el coste muestra el símbolo de dados del inventario y su cantidad. Los rasgos usan el glosario ya cargado, incluyendo variantes como Vigor (x2). La prueba actual deja el arma como única ilustración y conserva los nombres de atacante y objetivo; la selección usa una indicación breve y la nota final va en cursiva. Se conserva el botón dorado y la animación aprobados.

- **Prueba visual de Preparar ataque:** composición vertical con arte real fundido, retratos laterales integrados, fondo y borde recuperados de «Ataque inminente», dados originales sin cajas con elevación y luz inferior, y confirmación dorada vinculada al HUD. El pie permanece accesible en móvil. La lógica, defensa, resolución y selector del HUD no se modifican en esta iteración. La valoración estética queda pendiente del usuario.

- **Maqueta de Preparar ataque, pendiente de revisión:** [propuesta visual para PC y móvil](docs/design/proposals/prepare-attack-v1.md), con el arma integrada en su ilustración y los estados de selección de dados. Es una imagen de diseño; no cambia la aplicación ni el selector del HUD.

- **Dirección de arte compartida entre tareas:** [DESIGN.md](DESIGN.md) recoge las preferencias visuales aprobadas para NOMA, las capturas de inventario/mazo/clases/HUD, la interacción RPG/JRPG medieval y los criterios de juego en móvil. [PRODUCT.md](PRODUCT.md) resume el contexto y `AGENTS.md` dirige a estas referencias antes de trabajar en UI. El selector de armas del HUD y sus modificadores quedan protegidos. En el perfil local de Codex están instaladas las skills `noma-art-direction` e `impeccable`; no son dependencias de la aplicación.

- **Propuesta de composición de combate (Canvas, pendiente de revisión visual):** preparación, defensa y ajuste comparten una ventana de dos zonas: ilustración y perfil a la izquierda, decisiones a la derecha. Las armas se eligen en filas con miniatura; la resolución destaca la Vida que perderías o el ataque anulado junto al cálculo y las opciones de excedente. En móvil se priorizan los controles de defensa y la confirmación permanece accesible. Se conservan las ilustraciones, los dados, los títulos centrados en rojo y la identidad dorada de NOMA. El selector de armas del HUD Combat y sus modificadores conservan su diseño anterior y quedan fuera de este rediseño. Sin cambios en las reglas de combate.

- **Ataque dual y arsenal enemigo (Canvas):** dos armas de una mano del conjunto activo permiten un ataque combinado por exactamente dos dados de acción visibles. Cada arma conserva su alcance y rasgos válidos, y ambas generan una sola Presión, defensa y resolución. Los enemigos pueden seleccionar varias armas de su inventario con una única acción principal y una Amenaza opcional, sin equiparlas. Ajuste permite sustituir un dado después de tirar las armas; la confirmación revalida equipo y recursos en una transacción y el registro conserva la procedencia de los dados. Pendiente de concretar: qué arma determina el dado adicional de habilidades como Furia cuando los perfiles son distintos.

- **Ventanas y registro de combate:** títulos centrados en rojo, confirmación ofensiva roja y retrato del defensor enemigo. «Recibir ataque» aparece únicamente sin equipo defensivo seleccionado. El registro conserva sus dados originales y ahora consulta el historial de la escena, con tiradas, críticos, Amenaza, defensa, consumo, excedente, contraataque, Vida perdida y cambios de estado realmente aplicados; las nuevas entradas públicas no guardan CD. Los resúmenes antiguos muestran sus totales disponibles, sin inventar dados ausentes.

NOMA se distribuye como software libre bajo GNU GPL v3. El shader Fog incorporado desde TokenMagic mantiene su código original, procedencia y atribución en [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

- **Edición directa del arte de clase:** el botón de imagen de cada campeón abre desde la biblioteca el editor de encuadre existente, con ajustes independientes para portada y avatar, sustitución del archivo, zoom, desplazamiento, guías y guardado. Las clases sin ilustración ofrecen directamente la selección de una imagen.
- **Puntero compartido del Canvas:** mantener `Ctrl` muestra un rombo facetado del que nacen los bordes superior e inferior del nombre, con contorno continuo y aparición conjunta. El nombre conserva la letra de mayor presencia y centrada que el usuario prefiere, igual para máster y jugadores. Su fuente se incluye localmente y se prepara al entrar en el Canvas, sin depender de fuentes cargadas por otros menús. Los movimientos recibidos se suavizan sin retrasar el puntero propio. `Ctrl` + clic crea un destello, tres ondas y una marca de destino con el nombre de quien señala. Puntero y pings conservan su tamaño al cambiar el zoom y admiten movimiento reducido. Cada participante recibe un color aleatorio reservado mediante transacción por escena, distinto de los demás y conservado al recargar; el dorado queda reservado para el máster. Los clics consecutivos mantienen sus pings independientes durante 2,2 segundos. Al soltar Ctrl, salir del Canvas u ocultar la pestaña desaparece el cursor, mientras las ondas iniciadas terminan; se filtran el eco local y las publicaciones atrasadas para evitar que reaparezca.
- **Inspección pública de tokens en Canvas:** los jugadores pueden pasar el cursor por cualquier token para consultar su nombre con el rótulo original y ver los estados mediante sus indicadores circulares junto a la ficha, sin obtener acceso a vida, recursos, ficha, selección ni movimiento. El Tablero mantiene sus reglas anteriores.
- **Visión compartida en tiempo real (Canvas):** si el máster concede a otro jugador el control de un token con visión, su Canvas abandona automáticamente el foco individual y muestra la perspectiva conjunta sin recargar la página. El Tablero conserva su comportamiento independiente.
- Corrección de sincronización de combate: el movimiento ordinario y su deshacer guardan la ausencia de reposicionamiento defensivo como `null`; el guardado de rondas y prácticas elimina campos opcionales `undefined` antes de enviarlos a Firestore.

**Aplicación web avanzada para gestión de fichas de personaje con sistema de inventario avanzado**

Fichas Rol App es una aplicación web desarrollada en React para crear y gestionar fichas de personaje de rol. Toda la información se almacena en Firebase y el catálogo de equipo proviene de Google Sheets, actualizándose automáticamente. Incluye un sistema de inventario con grid 10×8, drag & drop fluido y rotación de objetos.

## ✨ Características principales

- **Borrado real de jugadores**: eliminar una cuenta purga antes sus fichas Roguelite personales, runs, inventario/equipables, personajes, assets e inventario heredado. Crear de nuevo el mismo nombre limpia restos huérfanos de versiones anteriores para que nunca herede la progresión de la cuenta eliminada.
- Equipo defensivo y contraataque: selector ilustrado con rasgos y estado de selección; el excedente muestra casillas o Presión y adapta sus acciones a pantallas estrechas.
- **Ataques automatizados en el Canvas**: la primera fase valida objetivo enemigo, alcance, Duelo, coste y perfil completo del arma; compromete dados de acción, encadena cada Crítico, calcula Presión y Perforación, permite gastar únicamente dados reservados en Defensa activa y aplica bloques de Vida por múltiplos completos de CD.
- La acción Atacar también dispone de una prueba libre fuera del modo combate: genera dados temporales de acción y defensa, omite iniciativa y restricciones de turno y aplica el resultado sin crear una ronda.
- La resolución contra enemigos ofrece Defensa activa antes de aplicar la CD: el máster puede recibir el ataque conservando el escudo pasivo, o gastar la acción principal para tirar los perfiles completos del equipo legal seleccionado y añadir Amenaza de reserva y/o varios dados puntuales. Los empates anulan el ataque y el Excedente se dedica íntegramente a reposicionamiento o contraataque, sin volver a tirar armas.
- Las ventanas de ataque y defensa comparten un interior sobrio: dados agrupados por origen, equipo ilustrado, Amenaza mediante opciones compactas y presión restante como resultado principal. Conservan el marco y los botones de confirmación; el contenido tiene scroll independiente y las acciones de excedente se apilan en móviles estrechos.
- Durante la preparación del ataque de un enemigo, el máster puede conservar la Amenaza, gastar la reserva actual o añadir un dado puntual d4–d20. El dado personalizado se tira para ese ataque sin consumir ni crear una reserva permanente.
- El selector de ataque resume cada arma con su ilustración, el icono de dados de acción usado por el inventario, daño en rojo hierro y una línea de rasgos con recorte automático. Se retiraron los antiguos cuadrados de iniciales de atributo y el panel aprovecha más anchura en móvil.

- **Acceso opcional por contraseña**: una ficha puede guardarse sin contraseña; en ese caso acepta cualquier valor en el acceso. También se puede eliminar una contraseña existente guardando el campo vacío.
- **Entrada fluida a Mis clases**: el perfil y el recuento de personajes se preparan antes del cambio de pantalla, eliminando la espera artificial y el mensaje intermedio de carga.

- **Fondos de la forja sin ilustración**: hierro ennegrecido mate, grano sutil y un yunque grabado tenue, con sombras que preservan la legibilidad del nombre.
- **Acciones de cabecera de la forja**: botones con altura y tipografía comunes; creación en bronce oscuro y regreso al menú como acción secundaria.
- **Mochila y vista previa de la forja**: comparten el formato de tarjeta del inventario, con filas uniformes de 350 px en PC y scroll interno para descripciones largas. En escritorio amplio, la vista previa reproduce el ancho de una columna de la mochila.
- **Reglas y lore separados**: la Forja permite editar el efecto mecánico y el texto narrativo de cada pieza en campos distintos. Las tarjetas usan Alegreya para una lectura más clásica, conservan las reglas como información principal y presentan el lore en una franja editorial diferenciada; las descripciones antiguas se mantienen como efecto sin perder contenido y las copias existentes de la mochila recuperan el lore vigente del catálogo.

### Biblioteca de personajes y clases sin saltos de carga

- Las bibliotecas de personajes y clases utilizan un único indicador discreto durante la consulta, sin tarjetas ficticias. Los retratos permanecen ocultos hasta completar su carga y decodificación, y aparecen mediante una transición suave con respaldo neutro si fallan.
- Los retratos de ficha y las ilustraciones de Inventario y Equipables reservan su superficie con un fondo neutro hasta que el navegador termina de decodificarlas. Las imágenes ya vistas se recuerdan durante la sesión para evitar nuevos destellos al cambiar de pestaña o volver a una clase.
- La creación de jugadores permite elegir `Perfil completo` o `Solo clases roguelite`. Los perfiles solo de clases no muestran la biblioteca ni el creador de personajes propios, el Máster puede cambiar esta preferencia posteriormente desde Gestión de jugadores y los perfiles antiguos con clases pero sin personajes se reconocen antes de montar la biblioteca clásica.

### 🎲 Rondas, dados de acción e iniciativa Roguelite en Canvas

- El Canvas dispone de un panel propio `Ronda` y deja intacta la iniciativa de BoardCards.
- Cada token de clase hereda el perfil definido en su ficha (`actionDice`), por ejemplo `d8 · d6 · d4` para el Bárbaro.
- **Dados de acción vectoriales**: D4, D6, D8, D10 y D12 se dibujan como SVG nativo con geometría propia, facetas de obsidiana y aristas de latón. La ficha los reúne en una bandeja compacta sin tarjetas aisladas, mientras el Canvas reutiliza el mismo lenguaje visual y distingue mediante color y luminosidad los estados disponible, reservado y gastado sin depender de imágenes rasterizadas.
- La tirada inicial se reutiliza: el resultado mayor se suma a la iniciativa base y los tres resultados permanecen disponibles como dados de acción de la primera ronda.
- Las tiradas pueden hacerse digitalmente o anotarse desde dados físicos mediante controles válidos para cada tipo de dado.
- El orden se presenta por bloques: aliados consecutivos pueden actuar en orden flexible, los enemigos ganan empates frente a jugadores (`enemies` antes que `players`) y los enemigos del mismo perfil comparten bloque.
- El estado de combate se sincroniza en tiempo real en `canvas_scenarios` mediante un modelo optimista síncrono local con cola de escritura secuencial (`writeQueueRef`) y protección de marca de tiempo (`updatedAt`), permitiendo clics ultrarrápidos sobre dados y acciones sin retrasos ni rebotes visuales.
- Depuración y saneamiento automático de participantes (`pruneCombatState`): cuando se eliminan tokens del tablero, se purgan de inmediato del orden de combate sin dejar fichas fantasma en Firebase ni en la interfaz.
- **Mesa de Dados (Tirada Libre), Críticos y Modificador Fijo**: Sub-pestaña dedicada en `Ronda` con diseño adaptado del tablero de cartas (`BoardCard`), soporte de dados críticos/explosivos por tipo de dado (D4, D6, D8, D10, D12 y D20), modificador fijo graduable (`−5 / −1 / +1 / +5` e input directo) que se suma al cómputo total al final sin aplicar crítico, desglose individual por dado con explosiones automáticas (+), anulación/reactivación interactiva de dados individuales en el historial y total recalculado en tiempo real.
- **Sincronización de Iniciativa en el HUD y Selección de Token**: Las acciones del HUD de combate y la selección de tokens responden directamente al bloque de iniciativa activo de `canvasCombat`, habilitando la interacción cuando corresponde a la ficha sin lanzar bloqueos ni advertencias de turnos desfasados.
- **Duelos y Formaciones Persistentes sin Modo Combate**: La distribución visual lado a lado para 2 tokens en la misma casilla (aliados en formación y enemigos en duelo) se mantiene activa de forma permanente independientemente de que se desactive el modo combate en la configuración del escenario.
- **Modelo Híbrido de Movimiento y Flujo de Activación en Canvas**:
  - `movementRuntime` (`base`, `modifier`, `spent`, `history`) calcula en tiempo real `Movimiento disponible = base + modificador − gastado`.
  - El jugador mueve directamente su token: arrastra en escritorio o toca una casilla alcanzable en móvil, sin abrir selectores ni paneles adicionales.
  - La nueva posición queda provisional hasta pulsar **Fin Turno**; esa única acción confirma el desplazamiento y completa la activación.
  - En móvil solo aparece un control circular y discreto para cancelar el movimiento y regresar al origen. En escritorio basta con devolver el token a su casilla inicial.
  - Los ajustes manuales de Movimiento para bonificaciones o penalizaciones permanecen en el panel `Ronda`, separados del gesto de mover.
  - El Máster cuenta con el botón **«Deshacer mov»** para restaurar la posición previa del token y devolver las casillas gastadas.

### ⚔️ Primer flujo de ataques Roguelite en Canvas

- El HUD de combate del Canvas ofrece únicamente las armas del conjunto equipado; las habilidades y el inventario no equipado no se mezclan en el selector.
- La pestaña `Objetos` del HUD de combate muestra los objetos equipados en el cinturón y el botín de tipo objeto recogido durante la partida. Se actualiza al recoger o soltar objetos en el Canvas y mantiene las mismas dimensiones de ranura que `Acciones`.
- **Uso de objetos por fases:** `ItemUseSystem` encadena recetas configurables (`seleccionar dado`, `seleccionar objetivo`, `colocar plantilla`, `confirmar`, `consumir recursos`, `resolver efectos`) sin mezclar este flujo con `Soltar objeto en mapa`. `AreaPlacementSystem` aporta forma, tamaño, snap, alcance, límites y validadores reutilizables.
- **Bomba de humo:** jugador o máster elige un dado disponible desde el HUD; el resultado fija el alcance Chebyshev, incluida la propia casilla a alcance 0. La plantilla cuadrada 2×2 se confirma antes de consumir el dado y retirar/desequipar el objeto. Al resolver crea una zona persistente `Humo` ajustada a la rejilla que bloquea línea de visión a través de sus casillas, sin conceder `Oculto`. Los enemigos usan su dado de Amenaza y solo el máster puede borrar la zona.
- **Arrojadiza:** el valor visible del dado de acción comprometido fija la distancia máxima legal; con varios dados cuenta el mayor. Para enemigos cuenta su Base ofensiva. Dentro de ese alcance, la Presión pierde una vez la distancia recorrida. Un objetivo fuera de alcance no puede confirmarse ni genera caída corta o desvío.
- **Bomba explosiva:** elige un dado y una casilla de impacto dentro de ese alcance; la plantilla y la parábola muestran cuándo el lanzamiento es válido. Solo al fijar una casilla legal se consume una bomba, se compromete el dado y se tiran una sola vez 2d8. La Presión compartida es `dado + 2d8 − distancia` (mínimo 0). Con el resultado ya conocido se escoge una de las orientaciones válidas del área 2×2 que contiene la casilla de impacto. Cada ficha tocada, incluso aliada, lanzador o ficha grande parcialmente solapada, entra una sola vez en la cadena de defensas y resuelve individualmente su Defensa activa y CD. El área desaparece al resolver; el lanzamiento pendiente sobrevive al cierre o recarga sin permitir repetir la tirada gratis. Los enemigos que la usan gastan la acción principal y su dado de Amenaza; su Base ofensiva fija el alcance.
- El máster puede crear o convertir áreas a `Humo` desde las herramientas del mapa y el inspector, con la misma representación y reglas que las bombas lanzadas. `Oculto` y la zona 2×2 comparten el shader WebGL original del preset Fog de TokenMagic (`density 0.65`, `dimX/Y 1`, velocidad `2.2`), incorporado literalmente bajo GPL v3 y documentado en `THIRD_PARTY_NOTICES.md`.
- Cada arma exige su coste real de dados de acción (de 1 a 3); las armas Pesadas requieren al menos dos. Las opciones quedan bloqueadas con una explicación cuando faltan dados disponibles.
- Tras elegir arma y objetivo, el Canvas reutiliza el lenguaje visual del modal central de combate: el atacante solo selecciona los dados de acción que compromete y confirma la acción.
- El perfil completo del arma y su crítico se tiran automáticamente al confirmar; no existe un segundo formulario para introducir manualmente la tirada del arma.
- El objetivo recibe el ataque en el modal central y puede comprometer cualquier dado de acción que aún no esté agotado o aceptar el golpe. La defensa resta Presión antes de comparar contra CD y cada múltiplo completo de CD elimina un bloque de Vida.
- El dado de Amenaza de los enemigos es una decisión explícita del máster: solo se suma y se consume cuando se selecciona para ese ataque.
- Se aplican las primeras reglas espaciales del sistema nuevo: alcance por casillas, restricciones de Duelo y uso de armas de Toque a una casilla solo con una mano y sin resolver sus rasgos.
- El resultado actualiza el token y la run vinculada, se sincroniza entre participantes y reutiliza el registro y las animaciones de combate existentes. El excedente defensivo queda indicado para resolver manualmente movimiento o contraataque hasta implementar esa segunda fase.
- Todo el resolutor nuevo vive bajo `features/canvas`; BoardCards conserva su flujo de combate anterior.

### 📦 Sistema de Botín en el Canvas, Multiselección Táctica e Interacción de Mesa

- **Formaciones y Distribución de Objetos en Casilla**: Los objetos en el suelo cuentan con una escala equilibrada (`0.32`) y se organizan de forma simétrica en formaciones automáticas sin solaparse (para 1, 2, 3, 4 y 5+ objetos por celda).
- **Auto-recogida de Objetos**: Cuando un token se mueve sobre la casilla de un objeto en el suelo (tanto en PC como en dispositivos móviles), el personaje lo recoge automáticamente incorporándolo a su inventario.
- **Inspector Unificado de Multiselección**: Al seleccionar múltiples objetos a la vez, se sustituye el apilamiento de tarjetas superpuestas por un único panel limpio con contador de objetos (`📦 N Objetos`), controles de navegación (`‹ 1 / N ›`), pastillas de acceso rápido codificadas por rareza y aislamiento completo de eventos para alternar objetos sin perder la selección.
- **Selección Precisa por Recuadro y Modificadores (Ctrl / Shift)**: El recuadro de selección evalúa los slots visuales renderizados de objetos y formaciones, y se unificó el soporte completo de `Ctrl + Clic` / `Shift + Clic` para añadir o deseleccionar elementos individuales de forma precisa.
- **Resolución de Destinatario en Duelo / Formación y Elevación Física**:
  - Al arrastrar un objeto sobre fichas que comparten casilla en duelo o formación, el sistema calcula de forma diferenciada la proximidad a la ficha izquierda o derecha.
  - Se implementó un feedback físico elegante: la ficha objetivo se alza con una transición elástica (`y: -8px, scale: 1.06`) con sombra ceñida a su geometría sin sobrecargar la pantalla con interfaces de IA.
  - El objeto arrastrado se promueve a la capa superior (`zIndex: 1000`) con semitransparencia táctil (`opacity: 0.72`) para visualizar con nitidez la ficha que se encuentra debajo.
- **Sincronización Instantánea Ficha-Token al Equipar**: Al equipar o desequipar un objeto (o preparar habilidades) desde la ficha de clase, el token del canvas y su inspector actualizan al instante las etiquetas de estado (`· Equipado` / `· Preparada`) y sus ranuras correspondientes en tiempo real sin requerir guardar manualmente ni reiniciar la sesión.
- **Fidelidad Visual Completa en Tarjetas de Objetos del Suelo y Prioridad de Imágenes Personalizadas**: Las tarjetas flotantes y vistas previas de objetos en el suelo aplican los colores semánticos de rareza (`rarityColorMap`), iluminan los rasgos según el Glosario de términos, filtran guiones vacíos (`♦ -`) y cargan las ilustraciones personalizadas del catálogo de equipamiento con prioridad absoluta sobre cualquier fallback estático local. Al asociar una imagen en el Gestor de Equipamiento, el sistema purga el fallback local para evitar inconsistencias visuales.
- **Agarre Integrado y Fluido de Inventario en el Inspector**: Se sustituyó el tirador rectangular exterior por un botón sutil (`⠿`) integrado en la cabecera superior derecha de la tarjeta junto al botón de eliminar, manteniendo la silueta limpia del panel y permitiendo el arrastre directo tanto desde el icono como desde toda la cabecera del objeto.
- **Feedback Visual de Reordenación Homogéneo con Bestiario**: Al arrastrar un objeto dentro del inspector, la tarjeta de origen entra en estado `.is-dragging` (`opacity: 0.48, scale: 0.992`) y la tarjeta sobre la que se planea soltar activa el estado `.is-drop-target` (`border-color` e `inset shadow` sutil de acento con su color de rareza), ofreciendo una respuesta visual limpia y completamente unificada con las tarjetas del Bestiario Roguelite sin etiquetas artificiales de posición.

### Pool Inicial de Equipamiento y Sección de Habilidades Equipadas

- **Alineación exacta de arrastre de inventario al Canvas**: El soltado de objetos y el recuadro de previsualización dorada calculan la celda y las coordenadas absolutas respetando el origen y desfase del mapa (`getGridWorldRect`), garantizando que se resalte e inserte en la casilla cuadrada exacta de la cuadrícula en lugar del cruce de 2×2 casillas.

- **Gestión Dinámica de la Pool Inicial**:
  - **Antes de Iniciar Aventura**: Muestra en la mochila/inventario todos los objetos y equipamiento iniciales definidos por el Máster (armas, armaduras, habilidades, objetos y accesorios) para que el jugador pueda equiparse antes de la partida.
  - **Aventura Activa (`hasActiveRun`)**: Al pulsar "Jugar Aventura", el inventario/mochila del jugador filtra automáticamente la pool y conserva únicamente los objetos equipados (en slots de manos, armadura, accesorios, cinturón) y las habilidades seleccionadas. Los elementos no equipados de la pool se ocultan.
  - **Finalizar Aventura**: Al hacer clic en "Finalizar Aventura" en la gestión del máster, la ficha del jugador/clase se restablece a su estado base, vaciando los slots equipados y volviendo a mostrar la pool completa de objetos iniciales.
- **Nueva Sección "Habilidades Equipadas" (3 Slots)**:
  - Añadida una nueva sección en el sidebar (`RogueliteTalentsPanel` / `LoadoutView`) con 3 ranuras (`01`, `02`, `03`) idénticas en estilo y comportamiento a "Talentos equipados".
  - Permite equipar conjuros/habilidades desde la pool de la clase, admitiendo equipar hasta 3 copias de un mismo conjuro o distintas habilidades.
  - Al iniciar aventura, solo las habilidades escogidas permanecen en el inventario. Se vacían automáticamente cuando el máster finaliza la aventura.
  - El selector de habilidades disponibles y sus ranuras reutilizan la imagen asociada a la misma habilidad en el inventario, incluyendo el arte personalizado del gestor de equipamiento; el icono de rayo queda únicamente como respaldo.

### Talentos Roguelite integrados con el inventario

- Al iniciar una aventura, el inventario runtime se materializa únicamente con el equipo y las habilidades preparadas por ese jugador. La pool maestra permanece separada, el botín posterior se conserva y las runs creadas con la pool completa se corrigen sin depender de coincidencias visuales por nombre.
- La Gestión de clases escucha en tiempo real el estado personal de cada jugador, por lo que `Finalizar aventura` aparece al persistirse la run. Las habilidades preparadas se rehidratan desde la pool maestra y resuelven identificadores antiguos sin mostrar claves internas en el sidebar.
- Los conjuros y habilidades de los tres slots preparados se materializan dentro del inventario de la run aunque no ocupen una ranura física de `Equipables`. El inspector los presenta como `Habilidad · Preparada`, con icono y tratamiento de habilidad en lugar de objeto genérico.

- El panel completo de Talentos adopta un marco continuo de ficha RPG; catálogo, ranuras y competencias se apoyan directamente sobre el fondo principal, sin cajas interiores ni grandes áreas de padding.
- La ficha del jugador conserva la misma composición visual, espaciado y separadores del panel del máster, pero sustituye el catálogo editable por sus tres talentos equipados y mantiene todos los controles en modo lectura.
- La imagen del recurso de clase se libera de la miniatura: ocupa la esquina superior derecha de la cabecera y se funde con el fondo mediante máscaras y degradados que mantienen legibles el nombre y la descripción superpuestos.
- El catálogo del máster y las ranuras del jugador utilizan franjas abiertas separadas por líneas sutiles, conservando los flujos existentes de edición y selección sin convertir cada talento en una tarjeta independiente.
- **Simplificación de Alcances en Catálogo del Máster**: Eliminada la opción redundante `Propio` e incorporadas las opciones `Arma` y `Catalizador` en la selección de alcances de Habilidades en la gestión de contenido (`catalogItem.js`), ofreciendo un selector limpio centrado en rangos tácticos de mesa (`Arma`, `Catalizador`, `Toque`, `Cercano`, `Intermedio`, `Lejano`, `Extremo`).

### Dos conjuntos de armas Roguelite

- Equipables conserva las dos ranuras originales de mano y cuenta con un selector minimalista de conjunto con botón de ciclo (`CONJUNTO I` / `CONJUNTO II`), evitando la duplicación de casillas y eliminando botones de activación redundantes.
- Al pulsar el botón de ciclo, la interfaz conmuta y activa inmediatamente el conjunto visible ("lo que ves es lo activo"), ejecutando una animación fluida de transición en las ranuras de equipamiento (*Mano Hábil* y *Mano Torpe*).
- Cada conjunto guarda sus propias manos y aplica de forma independiente ocupación a dos manos y validación de competencias; armadura, accesorios y cinturón continúan compartidos.
- Las configuraciones antiguas migran automáticamente su equipo actual al conjunto I y reciben un conjunto II vacío.

### ⚔️ Gestor de Combate del Bestiario (Estilo de Campaña Gótica)

- **Estética Visual de Campaña Gótica**: Fusión estética total con el Bestiario, utilizando un fondo de pantalla oscuro de campaña (`bg-[#050b14]`), tarjetas carmesí profundo (`bg-[#1a0505]`), bordes finos óxido/carmesí (`border-red-900/30`), tipografía clásica medieval (`font-['Cinzel']`) y esquinas rectas (`rounded-none` / `rounded-sm`).
- **Responsividad Completa Adaptativa**:
  - **Tabletas (desde `md: 768px`)**: La barra de herramientas principal se organiza horizontalmente en una sola línea compacta y las métricas de "Encuentro Activo" se disponen en fila para optimizar el espacio de control.
  - **Móviles (`< 768px`)**: Layout ultra compacto y 100% responsivo. La barra de herramientas se colapsa inteligentemente en dos filas: el título con botón de retroceso arriba y los botones de acción ("Limpiar Encuentro" y "Añadir Enemigo") abajo, distribuidos al 50% de ancho útil simétricamente y evitando cualquier desbordamiento horizontal.
  - **Sencillo, Elegante y Simétrico**: El bloque de resumen de "Encuentro Activo" se transforma en una grilla simétrica de 3 columnas divididas por bordes rústicos, donde los indicadores ("ENEMIGOS", "HERIDOS", "ALTERACIONES") se apilan verticalmente sobre el número en pantallas pequeñas, evitando textos encimados.
  - **Sincronización Perfecta de Botones**: Ajuste simétrico de los botones "Limpiar Encuentro" y "Añadir Enemigo" en la cabecera para tener la misma tipografía `Cinzel`, idénticas dimensiones y una altura fija estandarizada (`h-11` en móvil, `h-10` en tablets y escritorio) para asegurar un alineamiento perfecto.
  - **Retratos de Enemigo Limpios**: Reubicación estratégica del botón de eliminar enemigo (`FiTrash2`), retirándolo del retrato donde tapaba la ilustración del monstruo y posicionándolo en la esquina superior derecha del bloque de información básica (`absolute right-2 top-2 sm:right-3 sm:top-3 z-10`).
  - **Protección de Textos**: Incorporación de un padding de seguridad responsivo (`pr-8 md:pr-0` en nombre y tipo) para prevenir solapamientos con el botón en móviles, mientras se conserva el ancho completo en PC para evitar cortes de texto o saltos de línea indeseados.
  - **Retratos Góticos Expandidos con Soporte de Acento en PC**: El retrato en PC se expande ocupando todo el ancho de la columna izquierda (18rem) sin divisores. Los textos flotan con soporte responsivo y se anclan visualmente con un **pilar vertical carmesí** en el margen izquierdo (`md:border-l-2 md:border-red-500/40 md:pl-4 md:bg-gradient-to-r md:from-[#0c0202]/85 md:via-[#0c0202]/40 md:to-transparent`), reaccionando al pasar el cursor con un brillo intenso (`group-hover:md:border-red-500/70`). El botón de eliminar enemigo se ubica de forma independiente en la esquina superior derecha del retrato.
- **Controles de Recursos Segmentados Interactivos**:
  - Escalas rúnicas de bloques medievales dibujadas con polígonos recortados (`clip-path`) en perfecta coherencia con las barras de estado de la Ficha de Detalle.
  - Ajuste de celdas mediante clic directo e interactivo, complementado con steppers (`+` / `-`) en los laterales para modificaciones precisas en móviles.
- **Estados y Alteraciones de Campaña**:
  - **Animaciones Cinematográficas con Cero Latencia y Máscaras**: Transiciones ultra fluidas al añadir/quitar alteraciones de estado.
    - **Zero-Latency Height Tracking**: La altura de la tarjeta de combate sigue reactivamente al `ResizeObserver` con latencia cero en actualizaciones de estados, eliminando el efecto elástico y logrando un ajuste en tiempo real perfecto.
    - **Técnica de Máscaras (Outer Wrapper Masking)**: Los estados activos están envueltos en un contenedor de máscara `inline-block overflow-hidden` que colapsa su ancho, alto y márgenes (horizontal y vertical) de forma simultánea. El botón interno permanece estático, **evitando cualquier deformación tipográfica o compresión visual de textos e iconos**.
    - **Desplazamiento Flexbox 100% Fluido**: Al colapsar los márgenes dinámicamente a `0` en la salida (`exit`), el layout flexbox se reorganiza gradualmente frame-a-frame, eliminando por completo los saltos bruscos de 1 frame de altura al desmontarse del DOM.
    - **Colapso de Tarjeta Elegantísimo**: Al eliminar un enemigo de la lista, la tarjeta principal colapsa su altura a `0` de forma coordinada con su desvanecimiento, logrando que los enemigos inferiores se desplacen verticalmente con suavidad cinematográfica.
  - Limpieza de badges redundantes (eliminación de la etiqueta "En combate" y remoción completa del marcador de marcador de posición "Sin alteraciones" para priorizar el espacio visual).
  - Píldoras de estado con colores góticos armoniosos y desaturados (gama de slate, rose, teal, indigo, amber, red, cyan, yellow, stone, emerald, orange, blue, violet, sky, flame) que se sincronizan perfectamente en su estado activo y visualización en el modal de selección.
-   **Buscador y Modales en Bloque**: Búsqueda integrada fluida con divisor carmesí y modales planos con bordes reforzados estilo campaña.
-   **Retratos a Sangre en Bloque Limpio (Cero Bandas Negras)**: Integración de retratos adaptativos en corte completo (`object-cover object-center`) en el bloque de columna izquierda (`w-20 sm:w-24`) de las tarjetas en el modal de selección ("Añadir Enemigo"). Esto asegura que la ilustración de cualquier criatura rellene por completo el área visual flush a los bordes, eliminando bandas negras horizontales (letterboxing) o verticales (pillarboxing) sin importar la relación de aspecto original de la imagen. Se acompaña de un degradado de difuminado lateral y un pilar rúnico carmesí en el hover.
- **Peanas de Color y Secuenciador de Duplicados (Tabletop RPG)**:
  - **Numeración Romana Inteligente**: Al añadir enemigos repetidos, el sistema calcula de forma autónoma el primer número entero libre (ej. *Maniquí I*, *Maniquí II*), rellenando huecos en caso de eliminaciones de manera autocurativa.
  - **Identificador de Peana Táctico**: Cada contendiente posee un badge interactivo con brillo rúnico. Al pulsarlo, cicla en tiempo real entre 6 tonalidades góticas (Carmesí, Ámbar, Esmeralda, Zafiro, Amatista, Ceniza), sincronizándose instantáneamente con Firestore.
  - **Retroiluminación Dinámica en PC**: En la vista de escritorio, el color seleccionado tiñe y genera un halo luminoso (glow) sobre el pilar decorativo vertical izquierdo de la tarjeta, facilitando la identificación visual rápida a distancia.
- **Layout Compacto Móvil**: Reducción de más del 60% en la altura de la tarjeta de enemigo en móvil para eliminar scroll innecesario. Muestra la información básica horizontalmente y condensa las 5 estadísticas en una cuadrícula simétrica de mini-badges táctiles con micro-barras de progreso.
- **Ajustador Táctil (Tactile Bottom Sheet Drawer)**: Cajón deslizante animado desde la base del móvil con interfaz gótica de alto contraste. Incorpora botones táctiles gigantes para `+`/`-` de 64px, visualización gigante de valor, atajos rápidos tácticos ("CURAR MÁXIMO" y "DERROTAR") y barra rúnica de segmentos gruesos optimizada para el pulgar.
- **Selector de Color de Etiquetas Interactivo**: Sistema premium de 5 esferas (4 presets góticos carmesí, ámbar, esmeralda y zafiro con brillo rúnico individual + 1 esfera blanca premium con punto arcoíris y selector nativo de color hexadecimal) que permite personalizar el color de cada etiqueta de forma independiente, visible al pasar el ratón en PC (hover) o al enfocar en móvil (focus con retardo de 150ms para registro de toques). Los tags calculan dinámicamente sus bordes al 50% de opacidad y fondo al 10% de opacidad, y las etiquetas vacías se limpian del almacenamiento `tagName|#hexColor` de forma automática al perder el foco.

### ⚖️ Karma exclusivo de Yuuzu

- Estadística especial "Karma" disponible únicamente en la ficha de Yuuzu, con control fino entre -10 y +10 y visualización como balanza (blanco para karma positivo, negro para karma negativo y neutro sin color).

### 🧭 **Mapa de Rutas (Lite SVG)**

- **Versión sin Pixi** enfocada a dispositivos modestos o sesiones rápidas. Renderiza el grafo con SVG y estilos Tailwind.
- **Pan, zoom y snap al grid** implementados con transformaciones CSS, manteniendo la misma estructura de nodos y conexiones del constructor original.
 - **Sincronización de iconos**: comparte el catálogo de iconos personalizados con el minimapa mediante Firestore y `localStorage`.
- **Herramientas equivalentes**: selección, creación, conexión, duplicado, bloqueo/desbloqueo, deshacer/rehacer y auto-layout.
 - **Persistencia optimizada**: guarda automáticamente en el navegador y permite importar/exportar mapas en JSON reutilizable entre campañas.
 - **Conexiones discontinuas** con guiones SVG y remates redondeados que mantienen el estilo visual original del proyecto.
- **Halos y candados sincronizados**: slider de intensidad para el destello y uso automático del icono personalizado 15 cuando el nodo está bloqueado.
- **Formas personalizables**: cambia cada nodo entre panel suavizado, círculo, triángulo con iconografía centrada, diamante u hexágono desde el panel lateral o el menú flotante, con estilos y resaltados adaptados a cada figura.
- **Formas poligonales refinadas**: triángulos, diamantes y hexágonos ajustan su centro óptico, degradados y contornos de selección para mantener iconografía y resaltados equilibrados.
- **Edición contextual ultra rápida**: haz doble clic sobre un nodo para desplegar el panel flotante con controles táctiles para renombrar, cambiar tipo y estado, ajustar notas, destello y acceder a acciones de bloqueo, duplicado o eliminación sin abandonar el mapa.
- **Nodos circulares renovados**: el estilo base ahora replica los nodos luminosos de la campaña, con aro exterior en degradado frío, brillo interior y cápsula para iconos que resaltan tanto los estados normales como los bloqueados.
- **Cómo acceder**: desde el menú Máster elige «Mapa de Rutas (Lite)» para abrir esta vista basada en SVG.

### 🧙‍♂️ **Lista de Clases estilo D&D (NUEVO)**

- **Tarjetas coleccionables** con estética inspirada en D&D y contadores de estado (disponible, progreso, bloqueada).
- **Buscador y orden dinámico** para filtrar por nombre, rol o dificultad y reorganizar la cuadrícula al instante.
- **Editor de retratos integrado** con recorte y zoom para ajustar la miniatura de cada clase antes de guardarla.
- **Panel de detalle interactivo** al pulsar una clase, con pestañas de Resumen, Inspiración (Hitos), Nivel de Campeón, Reglas y Equipación.
- **Acceso directo** desde el menú Máster mediante la nueva opción «Lista de Clases».
- **Constructor de cartas**: la antigua pestaña «Tienda» de la ficha pasa a ser «Cartas» y abre un canvas para previsualizar una carta con textos guía, escribir su nombre, descripción y texto narrativo, subir una imagen de cabecera, definir rasgos y configurar dados, alcance, tipo de combate, cargas y consumos con ranuras táctiles; sus iconos propios cargan en WebP optimizado y el Máster también dispone de acceso directo desde su menú principal.
- **Cartas exportadas reeditables**: cada PNG descargado desde el constructor conserva dentro de sus metadatos un proyecto versionado con toda la configuración de la carta, incluida la imagen y el encuadre de cabecera, colores, textos con formato, contenedores y orden, rasgos, dados, alcance y recursos. El mismo PNG puede importarse después para continuar editándolo; también puede descargarse e importarse un archivo `.carta.json` como copia de respaldo.
- **Cabecera responsive del constructor de cartas**: en móvil, las acciones principales comparten una primera fila y las cuatro utilidades se distribuyen de forma uniforme debajo; en ventanas intermedias permanecen agrupadas en una sola fila compacta y en escritorio se alinean junto al título sin generar huecos ni saltos irregulares.
- **Agrupaciones libres de cartas**: cada baraja puede crear carpetas persistentes con el nombre que quiera y guardar dentro cualquier combinación de cartas arrastrándolas sobre la agrupación. La carta frontal se conserva completa y hasta dos cartas reales forman detrás una corona escalonada, neutra y contenida para comunicar la pila sin invadir agrupaciones vecinas; un clic abre la carpeta y arrastrar cualquier zona levanta una copia flotante completa, marca el destino y anima el intercambio de posición sin recargar las imágenes. Las carpetas pueden vaciarse carta a carta o eliminarse sin borrar su contenido. El selector `Agrupadas / Todas` alterna entre la organización y la cuadrícula completa, y `Agrupar atributos` sigue disponible como atajo opcional para crear `Cuerpo`, `Mente` y `Hambre` sin convertirlas en categorías exclusivas.
- **Arrastre e índice de cartas refinados**: las cartas normales comparten con las agrupaciones una copia flotante semitransparente y una transición de posición con muelle que conserva las imágenes montadas. El fantasma de una carta individual no incorpora ningún rótulo, ni durante el movimiento libre ni al señalar un destino; los estados de intercambio o guardado se comunican únicamente sobre la carta o agrupación receptora, sin halos ni marcos exteriores. El orden optimista queda protegido frente a snapshots remotos antiguos. Los filtros de tipo abandonan las píldoras multicolor y se presentan como un índice de archivo arcano de placas recortadas, latón, carbón y tipografía Cinzel; cada categoría imprime su color sobre una superficie SVG con grano, trama diagonal y remates de marco. Filtrar compacta directamente la cuadrícula final sin activar el muelle reservado a intercambios reales, evitando movimientos intermedios y parpadeos. Al señalar una agrupación, su frontal y las cartas posteriores se elevan, oscurecen y desaturan como una sola pila visual.
- **Cabecera de baraja optimizada para móvil**: el título y el propietario comparten una ficha horizontal compacta, el índice evita separadores duplicados y la barra de organización reúne contador, modos y acciones en una sola fila. `Nueva agrupación` y `Agrupar atributos` se convierten en controles cuadrados accesibles en pantallas pequeñas y recuperan su texto desde `sm`.
- **Controles e inspección de cartas**: las acciones superpuestas forman una familia de placas opacas y de alto contraste. El selector de tipo y eliminar permanecen siempre compactos y sin desplegables; en las cartas convencionales conservan los recortes inferiores que acompañan el marco. En las cartas de atributo, el selector recorta sus esquinas superior izquierda e inferior derecha, mientras eliminar recorta la superior derecha y la inferior izquierda, incluyendo sus filetes interiores. El selector convencional usa un inset afinado de 9 px en horizontal y 10 px en vertical. En atributos, el selector entra 4 px desde la izquierda y 9 px desde arriba; eliminar entra 6,5 px desde la derecha y 9 px desde arriba; inspeccionar entra 6 px desde la derecha y conserva sus 9 px inferiores. La visibilidad distingue publicación y ocultación mediante verde o pizarra. `Inspeccionar` conserva su despliegue y también admite pulsación prolongada. En móvil, los controles superiores mantienen objetivos táctiles de 40 px. Dentro de una agrupación, cada carta adopta una acción ligera inspirada en el pie de las carpetas: `Sacar carta` y `de <agrupación>` a la izquierda, más un icono circular de salida a la derecha; toda la franja es pulsable y la reclasificación de atributo permanece disponible fuera de las carpetas. La vista ampliada muestra únicamente la carta sobre el fondo difuminado y la rueda regula su tamaño de forma continua. El archivo lateral de cartas disponibles utiliza marcos recortados, textura SVG y acentos por categoría; su búsqueda ignora tildes, mayúsculas y puntuación, admite términos en cualquier orden y consulta nombre, tipo y colección de origen.
- **Constructor de cartas por contenedores**: el diseño de carta deja de depender de fondos completos por tipo y pasa a usar una plantilla generada en canvas cuyo marco ocupa todo el tamaño exportable, con cabecera de imagen/título, zona beige con textura de papel y contenedores reordenables para alcance, consumo, daño, rasgos, minion y descripción; carga y consumo usan cuatro slots fijos con estados vacíos visibles, nuevos iconos de consumo tintados por tipo de recurso, elementos con iconos dedicados y color propio, y `Variable` dibujado en canvas. El menú de contenedores concentra la gestión con un máximo de seis por carta, alcance y minion limitados a una instancia, consumo/daño/rasgos/descripción repetibles, y cada contenedor repetido de daño, consumo, rasgos o descripción dispone de su propia caja de edición independiente para configurar valores distintos. Las descripciones pueden ajustar su tamaño según el espacio real disponible, insertar iconos desde un compendio visual con los assets nuevos y ya no convierten palabras clave automáticamente en iconos. Los rasgos se editan por bloque con un máximo de tres etiquetas. Si no queda ningún contenedor activo, el cuerpo de la carta muestra un aviso centrado de `Sin contenedores habilitados`. El contenedor `Minion` queda disponible como estructura de menú sin renderizarse todavía en la carta, y el icono de cabecera puede dejarse vacío o elegirse entre los iconos de cabecera dedicados, que se dibujan junto al título con un tamaño equivalente al texto, además de presets de acento más un color hexadecimal personalizado.
- **Tipos de arma simplificados en cartas**: el constructor de cartas usa solo tres iconos WebP para `Cuerpo a cuerpo`, `Distancia` y `Magia`, reemplazando el catálogo anterior de iconos de armas específicas.
- **Recursos en cartas modulares**: las cargas y consumos se gestionan desde sus propios contenedores, sin el selector lateral antiguo de modos de recursos.
- **Dado Variable y Elementos en Armas**:
  - Se añade el dado **DX** (dado variable) al final de la selección de dados de daño para armas. Al activarse, se oculta la cantidad numérica en la carta y se sustituye la celda de cantidad en el editor por el aviso: *"Dado variable. Depende de otros factores."*
  - Se agrega el icono **Variable** al final de la pool de consumos para su selección y asignación en ranuras.
  - Se integra un selector de **Elemento / Estado** para armas. Si un arma tiene un elemento asignado (distinto de "Ninguno"), se ocultan los campos de dados y cantidad en el editor y se dibuja el icono del elemento en lugar del dado en el canvas con las mismas propiedades.
- **Cuadros de texto en cartas**: las descripciones y textos narrativos del constructor se dibujan sobre paneles negros translúcidos sin marco, con padding interno y texto de usuario alineado desde la esquina superior izquierda.
- **Previsualización del constructor más pulida**: el halo detrás de la carta usa luces elípticas difuminadas y una sombra más suave para evitar cortes visibles alrededor de la previsualización.
- **Subida directa a colección de personaje**: desde el constructor, un jugador puede subir el PNG final a una colección base con el nombre exacto del personaje; si no existe se crea con permisos de edición para ese jugador, y si existe oculta se muestra un aviso para contactar con el Master.
- **Subida automática del Master por tipo**: el constructor del Master puede enviar la carta creada a una colección base oculta según su tipo (`Acciones`, `Estados`, `Armas`, etc.); si existe una colección equivalente la reutiliza y, si no existe, la crea sin permisos visibles para jugadores.
- **Cartas disponibles con descarga PNG**: las barajas muestran el lateral como `Cartas disponibles` y cada carta importable incluye un icono para descargar su imagen en PNG sin pasar por el constructor. El archivo usa una barra de desplazamiento propia con carril oscuro, latón envejecido y compatibilidad temática tanto en Chromium como en Firefox.
- **Entrada cohesionada a las colecciones**: al señalar o pulsar una colección se precargan y decodifican las imágenes que aparecerán primero en la baraja y en el archivo lateral. El estado local de cartas y agrupaciones se prepara en el mismo render que abre la colección, evitando el fotograma vacío y la aparición escalonada de imágenes y controles; un límite breve mantiene la navegación disponible aun con recursos remotos lentos o rotos.
- **Borrado visual de barajas y colecciones**: eliminar una baraja o colección base abre un aviso personalizado con la misma estética del borrado de cartas base.
- **Barajas en el tablero de cartas**: en encuentros de tablero, la biblioteca de cartas muestra las barajas normales disponibles para Master o jugador. Al seleccionarlas se crea un tablero con el nombre de la baraja y sus cartas distribuidas con holgura, manteniendo el orden original para poder moverlas juntas y reorganizarlas luego en mesa.
- **Ocultación de cartas dentro de tableros**: el Master puede marcar un tablero de cartas desde el inspector para que los jugadores vean solo el tablero, sin revelar las cartas contenidas ni sus posiciones hasta que se saquen o se elimine el tablero.
- **Ajustes de trampa y armadura en cartas**: las trampas y armaduras amplían el cuadro de texto al ocultar sus rasgos, y las armaduras usan ranuras específicas sin selector de consumo/elemento.
- **Borrado visual de barajas y colecciones**: eliminar una baraja o colección base abre un aviso personalizado con la misma estética del borrado de cartas base.
- **Barajas en el tablero de cartas**: en encuentros de tablero, la biblioteca de cartas muestra las barajas normales disponibles para Master o jugador. Al seleccionarlas se crea un tablero con el nombre de la baraja y sus cartas distribuidas con holgura, manteniendo el orden original para poder moverlas juntas y reorganizarlas luego en mesa.
- **Ocultación de cartas dentro de tableros**: el Master puede marcar un tablero de cartas desde el inspector para que los jugadores vean solo el tablero, sin revelar las cartas contenidas ni sus posiciones hasta que se saquen o se elimine el tablero.
- **Ajustes de trampa y armadura en cartas**: las trampas y armaduras amplían el cuadro de texto al ocultar sus rasgos, y las armaduras usan ranuras específicas sin selector de consumo/elemento.
- **Separación de reglas y lore en cartas**: el cuadro de texto permite insertar separadores con `---` y marcar bloques narrativos con `[lore]...[/lore]`, con botones directos en la barra de formato del editor.
- **Cartas de Minion**: el antiguo tipo `Habilidad` del constructor pasa a `Minion`, con dado, cantidad, alcance/regla, tipo de arma, una fila superior de atributos `Hambre`, `Cuerpo` y `Mente` con iconos y valores editables, y hasta 4 rasgos en las dos filas inferiores.
- **Descripciones auto en cartas modulares**: cuando varias descripciones comparten el tramo final de la carta, el render reparte el alto disponible entre los contenedores para evitar cortes prematuros y aprovechar el espacio restante; los valores manuales de espacio actúan como reserva mínima, no como una caja rígida si todavía queda cuerpo libre.
- **Paleta de formato de descripciones**: los colores rápidos de las barras de descripción usan tonos coherentes con el compendio visual de iconos (`Cuerpo`, `Hambre`, `Mente`, `Oscuridad` y `Luz`) para evitar colores demasiado saturados.
- **Rendimiento del constructor de cartas**: el canvas agrupa redibujos rápidos, reutiliza cargas de imágenes en curso, precarga recursos comunes en segundo plano y usa una previsualización interna más ligera en móvil sin perder resolución al exportar.
- **Edición directa de todos los campos**: haz clic en título, subtítulo, descripción, etiquetas, reglas o listas para actualizar la clase y guarda los cambios con un solo botón.
- **Hitos con seguimiento**: marca la inspiración completada mediante checks persistentes y resaltados que mantienen el estilo luminiscente del panel.
- **Rediseño Estético de Fichas de Clases & Selección Multinivel Roguelite**: Nueva interfaz temática RPG de mesa en tono cristal oscuro con acentos dorados Cinzel. Eliminación de campos obsoletos (`Vida`, `Cordura`, `Clase no definida`). Incorporación de matriz visual de desbloqueo de clases por jugador, selector de color HEX personalizado para recursos y gestor de etiquetas de clases idéntico al del bestiario (4 presets: Carmesí, Ámbar, Esmeralda, Zafiro + esfera personalizada nativa). Eliminación de la "X", borrado por texto vacío y eliminación de etiquetas predeterminadas forzadas en la plantilla de clase.
- **Rediseño Responsivo de Progresión por Nivel**: Optimización completa del editor de mejoramiento de nivel para másters y jugadores. Alineación milimétrica al píxel en PC para que el borde del campo de mejora personalizada iguale a los botones de steppers de las filas superiores, maquetación adaptativa fluida sin desbordamientos en móviles, y despliegue superior flotante (`bottom-full`) del selector de color HEX de mejoras para evitar cualquier solapamiento o recorte por los bordes de la tarjeta.
- **Ficha de configuración responsiva** que aprovecha todo el ancho disponible, evita recortes en pantallas ultrapanorámicas, ajusta el retrato a un ancho máximo seguro y mantiene contenedores desplazables dentro de cada bloque para conservar el layout compacto.
- **Seguimiento de niveles completados** mediante casillas activables por nivel con resaltado esmeralda que conservan el progreso dentro de la ficha.
- **Vista previa de equipación refinada** con iconos automáticos para consumos y cargas, categorías saneadas y paneles de rareza que conservan el efecto hover incluso en armas especiales.
- **Rarezas coherentes en equipables**: armas, habilidades, armaduras, accesorios y objetos equipados usan el color exacto definido en el glosario de rarezas.
- **Edición de etiquetas corregida en móvil** para que el botón «Añadir etiqueta» vuelva a funcionar tras los ajustes responsive.

### **Canvas y herramientas de combate**

- **Animación de daño sin duplicados** - Cada reacción de combate confirma una sola vez y el efecto flotante se deduplica por evento resuelto
- **Combate del Canvas estabilizado** - Los tokens controlados por el máster desempatan primero cuando comparten velocidad mínima, y la resolución de ataques tolera tokens sin ficha vinculada evitando que Firestore deje el resultado en carga permanente.
- **Indicador de ocupación bloqueada reforzado** - Al arrastrar sobre una formación completa o una ficha 1x1/grande, el Canvas muestra siempre una celda roja con X y motivo aunque el token arrastrado no quepa dentro de una sola casilla.
- **Controles de token seguros en móvil** - La barra de acciones invisible ya no captura toques y el borrado del token se ejecuta solo con un click/tap confirmado, no al empezar un gesto táctil.
- **Previsualización fantasma original restaurada para jugadores** - Los movimientos pendientes del Canvas vuelven a usar la silueta gris dorada y la línea discontinua clásica, incluso al arrastrar sobre formaciones, duelos o casillas ocupadas.
- **Optimización invisible del Canvas** - Se reducen renders y suscripciones redundantes durante arrastres, rotaciones y cambios sin modificar estética, reglas ni controles visibles.
- **Imágenes locales de equipamiento restauradas en Canvas** - Las armas, objetos, armaduras y accesorios antiguos vuelven a resolver sus assets locales WebP desde el inspector y HUD del Canvas.
- **Subidas de imágenes optimizadas a WebP** - Tokens, mapas, cartas, iconos, retratos y equipamiento personalizado se redimensionan y guardan en WebP al subirlos a Firebase Storage cuando el navegador lo permite.
- **Sincronización manual de la ficha del jugador** - Usa los botones de TokenSettings para subir o restaurar cambios (mantiene la imagen del token)
- **Estados sincronizados de la ficha al token** - Al activar condiciones desde la ficha se aplican inmediatamente al token controlado
- **Modo Master y Jugador** - Controles especializados según el rol del usuario
- **Modo "hot seat"** - Alterna entre fichas controladas con Tab o el selector
- **Selector de ficha centrado** - Muestra el nombre personalizado de cada token
- **Canvas táctico integrado** - VTT principal con escenarios, grid, tokens y combate automatizado
- **Iluminación orgánica y escalable** - Las luces emitidas por fichas y focos independientes usan una caída progresiva de núcleo, penumbra y borde, con color concentrado dentro de su alcance. El parpadeo afecta solo al resplandor, se desfasa por foco y se limita a diez luces animadas; el resto mantiene iluminación estática sin sumar animaciones costosas.
- **Zonas del canvas con anclaje de rotación** - Las zonas rectangulares, circulares, de peligro y de escalera/desnivel se ajustan suavemente a 0°, 90°, 180° y 270° al rotarlas libremente.
- **Tablero de cartas** - El modo Tablero permite crear tableros transparentes y redimensionables para ordenar cartas en mesa, apilar cartas y mantener manos separadas por jugador para que la iniciativa y el HUD muestren la mano real de cada token.
- **Participación opcional en iniciativa del Tablero** - El máster puede excluir un token desde su inspector para que no aparezca en la iniciativa, sin impedir que conserve y gestione cartas en su mano.
- **Motor de cartas desacoplado** - Las reglas puras de pilas, desapilado, manos, contenedores, visibilidad y ajuste de rotación viven en un módulo independiente de `CanvasSection`; las operaciones devuelven además los identificadores modificados para conservar la persistencia transaccional. Una batería dedicada cubre reparación de pilas inválidas, movimientos entre contenedores, combinación y separación de montones, orden de manos y ocultación para jugadores.
- **Orden manual de la mano en Tablero** - Las cartas se pueden recolocar al principio, al final o en cualquier posición arrastrándolas horizontalmente tanto con ratón como con pantalla táctil. El abanico anticipa la posición con un hueco discreto y muelles estables, sin textos, halos ni estados `hover` competidores durante el gesto; si la carta sale de la mano, conserva el comportamiento de jugarla hacia el tablero.
- **Recogida inmediata de cartas** - Al llevar una carta de la mesa a la mano, el estado local corta el arrastre antes de que pueda entrar un snapshot remoto antiguo y actualiza mesa y abanico en una sola transición. Un bloqueo temporal descarta por completo cualquier escritura retrasada que todavía sitúe la carta en mesa, conservando la misma instancia local en la mano sin mezclar campos visuales ni volver a montar su imagen; se libera al jugarla de nuevo o al vencer la protección. Los cierres duplicados del mismo gesto se ignoran, una carta pendiente nunca vuelve a renderizarse en mesa y el `hover` del abanico permanece neutral hasta que el ratón termina la entrega y vuelve a moverse. Los toques sobre cartas quedan además aislados del paneo del fondo, eliminando pausas y parpadeos tanto en PC como en móvil.
- **Mano contextual en Tablero** - La mano de cartas se escala en escritorio según la resolución disponible y se oculta al deseleccionar el token haciendo clic en una zona vacía del tablero.
- **Fichas de recurso en Tablero** - Añade marcadores circulares compactos en 3D real con valor y color editable para representar costes, recuperación de velocidad u otros recursos sandbox directamente sobre la mesa; los tableros suman su valor, las arrastran consigo al moverlos y todos los participantes pueden manipularlas.
- **Dados 3D en Tablero** - Permite generar dados D4, D6, D8, D10, D12 y D20 como objetos compartidos con color y tamaño configurables. El lanzamiento por tirachinas adapta tensión, impulso y límites al tamaño del dado y al zoom; usa gravedad, fricción, rebote, amortiguación y reposo estables, con un giro controlado alineado con la trayectoria. Los dados chocan entre sí como cuerpos dinámicos y transfieren movimiento y giro según la velocidad relativa, la dirección y la masa: los roces suaves no se amplifican, mientras que un impacto con fuerza suficiente desplaza y hace rodar al dado receptor y puede provocar colisiones en cadena. Todos los desplazamientos, caras y orientaciones afectados se guardan juntos. También recupera tiradas ladeadas y detiene la simulación de forma segura, manteniendo intacta la estética existente.
- **Registro de tiradas en Tablero** - La pestaña Logs incorpora un lanzador múltiple de D4, D6, D8, D10, D12 y D20 con historial compartido, total de la reserva y desglose visual de cada dado usando la misma estética del inspector; cada tipo de dado puede marcarse como crítico/explosivo y cada dado del registro puede anularse o reactivarse para recalcular el total.
- **Fichas de token personalizadas** - Cada token puede tener su propia hoja de personaje
- **Copiar tokens conserva su hoja personalizada** - Al duplicar un token se clona su ficha con todos los valores (base, total y modificados), colores y visibilidad de estadísticas manteniendo IDs independientes en los mapas del máster y del jugador
- **Tokens almacenados individualmente** - Cada ficha se guarda como documento en `pages/{pageId}/tokens/{tokenId}`
- **Fichas de jugador sin personaje persistentes** - Los tokens asignados a un jugador pero sin ficha asociada guardan sus cambios en `localStorage` igual que los del máster
- **Cargar ficha del jugador bajo demanda** - Usa el selector o el botón "Restaurar ficha" para sincronizar manualmente
- **Nombre en tokens** - El nombre del personaje aparece justo debajo del token en negrita con contorno negro (text-shadow en cuatro direcciones y leve desenfoque)
- **Nombre escalable** - La fuente del nombre aumenta si el token ocupa varias casillas
- **Mini-barras en tokens** - Cada stat se muestra sobre el token mediante cápsulas interactivas y puedes elegir su posición
- **Barras compactas** - Las barras de recursos son más pequeñas y están más cerca del token
- **Corrección de miniaturas** - Vista previa sin parpadeos al pasar el ratón sobre las imágenes del sidebar
- **Ajustes al hacer doble clic** - Haz doble clic en un token para abrir su menú de configuración
- **Iconos de control de tamaño fijo** - Engranaje, círculo de rotación y barras mantienen un tamaño constante al hacer zoom
- **Estados en tokens** - Nuevo botón para aplicar condiciones como Envenenado o Cansado y mostrar sus iconos, ahora aún más grandes, sobre la ficha
- **Botones de estados y ajustes con sombra** - El engranaje y el acceso a estados lucen ahora una sombra negra más notoria para sobresalir
- **Mapas personalizados** - Sube una imagen como fondo en el Canvas táctico
- **Grid ajustable** - Tamaño y desplazamiento de la cuadrícula configurables
- **Luces ambientales configurables** - Añade focos persistentes con radios brillante y tenue, color, opacidad y activación sincronizados para todos los clientes
- **Cuadrícula personalizable** - Alterna visibilidad y define color y opacidad con controles sincronizados entre sesiones
- **Mapa adaptable** - La imagen se ajusta al viewport manteniendo su proporción
- **Zoom interactivo** - Acerca y aleja el mapa con la rueda del ratón
- **Paneo con botón central** - Desplaza el mapa arrastrando con la rueda
- **Sombra de arrastre** - Mientras arrastras un token queda una copia semitransparente en su casilla original
- **Control de capas** - Desde Ajustes puedes subir o bajar un token para colocarlo encima o debajo de otros
- **Capa de tiles** - Inserta losetas independientes para escenografía, muévelas y redimensiónalas desde su propia capa
- **Auras siempre debajo** - El aura de un token nunca se superpone sobre los demás, incluso al cambiar su capa
- **Barra de herramientas vertical** - Modos de selección, dibujo, medición y texto independientes del zoom
- **Herramienta de mirilla** - Selecciona atacante y objetivo mostrando una línea roja
- **Tienda táctica contextual** - El máster gestiona una tienda compartida desde el icono de bolsa: puede fijar oro individual para cada jugador activo (0‑9999), elegir hasta cuatro objetos sugeridos del catálogo completo y sincronizar los cambios con el botón “Actualizar tienda”. Los jugadores consultan esas recomendaciones con filtros, colores de rareza y vista previa detallada, y cuando compran un objeto su saldo y el del máster se actualizan en tiempo real
- **Inventario sincronizado** - El nuevo icono de mochila separa la tienda del resto de herramientas y centraliza los objetos comprados: los jugadores consultan su inventario con la misma estética de la tienda, mientras que el máster puede revisar el de todos, añadir recompensas manuales o retirar elementos al instante
- **Notificaciones animadas de inventario** - Cada compra o ajuste manual sacude la mochila de la barra de herramientas con un destello y muestra contadores flotantes (+1/−1) que se difuminan suavemente para reforzar la sensación de guardar o retirar objetos
- **Mapa desplazado** - El mapa se ajusta para que la barra de herramientas no oculte la cabecera ni los controles
- **Ajustes de dibujo** - Selector de color y tamaño de pincel con menú ajustado al contenido
- **Ajustes de regla** - Formas (línea, cuadrado, círculo, cono, haz), reglas de distancia (Chebyshev, Manhattan, Euclídea, 5/10/5), conversión de unidades personalizable, opciones de cuadrícula, visibilidad para todos y menú más amplio
- **Medición precisa y fluida** - La distancia se calcula con ajuste a la cuadrícula pero la regla sigue al cursor en tiempo real
- **Dibujos editables** - Selecciona con el cursor para mover, redimensionar o borrar con Delete. Cada página guarda sus propios trazos con deshacer (Ctrl+Z) y rehacer (Ctrl+Y)
- **Muros dibujables** - Herramienta para crear segmentos de longitud fija con extremos siempre visibles como círculos. Cada muro muestra una puerta en su punto medio y puedes alargarlo moviendo sus extremos en modo selección; los cambios se guardan al soltar.
- **Puertas configurables** - Al pulsar la puerta de un muro puedes abrir un menú para marcarla como secreta, cerrada u abierta y cambiar el color del muro; los ajustes se guardan en Firebase.
- **Dificultad de puertas** - Puedes asignar una CD a cada puerta y resetearla cuando quieras. Los jugadores deben superar la tirada para abrirlas.
- **Mensajes de puertas** - El chat indica quién intenta abrir la puerta y si la prueba fue superada.
- **Muros dibujables** - Herramienta para crear y alargar segmentos arrastrando antes de guardarlos. Se corrige un error que impedía dibujarlos correctamente.
- **Cuadros de texto personalizables** - Se crean al instante con fondo opcional; muévelos, redimensiónalos y edítalos con doble clic usando diversas fuentes
- **Edición directa de textos** - Tras crearlos o seleccionarlos puedes escribir directamente y el cuadro se adapta al contenido
- **Gestión de estilos de texto** - Al seleccionar un texto se despliega un panel para guardar estilos, aplicarlos en varios cuadros y restablecer cambios rápidamente
- **Notas en Ajustes de ficha** - Editor enriquecido para que jugadores y máster anoten información sobre el token con opciones de alineado de texto
- **Selector de iconos optimizado** - Los iconos de Lucide y los emojis se generan localmente y se cargan más rápido; además, el botón «+» para crear celdas queda centrado
- **Buscador de emojis bilingüe** - El minimapa permite buscar emojis tanto en inglés como en español
- **Buscador de iconos en caché** - El minimapa reutiliza los datos de emojis descargados para evitar peticiones repetidas al desplazarse por el listado
- **Anotaciones emergentes** - Ahora puedes agregar notas a cada celda y se muestran en un tooltip estilizado al seleccionarla o pasar el cursor
- **Pings temporales en el minimapa** - Haz doble clic o Alt+clic sobre una celda para resaltar su posición con una animación breve sincronizada
- **Exploración compartida persistente** - Las casillas reveladas en el modo explorador se sincronizan al instante entre máster y jugadores y se conservan al recargar o cambiar de dispositivo
- **Compartición instantánea de cuadrantes** - Al añadir o quitar jugadores compartidos desde el máster, los permisos se guardan automáticamente en Firebase y llegan al instante a los clientes autorizados
- **Permisos entre jugadores** - Los jugadores pueden compartir cuadrantes guardados con otros jugadores disponibles (sin incluirse a sí mismos) y, al editar uno ajeno, siempre se muestra quién es el creador original
- **Permisos de cuadrantes reforzados** - Los navegadores de escritorio reciben los cuadrantes asignados sin inconsistencias
- **Anotaciones por cuadrante** - Cada cuadrante guarda sus notas con un identificador persistente en Firestore y las migraciones de datos antiguos se aplican automáticamente en memoria
- **Panel maestro de notas** - Revisa y gestiona todas las anotaciones de un cuadrante desde un resumen consolidado

### 🎲 **Gestión de Personajes**

> **Versión actual: 2.7.25**

**Resumen de cambios v2.7.25:**

- El primer acceso de un jugador abre directamente `Mis personajes`; ya no fuerza el creador de personajes tradicionales cuando su biblioteca está vacía.
- **Sincronización robusta con transacciones atómicas**:
  - Implementación de guardado transaccional a nivel de elementos (`safePersistItems`) para todas las acciones del canvas (arrastre, rotación, redimensionamiento, unstacking, eliminación, enlace de personajes, reinicio de velocidad, reacciones de combate y fin de turno).
  - Fusión inteligente en tiempo real que previene que los movimientos simultáneos de jugadores se pisen o que cartas y elementos eliminados vuelvan a aparecer (snapback).
  - El tablero de cartas etiqueta cada escritura con los elementos modificados y ya no usa escrituras completas de emergencia, evitando falsos avisos de "Movimiento Interrumpido" cuando Master y jugadores mueven cartas o tableros grandes a la vez.
  - Las operaciones de meter, sacar, apilar y mover cartas en tableros se fusionan por campos modificados, evitando que un movimiento concurrente restaure un `containerId` antiguo y expulse la carta del tablero.
  - Los arrastres, rotaciones y redimensiones se persisten contra la captura inicial de la interacción, evitando que un movimiento local ya renderizado se guarde como cambio vacío.
  - El inspector del tablero confirma permisos, visibilidad y otros ajustes contra la última versión remota recibida, por lo que los cambios ya no necesitan mover el token para persistirse.
  - Los ajustes del escenario del Máster (nombre, accesos, cuadrícula, fondo, oscuridad, niebla y modo de combate) se conservan como borradores locales frente a cambios remotos hasta pulsar **Confirmar cambios**; los reajustes de posición provocados por cambiar el tamaño de la cuadrícula quedan protegidos del mismo modo.
  - Convertir muros en puertas o ventanas y marcar puertas secretas también permanece como borrador hasta la confirmación manual, mientras que crear o pegar tokens y cualquier vía de rotación se persisten inmediatamente.
  - Las cartas sin reverso personalizado usan un SVG predeterminado sobrio y universal: fondo carbón, marco dorado fino y un único sello geométrico central. Se aplica de forma coherente en el tablero, las manos, pilas, HUD, arrastre e inspección sin mostrar el frontal de una carta oculta.
  - Los tableros de cartas creados por el Máster desde colecciones o como tablero vacío vuelven a ocultar sus cartas internas para jugadores de forma predeterminada, mientras que los creados por jugadores nacen visibles.
  - Las subidas y ediciones de cartas en colecciones base limpian campos indefinidos antes de guardar en Firestore, evitando que una carta antigua bloquee nuevas subidas a la colección.
  - El despliegue de Firebase incluye ahora `storage.rules`, corrigiendo el bloqueo `storage/unauthorized` que impedía subir imágenes de cartas tanto en local como en producción.
  - Transacción atómica en el guardado manual del escenario para fusionar metadatos del Máster con las posiciones actualizadas por jugadores concurrentes.
  - La cola secuencial conserva todas las escrituras rápidas en orden, sin reemplazar una creación, pegado o movimiento pendiente por la acción siguiente.

**Resumen de cambios v2.7.24:**

- **Ajuste del contenedor modular Minion en CardBuilder**:
  - Al añadir el contenedor `Minion` desde el menú de contenedores, ahora se inserta directamente como primer bloque del cuerpo de la carta, por encima de `Alcance`, tal como se muestra en la referencia.
  - El panel interno de atributos del minion se desplaza `15px` hacia arriba dentro de su propio contenedor para quedar alineado con la composición marcada en la referencia visual.
  - El orden visual de atributos en el render del panel de minion queda como `Hambre`, `Cuerpo` y `Mente` de izquierda a derecha.
  - Se eliminó la función antigua de dibujo de atributos de minion que pertenecía al diseño previo y ya no se usaba en el renderizado modular.
- **Límite de párrafo narrativo en descripciones**:
  - El texto narrativo se mide ahora con el mismo peso tipográfico con el que se renderiza, evitando que sus líneas sobrepasen el límite de párrafo usado por el texto principal.
- **Altura automática en descripciones**:
  - Los contenedores de descripción nuevos usan `Auto` por defecto, midiendo el texto conforme se escribe para cerrar o abrir gradualmente el bloque según el contenido real; los tamaños manuales (`1`, `2`, etc.) siguen disponibles.
- **Centrado narrativo configurable**:
  - El estilo `Narrativo` mantiene siempre el texto alineado al centro horizontalmente. La opción `Centrar bloque` viene activada por defecto y, cuando el narrativo es el último bloque, coloca el conjunto de texto en el centro del espacio restante; al desactivarla, el bloque queda ajustado al texto sin perder la alineación centrada.

**Resumen de cambios v2.7.23:**

- **Corrección de la distribución visual de márgenes de Minion**:
  - Se ajustaron los desplazamientos de los elementos en el panel del minion (`diamondX = colCenterX - 95` y `textX = colCenterX + 75`).
  - Esto compensa la asimetría visual producida por el espacio transparente del icono del corazón y la anchura de la palabra "HAMBRE", igualando de forma impecable el aire libre a la izquierda del corazón y a la derecha de la etiqueta de Hambre.

**Resumen de cambios v2.7.22:**

- **Distribución de espacio simétrica y equidistante en Minion**:
  - Se implementó un desplazamiento simétrico constante de `85px` a la izquierda para el icono (`colCenterX - 85`) y a la derecha para el texto y número (`colCenterX + 85`) respecto al centro geométrico de cada columna.
  - Esto equilibra perfectamente todos los márgenes y vacíos del panel, garantizando que el espacio a la izquierda del corazón y a la derecha del letrero de Hambre sean matemáticamente idénticos (`46.3px`).

**Resumen de cambios v2.7.21:**

- **Centrado matemático de etiquetas y valores de Minion**:
  - Se actualizó el cálculo de la coordenada horizontal `textX` de los letreros y números en el panel de minion.
  - Ahora se centran dinámicamente en el punto medio del espacio disponible entre el borde derecho del icono y la línea divisoria correspondiente (o límite derecho de la columna), logrando una simetría visual perfecta.

**Resumen de cambios v2.7.20:**

- **Aumento del tamaño de los iconos de atributos de Minion**:
  - Se incrementó el tamaño de los iconos sueltos de Cuerpo, Mente y Hambre de `96px` a `120px` dentro del panel del minion, mejorando su visibilidad y balance estético con los valores numéricos y letreros correspondientes.

**Resumen de cambios v2.7.19:**

- **Eliminación de los contenedores de diamantes del Minion e iconos a tamaño completo**:
  - Se eliminaron por completo las formas de rombo coloreadas (rojo, azul, verde) con bordes gruesos de la parte trasera de los atributos.
  - Los iconos de Cuerpo, Mente y Hambre se dibujan ahora sueltos directamente sobre el panel y a tamaño completo (`96px`), igualando el tamaño diagonal que ocupaba el rombo eliminado, y conservando su tinte de color plano e integrado del compendio.

**Resumen de cambios v2.7.18:**

- **Color de iconos de Minion unificado con el Compendio Visual**:
  - Se modificó la renderización en lienzo (canvas) de los iconos de Cuerpo, Mente y Hambre dentro del contenedor modular del minion.
  - Ahora se dibujan con colores planos y sólidos extraídos de las configuraciones de la leyenda visual del compendio (`#a93832` para Cuerpo, `#2f6fb3` para Mente y `#3d7d45` para Hambre) en lugar de pintar las imágenes WebP a todo color originales.

**Resumen de cambios v2.7.17:**

- **Actualización de iconos, controles y estética del contenedor de Minion**:
  - Se sustituyeron los iconos del minion por los de la librería de compendio visual bajo `/interfaz/consumo_new/`.
  - Se habilitó la edición y controles de "Atributos del Minion" en la barra lateral para cualquier tipo de carta (ej. general, armas, etc.) siempre que el contenedor de `minion` esté presente (`cardType === 'skill' || hasContainer('minion')`).
  - Se alineó estéticamente el panel unificado con el slot de consumo vacío, usando un fondo de `rgba(32, 35, 33, 0.08)` y bordes dobles de `rgba(32, 35, 33, 0.45)` (exterior) y `rgba(32, 35, 33, 0.20)` (interior).

**Resumen de cambios v2.7.16:**

- **Alineación y centrado del primer bloque modular**:
  - Se implementó un desplazamiento dinámico en la coordenada central (`centerY`) del primer contenedor (`index === 0`).
  - Al no contar con línea divisoria superior, se aplica un ajuste de `-34px` (frente a los `-14px` normales) que desplaza la barra de rango o el panel del minion `20px` hacia arriba. Esto balancea simétricamente el aire superior libre bajo el encabezado dorado y la separación con respecto a la primera divisoria inferior.

**Resumen de cambios v2.7.15:**

- **Limpieza de etiqueta y holgura en el contenedor de Minion**:
  - Se eliminó la etiqueta lateral `◆ MINION` para ofrecer una estética despejada.
  - Se incrementó el alto total asignado al bloque del minion en la carta de `190px` a `240px` (y su espacio libre/padding correspondiente a `49px`), separando el panel de forma equilibrada de las líneas divisorias superior e inferior y previniendo colisiones visuales con los diamantes centrales decorativos.

**Resumen de cambios v2.7.14:**

- **Rediseño premium del contenedor de Minion**:
  - Se unificaron los 3 bloques independientes de Cuerpo, Mente y Hambre en un único panel horizontal unificado de `1148px` de ancho con bordes dobles dorados/bronce y esquinas biseladas.
  - Cada atributo ahora cuenta con una insignia de rombo/diamante con esquinas redondeadas y rotación de 45 grados, teñida con su color táctico y borde oscuro (Cuerpo en rojo, Mente en azul, Hambre en verde), conteniendo el icono correspondiente perfectamente centrado y sin rotación.
  - Se añadieron divisores verticales estilizados de color bronce translúcido con un rombo decorativo central de `18px` para separar simétricamente las columnas de cada atributo.

**Resumen de cambios v2.7.13:**

- **Optimización de espacio y ajuste de márgenes en última descripción**:
  - Se redujo el margen superior (`top` a `y + 96` para el estilo principal) y se extendió el límite inferior de renderizado (`bottom`) hasta la frontera física del indicador de carga (`2328 - 20px`) o el borde inferior de la carta (`2386 - 55px`) cuando la descripción es el último bloque.
  - Esto aprovecha dinámicamente el espacio residual al final del pergamino para permitir que quepan hasta 1 o 2 líneas adicionales de texto (párrafos más largos) sin chocar con los diamantes del footer.

**Resumen de cambios v2.7.12:**

- **Presupuesto dinámico de altura física en contenedores**:
  - Se implementó un control dinámico basado en la altura física disponible de `1581px` (`2386px` de alto total - `805px` de inicio modular `MODULAR_CONTENT_TOP`) para la adición de contenedores modulares.
  - Tanto la función `addCardContainer` como los botones "+ Contenedor" de la interfaz se deshabilitan dinámicamente si añadir un contenedor causaría un desbordamiento visual.
  - Esto permite combinar hasta 10 contenedores si son de tipo compacto (daño, consumo, rasgos), o menos si se configuran bloques de mayor altura física (minions, descripciones grandes).

**Resumen de cambios v2.7.11:**

- **Ajuste de límites en el lateral izquierdo del cuerpo**:
  - Se desplazó la coordenada de inicio horizontal del filtro del cuerpo y del texturizado procedimental a `x = 152` con un ancho de `1584px` (alcanzando el límite derecho en `1736px`).
  - Esto desplaza la cobertura hacia la izquierda para eliminar por completo la holgura lateral izquierda observada en la plantilla de la carta, manteniendo la simetría con respecto a los bordes exteriores de madera de la carta.

**Resumen de cambios v2.7.10:**

- **Restauración de cabecera y corrección de límites del cuerpo**:
  - Se revirtió el filtro de la cabecera (`applyHeaderColorFilter`) a su diseño original con opacidades originales y sin capa de mezcla normal (según preferencia del usuario).
  - Se amplió el ancho horizontal del filtro del cuerpo de la carta (`applyBodyColorFilter` y texturizado procedimental) a `1576px` para que el color se extienda de forma óptima bajo el borde derecho y elimine cualquier holgura o franja sin pintar detectada.

**Resumen de cambios v2.7.9:**

- **Sincronización del filtro de color de la cabecera**:
  - Se actualizó el filtro de la cabecera (`applyHeaderColorFilter`) para utilizar la misma fórmula de mezcla que el cuerpo (opacidades del `color` a `0.55`, `multiply` a `0.20`, y adición de la capa `source-over` al `10%`).
  - Esto garantiza que tanto la cabecera como el cuerpo tengan la misma intensidad de coloración y respondan de forma idéntica a tonalidades neutras/negras/grises.

**Resumen de cambios v2.7.8:**

- **Intensidad de coloración de Fondo cuerpo y soporte de Negro/Gris**:
  - Se incrementaron los valores de opacidad de las capas de fusión en el cuerpo para equipararlos con los de la cabecera (`color` a `0.55` y `multiply` a `0.20`).
  - Se agregó una tercera capa de fusión normal (`source-over` con opacidad `0.10`) que proyecta pigmento directo sobre el pergamino base. Esto permite que colores neutros/acromáticos (como negro, ceniza y gris) tiñan y oscurezcan adecuadamente el fondo sin perder las imperfecciones de la textura original.

**Resumen de cambios v2.7.7:**

- **Ajuste de límites horizontales del color de Fondo cuerpo**:
  - Se ampliaron los límites horizontales de la coloración y el pergamino procedimental del cuerpo (de `x = 168` y ancho `1552` a `x = 160` y ancho `1568`) para que cubran completamente la superficie del papel de izquierda a derecha.
  - Se incrementó el radio de esquina del recorte cóncavo (notched corners) a `52` para ajustarse perfectamente al marco de madera exterior y bordes dorados del pergamino.

**Resumen de cambios v2.7.6:**

- **Máscara de recorte con esquinas cóncavas en Fondo cuerpo**:
  - Se sustituyó el recorte de rectángulo redondeado por un trazado vectorial personalizado que replica de forma milimétrica las esquinas cóncavas decorativas (notched corners, radio `44`) del pergamino interior de la plantilla base.
  - Se ajustaron los límites de coloración (de `y = 752` a `y = 2420`, y de `x = 168` a `x = 1720`) para alinearlos exactamente dentro de las líneas negras del marco, evitando pintar el divisor superior, el marco inferior de madera y las esquinas biseladas.

**Resumen de cambios v2.7.5:**

- **Alineación y recorte de bordes en Fondo cuerpo**:
  - Se extendieron los límites del filtro del cuerpo de la carta (de `y = 740` a `y = 2440`) para rellenar completamente la zona de pergamino eliminando la franja sin teñir bajo la cabecera.
  - Se aplicó una máscara de recorte (`clip()`) al contorno del rectángulo redondeado del pergamino (`drawRoundRectPath`) para que la coloración no se desborde del contorno ni pinte el marco exterior de madera o las esquinas de la carta.

**Resumen de cambios v2.7.4:**

- **Corrección en la aplicación del filtro de color en Fondo cuerpo**:
  - Se corrigió un error que impedía que se tiñera el cuerpo de la carta al editar cartas de tipo General / Armas / Habilidades / etc., debido a que la carga del asset base (`general.png`) omitía la etapa del canvas de dibujo procedimental del papel.
  - Ahora el filtro de color del cuerpo se aplica correctamente superpuesto a la zona de pergamino de la plantilla base cargada.

**Resumen de cambios v2.7.3:**

- **Menú dedicado "Fondo cuerpo" para la Carta**:
  - Se añadió un panel de control independiente "Fondo cuerpo" en el editor lateral (con presets y selector hexadecimal) igual al de "Fondo cabecera".
  - Esto permite personalizar el filtro de color de la textura del cuerpo de la carta de forma independiente del color del acento de la carta.

**Resumen de cambios v2.7.2:**

- **Filtro de color tipo Photoshop para el Cuerpo de la Carta**:
  - Se implementó el mismo sistema de filtro de color dinámico (modos de mezcla `color` y `multiply`) para la textura de papel del cuerpo de la carta, en reemplazo del anterior filtro de color sólido de baja opacidad.
  - Ahora, al seleccionar colores de acento personalizados o preestablecidos (como Verde, Rojo, Azul, etc.), la textura del papel, imperfecciones y partículas del fondo se tiñen de manera orgánica y realista.
  - La selección de la base ("Base", color `#c46f1f`) muestra la textura cálida de papel beige original sin filtros.

**Resumen de cambios v2.7.1:**

- **Botones de Estilo Individuales para Contenedores de Descripción**:
  - Reemplazamos los botones globales de estilo de texto del pie de página por selectores individuales e independientes para cada contenedor de descripción.
  - Ahora cada bloque de descripción dispone de su propio par de botones interactivos ("Narrativo" / "Principal") colocados en su cabecera dentro del editor lateral. Esto permite tener, por ejemplo, una descripción principal y otra de lore/narrativa coexistiendo y configuradas de manera independiente dentro de la misma carta.

**Resumen de cambios v2.7.0:**

- **Ampliación de Límite de Caracteres en Descripción**:
  - Elevamos el límite máximo de caracteres (`descriptionMaxLength`) a un valor generoso y fijo de `4000` (anteriormente limitado dinámicamente a valores bajos como ~500-1000). Esto elimina la restricción del navegador que impedía escribir descripciones largas en la caja de edición lateral.
- **Auto-crecimiento del Último Contenedor de la Carta**:
  - Modificamos el cálculo del alto modular (`getModularContainerHeight`) para que, si el bloque de descripción es el último contenedor renderizable de la carta, este crezca dinámicamente y ocupe el 100% del espacio vertical restante disponible hasta el límite inferior (`contentBottom`), permitiendo visualizar descripciones extensas sin solapamiento con los slots de carga del pie.

**Resumen de cambios v2.6.9:**

- **Rediseño de Slots de Carga en Menú y Rombos Clicables**:
  - Reemplazamos los dropdowns `<select>` del editor lateral por 5 rombos SVG interactivos y del mismo tamaño (38px).
  - Estos rombos ciclan dinámicamente entre Vacío, Hambre (verde), Cuerpo (rojo) y Mente (azul) al hacer click sobre ellos, y muestran abreviaturas claras ("HAM", "CUE", "MEN") en su interior para evitar textos truncados.
- **Justificado del Texto de Descripción Principal**:
  - Implementamos la alineación justificada para el bloque principal de descripciones de la carta. Las líneas intermedias distribuyen su espaciado de forma uniforme, mientras que la última línea de cada párrafo se alinea a la izquierda de forma limpia.
- **Optimización de Espacio y Eliminación de Divisor Redundante**:
  - Eliminamos la línea divisora rústica con rombo que se dibujaba de manera redundante tras el último contenedor activo de la carta.
  - Redujimos el espacio reservada para el pie de página de cargas de `170px` a `110px` (`CHARGE_FOOTER_RESERVED_HEIGHT`), ampliando el espacio vertical disponible para descripciones en la carta.

**Resumen de cambios v2.6.8:**

- **Revertido de Slot 3 y Contenedor de Carga Inline**:
  - Habilitamos nuevamente la edición del tercer slot de carga en el panel lateral (removiendo el divisor estático) para que sea completamente interactivo e igual al resto de slots de carga.
  - Modificamos el flujo de renderizado en `drawCardCanvas` para dibujar el bloque de cargas `charge` de forma inline como un bloque modular estándar en lugar de forzarlo como un pie de página fijo. Esto evita que el bloque de descripción se comprima en exceso y cause guionizados antiestéticos en el texto.
  - Calculamos centros de rombos en `drawInlineChargeContainer` (`[areaCenterX - 186, areaCenterX - 102, areaCenterX, areaCenterX + 102, areaCenterX + 186]`) para que la separación física libre (de borde a borde) entre todos los rombos sea exactamente la misma (~20.5px).

**Resumen de cambios v2.6.7:**

- **Alineación de Estilo de Cargas Modulares y Pintado de Color**:
  - Modificamos `drawModularChargeFooter` para usar el mismo grosor de línea (`lineWidth = 3`) y color (`rgba(181,92,18,0.58)`) de los divisores estándar del cuerpo de la carta (`drawContainerDivider`).
  - Rediseñamos los rombos del pie de cargas para que utilicen `drawSectionDiamond` con rellenos de colores sólidos correspondientes a cada tipo de carga (verde para Hambre, rojo para Cuerpo, azul para Mente y el color de acento de la carta para ranuras vacías), eliminando por completo los iconos y bordes oscuros en el pie de página.
  - Aseguramos que el tercer rombo central actúe de forma puramente decorativa (siempre pintado con el color base `accent`), y deshabilitamos su edición en el panel lateral mostrando un casillero estático con la etiqueta "Divisor".
  - Ajustamos los tamaños de los rombos: el central conserva su escala destacada (`70px`), mientras que los otros cuatro se adaptan a un tamaño de `45px` y se redistribuyen de forma equidistante (`[764, 848, 944, 1040, 1124]`) para equilibrar perfectamente los espacios vacíos intermedios.
  - Implementamos la función `drawBlackIcon` y actualizamos `drawSlotIcon` para pintar las siluetas de los iconos de consumo en negro sólido dentro de los carriles/ranuras de las cabeceras.

**Resumen de cambios v2.6.6:**

- **Iconos de Cabecera Dinámicos a Escala del Título**:
  - Los iconos de tipo de arma y de elemento de la cabecera se escalan de forma dinámica para coincidir exactamente con el tamaño de fuente calculado para el título de la carta (`iconSize = titleSize`).
  - Habilitamos que se rendericen tanto el icono del elemento (`elementIconImg`) como el del tipo de arma (`weaponIconImg`) de forma contigua en la esquina superior derecha si ambos están presentes, organizándose de derecha a izquierda.
  - El algoritmo de ajuste del ancho del título (`fitModularTitleFont`) se ha refinado para contemplar el espacio ocupado por ambos iconos a su escala correspondiente, previniendo cualquier desbordamiento visual.

**Resumen de cambios v2.6.5:**

- **Restauración del Alineamiento de Precisión de Combate**:
  - Implementamos la medición de sub-cadenas mediante `measureText` usando la fuente activa para determinar el desplazamiento X necesario.
  - Esto asegura la alineación horizontal de cada tipo de combate con el rombo divisor central (`x = 944`):
    - *Cuerpo a cuerpo*: Centra la letra **"A"** intermedia en el rombo.
    - *Distancia*: Centra la **primera letra "A"** (izquierda) en el rombo.
    - *Magia*: Alinea el límite de división **entre las letras "A" y "G"** en el rombo.
  - Mantiene el espaciado correcto de `34px` hacia el icono de arma.

**Resumen de cambios v2.6.4:**

- **Refinamiento de la Textura de Polvo y Partículas (Stardust)**:
  - Incorporamos la carga local y asíncrona de `stardust.png` (ubicado en `public/interfaz/stardust.png`) para integrarla como un patrón repetitivo en el canvas sin tildar el origen, permitiendo exportar las cartas como PNG de forma segura.
  - Fusionamos el patrón de stardust con partículas procedimentales optimizadas: motas oscivas/cálidas (`rgba(70, 55, 40)`) y brillantes con opacidades y tamaños calibrados para que la textura sea visible pero extremadamente sutil y elegante.
- **Atenuación Extrema de Puntos de Acento**:
  - Redujimos el tamaño de los 120 puntos de la cuadrícula del color de acento a `1.2px` con una opacidad de tan solo el `4%` (antes `16%`) para que se fundan delicadamente con el fondo rústico sin simular ruido digital.

**Resumen de cambios v2.6.3:**

- **Rediseño del Icono de Mente (Cerebro) Blanco y Detallado**:
  - Implementamos el color **blanco sólido (`#ffffff`)** en todos los lóbulos del cerebro de Mente para asegurar que el icono se vea predominantemente blanco y claro.
  - Evitamos el empastado/oscurecimiento del icono reduciendo el trazo interno de las arrugas a un grosor fino (0.8px en pantalla).
  - Extrajimos y aplicamos el trazo exterior grueso reglamentario (6px en pantalla) de manera exclusiva sobre las siluetas exteriores (sin agujeros internos) de los hemisferios izquierdo y derecho, preservando la nitidez de los surcos internos.
- **Alineación de Precisión en Tipos de Combate**:
  - Ajustamos la alineación de las etiquetas de tipo de combate respecto al rombo central del divisor (`x = 944`):
    - *Cuerpo a cuerpo*: El centro de la letra **"A"** se alinea exactamente en el rombo.
    - *Distancia*: El centro de la **primera letra "A"** (izquierda) se alinea en el rombo.
    - *Magia*: El límite divisorio **entre la "A" y la "G"** se sitúa exactamente en el rombo.
- **Rediseño del Flujo de Carga de Imagen de Portada**:
  - Eliminamos la barra de botones externos de carga y borrado para compactar y limpiar el formulario lateral, renombrando la sección como **"Imagen portada"**.
  - Habilitamos que el propio recuadro de la imagen (tanto con imagen cargada como con el marcador de posición) responda al click para abrir el selector de archivos locales.
  - Añadimos la opción de eliminar la imagen mediante un botón flotante sutil de cruz ("X") en la esquina superior derecha (`h-6 w-6`), de tono gris atenuado (`text-slate-500`) por defecto para mezclarse con el fondo, y que se resalta vívidamente en rojo al pasar el cursor, deteniendo la propagación del click.
- **Textura de Polvo y Partículas de Estrellas (Stardust)**:
  - Reemplazamos la textura plana o de papiro por un algoritmo procedimental de polvo de estrellas y partículas de stardust (con semilla determinista `2026`).
  - Dibuja 1800 micro-partículas de ruido fino, 600 partículas medianas simulando motas y 80 partículas grandes y difuminadas tipo glow sobre el fondo beige de los contenedores, logrando una estética rica en partículas similar al stardust del panel de resumen de clases.

**Resumen de cambios v2.6.2:**

- **Integración y Ajuste del Icono de Mente SVG**: Integramos el nuevo diseño vectorial personalizado para el recurso **Mente** utilizando los caminos vectoriales de `mente.svg` (un cerebro detallado visto desde arriba).
  - **Estilo Sincronizado Homogéneo**: Se adaptó el renderizado de forma uniforme para todos los caminos del SVG (hemisferios y surcos internos), rellenándolos con `iconFill` (color translúcido de fondo) y contorneándolos con `tint` (color de contorno del tema), sin aplicar tintados parciales selectivos.
  - **Resolución de Errores de Sintaxis**: Corregimos los delimitadores de cadenas (errores de comillas y acentos graves) en el canvas del constructor de cartas (`CardBuilder.jsx`).

**Resumen de cambios v2.6.1:**

- **Rediseño de los Iconos Vectoriales de Consumo**: Rediseñamos y actualizamos visualmente todos los iconos vectoriales dibujados en el canvas de la carta en `CardBuilder.jsx` para ofrecer una estética premium y semánticamente alineada a cada recurso:
  - **Mente**: Rediseñado para soportar el renderizado dinámico de caminos vectoriales complejos.
  - **Cuerpo**: Sustituido el monigote de palo por un corazón estilizado con un destello decorativo de luz.
  - **Hambre**: Sustituido el letrero/estómago por un muslo de carne/hueso de alta calidad (drumstick) con marcas de parrilla.
  - **Armadura**: Escudo reducido de 100px a 68px de alto y refinado internamente para un encaje perfecto en la ranura.
  - **Recurso**: Reemplazada la caja 3D abstracta por un saco de monedas con un lazo superior, nudos y una moneda con grabado rúnico.
  - **Variable**: Signo de interrogación ajustado a 64px y removido el círculo interno redundante para una diagramación más limpia.
  - **Tiempo**: Reloj de arena enriquecido con depósitos de arena arriba y abajo y un chorro cayendo por el centro.

**Resumen de cambios v2.6.0:**

- **Constructor de Barajas y Mazos (Deck Builder)**: Diseñamos e implementamos un sistema premium e interactivo para la gestión y creación de múltiples barajas de cartas tácticas (`DeckBuilderView.jsx`).
  - **Acceso para Jugadores**: En la lista de clases en modo jugador (`ClassList.jsx`), la pestaña "Constelación/progresión" se transforma por completo en un constructor de barajas adaptado a la estética de la ficha, manteniendo intacta la progresión de niveles clásica en la interfaz del Master.
  - **Acceso para el Master**: Añadimos un acceso directo independiente ("Colección de Barajas") en el menú principal del Master (`MasterMenu.jsx` y enrutado en `App.js`) para acceder a los mazos globales de la campaña sin interferir con las fichas de los jugadores.
  - **Efecto 3D Tilt Hover y Glare**: Cada carta implementa un envoltorio 3D de inclinación interactiva y destellos de reflejos (glare) en tiempo real al deslizar el ratón, imitando la sensación física de un juego de cartas premium.
  - **Intercambio por Arrastre (Drag & Drop)**: Las cartas permanecen ancladas a una cuadrícula estable y el arrastre usa una copia flotante fija, evitando desbordes laterales o cartas fuera de la interfaz. Al soltar una carta sobre otra se intercambian sus posiciones de forma inmediata, sin movimiento residual posterior al drop.
  - **Orden Manual de Barajas**: Las barajas normales también pueden arrastrarse unas sobre otras para intercambiar posición y guardar un `sortOrder` propio, disponible tanto para Master como para jugadores.
  - **Color Personalizable de Barajas**: Master y jugadores pueden cambiar el color visual de sus barajas desde una paleta plana de esferas integrada en el catálogo, con tonos aplicados directamente a la carpeta y persistidos en Firestore. Al entrar en una baraja, el color seleccionado se refleja de forma contenida en la línea de cabecera y el propietario. Las colecciones base respetan sus reglas de permisos: el Master y los usuarios con edición también pueden ajustar su color.
  - **Controles Flotantes de Carta Refinados**: El botón de eliminación pasa a una papelera integrada con la estética oscura/dorada de las cartas, y el cambio de tipo/rol queda como control iconográfico compacto con microindicador de rotación.
  - **Glossy Glare más Realista**: El reflejo hover de las cartas mantiene el brillo circular bajo el ratón, pero con una caída radial más suave, elegante y sutil para parecer una luz blanca real sobre una superficie brillante, sin barras ni ondas marcadas.
  - **Colecciones Base del Master**: El Master puede crear barajas especiales con distintivo de base de datos para actuar como bibliotecas universales de cartas. Cada colección permite asignar permisos por jugador (`Oculto`, `Ver`, `Editar`) y publicar u ocultar cartas concretas sin eliminar el resto de la colección. Las colecciones base editables incluyen subida directa de cartas desde imagen, y esas cartas aparecen como plantillas mostrando el nombre de su colección de origen.
  - **Orden Visual de Colecciones Base**: Las colecciones universales se muestran separadas debajo de las barajas normales mediante una línea de sección. Por defecto se ordenan alfabéticamente, pero el Master puede arrastrarlas unas sobre otras para intercambiar su posición y guardar un orden manual persistente.
  - **Confirmación de Borrado en Cartas Base**: Al eliminar una carta de una colección base, tanto el Master como los jugadores con permiso de edición reciben un aviso personalizado adaptado a la estética de cartas y optimizado para móvil, evitando borrados accidentales de la base de datos compartida.
  - **Buscador de Biblioteca y Clasificación**: Un buscador lateral recopila exclusivamente las cartas de colecciones base del Master para las que el usuario tenga permisos, permitiendo agregarlas con un solo toque. Cada carta cuenta con un selector de categoría estético tipo badge pill (Acción, Atributo, Trampa, Arma, Armadura, Minion, Habilidad, Estado) y contadores dinámicos que resumen el tipo de baraja creada; al pulsar un contador se filtra la baraja activa por ese tipo.
  - **Cabeceras y Títulos Premium**: Rediseño visual de las cabeceras del constructor de barajas en `DeckBuilderView.jsx` utilizando tipografía clásica `Cinzel`, degradados de color dorados (`from-[#f0e6d2] to-[#c8aa6e]`), sombras de texto rúnicas y subtítulos descriptivos ampliados con espaciado ancho (tracking) para maximizar la inmersión y coherencia con el diseño general del juego.

**Resumen de cambios v2.5.3:**

- **Remoción de Consumo y Escalado de Atributos**: Implementamos la desactivación automática y total del riel de consumo y de sus ranuras (círculos) en las cartas de Acción cuando se selecciona un atributo (`Cuerpo`, `Hambre` o `Mente`) en `CardBuilder.jsx`. Esto elimina la opción anterior de "Quitar Letrero de Consumo" y oculta dinámicamente toda la configuración de consumo del panel lateral para una interfaz de usuario completamente limpia. Asimismo, reestructuramos el motor de dibujo en el canvas para que las imágenes de atributos se rendericen maximizadas y centradas dentro de la ventana de ilustración de la carta (`rx = 125, ry = 410, rw = 1630, rh = 2100`), aplicando coordenadas de recorte exactas para omitir sus márgenes transparentes originales (`290px` - `300px`) y un algoritmo de escalado proporcional (cover/fill) con máscara de bordes redondeados, garantizando un acabado estético de alta definición y 100% libre de distorsiones o achatamientos.

**Resumen de cambios v2.5.2:**

- **Atributos de Acción e Icono Central Personalizado**: Implementamos la capacidad de renderizar una imagen de atributo (`Mente`, `Cuerpo` o `Hambre`) en el centro de la carta de Acción en [CardBuilder.jsx](src/components/CardBuilder.jsx). Integramos una barra de selección en el panel lateral para alternar entre el modo `Dado` y los tres atributos. Al seleccionar un atributo, el sistema carga su imagen correspondiente (`Mente.webp`, `Cuerpo.webp` o `Hambre.webp`) y la plasma en el centro. Habilitamos además una opción interactiva ("Quitar Letrero de Consumo") para ocultar por completo la placa base metálica del riel de consumo.

**Resumen de cambios v2.5.1:**

- **Modos de Recursos Personalizados para Cartas de Trampa**: Este comportamiento pertenece al diseño anterior del constructor de cartas. En el diseño modular actual, los recursos se añaden y ordenan mediante contenedores dedicados, sin el bloque lateral de modos `Carga + consumo`, `Solo carga`, `Solo consumo` o `Sin recursos`.

**Resumen de cambios v2.5.0:**

- **Centrado Adaptativo de Rasgos Solitarios**: Implementamos un algoritmo inteligente de detección de rasgos en [CardBuilder.jsx](src/components/CardBuilder.jsx) que evalúa fila por fila (pares de rasgos). Si en una fila del formulario lateral el usuario escribe texto para un rasgo (izquierdo o derecho) y deja el rasgo complementario vacío o con el valor por defecto (`-`), el sistema oculta automáticamente la columna vacía del canvas y redibuja el rasgo con contenido centrado horizontalmente en el medio de la carta (con un ancho expandido de `740` px, idéntico al de las cartas que cuentan con un único rasgo como las trampas). Si ambos rasgos tienen texto o ambos están en blanco, se dibuja su maquetación normal en doble columna de forma simétrica.

**Resumen de cambios v2.4.99:**

- **Botonera de Selección de Ranuras de Tiempo**: Rediseñamos por completo el selector de ranuras de tiempo de las cartas de Acción en la barra lateral de [CardBuilder.jsx](src/components/CardBuilder.jsx) para unificarlo estéticamente con el selector de "Filas / Pares visibles" de los rasgos. Reemplazamos la caja de selección desplegable (`select`) por un grupo de botones horizontales (`5`, `6` y `7`) de dimensiones idénticas (`h-7 w-10` y esquinas cuadradas). Al pulsar sobre cualquiera de las cifras, el estado se actualiza dinámicamente y el botón seleccionado adquiere un resalte dorado atómico (`border-[#c8aa6e] bg-[#c8aa6e]/15 text-[#f0e6d2]`), resultando en una interfaz sumamente interactiva, de rápido acceso y mucho más limpia.

**Resumen de cambios v2.4.98:**

- **Compactación del Selector de Ranuras de Tiempo**: Refinamos la interfaz inicial de selección en Acción simplificando la nomenclatura y reduciendo el relleno (comportamiento modificado en v2.4.99 por una botonera de números interactiva).

**Resumen de cambios v2.4.97:**

- **Ranuras de Tiempo Dinámicas para Cartas de Acción**: Añadimos soporte para habilitar hasta 7 ranuras de tiempo (consumo) en las cartas de Acción en [CardBuilder.jsx](src/components/CardBuilder.jsx). En la barra lateral se integra un nuevo selector dinámico que permite elegir entre 5 (predeterminado), 6 o 7 ranuras. Al aumentar el número de slots, el riel de consumo centrado (`drawActionConsumptionRail`) calcula dinámicamente el ancho físico total requerido por los círculos (`slotsWidth`) y escala horizontalmente su base (`railWidth`), garantizando una diagramación perfectamente equilibrada y simétrica en el canvas sin importar el número de ranuras habilitadas. Al cambiar a cualquier otro tipo de carta (Armas, Armaduras, Habilidades, etc.), el sistema restablece de forma segura el arreglo a 5 slots para evitar regresiones de formato.

**Resumen de cambios v2.4.96:**

- **Alineación Centrada para Texto Narrativo (Lore)**: Añadimos soporte de alineación horizontal centrada en [CardBuilder.jsx](src/components/CardBuilder.jsx) para los bloques de texto narrativo (`isLore`). El motor de dibujo calcula dinámicamente el ancho natural del texto formateado en cada línea y ajusta el cursor de inicio para centrar simétricamente las oraciones dentro de los márgenes de la carta. Esto proporciona un acabado visual sumamente elegante y clásico para las citas de flavor o texto de trasfondo.

**Resumen de cambios v2.4.95:**

- **Centrado Vertical Automático para Textos Cortos**: Añadimos soporte de alineación vertical equilibrada en [CardBuilder.jsx](src/components/CardBuilder.jsx) para los cuadros de descripción de las cartas. Cuando el contenido redactado es corto y no ocupa toda la altura física disponible del panel (por ejemplo, en descripciones simples de 1 a 4 líneas), el motor calcula dinámicamente la altura total requerida por todos los elementos (líneas de texto, separadores y espacios de interlineado) y aplica de forma matemática un desfase de inicio vertical para posicionar todo el bloque de contenido exactamente en el centro geométrico del panel. Esto mantiene la total consistencia del tamaño de letra base de la baraja y erradica por completo la sensación visual de vacío inferior o asimetría.

**Resumen de cambios v2.4.94:**

- **Justificación Uniforme y Constante para Texto no Guionizado**: Refinamos y unificamos el motor de justificación tipográfica en [CardBuilder.jsx](src/components/CardBuilder.jsx). Eliminamos el umbral restrictivo de líneas laxas (`maxAllowedShare`) y el comportamiento estanco post-icono (`isAfterIcon`) que forzaban la caída a alineación izquierda. Ahora, todos los espacios de la línea (incluidos los que siguen a los iconos de palabra clave) absorben la justificación de manera homogénea y equilibrada, distribuyendo el ancho sobrante de forma atómica y garantizando un párrafo totalmente justificado. La conmutación a alineación izquierda se reserva exclusivamente para casos de imposibilidad física extrema (líneas con menos de 2 espacios).

**Resumen de cambios v2.4.93:**

- **Umbral de Líneas Laxas (Loose Lines) en Justificación**: Implementamos un control de calidad tipográfica inicial para conmutar a alineación izquierda cuando el estiramiento superaba 1.5 veces el ancho por defecto (comportamiento modificado en v2.4.94 para garantizar justificación uniforme).

**Resumen de cambios v2.4.92:**

- **Espacio Estanco y Natural tras Iconos en Justificado**: Corregido el ensanchamiento tipográfico excesivo de la justificación justo después de un icono de palabra clave. Modificamos el tokenizador `getStyledWordsOfLine` para marcar los espacios en blanco que siguen inmediatamente a un token de palabra clave (`isAfterIcon`). En el renderizado justificado, estos espacios se mantienen estancos a su ancho natural (`measureStyledWordWidth`), mientras que los espacios estándares entre palabras absorben y distribuyen el resto del ancho excedente de forma atómica. Si se desactivan los iconos (p. ej. en bloques de Lore), todos los espacios se justifican de manera uniforme.

**Resumen de cambios v2.4.91:**

- **Escalado Proporcional Dinámico del Límite de Caracteres**: Implementado el aumento proporcional automático del límite de caracteres (`maxLength`) en el cuadro de texto de descripción en base al espacio físico real ocupado por el panel de texto en el canvas. Al desactivar rasgos o quitar pares de slots (ranuras de cargas/consumos), el panel del canvas se expande verticalmente (hasta un máximo de `1772` píxeles de alto en cartas sin rasgos como Armaduras y Trampas), lo que incrementa lineal y proporcionalmente el límite de escritura permitida (escalando dinámicamente desde `520` hasta un máximo de `1245` caracteres).

**Resumen de cambios v2.4.90:**

- **Optimización de Espaciado en Iconos Inline**: Corregido el problema de espaciado excesivo (huecos grandes) que se generaba alrededor de los iconos de palabras clave integrados en el texto. Sustituimos el margen fijo basado en caracteres de espacio (`spaceCharWidth`) por un margen proporcional exacto de 15% del tamaño de fuente (`fontSize * 0.15`) en ambos lados de la imagen. Esto previene la duplicación de espacios en blanco y mantiene los iconos de elementos, dados y consumos perfectamente integrados y visualmente equilibrados con el texto adyacente.

**Resumen de cambios v2.4.89:**

- **Precisión Tipográfica en Justificación de Texto**: Solventado cualquier posible desfase (offset) de alineación sub-píxel o pixel-level en el canvas de previsualización de cartas bajo texto justificado. Se asociaron y preservaron los estilos originales de segmento (negrita, cursiva, color) en los tokens de espacio (`getStyledWordsOfLine`) y se rediseñó el motor de justificación para medir y calcular dinámicamente el ancho de espacio natural de cada estilo mediante `measureStyledWordWidth`, asegurando una coincidencia matemática exacta de 100% con los límites físicos (`maxWidth`) de la carta independientemente de su formato.

**Resumen de cambios v2.4.88:**

- **Previsualización de Cartas con Botón Central (PC/Escritorio)**: Implementación del acceso rápido mediante el clic del botón central/rueda del ratón (`e.button === 1`) sobre cartas en el tablero (`isBoardMode && isCardItem`), abriendo la previsualización ampliada idéntica a la pulsación larga de móvil. Se bloquea el autoscroll del navegador.
- **Volteo de Cartas mediante Clic Derecho y Persistencia Inmediata**: Integración del evento `onContextMenu` para permitir voltear cartas rápidamente con clic derecho en PC. Se unificaron y configuraron todas las vías de volteo de cartas (HUD rápido, botón del inspector y clic derecho) para persistir inmediatamente en Firestore de forma atómica y en tiempo real.
- **Sincronización Multiusuario Segura y Conflict-Free en VTT**: Solucionado el problema crítico de sincronización de Firebase donde múltiples jugadores editando o arrastrando fichas a la vez sobrescribían los cambios de otros. Se implementaron bloqueos transaccionales con reconciliación de cambios de servidor en vivo, prevención generalizada de rebotes (snapbacks) de cualquier campo persistente (`recentLocalWritesRef` con soporte para posición, rotación, volteo y otros parámetros) durante modificaciones rápidas y consecutivas, y resguardo local de borradores de edición de inspector para Master y jugadores.

**Resumen de cambios v2.4.87:**

- **Sincronización Absoluta de Pilas en Previsualización de Contenedores**: Corrección del comportamiento al expulsar cartas apiladas desde el menú inferior de previsualización de un tablero. Al sacar una carta hija, se desvincula de forma limpia de su pila y se recalcula el contador del montón restante. Al sacar la carta superior (padre), se mueve todo el montón (padre e hijos) de forma sincronizada a la derecha, impidiendo conteos erróneos u hojas de cartas que queden huérfanas o "invisibles" dentro del tablero.
- **Previsualización de Cartas para Todos los Contenedores**: Habilitada la barra inferior de previsualización con imágenes en miniatura para todos los tableros contenedores (`isCardContainer`) que tengan cartas dentro al seleccionarlos o pasar el ratón, permitiendo expulsar cartas de forma individual a la derecha del tablero con un solo clic.
- **Preservación de Posición al Eliminar Tableros**: Modificado el borrado de tableros contenedores en `deleteItem` para que las cartas de su interior conserven exactamente su posición y rotación originales en el tablero de juego en lugar de agruparse y moverse automáticamente.
- **Preservación de Pilas de Cartas en Contenedores**: Corrección del comportamiento al mover una pila de cartas a un contenedor del tablero, manteniendo intacta la relación de jerarquía (pilas) e impidiendo que las cartas inferiores salgan desplazadas individualmente, garantizando que el contador general del contenedor compute correctamente el total de la pila.
- **Sincronización de Pilas en Desacoples**: Se ajustó el desacople de contenedores y los flujos de desapilado rápido (`unstackTopCard`, `unstackAllCards`, `unstackSpecificCard`) para sincronizar de manera consistente el contenedor de destino de las cartas resultantes.
- **Apilamiento 3D Dinámico de Fichas**: Se implementó una lógica de orden de arrastre virtual que permite que la ficha que se está arrastrando se eleve dinámicamente en 3D (`translateY`) al pasar sobre un montón de fichas estáticas, simulando una torre física en tiempo real. Al soltarse, la ficha se sitúa permanentemente encima del montón y conserva su z-index (`zIndex: 999` en arrastre) y posición exacta de coordenadas de destino.

**Resumen de cambios v2.4.86:**

- **Unificación de Caja de Descripción**: Eliminados los cuadros de texto divididos ("Texto principal" y "Texto narrativo") para todas las cartas (armas, habilidades y trampas), unificándolos en un único cuadro de texto de descripción ("Descripción") que abarca todo el espacio disponible. Se conservan los botones de estilo inferior ("Narrativo" y "Principal") para permitir seleccionar el formato de tipografía del bloque único.

**Resumen de cambios v2.4.85:**

- **Unificación de Altura en Selectores**: Ajustados los selectores del formulario (tipo de arma, dado de daño, y selector de elemento) para establecer una altura unificada de `38` píxeles (`h-[38px]`). Esto alinea de forma exacta sus dimensiones con los botones y el input del selector de cantidad de dados, ofreciendo un acabado visual perfectamente equilibrado y libre de asimetrías.

**Resumen de cambios v2.4.84:**

- **Descripción Dividida Dinámica para Armas sin Rasgos**: Habilitado el modo de descripción dividida (Texto Principal y Texto Narrativo) automáticamente en cartas de Arma (`weapon`) cuando no se muestran rasgos (`showTraits` desactivado). Ambos cuadros se dibujan de forma simétrica con alturas idénticas de `705` píxeles, maximizando el espacio de la carta de forma equilibrada.

**Resumen de cambios v2.4.83:**

- **Distribución Equitativa de Cuadros de Texto**: Rediseñado el espacio de la descripción dividida en cartas de trampa y habilidad. Se ajustaron las coordenadas y alturas para que tanto el cuadro de texto **Principal** como el cuadro **Narrativo** tengan exactamente la misma altura física (de `705` píxeles cada uno con rasgos activos, y de `858`/`859` píxeles sin rasgos activos), garantizando una presentación perfectamente equilibrada en el canvas.

**Resumen de cambios v2.4.82:**

- **Diseño Centrado y Simplificado para el Selector de Estilo**: Eliminada la etiqueta del selector de estilo y centrados los botones "Narrativo" y "Principal" de forma horizontal debajo del cuadro de texto de descripción. Esto asegura una presentación limpia y minimalista alineada con la caja de texto, funcionando perfectamente en PC y móviles.

**Resumen de cambios v2.4.81:**

- **Refinamiento Estético del Selector de Estilo**: Reubicado el selector de estilo de descripción debajo del área de texto (`textarea`) y rediseñado utilizando un grupo de botones estilizados de alternancia en color dorado y gris oscuro. Esto restaura el encabezado clásico original con "Descripción" y "Guionizar" en sus posiciones iniciales, evitando desbordamientos de columna en PC y móvil, integrándose armoniosamente en la maquetación.

**Resumen de cambios v2.4.80:**

- **Estilo de Texto Personalizable para Cartas de una Única Descripción**: Añadida una propiedad y selector visual en el editor (`CardBuilder.jsx`) para cartas que solo tienen un bloque de descripción (como Armas, Armaduras y Estados). Permite seleccionar dinámicamente el estilo entre **Narrativo** (cursiva, por defecto) y **Principal** (normal), adaptando el renderizado en el canvas a la preferencia del diseñador.

**Resumen de cambios v2.4.79:**

- **Expansión Dinámica del Cuadro de Texto de Habilidad y Trampa**: En `CardBuilder.jsx`, cuando no se muestran rasgos (`showTraits` desactivado), el cuadro de texto principal (`primary`) se expande dinámicamente hacia arriba para cubrir el espacio vacío debajo del título. Se inicia en `y = 508` y aumenta su altura a `787` (en lugar de `y = 815` y altura `480`), permitiendo aprovechar al máximo el espacio de la carta cuando no hay letreros ni rasgos definidos.

**Resumen de cambios v2.4.78:**

- **Restauración de Alineación Superior para Textos**: Eliminado el centrado vertical en los bloques de descripción de la carta en `CardBuilder.jsx`. El texto vuelve a su comportamiento estándar e inicial de alinearse directamente desde la parte superior del cuadro de texto (`y = dynamicLayout.y`), tanto para descripciones cortas como largas, garantizando una disposición clásica y uniforme.

**Resumen de cambios v2.4.77:**

- **Corrección de Relación de Aspecto en Previsualización**: Reubicada la clase restrictiva de altura máxima `lg:max-h-[calc(100vh-220px)]` desde la etiqueta `<canvas>` de la carta directamente hacia su contenedor `div` con relación de aspecto (`aspectRatio: '1888/2624'`). Esto soluciona por completo la distorsión o achatamiento vertical de la previsualización en pantallas de menor altura o portátiles, garantizando que el canvas y el contenedor escalen de forma proporcional y mantengan las dimensiones originales y correctas de la carta sin deformarse.

**Resumen de cambios v2.4.76:**

- **Previsualización Optimizada y sin Scroll en Móvil**:
  - Reemplazado `overflow-x-hidden` por `overflow-hidden` en el contenedor `<main>` en móvil/tablet para ocultar la barra de scroll vertical interna no deseada, manteniendo `lg:overflow-visible` en PC para el preview flotante.
  - Reducido el padding horizontal base de la previsualización de `p-4` a `p-3` en móvil para ganar mayor espacio horizontal útil.
  - Aumentado el ancho máximo de la previsualización de la carta de `335px` a `380px` en móvil y de `440px` a `460px` en tabletas (`sm:`). Esto permite que el canvas de la carta aproveche de forma óptima el área del contenedor y se visualice significativamente más grande.

**Resumen de cambios v2.4.75:**

- **Desbloqueo de Scroll Táctico en PC (Ajuste Estético)**: Sustituidas las clases restrictivas del contenedor principal `<main>` en `CardBuilder.jsx` de `lg:static lg:overflow-hidden` a `lg:relative lg:overflow-visible` en escritorio. Esto corrige la limitación técnica del navegador que bloqueaba la posición sticky del canvas, permitiendo que la carta flote suavemente a lo largo del viewport con un elegante margen de 48px (`lg:top-12`) mientras el fondo oscuro y el encuadre de la tarjeta conservan su tamaño completo.

**Resumen de cambios v2.4.74:**

- **Previsualización de Carta Flotante en PC**: Modificado el contenedor interno de la previsualización en `CardBuilder.jsx` para añadir posicionamiento sticky y alineación de inicio en resoluciones de escritorio (`lg:sticky lg:top-8 lg:self-start lg:h-fit`). Esto permite que la carta se desplace suavemente con el scroll del usuario en PC mientras el fondo oscuro general (`bg-[#05070d]/30`) y el encuadre exterior de la sección `<main>` conservan su estructura, tamaño y centrado originales sin verse modificados.

**Resumen de cambios v2.4.73:**

- **Corrección Estética en Regla de Alcance (CardBuilder)**: Reordenado el flujo de dibujo del canvas en `CardBuilder.jsx` para garantizar que las marcas verticales normales (blancas) se integren perfectamente y sin costuras con la línea horizontal central (eliminando cualquier trazo de contorno negro que corte la línea blanca principal). Solo la marca seleccionada (roja) conserva su contorno negro completo y continuo por encima de todo.
- **Ticks Consistentes y Robustos**: Redimensionado el alto de todos los ticks para que tengan la misma altura majestuosa que el tick seleccionado (`y - 36` a `y + 36`), y aumentado su grosor (outline negro de 48px, línea interna blanca de 22px) para que se sientan equilibrados y con peso visual en la composición.
- **Cero Protrusiones en Extremos**: Desplazados los puntos de inicio y fin de la barra horizontal central 15px hacia el interior de forma que sus extremos redondeados queden totalmente contenidos dentro del área de los ticks exteriores, eliminando cualquier imperfección de contornos salientes a los lados.
- **Separación de Texto de Rango**: Incrementada la distancia vertical de la etiqueta del rango ("TOQUE", "CERCANO", etc.) a `labelY = y + 120` (y a 635px en la llamada) para proporcionar un espacio limpio y despejado bajo los nuevos ticks grandes.

**Resumen de cambios v2.4.72:**

- **Reordenación de Habilidades por Arrastrar y Soltar (Bestiario)**: Implementada la funcionalidad completa de Drag & Drop para las habilidades de un enemigo en la vista de detalle.
- **Soporte Híbrido Completo (Ratón y Táctil)**:
  - **Ratón**: Soporte para la API HTML5 Drag and Drop nativa. Permite hacer clic en cualquier parte de la tarjeta de habilidad (excepto campos editables y botones) y arrastrarla para cambiar su posición con una elegante previsualización semitransparente (`opacity-30`) y borde discontinuo carmesí.
  - **Táctil (Dedo/Móvil)**: Tirador de arrastre táctil integrado mediante un icono de agarre (`GripVertical`) junto al punto decorativo de cada habilidad. Utiliza la regla de diseño `touch-none` para desactivar el scroll del navegador solo en el tirador, permitiendo un arrastre táctil preciso y natural sin desplazamientos de pantalla accidentales.
- **Optimización de Firestore**: Para evitar escrituras masivas e innecesarias en la base de datos, el reordenamiento visual se realiza de forma instantánea en memoria local y la sincronización con Firebase (Firestore `setDoc`) se pospone de forma óptima hasta el momento exacto en que se suelta la habilidad (`onDragEnd` / `onTouchEnd`).

**Resumen de cambios v2.4.71:**

- **Integración de Animaciones de Combate VTT**: Nuevo sistema de efectos visuales flotantes sincronizados en tiempo real que muestran el resultado de cada ataque.
- **Feedback Visual Avanzado**: Los números de daño aparecen sobre los tokens con colores específicos según el recurso perdido (Vida en rojo, Armadura en gris, Postura en azul).
- **Daño multibloque escalonado**: Cuando un mismo impacto rompe varios bloques, cada pérdida se muestra con la animación clásica pero con un retraso breve entre una y otra para que Postura, Armadura y Vida no se tapen.
- **Colores de daño sincronizados con las barras**: Los textos flotantes usan la misma paleta que los recursos del juego, incluyendo Postura en verde, Vida en rojo, Armadura en gris, Ingenio en azul y Voluntad/Cordura en morado.
- **Cola de reacciones más clara**: Cuando un token encadena varios ataques, el modal prioriza el siguiente ataque aún sin decidir y marca los anteriores como ya gestionados en el tracker superior, evitando que el progreso visual se quede atrás.
- **Orden estable en ataques encadenados**: La cola de `combat_events` conserva el orden original del golpe usando marcas de tiempo del cliente como respaldo, evitando que Firestore reordene los ataques y el tracker vuelva erróneamente a `1 de 2`.
- **Indicadores de Reacción**: Mensajes dinámicos de «¡Bloqueo Perfecto!», «¡Contraataque!» y «¡Evasión!» que aparecen tras resolver la reacción del defensor.
- **Tinte de Daño Pulsante**: Los tokens que pierden bloques de vida o postura muestran un pulso rojo majestuoso y un efecto de impacto escalable en el canvas.
- **Sincronización Transversal**: Las animaciones se disparan para todos los jugadores conectados en el momento en que el defensor pulsa «Continuar» en su modal de reacción.
- **Transiciones Majestic**: Animaciones lentas y fluidas (4.0s de duración) diseñadas para garantizar la visibilidad total de lo sucedido durante el intercambio.
- **Fix: Previsión de movimiento en combate (Canvas Jugador)**: Corregido un bug donde al arrastrar el token de vuelta a su posición original tras una previsión, el fantasma gris (ghost) saltaba a la posición de previsión anterior en lugar de permanecer en el inicio real del turno.

**Resumen de cambios v2.4.70:**

- Se retiró el panel de «Encuentro activo» y toda su persistencia local para simplificar el flujo del máster.
- Animaciones de sincronización en la tienda táctica: los lotes sugeridos ahora resaltan con un pulso más suave al añadir o comprar objetos, el máster recibe un aviso con los detalles de la compra en tiempo real y los objetos adquiridos quedan marcados como vendidos para poder reemplazarlos rápidamente.
- Vista de ficha con pestaña **General** como layout predeterminado y nueva vista **Equipamiento** centrada en armas, armaduras y poderes.
- Distribución responsive optimizada que aprovecha los espacios laterales para mostrar estadísticas y equipo sin alargar la ficha.
- Campos de rasgos con autocompletado inteligente basado en el glosario al crear o editar armas, armaduras y habilidades.
- Conversión automática de valores numéricos a sus iconos correspondientes en consumo, tecnología, cargas y valor al guardar equipamiento o poderes, manteniendo el número junto al icono en tecnología y valor.
- Animaciones de ganancia y gasto de oro en la tienda táctica con conteo progresivo del saldo del jugador e indicadores flotantes.
- Las armas sin rareza personalizada adoptan ahora un tono gris común y un fondo coherente en la vista previa para diferenciarse de las legendarias.

**Resumen de cambios v2.4.68:**

- Panel de filtros de enemigos con diseño encapsulado, bordes suaves y resultados destacados, mejorando la estética en escritorio y móvil.
- Controles de búsqueda, orden y filtros más accesibles y responsivos, con indicadores compactos y botón de retratos en formato pill.
- Sistema de rarezas personalizadas para armas, armaduras y poderes, con paletas de color aplicadas automáticamente en fichas y catálogos.

**Resumen de cambios v2.4.68:**

- Optimización de assets locales: imágenes de armas, armaduras, objetos, dados, estados y marcas convertidas a WebP para reducir drásticamente el peso del proyecto sin pérdida visual perceptible.

**Resumen de cambios v2.4.67:**

- Recuperado el degradado dorado y violeta clásico de las cartas de enemigos cuando no se selecciona un color personalizado, manteniendo el nuevo sistema de tematización sin perder el estilo original.

**Resumen de cambios v2.4.66:**

- Edición libre de etiquetas en las cartas de enemigos con chips reordenables, atajos de teclado y opción de restablecer las etiquetas clásicas «Criatura — Enemigo».
- Selector de color base que genera automáticamente degradados, bordes y botones coordinados para cada carta de enemigo, manteniendo el estilo mágico incluso con paletas personalizadas.

**Resumen de cambios v2.4.65:**

- Cartas de enemigos más contenidas en escritorio gracias a un ancho máximo reducido en cada breakpoint.
- Ajuste del layout para que cada carta respete su ancho máximo dentro de la cuadrícula de cuatro columnas.

**Resumen de cambios v2.4.64:**

- Rejilla de enemigos en escritorio nuevamente con cuatro columnas para recuperar la disposición solicitada inicialmente.
- Cartas de enemigos con un ancho máximo duplicado en escritorio, aprovechando mejor cada columna sin perder la cuadrícula.

**Resumen de cambios v2.4.63:**

- Cartas de enemigos que ocupan dos columnas completas en escritorio para acercarse al ancho deseado y dar más protagonismo al retrato.
- Botones de acciones reorganizados para situar «Eliminar» en el centro y mantener una jerarquía visual equilibrada junto a «Editar» y «Ver ficha».

**Resumen de cambios v2.4.62:**

- Cartas de enemigos un 50 % más anchas en escritorio para aprovechar mejor la cuadrícula de cuatro columnas y resaltar el retrato.
- Eliminados los contadores de Ataque y Defensa para evitar lecturas confusas y mantener la atención en los atributos clave de la carta.

**Resumen de cambios v2.4.61:**

- Editor visual de retratos para enemigos con recorte y zoom antes y después de guardar la carta.
- Editor de retratos de enemigos integrado en la propia carta de creación: permite arrastrar y ampliar la imagen sin ventana emergente, siguiendo el flujo de las fichas de personaje/clase.
- Controles de estadísticas del creador de enemigos rediseñados con steppers oscuros y táctiles, sin los botones numéricos nativos blancos del navegador.
- Cabecera del creador de enemigos ajustada para móvil: el botón «Guardar enemigo» pasa a una fila segura y se elimina el desbordamiento horizontal.
- Buscador de rasgos reutilizables en la línea de habilidades de la ficha de enemigo para añadir títulos y descripciones ya usados en otros enemigos sin copiarlos manualmente.
- Gestor de combate del bestiario rediseñado con panel de encuentro, filas de enemigo más anchas, recursos segmentados manipulables y franja de efectos activos integrada para mejorar lectura y uso en escritorio y móvil.
- Cartas de enemigos más compactas en escritorio con cuatro columnas y líneas divisorias punteadas entre ellas.
- Indicadores de Ataque y Defensa con etiquetas claras y textos de ayuda para explicar los valores mostrados.
- Botones de acciones de enemigo rediseñados con iconos y degradados acordes al estilo coleccionable.

**Resumen de cambios v2.4.60:**

- Rejilla de enemigos en escritorio con cuatro columnas y mayor separación para evitar cartas gigantes.
- Cartas de enemigos con marco y ornamentos inspirados en Magic: The Gathering, incluyendo indicador de nivel y sección de poder/defensa.
- Nuevo tratamiento visual para la variante "magic" con brillos, degradados y bordes dorados reactivos al hover.

**Resumen de cambios v2.1.1:**

- Rediseño visual de la vista de enemigos como cartas tipo Magic, con layout responsive y efectos visuales exclusivos.
- Las tarjetas de armas y armaduras equipadas mantienen su diseño clásico, separando estilos de cartas de enemigos y equipamiento.
- Animaciones suaves y modernas en atributos, estadísticas y reordenamiento de listas.
- Mejoras de usabilidad y visuales en la ficha de enemigos, imágenes y minijuegos.
- Corrección de bugs visuales y de interacción en tarjetas y componentes.

**Resumen de cambios v2.1.2:**

- Sistema de Píldoras de Equipamiento integrado en el Sistema de Velocidad para uso directo de armas y poderes
- Mejoras en permisos de eliminación: jugadores pueden eliminar sus propios participantes
- Botón de papelera con color rojo consistente en todo el sistema
- Consumo de velocidad inteligente basado en emojis 🟡 del equipamiento
- Interfaz más limpia y organizada para mejor experiencia de usuario

**Resumen de cambios v2.1.3:**

- Corrección de errores críticos de compilación: imports de iconos faltantes (GiFist, FaFire, FaBolt, FaSnowflake, FaRadiationAlt)
- Limpieza completa de código: eliminación de todos los console.log y console.error innecesarios
- Corrección de expresiones regulares: eliminación de escapes innecesarios en patrones de búsqueda
- Eliminación de imports no usados: useState en Input.jsx
- Proyecto ahora compila sin errores ni warnings de ESLint
- Optimización de rendimiento y mantenibilidad del código

**Resumen de cambios v2.1.4:**

- Prevención de error al mostrar el icono de daño cuando no se define el tipo

**Resumen de cambios v2.1.5:**

- Corrección al eliminar equipamiento de enemigos

**Resumen de cambios v2.1.6:**

- Corrección de equipamiento sin datos al agregar nuevas armas, armaduras o poderes en enemigos

**Resumen de cambios v2.1.7:**

- Cierre automático de la previsualización al editar fichas de enemigo

**Resumen de cambios v2.1.8:**

- Las ventanas de edición y vista de enemigos se cierran al pulsar fuera del modal

**Resumen de cambios v2.1.9:**

- Animación de dados mejorada con deslizamiento en la dirección del control.
- Nuevos botones **Guardar datos** y **RESET** para respaldar y restaurar la ficha.
- Nuevo botón dorado **BUFF** para aplicar bonificaciones a las estadísticas.
- Corrección de carga de mapas; se muestra un mensaje de error si la imagen falla.
- Dependencias de ESLint eliminadas para evitar peticiones innecesarias.

**Resumen de cambios v2.1.10:**

- Los cuadros de texto creados en el mapa ahora muestran un marco inicial para
  facilitar su edición.

- Nuevo botón dorado para aplicar buffs a las estadísticas.
- El botón verde "+" ahora incrementa el recurso hasta su valor base.
- Otros ajustes menores.

**Resumen de cambios v2.1.11:**

- Lista completa de jugadores en el campo **Controlado por** al editar un token.

**Resumen de cambios v2.1.12:**

- Indicador de carga en el mapa con spinner mientras se descarga la imagen.

**Resumen de cambios v2.1.13:**

- El token ya no se mueve al editar su nombre en los ajustes.

**Resumen de cambios v2.1.14:**

- Crear personaje ya no envía peticiones repetidas a Firebase al escribir el nombre.

**Resumen de cambios v2.2.0:**

- Botón **Guardar datos** para respaldar la ficha completa.
- Botón **RESET** que restaura la ficha al último respaldo guardado.
- Copia de seguridad ahora también incluye estadísticas eliminadas, claves,
  estados e inventario.
- **Modo Jugador y Modo Máster** - Interfaces especializadas para cada rol
- **Gestión de atributos y recursos** - Dados para atributos y recursos personalizables
- **Equipamiento desde Google Sheets** - Catálogo dinámico de armas y armaduras
- **Habilidades personalizadas** - Creación y gestión de poderes únicos
- **Rasgos en habilidades** - Define rasgos de cada poder y se muestran en sus tarjetas
- **Claves consumibles** - Acciones especiales con contador de usos
- **Carga física y mental** - Sistema automático de penalizaciones por peso
- **Estados del personaje** - Seguimiento de efectos activos con iconos
- **Inventario tradicional** - Sistema de slots drag & drop para objetos básicos y personalizables

**Resumen de cambios v2.2.1:**

- Las fichas nuevas ahora incluyen las estadísticas base de Postura, Vida,
  Ingenio, Cordura y Armadura con sus colores predeterminados.
- Dos resistencias configurables: por defecto Vida para carga física e
  Ingenio para carga mental, seleccionables por el jugador.

**Resumen de cambios v2.2.2:**

- Límite de 5 objetos por ranura en el inventario tradicional.
- Nuevo recurso "pólvora" con color e icono propios.

**Resumen de cambios v2.2.5:**

- Ajuste exclusivo: los buffs de Álvaro siempre cuentan como base cuando se usan para la resistencia física o mental.
- Detección mejorada de la ficha de Álvaro para aplicar la regla solo a él.

**Resumen de cambios v2.2.6:**

- Corrección: los buffs de Postura solo cuentan para la resistencia en la ficha de Álvaro.

**Resumen de cambios v2.2.80:**

- La defensa personalizada se respeta aunque el arma o poder tenga rasgo crítico.
- Se garantiza un único evento de contraataque y se añade la prueba correspondiente.

**Resumen de cambios v2.2.7:**

- Se corrige la penalización de Postura para que otras fichas ignoren el buff al calcular la resistencia.

**Resumen de cambios v2.2.8:**

- Postura solo suma su buff a la resistencia física o mental de Álvaro.

**Resumen de cambios v2.2.11:**

- Grid del Mapa de Batalla ahora puede escalarse y desplazarse para ajustarse al fondo.

**Resumen de cambios v2.2.12:**

- Imagen del mapa se escala automáticamente al contenedor sin perder la relación de aspecto.

**Resumen de cambios v2.2.13:**

- Opción para indicar el número de casillas y ajustar la grid al mapa cargado.
- Mapa sin bordes negros utilizando escalado tipo cover o contain.
- Zoom interactivo con la rueda del ratón en el Mapa de Batalla.
- Búsqueda con autocompletado para objetos de inventario personalizados.
- El formulario de nuevos objetos es ahora más usable en móviles.
- El panel de objetos personalizados se mantiene abierto al crear un ítem.

**Resumen de cambios v2.2.14:**

- Paneo con el botón central del ratón para mover el mapa.

**Resumen de cambios v2.2.15:**

- Nuevo componente **AssetSidebar** para subir y organizar imágenes del mapa.

**Resumen de cambios v2.2.16:**

- Animaciones de despliegue de carpetas y al crear nuevas.
- Las carpetas y sus imágenes ahora se guardan en localStorage.

**Resumen de cambios v2.2.17:**

- Miniaturas completas con object-contain y tamaño fijo de 64 px.
- Previsualización flotante estilo Roll20 al pasar el ratón sobre un asset.

**Resumen de cambios v2.2.18:**

- Arrastre directo de assets al mapa para crear tokens.
- Selección y movimiento por teclado con WASD o Delete.

**Resumen de cambios v2.2.19:**

- Hooks de drag & drop actualizados a la sintaxis de `react-dnd` v14.

**Resumen de cambios v2.2.20:**

- Tokens redimensionables con snapping a la grid y rotación libre.

**Resumen de cambios v2.2.21:**

- Snapping estricto al mover y redimensionar tokens, con ángulo persistente.

**Resumen de cambios v2.2.22:**

- Manejo de rotación más preciso y handle que sigue al token.
- Redimensionado con mínimo de ¼ de celda y drag bloqueado durante el resize.

**Resumen de cambios v2.2.23:**

- Handle de rotación siempre sincronizado al mover el token.
- Rotación alrededor del centro del token.
- Redimensionado cuadrado en múltiplos de celda a partir de 1×1.

**Resumen de cambios v2.2.24:**

- La rotación usa el centro del token como pivote real.

**Resumen de cambios v2.2.25:**

- Giro con angle snapping: si el ángulo está a ±7° de 0°, 90°, 180° o 270° se ajusta automáticamente.

**Resumen de cambios v2.2.26:**

- Hacer clic fuera del mapa deselecciona el token activo.

**Resumen de cambios v2.2.27:**

- Snapping preciso de tokens tras el drag usando la posición real del puntero.

**Resumen de cambios v2.2.28:**

- Nueva lógica de snap basada en la esquina superior-izquierda del token para
  alinearlo siempre con la celda inferior/izquierda.

**Resumen de cambios v2.2.29:**

- Simplificación del drag: el token se mueve libremente y se corrige con
  bounding-box al soltar el ratón.

**Resumen de cambios v2.2.30:**

- Snap definitivo calculado con el centro del token y Math.round para
  garantizar el centrado perfecto.

**Resumen de cambios v2.2.31:**

- Corrección de error al soltar un token: el handle de rotación se actualiza
  correctamente sin fallos de referencia.

**Resumen de cambios v2.2.32:**

- Solucionado desvío inicial al colocar un token por primera vez: ahora se
  alinea en la casilla correcta sin desplazarse a una adyacente.

**Resumen de cambios v2.2.33:**

- Carpetas anidadas en **AssetSidebar** con ventanas flotantes arrastrables.
- Doble clic en una carpeta abre su contenido en primera plana.
- Posibilidad de crear subcarpetas ilimitadas y arrastrar tokens al mapa.

**Resumen de cambios v2.2.34:**

- Las ventanas evitan duplicados y se cierran si se elimina la carpeta.
- Gestión mejorada del z-index para mantenerlas siempre en primer plano.

**Resumen de cambios v2.2.35:**

- Corrección de warning de dependencia faltante en `AssetSidebar` al mover la ventana.

**Resumen de cambios v2.2.36:**

- Rediseño visual de **AssetSidebar** con ancho fijo, fondo oscuro y borde lateral.
- Encabezados de carpeta como botones con icono y subcarpetas resaltadas.
- Miniaturas en grid uniforme y barra lateral con scrollbar personalizada.

**Resumen de cambios v2.2.37:**

- Iconos de subcarpeta sin borde amarillo para un aspecto más limpio.
- Tokens del mapa pueden abrir la ficha de enemigo con un nuevo icono de engranaje.

**Resumen de cambios v2.2.38:**

- Corregido error al abrir la ficha de un enemigo recién asignado al token.

**Resumen de cambios v2.2.39:**

- Icono de engranaje se sitúa en la esquina inferior izquierda del token y abre la ficha al pulsarlo.

**Resumen de cambios v2.2.40:**

- Engranaje separado del token con la misma distancia que el botón de rotación.

**Resumen de cambios v2.2.41:**

- Las fichas personalizadas de los tokens se crean usando los datos del enemigo seleccionado.

**Resumen de cambios v2.2.42:**

- Las fichas de token muestran atributos y equipo como la vista completa de enemigos.

**Resumen de cambios v2.2.43:**

- Las fichas de token también resaltan términos del glosario en la vista de ficha.

**Resumen de cambios v2.2.44:**

- Pueden mantenerse varias ventanas de Ajustes de ficha y hojas de token abiertas a la vez.

**Resumen de cambios v2.2.45:**

- Las ventanas de ficha de token son flotantes y no se cierran al abrir otra.

**Resumen de cambios v2.2.46:**

- Corrección de compilación por etiqueta `div` sobrante en `EnemyViewModal`.

**Resumen de cambios v2.2.47:**

- El Mapa de Batalla incluye accesos rápidos a las Fichas de Enemigos,
  el Sistema de Velocidad y las herramientas del máster.

**Resumen de cambios v2.2.48:**

- Las Fichas de Enemigos ahora incluyen un acceso directo al Mapa de Batalla.

**Resumen de cambios v2.2.49:**

- En el Mapa de Batalla el encabezado queda fijo y muestra el botón al Sistema de Velocidad del máster.

**Resumen de cambios v2.2.50:**

- El encabezado del Mapa de Batalla deja espacio al sidebar de assets para que sus botones no queden tapados.

**Resumen de cambios v2.2.51:**

- La Asset Sidebar y el lienzo del Mapa se desplazan 56 px para no solapar la barra de accesos rápidos.

**Resumen de cambios v2.2.52:**

- Nueva dependencia `use-image` para cargar imágenes en el Mapa de Batalla.
  **Resumen de cambios v2.2.53:**
- Corrige error de compilación por cierre extra de `div` en `App.js`.

**Resumen de cambios v2.2.54:**

- Nuevo botón para volver al Menú Máster desde Herramientas.
- Acceso directo a Herramientas en la vista de Fichas de Enemigos.

**Resumen de cambios v2.2.55:**

- Las fichas flotantes del Mapa de Batalla vuelven a ser movibles y cerrables.

**Resumen de cambios v2.2.56:**

- Las fichas de token ahora pueden editarse de forma independiente, guardando sus cambios en localStorage.
- Las fichas de token se guardan también en Firestore y se sincronizan en tiempo real.

**Resumen de cambios v2.2.57:**

- Equipar armas, armaduras y poderes en fichas de token usa el catálogo activo para mostrar todos los datos.

**Resumen de cambios v2.2.58:**

- Ahora las fichas de token permiten editar sus atributos básicos.
- Las imágenes dentro de las fichas se muestran completas con `object-contain`.

**Resumen de cambios v2.2.59:**

- El nombre configurado en Ajustes de ficha se muestra al pasar el cursor sobre el token.

**Resumen de cambios v2.2.60:**

- El nombre del token se muestra siempre justo debajo y sigue al token en todo momento, en negrita con contorno negro (text-shadow en cuatro direcciones) y leve desenfoque.

**Resumen de cambios v2.2.61:**

- Las fichas de token sin ficha de enemigo usan la imagen del token y permiten editar sus estadísticas. El nombre personalizado se muestra al ver la ficha.

**Resumen de cambios v2.2.62:**

- Al editar las estadísticas de una ficha de token se puede modificar el valor base y el actual (base a la izquierda, actual a la derecha).

**Resumen de cambios v2.2.63:**

- Eliminado el campo duplicado "Mostrar en token" en el editor de fichas.
- La escala del mapa se calcula correctamente cuando no hay imagen de fondo.
- Las barras de recurso se muestran más cerca del token.

**Resumen de cambios v2.2.64:**

- Las mini-barras de los tokens vuelven a mostrar un borde oscuro para que el diseño no sea tan plano.
- El borde se hace un poco más grueso para que sea visible con cualquier zoom.

**Resumen de cambios v2.2.65:**

- Se aumenta considerablemente el grosor del borde de las mini-barras para darles más presencia.

**Resumen de cambios v2.2.66:**

- Las barras de recurso mantienen su tamaño aunque cambies el zoom. Se ven siempre como cuando el zoom está al máximo.

**Resumen de cambios v2.2.67:**

- Las barras de recurso vuelven a escalarse con el zoom para no ocupar demasiado espacio al alejar el mapa.

**Resumen de cambios v2.2.68:**

- Las mini-barras mantienen su grosor visible sin importar el nivel de zoom.

**Resumen de cambios v2.2.69:**

- Las mini-barras se dibujan en una capa fija y conservan su tamaño en píxeles aunque hagas zoom.

**Resumen de cambios v2.2.70:**

- Las barras de recurso se separan un poco del token.

**Resumen de cambios v2.2.71:**

- Se incrementa la distancia de las barras a 20 píxeles.

**Resumen de cambios v2.2.72:**

- Las mini-barras de los tokens se muestran solo al pasar el cursor sobre el token.

**Resumen de cambios v2.2.73:**

- Se puede elegir la visibilidad de las barras del token: para todos, solo para su controlador o nadie.

**Resumen de cambios v2.2.75:**

- Nueva opción **Aura** con radio, forma, color y opacidad configurables.
- Selector de visibilidad para el aura y nuevas opciones de opacidad y tinte del token.

**Resumen de cambios v2.2.76:**

- El tinte del token respeta la forma de la imagen en lugar de cubrir el rectángulo completo.
- El tinte se aplica con el filtro RGBA y los tokens sin imagen mezclan el color base con el tinte.

**Resumen de cambios v2.2.77:**

- Corrección de error "Konva is not defined" al aplicar el filtro de tinte.

**Resumen de cambios v2.2.78:**

- Las texturas de los tokens se cargan con `crossOrigin: 'anonymous'` para que el tinte se aplique correctamente.

**Resumen de cambios v2.2.79:**

- El tinte del token se aplica con el filtro `Konva.Filters.RGBA` directamente sobre la imagen.
- Se elimina el rectángulo rojo que cubría toda la celda.

**Resumen de cambios v2.2.80:**

- El tinte cachea la textura para aplicar el filtro y elimina la caché al desactivarlo.

**Resumen de cambios v2.2.81:**

- La imagen se clona sobre sí misma con `globalCompositeOperation: 'multiply'` para colorear sin perder nitidez.
- Se elimina el uso del filtro `RGBA` y el cacheado de la textura.

**Resumen de cambios v2.2.82:**

- Eliminado el último `useEffect` que aplicaba el filtro RGBA en `MapCanvas.jsx`.
- El overlay colorea el token sin desenfoque ni referencias a `tintRgb`.
- Añadido `updateSizes` a las dependencias de su `useEffect` correspondiente.

**Resumen de cambios v2.2.83:**

- El overlay vuelve a usarse con un `Rect` en modo `source-atop` para evitar el cuadrado opaco.
- El `useEffect` que ajusta tamaños mantiene solo `[cellSize, selected]` y se ignora la advertencia de ESLint.

**Resumen de cambios v2.2.84:**

- Nuevo selector de páginas en el Mapa de Batalla con configuración de grid independiente por página.

**Resumen de cambios v2.2.85:**

- Las páginas del mapa se guardan en Firebase con su fondo y tokens.
- Se elimina la barra de ajustes de grid en el canvas.
- Cada página muestra una miniatura de su fondo en el selector.

**Resumen de cambios v2.2.86:**

- El botón "Examinar" para subir el fondo se muestra ahora encima de las miniaturas.
- Las miniaturas del selector de páginas se han ampliado para mayor visibilidad.

**Resumen de cambios v2.2.87:**

- Las imágenes del Mapa de Batalla ahora se almacenan en Firebase Storage.
- Se limita el almacenamiento total a 1GB para prevenir errores de tamaño.

**Resumen de cambios v2.2.88:**

- Vista previa inmediata del mapa al seleccionar una imagen.
- Corregido un problema que impedía mostrar el fondo tras subirlo.

**Resumen de cambios v2.2.89:**

- Las carpetas y miniaturas del panel de assets se guardan ahora en Firebase.

**Resumen de cambios v2.2.90:**

- Subida de mapas corregida usando el SDK de Firebase Storage.

**Resumen de cambios v2.2.91:**

- Bucket de Firebase Storage actualizado a 'base-de-datos-noma.firebasestorage.app'.

**Resumen de cambios v2.2.92:**

- Imágenes de fondo deduplicadas usando hashes SHA-256 y referencias en Firestore.
- Posibilidad de eliminar páginas del mapa de batalla.

**Resumen de cambios v2.2.93:**

- Se corrige la visibilidad del botón de ajustes en el selector de páginas.

**Resumen de cambios v2.2.94:**

- Diseño responsive para el selector de páginas y su botón de ajustes.

**Resumen de cambios v2.2.95:**

- Sincronización en tiempo real del panel de assets usando Firebase.

**Resumen de cambios v2.2.96:**

- Corrección de error al guardar páginas cuando un token tenía valores `undefined`.

**Resumen de cambios v2.2.97:**

- Subida de tokens deduplicada usando hashes SHA-256.
- Carpetas y tokens del panel de assets se mantienen tras recargar gracias a la caché local de Firestore.

**Resumen de cambios v2.2.98:**

- Se evita sobrescribir los datos de assets al cargar la página esperando a que Firebase devuelva la información.

**Resumen de cambios v2.2.99:**

- Corrección de carga inicial del Mapa de Batalla: los tokens aparecen sin necesidad de cambiar de página.

**Resumen de cambios v2.3.0:**

- Los tokens muestran únicamente un spinner mientras se carga su imagen, sin el rectángulo rojo temporal.

**Resumen de cambios v2.3.1:**

- El mapa de batalla se ajusta automáticamente a la pantalla y ya no requiere scroll en tamaño estándar.

**Resumen de cambios v2.3.2:**

- El encabezado y controles del Mapa de Batalla se desplazan dejando espacio para la barra lateral de assets.

**Resumen de cambios v2.3.3:**

- La barra lateral de assets comienza en la parte superior y ocupa toda la altura del lado derecho.

**Resumen de cambios v2.3.4:**

- Puedes mover imágenes entre carpetas arrastrándolas y soltándolas sobre la carpeta de destino.

**Resumen de cambios v2.3.5:**

- Corrección del drag & drop de tokens en la barra lateral de assets.

**Resumen de cambios v2.3.6:**

- Vista previa del token al arrastrar y movimiento más fluido entre carpetas.

**Resumen de cambios v2.3.7:**

- Corrección del parpadeo al coger tokens y al pasar el cursor sobre las miniaturas.

**Resumen de cambios v2.3.8:**

- Actualización del arrastre para React DnD v14+ evitando la advertencia `spec.begin`.

**Resumen de cambios v2.3.9:**

- Se evita el parpadeo en **AssetSidebar** al mover fichas o abrir sus ajustes.

**Resumen de cambios v2.3.10:**

- El nombre de los tokens se centra correctamente al cargar el mapa.

**Resumen de cambios v2.3.11:**

- La barra lateral de assets incluye botones para alternar entre gestión de carpetas y un nuevo chat (aún sin funcionalidad).

**Resumen de cambios v2.3.12:**

- El chat de la barra lateral ahora permite enviar mensajes como "Master" y mantiene el historial.

**Resumen de cambios v2.3.13:**

- Los mensajes del chat se guardan en Firebase y solo el Máster puede eliminarlos.

**Resumen de cambios v2.3.14:**

- El botón para eliminar mensajes se mantiene visible incluso con textos largos.

**Resumen de cambios v2.3.15:**

- El chat reconoce tiradas como `2d6+1` o cálculos matemáticos y muestra el resultado.

**Resumen de cambios v2.3.16:**

- El resultado de las tiradas en el chat ahora se presenta con el mismo estilo que la calculadora de dados.

**Resumen de cambios v2.3.17:**

- Corrección de paréntesis duplicado en **MapCanvas** que impedía compilar la aplicación.

**Resumen de cambios v2.3.18:**

- Animación al desplegar el menú de ajustes de la herramienta de dibujo.

**Resumen de cambios v2.3.19:**

- Se evita la ráfaga inicial de peticiones POST a Firestore al cargar la barra
  lateral de assets.

**Resumen de cambios v2.3.20:**

- Sincronización de páginas optimizada para evitar envíos repetidos a Firestore.

**Resumen de cambios v2.3.21:**

- Cada página se guarda como documento individual y solo se sincroniza la que está abierta.

**Resumen de cambios v2.3.22:**

- La suscripción a la página actual depende solo de la página abierta y solo actualiza los metadatos cuando cambian, evitando resuscripciones infinitas.

**Resumen de cambios v2.3.23:**

- Los cuadros de texto creados en el mapa ahora tienen un tamaño mínimo inicial para ser visibles al colocarlos.

**Resumen de cambios v2.3.24:**

- Los textos creados en el mapa cuentan con un fondo semitransparente por defecto y el cuadro de edición aparece enfocado con un borde visible.
- Al editar un texto, el área de edición muestra el mismo color y fondo del texto y se puede redimensionar manualmente.

**Resumen de cambios v2.3.25:**

- Se vuelve al sistema de edición mediante ventana emergente. Al crear un texto se solicita el contenido con `prompt` y al hacer doble clic sobre él se puede modificar.
- Los textos siguen pudiéndose redimensionar manualmente con el transformador.

**Resumen de cambios v2.3.26:**

- Los textos del mapa ahora se guardan por página. Al crear un texto en una
  página no aparece en el resto, funcionando igual que los trazos de dibujo.

**Resumen de cambios v2.3.27:**

- Corrección al crear carpetas en el Asset Sidebar. El botón "+ Carpeta" ahora
  crea correctamente carpetas en la raíz.

**Resumen de cambios v2.3.28:**

- Añadido buscador de tokens en la sección de assets para localizar imágenes por nombre.

**Resumen de cambios v2.3.29:**

- Asignar un jugador a un token ya no descarga automáticamente su ficha; usa **Restaurar ficha** para importarla manualmente.

**Resumen de cambios v2.4.0:**

- Sistema de Capas implementado con organización del contenido del mapa en 3 capas independientes.
- Filtrado por capas y asignación automática de nuevos elementos a la capa seleccionada.

**Resumen de cambios v2.4.1:**

- Detección de colisiones con muros para tokens y prevención de colocación en áreas bloqueadas.
- Movimiento WASD restringido que respeta las colisiones con muros.

**Resumen de cambios v2.4.2:**

- Sistema de puertas interactivas con iconos realistas y orientación automática.
- Interacción intuitiva para alternar entre cerrada/abierta desde la capa fichas.

**Resumen de cambios v2.4.3:**

- Sistema de iluminación y visibilidad con cálculo realista de áreas iluminadas usando ray casting.
- Configuración de luz en tokens con radio brillante y un radio adicional de luz tenue (permitiendo desactivar la tenue), color e intensidad personalizables. La luz brillante usa el 100% de la intensidad seleccionada y la luz tenue atenúa la oscuridad con el 80%.
- El radio tenue se dibuja a partir del borde de la luz brillante para que siempre sea visible y nunca emana directamente del token.

**Resumen de cambios v2.4.6:**

- Corrección del sistema de oscuridad para que funcione correctamente en todas las páginas del mapa de batalla.
- Sistema de sombras avanzado con polígonos combinados de iluminación y opacidad configurable.
- Opción para activar/desactivar la oscuridad por página en los ajustes del mapa.

**Resumen de cambios v2.4.7:**

- Fondo automático con grid para nuevas páginas del mapa de batalla.
- Canvas blanco con grid negro y bordes predeterminado al crear páginas.
- Listo para usar inmediatamente sin necesidad de subir imagen de fondo.

**Resumen de cambios v2.4.8:**

- Sistema de visión individual para tokens en ajustes de iluminación.
- Botón "Tiene visión" que controla si el token puede ver el mapa.
- Oscuridad completa (100%) para jugadores sin visión activa.
- Solo pueden ver su propia ficha cuando la visión está desactivada.

**Resumen de cambios v2.4.9:**

- Sistema de oclusión de visión para botones de puertas implementado.
- Los botones de puertas ahora se ocultan completamente cuando están fuera del polígono de visión del jugador.
- Uso del mismo sistema de sombras/oscuridad que los tokens para controlar visibilidad sin efectos de "popping".
- Corrección del sistema de copia y pegado de muros que fallaba por cálculo incorrecto del centro.
- Los muros ahora se pegan correctamente manteniendo su posición relativa y estructura de coordenadas.
- Transiciones suaves cuando los botones de puertas entran/salen del rango de visión.

**Resumen de cambios v2.4.10:**

- Optimización de escritura en Firebase para nombres de tokens con debouncing mejorado (800ms).
- El campo de nombre del token ahora usa debouncing para evitar escrituras excesivas en Firebase.
- Nuevo botón "⚡ Añadir al Sistema de Velocidad" en ajustes de tokens.
- Integración automática con el sistema de velocidad usando el controlador del token como propietario.
- Verificación de nombres duplicados antes de agregar al sistema de velocidad.
- Detección automática del tipo de participante (jugador/enemigo) basado en el controlador.

**Resumen de cambios v2.4.11:**

- Vista de Mapa de Batalla simplificada para jugadores accesible desde fichas de personaje.
- Botón 🗺️ "Mapa de Batalla" en fichas de jugadores para acceso directo al mapa.
- Interfaz restringida para jugadores: oculta selector de páginas, botón subir mapa, menús de master.
- Toolbar simplificada para jugadores: solo herramientas de selección, dibujar, regla y texto.
- Detección automática del token del jugador y activación del modo de visión.
- Restricciones de gestión de tokens: jugadores solo pueden editar SU token controlado.
- Sistema de assets personalizado por jugador con estructura Firebase separada.
- Chat con colores únicos automáticos para cada jugador basados en hash del nombre.
- Navegación automática a la página donde está ubicado el token del jugador.
  **Resumen de cambios v2.4.12:**

- El Mapa de Batalla para jugadores ahora incluye un chat integrado que admite los mismos comandos de la calculadora de dados.
- El nombre del Máster en el chat se muestra en color dorado con un ligero brillo para destacarlo.

**Resumen de cambios v2.4.12:**

- El Mapa de Batalla para jugadores ahora incluye un chat integrado que admite
  los mismos comandos de la calculadora de dados.

**Resumen de cambios v2.4.13:**

- El ataque con la herramienta de mirilla ahora requiere pulsar dos veces sobre
  el objetivo para mostrar el modal de ataque.
- Las tarjetas de poderes equipados muestran ahora **Daño** justo debajo del nombre, antes de **Alcance**, usando el valor definido en el campo Poder al crear la habilidad.

**Resumen de cambios v2.4.14:**

- Corrección: al seleccionar un poder en el modal de ataque o defensa se precarga
  ahora el daño definido en la habilidad.

**Resumen de cambios v2.4.15:**

- El botón "⚡ Añadir al Sistema de Velocidad" en ajustes de tokens ahora es
  más pequeño y usa el mismo color verde que el botón de los jugadores en el
  mapa de batalla.

**Resumen de cambios v2.4.16:**

- Ajuste de daño: ahora se aplica primero a la Postura, luego a la Armadura y por último a la Vida. El daño sobrante no se transfiere a la siguiente estadística.
- Mayor tolerancia antes de sincronizar los datos al editar fichas y tiempo de ventana de defensa ampliado a 20s.

**Resumen de cambios v2.4.17:**

- En el chat, las frases **recibe daño**, **bloquea el ataque** y **contraataca** ahora se resaltan con colores.
- Al recibir daño se muestran animaciones "-X" para **cada** tipo de bloque perdido, con el color de la barra afectada. Los contraataques y defensas perfectas también tienen su propia animación.
- Las animaciones de daño se sincronizan entre pestañas y ahora se ven durante más tiempo para apreciarlas mejor.
- Las animaciones de pérdida de varios bloques se muestran ahora una al lado de otra para mayor claridad y la vida se reduce de forma más lenta, desapareciendo tras 7 segundos.
  El Máster ahora también ve estas animaciones cuando los jugadores reciben daño.
- Ahora las animaciones se comparten entre jugadores y el máster mediante Firestore.
- MapCanvas pasa ahora el `pageId` a los modales de ataque y defensa para sincronizar animaciones.
- Las fichas controladas por el Máster ahora muestran la pérdida de bloques en la vista de todos los jugadores.
- Los eventos de daño se conservan 7 segundos en Firestore para garantizar la sincronización entre navegadores.

**Resumen de cambios v2.4.18:**

- Si un ataque no rompe ni reduce bloques ahora se muestra "**resiste el daño**" en azul en el chat.
- El mensaje automático del ataque ahora muestra los valores actualizados de Vigor y Destreza del defensor.

**Resumen de cambios v2.4.19:**

- Cerrar la ventana de defensa sin responder cuenta como no defenderse y registra una defensa de 0.

**Resumen de cambios v2.4.20:**

- Se añade una animación "Resiste el daño" en el mapa cuando un ataque no causa pérdida de bloques, usando el mismo color azul que en el chat.
- La animación de daño reduce su tamaño de fuente de 40 a 30 para mejorar la legibilidad.

### 🛠️ **Características Técnicas**

- **Interfaz responsive** - Optimizada para móviles y escritorio con TailwindCSS
- **Persistencia en Firebase** - Almacenamiento seguro y sincronización en tiempo real
- **Tooltips informativos** - Información detallada editables en tiempo real
- **Glosario configurable** - Términos destacados con descripciones personalizadas y ajuste de color por código hex
- **Glosario integrado en la Forja Roguelite** - Gestión táctil de términos, descripciones y colores desde un panel lateral en escritorio o una hoja inferior en móvil, con búsqueda, edición y borrado directo.
- **Editor de notas con Tiptap** - Edición de texto con negrita, cursiva, subrayado, listas, colores y alineación
  - Ahora las listas numeradas y con viñetas se muestran con sangría adecuada dentro del editor
- **Pruebas automáticas** - Suite de pruebas con React Testing Library
- _Nuevo:_ pruebas que simulan el cambio entre páginas y verifican que los tokens
  se mantienen independientes para jugadores y máster (`PageSwitchTokens.test.js`).
- _Nuevo:_ prueba rápida de cambio de página para asegurar que no se mezclan los tokens
  al navegar velozmente (`QuickPageSwitch.test.js`).
- _Nuevo:_ prueba de sincronización de movimiento de tokens entre jugador y máster
  usando un listener activo (`TokenListenerSync.test.js`).
- _Nuevo:_ prueba de mapeo de nombres de equipo al guardar fichas de tokens
  (`EquipmentSync.test.js`).
- _Nuevo:_ prueba de animaciones de daño actualizada con `act()` y mocks de eventos
  (`MasterDefenseAnimation.test.js`).

## 🧪 Pruebas manuales de gestos táctiles

- **MinimapBuilder**
  - Abrir el minimapa en una tablet o móvil con soporte táctil.
  - Alternar el panel de propiedades (abrir/cerrar) y confirmar que el área del
    cuadrante sigue respondiendo al arrastre y a los toques.
  - Realizar un gesto de pinza para acercar/alejar y soltar todos los dedos;
    repetir el gesto para verificar que el zoom vuelve a iniciarse desde cero
    sin quedarse bloqueado.
- **MapCanvas**
  - Cargar un mapa en un dispositivo táctil y hacer zoom con el gesto de pinza.
  - Alejar los dedos fuera del lienzo y volver a tocar para confirmar que el
    zoom táctil sigue disponible y que el mapa no mantiene punteros fantasma.
  - Repetir la apertura/cierre de paneles laterales del mapa para asegurarse de
    que los listeners táctiles continúan activos en el lienzo principal.

## 🚀 Instalación y uso

### Requisitos previos

- Node.js 16+
- npm o yarn
- Cuenta de Firebase (opcional, para persistencia)

### Instalación

```bash
# 1. Clona el repositorio
git clone https://github.com/ArcanaDoble/fichas-rol-app.git
cd fichas-rol-app

# 2. Instala las dependencias
npm install

# 3. Configura Firebase (opcional)
# Edita src/firebase.js con tus credenciales

# 4. Inicia la aplicación
npm start
```

La aplicación estará disponible en `http://localhost:3000`

1. **Acceso**: Modo Jugador → Botón "⚡" en herramientas
2. **Agregar personaje**: Introduce nombre y velocidad inicial
3. **Usar equipamiento**: Click en píldoras de armas/poderes para aumentar velocidad
4. **Gestionar participantes**: Master puede agregar enemigos y resetear velocidades
5. **Eliminar participantes**: Master puede eliminar cualquier participante, jugadores solo los suyos
6. **Seguir orden**: Actúa siempre quien tiene menos velocidad

### 🔧 Comandos disponibles

```bash
# Desarrollo
npm start          # Inicia servidor de desarrollo
npm test           # Ejecuta las pruebas
npm run build      # Genera build de producción

# Despliegue
firebase deploy    # Despliega a Firebase Hosting
```

Los logs, las cachés de Firebase y las salidas locales de pruebas y maquetas
(`output/`, `tmp/` y `.playwright-cli/`) quedan fuera de Git. Las referencias
visuales permanentes se guardan en `docs/design/`.

## Acceso inicial al modo Roguelite

- Cada documento de `players` puede declarar `gameAccess.roguelite.enabled` y
  `gameAccess.roguelite.unlockedClassIds`. Los perfiles antiguos permanecen sin
  acceso hasta que el máster lo habilite expresamente desde `Usuarios`.
- El catálogo combina las clases ya existentes de `classes` con las
  definiciones específicas de `rogueliteClasses`. Si ambas colecciones usan el
  mismo identificador, la definición roguelite amplía y prevalece sobre la
  antigua; así se pueden reutilizar las clases actuales y migrarlas poco a
  poco. Conceder una clase solo guarda su identificador en el perfil.
- `Mis personajes` conserva intacta la biblioteca tradicional. Cuando el modo
  está habilitado añade, después de un separador, las clases desbloqueadas y
  abre la ficha existente en modo `roguelite` de jugador. Se conserva el diseño
  y el hover del retrato, pero nombre, subtítulo, leyenda, retrato, tres dados de
  acción y estadísticas base son de solo lectura y proceden de la definición
  del máster. En este resumen, el botón de aventura continúa inmediatamente
  después de los dados para no conservar el hueco del antiguo bloque de cuatro
  atributos. Las demás pestañas mantienen por ahora su comportamiento actual.
  Las tarjetas comparten marco y animación de hover, no muestran acciones de
  retrato o eliminación y reflejan el nivel personal mediante diez estrellas.
- La definición global nunca aporta progreso alcanzado al jugador. Una clase
  recién desbloqueada comienza limpia y en nivel 1; sus atributos, Talentos,
  nivel actual y selección de objetos equipados se guardan de forma independiente en
  `players/{playerId}/rogueliteClasses/{classId}`. Dos perfiles pueden usar la
  misma clase con niveles y configuraciones completamente distintos. Los datos
  autorales, el combate base y la tabla de niveles del máster prevalecen sobre
  cualquier copia antigua guardada en el perfil del jugador.
- En `Mazo inicial · Inventario`, el máster conserva el catálogo completo y
  define la pool inicial de cada clase. El jugador hereda siempre esa pool y
  reutiliza la misma cabecera únicamente para filtrar sus opciones por categoría
  o texto: no puede consultar, añadir ni retirar elementos del catálogo global.
  Cada opción guarda una identidad estable de catálogo y las armas normalizan
  `handsRequired`; el rasgo antiguo `Dos manos` se migra automáticamente. Las
  tarjetas priorizan imagen, daño, alcance, coste en dados de acción, empuñadura,
  rasgos y descripción. La vista y el funcionamiento de `Equipables` permanecen
  intactos en esta fase.
- En las fichas de clase Roguelite, `Colección · Baraja` se sustituye por
  `Progresión · Nivel`. El Bárbaro recibe como base sus diez niveles
  documentados, con Vida, Movimiento, Furia máxima y beneficio. El máster puede
  editar, añadir o eliminar niveles desde la misma vista; el catálogo global
  sincroniza esos cambios con todas las copias desbloqueadas.
- La vista de Progresión presenta cada nivel como un hito vertical con marco
  biselado, emblema circular y estado de obtención. Los niveles usan una lista
  flexible de efectos: Vida máxima, CD, Movimiento, Iniciativa, recurso de
  clase o una mejora personalizada. Cada efecto puede sumar una cantidad o
  fijar un valor; si un nivel no modifica estadísticas, no muestra filas vacías.
  Las progresiones antiguas se convierten automáticamente comparando cada
  nivel con el anterior.
- El editor de cada efecto usa una composición compacta y estable: selector,
  operación, valor y eliminación conservan su posición en escritorio, mientras
  que en móvil se distribuyen en filas táctiles sin solaparse. El color del
  recurso se puede modificar también desde Progresión y se comparte con su
  barra del Resumen; las mejoras personalizadas pueden guardar un color propio.
- La pantalla de Usuarios permite gestionar el nivel de cada combinación de
  jugador y clase desbloqueada. Antes de subir o bajar muestra el hito afectado
  y sus efectos; al confirmar solo escribe `level` en
  `players/{playerId}/rogueliteClasses/{classId}`, sin alterar la definición
  global ni las demás clases del mismo perfil.
- El `Resumen` de la biblioteca del máster comparte el esquema Roguelite del
  jugador: tres dados de acción y barras para Vida, CD, Movimiento, Iniciativa
  y recurso de clase. En esta variante el máster conserva la edición de texto,
  retrato, dados y estadísticas; el guardado actualiza tanto los campos
  normalizados como la definición `roguelite` que reciben los perfiles.
- Cada estadística Roguelite dispone de un valor de inicio y un máximo propios:
  `lifeInitial/maxLife`, `defenseClass/maxDefenseClass`,
  `movement/maxMovement`, `initiativeBase/maxInitiative` y
  `resource.initial/resource.maximum`. El máster los ajusta con un control
  compacto integrado en la cabecera de cada barra; las definiciones antiguas
  adoptan su valor existente como máximo para conservar compatibilidad.
- Los efectos alcanzados se acumulan sobre los máximos base al construir la
  ficha personal. El nombre del recurso se obtiene de cada clase —Furia, Maná
  u otro— y nunca está codificado en la progresión. El estado actual de la
  ficha no se cura automáticamente al aumentar un máximo.
- Esta primera fase no conecta todavía el botón de aventura con Canvas ni
  modifica el combate o el BoardSection.

### Etiquetas y estados de fichas

- Bestiario, fichas de personaje y fichas de clase comparten el mismo editor
  compacto de etiquetas. Al editar, la paleta permanece abierta hasta
  confirmar o pulsar fuera, por lo que cambiar texto o color no desmonta los
  controles durante la interacción.
- La paleta ofrece colores predefinidos, un selector multicolor y entrada HEX
  validada. El valor se conserva en el formato compatible `nombre|#rrggbb`.
- En las fichas abiertas como jugador las etiquetas autorales son de solo
  lectura y no aparece la acción de añadir. El gestor de estados permanece
  disponible porque modifica el estado personal; el máster dispone del mismo
  gestor además de su control independiente para bloquear la clase.

## 📋 Arquitectura del proyecto

```
src/
├── components/
│   ├── inventory/             # Inventario tradicional
│   ├── CanvasSection.jsx      # Entrada raíz exclusiva del canvas
│   ├── BoardSection.jsx       # Entrada raíz exclusiva del tablero
│   └── [otros componentes]    # UI general
├── features/
│   ├── board/
│   │   ├── boardModeDefinition.js      # Contrato y colecciones del tablero
│   │   ├── boardInitiative.js          # Iniciativa basada en cartas
│   │   ├── createBoardCombatController.js # Extensión de combate del tablero
│   │   ├── components/BoardObjects.jsx # Dados 3D y marcadores físicos
│   │   └── useBoardController.js       # Cartas, manos, pilas y tiradas
│   ├── canvas/
│   │   ├── canvasModeDefinition.js     # Contrato y colecciones del canvas
│   │   ├── canvasInitiative.js         # Cronología basada en velocidad
│   │   ├── components/         # Entrada de UI, viewport, render y feedback
│       │   └── sidebar/        # Paneles independientes por pestaña
│       ├── combatRules.jsx     # Reglas puras de combate del canvas
│       ├── createCanvasCombatController.js   # Turnos y reacciones
│       ├── createCanvasScenarioController.js # CRUD y persistencia
│       ├── createCanvasTokenController.js    # Tokens y movimiento táctico
│       ├── useCanvasInteractionController.js # Puntero, touch y arrastre
│       ├── grid.js             # Configuración de cuadrícula
│       ├── spatial.js          # Coordenadas, snap y colisiones
│       ├── tokenSheetSync.js   # Sincronización token ↔ ficha
│       └── useCanvasGridController.js # Estado editable de cuadrícula
│   ├── roguelite/
│   │   ├── access.js                    # Permisos y clases desbloqueadas
│   │   ├── classDefinition.js           # Normalización del catálogo
│   │   └── components/                  # Galería y ficha de clase propias
│   └── tactical-shared/
│       ├── TacticalSectionCore.jsx     # Sesión, cámara y persistencia comunes
│       ├── createTacticalCombatController.js # Base de combate reutilizable
│       └── components/TacticalWorkspaceShell.jsx # Composición neutral
├── firebase.js                # Configuración Firebase
└── App.js                     # Componente principal
```

### Separación entre canvas y tablero

`CanvasSection` y `BoardSection` son entradas raíz diferentes. `App` ya no abre
el tablero pasando `mode="board"` al canvas: cada sección inyecta su propio
contrato de colecciones, iniciativa, controlador de funciones específicas,
adaptador de combate y entrada de interfaz.

Los dos modos comparten `features/tactical-shared` exclusivamente para la sesión,
cámara, persistencia y composición que deben comportarse igual. La regla de
mantenimiento es que una modificación solicitada solo para canvas o tablero no
debe implementarse en ese núcleo compartido. Cada sistema dispone de puntos de
extensión propios para poder divergir sin afectar al otro:

- Las reglas deterministas pertenecen a `features/canvas/combatRules.jsx`,
  `grid.js` o `spatial.js` y deben cubrirse con pruebas unitarias.
- La resolución del canvas entra por `createCanvasCombatController.js` y la del
  tablero por `createBoardCombatController.js`; ambos pueden evolucionar por separado.
- La iniciativa del canvas vive en `canvasInitiative.js` y cuenta velocidad; la
  del tablero vive en `boardInitiative.js` y cuenta las cartas de cada mano.
- El guardado
  de escenarios, en `createCanvasScenarioController.js`; los comandos de tokens,
  en `createCanvasTokenController.js`.
- Los gestos, selección y arrastre se modifican en
  `useCanvasInteractionController.js`.
- El mapa visible se modifica en `components/CanvasViewport.jsx`; el ensamblaje,
  en `CanvasWorkspaceShell.jsx`; y cada pestaña del inspector dispone de su propio
  archivo bajo `components/sidebar/`.
- La sincronización de equipamiento y ficha se mantiene en `tokenSheetSync.js`.
- `features/board` contiene cartas, manos, dados, marcadores e iniciativa. El
  canvas utiliza un controlador de funciones específicas inerte y no inicializa
  `useBoardController`.

Esta reorganización convierte el antiguo `CanvasSection.jsx` de unas 18.100 líneas
en dos entradas mínimas y un núcleo táctico compartido de unas 2.600 líneas, sin
cambiar las colecciones Firebase ni el comportamiento visible. Las pruebas de
frontera comprueban que los contratos, controladores, interfaces e iniciativas
son distintos, y la prueba de humo abre biblioteca y escenario activo desde ambas
secciones.

## 🎯 Últimas mejoras implementadas

**Resumen de cambios v2.1.2:**

- **Sistema de Píldoras de Equipamiento** - Nuevas píldoras interactivas en el Sistema de Velocidad que permiten usar armas y poderes equipados directamente
- **Vincular ficha de jugador** - Al asignar un controlador ya no se descarga automáticamente su ficha; usa **Restaurar ficha** para importarla desde Firestore
- **Fichas de jugador completas** - Las estadísticas personalizadas y el equipamiento se muestran correctamente al enlazar
- **Carga de imágenes optimizada** - Las tarjetas ya no hacen peticiones en bucle al equipar objetos
- **Sincronización total de fichas de jugador** - Se respetan las posiciones personalizadas de estadísticas y se cargan armas, armaduras y poderes equipados
- **Datos de jugador normalizados** - Armas, armaduras y poderes se guardan como nombres simples al sincronizar desde el mapa
- **Mejoras en Sistema de Velocidad** - Los jugadores ahora pueden eliminar sus propios participantes, no solo el master
- **Botón de papelera mejorado** - Color rojo consistente con el sistema de velocidad en inventario y línea de sucesos
- **Corrección de error en MapCanvas** - Paréntesis faltante causaba fallo de compilación
- **Consumo de velocidad inteligente** - Las píldoras muestran el consumo real basado en emojis 🟡 del equipamiento
- **Coste automático por acciones** - Al resolver ataques y defensas se suma la velocidad consumida al participante
- **Mejoras responsive móviles** - Botones de Mapa de Batalla y Herramientas y formularios de enemigos se adaptan mejor a pantallas pequeñas
- **Interfaz más intuitiva** - Píldoras organizadas por color (azul para armas, morado para poderes) sin subtítulos
- **Corrección de desincronización** - Las páginas ya no se actualizan antes de
  cargarse por completo
- **IDs de fichas** - Cada token creado ahora recibe un `tokenSheetId` único para evitar conflictos
- **Copiado de tokens completo** - Al duplicar un token se clonan también sus estadísticas y se asigna un `tokenSheetId` independiente
- **Guardado exclusivo para el máster** - Los tokens, líneas y otros datos del mapa solo se guardan si el usuario es máster
- **Menús de token robustos** - Se eliminan IDs obsoletos al abrir configuraciones o estados, evitando errores si la ficha fue borrada
- **Sincronización de puertas** - Abrir o cerrar puertas se guarda correctamente al mover un token
- **Mirilla funcional para ataques** - Los jugadores pueden seleccionar objetivos enemigos con un clic y atacar con un segundo clic
- **La mirilla apunta a tokens ajenos** - Ahora también puedes fijar como objetivo fichas controladas por otros jugadores o por el máster
- **Atributos con color en fichas** - Destreza, Vigor, Intelecto y Voluntad muestran sus colores y los valores de dados se ven en gris armadura (#9ca3af)
- **Doble clic seguro en mirilla** - Al usar la mirilla, el doble clic ya no abre el menú de ajustes del token
- **Iconos de puerta siempre orientados** - Los SVG de las puertas se muestran correctamente aunque el muro se dibuje al revés
- **Edición de estadísticas fiable** - Al borrar una estadística de la ficha se elimina también de `resourcesList`, evitando que reaparezca

**Resumen de cambios v2.1.1:**

- Vista de enemigos rediseñada como cartas coleccionables (Magic-like), con responsive y efectos visuales exclusivos.
- Equipamiento equipado (armas/armaduras) restaurado a su diseño clásico, sin efectos de carta.
- Animaciones suaves en atributos, dados y listas reordenables.
- Mejoras visuales en imágenes de enemigos y atributos.
- Corrección de bugs visuales y de interacción.

- ✅ **Estadísticas en tiempo real** (ocupación, valor total, etc.)

### 🎨 **Mejoras de UX/UI Completas** (v2.1)

- ✅ **Pantalla de inicio rediseñada** con animaciones y efectos de partículas
- ✅ **Login de máster mejorado** con diseño moderno y feedback visual
- ✅ **Selección de jugador renovada** con grid de personajes existentes
- ✅ **Menú máster completamente rediseñado** con mejor presentación visual
- ✅ **Componentes mejorados** (Boton, Input, Tarjeta) con más variantes y estados
- ✅ **Sistema de notificaciones Toast** para feedback de acciones
- ✅ **Modales avanzados** con confirmaciones y efectos de transición
- ✅ **Loading spinners** con múltiples variantes y animaciones
- ✅ **CSS mejorado** con animaciones personalizadas, gradientes y efectos
- ✅ **Scrollbars personalizados** y efectos de hover mejorados

### 🔧 **Mejoras de Componentes**

- ✅ **Boton mejorado** con tamaños, variantes, estados de loading y iconos
- ✅ **Input avanzado** con validación visual, iconos, clear button y estados
- ✅ **Tarjeta renovada** con efectos de hover, gradientes y estados interactivos
- ✅ **Modal system** con confirmaciones, overlay personalizable y hooks
- ✅ **Toast notifications** con tipos, auto-dismiss y animaciones
- ✅ **LoadingSpinner** con múltiples tamaños, colores y variantes

### 🛠️ **Mejoras Técnicas**

- ✅ **Performance optimizada** con `useMemo` y `useCallback`
- ✅ **Gestión de estado mejorada** con hooks personalizados
- ✅ **Collision detection perfecto** considerando rotación de objetos
- ✅ **Persistencia en Firebase** con timestamps y metadatos
- ✅ **Manejo de errores robusto** con feedback visual
- ✅ **Código modular** con componentes reutilizables
- ✅ **ToastProvider** integrado para notificaciones globales
- ✅ **CSS variables** para temas y gradientes personalizados

## 🔄 Historial de cambios recientes

**Resumen de cambios v2.1.3:**

- ✅ **Errores críticos solucionados** - Imports de iconos faltantes corregidos para evitar errores de compilación
- ✅ **Código completamente limpio** - Eliminación de todos los console.log y console.error innecesarios
- ✅ **Expresiones regulares optimizadas** - Corrección de escapes innecesarios en patrones de búsqueda
- ✅ **Imports optimizados** - Eliminación de useState no usado en Input.jsx
- ✅ **Compilación perfecta** - Proyecto ahora compila sin errores ni warnings de ESLint
- ✅ **Mantenibilidad mejorada** - Código más limpio y fácil de mantener
- ✅ **MapCanvas optimizado** - Nuevos refs para tokens y cuadrícula evitan llamadas repetidas a `/Listen`
- ✅ **Animación de daño refinada** - El tinte rojo se desvanece suavemente usando `requestAnimationFrame`
- ✅ **Defensa instantánea** - La ventana se cierra en cuanto se resuelve la tirada
- ✅ **Medición precisa de distancias** - El conteo usa el mayor desplazamiento y el texto se desplaza 20px para evitar que lo tape el cursor

### 🎮 **Mejoras en Minijuego de Cerrajería **

- ✅ **Velocidad aleatorizada mejorada** - Variación sutil de ±10% para evitar patrones predecibles
- ✅ **Balance de dificultad mantenido** - Misma variación en todos los niveles sin afectar jugabilidad
- ✅ **Información de velocidad** - Mostrar variación porcentual en tiempo real y resultados
- ✅ **Historial mejorado** - Incluye datos de velocidad para análisis de intentos anteriores

### 🔧 **Corrección de Permisos Firebase **

- ✅ **Reglas de Firestore configuradas** - Solucionado error "Missing or insufficient permissions"
- ✅ **Configuración de seguridad** - Añadidas reglas permisivas para acceso completo a datos
- ✅ **Archivos de configuración** - Creados `firestore.rules` y `firestore.indexes.json`
- ✅ **Reglas de Storage añadidas** - Nuevo archivo `storage.rules` con acceso abierto para subir imágenes
- ✅ **Despliegue actualizado** - Firebase configurado correctamente para producción
- 🔧 **CORS habilitado en Storage** - Ejecuta `gsutil cors set cors.json gs://<YOUR_BUCKET_NAME>`
  con este `cors.json`:

```json
[
  {
    "origin": ["*"],
    "method": ["GET", "POST", "PUT", "HEAD"],
    "maxAgeSeconds": 3600
  }
]
```

- 🔧 **Fondos de mapa persistentes** - Las imágenes se suben automáticamente a `Mapas/` en Firebase Storage evitando guardar URLs temporales `blob:`
- 🔧 **Guardado inmediato de mapas** - Tras la subida, la página se actualiza en Firestore con la URL definitiva
- 🔧 **Rutas seguras en Storage** - Los archivos se guardan usando `encodeURIComponent` para evitar errores por espacios o acentos

**Resumen de cambios v2.1.4:**

- ✅ **Snap perfecto tras drag** - Los tokens quedan totalmente centrados en la casilla al soltarlos

**Resumen de cambios v2.1.5:**

- ✅ **Listado completo de jugadores** - Ahora se muestran todos los nombres en "Controlado por" al editar un token
- ✅ **Ajustes de token en tiempo real** - Los cambios se aplican sin cerrar la ventana de configuración

**Resumen de cambios v2.1.6:**

- ✅ **Tinte nítido** - El token usa filtro RGBA en lugar de un overlay
- 🔧 **Cacheado con pixelRatio** - La imagen se cachea a la resolución de pantalla para no perder nitidez
- 🛠️ **pixelRatio ajustado** - El zoom del mapa se tiene en cuenta para evitar desenfoque
- 🚫 **Selección intacta** - El contorno de selección ya no se tiñe

**Resumen de cambios v2.1.7:**

- ✅ Spinner visible mientras se carga la imagen del mapa para evitar pantalla negra

**Resumen de cambios v2.1.8:**

- ✅ Al escribir el nombre del token en los ajustes ya no se mueve accidentalmente

**Resumen de cambios v2.1.9:**

- ✅ Se muestra un mensaje de error si la imagen del mapa falla y se oculta el spinner
- 🔧 Dependencias de ESLint eliminadas para evitar peticiones innecesarias

**Resumen de cambios v2.4.12:**

- ✅ **Restricciones de selección para jugadores** - Los jugadores solo pueden seleccionar tokens que controlan y elementos que crearon
- ✅ **Validación exhaustiva** - Aplicada en selección individual, Ctrl+click, selección múltiple y Ctrl+A
- ✅ **Tracking de creadores** - Campo `createdBy` agregado a líneas, muros y textos para validación de permisos
- ✅ **Visibilidad de barras mejorada** - Master SIEMPRE puede ver barras independientemente de configuración
- ✅ **Sincronización en tiempo real** - Listener `onSnapshot` para cambios instantáneos de visibilidad de mapas
- ✅ **Seguridad reforzada** - Sistema completo de permisos que respeta roles de usuario

**Resumen de cambios v2.4.13:**

- ✅ **Independencia completa de mapas** - Cada mapa mantiene contenido completamente independiente
- ✅ **Carga única por página** - Reemplazado `onSnapshot` por `getDoc` para evitar sincronización cruzada
- ✅ **Estados separados** - Sin propagación de cambios entre mapas diferentes
- ✅ **Cambio de página seguro** - Cambiar página NO elimina contenido de otras páginas
- ✅ **Modificaciones localizadas** - Mover tokens solo afecta página actual
- ✅ **Logs de debug** - Tracking completo de operaciones de carga y guardado por página
- ✅ **Manejo de errores robusto** - Try-catch y promesas con feedback detallado

**Resumen de cambios v2.4.14:**

- ✅ Comparaciones profundas centralizadas en `src/utils/deepEqual.js`

**Resumen de cambios v2.4.15:**

- ✅ Guardados pendientes de tokens, líneas, muros, textos y fondo se cancelan al cambiar de página

**Resumen de cambios v2.4.16:**

- ✅ Listener `onSnapshot` mantiene tokens, líneas y demás elementos actualizados al instante para el máster

**Resumen de cambios v2.4.17:**

- ✅ Se evita que una carga previa de página sobrescriba el estado actual comprobando la versión del efecto

**Resumen de cambios v2.4.18:**

- 📝 Se elimina la indicación redundante de espera dejando solo el mensaje principal

**Resumen de cambios v2.4.19:**

- ✅ Los valores `enableDarkness` y `darknessOpacity` de la página visible se actualizan al instante para los jugadores
- ✅ La visibilidad de las barras de los tokens se propaga en tiempo real entre máster y jugadores

**Resumen de cambios v2.4.20:**

- ✅ Ventanas de ficha movibles para los jugadores
- ✅ Armas, armaduras y poderes se muestran correctamente en su ficha del mapa

**Resumen de cambios v2.4.21:**

- ✅ Nueva herramienta de ataque con línea de distancia
- ✅ Ventanas de ataque y defensa con tiradas automáticas
- ✅ Las barras de vida de fichas de otros jugadores ahora se cargan
  automáticamente
- ✅ Debes elegir tu propio token como atacante y la selección se mantiene hasta cambiar de herramienta
- ✅ Puede apuntar a tokens controlados por otros jugadores o el máster
- ✅ Un clic fija el objetivo y el siguiente inicia el ataque
- ✅ El doble clic no abre ajustes de token cuando se usa la mirilla
- ✅ El objetivo se reconoce al pulsar en cualquier punto de su casilla
- ✅ El atacante y el objetivo se destacan con un marco de color

**Resumen de cambios v2.4.22:**

- ✅ Los cambios en la ficha de un token controlado actualizan al instante la ficha de su jugador
- ✅ Al modificar el equipamiento desde el token, la ficha del jugador se actualiza automáticamente
- ✅ Las fichas de jugador se sincronizan automáticamente con los tokens controlados tras editar la ficha
- ✅ Se corrige un error que impedía aplicar estos cambios cuando se abrían los ajustes del token
- ✅ Activar condiciones desde la ficha ahora refleja el estado al instante en el token correspondiente
- ✅ Guardar la ficha envía el evento de actualización sin esperar a Firebase para evitar retrasos

**Resumen de cambios v2.4.23:**

- ✅ La ficha de jugador se actualiza automáticamente al recibir el evento `playerSheetSaved` desde otras pestañas o tokens
- ✅ Al detectar cambios en `localStorage`, la ficha se actualiza sin recargar la página
- ✅ Los estados de los tokens controlados se sincronizan al instante al modificarse `localStorage`

**Resumen de cambios v2.4.24:**

- ✅ El máster puede seleccionar cualquier token como atacante sin fijar objetivo automáticamente
- ✅ El objetivo solo se fija al hacer clic sobre otro token, permitiendo cambiarlo fácilmente
- ✅ Prueba unitaria garantiza el funcionamiento correcto

**Resumen de cambios v2.4.25:**

- ✅ El menú de ataque y defensa solo muestra armas o poderes al alcance
- ✅ Mensajes claros cuando no hay equipamiento o ningún arma puede utilizarse

**Resumen de cambios v2.4.26:**

- ✅ Los menús de ataque y defensa listan correctamente las armas y poderes equipados
- ✅ Se tiene en cuenta el alcance aún cuando proviene de valores como "Cuerpo a cuerpo" o "Media"
- ✅ Las tiradas utilizan el daño definido para cada arma o poder

**Resumen de cambios v2.4.27:**

- ✅ Los alcances se limitan a cinco categorías: Toque, Cercano, Intermedio, Lejano y Extremo
- ✅ Se eliminan sinónimos como "corto" o "media" para evitar confusiones

**Resumen de cambios v2.4.28:**

- ✅ Al escoger un arma o poder aparece un campo con su daño por defecto
- ✅ Dicho campo es editable para modificar la tirada de ataque o defensa

**Resumen de cambios v2.4.29:**

- ✅ El campo de daño solo muestra valores como `1d8` o `2d6`, ocultando el tipo de daño
- ✅ También se rellena correctamente el daño de los poderes al seleccionarlos

**Resumen de cambios v2.4.30:**

- ✅ Los resultados extra por "crítico" se muestran en rojo dentro de la calculadora y el chat

**Resumen de cambios v2.4.31:**

- ✅ Nuevo menú de barras para editar estadísticas del token y controlar su visibilidad
- ✅ Las tiradas normales vuelven a mostrar todos los resultados

**Resumen de cambios v2.4.30:**

- ✅ Los menús de ataque y defensa muestran ahora todos los rasgos de las armas y poderes seleccionados (informativo)

**Resumen de cambios v2.4.48:**

- 🔧 `handleDragEnd` solo sincroniza los tokens si realmente cambian de posición

**Resumen de cambios v2.4.30:**

- ✅ Nueva casilla "Rangos de visión" en el mapa de batalla del máster
- ✅ Permite ocultar el contorno amarillo de visión de los tokens

**Resumen de cambios v2.4.30:**

- ✅ Los eventos de visibilidad de barras incluyen la página de origen
- ✅ Los cambios solo se aplican si corresponden a la página abierta, evitando sobrescritura entre escenas

- ✅ El máster puede seleccionar cualquier token como atacante sin fijar objetivo automáticamente
- ✅ El objetivo solo se fija al hacer clic sobre otro token, permitiendo cambiarlo fácilmente
- ✅ Prueba unitaria garantiza el funcionamiento correcto

**Resumen de cambios v2.4.31:**

- ✅ Los mensajes de ataque y defensa muestran el nombre del token si está definido
- ✅ Si el token no tiene nombre, se usa el del asset correspondiente

**Resumen de cambios v2.4.33:**

- ✅ Tras lanzar el ataque se crea una solicitud en la colección `attacks`
- ✅ El jugador objetivo o el máster reciben la notificación y abren la defensa
- ✅ Solo se activa para jugadores con el mapa abierto controlando un token
- ✅ Optimizado el listener para evitar conexiones repetidas a Firestore
- ✅ Suscripción estable para prevenir reconexiones al renderizar el mapa
- ✅ La defensa se resuelve automáticamente si nadie responde
- ✅ Si no hay armas o poderes disponibles, el defensor puede introducir un valor manual de defensa

**Resumen de cambios v2.4.35:**

- ✅ El daño se calcula como `floor(daño / atributo)` y se aplica primero a la postura, luego a la armadura y finalmente a la vida
- ✅ El daño restante no pasa a la siguiente estadística si quedan bloques disponibles en la actual
- ✅ Si la defensa supera al ataque se produce un contraataque automático
- ✅ Los mensajes de chat muestran tiradas, diferencia y bloques perdidos

**Resumen de cambios v2.4.36:**

- ✅ El icono de puerta tiene un área de clic más grande y visible
- ✅ Se cambia el cursor a puntero al pasar sobre el icono

**Resumen de cambios v2.4.37:**

- ✅ Los modales de Ataque y Defensa muestran el consumo de velocidad del arma o poder seleccionado

**Resumen de cambios v2.4.38:**

- ✅ Nuevos botones para restaurar o subir la ficha del jugador desde los ajustes del token

**Resumen de cambios v2.4.39:**

- ✅ Se elimina el botón "Actualizar ficha" manteniendo "Restaurar ficha" y "Subir cambios"

**Resumen de cambios v2.4.40:**

- ✅ El selector de ficha activa puede arrastrarse a cualquier posición de la pantalla

**Resumen de cambios v2.4.41:**

- ✅ Los modales de Ataque y Defensa guardan las estadísticas modificadas con `saveTokenSheet`
- ✅ Al mover un token se mantienen correctos la vida y demás recursos

**Resumen de cambios v2.4.42:**

- ✅ Restaurar la ficha de un jugador aplica valores predeterminados para que las barras sean visibles
- ✅ Las estadísticas pueden modificarse y guardarse sin problemas

**Resumen de cambios v2.4.43:**

- ✅ Las fichas restauradas se normalizan en el tablero para mostrar todas las barras

**Resumen de cambios v2.4.44:**

- ✅ Distintivo visible cuando un token pertenece al jugador actual
- ✅ Mensaje junto a "Restaurar ficha" y "Subir cambios" recordando la vinculación

**Resumen de cambios v2.4.45:**

- ✅ Las animaciones de daño se muestran tanto al atacante como al defensor
- ✅ La ventana de defensa se cierra automáticamente en todas las vistas al resolverse
- ✅ Se sincronizan las animaciones en navegadores distintos mediante Firestore

**Resumen de cambios v2.4.46:**

- ✅ Los modales de Ataque y Defensa cargan la ficha desde Firestore si no está en caché
- ✅ Se actualizan automáticamente al guardarse cualquier ficha

**Resumen de cambios v2.4.47:**

- 🛠️ Se corrigen las animaciones de daño para que todos los jugadores las vean en tiempo real

**Resumen de cambios v2.4.48:**

- Las modificaciones de tokens de los jugadores se fusionan con los datos actuales de Firebase para mantener los tokens de otros jugadores.

**Resumen de cambios v2.4.49:**

- Se cambia la frase de la animación: "¡Defensa perfecta!" por "¡Bloqueo perfecto!".

**Resumen de cambios v2.4.51:**

- Los tokens se tintan de rojo al recibir daño y el tinte se desvanece progresivamente.

**Resumen de cambios v2.4.52:**

- El tinte rojo solo se aplica cuando el token pierde vida, armadura o postura.

**Resumen de cambios v2.4.53:**

- El tinte rojo se desvanece siempre tras 7 segundos sin quedarse pillado.

**Resumen de cambios v2.4.54:**

- La animación del tinte rojo ahora es consistente.

**Resumen de cambios v2.4.55:**

- Debouncing reducido en el Mapa de Batalla para mover tokens y abrir puertas,
  mejorando la sincronización para máster y jugadores.

**Resumen de cambios v2.4.56:**

- El aviso "Vinculado a tu ficha" solo aparece tras usar "Restaurar ficha" en el token.

**Resumen de cambios v2.4.57:**

- "Subir cambios" ahora confirma antes de actualizar y avisa si la ficha no está enlazada.

**Resumen de cambios v2.4.59:**

- Redimensionado de tokens sin snapping hasta soltar, para un ajuste más cómodo.
  **Resumen de cambios v2.4.59:**

- La herramienta de mirilla ya no selecciona el token ni muestra el transformador de tamaño al hacer clic.

**Resumen de cambios v2.4.60:**

- Con la mirilla seleccionada puedes moverte por el escenario pulsando la rueda del ratón y arrastrando, sin usar la herramienta del cursor.

**Resumen de cambios v2.4.61:**

- Se corrige el desplazamiento del escenario con la mirilla activada usando la rueda del ratón.

**Resumen de cambios v2.4.62:**

- La regla se alinea correctamente con el cursor al usar el ajuste a la cuadrícula.

**Resumen de cambios v2.4.63:**

- Se restaura el ajuste de la regla al centro o a la esquina sin desfasar el cursor.
- El conteo de casillas es correcto en todas las direcciones y el texto se muestra desplazado para que no lo tape el ratón.

**Resumen de cambios v2.4.64:**

- El ajuste de la regla ahora desplaza la figura al centro o a la esquina de la cuadrcula en lugar de solo calcular la distancia.

**Resumen de cambios v2.4.65:**

- Los ataques ahora suman el dado del atributo si el arma tiene rasgos como `vigor`, `destreza`, `intelecto` o `voluntad`.
- Se indica visualmente el atributo aplicado y si está duplicado con `x2`.

**Resumen de cambios v2.4.66:**

- Las habilidades incluyen un campo de **rasgos** que se muestra en las tarjetas al equiparlas.

**Resumen de cambios v2.4.67:**

- Los poderes equipados de los tokens ahora incluyen correctamente sus **rasgos**.

**Resumen de cambios v2.4.68:**

- Durante la defensa también se aplican los **rasgos** del arma o poder elegido.

**Resumen de cambios v2.4.69:**

- Se implementa el rasgo **Crítico** que vuelve a tirar el dado de daño cuando
  muestra su valor máximo, acumulando cada nuevo resultado.

**Resumen de cambios v2.4.70:**

- Las armas y poderes ahora pueden consumir Ingenio (🔵).
  Al usarlos se resta de la estadística del atacante y se muestra una animación
  de daño en Ingenio con el color azul correspondiente.

**Resumen de cambios v2.4.71:**

- Las acciones de combate en el chat se resaltan también para los jugadores.

**Resumen de cambios v2.4.72:**

- Las armas y armaduras personalizadas pueden crearse, editarse y eliminarse directamente en la aplicación, guardándose en Firebase.
- El catálogo base sigue cargándose desde Google Sheets.

**Resumen de cambios v2.4.73:**

- Las fichas del mapa se sincronizan parcialmente enviando solo los tokens modificados.
- Las actualizaciones locales fusionan los cambios en lugar de reemplazar todo el arreglo.
  **Resumen de cambios v2.4.74:**

- Se añade prueba de movimiento concurrente de tokens para asegurar que ambas posiciones finales persisten sin revertirse.

**Resumen de cambios v2.4.75:**

- Ahora es posible desactivar los rasgos activos en los menús de ataque y defensa para que no afecten la tirada.

**Resumen de cambios v2.4.76:**

- Se reduce la intensidad mínima de la luz al 5% para transiciones más suaves entre zonas iluminadas.
- La luz tenue aplica ahora el 80% de la intensidad configurada, evitando contrastes irreales.
- La luz brillante emplea el 100% de la intensidad seleccionada para asegurar que nunca sea menos intensa que la tenue.

**Resumen de cambios v2.4.77:**

- Aplicar un estilo de texto guardado ya no reemplaza el contenido del cuadro y puede aplicarse a múltiples textos, manteniendo la opción de restablecer los cambios.

**Resumen de cambios v2.4.85:**

- ✅ Unificación de altura (h-[38px]) en todos los selectores principales del editor de cartas para alineación perfecta.

**Resumen de cambios v2.4.84:**

- ✅ Habilitado el modo de descripción dividida (Texto Principal + Narrativo) en cartas de arma cuando no se muestran rasgos, con cajas simétricas del mismo tamaño.

**Resumen de cambios v2.4.83:**

- ✅ Rediseño de las cajas divididas en trampas y habilidades para que el bloque Principal y el Narrativo tengan idéntico tamaño.

**Resumen de cambios v2.4.82:**

- ✅ Centrado y simplificación de los botones "Narrativo" y "Principal" eliminando la etiqueta de estilo para una estética minimalista.

**Resumen de cambios v2.4.81:**

- ✅ Rediseño estético del selector de estilo como grupo de botones bajo el área de texto para evitar roturas del encabezado.

**Resumen de cambios v2.4.80:**

- ✅ Selector de estilo Narrativo/Principal para descripciones únicas de cartas de arma, armadura y estado.

**Resumen de cambios v2.4.79:**

- ✅ El cuadro de texto principal de habilidad y trampa se expande hacia arriba ocupando el espacio del letrero cuando no se muestran rasgos.

**Resumen de cambios v2.4.78:**

- El constructor de minimapa permite seleccionar múltiples celdas y aplicar cambios de forma simultánea.

**Resumen de cambios v2.4.25:**

- ✅ El menú de ataque y defensa solo muestra armas o poderes al alcance
- ✅ Mensajes claros cuando no hay equipamiento o ningún arma puede utilizarse

**Resumen de cambios v2.4.26:**

- ✅ Los menús de ataque y defensa listan correctamente las armas y poderes equipados
- ✅ Se tiene en cuenta el alcance aún cuando proviene de valores como "Cuerpo a cuerpo" o "Media"
- ✅ Las tiradas utilizan el daño definido para cada arma o poder

**Resumen de cambios v2.4.27:**

- ✅ Los alcances se limitan a cinco categorías: Toque, Cercano, Intermedio, Lejano y Extremo
- ✅ Se eliminan sinónimos como "corto" o "media" para evitar confusiones

**Resumen de cambios v2.4.28:**

- ✅ Al escoger un arma o poder aparece un campo con su daño por defecto
- ✅ Dicho campo es editable para modificar la tirada de ataque o defensa

**Resumen de cambios v2.4.29:**

- ✅ El campo de daño solo muestra valores como `1d8` o `2d6`, ocultando el tipo de daño
- ✅ También se rellena correctamente el daño de los poderes al seleccionarlos

**Resumen de cambios v2.4.30:**

- Se evita que las actualizaciones de otros clientes disparen escrituras del máster.

**Resumen de cambios v2.4.31:**

- Los tokens del mapa se ordenan antes de guardarse para detectar cambios reales y evitar escrituras innecesarias.

**Resumen de cambios v2.4.32:**

- Debounce unificado a 20 ms para el guardado de tokens tanto de jugadores como del máster.

**Resumen de cambios v2.4.33:**

- Optimización del bloqueo de posiciones en el mapa usando un `Set` memoizado de celdas ocupadas por muros.

**Resumen de cambios v2.4.35:**

- Los tokens almacenados en el campo `tokens` se migran automáticamente a la subcolección `tokens` de cada página al iniciar la aplicación.
- Se incluye el script `scripts/migrateTokens.mjs` para ejecutar la migración en colecciones existentes.

**Resumen de cambios v2.4.34:**

- Los tokens controlados por el jugador conservan su posición local al sincronizarse, evitando guardados innecesarios.

**Resumen de cambios v2.4.36:**

- Las animaciones de daño duran ahora 10 s.
- Los números de daño duplican su tamaño para mayor legibilidad.

**Resumen de cambios v2.4.37:**

- El máster puede crear objetos de inventario personalizados con nombre, descripción, icono y color desde sus herramientas.
- Los formularios de creación de objetos personalizados usan la misma estética que los de poder, armadura o arma.
- Los objetos personalizados pueden buscarse, editarse y eliminarse desde las herramientas del máster.

**Resumen de cambios v2.4.38:**

- "Chatarra", "Remedio" y "Pólvora" se incluyen en el buscador de objetos personalizados.
- El formulario de objetos personalizados incorpora un selector de emojis optimizado para móvil.

**Resumen de cambios v2.4.39:**

- Se reemplazó la dependencia del selector de emojis por una compatible con React 19 para evitar errores de instalación.

**Resumen de cambios v2.4.40:**

- El formulario de objetos personalizados permite seleccionar iconos SVG de la librería Lucide.

**Resumen de cambios v2.4.41:**

- Corrección del selector de iconos Lucide evitando el error `iconNode is undefined` al abrirlo.

**Resumen de cambios v2.4.42:**

- Los objetos de inventario personalizados se guardan en Firebase y se comparten entre dispositivos.

**Resumen de cambios v2.4.43:**

- "Comida" aparece entre los objetos predeterminados del gestor de objetos personalizados.

**Resumen de cambios v2.4.44:**

- El editor de color para objetos de inventario personalizados permite ingresar códigos hexadecimales.

**Resumen de cambios v2.4.45:**

- Las imágenes personalizadas de los objetos de inventario ya no pueden arrastrarse accidentalmente al moverlos.

**Resumen de cambios v2.4.46:**

- Los cuadros del inventario ahora tiñen su borde con el color de los objetos personalizados.

**Resumen de cambios v2.4.47:**

- Los tooltips de los objetos del inventario se muestran por encima del formulario de búsqueda.

**Resumen de cambios v2.4.48:**

- Los objetos personalizados del inventario incluyen el mismo efecto de degradado animado y brillo pulsante que los objetos predeterminados.

**Resumen de cambios v2.4.49:**

- Los objetos "Chatarra", "Comida", "Remedio" y "Pólvora" dejan de cargarse por defecto; ahora pueden editarse o eliminarse sin reaparecer.

**Resumen de cambios v2.4.50:**

- La vista de enemigos permite buscar por nombre o descripción y ordenar las fichas alfabéticamente o por nivel.

**Resumen de cambios v2.4.51:**

- Las fichas de enemigos ocupan toda la pantalla en móviles y permiten desplazarse cuando el contenido supera la altura.

**Resumen de cambios v2.4.52:**

- El constructor de minimapas permite guardar presets de estilo de celda y aplicarlos rápidamente desde una barra dedicada.

**Resumen de cambios v2.4.53:**

- Los cuadros del minimapa pueden restablecer su estilo al predeterminado.

**Resumen de cambios v2.4.54:**

- Activar "Editar forma" selecciona todas las celdas para aplicar estilos globales.
- Los botones "+" del minimapa ya no quedan flotando tras eliminar celdas adyacentes.
- Se pueden guardar cuadrantes completos con título y cargarlos desde el constructor.

**Resumen de cambios v2.4.55:**

- Guardar o cargar cuadrantes ya no requiere tener celdas seleccionadas.
- Los cuadrantes guardados muestran una mini previsualización para su identificación.

**Resumen de cambios v2.4.56:**

- El constructor de minimapas permite hacer zoom y desplazarse con rueda del ratón o gestos táctiles y añade un botón "Reset" para volver a la vista inicial.

**Resumen de cambios v2.4.57:**

- Las anotaciones del minimapa se guardan en Firebase y siempre se muestran sobre el cuadrante.
- Se elimina el selector de capas para las anotaciones.
- Se añaden efectos de celda (brillo o pulso) con color personalizable para destacar cuadros específicos.

**Resumen de cambios v2.4.59:**

- El texto de las anotaciones del minimapa se muestra centrado.
- Nuevo efecto de celda "Destellos" con pequeñas partículas brillantes animadas.
- La selección de celdas con efectos visuales se visualiza correctamente.
- Los efectos de celdas no seleccionadas ya no se recortan por superposición con otras celdas.

**Resumen de cambios v2.4.58:**

- El minimapa identifica el cuadrante cargado y permite guardar cambios, duplicar o eliminar cuadrantes.
- Seleccionar un color de brillo ya no deselecciona la celda activa.
- Los efectos de celda se muestran completos sobre las celdas adyacentes.
- Nuevos efectos visuales disponibles: rebote, giro y temblor.

**Resumen de cambios v2.4.60:**

- Tras cargar un cuadrante guardado, el constructor de minimapas ofrece un botón para volver al cuadrante predeterminado.

**Resumen de cambios v2.4.79:**

- Se elimina la visualización del nivel y contadores de equipo superpuestos al abrir una ficha de jugador.

**Resumen de cambios v2.4.80:**

- Las ventanas de ataque y defensa se cierran automáticamente tras resolver las tiradas para no bloquear la animación de daño.

**Resumen de cambios v2.4.81:**

- Se normalizan los identificadores de tokens como cadenas para evitar desincronizaciones y errores al eliminar.

**Resumen de cambios v2.4.82:**

- Corrección: al asignar un token a un jugador, se normaliza el nombre para evitar mensajes de "Acceso Denegado" en el mapa de batalla.

**Resumen de cambios v2.4.83:**

- Duración de las animaciones de daño centralizada en `DAMAGE_ANIMATION_MS` (8 s).

**Resumen de cambios v2.4.84:**

- Las animaciones de daño gestionan su opacidad de forma local sin alterar los tokens, evitando desincronizaciones durante la animación.

**Resumen de cambios v2.4.85:**

- La animación de daño utiliza ahora un `Konva.Tween` que desvanece el tinte del token de 0.5 a 0 en `DAMAGE_ANIMATION_MS`, reemplazando el `requestAnimationFrame` manual.

**Resumen de cambios v2.4.86:**

- La sincronización del minimapa vuelve a ser inmediata: los cuadrantes actualizan su cuadrícula, estilo y casilla de origen en todos los dispositivos sin recargar manualmente.

## 🔄 Historial de cambios previos

<details>
<summary>Ver historial completo de mejoras anteriores</summary>

- Cálculo de carga física y mental con visualización de iconos
- Edición y eliminación de recursos dinámicos con validaciones
- Tooltips explicativos editables adaptados a móviles
- Mejoras de estilo y responsividad con Tailwind
- Interfaz de equipamiento mejorada
- Gestión de poderes creados en Firebase
- Sección de Claves con contador de usos personalizable
- Inventario modular con arrastrar y soltar
- Selector de estados con iconos para efectos activos
- Persistencia completa en Firestore
- Soporte de arrastre en dispositivos móviles
- Glosario configurable con palabras destacadas
- Sistema de slots con animaciones y efectos visuales
- Marcas de agua en tarjetas de equipo
- Efectos de gradiente animado y brillo pulsante

</details>

## 📌 Lógica de Versionado

Se sigue una numeración basada en [Semantic Versioning](https://semver.org/lang/es/). Las actualizaciones de **parche** (2.1.x) corrigen errores y ajustes menores. Las de **minor** (2.x.0) agregan funcionalidades notables sin romper compatibilidad. Un cambio mayor se reserva para modificaciones que alteran significativamente el comportamiento existente.

## 📗 Project Notes

- Token sheets are cached client-side. Listener subscriptions depend only on the set of sheet IDs so moving a token no longer recreates them or triggers repeated Firestore requests.
- Restoring a player sheet no longer overwrites the token sheet ID, ensuring edits persist.
- Enemy tokens automatically clone their template the first time they appear if the token sheet doesn't exist, preserving life and resources across browsers.
- Tokens loaded without a `tokenSheetId` now generate one automatically and persist to Firestore. If the update fails, the original token data is kept to avoid losing sheet changes.
- Token sheets always include basic attributes so they can be edited even if missing in stored data.
- Saving a token sheet now replaces the Firestore document, removing deleted statistics or equipment.
- Realtime listeners only update the local cache instead of rewriting Firestore, ensuring edits persist across browsers.
- Player page listener ignores pending writes to avoid oscillations while Firestore transactions complete.

## 🤝 Contribución

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/nueva-caracteristica`)
3. Commit tus cambios (`git commit -m 'Añadir nueva característica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

---

**Desarrollado con ❤️ para la comunidad de rol**

---

## Novedades: Minimapa responsive (v2.4.43)

- Nuevo constructor de Minimapa en modo Máster.
- Iconos personalizados y presets de estilo se sincronizan ahora a través del documento `minimapSettings/customization` en Firestore para que máster y jugadores compartan los mismos recursos visuales.
- Catálogo compartido con opción para eliminar iconos personalizados subidos; los cambios se reflejan al instante en Firestore.
- Guardado protegido: aviso persistente de cambios sin guardar y confirmación antes de cambiar o eliminar cuadrantes activos.
- Agrega celdas desde la periferia con botones cuadrados de borde discontinuo y “+”, ahora con mayor separación del cuadrante para evitar solapes visuales. Al pasar el ratón, se resaltan en verde.
- Agrega celdas individuales en huecos adyacentes a celdas activas mediante “+” interno.
- Elimina celdas de forma intuitiva: botón “−” en la celda seleccionada o modo “Editar forma”. En móvil, mantener pulsado sobre una celda activa para eliminarla.
- Control de escala: Auto‑ajustar (por defecto en móvil) evita romper el responsive cuando crece el número de celdas; disponible control de Zoom manual.
- Nuevo modo “Mover mapa”: activa el toggle dedicado o mantén dos dedos sobre el minimapa para arrastrarlo sin editar celdas; desactívalo para volver al modo de edición.
- Nuevo toggle “Modo legible”: engrosa temporalmente las líneas del grid para mejorar la lectura en móviles o a escalas bajas.
- Buscadores de emojis y Lucide con listado completo de iconos cargados localmente.
- Nueva categoría «Recursos» que añade al selector los iconos de objetos personalizados del inventario creados desde las herramientas de máster.
- Permisos de cuadrantes: el máster puede asignar cuadrantes a jugadores desde la sección «Permisos» y estos aparecen destacados como compartidos y de solo lectura en sus listas.
- Aviso contextual para jugadores al abrir cuadrantes de otros jugadores: destaca con su color quién es el autor y que no podrán editarlo ni eliminarlo hasta recibir permisos, además de mostrar una alerta fija sobre el lienzo con esa información en modo solo lectura.
- Los jugadores pueden añadir anotaciones en cuadrantes compartidos; el máster las ve con un distintivo y sus propias notas permanecen ocultas para los jugadores.
- Nuevo modo explorador para jugadores en cuadrantes compartidos: empiezan en la casilla de origen, ven las adyacentes como incógnitas y pueden descubrir el cuadrante de forma progresiva.
- Estilo rápido «Origen» exclusivo del máster para marcar la casilla de inicio con una flecha orientable (arriba, abajo, izquierda o derecha).
- Botón de eliminación de celdas sin fondo, solo la “X” roja.
- Selección múltiple de celdas para editar o eliminar varias a la vez.
- Selectores de color con opción de introducir valores HEX personalizados.
- Ajustes de interfaz en móviles: los paneles se apilan en una sola columna sin desplazamiento horizontal y el cuadrante gana altura útil para facilitar la interacción táctil.
- Detección automática del modo móvil con controles superiores simplificados; se retiraron los botones PC/Móvil y el botón de regreso destaca en pantallas pequeñas.

Guía rápida: ver `docs/Minimapa.md`.

## 🐛 Correcciones

- Se corrigió un fallo en el constructor de minimapas donde `selectedCell` no estaba definido al aplicar presets o eliminar celdas.
- Se blindó la tienda contra compras simultáneas restando el oro dentro de una transacción de Firestore, evitando que varios jugadores gasten el mismo saldo.
- Se evitó que tras una compra transaccional se enviara una escritura adicional con una configuración obsoleta de la tienda, conservando las deducciones de oro realizadas en paralelo.
- Se corrigió la sincronización de cuadrantes del minimapa para que todos los dispositivos y navegadores compartan siempre la misma lista guardada a través de Firestore.
- Se compactó el guardado de cuadrantes del minimapa en Firestore para centralizar los datos y que se carguen iguales en cualquier navegador o dispositivo.
- Se solucionó que el aviso de cambios sin guardar del minimapa siguiera apareciendo después de guardar cuadrantes o ajustar la flecha de origen.
- Se restableció el estado de cambios sin guardar tras recibir actualizaciones remotas, evitando que los cuadrantes compartidos perdieran estilos u origen al recargarlos.
- Se corrigió la carga de cuadrantes del minimapa cuando Firestore devolvía la cuadrícula como objeto en lugar de matriz, evitando que se reiniciara tras guardar y recargar.
- Se evitó que al reconstruir cuadrículas del minimapa desde Firestore se perdieran estilos, iconos y exploración al compartir un cuadrante con jugadores.
- Se optimizó la edición de celdas del minimapa en móvil apilando los controles de estilo y ajustando el auto-ajuste para evitar que el cuadrante se recorte.
- Se solucionó un error en el mapa de batalla que provocaba un fallo al inicializar `syncManager` antes de su declaración.
- Corregido error al aplicar presets de estilo en el minimapa que provocaba "next[r] is undefined".
- Se corrigió un error de compilación causado por un corchete faltante en `MinimapBuilder.jsx`.
- Se mejoró el efecto de destellos del minimapa con trayectorias y tamaños aleatorios para cada partícula.
- El constructor de minimapas vuelve a mostrar y guardar cuadrantes aunque la sincronización con Firestore falle, guardando una copia local como respaldo.
- Se intensificó el efecto de destellos del minimapa con más partículas, rotación y resplandor para hacerlo más espectacular.
- Se corrigió un fallo al abrir el mapa de batalla como jugador que generaba "enemy is not defined" cargando ahora los datos de enemigos.
- Se añadió una verificación adicional en la hoja de fichas de tokens para evitar referencias a enemigos inexistentes en el mapa de batalla de jugadores.
- Mejora de sincronización de tokens en el mapa de batalla: los cambios remotos se fusionan con el estado local respetando modificaciones pendientes y reflejando eliminaciones.
- Se corrigió un problema donde la eliminación de tokens por jugadores no se reflejaba en el mapa del máster.
- El modal de resultado/reaction log de combate ahora queda limitado al alto del viewport en móvil, con cuerpo scrollable y botón de confirmación siempre accesible como en el modal normal de reacción.
- Se reforzó la sincronización de `damageEvents` con `clientTimestamp` estable y un listener más tolerante, evitando que algunas animaciones de daño se perdieran de forma intermitente en clientes lentos o móviles.
- El HUD de combate vuelve a mostrar solo tres acciones principales (`Atacar`, `Correr`, `Esquivar`) repartidas a ancho completo, y las secciones `Clase` y `Objetos` ya no muestran iconos para mantener el texto centrado.
- En el inspector, el equipamiento vuelve a ordenarse con las armas al principio y las cards de armadura ya no muestran la línea de `Coste` aunque el item traiga ese dato.
- El sistema de armaduras vuelve a sincronizar automáticamente los bloques de armadura del token o ficha al equipar, desequipar o cambiar de armadura, respetando cambios manuales mientras no cambie la armadura activa.
- Los rasgos de una armadura equipada ahora pueden anular rasgos del arma atacante en el flujo de combate, y los modales muestran de forma explícita qué rasgos han quedado anulados por la armadura activa.
- La CD de `Armadura` ahora depende de los rasgos de la armadura equipada: por defecto usa `Vigor`, pero si la armadura lleva `Destreza`, `Intelecto` o `Voluntad`, el umbral y el `Dx` visible del inspector pasan a usar ese atributo.
- Las animaciones de daño del canvas ya no se pierden si el evento entra justo tras una recarga: los popups esperan localmente hasta que el token y el stage estén listos antes de consumirse.
- Los movimientos remotos de tokens en el tablero ya no se teletransportan: ahora los demás clientes ven un desplazamiento interpolado hasta la nueva celda, mientras el cliente que mueve el token mantiene su control inmediato.
- En `CanvasSection` los tokens del tablero SVG también animan su desplazamiento remoto entre la posición anterior y la nueva, sin meter inercia al cliente que está arrastrando la ficha.
- En el modal de reacción del canvas SVG, `Parar` ahora exige la misma diferencia de velocidad que `Evadir` (`V.Diff <= 1`), por lo que ambas reacciones quedan bloqueadas bajo la misma regla.
- Se añadió el rasgo `Derribo` al combate del canvas SVG: si un golpe hace perder al menos 1 bloque de `Postura`, quita automáticamente 1 bloque extra de `Postura`, y el rasgo también puede activarse desde los modificadores compartidos de ataque y parada.
- El modificador visual de `Derribo` en el panel compartido usa icono de martillo y acento verde para distinguirlo del resto de rasgos especiales.
- El rasgo `Crítico` del panel compartido de modificadores ahora usa paleta roja para alinearse con el resto de indicadores ofensivos del combate.
- Se actualiza el rasgo `Hendir` en el combate del canvas SVG: si un golpe hace perder al menos 1 bloque de `Postura`, fuerza 1 bloque de `Armadura`; si hace perder al menos 1 bloque de `Armadura`, fuerza 1 bloque adicional de `Armadura`, aplicándose solo una vez por ataque o parada.
- El resultado de combate y el registro lateral del canvas SVG ahora muestran también los rasgos efectivos usados en el ataque y en la parada, con la misma estética discreta del resto del log para facilitar la lectura de cada resolución.
- En el registro lateral del canvas SVG, la línea de rasgos se compactó para alinearse con `usando ...`, y las pérdidas de `Postura` o `Armadura` ahora separan la pérdida natural de la pérdida adicional causada por `Derribo`, `Hendir` u otros rasgos usando un bloque visual independiente.
- El rasgo ofensivo de postura pasa a mostrarse como `Derribo` en los modificadores y vistas de combate, manteniendo compatibilidad con armas o datos antiguos que todavía lo guarden como `Derribado` o `Derribar`.
- Las animaciones de daño del canvas SVG ya no se pierden si se tarda en confirmar el resultado de combate: el `combat_log` refresca su `clientTimestamp` justo al escribirse, evitando que el filtro de recencia descarte impactos válidos por usar una marca antigua de la resolución previa.
- El panel de modificadores ya no escala en altura al crecer la lista de rasgos: mantiene accesos rápidos visibles y mueve el catálogo completo a un selector overlay con grid táctil, más limpio en móvil y preparado para futuros rasgos.
- El selector completo de rasgos se renderiza ahora en un portal sobre `document.body`, evitando que el modal de combate lo recorte o lo deje semitapado cuando se usa dentro del selector de arma, especialmente en móvil.
- Los microindicadores de atributo en la selección de ataque estabilizan su alineación y `line-height`, evitando que algunas letras queden recortadas en ciertos navegadores o escalas sin cambiar el diseño visual actual.
- En las paradas del canvas SVG, el contraataque ya no depende de comparar un arma con otra, sino de la distancia real entre tokens capturada en el mapa: si el arma defensiva no llega a esa distancia, la parada sigue anulando el daño, pero no devuelve golpe y el resultado del reaction lo explica con esa distancia.
- Cuando una parada anula el golpe pero no puede devolver daño por falta de alcance, la animación del canvas SVG ya no usa `Bloqueo Perfecto`: ahora muestra `Parada sin contraataque` para que el motivo quede claro también en pantalla.
- Las animaciones del canvas SVG ahora secuencian mejor los resultados compuestos: `¡Contraataque!` y `¡Resiste!` aparecen primero, y el daño o los bloques perdidos esperan `1.5s` antes de entrar para evitar solapes visuales.
- Corregida la distancia usada por la restricción de contraataque en paradas del canvas SVG: el `combat_event` ahora guarda exactamente la misma distancia en celdas que muestra el selector de ataque del HUD, evitando falsos positivos donde armas de `Toque` podían devolver golpe a 2 casillas.
- El estado `Derribado` ya condiciona el flujo completo del canvas SVG: si un token se queda sin `Postura` o ya estaba a `0` y pierde `Armadura`/`Vida`, cae derribado; mientras siga así no puede mover ficha en combate ni usar acciones distintas de `Levantarse`, y los ataques entrantes solo le permiten `Recibir golpe`.
- En el HUD de combate, `Correr` se sustituye por `Levantarse`: solo se habilita si el token está derribado, cuesta `1` de velocidad y, al finalizar turno, elimina `derribado` y recupera la `Postura` al máximo.
- Las animaciones flotantes del canvas SVG ya distinguen cuándo un objetivo cae `Derribado`: el `combat_log` guarda el estado recién aplicado y el popup aparece al final de la secuencia, usando el color real del estado y sin cortarse antes aunque haya varios bloques escalonados.
- La condición de `Derribado` en el canvas SVG ya no se infiere por tener `Postura` a `0` manualmente: ahora solo cuenta si el estado `derribado` está realmente aplicado, mientras que el combate sigue pudiendo añadirlo automáticamente cuando corresponde por daño.
- El popup final de `Derribado` ya no espera a que termine de desvanecerse el último bloque perdido: ahora se encadena aproximadamente `1.5s` después del último bloque lanzado, manteniendo la secuencia visual sin ese retraso extra.
- Se añadió el rasgo `Conmocionante`: si un golpe derriba al objetivo, aplica el estado alternativo `Conmocionado` en lugar de `Derribado`, usa el mismo color índigo claro en animación/sidebar, no puede ponerse manualmente y `Levantarse` pasa a costar `2` de velocidad en ese caso.
- En el inspector del token, cuando la ficha está `Conmocionada`, la casilla de `Derribado` se reutiliza visualmente para mostrar `Conmocionado` activo; al desaparecer ese estado, la casilla vuelve a verse como `Derribado`.
- El modificador `Conmocionante` del panel compartido ahora usa el icono de flecha hacia abajo, alineado con la iconografía del estado de caída.

- Rasgo `Fluida` integrado en el canvas SVG: encadena descuentos de `-1` de velocidad contra el mismo objetivo y con la misma arma, también durante `Parar`; se rompe al cambiar de objetivo, cambiar de arma, al ser parado por completo o al realizar otra acción, y nunca baja el coste real por debajo de `1`.
- `Fluida` como modificador manual ya no entra en esa cadena automática: solo abarata este uso puntual en `-1` de velocidad si el arma cuesta más de `1`, mientras que la `Fluida` nativa del arma sigue conservando toda la lógica automática ya programada.
- La resolución de combate del canvas SVG ahora protege mejor los eventos pendientes: si una parada falla al resolverse, el evento vuelve a estado pendiente en vez de quedarse bloqueado en procesamiento.
- La confirmación de reacciones del canvas SVG ahora serializa el payload antes de guardarlo en Firestore y ya no silencia errores al enviar la reacción, evitando bloqueos de `Procesando...` al parar con ciertas armas.
- La configuración de mapas finitos del canvas SVG añade un modo `Mantener tamaño total`: al retocar columnas, filas o tamaño de celda, el sistema reajusta automáticamente el valor complementario para conservar el ancho y alto globales del tablero.
- Cuando cambia el tamaño de celda en el canvas SVG, los elementos con `snap` (tokens, áreas y muros ajustados a rejilla) ahora se recalculan también en coordenadas de celda para no quedar desalineados ni ocupar varias casillas por error.
- En mapas finitos del canvas SVG, las casillas se mantienen cuadradas de forma interna para evitar rejillas rectangulares que desajusten visualmente los tokens, y el `snap` toma como origen real la esquina del mapa finito en vez del origen global del mundo.
- En mapas finitos, `columnas` y `filas` se fuerzan a valores enteros para evitar que aparezcan medias casillas o celdas cortadas en la periferia del tablero.
- En mapas con imagen de fondo del canvas SVG, la calibración de la rejilla ya no recorta la imagen: el fondo conserva siempre su tamaño real, la grid se ajusta encima con casillas completas y el sobrante queda fuera de la rejilla en vez de generar medias celdas.
- Al recalibrar la grid de un mapa con fondo en el canvas SVG, ya no se recolocan automáticamente los items existentes, evitando que muros y luces se desplacen mientras ajustas la rejilla sobre la imagen.
- La calibración de mapas con fondo del canvas SVG ahora “encaja” siempre en combinaciones exactas de casillas cuadradas que cubren toda la imagen: al cambiar columnas, filas o escala, el sistema salta al preset compatible más cercano para evitar que la grid se despegue del fondo.
- Los mapas con fondo del canvas SVG añaden una barra de densidad de casillas debajo de columnas y filas: permite recorrer visualmente los presets exactos válidos del fondo, desde menos casillas grandes hasta más casillas pequeñas, sin perder el ajuste correcto sobre la imagen.
- La barra de `Velocidad` del inspector mantiene el mismo concepto de casillas, pero ahora resume el exceso con un acumulado `+N` y deja siempre solo 10 casillas visibles para que valores sintéticos muy altos no rompan el layout.
- Las imágenes de equipamiento cargadas desde Firebase en el canvas SVG ya no muestran texto feo mientras llegan: las cards del inspector usan un loader visual oscuro/dorado y solo revelan la imagen cuando termina de cargar.
- Se añadió el rasgo `Sangrado` al combate del canvas SVG y a los modificadores: si un golpe o contraataque hace perder al menos 1 bloque de `Vida`, aplica automáticamente el estado `Sangrado` al objetivo y dispara la animación final del estado con su color rojo propio.
- Cuando una misma resolución aplica varios estados a la vez, las animaciones finales del canvas SVG ya no saltan superpuestas: `Derribado`/`Conmocionado` salen primero y los siguientes estados, como `Sangrado`, se encadenan con `1.5s` de separación.
- Mientras un token esté `Sangrando` en modo combate, cada punto real de velocidad gastado le hace perder automáticamente 1 bloque de `Vida`: ocurre al finalizar turno, al cerrar reacciones y también cuando el máster desplaza fichas directamente en combate, mostrando el popup flotante de vida perdida.
- `FloatingCombatEffects` ya renderiza también pérdidas puras de bloques sin `damage` numérico, así que el drenaje automático de `Vida` por `Sangrado` muestra correctamente su `-X Vida` aunque venga solo del gasto de velocidad.
- En las paradas, la pérdida automática de vida por `Sangrado` ya forma parte de la secuencia principal del resultado: aparece después del daño/resiste/contraataque y antes de los estados, sin quedar tapada por la reacción.
- Corregido un fallo en esa secuencia integrada de `Sangrado`: el tramo de vida automática ya no reutiliza por error los bloques del impacto principal, así que se muestra como `Vida` y no como `Postura`.
- Refinada la secuencia visual de `FloatingCombatEffects`: las intros de resultado como `Resiste`, `Bloqueo Perfecto`, `Parada sin contraataque` y `Evasión` siempre salen primero y el resto del daño/bloques arranca `1.5s` después; además, el drenaje por `Sangrado` tras una reacción usa el mismo estilo visual de daño pero con etiqueta `Sangrado`, justo antes de los estados finales, y la vida útil de las secuencias largas se amplió para que no se corte la última animación.
- Corregido el render del contraataque en `FloatingCombatEffects`: los bloques y estados devueltos al atacante ya no se duplican visualmente sobre el defensor al resolver una parada ganadora.
- El HUD principal del combate en el canvas SVG sustituye `Esquivar` por `Controlar`: por ahora permite preparar `Controlar Sangrado` con coste `1`, y cada uso reduce en `1` la vida perdida automáticamente por `Sangrado` al confirmar el turno.
- Las animaciones de drenaje por `Sangrado` integradas en `combat_log` vuelven a mostrarse para todos los clientes activos del canvas, de modo que el resto de jugadores y el máster también ven ese tick automático sobre la ficha afectada.
- Corregido un bug grave del arrastre en modo combate para jugadores en el canvas SVG: si una ficha ya tenía movimiento pendiente, el nuevo drag toma ahora como base la posición visual pendiente real y la línea/ghost del arrastre usa ese mismo punto de partida, evitando saltos erráticos y conectores absurdos.
- Refinado el remanente visual del drag en combate para jugadores: la base matemática del arrastre sigue la posición pendiente actual, pero el ghost y la línea conservan un ancla visual fija en la casilla inicial del turno para no parpadear ni desplazarse mientras arrastras.
- Corregida la interrupción remota del movimiento previsto en vista jugador: si el máster mueve esa ficha, el snapshot deja de preservar la posición local en ese mismo ciclo y el token del jugador se actualiza inmediatamente a la nueva posición remota.
- El remanente visual del drag en combate ya no vuelve a cargar la imagen del token al arrancar el arrastre: el ghost reutiliza la textura ya resuelta del token mediante `background-image`, evitando retardos visibles al aparecer.
- Corregido un bug intermitente al devolver una ficha a su casilla inicial y soltarla en combate: `handleMouseUp` ya no cierra el drag con una posición local obsoleta, sino con la posición real del puntero al soltar, evitando que el token recupere una posición pendiente vieja y que la línea del remanente apunte fuera de sitio.
- Blindado el estado pendiente del movimiento en el canvas SVG: si `pendingTurnState` llega con coordenadas inválidas o nulas, se limpia automáticamente y deja de alimentar el ghost, la línea y la proyección local del token, evitando conectores disparados hacia la esquina superior izquierda al recargar o volver a seleccionar la ficha.
- El drenaje automático de `Sangrado` por gasto de velocidad en el canvas SVG ya no se queda en local: los ticks visuales de vida perdida viajan ahora por un canal compartido de efectos sincronizados del escenario, de modo que todos los clientes activos ven la misma animación aunque el token afectado pertenezca al máster u a otro jugador.
- El HUD de `Clase` del canvas SVG añade la habilidad base `Barrido`: requiere un arma a `Toque` con coste `2+`, cuesta el arma `+1🟡` y permite elegir un frente de tres casillas contiguas alrededor del token para preparar el golpe.
- `Barrido` usa una sola tirada de ataque compartida para todos los objetivos dentro del frente elegido y la compara por separado contra la reacción de cada objetivo, sin activar los rasgos especiales del arma; solo conserva el daño base y los dados de atributo propios del arma.
- El canvas SVG muestra una plantilla visual de `Barrido` alrededor del token atacante para elegir el lado del golpe también desde móvil, y los logs/reactions distinguen ya cuándo el ataque entrante viene de `Barrido`.
- La pestaña `Clase` del HUD de combate del canvas SVG reserva por ahora tres ranuras visuales estables: `Barrido` en el centro y dos placeholders laterales desactivados para futuras habilidades.
- La plantilla de `Barrido` absorbe ya el gesto dentro de sus 3 casillas y del botón de cancelación, evitando que se seleccione una ficha subyacente o se cancele la habilidad al pulsar sobre el propio frente de barrido.
- El selector de `Barrido` simplifica su cancelación a una `X` flotante con la misma estética que los controles del token, para que no quede tapada por la propia plantilla de área.
- La `X` y la propia plantilla de `Barrido` se renderizan ahora en la misma capa visual del contenido del canvas, con la `X` centrada sobre el token atacante para que no destaque por encima de luces o niebla respecto a los demás controles flotantes.
- La plantilla de área de `Barrido` adopta el mismo lenguaje visual que el feedback de casilla bloqueada: celdas rojas con borde discontinuo, una `X` interior y brillo suave al pasar por encima.
- El selector de ataque y el selector de `Barrido` reutilizan ya un loader visual para las miniaturas de arma: la imagen queda oculta hasta `onLoad` y ya no aparece el nombre/alt del archivo mientras carga una imagen remota.
- El selector de `Barrido` usa ya exactamente el mismo resolvedor de imágenes que el selector de ataque normal, así que las armas con arte local del proyecto y las imágenes remotas cargan igual en ambos paneles, con el mismo loader.
- `Controlar Sangrado` ya no solo compensa su propio coste al cerrar turno: su gasto de velocidad queda fuera del cálculo del drenaje y, además, cada uso sigue mitigando `1` tick adicional de `Sangrado` sobre el resto de velocidad gastada ese turno.
- Las armas del catálogo con daño base `0` o `1d0` dejan de caer al fallback de `1d20`: el canvas SVG las resuelve ya como “sin dado base”, de modo que la tirada usa solo los modificadores y dados de atributo que realmente tenga el arma.
- Se añade `Sin guardia` como rasgo negativo al sistema de combate del canvas SVG: aparece en el panel de modificadores, se refleja en logs/resultados y bloquea el uso de `Parar` con cualquier arma que lo tenga, tanto de base como añadido manualmente.
- Se añade `Perforante` al combate del canvas SVG y al panel de modificadores: si el ataque reduce al menos 1 bloque de la capa activa del objetivo, fuerza 1 bloque adicional sobre la siguiente capa disponible una sola vez por ataque.
- La animacion de combate del canvas SVG muestra ahora `Perforante` como un flyoff propio del rasgo, distinguiendo si el bloque adicional afecto a `Armadura` o a `Vida`.
- Se añade el rasgo/disparador `Ralentizado`: si un ataque o parada con ese rasgo reduce al menos 1 bloque del objetivo, su velocidad aumenta en 1 sin aplicar un estado persistente.
- La animacion de combate del canvas SVG muestra el disparo de `Ralentizado` con un flyoff propio `+1 Velocidad`, y el registro del inspector lo resume como resultado mecánico del intercambio.
- Se añade el rasgo/disparador `Empuje`: si un ataque o parada con ese rasgo reduce al menos 1 bloque, desplaza al objetivo 1 casilla alejándolo del golpe sin aumentar su velocidad; respeta muros, fichas grandes y ocupación de `Duelo`/`Formación`, y muestra su flyoff propio.
- Las anulaciones por armadura activa normalizan alias de rasgos como `Derribado`/`Derribo`, `Penetrante`/`Perforante`, `Ralentizar`/`Ralentizado`, `Empujar`/`Empuje` y tambien se aplican por objetivo en `Barrido`.
- En el `CombatReactionModal`, los modificadores manuales de daño para `Parar` se aplican por defecto solo a la parada que se está añadiendo; el modal añade un selector táctil para extenderlos explícitamente a todas las paradas o a las paradas con la misma arma, y los dados extra se guardan como tiradas individuales para no mostrar totales condensados dentro de un único dado.
- El parser de fórmulas de dados ya no interpreta el coeficiente de términos como `+1d10` como si fuera también un modificador plano `+1`, evitando que las fórmulas separadas por dados individuales inflen el total.
- La grid del canvas SVG pasa a un estándar visual base de `12x8` con casilla objetivo `256x256`: los escenarios nuevos arrancan ya en finito con esa métrica, y los mapas con fondo se recalibran automáticamente a la combinación cuadrada más cercana para que la sensación entre mapas siga siendo consistente aunque cambie la resolución original.
- Los campos de `Columnas`, `Filas`, `Ancho` y `Alto` de la configuración de grid dejan de forzar el número en cada tecla; ahora usan un borrador editable y aplican el cambio solo al confirmar, evitando que el valor se reescriba mientras se borra o se teclea.
- El combate táctico del canvas SVG pasa a leer alianzas por `controlledBy` compartido y permite excepciones con `teamId`, editable solo por el máster desde el inspector; si un token tiene `teamId`, ese valor prevalece sobre `controlledBy` para decidir aliados/enemigos.
- Los tokens nuevos de combate nacen ya como fichas compactas de media casilla (`0.5x0.5`), permitiendo `Duelo` o `Formación` de hasta 2 ocupantes por casilla; las fichas grandes de `1x1` siguen ocupando la casilla completa y bloquean compartirla.
- En combate, el render del canvas SVG separa visualmente los 2 ocupantes de una misma casilla, el movimiento ya bloquea entradas inválidas en casillas llenas y `Evadir` queda deshabilitado si el defensor está en `Duelo`.
- El reparto visual de `Duelo` y `Formación` en una casilla compartida se ancla ahora por la derecha como posición base, manteniendo la separación lateral entre los 2 ocupantes.
- Los alcances del HUD de combate SVG se reinterpretan como `Toque = misma casilla`, `Cercano = misma o adyacente`, `Intermedio = 2`, `Lejano = 3` y `Extremo = ilimitado`, manteniendo que todos los alcances pueden golpear también a `Toque`.
- Las armas a `Toque` del canvas SVG pueden golpear también a cualquier ficha grande que no pueda compartir casilla desde una casilla adyacente, aunque no pueda formarse `Duelo` por tamaño; esa misma excepción se respeta también al resolver un contraataque por `Parar`.
- El `snap` del canvas SVG separa ya el centrado en celda del ajuste a rejilla: las fichas de combate compactas siguen centradas dentro de su casilla, pero muros, luces y otros elementos especiales vuelven a alinearse como antes sin desplazarse al centro.
- Las fichas pequenas del canvas SVG, entendidas como menores de `0.5x0.5` casillas, mantienen la excepcion tactica de poder `Evadir` incluso estando en `Duelo`; las fichas normales siguen pudiendo solo `Parar` o `Recibir`.
- El `CombatReactionModal` del canvas SVG muestra ahora tambien el estado de `Duelo` en fichas pequenas, indicando explicitamente que pueden `Evadir` por su tamano en vez de ocultar ese contexto tactico.
- Los tokens grandes del canvas SVG ya se anclan por su esquina de casilla real cuando ocupan varias celdas (`2x2`, `3x3`, etc.), evitando que un `2x2` quede descuadrado por centrarse como si fuera una ficha compacta.
- La ocupacion tactica del canvas SVG deja de mirar solo la celda principal: cualquier token bloquea ahora todas las casillas que cubre por tamano, de modo que no se puede compartir ninguna de las celdas ocupadas por un `2x2`, `3x3` u otro token grande.
- El `CombatReactionModal` del canvas SVG introduce presupuesto de reaccion igual al coste real del ataque recibido: `Evadir` solo puede anular hasta ese numero de dados y `Parar` permite acumular varias paradas con una o varias armas mientras no superen ese mismo coste total.
- El `CombatReactionModal` del canvas SVG permite defensas mixtas dentro del mismo presupuesto: puedes gastar parte de la reaccion en `Evadir` dados y el resto en `Parar`, resolviendo la parada contra el ataque ya reducido.
- Las paradas acumuladas del canvas SVG ya se resuelven y muestran por pasos: cada arma tira por separado con sus propios rasgos de tirada, la defensa total se suma de forma global y el contraataque solo hereda los rasgos globales compatibles (`Agudeza`, `Derribo`, `Hendir`, `Conmocionante`, `Sangrado`, `Ralentizado`, `Perforante`, `Empuje`, `Balístico`) de las armas que realmente alcanzan al atacante.
- Se añade `Elusión` como rasgo exclusivo de ataque en el canvas SVG: si el objetivo intenta `Parar`, el ataque retira automáticamente el dado de parada más alto antes de comparar totales, y el resultado lo marca visualmente en el `CombatReactionModal` y en el registro del inspector.
- Se añade `Balístico` al combate del canvas SVG y al panel de modificadores: sus dados base del arma quitan bloques directamente ignorando `Armadura` y CD, sin convertir en balístico los dados de atributo ni los dados extra manuales; una armadura activa con resistencia `Balístico` anula ese bypass y restaura la resolución normal por capas y CD.
- Se añaden los rasgos `Distancia` y `Bloqueo`: un ataque con `Distancia` no puede pararse y solo permite evadir, salvo que la víctima use un arma con `Bloqueo` o añada `Bloqueo` desde modificadores defensivos antes de confirmar la parada.
- Se añade `Guardia` como rasgo defensivo: al realizar una parada con un arma que lo tenga, la tirada de parada añade un dado extra igual al dado base del arma; en ataques normales queda desactivado desde el panel de modificadores.
- El contraataque de una parada respeta siempre el alcance real del arma defensiva: las paradas fuera de alcance pueden ayudar a desviar el golpe, pero no aportan daño devuelto al atacante.
- El selector de armas del `CombatReactionModal` trata ahora las armas fuera de presupuesto igual que `Sin guardia`: quedan bloqueadas directamente en su card con aviso rojo propio, evitando mensajes sueltos debajo del boton de `Añadir parada`.
- La reaccion defensiva del canvas SVG deja de usar la regla fija de `V.Diff <= 1`: el presupuesto defensivo se calcula ahora como `velocidad final del atacante - velocidad actual del defensor`, de modo que solo puedes `Evadir` o `Parar` mientras no superes la velocidad final del ataque.
- Los ataques normales repetidos por un mismo atacante contra el mismo objetivo dentro del mismo cierre de turno se agrupan ya en una sola ventana de reaccion: se suma su tirada total, el presupuesto defensivo se calcula contra la velocidad final acumulada del atacante y el modal indica que son ataques acumulados; los ataques simultaneos de atacantes distintos siguen generando ventanas separadas.
- Las ventanas de reaccion simultaneas del mismo defensor ya descuentan la velocidad comprometida en otras reacciones pendientes o resueltas antes de cerrar el resultado, y el tracker superior permite saltar entre ataques pendientes para decidir en que orden defenderse.
- La restriccion de `Duelo` para `Evadir` en ventanas multiples pasa a ser por atacante: si el defensor esta en duelo con un token, solo se bloquea la evasion frente a ese atacante concreto; ataques desde fuera del duelo vuelven a permitir evadir si cumplen el resto de requisitos.
- El tracker de ataques pendientes marca ya con tick verde la ventana activa en cuanto su estado pasa a `resuelto`, incluso antes de pulsar `Continuar`, evitando que una evasion completa parezca seguir pendiente.
- El `CombatReactionModal` compacta el aviso de `Duelo`, el resumen de reaccion y las paradas anadidas: se elimina la barra de progreso grande y las paradas pasan a mostrarse como chips para ocupar menos espacio en movil.
- Los avisos de `Armadura activa` y de estados que bloquean la defensa usan ahora el mismo estilo compacto del aviso de `Duelo`, evitando tarjetas de color dispares en la cabecera del reaction.
- El overlay de selección del canvas SVG valida que la caja tenga coordenadas completas antes de moverla, finalizarla o pintarla, evitando crashes intermitentes cuando listeners globales llegan tarde.
- Las imágenes de tokens usan un loader dorado ligero y transparente, mientras que las miniaturas de equipamiento del inspector y las tarjetas de la biblioteca de encuentros del canvas SVG reutilizan el loader dorado completo mientras cargan desde Storage/URL.
- El loader de imagen del canvas SVG detecta ahora imágenes ya resueltas desde caché y cae al fallback si una carga no termina, evitando que los retratos del medidor de velocidad se queden con el spinner infinito.
- Pasar turno sin movimiento ni acciones en el canvas SVG recupera ahora `+1 Postura` si el token no está al máximo, manteniendo el coste mínimo de `+1🟡` y mostrando un flyoff verde sincronizado sobre la ficha.
- El drag de fichas en combate muestra feedback visual cuando una celda no admite el destino: la casilla se marca en rojo con una `X`, la linea de movimiento cambia a rojo y aparece un motivo breve como `Casilla ocupada`, `No cabe en duelo` o `Ficha grande bloquea`.
- El feedback de destino bloqueado centra ahora la silueta roja en la casilla rechazada y oculta la ficha arrastrada durante el drag inválido, manteniendo internamente el destino rechazado para que al soltar vuelva al origen con la misma animación que al chocar contra un muro.
- Al arrastrar desde una casilla válida hacia una casilla bloqueada, el canvas SVG deja de conservar la previsión válida anterior: muestra el destino rechazado en rojo, mantiene estable el render de `Duelo`/`Formación` y, si se suelta ahí, restaura también el coste pendiente de movimiento al origen real del arrastre.
- El aviso textual del destino bloqueado queda ahora por encima de las fichas también en la vista del máster, evitando que tokens grandes tapen mensajes como `Ficha grande bloquea` o `Casilla ocupada`.
- La `X` y el contorno rojo de la casilla bloqueada suben a la misma capa superior del feedback, para que no desaparezcan bajo tokens grandes en la vista del máster.
- El coste pendiente del HUD de combate deja de recrearse en cada micro movimiento del drag: el estado provisional incluye ya `x/y`, no se crea para coste `0` y no se recalcula sobre destinos bloqueados, evitando el parpadeo `Nombre` / `Nombre +X`.
- Se retira el tablero táctico antiguo del menú y del render principal: la entrada `Canvas` abre directamente `CanvasSection`, se elimina `MapCanvas.jsx` y se ocultan los accesos heredados que enviaban enemigos a esa estructura.
- La capa `Mapa` del canvas SVG incorpora marcadores de escenario táctiles: zona, círculo, escalera, cobertura, peligro y etiqueta, con render visual propio y edición desde el inspector para preparar encuentros sin usar tokens ni dibujo libre.
- Los marcadores `Peligro` y `Escalera` del canvas SVG usan ahora patrones vectoriales adaptativos: las líneas se recalculan al redimensionar la zona para mantener legibilidad sin deformarse.
- El marcador `Escalera` usa un diseño de planta con peldaños, marco y sombreado de desnivel, ocupando todo su recuadro; las zonas de mapa se renderizan siempre por debajo de muros y tokens.
- La sección `Tablero` permite añadir cartas a la mesa o a la mano del token activo; en este modo el HUD de combate sustituye acciones, ataques y objetos por una mano horizontal de cartas entre retrato y fin de turno, con volteo y salida rápida a mesa.
- La mano del `Tablero` queda asociada al último token activo y solo se oculta al pulsar en vacío, permitiendo seleccionar o arrastrar cartas de la mesa sin perder el destino de mano.
- En móvil, mantener pulsada una carta del `Tablero` o de la mano abre una previsualización ampliada; en PC/escritorio, hacer clic con el botón central del ratón/rueda sobre una carta del tablero de cartas abre la misma previsualización ampliada de forma instantánea, previniendo el cursor de autoscroll por defecto del navegador. Si el dedo se desplaza en móvil, se cancela la lectura y continúa el arrastre normal.
- El tirador amarillo de redimensionado del canvas usa ahora un área táctil ampliada en móvil y bloquea los gestos nativos mientras se arrastra, manteniendo el mismo aspecto visual.
- Las cartas individuales del `Tablero` ya no muestran tirador de redimensionado al seleccionarlas; los tableros contenedores siguen siendo redimensionables.
- En móvil, los tokens de combate de personaje/enemigo se mueven seleccionando una casilla roja de desplazamiento de hasta 4 celdas, evitando el drag accidental durante el turno; la previsualización del canvas calcula el coste desde el inicio del turno y puede cancelarse antes de confirmar, mientras que en el `Tablero` el movimiento se aplica directamente sin consumo de velocidad y respeta tamaño, ocupación, `Duelo` y `Formación`.
- La barra de iniciativa/velocidad del canvas se convierte en un carrusel compacto cuando no caben todos los tokens: oculta la barra de scroll, muestra un contador `+N` y permite deslizar con ratón o dedo.
- Las cartas del `Tablero` pueden apilarse arrastrando una sobre otra; la carta arrastrada queda arriba, la pila sustituye el nombre inferior por miniaturas de las cartas ocultas y el inspector permite sacar una carta concreta.
- El zoom bajo del `Tablero` en móvil deja de promover cada token, carta y marcador a una capa GPU permanente; las capas SVG de niebla/iluminación se acotan al área real del mapa finito y las máscaras usan ids estables, evitando parpadeos sin limitar el zoom por debajo del 25%.
- Las cartas nuevas de la mano se ordenan al extremo derecho del abanico, desplazando las anteriores hacia la izquierda.
- Se perfeccionó el flujo de animaciones en el Gestor de Combate (`CombatTrackerView.jsx`), logrando transiciones de redimensionamiento y colapso de estados completamente fluidas y libres de tirones.
- Se implementó la clase `min-w-0` en los botones de alteraciones activas para sobreescribir el ancho mínimo por defecto de flexbox, permitiendo que Framer Motion colapse su ancho de forma 100% progresiva.
- Se eliminó el conflicto entre la clase CSS `transition-all` y los fotogramas clave de Framer Motion, sustituyéndola por transiciones hover selectivas para `background-color`, `border-color`, `filter` y `color`.
- Se añadió `layout="position"` en badges de estado y en el botón "+ Añadir" (ahora un `<motion.button>`), permitiendo que todos los elementos hermanos se deslicen de forma continua a sus nuevas coordenadas y fila durante el reflow.
- Se calibró la curva de animación de los badges a `0.25s` con aceleración `easeInOut` para un tacto sedoso, lineal y de calidad cinematográfica.
- Se corrigió un error visual en el creador de cartas (`CardBuilder.jsx`) donde el filtro de color personalizado (`customColorActive`) pintaba parcialmente el borde superior de la carta (bajo la cabecera); se reajustó la coordenada Y inicial (`ry = 410`) y la altura del rectángulo (`rh = 2100`) para que el filtro cubra con precisión milimétrica únicamente la textura interior de la carta sin solaparse con el marco dorado del borde superior.

## Novedades: Ocultar Filas de Rasgos y Ampliar Texto en Cartas (v2.4.44)

- **Caja de texto autoadaptable**: Ocultar filas de rasgos libera de forma inmediata espacio vertical, desplazando y agrandando proporcionalmente la caja de descripción (`+240px` por fila en armas/habilidades y `+230px` por fila en armaduras).
- **Selector de pares de rasgos**: Se añadió un control horizontal de botones (`1`, `2`, `3` o `4`) bajo "Filas / Pares visibles" en el panel lateral de rasgos de la carta para configurar la cantidad exacta de filas a mostrar.
- **Entradas laterales dinámicas**: La lista de entradas de texto de rasgos de la barra lateral se reduce y ajusta automáticamente para mostrar únicamente los campos correspondientes a los pares de rasgos configurados como visibles.
- **Mantener interruptor maestro**: El checkbox de visualización "Mostrar" continúa permitiendo ocultar o mostrar todas las filas de rasgos de golpe.
- **Reinicio y ajuste automático**: El estado de filas visibles se restablece y configura de manera inteligente al cambiar de tipo de carta o restablecer el editor.

## Novedades: Formato Enriquecido de Texto (v2.4.45)

- **Marcas de estilo personalizadas**: Soporte completo para renderizado de negrita (`**texto**`), cursiva (`*texto*`) y color personalizado (`[color:#HEX]{texto}`) directamente sobre el canvas de la carta.
- **Medición de ancho precisa**: El empaquetador de líneas y el espaciado de texto justificado miden de forma independiente los anchos reales de cada segmento estilizado más los iconos de palabras clave asociados, garantizando que el texto se adapte sin cortes ni desbordamientos.
- **Anidamiento recursivo de estilos**: Soporte técnico para etiquetas compuestas (como cursivas o negritas anidadas dentro de bloques de colores).
- **Barra de herramientas de formato**: Adición de una botonera de formato sobre las cajas de descripción y texto narrativo en el editor lateral. Permite alternar rápidamente negrita (`B`), cursiva (`I`) y seleccionar colores de una paleta temática de 6 colores listos para usar (`Dorado`, `Rojo`, `Verde`, `Azul`, `Morado`, `Blanco`).
- **Refs táctiles**: Implementación de atajos visuales que conservan la selección de texto y restauran el foco de escritura en la caja del cursor en PC y móviles.

## Novedades: Mejoras de Salto de Línea Estilizado, Alternado de Color e Historial (v2.4.46)

- **Salto de Línea Estilizado y Tokens**: Refactorización de `wrapDescriptionText` mediante tokens de palabras con estilos heredados. Esto garantiza que las líneas resultantes mantengan su formato de negrita, cursiva o color intacto al saltar de línea o al incluir palabras clave con iconos.
- **Guionizado Enriquecido**: Las palabras largas con formato se separan correctamente de forma silábica sobre el texto limpio del token, manteniendo sus marcas estilizadas de apertura y cierre en ambos extremos del corte.
- **Alternado de Color Inteligente**: La pulsación repetida de un color sobre texto ya coloreado retira el formato de color de forma inmediata, facilitando la edición rápida de descripciones.
- **Historial de Deshacer/Rehacer**: Implementación nativa de la pila de historial en textareas para `Ctrl + Z` y `Ctrl + Y`, con agrupación inteligente por tiempo para fusionar pulsaciones rápidas consecutivas en acciones por palabras/frases en lugar de letra a letra.
- **Reinicio con Dado Limpio**: El botón "Restablecer" inicializa la carta de Arma con el elemento `Ninguno` por defecto, permitiendo previsualizar de inmediato un dado limpio de `1d6` en el canvas en lugar del elemento Fuego.

## Novedades: Reordenación de Biblioteca por Arrastrar y Soltar (v2.4.47)

- **Arrastrar para ordenar**: Habilitado el soporte de arrastrar y soltar (Drag and Drop) para ordenar cómodamente las cartas en la "Biblioteca de Cartas" y los tokens en la "Biblioteca de Tokens" dentro de la barra lateral.
- **Interpolación de tiempo inteligente**: El orden se guarda de forma persistente en Firebase recalculando dinámicamente marcas de tiempo equilibradas entre elementos adyacentes, sin necesidad de alterar la base de datos ni añadir colecciones complejas.
- **UX Premium con Animaciones**: 
  - Al arrastrar un elemento, este reduce su opacidad al 35% y muestra un contorno punteado (estilo "hueco vacío").
  - Al pasar sobre un posible destino, la tarjeta destino escala un 105% con un marco dorado brillante y una sombra difusa que indica de forma espectacular que la ranura está lista para recibir el elemento.
- **Seguridad Máster**: Los controles de arrastre se activan únicamente para el Master de la partida (`!isPlayerView`), asegurando que solo el director de juego pueda manipular y organizar los catálogos en tiempo real.

## Novedades: Grid de Cartas Responsivo en la Colección (v2.4.48)

- **Distribución de rejilla fluida**: Se actualizó el layout de la baraja activa para estructurarse en una cuadrícula (CSS Grid) responsiva en lugar de una columna vertical estática o una barra horizontal.
- **Responsividad adaptada al espacio**:
  - **Escritorio y pantallas ultra-anchas**: Las cartas se organizan de 3 en 3 (`xl:grid-cols-3`) cuando hay suficiente espacio útil en la pantalla.
  - **Tabletas y laptops**: Se adaptan automáticamente de 2 en 2 para garantizar que las cartas mantengan su proporción y tamaño óptimo sin comprimirse ni solaparse.
  - **Dispositivos móviles**: Se muestran de 1 en 1 en una sola columna vertical ergonómica, ideal para navegación táctil.
- **Preservación de proporciones**: Se limitó el ancho máximo de las tarjetas a `240px` y se centraron en su celda (`max-w-[240px] mx-auto`), asegurando que la estética premium y su relación de aspecto original se mantengan intactas en cualquier resolución.

## Novedades: Arrastre 2D Dinámico y Ajustes de Controles en Cartas (v2.4.49)

- **Arrastre y reordenación 2D fluida**: Se sustituyó el drag nativo estático por un sistema de arrastre táctil premium basado en Framer Motion (`drag`, `layout`). Las cartas vecinas se desplazan dinámicamente y con físicas suaves para abrir hueco mientras arrastras, reordenando la baraja en tiempo real con latencia cero en la interfaz antes de persistir el orden en Firestore.
- **Controles flotantes simétricos**:
  - **Esquina superior izquierda**: Se reubicó el selector/cambio de rol y tipo de carta, mostrándolo como un botón circular compacto que cambia de color según el tipo actual (Acción, Atributo, Trampa, etc.) y evita tener que usar la barra de botones inferior.
  - **Esquina superior derecha**: Se reemplazó el icono y estilo de la papelera clásica por un botón de cierre limpio (`FiX`) del mismo tamaño exacto y diseño circular translúcido, unificándolo con la línea estética general del resto de la aplicación.
  - **Limpieza del Canvas**: Se eliminaron las barras de herramientas y etiquetas inferiores de la carta, permitiendo que la ilustración base y los textos ocupen todo el espacio visible sin recuadros redundantes.
- **Desactivación inteligente de Tilt**: El efecto de rotación 3D se deshabilita temporalmente sobre la tarjeta que se está arrastrando en ese instante, previniendo distorsiones angulares mientras se desplaza bajo el cursor.

## Novedades: Centrado y Alineación de la Regla de Alcance en el Constructor de Cartas (v2.4.50)

- **Eliminación del título redundante**: Se quitó la etiqueta del contenedor de alcance (el título "ALCANCE") en el canvas de previsualización para despejar el espacio superior.
- **Reducción del padding superior inicial**: Se ajustó la coordenada inicial de renderizado de los contenedores (`y`) a `805` (antes `835`), eliminando el exceso de espacio vacío entre la cabecera de la carta y el primer contenedor.
- **Optimización de altura y márgenes del bloque**: Se estableció la altura del contenedor de alcance en `290px` (y la regla a `trackY = y + 130`), dejando suficiente espacio libre arriba y abajo para que las líneas divisorias respiren y no queden demasiado pegadas al contenido.
- **Alineación horizontal simétrica**: Se desplazaron las coordenadas del raíl (`startX` a `370` y `endX` a `1518`), centrando la regla en el eje `X = 944` para que el círculo de "Intermedio" se alinee de manera idéntica con los rombos/diamantes de las líneas divisorias.

## Novedades: Cartas de Acciones en el Constructor

- **Tipos simplificados**: El constructor muestra los tipos `General`, `Acciones` y `Atributo`.
- **Diseño dedicado**: `General` mantiene el canvas modular editable, `Acciones` usa la plantilla visual específica de acciones y `Atributo` renderiza una base propia.
- **Bases de Atributo**: El tipo `Atributo` permite alternar entre `Cuerpo`, `Mente` y `Hambre`, usando `public/interfaz/atributos/Cuerpo.png`, `Mente.png` y `Hambre.png` como bases dedicadas y colocando el título con sus líneas divisorias en la misma posición visual que las cartas de `Acciones`.
- **Base integrada para General**: Las cartas `General` usan `public/interfaz/general.png` como fondo completo del marco modular, manteniendo encima las posiciones existentes de título, iconos y contenedores.
- **Cabecera integrada en General**: Las imágenes personalizadas de la cabecera se recortan al recuadro real de `general.png` y reciben un difuminado oscuro interior para integrarse con el marco.
- **Encuadre manual de cabecera**: Las imágenes personalizadas permiten ajustar zoom y desplazamiento horizontal/vertical con sliders y botones táctiles, partiendo del mismo autoencuadre que usa la carta renderizada y con opción de volver al autoajuste con `Reajustar`.
- **Color de fondo de cabecera**: Cuando una carta no tiene imagen de portada, el constructor permite elegir un color para el fondo generado de la cabecera con presets y valor hexadecimal independiente del acento.
- **Acciones rápidas a pesadas**: El diseño dedicado añade controles para `Rápida`, `Ligera`, `Estándar` y `Pesada`, generando automáticamente cartas de coste `1` a `4`.
- **Plantilla visual dedicada**: La plantilla de acciones usa una base completa con marco negro y pergamino envejecido, manteniendo por código el título, las líneas y rombos de acento, el selector de tipo de acción y el texto inferior editable.
- **Base integrada para acciones**: Las cartas de `Acciones` usan `public/interfaz/base.png` como fondo completo, ajustado al rectángulo visible real del canvas (`1888x2624`), equivalente al ratio de las cartas exportadas (`737x1024`).
- **Tipografías de acciones**: El título usa `Bebas Neue Regular`, el texto de tiempo usa `Oswald Bold` y el texto inferior usa `Roboto Condensed Regular`.
- **Coste visual de acciones**: El coste central usa `public/interfaz/acciones/numero.webp` y `public/interfaz/acciones/reloj.webp`, escalados y agrupados según el coste de la acción.

## Novedades: Ajuste de Proporción, Alineación y Ornamentos en Cartas de Acción

- **Proporción y alineación de coste**: Se ajustó la altura del reloj de arena (`reloj.webp`) a 610 unidades para una relación de aspecto del 67.5% con el número "1", con un gap de -104 y offset vertical de 40 para alineación perfecta por la base.
- **Rombos uniformes**: Se estandarizó el tamaño del rombo (`diamondSize`) a 30 en todas las líneas divisoras del canvas para mantener una coherencia visual impecable.
- **Línea del título más corta**: Se recortó la longitud de la línea divisora inferior del título (a 1015 de ancho), haciéndola coincidir simétricamente con el tamaño de la línea superior del indicador de tiempo.
- **Centrado del indicador de tiempo**: El texto de tiempo (`X TIEMPO`) y sus chevrons se desplazaron verticalmente a `y = 1875`, quedando exactamente equidistantes y centrados entre la línea divisora superior (`y = 1760`) y la inferior (`y = 1990`).
- **Punteros hacia dentro**: Se invirtieron las direcciones de los chevrons laterales del indicador de tiempo para que apunten hacia dentro (`> X TIEMPOS <`) en lugar de hacia fuera.

## Novedades: Números de Coste Dinámicos en Cartas de Acción (v2.4.51)

- **Números de coste dedicados**: Se sustituyó el número estático por el renderizado dinámico de los dígitos correspondientes para cada tipo de acción:
  - Acción Ligera (Coste 2) -> `2.webp`
  - Acción Estándar (Coste 3) -> `3.webp`
  - Acción Pesada (Coste 4) -> `4.webp`
  - Acción Rápida (Coste 1) -> Mantiene el uso de `numero.webp`.
- **Estandarización de posición del número**: Todos los números de coste (`1`, `2`, `3`, `4`) se dibujan en la misma posición horizontal absoluta (`startX = 400`), previniendo desvíos o saltos del dígito principal.
- **Alineación y escalado de relojes**:
  - **Eje horizontal y solapamiento**: Para costes 1, 2 y 3, el primer reloj se mantiene a un gap relativo al número de `numberHourglassGap = -120`. Para coste 4, el grupo se desplaza un poco a la derecha (`numberHourglassGap = -90`). Todos los relojes mantienen un gap de solapamiento uniforme de `-100` entre sí.
  - **Eje vertical y tamaño**: Los relojes tienen un tamaño proporcional al de coste 2 (`702`): en coste 3 miden `520` de alto y en coste 4 miden `420`. Todos se centran verticalmente en `yOffset = 46`, a excepción de coste 3, donde se elevan un poco (`yOffset = 20`) según lo requerido.
- **Pre-carga optimizada**: Se añadieron los recursos `2.webp`, `3.webp` y `4.webp` al sistema de preloading asíncrono en segundo plano, evitando cualquier parpadeo de carga visual al alternar dinámicamente entre las distintas velocidades de acción.

## Novedades: Filtros de Color y Texturas en la Cabecera de Cartas (v2.4.52)

- **Unificación de diseño en controles**: Se rediseñó por completo el selector de "Fondo cabecera" en el panel lateral para tener la misma estructura, botones con texto, cuadrícula y gradientes estéticos que la sección de "Acento". Se reubicó "Base" como el primer botón de la rejilla y el panel se mantiene visible en todo momento.
- **Filtros de color reales en imágenes**: El selector de color de cabecera ahora funciona como un verdadero filtro de color (mezcla de capas `color` y `multiply` en el canvas) que se aplica sobre la imagen de portada subida, mostrándose dinámicamente tanto en el canvas principal como en la previsualización del panel lateral.
- **Backdrop generado con textura**: Cuando no hay imagen de portada, en lugar de incrustar una capa oscura degradada plana, el generador ahora renderiza la misma textura de pergamino envejecido y polvo de estrellas que el cuerpo del documento, tintado con el filtro del color seleccionado.

## Novedades: Reemplazo de Imágenes de Dados en el Constructor de Cartas (v2.4.53)

- **Optimización de formato y resolución**: Se convirtieron los nuevos dados proporcionados en formato PNG a formato WebP de alta definición y con canal de transparencia (conservando transparencias originales).
- **Estandarización de assets**: Los nuevos dados (`D4`, `D6`, `D8`, `D10`, `D12`, `DX`) se renombraron y reemplazaron en la ubicación del constructor de cartas (`public/dados/cartas/`) para actualizar automáticamente el visualizador del canvas en `CardBuilder.jsx` sin requerir modificaciones en el código fuente.
- **Tinte dinámico con color de acento**: Se implementó el soporte para tintar dinámicamente las imágenes de los dados usando el color de acento seleccionado para la carta (`accent`). El motor de dibujo del canvas en `CardBuilder.jsx` aplica un filtro de mezcla por canal alfa (`source-in`) sobre los trazados del dado antes de renderizarlos, garantizando una perfecta consistencia cromática con la temática de cada carta.
- **Estandarización de ranuras de carga**: Se unificó el tamaño de los rombos de carga en el pie de página de la carta (`drawModularChargeFooter` en `CardBuilder.jsx`), reduciendo el tamaño del tercer rombo (el central) de 70 a 45 píxeles para que sea idéntico y simétrico al de las otras cuatro ranuras. Asimismo, se reajustó la separación horizontal de sus centros (`[764, 854, 944, 1034, 1124]`) para que el espacio y distancia entre cada una de las 5 ranuras sea perfectamente uniforme y equidistante (separadas por exactamente 90 píxeles).
- **Alineación de coste de acción pesada**: Se ajustó la alineación vertical de los relojes de arena en el coste de acción pesada (coste 4) en `drawActionCostAssets` de `CardBuilder.jsx` cambiando su `yOffset` a 20 (idéntico al de coste 3) para subirlos y centrarlos verticalmente con el número 4.
- **Escalado automático de texto de rasgos**: Se implementó un algoritmo de ajuste dinámico de tamaño de letra en `drawModularTraits` para los rasgos de la carta. Si el texto introducido es demasiado largo y supera el espacio útil horizontal de la chapa del rasgo (ancho del badge menos los márgenes del contorno y el bisel de la flecha), el sistema reduce de forma reactiva el tamaño de la fuente paso a paso (de 34px hasta un mínimo de 24px) para garantizar que todo el texto encaje perfectamente sin perder legibilidad ni salirse de los bordes. Adicionalmente, se integró una validación en tiempo real en los campos de entrada de texto (`onChange`) del panel lateral que mide el ancho visual del texto (usando una métrica de canvas a 24px) y bloquea la escritura (no permite introducir más caracteres) en el momento exacto en que la palabra alcanzaría el límite físico del rasgo, ofreciendo una experiencia de usuario impecable que previene de forma activa cualquier desbordamiento.
- **Inserción de iconos en el cursor**: Se actualizó el comportamiento del compendio visual en `insertDescriptionIcon` para que al pulsar sobre cualquier icono de recurso, este se inserte exactamente en la posición del cursor (caret/selección) del área de texto enfocada en lugar de añadirse al final de la descripción. El sistema gestiona automáticamente el espaciado inteligente alrededor del icono insertado y restaura el foco y la posición del cursor inmediatamente después de actualizar el estado de React.

## Novedades: Soporte para Deshacer y Rehacer (Undo/Redo) en Descripciones (v2.4.54)

- **Undo y Redo personalizados (`Ctrl + Z` / `Ctrl + Y`)**: Se implementó un sistema de control de historial personalizado para los campos de texto (`<textarea>`) de descripción de las cartas en `CardBuilder.jsx`. Esto anula el comportamiento nativo del navegador que a veces falla con los componentes controlados de React, permitiendo al usuario volver atrás y adelante en sus cambios de texto de manera fluida y sin perder el foco.
- **Soporte para Contenedores Modulares**: El historial de cambios se mantiene de forma independiente para cada contenedor de descripción utilizando pilas de historial mapeadas por clave única de contenedor (`containerKey`), evitando mezclas de cambios entre distintos contenedores.

## Novedades: Nuevos Iconos de Cabecera y Compendio Visual (v2.4.55)

- **Nuevos iconos de combate y tipo**: Se han agregado los iconos de `Magia`, `Distancia` y `Espada` como opciones seleccionables para el icono de cabecera y ranuras de la carta.
- **Integración con el Compendio Visual**: Estos tres nuevos iconos están ahora disponibles en la paleta del compendio visual, permitiendo insertarlos dinámicamente en cualquier descripción del constructor de cartas en el cursor de forma fluida.
- **Estilos y Tinte de Ranuras**: Se definieron los colores de trazo y fondo rúnico personalizados en `ELEMENT_CONSUMPTION_STYLES` para los tres nuevos iconos (`Magia` en tono violeta, `Distancia` en tono ámbar y `Espada` en tono slate/plata) para su visualización y resaltado coherente en el canvas.

## Novedades: Renderizado del Contenedor de Minion (v2.4.56)

- **Renderizado Premium de Minions**: Se activó la visualización del contenedor `Minion` en el canvas. Dibuja de forma simétrica tres cajas de atributos alineadas horizontalmente correspondientes a `Cuerpo`, `Mente` y `Hambre`.
- **Estructura Rúnica y Biseles**: Cada contenedor de atributo posee un fondo oscuro translúcido (`rgba(9, 9, 11, 0.65)`), un contorno exterior de `3.5px` en el color de acento de la carta y un borde de detalle interior dorado en `rgba(200, 170, 110, 0.25)`.
- **Indicadores de Alta Visibilidad**: Las cajas muestran el icono a color a la izquierda (`64x64px`) y los textos a la derecha (etiqueta superior en `Cinzel` de `16px` y el número indicador en `Oswald` / `Bebas Neue` de `48px` para máxima visibilidad).
- **Precarga en Segundo Plano**: El motor del canvas detecta el uso del bloque de minion y precarga asíncronamente las imágenes oficiales de cargas (`/interfaz/cargas/`) para garantizar un redibujado instantáneo.

## Novedades: Distribución Inteligente de Espacio Vertical (v2.4.57)

- **Distribución de Espacio Equitativa (`space-evenly`)**: Se implementó un algoritmo dinámico que calcula el espacio sobrante en el canvas de la carta y lo distribuye de forma proporcional arriba, abajo y entre los contenedores habilitados, optimizando la composición estética general de la carta.
- **Límite Estético Capped**: El espaciado automático está limitado a un máximo de `65px` para conservar la cohesión del diseño y evitar distanciamientos exagerados cuando hay muy pocos contenedores.
- **Divisores Centrados Simétricos**: Las líneas divisorias rústicas se posicionan exactamente en el centro geométrico de la separación calculada entre bloques, asegurando simetría perfecta en la distribución de aire visual.

## Novedades: Rediseño de Indicadores de Movimiento Móvil (v2.4.58)

- **Estética de Tablero Táctico**: Se rediseñó por completo el aspecto de los indicadores de movimiento de token en la vista móvil. Las casillas rojas de movimiento fueron reemplazadas por una interfaz premium inspirada en rejillas tácticas de rol.
- **Icono de Movimiento Dedicado**: Se integró el icono `Footprints` (huellas/pasos) en el centro de cada casilla, sirviendo como un indicador explícito e intuitivo de que la casilla representa una opción de movimiento.
- **Borde Técnico y Gradientes**: Se aplica una línea interna punteada (`border-dashed`) y un gradiente de alta definición al hacer hover, logrando una apariencia de HUD de ciencia ficción/fantasía.
- **Animación de Pulso (Efecto Sonar)**: Al interactuar con una casilla de movimiento, se activa un efecto de pulso expansivo circular (`animate-ping`) en el centro que refuerza la retroalimentación táctil y dinamismo visual en móviles.
- **Limpieza de UI en Movimiento**: Se eliminó la insignia con el icono de huellas que flotaba sobre el token para evitar ruidos visuales sobre la ilustración de la ficha.
- **Botón de Cancelación Optimizado**: El botón circular de cancelar (`X`) se posicionó centrado y flotando exactamente sobre la coordenada del borde superior del token (`token.y`), adaptándose de manera ergonómica e inteligente sin importar el tamaño del token.
- **Escalado de Tamaño Real para Tokens Grandes**: Cada indicador de movimiento móvil se escala dinámicamente según las dimensiones del token (ej. 2x2 o 3x3 celdas). Se agregaron retículas internas sutiles para delimitar la cuadrícula de la ficha en el destino.
- **Prevención de Solapamientos de Color**: Se introdujo una capa base que dibuja de manera uniforme cada celda transitable exactamente una vez (`reachableCells`), logrando un fondo rojo translúcido (`bg-rose-500/10`) perfectamente visible, limpio y libre de solapamientos de color.
- **Limpieza de Estado al Cambiar Selección o Posición**: Se solucionó un bug donde la última casilla interactuada en móvil quedaba permanentemente activa (con el brillo de hover). Ahora, un `useEffect` monitorea la selección, la posición del token (`x`/`y`) y el estado del turno para limpiar el estado de hover táctil en cualquier tipo de movimiento (arrastre, táctico, teclado o combate).
- **Rango de Movimiento Acotado**: Se redujo el rango máximo de opciones de movimiento táctico de 4 a **2 casillas** de distancia.
- **Remoción Completa de Insignias Redundantes**: Se eliminó de forma definitiva la insignia circular negra con el icono de huellas que flotaba sobre la cabeza del token seleccionado.
- **Corchetes Tácticos de Esquina**: Los corchetes decorativos (L-brackets) en las cuatro esquinas de cada casilla se renderizan de forma permanente. En reposo tienen un aspecto discreto (`border-rose-500/30 w-2 h-2`) que simula pequeñas flechas que señalan las casillas adyacentes a las que te puedes mover. Al hacer hover se expanden y brillan (`border-rose-200 w-3 h-3`).
- **Gestos de Cámara Fluidos y Sin Parpadeos**: Se restauró la prevención de gestos nativos del navegador en el viewport del mapa y se implementó un flujo alternativo usando `onTouchEnd` en los botones táctiles. Esto previene que el navegador confunda los deslizamientos de cámara con interacciones del botón, eliminando cualquier tipo de parpadeo, desconfiguración del SVG o desaparición de interfaces al hacer zoom/deslizar en móviles.
- **Prevención de Click Fantasma (Tap-through)**: Para evitar movimientos accidentales inmediatamente después de seleccionar una ficha, el sistema bloquea y descarta cualquier click sobre las opciones de movimiento recibidos en menos de 350ms desde el cambio de selección.
- **Optimización del Rendimiento SVG (Resolución de Parpadeo en Zoom)**: Se eliminó la clase `transition-all` de los componentes SVG de la rejilla de fondo y de la niebla/iluminación. Esto detiene el recálculo e interpolación de vectores en cada frame de paneo o zoom (manteniendo los límites de zoom originales de 10% a 500%), eliminando de raíz las desapariciones de componentes e interfaces en dispositivos móviles.

## Novedades: Etiquetas heredadas y estados personales Roguelite

- Las etiquetas descriptivas guardadas por el máster se consideran parte de la definición de clase y se reconstruyen desde esa fuente cada vez que un jugador abre su ficha.
- Los efectos de estado se guardan aparte en `personalStatusTags`, por lo que cada perfil conserva sus propios estados sin copiar ni bloquear futuras modificaciones de las etiquetas globales.
- Los perfiles anteriores se migran al leerlos: se mantienen sus estados simples, se descartan copias antiguas de etiquetas autorales y no se mezclan los accesos especiales de Canvas o Tablero.
- Una etiqueta vacía se elimina al confirmar con `Enter` o al clicar fuera del editor, tanto en clases como en Bestiario, sin añadir controles de borrado visuales.

## Novedades: Recursos y talentos de clase Roguelite

- El panel de Talentos de `Mazo inicial` distingue ahora entre la definición global del máster y la configuración personal del jugador.
- El máster puede definir el nombre, descripción e imagen del recurso de clase, además de administrar un catálogo de talentos con imagen, descripción y disponibilidad.
- Las imágenes del recurso y de cada talento utilizan un editor cuadrado con rejilla, arrastre y zoom táctil; se conserva tanto la fuente como el recorte optimizado en Firebase Storage.
- Cada jugador mantiene tres ranuras personales y guarda únicamente `equippedTalentIds`. El contenido visual se resuelve siempre desde el `talentCatalog` actual del máster, evitando copias desincronizadas.
- Los talentos antiguos de `actionData.reaction` y las ranuras que guardaban objetos completos se migran automáticamente al nuevo modelo mediante identificadores estables.
- El selector del jugador se abre como una capa desplazable apta para móvil, permite repetir un mismo talento en varias ranuras y excluye opciones deshabilitadas por el máster.
- La columna de Talentos del jugador usa altura natural y no captura la rueda del ratón; el scroll interno queda reservado al catálogo ampliado del máster.
- Las imágenes de recurso y talento se almacenan como WebP mediante el optimizador común, con fuente limitada a 1600 px y recorte ligero de 640 px para la ficha.
- Las clases de jugador ya no muestran Resistencia máxima ni Carga del equipamiento del sistema anterior: muestran las seis competencias heredadas con el mismo estilo del máster, en dorado las activas y en gris las inactivas, sin permitir editarlas.
- Las Competencias se heredan desde la definición de clase a nivel de datos y se presentan como el pie de dominio del mismo dossier; la pestaña Reliquias permanece intacta.
- La rareza y los metadatos visuales de Talentos se heredan siempre desde la definición vigente del máster; las fichas antiguas dejan de conservar copias de color desactualizadas sin perder sus tres ranuras personales.
- La cabecera, el catálogo del máster, las ranuras del jugador y el pie de Competencias comparten ahora una composición de dossier RPG: arte sangrado, estrella propia de Talentos, entradas numeradas y grupos de dominio compactos. La geometría se mantiene estable tanto en columnas estrechas como en vistas apiladas.

## Novedades: Catálogo de equipamiento Roguelite

- La Forja Roguelite concentra ahora la gestión del catálogo y de sus rarezas. Sus categorías se presentan como pestañas tipográficas sin pictogramas ni cajas doradas; botones y estados activos recuperan el acento dorado contenido de NOMA mediante líneas y bordes finos, sin grandes rellenos amarillos.
- El gestor de rarezas se abre como panel lateral en escritorio y hoja inferior en móvil. Permite crear, renombrar, recolorear y eliminar rarezas con controles táctiles; la primera apertura incorpora una sola vez la escala Común, Poco común, Rara, Épica, Legendaria y Mítica, sin volver a crear ninguna que el máster elimine después.
- Los editores del máster para armas, armaduras, accesorios y habilidades utilizan ahora el modelo del Roguelite en lugar de las cargas física/mental del sistema anterior.
- Las armas definen perfil de daño, alcance, competencia, coste de 1 a 3 dados de acción y empuñadura explícita de una o dos manos. `Dos manos` y `Pesada` permanecen como conceptos independientes.
- Las armaduras definen directamente su CD y competencia; los accesorios conservan rasgos, descripción, rareza y precio/valor; las habilidades admiten alcance, perfil o efecto y coste de 0 a 3 dados.
- Al editar contenido antiguo se migran los campos heredados y se conservan únicamente los alias de compatibilidad todavía usados por el combate. El catálogo de accesorios también queda disponible para configurar la pool inicial de clase.
- En `Equipables`, un arma configurada a dos manos ocupa las dos ranuras: permanece guardada una sola vez en su mano de origen y la mano opuesta muestra un bloqueo enlazado al arma. Equiparla libera automáticamente cualquier arma previa de la otra mano.
- Las tarjetas del Inventario Roguelite usan una presentación propia tipo tooltip de RPG: integran la ilustración en la cabecera, aplican el color configurado de rareza a la identidad y al marco, y ordenan estadísticas, rasgos y descripción en franjas compactas. Este cambio visual no afecta a `Equipables`.
- El equipo poseído distingue la plantilla del catálogo de cada copia física: dos dagas iguales pueden ocupar manos distintas, pero una misma copia no puede repetirse entre manos o conjuntos. `Equipables` integra `HÁBIL`, `TORPE` y la acción de desequipar mediante fundidos radiales sobre la propia ilustración, sin placas ni guiones superpuestos; cuando un arma ocupa dos manos, la ranura bloqueada conecta visualmente hacia la ranura que contiene la pieza. El selector y la mochila comunican la ocupación mediante dos manos inclinadas de contraste reforzado, iluminando solo la mano utilizada o ambas para armas a dos manos. Las copias repetidas y las manos ocupadas se reúnen en la esquina inferior derecha de la tarjeta con iconos mínimos, sin etiquetas ni filas informativas adicionales.
- La armadura equipada expresa su protección con la terminología del reglamento: una insignia compacta de `CD`, la equivalencia visible entre Presión y pérdida de bloques de Vida y hasta tres rasgos coloreados con la explicación del glosario al pasar el cursor. El selector utiliza también `CD` y la acción de desequipar comparte el fundido discreto de las armas.
- Las clases Roguelite que todavía están en preparación reciben en tiempo real los cambios guardados por el máster. La nueva plantilla se fusiona con la configuración personal abierta —incluido el equipamiento seleccionado— sin exigir cerrar y volver a entrar; una aventura activa mantiene su estado de run como fuente de verdad.
- Las armaduras no conservan ni muestran costes de dados heredados. En `Equipables`, las armas y armaduras incompatibles con las competencias de la clase permanecen visibles en el selector, pero aparecen como `No equipable` y no pueden seleccionarse; las fichas tradicionales conservan su comportamiento anterior.

## Novedades: frontera independiente entre Canvas y Board

- Canvas y Board ya no contienen importaciones directas entre sus módulos de producción. Una prueba de arquitectura recorre el grafo de imports y bloquea cualquier nueva dependencia cruzada.
- La cuadrícula, geometría, persistencia de escenarios, interacción base, sincronización heredada de fichas y presentación táctica existente se han trasladado a `features/tactical-shared` como infraestructura congelada.
- Las reglas antiguas quedan identificadas como `legacyCombatRules`: preservan el comportamiento actual del Board y no deben ampliarse con reglas del Roguelite.
- Los componentes del dado físico del Board se inyectan mediante su definición de modo. El núcleo compartido ya no importa componentes concretos de Board ni de Canvas.
- Los antiguos imports del Canvas se mantienen mediante entradas de compatibilidad, evitando una migración destructiva mientras el nuevo motor Roguelite se sustituye por partes.

## Novedades: entrada de clases Roguelite al Canvas

- `Jugar aventura` desde una ficha de clase de jugador envía ahora el perfil Roguelite completo al Canvas; las fichas de personaje tradicionales conservan su recorrido anterior.
- Si existe un encuentro activo y el jugador tiene permiso, el Canvas crea una única ficha vinculada a la clase con su retrato, nivel, dados de acción y estados personales.
- El inspector utiliza las estadísticas Roguelite `Vida`, `CD`, `Movimiento`, `Iniciativa` y el recurso propio de la clase. Tanto el valor actual como el máximo pueden editarse durante el encuentro sin alterar la definición maestra.
- El token carga el inventario completo de la clase personal y conserva por separado la configuración equipada. El inspector identifica visualmente qué piezas están en uso y permite retirar objetos durante la aventura.
- Las piezas del inventario reutilizan en el inspector el lenguaje visual de las tarjetas Roguelite mediante una variante compacta.
- El inspector vuelve a separar los talentos equipados y los conjuros preparados del inventario físico mediante los mismos registros compactos de tres ranuras, iconos hexagonales y contadores `0/3` de la ficha Roguelite. La sincronización combina la selección personal con el catálogo maestro para conservar nombre, descripción e imagen; cada ranura puede marcarse como usada/disponible con persistencia inmediata en el token y abrir un acordeón adaptable para leer efecto, rasgos y requisitos. Al abrirlo, la previsualización duplicada desaparece y los textos extensos se mantienen dentro de un área de lectura con desplazamiento propio.
- La adaptación de ficha a token, los recursos del inspector y la presentación del equipamiento se inyectan desde la definición del modo Canvas. Board continúa usando su sincronización e inspector heredados.
- Las estadísticas del inspector recuperan la interacción táctil de barras: cada bloque modifica el valor actual y un único control compacto ajusta el máximo. Los nombres y colores siguen procediendo del nuevo modelo Roguelite.
- El retrato de un token con `linkedClassId` abre directamente esa clase desbloqueada dentro de la ficha del jugador, sin detenerse en la biblioteca de personajes tradicionales.

## Novedades: estado persistente de run Roguelite

- Cada clase personal puede mantener una `activeRun` independiente con estadísticas actuales y máximas, estados, inventario de la run, equipamiento, conjunto de armas activo, dinero, encuentro vigente y revisión.
- Al iniciar una run, el inventario materializa únicamente el equipamiento y las habilidades preparadas. Los identificadores mixtos de Firebase se comparan sin distinguir mayúsculas y minúsculas, por lo que conjuros como `PArx...` permanecen vinculados a su objeto y a su nombre en la ficha y el inspector.
- La definición de clase del máster continúa siendo la referencia de reglas y contenido. Los cambios realizados desde el Canvas se escriben exclusivamente en `players/{jugador}/rogueliteClasses/{clase}` y nunca modifican el catálogo maestro.
- `Confirmar cambios` conserva el flujo único del inspector: guarda la sala y, cuando existe el aviso `Hay cambios pendientes` bajo la vinculación, sincroniza también Vida, CD, Movimiento, Iniciativa, recurso, estados, inventario, equipo y dinero con la ficha personal.
- Al cambiar de encuentro, el Canvas crea el nuevo token desde la última revisión de la run sin exigir que el jugador vuelva a la ficha. Los tokens de salas anteriores quedan como instantáneas históricas y no pueden sobrescribir una revisión más reciente.
- Guardar cambios en la ficha personal actualiza la preparación de la run y sincroniza explícitamente el token del encuentro vigente. Board conserva por completo su flujo heredado.
- Cada guardado de la definición maestra incrementa su revisión y actualiza automáticamente todas las fichas personales existentes de esa clase. Una aventura activa recibe estadísticas y pool vigentes sin perder daño actual, estados ni botín. Las runs antiguas que guardaron un inventario vacío se reparan automáticamente al cargarse.
- La sincronización explícita de la ficha copia primero sus cinco estadísticas a `activeRun`; el token recibe esa misma revisión y ya no puede recuperar valores personales obsoletos guardados antes de resolver la definición maestra.
- La gestión de usuarios muestra por jugador y clase si la ficha está preparada o mantiene una aventura activa. `Finalizar aventura` elimina el estado temporal y devuelve esa ficha a la base vigente conservando su nivel y sus talentos personales.
- El listado del jugador muestra el estado de cada clase. En el Canvas, cualquier cambio relevante en el inspector activa `Hay cambios pendientes` dentro del bloque de vinculación; mover el token por el mapa no lo activa.
- Las fichas personales que ya están abiertas permanecen suscritas a su definición y configuración Roguelite: `Confirmar cambios`, los guardados del máster y `Finalizar aventura` actualizan estadísticas, estados e inventario sin recargar la página. Un borrador local sin guardar se conserva y recibe la última versión remota al confirmarlo o descartarlo.
- La entrada del jugador al Canvas muestra o actualiza su token únicamente después de que Firestore confirme la escritura. Si falla la sincronización, se restaura el último estado confirmado, los cambios permanecen pendientes y se muestra un aviso accionable en lugar de dejar una ficha visible solo para el jugador.

## Novedades: inventario interactivo en Canvas

- El inventario Roguelite del inspector admite reordenación directa mediante un tirador lateral, manteniendo intactas las tarjetas y la configuración de equipamiento.
- Una tarjeta de clase o enemigo puede arrastrarse fuera del inspector y soltarse sobre el Canvas. El objeto abandona el inventario, libera cualquier ranura que ocupase y aparece centrado como una pieza de media casilla en la celda libre señalada por una previsualización dorada.
- Los objetos depositados son entidades exclusivas del Canvas: no participan en iniciativa, colisiones ni reglas de combate y no existen en BoardCards.
- Las piezas del suelo se mueven directamente. Al soltarlas encima de una ficha controlada, esa ficha concreta las recoge; los objetos compatibles se equipan en el primer hueco habilitado y libre de su cinturón; un jugador no puede entregar objetos a fichas ajenas y el máster puede usar el mismo gesto con enemigos y aliados.
- Señalar una pieza del suelo abre sobre el mapa la tarjeta completa del inventario con su arte, rareza y reglas. No abre ni sustituye el inspector táctico.
- Soltar y recoger se persisten inmediatamente en el encuentro y en la run personal para que todos los jugadores vean la transferencia y no reaparezcan copias al cambiar de sala.
- El inventario persistido desde un token es autoritativo durante la aventura: la ficha personal no vuelve a introducir el equipamiento previo ni filtra botín recogido por coincidir con la pool maestra. Las runs anteriores guardadas desde Canvas se migran sin perder sus intercambios.
- La sincronización valida ahora la relación inventario–equipables: retirar o entregar un objeto libera todas sus ranuras aunque la copia del inspector use un identificador runtime distinto. El botín recogido normaliza nombres legacy y datos anidados, y conserva rareza, descripción y arte dentro del propio objeto al pasar del suelo a otra ficha.
- El arrastre incorpora una previsualización flotante y, en móvil, aparta temporalmente el inspector para dejar visible el mapa durante la caída.

## Novedades: bestiario Roguelite independiente

- `Fichas de enemigos` abre ahora un selector explícito entre `Rol tradicional` y `Roguelite`; el bestiario anterior y su colección `enemies` permanecen intactos.
- El selector adopta la misma estructura de biblioteca del Canvas y el registro Roguelite usa una cabecera compacta coherente con el bestiario tradicional, conservando sus acentos dorados.
- Las nuevas tarjetas se guardan en `rogueliteEnemies` y reproducen el dossier visual de Talentos: arte recortable en WebP, rareza semántica, nombre, descripción y cabecera integrada.
- El nombre y la descripción permanecen en modo lectura limpio hasta que el máster pulsa sobre ellos; clicar fuera o guardar cierra la edición.
- Cada enemigo define Vida, CD, Movimiento, Iniciativa fija, Base ofensiva y un dado de amenaza opcional entre D4 y D20.
- Las cinco estadísticas enemigas muestran valor actual y base mediante bloques individuales de color. Los campos numéricos permiten vaciar y sustituir el contenido, normalizan ceros iniciales y restauran `0` al salir si quedan vacíos.
- Las ranuras de equipo resumen daño, alcance y CD, muestran el coste mediante iconos de dados y separan los rasgos del objeto para poder consultarlos sin abrir el catálogo.
- Las habilidades enemigas reutilizables admiten daño, alcance y rasgos además de nombre, descripción e imagen; estos datos viajan también al inventario del token.
- El inspector denomina la sección simplemente `Inventario`, y las habilidades de enemigos se identifican como `Habilidad` sin el calificador de preparación propio de las clases.
- El primer guardado de una tarjeta nueva reconcilia el borrador local con su snapshot de Firebase por identificador, evitando que aparezca duplicada temporalmente.
- El editor de arte separa el retrato cuadrado del token y la cabecera panorámica de la tarjeta. Un análisis de saliencia local propone un encuadre adaptado a la zona visible y `Marcar foco` permite señalar con un toque el rostro o elemento principal; recorte y foco quedan persistidos para mantener la composición responsive.
- La cabecera utiliza un único recorte panorámico continuo. Se descartó la composición experimental por capas para evitar que las ilustraciones cuadradas revelen sus límites dentro del degradado informativo.
- Las estadísticas de las tarjetas de enemigo admiten entre 0 y 20 bloques. Las tarjetas pueden reordenarse mediante arrastre o controles anterior/siguiente y guardan su posición en Firebase; los resúmenes de equipo reutilizan el icono neutro de dos dados y muestran los rasgos sin un rótulo redundante.
- Equipamiento y habilidades disponen de una a cuatro ranuras. El equipo se busca en el catálogo general; las habilidades pueden escribirse para una criatura o guardarse en `rogueliteEnemyAbilities` para reutilizarlas.
- `Añadir al encuentro` escribe un token `rogueliteEnemy` exclusivamente en el encuentro emitido por `gameSettings/canvasVisibility` dentro de `canvas_scenarios`. No utiliza ni modifica `BoardSection`.
- El inspector del Canvas reconoce el nuevo perfil, presenta sus cinco estadísticas con barras editables y conserva equipo y habilidades mediante las tarjetas compactas del inventario Roguelite.
- **Catálogo visual de la Forja**: entradas compactas con arte integrado, acento de rareza, valores de combate y rasgos del glosario. Las opciones de duplicar y eliminar se agrupan en un menú táctil; el editor móvil permite alternar entre campos y carta.
- El catálogo de la Forja utiliza la distribución compacta de la previsualización: identidad a la izquierda, arte integrado a la derecha y reglas debajo. Las entradas alinean su contenido arriba para evitar huecos sobre la imagen.
- Los objetos de la Forja sin ilustración muestran un fondo mineral con vetas diagonales y un degradado tenue del color de su rareza.
- El d20 compartido adopta una silueta triangular construida con diez facetas separadas, coherente con la referencia visual tanto en las tiradas de combate como en los selectores de Amenaza.
- La defensa del jugador presenta la CD como valor principal sobre una tarjeta con el arte y nombre de la armadura equipada. La reserva de dados queda centrada, distingue con claridad los estados disponible/seleccionado y la Presión restante conserva visible la CD efectiva.
- La tarjeta defensiva adopta la proporción horizontal de la Presión entrante y separa la CD mediante una columna lateral. El resolvedor de imágenes reconoce también las armaduras locales por nombre, incluida Armadura acolchada.
- Los ataques sin Amenaza omiten `threatDieSides` al crear el evento pendiente y la cola descarta propiedades indefinidas antes de persistirlo, evitando el rechazo de Firestore al sincronizar un ataque normal.

## Novedades: visión por equipo y estado Oculto en Canvas

- `Ensordecido` se retira del catálogo activo de estados y se sustituye por `Oculto`. Las configuraciones antiguas de Firebase se normalizan al leerlas para que el estado retirado no reaparezca y `Oculto` esté disponible sin una recarga manual.
- En Canvas, un token con `Oculto` sólo se renderiza para sus controladores y para jugadores que controlen alguna ficha con el mismo `Team ID`. Su nombre, estados, selección, efectos y entrada de iniciativa se ocultan junto con él.
- El máster ve los tokens ocultos que no tienen controladores de jugador —sus enemigos y piezas propias—, pero no recibe automáticamente la posición de un token oculto controlado exclusivamente por un jugador.
- Compartir `Team ID` concede la visión combinada de las fichas aliadas y se aplica al llegar la actualización del escenario. No añade permisos de movimiento o edición: `controlledBy` continúa siendo la única concesión de control.
- Propietario y aliados identifican un token `Oculto` mediante transparencia y varias capas de niebla animada ceñidas al interior del retrato; el efecto no invade el aro de selección y el icono de estado existente no cambia. Las trayectorias circulares cierran sobre el mismo fotograma para que el bucle sea continuo.
- El máster dispone en la barra del Canvas de `Mostrar ocultos`. Es una inspección local y no seleccionable: no elimina el estado, no concede detección y no modifica lo que reciben los jugadores.
- La detección por `Toque` se resuelve en cada intento de entrada, tanto si se mueve el oculto como si se acerca un enemigo. El primer contacto elimina `Oculto` y detiene la ruta para que el jugador decida cómo continuar.
- Las previsualizaciones enemigas no consideran la ocupación de tokens ocultos. Tras descubrirlos se recalcula la casilla: si admite Duelo/Formación, el token entra y paga el paso; si queda bloqueada por ocupación, tamaño o una Formación completa, conserva la última posición válida y el paso fallido no consume Movimiento.
- Una Formación con un miembro oculto tampoco se delata por composición: para espectadores sin acceso, el compañero visible permanece centrado. La distribución normal de dos fichas reaparece en cuanto el oculto se revela o pierde el estado.
- Los ataques directos no pueden seleccionar un objetivo oculto hostil. Atacar elimina `Oculto` del atacante después de resolver el ataque; las acciones futuras pueden declarar la misma regla mediante `revelaOculto`, mientras el movimiento ordinario conserva el estado si no hay detección por proximidad.

- **Botín en Canvas:** marcadores ilustrados con rareza, nombre contextual y estados de arrastre. El destinatario muestra «Suelta para recoger» y confirma la entrada al inventario junto al token. Se conserva la recogida al mover el personaje a la casilla; el detalle admite teclado y mantiene el hover al pasar al panel.

- El botín permanece recto. La recogida reutiliza un único aviso negro y dorado del HUD del token; la etiqueta del objeto se oculta sobre el destinatario para evitar solapamientos.

- **Ataque inminente:** ataque y CD comparten composición y escala numérica; la base ofensiva se alinea con los dados. La reserva defensiva permite seleccionar los dados directamente, y el resultado explica presión pendiente, defensa total y excedente.

- **Excedente defensivo:** jugadores y máster eligen reposicionarse o contraatacar usando todo el excedente. El contraataque valida el arma equipada y el alcance, aplica Presión directa sin nueva defensa y sincroniza daño/Resiste. El reposicionamiento concede casillas adicionales con salida de Duelo protegida; el contador del token muestra la reserva. Se anuncian Bloqueo perfecto y Reposicionamiento en el tablero.

- La preparación centra los dados de acción. El arma defensiva comparte la composición de la armadura; la defensa enemiga muestra su CD efectiva y el daño previsto tras reducir la Presión con los dados.

- **Defensa activa:** el pie del ataque pendiente usa un único botón contextual. Con equipo defensivo seleccionado muestra «Confirmar defensa» y ejecuta esa configuración; cuando no hay defensa disponible muestra «Recibir ataque».
- El botón conserva el acento rojo de la acción principal y el equipo defensivo se puede marcar, cambiar o desmarcar antes de confirmar.
- La selección de equipo defensivo se identifica con una única marca ✓ circular y discreta en la esquina de la tarjeta.


### Humo: rendimiento y aislamiento de visión (19/09/2026)

- Zonas y tokens comparten un contexto WebGL y las texturas del Fog de TokenMagic. El shader se prepara en tiempo ocioso; entrar en humo reutiliza el último fotograma sin recompilar ni cargar el retrato otra vez. Resolución procedural limitada a 128×128 y animación de hasta 24 actualizaciones por segundo, pausada fuera de pantalla o con la pestaña oculta.
- La velocidad del Fog baja de `2.2` a `0.75`, manteniendo el shader original y una deriva más tranquila. Se respeta la preferencia de movimiento reducido.
- La vista general reúne los observadores controlados y los aliados con el mismo `Team ID`; el máster comparte la visión de sus propias fichas. Dentro de una misma zona se ven todos los bandos. Zonas distintas mantienen visiones independientes.
- Seleccionar una ficha limita la perspectiva a esa ficha: dentro del humo desaparecen los tokens externos; desde fuera desaparecen los internos. `Mostrar ocultos` conserva la excepción de inspección del máster.
- Con niebla de guerra, la nube se ve desde fuera dentro del alcance normal de visión. Desde dentro, el mapa conserva el radio, las sombras de muros y el degradado habitual del token; los tokens exteriores permanecen ocultos. Sin niebla de guerra se conserva todo el mapa.
- El humo no se elimina por contacto. El estado explícito `Oculto` conserva sus reglas propias de detección. Se permiten ataques entre tokens que comparten humo y se bloquean los que cruzan su frontera.

- En perspectiva exclusiva desde el humo, los retratos conservan su contraste y solo reciben una bruma al 20 %. El estado explícito `Oculto` mantiene su intensidad habitual. El primer fotograma se copia antes de pintar, se evita cargar una máscara de imagen en fichas circulares y se precargan los retratos de residentes con un máximo de cuatro solicitudes simultáneas.
- `Mostrar ocultos` solo desactiva la interacción de siluetas que la perspectiva no puede ver. Las fichas visibles del máster siguen siendo arrastrables, incluidas las fichas de jugadores que mueve al humo; la selección conserva su propia perspectiva durante el movimiento.

- Cuando todos los observadores están dentro del humo y la niebla de guerra está activada, el entorno exterior recibe un velo oscuro adicional del 50 % para orientarse de forma tenue. Se conservan el radio y el degradado de visión; el interior de las zonas compartidas queda libre de ese velo.

- El velo exterior del humo aumenta y disminuye progresivamente durante 450 ms al entrar y salir, con inversión suave si se cruza de nuevo. La ocultación de tokens sigue siendo inmediata; con movimiento reducido, el velo también cambia inmediatamente.

- **Desplegador de combate del máster:** control compacto de 56×48 px con una única flecha hacia arriba, fondo oscuro y borde dorado continuo acorde al HUD. Admite teclado y toque, presenta foco visible y respeta el área segura inferior. Su margen inferior de 32 px lo alinea con las indicaciones del canvas.

- El plegado se integra en la barra de «Acciones», «Clase» y «Objetos», alineado a su altura y compartiendo su fondo y borde exterior. Solo muestra una flecha hacia abajo y conserva una superficie táctil mínima de 44×44 px. También está disponible sin ficha seleccionada.

- **Equipamiento al recoger botín:** los objetos compatibles se colocan automáticamente en el primer hueco libre y habilitado del cinturón, tanto al mover la ficha sobre el botín como al entregárselo directamente. Se respeta la capacidad configurada y nunca se sustituye equipo: sin hueco, permanece en el inventario. Armas, armaduras, accesorios y habilidades conservan la selección manual. La asignación se guarda en la aventura y puede cambiarse o quitarse desde la ficha como hasta ahora.

- **Uso de objetos fuera de combate:** al abrir un objeto con efecto configurado se generan automáticamente dados de prueba con el perfil de la ficha (3d6 si no tiene perfil; dado de amenaza para enemigos). El selector los identifica como «Dados de prueba» y cada nuevo intento renueva la tirada. El alcance, la colocación, la confirmación, el consumo del objeto y la persistencia del efecto siguen el flujo habitual. Los dados temporales no crean una ronda ni alteran los dados de combate; durante preparación y combate se usan los recursos normales.

- **Trayectoria de lanzamiento:** la bomba muestra un arco fino desde el token hasta el centro de la plantilla y un indicador de distancia/alcance sobre la curva, manteniendo el indicador central. El trazo y las etiquetas conservan tamaño legible al hacer zoom. Durante la colocación, el HUD deja paso a una barra inferior con Lanzar, Recolocar y Cancelar, botones de 64 px en móvil y 96 px en escritorio, con área segura móvil. Un dedo ajusta la plantilla y la fija al soltar; el pellizco se reserva al zoom y no confirma la colocación. Cancelar o recolocar no consume el objeto ni el dado.

- La confirmación de lanzamiento comparte el ancho y la altura del panel central de CombatHUD (hasta 672 px), sus espacios, bordes, radios y jerarquía de iconos y texto. La cabecera de estado encaja sobre el panel como las pestañas de combate.

- Los objetos del HUD se centran también en móvil. Si superan el ancho disponible, la fila conserva el desplazamiento horizontal y permite acceder al primero y al último.

- **Reglas de equipo más compactas:** las habilidades nuevas ya no añaden alcance y rasgos al final de la descripción. Inventario y selector separan también ese pie en copias antiguas, conservando ambos datos en sus campos. Las tarjetas de equipo muestran las reglas completas con desplazamiento en su área de descripción, sin botón para desplegarlas. El selector conserva los extractos con «Ver reglas completas» / «Ver menos»: se puede desplegar el texto sin equipar la habilidad y su cabecera mantiene alcance y rasgos visibles.

- **Perfil de armas equipadas:** Daño, Alcance y Coste se leen en tres columnas con etiquetas discretas, valores destacados y separadores finos. Las cartas estrechas muestran tres filas para conservar la legibilidad; se mantiene la composición ilustrada de las manos.

- **Armas a dos manos:** ambas ranuras permanecen visibles. La mano de apoyo muestra la imagen atenuada y el nombre del arma, el indicador de dos manos y la marca «Ocupada», con una conexión fina hacia la mano principal. Al desequipar se libera la mano de apoyo; compatible con ambos conjuntos y con móvil.

- **Selector de ataques:** la sincronización de fichas distingue los conjuntos de armas del equipo real y respeta el conjunto activo. Se descartan entradas sin nombre para evitar opciones vacías con coste 0 procedentes de tokens antiguos.

- **Ventanas de combate:** preparación, defensa y excedente comparten un panel compacto con resumen fijo de Vida prevista y desglose Ataque − Defensa → Presión restante / CD. El equipo defensivo usa filas ilustradas, con perfil y selección visibles. Recibir y defender son opciones explícitas para enemigos; el cambio de arma de contraataque se abre sobre el panel. Adaptado a móvil y horizontal, con foco de teclado contenido durante la resolución.

- El acabado de las ventanas de combate sigue los selectores de equipamiento: Cinzel y Alegreya, marco discreto, secciones ilustradas continuas, selección dorada y botones oscuros con énfasis en borde y texto.


### Canvas: reglas básicas v0.2.40

- El humo oculta también objetivos exteriores cuando la línea de visión cruza la nube. Las nubes que se solapan o comparten un lado forman una zona continua. La nube sigue visible en el radio de visión, proyecta sombra detrás y no otorga el estado Oculto. Desde dentro se conserva el velo exterior del 50 % y su transición; sin niebla de guerra solo desaparecen los tokens afectados.
- Las fichas grandes se resuelven por toda su huella. Una ficha parcialmente solapada participa a la vez en el interior de esa nube y en el exterior: puede ver y ser vista desde ambos lados siempre que exista una línea entre partes expuestas que no cruce Humo. Solo se trata como residente interior cuando toda su huella está cubierta. El retrato no se recorta ni recibe niebla completa por un contacto parcial; el área de Humo ya cubre visualmente la parte correspondiente.
- La corona de Vida de una ficha completamente dentro del Humo conserva sus bloques legibles, pero recibe un velo visual propio: menor saturación, brillo y contraste según la densidad de niebla. Selección y hover recuperan claridad sin eliminar el ambiente; una curación puede iluminar brevemente los bloques restaurados. La cobertura parcial no atenúa la corona completa.
- Al arrastrar una ficha, el Humo, la niebla de guerra y los objetivos visibles conservan la visión de la posición inicial; la ficha se previsualiza en destino sin dejar la pantalla en negro ni revelar información mediante un movimiento gratuito. Fuera de combate la visión cambia al soltarla; en combate, al confirmar el turno.
- El velo de Humo y el de `Oculto` comparten el shader TokenMagic original en WebGL. La copia de fotogramas conserva su buffer y comprueba que no esté vacío; cuando un dispositivo no puede ejecutar o copiar el shader, muestra una secuencia compacta capturada de ese mismo shader, con la misma apariencia y densidades para zona y retrato. No se sustituye por otra textura.
- Las entradas de curación del registro que incluyen imagen integran la ilustración en toda la superficie mediante el fundido del equipamiento; dado, resultado y recurso gastado permanecen legibles encima.
- La pérdida de Vida en fichas roguelite activa un destello breve sobre el retrato al mismo tiempo que cambian los segmentos de la corona. No se reproduce al cargar la escena, respeta movimiento reducido y no revela la Vida de enemigos a jugadores.
- Para revisar ese efecto sin combatir, el simulador local de `output/healing-potion-review` ofrece repetición y velocidades Normal, Lento y Muy lento en `http://127.0.0.1:4214/?review=damage`.
- Pesada mantiene el coste de dos dados al perder rasgos por Duelo, competencia o resistencia; los enemigos conservan su economía de acción principal. Cada descarga utiliza un solo catalizador: dos varitas ofrecen dos alternativas individuales, sin sumar perfiles.
- La armadura equipada neutraliza sus rasgos sin depender de bloques de durabilidad antiguos. Mallas distingue ataques cortantes de críticos arcanos; para armas personalizadas puede indicarse `damageFamily: 'cortante'`. Las piezas comunes también se reconocen por nombre. La Túnica permite elegir Crítico, Perforación, Conmoción o Empuje desde Ronda; la elección queda fijada y se reinicia al preparar otro combate.
- Derribado permite atacar y defenderse; impide movimiento ordinario, Sprint y reposicionamiento defensivo. Levantarse permite gastar todo el Movimiento básico aún sin usar o un dado disponible durante la activación. Cegado limita ataques y contraataques a objetivos en la misma casilla. Las comprobaciones se repiten al confirmar el ataque.
- Esta pasada no incorpora automatizaciones de Furia, Ataque furtivo, maná ni otras reglas de clase.


### Ignición visible de la brea

La brea consumida por Fuego deja una presentación de 5,2 segundos: propagación,
llamas sostenidas y brasas que se apagan. Las zonas conectadas comparten el inicio
persistido para que los observadores reproduzcan la misma fase, incluso al recibir
la escena con retraso. La presentación no penaliza movimiento, no causa daño
adicional y no se puede seleccionar. El máster limpia los restos visuales al acabar;
los clientes dejan de dibujarlos por tiempo aunque no haya máster conectado.
La brea sin quemar persiste entre rondas y se retira al terminar el combate.

La ignición avanza diagonalmente de la esquina superior izquierda a la inferior derecha durante 2,5 segundos; la brea todavía sin prender permanece oscura y las chispas aparecen solo tras el paso del fuego.


- Superposición Humo/Brea: la brea y su ignición se dibujan encima del humo para seguir siendo visibles, sin modificar la densidad del humo, con orden estable aunque se creen o arrastren las zonas en distinto orden. Los retratos conservan las manchas bajo su velo de humo y la Vida sigue legible. Se mantienen independientes terreno difícil y bloqueo de visión, conforme al documento maestro confirmado el 24/09/2026.


### Antídoto y Envenenado

- Envenenado bloquea la curación, no produce daño periódico, no se acumula y desaparece al finalizar el combate. Puede activarse o retirarse desde el inspector; su descripción ya utiliza las reglas vigentes.
- Armas con Venenosa/Veneno/Envenenado y el modificador temporal Venenosa aplican el estado solo cuando el ataque causa al menos un bloque de Vida. Se respetan las restricciones de rasgos por alcance y competencia; también se resuelve en contraataques. El registro muestra los estados aplicados.
- El Antídoto permite elegir al usuario o una criatura Envenenada a Toque (misma casilla, considerando la huella completa), consume una copia y el recurso seleccionado sin usar su valor. Reutiliza el panel plegable de consumibles. Los enemigos conservan las opciones de pago de consumibles: acción principal, movimiento o Amenaza, incluida la puntual.
- Se revalidan objetivo, estado, alcance, control, inventario y recurso al confirmar. Consumo y retirada se escriben juntos, incluidas las aventuras vinculadas de usuario y destinatario. El registro de uso muestra quién recibió el Antídoto, sin inventar una tirada o recuperación de Vida.
- Un velo verdoso irregular animado en los bordes del retrato identifica el veneno, preservando el rostro, marco y corona; comparte una textura Canvas2D entre fichas y respeta movimiento reducido. Desaparece al retirar el estado.

- Envenenado entra y se disipa durante 1,7 segundos en el retrato. La corona y la cifra de Vida transicionan entre rosa y verde, sin alterar los bloques llenos o vacíos; al retirar el veneno, incluido el Antídoto, el efecto se conserva durante su fundido de salida. Movimiento reducido evita el pulso de entrada.

### Combat poison presentation

Poison inflicted by attacks and counterattacks is revealed on the portrait, Life crown and status badge at the same point as the green Envenenado combat announcement, after defense and damage. Authoritative rules apply immediately; only presentation waits. Existing poison and manual application remain immediate, with a bounded fallback when a combat event cannot be received.

Antidote confirmation now keeps the direct-use HUD open for both players and enemies after selecting payment, preserving self/Toque target selection instead of showing bomb placement controls. Allied recipients do not require shared token control.

Antidotes now emit a shared, scene-synchronized cleansing pulse and a brief connecting trail when used on another creature. The effect respects visibility, reduced motion and scene-history deduplication, and never changes Life.

Antidote delivery now draws a directional arrow, carries the actual consumable artwork toward the recipient, then shakes the flask and reveals the cleansing pulse. The sequence lasts 3.2 seconds and includes a reduced-motion presentation.

Antidote artwork is preloaded and decoded from scene inventories on every observer client and again during preparation, sharing the existing image cache. The delivery animation displays warmed artwork immediately without a placeholder flash.

Role-playing character sheets now share the live Forge catalog, including custom objects and accessories. Existing inventory and equipped copies refresh their definitions by catalog identity (with unambiguous legacy-name fallback), preserving ownership, quantities, notes and equipment placement. These refreshed sheet changes use the normal character save flow; deleting a catalog definition does not delete owned items.

Canvas weapon competencies no longer interpret inventory categories such as `weapons` as missing training. Individual weapon options display structural traits such as Duelista while keeping them separate from offensive resolution and dual-weapon trait sharing. Roguelite token synchronization refreshes equipped and carried definitions from the Forge without resetting runtime Life, resources, slots or ownership. The live Estoque catalog entry was aligned with document v0.2.40: d6, Cercano, Marcial, one hand, one action die, Perforante and Duelista.

Rogue **Golpe sucio** now pauses eligible attacks after the weapon roll and before defense. With at least 1 Astucia, a rogue can reroll one base die from a Toque, Duelista or Arrojadiza weapon and keep either result, once per attack. Dual attacks validate each hand independently; action, bonus and Sneak Attack dice are excluded. Payment and the saved comparison update the scene and linked adventure atomically; retries cannot reroll or charge twice. Original and new Critical chains stay attached to their respective results. Declining costs nothing; keeping the original after rerolling still costs 1 Astucia. The choice survives synchronization and defense remains unavailable until it is complete. The new die uses a teal Astucia accent and the combat log records the expenditure. Resource generation and higher-level rogue abilities remain outside this implementation.

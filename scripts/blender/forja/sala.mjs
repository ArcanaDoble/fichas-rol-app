// Exclusivo de /reparto, servido en bucle local con un archivo aparte.
// La gaveta conoce los aros. Jugador.html sólo recibe su propia invitación.
const API = '/api/salas';
const consulta = async (ruta, llave, gesto) => {
  const respuesta = await fetch(ruta, {
    method: gesto ? 'POST' : 'GET',
    cache: 'no-store',
    headers: {
      ...(llave ? { Authorization: 'Bearer ' + llave } : {}),
      ...(gesto ? { 'Content-Type': 'application/json' } : {}),
    },
    body: gesto ? JSON.stringify(gesto) : undefined,
    signal: AbortSignal.timeout(10500),
  });
  if (respuesta.status === 204) return null;
  if (!respuesta.ok) {
    const causa = await respuesta.json().catch(() => ({}));
    const error = new Error(causa.error || 'No se ha podido abrir el ensayo.');
    error.codigo = respuesta.status;
    throw error;
  }
  return respuesta.json();
};

// En el primer cambio de puesto algunos controladores tardan varios segundos
// en enlazar los materiales. Se prepara el programa durante el trabajo con
// la gaveta. Sólo se consulta el resultado cuando la GPU anuncia que está listo.
async function prepararPuesto() {
  let gl, programa;
  try {
    if (typeof OffscreenCanvas !== 'function') return;
    gl = new OffscreenCanvas(2, 2).getContext('webgl2');
    const paralelo = gl?.getExtension('KHR_parallel_shader_compile');
    if (!paralelo) return;
    const { preparar } = await import('./acabados.mjs');
    if (!preparar || gl.isContextLost()) return;
    programa = gl.createProgram();
    preparar(gl, programa);
    gl.flush();
    const fin = performance.now() + 16500;
    while (!gl.getProgramParameter(programa, paralelo.COMPLETION_STATUS_KHR)) {
      if (gl.isContextLost() || performance.now() > fin) return;
      await new Promise((resolve) => setTimeout(resolve, 58));
    }
    if (gl.getProgramParameter(programa, gl.LINK_STATUS)) {
      gl.useProgram(programa);
      gl.flush();
    }
  } catch {
    // Opcional. La entrada directa de Jugador.html compila siempre por sí sola.
  } finally {
    if (programa) gl.deleteProgram(programa);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

export async function conectar() {
  const listo = prepararPuesto();
  // Al recargar se conserva el mismo ensayo. Ni el enlace limpio ni el puesto
  // que se abre aparte llevan la llave privada de la gaveta.
  const respaldo = 'velada.reparto.recarga';
  let credencial = history.state?.reparto;
  try {
    // Firefox puede descartar history.state al recargar. Cada pestaña
    // independiente usa su propia sesión y «Aparte» se abre sin opener.
    if (!credencial) credencial = JSON.parse(sessionStorage.getItem(respaldo));
  } catch {
    // La navegación privada puede deshabilitar el almacenamiento de sesión.
  }
  if (!credencial?.key || !credencial.id) {
    const { id, key } = await consulta(API, null, { op: 'botin-de-bran' });
    credencial = { id, key };
  }
  history.replaceState({ reparto: credencial }, '');
  try {
    sessionStorage.setItem(respaldo, JSON.stringify(credencial));
  } catch {
    // Queda disponible history.state en los navegadores que lo conservan.
  }
  const ruta = API + '/' + encodeURIComponent(credencial.id);
  const pedir = (gesto) => consulta(ruta, credencial.key, gesto);
  let ultima = await pedir();
  if (ultima.role !== 'master' || !ultima.table.gaveta)
    throw new Error('Esta sala no corresponde al ensayo de la gaveta.');
  let guardando = false,
    leyendo = false,
    aviso = false;
  let eventos;
  let puesto;
  function recibir(datos) {
    if (!datos || datos.rev < ultima.rev) return;
    ultima = datos;
    eventos.actualizar(datos.table);
  }
  async function consultar() {
    if (!eventos || guardando || leyendo || !eventos.libre() || document.hidden) return;
    leyendo = true;
    try {
      const datos = await consulta(ruta + '?despues=' + ultima.rev, credencial.key);
      if (!guardando && eventos.libre()) recibir(datos);
      if (aviso) eventos.avisar('La mesa vuelve a estar conectada.');
      aviso = false;
    } catch {
      if (!aviso) eventos.avisar('Comprueba la conexión con la sala de ensayo.');
      aviso = true;
    } finally {
      leyendo = false;
    }
  }
  async function enviar(gesto) {
    if (guardando) return;
    guardando = true;
    const orden = { op: 'botin.gesto', rev: ultima.rev, event: crypto.randomUUID(), ...gesto };
    try {
      // Si se pierde la respuesta, la misma acción se puede repetir sin duplicar la pieza.
      const resultado = await pedir(orden).catch((error) => {
        if (error.codigo) throw error;
        return pedir(orden);
      });
      recibir(resultado);
    } catch (error) {
      recibir(await pedir().catch(() => ultima));
      eventos.avisar(
        error.codigo === 409
          ? 'La mesa ha cambiado. Prueba de nuevo.'
          : error.codigo
            ? error.message
            : 'Sin conexión. Comprueba dónde está la pieza al volver.'
      );
    } finally {
      guardando = false;
      eventos.dibujar();
    }
  }
  return {
    get ocupado() {
      return guardando;
    },
    get historial() {
      return ultima.table.gaveta.deshacer;
    },
    get mostrando() {
      return puesto?.open || false;
    },
    enviar,
    escuchar(acciones) {
      eventos = acciones;
      recibir(ultima);
      setInterval(consultar, 900);
      window.addEventListener('focus', consultar);
      window.addEventListener('online', consultar);
      document.addEventListener('visibilitychange', consultar);
    },
    verBran() {
      if (puesto?.open) return puesto.close();
      const invitacion = new URLSearchParams({ s: credencial.id, k: ultima.invitation });
      puesto = verJugador(invitacion, listo, eventos.guia, () => {
        consultar();
        eventos.dibujar();
        puesto = null;
      });
    },
    otra() {
      try {
        sessionStorage.removeItem(respaldo);
      } catch {
        // Si el almacenamiento está bloqueado sólo hay que limpiar el historial.
      }
      history.replaceState(null, '');
      location.reload();
    },
  };
}

// En la misma pantalla se alternan los puestos. «Aparte» abre el cliente de
// jugador por sí solo, sin referencia a la ventana que dirige la prueba.
function verJugador(invitacion, listo, guia, alVolver) {
  const dialogo = document.createElement('dialog');
  dialogo.id = 'puesto';
  dialogo.setAttribute('aria-busy', 'true');
  dialogo.setAttribute('aria-label', 'Puesto de Bran');
  dialogo.innerHTML =
    '<div class="travesano">' +
    '<button id="volver-forja" autofocus aria-label="Volver a la gaveta" title="Volver a la gaveta (B)">' +
    '<svg aria-hidden="true"><use href="#volver"/></svg> Gaveta</button>' +
    '<span id="consejo" role="status">Entrando en el puesto de Bran…</span>' +
    '<a id="otra-mesa" target="_blank" rel="noopener noreferrer" aria-label="Abrir el puesto de Bran en otra pestaña">' +
    'Aparte <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M9 5H4v15h15v-5M9 15 20 4M12 4h8v8"/></svg></a></div>' +
    '<div id="entrada-bran" aria-hidden="true"><div><span>Bárbaro</span><strong>Bran</strong></div></div>' +
    '<iframe inert title="Mesa de Bran" referrerpolicy="no-referrer"></iframe>' +
    '<svg id="punta-bran" hidden aria-hidden="true" viewBox="0 0 40 43"><use href="#plumin"/></svg>';
  const marco = dialogo.querySelector('iframe');
  const punta = dialogo.querySelector('#punta-bran');
  const consejo = dialogo.querySelector('#consejo');
  dialogo.querySelector('#volver-forja').onclick = () => dialogo.close();
  const jugador = '/velada/Jugador.html?ficha=bran';
  dialogo.querySelector('#otra-mesa').href = jugador + '#' + invitacion;
  let suelo = [];
  let ocupado = false;
  function volver(e) {
    if (
      !e.repeat &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      e.key.toLowerCase() === 'b' &&
      !e.target.closest?.('input, textarea, [contenteditable]')
    ) {
      e.preventDefault();
      e.stopPropagation();
      dialogo.close();
    }
  }
  dialogo.addEventListener('keydown', volver);
  marco.addEventListener('velada:paso', (e) => {
    suelo = e.detail.floor;
  });
  let timer, rescate;
  function revelar() {
    if (!marco.inert) return;
    clearTimeout(rescate);
    marco.inert = false;
    dialogo.setAttribute('aria-busy', 'false');
    dialogo.querySelector('#entrada-bran').hidden = true;
  }
  function indicar() {
    if (document.hidden || !dialogo.open) return;
    if (marco.inert && marco.contentDocument.body?.dataset.sala !== 'juego') return;
    if (!guia()) {
      revelar();
      consejo.textContent = 'Puesto de Bran';
      clearInterval(timer);
      return;
    }
    const lector = marco.contentWindow?.render_game_to_text;
    const mesa = lector && JSON.parse(lector());
    const bran = mesa?.bran;
    if (!bran || !mesa.hero?.screen) return;
    revelar();
    const raiz = marco.contentDocument;
    const centro = (selector) => {
      const r = raiz.querySelector(selector)?.getBoundingClientRect();
      return r?.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
    };
    const frasco = centro('[data-gesto-bran="potion0"]');
    const pago = centro('#dice button[aria-label*="d6"]');
    const dado = centro('[data-gesto-bran="cura0"]');
    const gastado = centro('#rail-dice button[aria-label*="d6"]');
    let gesto;
    if (bran.recogiendo) gesto = ['La poción llega al cinturón.'];
    else if (bran.pocion?.fase === 'pago') gesto = ['Lleva un dado de Acción al frasco.', pago];
    else if (bran.pocion?.fase === 'd4')
      gesto = ['Arrastra el d4 del frasco y lánzalo en el mapa.', dado];
    else if (bran.pocion?.fase === 'lanzando') gesto = ['El d4 está en el aire.'];
    else if (bran.pocion?.fase === 'vacia')
      gesto = bran.curacion
        ? ['El dado determina la cura.']
        : ['Para rectificar, devuelve el frasco al cinturón.', frasco];
    else if (frasco && gastado && !pago)
      gesto = ['Recupera el dado de Gastados. Llévalo a Acción.', gastado];
    else if (frasco) gesto = ['Lleva la poción del cinturón a Bran.', frasco];
    else if (suelo.length) {
      const [x, y] = suelo[0];
      const lugar = mesa.cells.find((c) => c.x === x && c.y === y);
      gesto = ['Arrastra el botín hasta la peana de Bran.', lugar?.screen];
    } else gesto = ['Vuelve a la gaveta para repartir botín.'];
    const [texto, punto] = gesto;
    if (consejo.textContent !== texto) consejo.textContent = texto;
    const r = marco.getBoundingClientRect();
    const visible =
      punto && !ocupado && punto.x > 0 && punto.x < r.width && punto.y > 0 && punto.y < r.height;
    punta.toggleAttribute('hidden', !visible);
    if (visible) {
      const lado = punto.x > r.width - 60 ? -1 : 1;
      const x = r.left + punto.x + lado * 12 - 2;
      const y = r.top + punto.y - 50;
      const escala = r.width < 580 ? 0.72 : 1;
      punta.style.transform =
        'translate(' + x + 'px,' + y + 'px) scale(' + lado * escala + ',' + escala + ')';
    }
  }
  marco.onload = () => {
    if (!dialogo.open || !marco.hasAttribute('src')) return;
    const vista = marco.contentWindow;
    vista.addEventListener('keydown', volver, true);
    vista.addEventListener(
      'pointerdown',
      () => {
        ocupado = true;
        punta.setAttribute('hidden', '');
      },
      true
    );
    for (const fin of ['pointerup', 'pointercancel', 'blur'])
      vista.addEventListener(
        fin,
        () => {
          ocupado = false;
        },
        true
      );
    clearInterval(timer);
    timer = setInterval(indicar, 220);
    indicar();
  };
  dialogo.addEventListener(
    'close',
    () => {
      clearInterval(timer);
      clearTimeout(rescate);
      dialogo.remove();
      alVolver();
    },
    { once: true }
  );
  document.body.append(dialogo);
  dialogo.showModal();
  listo.then(() => {
    if (!dialogo.open) return;
    marco.src = jugador + '&practica=doble#' + invitacion;
    // Si hay un error de acceso hay que dejar ver la explicación del propio cliente.
    rescate = setTimeout(revelar, 12000);
  });
  return dialogo;
}

// El ensayo se abre en el ordenador del máster. Cada marco ejecuta el
// cliente jugable normal. La guía observa resultados, nunca manda jugadas.
(() => {
  const $ = (id) => document.getElementById(id);
  const frames = {
    gm: $('gm').querySelector('iframe'),
    hero: $('hero').querySelector('iframe'),
  };
  const narrow = matchMedia('(max-width: 930px)');
  const tabs = [...document.querySelectorAll('[data-mode]')];
  let director,
    player,
    invitation,
    failure,
    next,
    seenEnemy = false;
  const mode = () => document.body.dataset.view;

  function show(view) {
    document.body.dataset.view = view;
    tabs.forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.mode === view))
    );
    for (const seat of Object.keys(frames))
      $(seat).inert = view !== 'both' && view !== seat;
    guide();
  }
  for (const b of tabs) b.onclick = () => show(b.dataset.mode);
  $('follow').onclick = () => show(next);
  $('again').onclick = () => location.reload();
  $('outside').onclick = () => {
    if (invitation) window.open(invitation, '_blank', 'noopener,noreferrer');
  };
  narrow.onchange = () => show(narrow.matches ? next || 'hero' : 'both');
  const label = (id, value) => {
    if ($(id).textContent !== value) $(id).textContent = value;
  };
  function hint(n, seat, text, target = '') {
    const who = seat === 'gm' ? 'Máster' : 'Bran';
    next = seat;
    for (const [id, frame] of Object.entries(frames)) {
      const pointer = id === seat ? target : '';
      if (frame.dataset.pointer !== pointer) frame.dataset.pointer = pointer;
    }
    label('stage', n ? n + '/5 · ' + who : 'El paso del Fresno');
    label('hint', text);
    $('follow').hidden = !seat || mode() === 'both' || mode() === seat;
    label('follow', 'Ir a ' + who);
  }
  function guide() {
    if (failure) return hint(0, null, failure);
    if (!player || !director) return;
    if (player.collected)
      return hint(
        0,
        null,
        'Bran ha guardado el botín. Compruébalo en su puesto con Partida → Material → Mi alforja.'
      );
    if (player.floor.length) {
      const [x, y] = player.floor[0];
      return hint(
        5,
        'hero',
        'Arrastra el objeto de ' +
          String.fromCharCode(65 + x) +
          (y + 1) +
          ' a la peana de Bran para guardarlo.',
        x + ',' + y
      );
    }
    if (!seenEnemy && !player.chest)
      return hint(
        1,
        'hero',
        'Pulsa la puerta al final de la escalera, entre D2 y D3. Mira qué aparece al otro lado.',
        'door'
      );
    if (!player.chest)
      return hint(
        2,
        'hero',
        'Arrastra la peana de Bran a F4. Mira por la ventana hacia F2.',
        '5,3'
      );
    if (director.floor.length)
      return hint(
        4,
        'gm',
        'El objeto está fuera de la vista de Bran. Muévelo a E5.',
        '4,4'
      );
    const panel = frames.gm.contentDocument.getElementById('alijo');
    if (!panel || panel.hidden)
      return hint(
        3,
        'gm',
        'Clic derecho o pulsación larga sobre el cofre de F2. Solo el máster verá la reserva.',
        'chest'
      );
    if (!director.open)
      return hint(
        3,
        'gm',
        'Pulsa «Abrir». Bran verá la tapa levantada y el contenido seguirá en secreto.'
      );
    return hint(
      4,
      'gm',
      'Pulsa la poción y después la loseta E5. Comprueba qué ve Bran.',
      '4,4'
    );
  }

  for (const [seat, frame] of Object.entries(frames)) {
    frame.addEventListener('velada:paso', ({ detail }) => {
      if (seat === 'gm') {
        if (!director) {
          const drawer = frame.contentDocument.getElementById('alijo');
          if (drawer)
            new MutationObserver(guide).observe(drawer, {
              attributes: true,
              attributeFilter: ['hidden'],
            });
        }
        director = detail;
      } else {
        player = detail;
        seenEnemy ||= player.enemy;
        $('outside').disabled = false;
      }
      $(seat).dataset.ready = '';
      if (player && director) failure = '';
      guide();
    });
  }
  async function start() {
    show(narrow.matches ? 'hero' : 'both');
    const create = await fetch('/api/salas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'paso-del-fresno' }),
    });
    if (!create.ok) throw Error();
    const { id, key } = await create.json();
    const result = await fetch('/api/salas/' + encodeURIComponent(id), {
      headers: { Authorization: 'Bearer ' + key },
      cache: 'no-store',
    });
    if (!result.ok) throw Error();
    const data = await result.json();
    if (data.role !== 'master' || !data.invitation) throw Error();
    // Las credenciales van en el fragmento de cada cliente. No se escriben
    // en la barra exterior, el DOM, las capturas ni el almacén de la partida.
    const token = (k) => '#' + new URLSearchParams({ s: id, k });
    const guest = token(data.invitation);
    // Compartir exclusivamente la variante de taller indicada. Cada puesto
    // conserva sus propias credenciales y puede comparar la pieza en local.
    const tallado =
      new URLSearchParams(location.search).get('modelo') === 'tallado';
    const model = tallado ? '&modelo=tallado' : '';
    invitation =
      '/velada/Jugador.html' + (tallado ? '?modelo=tallado' : '') + guest;
    frames.gm.contentWindow.location.replace(
      '/velada/?escena=paso&practica=doble' + model + token(key)
    );
    frames.hero.contentWindow.location.replace(
      '/velada/Jugador.html?practica=doble' + model + guest
    );
    setTimeout(() => {
      if (!director || !player) {
        failure =
          'Algún puesto tarda en cargar. Pulsa Repetir si la mesa no responde.';
        guide();
      }
    }, 30000);
  }
  // Resumen público de la práctica para comprobar el recorrido en navegador.
  window.render_game_to_text = () =>
    JSON.stringify({
      mode: mode(),
      ready: !!(director && player),
      stage: $('stage').textContent,
      hint: $('hint').textContent,
      player,
      director,
    });
  start().catch(() => {
    failure =
      'No se pudo preparar la sala. Abre esta prueba en el PC del máster y pulsa Repetir.';
    guide();
  });
})();

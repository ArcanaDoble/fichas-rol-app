/* Mismo gesto de ratón o toque. Al soltar fuera de un destino no se gasta nada. */
(() => {
  const B = Bran;
  const $ = (id) => document.getElementById(id);
  const celda = (pos) => document.querySelector('[data-pos="' + pos + '"]');
  const actor = 'bran';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tabla = $('mapa');
  const cantidad = (n, uno, muchos) => n + ' ' + (n === 1 ? uno : muchos);
  let s = B.inicio(),
    dibujar,
    anteriores = [],
    seleccion = '',
    sobre = '',
    agarre = null,
    anime,
    instante = 0;
  let aviso = '',
    resultados = [],
    suelta;
  let anteriorEdicion = null;
  const formaciones = {};
  const pendientes = [];
  const porId = (id) => s.dados.find((d) => d.id === id);
  const esArma = (id) => id === 'espada' || id === 'hacha';
  const fuera = () => s.sala === 'carro';
  function boton(act, texto, cls = '', attrs = '') {
    return (
      '<button data-act="' +
      act +
      '" class="' +
      cls +
      '" ' +
      attrs +
      '>' +
      texto +
      '</button>'
    );
  }
  function pareja(opciones, actual, etiqueta, accion) {
    return (
      '<div class="vetas" role="group" aria-label="' +
      etiqueta +
      '">' +
      opciones
        .map(([id, nombre]) =>
          boton(
            accion,
            nombre,
            '',
            'data-val="' + id + '" aria-pressed="' + (actual === id) + '"'
          )
        )
        .join('') +
      '</div>'
    );
  }
  function leyenda(a, b) {
    return (
      '<div class="titulos"><span>' +
      a +
      '</span><small>' +
      b +
      '</small></div>'
    );
  }
  function parrafo(titulo, contenido) {
    return (
      '<p class="ayuda"><strong>' + titulo + '</strong>' + contenido + '</p>'
    );
  }
  function disponible(d) {
    if (s.fin || ['usado', 'expuesto'].includes(d.donde)) return false;
    if (s.fase === 'entrada') return d.id === 'a6';
    if (s.fase === 'reparto') return true;
    if (s.fase === 'defensa') return d.tipo === 'accion';
    return (
      ['cuerno', 'verja'].includes(s.sala) && s.fase === 'pasos' && B.enRango(s)
    );
  }
  function rotuloDado(d) {
    const dd = s.fichas.find((o) => o.id === d.donde);
    if (dd) return dd.pos;
    const r = {
      usado: 'Usado',
      golpe: 'Vigía',
      defensa: 'Bran',
      expuesto: 'Expuesto',
    };
    if (r[d.donde]) return r[d.donde];
    if (d.tipo === 'furia') return 'Furia';
    if (d.tipo === 'critico') return 'Crítico';
    return d.tipo === 'arma' ? 'Arma' : 'Acción';
  }
  function botonDado(d) {
    const fuera = d.donde !== 'mano';
    const leyenda = rotuloDado(d);
    const titulo =
      (d.tipo === 'furia' ? 'Furia' : d.tipo === 'accion' ? 'Acción' : 'Arma') +
      ' d' +
      d.caras +
      ' · ' +
      (d.v ?? 'por tirar') +
      ' · ' +
      leyenda;
    const ficha =
      '<img class="pieza" src="' +
      Tallado.iconoDado(d) +
      '" draggable="false" alt="' +
      (d.v ?? 'd' + d.caras) +
      '">';
    return boton(
      'dado',
      ficha + '<small>' + leyenda + '</small>',
      'dado',
      'data-elegido="' +
        (seleccion === d.id) +
        '" data-en="' +
        fuera +
        '" data-id="' +
        d.id +
        '" data-tomar="' +
        d.id +
        '" title="' +
        titulo +
        '" aria-label="' +
        titulo +
        '" aria-pressed="' +
        (seleccion === d.id) +
        '"' +
        (disponible(d) ? '' : ' disabled')
    );
  }
  function cubilete(ds) {
    return (
      '<div class="cubilete ' +
      (ds.length > 4 ? 'muchos' : '') +
      '" id="cubilete">' +
      ds.map(botonDado).join('') +
      '</div>'
    );
  }
  function hacha(posible) {
    return boton(
      'hacha',
      '<strong>Hacha de batalla</strong><small>' +
        (posible ? 'Lanzar el d8' : 'd8 · Sangrado') +
        '</small>',
      'arma-mesa hacha ' + (posible ? 'activa' : ''),
      'data-tomar="hacha" aria-label="Lanzar el hacha de batalla"'
    );
  }
  function relevo() {
    const a = Object.keys(B.salas);
    const sig = a[(a.indexOf(s.sala) + 1) % a.length];
    return boton(
      'siguiente',
      'Probar ' + B.salas[sig].nombre.toLowerCase(),
      'principal',
      'data-val="' + sig + '"'
    );
  }
  function controles() {
    const barrido = B.esBarrido(s);
    $('colocar').hidden = !barrido;
    $('colocar').textContent = anteriorEdicion ? 'Cancelar' : 'Colocar';
    $('registro').hidden = !!anteriorEdicion;
    $('repetir').textContent = anteriorEdicion ? 'Restaurar' : 'Repetir';
    $('repetir').title = anteriorEdicion
      ? 'Volver a la formación de ejemplo'
      : 'Repetir con las mismas tiradas (R)';
    $('tiradas').hidden = fuera() || !!anteriorEdicion;
    if (anteriorEdicion) {
      $('variantes').innerHTML = parrafo(
        'Colocar rivales',
        'Mueve las peanas entre C y D. Si ya hay alguien en el destino, intercambian sus lugares.'
      );
      $('mano').innerHTML =
        '<p class="ayuda">Con «Al azar» siempre hay un ángulo de Barrido con Arrollar. Prueba si también lo hay sin empujar.</p>';
      $('turno').innerHTML =
        '<div class="doble">' +
        boton('caminos', 'Preparar «Dos caminos»', 'secundario') +
        boton('sortear', 'Al azar', 'secundario') +
        '</div>' +
        boton('confirmar', 'Jugar esta formación', 'principal');
      return;
    }
    const arrollar = pareja(
      [
        ['si', 'Con Arrollar'],
        ['no', 'Sin Arrollar'],
      ],
      s.arrollar ? 'si' : 'no',
      'Probar esta formación',
      'cambiar'
    );
    let botones = '',
      mano = '',
      turno = '';
    if (fuera()) {
      botones =
        arrollar +
        pareja(
          [
            ['no', 'Suelto'],
            ['si', 'Encadenado'],
          ],
          s.cadena ? 'si' : 'no',
          'Estado del carro',
          'cadena'
        );
    } else if (barrido || s.sala === 'verja') {
      botones = arrollar;
    } else {
      botones =
        pareja(
          [
            ['A', 'A · Atacar'],
            ['B', 'B · Devolver'],
            ['M', 'Maestro'],
          ],
          s.modo,
          'Variante de Furia',
          'modo'
        ) +
        pareja(
          [
            ['no', 'Ellos primero'],
            ['si', 'Bran primero'],
          ],
          s.primero ? 'si' : 'no',
          'Iniciativa',
          'primero'
        );
    }
    $('variantes').innerHTML = botones;
    if (s.fin) {
      turno =
        '<p class="fin ' +
        (s.fin.ok ? 'exito' : '') +
        '"><strong>' +
        s.fin.titulo +
        '</strong>' +
        s.fin.detalle +
        '</p>';
      if (barrido) {
        mano = leyenda('Reparto', 'CD 4') + cubilete(s.dados);
        turno += boton('deshacer', 'Cambiar el reparto', 'secundario');
      }
      if (s.sala === 'cuerno' || s.sala === 'verja') {
        turno += boton('registro', 'Ver los golpes', 'secundario');
      }
      turno += relevo();
    } else if (fuera()) {
      mano = parrafo(
        'Carro de mineral',
        s.cadena
          ? 'Está sujeto a la roca. ¿Romperías la cadena con Fuerza o buscarías cómo abrir el candado?'
          : 'Esta carga se mueve entre dos personas. Intenta apartarla sin pedir ayuda.'
      );
      turno = s.cadena
        ? boton(
            'cadena',
            'Probar con la cadena suelta',
            'principal',
            'data-val="no"'
          )
        : relevo();
    } else if (s.sala === 'verja' && s.fase === 'pasos') {
      const ataque = B.comprometidos(s);
      const libres = B.acciones(s, 'mano');
      const placa = B.placa(s);
      mano =
        leyenda('Acción', placa ? 'Placa activa' : 'Placa en C2') +
        cubilete(s.dados);
      turno = libres.length || ataque.length ? hacha(ataque.length) : '';
      if (!ataque.length && (s.ataques || !s.pasos)) {
        const termino =
          placa && !s.fichas[1].hp && libres.length
            ? 'Abrir con el ' + libres[0].v + ' libre'
            : 'Terminar turno';
        turno += boton(
          'terminar',
          termino,
          placa && !s.fichas[1].hp ? 'principal' : 'secundario'
        );
      } else
        turno +=
          '<p class="ayuda">Rivales con CD 4. Al abrir la verja se dispara un virote de 8 de Presión.</p>';
    } else if (s.fase === 'reparto') {
      const falta = B.en(s, 'mano').length;
      const r = B.repartos(s);
      mano =
        leyenda(
          'Reparte el golpe',
          falta
            ? cantidad(falta, 'dado libre', 'dados libres')
            : 'Todo repartido'
        ) + cubilete(s.dados);
      turno =
        '<div class="medida">' +
        r
          .map(
            (o) =>
              '<span class="' +
              (o.heridas >= o.hp ? 'bien' : '') +
              '">' +
              o.pos +
              ' · ' +
              o.p +
              ' / ' +
              4 * o.hp +
              '</span>'
          )
          .join('') +
        '</div>' +
        boton(
          'resolver',
          'Resolver Barrido',
          'principal',
          falta || r.some((o) => !o.dados.length) ? 'disabled' : ''
        );
    } else if (barrido) {
      const listo = B.enRango(s);
      mano = leyenda('Acción', 'El arma usa ambos dados') + cubilete(s.dados);
      turno =
        boton(
          'espada',
          '<strong>Mandoble</strong><small>' +
            (listo ? 'Lanzar Barrido' : '2d8 · Barrido') +
            '</small>',
          'arma-mesa ' + (listo ? 'activa' : ''),
          'data-tomar="espada" aria-label="Lanzar Barrido con el mandoble"'
        ) +
        (s.pasos === 0 && !listo
          ? boton('deshacer', 'Retroceder un paso', 'secundario')
          : '<p class="ayuda">Los arqueros tienen CD 4. Debes alcanzar a ambos a la vez. La diagonal cuenta.</p>');
    } else if (s.fase === 'reto') {
      mano = parrafo(
        'Primera flecha',
        s.modo === 'B'
          ? 'Puedes dar un d6 al arquero. Suma el resultado a su flecha y guarda esa cara para el hacha.'
          : 'Si te expones, la flecha suma un d6 y ganas 1 de Furia después de defenderte.'
      );
      turno =
        boton(
          'aceptar',
          s.modo === 'B' ? 'Prestar el d6' : 'Exponerme',
          'principal'
        ) + boton('evitar', 'Dejarlo pasar', 'secundario');
    } else if (s.fase === 'entrada') {
      const cuenta =
        '3 + ' +
        s.entrada.tiro +
        (s.entrada.extra ? ' + ' + s.entrada.extra + ' rojo' : '') +
        ' = ' +
        s.presion;
      mano =
        leyenda('Primera flecha', cuenta) +
        cubilete(s.dados.filter((d) => d.tipo === 'accion'));
      turno =
        parrafo('Defensa', 'Usa el 6 en este disparo. Te quedan el 4 y el 2.') +
        boton('entrada', 'Defender con el 6', 'principal');
    } else if (s.fase === 'pasos') {
      const hechos = B.en(s, 'golpe');
      const listos = s.dados.filter((d) => d.donde !== 'usado');
      const posible = B.acciones(s, 'golpe').length > 0;
      mano =
        leyenda(
          B.modos[s.modo],
          hechos.length
            ? 'Sobre el vigía · ' + hechos.length
            : listos.some((d) => d.tipo === 'furia')
              ? 'Acción y Furia'
              : 'Solo Acción'
        ) + cubilete(listos);
      turno =
        hacha(posible) +
        (s.ataques
          ? boton('pasar', 'Esperar la flecha', 'secundario')
          : '<p class="ayuda">' +
            (s.modo === 'A'
              ? 'El d6 suma al hacha y a la próxima flecha.'
              : !listos.some((d) => d.tipo === 'furia')
                ? 'Esta vez empiezas sin Furia.'
                : s.modo === 'B'
                  ? 'El d6 rojo conserva su valor al gastarlo.'
                  : 'Cada Furia añade un d8 de arma y da Crítico.') +
            '</p>');
    } else if (s.fase === 'defensa') {
      const defensa = B.sumar(B.acciones(s, 'defensa'));
      const exp = B.sumar(B.en(s, 'expuesto'));
      const lista = s.dados.filter(
        (d) => ['mano', 'defensa'].includes(d.donde) && d.tipo === 'accion'
      );
      const cuenta =
        '3 + ' +
        s.flecha +
        (exp ? ' + ' + exp + ' de Furia' : '') +
        ' = ' +
        s.presion;
      mano =
        (s.sala === 'verja'
          ? leyenda('Virote', 'Presión 8')
          : leyenda('Última flecha', cuenta)) +
        (lista.length
          ? cubilete(lista)
          : '<p class="ayuda">Has gastado toda tu Acción.</p>');
      const heridas = Math.min(s.hp, B.bajas(s.presion - defensa, s.cd));
      turno =
        parrafo(
          s.presion + ' − ' + defensa + ' contra CD ' + s.cd,
          heridas
            ? 'Perderías ' + cantidad(heridas, 'vida', 'vidas') + '.'
            : 'El disparo no te heriría.'
        ) +
        boton(
          'defender',
          lista.length && !defensa
            ? 'Recibir sin defender'
            : s.sala === 'verja'
              ? 'Desviar el virote'
              : 'Resolver la flecha',
          'principal'
        );
    }
    $('mano').innerHTML = mano;
    $('turno').innerHTML = turno;
  }
  function pista() {
    if (aviso) return aviso;
    if (anteriorEdicion)
      return seleccion
        ? 'Elige el destino en C o D.'
        : 'Arrastra a un rival o toca su peana y después una casilla de C o D.';
    if (s.fin) {
      if (s.sala === 'verja')
        return 'Cambia Arrollar y repite. ¿Qué te ha costado despejar C2?';
      if (fuera()) return 'Prueba el mismo paso con el carro encadenado.';
      if (B.esBarrido(s)) {
        if (!s.fin.ok)
          return 'Deshaz para revisar los dados sin volver a tirar.';
        return B.clave(s.formacion) === B.clave(B.caminos)
          ? 'El guardia sigue en C1. Repite por otra ruta y compara dónde acaba Bran.'
          : 'Prueba otra formación en Colocar o repite con otros dados.';
      }
      return 'Pulsa otra Furia para repetir la escena con las mismas tiradas.';
    }
    if (seleccion === actor)
      return 'Elige una casilla de destino. Puedes deshacer cada jugada.';
    if (s.sala === 'verja') {
      if (s.fase === 'defensa')
        return B.acciones(s, 'defensa').length
          ? 'El dado protege a Bran. Puedes retirarlo hasta resolver el disparo.'
          : 'La verja se abre. Lleva tu dado a Bran para defenderte del virote.';
      if (seleccion) return 'Elige a un rival en tu casilla o a un paso de ti.';
      if (B.comprometidos(s).length)
        return 'Arrastra el hacha al mismo enemigo o toca el arma para lanzar.';
      if (!s.pasos && s.pos !== 'C2')
        return 'Ya no llegas a la placa. Deshaz el paso para cambiar de ruta.';
      if (s.ataques) {
        const golpe = s.historial
          .slice()
          .reverse()
          .find((v) => v.titulo.startsWith('Hacha')).detalle;
        if (B.placa(s) && !s.fichas[1].hp)
          return golpe + ' ¿Otro golpe o te defiendes del virote de 8?';
        if (!B.acciones(s, 'mano').length)
          return golpe + ' Aún puedes mover a Bran.';
        return golpe + ' Te queda otro golpe.';
      }
      if (B.duelo(s))
        return 'En Duelo la placa queda bloqueada. Puedes golpear al guardia.';
      if (B.enRango(s))
        return 'Lleva un dado al rival y después el hacha. Puedes arrastrar o tocar.';
      return 'Puedes dar un paso, golpear y volver a moverte. La placa está en C2.';
    }
    if (seleccion)
      return s.fase === 'reparto'
        ? 'Toca el arquero que recibe el dado. Toca el dado para recuperarlo.'
        : ['defensa', 'entrada'].includes(s.fase)
          ? 'Pon el dado sobre Bran para defender.'
          : 'Pon el dado en el vigía. Puedes retirarlo antes de lanzar.';
    switch (s.fase) {
      case 'reto':
        return 'El arquero apunta a Bran. Decide antes de que lance la flecha.';
      case 'entrada':
        return 'Arrastra el 6 hasta Bran o tócalo y después toca su peana.';
      case 'reparto':
        return B.en(s, 'mano').length
          ? 'Arrastra cada dado a un arquero o toca dado y destino. Al menos uno por arquero.'
          : B.repartos(s).some((o) => !o.dados.length)
            ? 'Cada arquero debe recibir al menos un dado.'
            : 'Puedes mover cualquier dado antes de resolver el golpe.';
      case 'defensa':
        return (
          (s.ultimo ? s.historial.at(-2).detalle + ' ' : '') +
          (B.acciones(s, 'mano').length
            ? 'Lleva la Acción que te queda a Bran para defender.'
            : 'Resuelve la última flecha.')
        );
    }
    if (fuera() && !s.pasos)
      return 'El carro sigue en el cruce. Deshaz el paso para acercarte de frente.';
    if (B.esBarrido(s)) {
      if (B.duelo(s))
        return 'Estás en Duelo. Tu mandoble pierde Barrido al compartir casilla.';
      if (B.enRango(s))
        return 'Tienes a los dos al alcance. Arrastra el mandoble a un arquero o toca el arma.';
      if (s.pasos === 0)
        return 'Desde aquí no alcanzas a los dos. Deshaz el paso para buscar otro ángulo.';
    }
    if (s.sala === 'cuerno' && B.enRango(s)) {
      if (B.acciones(s, 'golpe').length)
        return 'Añade dados o lanza el hacha al vigía. Toca un dado para retirarlo.';
      if (s.ataques)
        return (
          s.historial.at(-1).detalle +
          ' ¿Otro hachazo o guardas Acción para defender?'
        );
      return s.dados.some((d) => d.tipo === 'furia' && d.donde === 'mano')
        ? 'Pon un dado de Acción en el vigía. Puedes añadir Furia. Lanza con el hacha.'
        : 'Pon un dado de Acción en el vigía y arrástrale el hacha para lanzar.';
    }
    if (!s.pasos) return 'No llegas al vigía. Deshaz el paso para acercarte.';
    return s.pos === 'A2'
      ? 'Arrastra a Bran hacia la galería o toca la casilla de destino.'
      : 'Elige dónde pisar. La roca cierra el paso.';
  }
  function pintarPista() {
    $('frase').textContent = pista();
    $('frase').className = aviso ? 'alerta' : '';
  }
  function plano() {
    $('celdas').innerHTML =
      B.celdas
        .filter(B.libre)
        .map((p) => {
          const [x, y] = Tallado.caja(p),
            o = B.pieza(s, p);
          const quien =
            (s.pos === p ? ' Bran' : '') +
            (o
              ? ' ' +
                o.nombre +
                (o.id === 'centro' && !['cuerno', 'verja'].includes(s.sala)
                  ? ''
                  : ' ' + o.hp + ' de vida')
              : '');
          const tomar = anteriorEdicion
            ? o
              ? ' data-tomar="' + p + '"'
              : ''
            : s.pos === p && s.fase === 'pasos' && s.pasos
              ? ' data-tomar="bran"'
              : '';
          return boton(
            'celda',
            '',
            '',
            'style="left:' +
              (100 * x) / Tallado.w +
              '%;top:' +
              (100 * y) / Tallado.h +
              '%;width:' +
              (100 * Tallado.l) / Tallado.w +
              '%;height:' +
              (100 * Tallado.l) / Tallado.h +
              '%" data-pos="' +
              p +
              '" aria-label="' +
              p +
              quien +
              '"' +
              tomar
          );
        })
        .join('') +
      Tallado.colocados(s)
        .filter((q) => disponible(q.d))
        .map(({ d, x, y, r, pos }) => {
          const titulo =
            'Recuperar el ' + (d.v ?? 'd' + d.caras) + ' de ' + rotuloDado(d);
          const lado = 2 * r;
          return boton(
            'recoger',
            '',
            'colocado',
            'data-tomar="' +
              d.id +
              '" data-placed="' +
              d.id +
              '" data-destino="' +
              pos +
              '" aria-label="' +
              titulo +
              '" style="left:' +
              (100 * (x - lado / 2)) / Tallado.w +
              '%;top:' +
              (100 * (y - lado / 2)) / Tallado.h +
              '%;width:' +
              (100 * lado) / Tallado.w +
              '%;height:' +
              (100 * lado) / Tallado.h +
              '%"'
          );
        })
        .join('');
  }
  function trazar() {
    if (!dibujar) return;
    dibujar(s, {
      sobre,
      seleccion,
      colocando: !!anteriorEdicion,
      arrastrando: agarre?.activo ? agarre.id : null,
      previo: anime?.previo,
      suelta: anime?.suelta,
      t: anime ? anime.t : 1,
    });
  }
  let raf = 0;
  function avanzar(ms) {
    instante += ms;
    if (anime) {
      anime.t = Math.min(1, (instante - anime.inicio) / anime.ms);
      if (anime.t >= 1) anime = null;
    }
    trazar();
  }
  function animar(previo) {
    cancelAnimationFrame(raf);
    anime = null;
    const movimiento =
      previo &&
      (previo.pos !== s.pos ||
        s.fichas.some((o, i) => o.pos !== previo.fichas[i]?.pos));
    if (
      !reduce &&
      previo &&
      (movimiento || suelta || Tallado.colocados(s).length)
    ) {
      anime = {
        previo,
        inicio: instante,
        t: 0,
        suelta,
        ms: movimiento ? (suelta ? 190 : 300) : 175,
      };
      let antes = performance.now();
      const frame = (ahora) => {
        if (!anime) return;
        avanzar(Math.max(0, ahora - antes));
        antes = ahora;
        if (anime) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }
    trazar();
  }
  function actualizar(previo) {
    const foco = document.activeElement;
    const teclado = foco?.matches('button:focus-visible')
      ? { ...foco.dataset }
      : null;
    $('salas').innerHTML = Object.entries(B.salas)
      .map(([k, v]) =>
        boton(
          'sala',
          v.nombre.replace(/^(La|El) /, '<span class="articulo">$1 </span>'),
          '',
          'data-val="' + k + '" aria-pressed="' + (s.sala === k) + '"'
        )
      )
      .join('');
    const desafio =
      B.esBarrido(s) && B.clave(s.formacion) === B.clave(B.caminos);
    $('objetivo').textContent = anteriorEdicion
      ? 'Dispón tu propia emboscada.'
      : desafio
        ? 'Dos caminos. Abate a los dos arqueros.'
        : B.salas[s.sala].objetivo;
    $('pasos').textContent = anteriorEdicion
      ? 'C · D'
      : s.fin
        ? 'Fin'
        : s.fase === 'reparto'
          ? 'Barrido'
          : s.fase === 'defensa'
            ? 'Defensa'
            : s.fase === 'pasos'
              ? cantidad(s.pasos, 'paso', 'pasos')
              : 'Flecha';
    $('deshacer').disabled = !anteriores.length;
    $('tiradas').hidden = fuera();
    $('tiradas').textContent = s.semilla ? 'Dados libres' : 'Dados fijos';
    $('tiradas').title = 'Cambiar las tiradas';
    $('vida').innerHTML =
      '<span></span>' + s.hp + ' / 8 <span class="cd">CD ' + s.cd + '</span>';
    plano();
    controles();
    pintarPista();
    animar(previo);
    if (teclado && document.activeElement === document.body) {
      const nuevo = [
        ...document.querySelectorAll('button:not(:disabled)'),
      ].find((el) =>
        ['act', 'pos', 'id', 'val'].every(
          (attr) => el.dataset[attr] === teclado[attr]
        )
      );
      (
        nuevo ||
        document.querySelector('#turno button:not(:disabled)') ||
        celda(s.pos)
      )?.focus({ preventScroll: true });
    }
  }
  function alerta(mensaje) {
    aviso = mensaje;
    pintarPista();
    trazar();
  }
  function mostrar(juego, pista = '') {
    const previo = s;
    s = juego;
    seleccion = '';
    aviso = pista;
    sobre = '';
    actualizar(previo.sala === s.sala ? previo : null);
  }
  function ordenar(orden) {
    try {
      const estado = B.jugar(s, orden);
      if (JSON.stringify(estado) === JSON.stringify(s)) return;
      anteriores.push(s);
      // Un arrastre largo se valida entero. Al deshacer, se recupera un paso.
      if (orden.tipo === 'mover' && B.distancia(s.pos, orden.a) === 2)
        anteriores.push(B.jugar(s, { tipo: 'mover', a: 'B2' }));
      if (estado.fin) {
        resultados.unshift({
          titulo:
            B.esBarrido(s) && B.clave(s.formacion) === B.clave(B.caminos)
              ? 'Dos caminos'
              : B.salas[s.sala].nombre,
          config: B.configuracion(s),
          casilla: estado.pos,
          modo:
            s.sala === 'cuerno'
              ? B.modos[s.modo] +
                (s.primero ? ' · Bran primero' : ' · Ellos primero')
              : s.arrollar
                ? 'Con Arrollar'
                : 'Sin Arrollar',
          dados: s.semilla || 'Fijos',
          resultado: estado.fin.titulo,
          detalle: estado.fin.detalle,
        });
        resultados = resultados.slice(0, 12);
      }
      mostrar(estado);
    } catch (e) {
      if (!(e instanceof B.GestoInvalido)) throw e;
      alerta(e.message);
    }
  }
  function cambiar(opciones) {
    if (anteriorEdicion && !opciones.sala) {
      anteriores.push(s);
      mostrar(B.inicio({ ...B.configuracion(s), formacion: null }));
      return;
    }
    if (opciones.sala) {
      anteriorEdicion = null;
      opciones.formacion = formaciones[opciones.sala];
    }
    anteriores = [];
    mostrar(B.inicio({ ...B.configuracion(s), ...opciones }));
  }
  function editar() {
    if (anteriorEdicion) {
      const copia = anteriorEdicion;
      anteriorEdicion = null;
      anteriores = copia.anteriores;
      mostrar(copia.s);
      return;
    }
    anteriorEdicion = { s, anteriores };
    anteriores = [];
    mostrar(B.inicio(B.configuracion(s)));
  }
  function colocar(desde, a) {
    if (desde === a) {
      seleccion = '';
      actualizar();
      return;
    }
    if (!B.galeria.includes(a)) {
      alerta('Usa solo las casillas de las columnas C y D.');
      return;
    }
    const nuevo = B.recolocar(s, desde, a);
    anteriores.push(s);
    mostrar(nuevo);
  }
  function volver() {
    if (anteriores.length) mostrar(anteriores.pop());
    else if (seleccion) mostrar(s);
  }

  function dialogo(titulo, contenido) {
    $('titular').textContent = titulo;
    $('texto').innerHTML = contenido;
    if (!$('libro').open) $('libro').showModal();
    $('libro').scrollTop = 0;
  }
  function reglas() {
    const paso =
      '<h3>Arrollar · propuesta</h3><p>Una vez en tu turno, al entrar con un paso básico, desplazas una casilla en línea recta a un enemigo estándar solo o una carga suelta. Te quedas en su sitio. La casilla posterior debe estar libre y ser transitable. Sin hueco, compartir la casilla con un rival te pone en Duelo.</p>';
    const base =
      '<p>Las rocas cierran el paso. Bran tiene dos pasos gratuitos y una diagonal cuesta uno. Arrastra la peana o pulsa un destino. Deshacer recupera la posición anterior.</p>';
    const fin =
      (B.esBarrido(s)
        ? '<p>Usa <b>Colocar</b> para mover a los tres rivales o pedir una formación al azar. Si los colocas a mano, puede que no exista un ángulo de Barrido. <b>Relato</b> permite comprobarlo sin tirar y volver a jugar una formación anterior.</p>'
        : '') +
      '<p>Son ensayos de una sola jugada. Cambiar una opción reinicia esa escena con la misma mano. ' +
      (fuera() ? '' : 'Pulsa <b>Dados fijos</b> para probar otras tiradas. ') +
      'En <b>Relato</b> verás las cuentas y los últimos intentos de esta sesión.</p><p>Teclado · Tab y Entrar para elegir, Esc para soltar, R para repetir, Ctrl + Z para deshacer y F para pantalla completa.</p>';
    const prueba =
      s.sala === 'verja'
        ? '<h3>La placa de bronce</h3><p>Para abrir la verja, Bran debe ser el único que pisa C2 y el tirador de D1 debe haber caído. Puedes dejar vivo al guardia. Los dos tienen CD 4. El guardia tiene una vida y el tirador dos.</p><p>Puedes detenerte en B2, golpear y después avanzar. Coloca uno o los dos dados sobre un rival a un paso o en tu loseta. Lanza el hacha d8 sobre ese rival. Cada 4 de Presión le quita una vida.</p><p>Al abrir la verja se dispara un virote de 8 de Presión. Si te queda Acción puedes llevarla a Bran para defenderte. Tu CD es 7 con el escudo.</p><p>Sin Furia ni defensa enemiga. La prueba termina antes de aplicar Sangrado. En la tirada fija el hacha saca 4 en ambos golpes.</p>'
        : fuera()
          ? '<p>La carga suelta suele exigir dos personas. La prueba termina al apartarla. Si está encadenada, la solución pertenece a la mesa. El talento Fuerza sigue teniendo espacio para romper el cierre.</p>'
          : B.esBarrido(s)
            ? '<h3>El mandoble</h3><p>Los dos arqueros deben quedar a una casilla. En Duelo pierdes Barrido. Declara a ambos arrastrando el arma sobre uno o tocándola. Gastas el 4 y el 2 porque es Pesada. Los dos d8 del arma se tiran juntos y cada 8 natural permite tirar otro d8.</p><p>Reparte todos los dados, al menos uno por arquero. Una cara va entera a un solo rival. Cada 4 de Presión causa una herida. Los arqueros ya actuaron. Necesitas 8 contra el de dos vidas y 4 contra el de una. No hay Furia en este reto.</p>'
            : '<h3>El vigía · CD 4</h3><p>Empiezas con 2 vidas. El 6 de Acción defiende de la primera flecha. Si empiezas tú, ya lo gastaste. Ataca con el 4 y el 2, por separado o juntos. Cada golpe suma una tirada del hacha d8. El vigía no se defiende y no vuelve a activarse antes del final. El Sangrado no llega a actuar.</p><p>La última flecha llega aunque caiga el vigía. Pon sobre Bran los dados de Acción que quieras gastar. Pierdes una vida por cada 7 de Presión restante. El exceso de defensa no se juega en este ensayo.</p>' +
              '<h3>A · Pego primero</h3><p>Hasta dos d6 rojos preparados. Cada cara suma ahora al ataque y luego al siguiente golpe que recibas, antes de defender. Después los recuperas. Los rojos no explotan.</p><h3>B · Te lo devuelvo</h3><p>Antes de la primera flecha puedes prestarle un d6. Sufres esa cara y la guardas para usarla en un ataque, sin volver a tirar. Si empiezas tú, no hay cara disponible.</p><h3>Maestro · Referencia</h3><p>Empiezas a cero. Puedes ganar Furia por exponerte, por una herida enemiga o por sacar un máximo de arma. Máximo dos ganancias en la ronda. Cada punto gastado añade un d8 de hacha. El ataque gana Crítico fuera de Duelo. La prueba termina tras la última flecha, sin segundo desafío.</p>';
    dialogo(B.salas[s.sala].nombre, base + paso + prueba + fin);
  }
  function relato() {
    const alcance = (si) => B.angulos(s, si).join(', ') || 'ninguna';
    const contraste = B.esBarrido(s)
      ? '<details><summary>Comprobar el alcance del Barrido</summary><p>Casillas desde las que puedes declarar el ataque tras dos pasos o menos, antes de tirar los dados.</p><p>Sin Arrollar · ' +
        alcance(false) +
        '<br>Con Arrollar · ' +
        alcance(true) +
        '</p></details>'
      : '';
    dialogo(
      'Relato de la cantera',
      '<p>' +
        B.salas[s.sala].objetivo +
        '</p>' +
        (s.historial.length
          ? s.historial
              .map(
                (line) =>
                  '<p><b>' + line.titulo + '</b> · ' + line.detalle + '</p>'
              )
              .join('')
          : '<p>Aún no has movido ninguna pieza.</p>') +
        contraste +
        (resultados.length
          ? '<h3>Últimos intentos</h3>' +
            resultados
              .map(
                (r) =>
                  '<p><b>' +
                  r.titulo +
                  '</b> · ' +
                  r.modo +
                  ' · ' +
                  r.dados +
                  '<br>' +
                  'Bran en ' +
                  r.casilla +
                  ' · ' +
                  r.resultado +
                  '<br>' +
                  r.detalle +
                  '<br>' +
                  boton(
                    'revivir',
                    'Volver a jugar',
                    'revivir',
                    'data-val="' + resultados.indexOf(r) + '"'
                  ) +
                  '</p>'
              )
              .join('')
          : '') +
        '<p>Se conserva solo mientras esta pestaña siga abierta.</p>'
    );
  }
  function poner(id, p) {
    if (anteriorEdicion) return colocar(id, p);
    const o = B.pieza(s, p);
    if (id === actor) return ordenar({ tipo: 'mover', a: p });
    if (id === 'espada') {
      if (!o || o.id === 'centro')
        return alerta(
          'Suelta el mandoble sobre un arquero para declarar el Barrido.'
        );
      return ordenar({ tipo: 'barrido' });
    }
    if (id === 'hacha') {
      if (!o) return alerta('Lleva el hacha al enemigo que recibe el golpe.');
      return ordenar({ tipo: 'hacha', a: p });
    }
    let donde = '';
    if (s.fase === 'reparto' && o && o.id !== 'centro') donde = o.id;
    if (s.fase === 'pasos' && s.sala === 'cuerno' && o) donde = 'golpe';
    if (s.fase === 'pasos' && s.sala === 'verja' && o) donde = o.id;
    if (['entrada', 'defensa'].includes(s.fase) && p === s.pos)
      donde = 'defensa';
    if (!donde)
      return alerta(
        s.fase === 'reparto'
          ? 'Deja el dado en uno de los arqueros.'
          : s.fase === 'pasos'
            ? 'Deja el dado en un rival.'
            : 'Defiende colocando el dado sobre Bran.'
      );
    ordenar({ tipo: 'dado', id, donde });
  }
  function click(b) {
    const { act, val, id, pos } = b.dataset;
    aviso = '';
    if (
      b.getAttribute('aria-pressed') === 'true' &&
      ['cambiar', 'cadena', 'primero', 'modo', 'sala'].includes(act)
    )
      return pintarPista();
    switch (act) {
      case 'colocar':
        return editar();
      case 'sortear': {
        anteriores.push(s);
        const formacion = B.repartirEmboscada(pendientes, s.formacion);
        return mostrar(
          B.inicio({ ...B.configuracion(s), formacion }),
          'Emboscada preparada. Puedes mover a los tres rivales o jugar tal cual.'
        );
      }
      case 'revivir': {
        const config = { ...resultados[Number(val)].config };
        $('libro').close();
        if (config.formacion) formaciones[config.sala] = config.formacion;
        return cambiar(config);
      }
      case 'caminos':
        anteriores.push(s);
        return mostrar(
          B.inicio({ ...B.configuracion(s), formacion: B.caminos }),
          'Dos caminos. Juega esta formación con y sin empujar.'
        );
      case 'confirmar':
        formaciones[s.sala] = s.formacion;
        anteriorEdicion = null;
        anteriores = [];
        mostrar(s);
        return;
      case 'sala':
      case 'siguiente':
        return cambiar({ sala: val, arrollar: val === 'cuerno' || s.arrollar });
      case 'cambiar':
        return cambiar({ arrollar: val === 'si' });
      case 'modo':
        return cambiar({ modo: val });
      case 'cadena':
      case 'primero':
        return cambiar({ [act]: val === 'si' });
      case 'deshacer':
        return volver();
      case 'repetir':
        return cambiar({});
      case 'reglas':
        return reglas();
      case 'registro':
        return relato();
      case 'cerrar':
        return $('libro').close();
      case 'tiradas':
        return dialogo(
          'Tiradas',
          '<p>La mano de Acción se conserva. Cambian las tiradas de arma' +
            (s.sala === 'cuerno'
              ? ', flechas y Furia'
              : s.sala === 'verja'
                ? '. La trampa siempre tiene Presión 8'
                : '') +
            '. Repetir mantiene la tirada para comparar jugadas. Cambiarla reinicia la escena.</p>' +
            (s.semilla
              ? '<p>Tirada actual · ' + s.semilla + '</p>'
              : '<p>Ahora usas la tirada de las hojas de prueba.</p>') +
            boton('azar', 'Lanzar dados nuevos', 'principal') +
            boton('fijas', 'Usar las tiradas del PDF', 'principal')
        );
      case 'azar':
      case 'fijas': {
        $('libro').close();
        const fijas = act === 'fijas';
        let semilla = 0;
        if (!fijas)
          do {
            semilla = 1 + Math.floor(Math.random() * 99999);
          } while (semilla === s.semilla);
        return cambiar({ semilla });
      }
      case 'recoger':
        if (seleccion && porId(seleccion))
          return poner(seleccion, b.dataset.destino);
        return ordenar({ tipo: 'dado', id: b.dataset.placed, donde: 'mano' });
      case 'dado':
        if (porId(id).donde !== 'mano')
          return ordenar({ tipo: 'dado', id, donde: 'mano' });
        seleccion = seleccion === id ? '' : id;
        actualizar();
        return;
      case 'celda':
        if (anteriorEdicion) {
          if (seleccion) return colocar(seleccion, pos);
          if (!B.pieza(s, pos)) return alerta('Primero elige una peana rival.');
          seleccion = pos;
          actualizar();
          return;
        }
        if (seleccion === actor && pos === s.pos) {
          seleccion = '';
          actualizar();
          return;
        }
        if (seleccion) return poner(seleccion, pos);
        if (s.fase === 'pasos' && pos === s.pos && s.pasos) {
          seleccion = actor;
          actualizar();
          return;
        }
        if (s.fase === 'pasos' && s.pasos)
          return ordenar({ tipo: 'mover', a: pos });
        if (s.fase === 'reparto')
          return alerta('Primero elige un dado de la ficha.');
        return pintarPista();
      case 'espada':
        return ordenar({ tipo: 'barrido' });
      case 'aceptar':
      case 'evitar':
        return ordenar({ tipo: 'reto', aceptar: act === 'aceptar' });
      case 'entrada':
        return ordenar({ tipo: 'dado', id: 'a6', donde: 'defensa' });
      case 'hacha':
      case 'resolver':
      case 'defender':
      case 'terminar':
      case 'pasar':
        return ordenar({ tipo: act });
    }
  }

  let omitirClick = false;
  let toque = null;
  document.addEventListener('click', (ev) => {
    if (omitirClick && ev.detail) {
      omitirClick = false;
      ev.preventDefault();
      return;
    }
    const b = ev.target.closest('button');
    if (b && !b.disabled) click(b);
    else if (ev.target === $('libro')) $('libro').close();
  });
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || !ev.isPrimary || agarre) return;
    omitirClick = false;
    const boton = ev.target.closest('button:not(:disabled)');
    toque =
      ev.pointerType === 'touch' && boton
        ? { boton, p: ev.pointerId, x: ev.clientX, y: ev.clientY }
        : null;
    const b = ev.target.closest('[data-tomar]');
    if (!b || b.disabled) return;
    agarre = {
      id: b.dataset.tomar,
      x: ev.clientX,
      y: ev.clientY,
      p: ev.pointerId,
      b,
      activo: false,
    };
    b.setPointerCapture(ev.pointerId);
  });
  function posicion(ev) {
    const r = tabla.getBoundingClientRect();
    const [x, y] = [
      ((ev.clientX - r.left) * Tallado.w) / r.width,
      ((ev.clientY - r.top) * Tallado.h) / r.height,
    ];
    const p = B.celdas.find((k) => {
      const [u, v] = Tallado.caja(k);
      return x >= u && x < u + Tallado.l && y >= v && y < v + Tallado.l;
    });
    return p || '';
  }
  function fantasma(id) {
    const sprite = document.createElement('canvas');
    sprite.id = 'fantasma';
    sprite.setAttribute('aria-hidden', 'true');
    sprite.width = sprite.height = 240;
    const c = sprite.getContext('2d');
    c.scale(2, 2);
    c.translate(60, 60);
    if (anteriorEdicion)
      Tallado.moneda(
        c,
        B.pieza(s, id).id === 'centro' ? 'vigia' : 'arco',
        0,
        8,
        43
      );
    else if (id === actor) Tallado.moneda(c, 'bran', 0, 8, 43);
    else if (esArma(id))
      Tallado.dibujaDado(c, { tipo: 'arma', caras: 8, v: null }, 45);
    else Tallado.dibujaDado(c, porId(id), 45);
    document.body.append(sprite);
    return sprite;
  }
  document.addEventListener('pointermove', (ev) => {
    if ($('libro').open) return;
    if (agarre && ev.pointerId !== agarre.p) return;
    const p = posicion(ev);
    if (agarre) {
      if (
        !agarre.activo &&
        Math.hypot(ev.clientX - agarre.x, ev.clientY - agarre.y) > 6
      ) {
        agarre.activo = true;
        agarre.sprite = fantasma(agarre.id);
        document.body.classList.add('agarre');
        agarre.b.classList.add('levantada');
        seleccion = esArma(agarre.id) ? '' : agarre.id;
        aviso = '';
        pintarPista();
        trazar();
      }
      if (agarre.activo) {
        agarre.sprite.style.left = ev.clientX + 'px';
        agarre.sprite.style.top =
          ev.clientY - (ev.pointerType === 'touch' ? 31 : 0) + 'px';
      }
    }
    if (sobre !== p) {
      sobre = p;
      trazar();
    }
  });
  function soltar() {
    if (!agarre) return;
    agarre.sprite?.remove();
    agarre.b.classList.remove('levantada');
    if (agarre.b.hasPointerCapture(agarre.p))
      agarre.b.releasePointerCapture(agarre.p);
    document.body.classList.remove('agarre');
    agarre = null;
  }
  document.addEventListener('pointerup', (ev) => {
    // Tras un arrastre rápido, el navegador puede omitir el siguiente click.
    // Reconocer solo toques breves en el mismo botón. El scroll cancela el gesto.
    if (toque && toque.p === ev.pointerId) {
      const { boton, x, y } = toque;
      toque = null;
      if (!agarre?.activo) {
        soltar();
        omitirClick = true;
        if (
          !boton.disabled &&
          Math.hypot(ev.clientX - x, ev.clientY - y) < 12 &&
          document
            .elementFromPoint(ev.clientX, ev.clientY)
            ?.closest('button') === boton
        )
          click(boton);
        return;
      }
    }
    if (!agarre || ev.pointerId !== agarre.p) return;
    const { id, activo } = agarre;
    soltar();
    if (!activo) return;
    omitirClick = true;
    seleccion = '';
    sobre = '';
    const p = posicion(ev);
    if (p && B.libre(p)) {
      if (p === s.pos && id === actor) {
        actualizar();
        return;
      }
      const r = tabla.getBoundingClientRect();
      suelta = {
        id,
        x: ((ev.clientX - r.left) * Tallado.w) / r.width,
        y:
          ((ev.clientY - r.top - (ev.pointerType === 'touch' ? 31 : 0)) *
            Tallado.h) /
          r.height,
      };
      try {
        poner(id, p);
      } finally {
        suelta = null;
      }
    } else if (
      porId(id)?.donde &&
      porId(id).donde !== 'mano' &&
      document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#ficha')
    ) {
      ordenar({ tipo: 'dado', id, donde: 'mano' });
    } else {
      actualizar();
      alerta('La pieza vuelve a su sitio. Suéltala sobre una casilla válida.');
    }
    trazar();
  });
  function cancelar() {
    soltar();
    seleccion = '';
    sobre = '';
    aviso = '';
    actualizar();
  }
  document.addEventListener('pointercancel', (ev) => {
    if (toque?.p === ev.pointerId) toque = null;
    if (agarre && ev.pointerId === agarre.p) cancelar();
  });
  window.addEventListener('blur', () => {
    toque = null;
    if (agarre) cancelar();
  });
  document.addEventListener('keydown', (ev) => {
    if ($('libro').open || ev.repeat) return;
    if (ev.key === 'Escape') {
      if (anteriorEdicion && !seleccion && !agarre) editar();
      else cancelar();
      return;
    }
    if (agarre) return;
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
      ev.preventDefault();
      volver();
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    switch (ev.key.toLowerCase()) {
      case 'r':
        cambiar({});
        break;
      case 'f':
        if (document.fullscreenElement)
          document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen?.().catch(() => {});
        break;
    }
  });
  window.render_game_to_text = () =>
    JSON.stringify({
      coordenadas:
        'A1 arriba a la izquierda, E3 abajo a la derecha. Columnas A–E, filas 1–3.',
      objetivo: $('objetivo').textContent,
      rocas: B.rocas,
      ...s,
      duelo: B.duelo(s),
      placaActiva: B.placa(s),
      dentroDelAlcance: B.enRango(s),
      seleccion,
      colocando: !!anteriorEdicion,
      gestos: [
        $('frase').textContent,
        ...[...document.querySelectorAll('button:not(:disabled)')]
          .filter((b) => b.getClientRects().length && !b.dataset.pos)
          .map((b) => b.innerText),
      ],
      dialogo: $('libro').open ? $('texto').innerText : null,
      puedeDeshacer: !!anteriores.length,
      animando: !!anime,
    });
  window.advanceTime = (ms) => {
    if (Number.isFinite(ms) && ms > 0) avanzar(ms);
  };
  Tallado.cargar()
    .then(() => {
      dibujar = Tallado.tablero(tabla);
      actualizar();
      $('espera').hidden = true;
    })
    .catch((e) => {
      console.error(e);
      $('espera').textContent = 'No se ha podido abrir la mesa. ' + e.message;
    });
})();

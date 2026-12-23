// Solo entran en la escena los datos proyectados para las credenciales de este enlace.
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
    x.toString(16).padStart(8, '0')
  ).join('');
export class Sala {
  constructor(update, notice, motion) {
    Object.assign(this, { update, notice, motion });
  }
  async request(path, body) {
    const headers = { Authorization: 'Bearer ' + this.key };
    const options = {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    };
    if (body) {
      options.method = 'POST';
      options.body = JSON.stringify(body);
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(this.url + path, options);
    if (res.status === 204) return;
    const data = await res.json();
    if (!res.ok)
      throw Object.assign(Error(data.error || 'El Patio no responde.'), {
        status: res.status,
      });
    return data;
  }
  async open() {
    const link = new URLSearchParams(location.hash.slice(1));
    let id = link.get('s'),
      key = link.get('k');
    if (!location.hash) {
      const res = await fetch('/api/salas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(15000),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      ({ id, key } = data);
      history.replaceState(
        null,
        '',
        '#' + new URLSearchParams({ s: id, k: key })
      );
    }
    if (!id || !key) throw Error('Abre la invitación completa de tu puesto.');
    this.url = '/api/salas/' + encodeURIComponent(id);
    this.id = id;
    this.key = key;
    await this.receive(await this.request(''));
    this.poll();
  }
  link(seat) {
    const key =
      seat === 'bran' ? this.state.invitation : this.state.invitations?.[seat];
    if (!key) return '';
    return (
      location.origin +
      '/velada/ensayo/#' +
      new URLSearchParams({ s: this.id, k: key })
    );
  }
  async receive(data) {
    if (!data || data.rev <= (this.state?.rev || 0)) return;
    this.state = data;
    await this.update(data);
  }
  async poll() {
    try {
      if (!this.paused && !document.hidden) {
        const data = await this.request('?despues=' + this.state.rev);
        if (!this.paused) await this.receive(data);
        if (this.offline) this.notice('Mesa sincronizada.');
        this.offline = false;
      }
    } catch (error) {
      if (!this.offline) this.notice(error.message + ' · Reconectando…');
      this.offline = true;
    }
    setTimeout(() => this.poll(), document.hidden || this.offline ? 2500 : 480);
  }
  async gestures() {
    if (!document.hidden && !this.offline && !this.paused) {
      try {
        this.motion(await this.request('/gestos'));
      } catch {
        /* Un gesto caduca sin modificar la sala. */
      }
    }
    setTimeout(
      () => this.gestures(),
      document.hidden || this.offline ? 2200 : 135
    );
  }
  share(body) {
    if (this.transmitting) return;
    this.transmitting = true;
    this.request('/gestos', body)
      .catch(() => {})
      .finally(() => {
        this.transmitting = false;
      });
  }
  // Solo cabe repetir el envío de una reserva aún vacía de la misma ronda.
  // Las caras, el gesto y el identificador de operación permanecen intactos.
  samePool(a, b, cmd) {
    if (
      !['pool', 'puesto.tirada'].includes(cmd.op) ||
      a.round !== b.round ||
      a.scene.instance !== b.scene.instance ||
      !b.scene.published ||
      a.roguelite?.encounter !== b.roguelite?.encounter ||
      b.roguelite?.phase !== 'iniciativa' ||
      !b.roguelite.pending.includes(cmd.actor)
    )
      return false;
    const sizes = (t) =>
      t.roguelite?.hands?.[cmd.actor]
        ?.filter((d) => !d.value)
        .map((d) => d.sides)
        .join(',');
    return sizes(a) && sizes(a) === sizes(b);
  }
  async send(cmd, rev = this.state.rev) {
    const event = uid();
    const initial = this.state.table;
    this.paused = true;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          await this.receive(await this.request('', { ...cmd, event, rev }));
          return true;
        } catch (e) {
          if (e.status !== 409 || attempt >= 3) throw e;
          const current = await this.request('');
          if (!this.samePool(initial, current.table, cmd)) throw e;
          rev = current.rev;
        }
      }
    } catch (e) {
      this.notice(e.message);
      await this.receive(await this.request('').catch(() => null));
      return false;
    } finally {
      this.paused = false;
    }
  }
}

let audio, bank;
export function enableSound() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    fetch('contactos-dados.wav')
      .then((r) => r.arrayBuffer())
      .then((b) => audio.decodeAudioData(b))
      .then((b) => {
        bank = b;
      })
      .catch(() => {});
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}
export function clack(speed, pan = 0) {
  if (!bank || document.hidden) return;
  const source = audio.createBufferSource(),
    gain = audio.createGain(),
    panner = audio.createStereoPanner();
  source.buffer = bank;
  gain.gain.value = Math.min(0.57, speed * 0.053);
  panner.pan.value = Math.max(-1, Math.min(1, pan));
  source.playbackRate.value = 0.88 + Math.random() * 0.22;
  source.connect(gain).connect(panner).connect(audio.destination);
  source.start(0, (4 + Math.floor(Math.random() * 4)) * 0.18, 0.17);
}

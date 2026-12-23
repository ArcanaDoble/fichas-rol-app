import { visual } from './rendererSurfaces';

const takes = {
  stone: [4, 4],
  wood: [17, 3],
  dice: [8, 5],
  rub: [13, 4],
  felt: [0, 4],
};
const bagTakes = { open: 0, fold: 1, close: 2, coin: 3, coins: 4 };

export function createTableAudio() {
  let context,
    bus,
    disposed = false,
    muted = false;
  const lidVoices = new Set();
  let leatherTake = 0;
  const banks = new Map(),
    previous = new Map();
  async function loadBank(name, audioContext) {
    try {
      const response = await fetch(visual(name));
      if (!response.ok || disposed) return;
      const bytes = await response.arrayBuffer();
      if (disposed) return;
      const decoded = await audioContext.decodeAudioData(bytes);
      if (!disposed) banks.set(name, decoded);
    } catch {
      // The browser can suspend or revoke audio while a sample is loading.
    }
  }
  function unlock() {
    if (disposed || muted) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio({ latencyHint: 'interactive' });
        bus = context.createGain();
        bus.gain.value = 0.65;
        bus.connect(context.destination);
        void loadBank('contactos-dados.wav', context);
        void loadBank('sonidos-bolsa.wav', context);
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {
      /* Device may be in silent mode. */
    }
  }
  function play(kind, strength = 0.5, delay = 0) {
    if (
      disposed ||
      muted ||
      !context ||
      context.state !== 'running' ||
      document.hidden
    )
      return;
    const bag = Object.prototype.hasOwnProperty.call(bagTakes, kind),
      buffer = banks.get(bag ? 'sonidos-bolsa.wav' : 'contactos-dados.wav');
    if (!buffer) return;
    const now = context.currentTime,
      last = previous.get(kind) || -1;
    if (now - last < (kind === 'rub' ? 0.12 : 0.045)) return;
    previous.set(kind, now);
    const range = takes[kind] || takes.wood,
      offset = bag
        ? bagTakes[kind] * 0.5
        : (range[0] + Math.floor(Math.random() * range[1])) * 0.18;
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = bag ? 0.965 + 0.07 * Math.random() : 0.9 + 0.14 * Math.random();
    filter.type = 'lowpass';
    filter.frequency.value =
      (kind === 'rub' ? 3400 : 12000) * (0.34 + 0.65 * Math.min(1, strength));
    gain.gain.value =
      Math.min(0.9, 0.05 + strength * 0.58) *
      (kind === 'rub' ? 0.35 : kind === 'close' ? 0.62 : 1);
    if (bag) {
      gain.gain.value = strength;
      source.connect(gain).connect(bus);
    } else source.connect(filter).connect(gain).connect(bus);
    const voice = { source, gain };
    if (['open', 'fold', 'close'].includes(kind)) lidVoices.add(voice);
    source.onended = () => {
      lidVoices.delete(voice);
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    source.start(now + delay, offset, bag ? 0.4 : 0.158);
  }
  function lid(open, flap, reduced) {
    for (const { source, gain } of lidVoices) {
      gain.gain.setTargetAtTime(0, context.currentTime, 0.004);
      source.stop(context.currentTime + 0.018);
    }
    lidVoices.clear();
    if (open) {
      play(leatherTake++ % 2 ? 'fold' : 'open', 0.68, reduced ? 0 : 0.032);
    } else {
      const animation = flap?.getAnimations().find((a) => a.transitionProperty === '--patio-bag-tip');
      const timing = animation?.effect.getComputedTiming();
      play('close', 0.66, timing ? (timing.delay + timing.activeDuration * 0.72) / 1000 : 0);
    }
  }
  function tone(type, from, to, duration, volume, delay = 0) {
    if (muted || disposed || context?.state !== 'running' || document.hidden) return;
    const time = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain).connect(bus);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.01);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  return {
    unlock,
    play,
    lid,
    fracture(bounce) {
      if (bounce) {
        tone('triangle', bounce, 210, 0.075, 0.034);
        return;
      }
      tone('sine', 145, 38, 0.23, 0.28);
      tone('triangle', 590, 115, 0.115, 0.11);
      tone('triangle', 1050, 270, 0.093, 0.084, 0.04);
      tone('sine', 1620, 720, 0.085, 0.035, 0.125);
    },
    mute(value) {
      muted = !!value;
      if (bus) bus.gain.value = muted ? 0 : 0.65;
    },
    dispose() {
      disposed = true;
      if (context) context.close().catch(() => {});
      banks.clear();
    },
  };
}

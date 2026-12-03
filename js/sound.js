/*
  Звук: Web Audio, все сэмплы декодируются один раз. Звуки — Kenney (CC0): Interface Sounds и Music Jingles,
  см. assets/sounds/LICENSE-*.txt. Браузер разрешает звук только после первого касания страницы,
  поэтому контекст «будится» на первом pointerdown/keydown.
*/

const NAMES = ['toy-1', 'toy-2', 'toy-3', 'ball', 'garland', 'decor', 'star', 'tap', 'toggle', 'tick', 'santa', 'santa-bye', 'blip'];
const PREF_KEY = 'trim-the-tree:sound';

export function createSound(base = 'assets/sounds/') {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = Ctx ? new Ctx() : null;
  const buffers = new Map();
  let master = null;
  let enabled = readPref();
  const listeners = new Set();

  function readPref() {
    try { return localStorage.getItem(PREF_KEY) !== 'off'; } catch { return true; }
  }

  if (ctx) {
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    for (const name of NAMES) {
      fetch(`${base}${name}.m4a`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${name}: ${r.status}`))))
        .then((data) => ctx.decodeAudioData(data))
        .then((buf) => buffers.set(name, buf))
        .catch(() => { /* без этого звука страница работает так же, только тише */ });
    }
    const wake = () => { if (ctx.state === 'suspended') ctx.resume(); };
    addEventListener('pointerdown', wake, { passive: true });
    addEventListener('keydown', wake);
  }

  /** @param {string} name @param {{ volume?:number, rate?:number, delay?:number }} opts */
  function play(name, { volume = 0.6, rate = 1, delay = 0 } = {}) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const buf = buffers.get(name);
    if (!buf) return;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    src.playbackRate.value = rate;
    gain.gain.value = volume;
    src.connect(gain).connect(master);
    src.start(ctx.currentTime + Math.max(0, delay));
  }

  function setEnabled(on) {
    enabled = on;
    try { localStorage.setItem(PREF_KEY, on ? 'on' : 'off'); } catch { /* без сохранения */ }
    if (on && ctx?.state === 'suspended') ctx.resume();
    listeners.forEach((fn) => fn(on));
  }

  return {
    play,
    setEnabled,
    get enabled() { return enabled; },
    get available() { return Boolean(ctx); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

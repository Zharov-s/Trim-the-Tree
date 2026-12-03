/*
  Звук: Web Audio, все сэмплы декодируются один раз. Эффекты - Freesound (CC0), фоновая музыка -
  «Nouvelle Noel», Kevin MacLeod (CC BY 4.0); источники в assets/sounds/CREDITS.md.
  Браузер разрешает звук только после первого касания страницы, поэтому контекст «будится»
  на первом pointerdown/keydown, и тогда же тихо вступает музыка. Кнопка «Звук» управляет и тем и другим.
*/

const NAMES = ['toy-1', 'toy-2', 'toy-3', 'ball', 'garland', 'decor', 'star', 'tap', 'toggle', 'tick', 'santa', 'santa-bye', 'blip'];
const PREF_KEY = 'trim-the-tree:sound';
const MUSIC_FILE = 'music.m4a';
const MUSIC_VOLUME = 0.25;
const MUSIC_FADE_IN = 2.5;   // секунды
const MUSIC_FADE_OUT = 0.8;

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
  }

  const music = createMusic(ctx, `${base}${MUSIC_FILE}`);
  const wake = () => {
    if (ctx?.state === 'suspended') ctx.resume();
    music.unlock();
    if (enabled && !document.hidden) music.fadeIn();
  };
  addEventListener('pointerdown', wake, { passive: true });
  addEventListener('keydown', wake);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) music.fadeOut();
    else if (enabled) music.fadeIn();
  });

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
    if (on) music.fadeIn(); else music.fadeOut();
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

/*
  Фоновая музыка: <audio> с повтором, пропущенный через GainNode, чтобы громкость плавно менялась
  везде, включая iOS (там audio.volume только для чтения). Файл не качается до первого жеста.
*/
function createMusic(ctx, src) {
  const el = new Audio();
  el.loop = true;
  el.preload = 'none';
  let gain = null;
  let unlocked = false;
  let pauseTimer = 0;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    el.src = src;
    if (!ctx) return;
    try {
      gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination);
    } catch {
      gain = null; // без Web Audio громкостью управляет сам элемент
    }
  }

  function rampTo(target, seconds) {
    if (gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(target, now + seconds);
    } else {
      el.volume = target;
    }
  }

  function fadeIn() {
    if (!unlocked) return;
    clearTimeout(pauseTimer);
    const started = el.play();
    if (started?.catch) started.catch(() => { /* браузер ещё не разрешил звук: вступим на следующем жесте */ });
    rampTo(MUSIC_VOLUME, MUSIC_FADE_IN);
  }

  function fadeOut() {
    if (!unlocked || el.paused) return;
    rampTo(0, MUSIC_FADE_OUT);
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => el.pause(), MUSIC_FADE_OUT * 1000 + 50);
  }

  return { unlock, fadeIn, fadeOut };
}

/*
  Снегопад на canvas поверх сцены. Три глубины: дальние снежинки мелкие и медленные, ближние крупнее.
  Курсор — как ветер: снежинки рядом с ним отлетают в сторону движения. Без сцены на экране и в скрытой
  вкладке снег не считается. При reduced motion — несколько неподвижных снежинок.
*/

const DENSITY = 1 / 7000; // снежинок на квадратный пиксель
const MAX_DPR = 2;
const WIND_RADIUS = 90;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} stage
 * @param {{ reduced:boolean }} env
 */
export function createSnow(canvas, stage, { reduced }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop() {} };
  let w = 0;
  let h = 0;
  let flakes = [];
  let raf = 0;
  let last = 0;
  let visible = true;
  const pointer = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };

  const make = (y) => {
    const depth = Math.random();
    return {
      x: Math.random() * w,
      y: y ?? Math.random() * h,
      r: 0.7 + depth * 2.1,
      vy: 14 + depth * 34,
      vx: 0,
      phase: Math.random() * Math.PI * 2,
      sway: 6 + depth * 12,
      alpha: 0.45 + depth * 0.5,
    };
  };

  function resize() {
    const r = stage.getBoundingClientRect();
    const dpr = Math.min(MAX_DPR, devicePixelRatio || 1);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(w * h * DENSITY);
    flakes = flakes.filter((f) => f.x < w && f.y < h).slice(0, want);
    while (flakes.length < want) flakes.push(make());
    if (reduced) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f4f6f9';
    for (const f of flakes) {
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(f.phase) * f.sway * 0.3, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const windOn = now - pointer.t < 160;
    for (const f of flakes) {
      f.phase += dt * 1.2;
      if (windOn) {
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < WIND_RADIUS * WIND_RADIUS) {
          const k = 1 - Math.sqrt(d2) / WIND_RADIUS;
          f.vx += (pointer.vx * 0.6 + dx * 0.8) * k * dt * 6;
        }
      }
      f.vx *= 1 - Math.min(1, dt * 1.6);
      f.x += (f.vx + Math.cos(f.phase) * f.sway * 0.25) * dt;
      f.y += f.vy * dt;
      if (f.y - f.r > h) Object.assign(f, make(-4));
      if (f.x < -10) f.x = w + 8;
      else if (f.x > w + 10) f.x = -8;
    }
    draw();
  }

  function run() {
    if (reduced || raf || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const dt = Math.max(16, e.timeStamp - pointer.t);
    pointer.vx = ((x - pointer.x) / dt) * 1000;
    pointer.vy = ((y - pointer.y) / dt) * 1000;
    if (Math.abs(pointer.vx) > 3000) pointer.vx = 0;
    pointer.x = x;
    pointer.y = y;
    pointer.t = e.timeStamp;
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) run(); else stop(); }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : run()));
  resize();
  run();
  return { stop };
}

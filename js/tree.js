/* Ёлка в SVG: ярусы с фестонами, ствол, гирлянда, украшения на 75 % и звезда. Только геометрия и её анимации. */

const NS = 'http://www.w3.org/2000/svg';
export const VIEW = Object.freeze({ w: 600, h: 760, cx: 300 });

/** Ярусы сверху вниз: верх, низ, полуширина сверху, полуширина снизу, число фестонов. */
const TIERS = [
  { top: 104, bottom: 242, th: 0, bh: 92, n: 3 },
  { top: 182, bottom: 340, th: 32, bh: 140, n: 4 },
  { top: 272, bottom: 448, th: 60, bh: 184, n: 5 },
  { top: 374, bottom: 560, th: 88, bh: 228, n: 6 },
  { top: 480, bottom: 676, th: 116, bh: 270, n: 7 },
];
const STAR = { x: VIEW.cx, y: 86, R: 34, r: 14 };
/**
 * Поля вокруг ёлки в рамке svg. narrow - узкая сцена, ёлке нужен воздух по бокам; wide - сцена пошире,
 * справа дом Санты; scene - раскладка на весь экран: место для ёлки уже отмерено вёрсткой,
 * поэтому сверху остаётся только запас под лучи звезды, и ёлка выходит крупнее.
 */
const FRAMES = Object.freeze({
  narrow: { x: 70, top: 120, bottom: 14 },
  wide: { x: 16, top: 120, bottom: 14 },
  scene: { x: 16, top: 30, bottom: 14 },
});

/** Создаёт SVG-элемент с атрибутами. */
export function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.append(node);
  return node;
}

const halfAt = (t, y) => t.th + ((t.bh - t.th) * (y - t.top)) / (t.bottom - t.top);
const f = (n) => n.toFixed(1);

function tierPath(t) {
  const { cx } = VIEW;
  const lx = cx - t.bh;
  const rx = cx + t.bh;
  const sag = 13;
  const h = t.bottom - t.top;
  let d = t.th === 0 ? `M${cx} ${t.top}` : `M${f(cx - t.th)} ${t.top} L${f(cx + t.th)} ${t.top}`;
  // боковины чуть вогнуты, как у еловой лапы
  d += ` Q${f(cx + t.th + (t.bh - t.th) * 0.62)} ${f(t.top + h * 0.62)} ${f(rx)} ${t.bottom - 4}`;
  const step = (rx - lx) / t.n;
  for (let i = 0; i < t.n; i += 1) {
    const x0 = rx - step * i;
    const x1 = x0 - step;
    d += ` Q${f((x0 + x1) / 2)} ${f(t.bottom + sag)} ${f(x1)} ${i === t.n - 1 ? t.bottom - 4 : t.bottom}`;
  }
  d += ` Q${f(cx - t.th - (t.bh - t.th) * 0.62)} ${f(t.top + h * 0.62)} ${t.th === 0 ? cx : f(cx - t.th)} ${t.top} Z`;
  return d;
}

/** Иней на кончиках лап: середина каждого фестона, обведённая белым. */
function frostPath(t) {
  const { cx } = VIEW;
  const rx = cx + t.bh;
  const step = (2 * t.bh) / t.n;
  const sag = 13;
  let d = '';
  for (let i = 0; i < t.n; i += 1) {
    const x0 = rx - step * i;
    const x1 = x0 - step;
    const y0 = t.bottom - (i === 0 ? 4 : 0);
    const y1 = i === t.n - 1 ? t.bottom - 4 : t.bottom;
    const qx = (x0 + x1) / 2;
    const qy = t.bottom + sag;
    const at = (k) => [
      (1 - k) ** 2 * x0 + 2 * (1 - k) * k * qx + k * k * x1,
      (1 - k) ** 2 * y0 + 2 * (1 - k) * k * qy + k * k * y1 - 2.2,
    ];
    const pts = [0.22, 0.34, 0.46, 0.58, 0.7].map(at);
    d += `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')} `;
  }
  return d.trim();
}

/** Штрихи хвои: ряды коротких «галочек», уходящих вниз от центра к краям, как у еловой лапы. */
function needles(t) {
  const { cx } = VIEW;
  const h = t.bottom - t.top;
  let d = '';
  [0.42, 0.72].forEach((k, row) => {
    const y = t.top + h * k;
    const half = halfAt(t, y) * 0.86;
    const step = 30;
    const n = Math.floor(half / step);
    for (let j = -n; j <= n; j += 1) {
      const x = cx + j * step + (row ? step / 2 : 0);
      if (Math.abs(x - cx) > half - 8) continue;
      const lean = (x - cx) / Math.max(half, 1);
      d += `M${f(x - 7)} ${f(y - 3 + lean * 2)} Q${f(x)} ${f(y + 4)} ${f(x + 7)} ${f(y - 3 - lean * 2)} `;
    }
  });
  return d.trim();
}

/** Точка внутри силуэта, с отступом от края, чтобы игрушки не висели в воздухе. */
export function insideTree(x, y) {
  return TIERS.some((t) => y > t.top + 26 && y < t.bottom - 8 && Math.abs(x - VIEW.cx) < halfAt(t, y) * 0.88 - 12);
}
export const TREE_BOUNDS = Object.freeze({ x: 30, y: 140, w: 540, h: 540 });

/** Точка на силуэте ёлки целиком (со звездой и стволом), с запасом margin. Для раскладки облачка Санты. */
export function onTree(x, y, margin = 0) {
  if (Math.hypot(x - STAR.x, y - STAR.y) < STAR.R + margin) return true;
  if (y > 660 && y < 732 && Math.abs(x - VIEW.cx) < 20 + margin) return true;
  return TIERS.some((t) => y > t.top - margin && y < t.bottom + 14 + margin
    && Math.abs(x - VIEW.cx) < Math.max(t.th, halfAt(t, Math.min(y, t.bottom))) + margin);
}

function starPoints(R, r) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? R : r;
    return [Math.cos(a) * rad, Math.sin(a) * rad];
  });
}

function buildStar(parent) {
  const g = el('g', { class: 'star', transform: `translate(${STAR.x} ${STAR.y})` }, parent);
  const pts = starPoints(STAR.R, STAR.r);
  const outline = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join(' ') + ' Z';
  const ghost = el('path', { d: outline, class: 'star__ghost' }, g);
  const rays = el('g', { class: 'star__rays' }, g);
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6 + Math.PI / 12;
    const inner = i % 2 ? 44 : 48;
    const outer = i % 2 ? 58 : 70;
    el('line', {
      x1: f(Math.cos(a) * inner), y1: f(Math.sin(a) * inner),
      x2: f(Math.cos(a) * outer), y2: f(Math.sin(a) * outer), class: 'star__ray',
    }, rays);
  }
  const lit = el('g', { class: 'star__lit' }, g);
  // гранёная звезда: у каждого луча светлая и тёмная половина, как у штампованной латуни
  for (let i = 0; i < 10; i += 2) {
    const tip = pts[i];
    const left = pts[(i + 9) % 10];
    const right = pts[i + 1];
    el('path', { d: `M0 0 L${f(left[0])} ${f(left[1])} L${f(tip[0])} ${f(tip[1])} Z`, class: 'star__facet star__facet--hi' }, lit);
    el('path', { d: `M0 0 L${f(tip[0])} ${f(tip[1])} L${f(right[0])} ${f(right[1])} Z`, class: 'star__facet star__facet--lo' }, lit);
  }
  return { g, ghost, rays, lit };
}

/** Провисающая нить с одного бока яруса на другой, чуть по спирали. */
function swag(t, at, tilt, depth) {
  const y0 = t.top + (t.bottom - t.top) * at;
  const y1 = y0 + tilt;
  const x0 = VIEW.cx - halfAt(t, y0) * 0.9;
  const x1 = VIEW.cx + halfAt(t, y1) * 0.9;
  return `M${f(x0)} ${f(y0)} Q${VIEW.cx} ${f((y0 + y1) / 2 + depth)} ${f(x1)} ${f(y1)}`;
}

const GARLAND = [
  { tier: 1, at: 0.52, tilt: 22, depth: 30 },
  { tier: 2, at: 0.5, tilt: 26, depth: 40 },
  { tier: 3, at: 0.48, tilt: 28, depth: 48 },
  { tier: 4, at: 0.46, tilt: 30, depth: 56 },
];
const BEADS = [
  { tier: 0, at: 0.66, tilt: 12, depth: 14 },
  { tier: 2, at: 0.84, tilt: -18, depth: 22 },
  { tier: 3, at: 0.82, tilt: -20, depth: 26 },
  { tier: 4, at: 0.8, tilt: -22, depth: 30 },
];
const BULB_TONES = ['brass', 'ivory', 'ember'];

function buildStrand(parent, spec, cls, spacing, makeDot) {
  const g = el('g', { class: cls }, parent);
  const line = el('path', { d: swag(TIERS[spec.tier], spec.at, spec.tilt, spec.depth), class: `${cls}__wire` }, g);
  const len = line.getTotalLength();
  const points = [];
  for (let s = spacing / 2; s < len; s += spacing) points.push(line.getPointAtLength(s));
  // pathLength ставим после замеров: дальше он нужен только для прорисовки штрихом
  line.setAttribute('pathLength', '1');
  const dots = points.map((p, i) => makeDot(g, p, i));
  return { g, line, dots };
}

function buildBow(parent, x, y, flip) {
  const g = el('g', { class: 'bow', transform: `translate(${f(x)} ${f(y)})${flip ? ' scale(-1 1)' : ''}` }, parent);
  const inner = el('g', { class: 'bow__inner' }, g);
  el('path', { d: 'M0 0 C-5 -9 -15 -10 -15 -3 C-15 3 -6 3 0 0 Z', class: 'bow__loop' }, inner);
  el('path', { d: 'M0 0 C5 -9 15 -10 15 -3 C15 3 6 3 0 0 Z', class: 'bow__loop bow__loop--lo' }, inner);
  el('path', { d: 'M-1 1 L-6 13 L-3 12 L-1 15 Z', class: 'bow__tail' }, inner);
  el('path', { d: 'M1 1 L6 13 L3 12 L1 15 Z', class: 'bow__tail bow__tail--lo' }, inner);
  el('rect', { x: -2.6, y: -2.6, width: 5.2, height: 5.2, rx: 1.6, class: 'bow__knot' }, inner);
  return inner;
}

/**
 * Строит ёлку внутри <svg> и возвращает слои и анимации состояний.
 * @param {SVGSVGElement} svg
 * @param {any} gsap
 * @param {boolean} reduced
 */
export function buildTree(svg, gsap, reduced) {
  // рамка шире самой ёлки: вокруг остаётся воздух, видны дома и окно Санты
  /** @param {'narrow'|'wide'|'scene'} mode */
  const setFrame = (mode) => {
    const pad = FRAMES[mode] ?? FRAMES.narrow;
    svg.setAttribute('viewBox', `${-pad.x} ${-pad.top} ${VIEW.w + pad.x * 2} ${VIEW.h + pad.top + pad.bottom}`);
  };
  setFrame('narrow');
  svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  const root = el('g', { class: 'tree' }, svg);
  const trunk = el('path', { d: 'M287 664 L313 664 L317 730 L283 730 Z', class: 'tree__trunk' }, root);
  // сугроб: уходит за края и вниз, чтобы ёлка стояла в снегу при любой ширине сцены
  el('path', { d: 'M-1600 722 C-500 706 -120 716 120 712 C230 708 260 700 300 702 C350 704 390 712 520 714 C800 718 1100 704 2200 716 V1800 H-1600 Z', class: 'drift drift--back' }, root);
  el('path', { d: 'M-1600 738 C-560 728 -200 736 60 730 C180 727 240 718 300 719 C380 720 430 730 600 731 C900 734 1200 724 2200 734 V1800 H-1600 Z', class: 'drift' }, root);

  // тень ёлки на снегу
  el('ellipse', { cx: VIEW.cx, cy: 728, rx: 250, ry: 11, class: 'tree__shadow' }, root);
  trunk.after(el('path', { d: 'M300 664 L313 664 L317 730 L300 730 Z', class: 'tree__trunk-shade' }));

  const defs = el('defs', {}, svg);
  const tiers = [];
  for (let i = TIERS.length - 1; i >= 0; i -= 1) {
    const t = TIERS[i];
    const g = el('g', { class: 'tier' }, root);
    const d = tierPath(t);
    // тень верхнего яруса на нижнем: та же форма, сдвинутая вниз и темнее - глубина без свечения
    const shade = i < TIERS.length - 1 ? el('path', { d, class: 'tier__shade', transform: 'translate(0 9)' }, g) : null;
    const body = el('path', { d, class: `tier__body tier__body--${i % 2}`, pathLength: 1 }, g);
    // вырезная бумага: правая половина яруса в тени, по хвое - короткие штрихи лап
    const clip = el('clipPath', { id: `tier-clip-${i}` }, defs);
    el('path', { d }, clip);
    const detail = el('g', { class: 'tier__detail', 'clip-path': `url(#tier-clip-${i})` }, g);
    const h = t.bottom - t.top;
    el('path', {
      d: `M${VIEW.cx + 2} ${t.top - 2} C${f(VIEW.cx + t.bh * 0.1)} ${f(t.top + h * 0.5)} ${f(VIEW.cx + t.bh * 0.02)} ${f(t.top + h * 0.8)} ${f(VIEW.cx + t.bh * 0.22)} ${t.bottom + 20} L${VIEW.cx + t.bh + 30} ${t.bottom + 20} L${VIEW.cx + t.bh + 30} ${t.top - 2} Z`,
      class: 'tier__side',
    }, detail);
    el('path', { d: needles(t), class: 'tier__needles' }, detail);
    el('path', { d: frostPath(t), class: 'tier__frost' }, g);
    tiers.unshift({ g, body, shade, detail });
  }

  const ghostLayer = el('g', { class: 'ghosts', 'aria-hidden': 'true' }, root);
  const garlandLayer = el('g', { class: 'garland', 'aria-hidden': 'true' }, root);
  const decorLayer = el('g', { class: 'decor', 'aria-hidden': 'true' }, root);
  const toysLayer = el('g', { class: 'toys' }, root);
  const ballsLayer = el('g', { class: 'balls' }, root);
  const star = buildStar(root);

  const strands = GARLAND.map((spec) =>
    buildStrand(garlandLayer, spec, 'strand', 27, (g, p, i) => {
      const bulb = el('g', { class: `bulb bulb--${BULB_TONES[i % 3]}`, transform: `translate(${f(p.x)} ${f(p.y)})` }, g);
      const inner = el('g', { class: 'bulb__inner' }, bulb);
      el('rect', { x: -1.8, y: -1.5, width: 3.6, height: 3.4, rx: 0.8, class: 'bulb__cap' }, inner);
      el('ellipse', { cx: 0, cy: 6, rx: 3.6, ry: 4.8, class: 'bulb__glass' }, inner);
      return inner;
    }));
  const beads = BEADS.map((spec) =>
    buildStrand(decorLayer, spec, 'beads', 9, (g, p) => el('circle', { cx: f(p.x), cy: f(p.y), r: 2.3, class: 'bead' }, g)));
  const bows = [1, 2, 3, 4].flatMap((i) => {
    const t = TIERS[i];
    const y = t.bottom - 8;
    return [buildBow(decorLayer, VIEW.cx - t.bh + 16, y, false), buildBow(decorLayer, VIEW.cx + t.bh - 16, y, true)];
  });

  // пунктирные «места» для ещё не открытых украшений: видны, когда наводят на правило
  const ghostGarland = el('g', { class: 'ghost ghost--garland' }, ghostLayer);
  strands.forEach((s) => el('path', { d: s.line.getAttribute('d'), class: 'ghost__line' }, ghostGarland));
  const ghostDecor = el('g', { class: 'ghost ghost--decor' }, ghostLayer);
  beads.forEach((s) => el('path', { d: s.line.getAttribute('d'), class: 'ghost__line' }, ghostDecor));

  const state = { garland: false, decor: false, star: false };
  const twinkles = [];

  if (gsap) {
    gsap.set([garlandLayer, decorLayer], { autoAlpha: 0 });
    gsap.set(star.lit, { scale: 0, rotation: -72, transformOrigin: '0px 0px' });
    gsap.set(star.rays, { autoAlpha: 0 });
  }

  /** Вступление: ярусы прорисовываются контуром сверху вниз и заливаются хвоей. */
  function intro() {
    if (!gsap || reduced) return null;
    const bodies = tiers.map((t) => t.body);
    const shades = tiers.map((t) => t.shade).filter(Boolean);
    const frosts = svg.querySelectorAll('.tier__frost, .tier__detail');
    const tl = gsap.timeline();
    tl.set(svg, { attr: { 'data-drawing': 'true' } })
      .set(bodies, { strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 })
      .set(shades, { opacity: 0 })
      .set(trunk, { scaleY: 0, transformOrigin: '50% 100%' })
      .set(star.ghost, { opacity: 0 })
      .set(frosts, { opacity: 0 })
      .to(bodies, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.1 }, 0)
      .to(trunk, { scaleY: 1, duration: 0.6, ease: 'power3.out' }, 0.4)
      .to(bodies, { fillOpacity: 1, duration: 0.7, ease: 'power2.out', stagger: 0.09 }, 0.6)
      .to(shades, { opacity: 1, duration: 0.6, stagger: 0.09 }, 0.8)
      .to(frosts, { opacity: 1, duration: 0.5, stagger: 0.08 }, 1.1)
      .set(svg, { attr: { 'data-drawing': 'false' } })
      .set(bodies, { clearProps: 'strokeDasharray,strokeDashoffset,fillOpacity' })
      .to(star.ghost, { opacity: 1, duration: 0.5 }, 1.1);
    return tl;
  }

  function startTwinkle() {
    if (!gsap || reduced || twinkles.length) return;
    strands.flatMap((s) => s.dots).forEach((dot, i) => {
      twinkles.push(gsap.to(dot.querySelector('.bulb__glass'), {
        opacity: 0.4, duration: 0.9 + (i % 5) * 0.23, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: (i * 0.37) % 2.4,
      }));
    });
  }
  function stopTwinkle() { twinkles.splice(0).forEach((t) => t.kill()); }

  function setGarland(on, animate) {
    if (on === state.garland || !gsap) return null;
    state.garland = on;
    const wires = strands.map((s) => s.line);
    const dots = strands.flatMap((s) => s.dots);
    gsap.killTweensOf([garlandLayer, ...wires, ...dots]);
    if (!on) { stopTwinkle(); return gsap.to(garlandLayer, { autoAlpha: 0, duration: animate ? 0.35 : 0 }); }
    if (!animate || reduced) {
      gsap.set(garlandLayer, { autoAlpha: 1 }); gsap.set(wires, { strokeDashoffset: 0, strokeDasharray: 'none' }); gsap.set(dots, { scale: 1 });
      startTwinkle(); return null;
    }
    const tl = gsap.timeline({ onComplete: startTwinkle });
    tl.set(garlandLayer, { autoAlpha: 1 })
      .fromTo(wires, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.18 })
      .fromTo(dots, { scale: 0, transformOrigin: '50% 0%' }, { scale: 1, duration: 0.6, ease: 'back.out(3)', stagger: 0.018 }, 0.15);
    return tl;
  }

  function setDecor(on, animate) {
    if (on === state.decor || !gsap) return null;
    state.decor = on;
    const wires = beads.map((s) => s.line);
    const dots = beads.flatMap((s) => s.dots);
    gsap.killTweensOf([decorLayer, ...wires, ...dots, ...bows]);
    if (!on) return gsap.to(decorLayer, { autoAlpha: 0, duration: animate ? 0.35 : 0 });
    if (!animate || reduced) {
      gsap.set(decorLayer, { autoAlpha: 1 }); gsap.set(wires, { strokeDashoffset: 0, strokeDasharray: 'none' });
      gsap.set(dots, { opacity: 1 }); gsap.set(bows, { scale: 1, rotation: 0 }); return null;
    }
    const tl = gsap.timeline();
    tl.set(decorLayer, { autoAlpha: 1 })
      .fromTo(wires, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut', stagger: 0.15 })
      .fromTo(dots, { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.006 }, 0.05)
      .fromTo(bows, { scale: 0, rotation: -40, transformOrigin: '50% 50%' }, { scale: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)', stagger: 0.07 }, 0.3);
    return tl;
  }

  function setStar(on, animate) {
    if (on === state.star || !gsap) return null;
    state.star = on;
    gsap.killTweensOf([star.lit, star.rays, star.ghost]);
    if (!on) {
      gsap.to(star.lit, { scale: 0, rotation: -72, duration: animate ? 0.4 : 0, ease: 'power2.in' });
      return gsap.to(star.ghost, { opacity: 1, duration: animate ? 0.3 : 0 });
    }
    if (!animate || reduced) { gsap.set(star.lit, { scale: 1, rotation: 0 }); gsap.set(star.ghost, { opacity: 0 }); return null; }
    const rays = star.rays.querySelectorAll('line');
    const tl = gsap.timeline();
    tl.to(star.ghost, { opacity: 0, duration: 0.2 })
      .to(star.lit, { scale: 1, rotation: 0, duration: 1.3, ease: 'elastic.out(1, 0.42)' }, 0.05)
      .set(star.rays, { autoAlpha: 1 }, 0.25)
      .fromTo(rays, { scale: 0, transformOrigin: '0px 0px' }, { scale: 1, duration: 0.5, ease: 'power3.out', stagger: 0.02 }, 0.25)
      .to(star.rays, { autoAlpha: 0, duration: 0.6, ease: 'power1.in' }, 0.9);
    return tl;
  }

  /** Показывает пунктиром, где появится гирлянда, украшения или звезда. */
  function preview(which) {
    if (which) svg.dataset.preview = which;
    else delete svg.dataset.preview;
  }

  /**
   * Задевает ли прямоугольник на экране силуэт ёлки. Проверяем сеткой точек в координатах ёлки.
   * @param {{left:number, top:number, width:number, height:number}} rect
   */
  function overlaps(rect, margin = 12) {
    const m = svg.getScreenCTM();
    if (!m) return false;
    const inv = m.inverse();
    const scale = Math.hypot(m.a, m.b) || 1;
    for (let i = 0; i <= 8; i += 1) {
      for (let j = 0; j <= 5; j += 1) {
        const p = new DOMPoint(rect.left + (rect.width * i) / 8, rect.top + (rect.height * j) / 5).matrixTransform(inv);
        if (onTree(p.x, p.y, margin / scale)) return true;
      }
    }
    return false;
  }

  return { root, toysLayer, ballsLayer, setGarland, setDecor, setStar, intro, preview, state, overlaps, setFrame };
}

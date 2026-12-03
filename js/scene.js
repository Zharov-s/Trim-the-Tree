/*
  Вечерняя улица за ёлкой: плоская иллюстрация без градиентов и свечений. Небо, луна, звёзды, дальние крыши,
  два ближних дома с тёплыми окнами, фонарь, дымок из трубы и кошка на подоконнике.
  Окна живут своей жизнью: иногда в них зажигается и гаснет свет. В одном окне живёт Санта (santa.js).
*/
import { el } from './tree.js?v=8d1a98fcdb';
import { mulberry32 } from './random.js?v=8d1a98fcdb';

export const SCENE = Object.freeze({ w: 800, h: 900 });
/** На широком экране улица продолжается влево: небо, дальние крыши и фонари рисуются с этой координаты. */
const SCENE_LEFT = -1100;
/** Окно Санты: левый верхний угол проёма и его размер. */
export const SANTA_WINDOW = Object.freeze({ x: 588, y: 292, w: 82, h: 104 });

const f = (n) => n.toFixed(1);

function windowAt(parent, x, y, w, h, { lit, rand, mullion = true }) {
  const g = el('g', { class: 'win', transform: `translate(${f(x)} ${f(y)})` }, parent);
  el('rect', { x: -4, y: -4, width: w + 8, height: h + 8, rx: 3, class: 'win__frame' }, g);
  el('rect', { width: w, height: h, class: 'win__dark' }, g);
  const light = el('g', { class: 'win__light' }, g);
  el('rect', { width: w, height: h, class: 'win__glow' }, light);
  // занавески по краям и тень комнаты сверху: окно читается как комната, а не жёлтый прямоугольник
  el('path', { d: `M0 0 H${f(w * 0.2)} C${f(w * 0.16)} ${f(h * 0.4)} ${f(w * 0.24)} ${f(h * 0.7)} ${f(w * 0.12)} ${h} H0 Z`, class: 'win__curtain' }, light);
  el('path', { d: `M${w} 0 H${f(w * 0.8)} C${f(w * 0.84)} ${f(h * 0.4)} ${f(w * 0.76)} ${f(h * 0.7)} ${f(w * 0.88)} ${h} H${w} Z`, class: 'win__curtain' }, light);
  el('rect', { width: w, height: 6, class: 'win__lintel' }, light);
  if (mullion) {
    el('rect', { x: w / 2 - 1.5, y: 0, width: 3, height: h, class: 'win__mullion' }, g);
    el('rect', { x: 0, y: h * 0.38, width: w, height: 3, class: 'win__mullion' }, g);
  }
  el('rect', { x: -8, y: h + 2, width: w + 16, height: 6, rx: 1.5, class: 'win__sill' }, g);
  el('path', { d: `M-8 ${h + 3} Q${f(w * 0.25)} ${h - 3} ${f(w / 2)} ${h + 1} T${w + 8} ${h + 3} Z`, class: 'snow-cap' }, g);
  const on = lit ?? rand() > 0.5;
  light.style.opacity = on ? '1' : '0';
  return { g, light, on };
}

function building(parent, { x, w, top, roofPeak, peakX, tone, rows, cols, winW, winH, gapX, gapY, startX, startY, rand, skip = [] }) {
  const g = el('g', { class: `house house--${tone}` }, parent);
  const px = peakX ?? x + w / 2;
  el('path', { d: `M${x} ${top} L${f(px)} ${roofPeak} L${x + w} ${top} L${x + w} ${SCENE.h} L${x} ${SCENE.h} Z`, class: 'house__wall' }, g);
  // горизонтальные швы обшивки: фасад перестаёт быть плоской заливкой
  for (let cy = top + 22; cy < SCENE.h; cy += 22) el('rect', { x, y: cy, width: w, height: 1.2, class: 'house__course' }, g);
  el('rect', { x: x - 6, y: top - 4, width: w + 12, height: 9, class: 'house__cornice' }, g);
  // сосульки под карнизом
  let ix = x + 4;
  let icicles = '';
  while (ix < x + w - 4) {
    const len = 4 + rand() * 12;
    icicles += `M${f(ix - 2.4)} ${top + 5} L${f(ix)} ${f(top + 5 + len)} L${f(ix + 2.4)} ${top + 5} Z `;
    ix += 9 + rand() * 12;
  }
  el('path', { d: icicles.trim(), class: 'icicles' }, g);
  // снег на скатах крыши
  el('path', {
    d: `M${x - 8} ${top + 2} L${f(px)} ${roofPeak - 7} L${x + w + 8} ${top + 2} L${x + w + 2} ${top + 6} Q${f((px + x + w) / 2)} ${f((roofPeak + top) / 2 + 6)} ${f(px)} ${roofPeak + 5} Q${f((px + x) / 2)} ${f((roofPeak + top) / 2 + 9)} ${x - 2} ${top + 6} Z`,
    class: 'snow-cap',
  }, g);
  const wins = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (skip.includes(`${r}:${c}`)) continue;
      wins.push(windowAt(g, startX + c * (winW + gapX), startY + r * (winH + gapY), winW, winH, { rand }));
    }
  }
  return { g, wins };
}

/**
 * Строит сцену в <svg>. Возвращает слой для окна Санты, кошку и окна, которые умеют гаснуть.
 * @param {SVGSVGElement} svg
 * @param {{ gsap:any, reduced:boolean }} env
 */
/**
 * В узкой сцене обрезка по центру срезала бы окно Санты. Сдвигаем кадр вправо
 * ровно настолько, чтобы окно с запасом оставалось видно.
 */
/** Подгоняет кадр под размер сцены; onFit получает левый край и ширину видимой части улицы. */
function keepSantaInFrame(svg, onFit = () => {}) {
  const fit = () => {
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    // сцена всегда видна во всю высоту; на широком экране дом Санты прижат к правому краю, а улица тянется влево
    const visible = Math.min(SCENE.w - SCENE_LEFT, (width / height) * SCENE.h);
    let x = SCENE.w - visible;
    if (visible < SCENE.w) {
      const need = SANTA_WINDOW.x + SANTA_WINDOW.w + 24;
      x = Math.max(0, Math.min(SCENE.w - visible, Math.max(SCENE.w / 2 - visible / 2, need - visible)));
    }
    svg.setAttribute('viewBox', `${x.toFixed(1)} 0 ${visible.toFixed(1)} ${SCENE.h}`);
    onFit(x, visible);
  };
  new ResizeObserver(fit).observe(svg);
  fit();
}

export function buildScene(svg, { gsap, reduced }) {
  svg.setAttribute('viewBox', `0 0 ${SCENE.w} ${SCENE.h}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  // луна держится в свободном небе: на широкой сцене правее карточки итога, на узкой - у левого края кадра
  let moon = null;
  const placeMoon = (x, visible) => {
    if (!moon) return;
    const mx = x + visible * (visible > SCENE.w ? 0.36 : 0.2);
    moon.setAttribute('transform', `translate(${f(mx)} 118)`);
  };
  const rand = mulberry32(1225);

  el('rect', { x: SCENE_LEFT, width: SCENE.w - SCENE_LEFT, height: SCENE.h, class: 'sky' }, svg);

  const stars = el('g', { class: 'stars' }, svg);
  const starDots = Array.from({ length: 78 }, () => el('circle', {
    cx: f(SCENE_LEFT + rand() * (SCENE.w - SCENE_LEFT)), cy: f(rand() * 330), r: f(0.7 + rand() * 1.1), class: 'star-dot',
  }, stars));

  moon = el('g', { class: 'moon', transform: 'translate(132 118)' }, svg);
  keepSantaInFrame(svg, placeMoon);
  el('circle', { r: 27, class: 'moon__disc' }, moon);
  el('circle', { cx: 11, cy: -8, r: 25, class: 'moon__bite' }, moon);
  el('circle', { cx: -16, cy: 6, r: 3.4, class: 'moon__crater' }, moon);
  el('circle', { cx: -8, cy: 17, r: 2.2, class: 'moon__crater' }, moon);

  // дальние крыши
  const far = el('g', { class: 'far' }, svg);
  let fx = SCENE_LEFT - 60;
  while (fx < SCENE.w + 60) {
    const w = 70 + rand() * 90;
    const top = 400 + rand() * 120;
    const gable = rand() > 0.45;
    const d = gable
      ? `M${f(fx)} ${f(top)} L${f(fx + w / 2)} ${f(top - 26 - rand() * 20)} L${f(fx + w)} ${f(top)} V${SCENE.h} H${f(fx)} Z`
      : `M${f(fx)} ${f(top)} H${f(fx + w)} V${SCENE.h} H${f(fx)} Z`;
    el('path', { d, class: 'far__house' }, far);
    for (let i = 0; i < 3; i += 1) {
      if (rand() > 0.42) continue;
      el('rect', { x: f(fx + 10 + rand() * (w - 26)), y: f(top + 18 + rand() * 90), width: 6, height: 8, class: 'far__win' }, far);
    }
    fx += w + 4;
  }

  // фонари вдоль улицы: ближний у левого дома и ещё два дальше, на широком экране
  for (const lx of [226, -330, -860]) {
    const lamp = el('g', { class: 'lamp', transform: `translate(${lx} 0)` }, svg);
    el('rect', { x: -3, y: 600, width: 6, height: 300, class: 'lamp__post' }, lamp);
    el('path', { d: 'M-15 566 H15 L11 600 H-11 Z', class: 'lamp__glass' }, lamp);
    el('path', { d: 'M-19 566 H19 L0 548 Z', class: 'lamp__hood' }, lamp);
    el('path', { d: 'M-21 567 Q0 544 21 567 Q10 560 0 561 Q-10 560 -21 567 Z', class: 'snow-cap' }, lamp);
    el('rect', { x: -9, y: 600, width: 18, height: 5, class: 'lamp__post' }, lamp);
  }

  const left = building(svg, {
    x: -40, w: 240, top: 440, roofPeak: 372, peakX: 70, tone: 'left', rows: 3, cols: 2,
    winW: 52, winH: 70, gapX: 42, gapY: 46, startX: 26, startY: 486, rand,
  });

  // дом Санты справа, с трубой и дымом
  const chimney = el('g', { class: 'chimney' }, svg);
  el('rect', { x: 760, y: 92, width: 28, height: 70, class: 'house__wall house__wall--right' }, chimney);
  el('rect', { x: 756, y: 88, width: 36, height: 9, class: 'house__cornice' }, chimney);
  el('path', { d: 'M754 90 Q774 80 794 90 Q784 86 774 87 Q764 86 754 90 Z', class: 'snow-cap' }, chimney);
  const smoke = el('g', { class: 'smoke' }, svg);
  const puffs = [0, 1, 2, 3].map(() => el('circle', { cx: 774, cy: 80, r: 9, class: 'smoke__puff' }, smoke));

  // гирлянда через улицу: от карниза левого дома к стене дома Санты
  const lights = el('g', { class: 'street-lights' }, svg);
  const wire = el('path', { d: 'M196 438 Q372 468 552 300', class: 'street-lights__wire' }, lights);
  const wireLen = wire.getTotalLength();
  const bulbs = [];
  const tones = ['brass', 'ivory', 'berry', 'ember', 'fir'];
  for (let sAt = 10, i = 0; sAt < wireLen - 6; sAt += 21, i += 1) {
    const pt = wire.getPointAtLength(sAt);
    const b = el('g', { transform: `translate(${f(pt.x)} ${f(pt.y)})` }, lights);
    el('rect', { x: -1.6, y: -0.5, width: 3.2, height: 3, rx: 0.6, class: 'street-lights__cap' }, b);
    bulbs.push(el('ellipse', { cx: 0, cy: 5.4, rx: 3.1, ry: 4.2, class: `street-lights__bulb street-lights__bulb--${tones[i % tones.length]}` }, b));
  }

  const right = building(svg, {
    x: 548, w: 320, top: 214, roofPeak: 118, peakX: 700, tone: 'right', rows: 5, cols: 3,
    winW: 82, winH: 104, gapX: 24, gapY: 52, startX: 588, startY: 136 + 156, rand, skip: ['0:0'],
  });
  // окно Санты строит santa.js: здесь только его место
  const santaSlot = el('g', { class: 'santa-slot', transform: `translate(${SANTA_WINDOW.x} ${SANTA_WINDOW.y})` }, right.g);

  // кошка на подоконнике окна справа
  const catWin = right.wins.find((w) => w.g.getAttribute('transform') === `translate(${f(694)} ${f(448)})`) ?? right.wins[3];
  catWin.light.style.opacity = '1';
  catWin.on = true;
  const cat = el('g', { class: 'cat', transform: 'translate(52 104)' }, catWin.g);
  el('path', { d: 'M-12 0 C-13 -12 -9 -20 -2 -22 L-4 -30 L1 -25 L5 -25 L9 -30 L8 -21 C13 -18 13 -10 11 0 Z', class: 'cat__body' }, cat);
  const tail = el('path', { d: 'M9 -2 C18 -2 22 -8 20 -16', class: 'cat__tail' }, cat);

  // венок на фронтоне дома Санты
  const wreath = el('g', { class: 'wreath', transform: 'translate(700 172)' }, right.g);
  el('circle', { r: 15, class: 'wreath__ring' }, wreath);
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    el('ellipse', { cx: f(Math.cos(a) * 15), cy: f(Math.sin(a) * 15), rx: 5.2, ry: 2.6, transform: `rotate(${f((a * 180) / Math.PI + 90)} ${f(Math.cos(a) * 15)} ${f(Math.sin(a) * 15)})`, class: `wreath__leaf wreath__leaf--${k % 2}` }, wreath);
  }
  [[-9, -11], [10, -10], [-13, 6], [12, 8], [3, 14]].forEach(([bx, by]) => el('circle', { cx: bx, cy: by, r: 2.2, class: 'wreath__berry' }, wreath));
  el('path', { d: 'M0 15 C-6 9 -12 12 -9 17 C-7 20 -3 18 0 15 Z M0 15 C6 9 12 12 9 17 C7 20 3 18 0 15 Z M-1 16 L-5 27 L-2 25 L0 28 Z M1 16 L5 27 L2 25 L0 28 Z', class: 'wreath__bow' }, wreath);

  // в паре окон - свои ёлочка и звезда: у каждой квартиры свой праздник
  const decorate = (w, draw) => { w.light.style.opacity = '1'; w.on = true; draw(el('g', { class: 'win__decor' }, w.light)); };
  const homes = right.wins.filter((w) => w !== catWin);
  decorate(homes[4] ?? homes[0], (g) => {
    el('path', { d: 'M41 58 L30 82 L52 82 Z M41 46 L33 66 L49 66 Z', class: 'win__tree' }, g);
    el('rect', { x: 38.5, y: 82, width: 5, height: 6, class: 'win__tree' }, g);
    el('rect', { x: 26, y: 88, width: 30, height: 16, rx: 2, class: 'win__table' }, g);
  });
  decorate(left.wins[1] ?? left.wins[0], (g) => {
    el('line', { x1: 26, y1: 6, x2: 26, y2: 22, class: 'win__string' }, g);
    el('path', { d: 'M26 22 L28.4 27.4 L34 28 L29.8 31.6 L31 37 L26 34.2 L21 37 L22.2 31.6 L18 28 L23.6 27.4 Z', class: 'win__star' }, g);
  });

  /* ---------------- жизнь сцены ---------------- */
  const flickers = [];
  function start() {
    if (!gsap || reduced) return;
    starDots.forEach((s, i) => {
      if (i % 3) return;
      flickers.push(gsap.to(s, { opacity: 0.25, duration: 1.4 + (i % 5) * 0.5, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: i * 0.17 }));
    });
    puffs.forEach((p, i) => {
      flickers.push(gsap.fromTo(p, { x: 0, y: 0, scale: 0.5, opacity: 0.55 }, {
        x: -26 - i * 4, y: -90, scale: 1.8, opacity: 0, duration: 5.2, ease: 'sine.out', repeat: -1, delay: i * 1.3, svgOrigin: '774 80',
      }));
    });
    flickers.push(gsap.to(tail, { rotation: 14, svgOrigin: '9 -2', duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    bulbs.forEach((b, i) => {
      flickers.push(gsap.to(b, { opacity: 0.35, duration: 0.8 + (i % 4) * 0.3, repeat: -1, yoyo: true, ease: 'steps(3)', delay: (i * 0.41) % 2.6 }));
    });
    // свет в окнах: раз в несколько секунд кто-то включает или выключает лампу
    const pool = [...left.wins, ...right.wins].filter((w) => w !== catWin);
    const toggle = () => {
      const w = pool[Math.floor(Math.random() * pool.length)];
      w.on = !w.on;
      gsap.to(w.light, { opacity: w.on ? 1 : 0, duration: w.on ? 0.25 : 0.6, ease: w.on ? 'steps(2)' : 'power1.out' });
      flickers.push(gsap.delayedCall(4 + Math.random() * 6, toggle));
    };
    flickers.push(gsap.delayedCall(5, toggle));
  }

  return { svg, santaSlot, start };
}

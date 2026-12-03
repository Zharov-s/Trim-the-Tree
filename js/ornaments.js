/* Игрушки и именные шары: появление, снятие, покачивание от курсора и подписи к шарам. */
import { el, insideTree, TREE_BOUNDS } from './tree.js';
import { placeSlots } from './random.js';
import { initials } from './data.js';
import { MAX_TOYS } from './rules.js';

const KINDS = ['ball', 'drop', 'ribbed', 'icicle', 'ball', 'ribbed'];
const TONES = ['ivory', 'brass', 'platinum', 'ember', 'graphite'];
const BRUSH_RADIUS = 46;

const f = (n) => n.toFixed(1);

function drawToy(parent, kind, tone) {
  const body = el('g', { class: `toy__body toy--${tone}` }, parent);
  if (kind === 'drop') {
    el('path', { d: 'M0 0 C7 6 9 15 9 20 C9 27 4.5 31 0 31 C-4.5 31 -9 27 -9 20 C-9 15 -7 6 0 0 Z', class: 'toy__glass' }, body);
    el('path', { d: 'M-4.5 14 C-5.5 18 -5 22 -3 25', class: 'toy__shine' }, body);
    return;
  }
  if (kind === 'icicle') {
    el('path', { d: 'M-4.5 0 L4.5 0 L1 32 L0 36 L-1 32 Z', class: 'toy__glass' }, body);
    el('path', { d: 'M-1.6 4 L-0.6 24', class: 'toy__shine' }, body);
    return;
  }
  el('circle', { cx: 0, cy: 11, r: 11, class: 'toy__glass' }, body);
  if (kind === 'ribbed') {
    el('ellipse', { cx: 0, cy: 11, rx: 4.6, ry: 11, class: 'toy__rib' }, body);
    el('path', { d: 'M-11 11 L11 11', class: 'toy__rib' }, body);
  } else {
    el('path', { d: 'M-6.5 7 A7.5 7.5 0 0 1 -1.5 3.6', class: 'toy__shine' }, body);
  }
}

/**
 * @param {{ toysLayer: SVGGElement, ballsLayer: SVGGElement }} tree
 * @param {{ gsap:any, reduced:boolean, sound:any, tooltip:HTMLElement, svg:SVGSVGElement }} env
 */
export function createOrnaments(tree, { gsap, reduced, sound, tooltip, svg }) {
  const toySlots = placeSlots(MAX_TOYS, { inside: insideTree, bounds: TREE_BOUNDS, minGap: 62, seed: 1212 });
  const toys = toySlots.map((slot, i) => {
    const hang = 10 + Math.round(slot.r * 8);
    const g = el('g', { class: 'toy', transform: `translate(${f(slot.x)} ${f(slot.y - hang)})` }, tree.toysLayer);
    const swing = el('g', { class: 'toy__swing' }, g);
    el('line', { x1: 0, y1: 0, x2: 0, y2: hang, class: 'toy__string' }, swing);
    const holder = el('g', { transform: `translate(0 ${hang})` }, swing);
    el('rect', { x: -3, y: -3, width: 6, height: 4.4, rx: 1.2, class: 'toy__cap' }, holder);
    drawToy(el('g', { transform: 'translate(0 1)' }, holder), KINDS[i % KINDS.length], TONES[(i * 3) % TONES.length]);
    if (gsap) gsap.set(g, { autoAlpha: 0 });
    return { g, swing, x: slot.x, y: slot.y, shown: false, lastBrush: 0 };
  });

  /** Места шаров: тот же генератор, но в стороне от игрушек. */
  let ballSlots = [];
  const ensureBallSlots = (n) => {
    if (ballSlots.length >= n) return;
    ballSlots = placeSlots(Math.max(n, 12), { inside: insideTree, bounds: TREE_BOUNDS, minGap: 58, seed: 2512, avoid: toySlots });
  };

  const balls = new Map(); // id → украшение
  let focusName = null;

  function swingIn(o, delay = 0) {
    if (!gsap) return;
    gsap.killTweensOf([o.g, o.swing]);
    if (reduced) { gsap.set(o.g, { autoAlpha: 1 }); return; }
    gsap.set(o.g, { autoAlpha: 1, delay });
    gsap.fromTo(o.swing, { y: -34, scale: 0.6, rotation: (o.x > 300 ? 1 : -1) * 18 },
      { y: 0, scale: 1, rotation: 0, duration: 1.15, delay, ease: 'elastic.out(1, 0.38)', svgOrigin: '0 0', immediateRender: false });
  }
  function liftOut(o) {
    if (!gsap) return;
    gsap.killTweensOf([o.g, o.swing]);
    if (reduced) { gsap.set(o.g, { autoAlpha: 0 }); return; }
    gsap.to(o.swing, { y: -26, scale: 0.7, duration: 0.32, ease: 'power2.in', svgOrigin: '0 0' });
    gsap.to(o.g, { autoAlpha: 0, duration: 0.28, delay: 0.06 });
  }

  /**
   * Показывает первые n игрушек. Новые подвешиваются по одной, со звоном.
   * @returns {number} сколько секунд займёт анимация
   */
  function setToys(n, { animate = true, gap = 0.16, quiet = false } = {}) {
    let added = 0;
    toys.forEach((o, i) => {
      const want = i < n;
      if (want === o.shown) return;
      o.shown = want;
      if (!want) { liftOut(o); return; }
      if (!animate) {
        if (gsap) { gsap.killTweensOf([o.g, o.swing]); gsap.set(o.g, { autoAlpha: 1 }); gsap.set(o.swing, { y: 0, scale: 1, rotation: 0 }); }
        return;
      }
      const delay = added * gap;
      added += 1;
      swingIn(o, delay);
      if (!quiet) sound.play(`toy-${(i % 3) + 1}`, { delay, volume: 0.5, rate: 0.92 + (i % 5) * 0.04 });
    });
    return animate ? added * gap + 0.6 : 0;
  }

  function makeBall(b, slot) {
    const hang = 12 + Math.round(slot.r * 6);
    const g = el('g', {
      class: 'ball', transform: `translate(${f(slot.x)} ${f(slot.y - hang)})`,
      tabindex: 0, role: 'img', 'aria-label': `${b.name}, оплата ${b.amount.toLocaleString('ru-RU')} ₽`,
    }, tree.ballsLayer);
    const swing = el('g', { class: 'ball__swing' }, g);
    el('line', { x1: 0, y1: 0, x2: 0, y2: hang, class: 'toy__string' }, swing);
    const holder = el('g', { transform: `translate(0 ${hang})` }, swing);
    el('rect', { x: -4, y: -3.6, width: 8, height: 5.4, rx: 1.4, class: 'ball__cap' }, holder);
    el('circle', { cx: 0, cy: 17, r: 17, class: 'ball__glass' }, holder);
    el('path', { d: 'M-10.5 10 A12 12 0 0 1 -3 4.6', class: 'ball__shine' }, holder);
    const label = el('text', { x: 0, y: 21, class: 'ball__initials', 'text-anchor': 'middle' }, holder);
    label.textContent = initials(b.name);
    const o = { g, swing, x: slot.x, y: slot.y + 17, shown: true, lastBrush: 0, ball: b };
    g.addEventListener('pointerenter', () => showTip(o));
    g.addEventListener('pointerleave', hideTip);
    g.addEventListener('focus', () => showTip(o));
    g.addEventListener('blur', hideTip);
    return o;
  }

  /**
   * Синхронизирует шары со списком оплат: новые падают на ёлку, исчезнувшие снимаются.
   * @returns {{ name:string }[]} шары, которые появились только что
   */
  function setBalls(list, { animate = true, startDelay = 0 } = {}) {
    ensureBallSlots(list.length);
    const ids = new Set(list.map((b) => b.id));
    for (const [id, o] of balls) {
      if (ids.has(id)) continue;
      liftOut(o);
      if (gsap) gsap.delayedCall(0.5, () => o.g.remove()); else o.g.remove();
      balls.delete(id);
    }
    const fresh = [];
    list.forEach((b, i) => {
      if (balls.has(b.id)) return;
      const o = makeBall(b, ballSlots[i % ballSlots.length]);
      balls.set(b.id, o);
      fresh.push(b);
      if (!animate) return;
      const delay = startDelay + (fresh.length - 1) * 0.24;
      if (gsap) gsap.set(o.g, { autoAlpha: 0 });
      swingIn(o, delay);
      sound.play('ball', { delay, volume: 0.45 });
    });
    applyFocus();
    return fresh;
  }

  function applyFocus() {
    for (const o of balls.values()) {
      o.g.classList.toggle('is-dim', focusName !== null && o.ball.name !== focusName);
      o.g.classList.toggle('is-focus', focusName !== null && o.ball.name === focusName);
    }
    svg.classList.toggle('has-focus', focusName !== null);
  }

  /** Подсвечивает шары одного менеджера и качает их. */
  function focus(name) {
    focusName = name;
    applyFocus();
    if (!name || !gsap || reduced) return;
    for (const o of balls.values()) {
      if (o.ball.name !== name) continue;
      gsap.fromTo(o.swing, { rotation: 12 }, { rotation: 0, duration: 1.3, ease: 'elastic.out(1, 0.3)', svgOrigin: '0 0', overwrite: 'auto' });
    }
  }

  function showTip(o) {
    const box = svg.getBoundingClientRect();
    const host = tooltip.offsetParent?.getBoundingClientRect() ?? box;
    const vb = svg.viewBox.baseVal;
    const scale = Math.min(box.width / vb.width, box.height / vb.height);
    const ox = box.left + (box.width - vb.width * scale) / 2 - host.left;
    const oy = box.top + (box.height - vb.height * scale) / 2 - host.top;
    tooltip.querySelector('[data-tip-name]').textContent = o.ball.name;
    tooltip.querySelector('[data-tip-sum]').textContent = `${o.ball.amount.toLocaleString('ru-RU')} ₽`;
    tooltip.style.setProperty('--x', `${f(ox + o.x * scale)}px`);
    tooltip.style.setProperty('--y', `${f(oy + (o.y + 22) * scale)}px`);
    tooltip.dataset.open = 'true';
  }
  function hideTip() { tooltip.dataset.open = 'false'; }

  /** Курсор задевает игрушки: они качаются в сторону движения, стекло тихо звенит. */
  let lastClink = 0;
  function brush(x, y, dx) {
    if (!gsap || reduced || Math.abs(dx) < 0.6) return;
    const now = performance.now();
    const all = [...toys.filter((o) => o.shown), ...balls.values()];
    for (const o of all) {
      const dist = Math.hypot(o.x - x, o.y + 10 - y);
      if (dist > BRUSH_RADIUS || now - o.lastBrush < 420) continue;
      o.lastBrush = now;
      const push = Math.max(-24, Math.min(24, dx * 2.2)) * (1 - (dist / BRUSH_RADIUS) * 0.5);
      gsap.killTweensOf(o.swing, 'rotation');
      gsap.timeline()
        .to(o.swing, { rotation: -push, duration: 0.16, ease: 'power2.out', svgOrigin: '0 0' })
        .to(o.swing, { rotation: 0, duration: 1.6, ease: 'elastic.out(1, 0.22)', svgOrigin: '0 0' });
      if (now - lastClink > 90) {
        lastClink = now;
        sound.play(`toy-${1 + Math.floor(Math.random() * 3)}`, { volume: Math.min(0.3, 0.08 + Math.abs(dx) / 60), rate: 1 + Math.random() * 0.25 });
      }
    }
  }

  return { setToys, setBalls, focus, brush, hideTip };
}

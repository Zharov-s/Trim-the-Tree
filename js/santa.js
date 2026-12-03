/*
  Санта в окне дома за ёлкой. Створки окна распахиваются наружу, Санта поднимается из-за подоконника,
  машет рукой, моргает, следит глазами за курсором и говорит: реплика печатается в облачке,
  рот двигается в такт, на каждые несколько букв — тихий «бип». Клик по окну — следующая реплика.
*/
import { el } from './tree.js';
import { SANTA_WINDOW } from './scene.js';

const PRIORITY = { star: 5, decor: 4, garland: 4, ball: 3, hello: 2, toy: 1, day: 1, click: 6, idle: 0 };
const TYPE_MS = 26;

function drawSanta(parent) {
  const { w } = SANTA_WINDOW;
  const cx = w / 2;
  const santa = el('g', { class: 'santa' }, parent);
  const body = el('g', { class: 'santa__body' }, santa);
  // шуба и меховой воротник
  el('path', { d: `M${cx - 34} 118 C${cx - 33} 90 ${cx - 22} 78 ${cx} 78 C${cx + 22} 78 ${cx + 33} 90 ${cx + 34} 118 Z`, class: 'santa__coat' }, body);
  el('path', { d: `M${cx - 4} 80 H${cx + 4} V118 H${cx - 4} Z`, class: 'santa__fur' }, body);
  // рука, которой он машет: плечо справа
  const arm = el('g', { class: 'santa__arm', transform: `translate(${cx + 24} 92)` }, santa);
  const armInner = el('g', {}, arm);
  el('path', { d: 'M-6 4 C-4 -10 2 -22 8 -30 L17 -25 C12 -16 8 -4 7 6 Z', class: 'santa__coat' }, armInner);
  el('rect', { x: 4, y: -36, width: 15, height: 8, rx: 3.5, transform: 'rotate(28 11 -32)', class: 'santa__fur' }, armInner);
  el('path', { d: 'M12 -40 C9 -48 12 -56 18 -56 C21 -56 23 -53 23 -50 L26 -54 C28 -55 30 -53 29 -51 L25 -43 C23 -38 16 -36 12 -40 Z', class: 'santa__mitten' }, armInner);

  const head = el('g', { class: 'santa__head' }, santa);
  el('circle', { cx, cy: 54, r: 16, class: 'santa__skin' }, head);
  el('circle', { cx: cx - 10, cy: 59, r: 3.6, class: 'santa__cheek' }, head);
  el('circle', { cx: cx + 10, cy: 59, r: 3.6, class: 'santa__cheek' }, head);
  // борода облаком
  el('path', {
    d: `M${cx - 17} 56 C${cx - 22} 66 ${cx - 18} 78 ${cx - 10} 82 C${cx - 6} 88 ${cx + 6} 88 ${cx + 10} 82 C${cx + 18} 78 ${cx + 22} 66 ${cx + 17} 56 C${cx + 12} 64 ${cx - 12} 64 ${cx - 17} 56 Z`,
    class: 'santa__beard',
  }, head);
  const mouth = el('ellipse', { cx, cy: 68, rx: 3.6, ry: 2.4, class: 'santa__mouth' }, head);
  el('path', { d: `M${cx} 63 C${cx - 4} 60 ${cx - 12} 61 ${cx - 13} 66 C${cx - 8} 67 ${cx - 3} 66 ${cx} 64 C${cx + 3} 66 ${cx + 8} 67 ${cx + 13} 66 C${cx + 12} 61 ${cx + 4} 60 ${cx} 63 Z`, class: 'santa__beard' }, head);
  el('circle', { cx, cy: 59.5, r: 3.2, class: 'santa__nose' }, head);
  const eyes = el('g', { class: 'santa__eyes' }, head);
  el('ellipse', { cx: cx - 6, cy: 51.5, rx: 1.8, ry: 2.3, class: 'santa__eye' }, eyes);
  el('ellipse', { cx: cx + 6, cy: 51.5, rx: 1.8, ry: 2.3, class: 'santa__eye' }, eyes);
  el('path', { d: `M${cx - 9.5} 46.5 Q${cx - 6} 44 ${cx - 2.5} 46.5`, class: 'santa__brow' }, head);
  el('path', { d: `M${cx + 2.5} 46.5 Q${cx + 6} 44 ${cx + 9.5} 46.5`, class: 'santa__brow' }, head);
  // колпак с опадающим концом и помпоном
  const hat = el('g', { class: 'santa__hat' }, head);
  el('path', { d: `M${cx - 17} 44 C${cx - 16} 28 ${cx - 4} 20 ${cx + 8} 22 C${cx + 20} 24 ${cx + 30} 32 ${cx + 33} 44 L${cx + 26} 46 C${cx + 22} 38 ${cx + 18} 36 ${cx + 15} 40 L${cx + 17} 44 Z`, class: 'santa__coat' }, hat);
  const pompom = el('circle', { cx: cx + 31, cy: 47, r: 5, class: 'santa__fur' }, hat);
  el('rect', { x: cx - 19, y: 40, width: 38, height: 9, rx: 4.5, class: 'santa__fur' }, hat);

  return { santa, arm: armInner, head, eyes, mouth, pompom };
}

/**
 * @param {SVGGElement} slot место окна в сцене
 * @param {{ gsap:any, reduced:boolean, sound:any, bubble:HTMLElement, stage:HTMLElement, getContext:()=>object, linesFor:Function, pickLine:Function }} env
 */
export function createSanta(slot, { gsap, reduced, sound, bubble, stage, getContext, linesFor, pickLine }) {
  const { w, h } = SANTA_WINDOW;
  const root = el('g', { class: 'santa-win', tabindex: 0, role: 'button', 'aria-label': 'Санта в окне: что нового?' }, slot);
  el('rect', { x: -5, y: -5, width: w + 10, height: h + 10, rx: 3, class: 'win__frame' }, root);
  el('rect', { width: w, height: h, class: 'win__glow' }, root);
  el('rect', { x: 10, y: 18, width: 16, height: 20, rx: 1, class: 'santa-win__picture' }, root);
  el('rect', { width: w, height: 6, class: 'win__lintel' }, root);
  const clipId = 'santa-clip';
  const clip = el('clipPath', { id: clipId }, root);
  el('rect', { width: w, height: h + 2 }, clip);
  const inside = el('g', { 'clip-path': `url(#${clipId})` }, root);
  const parts = drawSanta(inside);

  // створки: каждая со своим переплётом, открываются наружу от петель
  const leaf = (side) => {
    const g = el('g', { class: `santa-win__leaf santa-win__leaf--${side}` }, root);
    const x = side === 'l' ? 0 : w / 2;
    el('rect', { x, y: 0, width: w / 2, height: h, class: 'santa-win__pane' }, g);
    el('rect', { x: x + w / 4 - 1, y: 0, width: 2, height: h, class: 'win__mullion' }, g);
    el('rect', { x, y: h * 0.38, width: w / 2, height: 3, class: 'win__mullion' }, g);
    el('rect', { x: side === 'l' ? w / 2 - 3 : w / 2, y: 0, width: 3, height: h, class: 'win__mullion' }, g);
    return g;
  };
  const leaves = [leaf('l'), leaf('r')];
  el('rect', { x: -9, y: h + 2, width: w + 18, height: 7, rx: 1.5, class: 'win__sill' }, root);
  el('path', { d: `M-9 ${h + 3} Q${w * 0.3} ${h - 4} ${w / 2} ${h + 1} T${w + 9} ${h + 3} Z`, class: 'snow-cap' }, root);

  const textEl = bubble.querySelector('[data-santa-text]');
  let state = 'hidden'; // hidden | showing | out | leaving
  let current = { reason: null, priority: -1 };
  let lastLine = null;
  let turn = 0;
  let typing = null;
  let leaveCall = null;
  let idleCall = null;
  let tl = null;
  let pending = null; // реплика, которая дождётся, пока Санта договорит

  const hinge = [{ svgOrigin: '0 0' }, { svgOrigin: `${w} 0` }];
  /** Створки двигаются каждая от своей петли. */
  const leavesTo = (vars, stagger = 0) => {
    const t = gsap.timeline();
    leaves.forEach((lf, i) => {
      const skew = vars.skewY === undefined ? {} : { skewY: vars.skewY * (i ? -1 : 1) };
      t.to(lf, { ...vars, ...hinge[i], ...skew }, i * stagger);
    });
    return t;
  };
  if (gsap) {
    gsap.set(parts.santa, { y: 96 });
    leaves.forEach((lf, i) => gsap.set(lf, { ...hinge[i], scaleX: 1 }));
  }

  function placeBubble() {
    const s = stage.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    const roomLeft = r.left - s.left;
    const narrow = roomLeft < 300 || s.width < 560;
    bubble.dataset.side = narrow ? 'below' : 'left';
    // позиция через left/right/top: transform облачка занят анимацией GSAP
    if (narrow) {
      const half = Math.min(125, (s.width - 32) / 2);
      const cx = Math.max(16 + half, Math.min(s.width - 16 - half, r.left - s.left + r.width / 2));
      bubble.style.left = `${cx - half}px`;
      bubble.style.right = 'auto';
      bubble.style.width = `${half * 2}px`;
      bubble.style.top = `${r.bottom - s.top + 16}px`;
      bubble.style.setProperty('--tail', `${r.left - s.left + r.width / 2 - (cx - half)}px`);
    } else {
      bubble.style.left = 'auto';
      bubble.style.width = '';
      bubble.style.right = `${s.width - roomLeft + 14}px`;
      bubble.style.top = `${r.top - s.top + r.height * 0.18}px`;
    }
  }

  function typeText(text) {
    if (typing) typing.kill();
    textEl.textContent = '';
    bubble.setAttribute('aria-label', text);
    if (!gsap || reduced) { textEl.textContent = text; return 0.2; }
    const o = { n: 0 };
    let shown = 0;
    typing = gsap.to(o, {
      n: text.length,
      duration: (text.length * TYPE_MS) / 1000,
      ease: 'none',
      onUpdate() {
        const n = Math.round(o.n);
        if (n === shown) return;
        shown = n;
        textEl.textContent = text.slice(0, n);
        if (n % 4 === 1 && text[n - 1] !== ' ') sound.play('blip', { volume: 0.12, rate: 1.4 + Math.random() * 0.3 });
      },
    });
    // рот открывается и закрывается, пока печатается реплика
    gsap.fromTo(parts.mouth, { scaleY: 0.4 }, {
      scaleY: 1.5, duration: 0.09, repeat: Math.max(1, Math.round((text.length * TYPE_MS) / 90)), yoyo: true,
      ease: 'sine.inOut', transformOrigin: '50% 30%', onComplete: () => gsap.set(parts.mouth, { scaleY: 1 }),
    });
    return (text.length * TYPE_MS) / 1000;
  }

  function wave(times = 3) {
    if (!gsap || reduced) return;
    gsap.timeline()
      .to(parts.arm, { rotation: -22, duration: 0.18, ease: 'power2.out', svgOrigin: '0 0' })
      .to(parts.arm, { rotation: 18, duration: 0.24, ease: 'sine.inOut', repeat: times * 2 - 1, yoyo: true, svgOrigin: '0 0' })
      .to(parts.arm, { rotation: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)', svgOrigin: '0 0' });
  }

  function open() {
    state = 'showing';
    sound.play('santa', { volume: 0.35 });
    if (tl) tl.kill();
    if (!gsap || reduced) {
      if (gsap) { leavesTo({ scaleX: 0.16, duration: 0 }); gsap.set(parts.santa, { y: 0 }); }
      state = 'out';
      return 0;
    }
    tl = gsap.timeline({ onComplete: () => { state = 'out'; } });
    tl.add(leavesTo({ scaleX: 0.16, skewY: 8, duration: 0.55, ease: 'back.out(1.6)' }, 0.06), 0)
      .to(parts.santa, { y: 0, duration: 0.9, ease: 'elastic.out(1, 0.6)' }, 0.25)
      .fromTo(parts.head, { rotation: -8 }, { rotation: 0, duration: 1.1, ease: 'elastic.out(1, 0.4)', svgOrigin: `${w / 2} 70` }, 0.45)
      .fromTo(parts.pompom, { y: -6 }, { y: 0, duration: 1, ease: 'elastic.out(1.2, 0.3)' }, 0.55);
    wave(2);
    return 0.55;
  }

  function close() {
    if (state === 'hidden' || state === 'leaving') return;
    state = 'leaving';
    hideBubble();
    if (tl) tl.kill();
    if (!gsap || reduced) {
      if (gsap) { gsap.set(parts.santa, { y: 96 }); leavesTo({ scaleX: 1, skewY: 0, duration: 0 }); }
      state = 'hidden';
      return;
    }
    sound.play('santa-bye', { volume: 0.18, rate: 1.1 });
    tl = gsap.timeline({
      onComplete: () => {
        state = 'hidden';
        current = { reason: null, priority: -1 };
        if (pending) { const next = pending; pending = null; gsap.delayedCall(0.9, () => say(next.reason, next.extra)); }
      },
    });
    tl.to(parts.arm, { rotation: 20, duration: 0.22, yoyo: true, repeat: 1, svgOrigin: '0 0' })
      .to(parts.santa, { y: 96, duration: 0.5, ease: 'power3.in' }, 0.2)
      .add(leavesTo({ scaleX: 1, skewY: 0, duration: 0.5, ease: 'power3.inOut' }, 0.05), 0.55);
  }

  function showBubble() {
    placeBubble();
    bubble.dataset.open = 'true';
    if (gsap && !reduced) gsap.fromTo(bubble, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2.2)' });
    else bubble.style.opacity = '1';
  }
  function hideBubble() {
    if (bubble.dataset.open !== 'true') return;
    if (gsap && !reduced) gsap.to(bubble, { scale: 0.9, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: () => { bubble.dataset.open = 'false'; } });
    else { bubble.style.opacity = '0'; bubble.dataset.open = 'false'; }
  }

  /**
   * Санта говорит по поводу. Важный повод перебивает менее важный; неважный не перебивает идущую реплику.
   * @param {keyof PRIORITY} reason
   * @param {object} extra дополнительные поля контекста (например ballName)
   */
  function say(reason, extra = {}) {
    const priority = PRIORITY[reason] ?? 0;
    if (state !== 'hidden' && state !== 'leaving' && priority < current.priority) {
      if (!pending || priority >= (PRIORITY[pending.reason] ?? 0)) pending = { reason, extra };
      return;
    }
    const line = pickLine(linesFor(reason, { ...getContext(), ...extra }), lastLine, turn);
    if (!line) return;
    turn += 1;
    lastLine = line;
    current = { reason, priority };
    if (leaveCall) leaveCall.kill();
    const wait = state === 'hidden' || state === 'leaving' ? open() : 0;
    const go = () => {
      showBubble();
      const typingTime = typeText(line);
      if (state === 'out') wave(reason === 'click' ? 1 : 2);
      const stay = typingTime + 2.4 + line.length * 0.035;
      if (gsap) leaveCall = gsap.delayedCall(stay, close);
      else setTimeout(close, stay * 1000);
    };
    if (wait && gsap) gsap.delayedCall(wait, go); else go();
    scheduleIdle();
  }

  function scheduleIdle() {
    if (!gsap) return;
    if (idleCall) idleCall.kill();
    idleCall = gsap.delayedCall(38 + Math.random() * 20, () => {
      if (!document.hidden && !document.body.classList.contains('is-scrubbing')) say('idle');
      else scheduleIdle();
    });
  }

  /* ---------- взгляд, моргание, подглядывание ---------- */
  function look(clientX, clientY) {
    if (!gsap || reduced || state === 'hidden') return;
    const r = parts.eyes.getBoundingClientRect();
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy) || 1;
    gsap.to(parts.eyes, { x: (dx / len) * 1.3, y: (dy / len) * 1.1, duration: 0.3, ease: 'power2.out', overwrite: true });
  }
  function blinkLoop() {
    if (!gsap || reduced) return;
    gsap.delayedCall(2.2 + Math.random() * 3.5, () => {
      gsap.fromTo(parts.eyes.children, { scaleY: 1 }, { scaleY: 0.1, duration: 0.07, yoyo: true, repeat: 1, transformOrigin: '50% 50%' });
      blinkLoop();
    });
  }
  blinkLoop();

  root.addEventListener('click', () => { sound.play('tap', { volume: 0.3 }); say('click'); });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); say('click'); }
  });
  // наведение: если Санта спрятался, он чуть выглядывает из-за створок
  root.addEventListener('pointerenter', () => {
    if (state !== 'hidden' || !gsap || reduced) return;
    leavesTo({ scaleX: 0.82, duration: 0.35, ease: 'back.out(2)' });
    gsap.to(parts.santa, { y: 58, duration: 0.45, ease: 'back.out(2)', overwrite: true });
  });
  root.addEventListener('pointerleave', () => {
    if (state !== 'hidden' || !gsap || reduced) return;
    leavesTo({ scaleX: 1, duration: 0.35, ease: 'power2.out' });
    gsap.to(parts.santa, { y: 96, duration: 0.35, ease: 'power2.in', overwrite: true });
  });
  addEventListener('resize', () => { if (bubble.dataset.open === 'true') placeBubble(); });

  return { say, look, close, get speaking() { return state !== 'hidden'; } };
}

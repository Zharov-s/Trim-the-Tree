/*
  Санта в окне дома за ёлкой. Створки окна распахиваются наружу, Санта поднимается из-за подоконника,
  машет рукой, моргает, следит глазами за курсором и говорит: реплика печатается в облачке,
  рот двигается в такт, на каждые несколько букв - тихий «бип». Клик по окну - следующая реплика.
*/
import { el } from './tree.js?v=966b4469e6';
import { SANTA_WINDOW } from './scene.js?v=966b4469e6';

const PRIORITY = { star: 5, decor: 4, garland: 4, ball: 3, hello: 2, toy: 1, day: 1, click: 6, idle: 0 };
const TYPE_MS = 26;

function drawSanta(parent) {
  const santa = el('g', { class: 'santa' }, parent);
  const jolly = el('g', { class: 'santa__jolly' }, santa); // смех и кивки двигают его, подъём - santa

  // шуба: правая сторона в тени, по центру меховая планка
  const body = el('g', { class: 'santa__body' }, jolly);
  el('path', { d: 'M5 122 C6 95 20 82 41 82 C62 82 76 95 77 122 Z', class: 'santa__coat' }, body);
  el('path', { d: 'M51 83 C65 86 75 97 77 122 L59 122 C60 105 57 92 51 83 Z', class: 'santa__coat-shade' }, body);
  el('rect', { x: 36.5, y: 86, width: 9, height: 40, rx: 3, class: 'santa__fur' }, body);

  // рука с кружкой какао (слева от зрителя)
  const mugArm = el('g', { class: 'santa__mug-arm', transform: 'translate(17 92)' }, jolly);
  const mugInner = el('g', {}, mugArm);
  el('path', { d: 'M-8 -5 C-12 6 -9 14 0 15 L7 8 C2 6 1 1 3 -6 Z', class: 'santa__coat' }, mugInner);
  el('ellipse', { cx: 4, cy: 4, rx: 4.2, ry: 4.8, class: 'santa__mitten' }, mugInner);
  const mug = el('g', { transform: 'translate(5 -4)' }, mugInner);
  el('path', { d: 'M12 3 C17 3 17 10 12 10', class: 'mug__handle' }, mug);
  el('rect', { x: 0, y: 0, width: 13, height: 14, rx: 2.4, class: 'mug' }, mug);
  el('rect', { x: 0, y: 4.5, width: 13, height: 3, class: 'mug__band' }, mug);
  const steam = el('path', { d: 'M4 -3 C2 -7 6 -9 4 -13 M9 -3 C7 -7 11 -9 9 -13', class: 'mug__steam' }, mug);

  // рука, которой он машет (справа): плечо - точка вращения
  const arm = el('g', { class: 'santa__arm', transform: 'translate(63.5 93)' }, jolly);
  const armInner = el('g', {}, arm);
  el('path', { d: 'M-6 4 C-6 -10 -3 -22 -1 -30 L10 -29 C8 -18 7 -6 7 6 Z', class: 'santa__coat' }, armInner);
  el('path', { d: 'M4 -29.5 L10 -29 C8 -18 7 -6 7 6 L2 6 C3 -6 3 -18 4 -29.5 Z', class: 'santa__coat-shade' }, armInner);
  el('rect', { x: -3.5, y: -37, width: 15, height: 8, rx: 3.8, transform: 'rotate(4 4 -33)', class: 'santa__fur' }, armInner);
  el('path', { d: 'M-1 -38 C-4 -46 -1 -54 5 -54 C8 -54 10 -51 10 -48 L13 -52 C15 -53 17 -51 16 -49 L12 -41 C10 -36 3 -34 -1 -38 Z', class: 'santa__mitten' }, armInner);

  const head = el('g', { class: 'santa__head' }, jolly);
  el('circle', { cx: 25, cy: 56, r: 3.6, class: 'santa__skin' }, head);
  el('circle', { cx: 57, cy: 56, r: 3.6, class: 'santa__skin' }, head);
  el('circle', { cx: 41, cy: 54, r: 16, class: 'santa__skin' }, head);
  el('circle', { cx: 31, cy: 60, r: 3.8, class: 'santa__cheek' }, head);
  el('circle', { cx: 51, cy: 60, r: 3.8, class: 'santa__cheek' }, head);
  // борода в два слоя: тень сзади, светлые завитки спереди
  el('path', { d: 'M22 56 C17 73 24 90 41 96 C58 90 65 73 60 56 C54 66 28 66 22 56 Z', class: 'santa__beard-shade' }, head);
  el('path', { d: 'M23 56 C20 70 25 84 33 89 Q37 94 41 90 Q45 94 49 89 C57 84 62 70 59 56 C53 65 29 65 23 56 Z', class: 'santa__beard' }, head);
  el('path', { d: 'M30 76 q3 3 6 0 M46 76 q3 3 6 0 M37 84 q4 3 8 0', class: 'santa__curl' }, head);
  const mouth = el('ellipse', { cx: 41, cy: 70.5, rx: 3.8, ry: 2.5, class: 'santa__mouth' }, head);
  el('path', { d: 'M41 64.5 C37 60.5 29 61 26.5 66.5 C30 68.6 36 68.4 41 65.6 Z M41 64.5 C45 60.5 53 61 55.5 66.5 C52 68.6 46 68.4 41 65.6 Z', class: 'santa__beard' }, head);
  el('ellipse', { cx: 41, cy: 60.5, rx: 3.7, ry: 3.2, class: 'santa__nose' }, head);
  el('circle', { cx: 39.8, cy: 59.3, r: 1, class: 'santa__shine' }, head);
  const eyes = el('g', { class: 'santa__eyes' }, head);
  el('ellipse', { cx: 35, cy: 52.5, rx: 1.7, ry: 2.2, class: 'santa__eye' }, eyes);
  el('ellipse', { cx: 47, cy: 52.5, rx: 1.7, ry: 2.2, class: 'santa__eye' }, eyes);
  const eyesClosed = el('path', { d: 'M32.4 53.4 Q35 50.4 37.6 53.4 M44.4 53.4 Q47 50.4 49.6 53.4', class: 'santa__eyes-closed' }, head);
  // круглые латунные очки
  el('path', { d: 'M39.6 52 Q41 50.8 42.4 52', class: 'santa__glasses' }, head);
  el('circle', { cx: 35, cy: 52.5, r: 4.6, class: 'santa__glasses' }, head);
  el('circle', { cx: 47, cy: 52.5, r: 4.6, class: 'santa__glasses' }, head);

  // колпак: складка в тени, кончик падает вправо, помпон
  // кончик колпака падает влево: справа остаётся место для машущей руки
  const hat = el('g', { class: 'santa__hat', transform: 'translate(82 0) scale(-1 1)' }, head);
  el('path', { d: 'M24 41 C24 25 34 16 47 17 C59 18 67 26 71 37 C72 41 70 46 67 48 C65 41 62 37 58 36 L59 41 Z', class: 'santa__coat' }, hat);
  el('path', { d: 'M47 17 C59 18 67 26 71 37 C72 41 70 46 67 48 C65 41 62 37 58 36 C58 29 54 21 47 17 Z', class: 'santa__coat-shade' }, hat);
  const pompom = el('g', {}, hat);
  el('circle', { cx: 67.5, cy: 49, r: 5.6, class: 'santa__fur' }, pompom);
  el('path', { d: 'M70.6 45 A5.6 5.6 0 0 1 67.5 54.6 A6.4 6.4 0 0 0 70.6 45 Z', class: 'santa__fur-shade' }, pompom);
  el('rect', { x: 21.5, y: 36.5, width: 39, height: 10, rx: 5, class: 'santa__fur' }, hat);
  el('path', { d: 'M27 44.4 q2.5 -2 5 0 M36 44.8 q2.5 -2 5 0 M45 44.8 q2.5 -2 5 0 M53.5 44.4 q2.5 -2 5 0', class: 'santa__fur-line' }, hat);

  jolly.append(mugArm); // кружка перед бородой: так видно, что он пьёт
  return { santa, jolly, body, arm: armInner, mugArm: mugInner, steam, head, eyes, eyesClosed, mouth, pompom };
}

/**
 * @param {SVGGElement} slot место окна в сцене
 * @param {{ gsap:any, reduced:boolean, sound:any, bubble:HTMLElement, stage:HTMLElement, getContext:()=>object, linesFor:Function, pickLine:Function, avoid?:(rect:{left:number,top:number,width:number,height:number})=>boolean }} env
 */
export function createSanta(slot, { gsap, reduced, sound, bubble, stage, getContext, linesFor, pickLine, avoid = () => false }) {
  const { w, h } = SANTA_WINDOW;
  const root = el('g', { class: 'santa-win', tabindex: 0, role: 'button', 'aria-label': 'Санта в окне: что нового?' }, slot);
  el('rect', { x: -5, y: -5, width: w + 10, height: h + 10, rx: 3, class: 'win__frame' }, root);
  el('rect', { width: w, height: h, class: 'win__glow' }, root);
  for (let k = 6; k < w; k += 12) el('rect', { x: k, y: 0, width: 4, height: h, class: 'santa-win__stripe' }, root);
  el('rect', { x: 9, y: 16, width: 16, height: 20, rx: 1, class: 'santa-win__picture' }, root);
  el('path', { d: 'M12 31 L17 23 L22 31 Z', class: 'santa-win__picture-tree' }, root);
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
    gsap.set([parts.eyesClosed, parts.steam], { opacity: 0 });
    gsap.set(parts.santa, { y: 96 });
    leaves.forEach((lf, i) => gsap.set(lf, { ...hinge[i], scaleX: 1 }));
  }

  /**
   * Облачко ставится рядом с окном так, чтобы не закрывать ёлку: перебираем места
   * (слева от окна, под ним, над ним, в углу неба) и берём первое свободное.
   * Размер меряем по полной реплике заранее, чтобы облачко не прыгало, пока текст печатается.
   */
  function placeBubble(line) {
    const s = stage.getBoundingClientRect();
    const w0 = root.getBoundingClientRect();
    const r = { left: w0.left - s.left, top: w0.top - s.top, right: w0.right - s.left, bottom: w0.bottom - s.top, cx: w0.left - s.left + w0.width / 2 };
    bubble.style.width = '';
    textEl.textContent = line;
    const bw = Math.ceil(bubble.offsetWidth);
    const bh = Math.ceil(bubble.offsetHeight);
    textEl.textContent = '';
    const pad = 12;
    const clampX = (x) => Math.max(pad, Math.min(s.width - pad - bw, x));
    const besideX = clampX(r.right + 6 - bw);
    const spots = [
      { side: 'left', x: r.left - 16 - bw, y: r.top + 8 },
      { side: 'below', x: besideX, y: r.bottom + 18 },
      { side: 'above', x: besideX, y: r.top - 16 - bh },
      { side: 'free', x: s.width - pad - bw, y: pad },
      { side: 'free', x: pad, y: pad },
    ];
    const fits = (o) => o.x >= pad - 0.5 && o.y >= pad - 0.5 && o.x + bw <= s.width - pad + 0.5 && o.y + bh <= s.height - pad;
    const clear = (o) => !avoid({ left: s.left + o.x, top: s.top + o.y, width: bw, height: bh });
    const spot = spots.find((o) => fits(o) && clear(o)) ?? spots.find(fits) ?? spots[1];
    bubble.dataset.side = spot.side;
    // позиция через left/top: transform облачка занят анимацией GSAP
    bubble.style.width = `${bw}px`;
    bubble.style.left = `${spot.x}px`;
    bubble.style.top = `${spot.y}px`;
    bubble.style.setProperty('--tail', `${Math.max(18, Math.min(bw - 18, r.cx - spot.x))}px`);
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
      .to(parts.arm, { rotation: -18, duration: 0.18, ease: 'power2.out', svgOrigin: '0 0' })
      .to(parts.arm, { rotation: 5, duration: 0.24, ease: 'sine.inOut', repeat: times * 2 - 1, yoyo: true, svgOrigin: '0 0' })
      .to(parts.arm, { rotation: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)', svgOrigin: '0 0' });
  }

  /** «Хо-хо-хо»: глаза щурятся, Санта трясётся от смеха. */
  function laugh() {
    if (!gsap || reduced) return;
    gsap.timeline()
      .set(parts.eyes, { opacity: 0 }).set(parts.eyesClosed, { opacity: 1 })
      .to(parts.jolly, { y: -3, duration: 0.11, repeat: 7, yoyo: true, ease: 'sine.inOut' }, 0)
      .fromTo(parts.head, { rotation: -5 }, { rotation: 4, duration: 0.22, repeat: 3, yoyo: true, ease: 'sine.inOut', svgOrigin: '41 70' }, 0)
      .to(parts.head, { rotation: 0, duration: 0.4, ease: 'power2.out', svgOrigin: '41 70' })
      .set(parts.eyes, { opacity: 1 }).set(parts.eyesClosed, { opacity: 0 });
  }

  /** Кивает: да, всё верно. */
  function nod() {
    if (!gsap || reduced) return;
    gsap.timeline()
      .to(parts.head, { rotation: 6, y: 2, duration: 0.16, ease: 'power2.out', svgOrigin: '41 70' })
      .to(parts.head, { rotation: -2, y: 0, duration: 0.2, ease: 'power2.inOut', svgOrigin: '41 70' })
      .to(parts.head, { rotation: 5, y: 1.5, duration: 0.16, ease: 'power2.inOut', svgOrigin: '41 70' })
      .to(parts.head, { rotation: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)', svgOrigin: '41 70' });
  }

  /** Отпивает какао: кружка к губам, над ней пар. */
  function sip() {
    if (!gsap || reduced) return;
    gsap.timeline()
      .to(parts.mugArm, { rotation: 18, x: 13, y: -21, duration: 0.55, ease: 'power2.inOut', svgOrigin: '0 0' })
      .to(parts.head, { rotation: -6, duration: 0.5, ease: 'power2.inOut', svgOrigin: '41 70' }, 0)
      .fromTo(parts.steam, { opacity: 0, y: 2 }, { opacity: 0.8, y: -3, duration: 0.6, ease: 'sine.out' }, 0.2)
      .to(parts.steam, { opacity: 0, y: -8, duration: 0.8, ease: 'sine.in' }, 1.1)
      .to(parts.mugArm, { rotation: 0, x: 0, y: 0, duration: 0.6, ease: 'power2.inOut', svgOrigin: '0 0' }, 1.3)
      .to(parts.head, { rotation: 0, duration: 0.6, ease: 'power2.inOut', svgOrigin: '41 70' }, 1.3);
  }

  /** Жест к поводу: смеётся над вехами, кивает за новую игрушку, машет и кивает за шар, пьёт какао в паузе. */
  function gesture(reason) {
    if (reason === 'star' || reason === 'garland' || reason === 'decor' || reason === 'click') { laugh(); wave(1); return; }
    if (reason === 'ball') { wave(2); if (gsap) gsap.delayedCall(1.3, nod); return; }
    if (reason === 'toy' || reason === 'day') { nod(); return; }
    if (reason === 'idle') { sip(); return; }
    wave(2);
  }

  function open() {
    state = 'showing';
    sound.play('santa', { volume: 0.35 });
    if (tl) tl.kill();
    if (!gsap || reduced) {
      if (gsap) { leavesTo({ scaleX: 0.08, duration: 0 }); gsap.set(parts.santa, { y: 0 }); }
      state = 'out';
      return 0;
    }
    tl = gsap.timeline({ onComplete: () => { state = 'out'; } });
    tl.add(leavesTo({ scaleX: 0.08, skewY: 8, duration: 0.55, ease: 'back.out(1.6)' }, 0.06), 0)
      .to(parts.santa, { y: 0, duration: 0.9, ease: 'elastic.out(1, 0.6)' }, 0.25)
      .fromTo(parts.head, { rotation: -8 }, { rotation: 0, duration: 1.1, ease: 'elastic.out(1, 0.4)', svgOrigin: `${w / 2} 70` }, 0.45)
      .fromTo(parts.pompom, { y: -6 }, { y: 0, duration: 1, ease: 'elastic.out(1.2, 0.3)' }, 0.55);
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

  function showBubble(line) {
    placeBubble(line);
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
      showBubble(line);
      const typingTime = typeText(line);
      if (state === 'out') gesture(reason);
      else if (gsap) gsap.delayedCall(0.9, () => gesture(reason));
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
  addEventListener('resize', () => { if (bubble.dataset.open === 'true' && lastLine) { const t = textEl.textContent; placeBubble(lastLine); textEl.textContent = t; } });

  return { say, look, close, get speaking() { return state !== 'hidden'; } };
}

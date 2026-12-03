/*
  Кнопка-таблетка с круглой стрелкой («Как наряжается ёлка»), по мотивам Animorio
  «Get started button whose arrow breaks away» (https://animorio.com/en/animations/get-started-button-whose-arrow-breaks-away/).
  Таблетка и кружок слиты SVG-фильтром #goo, как капля. При наведении кружок отрывается на несколько пикселей,
  стрелка внутри убегает вправо и слева приходит новая; при нажатии кнопка пружинит. Без GSAP или при
  reduced-motion стрелки просто сменяют друг друга.
*/

const DETACH = 10;     // на сколько пикселей кружок отрывается от таблетки (место под это - --go-tail в app.css)
const GROW = 1.06;     // насколько кружок подрастает, пока отрывается
const ARROW_TIME = 0.42;
const SPRING = 0.9;    // пружина, с которой кружок возвращается
const OFF = 34;        // где ждут стрелки за краем кружка
const TOUCH_HOLD = 0.9;

/**
 * @param {HTMLElement[]} elements кнопки с разметкой [data-go]
 * @param {{ gsap:any, reduced:boolean }} env
 */
export function createGoButtons(elements, { gsap, reduced }) {
  const items = elements.map((el) => ({
    el,
    label: el.querySelector('[data-go-label]'),
    shine: el.querySelector('[data-go-shine]'),
    shadow: el.querySelector('[data-go-shadow]'),
    dotShape: el.querySelector('[data-go-dotshape]'),
    dot: el.querySelector('[data-go-dot]'),
    arrows: [...el.querySelectorAll('[data-go-arrow]')],
    cur: 0,
    over: false,
    loop: null,
  }));
  if (!items.length) return;

  const motion = Boolean(gsap) && !reduced;
  if (gsap) {
    items.forEach((b) => {
      gsap.set(b.arrows[1], motion ? { x: -OFF } : { opacity: 0 });
      gsap.set(b.shine, { xPercent: -150, skewX: -12 });
    });
  } else {
    items.forEach((b) => { b.arrows[1].style.opacity = '0'; });
  }

  function cycle(b, fast = false) {
    if (!gsap) return;
    const out = b.arrows[b.cur];
    const inn = b.arrows[1 - b.cur];
    b.cur = 1 - b.cur;
    const t = fast ? ARROW_TIME * 0.6 : ARROW_TIME;
    if (!motion) {
      gsap.to(out, { opacity: 0, duration: t });
      gsap.to(inn, { opacity: 1, duration: t });
      return;
    }
    gsap.to(out, { x: OFF, duration: t, ease: 'power2.in', overwrite: true });
    gsap.fromTo(inn, { x: -OFF }, { x: 0, duration: t * 1.15, ease: 'power3.out', delay: t * 0.72, overwrite: true });
  }

  function stopLoop(b) { b.loop?.kill(); b.loop = null; }
  function startLoop(b) {
    stopLoop(b);
    if (!motion) return;
    const step = () => {
      if (!b.over) return;
      cycle(b);
      b.loop = gsap.delayedCall(ARROW_TIME * 1.6 + 0.55, step);
    };
    b.loop = gsap.delayedCall(0.12, step);
  }

  function enter(b) {
    if (b.over || !gsap) return;
    b.over = true;
    if (motion) {
      gsap.to([b.dot, b.dotShape], { x: DETACH, scale: GROW, duration: 0.6, ease: 'back.out(1.7)', overwrite: 'auto' });
      gsap.to(b.label, { x: 1, duration: 0.4, ease: 'power2.out' });
      gsap.to(b.shadow, { scaleX: 1.12, x: 5, opacity: 0.75, duration: 0.6, ease: 'power2.out' });
      gsap.fromTo(b.shine, { xPercent: -150 }, { xPercent: 260, duration: 0.95, ease: 'power2.inOut' });
    } else {
      gsap.to(b.shadow, { opacity: 0.75, duration: 0.3 });
    }
    startLoop(b);
  }

  function leave(b) {
    if (!b.over || !gsap) return;
    b.over = false;
    stopLoop(b);
    if (motion) {
      gsap.to([b.dot, b.dotShape], { x: 0, scale: 1, duration: SPRING, ease: 'elastic.out(1, 0.42)', overwrite: 'auto' });
      gsap.to(b.label, { x: 0, duration: 0.5, ease: 'power2.out' });
      gsap.to(b.shadow, { scaleX: 1, x: 0, opacity: 0.55, duration: 0.7, ease: 'power2.out' });
    } else {
      gsap.to(b.shadow, { opacity: 0.55, duration: 0.3 });
    }
  }

  function press(b) {
    if (!gsap) return;
    gsap.to(b.el, { scale: motion ? 0.965 : 1, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
    gsap.to(b.shadow, { scaleY: 0.7, opacity: 0.4, duration: 0.12, overwrite: 'auto' });
    if (motion) gsap.to(b.arrows[b.cur], { x: 3, duration: 0.12, ease: 'power2.out', overwrite: true });
  }

  function release(b) {
    if (!gsap) return;
    gsap.to(b.el, { scale: 1, duration: 0.55, ease: 'back.out(3)', overwrite: 'auto' });
    gsap.to(b.shadow, { scaleY: 1, opacity: b.over ? 0.75 : 0.55, duration: 0.4, overwrite: 'auto' });
    cycle(b, true);
    if (b.over) startLoop(b);
  }

  items.forEach((b) => {
    const isKey = (e) => e.key === 'Enter' || e.key === ' ';
    b.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') enter(b); });
    b.el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave(b); });
    b.el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') enter(b);
      press(b);
    });
    const up = (e) => {
      release(b);
      if (e.pointerType !== 'mouse') gsap?.delayedCall(TOUCH_HOLD, () => leave(b));
    };
    b.el.addEventListener('pointerup', up);
    b.el.addEventListener('pointercancel', up);
    // клавиатура: кнопка остаётся нативной, click срабатывает сам; здесь только отклик
    b.el.addEventListener('keydown', (e) => { if (isKey(e) && !e.repeat) { enter(b); press(b); } });
    b.el.addEventListener('keyup', (e) => { if (isKey(e)) { release(b); gsap?.delayedCall(TOUCH_HOLD, () => leave(b)); } });
    b.el.addEventListener('blur', () => leave(b));
  });

}

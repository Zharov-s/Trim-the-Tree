/* Итог и списки: крупный процент, шкала с вехами, счётчики, менеджеры и правила. */
import { rollTo } from './odometer.js?v=6ade27fabf';
import { MAX_TOYS, nextMilestone, plural, formatRub, rubAt } from './rules.js?v=6ade27fabf';
import { initials } from './data.js?v=6ade27fabf';
import { MONTH_GENITIVE, RULES, GOAL_RUB } from './config.js?v=6ade27fabf';

const fmtPercent = (p) => String(Math.round(Math.min(p, 999)));
const money = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;

/**
 * @param {Document} doc
 * @param {{ gsap:any, reduced:boolean, onFocusName:(name:string|null)=>void, onPreview:(which:string|null)=>void }} env
 */
export function createPanel(doc, { gsap, reduced, onFocusName, onPreview }) {
  const $ = (s) => doc.querySelector(s);
  const percentEl = $('[data-percent]');
  const caption = $('[data-caption]');
  const next = $('[data-next]');
  const rail = $('[data-rail]');
  const fill = $('[data-rail-fill]');
  const ticksEl = $('[data-rail-ticks]');
  const toysEl = $('[data-toys]');
  const ballsEl = $('[data-balls]');
  const toysWord = $('[data-toys-word]');
  const ballsWord = $('[data-balls-word]');
  const people = $('[data-people]');
  const goalDone = $('[data-goal-done]');
  const goalOf = $('[data-goal-of]');
  const whens = [...doc.querySelectorAll('[data-when]')];
  const rules = [...doc.querySelectorAll('[data-rule]')];
  const marks = [...doc.querySelectorAll('[data-mark]')];

  const ticks = Array.from({ length: MAX_TOYS }, (_, i) => {
    const li = doc.createElement('li');
    li.style.setProperty('--i', String(i + 1));
    ticksEl.append(li);
    return li;
  });

  // вехи на шкале и строки правил подсказывают на ёлке, где появится украшение
  const previewable = new Set(['garland', 'decor', 'star']);
  for (const node of [...rules, ...marks]) {
    const which = node.dataset.rule ?? node.dataset.mark;
    if (!previewable.has(which)) continue;
    node.addEventListener('pointerenter', () => onPreview(which));
    node.addEventListener('pointerleave', () => onPreview(null));
    node.addEventListener('focus', () => onPreview(which));
    node.addEventListener('blur', () => onPreview(null));
  }

  let pinned = null;
  let lastManagersKey = '';
  let lastP = -1;
  let lastGoal = 0;

  /** Правила в рублях: сколько продаж стоит игрушка и каждая веха при текущем плане. */
  function renderWhens(goal) {
    if (goal === lastGoal) return;
    lastGoal = goal;
    const pct = (n) => `${n}\u00a0%`;
    const text = {
      toy: `каждые ${formatRub(rubAt(RULES.toyStep, goal))}, это ${pct(RULES.toyStep)}`,
      garland: `${formatRub(rubAt(RULES.garlandAt, goal))}, ${pct(RULES.garlandAt)} плана`,
      decor: `${formatRub(rubAt(RULES.decorAt, goal))}, ${pct(RULES.decorAt)} плана`,
      star: `${formatRub(goal)}, вся цель`,
    };
    whens.forEach((w) => { w.textContent = text[w.dataset.when]; });
  }

  function renderPeople(managers) {
    const key = managers.map((m) => `${m.name}:${m.count}:${m.total}`).join('|');
    if (key === lastManagersKey) return;
    lastManagersKey = key;
    people.textContent = '';
    if (!managers.length) {
      const empty = doc.createElement('li');
      empty.className = 'people__empty';
      empty.textContent = 'Пока нет оплат от 50 000 ₽. Первая повесит на ёлку красный шар с именем менеджера.';
      people.append(empty);
      return;
    }
    managers.forEach((m, i) => {
      const li = doc.createElement('li');
      li.className = 'person';
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'person__btn';
      btn.setAttribute('aria-pressed', String(pinned === m.name));
      btn.dataset.name = m.name;
      const badge = doc.createElement('span');
      badge.className = 'person__badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = initials(m.name);
      const name = doc.createElement('span');
      name.className = 'person__name';
      name.textContent = m.name;
      const sum = doc.createElement('span');
      sum.className = 'person__sum';
      sum.textContent = money(m.total);
      const dots = doc.createElement('span');
      dots.className = 'person__balls';
      dots.setAttribute('aria-label', `${m.count} ${plural(m.count, 'шар', 'шара', 'шаров')}`);
      for (let k = 0; k < Math.min(m.count, 12); k += 1) dots.append(doc.createElement('i'));
      if (m.count > 12) { const more = doc.createElement('b'); more.textContent = `+${m.count - 12}`; dots.append(more); }
      btn.append(badge, name, dots, sum);
      btn.addEventListener('pointerenter', () => { if (!pinned) onFocusName(m.name); });
      btn.addEventListener('pointerleave', () => { if (!pinned) onFocusName(null); });
      btn.addEventListener('focus', () => { if (!pinned) onFocusName(m.name); });
      btn.addEventListener('blur', () => { if (!pinned) onFocusName(null); });
      btn.addEventListener('click', () => {
        pinned = pinned === m.name ? null : m.name;
        people.querySelectorAll('.person__btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.name === pinned)));
        onFocusName(pinned ?? m.name);
      });
      li.append(btn);
      people.append(li);
      if (gsap && !reduced) gsap.from(li, { y: 10, opacity: 0, duration: 0.5, delay: 0.04 * i, ease: 'power3.out', clearProps: 'all' });
    });
  }

  /**
   * @param {{ percent:number, decor:{toys:number,garland:boolean,decor:boolean,star:boolean},
   *           balls:number, managers:{name:string,count:number,total:number}[], day:number, live:boolean, goal?:number, instant?:boolean }} v
   */
  function render(v) {
    const p = v.percent;
    rollTo(percentEl, fmtPercent(p), { instant: v.instant });
    rollTo(toysEl, String(v.decor.toys), { instant: v.instant });
    rollTo(ballsEl, String(v.balls), { instant: v.instant });
    toysWord.textContent = plural(v.decor.toys, 'игрушка', 'игрушки', 'игрушек');
    ballsWord.textContent = plural(v.balls, 'именной шар', 'именных шара', 'именных шаров');

    caption.textContent = v.live ? `плана ${MONTH_GENITIVE} выполнено` : `выполнено к ${v.day} ${MONTH_GENITIVE}`;
    const goal = v.goal || GOAL_RUB;
    renderWhens(goal);
    goalDone.textContent = formatRub(rubAt(Math.min(p, 999), goal));
    goalOf.textContent = `из ${formatRub(goal)} плана`;
    const m = nextMilestone(p);
    next.textContent = m
      ? `Ещё ${formatRub(rubAt(m.left, goal))} (${String(m.left).replace('.', ',')}\u00a0%) до ${m.what}`
      : 'План выполнен, звезда горит';
    next.classList.toggle('is-done', !m);

    const clamped = Math.min(100, p);
    rail.setAttribute('aria-valuenow', String(Math.round(clamped)));
    if (gsap && !v.instant && !reduced) gsap.to(fill, { scaleX: clamped / 100, duration: 1.1, ease: 'power3.out', overwrite: true });
    else if (gsap) gsap.set(fill, { scaleX: clamped / 100 });
    else fill.style.transform = `scaleX(${clamped / 100})`;

    ticks.forEach((t, i) => {
      const on = i < v.decor.toys;
      if (t.classList.contains('is-on') === on) return;
      t.classList.toggle('is-on', on);
      t.style.transitionDelay = v.instant || p < lastP ? '0ms' : `${Math.max(0, i - Math.floor(lastP / 5)) * 60}ms`;
    });
    const flags = { garland: v.decor.garland, decor: v.decor.decor, star: v.decor.star };
    marks.forEach((mk) => mk.classList.toggle('is-on', flags[mk.dataset.mark]));
    rules.forEach((r) => {
      const k = r.dataset.rule;
      const on = k === 'toy' ? v.decor.toys > 0 : k === 'ball' ? v.balls > 0 : flags[k];
      r.classList.toggle('is-on', Boolean(on));
    });
    renderPeople(v.managers);
    lastP = p;
  }

  return { render, get pinned() { return pinned; } };
}

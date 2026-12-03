/*
  Декабрь по дням: столбики нарастающего процента, ползунок по дням и кнопка, которая наряжает ёлку
  заново с 1 декабря. Ползунок - обычный <input type="range">: работает с клавиатуры и читается диктором.
  «Сегодня» - число календаря: если таблицу ещё не заполнили за последние дни, их столбики повторяют
  последний итог и отмечены как ожидающие цифр.
*/
import { DAYS_IN_MONTH, MONTH_GENITIVE, MONTH_INDEX, GOAL_RUB } from './config.js?v=6ade27fabf';
import { percentOnDay, formatRub, rubAt, currentDay, pendingDays } from './rules.js?v=6ade27fabf';

const STEP_SEC = 0.32;

/**
 * @param {Document} doc
 * @param {{ gsap:any, reduced:boolean, sound:any, onDay:(day:number, opts:{playing:boolean})=>void, onLive:()=>void }} env
 */
export function createTimeline(doc, { gsap, reduced, sound, onDay, onLive }) {
  const $ = (s) => doc.querySelector(s);
  const barsEl = $('[data-day-bars]');
  const range = $('[data-day-range]');
  const bubble = $('[data-day-bubble]');
  const playBtn = $('[data-play]');
  const playLabel = $('[data-play-label]');
  const todayBtn = $('[data-today]');
  const hint = $('[data-month-hint]');

  let monthDays = DAYS_IN_MONTH;
  let goal = GOAL_RUB;
  let bars = [];
  function buildBars(n) {
    if (n === bars.length) return;
    monthDays = n;
    barsEl.textContent = '';
    bars = Array.from({ length: n }, (_, i) => {
      const b = doc.createElement('span');
      b.style.setProperty('--d', String(i));
      barsEl.append(b);
      return b;
    });
    range.max = String(n);
    const last = doc.querySelector('[data-day-last]');
    if (last) last.textContent = String(n);
  }
  buildBars(DAYS_IN_MONTH);

  let days = [];
  let lastDay = 1;
  let today = 1;
  let todayIsCalendar = false; // «сегодня» совпадает с числом календаря, а не просто последний день таблицы
  let live = true;
  let player = null;
  const cursor = { day: 1 };

  function placeBubble(day, percent) {
    const t = (day - 1) / Math.max(1, monthDays - 1);
    bubble.style.setProperty('--t', String(t));
    const when = day === today && live && todayIsCalendar ? `Сегодня, ${day} ${MONTH_GENITIVE}` : `${day} ${MONTH_GENITIVE}`;
    bubble.textContent = `${when}: ${formatRub(rubAt(percent, goal))}, ${Math.round(percent)}\u00a0%`;
  }

  function describe() {
    const canPlay = lastDay >= 2;
    const pending = pendingDays(lastDay, today, MONTH_GENITIVE);
    if (pending) {
      return canPlay
        ? `Кнопка заново наряжает ёлку с 1 ${MONTH_GENITIVE}. За ${pending} цифр в таблице пока нет: эти столбики повторяют итог на ${lastDay} ${MONTH_GENITIVE}.`
        : `Сегодня ${today} ${MONTH_GENITIVE}, а в таблице пока только ${lastDay} ${MONTH_GENITIVE}. Столбики за ${pending} повторяют последний итог.`;
    }
    return canPlay
      ? `Кнопка заново наряжает ёлку день за днём, с 1 по ${lastDay} ${MONTH_GENITIVE}. Или ведите ползунок по столбикам.`
      : `Пока в таблице только ${lastDay} ${MONTH_GENITIVE}. Со следующего дня здесь можно будет проиграть месяц: ёлка наряжается день за днём.`;
  }

  function markDay(day) {
    bars.forEach((b, i) => b.classList.toggle('is-current', i + 1 === day));
  }

  /** @param {{day:number, percent:number|null}[]} nextDays @param {number} nextLastDay @param {number} [nextMonthDays] */
  function setData(nextDays, nextLastDay, nextMonthDays = DAYS_IN_MONTH, nextGoal = GOAL_RUB) {
    days = nextDays;
    goal = nextGoal || GOAL_RUB;
    buildBars(Math.max(1, Math.min(31, nextMonthDays || DAYS_IN_MONTH)));
    lastDay = Math.max(1, Math.min(monthDays, nextLastDay || 1));
    const now = new Date();
    today = currentDay({ lastDay, monthDays, monthIndex: MONTH_INDEX, now });
    todayIsCalendar = now.getMonth() === MONTH_INDEX && now.getDate() === today;
    bars.forEach((b, i) => {
      const day = i + 1;
      const p = percentOnDay(days, day);
      const reached = day <= today;
      b.style.setProperty('--h', String(reached ? Math.min(100, p) / 100 : 0));
      b.classList.toggle('is-past', day <= lastDay);
      b.classList.toggle('is-pending', day > lastDay && reached);
      b.classList.toggle('is-goal', p >= 100 && reached);
    });
    if (live) { range.value = String(today); placeBubble(today, percentOnDay(days, today)); markDay(today); }
    // проигрывать нечего, пока в таблице один день: вместо неактивной кнопки - объяснение
    playBtn.hidden = lastDay < 2;
    hint.textContent = describe();
  }

  function goLive() {
    stop();
    live = true;
    range.value = String(today);
    placeBubble(today, percentOnDay(days, today));
    markDay(today);
    todayBtn.hidden = true;
    doc.body.classList.remove('is-scrubbing');
    onLive();
  }

  function showDay(day, playing) {
    const d = Math.max(1, Math.min(today, day));
    if (String(d) !== range.value) range.value = String(d);
    placeBubble(d, percentOnDay(days, d));
    markDay(d);
    live = false;
    todayBtn.hidden = false;
    doc.body.classList.add('is-scrubbing');
    onDay(d, { playing });
  }

  range.addEventListener('input', () => {
    stop();
    const d = Number(range.value);
    if (d >= today) { goLive(); return; }
    sound.play('tick', { volume: 0.25, rate: 0.9 + d / 60 });
    showDay(d, false);
  });

  function stop() {
    if (player) { player.kill(); player = null; }
    playBtn.classList.remove('is-playing');
    playLabel.textContent = 'Проиграть декабрь';
  }

  function play() {
    if (player) { stop(); return; }
    sound.play('tap', { volume: 0.4 });
    playBtn.classList.add('is-playing');
    playLabel.textContent = 'Пауза';
    cursor.day = 1;
    showDay(1, true);
    if (!gsap || reduced) {
      // без анимации: сразу к сегодняшнему дню
      goLive();
      return;
    }
    let shown = 1;
    player = gsap.to(cursor, {
      day: today,
      duration: Math.max(1.2, (today - 1) * STEP_SEC),
      ease: 'none',
      onUpdate() {
        const d = Math.round(cursor.day);
        if (d !== shown) { shown = d; showDay(d, true); }
      },
      onComplete() { player = null; gsap.delayedCall(0.4, goLive); },
    });
  }

  playBtn.addEventListener('click', play);
  todayBtn.addEventListener('click', () => { sound.play('tap', { volume: 0.4 }); goLive(); });

  return { setData, goLive, get live() { return live; }, get today() { return today; } };
}

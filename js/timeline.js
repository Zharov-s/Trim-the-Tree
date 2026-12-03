/*
  Декабрь по дням: столбики нарастающего процента, ползунок по дням и кнопка, которая наряжает ёлку
  заново с 1 декабря. Ползунок — обычный <input type="range">: работает с клавиатуры и читается диктором.
*/
import { DAYS_IN_MONTH, MONTH_GENITIVE } from './config.js';
import { percentOnDay } from './rules.js';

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

  const bars = Array.from({ length: DAYS_IN_MONTH }, (_, i) => {
    const b = doc.createElement('span');
    b.style.setProperty('--d', String(i));
    barsEl.append(b);
    return b;
  });

  let days = [];
  let lastDay = 1;
  let live = true;
  let player = null;
  const cursor = { day: 1 };

  function placeBubble(day, percent) {
    const t = (day - 1) / (DAYS_IN_MONTH - 1);
    bubble.style.setProperty('--t', String(t));
    bubble.textContent = `${day} ${MONTH_GENITIVE} · ${Math.round(percent)} %`;
  }

  function markDay(day) {
    bars.forEach((b, i) => b.classList.toggle('is-current', i + 1 === day));
  }

  /** @param {{day:number, percent:number|null}[]} nextDays @param {number} nextLastDay */
  function setData(nextDays, nextLastDay) {
    days = nextDays;
    lastDay = Math.max(1, Math.min(DAYS_IN_MONTH, nextLastDay || 1));
    bars.forEach((b, i) => {
      const day = i + 1;
      const p = percentOnDay(days, day);
      b.style.setProperty('--h', String(Math.min(100, p) / 100));
      b.classList.toggle('is-past', day <= lastDay);
      b.classList.toggle('is-goal', p >= 100 && day <= lastDay);
    });
    range.max = String(DAYS_IN_MONTH);
    if (live) { range.value = String(lastDay); placeBubble(lastDay, percentOnDay(days, lastDay)); markDay(lastDay); }
    playBtn.disabled = lastDay < 2;
  }

  function goLive() {
    stop();
    live = true;
    range.value = String(lastDay);
    placeBubble(lastDay, percentOnDay(days, lastDay));
    markDay(lastDay);
    todayBtn.hidden = true;
    doc.body.classList.remove('is-scrubbing');
    onLive();
  }

  function showDay(day, playing) {
    const d = Math.max(1, Math.min(lastDay, day));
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
    if (d >= lastDay) { goLive(); return; }
    sound.play('tick', { volume: 0.25, rate: 0.9 + d / 60 });
    showDay(d, false);
  });

  function stop() {
    if (player) { player.kill(); player = null; }
    playBtn.classList.remove('is-playing');
    playLabel.textContent = 'Нарядить с 1 декабря';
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
      day: lastDay,
      duration: Math.max(1.2, (lastDay - 1) * STEP_SEC),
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

  return { setData, goLive, get live() { return live; } };
}

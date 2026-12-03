/* Что висит на ёлке при данном проценте. Чистые функции: процент → набор украшений. */
import { RULES } from './config.js?v=8d1a98fcdb';

export const MAX_TOYS = Math.floor(RULES.starAt / RULES.toyStep);

/**
 * @param {number} percent
 * @returns {{ percent:number, toys:number, garland:boolean, decor:boolean, star:boolean }}
 */
export function decorFor(percent) {
  const p = Math.max(0, Number(percent) || 0);
  return Object.freeze({
    percent: p,
    toys: Math.min(MAX_TOYS, Math.floor(p / RULES.toyStep + 1e-9)),
    garland: p >= RULES.garlandAt,
    decor: p >= RULES.decorAt,
    star: p >= RULES.starAt,
  });
}

/**
 * Сколько осталось до следующего события и что это за событие.
 * @param {number} percent
 * @returns {{ at:number, left:number, what:string } | null}
 */
export function nextMilestone(percent) {
  const p = Math.max(0, Number(percent) || 0);
  if (p >= RULES.starAt) return null;
  const at = (Math.floor(p / RULES.toyStep + 1e-9) + 1) * RULES.toyStep;
  const what =
    at === RULES.starAt ? 'звезды'
      : at === RULES.decorAt ? 'праздничных украшений'
        : at === RULES.garlandAt ? 'гирлянды'
          : 'новой игрушки';
  return { at, left: Math.round((at - p) * 100) / 100, what };
}

/**
 * Процент на любой день месяца: последний заполненный день не позже данного.
 * @param {{day:number, percent:number|null}[]} days
 * @param {number} day
 */
export function percentOnDay(days, day) {
  let value = 0;
  for (const d of days) {
    if (d.day > day) break;
    if (d.percent !== null) value = d.percent;
  }
  return value;
}

/**
 * Какой день месяца сейчас. В месяце таблицы это число календаря, даже если таблицу ещё не заполнили
 * за последние дни: нарастающий итог не убывает, поэтому до новых цифр эти дни показывают последний итог.
 * Вне месяца таблицы (или если таблица ушла вперёд календаря) - последний заполненный день.
 * @param {{ lastDay:number, monthDays:number, monthIndex:number, now?:Date }} v
 * @returns {number}
 */
export function currentDay({ lastDay, monthDays, monthIndex, now = new Date() }) {
  const filled = Math.max(1, Math.min(monthDays, lastDay || 1));
  if (now.getMonth() !== monthIndex) return filled;
  return Math.max(filled, Math.min(monthDays, now.getDate()));
}

/** «2 декабря» или «2-3 декабря»: дни после последнего заполненного до сегодняшнего. */
export function pendingDays(lastDay, today, genitive) {
  if (today <= lastDay) return '';
  return lastDay + 1 === today ? `${today} ${genitive}` : `${lastDay + 1}-${today} ${genitive}`;
}

/** Русское склонение: 1 игрушка, 2 игрушки, 5 игрушек. */
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

const NB = '\u00a0';
/**
 * Короткая сумма для подписи: 38 млн ₽, 1,9 млн ₽, 950 тыс. ₽.
 * @param {number} rub
 * @returns {string}
 */
export function formatRub(rub) {
  const n = Math.max(0, rub);
  if (n >= 1e6) {
    const m = Math.round(n / 1e5) / 10;
    return `${String(m).replace('.', ',')}${NB}млн${NB}₽`;
  }
  if (n >= 1e3) return `${Math.round(n / 1e3)}${NB}тыс.${NB}₽`;
  return `${Math.round(n)}${NB}₽`;
}

/** Сколько рублей соответствует проценту цели. */
export const rubAt = (percent, goal) => (goal * percent) / 100;

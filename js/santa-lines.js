/* Что говорит Санта. Чистая функция: повод + состояние ёлки → короткая реплика. */
import { nextMilestone, plural, formatRub, rubAt } from './rules.js?v=6ade27fabf';
import { groupManagers } from './data.js?v=6ade27fabf';
import { MONTH_GENITIVE, GOAL_RUB } from './config.js?v=6ade27fabf';

const pct = (n) => `${String(Math.round(n * 10) / 10).replace('.', ',')} %`;
const firstName = (full) => {
  const parts = String(full).trim().split(/\s+/);
  return parts.length > 1 ? parts[1] : parts[0];
};

/**
 * Реплики для повода. Первая - самая уместная, остальные - на случай, если её уже говорили.
 * @param {'hello'|'idle'|'click'|'toy'|'garland'|'decor'|'star'|'ball'|'day'} reason
 * @param {{ percent:number, balls:{name:string, amount:number}[], day?:number, filledDay?:number, live?:boolean, ballName?:string, goal?:number }} s
 * @returns {string[]}
 */
export function linesFor(reason, s) {
  const p = Math.max(0, Number(s.percent) || 0);
  const next = nextMilestone(p);
  const leaders = groupManagers(s.balls ?? []);
  const top = leaders[0];
  const goal = Number(s.goal) || GOAL_RUB;
  const ahead = next ? `Ещё ${formatRub(rubAt(next.left, goal))} до ${next.what}.` : 'Звезда горит, план взят.';

  switch (reason) {
    case 'star':
      return ['Хо-хо! Звезда на макушке. Цель декабря выполнена!', 'Сто процентов. Зажигаю звезду!'];
    case 'garland':
      return ['Половина цели! Включаю гирлянду.', 'Гирлянда горит. Полпути позади!'];
    case 'decor':
      return ['Три четверти цели. Достаю банты и бусы!', '75 процентов. Ёлка всё наряднее!'];
    case 'ball':
      return s.ballName
        ? [`Новый красный шар для ${firstName(s.ballName)}! Чек от 50 000 ₽.`, `${firstName(s.ballName)}, вешаю ваш шар повыше.`]
        : ['Ещё один именной шар на ёлке!'];
    case 'toy':
      return [`Новая игрушка! ${ahead}`, `Вешаю игрушку. ${ahead}`];
    case 'day':
      return [`Это ${s.day} ${MONTH_GENITIVE}: ${pct(p)} плана, ${formatRub(rubAt(p, goal))}.`, `${s.day} ${MONTH_GENITIVE}. Помню этот день!`];
    case 'hello':
      if (p >= 100) return ['Хо-хо! Звезда уже горит. Отличный декабрь!'];
      if (p === 0) return [`Хо-хо! План декабря - ${formatRub(goal)}. Каждые ${formatRub(rubAt(5, goal))} - новая игрушка.`];
      return [`Хо-хо! Уже ${formatRub(rubAt(p, goal))} из ${formatRub(goal)}. ${ahead}`];
    case 'click':
    case 'idle':
    default: {
      const lines = [ahead, `План декабря - ${formatRub(goal)}. Сделано ${formatRub(rubAt(p, goal))}.`];
      if (top) {
        lines.push(top.count > 1
          ? `${firstName(top.name)} впереди: ${top.count} ${plural(top.count, 'шар', 'шара', 'шаров')} на ёлке.`
          : `${firstName(top.name)}, ваш шар висит на ёлке. Нужны ещё!`);
      } else {
        lines.push('Оплата от 50 000 ₽ - и я повешу красный шар с вашим именем.');
      }
      lines.push('Проведите курсором по веткам: игрушки звенят.');
      lines.push('Я проверяю таблицу каждую минуту.');
      if ((s.filledDay ?? s.day ?? 0) >= 2) lines.push('Нажмите «Проиграть декабрь» - покажу, как всё было.');
      return lines;
    }
  }
}

/**
 * Выбирает реплику, которую Санта ещё не говорил последним.
 * @param {string[]} lines @param {string|null} last @param {number} turn
 */
export function pickLine(lines, last, turn = 0) {
  if (!lines.length) return '';
  const pool = lines.length > 1 ? lines.filter((l) => l !== last) : lines;
  return pool[turn % pool.length];
}

// Проверки чистой логики: разбор таблицы, правила украшения, раскладка мест. Запуск: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, parsePercent, parseAmount, parseDay, readProgress, readPayments, groupManagers, initials } from '../js/data.js';
import { decorFor, nextMilestone, percentOnDay, plural, MAX_TOYS, currentDay, pendingDays } from '../js/rules.js';
import { placeSlots, mulberry32 } from '../js/random.js';
import { formatRub, rubAt } from '../js/rules.js';
import { GOAL_RUB } from '../js/config.js';

test('readProgress takes the plan in rubles from the goal row, otherwise from settings', () => {
  assert.equal(readProgress([['1 декабря', '5%'], ['Цель', '100%']]).goal, GOAL_RUB);
  assert.equal(readProgress([['1 декабря', '5%'], ['Цель', '100%', '42 000 000']]).goal, 42000000);
  assert.equal(readProgress([['План', '40 000 000 ₽'], ['1 декабря', '5%']]).goal, 40000000);
});

test('readProgress counts the days of the month from the sheet', () => {
  const rows = Array.from({ length: 30 }, (_, i) => [`${i + 1} декабря`, i ? '' : '5%']);
  assert.equal(readProgress(rows).monthDays, 30);
});

test('formatRub gives short ruble amounts', () => {
  const nb = (t) => t.replace(/\u00a0/g, ' ');
  assert.equal(nb(formatRub(38000000)), '38 млн ₽');
  assert.equal(nb(formatRub(rubAt(5, 38000000))), '1,9 млн ₽');
  assert.equal(nb(formatRub(rubAt(85, 38000000))), '32,3 млн ₽');
  assert.equal(nb(formatRub(950000)), '950 тыс. ₽');
});

test('parseCsv handles quotes, commas and empty cells', () => {
  const rows = parseCsv('"1 декабря","5%"\n"2 декабря",""\n"Иванов, Иван","60 000"\r\n');
  assert.deepEqual(rows, [['1 декабря', '5%'], ['2 декабря', ''], ['Иванов, Иван', '60 000']]);
});

test('parsePercent reads percent strings, numbers and fractions', () => {
  assert.equal(parsePercent('65%'), 65);
  assert.equal(parsePercent('12,5 %'), 12.5);
  assert.equal(parsePercent('40'), 40);
  assert.equal(parsePercent('0,65'), 65);
  assert.equal(parsePercent(''), null);
  assert.equal(parsePercent('нет'), null);
});

test('parseAmount reads rubles in several spellings', () => {
  assert.equal(parseAmount('60000'), 60000);
  assert.equal(parseAmount('60 000 ₽'), 60000);
  assert.equal(parseAmount('60,000'), 60000);
  assert.equal(parseAmount('50000.0'), 50000);
  assert.equal(parseAmount('55 000 руб.'), 55000);
  assert.equal(parseAmount(''), null);
});

test('parseDay takes the day number and skips the goal row', () => {
  assert.equal(parseDay('1 декабря'), 1);
  assert.equal(parseDay('31 декабря'), 31);
  assert.equal(parseDay('Цель'), null);
});

test('readProgress uses the last filled day as the current percent', () => {
  const p = readProgress([['1 декабря', '5%'], ['2 декабря', '12%'], ['3 декабря', ''], ['Цель', '100%']]);
  assert.equal(p.percent, 12);
  assert.equal(p.lastDay, 2);
  assert.equal(p.days.length, 3);
});

test('readProgress with an empty sheet is zero', () => {
  assert.deepEqual(readProgress([]), { days: [], percent: 0, lastDay: 0, goal: GOAL_RUB, monthDays: 31 });
});

test('readPayments gives one ball per payment from 50 000 ₽, skipping the header', () => {
  const balls = readPayments([['ФИО МПП', 'сумма чека'], ['Иванов Иван', '60000'], ['Иванов Иван', '50000'], ['Сидорова Анна', '49999'], ['', '90000']]);
  assert.equal(balls.length, 2);
  assert.ok(balls.every((b) => b.name === 'Иванов Иван'));
  assert.notEqual(balls[0].id, balls[1].id);
});

test('groupManagers sorts by number of balls, then by total', () => {
  const m = groupManagers([
    { name: 'Б', amount: 90000 }, { name: 'А', amount: 50000 }, { name: 'А', amount: 50000 }, { name: 'В', amount: 120000 },
  ]);
  assert.deepEqual(m.map((x) => x.name), ['А', 'В', 'Б']);
  assert.equal(m[0].count, 2);
  assert.equal(m[0].total, 100000);
});

test('initials takes the first letters of two words', () => {
  assert.equal(initials('Петров Александр'), 'ПА');
  assert.equal(initials('мария'), 'М');
});

test('decorFor follows the rules of the game', () => {
  assert.deepEqual({ ...decorFor(0) }, { percent: 0, toys: 0, garland: false, decor: false, star: false });
  assert.equal(decorFor(4.9).toys, 0);
  assert.equal(decorFor(5).toys, 1);
  assert.equal(decorFor(65).toys, 13);
  assert.equal(decorFor(49.99).garland, false);
  assert.equal(decorFor(50).garland, true);
  assert.equal(decorFor(75).decor, true);
  assert.equal(decorFor(100).star, true);
  assert.equal(decorFor(140).toys, MAX_TOYS);
});

test('nextMilestone names the next event', () => {
  assert.deepEqual(nextMilestone(65), { at: 70, left: 5, what: 'новой игрушки' });
  assert.equal(nextMilestone(47).what, 'гирлянды');
  assert.equal(nextMilestone(72.5).left, 2.5);
  assert.equal(nextMilestone(96).what, 'звезды');
  assert.equal(nextMilestone(100), null);
});

test('percentOnDay carries the last known value forward', () => {
  const days = [{ day: 1, percent: 5 }, { day: 2, percent: null }, { day: 3, percent: 15 }];
  assert.equal(percentOnDay(days, 2), 5);
  assert.equal(percentOnDay(days, 3), 15);
  assert.equal(percentOnDay(days, 0), 0);
});

test('plural picks the Russian form', () => {
  const p = (n) => plural(n, 'шар', 'шара', 'шаров');
  assert.deepEqual([1, 2, 5, 11, 21, 22, 112].map(p), ['шар', 'шара', 'шаров', 'шаров', 'шар', 'шара', 'шаров']);
});

test('placeSlots is stable and always gives as many places as asked', () => {
  const opts = { inside: (x, y) => x * x + y * y < 100 * 100, bounds: { x: -100, y: -100, w: 200, h: 200 }, minGap: 30, seed: 3 };
  const a = placeSlots(5, opts);
  const b = placeSlots(60, opts);
  assert.deepEqual(a, b.slice(0, 5));
  assert.equal(b.length, 60);
  assert.ok(b.every((s) => opts.inside(s.x, s.y)));
});

test('mulberry32 is deterministic', () => {
  const r1 = mulberry32(42);
  const r2 = mulberry32(42);
  assert.equal(r1(), r2());
});

import { linesFor, pickLine } from '../js/santa-lines.js';

test('Santa greets with the current percent and the next milestone', () => {
  const [line] = linesFor('hello', { percent: 65, balls: [] });
  assert.match(line.replace(/\u00a0/g, ' '), /24,7 млн ₽ из 38 млн ₽/);
  assert.match(line, /новой игрушки/);
});

test('Santa names the manager of a new ball by first name', () => {
  const [line] = linesFor('ball', { percent: 10, balls: [], ballName: 'Петров Александр' });
  assert.match(line, /Александр/);
});

test('Santa mentions the leader in idle chatter and celebrates the star', () => {
  const lines = linesFor('idle', { percent: 40, balls: [{ name: 'Иванов Иван', amount: 60000 }, { name: 'Иванов Иван', amount: 70000 }] });
  assert.ok(lines.some((l) => l.includes('Иван впереди: 2 шара')));
  assert.match(linesFor('star', { percent: 100, balls: [] })[0], /Звезда/);
  assert.match(linesFor('hello', { percent: 0, balls: [] })[0].replace(/\u00a0/g, ' '), /План декабря - 38 млн ₽/);
});

test('pickLine avoids repeating the last line', () => {
  assert.equal(pickLine(['а', 'б'], 'а', 0), 'б');
  assert.equal(pickLine(['а'], 'а', 3), 'а');
  assert.equal(pickLine([], null, 0), '');
});

test('currentDay follows the calendar inside the sheet month and never goes behind the sheet', () => {
  const dec3 = new Date(2026, 11, 3, 16, 49);
  assert.equal(currentDay({ lastDay: 1, monthDays: 31, monthIndex: 11, now: dec3 }), 3);
  assert.equal(currentDay({ lastDay: 5, monthDays: 31, monthIndex: 11, now: dec3 }), 5);
  assert.equal(currentDay({ lastDay: 0, monthDays: 31, monthIndex: 11, now: dec3 }), 3);
  assert.equal(currentDay({ lastDay: 20, monthDays: 30, monthIndex: 11, now: new Date(2026, 11, 31) }), 30);
  assert.equal(currentDay({ lastDay: 4, monthDays: 31, monthIndex: 11, now: new Date(2027, 0, 2) }), 4);
});

test('pendingDays names the days the sheet has not caught up with yet', () => {
  assert.equal(pendingDays(1, 3, 'декабря'), '2-3 декабря');
  assert.equal(pendingDays(2, 3, 'декабря'), '3 декабря');
  assert.equal(pendingDays(3, 3, 'декабря'), '');
});

/* Чтение Google-таблицы. Разбор - чистые функции (их проверяют тесты), загрузка - тонкая обёртка над fetch. */
import { SHEET_ID, SHEETS, RULES, CACHE_KEY, GOAL_RUB, DAYS_IN_MONTH } from './config.js?v=8d1a98fcdb';

/**
 * Разбирает CSV по RFC 4180: кавычки, запятые и переносы внутри кавычек.
 * @param {string} text
 * @returns {string[][]}
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

/**
 * «5%», «5», «5,5 %», «0,05» → проценты числом; пустое и мусор → null.
 * @param {unknown} raw
 * @returns {number|null}
 */
export function parsePercent(raw) {
  const s = String(raw ?? '').replace(/ /g, ' ').trim();
  if (!s) return null;
  const hasSign = s.includes('%');
  const n = Number(s.replace('%', '').replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  const value = !hasSign && n > 0 && n < 1 ? n * 100 : n;
  return Math.max(0, Math.round(value * 100) / 100);
}

/**
 * «60 000 ₽», «60000.0», «60,000» → 60000; пустое → null.
 * @param {unknown} raw
 * @returns {number|null}
 */
export function parseAmount(raw) {
  const s = String(raw ?? '').replace(/[\s ₽]|руб\.?/gi, '');
  if (!s) return null;
  const normalized = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

/**
 * «1 декабря» → 1. Строки без числа в начале (например «Цель») → null.
 * @param {unknown} raw
 * @returns {number|null}
 */
export function parseDay(raw) {
  const m = /^\s*(\d{1,2})(?!\d)/.exec(String(raw ?? ''));
  return m ? Number(m[1]) : null;
}

/**
 * Лист «% выполнения» → дни и текущий процент.
 * Процент - нарастающий итог: текущим считается последний заполненный день.
 * @param {string[][]} rows
 * План в рублях берётся из строки «Цель»/«План», если там есть сумма, иначе - GOAL_RUB из настроек.
 * @returns {{ days: {day:number, percent:number|null}[], percent: number, lastDay: number, goal: number, monthDays: number }}
 */
export function readProgress(rows) {
  const days = rows
    .map(([label, value]) => ({ day: parseDay(label), percent: parsePercent(value) }))
    .filter((d) => d.day !== null)
    .sort((a, b) => a.day - b.day);
  const filled = days.filter((d) => d.percent !== null);
  const last = filled[filled.length - 1];
  const goal = rows
    .filter(([label]) => /цель|план/i.test(String(label ?? '')))
    .flatMap((row) => row.slice(1).map((cell) => (String(cell).includes('%') ? null : parseAmount(cell))))
    .find((n) => n !== null && n >= 100000) ?? GOAL_RUB;
  const monthDays = days.length ? Math.max(...days.map((d) => d.day)) : DAYS_IN_MONTH;
  return { days, percent: last ? last.percent : 0, lastDay: last ? last.day : 0, goal, monthDays };
}

/**
 * Лист «крупные оплаты» → именные шары: по одному на каждую оплату от порога.
 * @param {string[][]} rows
 * @returns {{ id: string, name: string, amount: number }[]}
 */
export function readPayments(rows) {
  return rows.flatMap(([name, amount], index) => {
    const who = String(name ?? '').replace(/\s+/g, ' ').trim();
    const sum = parseAmount(amount);
    if (!who || sum === null || sum < RULES.ballMinAmount) return [];
    return [{ id: `${index}:${who}:${sum}`, name: who, amount: sum }];
  });
}

/**
 * Менеджеры по числу шаров, затем по сумме.
 * @param {{ name: string, amount: number }[]} balls
 * @returns {{ name: string, count: number, total: number }[]}
 */
export function groupManagers(balls) {
  const map = new Map();
  for (const b of balls) {
    const m = map.get(b.name) ?? { name: b.name, count: 0, total: 0 };
    map.set(b.name, { ...m, count: m.count + 1, total: m.total + b.amount });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || b.total - a.total || a.name.localeCompare(b.name, 'ru'));
}

/** «Петров Александр» → «ПА». */
export function initials(name) {
  return String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

const sheetUrl = (gid) =>
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=0&gid=${gid}&t=${Date.now()}`;

async function fetchSheet(gid, signal) {
  const res = await fetch(sheetUrl(gid), { signal, cache: 'no-store', credentials: 'omit' });
  if (!res.ok) throw new Error(`Таблица ответила кодом ${res.status}`);
  const text = await res.text();
  if (/^\s*</.test(text)) throw new Error('Таблица закрыта: откройте доступ по ссылке');
  return parseCsv(text);
}

/** Загружает оба листа. Бросает понятную ошибку; успешный снимок кладёт в localStorage. */
export async function loadSnapshot({ timeoutMs = 12000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const [progressRows, paymentRows] = await Promise.all([
      fetchSheet(SHEETS.progress, ctrl.signal),
      fetchSheet(SHEETS.payments, ctrl.signal),
    ]);
    const snapshot = { ...readProgress(progressRows), balls: readPayments(paymentRows), at: Date.now() };
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot)); } catch { /* приватный режим: без кэша */ }
    return snapshot;
  } catch (err) {
    if (err?.name === 'AbortError') throw new Error('Таблица не ответила за 12 секунд');
    if (err instanceof TypeError) throw new Error('Нет связи с таблицей');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function readCachedSnapshot() {
  try {
    const s = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    return s && Array.isArray(s.days) && Array.isArray(s.balls) ? s : null;
  } catch {
    return null;
  }
}

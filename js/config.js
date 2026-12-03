/* Настройки игры «Наряди ёлку». Всё, что может поменяться от месяца к месяцу, лежит здесь. */

export const SHEET_ID = '1e40qFynhpaxk2b7WQKMsjmtVNlY_Bot5L_bGfANKBNk';

/** Листы таблицы: gid из адреса листа. */
export const SHEETS = Object.freeze({
  progress: '0', // «% выполнения»: дата, процент на эту дату (нарастающим итогом)
  payments: '2032653227', // «крупные оплаты»: ФИО менеджера, сумма чека
});

export const MONTH_LABEL = 'декабрь';
export const MONTH_GENITIVE = 'декабря';
export const MONTH_INDEX = 11; // месяц таблицы по календарю: 0 - январь, 11 - декабрь
export const DAYS_IN_MONTH = 31; // если в таблице другое число дней, берём из таблицы

/**
 * План месяца в рублях: 100 % цели. В таблице его нет, поэтому он задан здесь.
 * Если вписать сумму в строку «Цель» листа «% выполнения» (например, «38 000 000»), возьмётся она.
 */
export const GOAL_RUB = 38_000_000;

/** Правила украшения. */
export const RULES = Object.freeze({
  toyStep: 5, // каждые 5 % - новая игрушка
  garlandAt: 50,
  decorAt: 75,
  starAt: 100,
  ballMinAmount: 50000, // оплата с чеком от 50 000 ₽ - именной шар
});

export const REFRESH_MS = 60_000;
export const CACHE_KEY = 'trim-the-tree:v1';

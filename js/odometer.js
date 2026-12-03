/*
  Цифры, которые прокручиваются, как у счётчика (паттерн из CELO: src/ui/odometer.ts и Animorio «Sign petition button»):
  каждая цифра — колонка 0–9 в окне высотой 1em; при новом значении колонки едут к своей цифре слева направо
  с небольшой задержкой. Если длина числа изменилась, колонки собираются заново. Для экранного диктора
  число лежит рядом обычным текстом. Движение — только transform (CSS transition в .odo-col).
*/

const DIGITS = '0123456789';

function build(el, text) {
  el.textContent = '';
  const said = document.createElement('span');
  said.className = 'sr';
  said.textContent = text;
  const shown = document.createElement('span');
  shown.className = 'odo';
  shown.setAttribute('aria-hidden', 'true');
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') {
      const cell = document.createElement('span');
      cell.className = 'odo-cell';
      const col = document.createElement('span');
      col.className = 'odo-col';
      for (const d of DIGITS) {
        const digit = document.createElement('span');
        digit.textContent = d;
        col.append(digit);
      }
      cell.append(col);
      shown.append(cell);
    } else {
      const sign = document.createElement('span');
      sign.className = 'odo-sign';
      sign.textContent = ch;
      shown.append(sign);
    }
  }
  el.append(said, shown);
}

/**
 * Пишет число в элемент с прокруткой колонок.
 * @param {HTMLElement} el
 * @param {string} text
 * @param {{ instant?: boolean }} opts
 */
export function rollTo(el, text, { instant = false } = {}) {
  const prev = el.dataset.odo ?? '';
  el.dataset.odo = text;
  const sameShape = prev.length === text.length && [...prev].every((c, i) => /\d/.test(c) === /\d/.test(text[i]));
  if (!sameShape) {
    build(el, text);
    if (!instant) {
      // новые колонки въезжают от нуля
      el.querySelectorAll('.odo-col').forEach((col) => { col.style.transition = 'none'; col.style.transform = 'translateY(0)'; });
      void el.offsetHeight;
    }
  } else {
    el.querySelector('.sr').textContent = text;
  }
  const digits = [...text].filter((c) => /\d/.test(c)).map(Number);
  el.querySelectorAll('.odo-col').forEach((col, i) => {
    col.style.transition = instant ? 'none' : '';
    col.style.transitionDelay = instant ? '0ms' : `${i * 55}ms`;
    col.style.transform = `translateY(${-digits[i]}em)`;
  });
}

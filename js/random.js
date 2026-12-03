/* Детерминированная случайность: одна и та же ёлка у всех и при каждом обновлении. */

/** @param {number} seed @returns {() => number} */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Места для украшений: точки внутри силуэта не ближе minGap друг к другу (выборка Пуассона).
 * Порядок стабилен: n-е место всегда одно и то же, сколько бы мест ни просили.
 * Когда свободного места нет, расстояние понемногу уменьшается — шаров может быть сколько угодно.
 * @param {number} count
 * @param {{ inside:(x:number,y:number)=>boolean, bounds:{x:number,y:number,w:number,h:number},
 *           minGap:number, seed?:number, tries?:number, avoid?:{x:number,y:number}[] }} opts
 * @returns {{x:number, y:number, r:number}[]}
 */
export function placeSlots(count, { inside, bounds, minGap, seed = 7, tries = 600, avoid = [] }) {
  const rand = mulberry32(seed);
  const slots = [];
  let gap = minGap;
  const near = (x, y, list, g) => list.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 < g * g);
  while (slots.length < count && gap >= 4) {
    let placed = false;
    for (let t = 0; t < tries && !placed; t += 1) {
      const x = bounds.x + rand() * bounds.w;
      const y = bounds.y + rand() * bounds.h;
      if (!inside(x, y) || near(x, y, slots, gap) || near(x, y, avoid, gap * 0.8)) continue;
      slots.push({ x, y, r: rand() });
      placed = true;
    }
    if (!placed) gap *= 0.88;
  }
  return slots;
}

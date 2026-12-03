/* Сборка страницы: данные из таблицы → состояние ёлки → анимации, звук и панель. */
import { REFRESH_MS, MONTH_GENITIVE } from './config.js?v=8d1a98fcdb';
import { loadSnapshot, readCachedSnapshot, groupManagers } from './data.js?v=8d1a98fcdb';
import { decorFor, percentOnDay, plural } from './rules.js?v=8d1a98fcdb';
import { buildTree } from './tree.js?v=8d1a98fcdb';
import { createOrnaments } from './ornaments.js?v=8d1a98fcdb';
import { createSound } from './sound.js?v=8d1a98fcdb';
import { createPanel } from './panel.js?v=8d1a98fcdb';
import { createTimeline } from './timeline.js?v=8d1a98fcdb';
import { createDrawer } from './drawer.js?v=8d1a98fcdb';
import { createGoButtons } from './go-button.js?v=8d1a98fcdb';
import { buildScene } from './scene.js?v=8d1a98fcdb';
import { createSanta } from './santa.js?v=8d1a98fcdb';
import { createSnow } from './snow.js?v=8d1a98fcdb';
import { linesFor, pickLine } from './santa-lines.js?v=8d1a98fcdb';

const $ = (s) => document.querySelector(s);
const gsap = window.gsap ?? null;
if (gsap) gsap.defaults({ overwrite: 'auto' });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const stage = $('[data-stage]');
const svg = $('[data-tree]');
const tooltip = $('[data-tip]');
const toast = $('[data-toast]');
const statusEl = $('[data-status]');
const soundBtn = $('[data-sound]');
const refreshBtn = $('[data-refresh]');

const sound = createSound();
const scene = buildScene($('[data-scene]'), { gsap, reduced });
createSnow($('[data-snow]'), stage, { reduced });
const tree = buildTree(svg, gsap, reduced);
// широкая сцена: ёлка левее, справа остаётся дом Санты и место для его реплик;
// в раскладке на весь экран место под ёлку задаёт вёрстка, и рамка у неё плотнее
const WIDE_STAGE = 480;
const SCENE_LAYOUT = matchMedia('(min-width: 1024px) and (min-height: 620px)');
let frameMode = '';
function fitTree() {
  const wide = stage.clientWidth >= WIDE_STAGE;
  stage.classList.toggle('is-wide', wide);
  const mode = SCENE_LAYOUT.matches ? 'scene' : wide ? 'wide' : 'narrow';
  if (mode === frameMode) return;
  frameMode = mode;
  tree.setFrame(mode);
}
new ResizeObserver(fitTree).observe(stage);
SCENE_LAYOUT.addEventListener('change', fitTree);
const ornaments = createOrnaments(tree, { gsap, reduced, sound, tooltip, svg });
const panel = createPanel(document, {
  gsap, reduced,
  onFocusName: (name) => ornaments.focus(name),
  onPreview: (which) => tree.preview(which),
});
const timeline = createTimeline(document, {
  gsap, reduced, sound,
  onDay: (day, { playing }) => show(percentOnDay(snapshot?.days ?? [], day), { day, live: false, playing }),
  onLive: () => show(snapshot?.percent ?? 0, { live: true }),
});

/** @type {null | { days:{day:number,percent:number|null}[], percent:number, lastDay:number, balls:{id:string,name:string,amount:number}[], at:number }} */
let snapshot = null;
let shownToys = 0;
let ready = false;
const view = { percent: 0, day: 1, live: true };

const drawer = createDrawer(document, { sound, reduced });
createGoButtons([...document.querySelectorAll('[data-go]')], { gsap, reduced });

// на широком экране карточки лежат поверх сцены: облачко Санты не должно их закрывать
const cards = ['.hud', '.dock', '[data-drawer]'].map((s) => $(s)).filter(Boolean);
const floatingCard = (node) => getComputedStyle(node).position === 'absolute' && (!node.hasAttribute('data-drawer') || drawer.open);
const hits = (r, b) => r.left < b.right && r.left + r.width > b.left && r.top < b.bottom && r.top + r.height > b.top;
const coversCard = (rect) => cards.some((node) => floatingCard(node) && hits(rect, node.getBoundingClientRect()));

const santa = createSanta(scene.santaSlot, {
  gsap, reduced, sound, stage, linesFor, pickLine,
  avoid: (rect) => tree.overlaps(rect) || coversCard(rect),
  bubble: $('[data-santa-bubble]'),
  getContext: () => ({ ...view, filledDay: snapshot?.lastDay ?? 0, balls: snapshot?.balls ?? [], goal: snapshot?.goal }),
});

/* ------------------------------------------------------------------ состояние ёлки */

/**
 * Приводит ёлку и панель к проценту. Новые игрушки подвешиваются по одной; вехи (гирлянда, банты, звезда)
 * срабатывают в тот момент, когда появляется игрушка их процента.
 */
function show(percent, { day = timeline.today, live = true, playing = false, instant = false } = {}) {
  const d = decorFor(percent);
  const animate = !instant && !reduced;
  const gap = playing ? 0.05 : 0.15;
  const from = shownToys;
  ornaments.setToys(d.toys, { animate, gap, quiet: playing && d.toys - from > 3 });
  const at = (toyIndex) => (animate ? Math.max(0, toyIndex - from) * gap + 0.25 : 0);

  const milestone = (on, setter, toyIndex, name) => {
    const was = tree.state[name];
    if (on === was) return;
    if (!on || !animate) { setter(on, animate); return; }
    const delay = at(toyIndex);
    if (gsap) gsap.delayedCall(delay, () => { setter(true, true); sound.play(name, { volume: 0.55 }); santa.say(name); });
    else setter(true, false);
  };
  milestone(d.garland, tree.setGarland, 10, 'garland');
  milestone(d.decor, tree.setDecor, 15, 'decor');
  milestone(d.star, tree.setStar, 20, 'star');
  shownToys = d.toys;
  Object.assign(view, { percent, day, live });

  const balls = snapshot?.balls ?? [];
  panel.render({ percent, decor: d, balls: balls.length, managers: groupManagers(balls), day, live, instant, goal: snapshot?.goal });
  describe(d, balls.length);
  svg.classList.toggle('is-complete', d.star);
}

function describe(d, balls) {
  const parts = [`${d.toys} ${plural(d.toys, 'игрушка', 'игрушки', 'игрушек')}`, `${balls} ${plural(balls, 'именной шар', 'именных шара', 'именных шаров')}`];
  if (d.garland) parts.push('гирлянда');
  if (d.decor) parts.push('банты и бусы');
  if (d.star) parts.push('звезда на макушке');
  $('[data-tree-desc]').textContent = `Ёлка: ${parts.join(', ')}.`;
}

/* ------------------------------------------------------------------ данные */

const time = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

function setStatus(text, tone = 'ok') {
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;
}

function flash(text) {
  toast.textContent = text;
  if (!gsap || reduced) { toast.dataset.open = 'true'; setTimeout(() => { toast.dataset.open = 'false'; }, 3200); return; }
  gsap.killTweensOf(toast);
  gsap.timeline()
    .set(toast, { attr: { 'data-open': 'true' } })
    .fromTo(toast, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(2)' })
    .to(toast, { y: -8, opacity: 0, duration: 0.35, ease: 'power2.in', delay: 3 })
    .set(toast, { attr: { 'data-open': 'false' } });
}

/* Демо-режим для показа и проверки: ?demo=85 рисует месяц, дошедший до 85 %, с примерами шаров. Таблица не меняется. */
const DEMO = (() => {
  const raw = new URLSearchParams(location.search).get('demo');
  const n = Number(raw);
  return raw !== null && Number.isFinite(n) ? Math.max(0, Math.min(120, n)) : null;
})();
function demoSnapshot(base) {
  const lastDay = 22;
  const monthDays = base.monthDays ?? 31;
  const days = Array.from({ length: monthDays }, (_, i) => ({
    day: i + 1,
    percent: i < lastDay ? Math.round(DEMO * Math.pow((i + 1) / lastDay, 1.15)) : null,
  }));
  const names = ['Петров Александр', 'Соколова Мария', 'Ким Денис', 'Соколова Мария', 'Орлова Вера', 'Петров Александр', 'Соколова Мария'];
  const balls = names.map((name, i) => ({ id: `demo-${i}`, name, amount: 50000 + ((i * 37) % 9) * 15000 }));
  return { ...base, days, monthDays, percent: DEMO, lastDay, balls };
}

/** Применяет новый снимок таблицы. На первом показе ёлка наряжается целиком, дальше - только изменения. */
function applySnapshot(incoming, { first = false, startDelay = 0 } = {}) {
  const next = DEMO === null ? incoming : demoSnapshot(incoming);
  const prev = snapshot;
  snapshot = next;
  timeline.setData(next.days, next.lastDay, next.monthDays, next.goal);
  if (!timeline.live) return;

  const run = () => {
    show(next.percent, { live: true });
    const toysTime = Math.max(0, decorFor(next.percent).toys - (first ? 0 : decorFor(prev?.percent ?? 0).toys)) * 0.15;
    const fresh = ornaments.setBalls(next.balls, { animate: !reduced, startDelay: toysTime + 0.3 });
    if (first) {
      // ёлка наряжена: Санта открывает окно и здоровается
      const ballsTime = next.balls.length * 0.24;
      if (gsap) gsap.delayedCall(toysTime + ballsTime + 1.4, () => { if (timeline.live) santa.say('hello'); });
      return;
    }
    if (fresh.length) {
      const names = [...new Set(fresh.map((b) => b.name))];
      flash(fresh.length === 1 ? `Новый именной шар: ${names[0]}` : `Новых именных шаров: ${fresh.length}`);
      santa.say('ball', { ballName: fresh[fresh.length - 1].name });
    } else if (prev && next.percent > prev.percent) {
      flash(`Цель выполнена на ${Math.round(next.percent)} %`);
      if (decorFor(next.percent).toys > decorFor(prev.percent).toys) santa.say('toy');
    }
  };
  // если таблица ответила раньше, чем ёлка дорисовалась, наряжаем после вступления
  const wait = first ? Math.max(startDelay, introLeft()) : startDelay;
  if (wait && gsap) gsap.delayedCall(wait, run); else run();
}

let loading = false;
async function refresh({ first = false, startDelay = 0 } = {}) {
  if (loading) return;
  loading = true;
  refreshBtn.classList.add('is-loading');
  refreshBtn.disabled = true;
  try {
    const next = await loadSnapshot();
    if (DEMO !== null) {
      if (first) applySnapshot(next, { first: true, startDelay });
      ready = true;
      setStatus(`Демо-режим: ${DEMO}\u00a0%, шары для примера`, 'warn');
      return;
    }
    const changed = !snapshot || JSON.stringify([snapshot.days, snapshot.balls]) !== JSON.stringify([next.days, next.balls]);
    if (changed || first) applySnapshot(next, { first: first || !ready, startDelay });
    else snapshot = { ...snapshot, at: next.at };
    ready = true;
    // таблицу заполняют не каждый день: честно говорим, по какое число в ней цифры
    const behind = snapshot.lastDay > 0 && timeline.today > snapshot.lastDay;
    setStatus(behind
      ? `Обновлено в ${time(next.at)}. В таблице цифры по ${snapshot.lastDay} ${MONTH_GENITIVE}`
      : `Обновлено в ${time(next.at)}`);
  } catch (err) {
    const cached = snapshot ?? readCachedSnapshot();
    const msg = err instanceof Error ? err.message : 'Таблица недоступна';
    if (cached) {
      if (!snapshot) applySnapshot(cached, { first: true, startDelay });
      ready = true;
      setStatus(`${msg}. Показаны данные от ${time(cached.at)}`, 'warn');
    } else {
      setStatus(`${msg}. Нажмите «Обновить», чтобы попробовать ещё раз`, 'error');
      if (first) show(0, { instant: true });
    }
  } finally {
    loading = false;
    refreshBtn.classList.remove('is-loading');
    refreshBtn.disabled = false;
  }
}

/* ------------------------------------------------------------------ управление */

function paintSound() {
  soundBtn.setAttribute('aria-pressed', String(sound.enabled));
  soundBtn.setAttribute('aria-label', sound.enabled ? 'Выключить звук' : 'Включить звук');
  soundBtn.dataset.on = String(sound.enabled);
}
soundBtn.addEventListener('click', () => {
  sound.setEnabled(!sound.enabled);
  paintSound();
  sound.play('toggle', { volume: 0.4 });
});
if (!sound.available) soundBtn.hidden = true;
paintSound();

refreshBtn.addEventListener('click', () => { sound.play('tap', { volume: 0.35 }); refresh(); });

// курсор задевает игрушки, а Санта следит за ним глазами
let last = null;
stage.addEventListener('pointermove', (e) => {
  santa.look(e.clientX, e.clientY);
  const m = svg.getScreenCTM();
  if (!m) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  if (last) ornaments.brush(p.x, p.y, p.x - last.x);
  last = p;
});
stage.addEventListener('pointerleave', () => { last = null; });

setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ready) refresh(); });

/* ------------------------------------------------------------------ первый показ */

// ёлка рисуется, пока грузится таблица; наряжаем её, когда закончится вступление
const introTl = tree.intro();
if (introTl) introTl.eventCallback('onComplete', scene.start); else scene.start();
const introLeft = () => (introTl ? Math.max(0, introTl.duration() - introTl.time()) : 0);
const cached = readCachedSnapshot();
panel.render({ percent: 0, decor: decorFor(0), balls: 0, managers: cached ? groupManagers(cached.balls) : [], day: 1, live: true, instant: true, goal: cached?.goal });

if (gsap && !reduced) {
  gsap.from('.masthead > *, .hud, .dock', {
    y: 16, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, delay: 0.15, clearProps: 'transform,opacity',
  });
}

refresh({ first: true });

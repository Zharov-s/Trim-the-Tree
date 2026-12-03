/*
  Шторка «Именные шары и правила». На широком экране она лежит поверх сцены справа и выезжает
  по кнопкам на карточке итога; Esc и крестик её закрывают, фокус возвращается на кнопку.
  На узком экране те же разделы стоят в ленте страницы, и кнопки просто прокручивают к ним.
*/

/**
 * @param {Document} doc
 * @param {{ sound:any, reduced:boolean, onToggle?:(open:boolean)=>void }} env
 */
export function createDrawer(doc, { sound, reduced, onToggle = () => {} }) {
  const drawer = doc.querySelector('[data-drawer]');
  const openers = [...doc.querySelectorAll('[data-drawer-open]')];
  const closeBtn = doc.querySelector('[data-drawer-close]');
  if (!drawer) return { get open() { return false; }, floating: () => false, close() {} };

  let opener = null;

  /** Шторка лежит поверх сцены только в широкой раскладке; иначе это часть ленты. */
  const floating = () => getComputedStyle(drawer).position === 'absolute';
  const isOpen = () => drawer.dataset.open === 'true';

  function sectionFor(which) {
    return doc.getElementById(which === 'rules' ? 'rules-title' : 'people-title');
  }

  function paint(open) {
    drawer.dataset.open = String(open);
    openers.forEach((b) => b.setAttribute('aria-expanded', String(open && b === opener)));
  }

  function show(which, button) {
    const heading = sectionFor(which);
    if (!floating()) {
      heading?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      heading?.focus({ preventScroll: true });
      return;
    }
    if (isOpen() && opener === button) { close(); return; }
    opener = button;
    paint(true);
    sound.play('tap', { volume: 0.35 });
    // если шторка уже открыта, она просто переезжает к нужному разделу
    const target = which === 'people' ? 0 : Math.max(0, (heading?.offsetTop ?? 0) - 16);
    drawer.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
    heading?.focus({ preventScroll: true });
    onToggle(true);
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen()) return;
    const back = opener;
    opener = null;
    paint(false);
    onToggle(false);
    if (restoreFocus) back?.focus();
  }

  openers.forEach((b) => b.addEventListener('click', () => show(b.dataset.drawerOpen, b)));
  closeBtn?.addEventListener('click', () => { sound.play('tap', { volume: 0.3 }); close(); });
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close(); });
  // при переходе в узкую раскладку шторка становится частью ленты
  matchMedia('(min-width: 1024px) and (min-height: 620px)').addEventListener('change', () => close({ restoreFocus: false }));

  return { get open() { return isOpen(); }, floating, close };
}

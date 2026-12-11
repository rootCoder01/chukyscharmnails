/**
 * carousels.js — Carruseles de Servicios y Políticas del Negocio.
 */
import { $ } from '../utils/dom.js';

const CAN_HOVER = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

/**
 * Deslizamiento táctil: si el dedo va de lado se mueve el carrusel;
 * si va hacia arriba o abajo se deja el scroll normal de la página.
 */
function initSwipeGesture(track) {
  if (!track) return;
  let startX = 0, startY = 0, startScrollLeft = 0, dragging = false, axis = null;
  const THRESHOLD = 8;
  track.addEventListener('touchstart', e => {
    const t = e.touches[0];
    startX = t.clientX; startY = t.clientY; startScrollLeft = track.scrollLeft;
    dragging = true; axis = null; track.style.scrollBehavior = 'auto';
  }, { passive: true });
  track.addEventListener('touchmove', e => {
    if (!dragging) return;
    const t = e.touches[0];
    const dx = t.clientX - startX, dy = t.clientY - startY;
    if (!axis && (Math.abs(dx) > THRESHOLD || Math.abs(dy) > THRESHOLD)) axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
    if (axis === 'h') { track.scrollLeft = startScrollLeft - dx; e.stopPropagation(); }
  }, { passive: true });
  const stop = () => { dragging = false; axis = null; track.style.scrollBehavior = 'smooth'; };
  track.addEventListener('touchend', stop, { passive: true });
  track.addEventListener('touchcancel', stop, { passive: true });
}

function scrollTrack(trackId, cardSel, fallbackW, dir) {
  const track = $(trackId);
  if (!track) return;
  const card = track.querySelector(cardSel);
  const gap = parseFloat(getComputedStyle(track).gap) || 16;
  track.scrollBy({ left: dir * ((card ? card.offsetWidth : fallbackW) + gap), behavior: 'smooth' });
}

export const scrollServices = dir => scrollTrack('srvTrack', '.card', 280, dir);
export const scrollPolicies = dir => scrollTrack('polTrack', '.pc-card', 300, dir);

export function goToPolicy(idx) {
  const cards = $('polTrack')?.querySelectorAll('.pc-card');
  if (cards && cards[idx]) cards[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

/** Puntos de Políticas sincronizados con el scroll */
function initPolDots() {
  const track = $('polTrack');
  const dots = document.querySelectorAll('#polDots .lp-dot');
  if (!track || !dots.length) return;
  let raf = false;
  function syncDots() {
    const cards = [...track.querySelectorAll('.pc-card')];
    const center = track.scrollLeft + track.offsetWidth / 2;
    let closest = 0, minDist = Infinity;
    cards.forEach((card, i) => {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (d < minDist) { minDist = d; closest = i; }
    });
    dots.forEach((dot, i) => dot.classList.toggle('active', i === closest));
    raf = false;
  }
  track.addEventListener('scroll', () => { if (!raf) { raf = true; requestAnimationFrame(syncDots); } }, { passive: true });
  syncDots();
}

/**
 * La card del centro (o la que está bajo el cursor) se activa sola,
 * solo mientras la sección está a la vista.
 */
function initAutoActive(trackId, cardSel) {
  const track = $(trackId);
  if (!track) return;
  const cards = [...track.querySelectorAll(cardSel)];
  if (!cards.length) return;
  let visible = false, current = null, raf = false, hoverLock = false;

  const setActive = card => {
    if (card === current) return;
    if (current) current.classList.remove('is-active');
    current = card;
    if (current) current.classList.add('is-active');
  };
  const centered = () => {
    const rect = track.getBoundingClientRect();
    const mid = rect.left + rect.width / 2;
    let best = null, min = Infinity;
    cards.forEach(c => {
      const r = c.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < min) { min = d; best = c; }
    });
    return best;
  };
  const sync = () => { raf = false; if (!visible || hoverLock) return; setActive(centered()); };
  const schedule = () => { if (!raf) { raf = true; requestAnimationFrame(sync); } };

  track.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  if (CAN_HOVER) {
    cards.forEach(c => c.addEventListener('mouseenter', () => { hoverLock = true; setActive(c); }));
    track.addEventListener('mouseleave', () => { hoverLock = false; sync(); });
  }
  cards.forEach(c => {
    let tx = 0, ty = 0;
    c.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    c.addEventListener('touchend', e => {
      const dx = Math.abs(e.changedTouches[0].clientX - tx), dy = Math.abs(e.changedTouches[0].clientY - ty);
      if (dx < 10 && dy < 10) { setActive(c); c.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }
    }, { passive: true });
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) sync(); else { hoverLock = false; setActive(null); }
  }, { threshold: 0.5 }).observe(track);
}

export function initCarousels() {
  initSwipeGesture($('srvTrack'));
  initSwipeGesture($('polTrack'));
  initPolDots();
  initAutoActive('srvTrack', '.card');
  initAutoActive('polTrack', '.pc-card');
}

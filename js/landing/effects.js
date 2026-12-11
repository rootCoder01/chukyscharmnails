/**
 * effects.js — Efectos de la portada: encabezado fijo y animación de entrada.
 */
import { $ } from '../utils/dom.js';

/** Encabezado fijo: aparece cuando ya no se ve la portada */
export function initStickyHeader() {
  const header = $('stickyHeader');
  const hero = $('lpHeroA');
  if (!header || !hero) return;
  new IntersectionObserver(([entry]) => header.classList.toggle('visible', !entry.isIntersecting), { threshold: 0.08 }).observe(hero);
}

/** Animación de entrada de los elementos .reveal-up */
export function initReveal() {
  const obs = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('visible');
  }), { threshold: 0.1, rootMargin: '0px 0px -28px 0px' });
  document.querySelectorAll('.reveal-up').forEach(t => obs.observe(t));
}

/** Imágenes decorativas: si no cargan, se ocultan (reemplaza el onerror="" que había en el HTML) */
export function initHideOnError() {
  document.querySelectorAll('img[data-hide-on-error]').forEach(img => {
    const hide = () => { img.hidden = true; };
    if (img.complete && img.naturalWidth === 0) hide();
    else img.addEventListener('error', hide, { once: true });
  });
}

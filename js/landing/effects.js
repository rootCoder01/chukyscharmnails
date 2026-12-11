/**
 * effects.js — Efectos de la portada: encabezado fijo y animación de entrada.
 */
import { $ } from '../utils/dom.js';

/**
 * Encabezado fijo: aparece cuando ya no se ve la portada y se esconde al llegar a la
 * sección de reservas (ahí ya hay un encabezado propio, la barra sobraba).
 * Si la clienta sube de nuevo a la portada o a las secciones intermedias, vuelve a salir.
 */
export function initStickyHeader() {
  const header = $('stickyHeader');
  const hero = $('lpHeroA');
  const booking = $('agenda'); // ancla donde empieza la reserva
  if (!header || !hero) return;
  let heroVisible = true;
  let ticking = false;

  const update = () => {
    ticking = false;
    // "En reservas" = el inicio de la reserva ya pasó la mitad de la pantalla
    const inBooking = !!booking && booking.getBoundingClientRect().top < window.innerHeight * 0.5;
    const show = !heroVisible && !inBooking;
    header.classList.toggle('visible', show);
    // Escondida = no se puede enfocar con el teclado (inert)
    header.inert = !show;
  };

  new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; update(); }, { threshold: 0.08 }).observe(hero);
  // requestAnimationFrame: como mucho un cálculo por cuadro, aunque el scroll dispare muchos eventos
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
}

/** Aviso "Desliza para ver más": se oculta en cuanto la clienta empieza a bajar y vuelve arriba del todo */
export function initScrollHint() {
  const hint = $('scrollHint');
  if (!hint) return;
  let ticking = false;
  const update = () => { ticking = false; hint.classList.toggle('hide', window.scrollY > 40); };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  hint.addEventListener('click', e => {
    e.preventDefault();
    const target = $('lpAgenda');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });
  update();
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

/**
 * effects.js — Efectos de la portada: encabezado fijo y animación de entrada.
 */
import { $ } from '../utils/dom.js';

/**
 * Encabezado fijo: SOLO aparece en las secciones de Servicios y Políticas.
 * En la portada, en "¿Lista para lucir increíble?" y en la reserva se esconde.
 * Regla: se muestra si una de esas dos secciones ocupa la parte de arriba de la pantalla.
 */
export function initStickyHeader() {
  const header = $('stickyHeader');
  const sections = ['lpServices', 'lpPolicies'].map(id => $(id)).filter(Boolean);
  if (!header || sections.length === 0) return;
  let ticking = false;

  const update = () => {
    ticking = false;
    const line = window.innerHeight * 0.35; // línea imaginaria a un tercio de la pantalla
    const show = sections.some(sec => {
      const r = sec.getBoundingClientRect();
      return r.top <= line && r.bottom > line;
    });
    header.classList.toggle('visible', show);
    // Escondida = no se puede enfocar con el teclado (inert)
    header.inert = !show;
  };

  update();
  window.addEventListener('resize', update);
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

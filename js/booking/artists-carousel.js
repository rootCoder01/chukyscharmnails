/**
 * artists-carousel.js — Paso 1: elegir manicurista.
 *
 * Carrusel infinito con flip cards. Mouse: la card gira con hover y el click selecciona.
 * Táctil: un toque gira la card; el botón "Seleccionar" del reverso elige.
 * Las cards se construyen con DOM (el()) — nombres y especialidades vienen del servidor
 * y se pintan como texto, nunca como HTML.
 */
import { state } from './state.js';
import { $, el, clear, safeImageUrl, withKnife } from '../utils/dom.js';
import { createAlphaVideo } from '../utils/alpha-video.js';

const MANI_CLONE_COUNT = 3;
/** Distancia (px) que separa un "tap" de un "arrastre" */
const MANI_TAP_SLOP = 10;
const MANI_BASE_W = 190, MANI_MIN_W = 120, MANI_PADX = 10;
const CAN_HOVER = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

let maniOffset = 0;
let maniCardWidth = 0;
/** Momento del último arrastre real: los clicks dentro de 350 ms se ignoran */
let maniLastDragAt = 0;
const maniWasDrag = () => Date.now() - maniLastDragAt < 350;

/** Construye el carrusel: copia las artistas × 3 y se coloca en la copia central */
export function initManiCarousel() {
  const track = clear($('maniTrack'));
  maniOffset = 0;
  for (let copy = 0; copy < MANI_CLONE_COUNT; copy++) {
    state.artists.forEach(mani => track.append(buildManiCard(mani)));
  }
  maniOffset = state.artists.length;
  initManiResize();
  // Doble rAF: espera a que el panel tenga ancho real (Safari lo calcula un frame después)
  requestAnimationFrame(() => requestAnimationFrame(() => {
    layoutManiCarousel();
    initManiDrag();
    if (state.selMani) highlightManiCards(state.selMani.id);
  }));
}

/** Ajusta cuántas cards COMPLETAS caben y centra el grupo */
function layoutManiCarousel() {
  const wrap = document.querySelector('.mani-carousel-wrap');
  const outer = $('maniTrackOuter');
  if (!wrap || !outer || !wrap.clientWidth) return;
  const navs = [...wrap.querySelectorAll('.mani-nav')];
  const cs = getComputedStyle(wrap);
  const wrapGap = parseFloat(cs.columnGap || cs.gap) || 8;
  const navW = navs.reduce((t, n) => t + n.getBoundingClientRect().width, 0);
  const avail = Math.floor(wrap.clientWidth - navW - wrapGap * navs.length - MANI_PADX * 2);
  const gap = avail < 420 ? 16 : 24;
  let n = Math.floor((avail + gap) / (MANI_BASE_W + gap));
  n = Math.max(1, Math.min(n, 3, state.artists.length));
  const w = Math.max(MANI_MIN_W, Math.min(MANI_BASE_W, Math.floor((avail - (n - 1) * gap) / n)));
  const view = n * w + (n - 1) * gap;
  // Cambiar estilos desde JS (CSSOM) sí está permitido por la CSP; lo prohibido son los style="" en el HTML
  wrap.style.setProperty('--mani-w', w + 'px');
  wrap.style.setProperty('--mani-gap', gap + 'px');
  wrap.classList.toggle('is-compact', w < 170);
  outer.style.width = (view + MANI_PADX * 2) + 'px';
  maniCardWidth = w + gap;
  setTrackPos(false);
}

let maniResizeInited = false;
function initManiResize() {
  if (maniResizeInited) return;
  maniResizeInited = true;
  const wrap = document.querySelector('.mani-carousel-wrap');
  let raf = 0;
  const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layoutManiCarousel); };
  if (typeof ResizeObserver === 'function' && wrap) new ResizeObserver(run).observe(wrap);
  window.addEventListener('resize', run);
  window.addEventListener('orientationchange', () => setTimeout(layoutManiCarousel, 250));
}

/** Flip card de una artista (todo con DOM seguro) */
function buildManiCard(mani) {
  const photo = el('div', { className: 'mani-flip-photo' });
  const img = safeImageUrl(mani.image);
  // JSON.stringify pone la URL entre comillas y escapa caracteres raros dentro del url().
  // Con foto, el fondo de la card es blanco (se ve a través de las partes transparentes).
  if (img) photo.style.backgroundImage = `url(${JSON.stringify(img)})`;
  const front = el('div', { className: 'mani-flip-front' }, [photo]);
  const anim = buildCardAnimation(front, mani.animation);

  const selBtn = el('button', { className: 'mani-select-btn', text: 'Seleccionar', attrs: { type: 'button' } });
  const card = el('div', {
    className: 'mani-flip-card',
    dataset: { maniId: mani.id },
    attrs: { tabindex: 0, role: 'button', 'aria-label': `Manicurista ${mani.name}` }
  }, [
    el('div', { className: 'mani-flip-inner' }, [
      front,
      el('div', { className: 'mani-flip-back' }, [
        el('p', { className: 'mani-flip-title', text: mani.name }),
        el('p', { className: 'mani-flip-sub', text: 'Especialidades' }),
        el('div', { className: 'mani-spec-list' }, mani.specialties.map(s => el('span', { className: 'mani-spec-tag', text: s }))),
        selBtn
      ])
    ])
  ]);

  // Botón Seleccionar: selecciona directo, sin girar la card
  selBtn.addEventListener('pointerdown', e => e.stopPropagation());
  selBtn.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    if (maniWasDrag()) return;
    selectMani(mani.id);
  });

  // Mouse: click selecciona · Táctil: tap gira la card
  card.addEventListener('click', () => {
    if (maniWasDrag()) return;
    if (CAN_HOVER) { selectMani(mani.id); return; }
    const willFlip = !card.classList.contains('flipped');
    document.querySelectorAll('.mani-flip-card.flipped').forEach(c => c.classList.remove('flipped'));
    if (willFlip) card.classList.add('flipped');
  });
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); selectMani(mani.id); }
    if (e.key === ' ') { e.preventDefault(); card.classList.toggle('flipped'); }
  });

  // Leyenda bajo la card; tocarla también gira la card
  const hint = el('button', {
    className: 'mani-flip-hint',
    text: CAN_HOVER ? '✦ Pasa el cursor encima' : '✦ Toca para ver más',
    attrs: { type: 'button' }
  });
  hint.addEventListener('click', () => { if (!maniWasDrag()) card.click(); });

  const item = el('div', { className: 'mani-item', dataset: { maniId: mani.id } }, [card, hint]);
  // La animación solo corre mientras la card está a la vista (ahorra batería y datos)
  // Arranca en cuanto la clienta llega a "Elige tu Manicurista" (con un poco de anticipación,
  // así el video ya está cargando cuando la card aparece) y se pausa al salir de la vista.
  if (anim) new IntersectionObserver(([e]) => (e.isIntersecting ? anim.start() : anim.stop()),
    { rootMargin: '150px 0px', threshold: 0.2 }).observe(card);
  return item;
}

/**
 * Video animado del frente de la card (fondo transparente en Android y en iPhone).
 * La imagen fija se queda abajo: se ve mientras carga, si falla o con "reducir movimiento".
 */
function buildCardAnimation(front, animation) {
  const webm = animation && safeImageUrl(animation.webm);
  const mp4 = animation && safeImageUrl(animation.mp4);
  if (!webm || !mp4) return null;
  const video = el('video', {
    className: 'mani-anim',
    attrs: { muted: '', playsinline: '', 'webkit-playsinline': '', loop: '', preload: 'none', disablepictureinpicture: '', disableremoteplayback: '', 'aria-hidden': 'true' }
  }, [
    el('source', { attrs: { src: webm, type: 'video/webm' } }),
    el('source', { attrs: { src: mp4, type: 'video/mp4' } })
  ]);
  const canvas = el('canvas', { className: 'mani-anim', attrs: { 'aria-hidden': 'true' } });
  front.append(video, canvas);
  return createAlphaVideo({ box: front, video, canvas });
}

/** Registra la artista elegida y actualiza todas las cards */
export function selectMani(maniId) {
  const prev = state.selMani;
  state.selMani = state.artists.find(m => m.id === String(maniId)) || null;
  state.selSlot = null;
  // Otra artista = otra agenda: la fecha se vuelve a escoger
  if (prev && state.selMani && prev.id !== state.selMani.id) {
    state.selDate = null;
    $('btnToStep2').hidden = true;
  }
  highlightManiCards(maniId);
  // Aviso solo para lectores de pantalla. El nombre viene del servidor: va con textContent (nunca innerHTML)
  $('maniSelIndicator').textContent = state.selMani ? `${state.selMani.name} seleccionada` : '';
  $('maniGlobalErr').classList.remove('show');
}

/** Marca todas las copias (clones) de la card elegida */
export function highlightManiCards(maniId) {
  document.querySelectorAll('.mani-item').forEach(item => {
    const isSel = maniId != null && item.dataset.maniId === String(maniId);
    item.classList.toggle('selected', isSel);
    const card = item.querySelector('.mani-flip-card');
    if (card) card.classList.toggle('selected', isSel);
    const btn = item.querySelector('.mani-select-btn');
    if (btn) btn.replaceChildren(...(isSel ? withKnife('Seleccionada') : ['Seleccionar']));
  });
}

/** Flechas del carrusel: ±1 */
export function maniCarouselNav(dir) {
  maniCardWidth = getManiCardWidth();
  maniOffset += dir;
  setTrackPos(true);
  setTimeout(normalizeCarouselPos, 360);
}

function getManiCardWidth() {
  const track = $('maniTrack');
  const item = track.querySelector('.mani-item');
  if (!item) return MANI_BASE_W + 24;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 24;
  return Math.round(item.getBoundingClientRect().width + gap);
}

function setTrackPos(animate) {
  const track = $('maniTrack');
  track.style.transition = animate ? 'transform .35s cubic-bezier(.23,1,.32,1)' : 'none';
  track.style.transform = `translate3d(${-Math.round(maniOffset * maniCardWidth)}px,0,0)`;
}

/** Regresa a la copia central sin animación: ilusión de carrusel infinito */
function normalizeCarouselPos() {
  const n = state.artists.length;
  if (maniOffset >= n * 2) { maniOffset -= n; setTrackPos(false); }
  if (maniOffset < 1) { maniOffset += n; setTrackPos(false); }
}

/** Arrastre con Pointer Events (mouse, dedo y lápiz). Se inicializa una sola vez. */
let dragInited = false;
function initManiDrag() {
  const outer = $('maniTrackOuter');
  if (!outer || dragInited) return;
  dragInited = true;
  const track = $('maniTrack');
  let startX = 0, startY = 0, startOffset = 0, active = false, axis = null, pid = null;

  outer.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    active = true; axis = null; pid = e.pointerId;
    startX = e.clientX; startY = e.clientY; startOffset = maniOffset;
    maniCardWidth = getManiCardWidth();
  });

  window.addEventListener('pointermove', e => {
    if (!active || e.pointerId !== pid) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!axis) {
      if (Math.abs(dx) < MANI_TAP_SLOP && Math.abs(dy) < MANI_TAP_SLOP) return;
      axis = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
      if (axis === 'h') { outer.classList.add('grabbing'); track.style.transition = 'none'; }
    }
    if (axis !== 'h') return;
    track.style.transform = `translate3d(${-Math.round(startOffset * maniCardWidth - dx)}px,0,0)`;
  });

  function end(e, cancelled) {
    if (!active || e.pointerId !== pid) return;
    active = false;
    if (axis === 'h') {
      const dx = e.clientX - startX;
      maniLastDragAt = Date.now();
      outer.classList.remove('grabbing');
      if (!cancelled && Math.abs(dx) > 40) maniOffset = startOffset - (dx > 0 ? 1 : -1);
      setTrackPos(true);
      setTimeout(normalizeCarouselPos, 360);
    }
    axis = null; pid = null;
  }
  window.addEventListener('pointerup', e => end(e, false));
  window.addEventListener('pointercancel', e => end(e, true));
  outer.addEventListener('dragstart', e => e.preventDefault());
}

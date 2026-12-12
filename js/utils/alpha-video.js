/**
 * alpha-video.js — Video con fondo transparente que funciona igual en Android y en iPhone.
 *
 * Cada animación se publica en DOS archivos:
 *  ─ .webm (VP9 con canal alfa): Chrome, Edge, Firefox y Android lo muestran transparente → <video> directo.
 *  ─ .mp4 (H.264) con el COLOR arriba y la MÁSCARA abajo (blanco = visible, negro = transparente):
 *    iPhone/iPad/Safari no muestran la transparencia del WebM, así que cada frame se arma en un <canvas>.
 *
 * Mientras el video no está listo, si falla o si el celular pide "reducir movimiento",
 * se queda visible la imagen fija (poster) que pongas en el mismo contenedor.
 *
 * Uso:
 *   const anim = createAlphaVideo({ box, video, canvas });
 *   anim.start();  anim.stop();
 * Clases que pone en `box`: 'mode-video' (se ve el <video>) o 'mode-stack' (se ve el <canvas>).
 */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function isAppleWebKit() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || (/Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/.test(ua));
}

/** Reintenta una sola vez, con el primer toque, clic, tecla o scroll de la persona */
function retryOnInteraction(fn) {
  const events = ['pointerdown', 'touchstart', 'keydown', 'scroll'];
  const once = () => { events.forEach(ev => window.removeEventListener(ev, once, true)); fn(); };
  events.forEach(ev => window.addEventListener(ev, once, { capture: true, passive: true }));
}

export function createAlphaVideo({ box, video, canvas }) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d', { willReadFrequently: true });
  let running = false, loaded = false;
  let mode = null;   // null (sin decidir) | 'video' | 'stack' | 'off'

  // Necesario para que iPhone permita reproducir sin tocar la pantalla
  video.muted = true; video.defaultMuted = true; video.playsInline = true;
  // WebKit de Apple no muestra la transparencia del WebM: se quita para que tome el MP4
  if (isAppleWebKit()) video.querySelector('source[type="video/webm"]')?.remove();
  video.addEventListener('error', () => { mode = 'off'; applyMode(); }, true);

  function decideMode() {
    if (!/\.mp4(\?|#|$)/i.test(video.currentSrc || '')) { mode = 'video'; return; }
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return;                                       // aún sin dimensiones: reintenta
    const half = vh / 2;
    const want = Math.round((box.clientHeight || half) * Math.min(window.devicePixelRatio || 1, 2));
    const h = Math.min(Math.round(half), want);
    canvas.height = h; canvas.width = Math.round(vw * h / half);
    buf.width = canvas.width; buf.height = h * 2;
    try { bctx.drawImage(video, 0, 0, buf.width, buf.height); bctx.getImageData(0, 0, 1, 1); }
    catch (e) { mode = 'off'; return; }                           // lienzo bloqueado: se queda el poster
    mode = 'stack';
  }

  function stackFrame() {
    const w = canvas.width, h = canvas.height;
    bctx.drawImage(video, 0, 0, w, h * 2);
    let top, bot;
    try { top = bctx.getImageData(0, 0, w, h); bot = bctx.getImageData(0, h, w, h).data; }
    catch (e) { mode = 'off'; applyMode(); return; }
    const d = top.data;
    for (let i = 3; i < d.length; i += 4) d[i] = bot[i - 3];       // alfa = brillo de la máscara
    ctx.putImageData(top, 0, 0);
  }

  function applyMode() {
    box.classList.remove('mode-video', 'mode-stack');
    if (!running || mode === null || mode === 'off') return;     // se queda la imagen fija
    box.classList.add(mode === 'video' ? 'mode-video' : 'mode-stack');
  }

  function schedule() {
    if (!running) return;
    if (typeof video.requestVideoFrameCallback === 'function') video.requestVideoFrameCallback(loop);
    else requestAnimationFrame(loop);
  }

  function loop() {
    if (!running) return;
    if (video.readyState >= 2) {
      if (mode === null) { decideMode(); applyMode(); }
      if (mode === 'stack') stackFrame();
      if (mode === 'video' || mode === 'off') return;             // ya no hace falta el lienzo
    }
    schedule();
  }

  return {
    start() {
      if (running || reduceMotion.matches || mode === 'off') return;
      running = true;
      if (!loaded) { video.load(); loaded = true; }
      video.play().then(() => { schedule(); applyMode(); }).catch(() => {
        // Algunos celulares bloquean el autoplay (ej. iPhone en modo de ahorro de batería).
        // Se queda la imagen fija y se reintenta en cuanto la persona toque o mueva la página.
        running = false; applyMode();
        retryOnInteraction(() => this.start());
      });
    },
    stop() {
      if (!running) return;
      running = false;
      video.pause();
      applyMode();
    },
    restart() { this.stop(); try { video.currentTime = 0; } catch (e) { /* aún sin cargar */ } this.start(); }
  };
}

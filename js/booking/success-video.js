/**
 * success-video.js — Chucky animado en la confirmación (paso 5).
 * Usa alpha-video.js (WebM transparente en Android/Chrome; MP4 color + máscara en iPhone).
 * El loop es de ida y vuelta, así no brinca al repetirse. Solo se descarga al llegar al paso 5.
 */
import { createAlphaVideo } from '../utils/alpha-video.js';

let anim = null;

function get() {
  if (anim) return anim;
  const box = document.getElementById('successMedia');
  const video = document.getElementById('successVideo');
  const canvas = document.getElementById('successCanvas');
  if (!box || !video || !canvas) return null;
  anim = createAlphaVideo({ box, video, canvas });
  return anim;
}

/** Llamar al mostrar el paso 5 */
export function startSuccessVideo() { get()?.restart(); }

/** Llamar al salir del paso 5 ("Reservar otra cita") */
export function stopSuccessVideo() { anim?.stop(); }

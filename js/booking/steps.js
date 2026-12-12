/**
 * steps.js — Navegación entre los 5 pasos y resumen de la cita.
 */
import { state } from './state.js';
import { $, clear, infoRow } from '../utils/dom.js';
import { longDate } from '../utils/format.js';
import { startSuccessVideo, stopSuccessVideo } from './success-video.js';

/**
 * goStep — Muestra el panel n y actualiza la barra de pasos.
 * @param {number} n  paso destino (1-5)
 * @param {string} [scrollTargetId='agenda']  elemento al que se hace scroll
 */
export function goStep(n, scrollTargetId = 'agenda') {
  // Cita confirmada y validada: ya no se puede regresar a los pasos 1-4.
  // Solo "Reservar otra cita" (resetAll) apaga paymentDone y empieza de cero.
  if (state.paymentDone && n !== 5) return;
  for (let i = 1; i <= 5; i++) {
    $('panel' + i).classList.toggle('active', i === n);
    const si = $('stepItem' + i);
    if (!si) continue;
    si.classList.remove('active', 'done');
    if (i === n) si.classList.add('active');
    else if (i < n) si.classList.add('done');
  }
  $('stepBar').classList.toggle('locked', n === 5);
  // Chucky animado solo en el paso 5 (se descarga y se reproduce hasta ese momento)
  if (n === 5) startSuccessVideo(); else stopSuccessVideo();
  const anchor = $(scrollTargetId) || $('agenda');
  if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Navega desde la barra de pasos solo si ya hay datos para ese paso */
export function goStepSafe(n) {
  if (state.paymentDone) return;
  if (n === 1) return goStep(1);
  if (n === 2 && state.selMani) return goStep(2);
  if (n === 3 && state.selDate && state.selMani) return goStep(3);
  if (n === 4 && state.booking.nombre) return goStep(4);
}

/** Filas del resumen: artista, fecha y horario (lo que ya se eligió) */
export function summaryRows() {
  const rows = [];
  const row = (k, v) => infoRow('cita-row', 'cita-key', 'cita-val', k, v);
  if (state.selMani) rows.push(row('Artista', state.selMani.name));
  if (state.selDate) rows.push(row('Fecha', longDate(state.selDate)));
  if (state.selSlot) rows.push(row('Horario', state.selSlot.label));
  return rows;
}

/** Pinta el resumen en un contenedor, con filas extra opcionales [[clave, valor], …] */
export function renderSummary(containerId, extra = []) {
  const box = clear($(containerId));
  summaryRows().forEach(r => box.append(r));
  extra.forEach(([k, v]) => box.append(infoRow('cita-row', 'cita-key', 'cita-val', k, v)));
}

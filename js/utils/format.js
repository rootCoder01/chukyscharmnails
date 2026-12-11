/**
 * format.js — Fechas, horas y dinero. Funciones puras: reciben datos y regresan texto,
 * sin tocar la pantalla. Así se pueden probar y reutilizar en cualquier parte.
 */

export const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const DNAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Date → 'YYYY-MM-DD' (formato que usa el servidor) */
export function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Clave interna de un día: 'YYYY-M-D' (mes desde 0, como Date) */
export function dayKey(d) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** '17:30' → minutos desde medianoche (1050) */
export function toMin(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Bloques ordenados por hora de inicio (sin modificar el arreglo original) */
export function sortedBlocks(blocks) {
  return [...blocks].sort((a, b) => toMin(a.start) - toMin(b.start));
}

/** '17:00' → '5:00 PM' */
export function fmt12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
}

/** 1500 → '$1,500' */
export function fmtMoney(n) {
  return '$' + Number(n || 0).toLocaleString('es-MX');
}

/** Date → 'sábado 12 de Diciembre 2026' */
export function longDate(d, withYear = true) {
  return `${DNAMES[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
}

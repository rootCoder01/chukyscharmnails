/**
 * state.js — Estado compartido del flujo de reserva.
 *
 * Un solo objeto con todo lo que la clienta va eligiendo. Los demás módulos lo
 * importan y lo leen o modifican; así no hay variables globales sueltas en window.
 */
import { StudioAPI } from '../api/studio-api.js';
import { dayKey, fmt12, fmtMoney, sortedBlocks, toMin } from '../utils/format.js';

export const today = new Date(); today.setHours(0, 0, 0, 0);
/** Se puede reservar desde hoy hasta 3 meses adelante */
export const maxDate = new Date(today); maxDate.setMonth(maxDate.getMonth() + 3);

export const state = {
  // Datos del estudio (vienen de StudioAPI)
  settings: null,          // { workDays, blocks, services, depositAmount }
  slots: [],               // [{ key: blockId, start, end, label }]
  serviceLabels: { otro: 'Otro' },
  artists: [],             // [{ id, name, image, specialties, busySlots:{ 'YYYY-M-D':[blockId] } }]

  // Lo que elige la clienta
  selMani: null,
  selDate: null,
  selSlot: null,
  booking: {},             // datos del formulario, código sin cobro, folio…
  uploadedFiles: [],
  replaceIdx: -1,
  paymentDone: false,

  // Vista del calendario
  viewYear: today.getFullYear(),
  viewMonth: today.getMonth()
};

/** Convierte los datos del estudio (mismo formato que la app) en lo que usa la página */
export function applyStudioData(data) {
  state.settings = data.settings;
  state.slots = sortedBlocks(data.settings.blocks).map(b => ({ key: b.id, start: b.start, end: b.end, label: `${fmt12(b.start)} – ${fmt12(b.end)}` }));
  state.artists = (data.artists || []).map(a => ({
    id: String(a.id), name: a.name, image: a.photoUrl || '', specialties: a.specialties || [], busySlots: {},
    // Animación opcional del frente de la card: { webm, mp4 } (ver utils/alpha-video.js)
    animation: a.animation && a.animation.webm && a.animation.mp4 ? { webm: a.animation.webm, mp4: a.animation.mp4 } : null
  }));
  state.serviceLabels = { otro: 'Otro' };
  data.settings.services.forEach(sv => { state.serviceLabels[sv.id] = sv.name; });
}

export function depositText() {
  return fmtMoney(state.settings ? state.settings.depositAmount : 0) + ' MXN';
}

/** Pide al servidor los bloques ocupados de una artista para todo el rango del calendario */
export async function loadArtistAvailability(mani) {
  const busy = await StudioAPI.getBusy(mani.id, today, maxDate);
  mani.busySlots = {};
  busy.forEach(b => {
    const [y, m, d] = b.date.split('-').map(Number);
    const k = `${y}-${m - 1}-${d}`;
    (mani.busySlots[k] = mani.busySlots[k] || []).push(b.blockId);
  });
}

/** Bloques ocupados de ese día; si es hoy, también los que ya empezaron */
export function busyKeysFor(dt, mani) {
  const busy = mani ? [...(mani.busySlots[dayKey(dt)] || [])] : [];
  if (dt.getTime() === today.getTime()) {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    state.slots.forEach(s => { if (toMin(s.start) <= nowMin && !busy.includes(s.key)) busy.push(s.key); });
  }
  return busy;
}

/** ¿La artista tiene al menos un bloque libre ese día? */
export function hasFreeSlot(dt, mani) {
  if (!mani) return true;
  const busy = busyKeysFor(dt, mani);
  return state.slots.some(s => !busy.includes(s.key));
}

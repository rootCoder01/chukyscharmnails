/**
 * studio-api.js — ÚNICA puerta de entrada a los datos del estudio.
 *
 * ─ MODO DEMO (CONFIG.apiUrl vacío): usa dev/demo-data.js. Las reservas y los
 *   códigos usados se recuerdan solo en este navegador (localStorage).
 * ─ MODO NUBE (CONFIG.apiUrl con dirección): llama al servidor. El servidor valida
 *   códigos y disponibilidad, guarda la cita y avisa a la artista en la app.
 *
 * El resto de la página nunca sabe de dónde vienen los datos: solo llama estas funciones.
 *
 * Contrato del servidor (endpoints públicos, sin datos de otras clientas):
 *   GET  /public/studio                          → { settings, artists, landing }
 *        landing = { services: [{ id, title, text }], policies: [...] } (solo las visibles, en orden)
 *   GET  /public/availability?artistId=&from=&to= → { busy: [{ date:'YYYY-MM-DD', blockId }] }
 *   POST /public/payment-waivers/validate         { code, email, phone } → { valid, reason?, binding? }
 *        binding 'client' → el servidor exige que celular Y correo coincidan
 *        binding 'open'   → no revisa datos; solo que exista y no se haya usado
 *   POST /public/bookings                         { …, waiverCode? }     → { folio }
 */
import { CONFIG } from '../config.js';
import { isoDate, sortedBlocks } from '../utils/format.js';

const base = String(CONFIG.apiUrl || '').replace(/\/+$/, '');
const demo = !base;
const LS_BOOKINGS = 'ccs_demo_bookings';
const LS_USED = 'ccs_demo_used_waivers';

let demoData = null;
/** Carga los datos de prueba solo si hacen falta (import dinámico) */
async function getDemo() {
  if (!demoData) demoData = (await import('../../dev/demo-data.js')).default;
  return demoData;
}

const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* almacenamiento no disponible */ } };
const digits = v => String(v || '').replace(/\D/g, '').slice(-10);

async function http(path, opts = {}) {
  const res = await fetch(base + path, {
    ...opts,
    credentials: 'omit', // la web pública no usa cookies de sesión
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  });
  if (!res.ok) throw new Error('HTTP_' + res.status);
  return res.json();
}

function demoBusy(D, artistId) {
  const blocks = sortedBlocks(D.settings.blocks);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const seeded = (D.demoBusy || []).filter(b => b.artistId === artistId).map(b => {
    const day = new Date(t); day.setDate(day.getDate() + b.dayOffset);
    while (!D.settings.workDays.includes(day.getDay())) day.setDate(day.getDate() + 1); // igual que la app
    const blk = blocks[b.block];
    return blk ? { date: isoDate(day), blockId: blk.id } : null;
  }).filter(Boolean);
  const booked = lsGet(LS_BOOKINGS).filter(b => b.artistId === artistId).map(b => ({ date: b.date, blockId: b.blockId }));
  return seeded.concat(booked);
}

function demoValidate(D, code, email, phone) {
  const w = (D.demoWaivers || []).find(x => x.code === code);
  if (!w) return { valid: false, reason: 'not_found' };
  if (lsGet(LS_USED).includes(code)) return { valid: false, reason: 'used' };
  // Independiente: no depende de ningún dato de la clienta.
  if (w.binding === 'open') return { valid: true, binding: 'open' };
  // Ligado: deben coincidir los DOS datos (celular y correo).
  const sameEmail = !!w.email && !!email && w.email.trim().toLowerCase() === String(email).trim().toLowerCase();
  const samePhone = !!w.phone && !!phone && digits(w.phone) === digits(phone);
  if (!sameEmail || !samePhone) return { valid: false, reason: 'other_client' };
  return { valid: true, binding: 'client' };
}

export const StudioAPI = Object.freeze({
  isDemo: demo,

  /** Ajustes + artistas activas */
  async getStudio() {
    if (!demo) return http('/public/studio');
    const D = await getDemo();
    // El servidor real solo manda las cards visibles; aquí se imita ese filtro.
    const visibleOnly = list => (list || []).filter(c => c.visible !== false);
    const landing = D.landing ? { services: visibleOnly(D.landing.services), policies: visibleOnly(D.landing.policies) } : null;
    return { settings: D.settings, artists: D.artists, landing };
  },

  /** Bloques ocupados de una artista entre dos fechas → [{ date:'YYYY-MM-DD', blockId }] */
  async getBusy(artistId, from, to) {
    if (!demo) {
      const q = new URLSearchParams({ artistId, from: isoDate(from), to: isoDate(to) });
      const r = await http(`/public/availability?${q}`);
      return r.busy || [];
    }
    return demoBusy(await getDemo(), artistId);
  },

  /** Revisa un código sin cobro para esta clienta (sin gastarlo) */
  async validateWaiver(code, email, phone) {
    if (!demo) return http('/public/payment-waivers/validate', { method: 'POST', body: JSON.stringify({ code, email, phone }) });
    return demoValidate(await getDemo(), code, email, phone);
  },

  /** Crea la cita. Si trae waiverCode, el código se gasta en este momento (un solo uso). */
  async createBooking(payload) {
    if (!demo) return http('/public/bookings', { method: 'POST', body: JSON.stringify(payload) });
    const D = await getDemo();
    if (payload.waiverCode) {
      const v = demoValidate(D, payload.waiverCode, payload.client.email, payload.client.phone);
      if (!v.valid) throw new Error('WAIVER_' + v.reason);
      lsSet(LS_USED, lsGet(LS_USED).concat(payload.waiverCode));
    }
    const all = lsGet(LS_BOOKINGS);
    if (all.some(b => b.artistId === payload.artistId && b.date === payload.date && b.blockId === payload.blockId)) throw new Error('SLOT_TAKEN');
    lsSet(LS_BOOKINGS, all.concat({ artistId: payload.artistId, date: payload.date, blockId: payload.blockId }));
    // Folio con números aleatorios criptográficos (no adivinables)
    const rnd = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(6, '0').slice(-6);
    return { folio: 'CCS-' + rnd };
  }
});

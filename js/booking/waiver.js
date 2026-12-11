/**
 * waiver.js — Código sin cobro (paso 4).
 *
 * La página solo PREGUNTA si el código sirve para esta clienta; quien decide es el
 * servidor (en modo demo, studio-api.js simula esa respuesta). El código se gasta
 * hasta confirmar la cita, no al aplicarlo.
 */
import { state, depositText } from './state.js';
import { StudioAPI } from '../api/studio-api.js';
import { $ } from '../utils/dom.js';
import { fmtMoney } from '../utils/format.js';

/**
 * Dos tipos de código, con el mismo alfabeto que la app (sin 0/O ni 1/I):
 *   CHK-XXXX       → ligado a UNA clienta: sirve solo si el celular Y el correo coinciden.
 *   CHK-XXXX-XXXX  → independiente: no depende de ningún dato; quien lo tenga puede usarlo
 *                    una vez. Es más largo porque no hay dato que lo proteja: 8 caracteres
 *                    son más de un billón de combinaciones, imposibles de adivinar.
 * Ambos son de UN SOLO USO. La página solo revisa el formato; quien decide es el servidor.
 */
const CH = '[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]';
const WAIVER_FORMAT = new RegExp(`^CHK-${CH}{4}(-${CH}{4})?$`);

export const WAIVER_ERRORS = Object.freeze({
  format: 'Revisa el código: tiene la forma CHK-7Q4M o CHK-7Q4M-K9TW.',
  not_found: 'Ese código no existe. Revisa que esté bien escrito.',
  used: 'Este código ya se usó. Cada código sirve para una sola cita.',
  other_client: 'Este código es personal y no coincide con tus datos. Usa el mismo celular y correo que diste al estudio (en el paso 3).',
  network: 'No pudimos revisar el código. Revisa tu conexión e intenta de nuevo.'
});

/** 'chk7q4m' → 'CHK-7Q4M' · 'chk 7q4m k9tw' → 'CHK-7Q4M-K9TW' */
function normalizeWaiver(v) {
  let raw = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (raw.startsWith('CHK')) raw = raw.slice(3);
  return 'CHK-' + (raw.length > 4 ? raw.slice(0, 4) + '-' + raw.slice(4) : raw);
}

export async function applyWaiver() {
  const input = $('fWaiver');
  const err = $('errWaiver');
  const code = normalizeWaiver(input.value);
  input.value = code === 'CHK-' ? '' : code;
  const fail = msg => { err.textContent = msg; err.classList.add('show'); input.classList.add('error-field'); };
  err.classList.remove('show');
  input.classList.remove('error-field');
  if (!WAIVER_FORMAT.test(code)) return fail(WAIVER_ERRORS.format);

  const btn = $('waiverBtn');
  btn.disabled = true;
  btn.textContent = 'Revisando…';
  try {
    const r = await StudioAPI.validateWaiver(code, state.booking.email, state.booking.tel);
    if (!r.valid) return fail(WAIVER_ERRORS[r.reason] || WAIVER_ERRORS.not_found);
    state.booking.waiverCode = code;
    renderWaiverState();
  } catch (e) {
    fail(WAIVER_ERRORS.network);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Aplicar';
  }
}

export function removeWaiver() {
  state.booking.waiverCode = null;
  $('fWaiver').value = '';
  renderWaiverState();
}

/** Ajusta el paso 4 según haya o no código: monto, campos de tarjeta y textos */
export function renderWaiverState() {
  const hasCode = !!state.booking.waiverCode;
  const deposit = fmtMoney(state.settings.depositAmount);
  $('payOld').hidden = !hasCode;
  $('payOld').textContent = hasCode ? deposit : '';
  $('payNow').textContent = hasCode ? '$0' : deposit;
  $('cardFields').hidden = hasCode;
  $('waiverInputRow').hidden = hasCode;
  $('waiverHint').hidden = hasCode;
  $('waiverOk').classList.toggle('show', hasCode);
  $('waiverOkText').textContent = hasCode ? `✓ Código ${state.booking.waiverCode} aplicado: no pagas anticipo.` : '';
  $('payBtn').textContent = hasCode ? 'Confirmar cita sin anticipo' : 'Pagar anticipo ' + depositText();
  $('payFootnote').textContent = hasCode
    ? 'El código se usa al confirmar y ya no podrá volver a usarse.'
    : 'Tu cita se confirma únicamente con pago exitoso';
  if (hasCode) $('errWaiver').classList.remove('show');
}

export function resetWaiver() {
  $('fWaiver').value = '';
  $('errWaiver').classList.remove('show');
  $('fWaiver').classList.remove('error-field');
}

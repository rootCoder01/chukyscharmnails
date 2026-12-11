/**
 * payment.js — Paso 4 (anticipo) y paso 5 (confirmación).
 *
 * ⚠ El formulario de tarjeta es una SIMULACIÓN para la demo. En producción se reemplaza
 * por los campos de la pasarela (Stripe, Mercado Pago o Conekta): los datos de la tarjeta
 * van directo a ellos y nunca pasan por esta página ni por el servidor del estudio.
 */
import { state, depositText } from './state.js';
import { goStep } from './steps.js';
import { WAIVER_ERRORS, renderWaiverState } from './waiver.js';
import { StudioAPI } from '../api/studio-api.js';
import { $, clear, infoRow } from '../utils/dom.js';
import { isoDate, longDate } from '../utils/format.js';
import { setFieldErr } from '../utils/validation.js';

/** Formato mientras se escribe: '1234 5678 9012 3456' y 'MM/AA' */
export function initCardInputs() {
  $('cardNum').addEventListener('input', e => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = (v.match(/.{1,4}/g) || []).join(' ');
  });
  $('cardExp').addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2);
    e.target.value = v;
  });
  $('cardCvv').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
}

function validCardForm() {
  const num = $('cardNum').value.replace(/\s/g, '');
  const name = $('cardName').value.trim();
  const exp = $('cardExp').value.trim();
  const cvv = $('cardCvv').value.trim();
  let ok = true;
  setFieldErr('cardNum', 'errCardNum', num.length < 16); if (num.length < 16) ok = false;
  setFieldErr('cardName', 'errCardName', !name); if (!name) ok = false;
  const expOk = /^\d{2}\/\d{2}$/.test(exp);
  setFieldErr('cardExp', 'errCardExp', !expOk); if (!expOk) ok = false;
  setFieldErr('cardCvv', 'errCardCvv', cvv.length < 3); if (cvv.length < 3) ok = false;
  return ok;
}

export async function processPayment() {
  const gErr = $('payGlobalErr');
  const fail = msg => { gErr.textContent = msg; gErr.classList.add('show'); };
  const b = state.booking;
  const hasCode = !!b.waiverCode;
  if (!hasCode && !validCardForm()) return fail('Por favor corrige los campos de pago marcados.');
  if (!b.nombre || !state.selDate || !state.selSlot) return fail('Datos de cita incompletos. Regresa al paso 1.');
  gErr.classList.remove('show');

  const btn = $('payBtn');
  btn.textContent = hasCode ? 'Confirmando cita...' : 'Procesando pago...';
  btn.disabled = true;
  try {
    // Simulación del cobro (aquí entrará la pasarela de pago)
    if (!hasCode) await new Promise(r => setTimeout(r, 2200));
    // Al servidor solo van datos de la cita; NUNCA datos de tarjeta
    const result = await StudioAPI.createBooking({
      artistId: b.manicurista.id,
      date: isoDate(b.date),
      blockId: b.slot.key,
      serviceId: b.servicio,
      client: { firstName: b.nombre, lastName: b.apellido, email: b.email, phone: b.tel },
      notes: b.notas || '',
      waiverCode: b.waiverCode || null
    });
    b.folio = result.folio;
    state.paymentDone = true;
    clearCardFields(); // los datos de tarjeta no se quedan en la página
    confirmBooking();
  } catch (e) {
    const m = String((e && e.message) || '');
    if (m.startsWith('WAIVER_')) {
      b.waiverCode = null;
      fail(WAIVER_ERRORS[m.slice(7)] || WAIVER_ERRORS.not_found);
    } else if (m === 'SLOT_TAKEN' || m === 'HTTP_409') {
      fail('Alguien acaba de reservar ese horario. Regresa al paso 3 y elige otro.');
    } else {
      fail('No se pudo confirmar la cita. Intenta de nuevo.');
    }
  } finally {
    btn.disabled = false;
    renderWaiverState();
  }
}

/** Texto del anticipo para la confirmación y el PDF */
export function depositStatus() {
  return state.booking.waiverCode ? `Cubierto con código ${state.booking.waiverCode}` : `${depositText()} ✓ Pagado`;
}

function confirmBooking() {
  const b = state.booking;
  const row = (k, v) => infoRow('confirm-row', 'confirm-key', 'confirm-val', k, v);
  const deposit = row('Anticipo', depositStatus());
  deposit.lastChild.classList.add('is-paid');
  clear($('confirmCard')).append(
    row('Folio', b.folio),
    row('Clienta', `${b.nombre} ${b.apellido}`),
    row('Artista', b.manicurista ? b.manicurista.name : '—'),
    row('Servicio', b.servicioLabel || 'N/D'),
    row('Fecha', longDate(b.date)),
    row('Horario', b.slot.label),
    row('Correo', b.email),
    row('Teléfono', b.tel),
    deposit
  );
  goStep(5);
}

export function clearCardFields() {
  ['cardNum', 'cardName', 'cardExp', 'cardCvv'].forEach(id => { $(id).value = ''; });
}

export function showActionMsg(msg) {
  const n = $('successActionMsg');
  n.textContent = msg;
  setTimeout(() => { n.textContent = ''; }, 4000);
}

/** Simulados: en producción los envía el servidor */
export function resendEmail() { if (state.paymentDone) showActionMsg(`Confirmación enviada a ${state.booking.email} ✉`); }
export function resendWhatsapp() { if (state.paymentDone) showActionMsg(`Comprobante enviado por WhatsApp al ${state.booking.tel}`); }

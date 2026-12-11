/**
 * calendar.js — Paso 2: calendario de disponibilidad de la artista elegida.
 */
import { state, today, maxDate, hasFreeSlot, loadArtistAvailability } from './state.js';
import { goStep, renderSummary } from './steps.js';
import { $, el, clear } from '../utils/dom.js';
import { MONTHS, DNAMES } from '../utils/format.js';

/** Paso 1 → 2: valida la artista y pide SU disponibilidad (cada vez, por si alguien acaba de reservar) */
export async function openCalendar() {
  const gErr = $('maniGlobalErr');
  if (!state.selMani) {
    gErr.textContent = 'Por favor selecciona una manicurista para continuar.';
    gErr.classList.add('show');
    return;
  }
  gErr.classList.remove('show');
  try {
    await loadArtistAvailability(state.selMani);
  } catch (e) {
    gErr.textContent = `No pudimos cargar la agenda de ${state.selMani.name}. Revisa tu conexión e intenta de nuevo.`;
    gErr.classList.add('show');
    return;
  }
  state.booking.manicurista = state.selMani;
  // Si el día elegido antes ya no tiene lugar con esta artista, se limpia
  if (state.selDate && !hasFreeSlot(state.selDate, state.selMani)) state.selDate = null;
  $('btnToStep2').hidden = !state.selDate;
  renderSummary('citaSummary2M');
  renderCal();
  goStep(2, 'stepBar');
}

export function renderCal() {
  const { viewYear, viewMonth, settings } = state;
  $('calMonthLabel').textContent = MONTHS[viewMonth];
  $('calYearLabel').textContent = viewYear;
  const grid = clear($('daysGrid'));
  // Encabezados L…D: los días cerrados se ven en gris
  document.querySelectorAll('.day-names .day-name').forEach((n, i) => n.classList.toggle('is-sun', !settings.workDays.includes((i + 1) % 7)));

  let dow = new Date(viewYear, viewMonth, 1).getDay();
  dow = dow === 0 ? 6 : dow - 1; // la semana empieza en lunes
  const dim = new Date(viewYear, viewMonth + 1, 0).getDate();
  for (let i = 0; i < dow; i++) grid.append(el('div', { className: 'day-cell empty' }));

  for (let d = 1; d <= dim; d++) {
    const dt = new Date(viewYear, viewMonth, d);
    const dow2 = dt.getDay();
    const cell = el('div', {}, [el('span', { className: 'day-num', text: d })]);
    const isPast = dt < today, isFut = dt > maxDate, isClosed = !settings.workDays.includes(dow2);

    if (isPast || isFut || isClosed) {
      cell.className = 'day-cell ' + (isClosed ? 'sunday' : 'past');
    } else if (!hasFreeSlot(dt, state.selMani)) {
      cell.className = 'day-cell full';
      cell.setAttribute('aria-label', `${DNAMES[dow2]} ${d} de ${MONTHS[viewMonth]}: sin horarios libres`);
    } else {
      const isSel = state.selDate && state.selDate.getTime() === dt.getTime();
      cell.className = 'day-cell available' + (isSel ? ' selected' : '');
      cell.tabIndex = 0;
      cell.setAttribute('role', 'button');
      cell.setAttribute('aria-label', `${DNAMES[dow2]} ${d} de ${MONTHS[viewMonth]}`);
      cell.addEventListener('click', () => selectDate(dt));
      cell.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectDate(dt); }
      });
    }
    if (dt.getTime() === today.getTime()) cell.classList.add('today-mark');
    grid.append(cell);
  }
  // Flechas solo dentro del rango permitido (mes actual → +3 meses)
  $('calPrev').disabled = viewYear === today.getFullYear() && viewMonth === today.getMonth();
  $('calNext').disabled = new Date(viewYear, viewMonth + 1, 1) > maxDate;
}

function selectDate(dt) {
  state.selDate = dt;
  state.selSlot = null;
  renderCal();
  // Sin avance automático: la clienta revisa el día marcado y ella decide
  // cuándo continuar con el botón "Elegir Horario →".
  $('btnToStep2').hidden = false;
}

export function goToday() {
  state.viewYear = today.getFullYear();
  state.viewMonth = today.getMonth();
  renderCal();
}

export function prevMonth() {
  if (state.viewYear === today.getFullYear() && state.viewMonth === today.getMonth()) return;
  state.viewMonth--;
  if (state.viewMonth < 0) { state.viewMonth = 11; state.viewYear--; }
  renderCal();
}

export function nextMonth() {
  if (new Date(state.viewYear, state.viewMonth + 1, 1) > maxDate) return;
  state.viewMonth++;
  if (state.viewMonth > 11) { state.viewMonth = 0; state.viewYear++; }
  renderCal();
}

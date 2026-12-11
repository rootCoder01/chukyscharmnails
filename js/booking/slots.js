/**
 * slots.js — Paso 3 (parte de arriba): bloques de horario del día elegido.
 */
import { state, busyKeysFor } from './state.js';
import { goStep, renderSummary } from './steps.js';
import { $, el, clear, withKnife } from '../utils/dom.js';
import { longDate } from '../utils/format.js';

/** Paso 2 → 3: carga los horarios de la artista para el día elegido */
export function openSlots() {
  if (!state.selMani) return goStep(1);
  if (!state.selDate) return;
  state.booking.date = state.selDate;
  state.booking.manicurista = state.selMani;
  renderSummary('citaSummary3D');

  // "Horarios para <fecha> con <artista>": los datos van como texto dentro de <strong>
  clear($('slotsDateLabel')).append(
    'Horarios para ',
    el('strong', { text: longDate(state.selDate, false) }),
    ' con ',
    el('strong', { text: state.selMani.name })
  );
  $('slotSelectedMsg').textContent = '';
  renderSlots();
  goStep(3);
}

export function renderSlots() {
  const grid = clear($('slotsGrid'));
  const busy = busyKeysFor(state.selDate, state.selMani);
  state.slots.forEach(s => {
    const isBusy = busy.includes(s.key);
    const isSel = state.selSlot && state.selSlot.key === s.key;
    const card = el('div', { className: 'slot-card ' + (isBusy ? 'busy' : isSel ? 'sel' : 'avail') }, [
      el('span', { className: 'slot-dot' }),
      el('span', { className: 'slot-time', text: s.label }),
      isSel
        ? el('span', { className: 'slot-status' }, withKnife('Seleccionado'))
        : el('span', { className: 'slot-status', text: isBusy ? 'Ocupado' : 'Disponible' })
    ]);
    if (!isBusy) {
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      const pick = () => {
        state.selSlot = s;
        renderSlots();
        $('slotSelectedMsg').textContent = 'Horario seleccionado';
      };
      card.addEventListener('click', pick);
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    } else {
      card.setAttribute('aria-disabled', 'true');
    }
    grid.append(card);
  });
}

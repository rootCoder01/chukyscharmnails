/**
 * landing-cards.js — Cards de "Nuestros Servicios" y "Políticas del Negocio".
 *
 * Ya no están escritas en el HTML: vienen del servidor (GET /public/studio → landing)
 * y Pamela las agrega, edita, ordena, oculta o elimina desde la app (Estudio → Página web).
 *
 * Seguridad: todo se pone con textContent (vía el()), nunca con innerHTML.
 * Aunque alguien escribiera "<script>" en una card, se mostraría como texto.
 */
import { $, el, clear } from '../utils/dom.js';

/** Llena una sección; si no tiene cards, la sección completa queda oculta */
function fill(sectionId, trackId, cards, build) {
  const section = $(sectionId);
  const track = clear($(trackId));
  const list = Array.isArray(cards) ? cards : [];
  list.forEach(card => track.append(build(card)));
  section.hidden = list.length === 0;
  return list;
}

/**
 * @param {{services?: Array, policies?: Array}|null} landing  cards visibles, en orden
 * @param {string} depositText  ej. "$100 MXN" (reemplaza {anticipo} en las políticas)
 */
export function renderLanding(landing, depositText) {
  const data = landing || {};

  fill('lpServices', 'srvTrack', data.services, c =>
    el('div', { className: 'card' }, [
      el('div', { className: 'content' }, [
        el('p', { className: 'heading', text: c.title }),
        el('p', { className: 'para', text: c.text })
      ])
    ])
  );

  const policies = fill('lpPolicies', 'polTrack', data.policies, c =>
    el('div', { className: 'pc-card', attrs: { role: 'article' } }, [
      el('div', { className: 'pc-content' }, [
        el('p', { className: 'pc-heading', text: c.title }),
        el('p', { className: 'pc-para', text: String(c.text).split('{anticipo}').join(depositText) })
      ])
    ])
  );

  // Un puntito por política (para saltar a ella); se generan según cuántas haya
  const dots = clear($('polDots'));
  policies.forEach((c, i) =>
    dots.append(el('button', {
      className: 'lp-dot' + (i === 0 ? ' active' : ''),
      attrs: { type: 'button', 'data-action': 'go-policy', 'data-arg': String(i), 'aria-label': c.title }
    }))
  );
  dots.hidden = policies.length < 2;
}

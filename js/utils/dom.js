/**
 * dom.js — Formas SEGURAS de escribir en pantalla.
 *
 * Regla de oro: todo dato que venga de una persona (la clienta) o del servidor
 * (nombres, servicios, códigos) se pinta con textContent, NUNCA con innerHTML.
 * textContent trata el dato como letras: si alguien escribe "<img onerror=...>",
 * se ve tal cual y no se ejecuta. Así se evita la inyección de código (XSS).
 */

/** Atajo para document.getElementById */
export const $ = id => document.getElementById(id);

/**
 * el — Crea un elemento con texto seguro.
 * @param {string} tag      etiqueta HTML ('div', 'span', 'button'…)
 * @param {object} [opts]   { className, text, attrs:{nombre:valor}, dataset:{…} }
 * @param {Array<Node|string>} [children]  hijos; los textos se agregan como texto, no como HTML
 * @example el('span', { className: 'cita-val', text: booking.nombre })
 */
export function el(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  if (opts.className) node.className = opts.className;
  if (opts.text != null) node.textContent = String(opts.text);
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, String(v));
  if (opts.dataset) for (const [k, v] of Object.entries(opts.dataset)) node.dataset[k] = String(v);
  for (const child of children) if (child != null) node.append(child); // append(string) también es texto seguro
  return node;
}

/** Vacía un contenedor sin usar innerHTML */
export function clear(node) {
  node.replaceChildren();
  return node;
}

/** Fila "clave / valor" de los resúmenes y de la confirmación */
export function infoRow(rowClass, keyClass, valClass, key, value) {
  return el('div', { className: rowClass }, [
    el('span', { className: keyClass, text: key }),
    el('span', { className: valClass, text: value })
  ]);
}

/**
 * safeImageUrl — Acepta solo rutas relativas del propio sitio o https.
 * Evita que una URL maliciosa (por ejemplo "javascript:…") llegue a un estilo o a un src.
 */
export function safeImageUrl(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (/^https:\/\//i.test(u)) return u;
  if (/^[a-z0-9_\-./]+$/i.test(u) && !u.includes('..')) return u;
  return '';
}

/* ── Ícono de selección: el cuchillo de Chucky ──
   Reemplaza a la palomita (✓) cada vez que la clienta elige algo.
   Si la imagen todavía no está en assets/img, se usa ✓ para que nunca
   aparezca un ícono roto. */
const KNIFE_SRC = 'assets/img/Chuckys_Knife.png';
let knifeMissing = false;

/** Crea el ícono (img decorativa: alt vacío, el texto de al lado ya dice qué pasó) */
export function knifeIcon() {
  if (knifeMissing) return document.createTextNode('✓');
  const img = el('img', { className: 'knife-ico', attrs: { src: KNIFE_SRC, alt: '', 'aria-hidden': 'true' } });
  img.addEventListener('error', () => {
    knifeMissing = true;
    img.replaceWith(document.createTextNode('✓'));
  }, { once: true });
  return img;
}

/** [cuchillo, " texto"] listo para replaceChildren(...) o como hijos de el() */
export function withKnife(text) {
  return [knifeIcon(), document.createTextNode(' ' + text)];
}

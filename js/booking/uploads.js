/**
 * uploads.js — Imágenes de referencia (opcional, máx. 5, JPG/PNG/WEBP, 5 MB c/u).
 * Esta revisión es para la clienta; el servidor debe revisar el tipo REAL del archivo.
 */
import { state } from './state.js';
import { $, el, clear } from '../utils/dom.js';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** URLs temporales de las vistas previas: se liberan al volver a pintar */
let previewUrls = [];

const isAllowed = f => ALLOWED_EXT.includes(f.name.split('.').pop().toLowerCase()) && ALLOWED_TYPES.includes(f.type);

function showErr(msg) {
  const e = $('errImg');
  e.textContent = msg;
  e.classList.add('show');
}

export function handleFiles(files) {
  Array.from(files).forEach(f => {
    if (state.uploadedFiles.length >= MAX_FILES) return showErr('Máximo 5 imágenes.');
    if (!isAllowed(f)) return showErr('Solo se permiten JPG, PNG o WEBP.');
    if (f.size > MAX_BYTES) return showErr(`${f.name} supera los 5 MB.`);
    $('errImg').classList.remove('show');
    state.uploadedFiles.push(f);
  });
  renderImgPreviews();
  $('fileInput').value = '';
}

export function replaceFile(files) {
  const f = files && files[0];
  if (!f || state.replaceIdx < 0) return;
  if (!isAllowed(f) || f.size > MAX_BYTES) return showErr('Solo JPG, PNG o WEBP de máximo 5 MB.');
  state.uploadedFiles[state.replaceIdx] = f;
  state.replaceIdx = -1;
  $('fileReplace').value = '';
  renderImgPreviews();
}

export function renderImgPreviews() {
  previewUrls.forEach(u => URL.revokeObjectURL(u));
  previewUrls = [];
  const grid = clear($('imgPreviewGrid'));
  state.uploadedFiles.forEach((f, i) => {
    const url = URL.createObjectURL(f); // "blob:" → permitido en la CSP (img-src blob:)
    previewUrls.push(url);
    const remove = el('button', { className: 'img-preview-remove', text: '×', attrs: { type: 'button', title: 'Eliminar', 'aria-label': `Eliminar imagen ${i + 1}` } });
    const replace = el('button', { className: 'img-preview-replace', text: '↺', attrs: { type: 'button', title: 'Reemplazar', 'aria-label': `Reemplazar imagen ${i + 1}` } });
    remove.addEventListener('click', () => { state.uploadedFiles.splice(i, 1); renderImgPreviews(); });
    replace.addEventListener('click', () => { state.replaceIdx = i; $('fileReplace').click(); });
    grid.append(el('div', { className: 'img-preview-item' }, [
      el('img', { attrs: { src: url, alt: `Referencia ${i + 1}` } }), remove, replace
    ]));
  });
}

export function resetUploads() {
  state.uploadedFiles = [];
  state.replaceIdx = -1;
  renderImgPreviews();
}

/**
 * validation.js — Validaciones de formulario.
 * OJO: validar en la página es para COMODIDAD de la clienta (le avisa al momento).
 * No protege nada: el servidor debe repetir estas mismas validaciones.
 */
import { $ } from './dom.js';

export function validEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
}

export function validPhone(v) {
  return /^[\d\s\-().]{8,12}$/.test(String(v).trim());
}

/** Marca o desmarca un campo con error y muestra su mensaje */
export function setFieldErr(inputId, errId, show) {
  const inp = $(inputId);
  const err = $(errId);
  if (inp) inp.classList.toggle('error-field', show);
  if (err) err.classList.toggle('show', show);
}

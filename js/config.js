/**
 * config.js — Configuración de la web.
 *
 * apiUrl:
 *   ''            → MODO DEMO: los datos salen de dev/demo-data.js.
 *   'https://…'   → MODO NUBE: todo se pide al servidor (el mismo que usa la app del personal).
 *
 * Al pasar a modo nube:
 *   1. Escribe aquí la dirección del servidor.
 *   2. Agrégala también a "connect-src" de la CSP (index.html y staticwebapp.config.json).
 *   3. Borra la carpeta dev/ antes de publicar.
 *
 * Aquí NUNCA van secretos (contraseñas, llaves privadas): este archivo lo puede leer cualquiera.
 */
export const CONFIG = Object.freeze({
  apiUrl: ''
});

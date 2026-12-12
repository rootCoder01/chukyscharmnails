# Chucky's Charm Studio — Web de reservas

Página de reservas para clientas: elegir manicurista, fecha en su calendario, horario, datos y anticipo
(o código sin cobro).

## Cómo probarla en tu computadora

Los archivos de JavaScript son módulos (`import`/`export`), así que **no funcionan con doble clic**
sobre `index.html`. Hace falta un servidor local:

- VS Code → extensión **Live Server** → clic derecho en `index.html` → *Open with Live Server*.
  La página trae una política de seguridad (CSP) que bloquea el script de recarga automática de
  Live Server: verás un aviso en la consola y tendrás que recargar con F5 después de guardar.
- O en una terminal dentro de esta carpeta: `npx serve .`

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `index.html` | Solo estructura: sin estilos ni código dentro |
| `css/` | `base` (variables, campos, botones) · `layout` (encabezado, pie) · `landing` (portada) · `booking` (reservas) |
| `js/main.js` | Arranque: conecta los botones y carga los datos |
| `js/config.js` | `apiUrl`: vacío = modo demo; con dirección = servidor |
| `js/api/` | `StudioAPI`, la única puerta a los datos |
| `js/booking/` | Un archivo por paso del flujo de reserva |
| `js/landing/` | Efectos de la portada |
| `js/utils/` | `dom.js` (escribir en pantalla de forma segura), formatos y validaciones |
| `assets/` | Imágenes, video, tipografías y jsPDF descargados |
| `dev/` | Datos de prueba. **No se publica** cuando la web use el servidor |
| `staticwebapp.config.json` | Encabezados de seguridad para Azure Static Web Apps |

## Reglas

1. Nada de `onclick="..."` ni `style="..."` en el HTML: los botones usan `data-action` y los estilos, clases.
2. Datos de personas o del servidor siempre con `textContent` (o `el()` de `utils/dom.js`), nunca con `innerHTML`.
3. Ningún secreto en estos archivos: cualquiera los puede leer.
4. Bibliotecas y tipografías en `assets/`, no desde otros sitios.

## Códigos sin cobro (prueba)

Los genera Pamela en la app (Estudio → Cortesías). Todos son únicos y de **un solo uso**.

| Tipo | Formato | Cuándo sirve |
| --- | --- | --- |
| Ligado a una clienta | `CHK-XXXX` | Solo si en el paso 3 escribe el **mismo celular y el mismo correo** |
| Independiente | `CHK-XXXX-XXXX` | Para cualquier persona; no revisa ningún dato (ej. sorteos) |

Códigos de prueba en `dev/demo-data.js`: `CHK-AAAA` (Alejandro), `CHK-7Q4M` (Mariana López,
mariana.lopez@gmail.com / 55 8765 4321) y `CHK-H3RT-9KWP` (independiente). Para volver a
usarlos borra `ccs_demo_used_waivers` en el localStorage del navegador.

## Imágenes de Chucky en la reserva

- `assets/img/Chuckys_Knife.png` → ícono cada vez que se elige algo (artista, horario).
- `assets/img/Completed.png` → paso 5, imagen fija (se ve mientras carga el video, si falla o con "reducir movimiento").
- `assets/video/Completed.webm` y `Completed.mp4` → paso 5, Chucky animado en loop ida y vuelta
  (WebM con transparencia para Chrome/Android; MP4 color + máscara para iPhone/Safari, igual que Chucky_Runner).
- `assets/video/Pamela_Leon.webm` y `Pamela_Leon.mp4` → frente animado de la card de Pamela (mismo método);
  `assets/img/Pamela_Leon_card.png` es su imagen fija con fondo transparente. Se configura en `animation` de cada
  artista en `dev/demo-data.js` (en la nube vendrá del servidor). La lógica común está en `js/utils/alpha-video.js`.

Si todavía no están, la página usa ✓ y el círculo verde para que nunca se vea una imagen rota.

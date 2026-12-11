/**
 * receipt-pdf.js — Comprobante en PDF (tamaño A5).
 *
 * jsPDF vive en assets/vendor (descargado, no desde un CDN) y se carga solo cuando
 * la clienta pide el comprobante: la página inicial pesa menos y la CSP puede
 * quedarse en script-src 'self'.
 */
import { state, depositText } from './state.js';
import { showActionMsg } from './payment.js';
import { longDate } from '../utils/format.js';

const PDF_W = 148, PDF_H = 210, PDF_FOOT_Y = 188, PDF_MAX_Y = 182;
let jsPdfPromise = null;

/** Carga assets/vendor/jspdf.umd.min.js una sola vez */
function loadJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!jsPdfPromise) {
    jsPdfPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'assets/vendor/jspdf.umd.min.js';
      s.onload = () => (window.jspdf ? resolve(window.jspdf) : reject(new Error('NO_JSPDF')));
      s.onerror = () => { jsPdfPromise = null; reject(new Error('NO_JSPDF')); };
      document.head.append(s);
    });
  }
  return jsPdfPromise;
}

/**
 * pdfText — Las fuentes estándar de jsPDF solo cubren Latin-1: emojis, ✓ o ™
 * saldrían como basura. Se cambian por equivalentes o se quitan.
 */
function pdfText(v) {
  return String(v == null ? '' : v)
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\x20-\x7E -ÿ\n]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim();
}

/** Dibuja la imagen en un canvas y la exporta a JPEG (lado mayor máx. 2000 px) */
function imageForPDF(file) {
  return new Promise(res => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const MAX = 2000;
      let w = img.naturalWidth, h = img.naturalHeight;
      const s = Math.min(1, MAX / Math.max(w, h));
      w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const cx = c.getContext('2d');
      cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, h);
      cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      cx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      res({ data: c.toDataURL('image/jpeg', 0.92), w, h, name: file.name });
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}

function pdfPageBg(doc, title) {
  doc.setFillColor(255, 248, 220); doc.rect(0, 0, PDF_W, PDF_H, 'F');
  doc.setFillColor(200, 17, 26); doc.rect(0, 0, PDF_W, 16, 'F');
  doc.setTextColor(255, 215, 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  doc.text(pdfText(title), PDF_W / 2, 10.5, { align: 'center' });
}

function addPDFFooter(doc) {
  const total = doc.internal.getNumberOfPages();
  for (let pg = 1; pg <= total; pg++) {
    doc.setPage(pg);
    doc.setFillColor(200, 17, 26); doc.rect(0, PDF_FOOT_Y, PDF_W, PDF_H - PDF_FOOT_Y, 'F');
    doc.setTextColor(255, 215, 0); doc.setFontSize(7); doc.setFont('helvetica', 'normal');
    doc.text(pdfText('Av. Clavería 180-2nd, Clavería, Azcapotzalco, CDMX · (+52) 2298602148'), PDF_W / 2, 196, { align: 'center' });
    doc.text(pdfText('IG @chuckyscharm.nails · TikTok @chuckyscharm_nails · BATTERIES INCLUDED'), PDF_W / 2, 201.5, { align: 'center' });
    doc.setFontSize(6); doc.text('Página ' + pg + ' de ' + total, PDF_W / 2, 206.5, { align: 'center' });
  }
}

export async function downloadPDF() {
  if (!state.paymentDone) { showActionMsg('El comprobante está disponible después de confirmar la cita.'); return; }
  const b = state.booking;
  try {
    showActionMsg('Generando comprobante...');
    const { jsPDF } = await loadJsPdf();
    const doc = new jsPDF({ unit: 'mm', format: 'a5', compress: true });

    // Encabezado
    doc.setFillColor(255, 248, 220); doc.rect(0, 0, PDF_W, PDF_H, 'F');
    doc.setFillColor(200, 17, 26); doc.rect(0, 0, PDF_W, 22, 'F');
    doc.setTextColor(255, 215, 0); doc.setFontSize(14); doc.setFont('helvetica', 'bold');
    const brand = "Chucky's Charm Studio";
    doc.text(brand, PDF_W / 2, 13, { align: 'center' });
    doc.setFontSize(6); doc.text('TM', PDF_W / 2 + doc.getTextWidth(brand) * 14 / 6 / 2 + 0.8, 10);
    doc.setFillColor(255, 215, 0); doc.rect(0, 22, PDF_W, 8, 'F');
    doc.setTextColor(139, 0, 0); doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.text('COMPROBANTE DE CITA · HOME STUDIO · PERSONALIZE YOUR NAILS', PDF_W / 2, 27, { align: 'center' });
    doc.setTextColor(200, 17, 26); doc.setFontSize(16); doc.setFont('helvetica', 'bold');
    doc.text('Cita Confirmada', PDF_W / 2, 44, { align: 'center' });
    doc.setFillColor(200, 17, 26); doc.roundedRect(44, 48, 60, 10, 2, 2, 'F');
    doc.setTextColor(255, 215, 0); doc.setFontSize(9);
    doc.text(pdfText('Folio: ' + b.folio), PDF_W / 2, 54.6, { align: 'center' });

    // Tabla de datos
    const rows = [
      ['Clienta', b.nombre + ' ' + b.apellido],
      ['Artista', b.manicurista ? b.manicurista.name : '-'],
      ['Servicio', b.servicioLabel || 'N/D'],
      ['Fecha', longDate(b.date)],
      ['Horario', b.slot.label],
      ['Correo', b.email],
      ['Teléfono', b.tel],
      ['Anticipo', b.waiverCode ? 'Cubierto con código ' + b.waiverCode : depositText() + ' - PAGADO'],
      ['Notas', b.notas || 'Sin notas adicionales'],
      ['Imágenes', state.uploadedFiles.length ? state.uploadedFiles.length + ' imagen(es) de referencia en las páginas siguientes' : 'Sin imágenes de referencia']
    ];
    const LH = 4.2, PAD = 3.6, VAL_X = 52, VAL_W = PDF_W - 10 - VAL_X - 4;
    let y = 64;
    doc.setFontSize(8);
    rows.forEach(([k, v], i) => {
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(pdfText(v) || '-', VAL_W);
      const h = Math.max(8, lines.length * LH + PAD);
      if (y + h > PDF_MAX_Y) { doc.addPage(); pdfPageBg(doc, 'Comprobante de cita · ' + b.folio); y = 24; }
      if (i % 2 === 0) doc.setFillColor(255, 248, 220); else doc.setFillColor(245, 240, 225);
      doc.rect(10, y, PDF_W - 20, h, 'F');
      doc.setTextColor(139, 0, 0); doc.setFont('helvetica', 'bold');
      doc.text(pdfText(k) + ':', 14, y + 5.3);
      doc.setTextColor(26, 26, 26); doc.setFont('helvetica', 'normal');
      doc.text(lines, VAL_X, y + 5.3, { lineHeightFactor: 1.5 });
      y += h;
    });

    // Imágenes: una por página
    if (state.uploadedFiles.length > 0) {
      const imgs = (await Promise.all(state.uploadedFiles.map(imageForPDF))).filter(Boolean);
      const BOX_X = 10, BOX_Y = 24, BOX_W = PDF_W - 20, BOX_H = PDF_MAX_Y - BOX_Y - 8;
      imgs.forEach((im, idx) => {
        doc.addPage();
        pdfPageBg(doc, 'Imagen de referencia ' + (idx + 1) + ' de ' + imgs.length + ' · ' + b.folio);
        const r = Math.min(BOX_W / im.w, BOX_H / im.h);
        const w = im.w * r, h = im.h * r;
        const x = BOX_X + (BOX_W - w) / 2, iy = BOX_Y + (BOX_H - h) / 2;
        doc.setFillColor(255, 255, 255); doc.rect(x - 1.5, iy - 1.5, w + 3, h + 3, 'F');
        doc.setDrawColor(200, 17, 26); doc.setLineWidth(0.4); doc.rect(x - 1.5, iy - 1.5, w + 3, h + 3, 'S');
        doc.addImage(im.data, 'JPEG', x, iy, w, h, 'ref' + idx, 'NONE');
        doc.setTextColor(102, 102, 102); doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
        const cap = doc.splitTextToSize(pdfText(im.name) || ('imagen ' + (idx + 1)), BOX_W)[0];
        doc.text(cap, PDF_W / 2, iy + h + 6, { align: 'center' });
      });
      if (imgs.length < state.uploadedFiles.length) showActionMsg('Algunas imágenes no se pudieron leer y se omitieron.');
    }

    addPDFFooter(doc);
    doc.save('comprobante_' + b.folio + '.pdf');
    showActionMsg('¡Comprobante descargado!');
  } catch (e) {
    console.error(e);
    showActionMsg('No se pudo generar el PDF. Intenta de nuevo.');
  }
}

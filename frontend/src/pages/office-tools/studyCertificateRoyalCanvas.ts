import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf';
import { getPhotoUrl } from '../../utils/photo';

// TRUE 300 DPI A4 Portrait Canvas (Zero Quality Loss!)
export const STUDY_CERT_CW = 2480;
export const STUDY_CERT_CH = 3508;

const px = (xPct: number) => (xPct / 100) * STUDY_CERT_CW;
const py = (yPct: number) => (yPct / 100) * STUDY_CERT_CH;

const NAVY = '#082567';
const INK = '#0F172A';
const GOLD = '#C5962B';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", Arial, Helvetica, sans-serif';

const TEMPLATE_SRC = '/study-cert-royal-template.jpg?v=1';

// Module-level cache so Bulk ZIP decodes the template image only once
let cachedTemplatePromise: Promise<HTMLImageElement | null> | null = null;

export interface RoyalStudyCertData {
  admissionNo: string;
  udiseCode?: string;
  studentName: string;
  fatherName: string;
  dob: string;
  gender?: string;
  conduct: string;
  academicRows: Array<{ year: string; className: string; remarks: string }>;
  place?: string;
  date: string;
  qrValue: string;
  useErpSignature?: boolean;
  principalSignatureUrl?: string;
  /** Optional vertical fine-tune nudge in % of page height */
  offsetY?: number;
}

const loadImage = (src: string, withCors = true): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (withCors && !src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => resolve(null), 6000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });

const getTemplateImage = (): Promise<HTMLImageElement | null> => {
  if (!cachedTemplatePromise) {
    cachedTemplatePromise = loadImage(TEMPLATE_SRC, true).then((img) => {
      if (!img) cachedTemplatePromise = null;
      return img;
    });
  }
  return cachedTemplatePromise;
};

async function renderQrToImage(value: string, sizePx: number): Promise<HTMLImageElement | null> {
  try {
    const svgMarkup = renderToStaticMarkup(
      React.createElement(QRCodeSVG, {
        value: value || 'JY-SCHOOL',
        size: sizePx,
        level: 'M',
        bgColor: '#FFFFFF',
        fgColor: '#0F172A',
        marginSize: 1,
      })
    );
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
    return await loadImage(encoded, false);
  } catch {
    return null;
  }
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  fontBuilder: (size: number) => string,
  baseSize: number,
  minSize: number
): number {
  let size = baseSize;
  ctx.font = fontBuilder(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = fontBuilder(size);
  }
  return size;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderRoyalStudyCertCanvas(
  canvas: HTMLCanvasElement,
  data: RoyalStudyCertData
): Promise<boolean> {
  canvas.width = STUDY_CERT_CW;
  canvas.height = STUDY_CERT_CH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, STUDY_CERT_CW, STUDY_CERT_CH);

  const template = await getTemplateImage();
  if (!template) return false;

  ctx.drawImage(template, 0, 0, STUDY_CERT_CW, STUDY_CERT_CH);

  const dy = data.offsetY || 0;
  const ty = (yPct: number) => py(yPct + dy);

  ctx.textBaseline = 'alphabetic';

  // ── 1. Admission No. pill value (left) ──
  if (data.admissionNo) {
    const admMaxW = px(18.6);
    fitText(ctx, data.admissionNo, admMaxW, (s) => `700 ${s}px ${SANS}`, 44, 28);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(data.admissionNo, px(30.6), ty(30.35));
  }

  // ── 2. UDISE pill value override (right) ──
  if (data.udiseCode && data.udiseCode.trim() && data.udiseCode.trim() !== '2811700190') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(80.6), ty(28.9), px(12.8), py(2.0));
    fitText(ctx, data.udiseCode.trim(), px(12.2), (s) => `700 ${s}px ${SANS}`, 42, 26);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(data.udiseCode.trim(), px(87.0), ty(30.35));
  }

  // ── 3. Student Name on Line 1 underline (Mr. / Ms. _______ , S/o / D/o) ──
  if (data.studentName) {
    const nameText = data.studentName.toUpperCase();
    fitText(ctx, nameText, px(44.2), (s) => `italic 700 ${s}px ${SERIF}`, 54, 30);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(nameText, px(58.4), ty(35.65));
  }

  // ── 4. Father's Name on Line 2 underline (_______ is / was a bonafide) ──
  if (data.fatherName) {
    const fText = data.fatherName.toUpperCase();
    fitText(ctx, fText, px(35.4), (s) => `italic 700 ${s}px ${SERIF}`, 50, 28);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(fText, px(24.3), ty(38.65));
  }

  // ── 5. Date of Birth on Line 3 underline ──
  if (data.dob) {
    fitText(ctx, data.dob, px(24.5), (s) => `italic 700 ${s}px ${SERIF}`, 48, 28);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(data.dob, px(32.8), ty(41.65));
  }

  // ── 6. Conduct highlight underline on printed "Excellent / Good / Satisfactory" ──
  const condLower = String(data.conduct || '').toLowerCase();
  let hlX1 = 0;
  let hlX2 = 0;
  if (condLower.includes('excel')) {
    hlX1 = 23.6;
    hlX2 = 32.7;
  } else if (condLower.includes('good')) {
    hlX1 = 34.4;
    hlX2 = 39.4;
  } else if (condLower.includes('satis')) {
    hlX1 = 41.0;
    hlX2 = 53.0;
  }
  if (hlX2 > hlX1) {
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px(hlX1), ty(48.6));
    ctx.lineTo(px(hlX2), ty(48.6));
    ctx.stroke();
    ctx.restore();
  }

  // ── 7. Academic Register Table ──
  const rows = data.academicRows || [];
  if (rows.length <= 3) {
    // Draw directly inside the 3 exact printed rounded rows!
    const rowCentersY = [65.18, 67.68, 70.20];
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    rows.forEach((row, idx) => {
      const cy = ty(rowCentersY[idx]);
      ctx.fillStyle = INK;
      ctx.font = `700 44px ${SANS}`;
      ctx.fillText(String(idx + 1), px(9.2), cy);

      fitText(ctx, row.year || '', px(28.0), (s) => `700 ${s}px ${SANS}`, 44, 28);
      ctx.fillStyle = NAVY;
      ctx.fillText(row.year || '', px(28.1), cy);

      fitText(ctx, row.className || '', px(18.0), (s) => `700 ${s}px ${SANS}`, 44, 28);
      ctx.fillStyle = INK;
      ctx.fillText(row.className || '', px(53.25), cy);

      fitText(ctx, row.remarks || '', px(29.0), (s) => `600 ${s}px ${SANS}`, 42, 26);
      ctx.fillStyle = '#1E293B';
      ctx.fillText(row.remarks || '', px(78.85), cy);
    });
  } else {
    // 4+ rows: cleanly cover printed 3-row table & draw dynamic matching navy-gold rounded table
    const tx = px(5.4);
    const tyTop = ty(60.3);
    const tw = px(89.2);
    const th = py(11.6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx - 6, tyTop - 6, tw + 12, th + 12);

    const headerH = py(3.2);
    const bodyRowH = (th - headerH) / rows.length;
    const cols = [0, px(7.4), px(37.8), px(57.7), tw];
    const headers = ['Sl.\nNo.', 'ACADEMIC YEAR', 'CLASS', 'REMARKS'];

    ctx.save();
    drawRoundedRect(ctx, tx, tyTop, tw, th, 28);
    ctx.clip();

    // Header fill
    ctx.fillStyle = NAVY;
    ctx.fillRect(tx, tyTop, tw, headerH);
    ctx.fillStyle = GOLD;
    ctx.fillRect(tx, tyTop + headerH - 6, tw, 6);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    headers.forEach((h, i) => {
      const cx = tx + (cols[i] + cols[i + 1]) / 2;
      if (h.includes('\n')) {
        const lines = h.split('\n');
        ctx.font = `700 32px ${SERIF}`;
        ctx.fillText(lines[0], cx, tyTop + headerH * 0.36);
        ctx.fillText(lines[1], cx, tyTop + headerH * 0.68);
      } else {
        ctx.font = `700 36px ${SERIF}`;
        ctx.fillText(h, cx, tyTop + headerH / 2);
      }
    });

    // Body rows
    rows.forEach((row, rIdx) => {
      const ry = tyTop + headerH + rIdx * bodyRowH;
      if (rIdx > 0) {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, ry);
        ctx.lineTo(tx + tw, ry);
        ctx.stroke();
      }
      const cy = ry + bodyRowH / 2;
      const vals = [String(rIdx + 1), row.year || '', row.className || '', row.remarks || ''];
      vals.forEach((v, cIdx) => {
        const cx = tx + (cols[cIdx] + cols[cIdx + 1]) / 2;
        const maxW = cols[cIdx + 1] - cols[cIdx] - 24;
        fitText(ctx, v, maxW, (s) => `700 ${s}px ${SANS}`, Math.min(40, bodyRowH * 0.45), 20);
        ctx.fillStyle = cIdx === 1 ? NAVY : INK;
        ctx.fillText(v, cx, cy);
      });
    });

    // Vertical column dividers
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.5;
    for (let c = 1; c < cols.length - 1; c++) {
      ctx.beginPath();
      ctx.moveTo(tx + cols[c], tyTop);
      ctx.lineTo(tx + cols[c], tyTop + th);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#8C6B23';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, tx, tyTop, tw, th, 28);
    ctx.stroke();
  }

  ctx.textBaseline = 'alphabetic';

  // ── 8. Footer Left: Place override & Date ──
  if (data.place && data.place.trim() && data.place.trim().toLowerCase() !== 'narasannapeta') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(15.2), ty(86.9), px(20.0), py(2.6));
    fitText(ctx, data.place.trim(), px(19.0), (s) => `700 ${s}px ${SANS}`, 42, 26);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(data.place.trim(), px(15.8), ty(88.9));
  }

  if (data.date) {
    fitText(ctx, data.date, px(16.5), (s) => `700 ${s}px ${SANS}`, 42, 26);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(data.date, px(24.3), ty(91.15));
  }

  // ── 9. Footer Center: Real Local Scannable QR Code (masks dummy QR cleanly) ──
  const qrImg = await renderQrToImage(data.qrValue, 320);
  if (qrImg) {
    const qx = px(41.1);
    const qy = ty(85.0);
    const qw = px(13.0);
    const qh = py(7.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qx, qy, qw, qh);
    const side = Math.min(qw, qh) * 0.94;
    ctx.drawImage(qrImg, qx + (qw - side) / 2, qy + (qh - side) / 2, side, side);
  }

  // ── 10. Optional ERP Principal Signature Override ──
  if (data.useErpSignature && data.principalSignatureUrl) {
    const sigImg = await loadImage(getPhotoUrl(data.principalSignatureUrl), true);
    if (sigImg) {
      const sx = px(68.0);
      const sy = ty(78.0);
      const sw = px(22.0);
      const sh = py(6.8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(sx, sy, sw, sh);
      const ratio = Math.min(sw / sigImg.width, sh / sigImg.height);
      const dw = sigImg.width * ratio;
      const dh = sigImg.height * ratio;
      ctx.drawImage(sigImg, sx + (sw - dw) / 2, sy + (sh - dh) / 2, dw, dh);
    }
  }

  return true;
}

export async function generateRoyalStudyCertPdfBlob(
  data: RoyalStudyCertData
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  const ok = await renderRoyalStudyCertCanvas(canvas, data);
  if (!ok) return null;
  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  return pdf.output('blob');
}

export function printRoyalStudyCertDataUrls(urls: string[], title = 'Study & Conduct Certificate') {
  if (!urls.length) return;
  const existing = document.getElementById('royal-study-print-iframe');
  if (existing) existing.remove();
  const iframe = document.createElement('iframe');
  iframe.id = 'royal-study-print-iframe';
  iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  const pages = urls
    .map(
      (u) =>
        `<div class="p"><img src="${u}" style="width:210mm;height:297mm;display:block;object-fit:fill;" /></div>`
    )
    .join('');
  doc.open();
  doc.write(`<!doctype html><html><head><title>${title}</title><style>@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:#fff}.p{page-break-after:always;width:210mm;height:297mm;overflow:hidden}.p:last-child{page-break-after:auto}</style></head><body>${pages}</body></html>`);
  doc.close();
  const imgs = Array.from(doc.querySelectorAll('img'));
  Promise.all(
    imgs.map((img) =>
      img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
    )
  ).then(() => {
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 150);
  });
}

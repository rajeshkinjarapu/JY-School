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
  relationPhrase?: string;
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
    fitText(ctx, data.admissionNo, admMaxW, (s) => `700 ${s}px ${SANS}`, 44, 26);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(data.admissionNo, px(30.6), ty(30.25));
  }

  // ── 2. UDISE pill value override (right) ──
  if (data.udiseCode && data.udiseCode.trim() && data.udiseCode.trim() !== '2811700190') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(80.6), ty(28.9), px(12.8), py(2.0));
    fitText(ctx, data.udiseCode.trim(), px(12.2), (s) => `700 ${s}px ${SANS}`, 42, 24);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(data.udiseCode.trim(), px(87.0), ty(30.25));
  }

  // ── 3–5. Hybrid Fixed-Size Word-Wrap Paragraph 1 (NEVER shrinks font size!) ──
  {
    const paraLeft = px(6.1);
    const paraRight = px(93.9);
    const paraWidth = paraRight - paraLeft;
    const firstIndent = px(6.8);
    const fontSize = 46; // Locked uniform size for every student (short or long!)
    const lineHeight = py(2.98);

    // Mask ONLY Paragraph 1 inside the original artwork cleanly
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(5.4), ty(33.4), px(89.2), py(9.9));

    const relRaw = String(data.relationPhrase || '').toUpperCase();
    const gRaw = String(data.gender || '').toUpperCase();
    const isFemale = gRaw.startsWith('F') || gRaw === 'GIRL' || relRaw.includes('D/O') && !relRaw.includes('S/O');
    const isMale = gRaw.startsWith('M') || gRaw === 'BOY' || relRaw.includes('S/O') && !relRaw.includes('D/O');
    const honorific = isFemale ? 'Ms.' : isMale ? 'Mr.' : 'Mr. / Ms.';
    const relation = isFemale ? 'D/o' : isMale ? 'S/o' : 'S/o / D/o';

    const sName = data.studentName ? data.studentName.trim().toUpperCase() : '________________________';
    const fName = data.fatherName ? data.fatherName.trim().toUpperCase() : '________________________';
    const dobText = data.dob ? data.dob.trim() : '____________';

    interface WordTok {
      text: string;
      bold?: boolean;
      underline?: boolean;
      color?: string;
      noSpaceAfter?: boolean;
    }

    const pushWords = (arr: WordTok[], phrase: string, opts: Omit<WordTok, 'text'> = {}) => {
      const parts = phrase.split(/\s+/).filter(Boolean);
      parts.forEach((p, idx) => {
        arr.push({
          text: p,
          ...opts,
          noSpaceAfter: idx === parts.length - 1 ? opts.noSpaceAfter : false,
        });
      });
    };

    const tokens: WordTok[] = [];
    pushWords(tokens, 'This is to certify that', { color: INK });
    pushWords(tokens, honorific, { bold: true, color: INK });
    pushWords(tokens, sName, { bold: true, underline: true, color: NAVY, noSpaceAfter: true });
    tokens.push({ text: ',', color: INK });
    pushWords(tokens, relation, { bold: true, color: INK });
    pushWords(tokens, fName, { bold: true, underline: true, color: NAVY, noSpaceAfter: true });
    tokens.push({ text: ',', color: INK });
    pushWords(tokens, 'is / was a bonafide student of this institution with Date of Birth', { color: INK });
    pushWords(tokens, dobText, { bold: true, underline: true, color: NAVY, noSpaceAfter: true });
    tokens.push({ text: '.', color: INK });

    const measureTok = (tok: WordTok) => {
      ctx.font = `italic ${tok.bold ? '700' : '400'} ${fontSize}px ${SERIF}`;
      return ctx.measureText(tok.text).width;
    };
    ctx.font = `italic 400 ${fontSize}px ${SERIF}`;
    const spaceW = ctx.measureText(' ').width;

    // Wrap into lines (fixed font size!)
    const lines: WordTok[][] = [];
    let currentLine: WordTok[] = [];
    let currentW = firstIndent;

    for (const tok of tokens) {
      const w = measureTok(tok);
      const prev = currentLine[currentLine.length - 1];
      const gap = prev && !prev.noSpaceAfter ? spaceW : 0;
      if (currentLine.length > 0 && currentW + gap + w > paraWidth) {
        lines.push(currentLine);
        currentLine = [tok];
        currentW = w;
      } else {
        currentLine.push(tok);
        currentW += gap + w;
      }
    }
    if (currentLine.length > 0) lines.push(currentLine);

    // Draw lines cleanly with natural underline spans beneath Name, Father & DOB
    const startY = ty(35.35);
    const activeLineHeight = lines.length >= 4 ? py(2.60) : lineHeight;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    lines.forEach((line, lIdx) => {
      const baselineY = startY + lIdx * activeLineHeight;
      const isLastLine = lIdx === lines.length - 1;
      const baseX = lIdx === 0 ? paraLeft + firstIndent : paraLeft;
      const availW = paraRight - baseX;

      let textTotalW = 0;
      let spaceCount = 0;
      line.forEach((tok, i) => {
        textTotalW += measureTok(tok);
        if (i < line.length - 1 && !tok.noSpaceAfter) spaceCount++;
      });

      const extraSpace =
        !isLastLine && spaceCount >= 3
          ? Math.min(spaceW * 0.9, Math.max(0, (availW - textTotalW - spaceCount * spaceW) / spaceCount))
          : 0;
      const effectiveGap = spaceW + extraSpace;

      let x = baseX;
      line.forEach((tok, i) => {
        const w = measureTok(tok);
        ctx.font = `italic ${tok.bold ? '700' : '400'} ${fontSize}px ${SERIF}`;
        ctx.fillStyle = tok.color || INK;
        ctx.fillText(tok.text, x, baselineY);

        if (tok.underline) {
          const nextTok = line[i + 1];
          const bridgeNext = Boolean(nextTok && nextTok.underline && !tok.noSpaceAfter);
          const uEnd = x + w + (bridgeNext ? effectiveGap : 0);
          ctx.save();
          ctx.strokeStyle = NAVY;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(x - 2, baselineY + 8);
          ctx.lineTo(uEnd + 2, baselineY + 8);
          ctx.stroke();
          ctx.restore();
        }

        x += w + (i < line.length - 1 && !tok.noSpaceAfter ? effectiveGap : 0);
      });
    });
  }

  // ── 6. Conduct highlight underline on printed "Excellent / Good / Satisfactory" ──
  const condLower = String(data.conduct || '').toLowerCase();
  let hlX1 = 0;
  let hlX2 = 0;
  if (condLower.includes('excel')) {
    hlX1 = 16.4;
    hlX2 = 24.8;
  } else if (condLower.includes('good')) {
    hlX1 = 26.8;
    hlX2 = 31.4;
  } else if (condLower.includes('satis')) {
    hlX1 = 33.3;
    hlX2 = 44.4;
  }
  if (hlX2 > hlX1) {
    ctx.save();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px(hlX1), ty(48.15));
    ctx.lineTo(px(hlX2), ty(48.15));
    ctx.stroke();
    ctx.restore();
  }

  // ── 7. Academic Register Table ──
  const rows = data.academicRows || [];
  if (rows.length <= 3) {
    // Draw dead-center vertically inside the 3 exact printed rounded rows!
    const rowCentersY = [65.98, 68.52, 71.08];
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
    ctx.fillText(data.date, px(24.3), ty(90.85));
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

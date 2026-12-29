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
const SERIF = '"Times New Roman", "Liberation Serif", Georgia, serif';
const SANS = '"Segoe UI", Arial, Helvetica, sans-serif';

const TEMPLATE_SRC = '/study-cert-royal-template.jpg?v=2';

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
  useErpLogo?: boolean;
  schoolLogoUrl?: string;
  /** Live rendered <QRCodeCanvas /> element for guaranteed 0ms QR drawing */
  qrCanvasEl?: HTMLCanvasElement | null;
  showQr?: boolean;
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
  // Attempt 1: Local SVG via qrcode.react (with explicit xmlns for strict Chromium decoding)
  try {
    let svgMarkup = renderToStaticMarkup(
      React.createElement(QRCodeSVG, {
        value: value || 'JY-SCHOOL',
        size: sizePx,
        level: 'M',
        bgColor: '#FFFFFF',
        fgColor: '#0F172A',
        marginSize: 2,
      })
    );
    if (svgMarkup && svgMarkup.includes('<svg')) {
      if (!svgMarkup.includes('xmlns=')) {
        svgMarkup = svgMarkup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const img = await loadImage(blobUrl, false);
      URL.revokeObjectURL(blobUrl);
      if (img) return img;
    }
  } catch {
    // Fall through to remote fallback
  }
  // Attempt 2: Guaranteed raster QR fallback (used only if local SVG fails in headless/bulk mode)
  return await loadImage(
    `https://api.qrserver.com/v1/create-qr-code/?size=${sizePx}x${sizePx}&margin=6&data=${encodeURIComponent(value || 'JY-SCHOOL')}`,
    true
  );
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
  const shouldShowQr = data.showQr !== false;
  const hasDirectQrCanvas = Boolean(shouldShowQr && data.qrCanvasEl && data.qrCanvasEl.width > 0);
  // Pre-load all async assets FIRST so we never partially draw or race on the visible canvas!
  const [template, qrImg, sigImg, logoImg] = await Promise.all([
    getTemplateImage(),
    shouldShowQr && !hasDirectQrCanvas ? renderQrToImage(data.qrValue, 320) : Promise.resolve(null),
    data.useErpSignature && data.principalSignatureUrl
      ? loadImage(getPhotoUrl(data.principalSignatureUrl), true)
      : Promise.resolve(null),
    data.useErpLogo
      ? loadImage(getPhotoUrl(data.schoolLogoUrl || '/logo.png'), true)
      : Promise.resolve(null),
  ]);
  if (!template) return false;

  // Render onto an offscreen canvas and blit atomically (zero ghost/double text!)
  const work = document.createElement('canvas');
  work.width = STUDY_CERT_CW;
  work.height = STUDY_CERT_CH;
  const ctx = work.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, STUDY_CERT_CW, STUDY_CERT_CH);
  ctx.drawImage(template, 0, 0, STUDY_CERT_CW, STUDY_CERT_CH);

  const dy = data.offsetY || 0;
  const ty = (yPct: number) => py(yPct + dy);

  ctx.textBaseline = 'alphabetic';

  // ── 0. Template v2 already embeds the crisp official SJY HIGH SCHOOL logo! ──

  // ── 1. Admission No. pill value (left — matching bold SERIF label baseline & size!) ──
  if (data.admissionNo) {
    const admMaxW = px(18.0);
    fitText(ctx, data.admissionNo, admMaxW, (s) => `700 ${s}px ${SERIF}`, 50, 26);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'center';
    ctx.fillText(data.admissionNo, px(29.8), ty(30.42));
  }

  // ── 2. UDISE pill value override (right — preserves ":" and matches exact baseline!) ──
  if (data.udiseCode && data.udiseCode.trim() && data.udiseCode.trim() !== '2811700190') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(81.5), ty(28.9), px(12.2), py(2.1));
    fitText(ctx, data.udiseCode.trim(), px(11.8), (s) => `700 ${s}px ${SERIF}`, 49, 24);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(data.udiseCode.trim(), px(87.4), ty(30.42));
  }

  // ── 3–7. Unified Full-Body Serif Word-Wrap Engine + Dynamic Royal Navy/Gold Table ──
  // Renders ALL 3 paragraphs + expandable table in identical matching serif font,
  // with a locked uniform font size that NEVER shrinks for long student names!
  {
    const paraLeft = px(5.8);
    const paraRight = px(94.2);
    const paraWidth = paraRight - paraLeft;
    const firstIndent = px(6.5);
    const fontSize = 52; // Larger, uniform locked royal serif size
    const lineHeight = py(2.85);
    const paraGap = py(1.30);

    // Cleanly keep the blank canvas white only around the body/table zone
    // (Template v2 has blank body + clean white margins!)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(px(5.1), ty(32.9), px(89.8), py(26.2));

    // Centered ultra-light security watermark behind ALL body text & table rows!
    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.045;
      const wmSize = Math.min(px(46.0), py(32.5));
      const wmRatio = Math.min(wmSize / logoImg.width, wmSize / logoImg.height);
      const wmw = logoImg.width * wmRatio;
      const wmh = logoImg.height * wmRatio;
      ctx.drawImage(logoImg, px(50.0) - wmw / 2, ty(53.0) - wmh / 2, wmw, wmh);
      ctx.restore();
    }

    const relRaw = String(data.relationPhrase || '').toUpperCase();
    const gRaw = String(data.gender || '').toUpperCase();
    const isFemale =
      gRaw.startsWith('F') || gRaw === 'GIRL' || (relRaw.includes('D/O') && !relRaw.includes('S/O'));
    const isMale =
      gRaw.startsWith('M') || gRaw === 'BOY' || (relRaw.includes('S/O') && !relRaw.includes('D/O'));
    const honorific = isFemale ? 'Ms.' : isMale ? 'Mr.' : 'Mr. / Ms.';
    const relation = isFemale ? 'D/o' : isMale ? 'S/o' : 'S/o / D/o';
    const pronoun = isFemale ? 'She' : isMale ? 'He' : 'He / She';

    const sName = data.studentName
      ? data.studentName.trim().toUpperCase()
      : '________________________';
    const fName = data.fatherName
      ? data.fatherName.trim().toUpperCase()
      : '________________________';
    const dobText = data.dob ? data.dob.trim() : '____________';
    const conductWord = (data.conduct || 'Excellent').trim();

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

    const measureTok = (tok: WordTok) => {
      ctx.font = `italic ${tok.bold ? '700' : '400'} ${fontSize}px ${SERIF}`;
      return ctx.measureText(tok.text).width;
    };

    ctx.font = `italic 400 ${fontSize}px ${SERIF}`;
    const spaceW = ctx.measureText(' ').width;

    const layoutParagraph = (tokens: WordTok[]): WordTok[][] => {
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
      return lines;
    };

    const drawParagraphLines = (lines: WordTok[][], startBaselineY: number, lh: number): number => {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      lines.forEach((line, lIdx) => {
        const baselineY = startBaselineY + lIdx * lh;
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
            ? Math.min(spaceW * 0.95, Math.max(0, (availW - textTotalW - spaceCount * spaceW) / spaceCount))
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
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(x - 2, baselineY + 8);
            ctx.lineTo(uEnd + 2, baselineY + 8);
            ctx.stroke();
            ctx.restore();
          }

          x += w + (i < line.length - 1 && !tok.noSpaceAfter ? effectiveGap : 0);
        });
      });

      return startBaselineY + lines.length * lh;
    };

    // Build all 3 paragraphs identically in matching royal serif
    const p1Tokens: WordTok[] = [];
    pushWords(p1Tokens, 'This is to certify that', { color: INK });
    pushWords(p1Tokens, honorific, { bold: true, color: INK });
    pushWords(p1Tokens, sName, { bold: true, underline: true, color: NAVY, noSpaceAfter: true });
    p1Tokens.push({ text: ',', color: INK });
    pushWords(p1Tokens, relation, { bold: true, color: INK });
    pushWords(p1Tokens, fName, { bold: true, underline: true, color: NAVY, noSpaceAfter: true });
    p1Tokens.push({ text: ',', color: INK });
    pushWords(p1Tokens, 'is / was a bonafide student of this institution with Date of Birth', { color: INK });
    pushWords(p1Tokens, dobText, { bold: true, underline: true, color: NAVY, noSpaceAfter: true });
    p1Tokens.push({ text: '.', color: INK });

    const p2Tokens: WordTok[] = [];
    pushWords(
      p2Tokens,
      'During the period of study, the student’s conduct, character, discipline, and behavior were found to be',
      { color: INK }
    );
    pushWords(p2Tokens, conductWord, { bold: true, color: NAVY, noSpaceAfter: true });
    p2Tokens.push({ text: '.', color: INK });
    pushWords(
      p2Tokens,
      `${pronoun} consistently maintained good moral values and complied with the rules and regulations of the institution.`,
      { color: INK }
    );

    const p3Tokens: WordTok[] = [];
    pushWords(
      p3Tokens,
      `${pronoun} studied the following classes during the academic years noted below, as recorded in the school register.`,
      { color: INK }
    );

    const p1Lines = layoutParagraph(p1Tokens);
    const p2Lines = layoutParagraph(p2Tokens);
    const p3Lines = layoutParagraph(p3Tokens);

    const totalParaLines = p1Lines.length + p2Lines.length + p3Lines.length;
    const activeLH = totalParaLines >= 10 ? py(2.58) : lineHeight;
    const activeGap = totalParaLines >= 10 ? py(0.95) : paraGap;

    let cursorY = ty(35.35);
    cursorY = drawParagraphLines(p1Lines, cursorY, activeLH);
    cursorY += activeGap;
    cursorY = drawParagraphLines(p2Lines, cursorY, activeLH);
    cursorY += activeGap;
    cursorY = drawParagraphLines(p3Lines, cursorY, activeLH);

    // ── Dynamic Expandable Academic Register Table (Matching Serif Font!) ──
    const inputRows = Array.isArray(data.academicRows) ? data.academicRows : [];
    const displayRows = [...inputRows];
    while (displayRows.length < 3) {
      displayRows.push({ year: '', className: '', remarks: '' });
    }

    const tx = px(5.4);
    const tw = px(89.2);
    const tableTop = Math.max(cursorY + py(0.35), ty(59.0));
    const maxBottomY = ty(76.2); // Safely above watermark/QR/signature footer!
    const availableH = Math.max(py(10.0), maxBottomY - tableTop);

    const headerH = py(3.25);
    const idealRowH = py(2.72);
    const bodyRowH = Math.min(idealRowH, Math.max(py(1.75), (availableH - headerH) / displayRows.length));
    const th = headerH + bodyRowH * displayRows.length;

    // Mask the full printed blank 3-row table slot so zero old border line peeks out,
    // then re-draw the subtle centered watermark inside so it flows seamlessly behind rows!
    const tblMaskTop = Math.min(tableTop - 6, ty(59.8));
    const tblMaskBot = Math.max(tableTop + th + 6, ty(72.1));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx - 6, tblMaskTop, tw + 12, tblMaskBot - tblMaskTop);
    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(tx - 6, tblMaskTop, tw + 12, tblMaskBot - tblMaskTop);
      ctx.clip();
      ctx.globalAlpha = 0.045;
      const wmSize = Math.min(px(46.0), py(32.5));
      const wmRatio = Math.min(wmSize / logoImg.width, wmSize / logoImg.height);
      const wmw = logoImg.width * wmRatio;
      const wmh = logoImg.height * wmRatio;
      ctx.drawImage(logoImg, px(50.0) - wmw / 2, ty(53.0) - wmh / 2, wmw, wmh);
      ctx.restore();
    }

    const cols = [0, px(10.2), px(39.0), px(59.0), tw];
    const headers = ['SL. NO.', 'ACADEMIC YEAR', 'CLASS', 'REMARKS'];

    ctx.save();
    drawRoundedRect(ctx, tx, tableTop, tw, th, 26);
    ctx.clip();

    // Header gradient bar (Royal Navy + Gold trim)
    const hGrad = ctx.createLinearGradient(tx, tableTop, tx + tw, tableTop);
    hGrad.addColorStop(0, '#071F56');
    hGrad.addColorStop(0.5, '#0B2C78');
    hGrad.addColorStop(1, '#071F56');
    ctx.fillStyle = hGrad;
    ctx.fillRect(tx, tableTop, tw, headerH);
    ctx.fillStyle = GOLD;
    ctx.fillRect(tx, tableTop + headerH - 6, tw, 6);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    headers.forEach((h, i) => {
      const cx = tx + (cols[i] + cols[i + 1]) / 2;
      const maxW = cols[i + 1] - cols[i] - 20;
      fitText(ctx, h, maxW, (s) => `700 ${s}px ${SERIF}`, 38, 26);
      ctx.fillText(h, cx, tableTop + headerH / 2 - 2);
    });

    // Body rows (subtle translucent fill so the whisper-light center watermark flows through!)
    const rowFontBase = Math.min(42, Math.max(26, Math.round(bodyRowH * 0.44)));
    displayRows.forEach((row, rIdx) => {
      const ry = tableTop + headerH + rIdx * bodyRowH;
      ctx.fillStyle = rIdx % 2 === 1 ? 'rgba(248, 250, 252, 0.72)' : 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(tx, ry, tw, bodyRowH);

      if (rIdx > 0) {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx, ry);
        ctx.lineTo(tx + tw, ry);
        ctx.stroke();
      }

      const isFilled = Boolean(row.year || row.className || row.remarks);
      const cy = ry + bodyRowH / 2;
      const vals = [isFilled ? String(rIdx + 1) : '', row.year || '', row.className || '', row.remarks || ''];

      vals.forEach((v, cIdx) => {
        if (!v) return;
        const cx = tx + (cols[cIdx] + cols[cIdx + 1]) / 2;
        const maxW = cols[cIdx + 1] - cols[cIdx] - 28;
        fitText(ctx, v, maxW, (s) => `${cIdx === 3 ? '600' : '700'} ${s}px ${SERIF}`, rowFontBase, 22);
        ctx.fillStyle = cIdx === 1 ? NAVY : INK;
        ctx.fillText(v, cx, cy);
      });
    });

    // Gold vertical dividers
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.6;
    for (let c = 1; c < cols.length - 1; c++) {
      ctx.beginPath();
      ctx.moveTo(tx + cols[c], tableTop);
      ctx.lineTo(tx + cols[c], tableTop + th);
      ctx.stroke();
    }
    ctx.restore();

    // Outer Royal Navy + Inner Gold Double Rounded Frame
    ctx.strokeStyle = '#8C6B23';
    ctx.lineWidth = 4.5;
    drawRoundedRect(ctx, tx, tableTop, tw, th, 26);
    ctx.stroke();
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, tx - 3, tableTop - 3, tw + 6, th + 6, 28);
    ctx.stroke();
  }

  ctx.textBaseline = 'alphabetic';

  // ── 8. Footer Left: Place & Date (template v2 is completely blank — exact aligned!) ──
  const placeText = (data.place || 'Narasannapeta').trim();
  if (placeText) {
    fitText(ctx, placeText, px(19.0), (s) => `700 ${s}px ${SANS}`, 43, 26);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(placeText, px(15.9), ty(88.90));
  }

  if (data.date) {
    fitText(ctx, data.date, px(19.0), (s) => `700 ${s}px ${SANS}`, 43, 26);
    ctx.fillStyle = NAVY;
    ctx.textAlign = 'left';
    ctx.fillText(data.date, px(15.9), ty(91.72));
  }

  // ── 9. Footer Center: Guaranteed Real QR Code centered directly above "SCAN TO VERIFY" ──
  if (shouldShowQr) {
    const side = py(7.8);
    const qx = px(46.6) - side / 2;
    const qy = ty(83.2);
    if (hasDirectQrCanvas && data.qrCanvasEl) {
      ctx.drawImage(data.qrCanvasEl, qx, qy, side, side);
    } else if (qrImg) {
      ctx.drawImage(qrImg, qx, qy, side, side);
    }
  }

  // ── 10. Footer Right: Real Settings Stamp & Signature resting cleanly above the gold line ──
  if (sigImg) {
    const sx = px(59.5);
    const sy = ty(77.2);
    const sw = px(34.0);
    const sh = py(13.4);
    const maxW = sw * 0.95;
    const maxH = sh * 0.96;
    const ratio = Math.min(maxW / sigImg.width, maxH / sigImg.height);
    const dw = sigImg.width * ratio;
    const dh = sigImg.height * ratio;
    ctx.drawImage(sigImg, sx + (sw - dw) / 2, sy + sh - dh - 4, dw, dh);
  }

  // Atomic single-frame blit to visible canvas
  canvas.width = STUDY_CERT_CW;
  canvas.height = STUDY_CERT_CH;
  const outCtx = canvas.getContext('2d');
  if (!outCtx) return false;
  outCtx.clearRect(0, 0, STUDY_CERT_CW, STUDY_CERT_CH);
  outCtx.drawImage(work, 0, 0);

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

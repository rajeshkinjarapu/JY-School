// ═════════════════════════════════════════════════════════════════════════════
// JY SCHOOL WEBSITE — LIVE CMS SYNC, SELF-SERVICE PORTALS & FEE PAYMENT ENGINE
// ═════════════════════════════════════════════════════════════════════════════

// Relative paths on HTTPS (Vercel rewrites /api/* and /uploads/* to VPS) avoid Mixed Content blocks
const API_BASE = window.location.protocol === 'https:' ? '' : 'http://66.116.252.191:19998';

const resolveMediaUrl = (url) => {
    if (!url) return '';
    const s = String(url).trim();
    if (s.startsWith('data:')) return s;
    if (s.startsWith('/')) return `${API_BASE}${s}`;
    if (window.location.protocol === 'https:' && s.startsWith('http://66.116.252.191:19998/')) {
        return s.replace('http://66.116.252.191:19998', '');
    }
    return s;
};

const esc = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

const toYoutubeEmbed = (url) => {
    if (!url) return '';
    const ytMatch = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return ytMatch ? `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1` : '';
};

const getYoutubeThumb = (url) => {
    const ytMatch = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    return ytMatch ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg` : '';
};

const fmtINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

let CMS_CACHE = null;
let FEE_LOOKUP_STATE = null; // Stores selected student + Fee Lookup response
let FEE_MULTI_MATCHES = [];  // Stores multiple matched students (same name or shared mobile)
let FEE_SELECTED_ID = null;
let ACTIVE_DL_CAT = 'ALL';
let ACTIVE_EVENT_CONFIG = null;
let LAST_CREATED_TICKET = null;
let LAST_LOOKUP_TICKETS = [];
let COMPRESSED_STUDENT_PHOTO = null;

const compressImageFile = async (file, opts = {}) => {
    if (!file) return null;
    const maxW = opts.maxW || 480;
    const maxH = opts.maxH || 600;
    const maxKB = opts.maxKB || 85;
    const origKB = Math.max(1, Math.round(file.size / 1024));
    try {
        const imgUrl = URL.createObjectURL(file);
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = imgUrl;
        });
        URL.revokeObjectURL(imgUrl);

        let w = img.naturalWidth || img.width || maxW;
        let h = img.naturalHeight || img.height || maxH;
        const ratio = Math.min(1, maxW / w, maxH / h);
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.86;
        let blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
        while (blob && blob.size > maxKB * 1024 && quality > 0.45) {
            quality -= 0.1;
            blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
        }
        if (!blob) return { file, dataUrl: canvas.toDataURL('image/jpeg', 0.8), sizeKB: origKB, origKB };

        const cleanName = (file.name || 'photo.jpg').replace(/\.[^.]+$/, '') + '.jpg';
        const outFile = new File([blob], cleanName, { type: 'image/jpeg' });
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        return { file: outFile, dataUrl, sizeKB: Math.max(1, Math.round(outFile.size / 1024)), origKB };
    } catch {
        return { file, dataUrl: null, sizeKB: origKB, origKB };
    }
};

const fetchImageAsJpegDataUrl = async (url) => {
    if (!url) return null;
    try {
        let srcUrl = String(url);
        let objectUrlToRevoke = null;
        if (!srcUrl.startsWith('data:')) {
            const res = await fetch(srcUrl, { mode: 'cors' });
            if (!res.ok) return null;
            const blob = await res.blob();
            objectUrlToRevoke = URL.createObjectURL(blob);
            srcUrl = objectUrlToRevoke;
        }
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = srcUrl;
        });
        if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
        const canvas = document.createElement('canvas');
        const targetW = Math.min(480, img.naturalWidth || 400);
        const targetH = Math.max(1, Math.round(((img.naturalHeight || 480) * targetW) / (img.naturalWidth || 400)));
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        return {
            dataUrl: canvas.toDataURL('image/jpeg', 0.88),
            width: targetW,
            height: targetH,
        };
    } catch {
        return null;
    }
};

const toTitleCaseText = (s, fallback = 'Hall Ticket') => {
    const clean = String(s || '').trim();
    if (!clean) return fallback;
    return clean.toLowerCase().split(/\s+/).map((w) => w ? w[0].toUpperCase() + w.slice(1) : '').join(' ');
};

const formatIndianDob = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '-';
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : s;
};

const getActiveEventSlug = () =>
    window.ACTIVE_EVENT_SLUG ||
    document.querySelector('[data-event-slug]')?.getAttribute('data-event-slug') ||
    'srinivasa-ramanujan-talent-test';

const loadJsPdf = () => new Promise((resolve, reject) => {
    if (window.jspdf?.jsPDF) return resolve(window.jspdf.jsPDF);
    const existing = document.getElementById('jspdf-cdn-script');
    if (existing) {
        existing.addEventListener('load', () => resolve(window.jspdf?.jsPDF));
        existing.addEventListener('error', reject);
        return;
    }
    const script = document.createElement('script');
    script.id = 'jspdf-cdn-script';
    script.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js';
    script.onload = () => {
        if (window.jspdf?.jsPDF) resolve(window.jspdf.jsPDF);
        else reject(new Error('jsPDF failed to initialize'));
    };
    script.onerror = reject;
    document.head.appendChild(script);
});

const DEFAULT_HALL_TICKET_INSTRUCTIONS = [
    'Parents / Guardians are strictly not allowed inside the examination hall.',
    'Carry this printed Official Hall Ticket along with a valid School ID Card or Aadhaar Card.',
    'Report at the examination centre at least 30 minutes prior to the scheduled exam time.',
    'Bring two blue or black ballpoint pens; calculators, smartwatches, and mobile phones are prohibited.',
    'Follow all directions of the Invigilator strictly and remain seated until the OMR/answer sheet is collected.',
];

const buildFiveHallTicketInstructions = (raw) => {
    const cleaned = String(raw || '').trim();
    const parsed = [DEFAULT_HALL_TICKET_INSTRUCTIONS[0]];
    const isDup = (text) => {
        const l = text.toLowerCase();
        return parsed.some((p) => {
            const pl = p.toLowerCase();
            return (
                pl === l ||
                (l.includes('parent') && pl.includes('parent')) ||
                (l.includes('hall ticket') && pl.includes('hall ticket')) ||
                (l.includes('30 minutes') && pl.includes('30 minutes')) ||
                (l.includes('ballpoint') && pl.includes('ballpoint')) ||
                (l.includes('invigilator') && pl.includes('invigilator'))
            );
        });
    };
    if (cleaned) {
        const chunks = cleaned
            .split(/\r?\n|;|(?<=\.)\s+(?=[A-Z0-9])/)
            .map((s) => s.replace(/^\s*\d+[\.\)]\s*/, '').trim())
            .filter((s) => s.length >= 6);
        for (const chunk of chunks) {
            if (parsed.length < 5) {
                const formatted = chunk.endsWith('.') ? chunk : `${chunk}.`;
                if (!isDup(formatted)) parsed.push(formatted);
            }
        }
    }
    for (const fallback of DEFAULT_HALL_TICKET_INSTRUCTIONS) {
        if (parsed.length >= 5) break;
        if (!isDup(fallback)) {
            parsed.push(fallback);
        }
    }
    return parsed.slice(0, 5);
};

const generateOfficialHallTicketPdf = async (reg, evCfg, _sch, pdfOpts = {}) => {
    if (!reg) return;
    if (reg.paymentStatus !== 'VERIFIED' && Number(reg.feeAmount ?? 0) > 0) {
        alert('Your payment verification is pending. Once verified by Admin, your Official Hall Ticket PDF will unlock.');
        return;
    }
    try {
        const jsPDF = await loadJsPdf();
        // A4 Landscape: 297mm x 210mm
        const doc = new jsPDF('l', 'mm', 'a4');
        const eventTitle = String(evCfg?.title || 'SRINIVASA RAMANUJAN TALENT TEST').toUpperCase();
        const ticketLabel = toTitleCaseText(evCfg?.passTitle, 'Hall Ticket').toUpperCase();
        const instructionPoints = buildFiveHallTicketInstructions(evCfg?.instructions);
        const heroSrc = evCfg?.heroImageUrl && evCfg.heroImageUrl !== 'ramanujan-tribute.svg'
            ? resolveMediaUrl(evCfg.heroImageUrl)
            : 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg';
        const portraitDataUrl = await fetchImageAsJpegDataUrl(heroSrc);

        // 1. Double Executive Frame (277mm x 190mm)
        doc.setDrawColor(67, 56, 202);
        doc.setLineWidth(1.0);
        doc.roundedRect(10, 10, 277, 190, 3.5, 3.5);
        doc.setDrawColor(199, 210, 254);
        doc.setLineWidth(0.35);
        doc.roundedRect(12.2, 12.2, 272.6, 185.6, 2.5, 2.5);

        // Top Accent Ribbon
        doc.setFillColor(67, 56, 202);
        doc.rect(12.4, 12.4, 272.2, 2.6, 'F');

        // 2. Header Band
        doc.setFillColor(244, 246, 255);
        doc.rect(12.4, 15.0, 272.2, 23.0, 'F');

        if (portraitDataUrl?.dataUrl) {
            try {
                doc.setFillColor(255, 255, 255);
                doc.setDrawColor(217, 119, 6);
                doc.setLineWidth(0.55);
                doc.roundedRect(17, 16.3, 17, 20.4, 1.8, 1.8, 'FD');
                doc.addImage(portraitDataUrl.dataUrl, 'JPEG', 17.6, 16.9, 15.8, 19.2);
            } catch {}
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18.5);
        doc.setTextColor(12, 46, 122);
        doc.text(eventTitle, 148.5, 25.0, { align: 'center', maxWidth: 220 });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11.5);
        doc.setTextColor(67, 56, 202);
        doc.text(`OFFICIAL ${ticketLabel}  ·  CANDIDATE ADMIT CARD`, 148.5, 33.8, { align: 'center' });

        doc.setDrawColor(199, 210, 254);
        doc.setLineWidth(0.45);
        doc.line(12.4, 38.2, 284.6, 38.2);

        // 3. Hall Ticket Number & Clean Official Verification Strip (Zero fee / UPI text)
        doc.setFillColor(67, 56, 202);
        doc.roundedRect(17, 41.2, 130, 11.5, 2.2, 2.2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(255, 255, 255);
        doc.text(`${ticketLabel} NO :  ${reg.hallTicketNo}`, 23, 48.7);

        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(16, 185, 129);
        doc.setLineWidth(0.55);
        doc.roundedRect(151, 41.2, 129, 11.5, 2.2, 2.2, 'FD');

        // Vector Emerald Checkmark Seal
        doc.setFillColor(16, 185, 129);
        doc.circle(163, 47.0, 3.2, 'F');
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.7);
        doc.line(161.4, 47.1, 162.6, 48.3);
        doc.line(162.6, 48.3, 164.8, 45.8);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(4, 120, 87);
        doc.text('OFFICIALLY VERIFIED  ·  ADMITTED', 221, 48.5, { align: 'center' });

        // 4. Candidate Particulars Card (Full 263mm Width — Crisp Large Typography)
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.4);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(17, 55.5, 263, 44.0, 2.5, 2.5, 'FD');

        doc.setFillColor(238, 242, 255);
        doc.rect(17.2, 55.7, 262.6, 7.6, 'F');
        doc.setDrawColor(226, 232, 240);
        doc.line(17.2, 63.3, 279.8, 63.3);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(67, 56, 202);
        doc.text('CANDIDATE PARTICULARS', 22, 60.8);

        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(`REG NO: ${reg.registrationNo || reg.hallTicketNo}`, 275, 60.8, { align: 'right' });

        const drawPair = (y, l1, v1, l2, v2, highlightFirst = false) => {
            doc.setFontSize(10.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(71, 85, 105);
            doc.text(`${l1}:`, 22, y);

            doc.setFontSize(highlightFirst ? 12.5 : 11.5);
            doc.setTextColor(highlightFirst ? 12 : 15, highlightFirst ? 46 : 23, highlightFirst ? 122 : 42);
            doc.text(doc.splitTextToSize(String(v1 || '-'), 84)[0] || '-', 62, y);

            if (l2) {
                doc.setFontSize(10.5);
                doc.setTextColor(71, 85, 105);
                doc.text(`${l2}:`, 154, y);
                doc.setFontSize(11.5);
                doc.setTextColor(15, 23, 42);
                doc.text(doc.splitTextToSize(String(v2 || '-'), 80)[0] || '-', 194, y);
            }
        };

        const fmtDob = (raw) => {
            const s = String(raw || '').trim();
            if (!s) return '-';
            const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            return m ? `${m[3]}-${m[2]}-${m[1]}` : s;
        };

        drawPair(70.8, 'Candidate Name', reg.studentName, 'Date of Birth', fmtDob(reg.dob), true);
        drawPair(78.8, 'Father Name', reg.fatherName, 'Class & Medium', `${reg.classStudying || '-'}${reg.medium ? ` (${reg.medium})` : ''}`);
        drawPair(86.8, 'Mobile Number', reg.phone, 'Village / Town', reg.village || '-');

        const cfDefs = evCfg?.formConfig?.customFields || [];
        const cfObj = reg.customFields || {};
        const cfFirst = cfDefs
            .filter((d) => cfObj[d.key] !== undefined && cfObj[d.key] !== '')
            .slice(0, 1)
            .map((d) => `${d.label}: ${cfObj[d.key]}`);

        if (cfFirst.length > 0) {
            drawPair(94.8, 'Present School', reg.schoolName || '-', 'Event Detail', cfFirst[0]);
        } else {
            doc.setFontSize(10.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(71, 85, 105);
            doc.text('Present School:', 22, 94.8);
            doc.setFontSize(11.5);
            doc.setTextColor(15, 23, 42);
            doc.text(doc.splitTextToSize(String(reg.schoolName || '-'), 210)[0] || '-', 62, 94.8);
        }

        // 5. Examination Schedule & Venue Strip (Full 263mm Width)
        doc.setFillColor(248, 250, 255);
        doc.setDrawColor(199, 210, 254);
        doc.setLineWidth(0.45);
        doc.roundedRect(17, 102.2, 263, 22.8, 2.5, 2.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(71, 85, 105);
        doc.text('Exam Date:', 22, 110.2);
        doc.setFontSize(11.5);
        doc.setTextColor(12, 46, 122);
        doc.text(String(evCfg?.examDate || '-'), 47, 110.2);

        doc.setFontSize(10.5);
        doc.setTextColor(71, 85, 105);
        doc.text('Exam Timing:', 100, 110.2);
        doc.setFontSize(11.5);
        doc.setTextColor(12, 46, 122);
        doc.text(String(evCfg?.examTime || '-'), 130, 110.2);

        doc.setFontSize(10.5);
        doc.setTextColor(71, 85, 105);
        doc.text('Reporting Time:', 202, 110.2);
        doc.setFontSize(11.5);
        doc.setTextColor(12, 46, 122);
        doc.text(String(evCfg?.reportingTime || '09:00 AM'), 236, 110.2);

        doc.setDrawColor(226, 232, 240);
        doc.line(22, 113.5, 275, 113.5);

        doc.setFontSize(10.5);
        doc.setTextColor(71, 85, 105);
        doc.text('Exam Venue:', 22, 120.5);
        doc.setFontSize(11.5);
        doc.setTextColor(15, 23, 42);
        doc.text(doc.splitTextToSize(String(evCfg?.venue || 'Campus'), 220)[0] || 'Campus', 52, 120.5);

        // 6. Important Instructions Card — Strictly 5 Numbered Points
        doc.setFillColor(255, 253, 247);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.4);
        doc.roundedRect(17, 127.8, 263, 42.5, 2.5, 2.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(67, 56, 202);
        doc.text('IMPORTANT INSTRUCTIONS FOR CANDIDATES', 22, 134.5);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.8);
        doc.setTextColor(30, 41, 59);
        instructionPoints.forEach((pt, idx) => {
            const lineY = 141.2 + idx * 6.2;
            const singleLine = doc.splitTextToSize(`${idx + 1}. ${pt}`, 250)[0] || `${idx + 1}. ${pt}`;
            doc.text(singleLine, 22, lineY);
        });

        // 7. 3 Symmetrical Signature Lines
        doc.setDrawColor(100, 116, 139);
        doc.setLineWidth(0.45);
        doc.line(24, 186.5, 88, 186.5);
        doc.line(116.5, 186.5, 180.5, 186.5);
        doc.line(209, 186.5, 273, 186.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text('Student Signature', 56, 192.5, { align: 'center' });
        doc.text('Invigilator Signature', 148.5, 192.5, { align: 'center' });
        doc.text('Exam Convenor', 241, 192.5, { align: 'center' });

        doc.save(`HALLTICKET_${reg.hallTicketNo || 'Download'}.pdf`);
    } catch (err) {
        console.error('Hall Ticket PDF error:', err);
        window.print();
    }
};

const printOfficialHallTicketHtml = (reg, evCfg) => {
    if (!reg) return;
    if (reg.paymentStatus !== 'VERIFIED' && Number(reg.feeAmount ?? 0) > 0) {
        alert('Your payment verification is pending. Once verified by Admin, your Official Hall Ticket will unlock.');
        return;
    }
    const eventTitle = String(evCfg?.title || 'SRINIVASA RAMANUJAN TALENT TEST').toUpperCase();
    const ticketLabel = toTitleCaseText(evCfg?.passTitle, 'Hall Ticket').toUpperCase();
    const instructionPoints = buildFiveHallTicketInstructions(evCfg?.instructions);
    const heroSrc = evCfg?.heroImageUrl && evCfg.heroImageUrl !== 'ramanujan-tribute.svg'
        ? resolveMediaUrl(evCfg.heroImageUrl)
        : 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg';
    const htNo = String(reg.hallTicketNo || reg.registrationNo || '-').toUpperCase();
    const formattedDob = formatIndianDob(reg.dob);
    const classMed = `${reg.classStudying || '-'}${reg.medium ? ` (${reg.medium})` : ''}`;

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Hall Ticket - ${esc(htNo)}</title>
<style>
  @page { size: A4 landscape; margin: 8mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; background: #fff; color: #0f172a; }
  .outer-frame { width: 277mm; height: 190mm; margin: 0 auto; border: 3px solid #4338ca; border-radius: 10px; padding: 3px; }
  .inner-frame { width: 100%; height: 100%; border: 1.5px solid #c7d2fe; border-radius: 7px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; background: #fff; }
  .top-ribbon { height: 6px; background: #4338ca; width: 100%; }
  .header-band { background: #f4f6ff; border-bottom: 1px solid #cbd5e1; padding: 10px 18px; display: flex; align-items: center; gap: 16px; }
  .portrait { width: 52px; height: 62px; border-radius: 6px; border: 2px solid #d97706; object-fit: cover; background: #fff; }
  .header-text { flex: 1; text-align: center; padding-right: 52px; }
  .header-title { font-size: 21px; font-weight: 900; color: #1e1b4b; letter-spacing: 0.5px; margin: 0; }
  .header-sub { font-size: 11px; font-weight: 800; color: #4338ca; letter-spacing: 0.8px; margin-top: 4px; }
  .body-pad { padding: 10px 18px 12px; flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
  .badge-row { display: flex; gap: 12px; align-items: stretch; }
  .ht-pill { flex: 0 0 44%; background: #4338ca; color: #fff; border-radius: 7px; padding: 9px 14px; font-size: 13px; font-weight: 900; display: flex; align-items: center; }
  .verified-pill { flex: 1; background: #ecfdf5; border: 1.5px solid #16a34a; color: #166534; border-radius: 7px; padding: 9px 14px; font-size: 12px; font-weight: 900; display: flex; align-items: center; justify-content: center; gap: 8px; }
  .check-dot { width: 18px; height: 18px; border-radius: 50%; background: #16a34a; color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; }
  .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; background: #ffffff; }
  .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .card-title { font-size: 10.5px; font-weight: 900; color: #4338ca; letter-spacing: 0.5px; }
  .reg-tag { font-size: 10px; font-weight: 800; color: #475569; }
  .grid-2 { display: grid; grid-template-columns: 1.35fr 1fr; gap: 6px 24px; font-size: 12px; }
  .kv { display: flex; gap: 8px; align-items: baseline; }
  .k { width: 112px; color: #64748b; font-weight: 600; flex-shrink: 0; }
  .v { color: #0f172a; font-weight: 800; }
  .v-big { font-size: 14px; font-weight: 900; color: #0f172a; }
  .sched-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 14px; font-size: 12px; }
  .sched-top { display: grid; grid-template-columns: 1fr 1.2fr 0.9fr; gap: 10px; margin-bottom: 6px; }
  .inst-card { background: #fffdf7; border: 1px solid #e2e8f0; border-radius: 8px; padding: 9px 14px; }
  .inst-title { font-size: 11px; font-weight: 900; color: #4338ca; margin-bottom: 5px; }
  .inst-list { margin: 0; padding-left: 16px; font-size: 10.5px; color: #1e293b; line-height: 1.48; }
  .sig-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; padding: 18px 18px 2px; }
  .sig-box { text-align: center; border-top: 1.5px solid #64748b; padding-top: 5px; font-size: 11px; font-weight: 800; color: #0f172a; }
</style>
</head>
<body>
  <div class="outer-frame">
    <div class="inner-frame">
      <div>
        <div class="top-ribbon"></div>
        <div class="header-band">
          <img class="portrait" src="${esc(heroSrc)}" alt="Portrait" />
          <div class="header-text">
            <h1 class="header-title">${esc(eventTitle)}</h1>
            <div class="header-sub">OFFICIAL ${esc(ticketLabel)} &bull; CANDIDATE ADMIT CARD</div>
          </div>
        </div>
      </div>

      <div class="body-pad">
        <div class="badge-row">
          <div class="ht-pill">HALL TICKET NO : ${esc(htNo)}</div>
          <div class="verified-pill"><span class="check-dot">&#10003;</span> OFFICIALLY VERIFIED &bull; ADMITTED</div>
        </div>

        <div class="card">
          <div class="card-head">
            <span class="card-title">CANDIDATE PARTICULARS</span>
            <span class="reg-tag">REG NO: ${esc(reg.registrationNo || htNo)}</span>
          </div>
          <div class="grid-2">
            <div class="kv"><span class="k">Candidate Name:</span><span class="v-big">${esc(String(reg.studentName || '-').toUpperCase())}</span></div>
            <div class="kv"><span class="k">Date of Birth:</span><span class="v">${esc(formattedDob)}</span></div>
            <div class="kv"><span class="k">Father Name:</span><span class="v">${esc(String(reg.fatherName || '-').toUpperCase())}</span></div>
            <div class="kv"><span class="k">Class &amp; Medium:</span><span class="v">${esc(classMed)}</span></div>
            <div class="kv"><span class="k">Mobile Number:</span><span class="v">${esc(reg.phone || '-')}</span></div>
            <div class="kv"><span class="k">Village / Town:</span><span class="v">${esc(String(reg.village || '-').toUpperCase())}</span></div>
            <div class="kv"><span class="k">Present School:</span><span class="v">${esc(String(reg.schoolName || '-').toUpperCase())}</span></div>
          </div>
        </div>

        <div class="sched-card">
          <div class="sched-top">
            <div><span style="color:#64748b;font-weight:600;">Exam Date: </span><strong>${esc(evCfg?.examDate || 'To Be Announced')}</strong></div>
            <div><span style="color:#64748b;font-weight:600;">Exam Timing: </span><strong>${esc(evCfg?.examTime || '09:30 AM - 11:00 AM')}</strong></div>
            <div><span style="color:#64748b;font-weight:600;">Reporting Time: </span><strong>${esc(evCfg?.reportingTime || '09:00 AM')}</strong></div>
          </div>
          <div><span style="color:#64748b;font-weight:600;">Exam Venue: </span><strong>${esc(evCfg?.venue || 'Campus')}</strong></div>
        </div>

        <div class="inst-card">
          <div class="inst-title">IMPORTANT INSTRUCTIONS FOR CANDIDATES</div>
          <ol class="inst-list">
            ${instructionPoints.map((pt) => `<li>${esc(pt)}</li>`).join('')}
          </ol>
        </div>

        <div class="sig-row">
          <div class="sig-box">Student Signature</div>
          <div class="sig-box">Invigilator Signature</div>
          <div class="sig-box">Exam Convenor</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const existing = document.getElementById('jy-ht-print-iframe');
    if (existing) existing.remove();
    const iframe = document.createElement('iframe');
    iframe.id = 'jy-ht-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const docRef = iframe.contentWindow?.document || iframe.contentDocument;
    if (docRef) {
        docRef.open();
        docRef.write(html);
        docRef.close();
        setTimeout(() => {
            try {
                iframe.contentWindow?.focus();
                iframe.contentWindow?.print();
            } catch {
                window.print();
            }
        }, 350);
    } else {
        window.print();
    }
};

window.downloadInstantHallTicketPdf = () => {
    if (LAST_CREATED_TICKET) {
        generateOfficialHallTicketPdf(LAST_CREATED_TICKET.reg, LAST_CREATED_TICKET.evCfg, LAST_CREATED_TICKET.school);
    }
};

window.downloadLookupHallTicketPdf = (idx) => {
    const item = LAST_LOOKUP_TICKETS[idx];
    if (item) {
        generateOfficialHallTicketPdf(item.reg, item.evCfg, item.school);
    }
};

window.printInstantHallTicketPdf = () => {
    if (LAST_CREATED_TICKET) {
        printOfficialHallTicketHtml(LAST_CREATED_TICKET.reg, LAST_CREATED_TICKET.evCfg, LAST_CREATED_TICKET.school);
    }
};

window.printLookupHallTicketPdf = (idx) => {
    const item = LAST_LOOKUP_TICKETS[idx];
    if (item) {
        printOfficialHallTicketHtml(item.reg, item.evCfg, item.school);
    }
};

window.showPendingVerificationAlert = (boxId) => {
    const el = document.getElementById(boxId);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('animate-pulse');
    setTimeout(() => el.classList.remove('animate-pulse'), 1200);
};

window.recheckHallTicketLookup = () => {
    const form = document.getElementById('er-lookup-form');
    if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
};

const renderHallTicketStatusCard = (r, evCfg, sch, opts = {}) => {
    const isPaidEvent = !(Boolean(evCfg?.isFreeEvent) || Number(evCfg?.registrationFee ?? r.feeAmount ?? 0) <= 0);
    const isVerified = isPaidEvent
        ? r.paymentStatus === 'VERIFIED'
        : (r.paymentStatus === 'VERIFIED' || Number(r.feeAmount ?? 0) <= 0);
    const isRejected = r.paymentStatus === 'REJECTED';
    const rawWa = String(evCfg?.contactPhone || '7661811121').replace(/\D/g, '');
    const waNum = rawWa.length === 10 ? `91${rawWa}` : (rawWa || '917661811121');
    const alertBoxId = `ht-pending-alert-${opts.isInstant ? 'inst' : Number(opts.lookupIdx || 0)}`;

    if (isVerified) {
        const dlClick = opts.isInstant
            ? 'downloadInstantHallTicketPdf()'
            : `downloadLookupHallTicketPdf(${Number(opts.lookupIdx || 0)})`;
        const printClick = opts.isInstant
            ? 'printInstantHallTicketPdf()'
            : `printLookupHallTicketPdf(${Number(opts.lookupIdx || 0)})`;
        const customSummary = Object.entries(r.customFields || {})
            .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
            .map(([k, v]) => {
                const def = (evCfg.formConfig?.customFields || []).find((d) => d.key === k);
                return `<div><span class="text-slate-500 block text-[10px]">${esc(def?.label || k)}</span><strong>${esc(v)}</strong></div>`;
            }).join('');

        return `
            <div class="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#ECFDF5]/60 via-white to-[#EEF2FF] border-2 border-emerald-600 space-y-3.5 text-xs mb-3">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-emerald-200 pb-2.5">
                    <div>
                        <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                            <i class="fa-solid fa-shield-check"></i> Official Verified Hall Ticket
                        </span>
                        <div class="text-sm sm:text-base font-black text-brandBlue mt-1">${esc(evCfg.title || 'Srinivasa Ramanujan Talent Test')}</div>
                    </div>
                    <div class="no-print flex flex-wrap gap-2">
                        <button type="button" onclick="${dlClick}" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer shadow-xs">
                            <i class="fa-solid fa-file-arrow-down mr-1.5"></i>Download Hall Ticket PDF (A4 Landscape)
                        </button>
                        <button type="button" onclick="${printClick}" class="px-3 py-2 rounded-xl bg-brandBlue hover:bg-[#082463] text-white text-[11px] font-black cursor-pointer">
                            <i class="fa-solid fa-print mr-1"></i>Print
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1 w-full">
                    <div><span class="text-slate-500 block text-[10px]">Hall Ticket No</span><strong class="text-brandBlue text-sm font-mono">${esc(r.hallTicketNo)}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Candidate Name</span><strong>${esc(r.studentName)}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Father Name</span><strong>${esc(r.fatherName || '-')}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Date of Birth</span><strong>${esc(r.dob || '-')}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Class &amp; Medium</span><strong>${esc(r.classStudying)} (${esc(r.medium || 'English')})</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Mobile Number</span><strong>${esc(r.phone)}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Village / Town</span><strong>${esc(r.village || '-')}</strong></div>
                    ${r.referenceTeacher ? `<div><span class="text-slate-500 block text-[10px]">Reference Teacher</span><strong>${esc(r.referenceTeacher)}</strong></div>` : ''}
                    <div><span class="text-slate-500 block text-[10px]">Present School</span><strong>${esc(r.schoolName)}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Exam Date &amp; Time</span><strong>${esc(evCfg.examDate || '-')} &bull; ${esc(evCfg.examTime || '-')}</strong></div>
                    <div><span class="text-slate-500 block text-[10px]">Exam Venue</span><strong>${esc(evCfg.venue || 'Campus')}</strong></div>
                    ${r.marksObtained !== null && r.marksObtained !== undefined ? `<div><span class="text-slate-500 block text-[10px]">Result &amp; Rank</span><strong class="text-emerald-700">${r.marksObtained}/${r.maxMarks || 100}${r.rank ? ` (Rank #${r.rank})` : ''}</strong></div>` : ''}
                    ${customSummary}
                </div>
            </div>`;
    }

    if (isRejected) {
        return `
            <div class="p-4 sm:p-5 rounded-2xl bg-white border-2 border-rose-300 space-y-3 text-xs mb-2 shadow-xs">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 pb-2.5">
                    <div>
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase">
                            <i class="fa-solid fa-circle-xmark"></i> Payment Not Approved
                        </span>
                        <div class="text-sm font-black text-slate-900 mt-1">${esc(r.studentName)} &bull; <span class="font-mono text-rose-700">${esc(r.registrationNo || r.hallTicketNo)}</span></div>
                    </div>
                    <a href="https://wa.me/${waNum}?text=${encodeURIComponent(`Hello JY School! Payment verification help needed for ${r.studentName} (${r.phone})`)}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black">
                        <i class="fa-brands fa-whatsapp mr-1"></i>Contact School Office
                    </a>
                </div>
                <p class="text-rose-800 font-semibold leading-relaxed">
                    Your payment could not be verified by Admin. Hall Ticket cannot be downloaded until payment is verified. Please contact the school office on WhatsApp with your UPI transaction details.
                </p>
            </div>`;
    }

    // Pending Admin Verification — Strict Lock Until Admin Verifies Payment
    return `
        <div class="p-4 sm:p-5 rounded-2xl bg-white border-2 border-amber-300 space-y-3.5 text-xs mb-2 shadow-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-3">
                <div>
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
                        <i class="fa-solid fa-lock"></i> Payment Not Verified Yet &bull; Hall Ticket Locked
                    </span>
                    <div class="text-sm sm:text-base font-black text-slate-900 mt-1.5">${esc(r.studentName)} &bull; ${esc(r.classStudying || '')}</div>
                    <div class="text-[11px] font-bold text-slate-500">Registration Ref: <span class="font-mono text-brandBlue">${esc(r.registrationNo || r.hallTicketNo)}</span> &bull; Mobile: ${esc(r.phone)}</div>
                </div>
                <div class="flex flex-wrap gap-2">
                    <button type="button" onclick="showPendingVerificationAlert('${esc(alertBoxId)}')" class="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black cursor-pointer flex items-center gap-1.5">
                        <i class="fa-solid fa-lock text-amber-700"></i>Download Hall Ticket
                    </button>
                    ${!opts.isInstant ? `<button type="button" onclick="recheckHallTicketLookup()" class="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-brandBlue border border-indigo-200 text-[11px] font-black cursor-pointer"><i class="fa-solid fa-rotate mr-1"></i>Refresh Status</button>` : ''}
                </div>
            </div>

            <!-- 3-Step Verification Progress Stepper -->
            <div class="grid grid-cols-3 gap-2 text-center text-[10px] font-black">
                <div class="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                    <i class="fa-solid fa-circle-check text-emerald-600 block text-xs mb-0.5"></i>1. Registered
                </div>
                <div class="p-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900">
                    <i class="fa-solid fa-hourglass-half text-amber-600 block text-xs mb-0.5"></i>2. Admin Verifying Payment
                </div>
                <div class="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500">
                    <i class="fa-solid fa-qrcode text-slate-400 block text-xs mb-0.5"></i>3. QR Hall Ticket Locked
                </div>
            </div>

            <div id="${esc(alertBoxId)}" class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11.5px] font-bold leading-relaxed flex items-start gap-2.5">
                <i class="fa-solid fa-triangle-exclamation text-rose-600 text-sm mt-0.5 shrink-0"></i>
                <div>
                    <div>Payment verification is not completed yet!</div>
                    <p class="font-semibold text-rose-700 mt-0.5">You can download your Official Hall Ticket with QR Code only after School Admin verifies your payment receipt. Please check back shortly using your Mobile Number (<strong>${esc(r.phone)}</strong>).</p>
                </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
                <span class="text-slate-500 font-semibold">Need urgent payment approval?</span>
                <a href="https://wa.me/${waNum}?text=${encodeURIComponent(`Hello JY School! Please verify my payment for *${evCfg.title || 'Event'}*.\nStudent: ${r.studentName}\nMobile: ${r.phone}\nRef No: ${r.registrationNo || r.hallTicketNo}`)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black">
                    <i class="fa-brands fa-whatsapp"></i>Request Verification on WhatsApp
                </a>
            </div>
        </div>`;
};

// Portal Tab Switcher
window.switchPortalTab = (tabName) => {
    document.querySelectorAll('.portal-panel').forEach((el) => el.classList.add('hidden'));
    const target = document.getElementById(`portal-panel-${tabName}`);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.portal-tab-btn').forEach((btn) => {
        btn.classList.remove('bg-brandBlue', 'text-white');
        btn.classList.add('text-slate-600');
    });
    const activeBtn = document.getElementById(`ptab-${tabName}`);
    if (activeBtn) {
        activeBtn.classList.add('bg-brandBlue', 'text-white');
        activeBtn.classList.remove('text-slate-600');
    }
};

// Modals
window.openCustomPage = (slug) => {
    const page = (CMS_CACHE?.customPages || []).find((p) => p.slug === slug);
    if (!page) return;
    document.getElementById('cp-category').textContent = page.category || 'Academics';
    document.getElementById('cp-title').textContent = page.title;
    document.getElementById('cp-subtitle').textContent = page.subtitle || '';
    document.getElementById('cp-content').textContent = page.content || '';
    const pdfBtn = document.getElementById('cp-pdf-btn');
    if (page.pdfUrl) {
        pdfBtn.href = resolveMediaUrl(page.pdfUrl);
        pdfBtn.classList.remove('hidden');
    } else {
        pdfBtn.classList.add('hidden');
    }
    document.getElementById('custom-page-modal').classList.remove('hidden');
};
window.closeCustomPage = () => document.getElementById('custom-page-modal')?.classList.add('hidden');

window.openVideoModal = (title, url) => {
    const container = document.getElementById('video-player-container');
    document.getElementById('video-modal-title').textContent = title || 'Campus Video';
    const embed = toYoutubeEmbed(url);
    if (embed) {
        container.innerHTML = `<iframe class="w-full h-full" src="${esc(embed)}" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    } else {
        container.innerHTML = `<video controls autoplay class="w-full h-full bg-slate-100"><source src="${esc(url)}"></video>`;
    }
    document.getElementById('video-modal').classList.remove('hidden');
};
window.closeVideoModal = () => {
    const c = document.getElementById('video-player-container');
    if (c) c.innerHTML = '';
    document.getElementById('video-modal')?.classList.add('hidden');
};
window.openHeroVideo = () => {
    const url = CMS_CACHE?.settings?.heroVideoUrl;
    if (url) window.openVideoModal('Campus Virtual Tour', resolveMediaUrl(url));
};

window.copyText = (txt, btnEl) => {
    if (!txt) return;
    navigator.clipboard?.writeText(txt).then(() => {
        if (btnEl) {
            const orig = btnEl.innerHTML;
            btnEl.innerHTML = '<i class="fa-solid fa-check mr-1"></i>Copied!';
            setTimeout(() => { btnEl.innerHTML = orig; }, 1800);
        }
    });
};

const STAT_COLOR_CLASSES = {
    blue: 'stat-card-1',
    orange: 'stat-card-2',
    green: 'stat-card-3',
    purple: 'stat-card-4',
    rose: 'stat-card-5',
    cyan: 'stat-card-1',
};

const PROGRAM_STYLE_MAP = {
    blue: { card: 'from-blue-50 to-indigo-50 border-blue-100', iconBg: 'bg-brandBlue' },
    orange: { card: 'from-orange-50 to-amber-50 border-orange-100', iconBg: 'bg-brandOrange' },
    green: { card: 'from-emerald-50 to-teal-50 border-emerald-100', iconBg: 'bg-emerald-600' },
    purple: { card: 'from-purple-50 to-fuchsia-50 border-purple-100', iconBg: 'bg-purple-600' },
    cyan: { card: 'from-cyan-50 to-sky-50 border-cyan-100', iconBg: 'bg-cyan-600' },
    rose: { card: 'from-rose-50 to-pink-50 border-rose-100', iconBg: 'bg-rose-600' },
};

// Render Downloads Grid (with Filter + Search)
window.filterDownloads = (cat) => {
    if (cat) {
        ACTIVE_DL_CAT = cat;
        document.querySelectorAll('#dl-filter-pills .dl-pill').forEach((btn) => {
            const isMatch = btn.textContent.trim().toUpperCase().startsWith(cat === 'ALL' ? 'ALL' : cat.slice(0, 4));
            btn.classList.toggle('bg-brandBlue', isMatch);
            btn.classList.toggle('text-white', isMatch);
            btn.classList.toggle('bg-slate-100', !isMatch);
            btn.classList.toggle('text-slate-600', !isMatch);
        });
    }
    const grid = document.getElementById('page-downloads-grid');
    if (!grid) return;

    const q = (document.getElementById('dl-search-input')?.value || '').trim().toLowerCase();
    const cmsDownloads = (CMS_CACHE?.downloads || []).filter((d) => d.isActive !== false);
    const items = cmsDownloads.length > 0 ? cmsDownloads : [
        { title: '2027–2028 Online Admission Application', category: 'ADMISSION', fileUrl: '#/admission/register', publishDate: new Date().toISOString(), isInternal: '#/admission/register' },
        { title: 'Exam Hall Tickets & Admit Cards', category: 'TIMETABLE', fileUrl: '#/admission/existing-student', publishDate: new Date().toISOString(), isInternal: '#/admission/existing-student' },
        { title: 'Published Exam Results & Score Cards', category: 'CIRCULAR', fileUrl: '#/admission/existing-student', publishDate: new Date().toISOString(), isInternal: '#/admission/existing-student' },
        { title: 'IIT-JEE / NEET / SSC Integrated Syllabus Overview', category: 'SYLLABUS', fileUrl: '#/student-life/academics', publishDate: new Date().toISOString(), isInternal: '#/student-life/academics' },
    ];

    const filtered = items.filter((d) => {
        const matchCat = ACTIVE_DL_CAT === 'ALL' || String(d.category || '').toUpperCase().includes(ACTIVE_DL_CAT);
        const matchQ = !q || String(d.title || '').toLowerCase().includes(q) || String(d.category || '').toLowerCase().includes(q);
        return matchCat && matchQ;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-8 text-center bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-500">No documents match your filter.</div>`;
        return;
    }

    grid.innerHTML = filtered.map((d) => {
        if (d.isInternal) {
            return `
                <a href="${esc(d.isInternal)}" onclick="navigateTo('${esc(d.isInternal.replace(/^#/, ''))}'); return false;"
                   class="p-5 rounded-2xl bg-white border border-slate-200 hover-lift flex items-center justify-between gap-3">
                    <div class="min-w-0">
                        <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black">${esc(d.category)}</span>
                        <h4 class="font-bold text-slate-900 text-sm mt-2 truncate">${esc(d.title)}</h4>
                        <p class="text-[11px] text-slate-500 mt-0.5">Open Interactive Portal</p>
                    </div>
                    <span class="w-10 h-10 rounded-xl bg-brandBlue text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-arrow-right"></i></span>
                </a>`;
        }
        return `
            <a href="${esc(resolveMediaUrl(d.fileUrl))}" target="_blank" rel="noopener"
               class="p-5 rounded-2xl bg-white border border-slate-200 hover-lift flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black">${esc(d.category)}</span>
                    <h4 class="font-bold text-slate-900 text-sm mt-2 truncate">${esc(d.title)}</h4>
                    <p class="text-[11px] text-slate-500 mt-0.5">Published: ${new Date(d.publishDate).toLocaleDateString('en-IN')}</p>
                </div>
                <span class="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0"><i class="fa-solid fa-download"></i></span>
            </a>`;
    }).join('');
};

// Render Program Cards Helper
const renderProgramsInto = (container, programs) => {
    if (!container || !Array.isArray(programs) || programs.length === 0) return;
    container.innerHTML = programs.map((p) => {
        const th = PROGRAM_STYLE_MAP[p.color] || PROGRAM_STYLE_MAP.blue;
        return `
            <div class="bg-gradient-to-br ${th.card} border rounded-2xl p-5 hover-lift">
                <div class="w-11 h-11 ${th.iconBg} rounded-xl flex items-center justify-center text-white mb-3 shadow-sm"><i class="fa-solid ${esc(p.icon || 'fa-book')}"></i></div>
                <h3 class="text-sm font-black text-slate-900 mb-1.5">${esc(p.title)}</h3>
                <p class="text-xs text-slate-600 leading-relaxed">${esc(p.description)}</p>
            </div>`;
    }).join('');
};

// ─────────────────────────────────────────────────────────────────────────────
// ONLINE FEE PAYMENT WORKSPACE RENDERER & HANDLERS
// ─────────────────────────────────────────────────────────────────────────────
window.selectFeeToPay = (feeId, maxDue) => {
    const sel = document.getElementById('pay-fee-structure-id');
    const amtInput = document.getElementById('pay-amount');
    if (sel) sel.value = feeId;
    if (amtInput && maxDue > 0) amtInput.value = maxDue;
    updateDynamicUpiQr();
    document.getElementById('fee-checkout-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

window.updateDynamicUpiQr = () => {
    const cfg = FEE_LOOKUP_STATE?.paymentConfig;
    const stu = FEE_LOOKUP_STATE?.student;
    if (!cfg) return;
    const amt = Number(document.getElementById('pay-amount')?.value || 0);
    const upiDeepLink = cfg.upiId
        ? `upi://pay?pa=${encodeURIComponent(cfg.upiId)}&pn=${encodeURIComponent(cfg.schoolName || 'JY School')}&tn=${encodeURIComponent(`Fee ${stu?.rollNo || ''}`)}&cu=INR${amt > 0 ? `&am=${amt}` : ''}`
        : '';

    const appBtn = document.getElementById('upi-app-deep-link');
    if (appBtn && upiDeepLink) appBtn.href = upiDeepLink;

    const qrImg = document.getElementById('school-qr-img');
    if (qrImg) {
        if (cfg.qrCodeUrl) {
            qrImg.src = resolveMediaUrl(cfg.qrCodeUrl);
        } else if (upiDeepLink) {
            qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiDeepLink)}`;
        }
    }
};

window.clearFeeMatches = () => {
    FEE_MULTI_MATCHES = [];
    FEE_SELECTED_ID = null;
    FEE_LOOKUP_STATE = null;
    document.getElementById('fee-multi-results')?.classList.add('hidden');
    document.getElementById('fee-workspace')?.classList.add('hidden');
};

window.selectPublicFeeStudent = async (studentId) => {
    if (!studentId) return;
    const errBox = document.getElementById('fee-lookup-error');
    const ws = document.getElementById('fee-workspace');
    if (errBox) errBox.innerHTML = '';

    // Show subtle loading bar above workspace
    if (ws) {
        ws.classList.remove('hidden');
        ws.innerHTML = `<div class="bg-white border border-emerald-200 rounded-2xl p-6 text-center text-xs font-bold text-emerald-700"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading selected student fee details...</div>`;
    }

    try {
        const res = await fetch(`${API_BASE}/api/website/public/fees/lookup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId }),
        });
        const json = await res.json();
        if (!json.success) {
            ws?.classList.add('hidden');
            if (errBox) errBox.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
            return;
        }
        FEE_SELECTED_ID = studentId;
        FEE_LOOKUP_STATE = json.data;
        if (FEE_MULTI_MATCHES.length > 1) {
            renderFeeStudentPicker(FEE_MULTI_MATCHES, document.getElementById('fee-query')?.value || '');
        }
        renderFeeWorkspace();
        document.getElementById('fee-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
        ws?.classList.add('hidden');
        if (errBox) errBox.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Unable to load selected student fee record. Please try again.</div>';
    }
};

const renderFeeStudentPicker = (matches, queryLabel) => {
    const box = document.getElementById('fee-multi-results');
    if (!box) return;
    if (!Array.isArray(matches) || matches.length === 0) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
    }

    box.classList.remove('hidden');
    box.innerHTML = `
        <div class="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 shadow-[0_8px_24px_rgba(12,46,122,0.06)] space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div class="flex items-center gap-2.5">
                    <span class="w-8 h-8 rounded-xl bg-indigo-50 text-brandBlue flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-users text-sm"></i>
                    </span>
                    <div>
                        <h3 class="text-sm sm:text-base font-black text-slate-900">
                            ${matches.length} Students Found${queryLabel ? ` for &ldquo;${esc(queryLabel)}&rdquo;` : ''}
                        </h3>
                        <p class="text-[11px] font-semibold text-slate-500">Click a student card below to view fees and pay online.</p>
                    </div>
                </div>
                <button type="button" onclick="clearFeeMatches()" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition">
                    <i class="fa-solid fa-xmark mr-1"></i>Clear
                </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                ${matches.map((m) => {
                    const isSelected = FEE_SELECTED_ID === m.id;
                    const due = Number(m.balanceDue || 0);
                    return `
                        <button type="button" onclick="selectPublicFeeStudent('${esc(m.id)}')"
                                class="text-left p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between gap-3 ${isSelected ? 'bg-emerald-50/70 border-emerald-500 shadow-sm' : 'bg-[#FAFBFD] hover:bg-white border-slate-200 hover:border-brandBlue hover:shadow-sm'}">
                            <div class="flex items-start gap-3">
                                ${m.photoUrl
                                    ? `<img src="${esc(resolveMediaUrl(m.photoUrl))}" alt="${esc(m.name)}" class="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0">`
                                    : `<div class="w-11 h-11 rounded-xl ${isSelected ? 'bg-emerald-600 text-white' : 'bg-indigo-100 text-brandBlue'} font-black text-base flex items-center justify-center shrink-0">${esc((m.name || 'S').charAt(0).toUpperCase())}</div>`}
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center justify-between gap-2">
                                        <h4 class="text-xs sm:text-sm font-black text-slate-900 truncate">${esc(m.name)}</h4>
                                    </div>
                                    <div class="flex flex-wrap items-center gap-1.5 mt-1">
                                        <span class="px-2 py-0.5 rounded-md bg-indigo-50 text-brandBlue text-[10px] font-black">${esc(m.rollNo)}</span>
                                        <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">${esc(m.className)}</span>
                                    </div>
                                </div>
                            </div>

                            <div class="text-[11px] text-slate-600 space-y-0.5 pt-2 border-t border-slate-200/70">
                                <div><span class="text-slate-400">Father:</span> <strong class="text-slate-800">${esc(m.fatherName || '-')}</strong></div>
                                ${m.phoneHint ? `<div><span class="text-slate-400">Mobile:</span> <strong class="text-slate-700">${esc(m.phoneHint)}</strong></div>` : ''}
                            </div>

                            <div class="flex items-center justify-between gap-2 pt-1">
                                <span class="px-2.5 py-1 rounded-full text-[10.5px] font-black ${due > 0 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
                                    ${due > 0 ? `Due: ${fmtINR(due)}` : 'All Cleared'}
                                </span>
                                <span class="text-[11px] font-black ${isSelected ? 'text-emerald-700' : 'text-brandBlue'}">
                                    ${isSelected ? 'Selected &check;' : 'Select & Pay &rarr;'}
                                </span>
                            </div>
                        </button>`;
                }).join('')}
            </div>
        </div>
    `;
};

const renderFeeWorkspace = () => {
    const ws = document.getElementById('fee-workspace');
    if (!ws || !FEE_LOOKUP_STATE) return;
    const { student, summary, feeItems, recentPayments, paymentConfig } = FEE_LOOKUP_STATE;
    const unpaidItems = feeItems.filter((f) => f.amountDue > 0);
    const defaultFee = unpaidItems[0] || feeItems[0];

    ws.classList.remove('hidden');
    ws.innerHTML = `
        <!-- Student Info & Summary Banner -->
        <div class="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div class="flex items-center gap-3.5">
                    ${student.photoUrl
                        ? `<img src="${esc(resolveMediaUrl(student.photoUrl))}" alt="${esc(student.name)}" class="w-12 h-12 rounded-2xl object-cover border border-indigo-100 shadow-xs shrink-0">`
                        : `<div class="w-12 h-12 rounded-2xl bg-indigo-100 text-brandBlue font-black text-lg flex items-center justify-center shrink-0">${esc((student.name || 'S').charAt(0).toUpperCase())}</div>`}
                    <div>
                        <h3 class="text-base sm:text-lg font-black text-slate-900">${esc(student.name)}</h3>
                        <p class="text-xs font-semibold text-slate-500">
                            Roll No: <strong class="text-brandBlue">${esc(student.rollNo)}</strong> &bull;
                            Class: <strong>${esc(student.className || '-')}</strong> &bull;
                            Father: <strong>${esc(student.fatherName || '-')}</strong>
                            ${student.phone ? `&bull; Mobile: <strong>${esc(student.phone)}</strong>` : ''}
                        </p>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    ${FEE_MULTI_MATCHES.length > 1 ? `
                        <button type="button" onclick="document.getElementById('fee-multi-results')?.scrollIntoView({ behavior: 'smooth', block: 'center' })"
                                class="px-3.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-black cursor-pointer transition">
                            <i class="fa-solid fa-repeat mr-1"></i>Switch Student (${FEE_MULTI_MATCHES.length})
                        </button>
                    ` : ''}
                    <span class="px-3.5 py-1.5 rounded-full bg-indigo-50 text-brandBlue text-xs font-black">AY ${esc(student.academicYear)}</span>
                </div>
            </div>

            <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div class="text-[10px] font-black text-slate-500 uppercase">Total Applicable Fee</div>
                    <div class="text-xl font-black text-slate-900 mt-1">${fmtINR(summary.totalFee - summary.totalDiscount)}</div>
                </div>
                <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <div class="text-[10px] font-black text-emerald-700 uppercase">Verified Paid</div>
                    <div class="text-xl font-black text-emerald-700 mt-1">${fmtINR(summary.totalPaid)}</div>
                </div>
                <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                    <div class="text-[10px] font-black text-amber-700 uppercase">Pending Verification</div>
                    <div class="text-xl font-black text-amber-700 mt-1">${fmtINR(summary.totalPendingApproval)}</div>
                </div>
                <div class="p-4 rounded-2xl bg-rose-50 border border-rose-200">
                    <div class="text-[10px] font-black text-rose-700 uppercase">Balance Due</div>
                    <div class="text-xl font-black text-rose-700 mt-1">${fmtINR(summary.totalBalance)}</div>
                </div>
            </div>
        </div>

        <!-- Fee Items + Checkout Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- Left: Fee Breakdown & Payment History (7 cols) -->
            <div class="lg:col-span-7 space-y-6">
                <div class="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div class="p-4 sm:p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                        <h3 class="text-sm font-black text-slate-900"><i class="fa-solid fa-file-invoice-dollar text-brandBlue mr-2"></i>Fee Heads &amp; Installments</h3>
                        <span class="text-[11px] font-bold text-slate-500">${feeItems.length} Fee Item(s)</span>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-xs text-left border-collapse">
                            <thead>
                                <tr class="bg-slate-50/70 text-[10px] font-black text-slate-500 uppercase border-b border-slate-200">
                                    <th class="p-3.5">Fee Head</th>
                                    <th class="p-3.5">Total</th>
                                    <th class="p-3.5">Paid</th>
                                    <th class="p-3.5">Due</th>
                                    <th class="p-3.5">Status</th>
                                    <th class="p-3.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                ${feeItems.length === 0 ? `
                                    <tr><td colspan="6" class="p-6 text-center text-slate-500 font-semibold">No fee structures assigned to this student/class yet. Please contact school finance desk.</td></tr>
                                ` : feeItems.map((fi) => {
                                    const badge = fi.status === 'PAID'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : fi.status === 'PENDING_APPROVAL'
                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                            : 'bg-rose-50 text-rose-700 border-rose-200';
                                    return `
                                        <tr class="hover:bg-slate-50/60">
                                            <td class="p-3.5">
                                                <div class="font-black text-slate-900">${esc(fi.name)}</div>
                                                <div class="text-[10px] text-slate-500">${esc(fi.term)} &bull; Due: ${new Date(fi.dueDate).toLocaleDateString('en-IN')}</div>
                                            </td>
                                            <td class="p-3.5 font-bold">${fmtINR(fi.effectiveAmount)}</td>
                                            <td class="p-3.5 font-bold text-emerald-700">${fmtINR(fi.paidAmount)}</td>
                                            <td class="p-3.5 font-black text-rose-700">${fmtINR(fi.amountDue)}</td>
                                            <td class="p-3.5"><span class="px-2 py-0.5 rounded-full border text-[10px] font-black ${badge}">${esc(fi.status.replace('_', ' '))}</span></td>
                                            <td class="p-3.5 text-right">
                                                ${fi.amountDue > 0 ? `
                                                    <button type="button" onclick="selectFeeToPay('${esc(fi.id)}', ${fi.amountDue})"
                                                            class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer">
                                                        Pay Now
                                                    </button>
                                                ` : `<span class="text-[11px] font-bold text-emerald-600"><i class="fa-solid fa-circle-check mr-1"></i>Cleared</span>`}
                                            </td>
                                        </tr>`;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Recent Payment History -->
                <div class="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
                    <div class="p-4 sm:p-5 border-b border-slate-100 bg-slate-50">
                        <h3 class="text-sm font-black text-slate-900"><i class="fa-solid fa-clock-rotate-left text-brandOrange mr-2"></i>Recent Payment History</h3>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-xs text-left border-collapse">
                            <thead>
                                <tr class="bg-slate-50/70 text-[10px] font-black text-slate-500 uppercase border-b border-slate-200">
                                    <th class="p-3">Date</th>
                                    <th class="p-3">Fee Head</th>
                                    <th class="p-3">Amount</th>
                                    <th class="p-3">Method / UTR</th>
                                    <th class="p-3">Status</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                ${recentPayments.length === 0 ? `
                                    <tr><td colspan="5" class="p-5 text-center text-slate-500">No payments recorded yet.</td></tr>
                                ` : recentPayments.map((rp) => {
                                    const sb = rp.status === 'PAID'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : rp.status === 'REJECTED'
                                            ? 'bg-rose-50 text-rose-700'
                                            : 'bg-amber-50 text-amber-700';
                                    return `
                                        <tr>
                                            <td class="p-3 whitespace-nowrap">${new Date(rp.paymentDate).toLocaleDateString('en-IN')}</td>
                                            <td class="p-3 font-bold text-slate-900">${esc(rp.feeName)}</td>
                                            <td class="p-3 font-black text-emerald-700">${fmtINR(rp.amountPaid)}</td>
                                            <td class="p-3"><span class="font-bold">${esc(rp.method)}</span>${rp.utrNumber ? ` <span class="text-slate-500">(${esc(rp.utrNumber)})</span>` : ''}</td>
                                            <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-black ${sb}">${esc(rp.status)}</span></td>
                                        </tr>`;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Right: Checkout / Pay Now Box (5 cols) -->
            <div id="fee-checkout-box" class="lg:col-span-5 bg-white border-2 border-emerald-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                        <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase">Step 2 • Instant Payment</span>
                        <h3 class="text-base font-black text-slate-900 mt-1">Scan &amp; Submit Payment Proof</h3>
                    </div>
                    <i class="fa-solid fa-shield-check text-2xl text-emerald-600"></i>
                </div>

                <!-- School UPI / QR / Bank Box -->
                <div class="bg-gradient-to-br from-[#ECFDF5] to-[#F8FAFF] border border-emerald-200 rounded-2xl p-4 space-y-3 text-center">
                    ${(paymentConfig.qrCodeUrl || paymentConfig.upiId) ? `
                        <img id="school-qr-img" src="${paymentConfig.qrCodeUrl ? esc(resolveMediaUrl(paymentConfig.qrCodeUrl)) : `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${paymentConfig.upiId}&pn=${paymentConfig.schoolName || 'JY School'}&cu=INR`)}`}"
                             alt="School Fee Payment QR" class="w-40 h-40 mx-auto rounded-2xl bg-white p-2 border border-emerald-200 shadow-sm object-contain">
                        ${paymentConfig.upiId ? `
                            <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                                <span class="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-black text-slate-800">${esc(paymentConfig.upiId)}</span>
                                <button type="button" onclick="copyText('${esc(paymentConfig.upiId)}', this)" class="px-3 py-1 rounded-lg bg-brandBlue text-white text-[11px] font-black cursor-pointer">
                                    <i class="fa-solid fa-copy mr-1"></i>Copy UPI
                                </button>
                                <a id="upi-app-deep-link" href="upi://pay?pa=${encodeURIComponent(paymentConfig.upiId)}&pn=${encodeURIComponent(paymentConfig.schoolName || 'JY School')}&cu=INR"
                                   class="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black">
                                    <i class="fa-solid fa-mobile-screen mr-1"></i>Open UPI App
                                </a>
                            </div>
                        ` : ''}
                    ` : `
                        <div class="py-3 text-xs font-bold text-slate-600">
                            <i class="fa-solid fa-building-columns text-2xl text-brandBlue mb-2 block"></i>
                            Pay to School Official Account / Office &amp; enter your UTR reference below.
                        </div>
                    `}
                    ${paymentConfig.bankAccountNumber ? `
                        <div class="text-[11px] text-slate-600 bg-white/90 rounded-xl p-2.5 border border-slate-200 text-left space-y-0.5">
                            <div><strong>Bank:</strong> ${esc(paymentConfig.bankName || 'School Bank')}</div>
                            <div><strong>A/C No:</strong> ${esc(paymentConfig.bankAccountNumber)} &bull; <strong>IFSC:</strong> ${esc(paymentConfig.bankIfsc || '-')}</div>
                        </div>
                    ` : ''}
                </div>

                ${feeItems.length === 0 ? `
                    <div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                        No active fee head found for this student. Contact Finance Office on +91 ${esc(paymentConfig.phone || '9502924437')}.
                    </div>
                ` : `
                    <form id="public-fee-pay-form" class="space-y-3.5">
                        <div>
                            <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Select Fee Head *</label>
                            <select id="pay-fee-structure-id" required onchange="const opt=this.selectedOptions[0]; if(opt && Number(opt.dataset.due)>0){ document.getElementById('pay-amount').value=opt.dataset.due; updateDynamicUpiQr(); }"
                                    class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-600">
                                ${feeItems.map((fi) => `<option value="${esc(fi.id)}" data-due="${fi.amountDue}" ${defaultFee && fi.id === defaultFee.id ? 'selected' : ''}>${esc(fi.name)} (${esc(fi.term)}) — Due: ${fmtINR(fi.amountDue)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Amount (₹) *</label>
                                <input id="pay-amount" required type="number" min="1" step="any" oninput="updateDynamicUpiQr()"
                                       value="${defaultFee && defaultFee.amountDue > 0 ? defaultFee.amountDue : (defaultFee?.effectiveAmount || '')}"
                                       class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black outline-none focus:border-emerald-600">
                            </div>
                            <div>
                                <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Payment Mode *</label>
                                <select id="pay-method" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-600">
                                    <option value="UPI">UPI / PhonePe / GPay</option>
                                    <option value="BANK_TRANSFER">Bank NEFT / IMPS</option>
                                    <option value="ONLINE">Online Card / NetBanking</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">UTR / Transaction Reference No *</label>
                            <input id="pay-utr" required type="text" placeholder="e.g. 432198765432" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-600">
                        </div>
                        <div>
                            <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Upload Payment Screenshot (Optional)</label>
                            <input id="pay-screenshot-file" type="file" accept="image/*" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-semibold">
                        </div>
                        <div>
                            <label class="block text-[11px] font-black text-slate-600 uppercase mb-1">Remarks (Optional)</label>
                            <input id="pay-remarks" type="text" placeholder="Paid by parent" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none">
                        </div>
                        <button type="submit" id="pay-submit-btn" class="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black shadow-md transition cursor-pointer">
                            <i class="fa-solid fa-circle-check mr-1.5"></i>Submit Payment for Verification
                        </button>
                    </form>
                `}
                <div id="pay-submit-result"></div>
            </div>
        </div>
    `;

    updateDynamicUpiQr();
    bindPaySubmitForm();
};

const bindOnce = (formId, handler) => {
    const form = document.getElementById(formId);
    if (!form || form.dataset.bound === 'true') return;
    form.dataset.bound = 'true';
    form.addEventListener('submit', handler);
};

const bindPaySubmitForm = () => {
    bindOnce('public-fee-pay-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('pay-submit-result');
        const btn = document.getElementById('pay-submit-btn');
        if (!FEE_LOOKUP_STATE) return;

        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Submitting Payment...';
        out.innerHTML = '';

        try {
            let screenshotUrl = null;
            const fileInput = document.getElementById('pay-screenshot-file');
            if (fileInput?.files?.[0]) {
                const fd = new FormData();
                fd.append('file', fileInput.files[0]);
                const upRes = await fetch(`${API_BASE}/api/uploads/share`, { method: 'POST', body: fd });
                const upJson = await upRes.json();
                if (upJson.success && upJson.data?.url) {
                    screenshotUrl = upJson.data.url;
                }
            }

            const res = await fetch(`${API_BASE}/api/website/public/fees/pay`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentId: FEE_LOOKUP_STATE.student.id,
                    rollNo: FEE_LOOKUP_STATE.student.rollNo,
                    feeStructureId: document.getElementById('pay-fee-structure-id').value,
                    amountPaid: Number(document.getElementById('pay-amount').value),
                    method: document.getElementById('pay-method').value,
                    utrNumber: document.getElementById('pay-utr').value,
                    screenshotUrl,
                    remarks: document.getElementById('pay-remarks').value,
                }),
            });
            const json = await res.json();
            if (!json.success) {
                out.innerHTML = `<div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                return;
            }
            const p = json.data;
            out.innerHTML = `
                <div id="printable-portal-area" class="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 space-y-3 text-xs">
                    <div class="flex items-center justify-between border-b border-emerald-200 pb-2">
                        <strong class="text-emerald-800 text-sm"><i class="fa-solid fa-circle-check mr-1"></i>Payment Submitted!</strong>
                        <button type="button" onclick="window.print()" class="no-print px-3 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-black"><i class="fa-solid fa-print mr-1"></i>Print Slip</button>
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-slate-700">
                        <div><span class="text-slate-500 block text-[10px]">Receipt Ref</span><strong class="break-all">${esc(p.receiptNo)}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Amount</span><strong class="text-emerald-700">${fmtINR(p.amountPaid)}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Student</span><strong>${esc(p.studentName)} (${esc(p.rollNo)})</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">UTR Ref</span><strong>${esc(p.utrNumber)}</strong></div>
                    </div>
                    <p class="text-[11px] text-emerald-800 font-semibold">Your payment is queued in School Finance ERP for quick office verification.</p>
                </div>`;
        } catch {
            out.innerHTML = `<div class="p-3.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">Network error submitting payment. Please try again.</div>`;
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-circle-check mr-1.5"></i>Submit Payment for Verification';
        }
    });
};

// ─────────────────────────────────────────────────────────────────────────────
// BIND FORM HANDLERS ON SUB-PAGES
// ─────────────────────────────────────────────────────────────────────────────
const bindPageForms = () => {
    // 1. Results Lookup
    bindOnce('results-lookup-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('results-output');
        out.innerHTML = '<p class="text-xs font-bold text-indigo-600">Fetching verified marks memo...</p>';
        try {
            const res = await fetch(`${API_BASE}/api/website/public/results`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    examId: document.getElementById('res-exam-id').value,
                    rollNo: document.getElementById('res-roll').value,
                    dob: document.getElementById('res-dob').value,
                }),
            });
            const json = await res.json();
            if (!json.success) {
                out.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                return;
            }
            const { student, school, examResults } = json.data;
            out.innerHTML = `
                <div id="printable-portal-area" class="border-2 border-brandBlue rounded-2xl p-6 bg-white space-y-5">
                    <div class="flex flex-wrap justify-between items-center border-b border-slate-200 pb-4 gap-3">
                        <div>
                            <h3 class="text-lg font-black text-brandBlue">${esc(school.schoolName)}</h3>
                            <p class="text-xs text-slate-500">${esc(school.address)}</p>
                        </div>
                        <button type="button" onclick="window.print()" class="no-print px-4 py-2 rounded-xl bg-brandBlue text-white text-xs font-black cursor-pointer"><i class="fa-solid fa-print mr-1"></i> Print Score Card</button>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#F8FAFF] p-3 rounded-xl text-xs">
                        <div><span class="text-slate-400 block">Student</span><strong>${esc(student.name)}</strong></div>
                        <div><span class="text-slate-400 block">Roll No</span><strong>${esc(student.rollNo)}</strong></div>
                        <div><span class="text-slate-400 block">Class</span><strong>${esc(student.className)}</strong></div>
                        <div><span class="text-slate-400 block">Father Name</span><strong>${esc(student.fatherName || '-')}</strong></div>
                    </div>
                    ${examResults.map((er) => `
                        <div class="space-y-2">
                            <div class="flex flex-wrap justify-between items-center bg-indigo-50 px-3 py-2 rounded-lg text-xs font-black text-brandBlue gap-2">
                                <span>${esc(er.examName)} (${esc(er.term)})</span>
                                <span>Total: ${er.totalObtained}/${er.totalMax} (${er.overallPercentage}% &bull; Grade ${esc(er.overallGrade)} &bull; ${esc(er.status)})</span>
                            </div>
                            <table class="w-full text-xs border-collapse border border-slate-200">
                                <thead><tr class="bg-slate-50"><th class="border p-2 text-left">Subject</th><th class="border p-2">Obtained</th><th class="border p-2">Max</th><th class="border p-2">Grade</th></tr></thead>
                                <tbody>
                                    ${er.subjects.map((s) => `<tr><td class="border p-2 font-bold">${esc(s.subjectName)}</td><td class="border p-2 text-center font-black">${s.marksObtained}</td><td class="border p-2 text-center">${s.maxMarks}</td><td class="border p-2 text-center font-bold">${esc(s.grade)}</td></tr>`).join('')}
                                </tbody>
                            </table>
                        </div>
                    `).join('')}
                </div>`;
        } catch {
            out.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Unable to connect to results server.</div>';
        }
    });

    // 2. Hall Ticket Lookup
    bindOnce('hallticket-lookup-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('hallticket-output');
        out.innerHTML = '<p class="text-xs font-bold text-emerald-700">Generating official admit card...</p>';
        try {
            const res = await fetch(`${API_BASE}/api/website/public/hall-ticket`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    examId: document.getElementById('ht-exam-id').value,
                    rollNo: document.getElementById('ht-roll').value,
                    dob: document.getElementById('ht-dob').value,
                }),
            });
            const json = await res.json();
            if (!json.success) {
                out.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                return;
            }
            const { student, exam, schedule, school } = json.data;
            out.innerHTML = `
                <div id="printable-portal-area" class="border-2 border-emerald-700 rounded-2xl p-6 bg-white space-y-4">
                    <div class="flex flex-wrap justify-between items-center border-b border-slate-200 pb-4 gap-3">
                        <div>
                            <h3 class="text-lg font-black text-brandBlue">${esc(school.schoolName)}</h3>
                            <p class="text-xs font-black text-emerald-700 uppercase">OFFICIAL ADMIT CARD / HALL TICKET — ${esc(exam.name)}</p>
                        </div>
                        <button type="button" onclick="window.print()" class="no-print px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"><i class="fa-solid fa-print mr-1"></i> Print Hall Ticket</button>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 bg-emerald-50/60 p-3 rounded-xl text-xs">
                        <div><span class="text-slate-500 block">Candidate</span><strong>${esc(student.name)}</strong></div>
                        <div><span class="text-slate-500 block">Hall Ticket / Roll</span><strong>${esc(student.rollNo)}</strong></div>
                        <div><span class="text-slate-500 block">Class</span><strong>${esc(student.className)}</strong></div>
                        <div><span class="text-slate-500 block">Father Name</span><strong>${esc(student.fatherName || '-')}</strong></div>
                    </div>
                    <table class="w-full text-xs border-collapse border border-slate-200">
                        <thead><tr class="bg-slate-50"><th class="border p-2 text-left">Subject</th><th class="border p-2">Date</th><th class="border p-2">Time</th><th class="border p-2">Hall</th></tr></thead>
                        <tbody>
                            ${schedule.length > 0 ? schedule.map((sc) => `<tr><td class="border p-2 font-bold">${esc(sc.subject)}</td><td class="border p-2 text-center">${new Date(sc.date).toLocaleDateString('en-IN')}</td><td class="border p-2 text-center">${esc(sc.time)}</td><td class="border p-2 text-center">${esc(sc.room)}</td></tr>`).join('') : '<tr><td colspan="4" class="p-3 text-center text-slate-500">Schedule announced at examination desk.</td></tr>'}
                        </tbody>
                    </table>
                    <p class="text-[11px] text-slate-600"><strong>Instructions:</strong> ${esc(school.instructions)}</p>
                </div>`;
        } catch {
            out.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Unable to generate hall ticket.</div>';
        }
    });

    // 3. Admission Status Lookup
    bindOnce('admission-lookup-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('admission-output');
        const phone = document.getElementById('adm-phone').value;
        out.innerHTML = '<p class="text-xs font-bold text-indigo-600">Checking application status...</p>';
        try {
            const res = await fetch(`${API_BASE}/api/website/public/admission-status?phone=${encodeURIComponent(phone)}`);
            const json = await res.json();
            if (!json.success || !json.data || json.data.length === 0) {
                out.innerHTML = '<div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">No admission inquiry found for this mobile number.</div>';
                return;
            }
            out.innerHTML = json.data.map((inq) => `
                <div class="p-4 rounded-2xl bg-[#F8FAFF] border border-indigo-100 flex items-center justify-between text-xs mb-2">
                    <div>
                        <strong class="text-sm text-slate-900">${esc(inq.studentName)}</strong>
                        <p class="text-slate-500">Class: ${esc(inq.classApplied || '-')} &bull; Applied: ${new Date(inq.createdAt).toLocaleDateString('en-IN')}</p>
                    </div>
                    <span class="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 font-black uppercase">${esc(inq.status)}</span>
                </div>`).join('');
        } catch {
            out.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Failed checking admission status.</div>';
        }
    });

    // 4. Online Admission Registration Submit
    bindOnce('public-admission-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('public-admission-result');
        const btn = document.getElementById('adm-submit-btn');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Submitting Application...';
        try {
            let studentImage = null;
            const photoFile = document.getElementById('adm-photo-file')?.files?.[0];
            if (photoFile) {
                const fd = new FormData();
                fd.append('file', photoFile);
                const upRes = await fetch(`${API_BASE}/api/uploads/image`, { method: 'POST', body: fd });
                const upJson = await upRes.json();
                if (upJson.success && upJson.data?.url) studentImage = upJson.data.url;
            }

            const fatherPhone = document.getElementById('adm-fatherPhone').value.trim();
            const res = await fetch(`${API_BASE}/api/admissions/apply`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentName: document.getElementById('adm-studentName').value,
                    academicYear: document.getElementById('adm-academicYear').value,
                    classApplied: document.getElementById('adm-classApplied').value,
                    gender: document.getElementById('adm-gender').value,
                    dob: document.getElementById('adm-dob').value,
                    aadharNo: document.getElementById('adm-aadharNo').value,
                    previousSchool: document.getElementById('adm-previousSchool').value,
                    studentImage,
                    fatherName: document.getElementById('adm-fatherName').value,
                    fatherPhone,
                    phone: fatherPhone,
                    motherName: document.getElementById('adm-motherName').value,
                    address: document.getElementById('adm-address').value,
                    paymentMethod: 'ONLINE',
                    paymentStatus: 'PENDING',
                    termsAccepted: document.getElementById('adm-terms').checked,
                }),
            });
            const json = await res.json();
            if (!json.success) {
                out.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                return;
            }
            const app = json.data;
            out.innerHTML = `
                <div id="printable-portal-area" class="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 space-y-3 text-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                        <strong class="text-sm text-emerald-800"><i class="fa-solid fa-circle-check mr-1.5"></i>Admission Application Submitted!</strong>
                        <button type="button" onclick="window.print()" class="no-print px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-black"><i class="fa-solid fa-print mr-1"></i>Print Acknowledgement</button>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div><span class="text-slate-500 block text-[10px]">Application ID</span><strong class="break-all">${esc(app.id)}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Student Name</span><strong>${esc(app.studentName)}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Class &amp; Year</span><strong>${esc(app.classApplied)} (${esc(app.academicYear || '2027-28')})</strong></div>
                    </div>
                    <p class="text-[11px] text-emerald-800 font-semibold">Our admissions coordinator will contact <strong>${esc(app.phone)}</strong> shortly to schedule student interaction &amp; document verification.</p>
                </div>`;
            e.target.reset();
        } catch {
            out.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Failed submitting admission form. Please verify your internet connection.</div>';
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i>Submit Admission Application';
        }
    });

    // 5. Pay Fees Lookup Form (Roll No, Mobile No, or Name — No DOB required)
    bindOnce('fee-lookup-form', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('fee-lookup-error');
        const multiBox = document.getElementById('fee-multi-results');
        const ws = document.getElementById('fee-workspace');
        const btn = document.getElementById('fee-lookup-btn');
        const query = (document.getElementById('fee-query')?.value || '').trim();

        if (!query || query.length < 2) {
            errBox.innerHTML = `<div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">Please enter Student Roll Number, Mobile Number, or Name.</div>`;
            return;
        }

        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Searching...';
        errBox.innerHTML = '';

        try {
            const res = await fetch(`${API_BASE}/api/website/public/fees/lookup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query }),
            });
            const json = await res.json();
            if (!json.success) {
                FEE_MULTI_MATCHES = [];
                FEE_SELECTED_ID = null;
                FEE_LOOKUP_STATE = null;
                multiBox?.classList.add('hidden');
                ws?.classList.add('hidden');
                errBox.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                return;
            }

            if (json.mode === 'MULTIPLE' || Array.isArray(json.data?.matches)) {
                FEE_MULTI_MATCHES = json.data?.matches || [];
                FEE_SELECTED_ID = null;
                FEE_LOOKUP_STATE = null;
                ws?.classList.add('hidden');
                renderFeeStudentPicker(FEE_MULTI_MATCHES, json.data?.query || query);
                multiBox?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                FEE_MULTI_MATCHES = [];
                FEE_LOOKUP_STATE = json.data;
                FEE_SELECTED_ID = json.data?.student?.id || null;
                multiBox?.classList.add('hidden');
                renderFeeWorkspace();
                ws?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        } catch {
            errBox.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Unable to connect to fee server. Please try again.</div>';
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i><span>Check Due &amp; Pay Now</span>';
        }
    });

    // 6. Counselling & Contact WhatsApp Forms
    bindOnce('counselling-form', (e) => {
        e.preventDefault();
        const name = document.getElementById('cns-name').value;
        const phone = document.getElementById('cns-phone').value;
        const topic = document.getElementById('cns-topic').value;
        const num = String(CMS_CACHE?.settings?.whatsappNumber || '919502924437').replace(/\D/g, '');
        const msg = `Hello JY School! I would like to book a Counselling Session.\nName: ${name}\nPhone: ${phone}\nTopic: ${topic}`;
        window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });

    bindOnce('contact-whatsapp-form', (e) => {
        e.preventDefault();
        const name = document.getElementById('cnt-name').value;
        const phone = document.getElementById('cnt-phone').value;
        const msgTxt = document.getElementById('cnt-msg').value;
        const num = String(CMS_CACHE?.settings?.whatsappNumber || '919502924437').replace(/\D/g, '');
        const msg = `Hello JY School Website Inquiry:\nName: ${name}\nPhone: ${phone}\nMessage: ${msgTxt}`;
        window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });

    bindOnce('contact-enquiry-form', (e) => {
        e.preventDefault();
        const name = document.getElementById('enq-name').value;
        const phone = document.getElementById('enq-phone').value;
        const studentClass = document.getElementById('enq-class').value;
        const topic = document.getElementById('enq-topic').value;
        const msgTxt = document.getElementById('enq-message').value;
        const num = String(CMS_CACHE?.settings?.whatsappNumber || '919502924437').replace(/\D/g, '');
        const msg = `Hello JY School Office Enquiry:\nName: ${name}\nMobile: ${phone}\nClass: ${studentClass}\nTopic: ${topic}\nMessage: ${msgTxt}`;
        window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
        const out = document.getElementById('enq-output');
        if (out) {
            out.innerHTML = `<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"><i class="fa-solid fa-circle-check mr-1.5"></i>Thank you, ${esc(name)}! Your enquiry details are ready on WhatsApp and our admissions office will contact ${esc(phone)} shortly.</div>`;
        }
    });

    // 7. Student Attendance Report Lookup (Roll No + DOB verified)
    bindOnce('attendance-lookup-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('attendance-output');
        out.innerHTML = '<p class="text-xs font-bold text-purple-700">Fetching verified student attendance report...</p>';
        try {
            const res = await fetch(`${API_BASE}/api/website/public/attendance`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rollNo: document.getElementById('att-roll').value,
                    dob: document.getElementById('att-dob').value,
                }),
            });
            const json = await res.json();
            if (!json.success) {
                out.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                return;
            }
            const { student, school, summary, recentRecords } = json.data;
            out.innerHTML = `
                <div id="printable-portal-area" class="border-2 border-purple-600 rounded-2xl p-6 bg-white space-y-5">
                    <div class="flex flex-wrap justify-between items-center border-b border-slate-200 pb-4 gap-3">
                        <div>
                            <h3 class="text-lg font-black text-brandBlue">${esc(school.schoolName)}</h3>
                            <p class="text-xs font-black text-purple-700 uppercase">OFFICIAL ATTENDANCE REPORT — ${esc(student.academicYear)}</p>
                        </div>
                        <button type="button" onclick="window.print()" class="no-print px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-black cursor-pointer"><i class="fa-solid fa-print mr-1"></i> Print Report</button>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#FAF5FF] p-3 rounded-xl text-xs">
                        <div><span class="text-slate-400 block">Student</span><strong>${esc(student.name)}</strong></div>
                        <div><span class="text-slate-400 block">Roll No</span><strong>${esc(student.rollNo)}</strong></div>
                        <div><span class="text-slate-400 block">Class</span><strong>${esc(student.className)}</strong></div>
                        <div><span class="text-slate-400 block">Father Name</span><strong>${esc(student.fatherName || '-')}</strong></div>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                        <div class="p-3 rounded-2xl bg-indigo-50 border border-indigo-100"><div class="text-xl font-black text-brandBlue">${summary.percentage}%</div><div class="text-[10px] font-bold text-slate-600">Attendance Rate</div></div>
                        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200"><div class="text-xl font-black text-slate-900">${summary.totalDays}</div><div class="text-[10px] font-bold text-slate-600">Recorded Days</div></div>
                        <div class="p-3 rounded-2xl bg-emerald-50 border border-emerald-200"><div class="text-xl font-black text-emerald-700">${summary.presentCount}</div><div class="text-[10px] font-bold text-emerald-700">Present</div></div>
                        <div class="p-3 rounded-2xl bg-rose-50 border border-rose-200"><div class="text-xl font-black text-rose-700">${summary.absentCount}</div><div class="text-[10px] font-bold text-rose-700">Absent</div></div>
                        <div class="p-3 rounded-2xl bg-amber-50 border border-amber-200"><div class="text-xl font-black text-amber-700">${summary.monthPresent}/${summary.monthTotal}</div><div class="text-[10px] font-bold text-amber-800">This Month</div></div>
                    </div>
                    <div class="overflow-x-auto rounded-xl border border-slate-200">
                        <table class="w-full text-xs border-collapse">
                            <thead><tr class="bg-slate-50"><th class="border p-2 text-left">Date</th><th class="border p-2 text-center">Status</th><th class="border p-2 text-left">Remark</th></tr></thead>
                            <tbody>
                                ${recentRecords.length > 0 ? recentRecords.map((r) => {
                                    const badge = r.status === 'PRESENT' ? 'bg-emerald-50 text-emerald-700' : r.status === 'ABSENT' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800';
                                    return `<tr><td class="border p-2 font-bold">${new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td><td class="border p-2 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-black ${badge}">${esc(r.status)}</span></td><td class="border p-2 text-slate-500">${esc(r.note || '—')}</td></tr>`;
                                }).join('') : '<tr><td colspan="3" class="p-4 text-center text-slate-500">No daily attendance logs recorded yet.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>`;
        } catch {
            out.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Unable to fetch attendance report.</div>';
        }
    });

    // 8. Dynamic Event / Talent Test Registration Form (with Auto-Compressed Student Photo)
    const photoInputEl = document.getElementById('er-photo-file');
    if (photoInputEl && !photoInputEl.dataset.bound) {
        photoInputEl.dataset.bound = '1';
        photoInputEl.addEventListener('change', async (ev) => {
            const rawFile = ev.target.files?.[0];
            const previewEl = document.getElementById('er-photo-preview');
            const statusEl = document.getElementById('er-photo-status');
            if (!rawFile) {
                COMPRESSED_STUDENT_PHOTO = null;
                return;
            }
            if (statusEl) statusEl.textContent = 'Compressing photo...';
            const compressed = await compressImageFile(rawFile, { maxW: 480, maxH: 600, maxKB: 85 });
            COMPRESSED_STUDENT_PHOTO = compressed?.file || rawFile;
            if (previewEl && compressed?.dataUrl) {
                previewEl.innerHTML = `<img src="${compressed.dataUrl}" alt="Student Preview" class="w-full h-full object-cover">`;
            }
            if (statusEl && compressed) {
                statusEl.textContent = `Ready (${compressed.origKB}KB → ${compressed.sizeKB}KB)`;
                statusEl.className = 'text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200';
            }
        });
    }

    const ssInputEl = document.getElementById('er-screenshot-file');
    if (ssInputEl && !ssInputEl.dataset.bound) {
        ssInputEl.dataset.bound = '1';
        ssInputEl.addEventListener('change', async (ev) => {
            const rawFile = ev.target.files?.[0];
            const ssStatus = document.getElementById('er-screenshot-status');
            if (rawFile && ssStatus) {
                ssStatus.textContent = `${Math.max(1, Math.round(rawFile.size / 1024))}KB attached`;
            }
        });
    }

    bindOnce('exam-reg-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('exam-reg-result');
        const btn = document.getElementById('er-submit-btn');
        const activeSlug = getActiveEventSlug();
        const cfg = ACTIVE_EVENT_CONFIG || {};
        const isFree = Boolean(cfg.isFreeEvent) || Number(cfg.registrationFee ?? 0) <= 0;
        const villageInputVal = String(document.getElementById('er-village')?.value || '').trim();
        if (cfg.formConfig?.showVillage !== false && !villageInputVal) {
            out.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">Please enter Village / Town name.</div>`;
            document.getElementById('er-village')?.focus();
            return;
        }

        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Compressing &amp; Submitting...';
        out.innerHTML = '';

        try {
            let photoUrl = null;
            const rawPhotoFile = COMPRESSED_STUDENT_PHOTO || document.getElementById('er-photo-file')?.files?.[0];
            if (rawPhotoFile) {
                const compressedPhoto = COMPRESSED_STUDENT_PHOTO
                    ? { file: COMPRESSED_STUDENT_PHOTO }
                    : await compressImageFile(rawPhotoFile, { maxW: 480, maxH: 600, maxKB: 85 });
                if (compressedPhoto?.file) {
                    const pfd = new FormData();
                    pfd.append('file', compressedPhoto.file);
                    const photoRes = await fetch(`${API_BASE}/api/uploads/share`, { method: 'POST', body: pfd });
                    const photoJson = await photoRes.json();
                    if (photoJson.success && photoJson.data?.url) photoUrl = photoJson.data.url;
                }
            }

            let paymentScreenshotUrl = null;
            if (!isFree) {
                const fileEl = document.getElementById('er-screenshot-file');
                if (fileEl?.files?.[0]) {
                    const compressedSs = await compressImageFile(fileEl.files[0], { maxW: 1080, maxH: 1440, maxKB: 200 });
                    const fd = new FormData();
                    fd.append('file', compressedSs?.file || fileEl.files[0]);
                    const upRes = await fetch(`${API_BASE}/api/uploads/share`, { method: 'POST', body: fd });
                    const upJson = await upRes.json();
                    if (upJson.success && upJson.data?.url) paymentScreenshotUrl = upJson.data.url;
                }
            }

            const customFields = {};
            document.querySelectorAll('#er-custom-fields-container [data-cf-key]').forEach((el) => {
                const k = el.getAttribute('data-cf-key');
                if (k) customFields[k] = el.value;
            });

            const res = await fetch(`${API_BASE}/api/talent-test/public/register/${encodeURIComponent(activeSlug)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentName: (document.getElementById('er-studentName')?.value || '').trim().toUpperCase(),
                    fatherName: (document.getElementById('er-fatherName')?.value || '').trim().toUpperCase(),
                    motherName: (document.getElementById('er-motherName')?.value || '').trim().toUpperCase(),
                    gender: document.getElementById('er-gender')?.value || 'MALE',
                    phone: document.getElementById('er-phone')?.value || '',
                    schoolName: (document.getElementById('er-schoolName')?.value || '').trim().toUpperCase(),
                    classStudying: document.getElementById('er-classStudying')?.value || '',
                    medium: document.getElementById('er-medium')?.value || 'English',
                    village: (document.getElementById('er-village')?.value || '').trim().toUpperCase(),
                    referenceTeacher: (document.getElementById('er-referenceTeacher')?.value || '').trim().toUpperCase(),
                    dob: document.getElementById('er-dob')?.value || '',
                    photoUrl,
                    utrNumber: isFree ? '' : (document.getElementById('er-utrNumber')?.value || '').trim().toUpperCase(),
                    paymentScreenshotUrl,
                    customFields,
                }),
            });
            const json = await res.json();
            const lookupOut = document.getElementById('er-lookup-result');
            if (lookupOut) lookupOut.innerHTML = '';
            if (!json.success) {
                const dupReg = json.data?.registration;
                const dupCfg = json.data?.event || json.data?.config || cfg;
                const dupSch = json.data?.school || {};
                if (dupReg) {
                    LAST_CREATED_TICKET = { reg: dupReg, evCfg: dupCfg, school: dupSch };
                    out.innerHTML = `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold mb-2"><i class="fa-solid fa-circle-info mr-1"></i>${esc(json.message)}</div><div id="printable-portal-area">${renderHallTicketStatusCard(dupReg, dupCfg, dupSch, { isInstant: true })}</div>`;
                } else {
                    out.innerHTML = `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">${esc(json.message)}</div>`;
                }
                return;
            }
            const r = json.data?.registration || json.data || {};
            const evCfg = json.data?.event || json.data?.config || cfg;
            const sch = json.data?.school || {};
            LAST_CREATED_TICKET = { reg: r, evCfg, school: sch };
            out.innerHTML = `<div id="printable-portal-area">${renderHallTicketStatusCard(r, evCfg, sch, { isInstant: true })}</div>`;
            e.target.reset();
            COMPRESSED_STUDENT_PHOTO = null;
            const prevEl = document.getElementById('er-photo-preview');
            if (prevEl) prevEl.innerHTML = '<i class="fa-solid fa-user-graduate text-xl"></i><span class="text-[8px] font-extrabold uppercase mt-1 tracking-wide">Photo</span>';
            const stEl = document.getElementById('er-photo-status');
            if (stEl) {
                stEl.textContent = 'Printed on Hall Ticket';
                stEl.className = 'text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100';
            }
            const ssStEl = document.getElementById('er-screenshot-status');
            if (ssStEl) ssStEl.textContent = '';
            if (document.getElementById('er-schoolName')) {
                document.getElementById('er-schoolName').value = '';
            }
        } catch {
            out.innerHTML = '<div class="p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold">Unable to submit registration right now. Please try again.</div>';
        } finally {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-paper-plane mr-2"></i>Register &amp; Submit`;
        }
    });

    // 9. Already Registered Lookup by Mobile Number / Hall Ticket No inside Event Page
    bindOnce('er-lookup-form', async (e) => {
        e.preventDefault();
        const out = document.getElementById('er-lookup-result');
        const q = (document.getElementById('er-lookup-query')?.value || '').trim();
        const activeSlug = getActiveEventSlug();
        if (!q || !out) return;
        out.innerHTML = '<p class="text-xs font-bold text-indigo-600"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Checking Admin payment verification status...</p>';
        const regOut = document.getElementById('exam-reg-result');
        if (regOut) regOut.innerHTML = '';
        try {
            const res = await fetch(`${API_BASE}/api/talent-test/public/hall-ticket?slug=${encodeURIComponent(activeSlug)}&query=${encodeURIComponent(q)}`);
            const json = await res.json();
            if (!json.success || !json.data?.registrations?.length) {
                out.innerHTML = `<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">${esc(json.message || 'No matching registration found for this Mobile Number.')}</div>`;
                return;
            }
            const defaultEvCfg = json.data.event || json.data.config || {};
            const sch = json.data.school || {};
            LAST_LOOKUP_TICKETS = json.data.registrations.map((r) => ({
                reg: r,
                evCfg: r.event || defaultEvCfg,
                school: sch,
            }));
            out.innerHTML = `<div id="printable-portal-area">${LAST_LOOKUP_TICKETS.map((item, idx) =>
                renderHallTicketStatusCard(item.reg, item.evCfg, item.school, { lookupIdx: idx })
            ).join('')}</div>`;
        } catch {
            out.innerHTML = '<div class="p-3.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">Failed looking up registration.</div>';
        }
    });
};

// ─────────────────────────────────────────────────────────────────────────────
// FACULTY & STAFF DIRECTORY RENDERER (Live ERP Data + Filters + Search)
// ─────────────────────────────────────────────────────────────────────────────
let ACTIVE_STAFF_DEPT = 'ALL';
let CACHED_STAFF_LIST = [];

const DEFAULT_STAFF_FALLBACK = [
    { employeeId: 'ST001', name: 'Principal Desk', specialization: 'Principal', qualification: 'M.Sc., M.Ed.', phone: '+91 94400 12345', email: 'principal@jyschool.in', photoUrl: null },
    { employeeId: 'ST002', name: 'Vice Principal Desk', specialization: 'Vice Principal', qualification: 'M.A., B.Ed.', phone: '+91 94900 56789', email: 'viceprincipal@jyschool.in', photoUrl: null },
    { employeeId: 'ST003', name: 'Senior Mathematics Faculty', specialization: 'PGT - Mathematics', qualification: 'M.Sc. (Maths), B.Ed.', phone: '+91 98855 44221', email: 'maths@jyschool.in', photoUrl: null },
    { employeeId: 'ST004', name: 'Senior Physics Faculty', specialization: 'PGT - Physics', qualification: 'M.Sc. (Physics), B.Ed.', phone: '+91 97055 33441', email: 'physics@jyschool.in', photoUrl: null },
    { employeeId: 'ST005', name: 'Senior English Faculty', specialization: 'TGT - English', qualification: 'M.A. (English), B.Ed.', phone: '+91 93476 22110', email: 'english@jyschool.in', photoUrl: null }
];

const classifyStaffDept = (member) => {
    const subjTxt = Array.isArray(member?.subjects) ? member.subjects.join(' ') : '';
    const txt = `${member?.specialization || ''} ${member?.qualification || ''} ${subjTxt} ${member?.name || ''}`.toLowerCase();
    if (/(director|principal|head|vice|admin|coordinator|leadership|bora)/.test(txt)) return 'LEADERSHIP';
    if (/(math|phys|chem|bio|botan|zool|scien|stem|computer|jee|neet|navodaya)/.test(txt)) return 'STEM';
    if (/(eng|telugu|hindi|sanskrit|language|lit)/.test(txt)) return 'LANGUAGES';
    return 'HUMANITIES';
};

const getStaffDesignation = (member) => {
    if (member?.specialization && String(member.specialization).trim()) {
        return String(member.specialization).trim();
    }
    if (Array.isArray(member?.subjects) && member.subjects.length > 0) {
        return member.subjects.slice(0, 2).join(' / ');
    }
    const roleStr = String(member?.role || '').toUpperCase();
    if (roleStr === 'ADMIN' || roleStr === 'SUPER_ADMIN') return 'Administration';
    return 'Faculty Mentor';
};

const getDesignationPillClass = (desig) => {
    const lower = String(desig || '').toLowerCase();
    if (lower.includes('vice principal') || lower.includes('vice-principal')) {
        return 'bg-[#7C3AED] text-white';
    }
    if (lower.includes('principal') || lower.includes('director') || lower.includes('chairman')) {
        return 'bg-[#C81E1E] text-white';
    }
    return 'bg-[#026AA7] text-white';
};

const getFacultyPriority = (f) => {
    const name = String(f?.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const role = `${f?.qualification || ''} ${f?.specialization || ''}`.toLowerCase();
    if (name.includes('bora') || role.includes('director')) return 0;
    if (name.includes('ramana murthy') || (role.includes('principal') && !role.includes('vice'))) return 1;
    if (role.includes('vice principal')) return 2;
    if (name.includes('venkata ramana')) return 3;
    if (name.includes('pradeep')) return 4;
    if (name.includes('rajesh')) return 5;
    if (name.includes('govind')) return 6;
    return f?.photoUrl ? 10 : 20;
};

const populateStaffDropdowns = (source) => {
    const desigSel = document.getElementById('staff-filter-desig');
    const qualSel = document.getElementById('staff-filter-qual');
    if (desigSel) {
        const current = desigSel.value || 'ALL';
        const desigs = Array.from(new Set(source.map(getStaffDesignation).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        desigSel.innerHTML = `<option value="ALL">All Designations</option>` +
            desigs.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('');
        if (desigs.includes(current)) desigSel.value = current;
    }
    if (qualSel) {
        const current = qualSel.value || 'ALL';
        const quals = Array.from(new Set(source.map((m) => String(m?.qualification || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
        qualSel.innerHTML = `<option value="ALL">All Qualifications</option>` +
            quals.map((q) => `<option value="${esc(q)}">${esc(q)}</option>`).join('');
        if (quals.includes(current)) qualSel.value = current;
    }
};

const drawStaffCards = () => {
    const facultyGrid = document.getElementById('page-faculty-grid');
    if (!facultyGrid) return;

    const deptEl = document.getElementById('staff-filter-dept');
    const desigEl = document.getElementById('staff-filter-desig');
    const qualEl = document.getElementById('staff-filter-qual');
    const searchEl = document.getElementById('staff-search-input');
    const resetBtn = document.getElementById('staff-reset-btn');

    const selectedDept = deptEl?.value || ACTIVE_STAFF_DEPT || 'ALL';
    const selectedDesig = desigEl?.value || 'ALL';
    const selectedQual = qualEl?.value || 'ALL';
    const q = (searchEl?.value || '').trim().toLowerCase();

    if (resetBtn) {
        const dirty = selectedDept !== 'ALL' || selectedDesig !== 'ALL' || selectedQual !== 'ALL' || q.length > 0;
        resetBtn.classList.toggle('hidden', !dirty);
    }

    const source = CACHED_STAFF_LIST.length > 0 ? CACHED_STAFF_LIST : DEFAULT_STAFF_FALLBACK;
    const filtered = source.filter((f) => {
        const desig = getStaffDesignation(f);
        const qual = String(f?.qualification || '').trim();
        const deptOk = selectedDept === 'ALL' || classifyStaffDept(f) === selectedDept;
        const desigOk = selectedDesig === 'ALL' || desig === selectedDesig;
        const qualOk = selectedQual === 'ALL' || qual === selectedQual;
        const subjectsStr = Array.isArray(f?.subjects) ? f.subjects.join(' ') : '';
        const text = `${f.name || ''} ${f.employeeId || ''} ${desig} ${qual} ${subjectsStr}`.toLowerCase();
        const searchOk = !q || text.includes(q);
        return deptOk && desigOk && qualOk && searchOk;
    });

    const totalBadge = document.getElementById('faculty-total-count');
    if (totalBadge) {
        totalBadge.textContent = String(filtered.length);
    }

    if (filtered.length === 0) {
        facultyGrid.innerHTML = `
            <div class="col-span-full p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2.5 shadow-xs">
                <i class="fa-solid fa-users-slash text-2xl text-slate-400"></i>
                <p class="text-xs font-bold text-slate-600">No faculty or staff members match your selected filters.</p>
                <button type="button" onclick="resetStaffFilters()" class="px-4 py-2 rounded-xl bg-[#0B245B] text-white text-xs font-black cursor-pointer hover:bg-blue-900 transition">Show All Staff</button>
            </div>`;
        return;
    }

    facultyGrid.innerHTML = filtered.map((f, idx) => {
        const desig = getStaffDesignation(f);
        const pillClass = getDesignationPillClass(desig);
        const staffIdText = f.employeeId && String(f.employeeId).trim()
            ? String(f.employeeId).trim()
            : `ST${String(idx + 1).padStart(3, '0')}`;
        const qualText = (f.qualification && String(f.qualification).trim()) || 'Qualified Faculty';
        const phoneText = (f.phone && String(f.phone).trim()) || 'Campus Office';
        const emailText = (f.email && String(f.email).trim()) || 'office@jyschool.in';
        const initialChar = esc(String(f.name || 'S').charAt(0).toUpperCase());
        const fallbackHtml = `<div class="w-full h-full flex flex-col items-center justify-center gap-1 text-[#0B245B]"><div class="w-12 h-12 rounded-xl bg-gradient-to-b from-[#0E368B] to-[#0B245B] text-white font-black text-lg flex items-center justify-center shadow-sm">${initialChar}</div><span class="text-[8px] font-extrabold uppercase tracking-widest text-blue-700">SVJY Faculty</span></div>`;

        return `
        <article class="bg-white border border-slate-200/90 rounded-2xl p-2 shadow-[0_3px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_rgba(11,36,91,0.10)] hover:-translate-y-0.5 transition-all flex flex-col">
            <div class="w-full h-36 sm:h-[154px] rounded-xl overflow-hidden bg-gradient-to-b from-[#EBF2FC] via-[#F4F7FC] to-[#FFFFFF] border border-slate-100 flex items-center justify-center p-0.5">
                ${f.photoUrl
                    ? `<img src="${esc(resolveMediaUrl(f.photoUrl))}" alt="${esc(f.name)}" loading="lazy" class="w-full h-full object-contain object-center rounded-lg transition-transform duration-300 hover:scale-105" onerror="this.parentElement.innerHTML=decodeURIComponent('${encodeURIComponent(fallbackHtml)}')">`
                    : fallbackHtml
                }
            </div>

            <div class="mt-1.5 flex justify-center px-1">
                <span class="inline-block px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold tracking-tight shadow-2xs truncate max-w-full ${pillClass}">
                    ${esc(desig)}
                </span>
            </div>

            <div class="text-center pt-1 pb-1 px-0.5">
                <h4 class="font-black text-slate-900 text-[11.5px] leading-tight line-clamp-1">${esc(f.name)}</h4>
                <p class="text-[9.5px] font-semibold text-slate-600">Staff ID : <span class="font-bold text-slate-800">${esc(staffIdText)}</span></p>
            </div>

            <div class="mt-auto pt-1 border-t border-slate-100 space-y-0.5 text-[10px] leading-tight font-semibold text-slate-700 px-0.5">
                <div class="flex items-center gap-1.5 min-w-0" title="${esc(qualText)}">
                    <i class="fa-solid fa-graduation-cap text-[#0B245B] text-[9.5px] w-3 text-center shrink-0"></i>
                    <span class="truncate">${esc(qualText)}</span>
                </div>
                <div class="flex items-center gap-1.5 min-w-0 bg-slate-50/90 rounded px-1 -mx-1 py-0.5" title="${esc(phoneText)}">
                    <i class="fa-solid fa-phone text-[#0B245B] text-[9px] w-3 text-center shrink-0"></i>
                    <span class="truncate tabular-nums">${esc(phoneText)}</span>
                </div>
                <div class="flex items-center gap-1.5 min-w-0" title="${esc(emailText)}">
                    <i class="fa-solid fa-envelope text-[#0B245B] text-[9px] w-3 text-center shrink-0"></i>
                    <span class="truncate">${esc(emailText)}</span>
                </div>
            </div>
        </article>`;
    }).join('');
};

const renderStaffDirectory = (facultyList) => {
    ACTIVE_STAFF_DEPT = 'ALL';
    CACHED_STAFF_LIST = [...(facultyList || [])].sort((a, b) => {
        const pa = getFacultyPriority(a);
        const pb = getFacultyPriority(b);
        if (pa !== pb) return pa - pb;
        return String(a.name || '').localeCompare(String(b.name || ''));
    });
    const source = CACHED_STAFF_LIST.length > 0 ? CACHED_STAFF_LIST : DEFAULT_STAFF_FALLBACK;
    populateStaffDropdowns(source);
    drawStaffCards();
};

window.resetStaffFilters = () => {
    ACTIVE_STAFF_DEPT = 'ALL';
    const deptEl = document.getElementById('staff-filter-dept');
    const desigEl = document.getElementById('staff-filter-desig');
    const qualEl = document.getElementById('staff-filter-qual');
    const searchEl = document.getElementById('staff-search-input');
    if (deptEl) deptEl.value = 'ALL';
    if (desigEl) desigEl.value = 'ALL';
    if (qualEl) qualEl.value = 'ALL';
    if (searchEl) searchEl.value = '';
    drawStaffCards();
};

window.filterStaffDirectory = (dept) => {
    if (dept) {
        ACTIVE_STAFF_DEPT = dept;
        const deptEl = document.getElementById('staff-filter-dept');
        if (deptEl) deptEl.value = dept;
    }
    drawStaffCards();
};

const buildWebsiteLinkAttrs = (rawUrl, subTab, openInNewTab) => {
    const url = String(rawUrl || '/home').trim();
    const isExternal = /^https?:\/\//i.test(url) && !url.includes('#/');
    if (openInNewTab || isExternal) {
        return `href="${esc(url)}" ${openInNewTab ? 'target="_blank" rel="noopener"' : ''}`;
    }
    if (url.startsWith('#page/')) {
        const slug = url.slice(6);
        return `href="${esc(url)}" onclick="openCustomPage('${esc(slug)}'); return false;"`;
    }
    const cleanRoute = url.replace(/^#/, '') || '/home';
    const normRoute = cleanRoute.startsWith('/') ? cleanRoute : `/${cleanRoute}`;
    const subArg = subTab ? `, '${esc(subTab)}'` : '';
    return `href="#${esc(normRoute)}" onclick="navigateTo('${esc(normRoute)}'${subArg}); return false;"`;
};

let LAST_HEADER_RENDER_SIG = '';
let LAST_FOOTER_RENDER_SIG = '';
let LAST_HOME_RENDER_SIG = '';

const applyCustomHeaderAndFooter = (settings, navLinks) => {
    const hc = settings?.headerConfig || null;
    const fc = settings?.footerConfig || null;
    const tc = settings?.themeConfig || null;
    const extraHeaderLinks = Array.isArray(navLinks)
        ? navLinks.filter((l) => (l.group === 'HEADER' || l.group === 'ACADEMICS') && l.isActive !== false)
        : [];
    const extraFooterLinks = Array.isArray(navLinks)
        ? navLinks.filter((l) => l.group === 'FOOTER' && l.isActive !== false)
        : [];

    // 1. Dynamic Header Row 1 + Row 2 + Mobile Drawer
    if (hc) {
        const sig = JSON.stringify({ hc, extraHeaderLinks });
        if (sig !== LAST_HEADER_RENDER_SIG) {
            LAST_HEADER_RENDER_SIG = sig;
            if (hc.schoolSuperTitle && document.getElementById('header-brand-super')) {
                document.getElementById('header-brand-super').textContent = hc.schoolSuperTitle;
            }
            if (hc.schoolMainTitle && document.getElementById('header-brand-main')) {
                document.getElementById('header-brand-main').textContent = hc.schoolMainTitle;
            }
            if (hc.schoolSubTitle && document.getElementById('header-brand-sub')) {
                document.getElementById('header-brand-sub').textContent = hc.schoolSubTitle;
            }

            const setVis = (el, show) => {
                if (!el) return;
                if (show === false) el.style.setProperty('display', 'none', 'important');
                else el.style.removeProperty('display');
            };

            const tagWrap = document.getElementById('header-tagline-wrap');
            setVis(tagWrap, hc.showTaglinePill);
            if (hc.taglineTitle && document.getElementById('header-tagline-title')) {
                document.getElementById('header-tagline-title').textContent = hc.taglineTitle;
            }
            if (hc.taglineSubtitle && document.getElementById('header-tagline-sub')) {
                document.getElementById('header-tagline-sub').textContent = hc.taglineSubtitle;
            }

            const socWrap = document.getElementById('header-socials-wrap');
            const socDiv = document.getElementById('header-socials-divider');
            setVis(socWrap, hc.showSocialIcons);
            setVis(socDiv, hc.showSocialIcons);

            const payBtn = document.getElementById('header-pay-fees-btn');
            const mobPayBtn = document.getElementById('mobile-pay-fees-btn');
            [payBtn, mobPayBtn].forEach((b) => {
                if (!b) return;
                setVis(b, hc.showPayFeesBtn);
                const sp = b.querySelector('span');
                if (sp && hc.payFeesLabel) sp.textContent = hc.payFeesLabel;
                if (hc.payFeesRoute) {
                    const r = hc.payFeesRoute.startsWith('/') ? hc.payFeesRoute : `/${hc.payFeesRoute}`;
                    b.setAttribute('href', `#${r}`);
                    b.setAttribute('onclick', `navigateTo('${r}'); closeMobileMenu?.(); return false;`);
                }
            });

            const applyBtn = document.getElementById('header-apply-now-btn');
            const mobApplyBtn = document.getElementById('mobile-apply-now-btn');
            [applyBtn, mobApplyBtn].forEach((b) => {
                if (!b) return;
                setVis(b, hc.showApplyNowBtn);
                const sp = b.querySelector('span');
                if (sp && hc.applyNowLabel) sp.textContent = hc.applyNowLabel;
                if (hc.applyNowRoute) {
                    const r = hc.applyNowRoute.startsWith('/') ? hc.applyNowRoute : `/${hc.applyNowRoute}`;
                    b.setAttribute('href', `#${r}`);
                    b.setAttribute('onclick', `navigateTo('${r}'); closeMobileMenu?.(); return false;`);
                }
            });

            const loginBtn = document.getElementById('header-login-btn');
            if (loginBtn) {
                setVis(loginBtn, hc.showLoginBtn);
                const sp = loginBtn.querySelector('span');
                if (sp && hc.loginLabel) sp.textContent = hc.loginLabel;
                if (hc.loginUrl) loginBtn.setAttribute('href', hc.loginUrl);
            }

            const navBar = document.getElementById('primary-desktop-nav');
            setVis(navBar, hc.showNavbarRow);

            const desktopInner = document.getElementById('primary-desktop-nav-inner');
            const mobNavList = document.getElementById('mobile-menu-nav-list');
            if (Array.isArray(hc.navItems) && hc.navItems.length > 0 && desktopInner) {
                const visibleMenus = hc.navItems.filter((m) => m.visible !== false);
                const DD_ACCENTS = [
                    'bg-sky-50 text-sky-600',
                    'bg-indigo-50 text-[#0C2E7A]',
                    'bg-emerald-50 text-emerald-600',
                    'bg-amber-50 text-amber-600',
                    'bg-purple-50 text-purple-600',
                    'bg-rose-50 text-rose-600',
                ];

                desktopInner.innerHTML = visibleMenus.map((menu, mIdx) => {
                    const visibleChildren = (menu.children || []).filter((c) => c.visible !== false);
                    const portalExtras = menu.id === 'student-portal'
                        ? extraHeaderLinks.filter((l) => l.group === 'HEADER')
                        : menu.id === 'academics'
                            ? extraHeaderLinks.filter((l) => l.group === 'ACADEMICS')
                            : [];
                    const allSubs = [
                        ...visibleChildren,
                        ...portalExtras.map((ex) => ({
                            id: ex.id,
                            label: ex.label,
                            route: ex.url,
                            icon: 'fa-bolt',
                            badgeText: ex.badgeText,
                            openInNewTab: ex.openInNewTab,
                        })),
                    ];
                    const navRoot = esc(menu.route || `/${menu.id}`);
                    const btnCls = menu.highlightStyle === 'gold-active'
                        ? 'header-nav-link active-gold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap'
                        : menu.highlightStyle === 'glass-pill'
                            ? 'header-nav-link inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cursor-pointer whitespace-nowrap bg-white/10 border border-white/15'
                            : 'header-nav-link inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap';

                    if (allSubs.length === 0) {
                        const attrs = buildWebsiteLinkAttrs(menu.route, null, false);
                        return `
                            <div class="nav-item">
                                <a ${attrs} data-nav-root="${navRoot}" class="${btnCls}">
                                    <i class="fa-solid ${esc(menu.icon || 'fa-circle')} text-xs opacity-90"></i>
                                    <span>${esc(menu.label)}</span>
                                </a>
                            </div>`;
                    }

                    const rightCls = (menu.alignRight || mIdx >= visibleMenus.length - 1) ? 'nav-dropdown nav-dropdown-right' : 'nav-dropdown';
                    return `
                        <div class="nav-item">
                            <button type="button" data-nav-root="${navRoot}" class="${btnCls}">
                                <i class="fa-solid ${esc(menu.icon || 'fa-folder')} text-xs opacity-90"></i>
                                <span>${esc(menu.label)}</span>
                                <i class="fa-solid fa-chevron-down text-[10px] opacity-80"></i>
                            </button>
                            <div class="${rightCls}">
                                <div class="nav-dropdown-head">
                                    <span>${esc(menu.dropdownTitle || menu.label)}</span>
                                    <i class="fa-solid ${esc(menu.icon || 'fa-star')} text-indigo-600"></i>
                                </div>
                                ${allSubs.map((sub, sIdx) => {
                                    const subAttrs = buildWebsiteLinkAttrs(sub.route, sub.subTab, sub.openInNewTab);
                                    const tone = DD_ACCENTS[sIdx % DD_ACCENTS.length];
                                    return `
                                        <a ${subAttrs}>
                                            <span class="dd-icon ${tone}"><i class="fa-solid ${esc(sub.icon || 'fa-angle-right')}"></i></span>
                                            <span class="dd-text"><span class="dd-title">${esc(sub.label)}</span></span>
                                            ${sub.badgeText ? `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase">${esc(sub.badgeText)}</span>` : '<i class="fa-solid fa-chevron-right dd-arrow"></i>'}
                                        </a>`;
                                }).join('')}
                            </div>
                        </div>`;
                }).join('');

                if (mobNavList) {
                    mobNavList.innerHTML = visibleMenus.map((menu) => {
                        const visibleChildren = (menu.children || []).filter((c) => c.visible !== false);
                        if (visibleChildren.length === 0) {
                            const attrs = buildWebsiteLinkAttrs(menu.route, null, false).replace('return false;', 'closeMobileMenu(); return false;');
                            return `
                                <a ${attrs} class="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 font-bold text-slate-800">
                                    <span><i class="fa-solid ${esc(menu.icon || 'fa-circle')} text-brandBlue mr-2"></i>${esc(menu.label)}</span>
                                    <i class="fa-solid fa-chevron-right text-xs text-slate-400"></i>
                                </a>`;
                        }
                        const subId = `mob-dyn-${esc(menu.id)}`;
                        const isPortal = menu.id === 'student-portal';
                        return `
                            <button type="button" onclick="toggleMobSub('${subId}')" class="w-full flex items-center justify-between px-3 py-2.5 rounded-xl ${isPortal ? 'bg-indigo-50 border border-indigo-200 font-extrabold text-[#0C2E7A]' : 'bg-slate-50 font-bold text-slate-800'}">
                                <span><i class="fa-solid ${esc(menu.icon || 'fa-folder')} text-brandBlue mr-2"></i>${esc(menu.label)}</span>
                                <i class="fa-solid fa-chevron-down text-xs text-slate-400"></i>
                            </button>
                            <div id="${subId}" class="mob-sub ${isPortal ? 'open' : ''} pl-4 space-y-1 text-xs font-semibold text-slate-700">
                                ${visibleChildren.map((sub) => {
                                    const sAttrs = buildWebsiteLinkAttrs(sub.route, sub.subTab, sub.openInNewTab).replace('return false;', 'closeMobileMenu(); return false;');
                                    return `<a ${sAttrs} class="block py-2 px-3 rounded-lg hover:bg-blue-50">${esc(sub.label)}</a>`;
                                }).join('')}
                            </div>`;
                    }).join('');
                }

                if (typeof window.bindNavDropdownHandlers === 'function') window.bindNavDropdownHandlers();
                if (typeof window.highlightActiveNav === 'function') window.highlightActiveNav();
                if (typeof window.syncSiteHeaderHeight === 'function') window.syncSiteHeaderHeight();
            }
        }
    }

    // 2. Dynamic Professional Institutional Footer
    if (fc || extraFooterLinks.length > 0) {
        const fSig = JSON.stringify({ fc, extraFooterLinks, hcBrand: hc?.schoolMainTitle });
        if (fSig !== LAST_FOOTER_RENDER_SIG) {
            LAST_FOOTER_RENDER_SIG = fSig;
            if (hc?.schoolSuperTitle && document.getElementById('footer-brand-super')) {
                document.getElementById('footer-brand-super').textContent = hc.schoolSuperTitle;
            }
            if (hc?.schoolMainTitle && document.getElementById('footer-brand-main')) {
                document.getElementById('footer-brand-main').textContent = hc.schoolMainTitle;
            }
            if (hc?.schoolSubTitle && document.getElementById('footer-brand-sub')) {
                document.getElementById('footer-brand-sub').textContent = hc.schoolSubTitle;
            }

            if (fc) {
                if (fc.tagline && document.getElementById('footer-tagline')) {
                    document.getElementById('footer-tagline').textContent = fc.tagline;
                }
                if (fc.addressText && document.getElementById('footer-address')) {
                    const spanEl = document.getElementById('footer-address').querySelector('span:last-child');
                    if (spanEl) spanEl.textContent = fc.addressText;
                }
                if (fc.phoneText && document.getElementById('footer-phone')) {
                    const phEl = document.getElementById('footer-phone');
                    phEl.setAttribute('href', `tel:${fc.phoneText}`);
                    const sp = phEl.querySelector('span:last-child');
                    if (sp) sp.textContent = fc.phoneText;
                }
                if (fc.emailText && document.getElementById('footer-email')) {
                    const emEl = document.getElementById('footer-email');
                    emEl.setAttribute('href', `mailto:${fc.emailText}`);
                    const sp = emEl.querySelector('span:last-child');
                    if (sp) sp.textContent = fc.emailText;
                }
                if (fc.officeHoursText && document.getElementById('footer-hours')) {
                    const sp = document.getElementById('footer-hours').querySelector('span');
                    if (sp) sp.textContent = fc.officeHoursText;
                }
                const fSoc = document.getElementById('footer-socials');
                if (fSoc) fSoc.classList.toggle('hidden', fc.showSocialIcons === false && fc.showWhatsAppHelpdesk === false);
                const waBtn = document.getElementById('footer-wa-helpdesk');
                if (waBtn) {
                    waBtn.classList.toggle('hidden', fc.showWhatsAppHelpdesk === false);
                    if (fc.whatsAppLabel && waBtn.querySelector('span')) {
                        waBtn.querySelector('span').textContent = fc.whatsAppLabel;
                    }
                }
                if (fc.copyrightText && document.getElementById('footer-copyright')) {
                    document.getElementById('footer-copyright').textContent = fc.copyrightText;
                }
                const privEl = document.getElementById('footer-privacy-link');
                if (privEl) {
                    privEl.classList.toggle('hidden', fc.showPrivacyPolicy === false);
                    if (fc.privacyPolicyLabel) privEl.textContent = fc.privacyPolicyLabel;
                }
                const locBadge = document.getElementById('footer-location-badge');
                if (locBadge && fc.locationBadgeText && locBadge.querySelector('span')) {
                    locBadge.querySelector('span').textContent = fc.locationBadgeText;
                }

                const colsWrap = document.getElementById('footer-columns-container');
                if (colsWrap && Array.isArray(fc.columns) && fc.columns.length > 0) {
                    const visibleCols = fc.columns.filter((c) => c.visible !== false);
                    const colCount = visibleCols.length >= 4 ? 4 : visibleCols.length === 2 ? 2 : 3;
                    colsWrap.className = `lg:col-span-${Math.min(5 + (visibleCols.length >= 4 ? 1 : 0), 6)} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${colCount} gap-7 sm:gap-5 pt-1`;
                    colsWrap.innerHTML = visibleCols.map((col, colIdx) => {
                        const links = [...(col.links || []).filter((l) => l.visible !== false)];
                        if (colIdx === visibleCols.length - 1 && extraFooterLinks.length > 0) {
                            extraFooterLinks.forEach((ef) => {
                                links.push({ id: ef.id, label: ef.label, url: ef.url, openInNewTab: ef.openInNewTab, highlight: 'none' });
                            });
                        }
                        return `
                            <div>
                                <h4 class="sf-head sf-head-rule text-[12px] font-black uppercase tracking-wider pb-2.5 mb-3.5 inline-flex items-center gap-2">
                                    <span class="sf-head-bar"></span>
                                    <span>${esc(col.title)}</span>
                                </h4>
                                <ul class="space-y-2.5 text-[12.5px] font-semibold">
                                    ${links.map((lk) => {
                                        const attrs = buildWebsiteLinkAttrs(lk.url, lk.subTab, lk.openInNewTab);
                                        return `<li><a ${attrs} class="sf-link inline-flex items-center gap-2 transition"><i class="fa-solid fa-angle-right text-[9px] text-[#FACC15]/70"></i>${esc(lk.label)}</a></li>`;
                                    }).join('')}
                                </ul>
                            </div>`;
                    }).join('');
                }
            }
        }
    }

    if (tc && document.getElementById('whatsapp-float')) {
        document.getElementById('whatsapp-float').classList.toggle('hidden', tc.showFloatingWhatsApp === false);
    }
};

const applyCustomHomeConfig = (settings) => {
    const homeCfg = settings?.homeConfig;
    if (!homeCfg) return;
    const hSig = JSON.stringify(homeCfg);
    if (hSig === LAST_HOME_RENDER_SIG) return;
    LAST_HOME_RENDER_SIG = hSig;

    const slidesBox = document.getElementById('hero-slides-container');
    const dotsBox = document.getElementById('hero-dots-container');
    if (slidesBox && Array.isArray(homeCfg.slides)) {
        const activeSlides = homeCfg.slides.filter((s) => s.visible !== false);
        if (activeSlides.length > 0) {
            slidesBox.innerHTML = activeSlides.map((sl, idx) => {
                const num = idx + 1;
                const ctaAttrs = buildWebsiteLinkAttrs(sl.ctaRoute || '/admission/register', null, false);
                const bgUrl = sl.imageUrl ? resolveMediaUrl(sl.imageUrl) : '';
                return `
                    <div id="hero-slide-${num}" ${bgUrl ? `data-slide-bg="${esc(bgUrl)}"` : ''} class="hero-slide ${num === 1 ? '' : 'hidden-slide'} max-w-[36rem]">
                        <div class="flex items-stretch">
                            <div class="w-1.5 sm:w-[0.35rem] bg-[#FACC15] rounded-full mr-3.5 sm:mr-4 my-1.5 shrink-0 shadow-[0_0_12px_rgba(250,204,21,0.5)]"></div>
                            <h2 class="font-display font-black tracking-tight leading-[1.09] text-[1.95rem] sm:text-[2.85rem] lg:text-[3.3rem] text-white drop-shadow-sm">
                                <span class="block">${esc(sl.titleLine1)}</span>
                                <span class="block text-[#FACC15]">${esc(sl.titleHighlight)}</span>
                                <span class="block relative pb-1.5">
                                    ${esc(sl.titleLine3)}
                                    <svg viewBox="0 0 320 22" class="w-[14rem] sm:w-[19rem] h-4 mt-1" fill="none" aria-hidden="true">
                                        <path d="M4 15 Q160 2 316 11" stroke="#FACC15" stroke-width="5" stroke-linecap="round"/>
                                    </svg>
                                </span>
                            </h2>
                        </div>
                        <p class="mt-3.5 ml-1 flex items-start gap-2.5 text-sm sm:text-[1.08rem] font-semibold text-white/95 leading-snug max-w-md">
                            <i class="fa-solid fa-graduation-cap text-[#FACC15] text-lg mt-0.5 shrink-0"></i>
                            <span>${esc(sl.subtitle)}</span>
                        </p>
                        <div class="mt-5 flex flex-wrap items-center gap-3">
                            <a ${ctaAttrs} class="inline-flex items-center gap-3.5 px-6 py-2.5 sm:py-3 rounded-full bg-gradient-to-b from-[#FDE047] to-[#FACC15] text-[#0F172A] shadow-lg transition hover:-translate-y-0.5">
                                <i class="fa-regular fa-calendar-days text-[#0F172A] text-xl"></i>
                                <span class="leading-none text-left">
                                    <span class="block text-xs font-extrabold">${esc(sl.ctaTopLabel)}</span>
                                    <span class="block text-base sm:text-lg font-black text-[#C81E1E] tracking-tight mt-0.5">${esc(sl.ctaBottomLabel)}</span>
                                </span>
                            </a>
                        </div>
                    </div>`;
            }).join('');

            if (activeSlides[0]?.imageUrl && document.getElementById('hero-image')) {
                document.getElementById('hero-image').src = resolveMediaUrl(activeSlides[0].imageUrl);
            }

            if (dotsBox) {
                dotsBox.innerHTML = activeSlides.map((_, idx) => {
                    const num = idx + 1;
                    return `<button type="button" id="slide-dot-${num}" onclick="switchHeroSlide(${num})" aria-label="Slide ${num}" class="${num === 1 ? 'w-3.5 h-3.5 rounded-full bg-[#FACC15] ring-2 ring-white/55' : 'w-3 h-3 rounded-full bg-white/90 hover:bg-white'} shadow transition cursor-pointer"></button>`;
                }).join('');
            }
        }
    }

    const dockWrap = document.getElementById('dock-cards-wrapper');
    const dockGrid = document.getElementById('dock-cards-grid');
    if (dockWrap) dockWrap.classList.toggle('hidden', homeCfg.showDockCards === false);
    if (dockGrid && Array.isArray(homeCfg.dockCards)) {
        const visibleCards = homeCfg.dockCards.filter((c) => c.visible !== false);
        const DOCK_THEMES = {
            sky: ['bg-sky-50 text-[#0284C7]', 'from-sky-200 via-[#0284C7] to-sky-200'],
            violet: ['bg-violet-50 text-[#6D28D9]', 'from-violet-200 via-[#6D28D9] to-violet-200'],
            emerald: ['bg-teal-50 text-[#0F4C81]', 'from-emerald-200 via-emerald-600 to-emerald-200'],
            amber: ['bg-amber-50 text-[#D97706]', 'from-amber-200 via-[#F59E0B] to-amber-200'],
            purple: ['bg-purple-50 text-[#7C3AED]', 'from-fuchsia-200 via-[#7C3AED] to-fuchsia-200'],
            rose: ['bg-rose-100/80 text-[#C81E1E]', 'from-rose-200 via-[#C81E1E] to-rose-200'],
        };
        dockGrid.innerHTML = visibleCards.map((c) => {
            const [iconCls, barCls] = DOCK_THEMES[c.accent] || DOCK_THEMES.sky;
            const attrs = buildWebsiteLinkAttrs(c.route, null, false);
            return `
                <a ${attrs} class="dock-card ${c.highlighted ? 'dock-apply' : ''}">
                    <div class="w-11 h-11 rounded-2xl ${iconCls} flex items-center justify-center">
                        <i class="fa-solid ${esc(c.icon || 'fa-star')} text-[1.45rem]"></i>
                    </div>
                    <span class="text-xs sm:text-[0.92rem] font-extrabold text-[#0F172A] tracking-tight">${esc(c.title)}</span>
                    <span class="dock-accent-bar bg-gradient-to-r ${barCls}"></span>
                </a>`;
        }).join('');
    }
};

const applyCustomPagesConfig = (settings) => {
    const pc = settings?.pagesConfig;
    if (!pc) return;

    if (pc.visionText && document.getElementById('page-vision-text')) {
        document.getElementById('page-vision-text').textContent = pc.visionText;
    }
    if (pc.missionText && document.getElementById('page-mission-text')) {
        document.getElementById('page-mission-text').textContent = pc.missionText;
    }

    const pillarsEl = document.getElementById('vision-pillars-grid');
    if (pillarsEl && Array.isArray(pc.pillars) && pc.pillars.length > 0) {
        const PILLAR_COLORS = [
            'bg-blue-50 text-[#0C2E7A]',
            'bg-purple-50 text-purple-700',
            'bg-rose-50 text-[#C81E1E]',
            'bg-emerald-50 text-emerald-700',
        ];
        pillarsEl.innerHTML = pc.pillars.map((pil, idx) => `
            <div class="bg-white border border-slate-200 rounded-2xl p-3.5 hover-lift space-y-1.5">
                <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-lg ${PILLAR_COLORS[idx % PILLAR_COLORS.length]} flex items-center justify-center shrink-0"><i class="fa-solid ${esc(pil.icon || 'fa-star')} text-sm"></i></div>
                    <h4 class="text-xs sm:text-[13px] font-black text-slate-900 leading-tight">${esc(pil.title)}</h4>
                </div>
                <p class="text-[11px] text-slate-600 leading-snug">${esc(pil.description)}</p>
            </div>`).join('');
    }

    if (pc.historyHeading && document.getElementById('page-history-heading')) {
        document.getElementById('page-history-heading').textContent = pc.historyHeading;
    }
    if (pc.historyText && document.getElementById('page-history-text')) {
        document.getElementById('page-history-text').textContent = pc.historyText;
    }

    const feeCardsEl = document.getElementById('page-fee-cards-grid');
    if (feeCardsEl && Array.isArray(pc.feeCards)) {
        const visibleFeeCards = pc.feeCards.filter((f) => f.visible !== false);
        const FEE_COLORS = {
            blue: ['border-blue-200', 'bg-blue-50 text-brandBlue', 'text-brandBlue', 'bg-indigo-50 text-brandBlue hover:bg-brandBlue hover:text-white'],
            orange: ['border-orange-200', 'bg-orange-50 text-brandOrange', 'text-brandOrange', 'bg-orange-50 text-brandOrange hover:bg-brandOrange hover:text-white'],
            emerald: ['border-emerald-200', 'bg-emerald-50 text-emerald-700', 'text-emerald-700', 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white'],
            purple: ['border-purple-200', 'bg-purple-50 text-purple-700', 'text-purple-700', 'bg-purple-50 text-purple-700 hover:bg-purple-600 hover:text-white'],
        };
        feeCardsEl.innerHTML = visibleFeeCards.map((fc) => {
            const [bdr, badge, valCls, btn] = FEE_COLORS[fc.color] || FEE_COLORS.blue;
            const attrs = buildWebsiteLinkAttrs(fc.ctaRoute || '/admission/register', null, false);
            return `
                <div class="bg-white border ${bdr} rounded-2xl p-4 sm:p-5 hover-lift flex flex-col justify-between">
                    <div>
                        <span class="px-2.5 py-1 rounded-full ${badge} text-[10px] font-black">${esc(fc.wingBadge)}</span>
                        <h3 class="text-lg font-black text-slate-900 mt-3">${esc(fc.wingTitle)}</h3>
                        <p class="text-xs text-slate-500 mt-1">${esc(fc.description)}</p>
                        <div class="my-4 py-3 border-y border-slate-100">
                            <div class="text-xs text-slate-500">${esc(fc.highlightNote)}</div>
                            <div class="text-base font-black ${valCls} mt-0.5">${esc(fc.annualFeeText)}</div>
                        </div>
                    </div>
                    <a ${attrs} class="py-2.5 rounded-xl ${btn} text-xs font-black text-center transition">${esc(fc.ctaLabel)}</a>
                </div>`;
        }).join('');
    }

    const faqsEl = document.getElementById('page-faqs-list');
    if (faqsEl && Array.isArray(pc.faqs)) {
        const visibleFaqs = pc.faqs.filter((f) => f.visible !== false);
        faqsEl.innerHTML = visibleFaqs.map((faq) => `
            <div class="faq-item bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs" data-cat="${esc(faq.category)}">
                <button type="button" onclick="toggleFaq(this)" class="w-full flex items-center justify-between gap-4 p-4 sm:p-5 text-left hover:bg-slate-50 transition cursor-pointer">
                    <span class="text-xs sm:text-sm font-black text-slate-900">${esc(faq.question)}</span>
                    <i class="fa-solid fa-chevron-down text-xs text-brandBlue faq-chevron transition-transform shrink-0"></i>
                </button>
                <div class="hidden px-4 sm:px-5 pb-4 text-xs sm:text-[13px] text-slate-600 leading-relaxed border-t border-slate-100 pt-3">${esc(faq.answer)}</div>
            </div>`).join('');
    }

    const privEl = document.getElementById('page-privacy-card');
    if (privEl && pc.privacyPolicyText) {
        privEl.innerHTML = `
            <h3 class="text-base font-black text-slate-900">Institutional Privacy &amp; Data Security Policy</h3>
            <p class="whitespace-pre-line">${esc(pc.privacyPolicyText)}</p>`;
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// HYDRATE HOME + CURRENT SUB-PAGE WITH LIVE CMS DATA
// ─────────────────────────────────────────────────────────────────────────────
window.hydrateAllViews = (route = window.CURRENT_ROUTE, subTab) => {
    const data = CMS_CACHE;

    // Populate Home Elements (if visible in DOM)
    if (data) {
        const { settings, stats, programs, testimonials, news, customPages, media, toppers, publicExams, admitCardExams, faculty, navLinks } = data;

        if (settings) {
            const ht = document.getElementById('hero-title');
            const hs = document.getElementById('hero-subtitle');
            const hd = document.getElementById('hero-description');
            const hi = document.getElementById('hero-image');
            const hy = document.getElementById('hero-admissions-year');
            const LEGACY_TITLES = new Set([
                'Shaping Brilliant Minds, Building Futures',
                'Shape a Brighter Future for Your Child'
            ]);
            const LEGACY_SUBTITLES = new Set([
                'Narasannapeta Premier Campus',
                'Academic Excellence with Values & Discipline'
            ]);
            if (hs && settings.heroSubtitle && !LEGACY_SUBTITLES.has(settings.heroSubtitle.trim())) {
                hs.innerHTML = `<i class="fa-solid fa-graduation-cap text-[#FACC15] text-lg sm:text-xl mt-0.5 shrink-0"></i><span>${esc(settings.heroSubtitle)}</span>`;
            }
            if (ht && settings.heroTitle && !LEGACY_TITLES.has(settings.heroTitle.trim())) {
                ht.textContent = settings.heroTitle;
            }
            if (hd && settings.heroDescription) hd.textContent = settings.heroDescription;
            if (hi && settings.heroImageUrl && !String(settings.heroImageUrl).endsWith('image.png')) {
                hi.src = resolveMediaUrl(settings.heroImageUrl);
            }
            if (hy && settings.admissionsYear) {
                hy.textContent = settings.admissionsYear;
            }
            if (settings.heroVideoUrl) document.getElementById('hero-video-btn')?.classList.remove('hidden');

            if (settings.missionText) {
                if (document.getElementById('mission-text')) document.getElementById('mission-text').textContent = settings.missionText;
                if (document.getElementById('page-mission-text')) document.getElementById('page-mission-text').textContent = settings.missionText;
            }
            if (settings.visionText) {
                if (document.getElementById('vision-text')) document.getElementById('vision-text').textContent = settings.visionText;
                if (document.getElementById('page-vision-text')) document.getElementById('page-vision-text').textContent = settings.visionText;
            }

            if (settings.principalMessage) {
                ['principal-name', 'page-principal-name'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = settings.principalName || 'Principal';
                });
                ['principal-message', 'page-principal-message'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = `"${settings.principalMessage}"`;
                });
                if (settings.principalPhotoUrl) {
                    ['principal-photo', 'page-principal-photo'].forEach((id) => {
                        const el = document.getElementById(id);
                        if (el) el.src = resolveMediaUrl(settings.principalPhotoUrl);
                    });
                }
            }

            if (settings.contactPhone) {
                if (document.getElementById('contact-phone-val')) {
                    const cp = document.getElementById('contact-phone-val');
                    cp.href = `tel:${settings.contactPhone}`;
                    cp.textContent = settings.contactPhone;
                }
                if (document.getElementById('header-helpline-num')) {
                    document.getElementById('header-helpline-num').textContent = settings.contactPhone;
                }
                if (document.getElementById('header-helpline-link')) {
                    document.getElementById('header-helpline-link').href = `tel:${settings.contactPhone}`;
                }
            }
            if (settings.contactEmail && document.getElementById('contact-email-val')) {
                const ce = document.getElementById('contact-email-val');
                ce.href = `mailto:${settings.contactEmail}`;
                ce.textContent = settings.contactEmail;
            }
            if (settings.contactAddress) {
                const isLegacyDummy = /123\s+education\s+street/i.test(settings.contactAddress);
                const cleanAddr = isLegacyDummy
                    ? 'Opposite Hero Showroom, SVL Paradise Campus, Narasannapeta, AP'
                    : settings.contactAddress;
                if (document.getElementById('contact-address-val')) document.getElementById('contact-address-val').textContent = cleanAddr;
                if (document.getElementById('footer-address')) {
                    const spanEl = document.getElementById('footer-address').querySelector('span:last-child');
                    if (spanEl) spanEl.textContent = cleanAddr;
                }
            }
            if (settings.googleMapEmbedUrl && document.getElementById('map-container')) {
                document.getElementById('map-container').innerHTML = `<iframe src="${esc(settings.googleMapEmbedUrl)}" class="w-full h-full border-0" loading="lazy" allowfullscreen></iframe>`;
            }
            if (settings.whatsappNumber && document.getElementById('whatsapp-float')) {
                const digits = String(settings.whatsappNumber).replace(/\D/g, '');
                if (digits) document.getElementById('whatsapp-float').href = `https://wa.me/${digits}?text=Hello!%20I%20am%20contacting%20from%20the%20JY%20School%20website.`;
            }
            [
                ['#social-facebook-footer, #social-facebook-header', settings.facebookUrl],
                ['#social-instagram-footer, #social-instagram-header', settings.instagramUrl],
                ['#social-youtube-footer, #social-youtube-header', settings.youtubeUrl]
            ].forEach(([sel, url]) => {
                if (url) {
                    document.querySelectorAll(sel).forEach((el) => {
                        el.href = url;
                        el.target = '_blank';
                        el.rel = 'noopener';
                    });
                }
            });
        }

        // Home Executive Light Metric Cards
        const METRIC_ICON_COLORS = [
            'bg-indigo-50 text-brandBlue',
            'bg-orange-50 text-brandOrange',
            'bg-emerald-50 text-emerald-600',
            'bg-purple-50 text-purple-600',
            'bg-sky-50 text-sky-600',
        ];
        const statsGrid = document.getElementById('stats-grid');
        if (statsGrid && Array.isArray(stats) && stats.length > 0) {
            statsGrid.innerHTML = stats.map((st, idx) => `
                <div class="metric-card flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl ${METRIC_ICON_COLORS[idx % METRIC_ICON_COLORS.length]} flex items-center justify-center shrink-0">
                        <i class="fa-solid ${esc(st.icon || 'fa-star')} text-lg"></i>
                    </div>
                    <div>
                        <h3 class="text-lg font-black text-slate-900 leading-none">${esc(st.value)}</h3>
                        <p class="text-[10px] font-bold text-slate-500 uppercase mt-1">${esc(st.label)}</p>
                    </div>
                </div>`).join('');
        }

        // Home & Academics Programs
        if (Array.isArray(programs) && programs.length > 0) {
            renderProgramsInto(document.getElementById('programs-grid'), programs);
            renderProgramsInto(document.getElementById('page-programs-grid'), programs);
        } else if (document.getElementById('page-programs-grid') && document.getElementById('programs-grid')) {
            document.getElementById('page-programs-grid').innerHTML = document.getElementById('programs-grid').innerHTML;
        }

        // Home Page 3 & Recent Announcements Sub-page: News
        const newsGrid = document.getElementById('news-grid');
        if (newsGrid && Array.isArray(news) && news.length > 0) {
            newsGrid.innerHTML = news.slice(0, 3).map((n) => `
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span class="px-2 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[9px] font-black">${esc(n.tag)}</span>
                    <h4 class="text-xs font-black text-slate-900 mt-1.5">${esc(n.title)}</h4>
                    <p class="text-[11px] text-slate-600 mt-0.5 leading-relaxed">${esc(n.description)}</p>
                </div>`).join('');
        }
        const pageAnnGrid = document.getElementById('page-announcements-grid');
        if (pageAnnGrid && Array.isArray(news) && news.length > 0) {
            pageAnnGrid.innerHTML = news.map((n) => `
                <div class="bg-white border border-slate-200 rounded-3xl p-6 hover-lift space-y-2">
                    <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase">${esc(n.tag || 'NOTICE')}</span>
                    <h3 class="text-base font-black text-slate-900">${esc(n.title)}</h3>
                    <p class="text-xs text-slate-600 leading-relaxed">${esc(n.description)}</p>
                </div>`).join('');
        }

        // Home Page 3: Toppers Snapshot
        const homeToppersGrid = document.getElementById('home-toppers-grid');
        if (homeToppersGrid && Array.isArray(toppers) && toppers.length > 0) {
            homeToppersGrid.innerHTML = toppers.slice(0, 3).map((tp) => `
                <div class="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center gap-3">
                    ${tp.photoUrl ? `<img src="${esc(resolveMediaUrl(tp.photoUrl))}" class="w-10 h-10 rounded-xl object-cover border border-white shadow-xs shrink-0">` : `<div class="w-10 h-10 rounded-xl bg-amber-500 text-white font-black flex items-center justify-center shrink-0">${esc(tp.studentName.charAt(0))}</div>`}
                    <div class="min-w-0">
                        <div class="text-xs font-black text-slate-900 truncate">${esc(tp.studentName)} &bull; <span class="text-brandOrange">${esc(tp.scoreOrRank)}</span></div>
                        <div class="text-[11px] text-slate-600 truncate">${esc(tp.className)} &bull; ${esc(tp.examTitle)}</div>
                    </div>
                </div>`).join('');
        }

        // Home Page 3: Testimonials
        const testGrid = document.getElementById('testimonials-grid');
        if (testGrid && Array.isArray(testimonials) && testimonials.length > 0) {
            testGrid.innerHTML = testimonials.slice(0, 3).map((t) => `
                <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div class="text-amber-400 text-[10px] mb-1">${'<i class="fa-solid fa-star"></i>'.repeat(Math.min(5, t.rating || 5))}</div>
                    <p class="text-[11px] text-slate-600 italic leading-relaxed">"${esc(t.text)}"</p>
                    <div class="text-xs font-black text-slate-900 mt-1">${esc(t.name)} <span class="font-medium text-slate-400">&bull; ${esc(t.role)}</span></div>
                </div>`).join('');
        }

        // Existing Student Exam Selects
        const resSelect = document.getElementById('res-exam-id');
        if (resSelect && Array.isArray(publicExams)) {
            resSelect.innerHTML = '<option value="">All Published Exams</option>' +
                publicExams.map((ex) => `<option value="${esc(ex.id)}">${esc(ex.name)} (${esc(ex.term)})</option>`).join('');
        }
        const htSelect = document.getElementById('ht-exam-id');
        if (htSelect && Array.isArray(admitCardExams)) {
            htSelect.innerHTML = (admitCardExams.length > 0 ? '<option value="">-- Select Exam --</option>' : '<option value="">No Active Admit Cards Yet</option>') +
                admitCardExams.map((ex) => `<option value="${esc(ex.id)}">${esc(ex.name)} (${esc(ex.term)})</option>`).join('');
        }

        // Academics Custom Pages
        const cpGrid = document.getElementById('page-custom-pages-grid');
        if (cpGrid && Array.isArray(customPages)) {
            const published = customPages.filter((p) => p.isPublished !== false);
            cpGrid.innerHTML = published.map((p) => `
                <button type="button" onclick="openCustomPage('${esc(p.slug)}')" class="text-left bg-white border border-slate-200 rounded-2xl p-5 hover-lift cursor-pointer space-y-2">
                    <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black uppercase">${esc(p.category)}</span>
                    <h4 class="text-sm font-black text-slate-900">${esc(p.title)}</h4>
                    <p class="text-xs text-slate-500 line-clamp-2">${esc(p.subtitle || p.content)}</p>
                    <span class="inline-block text-[11px] font-black text-brandBlue">Read Policy &rarr;</span>
                </button>`).join('');
        }

        // Campus Media Gallery
        const pageMedia = document.getElementById('page-media-grid');
        if (pageMedia && Array.isArray(media) && media.length > 0) {
            pageMedia.innerHTML = media.map((m) => {
                const catTxt = `${m.category || ''} ${m.title || ''}`.toLowerCase();
                const tags = [m.mediaType === 'VIDEO' ? 'VIDEO' : 'PHOTO'];
                if (catTxt.includes('annual') || catTxt.includes('cultural')) tags.push('ANNUAL_DAY');
                if (catTxt.includes('sport') || catTxt.includes('athlet')) tags.push('SPORTS_DAY');
                const gcat = tags.join(',');

                if (m.mediaType === 'VIDEO') {
                    const thumb = resolveMediaUrl(m.thumbnailUrl) || getYoutubeThumb(m.url);
                    return `
                        <div data-gcat="${gcat}" onclick="openVideoModal('${esc(m.title)}', '${esc(resolveMediaUrl(m.url))}')" class="gallery-media-item bg-white rounded-3xl overflow-hidden border border-slate-200 hover-lift cursor-pointer group">
                            <div class="relative h-52 bg-indigo-50 flex items-center justify-center">
                                ${thumb ? `<img src="${esc(thumb)}" class="w-full h-full object-cover">` : ''}
                                <div class="absolute w-14 h-14 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform"><i class="fa-solid fa-play text-lg ml-0.5"></i></div>
                            </div>
                            <div class="p-4"><span class="text-[10px] font-black uppercase text-rose-600">${esc(m.category)}</span><h4 class="font-black text-slate-900 text-sm mt-0.5">${esc(m.title)}</h4></div>
                        </div>`;
                }
                return `
                    <div data-gcat="${gcat}" class="gallery-media-item bg-white rounded-3xl overflow-hidden border border-slate-200 hover-lift">
                        <img src="${esc(resolveMediaUrl(m.url))}" class="w-full h-52 object-cover">
                        <div class="p-4"><span class="text-[10px] font-black uppercase text-sky-700">${esc(m.category)}</span><h4 class="font-black text-slate-900 text-sm mt-0.5">${esc(m.title)}</h4></div>
                    </div>`;
            }).join('');
        }

        // Toppers Hall of Fame
        const toppersGrid = document.getElementById('page-toppers-grid');
        if (toppersGrid) {
            if (Array.isArray(toppers) && toppers.length > 0) {
                toppersGrid.innerHTML = toppers.map((tp) => `
                    <div class="p-5 rounded-3xl bg-gradient-to-br from-amber-50 to-white border border-amber-200 text-center hover-lift">
                        ${tp.photoUrl ? `<img src="${esc(resolveMediaUrl(tp.photoUrl))}" class="w-16 h-16 rounded-full mx-auto object-cover border-2 border-white shadow mb-3">` : `<div class="w-16 h-16 rounded-full mx-auto bg-amber-500 text-white font-black text-xl flex items-center justify-center mb-3">${esc(tp.studentName.charAt(0))}</div>`}
                        <h4 class="font-black text-slate-900 text-sm">${esc(tp.studentName)}</h4>
                        <p class="text-xs font-black text-brandOrange mt-0.5">${esc(tp.scoreOrRank)}</p>
                        <p class="text-[11px] font-semibold text-slate-500 mt-1">${esc(tp.className)} &bull; ${esc(tp.examTitle)}</p>
                    </div>`).join('');
            } else {
                toppersGrid.innerHTML = `
                    <div class="col-span-full p-6 rounded-2xl bg-amber-50/70 border border-amber-200 text-center text-xs font-bold text-amber-900">
                        Topper profiles published from School Website CMS appear here automatically with photos &amp; State ranks.
                    </div>`;
            }
        }

        // Staffs Faculty Directory (Live ERP Teachers + Department Filter & Search)
        if (document.getElementById('page-faculty-grid')) {
            renderStaffDirectory(Array.isArray(faculty) ? faculty : []);
        }

        // Apply Full Customizable Header, Footer, Home Studio & Built-In Pages
        if (typeof applyCustomHeaderAndFooter === 'function') {
            applyCustomHeaderAndFooter(settings, navLinks);
        }
        if (typeof applyCustomHomeConfig === 'function') {
            applyCustomHomeConfig(settings);
        }
        if (typeof applyCustomPagesConfig === 'function') {
            applyCustomPagesConfig(settings);
        }
    } else if (document.getElementById('page-faculty-grid')) {
        renderStaffDirectory([]);
    }

    // Always render Downloads filter & re-bind interactive forms on current route
    if (document.getElementById('page-downloads-grid')) window.filterDownloads();
    if (subTab && typeof window.switchPortalTab === 'function') window.switchPortalTab(subTab);
    hydrateExamServiceWidgets(data);
    bindPageForms();
};

let EXAM_COUNTDOWN_INTERVAL = null;
const hydrateExamServiceWidgets = async (data) => {
    const tCfg = data?.talentTestConfig || null;
    const isRegOpen = tCfg ? tCfg.isRegistrationOpen !== false : true;
    ['nav-exam-reg-badge', 'adm-exam-reg-pill', 'home-exam-reg-badge'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = isRegOpen ? 'Open' : 'Closed';
        el.className = isRegOpen
            ? 'px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase'
            : 'px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase';
    });

    const cdBanner = document.getElementById('exam-countdown-banner');
    const cdText = document.getElementById('exam-countdown-text');
    const nextExam = data?.nextUpcomingExam;
    if (cdBanner && cdText && nextExam?.dateIso) {
        cdBanner.classList.remove('hidden');
        const renderTick = () => {
            const diff = new Date(nextExam.dateIso).getTime() - Date.now();
            if (diff <= 0) {
                cdText.textContent = `${nextExam.title} — Today!`;
                return;
            }
            const days = Math.floor(diff / 86400000);
            const hrs = Math.floor((diff % 86400000) / 3600000);
            const mins = Math.floor((diff % 3600000) / 60000);
            cdText.textContent = `Next Exam (${nextExam.title}) in ${days}d ${hrs}h ${mins}m`;
        };
        renderTick();
        if (EXAM_COUNTDOWN_INTERVAL) clearInterval(EXAM_COUNTDOWN_INTERVAL);
        EXAM_COUNTDOWN_INTERVAL = setInterval(renderTick, 60000);
    }

    // Public Events Hub Renderer (#/events)
    const eventsHubGrid = document.getElementById('public-events-hub-grid');
    if (eventsHubGrid) {
        try {
            const evRes = await fetch(`${API_BASE}/api/talent-test/public/events`);
            const evJson = await evRes.json();
            const list = evJson.data?.events || [];
            if (!list.length) {
                eventsHubGrid.innerHTML = `
                    <div class="col-span-full bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
                        <h3 class="text-base font-black text-slate-800">No Active Public Events Right Now</h3>
                        <p class="text-xs text-slate-500">New tests, competitions and school events published from the ERP will appear here automatically.</p>
                    </div>`;
            } else {
                eventsHubGrid.innerHTML = list.map((ev) => {
                    const isOpen = ev.isRegistrationOpen !== false;
                    const feeTxt = ev.isFreeEvent || Number(ev.registrationFee || 0) <= 0 ? 'FREE ENTRY' : fmtINR(ev.registrationFee);
                    const targetRoute = ev.publicRoute || (ev.slug === 'srinivasa-ramanujan-talent-test' ? '/srinivasa-ramanujan-talent-test' : `/events/${ev.slug}`);
                    return `
                        <div class="bg-white border border-indigo-100 rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between">
                            <div>
                                <div class="h-1.5 bg-gradient-to-r from-[#0C2E7A] via-[#4F46E5] to-[#10B981]"></div>
                                <div class="p-5 space-y-3">
                                    <div class="flex flex-wrap items-center justify-between gap-2">
                                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                                            ${isOpen ? 'Registration Open' : 'Closed'}
                                        </span>
                                        <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-brandBlue text-[10px] font-black">
                                            ${esc(feeTxt)}
                                        </span>
                                    </div>
                                    <h3 class="text-base font-black text-slate-900 leading-snug">${esc(ev.title)}</h3>
                                    ${ev.subtitle ? `<p class="text-xs text-slate-600 line-clamp-2">${esc(ev.subtitle)}</p>` : ''}
                                    <div class="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                                        <div class="p-2 rounded-xl bg-slate-50"><span class="block text-[9px] text-slate-400 uppercase font-black">Date</span><strong class="text-slate-800">${esc(ev.examDate || 'TBA')}</strong></div>
                                        <div class="p-2 rounded-xl bg-slate-50"><span class="block text-[9px] text-slate-400 uppercase font-black">Eligible</span><strong class="text-slate-800">${esc(ev.eligibleClasses || 'All')}</strong></div>
                                    </div>
                                </div>
                            </div>
                            <div class="px-5 pb-5">
                                <a href="#${esc(targetRoute)}" onclick="navigateTo('${esc(targetRoute)}'); return false;" class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0C2E7A] to-[#4F46E5] text-white text-xs font-black flex items-center justify-center gap-2 hover:opacity-95 transition">
                                    <span>${isOpen ? 'Register Online Now' : 'View / Download Pass'}</span>
                                    <i class="fa-solid fa-arrow-right text-[11px]"></i>
                                </a>
                            </div>
                        </div>`;
                }).join('');
            }
        } catch {
            eventsHubGrid.innerHTML = '<div class="col-span-full p-6 rounded-2xl bg-rose-50 text-rose-700 text-xs font-bold text-center">Unable to load active events right now.</div>';
        }
    }

    if (document.getElementById('exam-reg-form')) {
        ACTIVE_EVENT_CONFIG = null;
        const activeSlug = getActiveEventSlug();
        try {
            const res = await fetch(`${API_BASE}/api/talent-test/public/event/${encodeURIComponent(activeSlug)}`);
            const json = await res.json();
            if (!res.ok || !json.success || !(json.data?.event || json.data?.config)) {
                document.getElementById('exam-reg-meta')?.classList.add('hidden');
                document.getElementById('exam-reg-closed-box')?.classList.add('hidden');
                document.getElementById('exam-reg-open-wrapper')?.classList.add('hidden');
                document.getElementById('exam-reg-not-found-box')?.classList.remove('hidden');
                return;
            }
            const cfg = json.data.event || json.data.config;
            ACTIVE_EVENT_CONFIG = cfg;
            if (cfg.title) document.title = `${cfg.title} | Sri Venkateswara JY School`;

            const open = cfg.isRegistrationOpen !== false;
            const formCfg = cfg.formConfig || {};
            const passTitle = cfg.passTitle || 'Hall Ticket';

            const THEME_GRADIENTS = {
                'royal-indigo': 'from-[#0C2E7A] via-[#F59E0B] to-[#C81E1E]',
                'emerald-teal': 'from-[#059669] via-[#0D9488] to-[#0C2E7A]',
                'amber-gold': 'from-[#D97706] via-[#F59E0B] to-[#0C2E7A]',
                'rose-crimson': 'from-[#E11D48] via-[#F43F5E] to-[#4F46E5]',
                'violet-plum': 'from-[#7C3AED] via-[#4F46E5] to-[#10B981]',
            };
            const accentEl = document.getElementById('exam-reg-accent-bar');
            if (accentEl) {
                accentEl.className = `h-1 sm:h-1.5 bg-gradient-to-r ${THEME_GRADIENTS[cfg.themeAccent] || THEME_GRADIENTS['royal-indigo']}`;
            }

            // Hero Portrait / Custom Image
            const portraitWrap = document.getElementById('exam-reg-portrait-wrap');
            const heroImg = document.getElementById('exam-reg-hero-img');
            const heroCap = document.getElementById('exam-reg-hero-caption');
            if (portraitWrap && heroImg) {
                const rawHero = String(cfg.heroImageUrl || '').trim();
                if (!rawHero) {
                    portraitWrap.classList.add('hidden');
                } else {
                    portraitWrap.classList.remove('hidden');
                    if (rawHero === 'ramanujan-tribute.svg') {
                        heroImg.src = 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg';
                    } else {
                        heroImg.src = resolveMediaUrl(rawHero);
                    }
                    if (heroCap) {
                        if (cfg.heroImageCaption) {
                            heroCap.textContent = cfg.heroImageCaption;
                            heroCap.classList.remove('hidden');
                        } else {
                            heroCap.classList.add('hidden');
                        }
                    }
                }
            }

            const pill = document.getElementById('exam-reg-status-pill');
            const titleEl = document.getElementById('exam-reg-title');
            const subEl = document.getElementById('exam-reg-subtitle');
            const detEl = document.getElementById('exam-reg-details');
            const dtBadge = document.getElementById('exam-reg-date-badge');
            const timeBadge = document.getElementById('exam-reg-time-badge');
            const mobSchedEl = document.getElementById('exam-reg-mobile-sched');
            const clsBadge = document.getElementById('exam-reg-classes-badge');
            const prizesEl = document.getElementById('exam-reg-prizes');
            const closedBox = document.getElementById('exam-reg-closed-box');
            const openWrap = document.getElementById('exam-reg-open-wrapper');
            const submitBtn = document.getElementById('er-submit-btn');
            const formSubEl = document.getElementById('exam-reg-form-sub');

            if (titleEl) titleEl.textContent = cfg.title || 'School Event Registration';
            if (subEl) {
                subEl.textContent = cfg.subtitle || '';
                subEl.classList.toggle('hidden', !cfg.subtitle);
            }
            if (detEl) detEl.textContent = cfg.venue || 'Sri Venkateswara JY School Campus, SVL Paradise, Narasannapeta';
            if (dtBadge) dtBadge.textContent = cfg.examDate || 'To Be Announced';
            if (timeBadge) timeBadge.textContent = cfg.examTime || '10:00 AM - 12:00 PM';
            if (mobSchedEl) mobSchedEl.textContent = `${cfg.examDate || 'To Be Announced'} • ${cfg.examTime || '10:00 AM - 12:00 PM'}`;
            if (clsBadge) clsBadge.textContent = cfg.badgeText || cfg.eligibleClasses || 'All Students';
            if (prizesEl && cfg.prizesInfo) prizesEl.textContent = cfg.prizesInfo;
            if (formSubEl) formSubEl.textContent = `Fill candidate details to apply for ${cfg.title || 'this event'}`;
            if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane"></i><span>Register &amp; Submit</span>`;

            // Optional Poster Banner
            const posterWrap = document.getElementById('exam-reg-poster-wrap');
            const posterImg = document.getElementById('exam-reg-poster-img');
            if (posterWrap && posterImg && cfg.posterUrl) {
                posterImg.src = resolveMediaUrl(cfg.posterUrl);
                posterWrap.classList.remove('hidden');
            }

            // Dynamic Helpdesk WhatsApp link
            const waHelp = document.getElementById('exam-reg-wa-help');
            if (waHelp) {
                const helpPhone = String(cfg.contactPhone || '7661811121').replace(/\D/g, '');
                const waDest = helpPhone.length === 10 ? `91${helpPhone}` : (helpPhone || '917661811121');
                waHelp.href = `https://wa.me/${waDest}?text=${encodeURIComponent(`Hello JY School! I need help with "${cfg.title || 'Event'}" registration.`)}`;
            }

            if (pill) {
                pill.innerHTML = open
                    ? '<i class="fa-solid fa-circle-check"></i> Registration Open'
                    : '<i class="fa-solid fa-lock"></i> Registration Closed';
                pill.className = open
                    ? 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase'
                    : 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase';
            }

            if (closedBox && openWrap) {
                closedBox.classList.toggle('hidden', open);
                openWrap.classList.toggle('hidden', !open);
            }

            // Populate Class / Category Dropdown from Event Config
            const clsSelect = document.getElementById('er-classStudying');
            if (clsSelect && Array.isArray(cfg.classOptions) && cfg.classOptions.length > 0) {
                clsSelect.innerHTML = cfg.classOptions
                    .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`)
                    .join('');
            }

            // Apply Dynamic Standard Field Toggles
            const showSchool = formCfg.showSchoolName !== false;
            const showMedium = formCfg.showMedium !== false;
            const showVillage = formCfg.showVillage !== false;
            const showRefTeacher = formCfg.showReferenceTeacher !== false;
            const showDob = formCfg.showDob !== false;
            const showGender = true;
            const showMother = true;
            const showPhoto = formCfg.showPhotoUpload !== false;

            document.getElementById('er-wrap-photo')?.classList.toggle('hidden', !showPhoto);
            document.getElementById('er-wrap-schoolName')?.classList.toggle('hidden', !showSchool);
            if (document.getElementById('er-schoolName')) {
                document.getElementById('er-schoolName').required = showSchool;
                document.getElementById('er-schoolName').value = '';
            }
            document.getElementById('er-wrap-medium')?.classList.toggle('hidden', !showMedium);
            const clsWrap = document.getElementById('er-wrap-classStudying');
            if (clsWrap) clsWrap.className = showMedium ? 'col-span-1' : 'col-span-2';
            document.getElementById('er-wrap-village')?.classList.toggle('hidden', !showVillage);
            const villageEl = document.getElementById('er-village');
            if (villageEl) villageEl.required = showVillage;
            document.getElementById('er-wrap-referenceTeacher')?.classList.toggle('hidden', !showRefTeacher);
            const dobWrap = document.getElementById('er-wrap-dob');
            if (dobWrap) {
                dobWrap.classList.toggle('hidden', !showDob);
                if (showDob) dobWrap.classList.add('sm:block');
            }
            document.getElementById('er-wrap-gender')?.classList.toggle('hidden', !showGender);
            document.getElementById('er-wrap-motherName')?.classList.toggle('hidden', !showMother);

            // Render Dynamic Custom Fields
            const cfContainer = document.getElementById('er-custom-fields-container');
            const customDefs = Array.isArray(formCfg.customFields) ? formCfg.customFields : [];
            if (cfContainer) {
                if (customDefs.length === 0) {
                    cfContainer.classList.add('hidden');
                    cfContainer.innerHTML = '';
                } else {
                    cfContainer.classList.remove('hidden');
                    cfContainer.innerHTML = customDefs.map((cf) => {
                        const reqStar = cf.required ? ' *' : '';
                        const reqAttr = cf.required ? 'required' : '';
                        if (cf.type === 'SELECT') {
                            return `
                                <div>
                                    <label class="block text-[10.5px] font-black text-slate-600 uppercase mb-1">${esc(cf.label)}${reqStar}</label>
                                    <select data-cf-key="${esc(cf.key)}" ${reqAttr} class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-brandBlue focus:bg-white">
                                        <option value="">-- Select ${esc(cf.label)} --</option>
                                        ${(cf.options || []).map((opt) => `<option value="${esc(opt)}">${esc(opt)}</option>`).join('')}
                                    </select>
                                </div>`;
                        }
                        if (cf.type === 'TEXTAREA') {
                            return `
                                <div class="sm:col-span-2">
                                    <label class="block text-[10.5px] font-black text-slate-600 uppercase mb-1">${esc(cf.label)}${reqStar}</label>
                                    <textarea rows="2" data-cf-key="${esc(cf.key)}" ${reqAttr} placeholder="${esc(cf.placeholder || '')}" class="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-brandBlue focus:bg-white"></textarea>
                                </div>`;
                        }
                        return `
                            <div>
                                <label class="block text-[10.5px] font-black text-slate-600 uppercase mb-1">${esc(cf.label)}${reqStar}</label>
                                <input type="${cf.type === 'NUMBER' ? 'number' : 'text'}" data-cf-key="${esc(cf.key)}" ${reqAttr} placeholder="${esc(cf.placeholder || '')}" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-brandBlue focus:bg-white">
                            </div>`;
                    }).join('');
                }
            }

            // Payment vs Free Mode
            const isFree = Boolean(cfg.isFreeEvent) || Number(cfg.registrationFee || 0) <= 0;
            const fee = isFree ? 0 : Number(cfg.registrationFee || 0);
            const upiId = cfg.effectiveUpiId || 'jyschool@upi';
            const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(cfg.title || 'JY School Event')}&am=${fee}&tn=${encodeURIComponent(cfg.slug || 'Registration')}&cu=INR`;

            const feeEl = document.getElementById('er-fee-display');
            const inlineFeeEl = document.getElementById('er-inline-fee');
            const upiEl = document.getElementById('er-upi-id');
            const inlineUpiEl = document.getElementById('er-inline-upi-id');
            const copyBtn = document.getElementById('er-copy-upi-btn');
            const deepLinkBtn = document.getElementById('er-upi-deeplink');
            const inlineDeepLinkBtn = document.getElementById('er-inline-upi-deeplink');
            const qrWrap = document.getElementById('er-qr-wrap');
            const inlineQrWrap = document.getElementById('er-inline-qr-wrap');
            const inlineCopyBtn = document.getElementById('er-inline-copy-upi-btn');
            const ssWrap = document.getElementById('er-screenshot-wrap');
            const utrWrap = document.getElementById('er-utr-wrap');
            const upiCard = document.getElementById('exam-reg-upi-card');
            const inlinePayBox = document.getElementById('er-inline-pay-box');
            const freeBanner = document.getElementById('er-free-entry-banner');

            const feeLabel = isFree ? 'FREE' : fmtINR(fee);
            if (feeEl) feeEl.textContent = feeLabel;
            if (inlineFeeEl) inlineFeeEl.textContent = feeLabel;
            if (freeBanner) freeBanner.classList.toggle('hidden', !isFree);
            if (ssWrap) ssWrap.classList.toggle('hidden', isFree);
            if (utrWrap) utrWrap.classList.toggle('hidden', isFree);
            if (upiCard) upiCard.classList.toggle('hidden', isFree);
            if (inlinePayBox) inlinePayBox.classList.toggle('hidden', isFree);

            if (!isFree) {
                if (upiEl) upiEl.textContent = upiId;
                if (inlineUpiEl) inlineUpiEl.textContent = upiId;
                if (copyBtn) copyBtn.setAttribute('onclick', `copyText('${esc(upiId)}', this)`);
                if (inlineCopyBtn) inlineCopyBtn.setAttribute('onclick', `copyText('${esc(upiId)}', this)`);

                const qrSrc = cfg.effectiveQrUrl
                    ? resolveMediaUrl(cfg.effectiveQrUrl)
                    : `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiDeepLink)}`;

                // Clicking the Pay button fires the upi://pay deep link.
                // This opens the UPI app (PhonePe/GPay/Paytm) directly on the
                // payment screen with payee & amount pre-filled — functionally
                // identical to scanning the QR code (both use the same upi://pay string).
                if (deepLinkBtn) {
                    deepLinkBtn.href = upiDeepLink;
                    deepLinkBtn.removeAttribute('target');
                    deepLinkBtn.removeAttribute('rel');
                }
                if (inlineDeepLinkBtn) {
                    inlineDeepLinkBtn.href = upiDeepLink;
                    inlineDeepLinkBtn.removeAttribute('target');
                    inlineDeepLinkBtn.removeAttribute('rel');
                }

                window.ACTIVE_EVENT_QR_URL = qrSrc;
                window.downloadEventQrCode = async () => {
                    const url = window.ACTIVE_EVENT_QR_URL || qrSrc;
                    if (!url) return;
                    try {
                        const res = await fetch(url, { mode: 'cors' });
                        const blob = await res.blob();
                        const objUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = objUrl;
                        a.download = 'JY_School_Payment_QR.png';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
                    } catch {
                        window.open(url, '_blank', 'noopener');
                    }
                };

                if (qrWrap) {
                    qrWrap.innerHTML = `<img src="${esc(qrSrc)}" alt="UPI QR" class="w-full h-full object-contain rounded-xl">`;
                }
                if (inlineQrWrap) {
                    inlineQrWrap.innerHTML = `<img src="${esc(qrSrc)}" alt="UPI QR" class="w-full h-full object-contain rounded-xl">`;
                }
            }
        } catch {}
    }
};

// Initial Load
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const res = await fetch(`${API_BASE}/api/website/data`);
        const json = await res.json();
        if (json.success && json.data) {
            CMS_CACHE = json.data;
        }
    } catch (err) {
        console.error('Website CMS Sync Error:', err);
    }
    window.hydrateAllViews(window.CURRENT_ROUTE);
});

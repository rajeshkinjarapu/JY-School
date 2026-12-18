import { getEffectiveSchoolAddress } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

export interface DynamicCustomFieldDef {
  key: string;
  label: string;
  type: 'TEXT' | 'NUMBER' | 'SELECT' | 'TEXTAREA';
  required?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface DynamicFormConfig {
  showMedium?: boolean;
  showDob?: boolean;
  showVillage?: boolean;
  showSchoolName?: boolean;
  showReferenceTeacher?: boolean;
  showGender?: boolean;
  showMotherName?: boolean;
  showPhotoUpload?: boolean;
  showHallTicketDownload?: boolean;
  enableMarksAndRanks?: boolean;
  defaultSchoolName?: string;
  convenorSignatureUrl?: string;
  convenorSignatureLabel?: string;
  customFields?: DynamicCustomFieldDef[];
}

export interface TalentTestConfigData {
  id?: string;
  slug?: string;
  eventType?: string;
  title?: string;
  subtitle?: string;
  badgeText?: string;
  academicYear?: string;
  examDate?: string;
  examTime?: string;
  reportingTime?: string;
  lastRegistrationDate?: string;
  venue?: string;
  eligibleClasses?: string;
  classOptions?: string[];
  isFreeEvent?: boolean;
  registrationFee?: number;
  effectiveUpiId?: string;
  upiId?: string;
  effectiveQrUrl?: string;
  qrCodeUrl?: string;
  posterUrl?: string;
  heroImageUrl?: string | null;
  heroImageCaption?: string | null;
  themeAccent?: string;
  passTitle?: string;
  hallTicketPrefix?: string;
  instructions?: string;
  prizesInfo?: string;
  contactPhone?: string;
  publicWebsiteUrl?: string;
  formConfig?: DynamicFormConfig;
  maxRegistrations?: number;
  isRegistrationOpen?: boolean;
  isPublishedToWebsite?: boolean;
  status?: string;
  publicRoute?: string;
  fullPublicUrl?: string;
  registrationCount?: number;
  verifiedCount?: number;
  pendingCount?: number;
}

export interface TalentTestRegistrationData {
  id: string;
  eventId?: string;
  registrationNo: string;
  hallTicketNo: string;
  studentName: string;
  fatherName: string;
  motherName?: string | null;
  phone: string;
  alternatePhone?: string | null;
  schoolName: string;
  classStudying: string;
  medium?: string;
  village?: string | null;
  referenceTeacher?: string | null;
  dob?: string | null;
  gender?: string | null;
  photoUrl?: string | null;
  customFields?: Record<string, any> | null;
  customFieldsJson?: string | null;
  feeAmount?: number;
  paymentMethod?: string;
  utrNumber?: string | null;
  paymentScreenshotUrl?: string | null;
  paymentStatus?: string;
  status?: string;
  seatOrRoom?: string | null;
  marksObtained?: number | null;
  maxMarks?: number | null;
  mathsMarks?: number | null;
  scienceMarks?: number | null;
  rank?: number | null;
  registeredSource?: string;
  createdAt?: string;
}

export interface SchoolBrandingInfo {
  schoolName?: string;
  schoolAddress?: string;
  address?: string;
  schoolPhone?: string;
  schoolLogo?: string;
  principalSignatureUrl?: string;
}

const ACCENT_RGB: Record<string, [number, number, number]> = {
  'royal-indigo': [67, 56, 202],
  'emerald-teal': [5, 150, 105],
  'amber-gold': [180, 83, 9],
  'rose-crimson': [225, 29, 72],
  'violet-plum': [109, 40, 217],
};

const DEFAULT_FIVE_INSTRUCTIONS = [
  'Parents / Guardians are strictly not allowed inside the examination hall.',
  'Carry this printed Official Hall Ticket along with a valid School ID Card or Aadhaar Card.',
  'Report at the examination centre at least 30 minutes prior to the scheduled exam time.',
  'Bring two blue or black ballpoint pens; calculators, smartwatches, and mobile phones are prohibited.',
  'Follow all directions of the Invigilator strictly and remain seated until the OMR/answer sheet is collected.',
];

const buildFiveInstructions = (raw?: string | null): string[] => {
  const cleaned = String(raw || '').trim();
  const parsed: string[] = [DEFAULT_FIVE_INSTRUCTIONS[0]];
  const isDup = (text: string) => {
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
    const rawChunks = cleaned
      .split(/\r?\n|;|(?<=\.)\s+(?=[A-Z0-9])/)
      .map((s) => s.replace(/^\s*\d+[\.\)]\s*/, '').trim())
      .filter((s) => s.length >= 6);

    for (const chunk of rawChunks) {
      if (parsed.length < 5) {
        const formatted = chunk.endsWith('.') ? chunk : `${chunk}.`;
        if (!isDup(formatted)) parsed.push(formatted);
      }
    }
  }

  for (const fallback of DEFAULT_FIVE_INSTRUCTIONS) {
    if (parsed.length >= 5) break;
    if (!isDup(fallback)) {
      parsed.push(fallback);
    }
  }

  return parsed.slice(0, 5);
};

const formatDobDisplay = (raw?: string | null): string => {
  const s = String(raw || '').trim();
  if (!s) return '-';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : s;
};

interface LoadedPdfImage {
  dataUrl: string;
  width: number;
  height: number;
}

const resolvePdfAssetUrl = (url?: string | null): string => {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw === 'ramanujan-tribute.svg') {
    return 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg';
  }
  if (raw.startsWith('http') || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return raw;
  }
  return getPhotoUrl(raw) || raw;
};

const fetchImageWithAspect = async (
  rawUrl?: string | null,
  trimWhitespace = false
): Promise<LoadedPdfImage | null> => {
  const url = resolvePdfAssetUrl(rawUrl);
  if (!url) return null;
  try {
    let imgSrc = url;
    let objectUrlToRevoke: string | null = null;
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) return null;
      const blob = await res.blob();
      objectUrlToRevoke = URL.createObjectURL(blob);
      imgSrc = objectUrlToRevoke;
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgSrc;
    });
    if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);

    const natW = img.naturalWidth || 300;
    const natH = img.naturalHeight || 150;
    const w = Math.min(640, natW);
    const h = Math.max(1, Math.round(w * (natH / natW)));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    if (trimWhitespace) {
      try {
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            if (d[idx] < 242 || d[idx + 1] < 242 || d[idx + 2] < 242) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX - minX > 8 && maxY - minY > 8) {
          const pad = 4;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
          const trimCanvas = document.createElement('canvas');
          trimCanvas.width = sw;
          trimCanvas.height = sh;
          const tctx = trimCanvas.getContext('2d');
          if (tctx) {
            tctx.fillStyle = '#FFFFFF';
            tctx.fillRect(0, 0, sw, sh);
            tctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            return {
              dataUrl: trimCanvas.toDataURL('image/jpeg', 0.92),
              width: sw,
              height: sh,
            };
          }
        }
      } catch {
        // Ignore CORS pixel inspection issues and use untrimmed canvas
      }
    }

    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.9),
      width: w,
      height: h,
    };
  } catch {
    return null;
  }
};

/**
 * Generates an executive A4 Landscape Official Hall Ticket PDF
 * (Full-width layout without student photo, crisp typography, 5 instructions, clean verification badge).
 */
export async function downloadHallTicketsPDF(
  registrations: TalentTestRegistrationData[],
  config: TalentTestConfigData,
  school: SchoolBrandingInfo,
  fileName?: string
): Promise<void> {
  if (!registrations.length) return;

  const jspdfModule: any = await import('jspdf');
  const jsPDF = jspdfModule.jsPDF || jspdfModule.default || jspdfModule;
  const doc = new jsPDF('l', 'mm', 'a4');

  const schoolAddr = getEffectiveSchoolAddress(school.schoolAddress);
  const examTitle = (config.title || 'SRINIVASA RAMANUJAN MATHEMATICS TALENT TEST').toUpperCase();
  const passTitle = (config.passTitle || 'HALL TICKET').toUpperCase();
  const [ar, ag, ab] = ACCENT_RGB[config.themeAccent || 'royal-indigo'] || ACCENT_RGB['royal-indigo'];
  const instructionPoints = buildFiveInstructions(config.instructions);
  const heroUrl =
    config.heroImageUrl && config.heroImageUrl !== 'ramanujan-tribute.svg'
      ? config.heroImageUrl
      : 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg';
  const signatureRawUrl = config.formConfig?.convenorSignatureUrl || '';
  const convenorLabel = String(config.formConfig?.convenorSignatureLabel || 'Exam Convenor').trim() || 'Exam Convenor';

  const [portraitInfo, signatureInfo] = await Promise.all([
    fetchImageWithAspect(heroUrl),
    signatureRawUrl ? fetchImageWithAspect(signatureRawUrl, true) : Promise.resolve(null),
  ]);
  const portraitDataUrl = portraitInfo?.dataUrl || null;

  for (let i = 0; i < registrations.length; i++) {
    const reg = registrations[i];
    if (i > 0) {
      doc.addPage();
    }

    // 1. Double Executive Frame (A4 Landscape: 297 x 210 mm)
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(1.0);
    doc.roundedRect(10, 10, 277, 190, 3.5, 3.5);
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.35);
    doc.roundedRect(12.2, 12.2, 272.6, 185.6, 2.5, 2.5);

    // Top Accent Ribbon
    doc.setFillColor(ar, ag, ab);
    doc.rect(12.4, 12.4, 272.2, 2.6, 'F');

    // 2. Header Band
    doc.setFillColor(244, 246, 255);
    doc.rect(12.4, 15.0, 272.2, 23.0, 'F');

    if (portraitDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(217, 119, 6);
      doc.setLineWidth(0.55);
      doc.roundedRect(17, 16.3, 17, 20.4, 1.8, 1.8, 'FD');
      doc.addImage(portraitDataUrl, 'JPEG', 17.6, 16.9, 15.8, 19.2);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18.5);
    doc.setTextColor(12, 46, 122);
    doc.text(examTitle, 148.5, 25.0, { align: 'center', maxWidth: 220 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(ar, ag, ab);
    doc.text(`OFFICIAL ${passTitle}  ·  CANDIDATE ADMIT CARD`, 148.5, 33.8, { align: 'center' });

    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.45);
    doc.line(12.4, 38.2, 284.6, 38.2);

    // 3. Hall Ticket Number & Clean Official Verification Strip (Zero fee / UPI details printed)
    doc.setFillColor(ar, ag, ab);
    doc.roundedRect(17, 41.2, 130, 11.5, 2.2, 2.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text(`${passTitle} NO :  ${reg.hallTicketNo}`, 23, 48.7);

    const isVerified = reg.paymentStatus === 'VERIFIED' || Number(reg.feeAmount ?? 0) <= 0;
    const isRejected = reg.paymentStatus === 'REJECTED';

    if (isVerified) {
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
    } else if (isRejected) {
      doc.setFillColor(255, 241, 242);
      doc.setDrawColor(244, 63, 94);
      doc.setLineWidth(0.55);
      doc.roundedRect(151, 41.2, 129, 11.5, 2.2, 2.2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(190, 18, 60);
      doc.text('VERIFICATION STATUS : ON HOLD', 215.5, 48.5, { align: 'center' });
    } else {
      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.55);
      doc.roundedRect(151, 41.2, 129, 11.5, 2.2, 2.2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(180, 83, 9);
      doc.text('STATUS : PROVISIONALLY ISSUED', 215.5, 48.5, { align: 'center' });
    }

    // 4. Candidate Particulars Card (Full 263mm Width — Clean, Large Typography)
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.4);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(17, 55.5, 263, 44.0, 2.5, 2.5, 'FD');

    // Card Sub-header
    doc.setFillColor(238, 242, 255);
    doc.rect(17.2, 55.7, 262.6, 7.6, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(17.2, 63.3, 279.8, 63.3);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(ar, ag, ab);
    doc.text('CANDIDATE PARTICULARS', 22, 60.8);

    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`REG NO: ${reg.registrationNo || reg.hallTicketNo}`, 275, 60.8, { align: 'right' });

    const drawPair = (
      y: number,
      l1: string,
      v1: string,
      l2?: string,
      v2?: string,
      highlightFirst = false
    ) => {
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

    drawPair(70.8, 'Candidate Name', reg.studentName || '-', 'Date of Birth', formatDobDisplay(reg.dob), true);
    drawPair(
      78.8,
      'Father Name',
      reg.fatherName || '-',
      'Class & Medium',
      `${reg.classStudying}${reg.medium ? ` (${reg.medium})` : ''}`
    );
    drawPair(86.8, 'Mobile Number', reg.phone || '-', 'Village / Town', reg.village || '-');

    const customDefs = config.formConfig?.customFields || [];
    const cfMap = reg.customFields || {};
    const customSummaryParts = customDefs
      .filter((d) => cfMap[d.key] !== undefined && cfMap[d.key] !== '')
      .slice(0, 1)
      .map((d) => `${d.label}: ${cfMap[d.key]}`);

    if (customSummaryParts.length > 0) {
      drawPair(94.8, 'Present School', reg.schoolName || '-', 'Event Detail', customSummaryParts[0]);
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
    doc.text(String(config.examDate || '-'), 47, 110.2);

    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Exam Timing:', 100, 110.2);
    doc.setFontSize(11.5);
    doc.setTextColor(12, 46, 122);
    doc.text(String(config.examTime || '-'), 130, 110.2);

    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Reporting Time:', 202, 110.2);
    doc.setFontSize(11.5);
    doc.setTextColor(12, 46, 122);
    doc.text(String(config.reportingTime || '09:30 AM'), 236, 110.2);

    doc.setDrawColor(226, 232, 240);
    doc.line(22, 113.5, 275, 113.5);

    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Exam Venue:', 22, 120.5);
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(String(config.venue || schoolAddr), 220)[0] || schoolAddr, 52, 120.5);

    // 6. Important Instructions Card — Strictly 5 Clear Numbered Points
    doc.setFillColor(255, 253, 247);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.roundedRect(17, 127.0, 263, 39.2, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(ar, ag, ab);
    doc.text('IMPORTANT INSTRUCTIONS FOR CANDIDATES', 22, 133.4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.6);
    doc.setTextColor(30, 41, 59);
    instructionPoints.forEach((pt, idx) => {
      const lineY = 139.6 + idx * 5.8;
      const singleLine = doc.splitTextToSize(`${idx + 1}. ${pt}`, 250)[0] || `${idx + 1}. ${pt}`;
      doc.text(singleLine, 22, lineY);
    });

    // 7. 3 Symmetrical Signature Lines + Double-Sized Authority Signature
    if (signatureInfo) {
      const maxSigW = 68;
      const maxSigH = 21.5;
      const scale = Math.min(maxSigW / signatureInfo.width, maxSigH / signatureInfo.height);
      const drawW = Math.max(12, signatureInfo.width * scale);
      const drawH = Math.max(8, signatureInfo.height * scale);
      const sigX = 241 - drawW / 2;
      const sigY = 188.4 - drawH;
      doc.addImage(signatureInfo.dataUrl, 'JPEG', sigX, sigY, drawW, drawH);
    }

    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.45);
    doc.line(24, 189.0, 88, 189.0);
    doc.line(116.5, 189.0, 180.5, 189.0);
    doc.line(209, 189.0, 273, 189.0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Student Signature', 56, 194.2, { align: 'center' });
    doc.text('Invigilator Signature', 148.5, 194.2, { align: 'center' });
    doc.text(convenorLabel, 241, 194.2, { align: 'center' });
  }

  const slugPart = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
  const outName =
    fileName ||
    (registrations.length === 1
      ? `${passTitle.replace(/\s+/g, '')}_${registrations[0].hallTicketNo}.pdf`
      : `${slugPart}_${registrations.length}_HallTickets.pdf`);
  doc.save(outName);
}

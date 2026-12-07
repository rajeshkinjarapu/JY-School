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
  rank?: number | null;
  registeredSource?: string;
  createdAt?: string;
}

export interface SchoolBrandingInfo {
  schoolName?: string;
  schoolAddress?: string;
  schoolPhone?: string;
  schoolLogo?: string;
}

const ACCENT_RGB: Record<string, [number, number, number]> = {
  'royal-indigo': [79, 70, 229],
  'emerald-teal': [5, 150, 105],
  'amber-gold': [180, 83, 9],
  'rose-crimson': [225, 29, 72],
  'violet-plum': [109, 40, 217],
};

const resolveAbsolutePhotoUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return `/${url.replace(/^\//, '')}`;
  }
  return `http://66.116.252.191:19998/${url.replace(/^\//, '')}`;
};

const loadImageAsJpegDataUrl = async (
  rawUrl?: string | null
): Promise<{ dataUrl: string; width: number; height: number } | null> => {
  const url = resolveAbsolutePhotoUrl(rawUrl);
  if (!url) return null;
  try {
    let srcUrl = url;
    let revokeAfter = '';
    if (!url.startsWith('data:')) {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) return null;
      const blob = await res.blob();
      revokeAfter = URL.createObjectURL(blob);
      srcUrl = revokeAfter;
    }
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = srcUrl;
    });
    if (revokeAfter) URL.revokeObjectURL(revokeAfter);
    const canvas = document.createElement('canvas');
    const targetW = Math.min(480, img.naturalWidth || 400);
    const targetH = Math.max(
      1,
      Math.round(((img.naturalHeight || 480) * targetW) / (img.naturalWidth || 400))
    );
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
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

/**
 * Generates clean A4 Landscape Official Hall Tickets (1 card per landscape A4 page).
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

  const schoolAddr = school.schoolAddress || 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta';
  const examTitle = (config.title || 'SRINIVASA RAMANUJAN MATHEMATICS TALENT TEST').toUpperCase();
  const passTitle = (config.passTitle || 'HALL TICKET').toUpperCase();
  const [ar, ag, ab] = ACCENT_RGB[config.themeAccent || 'royal-indigo'] || ACCENT_RGB['royal-indigo'];

  for (let i = 0; i < registrations.length; i++) {
    const reg = registrations[i];
    if (i > 0) {
      doc.addPage();
    }

    // Double Card Border on A4 Landscape (297 x 210 mm)
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.95);
    doc.roundedRect(12, 12, 273, 186, 3, 3);
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.35);
    doc.roundedRect(14, 14, 269, 182, 2.5, 2.5);

    // Header Band (Main Heading = Event Title — No School Heading)
    doc.setFillColor(244, 246, 255);
    doc.rect(14.3, 14.3, 268.4, 25, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(12, 46, 122);
    doc.text(examTitle, 148.5, 25, { align: 'center', maxWidth: 256 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(ar, ag, ab);
    doc.text(`OFFICIAL ${passTitle}`, 148.5, 34, { align: 'center' });

    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.4);
    doc.line(14, 39.5, 283, 39.5);

    // Highlighted Hall Ticket Strip
    doc.setFillColor(ar, ag, ab);
    doc.roundedRect(19, 43, 126, 11, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(`${passTitle} NO: ${reg.hallTicketNo}`, 24, 50);

    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
    doc.roundedRect(150, 43, 128, 11, 2, 2, 'FD');
    doc.setTextColor(5, 150, 105);
    doc.setFontSize(9.5);
    const feeLabel = Number(reg.feeAmount || 0) <= 0 ? 'FREE ENTRY' : `Rs.${reg.feeAmount} (${reg.paymentMethod || 'UPI'})`;
    doc.text(`${reg.paymentStatus === 'VERIFIED' ? 'VERIFIED' : 'RECEIVED'} · ${feeLabel}`, 214, 50, { align: 'center' });

    // Details Panel
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(252, 253, 255);
    doc.roundedRect(19, 58, 203, 81, 2, 2, 'FD');

    const drawPair = (y: number, l1: string, v1: string, l2?: string, v2?: string) => {
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(`${l1}:`, 24, y);
      doc.setTextColor(15, 23, 42);
      doc.text(doc.splitTextToSize(String(v1 || '-'), 68)[0] || '-', 60, y);

      if (l2) {
        doc.setTextColor(71, 85, 105);
        doc.text(`${l2}:`, 132, y);
        doc.setTextColor(15, 23, 42);
        doc.text(doc.splitTextToSize(String(v2 || '-'), 58)[0] || '-', 164, y);
      }
    };

    drawPair(66.5, 'Candidate Name', reg.studentName || '-', 'Date of Birth', reg.dob || '-');
    drawPair(76.5, 'Father Name', reg.fatherName || '-', 'Class / Group', `${reg.classStudying}${reg.medium ? ` (${reg.medium})` : ''}`);
    drawPair(86.5, 'Mobile Number', reg.phone || '-', 'Village / Town', reg.village || '-');

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text('Present School:', 24, 96.5);
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(String(reg.schoolName || '-'), 155)[0] || '-', 60, 96.5);

    drawPair(106.5, 'Exam Date', config.examDate || '-', 'Exam Timing', config.examTime || '-');
    drawPair(116.5, 'Reporting Time', config.reportingTime || '09:30 AM', 'Medium', reg.medium || 'English');

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text('Exam Venue:', 24, 126.5);
    doc.setTextColor(15, 23, 42);
    const venueLines = doc.splitTextToSize(String(config.venue || schoolAddr), 155);
    doc.text(venueLines.slice(0, 2), 60, 126.5);

    // Custom answers (optional row inside details box)
    const customDefs = config.formConfig?.customFields || [];
    const cfMap = reg.customFields || {};
    const customSummaryParts = customDefs
      .filter((d) => cfMap[d.key] !== undefined && cfMap[d.key] !== '')
      .slice(0, 2)
      .map((d) => `${d.label}: ${cfMap[d.key]}`);
    if (customSummaryParts.length > 0) {
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text('Event Details:', 24, 136);
      doc.setTextColor(15, 23, 42);
      doc.text(doc.splitTextToSize(customSummaryParts.join('  |  '), 155)[0] || '', 60, 136);
    }

    // Passport Photo Box on Right (Embed uploaded photo cleanly or placeholder)
    const photoAsset = reg.photoUrl ? await loadImageAsJpegDataUrl(reg.photoUrl) : null;
    doc.setDrawColor(148, 163, 184);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(228, 58, 50, 64, 2, 2, 'FD');
    if (photoAsset?.dataUrl) {
      const boxX = 229.5;
      const boxY = 59.5;
      const boxW = 47;
      const boxH = 61;
      const scale = Math.min(boxW / photoAsset.width, boxH / photoAsset.height);
      const drawW = photoAsset.width * scale;
      const drawH = photoAsset.height * scale;
      const drawX = boxX + (boxW - drawW) / 2;
      const drawY = boxY + (boxH - drawH) / 2;
      doc.addImage(photoAsset.dataUrl, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'FAST');
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('AFFIX RECENT', 253, 87, { align: 'center' });
      doc.text('PASSPORT PHOTO', 253, 93, { align: 'center' });
    }

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(228, 126, 50, 13, 2, 2, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('VALID WITH SCHOOL ID', 253, 134, { align: 'center' });

    // Instructions Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(19, 144, 278, 144);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(ar, ag, ab);
    doc.text('IMPORTANT INSTRUCTIONS:', 19, 150.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    const instrLines = doc.splitTextToSize(
      config.instructions || 'Bring this printed Hall Ticket and valid School ID Card. Carry two pens.',
      258
    );
    doc.text(instrLines.slice(0, 3), 19, 156);

    // 3 Signatures Row: Student Signature + Invigilator + Exam Convenor
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.45);
    doc.line(24, 184, 86, 184);
    doc.line(118, 184, 180, 184);
    doc.line(212, 184, 274, 184);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text('Student Signature', 55, 190, { align: 'center' });
    doc.text('Invigilator Signature', 149, 190, { align: 'center' });
    doc.text('Exam Convenor', 243, 190, { align: 'center' });
  }

  const slugPart = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
  const outName =
    fileName ||
    (registrations.length === 1
      ? `${passTitle.replace(/\s+/g, '')}_${registrations[0].hallTicketNo}.pdf`
      : `${slugPart}_${registrations.length}_HallTickets.pdf`);
  doc.save(outName);
}

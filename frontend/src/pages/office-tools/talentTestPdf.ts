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

/**
 * Generates clean A4 PDF Hall Tickets / Entry Passes (2 cards per A4 portrait page).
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
  const doc = new jsPDF('p', 'mm', 'a4');

  const schoolName = (school.schoolName || 'SRI VENKATESWARA JY SCHOOL').toUpperCase();
  const schoolAddr = school.schoolAddress || 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta';
  const examTitle = (config.title || 'SRINIVASA RAMANUJAN MATHEMATICS TALENT TEST').toUpperCase();
  const passTitle = (config.passTitle || 'HALL TICKET').toUpperCase();
  const [ar, ag, ab] = ACCENT_RGB[config.themeAccent || 'royal-indigo'] || ACCENT_RGB['royal-indigo'];

  for (let i = 0; i < registrations.length; i++) {
    const reg = registrations[i];
    const slotOnPage = i % 2;
    if (i > 0 && slotOnPage === 0) {
      doc.addPage();
    }

    const topY = slotOnPage === 0 ? 10 : 152;
    const cardH = 132;

    // Outer Card Border
    doc.setDrawColor(ar, ag, ab);
    doc.setLineWidth(0.7);
    doc.roundedRect(10, topY, 190, cardH, 3, 3);

    // Header Band
    doc.setFillColor(244, 246, 255);
    doc.rect(10.5, topY + 0.5, 189, 24, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 41, 59);
    doc.text(schoolName, 105, topY + 8, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(schoolAddr, 105, topY + 13.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(ar, ag, ab);
    doc.text(`${examTitle} — ${passTitle}`, 105, topY + 20.5, { align: 'center' });

    // Divider line
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.4);
    doc.line(10, topY + 25, 200, topY + 25);

    // Highlighted Pass Number Strip
    doc.setFillColor(ar, ag, ab);
    doc.roundedRect(14, topY + 28, 86, 10, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`${passTitle} NO: ${reg.hallTicketNo}`, 17, topY + 34.5);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(104, topY + 28, 92, 10, 1.5, 1.5, 'FD');
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8.5);
    const feeLabel = Number(reg.feeAmount || 0) <= 0 ? 'FREE ENTRY' : `Rs.${reg.feeAmount} (${reg.paymentMethod || 'UPI'})`;
    doc.text(`Status: ${feeLabel} · ${reg.paymentStatus === 'VERIFIED' ? 'VERIFIED' : 'RECEIVED'}`, 107, topY + 34.5);

    // Custom answers compact line (if configured & provided)
    const customDefs = config.formConfig?.customFields || [];
    const cfMap = reg.customFields || {};
    const customSummaryParts = customDefs
      .filter((d) => cfMap[d.key] !== undefined && cfMap[d.key] !== '')
      .slice(0, 2)
      .map((d) => `${d.label}: ${cfMap[d.key]}`);

    const leftX = 15;
    const valX = 50;
    let rowY = topY + 45.5;
    const rowGap = customSummaryParts.length > 0 ? 6.4 : 7.2;

    const rows: Array<[string, string]> = [
      ['Candidate Name', reg.studentName || '-'],
      ['Father Name', reg.fatherName || '-'],
      ['Category / Class', `${reg.classStudying}${reg.medium ? ` (${reg.medium})` : ''}`],
      ['Present School', reg.schoolName || '-'],
      ['Mobile Number', `${reg.phone}${reg.village ? `  |  ${reg.village}` : ''}`],
      ['Date & Time', `${config.examDate || '-'}  |  ${config.examTime || '-'}`],
      ['Reporting & Room', `${config.reportingTime || '09:30 AM'}  |  Room: ${reg.seatOrRoom || 'At Desk'}`],
      ['Venue', config.venue || schoolAddr],
    ];
    if (customSummaryParts.length > 0) {
      rows.push(['Event Details', customSummaryParts.join('  |  ')]);
    }

    doc.setFontSize(8.5);
    for (const [label, value] of rows) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(`${label}:`, leftX, rowY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const wrapped = doc.splitTextToSize(String(value), 108);
      doc.text(wrapped[0] || '-', valX, rowY);
      rowY += rowGap;
    }

    // Photo Box on Right
    doc.setDrawColor(148, 163, 184);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(162, topY + 43, 32, 38, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('AFFIX PHOTO', 178, topY + 60, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text('(If required)', 178, topY + 65, { align: 'center' });

    // Instructions Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(14, topY + 106, 196, topY + 106);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(ar, ag, ab);
    doc.text('IMPORTANT INSTRUCTIONS:', 15, topY + 111.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    const instrLines = doc.splitTextToSize(
      config.instructions || 'Bring this pass and valid School ID Card.',
      128
    );
    doc.text(instrLines.slice(0, 3), 15, topY + 116);

    // Signature Line
    doc.setDrawColor(100, 116, 139);
    doc.line(150, topY + 123, 194, topY + 123);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    doc.text('Principal / Convenor', 172, topY + 127.5, { align: 'center' });

    if (slotOnPage === 0 && i + 1 < registrations.length) {
      doc.setDrawColor(148, 163, 184);
      doc.setLineDashPattern([2, 2], 0);
      doc.line(10, 146, 200, 146);
      doc.setLineDashPattern([], 0);
    }
  }

  const slugPart = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');
  const outName =
    fileName ||
    (registrations.length === 1
      ? `${passTitle.replace(/\s+/g, '')}_${registrations[0].hallTicketNo}.pdf`
      : `${slugPart}_${registrations.length}_Passes.pdf`);
  doc.save(outName);
}

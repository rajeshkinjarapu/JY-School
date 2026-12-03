export interface TalentTestConfigData {
  title?: string;
  subtitle?: string;
  academicYear?: string;
  examDate?: string;
  examTime?: string;
  reportingTime?: string;
  venue?: string;
  eligibleClasses?: string;
  registrationFee?: number;
  effectiveUpiId?: string;
  upiId?: string;
  effectiveQrUrl?: string;
  qrCodeUrl?: string;
  posterUrl?: string;
  hallTicketPrefix?: string;
  instructions?: string;
  prizesInfo?: string;
  contactPhone?: string;
  publicWebsiteUrl?: string;
  isRegistrationOpen?: boolean;
}

export interface TalentTestRegistrationData {
  id: string;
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
  createdAt?: string;
}

export interface SchoolBrandingInfo {
  schoolName?: string;
  schoolAddress?: string;
  schoolPhone?: string;
  schoolLogo?: string;
}

/**
 * Generates clean A4 PDF Hall Tickets (1 or multiple students, 2 cards per A4 page).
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

  for (let i = 0; i < registrations.length; i++) {
    const reg = registrations[i];
    const slotOnPage = i % 2; // 2 Hall Tickets per A4 portrait page
    if (i > 0 && slotOnPage === 0) {
      doc.addPage();
    }

    const topY = slotOnPage === 0 ? 10 : 152;
    const cardH = 132;

    // Outer Card Border
    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(0.7);
    doc.roundedRect(10, topY, 190, cardH, 3, 3);

    // Header Band
    doc.setFillColor(238, 242, 255);
    doc.rect(10.5, topY + 0.5, 189, 24, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(49, 46, 129);
    doc.text(schoolName, 105, topY + 8, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(schoolAddr, 105, topY + 13.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(79, 70, 229);
    doc.text(`${examTitle} — ADMIT / HALL TICKET`, 105, topY + 20.5, { align: 'center' });

    // Divider line
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.4);
    doc.line(10, topY + 25, 200, topY + 25);

    // Highlighted Hall Ticket Number Strip
    doc.setFillColor(79, 70, 229);
    doc.roundedRect(14, topY + 28, 86, 10, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(`HALL TICKET NO: ${reg.hallTicketNo}`, 17, topY + 34.5);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(104, topY + 28, 92, 10, 1.5, 1.5, 'FD');
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9);
    const feeLabel = Number(reg.feeAmount || 0) <= 0 ? 'FREE' : `Rs.${reg.feeAmount} (${reg.paymentMethod || 'UPI'})`;
    doc.text(`Payment: ${feeLabel} · ${reg.paymentStatus === 'VERIFIED' ? 'VERIFIED' : 'RECEIVED'}`, 107, topY + 34.5);

    // Candidate Details Grid
    const leftX = 15;
    const valX = 50;
    let rowY = topY + 46;
    const rowGap = 7.2;

    const rows: Array<[string, string]> = [
      ['Student Name', reg.studentName || '-'],
      ['Father Name', reg.fatherName || '-'],
      ['Class & Medium', `${reg.classStudying} (${reg.medium || 'English'} Medium)`],
      ['Present School', reg.schoolName || '-'],
      ['Mobile Number', `${reg.phone}${reg.village ? `  |  Village: ${reg.village}` : ''}`],
      ['Exam Date & Time', `${config.examDate || '-'}  |  ${config.examTime || '-'}`],
      ['Reporting Time', `${config.reportingTime || '09:30 AM'}  |  Room: ${reg.seatOrRoom || 'At Exam Desk'}`],
      ['Exam Venue', config.venue || schoolAddr],
    ];

    doc.setFontSize(9);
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
    doc.text('(If not uploaded)', 178, topY + 65, { align: 'center' });

    // Instructions Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(14, topY + 106, 196, topY + 106);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(79, 70, 229);
    doc.text('IMPORTANT INSTRUCTIONS:', 15, topY + 111.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    const instrLines = doc.splitTextToSize(
      config.instructions || 'Bring this Hall Ticket and valid School ID Card. Carry two pens.',
      128
    );
    doc.text(instrLines.slice(0, 3), 15, topY + 116);

    // Signature Line
    doc.setDrawColor(100, 116, 139);
    doc.line(150, topY + 123, 194, topY + 123);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 41, 59);
    doc.text('Principal / Exam Convenor', 172, topY + 127.5, { align: 'center' });

    // Cut guide between 2 cards on same A4 page
    if (slotOnPage === 0 && i + 1 < registrations.length) {
      doc.setDrawColor(148, 163, 184);
      doc.setLineDashPattern([2, 2], 0);
      doc.line(10, 146, 200, 146);
      doc.setLineDashPattern([], 0);
    }
  }

  const outName =
    fileName ||
    (registrations.length === 1
      ? `HallTicket_${registrations[0].hallTicketNo}.pdf`
      : `Ramanujan_Talent_Test_Hall_Tickets_${registrations.length}.pdf`);
  doc.save(outName);
}

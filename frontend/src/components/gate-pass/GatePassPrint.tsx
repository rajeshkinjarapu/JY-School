import React from 'react';
import { format } from 'date-fns';
import { Scissors, ShieldCheck } from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';

export interface GatePassPrintData {
  id: string;
  slipNumber?: string;
  reason: string;
  destination?: string;
  exitTime?: string;
  returnTime?: string;
  notes?: string;
  requestType: string;
  status: string;
  requestedDate?: string;
  createdAt?: string;
  requester?: {
    id?: string;
    name?: string;
    role?: string;
    phone?: string;
    photoUrl?: string;
    designation?: string;
  };
  student?: {
    id?: string;
    rollNo?: string;
    fatherName?: string;
    mobileNumber?: string;
    user?: {
      name?: string;
      phone?: string;
      photoUrl?: string;
    };
    class?: {
      name?: string;
      section?: string;
    };
  };
  approvedBy?: {
    name?: string;
  };
}

export interface SchoolSettingsData {
  schoolName?: string;
  schoolSubtitle?: string;
  address?: string;
  logoUrl?: string;
  principalSignatureUrl?: string;
}

interface ResolvedPassMeta {
  isTeacher: boolean;
  personName: string;
  initials: string;
  personRole: string;
  personId: string;
  className: string;
  fatherName: string;
  designation: string;
  department: string;
  mobile: string;
  photoUrl: string;
  slipNo: string;
  dateStr: string;
  timeStr: string;
  exitTime: string;
  returnTime: string;
  reason: string;
  destination: string;
  notes: string;
  approverName: string;
  statusLabel: string;
  statusKey: string;
  holderCopyTitle: string;
  leftSigLabel: string;
  schoolName: string;
  schoolSubtitle: string;
  campusAddress: string;
  logoUrl: string;
  principalSignatureUrl: string;
  qrCodeUrl: string;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getStatusStyle = (status: string) => {
  switch (status.toUpperCase()) {
    case 'APPROVED':
      return { bg: '#EDE9FE', color: '#5B21B6', border: '#DDD6FE', label: 'APPROVED' };
    case 'ACTIVE':
      return { bg: '#FFEDD5', color: '#C2410C', border: '#FED7AA', label: 'OUTSIDE CAMPUS' };
    case 'COMPLETED':
      return { bg: '#D1FAE5', color: '#047857', border: '#A7F3D0', label: 'RETURNED' };
    case 'PENDING':
      return { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A', label: 'PENDING' };
    case 'REJECTED':
      return { bg: '#FFE4E6', color: '#BE123C', border: '#FECDD3', label: 'REJECTED' };
    default:
      return { bg: '#F1F5F9', color: '#334155', border: '#CBD5E1', label: status || 'APPROVED' };
  }
};

function resolveGatePassData(
  gatePass: GatePassPrintData,
  schoolSettings?: SchoolSettingsData,
): ResolvedPassMeta {
  const isTeacher = gatePass.requestType === 'TEACHER';
  const personName = isTeacher
    ? gatePass.requester?.name || 'Staff Member'
    : gatePass.student?.user?.name || 'Student Name';
  const personRole = isTeacher ? 'Staff Member' : 'Student';
  const personId = isTeacher
    ? gatePass.requester?.id?.substring(0, 8).toUpperCase() || '—'
    : gatePass.student?.rollNo || '—';
  const className = gatePass.student?.class
    ? `${gatePass.student.class.name}${gatePass.student.class.section ? ` - ${gatePass.student.class.section}` : ''}`
    : '—';
  const fatherName = gatePass.student?.fatherName || '—';
  const designation = gatePass.requester?.designation || 'Faculty / Staff';
  const department = gatePass.requester?.role === 'TEACHER' ? 'Teaching Faculty' : 'School Staff';
  const mobile = isTeacher
    ? gatePass.requester?.phone || 'On School Record'
    : gatePass.student?.mobileNumber || gatePass.student?.user?.phone || 'On School Record';

  const rawPhoto = isTeacher ? gatePass.requester?.photoUrl : gatePass.student?.user?.photoUrl;
  const photoUrl = rawPhoto ? getPhotoUrl(rawPhoto) : '';
  const slipNo = gatePass.slipNumber || `GP-${gatePass.id?.substring(0, 6).toUpperCase()}`;

  const parsedDate = gatePass.createdAt ? new Date(gatePass.createdAt) : new Date();
  const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const statusKey = (gatePass.status || 'APPROVED').toUpperCase();
  const statusInfo = getStatusStyle(statusKey);

  return {
    isTeacher,
    personName,
    initials: getInitials(personName),
    personRole,
    personId,
    className,
    fatherName,
    designation,
    department,
    mobile,
    photoUrl,
    slipNo,
    dateStr: format(safeDate, 'dd MMM yyyy'),
    timeStr: format(safeDate, 'hh:mm a'),
    exitTime: gatePass.exitTime || 'Immediate',
    returnTime: gatePass.returnTime || 'Same Day',
    reason: gatePass.reason || 'Permitted Campus Exit',
    destination: gatePass.destination || 'Local / With Escort',
    notes: gatePass.notes || '',
    approverName: gatePass.approvedBy?.name || 'Authorized Signatory',
    statusLabel: statusInfo.label,
    statusKey,
    holderCopyTitle: isTeacher ? 'STAFF / HOLDER COPY' : 'STUDENT / PARENT COPY',
    leftSigLabel: isTeacher ? 'Dept. Head / In-Charge' : 'Class Teacher / Parent',
    schoolName: schoolSettings?.schoolName || 'SRI VENKATESWARA JY SCHOOL',
    schoolSubtitle: schoolSettings?.schoolSubtitle || '(IIT-JEE / NEET Foundation – Olympiads)',
    campusAddress:
      schoolSettings?.address || 'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta',
    logoUrl: schoolSettings?.logoUrl ? getPhotoUrl(schoolSettings.logoUrl) : '/logo.png',
    principalSignatureUrl: schoolSettings?.principalSignatureUrl
      ? getPhotoUrl(schoolSettings.principalSignatureUrl)
      : '',
    qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(slipNo)}`,
  };
}

/**
 * printGatePassSlip
 * Isolated iframe-based executive A4 Landscape Dual-Copy Gate Pass printer.
 * Light-theme institutional styling with zero dark/black badges and balanced layout.
 */
export function printGatePassSlip(
  gatePass: GatePassPrintData,
  schoolSettings?: SchoolSettingsData,
) {
  if (!gatePass) return;

  const d = resolveGatePassData(gatePass, schoolSettings);
  const st = getStatusStyle(d.statusKey);

  const renderProfileFieldsHtml = () => {
    const fields = d.isTeacher
      ? [
          { label: 'Employee ID', val: d.personId, mono: true },
          { label: 'Designation', val: d.designation, mono: false },
          { label: 'Department', val: d.department, mono: false },
          { label: 'Contact Phone', val: d.mobile, mono: true },
        ]
      : [
          { label: 'Roll Number', val: d.personId, mono: true },
          { label: 'Class & Section', val: d.className, mono: false },
          { label: "Father's Name", val: d.fatherName, mono: false },
          { label: 'Parent Contact', val: d.mobile, mono: true },
        ];

    return fields
      .map(
        (f) => `
        <div class="field-card">
          <div class="field-label">${escapeHtml(f.label)}</div>
          <div class="field-val ${f.mono ? 'mono' : ''}">${escapeHtml(f.val)}</div>
        </div>`,
      )
      .join('');
  };

  const generateSingleCopyHtml = (copyTitle: string, isSecurityCopy: boolean) => `
    <div class="copy-box ${isSecurityCopy ? 'security-copy' : 'holder-copy'}">
      <div class="top-accent"></div>
      <div class="watermark-text">${escapeHtml(d.schoolName)}</div>

      <!-- Institutional Header -->
      <div class="header-band">
        <div class="header-logo">
          <img src="${escapeHtml(d.logoUrl)}" onerror="this.style.display='none'" alt="School Logo" />
        </div>
        <div class="header-titles">
          <div class="doc-kicker">OFFICIAL CAMPUS GATE PASS</div>
          <h1 class="school-name">${escapeHtml(d.schoolName)}</h1>
          <p class="school-sub">${escapeHtml(d.schoolSubtitle)}</p>
          <p class="school-addr">${escapeHtml(d.campusAddress)}</p>
        </div>
        <div class="header-badge">
          <div class="copy-pill">${escapeHtml(copyTitle)}</div>
          <div class="slip-no-pill">SLIP <strong>#${escapeHtml(d.slipNo)}</strong></div>
        </div>
      </div>

      <!-- Meta Strip -->
      <div class="meta-strip">
        <div class="meta-item"><span class="meta-lbl">Date:</span> <strong>${escapeHtml(d.dateStr)}</strong></div>
        <div class="meta-item"><span class="meta-lbl">Issued:</span> <strong>${escapeHtml(d.timeStr)}</strong></div>
        <div class="meta-item"><span class="meta-lbl">Type:</span> <span class="role-pill">${escapeHtml(d.personRole.toUpperCase())}</span></div>
        <div class="meta-item">
          <span class="status-pill" style="background:${st.bg};color:${st.color};border-color:${st.border};">
            ${escapeHtml(st.label)}
          </span>
        </div>
      </div>

      <!-- Identity Profile Card -->
      <div class="identity-card">
        <div class="photo-frame">
          ${
            d.photoUrl
              ? `<img src="${escapeHtml(d.photoUrl)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" alt="Photo" /><div class="initials-fallback" style="display:none;">${escapeHtml(d.initials)}</div>`
              : `<div class="initials-fallback">${escapeHtml(d.initials)}</div>`
          }
        </div>

        <div class="profile-main">
          <div class="person-header">
            <div class="person-name">${escapeHtml(d.personName)}</div>
            <div class="person-role-sub">${escapeHtml(d.isTeacher ? d.designation : `Student • ${d.className}`)}</div>
          </div>
          <div class="fields-grid">
            ${renderProfileFieldsHtml()}
          </div>
        </div>

        <div class="qr-box">
          <img src="${escapeHtml(d.qrCodeUrl)}" alt="Verify QR" />
          <div class="qr-label">SCAN VERIFY</div>
        </div>
      </div>

      <!-- Movement & Authorization Card -->
      <div class="section-card movement-card">
        <div class="section-head">MOVEMENT SCHEDULE &amp; AUTHORIZATION REASON</div>
        <div class="movement-grid">
          <div class="m-cell m-dest">
            <span class="m-lbl">Destination / Escort</span>
            <span class="m-val">${escapeHtml(d.destination)}</span>
          </div>
          <div class="m-cell m-out">
            <span class="m-lbl">Permitted Out Time</span>
            <span class="time-pill out-pill">${escapeHtml(d.exitTime)}</span>
          </div>
          <div class="m-cell m-ret">
            <span class="m-lbl">Expected Return</span>
            <span class="time-pill ret-pill">${escapeHtml(d.returnTime)}</span>
          </div>
        </div>
        <div class="reason-row">
          <span class="m-lbl">Reason for Departure${d.notes ? ' &amp; Gate Notes' : ''}:</span>
          <div class="reason-text">${escapeHtml(d.reason)}${d.notes ? ` <span class="notes-tag">(${escapeHtml(d.notes)})</span>` : ''}</div>
        </div>
      </div>

      <!-- Main Gate Security Checkpoint Log -->
      <div class="section-card gate-log-card">
        <div class="section-head">MAIN GATE SECURITY CHECKPOINT LOG (TO BE FILLED AT EXIT / ENTRY)</div>
        <div class="gate-log-grid">
          <div class="log-slot">
            <span class="log-lbl">Actual Exit Time</span>
            <div class="log-line"><span>______ : ______</span> <small>AM / PM</small></div>
          </div>
          <div class="log-slot">
            <span class="log-lbl">Actual Return Time</span>
            <div class="log-line"><span>______ : ______</span> <small>AM / PM</small></div>
          </div>
          <div class="log-slot">
            <span class="log-lbl">Parent / Escort ID or Vehicle</span>
            <div class="log-line"><span>________________________</span></div>
          </div>
        </div>
      </div>

      <!-- Bottom Guidelines, Signatures & Footer -->
      <div class="bottom-stack">
        <div class="notice-bar">
          <span>• Valid strictly for the authorized date &amp; time window shown above.</span>
          <span>• ${isSecurityCopy ? 'Security Officer must retain this copy at the main gate.' : 'Holder must present this slip to Security while exiting campus.'}</span>
        </div>

        <div class="signature-section">
          <div class="sig-col">
            <div class="sig-space"></div>
            <div class="sig-line"></div>
            <div class="sig-title">${escapeHtml(d.leftSigLabel)}</div>
          </div>
          <div class="sig-col">
            <div class="sig-space sig-approver-wrap">
              ${
                d.principalSignatureUrl
                  ? `<img src="${escapeHtml(d.principalSignatureUrl)}" onerror="this.style.display='none'" class="sig-img" alt="Sign" />`
                  : ''
              }
              <div class="approver-name">${escapeHtml(d.approverName)}</div>
            </div>
            <div class="sig-line"></div>
            <div class="sig-title">Principal / Authorized Sign</div>
          </div>
          <div class="sig-col">
            <div class="stamp-box">GATE VERIFIED STAMP</div>
            <div class="sig-title">Security Officer</div>
          </div>
        </div>

        <div class="card-footer">
          <span>${escapeHtml(d.schoolName)} • Official ERP Gate Pass System</span>
          <span>Slip #${escapeHtml(d.slipNo)}</span>
        </div>
      </div>
    </div>
  `;

  const iframe = document.createElement('iframe');
  iframe.style.cssText =
    'position:fixed;top:0;left:0;width:297mm;height:210mm;border:0;opacity:0;pointer-events:none;z-index:-9999;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Gate Pass - ${escapeHtml(d.slipNo)}</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 4mm 5mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    html, body {
      width: 100%;
      height: 100%;
      background: #ffffff !important;
      color: #1e293b;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-sheet {
      display: flex;
      flex-direction: row;
      align-items: stretch;
      justify-content: space-between;
      width: 100%;
      height: 198mm;
      margin: 0 auto;
      gap: 4.5mm;
    }
    .copy-box {
      flex: 1;
      min-width: 0;
      height: 198mm;
      border-radius: 10px;
      padding: 12px 13px 10px 13px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      position: relative;
      background: #ffffff;
      overflow: hidden;
    }
    .holder-copy {
      border: 1.5px solid #a5b4fc;
    }
    .security-copy {
      border: 1.5px solid #6ee7b7;
    }
    .top-accent {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 5px;
    }
    .holder-copy .top-accent {
      background: linear-gradient(90deg, #4f46e5, #7c3aed, #ec4899);
    }
    .security-copy .top-accent {
      background: linear-gradient(90deg, #059669, #0d9488, #0284c7);
    }
    .cut-divider {
      width: 0;
      border-left: 1.5px dashed #94a3b8;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .scissor-label {
      position: absolute;
      top: 50%;
      transform: translateY(-50%) rotate(90deg);
      background: #eef2ff;
      padding: 3px 10px;
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.8px;
      color: #4338ca;
      border: 1px solid #c7d2fe;
      border-radius: 99px;
      white-space: nowrap;
    }
    .watermark-text {
      position: absolute;
      top: 52%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-28deg);
      font-size: 28px;
      font-weight: 900;
      color: rgba(79, 70, 229, 0.035);
      text-transform: uppercase;
      letter-spacing: 2px;
      pointer-events: none;
      z-index: 0;
      white-space: nowrap;
    }
    .header-band {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 8px;
      margin-top: 2px;
      position: relative;
      z-index: 1;
    }
    .holder-copy .header-band {
      background: linear-gradient(135deg, #e0e7ff 0%, #eef2ff 55%, #faf5ff 100%);
      border: 1px solid #c7d2fe;
    }
    .security-copy .header-band {
      background: linear-gradient(135deg, #d1fae5 0%, #ecfdf5 55%, #f0fdfa 100%);
      border: 1px solid #a7f3d0;
    }
    .header-logo {
      width: 46px;
      height: 46px;
      border-radius: 9px;
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      padding: 3px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .header-logo img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .header-titles {
      flex: 1;
      min-width: 0;
      line-height: 1.25;
    }
    .doc-kicker {
      font-size: 7.5px;
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .holder-copy .doc-kicker { color: #4338ca; }
    .security-copy .doc-kicker { color: #047857; }
    .school-name {
      font-size: 13.5px;
      font-weight: 900;
      color: #1e1b4b;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .school-sub {
      font-size: 8.5px;
      font-weight: 700;
      color: #b45309;
      margin-top: 1px;
    }
    .school-addr {
      font-size: 7.5px;
      font-weight: 600;
      color: #475569;
      margin-top: 1px;
    }
    .header-badge {
      text-align: right;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 5px;
    }
    .copy-pill {
      font-size: 8px;
      font-weight: 900;
      padding: 4px 9px;
      border-radius: 6px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #ffffff;
    }
    .holder-copy .copy-pill {
      background: linear-gradient(135deg, #4f46e5, #6d28d9);
    }
    .security-copy .copy-pill {
      background: linear-gradient(135deg, #059669, #0d9488);
    }
    .slip-no-pill {
      font-size: 9px;
      font-weight: 800;
      color: #1e293b;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      padding: 2.5px 8px;
      border-radius: 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .meta-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: linear-gradient(90deg, #f8fafc, #f1f5f9, #f8fafc);
      padding: 6px 11px;
      border-radius: 7px;
      font-size: 9px;
      color: #1e293b;
      border: 1px solid #cbd5e1;
      position: relative;
      z-index: 1;
    }
    .meta-lbl {
      color: #64748b;
      font-weight: 700;
    }
    .role-pill {
      background: #ede9fe;
      color: #5b21b6;
      border: 1px solid #c4b5fd;
      padding: 2px 7px;
      border-radius: 5px;
      font-weight: 800;
      font-size: 8px;
    }
    .status-pill {
      padding: 2.5px 8px;
      border-radius: 99px;
      border: 1px solid transparent;
      font-weight: 800;
      font-size: 8px;
      letter-spacing: 0.3px;
    }
    .identity-card {
      display: flex;
      align-items: stretch;
      gap: 11px;
      border-radius: 9px;
      padding: 10px 11px;
      position: relative;
      z-index: 1;
    }
    .holder-copy .identity-card {
      background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%);
      border: 1px solid #c7d2fe;
      border-left: 4px solid #4f46e5;
    }
    .security-copy .identity-card {
      background: linear-gradient(135deg, #f8fafc 0%, #ecfdf5 100%);
      border: 1px solid #a7f3d0;
      border-left: 4px solid #059669;
    }
    .photo-frame {
      width: 84px;
      height: 104px;
      border: 2px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
      flex-shrink: 0;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .photo-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .initials-fallback {
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #e0e7ff, #ede9fe);
      color: #4338ca;
      font-size: 22px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .profile-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 6px;
    }
    .person-header {
      border-bottom: 1.5px solid #e2e8f0;
      padding-bottom: 5px;
    }
    .person-name {
      font-size: 14.5px;
      font-weight: 900;
      color: #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .person-role-sub {
      font-size: 8.8px;
      font-weight: 800;
      color: #4f46e5;
      margin-top: 2px;
    }
    .security-copy .person-role-sub {
      color: #047857;
    }
    .fields-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
    }
    .field-card {
      background: #ffffff;
      border: 1px solid #dbeafe;
      border-radius: 6px;
      padding: 5px 7px;
    }
    .security-copy .field-card {
      border-color: #d1fae5;
    }
    .field-label {
      font-size: 7px;
      font-weight: 800;
      text-transform: uppercase;
      color: #64748b;
      letter-spacing: 0.3px;
    }
    .field-val {
      font-size: 9.5px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .field-val.mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .qr-box {
      width: 76px;
      flex-shrink: 0;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 5px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }
    .qr-box img {
      width: 62px;
      height: 62px;
      display: block;
    }
    .qr-label {
      font-size: 7px;
      font-weight: 900;
      color: #4338ca;
      background: #eef2ff;
      padding: 1.5px 5px;
      border-radius: 4px;
      letter-spacing: 0.4px;
    }
    .security-copy .qr-label {
      color: #047857;
      background: #ecfdf5;
    }
    .section-card {
      border: 1px solid #cbd5e1;
      border-radius: 9px;
      background: #ffffff;
      overflow: hidden;
      position: relative;
      z-index: 1;
    }
    .movement-card {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .section-head {
      padding: 5.5px 11px;
      font-size: 8px;
      font-weight: 900;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      color: #ffffff;
    }
    .holder-copy .movement-card .section-head {
      background: linear-gradient(90deg, #4f46e5, #7c3aed);
    }
    .security-copy .movement-card .section-head {
      background: linear-gradient(90deg, #059669, #0d9488);
    }
    .gate-log-card .section-head {
      background: linear-gradient(90deg, #fef3c7, #ffedd5);
      color: #9a3412;
      border-bottom: 1px solid #fde68a;
    }
    .movement-grid {
      display: grid;
      grid-template-columns: 1.65fr 1fr 1fr;
      gap: 8px;
      padding: 9px 10px;
      border-bottom: 1px solid #e2e8f0;
      align-items: stretch;
    }
    .m-cell {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 3px;
      border-radius: 6px;
      padding: 6px 8px;
    }
    .m-dest {
      background: #f0f9ff;
      border: 1px solid #bae6fd;
    }
    .m-out {
      background: #fff1f2;
      border: 1px solid #fecdd3;
    }
    .m-ret {
      background: #eef2ff;
      border: 1px solid #c7d2fe;
    }
    .m-lbl {
      font-size: 7px;
      font-weight: 800;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .m-val {
      font-size: 10.5px;
      font-weight: 800;
      color: #0f172a;
    }
    .time-pill {
      display: inline-block;
      width: fit-content;
      font-size: 10.5px;
      font-weight: 900;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .out-pill {
      color: #be123c;
    }
    .ret-pill {
      color: #3730a3;
    }
    .reason-row {
      flex: 1;
      padding: 10px 12px;
      background: linear-gradient(135deg, #fafafa 0%, #f8fafc 100%);
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .reason-text {
      font-size: 11px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 3px;
      line-height: 1.4;
    }
    .notes-tag {
      font-weight: 600;
      color: #475569;
    }
    .gate-log-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1.35fr;
      gap: 8px;
      padding: 9px 10px;
      background: #ffffff;
    }
    .log-slot {
      background: #fffdf7;
      border: 1.5px dashed #fbbf24;
      border-radius: 6px;
      padding: 7px 9px;
      min-height: 48px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .log-lbl {
      display: block;
      font-size: 7px;
      font-weight: 800;
      color: #92400e;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    .log-line {
      font-size: 8.5px;
      font-weight: 700;
      color: #475569;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .log-line small {
      font-size: 7px;
      color: #64748b;
    }
    .bottom-stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
      position: relative;
      z-index: 1;
    }
    .notice-bar {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-left: 3.5px solid #f59e0b;
      border-radius: 6px;
      padding: 6px 9px;
      font-size: 7.5px;
      font-weight: 700;
      color: #92400e;
      display: flex;
      flex-direction: column;
      gap: 2px;
      line-height: 1.3;
    }
    .signature-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 10px;
      padding: 4px 4px 0 4px;
    }
    .sig-col {
      flex: 1;
      text-align: center;
    }
    .sig-space {
      height: 30px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
    }
    .sig-img {
      max-height: 22px;
      max-width: 80px;
      object-fit: contain;
    }
    .approver-name {
      font-size: 8px;
      font-weight: 800;
      color: #1e1b4b;
      line-height: 1.1;
    }
    .sig-line {
      border-bottom: 1.5px solid #64748b;
      margin: 3px 4px 4px 4px;
    }
    .stamp-box {
      border: 1.5px dashed #10b981;
      border-radius: 6px;
      padding: 7px 4px;
      font-size: 7.2px;
      font-weight: 800;
      color: #047857;
      margin-bottom: 4px;
      background: #ecfdf5;
      letter-spacing: 0.4px;
    }
    .sig-title {
      font-size: 7.5px;
      font-weight: 800;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.2px;
    }
    .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 7.2px;
      font-weight: 800;
      border-radius: 5px;
      padding: 5px 9px;
    }
    .holder-copy .card-footer {
      background: #eef2ff;
      color: #3730a3;
    }
    .security-copy .card-footer {
      background: #ecfdf5;
      color: #065f46;
    }
  </style>
</head>
<body>
  <div class="print-sheet">
    ${generateSingleCopyHtml(d.holderCopyTitle, false)}
    <div class="cut-divider">
      <div class="scissor-label">✂ CUT HERE ✂</div>
    </div>
    ${generateSingleCopyHtml('SECURITY GATE COPY', true)}
  </div>
</body>
</html>`);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (e) {
      console.error('Iframe print error:', e);
    } finally {
      setTimeout(() => {
        try {
          iframe.remove();
        } catch (_) {
          // ignore cleanup failure
        }
      }, 3000);
    }
  }, 400);
}

/**
 * GatePassPrint Component
 * Renders an exact light-theme dual-copy preview modal matching the A4 Landscape print layout.
 */
export const GatePassPrint: React.FC<{
  gatePass: GatePassPrintData;
  schoolSettings?: SchoolSettingsData;
  onPrint?: () => void;
  onClose?: () => void;
}> = ({ gatePass, schoolSettings }) => {
  if (!gatePass) return null;

  const d = resolveGatePassData(gatePass, schoolSettings);
  const st = getStatusStyle(d.statusKey);

  const profileFields = d.isTeacher
    ? [
        { label: 'Employee ID', val: d.personId, mono: true },
        { label: 'Designation', val: d.designation, mono: false },
        { label: 'Department', val: d.department, mono: false },
        { label: 'Contact Phone', val: d.mobile, mono: true },
      ]
    : [
        { label: 'Roll Number', val: d.personId, mono: true },
        { label: 'Class & Section', val: d.className, mono: false },
        { label: "Father's Name", val: d.fatherName, mono: false },
        { label: 'Parent Contact', val: d.mobile, mono: true },
      ];

  const renderSinglePreview = (copyTitle: string, isSecurityCopy: boolean) => (
    <div
      className={`flex-1 min-w-[330px] rounded-2xl bg-white shadow-sm relative overflow-hidden flex flex-col gap-3 p-3.5 border ${
        isSecurityCopy ? 'border-emerald-200' : 'border-indigo-200'
      }`}
    >
      {/* Top Color Bar */}
      <div
        className={`absolute top-0 left-0 right-0 h-1.5 ${
          isSecurityCopy
            ? 'bg-gradient-to-r from-emerald-600 to-teal-500'
            : 'bg-gradient-to-r from-indigo-600 to-violet-600'
        }`}
      />

      {/* Institutional Header */}
      <div
        className={`mt-1 rounded-xl p-2.5 border flex items-center gap-2.5 ${
          isSecurityCopy
            ? 'bg-gradient-to-br from-emerald-50 to-slate-50 border-emerald-100'
            : 'bg-gradient-to-br from-indigo-50 to-slate-50 border-indigo-100'
        }`}
      >
        <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
          <img
            src={d.logoUrl}
            alt="School Logo"
            className="w-full h-full object-contain"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div
            className={`text-[9px] font-extrabold uppercase tracking-wider flex items-center gap-1 ${
              isSecurityCopy ? 'text-emerald-700' : 'text-indigo-700'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            Official Campus Gate Pass
          </div>
          <h2 className="text-xs font-black uppercase text-indigo-950 truncate">{d.schoolName}</h2>
          <p className="text-[9px] font-bold text-amber-700 truncate">{d.schoolSubtitle}</p>
          <p className="text-[8.5px] text-slate-500 font-semibold truncate">{d.campusAddress}</p>
        </div>
        <div className="text-right shrink-0 flex flex-col items-end gap-1">
          <span
            className={`inline-block text-[9px] font-black uppercase px-2.5 py-0.5 rounded-md text-white shadow-sm ${
              isSecurityCopy
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                : 'bg-gradient-to-r from-indigo-600 to-violet-600'
            }`}
          >
            {copyTitle}
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-700 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
            #{d.slipNo}
          </span>
        </div>
      </div>

      {/* Meta Strip */}
      <div className="flex flex-wrap justify-between items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[10px] text-slate-700">
        <div>
          <span className="text-slate-400 font-semibold">Date:</span>{' '}
          <strong className="text-slate-800">{d.dateStr}</strong>
        </div>
        <div>
          <span className="text-slate-400 font-semibold">Issued:</span>{' '}
          <strong className="text-slate-800">{d.timeStr}</strong>
        </div>
        <div>
          <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 border border-violet-200 text-[9px] font-extrabold uppercase">
            {d.personRole}
          </span>
        </div>
        <div>
          <span
            className="px-2 py-0.5 rounded-full border text-[9px] font-extrabold uppercase"
            style={{ backgroundColor: st.bg, color: st.color, borderColor: st.border }}
          >
            {st.label}
          </span>
        </div>
      </div>

      {/* Profile Identity Card */}
      <div
        className={`flex gap-3 items-stretch bg-slate-50/90 border border-slate-200 rounded-xl p-2.5 border-l-4 ${
          isSecurityCopy ? 'border-l-emerald-600' : 'border-l-indigo-600'
        }`}
      >
        <div className="w-16 h-20 border border-slate-300 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
          {d.photoUrl ? (
            <img src={d.photoUrl} alt="Holder" className="w-full h-full object-cover" />
          ) : (
            <span className="w-full h-full flex items-center justify-center bg-indigo-50 text-indigo-700 text-base font-black">
              {d.initials}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
          <div className="border-b border-slate-200 pb-1">
            <div className="text-xs font-black text-slate-900 uppercase truncate">
              {d.personName}
            </div>
            <div
              className={`text-[9.5px] font-bold ${
                isSecurityCopy ? 'text-emerald-700' : 'text-indigo-600'
              }`}
            >
              {d.isTeacher ? d.designation : `Student • ${d.className}`}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {profileFields.map((f) => (
              <div
                key={f.label}
                className="bg-white border border-slate-200 rounded-md px-2 py-1 min-w-0"
              >
                <div className="text-[8px] font-extrabold uppercase text-slate-400">
                  {f.label}
                </div>
                <div
                  className={`text-[10px] font-bold text-slate-800 truncate ${
                    f.mono ? 'font-mono' : ''
                  }`}
                >
                  {f.val}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-16 shrink-0 bg-white border border-slate-200 rounded-lg p-1 flex flex-col items-center justify-center gap-1">
          <img src={d.qrCodeUrl} alt="Verify QR" className="w-12 h-12" />
          <span className="text-[7px] font-extrabold text-slate-500 tracking-wider">VERIFY</span>
        </div>
      </div>

      {/* Movement Schedule & Reason */}
      <div className="flex-1 flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div
          className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white ${
            isSecurityCopy
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
              : 'bg-gradient-to-r from-indigo-600 to-violet-600'
          }`}
        >
          Movement Schedule &amp; Authorization Reason
        </div>
        <div className="grid grid-cols-3 gap-2 p-2.5 border-b border-slate-100 items-stretch text-[10px]">
          <div className="min-w-0 bg-sky-50 border border-sky-200 rounded-lg px-2 py-1.5">
            <div className="text-[8px] font-extrabold uppercase text-sky-700">Destination</div>
            <div className="font-bold text-slate-800 truncate">{d.destination}</div>
          </div>
          <div className="bg-rose-50 border border-rose-200 rounded-lg px-2 py-1.5">
            <div className="text-[8px] font-extrabold uppercase text-rose-700">Out Time</div>
            <div className="font-mono font-black text-[10.5px] text-rose-700">{d.exitTime}</div>
          </div>
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-1.5">
            <div className="text-[8px] font-extrabold uppercase text-indigo-700">Return</div>
            <div className="font-mono font-black text-[10.5px] text-indigo-700">
              {d.returnTime}
            </div>
          </div>
        </div>
        <div className="flex-1 px-3 py-2 bg-slate-50/70 text-[10px] flex flex-col justify-center">
          <div className="text-[8px] font-extrabold uppercase text-slate-400">
            Reason for Departure
          </div>
          <div className="font-bold text-slate-800 mt-0.5">
            {d.reason}
            {d.notes ? <span className="text-slate-500 font-semibold"> ({d.notes})</span> : null}
          </div>
        </div>
      </div>

      {/* Security Gate Log */}
      <div className="border border-amber-200 rounded-xl overflow-hidden bg-white">
        <div className="px-2.5 py-1 text-[8.5px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-amber-100 to-orange-100 text-amber-900 border-b border-amber-200">
          Main Gate Security Checkpoint Log
        </div>
        <div className="grid grid-cols-3 gap-2 p-2 text-[9px]">
          <div className="bg-amber-50/50 border border-dashed border-amber-300 rounded px-2 py-1.5">
            <div className="text-[7.5px] font-bold uppercase text-amber-800">Actual Exit</div>
            <div className="text-slate-500 font-semibold mt-1">____ : ____ AM/PM</div>
          </div>
          <div className="bg-amber-50/50 border border-dashed border-amber-300 rounded px-2 py-1.5">
            <div className="text-[7.5px] font-bold uppercase text-amber-800">Actual Return</div>
            <div className="text-slate-500 font-semibold mt-1">____ : ____ AM/PM</div>
          </div>
          <div className="bg-amber-50/50 border border-dashed border-amber-300 rounded px-2 py-1.5">
            <div className="text-[7.5px] font-bold uppercase text-amber-800">Escort / Vehicle</div>
            <div className="text-slate-500 font-semibold mt-1">_____________</div>
          </div>
        </div>
      </div>

      {/* Guidelines & Signatures */}
      <div className="mt-auto space-y-2 pt-1">
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[8.5px] font-semibold text-amber-900">
          • Valid strictly for authorized date/time.{' '}
          {isSecurityCopy
            ? 'Security must retain this copy at the gate.'
            : 'Present at gate while exiting campus.'}
        </div>

        <div className="grid grid-cols-3 gap-2 items-end pt-2 text-[8.5px] font-bold text-slate-600 text-center">
          <div>
            <div className="border-b border-slate-400 mx-2 mb-1 h-4" />
            <span className="uppercase">{d.leftSigLabel}</span>
          </div>
          <div>
            <div className="min-h-[20px] flex flex-col items-center justify-end px-1">
              {d.principalSignatureUrl ? (
                <img
                  src={d.principalSignatureUrl}
                  alt="Principal Sign"
                  className="max-h-5 max-w-[76px] object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : null}
              <div className="text-indigo-950 text-[8.5px] font-extrabold truncate">
                {d.approverName}
              </div>
            </div>
            <div className="border-b border-slate-500 mx-2 mb-1" />
            <span className="uppercase">Principal / Admin</span>
          </div>
          <div>
            <div className="border border-dashed border-slate-300 bg-slate-50 rounded px-1.5 py-1 text-[7.5px] text-slate-500 mb-1">
              GATE STAMP
            </div>
            <span className="uppercase">Security Officer</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row gap-4 max-w-5xl mx-auto bg-slate-100/80 p-3 sm:p-4 rounded-2xl border border-slate-200">
        {renderSinglePreview(d.holderCopyTitle, false)}
        <div className="hidden lg:flex flex-col justify-center items-center">
          <div className="h-full border-l-2 border-dashed border-slate-300 relative flex items-center justify-center">
            <span className="bg-white border border-slate-300 px-2 py-1 rounded-full text-[9px] font-extrabold text-slate-500 rotate-90 whitespace-nowrap flex items-center gap-1 shadow-sm">
              <Scissors className="w-3 h-3" /> CUT HERE
            </span>
          </div>
        </div>
        {renderSinglePreview('SECURITY GATE COPY', true)}
      </div>
    </div>
  );
};

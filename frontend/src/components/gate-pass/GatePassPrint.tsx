import React from 'react';
import { format } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';
import { getPhotoUrl } from '../../utils/photo';
import { SCHOOL_NAME, getEffectiveSchoolName, getEffectiveSchoolAddress } from '../../config/branding';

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
  subRole: string;
  personId: string;
  className: string;
  fatherName: string;
  designation: string;
  department: string;
  mobile: string;
  photoUrl: string;
  slipNo: string;
  qrCodeUrl: string;
  dateStr: string;
  timeStr: string;
  exitTime: string;
  returnTime: string;
  reason: string;
  destination: string;
  notes: string;
  approverName: string;
  leftSigLabel: string;
  schoolName: string;
  schoolSubtitle: string;
  campusAddress: string;
  logoUrl: string;
  principalSignatureUrl: string;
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

function resolveGatePassData(
  gatePass: GatePassPrintData,
  schoolSettings?: SchoolSettingsData,
): ResolvedPassMeta {
  const isTeacher = gatePass.requestType === 'TEACHER';
  const personName = isTeacher
    ? gatePass.requester?.name || 'Staff Member'
    : gatePass.student?.user?.name || 'Student Name';
  const personRole = isTeacher ? 'Staff' : 'Student';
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

  return {
    isTeacher,
    personName,
    initials: getInitials(personName),
    personRole,
    subRole: isTeacher ? designation : `Student • ${className}`,
    personId,
    className,
    fatherName,
    designation,
    department,
    mobile,
    photoUrl,
    slipNo,
    qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=0&data=${encodeURIComponent(slipNo)}`,
    dateStr: format(safeDate, 'dd MMM yyyy'),
    timeStr: format(safeDate, 'hh:mm a'),
    exitTime: gatePass.exitTime || 'Immediate',
    returnTime: gatePass.returnTime || 'Same Day',
    reason: gatePass.reason || 'Permitted Campus Exit',
    destination: gatePass.destination || 'Local / With Escort',
    notes: gatePass.notes || '',
    approverName: gatePass.approvedBy?.name || 'Authorized Signatory',
    leftSigLabel: isTeacher ? 'Dept. Head / In-Charge' : 'Class Teacher',
    schoolName: getEffectiveSchoolName(schoolSettings?.schoolName),
    schoolSubtitle: schoolSettings?.schoolSubtitle || '(IIT-JEE / NEET Foundation – Olympiads)',
    campusAddress: getEffectiveSchoolAddress(schoolSettings?.address),
    logoUrl: schoolSettings?.logoUrl ? getPhotoUrl(schoolSettings.logoUrl) : '/logo.png',
    principalSignatureUrl: schoolSettings?.principalSignatureUrl
      ? getPhotoUrl(schoolSettings.principalSignatureUrl)
      : '',
  };
}

/**
 * printGatePassSlip
 * Isolated iframe-based, single-copy, clean A4 portrait Gate Pass printer.
 * Embeds a scannable QR (encodes the slip number) that the Security app verifies.
 */
export function printGatePassSlip(
  gatePass: GatePassPrintData,
  schoolSettings?: SchoolSettingsData,
) {
  if (!gatePass) return;

  const d = resolveGatePassData(gatePass, schoolSettings);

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

  const fieldsHtml = fields
    .map(
      (f) => `
        <div class="cell">
          <div class="lbl">${escapeHtml(f.label)}</div>
          <div class="val ${f.mono ? 'mono' : ''}">${escapeHtml(f.val)}</div>
        </div>`,
    )
    .join('');

  const photoHtml = d.photoUrl
    ? `<img src="${escapeHtml(d.photoUrl)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" alt="Photo" /><div class="initials" style="display:none;">${escapeHtml(d.initials)}</div>`
    : `<div class="initials">${escapeHtml(d.initials)}</div>`;

  const iframe = document.createElement('iframe');
  iframe.style.cssText =
    'position:fixed;top:0;left:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;z-index:-9999;';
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
      size: A4 portrait;
      margin: 12mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    html, body {
      background: #ffffff !important;
      color: #0f172a;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .slip {
      width: 100%;
      max-width: 180mm;
      margin: 0 auto;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
      background: #ffffff;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 18px;
      border-bottom: 2px solid #0f172a;
    }
    .logo {
      width: 54px;
      height: 54px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 4px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
    }
    .logo img { width: 100%; height: 100%; object-fit: contain; }
    .head-titles { flex: 1; min-width: 0; }
    .kicker {
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.4px;
      text-transform: uppercase;
      color: #64748b;
    }
    .school {
      font-size: 16px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
      letter-spacing: 0.4px;
      margin-top: 1px;
    }
    .sub { font-size: 9px; font-weight: 700; color: #b45309; margin-top: 1px; }
    .addr { font-size: 8.5px; font-weight: 600; color: #94a3b8; margin-top: 1px; }
    .slip-no { text-align: right; flex-shrink: 0; }
    .slip-no .lbl {
      font-size: 7.5px;
      font-weight: 800;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.8px;
    }
    .slip-no .val {
      font-size: 14px;
      font-weight: 900;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #0f172a;
      margin-top: 3px;
    }
    .meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 9px 18px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      font-size: 10px;
      color: #64748b;
      font-weight: 600;
    }
    .meta b { color: #0f172a; font-weight: 800; }
    .identity {
      display: flex;
      gap: 16px;
      padding: 16px 18px;
      border-bottom: 1px solid #e2e8f0;
    }
    .photo {
      width: 94px;
      height: 114px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f1f5f9;
    }
    .photo img { width: 100%; height: 100%; object-fit: cover; }
    .photo .initials {
      width: 100%;
      height: 100%;
      font-size: 28px;
      font-weight: 900;
      color: #94a3b8;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr {
      width: 90px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .qr-frame {
      width: 86px;
      height: 86px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 5px;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr-frame img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .qr-cap {
      font-size: 7px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
      text-align: center;
      line-height: 1.25;
    }
    .identity-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 12px;
    }
    .name {
      font-size: 18px;
      font-weight: 900;
      text-transform: uppercase;
      color: #0f172a;
      line-height: 1.15;
    }
    .role { font-size: 10.5px; font-weight: 700; color: #475569; margin-top: 3px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px 20px;
    }
    .cell .lbl {
      font-size: 8px;
      font-weight: 800;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.4px;
    }
    .cell .val { font-size: 11.5px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    .cell .val.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .section { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; }
    .section-title {
      font-size: 8.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.9px;
      color: #94a3b8;
      margin-bottom: 10px;
    }
    .move-grid { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 14px; }
    .move .lbl {
      font-size: 8px;
      font-weight: 800;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.4px;
    }
    .move .val { font-size: 12px; font-weight: 800; color: #0f172a; margin-top: 3px; }
    .move .val.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .reason-lbl {
      font-size: 8px;
      font-weight: 800;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.4px;
      margin-top: 14px;
    }
    .reason-val {
      font-size: 12px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 3px;
      line-height: 1.45;
    }
    .reason-val .notes { font-weight: 600; color: #64748b; }
    .sign {
      display: flex;
      justify-content: space-between;
      gap: 48px;
      padding: 30px 30px 20px 30px;
    }
    .sig { flex: 1; text-align: center; }
    .sig-img-wrap {
      height: 32px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    .sig-img { max-height: 28px; max-width: 120px; object-fit: contain; }
    .approver { font-size: 9.5px; font-weight: 800; color: #0f172a; line-height: 1.1; }
    .sig-line { border-top: 1px solid #64748b; margin-top: 5px; }
    .sig-title {
      font-size: 8.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
      margin-top: 6px;
      letter-spacing: 0.4px;
    }
  </style>
</head>
<body>
  <div class="slip">
    <div class="head">
      <div class="logo">
        <img src="${escapeHtml(d.logoUrl)}" onerror="this.style.display='none'" alt="School Logo" />
      </div>
      <div class="head-titles">
        <div class="kicker">Campus Gate Pass</div>
        <div class="school">${escapeHtml(d.schoolName)}</div>
        <div class="sub">${escapeHtml(d.schoolSubtitle)}</div>
        <div class="addr">${escapeHtml(d.campusAddress)}</div>
      </div>
      <div class="slip-no">
        <div class="lbl">Slip No</div>
        <div class="val">#${escapeHtml(d.slipNo)}</div>
      </div>
    </div>

    <div class="meta">
      <div>Date: <b>${escapeHtml(d.dateStr)}</b></div>
      <div>Issued: <b>${escapeHtml(d.timeStr)}</b></div>
      <div>Type: <b>${escapeHtml(d.personRole)}</b></div>
    </div>

    <div class="identity">
      <div class="photo">${photoHtml}</div>
      <div class="identity-body">
        <div>
          <div class="name">${escapeHtml(d.personName)}</div>
          <div class="role">${escapeHtml(d.subRole)}</div>
        </div>
        <div class="grid">${fieldsHtml}</div>
      </div>
      <div class="qr">
        <div class="qr-frame">
          <img src="${escapeHtml(d.qrCodeUrl)}" alt="Gate Pass QR" onerror="this.style.display='none'" />
        </div>
        <div class="qr-cap">Scan to<br/>Verify</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Movement Details</div>
      <div class="move-grid">
        <div class="move">
          <div class="lbl">Destination / Escort</div>
          <div class="val">${escapeHtml(d.destination)}</div>
        </div>
        <div class="move">
          <div class="lbl">Out Time</div>
          <div class="val mono">${escapeHtml(d.exitTime)}</div>
        </div>
        <div class="move">
          <div class="lbl">Return Time</div>
          <div class="val mono">${escapeHtml(d.returnTime)}</div>
        </div>
      </div>
      <div class="reason-lbl">Reason for Departure</div>
      <div class="reason-val">${escapeHtml(d.reason)}${
        d.notes ? ` <span class="notes">(${escapeHtml(d.notes)})</span>` : ''
      }</div>
    </div>

    <div class="sign">
      <div class="sig">
        <div class="sig-img-wrap"></div>
        <div class="sig-line"></div>
        <div class="sig-title">${escapeHtml(d.leftSigLabel)}</div>
      </div>
      <div class="sig">
        <div class="sig-img-wrap">
          ${
            d.principalSignatureUrl
              ? `<img src="${escapeHtml(d.principalSignatureUrl)}" onerror="this.style.display='none'" class="sig-img" alt="Sign" />`
              : ''
          }
          <div class="approver">${escapeHtml(d.approverName)}</div>
        </div>
        <div class="sig-line"></div>
        <div class="sig-title">Principal / Authorized Signatory</div>
      </div>
    </div>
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
 * Renders a clean, single-copy preview matching the A4 Portrait print layout.
 */
export const GatePassPrint: React.FC<{
  gatePass: GatePassPrintData;
  schoolSettings?: SchoolSettingsData;
  onPrint?: () => void;
  onClose?: () => void;
}> = ({ gatePass, schoolSettings }) => {
  if (!gatePass) return null;

  const d = resolveGatePassData(gatePass, schoolSettings);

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

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white border border-slate-300 rounded-xl overflow-hidden text-slate-900">
        {/* Header */}
        <div className="flex items-center gap-4 px-5 py-4 border-b-2 border-slate-900">
          <div className="w-14 h-14 rounded-lg border border-slate-200 p-1 flex items-center justify-center shrink-0 bg-white">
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
            <div className="text-[9px] font-extrabold uppercase tracking-[1.4px] text-slate-500">
              Campus Gate Pass
            </div>
            <h2 className="text-base font-black uppercase text-slate-900 truncate leading-tight">
              {d.schoolName}
            </h2>
            <p className="text-[9px] font-bold text-amber-700 truncate">{d.schoolSubtitle}</p>
            <p className="text-[8.5px] font-semibold text-slate-400 truncate">{d.campusAddress}</p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[7.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Slip No
            </div>
            <div className="text-sm font-black font-mono text-slate-900 mt-0.5">
              #{d.slipNo}
            </div>
          </div>
        </div>

        {/* Meta */}
        <div className="flex justify-between items-center px-5 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-semibold text-slate-500">
          <div>
            Date: <span className="text-slate-900 font-extrabold">{d.dateStr}</span>
          </div>
          <div>
            Issued: <span className="text-slate-900 font-extrabold">{d.timeStr}</span>
          </div>
          <div>
            Type: <span className="text-slate-900 font-extrabold">{d.personRole}</span>
          </div>
        </div>

        {/* Identity */}
        <div className="flex gap-4 px-5 py-4 border-b border-slate-200">
          <div className="w-[94px] h-[114px] rounded-lg border border-slate-300 overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center">
            {d.photoUrl ? (
              <img src={d.photoUrl} alt="Holder" className="w-full h-full object-cover" />
            ) : (
              <span className="w-full h-full flex items-center justify-center text-slate-400 text-2xl font-black">
                {d.initials}
              </span>
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-center gap-3">
            <div>
              <div className="text-lg font-black uppercase text-slate-900 leading-tight truncate">
                {d.personName}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500 mt-0.5">{d.subRole}</div>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-2">
              {fields.map((f) => (
                <div key={f.label} className="min-w-0">
                  <div className="text-[8px] font-extrabold uppercase tracking-wide text-slate-400">
                    {f.label}
                  </div>
                  <div
                    className={`text-[11.5px] font-bold text-slate-900 truncate ${
                      f.mono ? 'font-mono' : ''
                    }`}
                  >
                    {f.val}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-[90px] shrink-0 flex flex-col items-center justify-center gap-1.5">
            <div className="w-[86px] h-[86px] rounded-lg border border-slate-300 p-[5px] bg-white flex items-center justify-center">
              <QRCodeSVG value={d.slipNo} size={76} level="M" />
            </div>
            <div className="text-[7px] font-extrabold uppercase tracking-wide text-slate-500 text-center leading-tight">
              Scan to<br />Verify
            </div>
          </div>
        </div>

        {/* Movement Details */}
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="text-[8.5px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
            Movement Details
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="min-w-0">
              <div className="text-[8px] font-extrabold uppercase tracking-wide text-slate-400">
                Destination / Escort
              </div>
              <div className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">
                {d.destination}
              </div>
            </div>
            <div>
              <div className="text-[8px] font-extrabold uppercase tracking-wide text-slate-400">
                Out Time
              </div>
              <div className="text-xs font-extrabold font-mono text-slate-900 mt-0.5">
                {d.exitTime}
              </div>
            </div>
            <div>
              <div className="text-[8px] font-extrabold uppercase tracking-wide text-slate-400">
                Return Time
              </div>
              <div className="text-xs font-extrabold font-mono text-slate-900 mt-0.5">
                {d.returnTime}
              </div>
            </div>
          </div>
          <div className="text-[8px] font-extrabold uppercase tracking-wide text-slate-400 mt-3.5">
            Reason for Departure
          </div>
          <div className="text-xs font-bold text-slate-900 mt-0.5 leading-relaxed">
            {d.reason}
            {d.notes ? <span className="text-slate-500 font-semibold"> ({d.notes})</span> : null}
          </div>
        </div>

        {/* Signatures */}
        <div className="flex justify-between gap-12 px-8 pt-8 pb-5">
          <div className="flex-1 text-center">
            <div className="h-8" />
            <div className="border-t border-slate-500 mt-1" />
            <div className="text-[8.5px] font-bold uppercase tracking-wide text-slate-600 mt-1.5">
              {d.leftSigLabel}
            </div>
          </div>
          <div className="flex-1 text-center">
            <div className="h-8 flex items-end justify-center">
              {d.principalSignatureUrl ? (
                <img
                  src={d.principalSignatureUrl}
                  alt="Principal Sign"
                  className="max-h-7 max-w-[120px] object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : null}
              <div className="text-[9.5px] font-extrabold text-slate-900 leading-none">
                {d.approverName}
              </div>
            </div>
            <div className="border-t border-slate-500 mt-1.5" />
            <div className="text-[8.5px] font-bold uppercase tracking-wide text-slate-600 mt-1.5">
              Principal / Authorized Signatory
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

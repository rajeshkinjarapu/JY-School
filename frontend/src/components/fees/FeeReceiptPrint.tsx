import React from 'react';
import { format } from 'date-fns';
import { Scissors } from 'lucide-react';
import { getSchoolBranding, getEffectiveSchoolShortName, getEffectiveSchoolAddress } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

interface FeeReceiptPrintProps {
  payment: any;
  schoolName?: string;
}

function escapeHtml(raw: any): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveReceiptLogoUrl(logoPath?: string | null): string {
  const raw = getPhotoUrl(logoPath) || '/logo.png';
  if (typeof window === 'undefined') return raw;
  if (/^https?:\/\//i.test(raw) || raw.startsWith('data:')) return raw;
  return `${window.location.origin}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

function resolveReceiptMeta(payment: any, schoolName?: string) {
  const resolvedBranding = getSchoolBranding();
  const effectiveSchoolName =
    schoolName || getEffectiveSchoolShortName() || resolvedBranding.schoolName || 'School ERP';
  const schoolAddress = getEffectiveSchoolAddress(resolvedBranding.address) || '';
  const schoolPhone = resolvedBranding.phone || '';
  const logoSrc = resolveReceiptLogoUrl(resolvedBranding.logoUrl);

  const receiptPrefix = resolvedBranding.isPrimary
    ? 'JY'
    : (resolvedBranding.schoolCode || 'RCP').slice(0, 4).toUpperCase();

  const rawRNo = String(payment?.receiptNo || '').trim();
  let receiptNumber = rawRNo;
  if (!receiptNumber) {
    receiptNumber = `${receiptPrefix}26${Math.floor(10000000 + Math.random() * 90000000)}`;
  } else if (receiptNumber.includes('-')) {
    const clean = receiptNumber.replace(/[^a-zA-Z0-9]/g, '');
    receiptNumber = `${receiptPrefix}${clean.substring(0, 8).toUpperCase()}`;
  }

  let dateObj = payment?.paymentDate ? new Date(payment.paymentDate) : null;
  if (!dateObj || isNaN(dateObj.getTime()) || dateObj.getFullYear() <= 1970) {
    dateObj = payment?.createdAt ? new Date(payment.createdAt) : new Date();
  }
  const formattedDate = isNaN(dateObj.getTime()) ? format(new Date(), 'dd MMM yyyy') : format(dateObj, 'dd MMM yyyy');

  const amountPaid = Number(payment?.amountPaid || 0);
  const feeTotal = Number(payment?.feeStructure?.amount || 0);
  const totalFeePaid = Array.isArray(payment?.feeStructure?.feePayments)
    ? payment.feeStructure.feePayments.reduce((sum: number, p: any) => sum + (Number(p?.amountPaid) || 0), 0)
    : amountPaid;
  const pendingBalance = feeTotal > 0 ? Math.max(0, feeTotal - totalFeePaid) : 0;

  const st = payment?.student || {};
  const studentMobile =
    st.fatherPhone || st.motherPhone || st.guardianPhone || st.user?.phone || st.mobile || 'N/A';

  return {
    effectiveSchoolName,
    schoolAddress,
    schoolPhone,
    logoSrc,
    receiptNumber,
    formattedDate,
    amountPaid,
    pendingBalance,
    studentName: st.user?.name || st.name || 'N/A',
    rollNo: st.rollNo || 'N/A',
    classSection: st.class ? `${st.class.name || ''} - ${st.class.section || ''}`.replace(/^\s*-\s*|\s*-\s*$/g, '') : 'N/A',
    fatherName: st.fatherName || 'N/A',
    studentMobile,
    description: payment?.feeStructure?.name || 'Tuition Fee',
    method: payment?.method || 'CASH',
    remarks: payment?.remarks || '',
  };
}

export function printFeeReceipt(payment: any, schoolName?: string): void {
  if (!payment || typeof window === 'undefined' || typeof document === 'undefined') return;
  const meta = resolveReceiptMeta(payment, schoolName);

  const buildCopyHtml = (copyType: string) => `
    <div class="copy-wrap">
      <div class="receipt-card">
        <img class="watermark" src="${escapeHtml(meta.logoSrc)}" alt="" onerror="this.style.display='none'" />
        <div class="accent-bar"></div>

        <div class="banner">
          <div class="brand-row">
            <div class="logo-box">
              <img src="${escapeHtml(meta.logoSrc)}" alt="Logo" onerror="this.style.display='none'" />
            </div>
            <div class="brand-text">
              <h1>${escapeHtml(meta.effectiveSchoolName)}</h1>
              <div class="sub">Official Fee Payment Receipt</div>
            </div>
          </div>
          ${meta.schoolAddress ? `<div class="addr">${escapeHtml(meta.schoolAddress)}${meta.schoolPhone ? ` &nbsp;•&nbsp; Ph: ${escapeHtml(meta.schoolPhone)}` : ''}</div>` : ''}
        </div>

        <div class="meta-bar">
          <div class="meta-item">
            <span class="meta-lbl">Receipt No</span>
            <span class="meta-val">${escapeHtml(meta.receiptNumber)}</span>
          </div>
          <div class="meta-item">
            <span class="meta-lbl">Date</span>
            <span class="meta-val">${escapeHtml(meta.formattedDate)}</span>
          </div>
          <span class="copy-pill">${escapeHtml(copyType)}</span>
        </div>

        <div class="card-body">
          <div class="student-grid">
            <div class="field">
              <div class="lbl">Student Name</div>
              <div class="val">${escapeHtml(meta.studentName)}</div>
            </div>
            <div class="field">
              <div class="lbl">Roll / Admission No</div>
              <div class="val">${escapeHtml(meta.rollNo)}</div>
            </div>
            <div class="field">
              <div class="lbl">Class / Section</div>
              <div class="val">${escapeHtml(meta.classSection)}</div>
            </div>
            <div class="field">
              <div class="lbl">Father's Name</div>
              <div class="val">${escapeHtml(meta.fatherName)}</div>
            </div>
            <div class="field">
              <div class="lbl">Mobile Number</div>
              <div class="val">${escapeHtml(meta.studentMobile)}</div>
            </div>
            <div class="field">
              <div class="lbl">Payment Status</div>
              <div class="val status-ok">PAID &#10003;</div>
            </div>
          </div>

          <div class="table-box">
            <table>
              <thead>
                <tr>
                  <th>Fee Description</th>
                  <th style="text-align:center;">Payment Mode</th>
                  <th style="text-align:right;">Amount Paid</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="font-weight:700;">${escapeHtml(meta.description)}</td>
                  <td style="text-align:center;font-weight:800;text-transform:uppercase;">${escapeHtml(meta.method)}</td>
                  <td style="text-align:right;font-weight:800;font-size:14px;">&#8377;${meta.amountPaid.toLocaleString('en-IN')}</td>
                </tr>
                ${meta.remarks ? `
                <tr class="remarks-row">
                  <td colspan="3">Remarks: <strong>${escapeHtml(meta.remarks)}</strong></td>
                </tr>` : ''}
                <tr class="total-row">
                  <td colspan="2" style="text-align:right;text-transform:uppercase;letter-spacing:1px;">Total Paid</td>
                  <td style="text-align:right;font-size:16px;color:#312e81;">&#8377;${meta.amountPaid.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
            <div class="balance-bar">
              <span>Pending Balance for ${escapeHtml(meta.description)}:</span>
              <strong style="color:${meta.pendingBalance > 0 ? '#e11d48' : '#059669'};">&#8377;${meta.pendingBalance.toLocaleString('en-IN')}</strong>
            </div>
          </div>

          <div class="sigs">
            <div class="sig">
              <div class="sig-line"></div>
              <div class="sig-lbl">Authorized Signatory</div>
            </div>
            <div class="sig">
              <div class="sig-line"></div>
              <div class="sig-lbl">Cashier / Office Seal</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Fee Receipt - ${escapeHtml(meta.receiptNumber)}</title>
  <style>
    @page { size: A4 portrait; margin: 4mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { width: 202mm; background: #ffffff; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; }
    .sheet { width: 100%; display: flex; flex-direction: column; }
    .copy-wrap { position: relative; height: 139mm; display: flex; align-items: stretch; page-break-inside: avoid; }
    .receipt-card { position: relative; width: 100%; border: 1.5px solid #c7d2fe; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; background: #ffffff; }
    .accent-bar { height: 4px; background: linear-gradient(90deg, #4f46e5 0%, #7c3aed 45%, #db2777 100%); }
    .watermark { position: absolute; top: 56%; left: 50%; transform: translate(-50%, -50%); width: 150px; height: 150px; object-fit: contain; opacity: 0.05; filter: grayscale(100%); pointer-events: none; z-index: 0; }
    .banner { position: relative; z-index: 1; background: linear-gradient(135deg, #ffffff 0%, #f5f7ff 55%, #eef2ff 100%); padding: 7px 16px 6px; text-align: center; border-bottom: 1px solid #dbe2fe; }
    .brand-row { display: flex; align-items: center; justify-content: center; gap: 10px; }
    .logo-box { width: 44px; height: 44px; border-radius: 12px; background: #ffffff; border: 1.5px solid #c7d2fe; box-shadow: 0 2px 6px rgba(49, 46, 129, 0.12); padding: 4px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .logo-box img { width: 100%; height: 100%; object-fit: contain; }
    .brand-text { text-align: left; }
    .banner h1 { font-size: 20px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.1px; line-height: 1.1; color: #1e1b4b; }
    .banner .sub { font-size: 10px; font-weight: 800; letter-spacing: 2.6px; text-transform: uppercase; color: #4f46e5; margin-top: 2px; }
    .banner .addr { font-size: 10px; color: #475569; margin-top: 4px; letter-spacing: 0.2px; }
    .meta-bar { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 16px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
    .meta-item { display: flex; align-items: baseline; gap: 6px; }
    .meta-lbl { font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #64748b; }
    .meta-val { font-size: 12.5px; font-weight: 900; color: #1e293b; letter-spacing: 0.3px; }
    .copy-pill { display: inline-block; background: #eef2ff; border: 1px solid #c7d2fe; color: #3730a3; padding: 3px 10px; border-radius: 6px; font-size: 9.5px; font-weight: 900; letter-spacing: 1.2px; }
    .card-body { position: relative; z-index: 1; padding: 9px 14px 6px; display: flex; flex-direction: column; flex: 1; gap: 7px; }
    .student-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 7px 12px; }
    .lbl { font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.9px; color: #64748b; }
    .val { font-size: 12.5px; font-weight: 800; color: #0f172a; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .status-ok { color: #059669; }
    .table-box { border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; flex: 1; display: flex; flex-direction: column; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    thead th { background: #eef2ff; border-bottom: 1px solid #c7d2fe; padding: 6px 12px; text-align: left; font-size: 10.5px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.9px; color: #3730a3; }
    tbody td { padding: 8px 12px; border-bottom: 1px solid #f1f5f9; }
    .remarks-row td { background: #fffbeb; font-size: 11.5px; color: #475569; padding: 6px 12px; }
    .total-row td { background: #eef2ff; font-weight: 900; font-size: 12.5px; border-top: 1px solid #c7d2fe; border-bottom: none; padding: 8px 12px; }
    .balance-bar { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 6px 12px; display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; font-weight: 700; color: #475569; }
    .balance-bar strong { font-size: 14px; }
    .sigs { display: flex; justify-content: space-between; align-items: flex-end; padding: 8px 22px 0; margin-top: auto; }
    .sig { text-align: center; width: 155px; }
    .sig-line { border-bottom: 1.5px dashed #94a3b8; height: 13px; margin-bottom: 3px; }
    .sig-lbl { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; }
    .cut-band { display: flex; align-items: center; gap: 10px; height: 7mm; padding: 0 4px; }
    .cut-line { flex: 1; border-top: 1.5px dashed #94a3b8; }
    .cut-text { font-size: 9px; font-weight: 900; letter-spacing: 2.2px; text-transform: uppercase; color: #64748b; white-space: nowrap; }
  </style>
</head>
<body>
  <div class="sheet">
    ${buildCopyHtml('OFFICE COPY')}
    <div class="cut-band">
      <span class="cut-line"></span>
      <span class="cut-text">&#9986; Cut Here &#9986;</span>
      <span class="cut-line"></span>
    </div>
    ${buildCopyHtml('PARENT COPY')}
  </div>
</body>
</html>`;

  const oldFrame = document.getElementById('fee-receipt-print-iframe');
  if (oldFrame) oldFrame.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'fee-receipt-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(html);
  doc.close();

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    }
    setTimeout(() => {
      iframe.remove();
    }, 3000);
  };

  iframe.onload = () => setTimeout(triggerPrint, 120);
  setTimeout(triggerPrint, 450);
}

export const FeeReceiptPrint: React.FC<FeeReceiptPrintProps> = ({ payment, schoolName }) => {
  if (!payment) return null;

  const meta = resolveReceiptMeta(payment, schoolName);
  const effectiveSchoolName = meta.effectiveSchoolName;
  const receiptNumber = meta.receiptNumber;
  const pendingBalance = meta.pendingBalance;

  return (
    <>
      <style type="text/css" media="print">
        {`
          @page { size: A4 portrait; margin: 0; }
          body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white; }
          #fee-receipt-inline-root { display: flex !important; visibility: visible !important; }
          #fee-receipt-inline-root * { visibility: visible !important; }
        `}
      </style>
      <div
        id="fee-receipt-inline-root"
        className="hidden print:flex print:flex-col w-[210mm] h-[290mm] text-slate-900 bg-white m-0 p-0 overflow-hidden box-border"
        style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact', pageBreakInside: 'avoid' }}
      >
        {/* 2 Copies (Office Copy & Parent Copy) */}
        {[ 'OFFICE COPY', 'PARENT COPY' ].map((copyType, idx) => (
          <div key={copyType} className={`relative h-[144mm] w-[210mm] flex flex-col justify-center px-[10mm] box-border ${idx === 1 ? 'border-t-[2px] border-dashed border-indigo-400/60' : ''}`}>
            
            {idx === 1 && (
               <div className="absolute top-[-10px] left-1/2 -translate-x-1/2 flex items-center justify-center bg-white px-4 text-indigo-500 text-[10px] uppercase tracking-[0.2em] font-black z-20">
                 <Scissors className="w-4 h-4 mr-2" /> CUT HERE <Scissors className="w-4 h-4 ml-2 rotate-180" />
               </div>
            )}

            <div className="w-full h-[135mm] border border-indigo-100 rounded-2xl relative overflow-hidden box-border flex flex-col bg-white shadow-2xl shadow-indigo-900/5">
            
            {/* Background Watermark */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
              <img src={meta.logoSrc} alt="" className="w-64 h-64 object-contain grayscale" />
            </div>

            {/* Header Banner */}
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 p-4 flex justify-between items-center text-white relative z-10 border-b-4 border-indigo-900/10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white p-1 shadow-lg transform rotate-[-2deg]">
                  <img src={meta.logoSrc} alt="Logo" className="w-full h-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </div>
                <div>
                  <h1 className="text-xl font-black uppercase tracking-widest drop-shadow-md whitespace-nowrap">{effectiveSchoolName}</h1>
                  <p className="text-[9px] font-black uppercase tracking-[0.3em] text-indigo-100 mt-0.5">Fee Payment Receipt</p>
                </div>
              </div>
              <div className="text-right pl-2">
                <div className="inline-block bg-white/20 backdrop-blur-md px-3 py-1.5 font-black text-[10px] tracking-widest uppercase rounded-lg shadow-sm mb-1.5 border border-white/20">
                  {copyType}
                </div>
                <div className="text-[11px] font-bold mt-1 text-indigo-50">
                  Receipt No: <span className="font-black text-white text-[13px]">{receiptNumber}</span>
                </div>
                <div className="text-[10px] font-bold text-indigo-100 mt-0.5 uppercase tracking-widest">
                  Date: <span className="text-white font-black">{format(new Date(payment.paymentDate || payment.createdAt || new Date()), 'dd MMM yyyy')}</span>
                </div>
              </div>
            </div>

            <div className="p-5 flex flex-col flex-1 relative z-10">
              {/* Student Details Grid */}
              <div className="grid grid-cols-2 gap-y-3 gap-x-8 text-sm mb-5 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/50 backdrop-blur-sm">
                <div>
                  <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Student Name</div>
                  <div className="font-black text-slate-800 text-[13px] border-b border-indigo-100/50 pb-1">{payment.student?.user?.name || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Student ID No</div>
                  <div className="font-black text-slate-800 text-[13px] border-b border-indigo-100/50 pb-1">{payment.student?.rollNo || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Class / Section</div>
                  <div className="font-black text-slate-800 text-[13px] border-b border-indigo-100/50 pb-1">{payment.student?.class ? `${payment.student.class.name} - ${payment.student.class.section}` : 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Father's Name</div>
                  <div className="font-black text-slate-800 text-[13px] border-b border-indigo-100/50 pb-1">{payment.student?.fatherName || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Mobile Number</div>
                  <div className="font-black text-slate-800 text-[13px] border-b border-indigo-100/50 pb-1">{meta.studentMobile}</div>
                </div>
                <div>
                  <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Payment Status</div>
                  <div className="font-black text-emerald-600 text-[13px] border-b border-indigo-100/50 pb-1 flex items-center gap-1">SUCCESS ✓</div>
                </div>
              </div>

              {/* Payment Details Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden flex-1 bg-white flex flex-col shadow-sm">
                 <table className="w-full text-sm">
                   <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase tracking-widest text-left">
                     <tr>
                       <th className="py-2.5 px-4 border-r border-slate-200">Description</th>
                       <th className="py-2.5 px-4 border-r border-slate-200 text-center">Payment Mode</th>
                       <th className="py-2.5 px-4 text-right">Amount</th>
                     </tr>
                   </thead>
                   <tbody>
                     <tr className="border-b border-slate-100 font-bold">
                       <td className="py-4 px-4 border-r border-slate-100 text-slate-800">{payment.feeStructure?.name || 'Tuition Fee'}</td>
                       <td className="py-4 px-4 border-r border-slate-100 text-center text-slate-600 uppercase font-black text-xs">{payment.method}</td>
                       <td className="py-4 px-4 text-right text-slate-800 text-[15px]">₹{payment.amountPaid.toLocaleString('en-IN')}</td>
                     </tr>
                     {payment.remarks && (
                       <tr className="border-b border-slate-100 font-semibold text-slate-600 text-xs bg-amber-50/50">
                         <td colSpan={3} className="py-2 px-4">Remarks: <span className="font-bold text-slate-800">{payment.remarks}</span></td>
                       </tr>
                     )}
                     <tr className="font-black text-base bg-gradient-to-r from-indigo-50 to-purple-50 border-t border-slate-200">
                       <td colSpan={2} className="py-3.5 px-4 border-r border-slate-200 text-right uppercase tracking-widest text-[11px] text-indigo-900">Total Paid</td>
                       <td className="py-3.5 px-4 text-right text-[18px] text-indigo-700">₹{payment.amountPaid.toLocaleString('en-IN')}</td>
                     </tr>
                   </tbody>
                 </table>
                 
                 {/* Spacer to push signatures to bottom */}
                 <div className="flex-1"></div>

                 <div className="flex justify-between items-center text-sm font-black bg-slate-50 p-3 border-t border-slate-200">
                   <span className="text-[10px] uppercase tracking-widest text-slate-500">Pending Balance for {payment.feeStructure?.name || 'this fee'}:</span>
                   <span className={`text-[15px] ${pendingBalance > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>₹{pendingBalance > 0 ? pendingBalance.toLocaleString('en-IN') : 0}</span>
                 </div>
              </div>

              {/* Signatures */}
              <div className="flex justify-between items-end mt-6 mb-2 px-8">
                <div className="text-center">
                  <div className="w-48 border-b-2 border-dashed border-slate-300 mb-2"></div>
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Authorized Signatory</div>
                </div>
                <div className="text-center">
                  <div className="w-48 border-b-2 border-dashed border-slate-300 mb-2"></div>
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cashier / Office</div>
                </div>
              </div>
            </div>

          </div>
        </div>
      ))}
    </div>
    </>
  );
};
// ─────────────────────────────────────────────────────────────────────────────
// Fee Statement PDF Generator (jsPDF — A4 professional)
// Usage: generateFeeStatementPDF({ studentName, ... })
// ─────────────────────────────────────────────────────────────────────────────

export interface FeeStatementItem {
  name: string;
  term?: string;
  totalAmount: number;
  paidAmount: number;
  dueDate?: string;
}

export interface FeeStatementData {
  studentName: string;
  studentId: string;
  className: string;
  section: string;
  fatherName?: string;
  phone?: string;
  feeItems: FeeStatementItem[];
  schoolName?: string;
  schoolAddress?: string;
}

export const generateFeeStatementPDF = async (data: FeeStatementData): Promise<void> => {
  const { createRoot } = await import('react-dom/client');
  const html2canvas = (await import('html2canvas')).default;

  const {
    studentName,
    studentId,
    className,
    section,
    fatherName = '—',
    phone = '—',
    feeItems,
    schoolName = getSchoolBranding().shortName,
    schoolAddress = getSchoolBranding().address,
  } = data;
  const resolvedSchoolName = getEffectiveSchoolShortName(schoolName);
  const resolvedSchoolAddress = getEffectiveSchoolAddress(schoolAddress);
  const initials = resolvedSchoolName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'SC';

  const totalAmt = feeItems.reduce((s, i) => s + i.totalAmount, 0);
  const totalPaid = feeItems.reduce((s, i) => s + i.paidAmount, 0);
  const totalPending = Math.max(0, totalAmt - totalPaid);
  const pct = totalAmt > 0 ? Math.round((totalPaid / totalAmt) * 100) : 0;
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const FeeStatementTemplate = () => (
    <div className="w-[210mm] bg-white text-slate-900 font-sans p-[14mm] box-border relative">
      {/* HEADER BANNER */}
      <div className="bg-slate-900 rounded-xl p-6 flex justify-between items-center relative overflow-hidden shadow-lg border-l-4 border-white mb-8">
        <div className="flex items-center gap-5 relative z-10">
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-md">
            <span className="text-xl font-black text-slate-900">{initials}</span>
          </div>
          <div>
            <h1 className="text-2xl font-black text-white uppercase tracking-widest">{schoolName}</h1>
            <p className="text-xs text-slate-300 mt-1">{schoolAddress}</p>
          </div>
        </div>
        <div className="bg-white rounded-lg px-6 py-3 text-center shadow-md relative z-10">
          <h2 className="text-sm font-black text-slate-900 tracking-widest uppercase">Fee Statement</h2>
          <p className="text-[10px] text-slate-500 font-bold mt-1">Date: {today}</p>
        </div>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
      </div>

      {/* STUDENT DETAILS BOX */}
      <div className="bg-slate-50 border-2 border-slate-200 rounded-xl p-5 mb-8 grid grid-cols-2 gap-y-4 gap-x-8">
        <div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Student Name</div>
          <div className="text-sm font-black text-slate-900 border-b-2 border-slate-200 pb-1.5">{studentName.toUpperCase()}</div>
        </div>
        <div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Class & Section</div>
          <div className="text-sm font-black text-slate-900 border-b-2 border-slate-200 pb-1.5">{className} — {section}</div>
        </div>
        <div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Student ID / Roll No</div>
          <div className="text-sm font-black text-slate-900 border-b-2 border-slate-200 pb-1.5">{studentId}</div>
        </div>
        <div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Father's Name</div>
          <div className="text-sm font-black text-slate-900 border-b-2 border-slate-200 pb-1.5">{fatherName}</div>
        </div>
      </div>

      {/* FEE TABLE */}
      <div className="border-[3px] border-slate-900 rounded-xl overflow-hidden mb-8 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-900 text-white">
            <tr>
              <th className="py-3 px-4 text-left font-black text-[11px] uppercase tracking-widest w-12 text-center">#</th>
              <th className="py-3 px-4 text-left font-black text-[11px] uppercase tracking-widest">Fee Description</th>
              <th className="py-3 px-4 text-right font-black text-[11px] uppercase tracking-widest">Total</th>
              <th className="py-3 px-4 text-right font-black text-[11px] uppercase tracking-widest">Paid</th>
              <th className="py-3 px-4 text-right font-black text-[11px] uppercase tracking-widest">Pending</th>
              <th className="py-3 px-4 text-center font-black text-[11px] uppercase tracking-widest">Due Date</th>
              <th className="py-3 px-4 text-center font-black text-[11px] uppercase tracking-widest">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {feeItems.map((item, idx) => {
              const pending = Math.max(0, item.totalAmount - item.paidAmount);
              const status = pending === 0 ? 'PAID ✓' : pending < item.totalAmount ? 'PARTIAL' : 'UNPAID';
              const statusColor = pending === 0 ? 'text-emerald-600 bg-emerald-50 border-emerald-200' : pending < item.totalAmount ? 'text-amber-600 bg-amber-50 border-amber-200' : 'text-rose-600 bg-rose-50 border-rose-200';
              return (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="py-3.5 px-4 text-center font-bold text-slate-500">{idx + 1}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">{item.name} {item.term ? `(${item.term})` : ''}</td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-800">₹ {item.totalAmount.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-right font-black text-emerald-600">₹ {item.paidAmount.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-right font-black text-rose-600">₹ {pending.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-4 text-center text-xs font-semibold text-slate-500">
                    {item.dueDate ? new Date(item.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }) : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md border ${statusColor}`}>
                      {status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* SUMMARY BOXES */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-slate-50 border-[3px] border-slate-300 rounded-xl p-4 text-center shadow-sm">
          <div className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2">Total Amount</div>
          <div className="text-2xl font-black text-slate-900">₹ {totalAmt.toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-emerald-50 border-[3px] border-emerald-200 rounded-xl p-4 text-center shadow-sm">
          <div className="text-[11px] font-black text-emerald-600 uppercase tracking-widest mb-2">Amount Paid</div>
          <div className="text-2xl font-black text-emerald-700">₹ {totalPaid.toLocaleString('en-IN')}</div>
        </div>
        <div className={`border-[3px] rounded-xl p-4 text-center shadow-sm ${totalPending > 0 ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className={`text-[11px] font-black uppercase tracking-widest mb-2 ${totalPending > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>Amount Pending</div>
          <div className={`text-2xl font-black ${totalPending > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>₹ {totalPending.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div className="mb-8">
        <div className="text-[11px] font-black text-slate-800 uppercase tracking-widest mb-3">Payment Progress: {pct}% completed</div>
        <div className="h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner">
          <div className={`h-full rounded-full transition-all duration-1000 ${pct === 100 ? 'bg-emerald-500' : 'bg-slate-900'}`} style={{ width: `${pct}%` }}></div>
        </div>
      </div>

      {/* FOOTER NOTICE */}
      {totalPending > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 text-center mb-8 shadow-sm">
          <p className="text-sm font-black text-amber-700 tracking-wide">
            ⚠ Pending amount of ₹ {totalPending.toLocaleString('en-IN')} must be cleared at the earliest to avoid late fees.
          </p>
        </div>
      )}

      {/* SIGNATURES */}
      <div className="mt-16 flex justify-between items-end border-t-2 border-slate-300 pt-6">
        <div className="text-[10px] font-semibold text-slate-400">
          This is a system-generated document from {schoolName}.<br/>No signature is required.
        </div>
        <div className="text-right">
          <div className="w-64 border-b-2 border-dashed border-slate-400 mb-2"></div>
          <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Accounts Office Stamp / Signature</div>
        </div>
      </div>
    </div>
  );

  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '-9999px';
  document.body.appendChild(container);

  const root = createRoot(container);
  root.render(<FeeStatementTemplate />);

  // Wait for React to render and DOM to update
  await new Promise(resolve => setTimeout(resolve, 800));

  try {
    const canvas = await html2canvas(container, {
      scale: 2, // high quality
      useCORS: true,
      backgroundColor: '#ffffff'
    });
    
    const image = canvas.toDataURL('image/jpeg', 0.95);
    const link = document.createElement('a');
    const safeName = studentName.replace(/[^a-z0-9]/gi, '_').slice(0, 20);
    link.download = `Fee_Statement_${safeName}_${studentId}.jpg`;
    link.href = image;
    link.click();
  } catch (err) {
    console.error('Error generating image', err);
    alert('Failed to generate JPG. Please try again.');
  } finally {
    root.unmount();
    document.body.removeChild(container);
  }
};

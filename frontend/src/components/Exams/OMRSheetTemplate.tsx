import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { User } from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';

export interface OMRSectionConfig {
  subject: string;
  count: number;
}

export interface OMRSheetTemplateProps {
  mode: 'BLANK' | 'PERSONALIZED';
  exam: any;
  streamCategory?: string;
  sections: OMRSectionConfig[];
  markingScheme?: string;
  schoolSettings?: {
    schoolName?: string;
    schoolAddress?: string;
    logoUrl?: string;
  };
  student?: {
    id: string;
    name: string;
    rollNo?: string;
    className?: string;
    section?: string;
    photo?: string;
  };
}

type FlatRow =
  | { type: 'header'; title: string; range: string; count: number }
  | { type: 'q'; qNo: number };

export const OMRSheetTemplate: React.FC<OMRSheetTemplateProps> = ({
  mode,
  exam,
  streamCategory,
  sections,
  markingScheme = '+1 / 0',
  schoolSettings = {},
  student,
}) => {
  const totalQuestions = sections.reduce((sum, s) => sum + Math.max(0, Number(s.count) || 0), 0);

  // Build flat sequence of section headers + question rows, then distribute evenly across 4 (or 5) vertical columns
  // so 20 to 120+ questions always fit cleanly on 1 single A4 page with zero overflow!
  const flatItems: FlatRow[] = [];
  let runningNo = 1;
  sections.forEach((sec) => {
    const cnt = Math.max(0, Number(sec.count) || 0);
    if (cnt === 0) return;
    const start = runningNo;
    const end = runningNo + cnt - 1;
    flatItems.push({
      type: 'header',
      title: sec.subject,
      range: `Q.${start}–${end}`,
      count: cnt,
    });
    for (let i = 0; i < cnt; i++) {
      flatItems.push({ type: 'q', qNo: runningNo++ });
    }
  });

  const numCols = totalQuestions > 100 ? 5 : 4;
  const rowsPerCol = Math.ceil(flatItems.length / numCols);
  const columns: FlatRow[][] = Array.from({ length: numCols }, (_, cIdx) =>
    flatItems.slice(cIdx * rowsPerCol, (cIdx + 1) * rowsPerCol)
  );

  const isCompactRows = rowsPerCol > 24;
  const isSuperCompact = rowsPerCol > 28;

  const resolveLogo = (url?: string) => {
    if (!url || url === 'null' || url === 'undefined') return '/logo.png';
    if (url === '/logo.png' || url === 'logo.png') return '/logo.png';
    return getPhotoUrl(url) || '/logo.png';
  };

  const resolvePhoto = (url?: string) => {
    if (!url || url === 'null' || url === 'undefined') return '';
    return getPhotoUrl(url) || '';
  };

  const qrPayload = JSON.stringify({
    examId: exam?.id || '',
    studentId: student?.id || '',
    rollNo: student?.rollNo || '',
    totalBits: totalQuestions,
  });

  return (
    <div
      className="omr-sheet-page bg-white relative mx-auto box-border flex flex-col justify-between text-slate-900 select-none overflow-hidden"
      style={{
        width: '210mm',
        height: '297mm',
        minHeight: '297mm',
        maxHeight: '297mm',
        padding: '9mm 10mm',
        fontFamily: "'Segoe UI', Roboto, Arial, sans-serif",
      }}
    >
      {/* 4 Corner Black Alignment Fiducial Squares (Camera / OMR Scanner Registration) */}
      <div className="absolute top-[4.5mm] left-[4.5mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute top-[4.5mm] right-[4.5mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute bottom-[4.5mm] left-[4.5mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute bottom-[4.5mm] right-[4.5mm] w-[4.5mm] h-[4.5mm] bg-black" />

      {/* Outer OMR Border Frame */}
      <div className="w-full h-full border-[1.8px] border-[#1e1b4b] p-2.5 flex flex-col justify-between gap-2 box-border bg-white">
        {/* 1. OFFICIAL INSTITUTION & EXAM HEADER */}
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-[#1e1b4b] pb-2">
          <div className="w-12 h-12 shrink-0 border border-indigo-200 rounded-lg p-1 flex items-center justify-center bg-white overflow-hidden">
            <img
              src={resolveLogo(schoolSettings.logoUrl)}
              alt="Logo"
              className="max-w-full max-h-full object-contain"
              crossOrigin="anonymous"
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/logo.png')) e.currentTarget.src = '/logo.png';
              }}
            />
          </div>

          <div className="flex-1 text-center min-w-0">
            <h1 className="text-[16px] font-black uppercase tracking-wider text-[#0f172a] leading-tight truncate">
              {schoolSettings.schoolName || 'SRI VENKATESWARA JY SCHOOL'}
            </h1>
            <div className="inline-block bg-[#1e1b4b] text-white px-4 py-0.5 rounded-sm mt-0.5">
              <p className="text-[10.5px] font-black uppercase tracking-[0.14em] truncate">
                {exam?.name || 'OMR RESPONSE SHEET'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-[8.5px] font-extrabold text-slate-600 mt-1 uppercase tracking-wide">
              <span className="text-rose-700">{streamCategory || exam?.category || 'OBJECTIVE'} STREAM</span>
              <span>•</span>
              <span>{totalQuestions} QUESTIONS</span>
              <span>•</span>
              <span>MARKING: {markingScheme}</span>
            </div>
          </div>

          <div className="shrink-0 text-right flex flex-col items-end">
            <span className="px-2.5 py-1 bg-rose-700 text-white text-[9.5px] font-black uppercase tracking-widest rounded-sm">
              OMR SHEET
            </span>
            <span className="text-[8px] font-black text-slate-500 mt-1 uppercase tracking-wider">
              {mode === 'PERSONALIZED' ? 'QR VERIFIED' : 'MASTER BLANK'}
            </span>
          </div>
        </div>

        {/* 2. CANDIDATE DETAILS + INSTRUCTIONS STRIP */}
        {mode === 'BLANK' ? (
          <div className="grid grid-cols-12 gap-2.5 border border-[#1e1b4b] rounded-md p-2 bg-[#f8fafc]">
            {/* Left 6 Cols: Write-in Info + Booklet Set + Bubble Instructions */}
            <div className="col-span-6 flex flex-col justify-between gap-1.5">
              <div className="bg-white border border-slate-300 rounded px-2 py-1">
                <span className="text-[7.5px] font-black uppercase tracking-wider text-slate-500 block">
                  Candidate&apos;s Name (In Capital Letters)
                </span>
                <div className="h-4 border-b border-dotted border-slate-400" />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="bg-white border border-slate-300 rounded px-2 py-1">
                  <span className="text-[7.5px] font-black uppercase tracking-wider text-slate-500 block">Class &amp; Section</span>
                  <div className="h-3.5" />
                </div>
                <div className="bg-white border border-slate-300 rounded px-2 py-1 flex items-center justify-between">
                  <span className="text-[7.5px] font-black uppercase text-slate-600">Set:</span>
                  <div className="flex items-center gap-1">
                    {['A', 'B', 'C', 'D'].map((code) => (
                      <span
                        key={code}
                        className="w-3.5 h-3.5 rounded-full border-[1.3px] border-rose-700 text-rose-700 text-[7.5px] font-black flex items-center justify-center bg-white"
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visual Marking Guide (Correct vs Wrong) */}
              <div className="bg-white border border-slate-300 rounded px-2 py-1 flex items-center justify-between text-[7.5px] font-bold text-slate-700">
                <div className="flex items-center gap-1">
                  <span className="text-emerald-700 font-black">CORRECT:</span>
                  <span className="w-3 h-3 rounded-full bg-slate-900 inline-block" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-rose-700 font-black">WRONG:</span>
                  <span className="w-3 h-3 rounded-full border border-rose-700 inline-flex items-center justify-center text-[7px]">✓</span>
                  <span className="w-3 h-3 rounded-full border border-rose-700 inline-flex items-center justify-center text-[7px]">✗</span>
                  <span className="w-3 h-3 rounded-full border border-rose-700 inline-flex items-center justify-center overflow-hidden">
                    <span className="w-1.5 h-3 bg-slate-800 mr-auto" />
                  </span>
                </div>
              </div>
            </div>

            {/* Right 6 Cols: 6-Digit Roll No OMR Matrix */}
            <div className="col-span-6 bg-white border border-slate-300 rounded p-1.5">
              <div className="text-[8px] font-black uppercase tracking-wider text-[#1e1b4b] text-center mb-1 border-b border-slate-200 pb-0.5">
                Roll Number / Student ID
              </div>
              <div className="grid grid-cols-6 gap-1">
                {Array.from({ length: 6 }).map((_, colIdx) => (
                  <div key={colIdx} className="flex flex-col items-center gap-[1.5px]">
                    <div className="w-5 h-3.5 border border-[#1e1b4b] bg-slate-50 mb-0.5" />
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                      <span
                        key={digit}
                        className="w-[13px] h-[13px] rounded-full border border-rose-700/80 text-rose-800 text-[7px] font-extrabold flex items-center justify-center bg-white leading-none"
                      >
                        {digit}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-[#1e1b4b] rounded-md p-2 bg-[#f8fafc] flex items-center justify-between gap-3">
            <div className="w-14 h-[68px] shrink-0 border-[1.5px] border-[#1e1b4b] rounded bg-white flex items-center justify-center overflow-hidden p-0.5">
              {resolvePhoto(student?.photo) ? (
                <img
                  src={resolvePhoto(student?.photo)}
                  alt={student?.name || 'Student'}
                  className="w-full h-full object-cover rounded-xs"
                  crossOrigin="anonymous"
                />
              ) : (
                <div className="flex flex-col items-center text-slate-400 text-[7.5px] font-bold">
                  <User className="w-4 h-4 mb-0.5" />
                  <span>PHOTO</span>
                </div>
              )}
            </div>

            <div className="flex-1 grid grid-cols-3 gap-x-3 gap-y-1 bg-white border border-slate-200 rounded p-2">
              <div className="col-span-2">
                <span className="text-[7.5px] font-black uppercase text-slate-400 block">Candidate Name</span>
                <span className="font-black text-slate-950 uppercase text-[11px] truncate block">{student?.name || 'STUDENT NAME'}</span>
              </div>
              <div>
                <span className="text-[7.5px] font-black uppercase text-slate-400 block">Roll No / ID</span>
                <span className="font-black text-[#1e1b4b] uppercase text-[11px]">{student?.rollNo || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[7.5px] font-black uppercase text-slate-400 block">Class &amp; Sec</span>
                <span className="font-extrabold text-slate-800 uppercase text-[10px]">
                  {student?.className || '-'} {student?.section ? `- ${student.section}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[8px] font-black uppercase text-slate-600">Set:</span>
                {['A', 'B', 'C', 'D'].map((code) => (
                  <span
                    key={code}
                    className="w-3.5 h-3.5 rounded-full border border-rose-700 text-rose-700 text-[7.5px] font-black flex items-center justify-center bg-white"
                  >
                    {code}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-end gap-1 text-[7.5px] font-bold text-slate-600">
                <span className="text-emerald-700 font-black">MARK:</span>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" />
                <span>Darken Full</span>
              </div>
            </div>

            <div className="shrink-0 bg-white border border-[#1e1b4b] rounded p-1 flex flex-col items-center">
              <QRCodeSVG value={qrPayload} size={52} level="M" />
              <span className="text-[6.5px] font-black text-[#1e1b4b] mt-0.5 uppercase tracking-wider">QR ID</span>
            </div>
          </div>
        )}

        {/* 3. MULTI-COLUMN QUESTION RESPONSE GRID (FITS 20–120+ BITS ON 1 A4 PAGE) */}
        <div
          className="flex-1 grid gap-2 overflow-hidden min-h-0"
          style={{ gridTemplateColumns: `repeat(${numCols}, minmax(0, 1fr))` }}
        >
          {columns.map((colRows, cIdx) => (
            <div
              key={cIdx}
              className="border border-[#1e1b4b] rounded-md overflow-hidden flex flex-col bg-white"
            >
              {/* Column Top Header */}
              <div className="bg-[#1e1b4b] text-white px-2 py-1 flex items-center justify-between text-[8px] font-black uppercase tracking-wider shrink-0">
                <span>Q.No</span>
                <div className="flex items-center gap-[9px] pr-0.5">
                  <span>A</span>
                  <span>B</span>
                  <span>C</span>
                  <span>D</span>
                </div>
              </div>

              {/* Column Rows */}
              <div className="flex-1 flex flex-col justify-start divide-y divide-slate-100 px-1.5 py-1">
                {colRows.map((row, rIdx) =>
                  row.type === 'header' ? (
                    <div
                      key={`h_${rIdx}`}
                      className="bg-rose-50 border border-rose-200 text-rose-900 px-1.5 py-0.5 rounded-xs my-0.5 flex items-center justify-between gap-1"
                    >
                      <span className="text-[7.5px] font-black uppercase truncate">{row.title}</span>
                      <span className="text-[7px] font-extrabold text-rose-700 shrink-0">{row.range}</span>
                    </div>
                  ) : (
                    <div
                      key={`q_${row.qNo}`}
                      className={`flex items-center justify-between ${
                        isSuperCompact ? 'py-[1.5px]' : isCompactRows ? 'py-[2.5px]' : 'py-[3.5px]'
                      } ${row.qNo % 5 === 0 ? 'bg-slate-50/90' : ''}`}
                    >
                      <span className="text-[8.5px] font-black text-slate-800 w-5 text-right tabular-nums shrink-0">
                        {row.qNo}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {['A', 'B', 'C', 'D'].map((opt) => (
                          <span
                            key={opt}
                            className={`${
                              isSuperCompact ? 'w-[13px] h-[13px] text-[6.5px]' : 'w-[14.5px] h-[14.5px] text-[7px]'
                            } rounded-full border-[1.2px] border-rose-700/85 text-rose-700 font-bold flex items-center justify-center bg-white leading-none`}
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 4. FOOTER & SIGNATURES */}
        <div className="border-t-[1.5px] border-[#1e1b4b] pt-1.5 flex items-end justify-between gap-4 text-[8.5px] shrink-0">
          <div className="w-44 text-center">
            <div className="h-5 border-b border-dashed border-slate-500 mb-0.5" />
            <span className="font-black uppercase text-slate-800 tracking-wider">Candidate&apos;s Signature</span>
          </div>

          <div className="text-center text-[7.5px] font-bold text-slate-500 uppercase tracking-wider pb-0.5">
            Darken Circles Completely • Use Black / Blue Ball Point Pen Only
          </div>

          <div className="w-44 text-center">
            <div className="h-5 border-b border-dashed border-slate-500 mb-0.5" />
            <span className="font-black uppercase text-slate-800 tracking-wider">Invigilator&apos;s Signature</span>
          </div>
        </div>
      </div>
    </div>
  );
};

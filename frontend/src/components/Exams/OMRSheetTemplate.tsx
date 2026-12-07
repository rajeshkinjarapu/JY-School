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

export const OMRSheetTemplate: React.FC<OMRSheetTemplateProps> = ({
  mode,
  exam,
  streamCategory,
  sections,
  markingScheme = '+1 / 0',
  schoolSettings = {},
  student,
}) => {
  let runningNo = 1;
  const activeSections = sections
    .filter((s) => Number(s.count) > 0)
    .map((s) => {
      const cnt = Math.max(1, Number(s.count) || 0);
      const start = runningNo;
      const items = Array.from({ length: cnt }, () => runningNo++);
      return {
        subject: s.subject,
        start,
        end: runningNo - 1,
        items,
      };
    });

  const totalQuestions = runningNo - 1;
  // Grid layout: 1-3 subjects -> side-by-side columns; 4 subjects -> 2x2 or 4 cols; 5-6 subjects -> 3x2 grid
  const gridColsClass =
    activeSections.length <= 1
      ? 'grid-cols-1'
      : activeSections.length === 2
        ? 'grid-cols-2'
        : activeSections.length === 4
          ? 'grid-cols-2'
          : 'grid-cols-3';

  const useTwoRowGrid = activeSections.length >= 4;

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
        padding: '8.5mm 9.5mm',
        fontFamily: "'Segoe UI', Roboto, Arial, sans-serif",
      }}
    >
      {/* 4 Corner Black Alignment Fiducial Squares */}
      <div className="absolute top-[4mm] left-[4mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute top-[4mm] right-[4mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute bottom-[4mm] left-[4mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute bottom-[4mm] right-[4mm] w-[4.5mm] h-[4.5mm] bg-black" />

      {/* Outer OMR Frame */}
      <div className="w-full h-full border-[2px] border-[#1e1b4b] p-2.5 flex flex-col justify-between gap-2 box-border bg-white">
        {/* 1. INSTITUTION & EXAM HEADER */}
        <div className="flex items-center justify-between gap-3 border-b-[1.8px] border-[#1e1b4b] pb-2 shrink-0">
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

        {/* 2. CANDIDATE DETAILS + ROLL NO MATRIX / QR */}
        {mode === 'BLANK' ? (
          <div className="grid grid-cols-12 gap-2.5 border border-[#1e1b4b] rounded-md p-2 bg-[#f8fafc] shrink-0">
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
          <div className="border border-[#1e1b4b] rounded-md p-2 bg-[#f8fafc] flex items-center justify-between gap-3 shrink-0">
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

        {/* 3. SUBJECT-GROUPED OMR BOXES (Each Subject in its Own Clean Box, Filling Full A4 Height!) */}
        <div
          className={`flex-1 grid ${gridColsClass} ${useTwoRowGrid ? 'grid-rows-2' : ''} gap-2.5 min-h-0 overflow-hidden`}
        >
          {activeSections.map((sec, sIdx) => {
            const splitTwoSubCols = sec.items.length > 26;
            const half = Math.ceil(sec.items.length / 2);
            const subCols = splitTwoSubCols ? [sec.items.slice(0, half), sec.items.slice(half)] : [sec.items];

            return (
              <div
                key={sIdx}
                className="border-[1.4px] border-[#1e1b4b] rounded-md overflow-hidden flex flex-col bg-white min-h-0"
              >
                {/* Subject Box Header */}
                <div className="bg-[#1e1b4b] text-white px-2.5 py-1 flex items-center justify-between gap-1 shrink-0">
                  <span className="text-[9px] font-black uppercase tracking-wider truncate">{sec.subject}</span>
                  <span className="text-[8px] font-bold text-amber-300 shrink-0">
                    Q.{sec.start}–{sec.end}
                  </span>
                </div>

                {/* Bubble Columns inside Subject Box */}
                <div className={`flex-1 grid ${splitTwoSubCols ? 'grid-cols-2 divide-x divide-slate-200' : 'grid-cols-1'} min-h-0`}>
                  {subCols.map((colItems, cIdx) => (
                    <div key={cIdx} className="flex flex-col justify-between px-2 py-1.5 min-h-0">
                      {colItems.map((qNo) => (
                        <div
                          key={qNo}
                          className={`flex items-center justify-between px-1 rounded-xs ${
                            qNo % 5 === 0 ? 'bg-rose-50/70' : ''
                          }`}
                        >
                          <span className="text-[9px] font-black text-slate-800 w-6 text-right tabular-nums shrink-0">
                            {qNo}.
                          </span>
                          <div className={`flex items-center ${splitTwoSubCols ? 'gap-1' : 'gap-2'}`}>
                            {['A', 'B', 'C', 'D'].map((opt) => (
                              <span
                                key={opt}
                                className={`${
                                  splitTwoSubCols || useTwoRowGrid
                                    ? 'w-[13.5px] h-[13.5px] text-[7px]'
                                    : 'w-[16px] h-[16px] text-[8px]'
                                } rounded-full border-[1.3px] border-rose-700 text-rose-700 font-bold flex items-center justify-center bg-white leading-none`}
                              >
                                {opt}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* 4. FOOTER & SIGNATURES */}
        <div className="border-t-[1.8px] border-[#1e1b4b] pt-1.5 flex items-end justify-between gap-4 text-[8.5px] shrink-0">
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

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, User } from 'lucide-react';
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
  const totalQuestions = sections.reduce((sum, s) => sum + Math.max(0, Number(s.count) || 0), 0);

  // Flatten all questions with running global question numbers & section headers
  let runningNo = 1;
  const sectionBlocks = sections.map((sec) => {
    const startNo = runningNo;
    const items = Array.from({ length: Math.max(0, Number(sec.count) || 0) }, () => runningNo++);
    return {
      subject: sec.subject,
      startNo,
      endNo: runningNo - 1,
      items,
    };
  });

  // Auto-select grid columns based on total questions so everything fits cleanly on 1 A4 page
  const isVeryDense = totalQuestions > 80;
  const isDense = totalQuestions > 50;
  const colsPerSection = totalQuestions <= 30 ? 3 : 4;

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
      className="omr-sheet-page bg-white relative mx-auto box-border flex flex-col justify-between text-slate-900 select-none"
      style={{
        width: '210mm',
        minHeight: '297mm',
        height: '297mm',
        maxHeight: '297mm',
        padding: '10mm 11mm',
        fontFamily: "'Segoe UI', Roboto, Arial, sans-serif",
      }}
    >
      {/* 4 Corner Black Alignment Fiducial Squares (Required for Camera/Scanner OMR Alignment) */}
      <div className="absolute top-[5mm] left-[5mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute top-[5mm] right-[5mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute bottom-[5mm] left-[5mm] w-[4.5mm] h-[4.5mm] bg-black" />
      <div className="absolute bottom-[5mm] right-[5mm] w-[4.5mm] h-[4.5mm] bg-black" />

      {/* Outer Clean Scan Frame */}
      <div className="w-full h-full border-[1.5px] border-slate-900 p-3 flex flex-col justify-between gap-2 box-border">
        {/* 1. Header */}
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-slate-900 pb-2">
          <div className="w-12 h-12 shrink-0 border border-slate-300 rounded-lg p-1 flex items-center justify-center bg-white overflow-hidden">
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
            <h1 className="text-base font-black uppercase tracking-wider text-slate-950 leading-tight truncate">
              {schoolSettings.schoolName || 'SRI VENKATESWARA JY SCHOOL'}
            </h1>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 mt-0.5 truncate">
              {exam?.name || 'OMR ANSWER SHEET'}
            </p>
            <div className="flex items-center justify-center gap-3 text-[9px] font-bold text-slate-600 mt-0.5 uppercase">
              <span>Stream: {streamCategory || exam?.category || 'OBJECTIVE'}</span>
              <span>•</span>
              <span>Total Questions: {totalQuestions}</span>
              <span>•</span>
              <span>Marking: {markingScheme}</span>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="px-2.5 py-1 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded">
              OMR SHEET
            </div>
            <div className="text-[8.5px] font-bold text-slate-500 mt-1">
              {mode === 'PERSONALIZED' ? 'PRE-FILLED QR' : 'MASTER BLANK'}
            </div>
          </div>
        </div>

        {/* 2. Candidate Identity Area (Blank Roll No Grid OR Personalized Student + QR) */}
        {mode === 'BLANK' ? (
          <div className="grid grid-cols-12 gap-2.5 border border-slate-800 rounded-lg p-2 bg-slate-50/40">
            {/* Left: Write-in Info & Booklet Code */}
            <div className="col-span-6 flex flex-col justify-between gap-1.5 text-[10px]">
              <div className="border-b border-slate-400 pb-1">
                <span className="font-black uppercase text-slate-600 block text-[8.5px]">Candidate Name (In Capital Letters)</span>
                <div className="h-4" />
              </div>
              <div className="grid grid-cols-2 gap-2 border-b border-slate-400 pb-1">
                <div>
                  <span className="font-black uppercase text-slate-600 block text-[8.5px]">Class &amp; Section</span>
                  <div className="h-3.5" />
                </div>
                <div>
                  <span className="font-black uppercase text-slate-600 block text-[8.5px]">Date of Exam</span>
                  <div className="h-3.5" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="font-black uppercase text-[9px] text-slate-700">Booklet Set:</span>
                <div className="flex items-center gap-2">
                  {['A', 'B', 'C', 'D'].map((code) => (
                    <div key={code} className="flex items-center gap-1">
                      <span className="w-4 h-4 rounded-full border-[1.2px] border-slate-900 text-[8.5px] font-black flex items-center justify-center bg-white">
                        {code}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-[8px] font-bold text-slate-600 bg-white border border-slate-300 rounded px-2 py-1 leading-tight">
                ● Use Black/Blue Ball Pen only. Darken circles completely. Do not fold or make stray marks.
              </div>
            </div>

            {/* Right: Roll Number OMR Bubble Grid (6 Digits x 0-9) */}
            <div className="col-span-6 border-l border-slate-300 pl-2.5">
              <div className="text-[8.5px] font-black uppercase tracking-wider text-slate-800 text-center mb-1">
                Roll Number / Student ID (Shade Appropriately)
              </div>
              <div className="grid grid-cols-6 gap-1">
                {Array.from({ length: 6 }).map((_, colIdx) => (
                  <div key={colIdx} className="flex flex-col items-center gap-[2px]">
                    <div className="w-5 h-4 border border-slate-800 bg-white mb-0.5" />
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                      <span
                        key={digit}
                        className="w-3.5 h-3.5 rounded-full border border-slate-700 text-[7.5px] font-bold flex items-center justify-center bg-white leading-none"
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
          <div className="flex items-center justify-between gap-3 border-[1.5px] border-slate-900 rounded-lg p-2 bg-slate-50/40">
            <div className="w-16 h-[74px] shrink-0 border border-slate-800 rounded bg-white flex items-center justify-center overflow-hidden p-0.5">
              {resolvePhoto(student?.photo) ? (
                <img
                  src={resolvePhoto(student?.photo)}
                  alt={student?.name || 'Student'}
                  className="w-full h-full object-cover rounded-xs"
                  crossOrigin="anonymous"
                />
              ) : (
                <div className="flex flex-col items-center text-slate-400 text-[8px] font-bold">
                  <User className="w-5 h-5 mb-0.5" />
                  <span>PHOTO</span>
                </div>
              )}
            </div>

            <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
              <div>
                <span className="text-[8px] font-black uppercase text-slate-500 block">Candidate Name</span>
                <span className="font-black text-slate-950 uppercase text-xs truncate block">{student?.name || 'STUDENT NAME'}</span>
              </div>
              <div>
                <span className="text-[8px] font-black uppercase text-slate-500 block">Roll No / Student ID</span>
                <span className="font-black text-slate-950 uppercase text-xs">{student?.rollNo || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[8px] font-black uppercase text-slate-500 block">Class &amp; Section</span>
                <span className="font-extrabold text-slate-800 uppercase">{student?.className || '-'} {student?.section ? `- ${student.section}` : ''}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[8.5px] font-black uppercase text-slate-700">Set:</span>
                {['A', 'B', 'C', 'D'].map((code) => (
                  <span key={code} className="w-3.5 h-3.5 rounded-full border border-slate-800 text-[7.5px] font-black flex items-center justify-center bg-white">
                    {code}
                  </span>
                ))}
              </div>
            </div>

            <div className="shrink-0 bg-white border border-slate-300 rounded p-1 flex flex-col items-center">
              <QRCodeSVG value={qrPayload} size={58} level="M" />
              <span className="text-[7px] font-black text-slate-600 mt-0.5 uppercase tracking-wider">Scan ID</span>
            </div>
          </div>
        )}

        {/* 3. Subject-Wise Question Bubbles Grid */}
        <div className="flex-1 flex flex-col gap-1.5 overflow-hidden py-0.5">
          {sectionBlocks.map((sec, sIdx) => (
            <div key={sIdx} className="border border-slate-800 rounded-md overflow-hidden">
              <div className="bg-slate-900 text-white px-2.5 py-0.5 flex items-center justify-between text-[9px] font-black uppercase tracking-wider">
                <span>{sec.subject}</span>
                <span>
                  Q.{sec.startNo} – Q.{sec.endNo} ({sec.items.length} Bits)
                </span>
              </div>

              <div
                className={`grid gap-x-2 ${isVeryDense ? 'gap-y-[2px] p-1.5' : isDense ? 'gap-y-1 p-2' : 'gap-y-1.5 p-2.5'}`}
                style={{ gridTemplateColumns: `repeat(${colsPerSection}, minmax(0, 1fr))` }}
              >
                {sec.items.map((qNo) => (
                  <div key={qNo} className="flex items-center justify-between gap-1 border-b border-slate-100 pb-[1px]">
                    <span className={`${isVeryDense ? 'text-[8.5px] w-5' : 'text-[9.5px] w-6'} font-black text-slate-800 text-right tabular-nums shrink-0`}>
                      {qNo}.
                    </span>
                    <div className="flex items-center gap-1">
                      {['A', 'B', 'C', 'D'].map((opt) => (
                        <span
                          key={opt}
                          className={`${
                            isVeryDense ? 'w-3.5 h-3.5 text-[7.5px]' : 'w-4 h-4 text-[8px]'
                          } rounded-full border-[1.2px] border-slate-800 font-bold flex items-center justify-center bg-white text-slate-800 leading-none`}
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 4. Bottom Signatures & Instructions */}
        <div className="border-t-[1.5px] border-slate-900 pt-2 flex items-end justify-between gap-4 text-[9px]">
          <div className="w-44 border-t border-dashed border-slate-500 pt-1 text-center font-black uppercase text-slate-700 mt-4">
            Candidate&apos;s Signature
          </div>
          <div className="text-center text-[8px] font-bold text-slate-500 uppercase tracking-wider">
            <Award className="w-3.5 h-3.5 inline-block mr-1 text-slate-700" />
            Official OMR Sheet • {schoolSettings.schoolName || 'JY School'}
          </div>
          <div className="w-44 border-t border-dashed border-slate-500 pt-1 text-center font-black uppercase text-slate-700 mt-4">
            Invigilator&apos;s Signature
          </div>
        </div>
      </div>
    </div>
  );
};

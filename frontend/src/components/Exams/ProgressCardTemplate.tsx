import React from 'react';
import { Award, User, Hash, GraduationCap, Phone, Calendar, MapPin, Medal, BarChart3, PenTool, ClipboardList } from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';
import { DEFAULT_PROGRESS_CARD_CONFIG, getStreamProgressCardDefaults, type ProgressCardConfig } from './ProgressCardSettingsModal';

type StreamCategory = 'JEE' | 'BOARD_OBJECTIVE' | 'NAVODAYA' | 'FA' | 'SA';

interface ProgressCardTemplateProps {
  data?: any;
  exam?: any;
  settings?: any;
  streamCategory?: StreamCategory;
}

const getCceGradeInfo = (pct: number) => {
  if (pct >= 91) return { grade: 'A1', gp: 10, label: 'Outstanding' };
  if (pct >= 81) return { grade: 'A2', gp: 9, label: 'Excellent' };
  if (pct >= 71) return { grade: 'B1', gp: 8, label: 'Very Good' };
  if (pct >= 61) return { grade: 'B2', gp: 7, label: 'Good' };
  if (pct >= 51) return { grade: 'C1', gp: 6, label: 'Above Avg' };
  if (pct >= 41) return { grade: 'C2', gp: 5, label: 'Average' };
  if (pct >= 35) return { grade: 'D', gp: 4, label: 'Pass' };
  return { grade: 'E', gp: 0, label: 'Needs Focus' };
};

const STREAM_CARD_THEMES: Record<StreamCategory, {
  badgeTitle: string;
  outerBorder: string;
  innerBorder: string;
  headerBg: string;
  accentColor: string;
  subBarBg: string;
}> = {
  JEE: {
    badgeTitle: 'JEE COMPETITIVE SCORECARD',
    outerBorder: '#7c2d12',
    innerBorder: '#f59e0b',
    headerBg: '#7c2d12',
    accentColor: '#fbbf24',
    subBarBg: '#fffbeb',
  },
  BOARD_OBJECTIVE: {
    badgeTitle: 'BOARD OBJECTIVE RESULT CARD',
    outerBorder: '#1e3a8a',
    innerBorder: '#3b82f6',
    headerBg: '#1e3a8a',
    accentColor: '#93c5fd',
    subBarBg: '#eff6ff',
  },
  NAVODAYA: {
    badgeTitle: 'NAVODAYA MODEL SCORECARD',
    outerBorder: '#134e4a',
    innerBorder: '#14b8a6',
    headerBg: '#134e4a',
    accentColor: '#5eead4',
    subBarBg: '#f0fdfa',
  },
  FA: {
    badgeTitle: 'CCE FORMATIVE REPORT CARD',
    outerBorder: '#064e3b',
    innerBorder: '#10b981',
    headerBg: '#064e3b',
    accentColor: '#6ee7b7',
    subBarBg: '#ecfdf5',
  },
  SA: {
    badgeTitle: 'SUMMATIVE TERM PROGRESS CARD',
    outerBorder: '#3b0764',
    innerBorder: '#8b5cf6',
    headerBg: '#3b0764',
    accentColor: '#ddd6fe',
    subBarBg: '#f5f3ff',
  },
};

export const ProgressCardTemplate: React.FC<ProgressCardTemplateProps> = ({
  data = {},
  exam = {},
  settings = {},
  streamCategory
}) => {
  const examTitle = settings?.examNameOverride || exam?.name || 'EXAMINATION RESULT CARD';
  const baseStream: StreamCategory = (() => {
    const raw = String(streamCategory || exam?.category || '').toUpperCase();
    if (raw === 'JEE' || raw === 'BOARD_OBJECTIVE' || raw === 'NAVODAYA' || raw === 'FA' || raw === 'SA') {
      return raw as StreamCategory;
    }
    const upper = String(examTitle || exam?.name || '').toUpperCase();
    if (upper.includes('JEE')) return 'JEE';
    if (upper.includes('NAVODAYA')) return 'NAVODAYA';
    if (upper.includes('BOARD') || upper.includes('OBJECTIVE')) return 'BOARD_OBJECTIVE';
    if (/\bSA[-\s]?\d|\bSUMMATIVE/.test(upper)) return 'SA';
    return 'FA';
  })();

  const buildSampleMarks = () => {
    if (data.marks && data.marks.length > 0) return data.marks;
    if (data.studentId || data.rollNo) return [];

    // Try reading real subjects configured on the exam for accurate preview
    try {
      const parsed = typeof exam?.subjects === 'string' ? JSON.parse(exam.subjects) : exam?.subjects;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed?.classConfigs?.[0]?.subjects || parsed?.globalSubjects || [];
      if (Array.isArray(list) && list.length > 0) {
        return list.slice(0, 8).map((s: any, idx: number) => {
          const maxM = Number(s.maxMarks ?? s.max) || Number(exam?.maxMarks) || (baseStream === 'FA' ? 25 : 100);
          const ratio = Math.max(0.76, 0.96 - idx * 0.03);
          return {
            subject: s.name || s.subject || `Subject ${idx + 1}`,
            maxMarks: maxM,
            obtained: Math.round(maxM * ratio),
          };
        });
      }
    } catch {}

    if (baseStream === 'JEE') {
      return [
        { subject: "Mathematics", maxMarks: 100, obtained: 98 },
        { subject: "Physics", maxMarks: 100, obtained: 95 },
        { subject: "Chemistry", maxMarks: 100, obtained: 92 },
      ];
    }
    if (baseStream === 'NAVODAYA') {
      return [
        { subject: "Mental Ability", maxMarks: 50, obtained: 47 },
        { subject: "Arithmetic", maxMarks: 25, obtained: 23 },
        { subject: "Language", maxMarks: 25, obtained: 24 },
      ];
    }
    const defaultMax = baseStream === 'FA' ? 25 : 100;
    const defaultObt = baseStream === 'FA' ? [24, 23, 22, 24, 23, 22] : [94, 91, 89, 97, 93, 90];
    return ["Telugu", "Hindi", "English", "Mathematics", "Science", "Social Studies"].map((sub, i) => ({
      subject: sub,
      maxMarks: defaultMax,
      obtained: defaultObt[i],
    }));
  };

  const sampleMarks = buildSampleMarks();
  const computedTotal = data.total ?? sampleMarks.reduce((acc: number, m: any) => acc + (Number(m.obtained) || 0), 0);
  const safeData = {
    studentName: data.studentName || "VENKATA SAI KUMAR",
    rollNo: data.rollNo || "SVJY-2026-045",
    className: data.className || "Class X",
    section: data.section || (baseStream === 'JEE' ? "Olympiad Batch" : "Section A"),
    mobile: data.mobile || "9076882376",
    rank: data.rank || "1",
    photo: data.photo || "",
    total: computedTotal,
    academicYear: data.academicYear || "2026-2027",
    location: data.location || "Narasannapeta",
    marks: sampleMarks
  };

  const isDense = safeData.marks.length >= 5;
  const TOTAL_MAX_MARKS = safeData.marks.reduce((sum: number, m: any) => sum + (Number(m.maxMarks ?? m.max) || 100), 0);
  const totalPct = TOTAL_MAX_MARKS > 0 ? ((safeData.total / TOTAL_MAX_MARKS) * 100).toFixed(1) : '0.0';
  const barWidth = Math.min(Number(totalPct), 100);
  const PASS_THRESHOLD = 35;

  const cfg: ProgressCardConfig = {
    ...DEFAULT_PROGRESS_CARD_CONFIG,
    ...getStreamProgressCardDefaults(baseStream),
    ...(settings?.progressCardConfig || {}),
  };

  const resolvedStream: StreamCategory = cfg.themeOverride || baseStream;
  const theme = STREAM_CARD_THEMES[resolvedStream];
  const cardBadgeTitle = cfg.cardTitle?.trim() || theme.badgeTitle;
  const effectivePassThreshold = Number(cfg.passThreshold) || 35;
  const isNavodaya = resolvedStream === 'NAVODAYA';
  const isCceFormat = cfg.scoreMode === 'MARKS_GRADE' || cfg.scoreMode === 'MARKS_PCT_GRADE' || (cfg.scoreMode === 'AUTO' && (resolvedStream === 'FA' || resolvedStream === 'SA'));
  const showPctWithGrade = cfg.scoreMode === 'MARKS_PCT_GRADE';
  const overallCce = getCceGradeInfo(Number(totalPct));
  const logoUrl = settings?.logoUrl;
  const teacherSignatureUrl = settings?.teacherSignatureUrl;
  const principalSignatureUrl = settings?.signatureUrl || settings?.principalSignatureUrl;

  const resolveUrl = (url?: string) => {
    if (!url || url === 'null' || url === 'undefined') return '';
    if (url === '/logo.png' || url === 'logo.png') return '/logo.png';
    return getPhotoUrl(url) || '';
  };

  return (
    <div
      className="progress-card-container progress-card-page bg-white p-6 w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] mx-auto flex flex-col justify-between box-border relative overflow-hidden"
      style={{
        fontFamily: "'Segoe UI', 'Roboto', system-ui, -apple-system, sans-serif",
        boxSizing: 'border-box',
        background: '#ffffff',
      }}
    >
      <style>{`
        .progress-card-container thead th { color: #ffffff !important; }
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; margin: 0 !important; padding: 0 !important; background: white !important; }
          .progress-card-wrapper { page-break-after: always; break-after: page; page-break-inside: avoid; display: block !important; width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; }
          .progress-card-page { width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; box-shadow: none !important; }
        }
      `}</style>

      {/* Watermark in Background */}
      <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.035] pointer-events-none">
        <img
          src={resolveUrl(logoUrl) || '/logo.png'}
          alt="Watermark"
          className="w-[360px] h-[360px] object-contain grayscale"
          crossOrigin="anonymous"
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.src.endsWith('/logo.png')) target.src = '/logo.png';
          }}
        />
      </div>

      {/* Stream-Locked Double Border Frame */}
      <div className="w-full h-full flex-1 border-[3px] p-[2.5px] relative flex flex-col z-10 bg-transparent box-border" style={{ borderColor: theme.outerBorder }}>
        <div className={`w-full h-full flex-1 border flex flex-col justify-between bg-white/95 relative box-border ${isDense ? 'p-4' : 'p-5'}`} style={{ borderColor: theme.innerBorder }}>

          {/* 1. Header Area */}
          <div>
            <div className={`flex items-center gap-4 ${isDense ? 'pb-2' : 'pb-3'} border-b-2 border-slate-900/80`}>
              {cfg.showLogo && (
                <div className={`${isDense ? 'w-16 h-16' : 'w-20 h-20'} shrink-0 bg-white border border-slate-200 p-1.5 shadow-xs rounded-xl flex items-center justify-center overflow-hidden`}>
                  {resolveUrl(logoUrl) ? (
                    <img src={resolveUrl(logoUrl)} alt="Logo" className="max-w-full max-h-full object-contain" crossOrigin="anonymous" />
                  ) : (
                    <Award className="w-10 h-10 text-[#0b1a33]" />
                  )}
                </div>
              )}
              <div className="flex-1 text-center min-w-0">
                <h1 className="text-[26px] font-black uppercase tracking-wide text-[#0b1a33] leading-tight whitespace-nowrap" style={{ fontFamily: '"Georgia", serif', fontWeight: 900 }}>
                  {settings?.schoolName || "SRI VENKATESWARA JY SCHOOL"}
                </h1>
                <p className="text-[13.5px] font-extrabold uppercase tracking-[0.16em] text-[#d97706] mt-1">
                  {settings?.schoolSubtitle || "(IIT-JEE / NEET Foundation – Olympiads)"}
                </p>
                <p className="text-[12.5px] font-bold text-slate-600 mt-1">
                  {settings?.schoolAddress || settings?.headerAddress || "Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta"}
                </p>
              </div>
              {cfg.showLogo && <div className="w-10 shrink-0 pointer-events-none" aria-hidden="true" />}
            </div>

            {/* Title Badges: Exam Name in Blue/Themed Ribbon Box + Bold Result Card Below */}
            <div className="flex flex-col items-center py-2.5 border-b border-slate-200">
              <div className="text-white px-8 py-1.5 rounded-sm shadow-sm transform -skew-x-12 mb-1.5" style={{ backgroundColor: theme.headerBg }}>
                <h2 className="text-sm font-black uppercase tracking-[0.14em] transform skew-x-12 flex items-center gap-2 text-white">
                  <span style={{ color: theme.accentColor }}>✦</span>
                  <span>{examTitle}</span>
                  <span style={{ color: theme.accentColor }}>✦</span>
                </h2>
              </div>
              <h3 className="text-sm font-black uppercase tracking-[0.24em] text-center" style={{ color: theme.headerBg }}>
                {cardBadgeTitle}
              </h3>
            </div>
          </div>

          {/* 2. Candidate Details Box */}
          <div className="rounded-xl border border-slate-300 overflow-hidden shadow-2xs bg-white my-3">
            <div className="px-4 py-2 flex items-center justify-between" style={{ backgroundColor: theme.headerBg }}>
              <h4 className="text-xs font-bold uppercase tracking-widest text-white flex items-center gap-2">
                <User className="w-3.5 h-3.5" style={{ color: theme.accentColor }} /> Candidate Details
              </h4>
              {cfg.showRank && safeData.rank ? (
                <span className="font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-xs" style={{ backgroundColor: theme.accentColor, color: theme.headerBg }}>
                  <Medal className="w-3 h-3" /> {resolvedStream === 'JEE' ? `Batch Rank #${safeData.rank}` : `Class Rank #${safeData.rank}`}
                </span>
              ) : null}
            </div>

            <div className={`flex items-center ${isNavodaya ? 'px-6 py-5' : 'px-5 py-3.5'} gap-5`}>
              <div className={`flex-1 flex flex-col justify-center ${isNavodaya ? 'gap-2.5' : 'gap-1.5'} divide-y divide-slate-100`}>
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] w-36 shrink-0 whitespace-nowrap flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-purple-600 shrink-0" /> Student Name:
                  </span>
                  <span className="font-black text-slate-900 uppercase text-[13px] leading-snug break-words">{safeData.studentName}</span>
                </div>
                {cfg.showRollNo && (
                  <div className="flex items-center gap-3 pt-1.5">
                    <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] w-36 shrink-0 whitespace-nowrap flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Student ID:
                    </span>
                    <span className="font-extrabold text-slate-900 uppercase text-xs">{safeData.rollNo}</span>
                  </div>
                )}
                <div className="flex items-center gap-3 pt-1.5">
                  <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] w-36 shrink-0 whitespace-nowrap flex items-center gap-2">
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Class &amp; Sec:
                  </span>
                  <span className="font-extrabold text-slate-900 uppercase text-xs">{safeData.className} {safeData.section ? `- ${safeData.section}` : ''}</span>
                </div>
                {cfg.showAcademicYear && (
                  <div className="flex items-center gap-3 pt-1.5">
                    <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] w-36 shrink-0 whitespace-nowrap flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-cyan-600 shrink-0" /> Academic Year:
                    </span>
                    <span className="font-bold text-slate-800 text-xs">{safeData.academicYear}</span>
                  </div>
                )}
                {cfg.showMobile && (
                  <div className="flex items-center gap-3 pt-1.5">
                    <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] w-36 shrink-0 whitespace-nowrap flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-rose-500 shrink-0" /> Mobile:
                    </span>
                    <span className="font-bold text-slate-800 text-xs">{safeData.mobile}</span>
                  </div>
                )}
                {cfg.showLocation && (
                  <div className="flex items-center gap-3 pt-1.5">
                    <span className="text-slate-500 font-bold uppercase tracking-wider text-[11px] w-36 shrink-0 whitespace-nowrap flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-pink-600 shrink-0" /> Location:
                    </span>
                    <span className="font-bold text-slate-800 text-xs">{safeData.location}</span>
                  </div>
                )}
              </div>

              {/* Student Photo */}
              {cfg.showPhoto && (
                <div className={`shrink-0 ${isDense ? 'w-24 h-28' : isNavodaya ? 'w-32 h-36' : 'w-28 h-36'} p-1 bg-white border-2 rounded-lg shadow-sm flex items-center justify-center overflow-hidden`} style={{ borderColor: theme.innerBorder }}>
                  {resolveUrl(safeData.photo) ? (
                    <img src={resolveUrl(safeData.photo)} alt="Candidate Photo" className="w-full h-full object-cover rounded" />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 text-[10px] font-bold">
                      <User className="w-8 h-8 text-slate-300 mb-1" />
                      <span>PHOTO</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3. Performance Summary Table */}
          <div className={isDense ? 'my-1' : 'my-2'}>
            <div className={`flex items-center justify-between ${isDense ? 'mb-1' : 'mb-2'}`}>
              <h4 className="text-xs font-black uppercase tracking-wider text-[#0b1a33] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" /> Performance Summary
              </h4>
              <span className="text-[11px] font-bold text-slate-500">
                Max Aggregate: <strong className="text-slate-800">{TOTAL_MAX_MARKS}</strong>
              </span>
            </div>

            <div className="border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="text-white" style={{ backgroundColor: theme.headerBg, color: '#ffffff' }}>
                    <th className="py-2.5 px-4 font-bold uppercase tracking-wider text-[11px] text-white" style={{ color: '#ffffff' }}><span style={{ color: '#ffffff' }}>Subject</span></th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider text-[11px] text-center text-white" style={{ color: '#ffffff' }}><span style={{ color: '#ffffff' }}>Marks Obtained</span></th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider text-[11px] text-center text-white" style={{ color: '#ffffff' }}><span style={{ color: '#ffffff' }}>Max Marks</span></th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider text-[11px] text-center text-white" style={{ color: '#ffffff' }}><span style={{ color: '#ffffff' }}>{isCceFormat ? (showPctWithGrade ? '% & Grade' : 'CCE Grade') : '% Score'}</span></th>
                    {cfg.showStatusCol && (
                      <th className="py-2.5 px-3 font-bold uppercase tracking-wider text-[11px] text-center text-white" style={{ color: '#ffffff' }}><span style={{ color: '#ffffff' }}>{resolvedStream === 'FA' ? 'Grade Pt' : 'Status'}</span></th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {safeData.marks.map((sub: any, i: number) => {
                    const max = Number(sub.maxMarks ?? sub.max) || 100;
                    const isAB = sub.remarks === 'AB' || sub.obtained === 'AB';
                    const obt = isAB ? 'AB' : (Number(sub.obtained) || 0);
                    const obtNum = Number(sub.obtained) || 0;
                    const subPctNum = isAB ? 0 : (max > 0 ? (obtNum / max) * 100 : 0);
                    const subPct = subPctNum.toFixed(1);
                    const isPass = !isAB && subPctNum >= effectivePassThreshold;
                    const cceInfo = getCceGradeInfo(subPctNum);

                    return (
                      <tr key={i} className={i % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                        <td className={`${isDense ? 'py-1.5' : 'py-2.5'} px-4 font-bold text-slate-800 uppercase flex items-center gap-2`}>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.headerBg }} />
                          {sub.subject}
                        </td>
                        <td className={`${isDense ? 'py-1.5' : 'py-2.5'} px-3 text-center font-black text-sm ${isAB ? 'text-red-600' : 'text-slate-900'}`}>
                          {obt}
                        </td>
                        <td className={`${isDense ? 'py-1.5' : 'py-2.5'} px-3 text-center font-semibold text-slate-600`}>{max}</td>
                        <td className={`${isDense ? 'py-1.5' : 'py-2.5'} px-3 text-center font-extrabold text-indigo-700`}>
                          {isCceFormat ? (isAB ? 'AB' : (showPctWithGrade ? `${subPct}% (${cceInfo.grade})` : cceInfo.grade)) : `${subPct}%`}
                        </td>
                        {cfg.showStatusCol && (
                          <td className={`${isDense ? 'py-1.5' : 'py-2.5'} px-3 text-center font-bold`}>
                            {isAB ? (
                              <span className="text-[10px] text-red-600 font-black">ABSENT</span>
                            ) : resolvedStream === 'FA' ? (
                              <span className="text-xs font-black text-emerald-700">{cceInfo.gp}</span>
                            ) : isPass ? (
                              <span className="text-[10px] text-emerald-600 font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                {resolvedStream === 'SA' ? cceInfo.label.toUpperCase() : 'PASS'}
                              </span>
                            ) : (
                              <span className="text-[10px] text-rose-600 font-extrabold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">NEEDS FOCUS</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {/* Total Row */}
                  <tr className="border-t-2" style={{ backgroundColor: theme.subBarBg, borderColor: theme.outerBorder }}>
                    <td className="py-3 px-4 font-black text-slate-900 uppercase tracking-wider text-xs flex items-center gap-1.5">
                      <span className="text-red-600">✦</span> GRAND TOTAL
                    </td>
                    <td className="py-3 px-3 text-center font-black text-base text-red-600">
                      {safeData.total}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-800">{TOTAL_MAX_MARKS}</td>
                    <td className="py-3 px-3 text-center font-black text-sm text-slate-900">
                      {isCceFormat ? `${overallCce.grade} (${totalPct}%)` : `${totalPct}%`}
                    </td>
                    {cfg.showStatusCol && (
                      <td className="py-3 px-3 text-center font-black text-xs text-emerald-700 uppercase">
                        {cfg.showDivision
                          ? (resolvedStream === 'FA'
                              ? `GP ${overallCce.gp}`
                              : Number(totalPct) >= 75
                                ? 'DISTINCTION'
                                : Number(totalPct) >= 60
                                  ? 'FIRST CLASS'
                                  : Number(totalPct) >= effectivePassThreshold
                                    ? 'PASSED'
                                    : 'FAILED')
                          : (Number(totalPct) >= effectivePassThreshold ? 'PASSED' : 'FAILED')}
                      </td>
                    )}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Visual Score & Progress Gauge */}
          {cfg.showGauge && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 my-2">
              <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-1.5">
                <span>Overall Performance Gauge</span>
                <span className="text-indigo-700 font-black">{totalPct}% Overall Score</span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 rounded-full transition-all"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-semibold">
                <span>0%</span>
                <span className="text-slate-600 font-bold">Pass Threshold: {effectivePassThreshold}%</span>
                <span>100%</span>
              </div>
            </div>
          )}

          {cfg.showRemarksBox && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 my-1 text-xs">
              <span className="font-black uppercase tracking-wider text-slate-700 text-[10px] block mb-0.5">Teacher Remarks / Note:</span>
              <p className="text-slate-600 font-semibold text-[11px]">
                {cfg.remarksText?.trim() || 'Keep up the good effort and maintain consistent daily practice.'}
              </p>
            </div>
          )}

          {/* 5. Result Summary & Signatures */}
          <div className="mt-auto pt-3 border-t-2 border-dashed border-slate-200 flex items-end justify-between">
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-[#0b1a33] flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-indigo-600" /> Total Marks: {safeData.total} / {TOTAL_MAX_MARKS}
              </div>
              <div className="text-4xl font-black text-red-600 tracking-tight mt-0.5 leading-none">
                {totalPct}%
              </div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                Result Status: {Number(totalPct) >= effectivePassThreshold ? 'Qualified / Passed' : 'Needs Improvement'}
              </div>
            </div>

            <div className="flex items-end gap-8">
              {cfg.showParentSignature && (
                <div className="text-center w-32 flex flex-col items-center">
                  <div className="h-16 flex items-end justify-center mb-1">
                    <div className="w-28 border-b-2 border-dashed border-slate-400 mb-2" />
                  </div>
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-800">
                    Parent Signature
                  </span>
                </div>
              )}

              {/* Teacher Signature */}
              {cfg.showTeacherSignature && (
                <div className="text-center w-36 flex flex-col items-center">
                  <div className="h-16 flex items-end justify-center mb-1">
                    {resolveUrl(teacherSignatureUrl) ? (
                      <img
                        src={resolveUrl(teacherSignatureUrl)}
                        alt="Teacher Signature"
                        className="max-h-14 max-w-full object-contain"
                        crossOrigin="anonymous"
                      />
                    ) : (
                      <div className="w-32 border-b-2 border-dashed border-slate-400 mb-2" />
                    )}
                  </div>
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-800 flex items-center gap-1">
                    <PenTool className="w-3 h-3 text-orange-500" /> Class Teacher
                  </span>
                </div>
              )}

              {/* Principal Signature */}
              {cfg.showPrincipalSignature && (
                <div className="text-center w-44 flex flex-col items-center">
                  <div className="h-16 flex items-end justify-center mb-1 relative">
                    {resolveUrl(principalSignatureUrl) ? (
                      <img
                        src={resolveUrl(principalSignatureUrl)}
                        alt="Principal Signature"
                        className="max-h-16 max-w-full object-contain mix-blend-multiply"
                        crossOrigin="anonymous"
                      />
                    ) : (
                      <div className="w-36 border-b-2 border-dashed border-slate-400 mb-2" />
                    )}
                  </div>
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-900 flex items-center gap-1">
                    <PenTool className="w-3 h-3 text-orange-500" /> Principal / Head Master
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 6. Footer bar */}
          <div className="text-white text-[9.5px] font-semibold text-center py-1.5 px-3 rounded-b -mx-5 -mb-5 mt-2 tracking-wide" style={{ backgroundColor: theme.headerBg }}>
            {cfg.footerText?.trim() || `★ Official ${cardBadgeTitle} issued by ${settings?.schoolName || 'Sri Venkateswara JY School'} ★`}
          </div>

        </div>
      </div>
    </div>
  );
};

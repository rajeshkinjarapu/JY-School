import React, { useEffect, useState } from 'react';
import { Award, User, Hash, GraduationCap, Phone, Calendar, MapPin, Medal, BarChart3, PenTool, ClipboardList } from 'lucide-react';
import { getPhotoUrl } from '../../utils/photo';
import { DEFAULT_PROGRESS_CARD_CONFIG, getStreamProgressCardDefaults, type ProgressCardConfig } from './ProgressCardSettingsModal';
import { SCHOOL_NAME, getSchoolBranding, getEffectiveSchoolName, getEffectiveSchoolAddress, getEffectiveSchoolCity } from '../../config/branding';
import { renderJeeResultCardCanvas } from './jeeProgressCardCanvas';
import { renderPreFinalResultCardCanvas } from './preFinalProgressCardCanvas';
import { renderBoardObjectiveResultCardCanvas } from './boardObjectiveProgressCardCanvas';

type StreamCategory = 'JEE' | 'PRE_FINAL' | 'BOARD_OBJECTIVE' | 'NAVODAYA' | 'FA' | 'SA';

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
  PRE_FINAL: {
    badgeTitle: 'PRE FINAL RESULT CARD',
    outerBorder: '#1e1b4b',
    innerBorder: '#d4a017',
    headerBg: '#3b0764',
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

const JeeTemplateCardPreview: React.FC<{ data: any; exam: any; settings: any }> = ({
  data,
  exam,
  settings,
}) => {
  const [imgUrl, setImgUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  const renderKey = JSON.stringify({
    id: data?.studentId || data?.rollNo || data?.studentName,
    name: data?.studentName,
    rank: data?.rank,
    total: data?.total,
    marks: data?.marks,
    photo: data?.photo,
    mobile: data?.mobile,
    year: data?.academicYear,
    loc: data?.location,
    examName: settings?.examNameOverride || exam?.name,
    tSig: settings?.teacherSignatureUrl,
    pSig: settings?.signatureUrl || settings?.principalSignatureUrl,
    cfg: settings?.progressCardConfig,
  });

  useEffect(() => {
    let active = true;
    setFailed(false);
    renderJeeResultCardCanvas({ data, exam, settings })
      .then((canvas) => {
        if (!active) return;
        if (!canvas) {
          setFailed(true);
          return;
        }
        setImgUrl(canvas.toDataURL('image/jpeg', 0.96));
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey]);

  return (
    <div
      className="progress-card-container progress-card-page bg-white w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] mx-auto relative overflow-hidden flex items-center justify-center"
      style={{ boxSizing: 'border-box', background: '#ffffff' }}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; margin: 0 !important; padding: 0 !important; background: white !important; }
          .progress-card-wrapper { page-break-after: always; break-after: page; page-break-inside: avoid; display: block !important; width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; }
          .progress-card-page { width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; box-shadow: none !important; }
        }
      `}</style>
      {imgUrl ? (
        <img
          src={imgUrl}
          alt="JEE Mains Result Card"
          className="w-full h-full object-fill block"
        />
      ) : failed ? (
        <div className="p-8 text-center text-sm font-bold text-rose-600">
          JEE Result Card template image missing (frontend/public/jee-result-template.webp).
        </div>
      ) : (
        <div className="text-xs font-bold text-slate-500 animate-pulse">
          Rendering 300 DPI JEE Mains Result Card...
        </div>
      )}
    </div>
  );
};

const PreFinalTemplateCardPreview: React.FC<{ data: any; exam: any; settings: any }> = ({
  data,
  exam,
  settings,
}) => {
  const [imgUrl, setImgUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  const renderKey = JSON.stringify({
    id: data?.studentId || data?.rollNo || data?.studentName,
    name: data?.studentName,
    rank: data?.rank,
    total: data?.total,
    marks: data?.marks,
    photo: data?.photo,
    mobile: data?.mobile,
    year: data?.academicYear,
    examName: settings?.examNameOverride || exam?.name,
    tSig: settings?.teacherSignatureUrl,
    pSig: settings?.signatureUrl || settings?.principalSignatureUrl,
    cfg: settings?.progressCardConfig,
  });

  useEffect(() => {
    let active = true;
    setFailed(false);
    renderPreFinalResultCardCanvas({ data, exam, settings })
      .then((canvas) => {
        if (!active) return;
        if (!canvas) {
          setFailed(true);
          return;
        }
        setImgUrl(canvas.toDataURL('image/jpeg', 0.96));
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey]);

  return (
    <div
      className="progress-card-container progress-card-page bg-white w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] mx-auto relative overflow-hidden flex items-center justify-center"
      style={{ boxSizing: 'border-box', background: '#ffffff' }}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; margin: 0 !important; padding: 0 !important; background: white !important; }
          .progress-card-wrapper { page-break-after: always; break-after: page; page-break-inside: avoid; display: block !important; width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; }
          .progress-card-page { width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; box-shadow: none !important; }
        }
      `}</style>
      {imgUrl ? (
        <img
          src={imgUrl}
          alt="Pre Final Result Card"
          className="w-full h-full object-fill block"
        />
      ) : failed ? (
        <div className="p-8 text-center text-sm font-bold text-rose-600">
          Pre Final Result Card template image missing (frontend/public/prefinal-result-template.jpg).
        </div>
      ) : (
        <div className="text-xs font-bold text-slate-500 animate-pulse">
          Rendering 300 DPI Pre Final Result Card...
        </div>
      )}
    </div>
  );
};

const BoardObjectiveTemplateCardPreview: React.FC<{ data: any; exam: any; settings: any }> = ({
  data,
  exam,
  settings,
}) => {
  const [imgUrl, setImgUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  const renderKey = JSON.stringify({
    id: data?.studentId || data?.rollNo || data?.studentName,
    name: data?.studentName,
    rank: data?.rank,
    total: data?.total,
    marks: data?.marks,
    photo: data?.photo,
    mobile: data?.mobile,
    year: data?.academicYear,
    loc: data?.location,
    examName: settings?.examNameOverride || exam?.name,
    tSig: settings?.teacherSignatureUrl,
    pSig: settings?.signatureUrl || settings?.principalSignatureUrl,
    cfg: settings?.progressCardConfig,
  });

  useEffect(() => {
    let active = true;
    setFailed(false);
    renderBoardObjectiveResultCardCanvas({ data, exam, settings })
      .then((canvas) => {
        if (!active) return;
        if (!canvas) {
          setFailed(true);
          return;
        }
        setImgUrl(canvas.toDataURL('image/jpeg', 0.96));
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey]);

  return (
    <div
      className="progress-card-container progress-card-page bg-white w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] mx-auto relative overflow-hidden flex items-center justify-center"
      style={{ boxSizing: 'border-box', background: '#ffffff' }}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; margin: 0 !important; padding: 0 !important; background: white !important; }
          .progress-card-wrapper { page-break-after: always; break-after: page; page-break-inside: avoid; display: block !important; width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; }
          .progress-card-page { width: 210mm !important; min-height: 297mm !important; height: 297mm !important; margin: 0 auto !important; box-shadow: none !important; }
        }
      `}</style>
      {imgUrl ? (
        <img
          src={imgUrl}
          alt="Board Objective Result Card"
          className="w-full h-full object-fill block"
        />
      ) : failed ? (
        <div className="p-8 text-center text-sm font-bold text-rose-600">
          Board Objective Result Card template image missing (frontend/public/board-objective-result-template.jpg).
        </div>
      ) : (
        <div className="text-xs font-bold text-slate-500 animate-pulse">
          Rendering 300 DPI Board Objective Result Card...
        </div>
      )}
    </div>
  );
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
    const upper = String(examTitle || exam?.name || '').toUpperCase();
    if (/PRE[\s\-_]*FINAL/.test(upper) || raw === 'PRE_FINAL') return 'PRE_FINAL';
    if (raw === 'JEE' || raw === 'BOARD_OBJECTIVE' || raw === 'NAVODAYA' || raw === 'FA' || raw === 'SA') {
      return raw as StreamCategory;
    }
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

  const brandingDefaults = getSchoolBranding();
  const sampleMarks = buildSampleMarks();
  const computedTotal = data.total ?? sampleMarks.reduce((acc: number, m: any) => acc + (Number(m.obtained) || 0), 0);
  const safeData = {
    studentName: data.studentName || "VENKATA SAI KUMAR",
    rollNo: data.rollNo || brandingDefaults.rollNoSample,
    className: data.className || "Class X",
    section: data.section || (baseStream === 'JEE' ? "Olympiad Batch" : "Section A"),
    mobile: data.mobile || "9076882376",
    rank: data.rank || "1",
    photo: data.photo || "",
    total: computedTotal,
    academicYear: data.academicYear || "2026-2027",
    location: getEffectiveSchoolCity(data.location),
    marks: sampleMarks
  };

  const isDense = safeData.marks.length >= 5;
  const TOTAL_MAX_MARKS = safeData.marks.reduce((sum: number, m: any) => sum + (Number(m.maxMarks ?? m.max) || 100), 0);
  const totalPct = TOTAL_MAX_MARKS > 0 ? ((safeData.total / TOTAL_MAX_MARKS) * 100).toFixed(1) : '0.0';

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

  if (resolvedStream === 'JEE') {
    return (
      <JeeTemplateCardPreview
        data={safeData}
        exam={exam}
        settings={settings}
      />
    );
  }

  if (resolvedStream === 'PRE_FINAL') {
    return (
      <PreFinalTemplateCardPreview
        data={safeData}
        exam={exam}
        settings={settings}
      />
    );
  }

  if (resolvedStream === 'BOARD_OBJECTIVE') {
    return (
      <BoardObjectiveTemplateCardPreview
        data={safeData}
        exam={exam}
        settings={settings}
      />
    );
  }

  return (
    <div
      className="progress-card-container progress-card-page bg-white w-[210mm] min-h-[297mm] h-[297mm] max-h-[297mm] mx-auto flex flex-col justify-between box-border relative overflow-hidden"
      style={{
        fontFamily: "'Segoe UI', 'Roboto', system-ui, -apple-system, sans-serif",
        boxSizing: 'border-box',
        background: '#ffffff',
        padding: '18px',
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
        <div
          className="w-full h-full flex-1 border flex flex-col justify-between bg-white/95 relative box-border"
          style={{ borderColor: theme.innerBorder, padding: isDense ? '14px' : '16px' }}
        >

          {/* 1. Header Area */}
          <div className="shrink-0">
            <div
              className="flex items-center border-b-2 border-slate-900/80"
              style={{ gap: '14px', paddingBottom: isDense ? '8px' : '10px' }}
            >
              {cfg.showLogo && (
                <div
                  className="shrink-0 bg-white border border-slate-200 shadow-xs rounded-xl flex items-center justify-center overflow-hidden"
                  style={{ width: isDense ? '58px' : '68px', height: isDense ? '58px' : '68px', padding: '4px' }}
                >
                  {resolveUrl(logoUrl) ? (
                    <img src={resolveUrl(logoUrl)} alt="Logo" className="max-w-full max-h-full object-contain" crossOrigin="anonymous" />
                  ) : (
                    <Award className="w-10 h-10 text-[#0b1a33]" />
                  )}
                </div>
              )}
              <div className="flex-1 text-center min-w-0">
                <h1 className="font-black uppercase tracking-wide text-[#0b1a33] leading-tight whitespace-nowrap" style={{ fontFamily: '"Georgia", serif', fontWeight: 900, fontSize: '25px' }}>
                  {getEffectiveSchoolName(settings?.schoolName)}
                </h1>
                <p className="font-extrabold uppercase tracking-[0.16em] text-[#d97706]" style={{ fontSize: '12.5px', marginTop: '3px' }}>
                  {settings?.schoolSubtitle || brandingDefaults.tagline}
                </p>
                <p className="font-bold text-slate-600" style={{ fontSize: '11.5px', marginTop: '2px' }}>
                  {getEffectiveSchoolAddress(settings?.schoolAddress || settings?.headerAddress)}
                </p>
              </div>
              {cfg.showLogo && <div style={{ width: '40px' }} className="shrink-0 pointer-events-none" aria-hidden="true" />}
            </div>

            {/* Title Badges: Exam Name in Blue/Themed Ribbon Box + Bold Result Card Below */}
            <div className="flex flex-col items-center border-b border-slate-200" style={{ padding: '8px 0' }}>
              <div className="text-white rounded-sm shadow-sm transform -skew-x-12" style={{ backgroundColor: theme.headerBg, padding: '5px 28px', marginBottom: '5px' }}>
                <h2 className="font-black uppercase tracking-[0.14em] transform skew-x-12 flex items-center gap-2 text-white" style={{ fontSize: '13px' }}>
                  <span style={{ color: theme.accentColor }}>✦</span>
                  <span>{examTitle}</span>
                  <span style={{ color: theme.accentColor }}>✦</span>
                </h2>
              </div>
              <h3 className="font-black uppercase tracking-[0.24em] text-center" style={{ color: theme.headerBg, fontSize: '12.5px' }}>
                {cardBadgeTitle}
              </h3>
            </div>
          </div>

          {/* 2. Candidate Details Box */}
          <div className="shrink-0 rounded-xl border border-slate-300 overflow-hidden shadow-2xs bg-white" style={{ margin: '10px 0' }}>
            <div className="flex items-center justify-between" style={{ backgroundColor: theme.headerBg, padding: '6px 16px' }}>
              <h4 className="font-bold uppercase tracking-widest text-white flex items-center gap-2" style={{ fontSize: '11px' }}>
                <User className="w-3.5 h-3.5" style={{ color: theme.accentColor }} /> Candidate Details
              </h4>
              {cfg.showRank && safeData.rank ? (
                <span className="font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-xs" style={{ backgroundColor: theme.accentColor, color: theme.headerBg, fontSize: '10px' }}>
                  <Medal className="w-3 h-3" /> {resolvedStream === 'JEE' ? `Batch Rank #${safeData.rank}` : `Class Rank #${safeData.rank}`}
                </span>
              ) : null}
            </div>

            <div className="flex items-center shrink-0" style={{ padding: isNavodaya ? '12px 20px' : '9px 16px', gap: '16px' }}>
              <div className="flex-1 min-w-0 flex flex-col justify-center divide-y divide-slate-100" style={{ gap: isNavodaya ? '5px' : '3px' }}>
                <div className="flex items-center gap-3" style={{ paddingTop: '1px' }}>
                  <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-2" style={{ fontSize: '10.5px', width: '132px' }}>
                    <User className="w-3.5 h-3.5 text-purple-600 shrink-0" /> Student Name:
                  </span>
                  <span className="font-black text-slate-900 uppercase leading-snug break-words" style={{ fontSize: '12.5px' }}>{safeData.studentName}</span>
                </div>
                {cfg.showRollNo && (
                  <div className="flex items-center gap-3" style={{ paddingTop: '4px' }}>
                    <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-2" style={{ fontSize: '10.5px', width: '132px' }}>
                      <Hash className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Student ID:
                    </span>
                    <span className="font-extrabold text-slate-900 uppercase" style={{ fontSize: '12px' }}>{safeData.rollNo}</span>
                  </div>
                )}
                <div className="flex items-center gap-3" style={{ paddingTop: '4px' }}>
                  <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-2" style={{ fontSize: '10.5px', width: '132px' }}>
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Class &amp; Sec:
                  </span>
                  <span className="font-extrabold text-slate-900 uppercase" style={{ fontSize: '12px' }}>{safeData.className} {safeData.section ? `- ${safeData.section}` : ''}</span>
                </div>
                {cfg.showAcademicYear && (
                  <div className="flex items-center gap-3" style={{ paddingTop: '4px' }}>
                    <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-2" style={{ fontSize: '10.5px', width: '132px' }}>
                      <Calendar className="w-3.5 h-3.5 text-cyan-600 shrink-0" /> Academic Year:
                    </span>
                    <span className="font-bold text-slate-800" style={{ fontSize: '12px' }}>{safeData.academicYear}</span>
                  </div>
                )}
                {cfg.showMobile && (
                  <div className="flex items-center gap-3" style={{ paddingTop: '4px' }}>
                    <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-2" style={{ fontSize: '10.5px', width: '132px' }}>
                      <Phone className="w-3.5 h-3.5 text-rose-500 shrink-0" /> Mobile:
                    </span>
                    <span className="font-bold text-slate-800" style={{ fontSize: '12px' }}>{safeData.mobile}</span>
                  </div>
                )}
                {cfg.showLocation && (
                  <div className="flex items-center gap-3" style={{ paddingTop: '4px' }}>
                    <span className="text-slate-500 font-bold uppercase tracking-wider shrink-0 whitespace-nowrap flex items-center gap-2" style={{ fontSize: '10.5px', width: '132px' }}>
                      <MapPin className="w-3.5 h-3.5 text-pink-600 shrink-0" /> Location:
                    </span>
                    <span className="font-bold text-slate-800" style={{ fontSize: '12px' }}>{safeData.location}</span>
                  </div>
                )}
              </div>

              {/* Student Photo */}
              {cfg.showPhoto && (
                <div
                  className="shrink-0 p-1 bg-white border-2 rounded-lg shadow-sm flex items-center justify-center overflow-hidden"
                  style={{
                    borderColor: theme.innerBorder,
                    width: isDense ? '90px' : '102px',
                    height: isDense ? '106px' : '120px',
                  }}
                >
                  {resolveUrl(safeData.photo) ? (
                    <img src={resolveUrl(safeData.photo)} alt="Candidate Photo" className="w-full h-full object-cover rounded" />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 font-bold" style={{ fontSize: '10px' }}>
                      <User className="w-8 h-8 text-slate-300 mb-1" />
                      <span>PHOTO</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3. Performance Summary Table */}
          <div className="shrink-0" style={{ margin: isDense ? '4px 0' : '6px 0' }}>
            <div className="flex items-center justify-between" style={{ marginBottom: isDense ? '4px' : '6px' }}>
              <h4 className="font-black uppercase tracking-wider text-[#0b1a33] flex items-center gap-2" style={{ fontSize: '11.5px' }}>
                <BarChart3 className="w-4 h-4 text-indigo-600" /> Performance Summary
              </h4>
              <span className="font-bold text-slate-500" style={{ fontSize: '11px' }}>
                Max Aggregate: <strong className="text-slate-800">{TOTAL_MAX_MARKS}</strong>
              </span>
            </div>

            <div className="border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
              <table className="w-full text-left border-collapse" style={{ fontSize: '12px' }}>
                <thead>
                  <tr className="text-white" style={{ backgroundColor: theme.headerBg, color: '#ffffff' }}>
                    <th className="font-bold uppercase tracking-wider text-white" style={{ color: '#ffffff', fontSize: '10.5px', padding: '8px 14px' }}><span style={{ color: '#ffffff' }}>Subject</span></th>
                    <th className="font-bold uppercase tracking-wider text-center text-white" style={{ color: '#ffffff', fontSize: '10.5px', padding: '8px 10px' }}><span style={{ color: '#ffffff' }}>Marks Obtained</span></th>
                    <th className="font-bold uppercase tracking-wider text-center text-white" style={{ color: '#ffffff', fontSize: '10.5px', padding: '8px 10px' }}><span style={{ color: '#ffffff' }}>Max Marks</span></th>
                    <th className="font-bold uppercase tracking-wider text-center text-white" style={{ color: '#ffffff', fontSize: '10.5px', padding: '8px 10px' }}><span style={{ color: '#ffffff' }}>{isCceFormat ? (showPctWithGrade ? '% & Grade' : 'CCE Grade') : '% Score'}</span></th>
                    {cfg.showStatusCol && (
                      <th className="font-bold uppercase tracking-wider text-center text-white" style={{ color: '#ffffff', fontSize: '10.5px', padding: '8px 10px' }}><span style={{ color: '#ffffff' }}>{resolvedStream === 'FA' ? 'Grade Pt' : 'Status'}</span></th>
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
                        <td className="font-bold text-slate-800 uppercase flex items-center gap-2" style={{ padding: isDense ? '5px 14px' : '8px 14px' }}>
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: theme.headerBg }} />
                          {sub.subject}
                        </td>
                        <td className={`text-center font-black ${isAB ? 'text-red-600' : 'text-slate-900'}`} style={{ padding: isDense ? '5px 10px' : '8px 10px', fontSize: '13.5px' }}>
                          {obt}
                        </td>
                        <td className="text-center font-semibold text-slate-600" style={{ padding: isDense ? '5px 10px' : '8px 10px' }}>{max}</td>
                        <td className="text-center font-extrabold text-indigo-700" style={{ padding: isDense ? '5px 10px' : '8px 10px' }}>
                          {isCceFormat ? (isAB ? 'AB' : (showPctWithGrade ? `${subPct}% (${cceInfo.grade})` : cceInfo.grade)) : `${subPct}%`}
                        </td>
                        {cfg.showStatusCol && (
                          <td className="text-center font-bold" style={{ padding: isDense ? '5px 10px' : '8px 10px' }}>
                            {isAB ? (
                              <span className="text-red-600 font-black" style={{ fontSize: '10px' }}>ABSENT</span>
                            ) : resolvedStream === 'FA' ? (
                              <span className="font-black text-emerald-700" style={{ fontSize: '12px' }}>{cceInfo.gp}</span>
                            ) : isPass ? (
                              <span className="text-emerald-600 font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200" style={{ fontSize: '10px' }}>
                                {resolvedStream === 'SA' ? cceInfo.label.toUpperCase() : 'PASS'}
                              </span>
                            ) : (
                              <span className="text-rose-600 font-extrabold bg-rose-50 px-2 py-0.5 rounded border border-rose-200" style={{ fontSize: '10px' }}>NEEDS FOCUS</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {/* Total Row */}
                  <tr className="border-t-2" style={{ backgroundColor: theme.subBarBg, borderColor: theme.outerBorder }}>
                    <td className="font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5" style={{ padding: '10px 14px', fontSize: '12px' }}>
                      <span className="text-red-600">✦</span> GRAND TOTAL
                    </td>
                    <td className="text-center font-black text-red-600" style={{ padding: '10px 10px', fontSize: '15px' }}>
                      {safeData.total}
                    </td>
                    <td className="text-center font-bold text-slate-800" style={{ padding: '10px 10px', fontSize: '12.5px' }}>{TOTAL_MAX_MARKS}</td>
                    <td className="text-center font-black text-slate-900" style={{ padding: '10px 10px', fontSize: '13.5px' }}>
                      {isCceFormat ? `${overallCce.grade} (${totalPct}%)` : `${totalPct}%`}
                    </td>
                    {cfg.showStatusCol && (
                      <td className="text-center font-black text-emerald-700 uppercase" style={{ padding: '10px 10px', fontSize: '11.5px' }}>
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

          {cfg.showRemarksBox && (
            <div className="shrink-0 bg-slate-50 border border-slate-200 rounded-xl" style={{ padding: '8px 12px', margin: '4px 0', fontSize: '11.5px' }}>
              <span className="font-black uppercase tracking-wider text-slate-700 block" style={{ fontSize: '10px', marginBottom: '2px' }}>Teacher Remarks / Note:</span>
              <p className="text-slate-600 font-semibold" style={{ fontSize: '11px' }}>
                {cfg.remarksText?.trim() || 'Keep up the good effort and maintain consistent daily practice.'}
              </p>
            </div>
          )}

          {/* 5. Balanced 3-Column Signatures Row (Parent Signature + Class Teacher + Principal) */}
          <div
            className="shrink-0 mt-auto border-t-2 border-dashed border-slate-200 flex items-end justify-between"
            style={{ paddingTop: '10px', paddingLeft: '8px', paddingRight: '8px', gap: '20px' }}
          >
            {/* Left: Parent Signature with generous empty signing space */}
            {cfg.showParentSignature ? (
              <div className="text-center flex flex-col items-center" style={{ width: '165px' }}>
                <div className="w-full flex items-end justify-center" style={{ height: '58px', marginBottom: '4px' }}>
                  <div className="border-b-2 border-dashed border-slate-400" style={{ width: '136px', marginBottom: '6px' }} />
                </div>
                <span className="font-black uppercase tracking-wider text-slate-800 flex items-center gap-1 whitespace-nowrap" style={{ fontSize: '10px' }}>
                  <PenTool className="w-3 h-3 text-indigo-500 shrink-0" /> Parent Signature
                </span>
              </div>
            ) : (
              <div style={{ width: '165px' }} />
            )}

            {/* Middle: Teacher Signature */}
            {cfg.showTeacherSignature ? (
              <div className="text-center flex flex-col items-center" style={{ width: '165px' }}>
                <div className="flex items-end justify-center" style={{ height: '58px', marginBottom: '4px' }}>
                  {resolveUrl(teacherSignatureUrl) ? (
                    <img
                      src={resolveUrl(teacherSignatureUrl)}
                      alt="Teacher Signature"
                      className="max-w-full object-contain"
                      style={{ maxHeight: '54px' }}
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="border-b-2 border-dashed border-slate-400" style={{ width: '136px', marginBottom: '6px' }} />
                  )}
                </div>
                <span className="font-black uppercase tracking-wider text-slate-800 flex items-center gap-1 whitespace-nowrap" style={{ fontSize: '10px' }}>
                  <PenTool className="w-3 h-3 text-orange-500 shrink-0" /> Class Teacher
                </span>
              </div>
            ) : (
              <div style={{ width: '165px' }} />
            )}

            {/* Right: Principal Signature */}
            {cfg.showPrincipalSignature ? (
              <div className="text-center flex flex-col items-center" style={{ width: '175px' }}>
                <div className="flex items-end justify-center relative" style={{ height: '58px', marginBottom: '4px' }}>
                  {resolveUrl(principalSignatureUrl) ? (
                    <img
                      src={resolveUrl(principalSignatureUrl)}
                      alt="Principal Signature"
                      className="max-w-full object-contain mix-blend-multiply"
                      style={{ maxHeight: '56px' }}
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="border-b-2 border-dashed border-slate-400" style={{ width: '136px', marginBottom: '6px' }} />
                  )}
                </div>
                <span className="font-black uppercase tracking-wider text-slate-900 flex items-center gap-1 whitespace-nowrap" style={{ fontSize: '10px' }}>
                  <PenTool className="w-3 h-3 text-orange-500 shrink-0" /> Principal / Head Master
                </span>
              </div>
            ) : (
              <div style={{ width: '175px' }} />
            )}
          </div>

          {/* 6. Footer bar */}
          <div
            className="shrink-0 text-white font-semibold text-center rounded-b tracking-wide"
            style={{
              backgroundColor: theme.headerBg,
              fontSize: '9.5px',
              padding: '6px 12px',
              marginTop: '10px',
              marginLeft: isDense ? '-14px' : '-16px',
              marginRight: isDense ? '-14px' : '-16px',
              marginBottom: isDense ? '-14px' : '-16px',
            }}
          >
            {cfg.footerText?.trim() || `★ Official ${cardBadgeTitle} issued by ${getEffectiveSchoolName(settings?.schoolName)} ★`}
          </div>

        </div>
      </div>
    </div>
  );
};

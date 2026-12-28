import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Layout,
  RotateCcw,
  Save,
  Settings,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { ProgressCardTemplate } from './ProgressCardTemplate';

export type ProgressCardStream = 'JEE' | 'PRE_FINAL' | 'BOARD_OBJECTIVE' | 'NAVODAYA' | 'FA' | 'SA';

export interface ProgressCardConfig {
  showLogo: boolean;
  cardTitle: string;
  themeOverride: '' | ProgressCardStream;
  showPhoto: boolean;
  showRank: boolean;
  showRollNo: boolean;
  showAcademicYear: boolean;
  showMobile: boolean;
  showLocation: boolean;
  scoreMode: 'AUTO' | 'MARKS_PCT' | 'MARKS_GRADE' | 'MARKS_PCT_GRADE';
  passThreshold: number;
  showStatusCol: boolean;
  showDivision: boolean;
  showRemarksBox: boolean;
  remarksText: string;
  showTeacherSignature: boolean;
  showPrincipalSignature: boolean;
  showParentSignature: boolean;
  footerText: string;
}

export const DEFAULT_PROGRESS_CARD_CONFIG: ProgressCardConfig = {
  showLogo: true,
  cardTitle: '',
  themeOverride: '',
  showPhoto: true,
  showRank: true,
  showRollNo: true,
  showAcademicYear: true,
  showMobile: true,
  showLocation: true,
  scoreMode: 'AUTO',
  passThreshold: 35,
  showStatusCol: true,
  showDivision: true,
  showRemarksBox: false,
  remarksText: '',
  showTeacherSignature: true,
  showPrincipalSignature: true,
  showParentSignature: true,
  footerText: '',
};

export const getStreamProgressCardDefaults = (stream?: string): Partial<ProgressCardConfig> => {
  if (!stream) return {};
  try {
    const raw = localStorage.getItem(`jy_progress_card_defaults_${stream}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

interface ProgressCardSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: any;
  streamCategory?: ProgressCardStream;
  sampleStudent?: any;
  initialSettings: any;
  onSaved: (newSettings: any, examNameOverride: string) => void;
}

const ToggleSwitch: React.FC<{
  label: string;
  sub?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, sub, checked, onChange }) => (
  <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#F8FAFF] border border-indigo-100 hover:border-indigo-200 cursor-pointer transition-all">
    <div className="min-w-0">
      <div className="text-xs font-black text-[#1E1B4B]">{label}</div>
      {sub && <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{sub}</div>}
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 cursor-pointer ${
        checked ? 'bg-[#5B21B6]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </label>
);

export const ProgressCardSettingsModal: React.FC<ProgressCardSettingsModalProps> = ({
  isOpen,
  onClose,
  exam,
  streamCategory,
  sampleStudent,
  initialSettings,
  onSaved,
}) => {
  const effectiveStream: ProgressCardStream = (streamCategory || exam?.category || 'FA') as ProgressCardStream;

  const [schoolName, setSchoolName] = useState(initialSettings?.schoolName || '');
  const [schoolSubtitle, setSchoolSubtitle] = useState(initialSettings?.schoolSubtitle || '');
  const [schoolAddress, setSchoolAddress] = useState(initialSettings?.schoolAddress || initialSettings?.headerAddress || '');
  const [examNameOverride, setExamNameOverride] = useState(initialSettings?.examNameOverride || '');
  const [config, setConfig] = useState<ProgressCardConfig>({
    ...DEFAULT_PROGRESS_CARD_CONFIG,
    ...getStreamProgressCardDefaults(effectiveStream),
    ...(initialSettings?.progressCardConfig || {}),
  });
  const [saving, setSaving] = useState(false);
  const previewFrameRef = useRef<HTMLDivElement>(null);
  const A4_WIDTH_PX = 793.7;
  const A4_HEIGHT_PX = 1122.5;
  const [previewScale, setPreviewScale] = useState(0.75);

  useEffect(() => {
    if (!isOpen) return;
    const el = previewFrameRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setPreviewScale(Math.min(1, Math.max(0.25, w / A4_WIDTH_PX)));
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setSchoolName(initialSettings?.schoolName || '');
      setSchoolSubtitle(initialSettings?.schoolSubtitle || '');
      setSchoolAddress(initialSettings?.schoolAddress || initialSettings?.headerAddress || '');
      setExamNameOverride(initialSettings?.examNameOverride || '');
      setConfig({
        ...DEFAULT_PROGRESS_CARD_CONFIG,
        ...getStreamProgressCardDefaults(effectiveStream),
        ...(initialSettings?.progressCardConfig || {}),
      });
    }
  }, [isOpen, initialSettings, effectiveStream]);

  if (!isOpen) return null;

  const updateCfg = <K extends keyof ProgressCardConfig>(key: K, val: ProgressCardConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: val }));
  };

  const previewSettings = {
    ...(initialSettings || {}),
    schoolName: schoolName || initialSettings?.schoolName,
    schoolSubtitle: schoolSubtitle || initialSettings?.schoolSubtitle,
    schoolAddress: schoolAddress || initialSettings?.schoolAddress,
    examNameOverride,
    progressCardConfig: config,
  };

  const handleSave = async (asStreamDefault: boolean) => {
    if (!exam?.id) return;
    setSaving(true);
    try {
      const currentRes: any = await api.get(`/api/exams/${exam.id}`);
      const currentSettings = currentRes.data?.admitCardSettings || {};
      const newSettings = {
        ...currentSettings,
        ...(initialSettings || {}),
        schoolName: schoolName || currentSettings.schoolName || '',
        schoolSubtitle: schoolSubtitle || currentSettings.schoolSubtitle || '',
        schoolAddress: schoolAddress || currentSettings.schoolAddress || '',
        examNameOverride,
        progressCardConfig: config,
      };

      await api.post(`/api/exams/${exam.id}/admit-card-settings`, {
        admitCardPublished: exam?.admitCardPublished || false,
        admitCardSettings: newSettings,
      });

      if (asStreamDefault) {
        localStorage.setItem(`jy_progress_card_defaults_${effectiveStream}`, JSON.stringify(config));
        toast.success(`Saved for this exam & set as ${effectiveStream} Stream Default!`);
      } else {
        toast.success('Progress Card settings saved for this exam!');
      }

      onSaved(newSettings, examNameOverride);
      onClose();
    } catch (e: any) {
      toast.error(e.response?.data?.message || e.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig({ ...DEFAULT_PROGRESS_CARD_CONFIG });
    setExamNameOverride('');
    toast.success('Reset preview to default settings');
  };

  return (
    <div className="fixed inset-0 z-[130] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-[26px] border border-[#DDD7F3] shadow-2xl w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-black flex items-center gap-2">
              <Settings className="w-5 h-5" /> Progress Card Design & Visibility Studio
            </h2>
            <p className="text-[11px] text-indigo-100 font-semibold mt-0.5">
              Customize what appears on {exam?.name || 'Progress Card'} ({effectiveStream} Stream) with instant live preview
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/15 hover:bg-white/25 rounded-xl cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Split Body: Left Controls + Right Live Preview */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Pane: Toggles & Settings */}
          <div className="lg:col-span-5 overflow-y-auto p-5 space-y-5 bg-[#F8FAFF] border-r border-indigo-100">
            {/* 1. Branding & Header */}
            <div className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-3 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
                <Layout className="w-4 h-4" /> Header & Theme
              </h3>

              <ToggleSwitch
                label="Show School Logo"
                checked={config.showLogo}
                onChange={(v) => updateCfg('showLogo', v)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Card Title Badge</label>
                  <input
                    type="text"
                    value={config.cardTitle}
                    onChange={(e) => updateCfg('cardTitle', e.target.value)}
                    placeholder="Auto by Stream"
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Color Theme Override</label>
                  <select
                    value={config.themeOverride}
                    onChange={(e) => updateCfg('themeOverride', e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  >
                    <option value="">Auto ({effectiveStream})</option>
                    <option value="JEE">JEE (Orange / Gold)</option>
                    <option value="PRE_FINAL">Pre Final (Royal Navy &amp; Gold)</option>
                    <option value="BOARD_OBJECTIVE">Board Objective (Royal Blue)</option>
                    <option value="NAVODAYA">Navodaya (Teal / Cyan)</option>
                    <option value="FA">Formative (Emerald Green)</option>
                    <option value="SA">Summative (Violet / Purple)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Exam Name Override</label>
                <input
                  type="text"
                  value={examNameOverride}
                  onChange={(e) => setExamNameOverride(e.target.value)}
                  placeholder={`Default: ${exam?.name || ''}`}
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">School Name</label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Default School Name"
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Tagline / Subtitle</label>
                  <input
                    type="text"
                    value={schoolSubtitle}
                    onChange={(e) => setSchoolSubtitle(e.target.value)}
                    placeholder="Optional subtitle"
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Campus Address</label>
                  <input
                    type="text"
                    value={schoolAddress}
                    onChange={(e) => setSchoolAddress(e.target.value)}
                    placeholder="Optional address"
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Student Fields Show / Hide */}
            <div className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-2.5 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
                <User className="w-4 h-4" /> Student Details (Show / Hide)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <ToggleSwitch label="Student Photo" checked={config.showPhoto} onChange={(v) => updateCfg('showPhoto', v)} />
                <ToggleSwitch label="Class / Batch Rank" checked={config.showRank} onChange={(v) => updateCfg('showRank', v)} />
                <ToggleSwitch label="Student ID / Roll" checked={config.showRollNo} onChange={(v) => updateCfg('showRollNo', v)} />
                <ToggleSwitch label="Academic Year" checked={config.showAcademicYear} onChange={(v) => updateCfg('showAcademicYear', v)} />
                <ToggleSwitch label="Mobile Number" checked={config.showMobile} onChange={(v) => updateCfg('showMobile', v)} />
                <ToggleSwitch label="Location / Village" checked={config.showLocation} onChange={(v) => updateCfg('showLocation', v)} />
              </div>
            </div>

            {/* 3. Marks Table & Result Rules */}
            <div className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-3 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Marks Table & Rules
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Score Display Mode</label>
                  <select
                    value={config.scoreMode}
                    onChange={(e) => updateCfg('scoreMode', e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  >
                    <option value="AUTO">Auto by Stream</option>
                    <option value="MARKS_PCT">Marks + Percentage (%)</option>
                    <option value="MARKS_GRADE">Marks + CCE Grade (A1–E)</option>
                    <option value="MARKS_PCT_GRADE">Marks + % + CCE Grade</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Pass Threshold (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={95}
                    value={config.passThreshold}
                    onChange={(e) => updateCfg('passThreshold', Math.max(1, Number(e.target.value) || 35))}
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <ToggleSwitch label="Status Column" checked={config.showStatusCol} onChange={(v) => updateCfg('showStatusCol', v)} />
                <ToggleSwitch label="Division / Class" checked={config.showDivision} onChange={(v) => updateCfg('showDivision', v)} />
                <div className="sm:col-span-2">
                  <ToggleSwitch label="Remarks Note Box" checked={config.showRemarksBox} onChange={(v) => updateCfg('showRemarksBox', v)} />
                </div>
              </div>

              {config.showRemarksBox && (
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Default Remarks / Note</label>
                  <input
                    type="text"
                    value={config.remarksText}
                    onChange={(e) => updateCfg('remarksText', e.target.value)}
                    placeholder="e.g. Good progress. Focus more on Mathematics practice."
                    className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                  />
                </div>
              )}
            </div>

            {/* 4. Signatures & Footer */}
            <div className="bg-white rounded-2xl border border-indigo-100 p-4 space-y-2.5 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> Signatures & Footer
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <ToggleSwitch label="Teacher Signature" checked={config.showTeacherSignature} onChange={(v) => updateCfg('showTeacherSignature', v)} />
                <ToggleSwitch label="Principal Signature" checked={config.showPrincipalSignature} onChange={(v) => updateCfg('showPrincipalSignature', v)} />
                <ToggleSwitch label="Parent Signature Line" checked={config.showParentSignature} onChange={(v) => updateCfg('showParentSignature', v)} />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Custom Footer Text</label>
                <input
                  type="text"
                  value={config.footerText}
                  onChange={(e) => updateCfg('footerText', e.target.value)}
                  placeholder="Optional custom footer line"
                  className="w-full px-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                />
              </div>
            </div>
          </div>

          {/* Right Pane: Live A4 Preview */}
          <div className="lg:col-span-7 bg-slate-100 overflow-y-auto p-3 sm:p-4 flex flex-col">
            <div className="w-full mb-2.5 flex items-center justify-between text-xs font-black text-slate-600">
              <span className="flex items-center gap-1.5 text-[#5B21B6]">
                <Eye className="w-4 h-4" /> LIVE A4 PROGRESS CARD PREVIEW
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10px]">
                100% Fit • Live Sync
              </span>
            </div>

            <div className="w-full rounded-xl overflow-hidden bg-white border border-slate-200 shadow-lg">
              <div
                ref={previewFrameRef}
                className="w-full relative overflow-hidden bg-white"
                style={{ height: `${Math.round(A4_HEIGHT_PX * previewScale)}px` }}
              >
                <div
                  className="origin-top-left bg-white"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '210mm',
                    height: '297mm',
                    transform: `scale(${previewScale})`,
                  }}
                >
                  <ProgressCardTemplate
                    data={sampleStudent || {}}
                    exam={exam}
                    settings={previewSettings}
                    streamCategory={effectiveStream}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-indigo-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-black cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="px-4 py-2 rounded-xl bg-[#F2EDFF] hover:bg-indigo-100 text-[#5B21B6] border border-[#DDD7F3] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" /> Save as {effectiveStream} Default
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:opacity-95 text-white text-xs font-black shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save for This Exam'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

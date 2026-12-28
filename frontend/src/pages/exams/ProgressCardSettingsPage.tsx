import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Eye,
  Layout,
  RotateCcw,
  Save,
  Settings,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { ProgressCardTemplate } from '../../components/Exams/ProgressCardTemplate';
import {
  DEFAULT_PROGRESS_CARD_CONFIG,
  getStreamProgressCardDefaults,
  type ProgressCardConfig,
  type ProgressCardStream,
} from '../../components/Exams/ProgressCardSettingsModal';

const ToggleSwitch: React.FC<{
  label: string;
  sub?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, sub, checked, onChange }) => (
  <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8FAFF] border border-indigo-100 hover:border-indigo-200 cursor-pointer transition-all">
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

export const ProgressCardSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as any) || {};

  const [exam, setExam] = useState<any>(state.exam || null);
  const [examsList, setExamsList] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>(state.exam?.id || '');
  const [streamCategory, setStreamCategory] = useState<ProgressCardStream>(
    (state.streamCategory || state.exam?.category || 'FA') as ProgressCardStream
  );
  const sampleStudent = state.sampleStudent || null;
  const returnTab = state.returnTab || 'jee-progress-card';

  const initSet = state.initialSettings || state.exam?.admitCardSettings || {};
  const [schoolName, setSchoolName] = useState(initSet.schoolName || '');
  const [schoolSubtitle, setSchoolSubtitle] = useState(initSet.schoolSubtitle || '');
  const [schoolAddress, setSchoolAddress] = useState(initSet.schoolAddress || initSet.headerAddress || '');
  const [examNameOverride, setExamNameOverride] = useState(initSet.examNameOverride || '');
  const [logoUrl, setLogoUrl] = useState(initSet.logoUrl || '');
  const [signatureUrl, setSignatureUrl] = useState(initSet.signatureUrl || initSet.principalSignatureUrl || '');
  const [teacherSignatureUrl, setTeacherSignatureUrl] = useState(initSet.teacherSignatureUrl || '');
  const [config, setConfig] = useState<ProgressCardConfig>({
    ...DEFAULT_PROGRESS_CARD_CONFIG,
    ...getStreamProgressCardDefaults(streamCategory),
    ...(initSet.progressCardConfig || {}),
  });
  const [saving, setSaving] = useState(false);
  const previewFrameRef = useRef<HTMLDivElement>(null);
  const A4_WIDTH_PX = 793.7;
  const A4_HEIGHT_PX = 1122.5;
  const [previewScale, setPreviewScale] = useState(0.75);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    Promise.all([
      api.get('/api/exams?limit=100').catch(() => ({ data: [] })),
      api.get('/api/settings').catch(() => ({ data: {} })),
    ]).then(([exRes, setRes]: any) => {
      const list = exRes.data?.data || exRes.data || [];
      setExamsList(Array.isArray(list) ? list : []);
      const g = setRes.data?.data || setRes.data || {};
      if (!logoUrl && g.logoUrl) setLogoUrl(g.logoUrl);
      if (!signatureUrl && (g.principalSignatureUrl || g.signatureUrl)) setSignatureUrl(g.principalSignatureUrl || g.signatureUrl);
      if (!teacherSignatureUrl && g.teacherSignatureUrl) setTeacherSignatureUrl(g.teacherSignatureUrl);
      if (!schoolName && g.schoolName) setSchoolName(g.schoolName);

      if (!exam && Array.isArray(list) && list.length > 0) {
        const first = list[0];
        setExam(first);
        setSelectedExamId(first.id);
      }
    });
  }, []);

  const handleSelectExam = (id: string) => {
    setSelectedExamId(id);
    const found = examsList.find((e) => e.id === id);
    if (found) {
      setExam(found);
      const st = (found.category || streamCategory || 'FA') as ProgressCardStream;
      setStreamCategory(st);
      const s = found.admitCardSettings || {};
      setExamNameOverride(s.examNameOverride || '');
      setSchoolName(s.schoolName || schoolName);
      setSchoolSubtitle(s.schoolSubtitle || '');
      setSchoolAddress(s.schoolAddress || s.headerAddress || '');
      setConfig({
        ...DEFAULT_PROGRESS_CARD_CONFIG,
        ...getStreamProgressCardDefaults(st),
        ...(s.progressCardConfig || {}),
      });
    }
  };

  const updateCfg = <K extends keyof ProgressCardConfig>(key: K, val: ProgressCardConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: val }));
  };

  const previewSettings = {
    ...(exam?.admitCardSettings || {}),
    schoolName: schoolName || exam?.admitCardSettings?.schoolName,
    schoolSubtitle: schoolSubtitle || exam?.admitCardSettings?.schoolSubtitle,
    schoolAddress: schoolAddress || exam?.admitCardSettings?.schoolAddress,
    logoUrl,
    signatureUrl,
    teacherSignatureUrl,
    examNameOverride,
    progressCardConfig: config,
  };

  const handleSave = async (asStreamDefault: boolean) => {
    if (!selectedExamId) {
      toast.error('Please select an examination first');
      return;
    }
    setSaving(true);
    try {
      const currentRes: any = await api.get(`/api/exams/${selectedExamId}`);
      const currentSettings = currentRes.data?.admitCardSettings || {};
      const newSettings = {
        ...currentSettings,
        schoolName: schoolName || currentSettings.schoolName || '',
        schoolSubtitle: schoolSubtitle || currentSettings.schoolSubtitle || '',
        schoolAddress: schoolAddress || currentSettings.schoolAddress || '',
        logoUrl: logoUrl || currentSettings.logoUrl || '',
        signatureUrl: signatureUrl || currentSettings.signatureUrl || '',
        teacherSignatureUrl: teacherSignatureUrl || currentSettings.teacherSignatureUrl || '',
        examNameOverride,
        progressCardConfig: config,
      };

      await api.post(`/api/exams/${selectedExamId}/admit-card-settings`, {
        admitCardPublished: exam?.admitCardPublished || false,
        admitCardSettings: newSettings,
      });

      if (asStreamDefault) {
        localStorage.setItem(`jy_progress_card_defaults_${streamCategory}`, JSON.stringify(config));
        toast.success(`Saved for this exam & set as ${streamCategory} Stream Default!`);
      } else {
        toast.success('Progress Card settings saved!');
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || e.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig({ ...DEFAULT_PROGRESS_CARD_CONFIG });
    setExamNameOverride('');
    toast.success('Reset to defaults');
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F7FC] animate-fade-in">
      <PageHeader
        title="Progress Card Settings Studio"
        icon={
          <button
            type="button"
            onClick={() => navigate(`/exams?tab=${returnTab}`)}
            className="text-white hover:text-indigo-200 transition-colors cursor-pointer flex items-center justify-center"
            title="Back to Progress Cards"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/exams?tab=${returnTab}`)}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1E1B4B] text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" /> Save {streamCategory} Default
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="px-4 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        }
      />

      {/* Full-Page Split Layout */}
      <div className="flex-1 p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Exam & Stream Selector */}
          <div className="bg-white rounded-[22px] border border-[#DDD7F3] p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
              <Settings className="w-4 h-4" /> Target Exam & Stream
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Exam</label>
                <select
                  value={selectedExamId}
                  onChange={(e) => handleSelectExam(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                >
                  {examsList.map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Stream Preset</label>
                <select
                  value={streamCategory}
                  onChange={(e) => setStreamCategory(e.target.value as ProgressCardStream)}
                  className="w-full px-3 py-2.5 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-[#1E1B4B] outline-none focus:border-[#5B21B6]"
                >
                  <option value="JEE">JEE Exams</option>
                  <option value="BOARD_OBJECTIVE">Board Objective</option>
                  <option value="NAVODAYA">Navodaya Model</option>
                  <option value="FA">Formative Assessment (FA)</option>
                  <option value="SA">Summative Assessment (SA)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 1. Header & Theme */}
          <div className="bg-white rounded-[22px] border border-[#DDD7F3] p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
              <Layout className="w-4 h-4" /> Header & Branding
            </h3>
            <ToggleSwitch label="Show School Logo" checked={config.showLogo} onChange={(v) => updateCfg('showLogo', v)} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <option value="">Auto ({streamCategory})</option>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

          {/* 2. Student Details */}
          <div className="bg-white rounded-[22px] border border-[#DDD7F3] p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
              <User className="w-4 h-4" /> Student Details (Show / Hide)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ToggleSwitch label="Student Photo" checked={config.showPhoto} onChange={(v) => updateCfg('showPhoto', v)} />
              <ToggleSwitch label="Class / Batch Rank" checked={config.showRank} onChange={(v) => updateCfg('showRank', v)} />
              <ToggleSwitch label="Student ID / Roll" checked={config.showRollNo} onChange={(v) => updateCfg('showRollNo', v)} />
              <ToggleSwitch label="Academic Year" checked={config.showAcademicYear} onChange={(v) => updateCfg('showAcademicYear', v)} />
              <ToggleSwitch label="Mobile Number" checked={config.showMobile} onChange={(v) => updateCfg('showMobile', v)} />
              <ToggleSwitch label="Location / Village" checked={config.showLocation} onChange={(v) => updateCfg('showLocation', v)} />
            </div>
          </div>

          {/* 3. Marks Table & Result Rules */}
          <div className="bg-white rounded-[22px] border border-[#DDD7F3] p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Marks Table & Rules
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
          <div className="bg-white rounded-[22px] border border-[#DDD7F3] p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#5B21B6] flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> Signatures & Footer
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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

        {/* Right Column: Sticky Full Live A4 Preview */}
        <div className="lg:col-span-7 lg:sticky lg:top-6 bg-white rounded-[24px] border border-[#DDD7F3] shadow-sm p-3 sm:p-4 flex flex-col">
          <div className="w-full flex items-center justify-between mb-3 pb-2.5 border-b border-indigo-50">
            <span className="text-xs font-black text-[#5B21B6] uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-4 h-4" /> Live A4 Progress Card Preview
            </span>
            <span className="px-3 py-1 rounded-full bg-[#F2EDFF] text-[#5B21B6] text-[10px] font-black">
              100% Fit • Live Sync
            </span>
          </div>

          <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-md">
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
                  exam={exam || { name: 'Model Examination' }}
                  settings={previewSettings}
                  streamCategory={streamCategory}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProgressCardSettingsPage;

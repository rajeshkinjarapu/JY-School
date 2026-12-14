import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Megaphone,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface StaffNoticeItem {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: string;
  targetCategory: string;
  postedBy: string;
  createdAt: string;
}

interface StaffComplaintItem {
  id: string;
  staffName: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  resolutionNote: string;
  resolvedBy: string;
  resolvedAt: string;
  createdAt: string;
}

interface StaffOption {
  id: string;
  staffType: 'TEACHER' | 'STAFF';
  employeeCode: string;
  fullName: string;
}

export const HRCommunicationPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'NOTICES' | 'COMPLAINTS'>('NOTICES');
  const [loading, setLoading] = useState(true);

  const [notices, setNotices] = useState<StaffNoticeItem[]>([]);
  const [complaints, setComplaints] = useState<StaffComplaintItem[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);

  const [noticeForm, setNoticeForm] = useState({
    title: '',
    content: '',
    category: 'CIRCULAR',
    priority: 'NORMAL',
    targetCategory: 'ALL',
  });
  const [savingNotice, setSavingNotice] = useState(false);

  const [compForm, setCompForm] = useState({
    staffKey: '',
    category: 'WORKPLACE',
    subject: '',
    description: '',
    priority: 'MEDIUM',
  });
  const [savingComp, setSavingComp] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [nRes, cRes, sRes]: any = await Promise.all([
        api.get('/api/hr/notices'),
        api.get('/api/hr/complaints'),
        api.get('/api/hr/staff'),
      ]);
      setNotices(Array.isArray(nRes?.data) ? nRes.data : []);
      setComplaints(Array.isArray(cRes?.data) ? cRes.data : []);
      setStaffList(Array.isArray(sRes?.data) ? sRes.data : []);
    } catch {
      toast.error('Failed to load staff communication');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const stats = useMemo(() => {
    const openComplaints = complaints.filter((c) => c.status !== 'RESOLVED').length;
    const resolvedComplaints = complaints.filter((c) => c.status === 'RESOLVED').length;
    return {
      notices: notices.length,
      totalComplaints: complaints.length,
      openComplaints,
      resolvedComplaints,
    };
  }, [notices, complaints]);

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeForm.title.trim()) return;
    try {
      setSavingNotice(true);
      await api.post('/api/hr/notices', noticeForm);
      toast.success('Staff notice published!');
      setNoticeForm({ title: '', content: '', category: 'CIRCULAR', priority: 'NORMAL', targetCategory: 'ALL' });
      await loadAll();
    } catch {
      toast.error('Failed to publish notice');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleLogComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    const [staffType, staffId] = compForm.staffKey.split('__');
    const st = staffList.find((s) => s.id === staffId && s.staffType === staffType);
    if (!st || !compForm.subject.trim()) {
      toast.error('Select staff and enter complaint subject');
      return;
    }
    try {
      setSavingComp(true);
      await api.post('/api/hr/complaints', {
        staffType: st.staffType,
        staffId: st.id,
        staffName: st.fullName,
        category: compForm.category,
        subject: compForm.subject,
        description: compForm.description,
        priority: compForm.priority,
      });
      toast.success('Grievance logged!');
      setCompForm({ staffKey: '', category: 'WORKPLACE', subject: '', description: '', priority: 'MEDIUM' });
      await loadAll();
    } catch {
      toast.error('Failed to log complaint');
    } finally {
      setSavingComp(false);
    }
  };

  const handleResolveComplaint = async (c: StaffComplaintItem) => {
    const note = window.prompt('Resolution Note:', c.resolutionNote || 'Issue addressed & resolved') ?? '';
    try {
      await api.patch(`/api/hr/complaints/${c.id}`, { status: 'RESOLVED', resolutionNote: note });
      toast.success('Complaint marked as RESOLVED');
      await loadAll();
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Staff Notices & Grievance Box"
        icon={<MessageSquare className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/hr')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              HR Hub
            </button>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 4 Pastel KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('NOTICES')}
            className="text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border border-[#CFE2FF] flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200 flex items-center justify-center shrink-0">
              <Megaphone className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Staff Notices</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.notices}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('COMPLAINTS')}
            className="text-left px-5 py-4 rounded-2xl bg-[#FEECEF] border border-[#FECDD3] flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-rose-200 flex items-center justify-center shrink-0">
              <AlertCircle className="w-6 h-6 text-[#E11D48]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#881337]">Open Grievances</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.openComplaints}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('COMPLAINTS')}
            className="text-left px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Resolved</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.resolvedComplaints}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/messages')}
            className="text-left px-5 py-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-indigo-200 flex items-center justify-center shrink-0">
              <MessageSquare className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">Direct Messages</div>
              <div className="text-sm font-black text-[#0B63CE] mt-0.5">Open Inbox →</div>
            </div>
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs flex gap-2 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('NOTICES')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              activeTab === 'NOTICES' ? 'bg-[#0B63CE] text-white' : 'bg-slate-50 text-slate-700'
            }`}
          >
            Staff Notices ({notices.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('COMPLAINTS')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              activeTab === 'COMPLAINTS' ? 'bg-[#0B63CE] text-white' : 'bg-slate-50 text-slate-700'
            }`}
          >
            Staff Complaints / Grievance ({complaints.length})
          </button>
        </div>

        {activeTab === 'NOTICES' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handlePublishNotice}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0B63CE]" />
                Publish Staff-Only Notice
              </h3>
              <input
                type="text"
                required
                value={noticeForm.title}
                onChange={(e) => setNoticeForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Notice Title *"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={noticeForm.category}
                  onChange={(e) => setNoticeForm((p) => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="CIRCULAR">Circular</option>
                  <option value="MEETING">Staff Meeting</option>
                  <option value="POLICY">HR Policy</option>
                  <option value="URGENT">Urgent</option>
                </select>
                <select
                  value={noticeForm.targetCategory}
                  onChange={(e) => setNoticeForm((p) => ({ ...p, targetCategory: e.target.value }))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="ALL">All Staff</option>
                  <option value="TEACHING">Teaching Only</option>
                  <option value="NON_TEACHING">Non-Teaching Only</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={noticeForm.content}
                onChange={(e) => setNoticeForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="Write notice details..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <button
                type="submit"
                disabled={savingNotice}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
              >
                {savingNotice ? 'Publishing...' : 'Publish Staff Notice'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Staff Notice Board ({notices.length})
              </div>
              <div className="divide-y divide-slate-100">
                {notices.map((n) => (
                  <div key={n.id} className="px-5 py-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{n.title}</span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                          {n.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {n.targetCategory}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{n.content}</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Posted by {n.postedBy || 'HR'} · {new Date(n.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/api/hr/notices/${n.id}`);
                        setNotices((p) => p.filter((x) => x.id !== n.id));
                      }}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'COMPLAINTS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleLogComplaint}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900">Log Staff Complaint / Grievance</h3>
              <select
                required
                value={compForm.staffKey}
                onChange={(e) => setCompForm((p) => ({ ...p, staffKey: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              >
                <option value="">-- Select Staff --</option>
                {staffList.map((s) => (
                  <option key={`${s.staffType}__${s.id}`} value={`${s.staffType}__${s.id}`}>
                    {s.fullName} ({s.employeeCode})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={compForm.category}
                  onChange={(e) => setCompForm((p) => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="WORKPLACE">Workplace</option>
                  <option value="PAYROLL">Payroll / Salary</option>
                  <option value="TIMETABLE">Timetable</option>
                  <option value="FACILITIES">Facilities</option>
                </select>
                <select
                  value={compForm.priority}
                  onChange={(e) => setCompForm((p) => ({ ...p, priority: e.target.value }))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={compForm.subject}
                onChange={(e) => setCompForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="Complaint Subject *"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <textarea
                rows={3}
                value={compForm.description}
                onChange={(e) => setCompForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe grievance..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <button
                type="submit"
                disabled={savingComp}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
              >
                {savingComp ? 'Submitting...' : 'Submit Grievance'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Staff Grievance Register ({complaints.length})
              </div>
              <div className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <div key={c.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{c.subject}</span>
                        <span className="text-xs font-bold text-[#0B63CE]">· {c.staffName}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                            c.status === 'RESOLVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{c.description}</p>
                      {c.resolutionNote && (
                        <p className="text-[11px] font-bold text-emerald-700 mt-1">
                          Resolution: {c.resolutionNote} ({c.resolvedBy})
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {c.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          onClick={() => handleResolveComplaint(c)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold cursor-pointer"
                        >
                          Resolve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await api.delete(`/api/hr/complaints/${c.id}`);
                          setComplaints((p) => p.filter((x) => x.id !== c.id));
                        }}
                        className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HRCommunicationPage;

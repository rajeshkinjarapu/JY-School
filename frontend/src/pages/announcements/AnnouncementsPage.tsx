import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import {
  Archive,
  Bell,
  CalendarClock,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Eye,
  Filter,
  GraduationCap,
  Layers,
  Megaphone,
  Pin,
  PinOff,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { AnnouncementReadersModal } from './AnnouncementReadersModal';
import { SendCustomNotificationModal } from './SendCustomNotificationModal';

const PRIORITY_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; icon: React.ElementType; dot: string }
> = {
  HIGH: {
    label: 'Urgent',
    color: 'text-rose-700',
    bg: 'bg-rose-50 border-rose-200',
    icon: Zap,
    dot: 'bg-rose-500',
  },
  NORMAL: {
    label: 'Normal',
    color: 'text-[#5B21B6]',
    bg: 'bg-[#F5F3FF] border-[#DDD6FE]',
    icon: Bell,
    dot: 'bg-[#7C3AED]',
  },
  LOW: {
    label: 'General',
    color: 'text-slate-600',
    bg: 'bg-slate-50 border-slate-200',
    icon: Archive,
    dot: 'bg-slate-400',
  },
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PUBLISHED: { label: 'Published', color: 'text-emerald-700', bg: 'bg-emerald-100' },
  DRAFT: { label: 'Draft', color: 'text-amber-700', bg: 'bg-amber-100' },
  SCHEDULED: { label: 'Scheduled', color: 'text-purple-700', bg: 'bg-purple-100' },
  EXPIRED: { label: 'Expired', color: 'text-slate-600', bg: 'bg-slate-100' },
};

const PRIORITY_CHOICES = [
  {
    val: 'HIGH',
    label: 'Urgent Notice',
    activeClass: 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-500',
    ringClass: 'border-rose-500',
    dotClass: 'bg-rose-500',
    textClass: 'text-rose-700',
  },
  {
    val: 'NORMAL',
    label: 'Normal Update',
    activeClass: 'border-[#7C3AED] bg-[#F5F3FF] ring-1 ring-[#7C3AED]',
    ringClass: 'border-[#7C3AED]',
    dotClass: 'bg-[#7C3AED]',
    textClass: 'text-[#5B21B6]',
  },
  {
    val: 'LOW',
    label: 'General Notice',
    activeClass: 'border-slate-500 bg-slate-50 ring-1 ring-slate-500',
    ringClass: 'border-slate-500',
    dotClass: 'bg-slate-500',
    textClass: 'text-slate-700',
  },
];

const TARGET_APPS = [
  { value: 'STUDENT', label: 'Student App' },
  { value: 'TEACHER', label: 'Teacher App' },
  { value: 'ADMIN', label: 'Admin App' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'ACCOUNTANT', label: 'Accountant' },
  { value: 'SECURITY', label: 'Security App' },
  { value: 'FRONT_OFFICE', label: 'Front Office' },
];

const toLocalDateTimeInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatScheduleTime = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const makePresetDateTime = (preset: '30M' | '1H' | 'TODAY_6PM' | 'TOMORROW_8AM'): string => {
  const now = new Date();
  const d = new Date(now);
  if (preset === '30M') d.setMinutes(d.getMinutes() + 30);
  else if (preset === '1H') d.setHours(d.getHours() + 1);
  else if (preset === 'TODAY_6PM') {
    d.setHours(18, 0, 0, 0);
    if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  } else {
    d.setDate(d.getDate() + 1);
    d.setHours(8, 0, 0, 0);
  }
  return toLocalDateTimeInput(d.toISOString());
};

const defaultForm = {
  title: '',
  content: '',
  targetRoles: ['STUDENT', 'TEACHER'],
  targetClass: '',
  priority: 'NORMAL',
  status: 'PUBLISHED',
  expiresAt: '',
  scheduledAt: '',
  image: '',
  videoUrl: '',
  sendNotification: true,
};

export const AnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCustomNotifModal, setShowCustomNotifModal] = useState(false);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [viewReadersAnnId, setViewReadersAnnId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterReadState, setFilterReadState] = useState<'ALL' | 'UNREAD' | 'READ' | 'PINNED'>('ALL');
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);

  const isManagement = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const canCreate = isManagement || isTeacher;

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/announcements?limit=100');
      const data = res.data?.data || res.data || [];
      setAnnouncements(Array.isArray(data) ? data : data.items || []);
    } catch {
      toast.error('Failed to load announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleRoleToggle = (role: string) => {
    setForm((f) => ({
      ...f,
      targetRoles: f.targetRoles.includes(role)
        ? f.targetRoles.filter((r) => r !== role)
        : [...f.targetRoles, role],
    }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const openEdit = (ann: any) => {
    setEditItem(ann);
    setForm({
      title: ann.title || '',
      content: ann.content || '',
      targetRoles:
        typeof ann.targetRoles === 'string'
          ? ann.targetRoles.split(',').filter(Boolean)
          : ann.targetRoles || [],
      targetClass: ann.targetClass || '',
      priority: ann.priority || 'NORMAL',
      status: ann.status || 'PUBLISHED',
      expiresAt: toLocalDateTimeInput(ann.expiresAt),
      scheduledAt: toLocalDateTimeInput(ann.scheduledAt),
      image: ann.image || '',
      videoUrl: Array.isArray(ann.attachments) && ann.attachments.length > 0 ? String(ann.attachments[0] || '') : '',
      sendNotification: true,
    });
    setShowModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setForm((f) => ({ ...f, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.targetRoles.length === 0) {
      toast.error('Select at least one target audience');
      return;
    }
    if (form.status === 'SCHEDULED') {
      if (!form.scheduledAt) {
        toast.error('Please pick a date and time to schedule this announcement');
        return;
      }
      const dt = new Date(form.scheduledAt);
      if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now()) {
        toast.error('Please select a future date and time');
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        attachments: form.videoUrl.trim() ? [form.videoUrl.trim()] : [],
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        scheduledAt:
          form.status === 'SCHEDULED' && form.scheduledAt
            ? new Date(form.scheduledAt).toISOString()
            : null,
        targetClass: form.targetClass || null,
      };
      if (editItem) {
        await api.put(`/api/announcements/${editItem.id}`, payload);
        toast.success(
          form.status === 'SCHEDULED'
            ? `Scheduled for ${formatScheduleTime(payload.scheduledAt)}`
            : 'Announcement updated!'
        );
      } else {
        await api.post('/api/announcements', payload);
        toast.success(
          form.status === 'SCHEDULED'
            ? `Announcement scheduled for ${formatScheduleTime(payload.scheduledAt)}!`
            : form.status === 'DRAFT'
              ? 'Saved as draft!'
              : 'Announcement published!'
        );
      }
      setShowModal(false);
      fetchAnnouncements();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error saving announcement');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/api/announcements/${id}`);
      toast.success('Deleted');
      fetchAnnouncements();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handlePin = async (id: string) => {
    try {
      await api.patch(`/api/announcements/${id}/pin`, {});
      toast.success('Pin status updated');
      fetchAnnouncements();
    } catch {
      toast.error('Failed to toggle pin');
    }
  };

  const handlePublishNow = async (ann: any) => {
    if (!window.confirm(`Publish "${ann.title}" immediately?`)) return;
    try {
      await api.put(`/api/announcements/${ann.id}`, {
        status: 'PUBLISHED',
        scheduledAt: null,
        sendNotification: true,
      });
      toast.success('Announcement published live!');
      fetchAnnouncements();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to publish');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.post(`/api/announcements/${id}/read`, {});
      setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, hasRead: true } : a)));
    } catch {}
  };

  const filtered = announcements.filter((a) => {
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      const match =
        (a.title || '').toLowerCase().includes(s) ||
        (a.content || '').toLowerCase().includes(s) ||
        (a.targetClass || '').toLowerCase().includes(s);
      if (!match) return false;
    }
    if (filterPriority !== 'ALL' && a.priority !== filterPriority) return false;
    if (filterStatus !== 'ALL' && a.status !== filterStatus) return false;
    if (filterReadState === 'UNREAD' && a.hasRead) return false;
    if (filterReadState === 'READ' && !a.hasRead) return false;
    if (filterReadState === 'PINNED' && !a.isPinned) return false;
    return true;
  });

  const pinned = filtered.filter((a) => a.isPinned);
  const regular = filtered.filter((a) => !a.isPinned);

  const totalPublished = announcements.filter((a) => a.status === 'PUBLISHED').length;
  const totalUrgent = announcements.filter((a) => a.priority === 'HIGH').length;
  const totalDraft = announcements.filter((a) => a.status === 'DRAFT').length;
  const totalUnread = announcements.filter((a) => !a.hasRead).length;
  const totalRead = announcements.filter((a) => !!a.hasRead).length;
  const hasActiveFilter = Boolean(searchTerm || filterPriority !== 'ALL' || filterStatus !== 'ALL' || filterReadState !== 'ALL');

  const resetAllFilters = () => {
    setSearchTerm('');
    setFilterPriority('ALL');
    setFilterStatus('ALL');
    setFilterReadState('ALL');
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F7FC] pb-12">
      <PageHeader
        title="Announcements & Circulars"
        icon={<Megaphone className="w-5 h-5" />}
        action={
          canCreate ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {isManagement && (
                <button
                  type="button"
                  onClick={() => setShowCustomNotifModal(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span>Send Custom Push</span>
                </button>
              )}
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Announcement</span>
              </button>
            </div>
          ) : undefined
        }
      />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* 4 Glossy Light Pastel KPI Cards (Role-Aware: Student sees Unread/Read instead of Admin Drafts) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={resetAllFilters}
            className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]/40 ${
              !hasActiveFilter
                ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/20'
                : 'border-[#DDD6FE]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                  Total Circulars
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-800">
                  {announcements.length}
                </p>
                <p className="mt-1 text-xs text-slate-600 font-medium">
                  {canCreate ? 'All campus notices & updates' : 'School & class circulars for you'}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
            </div>
          </button>

          {canCreate ? (
            <button
              type="button"
              onClick={() => {
                setFilterPriority('ALL');
                setFilterReadState('ALL');
                setFilterStatus(filterStatus === 'PUBLISHED' ? 'ALL' : 'PUBLISHED');
              }}
              className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#D1FAE5] via-[#ECFDF5] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/40 ${
                filterStatus === 'PUBLISHED'
                  ? 'border-[#059669] ring-2 ring-[#059669]/20'
                  : 'border-[#A7F3D0]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                    Published Live
                  </p>
                  <p className="mt-1.5 text-3xl font-extrabold text-slate-800">{totalPublished}</p>
                  <p className="mt-1 text-xs text-slate-600 font-medium">
                    Visible to parents &amp; teachers
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFilterPriority('ALL');
                setFilterReadState(filterReadState === 'UNREAD' ? 'ALL' : 'UNREAD');
              }}
              className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#FEF3C7] via-[#FFFBEB] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]/40 ${
                filterReadState === 'UNREAD'
                  ? 'border-[#D97706] ring-2 ring-[#D97706]/20'
                  : 'border-[#FDE68A]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                    Unread Notices
                  </p>
                  <p className="mt-1.5 text-3xl font-extrabold text-slate-800">{totalUnread}</p>
                  <p className="mt-1 text-xs text-slate-600 font-medium">
                    New circulars to review
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
                  <Bell className="w-5 h-5" />
                </div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setFilterStatus('ALL');
              setFilterReadState('ALL');
              setFilterPriority(filterPriority === 'HIGH' ? 'ALL' : 'HIGH');
            }}
            className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#FFE4E6] via-[#FFF1F2] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]/40 ${
              filterPriority === 'HIGH'
                ? 'border-[#E11D48] ring-2 ring-[#E11D48]/20'
                : 'border-[#FECDD3]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#BE123C]">
                  Urgent Notices
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-800">{totalUrgent}</p>
                <p className="mt-1 text-xs text-slate-600 font-medium">
                  High-priority school alerts
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#BE123C] text-white flex items-center justify-center shadow-md shadow-rose-500/20 group-hover:scale-105 transition-transform">
                <Zap className="w-5 h-5" />
              </div>
            </div>
          </button>

          {canCreate ? (
            <button
              type="button"
              onClick={() => {
                setFilterPriority('ALL');
                setFilterReadState('ALL');
                setFilterStatus(filterStatus === 'DRAFT' ? 'ALL' : 'DRAFT');
              }}
              className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#FEF3C7] via-[#FFFBEB] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]/40 ${
                filterStatus === 'DRAFT'
                  ? 'border-[#D97706] ring-2 ring-[#D97706]/20'
                  : 'border-[#FDE68A]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                    Saved Drafts
                  </p>
                  <p className="mt-1.5 text-3xl font-extrabold text-slate-800">{totalDraft}</p>
                  <p className="mt-1 text-xs text-slate-600 font-medium">
                    Unpublished notice drafts
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
                  <Edit3 className="w-5 h-5" />
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFilterPriority('ALL');
                setFilterReadState(filterReadState === 'READ' ? 'ALL' : 'READ');
              }}
              className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#D1FAE5] via-[#ECFDF5] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/40 ${
                filterReadState === 'READ'
                  ? 'border-[#059669] ring-2 ring-[#059669]/20'
                  : 'border-[#A7F3D0]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                    Acknowledged
                  </p>
                  <p className="mt-1.5 text-3xl font-extrabold text-slate-800">{totalRead}</p>
                  <p className="mt-1 text-xs text-slate-600 font-medium">
                    Circulars marked as read
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
            </button>
          )}
        </div>

        {/* Search, Quick Filter Pills & Priority Controls */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-sm border border-[#DDD7F3] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search circulars, notices, or class..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] outline-none transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'ALL', label: 'All Notices', active: !hasActiveFilter, onClick: resetAllFilters },
                {
                  key: 'UNREAD',
                  label: canCreate ? 'Pinned' : 'Unread',
                  active: canCreate ? filterReadState === 'PINNED' : filterReadState === 'UNREAD',
                  onClick: () => setFilterReadState((prev) => (prev === (canCreate ? 'PINNED' : 'UNREAD') ? 'ALL' : (canCreate ? 'PINNED' : 'UNREAD'))),
                },
                {
                  key: 'HIGH',
                  label: 'Urgent',
                  active: filterPriority === 'HIGH',
                  onClick: () => setFilterPriority((prev) => (prev === 'HIGH' ? 'ALL' : 'HIGH')),
                },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={pill.onClick}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    pill.active
                      ? 'bg-[#0C2E7A] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 shrink-0">
              <Filter className="w-3.5 h-3.5 text-[#6D28D9]" />
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="ALL">All Priority</option>
                <option value="HIGH">Urgent</option>
                <option value="NORMAL">Normal</option>
                <option value="LOW">General</option>
              </select>
            </div>
            {isManagement && (
              <div className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2 shrink-0">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Status</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Drafts</option>
                  <option value="SCHEDULED">Scheduled</option>
                </select>
              </div>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <LoadingSpinner size="lg" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-[#DDD7F3] flex flex-col items-center justify-center py-14 px-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#EDE9FE] to-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center mb-4 shadow-xs">
                <Megaphone className="w-8 h-8 text-[#6D28D9]" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 mb-1">
                {hasActiveFilter
                  ? 'No Matching Circulars Found'
                  : canCreate
                    ? 'No Announcements Published Yet'
                    : 'No Circulars Available Right Now'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md font-medium">
                {hasActiveFilter
                  ? 'Try clearing or adjusting your search and priority filters to view all notices.'
                  : canCreate
                    ? 'Publish your first school circular or campus alert to notify students and faculty.'
                    : 'School announcements, holiday circulars, and class notices will appear here once published.'}
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                )}
                {canCreate && (
                  <button
                    type="button"
                    onClick={openCreate}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-black shadow-sm hover:opacity-95 transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Create Announcement
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {pinned.length > 0 && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 px-1">
                    <Pin className="w-4 h-4 text-amber-500" />
                    <h2 className="text-base font-extrabold text-slate-800">
                      Pinned Announcements ({pinned.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {pinned.map((ann, idx) => (
                      <AnnouncementCard
                        key={ann.id}
                        ann={ann}
                        idx={idx}
                        isManagement={isManagement}
                        expandedId={expandedId}
                        setExpandedId={setExpandedId}
                        onDelete={handleDelete}
                        onPin={handlePin}
                        onEdit={openEdit}
                        onMarkRead={handleMarkRead}
                        onViewReaders={setViewReadersAnnId}
                        onPublishNow={handlePublishNow}
                      />
                    ))}
                  </div>
                </div>
              )}

              {regular.length > 0 && (
                <div className="space-y-3.5">
                  {pinned.length > 0 && (
                    <div className="flex items-center gap-2 px-1">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <h2 className="text-base font-extrabold text-slate-800">
                        Recent Announcements ({regular.length})
                      </h2>
                    </div>
                  )}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {regular.map((ann, idx) => (
                      <AnnouncementCard
                        key={ann.id}
                        ann={ann}
                        idx={idx + pinned.length}
                        isManagement={isManagement}
                        expandedId={expandedId}
                        setExpandedId={setExpandedId}
                        onDelete={handleDelete}
                        onPin={handlePin}
                        onEdit={openEdit}
                        onMarkRead={handleMarkRead}
                        onViewReaders={setViewReadersAnnId}
                        onPublishNow={handlePublishNow}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-[#5B21B6] via-[#6D38EA] to-[#7C3AED] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/15 border border-white/25 rounded-xl">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">
                    {editItem ? 'Edit Announcement' : 'Create Announcement'}
                  </h3>
                  <p className="text-xs text-violet-100">
                    Broadcast a notice to your school community
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 bg-white/15 hover:bg-white/25 rounded-lg text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Announcement Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Sports Meet 2026"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] focus:bg-white border border-[#DDD7F3] rounded-xl text-slate-800 focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] outline-none font-medium text-sm"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Banner / Attachment Image (Optional)
                  </label>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                    Recommended Size: 1200 × 520 px (2.3 : 1 Ratio)
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-dashed border-indigo-200 space-y-3">
                  {form.image ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                      <img
                        src={form.image}
                        alt="Banner Preview"
                        className="w-full aspect-[1200/520] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, image: '' }))}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/75 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                        title="Remove image"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-full aspect-[1200/520] rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-center px-4">
                      <p className="text-sm font-extrabold text-slate-700">
                        1200 × 520 px
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Matches the exact Student App Home Announcement Banner size (2.3 : 1)
                      </p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#EDE9FE] file:text-[#5B21B6] hover:file:bg-[#DDD6FE] cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500 font-medium">
                    Design your poster at <strong>1200 × 520 px</strong> (PNG / JPG / WebP) so it fills the Student App banner edge-to-edge without cropping.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Video Link (Optional — YouTube URL)
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  value={form.videoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] focus:bg-white border border-[#DDD7F3] rounded-xl text-slate-800 focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] outline-none text-sm"
                />
                <p className="text-[11px] text-slate-500 font-medium mt-1">
                  Paste a YouTube link to show its video thumbnail in the Student &amp; Teacher App banner slider with zero server storage usage.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Detailed Message *
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="Write your announcement details here..."
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] focus:bg-white border border-[#DDD7F3] rounded-xl text-slate-800 focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED] outline-none resize-none text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
                    Priority Level
                  </label>
                  <div className="flex flex-col gap-2">
                    {PRIORITY_CHOICES.map((p) => {
                      const active = form.priority === p.val;
                      return (
                        <label
                          key={p.val}
                          className={`flex items-center p-2.5 border rounded-xl cursor-pointer transition-all ${
                            active
                              ? p.activeClass
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name="priority"
                            value={p.val}
                            checked={active}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, priority: e.target.value }))
                            }
                            className="hidden"
                          />
                          <div
                            className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                              active ? p.ringClass : 'border-slate-300'
                            }`}
                          >
                            {active && <div className={`w-2 h-2 rounded-full ${p.dotClass}`} />}
                          </div>
                          <span
                            className={`text-sm font-bold ${
                              active ? p.textClass : 'text-slate-600'
                            }`}
                          >
                            {p.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                        Target Apps (Banner &amp; Alerts)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const allSelected = TARGET_APPS.every((a) => form.targetRoles.includes(a.value));
                          setForm((f) => ({
                            ...f,
                            targetRoles: allSelected ? [] : TARGET_APPS.map((a) => a.value),
                          }));
                        }}
                        className="text-[11px] font-bold text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        {TARGET_APPS.every((a) => form.targetRoles.includes(a.value)) ? 'Clear All' : 'Select All Apps'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {TARGET_APPS.map((app) => {
                        const selected = form.targetRoles.includes(app.value);
                        return (
                          <label
                            key={app.value}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer transition-all text-xs font-bold ${
                              selected
                                ? 'border-[#7C3AED] bg-[#EDE9FE] text-[#5B21B6] shadow-xs'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => handleRoleToggle(app.value)}
                              className="hidden"
                            />
                            {app.value === 'STUDENT' ? (
                              <GraduationCap className="w-3.5 h-3.5" />
                            ) : (
                              <Users className="w-3.5 h-3.5" />
                            )}
                            {app.label}
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium mt-2">
                      Only selected apps will display this banner on their home screen.
                    </p>
                  </div>

                  {!editItem && (
                    <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-[#C4B5FD] transition-all">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${form.sendNotification ? 'bg-[#EDE9FE] text-[#6D28D9]' : 'bg-slate-100 text-slate-400'}`}>
                          <Bell className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">Send Push Notification</p>
                          <p className="text-[10.5px] text-slate-500 truncate">Alert selected apps immediately on publish</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={form.sendNotification}
                        onChange={(e) => setForm((f) => ({ ...f, sendNotification: e.target.checked }))}
                        className="w-4 h-4 accent-[#7C3AED] shrink-0"
                      />
                    </label>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Specific Class (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 10-A"
                      value={form.targetClass}
                      onChange={(e) => setForm((f) => ({ ...f, targetClass: e.target.value }))}
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#7C3AED]/20 focus:border-[#7C3AED]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  When to Publish
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    {
                      val: 'PUBLISHED',
                      label: 'Publish Now',
                      sub: 'Go live instantly',
                      icon: Send,
                      active: 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500',
                    },
                    {
                      val: 'SCHEDULED',
                      label: 'Schedule Later',
                      sub: 'Auto-publish on time',
                      icon: CalendarClock,
                      active: 'border-[#7C3AED] bg-[#F5F3FF] text-[#5B21B6] ring-1 ring-[#7C3AED]',
                    },
                    {
                      val: 'DRAFT',
                      label: 'Save Draft',
                      sub: 'Keep private for now',
                      icon: Archive,
                      active: 'border-amber-500 bg-amber-50 text-amber-800 ring-1 ring-amber-500',
                    },
                  ].map((opt) => {
                    const selected = form.status === opt.val;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            status: opt.val,
                            scheduledAt:
                              opt.val === 'SCHEDULED' && !f.scheduledAt
                                ? makePresetDateTime('1H')
                                : f.scheduledAt,
                          }))
                        }
                        className={`flex flex-col items-center text-center p-3 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? opt.active
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4 mb-1" />
                        <span className="text-xs font-extrabold">{opt.label}</span>
                        <span className="text-[10px] opacity-80 mt-0.5 hidden sm:block">{opt.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.status === 'SCHEDULED' && (
                <div className="bg-[#F5F3FF] p-4 rounded-2xl border border-[#C4B5FD] space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="block text-xs font-extrabold text-[#5B21B6] uppercase tracking-wider">
                      <CalendarClock className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                      Scheduled Publish Date &amp; Time *
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: '30M' as const, label: '+30 Min' },
                        { id: '1H' as const, label: '+1 Hour' },
                        { id: 'TODAY_6PM' as const, label: 'Today 6 PM' },
                        { id: 'TOMORROW_8AM' as const, label: 'Tomorrow 8 AM' },
                      ].map((pr) => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, scheduledAt: makePresetDateTime(pr.id) }))}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white text-[#5B21B6] border border-[#DDD6FE] hover:bg-[#EDE9FE] cursor-pointer"
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="datetime-local"
                    required
                    min={toLocalDateTimeInput(new Date().toISOString())}
                    value={form.scheduledAt}
                    onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-white border border-[#C4B5FD] rounded-xl text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-[#7C3AED]/25"
                  />
                  {form.scheduledAt && (
                    <p className="text-xs font-bold text-[#5B21B6] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Will auto-publish &amp; notify selected apps on {formatScheduleTime(form.scheduledAt)}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Expires At (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-[#DDD7F3] rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {form.status === 'SCHEDULED' && <CalendarClock className="w-4 h-4" />}
                  {saving
                    ? 'Processing...'
                    : editItem
                      ? form.status === 'SCHEDULED'
                        ? 'Save Schedule'
                        : 'Save Changes'
                      : form.status === 'SCHEDULED'
                        ? 'Schedule Announcement'
                        : form.status === 'DRAFT'
                          ? 'Save as Draft'
                          : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewReadersAnnId && (
        <AnnouncementReadersModal
          announcementId={viewReadersAnnId}
          onClose={() => setViewReadersAnnId(null)}
        />
      )}

      {showCustomNotifModal && (
        <SendCustomNotificationModal
          isOpen={showCustomNotifModal}
          onClose={() => setShowCustomNotifModal(false)}
          onSuccess={fetchAnnouncements}
        />
      )}
    </div>
  );
};

const AnnouncementCard: React.FC<{
  ann: any;
  idx: number;
  isManagement: boolean;
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  onDelete: (id: string) => void;
  onPin: (id: string) => void;
  onEdit: (ann: any) => void;
  onMarkRead: (id: string) => void;
  onViewReaders: (id: string) => void;
  onPublishNow: (ann: any) => void;
}> = ({
  ann,
  isManagement,
  expandedId,
  setExpandedId,
  onDelete,
  onPin,
  onEdit,
  onMarkRead,
  onViewReaders,
  onPublishNow,
}) => {
  const isExpanded = expandedId === ann.id;
  const priorityCfg = PRIORITY_CONFIG[ann.priority] || PRIORITY_CONFIG.NORMAL;
  const statusCfg = STATUS_CONFIG[ann.status] || STATUS_CONFIG.PUBLISHED;
  const roles =
    typeof ann.targetRoles === 'string'
      ? ann.targetRoles.split(',').filter(Boolean)
      : ann.targetRoles || [];

  return (
    <div
      className={`relative bg-white rounded-2xl shadow-sm border overflow-hidden transition-all duration-200 hover:shadow-md ${
        ann.isPinned
          ? 'border-amber-400 ring-2 ring-amber-100'
          : 'border-[#DDD7F3] hover:border-[#C4B5FD]'
      }`}
    >
      <div className={`w-1.5 absolute left-0 top-0 bottom-0 ${priorityCfg.dot}`} />
      <div className="p-5 sm:p-6 pl-6 sm:pl-7">
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {ann.isPinned && <Pin className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />}
              <h4 className="font-extrabold text-base sm:text-lg text-slate-800 leading-tight">
                {ann.title}
              </h4>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-lg text-slate-600">
                <Clock className="w-3.5 h-3.5" />
                {new Date(ann.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className={`px-2.5 py-1 rounded-lg ${statusCfg.bg} ${statusCfg.color}`}>
                {statusCfg.label}
              </span>
              {ann.status === 'SCHEDULED' && ann.scheduledAt && (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EDE9FE] text-[#5B21B6] border border-[#C4B5FD]">
                  <CalendarClock className="w-3.5 h-3.5" />
                  Publishes: {formatScheduleTime(ann.scheduledAt)}
                </span>
              )}
              <span
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border ${priorityCfg.bg} ${priorityCfg.color}`}
              >
                <priorityCfg.icon className="w-3.5 h-3.5" />
                {priorityCfg.label}
              </span>
            </div>
          </div>

          {isManagement && (
            <div className="flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-xl border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => onPin(ann.id)}
                title={ann.isPinned ? 'Unpin' : 'Pin to top'}
                className="p-2 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-white transition-all cursor-pointer"
              >
                {ann.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => onEdit(ann)}
                title="Edit"
                className="p-2 rounded-lg text-slate-400 hover:text-[#6D28D9] hover:bg-white transition-all cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <div className="w-px h-4 bg-slate-200 mx-0.5" />
              <button
                type="button"
                onClick={() => onDelete(ann.id)}
                title="Delete"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap mb-3.5">
          <span className="text-xs font-bold text-slate-400">Target:</span>
          {roles.map((r: string) => (
            <span
              key={r}
              className="text-[11px] font-bold px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-md"
            >
              {r}
            </span>
          ))}
          {ann.targetClass && (
            <span className="text-[11px] font-bold px-2.5 py-0.5 bg-[#F5F3FF] text-[#5B21B6] rounded-md border border-[#DDD6FE]">
              Class: {ann.targetClass}
            </span>
          )}
        </div>

        <div
          className={`bg-[#F8FAFC] rounded-xl p-4 border border-slate-200/80 ${
            isExpanded ? '' : 'max-h-32 overflow-hidden relative'
          }`}
        >
          {ann.image && (
            <img
              src={ann.image}
              alt={ann.title}
              className="w-full max-h-64 object-contain rounded-xl mb-3 bg-white border border-slate-200"
            />
          )}
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line font-medium">
            {ann.content}
          </p>
          {!isExpanded && (
            <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#F8FAFC] to-transparent pointer-events-none" />
          )}
        </div>

        <div className="flex items-center justify-between mt-4">
          <button
            type="button"
            onClick={() => {
              setExpandedId(isExpanded ? null : ann.id);
              if (!ann.hasRead) onMarkRead(ann.id);
            }}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#5B21B6] hover:text-[#4C1D95] bg-[#F5F3FF] hover:bg-[#EDE9FE] px-3.5 py-2 rounded-xl border border-[#DDD6FE] transition-colors cursor-pointer"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="w-4 h-4" /> Collapse
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" /> Read Full Circular
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            {isManagement && ann.status === 'SCHEDULED' && (
              <button
                type="button"
                onClick={() => onPublishNow(ann)}
                className="flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Publish Now
              </button>
            )}
            {isManagement && (
              <button
                type="button"
                onClick={() => onViewReaders(ann.id)}
                className="flex items-center gap-1.5 text-xs font-bold text-[#5B21B6] bg-[#F5F3FF] px-3 py-1.5 rounded-lg border border-[#DDD6FE] hover:bg-[#EDE9FE] transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                {ann.readCount || 0} Views
              </button>
            )}
            {ann.hasRead && (
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                <CheckCircle className="w-4 h-4" /> Read
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementsPage;

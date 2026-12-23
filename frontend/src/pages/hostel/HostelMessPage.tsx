import React, { useEffect, useMemo, useState } from 'react';
import {
  UtensilsCrossed,
  QrCode,
  Users,
  Clock,
  RefreshCw,
  Search,
  Printer,
  ShieldCheck,
  ShieldOff,
  CheckCircle2,
  Sparkles,
  Download,
  CalendarDays,
  Save,
  Activity,
  ScanLine,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { HostelNav } from './HostelNav';
import api from '../../api/axios';
import { SCHOOL_SHORT_NAME } from '../../config/branding';

type TabKey = 'live' | 'plans' | 'timings' | 'qr-cards' | 'menu';

const WEEK_DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;
const MEAL_ORDER = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'] as const;

const MEAL_LABELS: Record<string, { label: string; color: string; bg: string; border: string }> = {
  BREAKFAST: { label: 'Breakfast', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  LUNCH: { label: 'Lunch', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  SNACKS: { label: 'Evening Snacks', color: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200' },
  DINNER: { label: 'Dinner', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' },
};

const PLAN_BADGES: Record<string, string> = {
  FULL_BOARD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LUNCH_ONLY: 'bg-amber-50 text-amber-700 border-amber-200',
  NONE: 'bg-slate-100 text-slate-500 border-slate-200',
};

const MEAL_ICONS = {
  BREAKFAST: '☀️',
  LUNCH: '☕',
  SNACKS: '🍎',
  DINNER: '☾',
} as const;

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const HostelMessPage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('live');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [weeklyMenu, setWeeklyMenu] = useState<Record<string, { items: string; specialNotes: string }>>({});
  const [todayDay, setTodayDay] = useState<string>('');
  const [savingMenu, setSavingMenu] = useState(false);

  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [entryMealFilter, setEntryMealFilter] = useState('ALL');
  const [planSearch, setPlanSearch] = useState('');
  const [planClassFilter, setPlanClassFilter] = useState('');
  const [planTypeFilter, setPlanTypeFilter] = useState('ALL');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [plansError, setPlansError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statsRes, entriesRes, plansRes, sessionsRes, classesRes, menuRes] = await Promise.all([
        api.get('/api/hostel/mess/stats/today').catch(() => null),
        api.get('/api/hostel/mess/entries', {
          params: { date: entryDate, mealType: entryMealFilter === 'ALL' ? undefined : entryMealFilter },
        }).catch(() => null),
        api.get('/api/hostel/mess/plans').catch((err) => {
          const msg = err?.response?.data?.message || err?.message || 'Failed to load mess plans';
          setPlansError(msg);
          toast.error(msg);
          return null;
        }),
        api.get('/api/hostel/mess/sessions').catch(() => null),
        api.get('/api/classes').catch(() => null),
        api.get('/api/hostel/menu/weekly').catch(() => null),
      ]);
      setStats(unwrap(statsRes) || null);
      const entryData = unwrap(entriesRes);
      setEntries(Array.isArray(entryData) ? entryData : []);
      if (plansRes) {
        setPlansError(null);
        const planData = unwrap(plansRes);
        setPlans(Array.isArray(planData) ? planData : []);
      }
      const sessData = unwrap(sessionsRes);
      setSessions(Array.isArray(sessData) ? sessData : []);
      const clsData = unwrap(classesRes);
      setClasses(Array.isArray(clsData) ? clsData : []);
      const menuPayload = unwrap(menuRes);
      if (menuPayload?.today) setTodayDay(menuPayload.today);
      if (Array.isArray(menuPayload?.menu)) {
        const map: Record<string, { items: string; specialNotes: string }> = {};
        for (const row of menuPayload.menu) {
          map[`${row.dayOfWeek}__${row.mealType}`] = {
            items: row.items || '',
            specialNotes: row.specialNotes || '',
          };
        }
        setWeeklyMenu(map);
      }
    } catch {
      toast.error('Failed to load mess data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryDate, entryMealFilter]);

  const filteredPlans = useMemo(() => {
    const q = planSearch.trim().toLowerCase();
    return plans.filter((p) => {
      if (planClassFilter && p.classId !== planClassFilter) return false;
      if (planTypeFilter !== 'ALL' && p.planType !== planTypeFilter) return false;
      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.rollNo || '').toLowerCase().includes(q) ||
        String(p.qrToken || '').toLowerCase().includes(q)
      );
    });
  }, [plans, planSearch, planClassFilter, planTypeFilter]);

  const qrEligibleStudents = useMemo(
    () => filteredPlans.filter((p) => p.qrToken && p.planType !== 'NONE'),
    [filteredPlans],
  );

  const handleBulkAssign = async () => {
    setBulkBusy(true);
    try {
      const res = await api.post('/api/hostel/mess/plans/bulk-hostelers');
      toast.success(res.data?.message || 'Hostel students assigned!');
      loadAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Bulk assign failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleUpdatePlan = async (studentId: string, updates: { planType?: string; isActive?: boolean; regenerateQr?: boolean }) => {
    try {
      const existing = plans.find((p) => p.studentId === studentId);
      const nextPlanType = updates.planType ?? existing?.planType ?? 'FULL_BOARD';
      await api.put(`/api/hostel/mess/plans/${studentId}`, {
        planType: nextPlanType,
        isActive: updates.isActive ?? (nextPlanType !== 'NONE'),
        regenerateQr: updates.regenerateQr || false,
      });
      toast.success(updates.regenerateQr ? 'New QR token generated' : 'Mess plan updated');
      loadAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to update mess plan');
    }
  };

  const handleSaveWeeklyMenu = async () => {
    setSavingMenu(true);
    try {
      const entriesPayload: any[] = [];
      for (const d of WEEK_DAYS) {
        for (const m of MEAL_ORDER) {
          const val = weeklyMenu[`${d}__${m}`] || { items: '', specialNotes: '' };
          entriesPayload.push({
            dayOfWeek: d,
            mealType: m,
            items: val.items,
            specialNotes: val.specialNotes,
          });
        }
      }
      await api.put('/api/hostel/menu/weekly', { entries: entriesPayload });
      toast.success('Weekly mess menu saved!');
      loadAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to save weekly menu');
    } finally {
      setSavingMenu(false);
    }
  };

  const handleSaveSession = async (session: any) => {
    try {
      await api.put(`/api/hostel/mess/sessions/${session.id}`, {
        label: session.label,
        startTime: session.startTime,
        endTime: session.endTime,
        isActive: session.isActive,
      });
      toast.success(`${session.label} timing saved`);
      loadAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to update timing');
    }
  };

  const handlePrintQrCards = () => {
    const container = document.getElementById('printable-mess-qr-sheet');
    if (!container) {
      toast.error('No QR cards available to print');
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      toast.error('Unable to open print preview');
      return;
    }

    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Mess QR Cards</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: #fff; color: #0f172a; }
    .qr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .qr-card { border: 2px solid #0f172a; border-radius: 14px; padding: 12px 10px; display: flex; flex-direction: column; align-items: center; text-align: center; break-inside: avoid; page-break-inside: avoid; background: #fff; }
    .qr-school { font-size: 9px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; color: #0E2666; }
    .qr-box { margin: 8px 0; padding: 6px; border: 1px solid #cbd5e1; border-radius: 10px; display: inline-flex; background: #fff; }
    .qr-box svg { width: 112px; height: 112px; display: block; }
    .qr-name { font-size: 11px; font-weight: 800; color: #0f172a; margin-top: 2px; line-height: 1.25; }
    .qr-meta { font-size: 9.5px; font-weight: 700; color: #475569; margin-top: 2px; }
    .qr-badge { margin-top: 6px; padding: 2px 8px; border-radius: 999px; font-size: 8.5px; font-weight: 900; border: 1px solid #a7f3d0; background: #ecfdf5; color: #047857; }
    .qr-badge.lunch { border-color: #fde68a; background: #fffbeb; color: #b45309; }
    .qr-token { margin-top: 4px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 8.5px; font-weight: 700; color: #64748b; }
  </style>
</head>
<body>
  <div class="qr-grid">${Array.from(container.querySelectorAll('[data-qr-card="true"]'))
    .map((el) => {
      const svg = el.querySelector('svg')?.outerHTML || '';
      const school = el.getAttribute('data-school') || '';
      const name = el.getAttribute('data-name') || '';
      const meta = el.getAttribute('data-meta') || '';
      const plan = el.getAttribute('data-plan') || '';
      const token = el.getAttribute('data-token') || '';
      const isLunch = plan.includes('LUNCH');
      return `<div class="qr-card">
        <div class="qr-school">${school}</div>
        <div class="qr-box">${svg}</div>
        <div class="qr-name">${name}</div>
        <div class="qr-meta">${meta}</div>
        <span class="qr-badge ${isLunch ? 'lunch' : ''}">${plan}</span>
        <div class="qr-token">${token}</div>
      </div>`;
    })
    .join('')}</div>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1000);
      }
    }, 250);
  };

  const handleExportEntriesCsv = () => {
    if (entries.length === 0) {
      toast.error('No meal entries to export');
      return;
    }
    const headers = ['Date', 'Meal', 'Student Name', 'Roll No', 'Class', 'Plan', 'Source', 'Time'];
    const rows = entries.map((e) => [
      e.date,
      e.mealType,
      `"${String(e.studentName || '').replace(/"/g, '""')}"`,
      e.rollNo || '',
      e.className || '',
      e.planType || '',
      e.source || 'QR',
      new Date(e.scannedAt).toLocaleTimeString(),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mess-entries-${entryDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f5f7fc] text-slate-800 pb-20">
      <div className="print:hidden">
        <PageHeader
          title="Smart QR Mess Management"
          icon={<UtensilsCrossed className="w-5 h-5" />}
          action={
            <button
              type="button"
              onClick={loadAll}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          }
        />
        <HostelNav />
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        {/* Sub-Tabs */}
        <div className="print:hidden flex flex-wrap items-center gap-1.5 bg-white/90 backdrop-blur-xl p-2 rounded-2xl border border-slate-200/80 shadow-[0_8px_28px_rgba(15,23,42,0.06)]">
          {[
            { key: 'live', label: 'Live Dashboard', icon: UtensilsCrossed },
            { key: 'plans', label: 'Mess Plans & QR Tokens', icon: Users },
            { key: 'timings', label: 'Meal Timings', icon: Clock },
            { key: 'menu', label: 'Weekly Menu', icon: CalendarDays },
            { key: 'qr-cards', label: 'Printable QR Cards', icon: QrCode },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key as TabKey)}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                tab === key
                  ? 'bg-gradient-to-r from-[#122e78] to-[#0b1f54] text-white shadow-lg shadow-blue-950/20'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: LIVE DASHBOARD */}
        {tab === 'live' && (
          <div className="space-y-5">
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102d76] via-[#0d286d] to-[#07173e] px-5 py-5 sm:px-7 sm:py-6 shadow-[0_18px_45px_rgba(13,40,109,0.22)]">
              <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-300/10 blur-2xl" />
              <div className="absolute right-1/4 -bottom-28 h-52 w-52 rounded-full bg-indigo-400/15 blur-2xl" />
              <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-cyan-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Operations live
                  </div>
                  <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl">Today’s meal service at a glance</h2>
                  <p className="mt-1 text-sm font-medium text-blue-100/75">Track QR scans, service progress and every student meal in real time.</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                    <div className="text-[10px] font-black uppercase tracking-wider text-blue-100/70">Scans today</div>
                    <div className="mt-0.5 text-2xl font-black text-white">{Object.values(stats?.counts || {}).reduce((sum: number, count: any) => sum + Number(count || 0), 0)}</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur-sm">
                    <div className="text-[10px] font-black uppercase tracking-wider text-blue-100/70">Active service</div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-black text-white"><Activity className="h-3.5 w-3.5 text-emerald-300" />{stats?.activeMeal ? MEAL_LABELS[stats.activeMeal]?.label || stats.activeMeal : 'Standby'}</div>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'] as const).map((meal) => {
                const meta = MEAL_LABELS[meal];
                const served = stats?.counts?.[meal] ?? 0;
                const eligible = stats?.eligible?.[meal] ?? 0;
                const isNow = stats?.activeMeal === meal;
                const percentage = eligible > 0 ? Math.min(100, Math.round((served / eligible) * 100)) : 0;
                return (
                  <div
                    key={meal}
                    className={`group relative overflow-hidden bg-white rounded-2xl border p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(15,23,42,0.09)] ${
                      isNow ? 'border-emerald-400 ring-4 ring-emerald-100/70' : 'border-slate-200/90'
                    }`}
                  >
                    <div className={`absolute right-0 top-0 h-20 w-20 -translate-y-7 translate-x-7 rounded-full ${meta.bg} opacity-70 transition-transform group-hover:scale-125`} />
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-base shadow-inner">{MEAL_ICONS[meal]}</span>
                        <span className={`text-[10px] font-black uppercase tracking-wider ${meta.color}`}>{meta.label}</span>
                      </div>
                      {isNow && (
                        <span className="relative inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          LIVE
                        </span>
                      )}
                    </div>
                    <p className="relative mt-4 text-3xl font-black tracking-tight text-slate-900">
                      {served}
                      <span className="text-sm font-bold text-slate-400 ml-1">of {eligible}</span>
                    </p>
                    <div className="mt-1 text-[11px] font-bold text-slate-400">students served <span className="text-slate-600">· {percentage}%</span></div>
                    <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-[0_10px_30px_rgba(15,23,42,0.06)] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-blue-100 text-[#15377e]"><ScanLine className="h-5 w-5" /></div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Daily Meal Scan Log</h3>
                    <p className="text-xs font-medium text-slate-500">Live records scanned via Mess Supervisor app</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none focus:border-indigo-300 focus:bg-white"
                  />
                  <select
                    value={entryMealFilter}
                    onChange={(e) => setEntryMealFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 outline-none focus:border-indigo-300 focus:bg-white"
                  >
                    <option value="ALL">All Meals</option>
                    <option value="BREAKFAST">Breakfast</option>
                    <option value="LUNCH">Lunch</option>
                    <option value="SNACKS">Evening Snacks</option>
                    <option value="DINNER">Dinner</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleExportEntriesCsv}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer transition-all"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-slate-500 uppercase font-black tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Meal</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-semibold">
                          No meal entries recorded for {entryDate}.
                        </td>
                      </tr>
                    ) : (
                      entries.map((e) => {
                        const meta = MEAL_LABELS[e.mealType] || MEAL_LABELS.LUNCH;
                        return (
                          <tr key={e.id} className="group transition-colors hover:bg-indigo-50/35">
                            <td className="px-4 py-3.5">
                              <div className="font-black text-slate-900">{e.studentName}</div>
                              <div className="text-[11px] text-slate-400 font-semibold">{e.rollNo}</div>
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-600">{e.className || '—'}</td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${meta.bg} ${meta.color} ${meta.border}`}>
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${PLAN_BADGES[e.planType] || PLAN_BADGES.NONE}`}>
                                {String(e.planType || '').replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-500">{e.source}</td>
                            <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-700">
                              {new Date(e.scannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MESS PLANS & QR TOKENS */}
        {tab === 'plans' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative min-w-[220px] flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={planSearch}
                    onChange={(e) => setPlanSearch(e.target.value)}
                    placeholder="Search student, roll no, QR token..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:bg-white outline-none"
                  />
                </div>
                <select
                  value={planClassFilter}
                  onChange={(e) => setPlanClassFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <option value="">All Classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}-{c.section}</option>
                  ))}
                </select>
                <select
                  value={planTypeFilter}
                  onChange={(e) => setPlanTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <option value="ALL">All Plans</option>
                  <option value="FULL_BOARD">Full Board</option>
                  <option value="LUNCH_ONLY">Lunch Only</option>
                  <option value="NONE">No Plan</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleBulkAssign}
                disabled={bulkBusy}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{bulkBusy ? 'Assigning...' : '1-Click Assign All Hostelers'}</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-black">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Class / Hostel</th>
                      <th className="px-4 py-3">Mess Plan</th>
                      <th className="px-4 py-3">QR Token</th>
                      <th className="px-4 py-3">Card Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPlans.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-12 text-center">
                          <p className="text-sm font-black text-slate-600">
                            {plansError
                              ? `Error: ${plansError}`
                              : plans.length === 0
                                ? 'No students loaded from the server.'
                                : 'No students match the selected class / plan filter.'}
                          </p>
                          {(planClassFilter || planTypeFilter !== 'ALL' || planSearch) && (
                            <button
                              type="button"
                              onClick={() => {
                                setPlanClassFilter('');
                                setPlanTypeFilter('ALL');
                                setPlanSearch('');
                              }}
                              className="mt-3 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer"
                            >
                              Reset Filters (Show All Students)
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredPlans.slice(0, 200).map((row) => (
                      <tr key={row.studentId} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="font-black text-slate-900">{row.name}</div>
                          <div className="text-[11px] text-slate-400 font-semibold">{row.rollNo}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-700">{row.className}</div>
                          {row.isHosteler && (
                            <span className="text-[10px] font-bold text-indigo-600">
                              {row.hostelName} • Rm {row.roomNumber}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={row.planType}
                            onChange={(e) => handleUpdatePlan(row.studentId, { planType: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-extrabold bg-white text-slate-800"
                          >
                            <option value="NONE">NONE</option>
                            <option value="LUNCH_ONLY">LUNCH ONLY</option>
                            <option value="FULL_BOARD">FULL BOARD</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] font-bold text-indigo-700">
                          {row.qrToken || <span className="text-slate-300">Not generated</span>}
                        </td>
                        <td className="px-4 py-3">
                          {row.planType === 'NONE' ? (
                            <span className="text-[10px] font-bold text-slate-400">—</span>
                          ) : row.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                              <ShieldCheck className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black">
                              <ShieldOff className="w-3 h-3" /> Blocked
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {row.planType !== 'NONE' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleUpdatePlan(row.studentId, { isActive: !row.isActive })}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                                  row.isActive
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                }`}
                              >
                                {row.isActive ? 'Block Card' : 'Unblock'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdatePlan(row.studentId, { regenerateQr: true })}
                                className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                              >
                                New QR
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MEAL TIMINGS */}
        {tab === 'timings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sessions.map((s) => {
              const meta = MEAL_LABELS[s.mealType] || MEAL_LABELS.LUNCH;
              return (
                <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`px-3 py-1 rounded-full text-xs font-black border ${meta.bg} ${meta.color} ${meta.border}`}>
                      {s.mealType}
                    </span>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(s.isActive)}
                        onChange={(e) =>
                          setSessions((prev) =>
                            prev.map((x) => (x.id === s.id ? { ...x, isActive: e.target.checked } : x)),
                          )
                        }
                        className="w-4 h-4 accent-emerald-600"
                      />
                      Active
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Start Time (IST)</label>
                      <input
                        type="time"
                        value={s.startTime}
                        onChange={(e) =>
                          setSessions((prev) =>
                            prev.map((x) => (x.id === s.id ? { ...x, startTime: e.target.value } : x)),
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">End Time (IST)</label>
                      <input
                        type="time"
                        value={s.endTime}
                        onChange={(e) =>
                          setSessions((prev) =>
                            prev.map((x) => (x.id === s.id ? { ...x, endTime: e.target.value } : x)),
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveSession(s)}
                    className="w-full py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#081742] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Save {s.label} Timing
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 5: WEEKLY MESS MENU */}
        {tab === 'menu' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">Weekly Recurring Mess Menu</h3>
                <p className="text-xs font-semibold text-slate-500">
                  Set once for Monday–Sunday. Students see today&apos;s menu highlighted inside My Hostel.
                </p>
              </div>
              <button
                type="button"
                disabled={savingMenu}
                onClick={handleSaveWeeklyMenu}
                className="px-4 py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#081742] disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {savingMenu ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Weekly Menu</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3 w-36">Day</th>
                    {MEAL_ORDER.map((m) => (
                      <th key={m} className="px-3 py-3">{MEAL_LABELS[m].label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {WEEK_DAYS.map((day) => {
                    const isToday = todayDay === day;
                    return (
                      <tr key={day} className={isToday ? 'bg-indigo-50/40' : 'hover:bg-slate-50/60'}>
                        <td className="px-4 py-3 align-top">
                          <div className="text-xs font-black text-slate-900">{day.charAt(0) + day.slice(1).toLowerCase()}</div>
                          {isToday && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-black">
                              TODAY
                            </span>
                          )}
                        </td>
                        {MEAL_ORDER.map((meal) => {
                          const key = `${day}__${meal}`;
                          const cell = weeklyMenu[key] || { items: '', specialNotes: '' };
                          return (
                            <td key={key} className="px-2.5 py-2.5 align-top">
                              <textarea
                                rows={2}
                                value={cell.items}
                                onChange={(e) =>
                                  setWeeklyMenu((prev) => ({
                                    ...prev,
                                    [key]: { ...cell, items: e.target.value },
                                  }))
                                }
                                placeholder={`Enter ${MEAL_LABELS[meal].label.toLowerCase()} items...`}
                                className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-400 resize-none"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PRINTABLE MESS QR CARDS */}
        {tab === 'qr-cards' && (
          <div className="space-y-4">
            <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={planClassFilter}
                  onChange={(e) => setPlanClassFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <option value="">All Classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}-{c.section}</option>
                  ))}
                </select>
                <span className="text-xs font-bold text-slate-500">
                  {qrEligibleStudents.length} Active Mess QR Cards ready to print
                </span>
              </div>
              <button
                type="button"
                onClick={handlePrintQrCards}
                className="px-4 py-2 rounded-xl bg-[#0E2666] hover:bg-[#081742] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print QR Cards Sheet
              </button>
            </div>

            {qrEligibleStudents.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400 font-semibold text-sm">
                No active Mess QR cards found. Go to &ldquo;Mess Plans &amp; QR Tokens&rdquo; and assign plans first.
              </div>
            ) : (
              <div id="printable-mess-qr-sheet" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {qrEligibleStudents.map((st) => (
                  <div
                    key={st.studentId}
                    data-qr-card="true"
                    data-school={`${SCHOOL_SHORT_NAME} • MESS CARD`}
                    data-name={st.name}
                    data-meta={`${st.className} • ${st.rollNo}`}
                    data-plan={String(st.planType).replace('_', ' ')}
                    data-token={st.qrToken}
                    className="bg-white rounded-2xl border-2 border-slate-800 p-4 flex flex-col items-center text-center break-inside-avoid"
                  >
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#0E2666]">
                      {SCHOOL_SHORT_NAME} • MESS CARD
                    </div>
                    <div className="my-3 p-2 bg-white border border-slate-200 rounded-xl">
                      <QRCodeSVG value={st.qrToken} size={112} level="M" />
                    </div>
                    <div className="text-xs font-black text-slate-900 leading-tight line-clamp-1">{st.name}</div>
                    <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                      {st.className} • {st.rollNo}
                    </div>
                    <span className={`mt-2 px-2 py-0.5 rounded-full text-[9px] font-black border ${PLAN_BADGES[st.planType] || PLAN_BADGES.NONE}`}>
                      {String(st.planType).replace('_', ' ')}
                    </span>
                    <div className="mt-1 font-mono text-[9px] font-bold text-slate-400">{st.qrToken}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HostelMessPage;

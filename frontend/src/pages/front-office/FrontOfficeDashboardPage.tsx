import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  RefreshCw,
  Mailbox,
  MessageSquareWarning,
  PhoneCall,
  Settings,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface RecentEnquiry {
  id: string;
  studentName: string;
  phone: string | null;
  enquiryType: string | null;
  status: string;
  nextFollowUpDate: string | null;
  createdAt: string;
}

interface DashboardData {
  enquiries: { total: number; new: number; today: number; converted: number; followUpsDueToday: number };
  calls: { today: number; total: number };
  postal: { receivedThisMonth: number; dispatchedThisMonth: number };
  complaints: { open: number; resolved: number };
  visitors: { inside: number; today: number };
  recentEnquiries: RecentEnquiry[];
}

const STATUS_STYLES: Record<string, string> = {
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  CONTACTED: 'bg-amber-50 text-amber-700 border-amber-200',
  VISITED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  CONVERTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

interface ModuleCard {
  title: string;
  description: string;
  route: string;
  icon: React.ElementType;
  gradient: string;
  shadow: string;
}

const MODULES: ModuleCard[] = [
  {
    title: 'Admission Enquiry',
    description: 'Capture enquiries, follow-ups & conversions',
    route: '/front-office/enquiries',
    icon: UserPlus,
    gradient: 'from-sky-500 via-blue-500 to-cyan-400',
    shadow: 'shadow-blue-500/30',
  },
  {
    title: 'Visitor Book',
    description: 'Front-desk check-in & check-out register',
    route: '/front-office/visitors',
    icon: ShieldCheck,
    gradient: 'from-emerald-500 via-teal-500 to-green-400',
    shadow: 'shadow-emerald-500/30',
  },
  {
    title: 'Phone Call Log',
    description: 'Incoming, outgoing & missed call records',
    route: '/front-office/calls',
    icon: PhoneCall,
    gradient: 'from-violet-600 via-purple-600 to-indigo-500',
    shadow: 'shadow-purple-500/30',
  },
  {
    title: 'Postal Register',
    description: 'Inward receive & outward dispatch documents',
    route: '/front-office/postal?tab=RECEIVE',
    icon: Mailbox,
    gradient: 'from-rose-500 via-orange-500 to-amber-400',
    shadow: 'shadow-orange-500/30',
  },
  {
    title: 'Complaint Register',
    description: 'Log, assign & resolve complaints',
    route: '/front-office/complaints',
    icon: MessageSquareWarning,
    gradient: 'from-amber-500 via-yellow-500 to-orange-400',
    shadow: 'shadow-amber-500/30',
  },
  {
    title: 'Front Office Setup',
    description: 'Enquiry types & visitor purposes',
    route: '/front-office/setup',
    icon: Settings,
    gradient: 'from-slate-600 via-slate-700 to-slate-800',
    shadow: 'shadow-slate-500/30',
  },
];

export const FrontOfficeDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/front-office/dashboard');
      setData(res?.data ?? null);
    } catch {
      toast.error('Failed to load front office dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kpis = [
    {
      label: 'Admission Enquiries',
      value: data?.enquiries.total ?? 0,
      sub: `${data?.enquiries.new ?? 0} new · ${data?.enquiries.converted ?? 0} converted`,
      icon: ClipboardList,
      tone: 'from-sky-500 to-blue-600',
      route: '/front-office/enquiries',
    },
    {
      label: 'Visitors Inside',
      value: data?.visitors.inside ?? 0,
      sub: `${data?.visitors.today ?? 0} today`,
      icon: ShieldCheck,
      tone: 'from-emerald-500 to-teal-600',
      route: '/front-office/visitors',
    },
    {
      label: 'Calls Today',
      value: data?.calls.today ?? 0,
      sub: `${data?.calls.total ?? 0} total logged`,
      icon: PhoneCall,
      tone: 'from-violet-500 to-purple-600',
      route: '/front-office/calls',
    },
    {
      label: 'Open Complaints',
      value: data?.complaints.open ?? 0,
      sub: `${data?.complaints.resolved ?? 0} resolved`,
      icon: MessageSquareWarning,
      tone: 'from-rose-500 to-orange-500',
      route: '/front-office/complaints',
    },
  ];

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Front Office Management"
        icon={<Building2 className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      <div className="p-4 sm:p-6 space-y-6">
        {/* Clickable KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => navigate(k.route)}
                className="group text-left relative bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 hover:shadow-lg hover:-translate-y-0.5 transition-all p-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.12)] overflow-hidden cursor-pointer"
              >
                <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br ${k.tone} opacity-10 group-hover:opacity-20 transition-opacity`} />
                <div className="relative flex items-start justify-between">
                  <div>
                    <div className="text-3xl font-black text-slate-900 leading-none">{k.value}</div>
                    <div className="text-xs font-bold text-slate-600 mt-2">{k.label}</div>
                    <div className="text-[11px] font-semibold text-slate-400 mt-0.5">{k.sub}</div>
                  </div>
                  <div className={`p-2.5 rounded-xl bg-gradient-to-br ${k.tone} text-white shadow-lg group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Clickable Secondary stats strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate('/front-office/enquiries?followUp=today')}
            className="text-left bg-white rounded-2xl border border-slate-200/90 hover:border-amber-300 hover:shadow-md transition-all px-4 py-3 shadow-2xs flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <CalendarClock className="w-5 h-5 text-amber-500" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-none">
                  {data?.enquiries.followUpsDueToday ?? 0}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Follow-ups due today</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/front-office/postal?tab=RECEIVE')}
            className="text-left bg-white rounded-2xl border border-slate-200/90 hover:border-emerald-300 hover:shadow-md transition-all px-4 py-3 shadow-2xs flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Mailbox className="w-5 h-5 text-emerald-500" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-none">
                  {data?.postal.receivedThisMonth ?? 0}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Postal received this month</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/front-office/postal?tab=DISPATCH')}
            className="text-left bg-white rounded-2xl border border-slate-200/90 hover:border-sky-300 hover:shadow-md transition-all px-4 py-3 shadow-2xs flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <UserCheck className="w-5 h-5 text-sky-500" />
              <div>
                <div className="text-lg font-black text-slate-900 leading-none">
                  {data?.postal.dispatchedThisMonth ?? 0}
                </div>
                <div className="text-[11px] font-bold text-slate-500">Postal dispatched this month</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Module cards — balanced 3x2 grid */}
        <div>
          <h2 className="text-sm font-black text-slate-800 mb-3">Front Office Modules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.title}
                  type="button"
                  onClick={() => navigate(m.route)}
                  className="group relative bg-white rounded-3xl border border-slate-200/70 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.12)] hover:shadow-2xl hover:border-transparent transition-all duration-300 hover:-translate-y-1.5 cursor-pointer overflow-hidden text-left flex flex-col"
                >
                  <div className={`relative h-24 bg-gradient-to-br ${m.gradient} overflow-hidden`}>
                    <div className="absolute -top-10 -left-8 w-32 h-32 rounded-full bg-white/25 blur-2xl" />
                    <div className="absolute -bottom-12 -right-6 w-36 h-36 rounded-full bg-white/20 blur-2xl" />
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.6) 1px, transparent 1px)',
                        backgroundSize: '12px 12px',
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div
                        className={`relative p-3.5 rounded-[20px] bg-white/20 backdrop-blur-md border border-white/40 shadow-lg ${m.shadow} group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300`}
                      >
                        <Icon className="w-7 h-7 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]" strokeWidth={1.9} />
                      </div>
                    </div>
                    <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/20 backdrop-blur border border-white/40 flex items-center justify-center group-hover:bg-white transition-colors duration-300">
                      <ChevronRight className="w-4 h-4 text-white group-hover:text-slate-700 transition-all" />
                    </div>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col">
                    <h3 className="font-bold text-slate-800 text-[13px] leading-tight">{m.title}</h3>
                    <p className="mt-1 text-slate-500 text-[11px] font-medium leading-snug flex-1">{m.description}</p>
                    <div className={`mt-3 h-1 w-12 rounded-full bg-gradient-to-r ${m.gradient}`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent enquiries */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-black text-[#1E293B]">Recent Enquiries</span>
            <button
              type="button"
              onClick={() => navigate('/front-office/enquiries')}
              className="text-[11px] font-black text-[#0B63CE] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          {loading ? (
            <div className="py-10 text-center text-xs font-bold text-slate-400">Loading...</div>
          ) : !data?.recentEnquiries?.length ? (
            <div className="py-10 text-center space-y-1">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-500">No enquiries yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentEnquiries.map((e) => (
                <div key={e.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900 truncate">{e.studentName}</div>
                    <div className="text-[11px] text-slate-500">
                      {e.enquiryType || 'Enquiry'}
                      {e.phone ? ` · ${e.phone}` : ''} ·{' '}
                      {new Date(e.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-black shrink-0 ${
                      STATUS_STYLES[e.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {e.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FrontOfficeDashboardPage;

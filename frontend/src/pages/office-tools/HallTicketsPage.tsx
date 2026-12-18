import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  downloadHallTicketsPDF,
  type SchoolBrandingInfo,
  type TalentTestConfigData,
  type TalentTestRegistrationData,
} from './talentTestPdf';
import { filterAndSortRegistrations, groupRegistrationsByMode } from './talentTestFilterSort';
import { getSchoolBranding } from '../../config/branding';

const IndeterminateCheckbox: React.FC<{
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}> = ({ checked, indeterminate, onChange, className }) => {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate && !checked);
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className={
        className ||
        'w-4 h-4 rounded border-slate-300 accent-indigo-600 cursor-pointer shrink-0'
      }
    />
  );
};

const PaymentBadge: React.FC<{ status?: string }> = ({ status }) => {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
        <CheckCircle2 className="w-3 h-3" />
        Verified
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black uppercase">
        <XCircle className="w-3 h-3" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase">
      Pending
    </span>
  );
};

export const HallTicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId') || '1';

  const [config, setConfig] = useState<TalentTestConfigData>({
    id: eventId,
    title: 'Hall Tickets',
    registrationFee: 0,
    isFreeEvent: true,
  });
  const [school, setSchool] = useState<SchoolBrandingInfo>(() => {
    const b = getSchoolBranding();
    return { schoolName: b.schoolName, address: b.address };
  });
  const [registrations, setRegistrations] = useState<TalentTestRegistrationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [collapsedClasses, setCollapsedClasses] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await api.get(
        `/api/talent-test/events/${encodeURIComponent(eventId)}/registrations`
      );
      const payload = res?.data || {};
      setRegistrations(payload.registrations || []);
      const loadedCfg = payload.event || payload.config;
      if (loadedCfg) setConfig(loadedCfg);
      if (payload.school) setSchool(payload.school);
    } catch {
      toast.error('Failed to load hall tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  const passLabel = (config.passTitle || 'Hall Ticket').trim() || 'Hall Ticket';

  // Serial-wise (hall ticket ascending) so the class lists read naturally.
  const ordered = useMemo(
    () =>
      filterAndSortRegistrations(registrations, {
        searchTerm,
        classFilter: 'ALL',
        villageFilter: 'ALL',
        teacherFilter: 'ALL',
        paymentStatusFilter: 'ALL',
        sortBy: 'HALL_TICKET',
      }),
    [registrations, searchTerm]
  );

  const buckets = useMemo(
    () => groupRegistrationsByMode(ordered, 'CLASS', Number(config.registrationFee || 0)),
    [ordered, config.registrationFee]
  );

  const allVisibleIds = useMemo(() => ordered.map((r) => r.id), [ordered]);
  const selectedTargets = useMemo(
    () => ordered.filter((r) => selectedIds.has(r.id)),
    [ordered, selectedIds]
  );
  const allVisibleSelected = allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedIds.has(id));

  const toggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const toggleMany = (ids: string[], checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const toggleClassCollapse = (key: string) => {
    setCollapsedClasses((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const allClassesCollapsed = buckets.length > 0 && buckets.every((b) => collapsedClasses.has(b.groupKey));

  const toggleAllCollapse = () => {
    if (allClassesCollapsed) setCollapsedClasses(new Set());
    else setCollapsedClasses(new Set(buckets.map((b) => b.groupKey)));
  };

  const download = async (
    targets: TalentTestRegistrationData[],
    fileName: string,
    label: string
  ) => {
    if (targets.length === 0) {
      toast.error('Select at least one candidate');
      return;
    }
    setDownloading(true);
    const tId = toast.loading(`Generating ${targets.length} ${passLabel}(s)...`);
    try {
      await downloadHallTicketsPDF(targets, config, school, fileName);
      toast.success(`${label} downloaded (${targets.length})`, { id: tId });
    } catch {
      toast.error('Failed to generate hall tickets', { id: tId });
    } finally {
      setDownloading(false);
    }
  };

  const safeSlug = (config.slug || 'event').replace(/[^a-z0-9-_]/gi, '_');

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title={`${passLabel}s — ${config.title || 'Event'}`}
        icon={<Ticket className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/office-tools/ramanujan-talent-test')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Studio
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="p-4 md:p-5 space-y-4">
        {/* Summary + bulk controls */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={`Search ${passLabel} No, student, class or mobile...`}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
              />
            </div>
            <button
              type="button"
              onClick={toggleAllCollapse}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-extrabold transition cursor-pointer"
            >
              {allClassesCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              {allClassesCollapsed ? 'Expand All' : 'Collapse All'}
            </button>
            <button
              type="button"
              disabled={downloading || allVisibleIds.length === 0}
              onClick={() => toggleMany(allVisibleIds, !allVisibleSelected)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
            >
              {allVisibleSelected ? 'Unselect All' : 'Select All'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              Classes: {buckets.length}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
              Candidates: {ordered.length}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-50 border border-violet-200 text-violet-700">
              <Ticket className="w-3.5 h-3.5" />
              Selected: {selectedTargets.length}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center text-sm font-bold text-slate-500">
            Loading candidates...
          </div>
        ) : buckets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center">
            <p className="text-sm font-black text-slate-800">No candidates found</p>
            <p className="text-xs text-slate-500 mt-1">
              Register or enroll candidates first, then hall tickets appear here class-wise.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {buckets.map((bucket) => {
              const ids = bucket.items.map((i) => i.id);
              const allChecked = ids.every((id) => selectedIds.has(id));
              const someChecked = ids.some((id) => selectedIds.has(id));
              const isCollapsed = collapsedClasses.has(bucket.groupKey);

              return (
                <div
                  key={bucket.groupKey}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden"
                >
                  {/* Class header */}
                  <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-[#F8FAFF] border-b border-slate-200/80">
                    <button
                      type="button"
                      onClick={() => toggleClassCollapse(bucket.groupKey)}
                      className="inline-flex items-center gap-1.5 text-slate-500 hover:text-indigo-700 cursor-pointer"
                      title={isCollapsed ? 'Expand class' : 'Collapse class'}
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    <IndeterminateCheckbox
                      checked={allChecked}
                      indeterminate={someChecked}
                      onChange={(checked) => toggleMany(ids, checked)}
                      className="w-4 h-4 rounded border-slate-300 accent-indigo-600 cursor-pointer shrink-0"
                    />

                    <h3 className="text-sm font-black text-slate-900">{bucket.groupLabel}</h3>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                      {bucket.items.length}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                      Verified {bucket.verifiedCount}
                    </span>

                    <button
                      type="button"
                      disabled={downloading}
                      onClick={() =>
                        download(
                          bucket.items,
                          `${safeSlug}_${bucket.groupLabel.replace(/[^a-z0-9-_]+/gi, '_')}_HallTickets.pdf`,
                          `${bucket.groupLabel} ${passLabel}s`
                        )
                      }
                      className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-black transition cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Class {passLabel}s
                    </button>
                  </div>

                  {/* Candidates */}
                  {!isCollapsed && (
                    <ul className="divide-y divide-slate-100">
                      {bucket.items.map((reg) => (
                        <li
                          key={reg.id}
                          className="flex flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-indigo-50/40 transition"
                        >
                          <IndeterminateCheckbox
                            checked={selectedIds.has(reg.id)}
                            onChange={(checked) => toggleOne(reg.id, checked)}
                          />
                          <span className="font-mono font-black text-[11px] text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                            {reg.hallTicketNo}
                          </span>
                          <span className="text-xs font-black text-slate-900 min-w-[150px]">
                            {reg.studentName}
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">
                            S/O {reg.fatherName}
                          </span>
                          <PaymentBadge status={reg.paymentStatus} />
                          <span className="text-[11px] font-bold text-slate-600 ml-auto">
                            {reg.phone}
                          </span>
                          <button
                            type="button"
                            disabled={downloading}
                            onClick={() =>
                              download(
                                [reg],
                                `${passLabel.replace(/\s+/g, '')}_${reg.hallTicketNo}.pdf`,
                                `${passLabel} ${reg.hallTicketNo}`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold transition cursor-pointer disabled:opacity-60"
                            title={`Download ${passLabel} for ${reg.studentName}`}
                          >
                            <Download className="w-3 h-3" />
                            PDF
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Sticky selection action bar */}
        {selectedTargets.length > 0 && (
          <div className="sticky bottom-0 z-20 -mx-4 md:-mx-5 px-4 md:px-5 py-3 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-6px_20px_-8px_rgba(15,23,42,0.15)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-800 text-xs font-black">
                <Ticket className="w-3.5 h-3.5" />
                {selectedTargets.length} selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer hover:bg-slate-50"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() =>
                  download(
                    selectedTargets,
                    `${safeSlug}_${selectedTargets.length}_HallTickets.pdf`,
                    `Selected ${passLabel}s`
                  )
                }
                className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 text-white text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                Download Selected {passLabel}s ({selectedTargets.length})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HallTicketsPage;

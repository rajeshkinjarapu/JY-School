import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  GraduationCap,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import {
  downloadHallTicketsPDF,
  type SchoolBrandingInfo,
  type TalentTestConfigData,
  type TalentTestRegistrationData,
} from './talentTestPdf';

interface EligibleSchoolStudent {
  id: string;
  rollNo: string;
  name: string;
  fatherName: string;
  motherName: string;
  phone: string;
  rawClassName: string;
  section: string;
  classDisplay: string;
  eventClassLabel: string;
  dob: string;
  gender: string;
  address: string;
  photoUrl: string | null;
  classTeacherName: string;
  alreadyRegistered: boolean;
  existingHallTicketNo: string | null;
  existingPaymentStatus: string | null;
}

interface RefTeacherItem {
  id: string;
  employeeId?: string;
  name: string;
  specialization?: string;
}

interface ClassSummaryItem {
  label: string;
  total: number;
}

interface SchoolStudentEnrollModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  config: TalentTestConfigData;
  school: SchoolBrandingInfo;
  passLabel?: string;
  onEnrolledSuccess?: (newlyCreated: TalentTestRegistrationData[]) => void;
  asPage?: boolean;
}

type BulkPaymentMode = 'CASH' | 'FREE' | 'PENDING';

// Server-side page size — keeps the payload + first paint small and fast.
const PAGE_SIZE = 60;

export const SchoolStudentEnrollModal: React.FC<SchoolStudentEnrollModalProps> = ({
  open,
  onClose,
  eventId,
  config,
  school,
  passLabel = 'Hall Ticket',
  onEnrolledSuccess,
  asPage = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [students, setStudents] = useState<EligibleSchoolStudent[]>([]);
  const [referenceTeachers, setReferenceTeachers] = useState<RefTeacherItem[]>([]);
  const [classSummary, setClassSummary] = useState<ClassSummaryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [enrolledTotal, setEnrolledTotal] = useState(0);
  const [availableTotal, setAvailableTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [eligibleOnly, setEligibleOnly] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [paymentMode, setPaymentMode] = useState<BulkPaymentMode>(
    config.isFreeEvent || Number(config.registrationFee ?? 0) <= 0 ? 'FREE' : 'CASH'
  );
  const [selectedRefTeacher, setSelectedRefTeacher] = useState<string>('');
  const [enrolledBatch, setEnrolledBatch] = useState<TalentTestRegistrationData[]>([]);

  const hasEligibleClasses = useMemo(
    () => (config.classOptions || []).some((o) => /\d/.test(String(o))),
    [config.classOptions]
  );

  // Debounce the search box so we hit the server only after the user pauses typing.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 350);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // Reset session state whenever the modal is (re)opened.
  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set());
    setEnrolledBatch([]);
    setSearchTerm('');
    setDebouncedSearch('');
    setClassFilter('ALL');
    setEligibleOnly(true);
    setSelectedRefTeacher('');
    setPaymentMode(
      config.isFreeEvent || Number(config.registrationFee ?? 0) <= 0 ? 'FREE' : 'CASH'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, eventId]);

  // Fetch page 1 whenever the modal opens or the search / filters change.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get(
          `/api/talent-test/events/${encodeURIComponent(eventId)}/eligible-school-students`,
          {
            params: {
              page: 1,
              limit: PAGE_SIZE,
              q: debouncedSearch || undefined,
              class: classFilter,
              eligibleOnly: String(eligibleOnly),
            },
          }
        );
        if (cancelled) return;
        const d = res.data || {};
        setStudents(d.students || []);
        setReferenceTeachers(d.referenceTeachers || []);
        setClassSummary(d.classSummary || []);
        setTotal(d.total || 0);
        setEnrolledTotal(d.enrolledTotal || 0);
        setAvailableTotal(d.availableTotal || 0);
        setHasMore(Boolean(d.hasMore));
        setPage(1);
      } catch {
        if (!cancelled) toast.error('Failed to load school students list');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, eventId, debouncedSearch, classFilter, eligibleOnly]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const res: any = await api.get(
        `/api/talent-test/events/${encodeURIComponent(eventId)}/eligible-school-students`,
        {
          params: {
            page: nextPage,
            limit: PAGE_SIZE,
            q: debouncedSearch || undefined,
            class: classFilter,
            eligibleOnly: String(eligibleOnly),
          },
        }
      );
      const d = res.data || {};
      setStudents((prev) => [...prev, ...(d.students || [])]);
      setHasMore(Boolean(d.hasMore));
      setPage(nextPage);
    } catch {
      toast.error('Failed to load more students');
    } finally {
      setLoadingMore(false);
    }
  };

  const availableInList = useMemo(
    () => students.filter((s) => !s.alreadyRegistered),
    [students]
  );

  const allListSelected =
    availableInList.length > 0 && availableInList.every((s) => selectedIds.has(s.id));

  const toggleStudent = (student: EligibleSchoolStudent) => {
    if (student.alreadyRegistered || submitting) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(student.id)) next.delete(student.id);
      else next.add(student.id);
      return next;
    });
  };

  const toggleSelectAllList = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allListSelected) {
        availableInList.forEach((s) => next.delete(s.id));
      } else {
        availableInList.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const handleEnrollSubmit = async () => {
    if (selectedIds.size === 0) {
      toast.error('Please select at least one student');
      return;
    }
    try {
      setSubmitting(true);
      const res: any = await api.post(
        `/api/talent-test/events/${encodeURIComponent(eventId)}/enroll-school-students`,
        {
          studentIds: Array.from(selectedIds),
          paymentMode,
          referenceTeacher: selectedRefTeacher || undefined,
        }
      );
      const created: TalentTestRegistrationData[] = res.data?.registrations || [];
      toast.success(res.message || `${created.length} student(s) enrolled successfully!`);

      // Mark enrolled students inside the loaded list without losing context
      const createdByStudentId = new Map<string, TalentTestRegistrationData>();
      created.forEach((r: any) => {
        if (r.studentId) createdByStudentId.set(String(r.studentId), r);
      });
      setStudents((prev) =>
        prev.map((s) => {
          const matched = createdByStudentId.get(s.id);
          if (!matched) return s;
          return {
            ...s,
            alreadyRegistered: true,
            existingHallTicketNo: matched.hallTicketNo,
            existingPaymentStatus: matched.paymentStatus,
          };
        })
      );
      setEnrolledTotal((prev) => prev + created.length);
      setAvailableTotal((prev) => Math.max(0, prev - created.length));
      setSelectedIds(new Set());
      setEnrolledBatch(created);
      onEnrolledSuccess?.(created);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to enroll selected students');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const perStudentFee =
    config.isFreeEvent || paymentMode === 'FREE' ? 0 : Number(config.registrationFee ?? 50);
  const totalFee = perStudentFee * selectedIds.size;

  const cardContent = (
      <div className={asPage ? 'w-full h-full flex-1 min-h-0 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden' : 'bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden'}>
        {/* Top Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#EEF2FF] via-white to-[#ECFDF5] border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                Enroll School Students (1-Click Auto-Fill)
              </h3>
              <p className="text-xs font-semibold text-slate-500 truncate">
                {config.title} · Select students from school roster to issue {passLabel}s immediately
              </p>
            </div>
          </div>
            {!asPage && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
        </div>

        {/* Immediate Post-Enroll Success & Bulk PDF Banner */}
        {enrolledBatch.length > 0 && (
          <div className="px-5 py-3 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-xs sm:text-sm font-black">
                {enrolledBatch.length} {passLabel}(s) generated successfully!
              </span>
            </div>
            <button
              type="button"
              onClick={() => downloadHallTicketsPDF(enrolledBatch, config, school)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              Download {enrolledBatch.length} {passLabel}s PDF
            </button>
          </div>
        )}

        {/* Filters & Selection Controls */}
        <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student name, roll no, father name, or phone..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 shadow-2xs"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 cursor-pointer outline-none focus:border-indigo-500 shadow-2xs"
            >
              <option value="ALL">All Matching Classes</option>
              {classSummary.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label} ({c.total})
                </option>
              ))}
            </select>

            {hasEligibleClasses && (
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer select-none shadow-2xs">
                <input
                  type="checkbox"
                  checked={eligibleOnly}
                  onChange={(e) => {
                    setEligibleOnly(e.target.checked);
                    setClassFilter('ALL');
                  }}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Event Classes Only</span>
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-600 font-bold">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                Showing {students.length} of {total} students ·{' '}
                <span className="text-emerald-700">{enrolledTotal} already enrolled</span> ·{' '}
                <span className="text-indigo-700">{availableTotal} available</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={availableInList.length === 0 || submitting}
                onClick={toggleSelectAllList}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
              >
                <UserCheck className="w-3.5 h-3.5" />
                {allListSelected
                  ? `Unselect Loaded (${availableInList.length})`
                  : `Select All Loaded (${availableInList.length})`}
              </button>
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold cursor-pointer"
                >
                  Clear ({selectedIds.size})
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Student List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-white">
          {loading ? (
            <div className="py-16 text-center space-y-2.5">
              <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-500">Loading active school students...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="py-14 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No matching students found</p>
              <p className="text-xs text-slate-500">
                Try changing your search filter or unchecking &quot;Event Classes Only&quot;.
              </p>
            </div>
          ) : (
            <>
              <div className={asPage ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5' : 'grid grid-cols-1 md:grid-cols-2 gap-2.5'}>
                {students.map((s) => {
                  const isSelected = selectedIds.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={s.alreadyRegistered || submitting}
                      onClick={() => toggleStudent(s)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                        s.alreadyRegistered
                          ? 'bg-emerald-50/50 border-emerald-200/80 opacity-85 cursor-not-allowed'
                          : isSelected
                            ? 'bg-indigo-50/75 border-indigo-400 ring-2 ring-indigo-200/70 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/80 cursor-pointer'
                      }`}
                    >
                      {/* Checkbox Indicator */}
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                          s.alreadyRegistered
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : isSelected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-300'
                        }`}
                      >
                        {(s.alreadyRegistered || isSelected) && <Check className="w-3.5 h-3.5" />}
                      </div>

                      {/* Initials Avatar */}
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                        {s.name.slice(0, 2).toUpperCase()}
                      </div>

                      {/* Student Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {s.name}
                          </span>
                          <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                            {s.classDisplay}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                          {s.rollNo ? `Roll: ${s.rollNo}` : ''}
                          {s.fatherName ? ` · F: ${s.fatherName}` : ''}
                          {s.phone ? ` · ${s.phone}` : ''}
                        </div>
                      </div>

                      {/* Already Registered Pill */}
                      {s.alreadyRegistered && (
                        <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black shrink-0">
                          {s.existingHallTicketNo || 'Enrolled'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {hasMore && (
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-black shadow-2xs disabled:opacity-50 cursor-pointer transition"
                  >
                    {loadingMore ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Users className="w-3.5 h-3.5" />
                    )}
                    {loadingMore ? 'Loading more...' : `Load More (${students.length}/${total})`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Payment & Action Footer */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            {!config.isFreeEvent && Number(config.registrationFee ?? 0) > 0 && (
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as BulkPaymentMode)}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 shadow-2xs"
              >
                <option value="CASH">
                  Cash Collected (₹{config.registrationFee}/student — Verified)
                </option>
                <option value="FREE">School Sponsored / Fee Exempt (₹0 — Verified)</option>
                <option value="PENDING">Mark Pending (Verify Payment Later)</option>
              </select>
            )}

            <select
              value={selectedRefTeacher}
              onChange={(e) => setSelectedRefTeacher(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 shadow-2xs max-w-[230px]"
            >
              <option value="">Reference: Class Teacher (Auto)</option>
              {referenceTeachers.map((t) => (
                <option key={t.id} value={t.name}>
                  Ref: {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            {!asPage && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            )}
            <button
              type="button"
              disabled={selectedIds.size === 0 || submitting}
              onClick={handleEnrollSubmit}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B63CE] to-[#4F46E5] hover:opacity-95 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-50 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {submitting
                ? 'Enrolling Students...'
                : `Enroll ${selectedIds.size} Student${selectedIds.size === 1 ? '' : 's'}${
                    totalFee > 0 ? ` (₹${totalFee})` : ''
                  }`}
            </button>
          </div>
        </div>
      </div>
  );

  if (asPage) return cardContent;

  return (
    <div className="fixed inset-0 z-50 bg-slate-600/35 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      {cardContent}
    </div>
  );
};

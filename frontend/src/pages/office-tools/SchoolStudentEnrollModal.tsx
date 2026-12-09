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

interface SchoolStudentEnrollModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  config: TalentTestConfigData;
  school: SchoolBrandingInfo;
  passLabel: string;
  onEnrolledSuccess: (newlyCreated: TalentTestRegistrationData[]) => void;
}

type BulkPaymentMode = 'CASH' | 'FREE' | 'PENDING';

export const SchoolStudentEnrollModal: React.FC<SchoolStudentEnrollModalProps> = ({
  open,
  onClose,
  eventId,
  config,
  school,
  passLabel,
  onEnrolledSuccess,
}) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [students, setStudents] = useState<EligibleSchoolStudent[]>([]);
  const [referenceTeachers, setReferenceTeachers] = useState<RefTeacherItem[]>([]);

  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [eligibleOnly, setEligibleOnly] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [paymentMode, setPaymentMode] = useState<BulkPaymentMode>(
    config.isFreeEvent || Number(config.registrationFee ?? 0) <= 0 ? 'FREE' : 'CASH'
  );
  const [selectedRefTeacher, setSelectedRefTeacher] = useState<string>('');
  const [enrolledBatch, setEnrolledBatch] = useState<TalentTestRegistrationData[]>([]);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set());
    setEnrolledBatch([]);
    setSearchTerm('');
    setClassFilter('ALL');
    setPaymentMode(
      config.isFreeEvent || Number(config.registrationFee ?? 0) <= 0 ? 'FREE' : 'CASH'
    );

    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res: any = await api.get(
          `/api/talent-test/events/${encodeURIComponent(eventId)}/eligible-school-students`
        );
        if (cancelled) return;
        setStudents(res.data?.students || []);
        setReferenceTeachers(res.data?.referenceTeachers || []);
      } catch {
        if (!cancelled) toast.error('Failed to load school students list');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, eventId, config.isFreeEvent, config.registrationFee]);

  const eligibleClassNumbers = useMemo(() => {
    const opts = config.classOptions || [];
    const nums = new Set<string>();
    opts.forEach((opt) => {
      const m = String(opt).match(/(\d+)/);
      if (m) nums.add(m[1]);
    });
    return nums;
  }, [config.classOptions]);

  const classOptionsList = useMemo(() => {
    const map = new Map<string, { total: number; enrolled: number }>();
    students.forEach((s) => {
      const num = s.rawClassName.match(/(\d+)/)?.[1];
      if (eligibleOnly && eligibleClassNumbers.size > 0 && (!num || !eligibleClassNumbers.has(num))) {
        return;
      }
      const key = s.classDisplay || 'Unassigned';
      const prev = map.get(key) || { total: 0, enrolled: 0 };
      prev.total += 1;
      if (s.alreadyRegistered) prev.enrolled += 1;
      map.set(key, prev);
    });
    return Array.from(map.entries()).map(([label, counts]) => ({ label, ...counts }));
  }, [students, eligibleOnly, eligibleClassNumbers]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      if (eligibleOnly && eligibleClassNumbers.size > 0) {
        const num = s.rawClassName.match(/(\d+)/)?.[1];
        if (!num || !eligibleClassNumbers.has(num)) return false;
      }
      if (classFilter !== 'ALL' && s.classDisplay !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    });
  }, [students, eligibleOnly, eligibleClassNumbers, classFilter, searchTerm]);

  const availableInFiltered = useMemo(
    () => filteredStudents.filter((s) => !s.alreadyRegistered),
    [filteredStudents]
  );

  const allFilteredSelected =
    availableInFiltered.length > 0 &&
    availableInFiltered.every((s) => selectedIds.has(s.id));

  const toggleStudent = (student: EligibleSchoolStudent) => {
    if (student.alreadyRegistered || submitting) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(student.id)) next.delete(student.id);
      else next.add(student.id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        availableInFiltered.forEach((s) => next.delete(s.id));
      } else {
        availableInFiltered.forEach((s) => next.add(s.id));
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

      // Mark enrolled students inside modal list without losing context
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
      setSelectedIds(new Set());
      setEnrolledBatch(created);
      onEnrolledSuccess(created);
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-600/35 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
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
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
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
              {classOptionsList.map((c) => (
                <option key={c.label} value={c.label}>
                  {c.label} ({c.enrolled}/{c.total} enrolled)
                </option>
              ))}
            </select>

            {eligibleClassNumbers.size > 0 && (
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
                Showing {filteredStudents.length} students ·{' '}
                <span className="text-emerald-700">
                  {filteredStudents.filter((s) => s.alreadyRegistered).length} already enrolled
                </span>{' '}
                · <span className="text-indigo-700">{availableInFiltered.length} available</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={availableInFiltered.length === 0 || submitting}
                onClick={toggleSelectAllFiltered}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
              >
                <UserCheck className="w-3.5 h-3.5" />
                {allFilteredSelected
                  ? `Unselect All (${availableInFiltered.length})`
                  : `Select All Available (${availableInFiltered.length})`}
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
          ) : filteredStudents.length === 0 ? (
            <div className="py-14 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No matching students found</p>
              <p className="text-xs text-slate-500">
                Try changing your search filter or unchecking &quot;Event Classes Only&quot;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredStudents.map((s) => {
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
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Close
            </button>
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
    </div>
  );
};

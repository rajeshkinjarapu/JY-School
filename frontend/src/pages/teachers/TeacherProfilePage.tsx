import React, { useEffect, useState } from 'react';
import { useParams, Link, useOutletContext } from 'react-router-dom';
import api from '../../api/axios';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  ArrowLeft, GraduationCap, School, Camera, Printer, Edit2,
  User2, ShieldCheck, BookOpen, Percent, CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getPhotoUrl } from '../../utils/photo';
import { compressImage } from '../../utils/imageCompressor';
import { useAuth } from '../../hooks/useAuth';

export const TeacherProfilePage: React.FC = () => {
  const { user } = useAuth();
  const isAdminOrSuper = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const { id } = useParams();
  const outletContext = useOutletContext<any>();
  const setDynamicTitle = outletContext?.setDynamicTitle;
  const [teacher, setTeacher] = useState<any>(null);
  const [assignedClasses, setAssignedClasses] = useState<any[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<{ present: number; absent: number; leaves: number } | null>(null);
  const [payroll, setPayroll] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchTeacherProfile = async () => {
    try {
      const [profileRes, classesRes]: any = await Promise.all([
        api.get(`/api/teachers/${id}`),
        api.get(`/api/teachers/${id}/assigned-classes`),
      ]);
      const teacherData = profileRes?.data?.data || profileRes?.data;
      setTeacher(teacherData);
      setAssignedClasses(classesRes?.data?.data || classesRes?.data || []);
      const teacherId = teacherData?.id || id;

      // Teacher attendance stats (Present / Absent / Leaves)
      api.get('/api/teacher-attendance', { params: { teacherId } })
        .then((res: any) => {
          const records = res?.data?.data || res?.data || [];
          let present = 0;
          let absent = 0;
          let leaves = 0;
          for (const r of records) {
            const s = String(r?.status || '').toUpperCase();
            if (s === 'PRESENT' || s === 'LATE') present += 1;
            else if (s === 'ABSENT') absent += 1;
            else if (s === 'HALF_DAY') leaves += 1;
          }
          setAttendanceStats({ present, absent, leaves });
        })
        .catch(() => setAttendanceStats({ present: 0, absent: 0, leaves: 0 }));

      // Payroll profile (Department, PAN, Bank Account, IFSC, Salary)
      api.get('/api/salary/profiles')
        .then((res: any) => {
          const list = res?.data?.data || res?.data || [];
          const mine = Array.isArray(list) ? list.find((p: any) => p.teacherId === teacherId) : null;
          setPayroll(mine || null);
        })
        .catch(() => setPayroll(null));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Photo upload handler (mirrors student profile logic)
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const loadingToast = toast.loading('Uploading photo...');
    try {
      const compressedFile = await compressImage(file);
      const formData = new FormData();
      formData.append('file', compressedFile);
      const uploadRes: any = await api.post('/api/uploads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = uploadRes.data.url || uploadRes.data.data?.url;
      if (!uploadedUrl) throw new Error('Upload returned no URL');
      // Save URL to teacher record
      await api.put(`/api/teachers/${teacher.id}`, {
        photoUrl: uploadedUrl,
        // keep other fields unchanged (backend merges)
      });
      toast.success('Photo updated successfully!', { id: loadingToast });
      fetchTeacherProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to upload photo', { id: loadingToast });
    } finally {
      setUploading(false);
    }
  };


  useEffect(() => {
    fetchTeacherProfile();
  }, [id]);

  if (loading) return <LoadingSpinner size="lg" className="h-[50vh]" />;
  if (!teacher) return <div className="text-center py-12">Teacher profile not found.</div>;

  const formatDate = (d?: string | null) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const formatAadhaar = (val?: string | null) => {
    if (!val) return '';
    const digits = String(val).replace(/\D/g, '');
    if (digits.length !== 12) return String(val);
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
  };

  const experienceText = (() => {
    if (!teacher.joiningDate) return '—';
    const start = new Date(teacher.joiningDate);
    const now = new Date();
    let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (months < 0) months = 0;
    const years = Math.floor(months / 12);
    const rem = months % 12;
    if (years <= 0 && rem <= 0) return 'Newly Joined';
    return `${years > 0 ? `${years} Yr` : ''}${years > 0 && rem > 0 ? ' ' : ''}${rem > 0 ? `${rem} Mo` : ''}`;
  })();

  const isActive = teacher.user?.isActive !== false;
  const department = payroll?.department || teacher.specialization || 'Teaching Staff';
  const monthlySalaryRaw = payroll ? Number(payroll.estimatedNetPay || payroll.basicSalary || 0) : 0;
  const monthlySalary = monthlySalaryRaw > 0 ? monthlySalaryRaw : null;

  const totalDays = (attendanceStats?.present ?? 0) + (attendanceStats?.absent ?? 0) + (attendanceStats?.leaves ?? 0);
  const attendancePercent = totalDays > 0 ? Math.round(((attendanceStats?.present ?? 0) / totalDays) * 100) : 0;

  const detailRows = [
    { label: 'Department', value: department },
    { label: 'Gender', value: teacher.gender ? teacher.gender.charAt(0) + teacher.gender.slice(1).toLowerCase() : '—' },
    { label: 'Date of Birth', value: formatDate(teacher.dob) },
    { label: 'Joining Date', value: formatDate(teacher.joiningDate) },
    { label: 'Qualification', value: teacher.qualification || '—' },
    { label: 'Experience', value: experienceText },
    { label: 'Monthly Salary', value: monthlySalary !== null ? `₹${monthlySalary.toLocaleString('en-IN')}` : '—' },
  ];

  const contactRows = [
    { label: 'Mobile', value: teacher.user?.phone || '—' },
    { label: 'Email', value: teacher.user?.email || '—' },
    { label: 'Aadhaar', value: teacher.aadhaarNo ? formatAadhaar(teacher.aadhaarNo) : '—' },
    { label: 'PAN', value: payroll?.panNumber || '—' },
    { label: 'Bank Account', value: payroll?.accountNumber || '—' },
    { label: 'IFSC', value: payroll?.ifscCode || '—' },
  ];

  const statCards = [
    { label: 'Present days', value: attendanceStats?.present ?? 0, strip: 'from-emerald-400 to-teal-400', text: 'text-emerald-600' },
    { label: 'Absent days', value: attendanceStats?.absent ?? 0, strip: 'from-rose-400 to-red-400', text: 'text-rose-600' },
    { label: 'Leaves', value: attendanceStats?.leaves ?? 0, strip: 'from-amber-400 to-orange-400', text: 'text-amber-600' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50/50 w-full" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Teacher Profile"
        icon={<Link to="/teachers"><ArrowLeft className="w-6 h-6 text-gray-400 hover:text-indigo-600 cursor-pointer" /></Link>}
        action={
          <div className="flex gap-2 w-full sm:w-auto">
            {isAdminOrSuper && (
              <Link to={`/teachers/${id}/edit`} className="inline-flex items-center justify-center btn-primary bg-amber-500 hover:bg-amber-600 shadow-md hover:shadow-amber-500/30 flex-1 sm:flex-none">
                <Edit2 className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Edit Profile</span><span className="sm:hidden">Edit</span>
              </Link>
            )}
            <button onClick={() => window.print()} className="inline-flex items-center justify-center btn-primary flex-1 sm:flex-none">
              <Printer className="w-4 h-4 mr-2" /> <span className="hidden sm:inline">Print Profile</span><span className="sm:hidden">Print</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6 print:hidden">
        <div className="max-w-6xl mx-auto space-y-4">

          {/* ============================================================ */}
          {/* PROFILE OVERVIEW — IDENTITY • ATTENDANCE • CONTACT/DOCUMENTS  */}
          {/* ============================================================ */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

            {/* LEFT (5/12): Identity + Core Details */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-sky-400 via-indigo-500 to-fuchsia-500" />

              {/* Identity block */}
              <div className="px-5 pt-5 pb-4 flex flex-col items-center text-center border-b border-slate-100 bg-gradient-to-b from-indigo-50/50 to-white">
                <div className="relative shrink-0">
                  <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-br from-sky-400 via-indigo-400 to-fuchsia-400 shadow-md">
                    <div className="w-full h-full rounded-full overflow-hidden bg-indigo-50 flex items-center justify-center ring-2 ring-white">
                      {getPhotoUrl(teacher.user?.photoUrl) ? (
                        <img
                          src={getPhotoUrl(teacher.user.photoUrl)}
                          alt={teacher.user.name}
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-indigo-300">
                          <User2 className="w-9 h-9" />
                          <span className="text-[9px] font-extrabold uppercase tracking-wider">No Photo</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <label
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md ring-2 ring-white cursor-pointer transition-transform hover:scale-110 active:scale-95"
                    title="Upload / Change Teacher Photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
                  </label>
                </div>

                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-3">{teacher.user?.name}</h1>

                <p className="text-xs font-semibold text-slate-500 mt-1">
                  {teacher.designation || teacher.specialization || 'Teacher'}{teacher.specialization && teacher.designation ? ` • ${teacher.specialization}` : ''}
                </p>

                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold border mt-2 ${isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{isActive ? 'Active' : 'Inactive'}</span>
                </span>
              </div>

              {/* Detail rows */}
              <div className="divide-y divide-slate-100">
                {detailRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <span className="text-xs font-semibold text-slate-500">{row.label}</span>
                    <span className="text-xs font-extrabold text-slate-900 text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT (7/12): Attendance stats + Contact & Documents */}
            <div className="lg:col-span-7 space-y-4">

              {/* Attendance stat cards */}
              <div className="grid grid-cols-3 gap-3">
                {statCards.map((s) => (
                  <div key={s.label} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                    <div className={`h-1.5 bg-gradient-to-r ${s.strip}`} />
                    <div className="px-4 py-4">
                      <p className="text-[11px] font-bold text-slate-500">{s.label}</p>
                      <p className={`text-2xl font-black mt-1 ${s.text}`}>{s.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Attendance bar */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm px-5 py-3.5 flex items-center gap-4">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-600 shrink-0">
                  <Percent className="w-4 h-4 text-indigo-600" />
                  <span>Attendance</span>
                </div>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all" style={{ width: `${attendancePercent}%` }} />
                </div>
                <span className="text-sm font-black text-emerald-600 shrink-0">{attendancePercent}%</span>
              </div>

              {/* Contact & Documents */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400" />
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <h3 className="text-sm font-extrabold text-slate-800">Contact &amp; Documents</h3>
                </div>
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
                  {contactRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3 border-b border-dashed border-slate-100 pb-2">
                      <span className="text-xs font-semibold text-slate-500 shrink-0">{row.label}</span>
                      <span className="text-xs font-extrabold text-slate-800 text-right truncate" title={String(row.value)}>{row.value}</span>
                    </div>
                  ))}
                  <div className="sm:col-span-2 flex items-start justify-between gap-3 border-b border-dashed border-slate-100 pb-2">
                    <span className="text-xs font-semibold text-slate-500 shrink-0">Address</span>
                    <span className="text-xs font-extrabold text-slate-800 text-right">{teacher.address || '—'}</span>
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500 shrink-0">Login</span>
                    <span className="text-xs font-extrabold text-slate-800 text-right">{teacher.employeeId} (Teacher)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* ACADEMIC QUALIFICATIONS + CLASS ASSIGNMENTS                   */}
          {/* ============================================================ */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {/* Academic Qualifications */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400" />
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-sm">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">Academic Qualifications</h3>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-1">Degree / Certification</span>
                  <span className="text-sm font-bold text-slate-700">{teacher.qualification || 'N/A'}</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-1">Specialization</span>
                  <span className="text-sm font-bold text-slate-700">{teacher.specialization || 'N/A'}</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-1">Designation</span>
                  <span className="text-sm font-bold text-slate-700">{teacher.designation || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Class Assignments */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400" />
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white shadow-sm">
                    <School className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-black text-slate-900">Class Assignments</h3>
                </div>
                <span className="text-[11px] font-bold text-slate-500">{assignedClasses.length}</span>
              </div>
              <div className="p-4 space-y-2.5 max-h-[280px] overflow-y-auto">
                {assignedClasses.length > 0 ? (
                  assignedClasses.map((item, index) => (
                    <div key={index} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200/80 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 font-black text-xs flex items-center justify-center shrink-0">
                        {item.class?.name}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 truncate">{item.subject?.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">Section {item.class?.section}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 bg-slate-50 rounded-xl border border-slate-200 border-dashed">
                    <BookOpen className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs text-slate-400 font-semibold">No classes assigned</p>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>

    {/* Print-only version (mirrors on-screen layout without interactive controls) */}
    <div className="hidden print:block space-y-6">
      <div className="border-b-4 border-double border-gray-800 pb-3 text-center">
        <h1 className="text-2xl font-black tracking-widest uppercase">{SCHOOL_SHORT_NAME}</h1>
        <p className="text-[9px] text-gray-600 font-bold uppercase tracking-wider">Official Teacher Registry Dossier</p>
      </div>
      <div className="flex gap-10 items-start">
        <div className="flex-1 space-y-4">
          <h2 className="text-2xl font-bold">{teacher.user.name}</h2>
          <p className="text-xs text-gray-500">Employee ID: {teacher.employeeId}</p>
          <p className="text-xs text-gray-500">Designation: {teacher.designation || 'N/A'}</p>
          <p className="text-xs text-gray-500">Department: {department}</p>
          <p className="text-xs text-gray-500">Specialization: {teacher.specialization || 'N/A'}</p>
          <p className="text-xs text-gray-500">Gender: {teacher.gender || 'N/A'}</p>
          <p className="text-xs text-gray-500">Date of Birth: {formatDate(teacher.dob)}</p>
          <p className="text-xs text-gray-500">Joining Date: {formatDate(teacher.joiningDate)}</p>
          <p className="text-xs text-gray-500">Aadhaar: {teacher.aadhaarNo ? formatAadhaar(teacher.aadhaarNo) : 'N/A'}</p>
          <p className="text-xs text-gray-500">PAN: {payroll?.panNumber || 'N/A'}</p>
          <p className="text-xs text-gray-500">Bank Account: {payroll?.accountNumber || 'N/A'}</p>
          <p className="text-xs text-gray-500">IFSC: {payroll?.ifscCode || 'N/A'}</p>
          <p className="text-xs text-gray-500">Address: {teacher.address || 'N/A'}</p>
          <h3 className="font-bold mt-4">Academic Qualifications</h3>
          <p>{teacher.qualification || 'N/A'}</p>
          <h3 className="font-bold mt-4">Class Assignments</h3>
          {assignedClasses.map((item, idx) => (
            <p key={idx}>{item.class?.name}-{item.class?.section} ({item.subject?.name})</p>
          ))}
        </div>
        <div className="w-32 flex-shrink-0">
          <img src={getPhotoUrl(teacher.user.photoUrl)} alt="Teacher Photo" className="w-32 h-40 object-cover" />
        </div>
      </div>
    </div>
    </div>
  );
};
export default TeacherProfilePage;

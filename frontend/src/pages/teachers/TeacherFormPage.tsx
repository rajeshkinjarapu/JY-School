import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Save,
  Camera,
  UserPlus,
  UserCheck,
  Mail,
  Lock,
  Phone,
  GraduationCap,
  Briefcase,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader,
  MapPin,
  CreditCard,
  Calendar,
  Landmark,
  IndianRupee,
} from 'lucide-react';
import { Avatar } from '../../components/UI/Avatar';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';
import { compressImage } from '../../utils/imageCompressor';

export const TeacherFormPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm();
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [existingPayroll, setExistingPayroll] = useState<any>(null);

  const watchedName = watch('name') || '';
  const watchedDesignation = watch('designation') || '';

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
      setPhotoUrl(uploadedUrl);
      toast.success('Photo uploaded successfully!', { id: loadingToast });
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to upload photo', { id: loadingToast });
    } finally {
      setUploading(false);
    }
  };

  const fetchTeacherData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [teacherRes, profilesRes]: any = await Promise.all([
        api.get(`/api/teachers/${id}`),
        api.get('/api/salary/profiles').catch(() => null),
      ]);
      const teacher = teacherRes?.data?.data || teacherRes?.data;
      const profilesList = profilesRes?.data?.data || profilesRes?.data || [];
      const foundProfile = Array.isArray(profilesList)
        ? profilesList.find((p: any) => p.teacherId === (teacher?.id || id))
        : null;
      setExistingPayroll(foundProfile || null);

      reset({
        name: teacher.user.name,
        email: teacher.user.email,
        password: '',
        phone: teacher.user.phone || '',
        isActive: teacher.user.isActive !== false ? 'true' : 'false',
        qualification: teacher.qualification || '',
        specialization: teacher.specialization || '',
        designation: teacher.designation || '',
        department: foundProfile?.department || '',
        gender: teacher.gender || '',
        dob: teacher.dob ? new Date(teacher.dob).toISOString().split('T')[0] : '',
        aadhaarNo: teacher.aadhaarNo || '',
        address: teacher.address || '',
        joiningDate: teacher.joiningDate ? new Date(teacher.joiningDate).toISOString().split('T')[0] : '',
        basicSalary: foundProfile?.basicSalary ? String(foundProfile.basicSalary) : '',
        panNumber: foundProfile?.panNumber || '',
        bankName: foundProfile?.bankName || '',
        accountNumber: foundProfile?.accountNumber || '',
        ifscCode: foundProfile?.ifscCode || '',
        upiId: foundProfile?.upiId || '',
        canEditStudents: teacher.canEditStudents || false,
        canViewAllStudents: teacher.canViewAllStudents || false,
      });
      setPhotoUrl(teacher.user.photoUrl || '');
    } catch (e) {
      toast.error('Failed to load teacher details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeacherData();
  }, [id]);

  const onSubmit = async (data: any) => {
    const {
      department,
      basicSalary,
      panNumber,
      bankName,
      accountNumber,
      ifscCode,
      upiId,
      isActive,
      password,
      ...teacherFields
    } = data;

    const payload: any = {
      ...teacherFields,
      photoUrl,
      ...(id ? { isActive: isActive !== 'false' } : {}),
      ...(password && String(password).trim() ? { password: String(password).trim() } : {}),
    };

    const hasPayrollInput = Boolean(
      existingPayroll?.isConfigured ||
      String(department || '').trim() ||
      (basicSalary !== undefined && String(basicSalary).trim() !== '') ||
      String(panNumber || '').trim() ||
      String(bankName || '').trim() ||
      String(accountNumber || '').trim() ||
      String(ifscCode || '').trim() ||
      String(upiId || '').trim()
    );

    setSaving(true);
    try {
      let targetTeacherId = id;
      if (id) {
        await api.put(`/api/teachers/${id}`, payload);
      } else {
        const createdRes: any = await api.post('/api/teachers', payload);
        targetTeacherId = createdRes?.data?.data?.id || createdRes?.data?.id;
      }

      if (targetTeacherId && hasPayrollInput) {
        await api.put(`/api/salary/profiles/${targetTeacherId}`, {
          designation: teacherFields.designation || existingPayroll?.designation || 'Teacher',
          department: String(department || existingPayroll?.department || teacherFields.specialization || 'Teaching Staff').trim(),
          basicSalary: basicSalary !== '' && basicSalary !== undefined ? Number(basicSalary) || 0 : existingPayroll?.basicSalary || 0,
          hra: existingPayroll?.hra || 0,
          da: existingPayroll?.da || 0,
          ta: existingPayroll?.ta || 0,
          specialAllowance: existingPayroll?.specialAllowance || 0,
          pfDeduction: existingPayroll?.pfDeduction || 0,
          ptDeduction: existingPayroll?.ptDeduction || 0,
          paidLeavesPerMonth: existingPayroll?.paidLeavesPerMonth ?? 1,
          bankName: String(bankName || '').trim(),
          accountNumber: String(accountNumber || '').trim(),
          ifscCode: String(ifscCode || '').trim().toUpperCase(),
          upiId: String(upiId || '').trim(),
          panNumber: String(panNumber || '').trim().toUpperCase(),
        });
      }

      toast.success(id ? 'Teacher profile updated successfully!' : 'New teacher added successfully!');
      navigate(id ? `/teachers/${id}` : '/teachers');
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Error saving teacher details');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full bg-[#F5F7FB] flex flex-col">
        <PageHeader
          title={id ? 'Edit Teacher Profile' : 'Add New Teacher'}
          icon={<UserPlus className="w-5 h-5 text-white" />}
        />
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-slate-500">
          <Loader className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
          <p className="text-xs font-extrabold">Loading teacher profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F5F7FB] text-slate-800 flex flex-col font-sans">
      <PageHeader
        title={id ? 'Edit Teacher Profile' : 'Onboard New Teacher'}
        icon={id ? <UserCheck className="w-5 h-5 text-white" /> : <UserPlus className="w-5 h-5 text-white" />}
        action={
          <div className="flex items-center gap-2">
            <Link
              to={id ? `/teachers/${id}` : '/teachers'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{id ? 'Back to Profile' : 'Back to Teachers'}</span>
            </Link>
            <button
              type="submit"
              form="teacher-onboarding-form"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-extrabold shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : id ? 'Save Changes' : 'Save Teacher'}</span>
            </button>
          </div>
        }
      />

      <form
        id="teacher-onboarding-form"
        onSubmit={handleSubmit(onSubmit)}
        className="p-3 sm:p-4 lg:p-5 w-full"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

          {/* LEFT COLUMN: Profile Photo + Account Credentials + Permissions */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">

            {/* Card 1: Profile Photo & Credentials */}
            <div className="bg-white rounded-[22px] border border-indigo-100/90 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#E0F2FE] border-b border-indigo-100/80 flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <Avatar
                    name={watchedName || 'Teacher'}
                    src={getPhotoUrl(photoUrl)}
                    size="lg"
                    variant="rectangular"
                    className="w-16 h-16 rounded-2xl ring-2 ring-white shadow-md object-cover"
                  />
                  <label
                    title="Upload Profile Photo"
                    className="cursor-pointer absolute -bottom-1.5 -right-1.5 inline-flex items-center justify-center w-7 h-7 bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-full shadow-md hover:scale-105 transition-transform border-2 border-white"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} disabled={uploading} />
                  </label>
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-900 truncate">
                    {watchedName || 'New Faculty Member'}
                  </p>
                  <p className="text-[11px] font-bold text-indigo-700 truncate">
                    {watchedDesignation || 'Photo, login credentials & mobile'}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                    {uploading ? (
                      <span className="text-indigo-600 animate-pulse">Uploading photo...</span>
                    ) : (
                      'Square photo recommended (max 2MB)'
                    )}
                  </p>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full teacher name"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('name')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="teacher@school.com"
                      className="w-full pl-9 pr-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('email')}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    {id ? 'New Password (Optional Reset)' : 'Temporary Password'} {!id && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!id}
                      placeholder={id ? 'Leave blank to keep current password' : 'Create temporary password'}
                      className="w-full pl-9 pr-9 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 cursor-pointer"
                      title={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {id && (
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                      Account Status
                    </label>
                    <select
                      className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('isActive')}
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive / Suspended</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-emerald-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="10-digit mobile number"
                      className="w-full pl-9 pr-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('phone')}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Role Permissions */}
            <div className="bg-white rounded-[22px] border border-emerald-100/90 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-gradient-to-r from-[#ECFDF5] to-[#E0F2FE] border-b border-emerald-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Faculty Access Privileges</h3>
              </div>

              <div className="p-3.5 space-y-2.5">
                <label
                  htmlFor="canEditStudents"
                  className="flex items-start gap-3 p-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/40 hover:bg-emerald-50 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    id="canEditStudents"
                    className="mt-0.5 w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    {...register('canEditStudents')}
                  />
                  <div>
                    <span className="block text-xs font-extrabold text-slate-900">Allow to Edit Student Details</span>
                    <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                      Update student profiles and class assignments
                    </span>
                  </div>
                </label>

                <label
                  htmlFor="canViewAllStudents"
                  className="flex items-start gap-3 p-2.5 rounded-xl border border-indigo-200/70 bg-indigo-50/40 hover:bg-indigo-50 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    id="canViewAllStudents"
                    className="mt-0.5 w-4 h-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    {...register('canViewAllStudents')}
                  />
                  <div>
                    <span className="block text-xs font-extrabold text-slate-900">Allow Viewing All Students Details</span>
                    <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
                      View profiles &amp; parent phone numbers across all classes
                    </span>
                  </div>
                </label>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Academic, Personal & Address Details */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="bg-white rounded-[22px] border border-indigo-100/90 shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-gradient-to-r from-[#EBF3FF] via-[#F3EEFF] to-[#FCE7F3] border-b border-indigo-100/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Academic Qualifications, Employment &amp; Personal Info
                  </h3>
                </div>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-white/80 text-indigo-700 border border-indigo-200 text-[10px] font-extrabold">
                  Faculty Record
                </span>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. M.Sc Mathematics"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('qualification')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Calculus, Algebra"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('specialization')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Designation
                  </label>
                  <div className="relative">
                    <Briefcase className="w-3.5 h-3.5 text-violet-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      list="designation-options"
                      placeholder="e.g. PGT Mathematics / TGT Science"
                      className="w-full pl-9 pr-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('designation')}
                    />
                  </div>
                  <datalist id="designation-options">
                    <option value="Principal" />
                    <option value="Vice Principal" />
                    <option value="PGT Mathematics" />
                    <option value="PGT Physics" />
                    <option value="PGT Chemistry" />
                    <option value="PGT Biology" />
                    <option value="PGT English" />
                    <option value="TGT Mathematics" />
                    <option value="TGT Science" />
                    <option value="TGT Social" />
                    <option value="TGT Hindi" />
                    <option value="PRT English" />
                    <option value="PRT Telugu" />
                    <option value="PET" />
                    <option value="Librarian" />
                    <option value="Accountant" />
                    <option value="Office Staff" />
                    <option value="Driver" />
                    <option value="Support Staff" />
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hindi, Science, Mathematics"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('department')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Joining Date
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      className="w-full pl-9 pr-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('joiningDate')}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Gender
                  </label>
                  <select
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('gender')}
                  >
                    <option value="">— Select —</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Date of Birth
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-pink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      className="w-full pl-9 pr-3 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('dob')}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Aadhaar Number
                  </label>
                  <div className="relative">
                    <CreditCard className="w-3.5 h-3.5 text-amber-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 1234 5678 9012"
                      className="w-full pl-9 pr-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('aadhaarNo')}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 xl:col-span-3">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Residential Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 absolute left-3 top-2.5" />
                    <textarea
                      rows={2}
                      placeholder="House No, Street, City, State, PIN"
                      className="w-full pl-9 pr-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 resize-none"
                      {...register('address')}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: Payroll, Bank & Tax Details (matches Teacher Profile fields) */}
            <div className="bg-white rounded-[22px] border border-amber-100/90 shadow-sm overflow-hidden">
              <div className="px-5 py-3 bg-gradient-to-r from-[#FFFBEB] via-[#FEF3C7]/60 to-[#ECFDF5] border-b border-amber-100/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    Salary, Bank Account &amp; PAN Details
                  </h3>
                </div>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-white/80 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                  Payroll Synced
                </span>
              </div>

              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Basic Monthly Salary (Rs.)
                  </label>
                  <div className="relative">
                    <IndianRupee className="w-3.5 h-3.5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 25000"
                      className="w-full pl-9 pr-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                      {...register('basicSalary')}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    PAN Number
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold uppercase font-mono text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('panNumber')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. State Bank of India"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('bankName')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Account number"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold font-mono text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('accountNumber')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="e.g. SBIN0001234"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold uppercase font-mono text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('ifscCode')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. name@upi"
                    className="w-full px-3.5 py-2 bg-[#F8FAFF] border border-indigo-100 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    {...register('upiId')}
                  />
                </div>
              </div>

              {/* Clean Bottom Submit Bar */}
              <div className="px-5 py-3.5 bg-[#FAFBFD] border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] font-bold text-slate-500">
                  {id
                    ? 'Changes apply immediately across Teacher Profile, Payroll & Mobile App.'
                    : 'Login credentials will be ready immediately after saving.'}
                </p>

                <div className="flex items-center gap-2.5 justify-end">
                  <Link
                    to={id ? `/teachers/${id}` : '/teachers'}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold transition-colors"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#4F46E5] via-[#6D28D9] to-[#7C3AED] hover:opacity-95 text-white text-xs font-extrabold shadow-md transition-all cursor-pointer disabled:opacity-60"
                  >
                    {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{saving ? 'Saving Details...' : id ? 'Update Teacher Profile' : 'Create Teacher Account'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </form>
    </div>
  );
};
export default TeacherFormPage;


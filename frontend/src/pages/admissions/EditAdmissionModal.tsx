import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  User,
  Users,
  Home,
  Wallet,
  Camera,
  Trash2,
  Plus,
  Save,
  Printer,
  RefreshCw,
  Upload,
  CheckCircle2,
  Edit3,
  CheckSquare,
  Square,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { getPhotoUrl } from '../../utils/photo';
import { AP_CASTES } from '../../utils/apCastes';

const STANDARD_CLASSES = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

interface SiblingItem {
  name: string;
  className: string;
  schoolName: string;
}

interface EditAdmissionModalProps {
  isOpen: boolean;
  admission: any;
  onClose: () => void;
  onSaved: (updated: any, printAfter?: boolean) => void;
}

type TabKey = 'student' | 'parents' | 'address' | 'fee';

const toDateInputValue = (raw?: any): string => {
  if (!raw) return '';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const parseSiblings = (raw?: any): SiblingItem[] => {
  if (!raw || raw === 'NA') return [];
  try {
    const arr = typeof raw === 'string' ? JSON.parse(raw) : Array.isArray(raw) ? raw : [];
    if (!Array.isArray(arr)) return [];
    return arr.map((s: any) => ({
      name: String(s?.name || ''),
      className: String(s?.className || 'Class 1'),
      schoolName: String(s?.schoolName || ''),
    }));
  } catch {
    return [];
  }
};

const resolveFileUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) return url;
  return getPhotoUrl(url) || '';
};

export const EditAdmissionModal: React.FC<EditAdmissionModalProps> = ({
  isOpen,
  admission,
  onClose,
  onSaved,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('student');
  const [saving, setSaving] = useState(false);
  const [savingMode, setSavingMode] = useState<'save' | 'print'>('save');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [teachers, setTeachers] = useState<any[]>([]);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  // Student Details
  const [studentName, setStudentName] = useState('');
  const [classApplied, setClassApplied] = useState('Class 1');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [gender, setGender] = useState('MALE');
  const [dob, setDob] = useState('');
  const [aadharNo, setAadharNo] = useState('');
  const [motherTongue, setMotherTongue] = useState('Telugu');
  const [studentImage, setStudentImage] = useState('');

  // Parents & Demographics
  const [fatherName, setFatherName] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [fatherAadhar, setFatherAadhar] = useState('');

  const [motherName, setMotherName] = useState('');
  const [motherPhone, setMotherPhone] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [motherAadhar, setMotherAadhar] = useState('');

  const [nationality, setNationality] = useState('Indian');
  const [religion, setReligion] = useState('Hindu');
  const [caste, setCaste] = useState('');
  const [subCaste, setSubCaste] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');

  // Address & Siblings
  const [doorNo, setDoorNo] = useState('');
  const [village, setVillage] = useState('');
  const [mandal, setMandal] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [address, setAddress] = useState('');
  const [hasSiblings, setHasSiblings] = useState(false);
  const [siblings, setSiblings] = useState<SiblingItem[]>([
    { name: '', className: 'Class 1', schoolName: '' },
  ]);

  // Fee & Status
  const [admissionFee, setAdmissionFee] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentStatus, setPaymentStatus] = useState('PENDING');
  const [paymentReceipt, setPaymentReceipt] = useState('');
  const [cashReceivedByName, setCashReceivedByName] = useState('');
  const [cashReceivedById, setCashReceivedById] = useState('');
  const [status, setStatus] = useState('PENDING');

  // Hydrate form from selected admission record
  useEffect(() => {
    if (!isOpen || !admission) return;
    setActiveTab('student');

    setStudentName(admission.studentName || '');
    setClassApplied(admission.classApplied || 'Class 1');
    setAcademicYear(admission.academicYear || '2026-2027');
    setGender(String(admission.gender || 'MALE').toUpperCase());
    setDob(toDateInputValue(admission.dob));
    setAadharNo(admission.aadharNo || '');
    setMotherTongue(admission.motherTongue || 'Telugu');
    setStudentImage(admission.studentImage || '');

    setFatherName(admission.fatherName || '');
    setFatherPhone(admission.fatherPhone || admission.phone || '');
    setFatherOccupation(admission.fatherOccupation || '');
    setFatherAadhar(admission.fatherAadhar || '');

    setMotherName(admission.motherName || '');
    setMotherPhone(admission.motherPhone || admission.alternatePhone || '');
    setMotherOccupation(admission.motherOccupation || '');
    setMotherAadhar(admission.motherAadhar || '');

    setNationality(admission.nationality || 'Indian');
    setReligion(admission.religion || 'Hindu');
    setCaste(admission.caste || '');
    setSubCaste(admission.subCaste || '');
    setPreviousSchool(admission.previousSchool || '');

    setDoorNo(admission.doorNo || '');
    setVillage(admission.village || '');
    setMandal(admission.mandal || '');
    setDistrict(admission.district || '');
    setStateName(admission.state || 'Andhra Pradesh');
    setAddress(admission.address || '');

    const parsedSibs = parseSiblings(admission.siblingsData);
    const hasSibsFlag = Boolean(admission.hasSiblings) || parsedSibs.length > 0;
    setHasSiblings(hasSibsFlag);
    setSiblings(
      parsedSibs.length > 0
        ? parsedSibs
        : [{ name: '', className: 'Class 1', schoolName: '' }]
    );

    setAdmissionFee(admission.admissionFee || '');
    setPaymentMethod(admission.paymentMethod || 'CASH');
    setPaymentStatus(admission.paymentStatus || 'PENDING');
    setPaymentReceipt(admission.paymentReceipt || '');
    setCashReceivedByName(admission.cashReceivedByName || '');
    setCashReceivedById(admission.cashReceivedById || '');
    setStatus(admission.status || 'PENDING');
  }, [isOpen, admission]);

  // Fetch teachers for cash receiver dropdown
  useEffect(() => {
    if (!isOpen) return;
    api
      .get('/api/teachers?limit=500')
      .then((res) => {
        const list = res.data?.data || res.data || [];
        if (Array.isArray(list)) setTeachers(list);
      })
      .catch(() => {});
  }, [isOpen]);

  // Lock background scroll and allow Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, saving, onClose]);

  if (!isOpen || !admission) return null;

  const regNo = `ADM-${admission.id?.slice(0, 6).toUpperCase()}`;

  const casteOptions = Array.from(
    new Set([...(AP_CASTES.categories || []), caste].filter(Boolean))
  );
  const subCasteOptions = Array.from(
    new Set([...(AP_CASTES.subCastes?.[caste] || []), subCaste].filter(Boolean))
  );
  const classOptions = Array.from(
    new Set([...STANDARD_CLASSES, classApplied].filter(Boolean))
  );
  const yearOptions = Array.from(
    new Set(['2025-2026', '2026-2027', '2027-2028', '2028-2029', academicYear].filter(Boolean))
  );

  // Photo Upload Handler
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setUploadingPhoto(true);
    const toastId = toast.loading('Uploading student photo...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('image', file);
      const res = await api.post('/api/uploads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.data?.url;
      if (!url) throw new Error('No image URL returned');
      setStudentImage(url);
      toast.success('Photo updated!', { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload photo', { id: toastId });
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // Receipt Upload Handler
  const handleReceiptSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Receipt file must be under 10MB');
      return;
    }

    setUploadingReceipt(true);
    const toastId = toast.loading('Uploading payment receipt...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/api/uploads/share', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.data?.url;
      if (!url) throw new Error('No receipt URL returned');
      setPaymentReceipt(url);
      toast.success('Receipt uploaded!', { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload receipt', { id: toastId });
    } finally {
      setUploadingReceipt(false);
      if (receiptInputRef.current) receiptInputRef.current.value = '';
    }
  };

  // Sibling helpers
  const handleAddSibling = () => {
    setSiblings((prev) => [...prev, { name: '', className: 'Class 1', schoolName: '' }]);
  };

  const handleRemoveSibling = (idx: number) => {
    setSiblings((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSiblingChange = (idx: number, field: keyof SiblingItem, value: string) => {
    setSiblings((prev) => {
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        [field]: field === 'className' ? value : value.toUpperCase(),
      };
      return next;
    });
  };

  // Save handler
  const handleSave = async (printAfter = false) => {
    if (!studentName.trim()) {
      toast.error('Student Name is required');
      setActiveTab('student');
      return;
    }
    const primaryPhone = (fatherPhone || motherPhone || admission.phone || '').trim();
    if (!primaryPhone) {
      toast.error("Father's or Mother's Mobile Number is required");
      setActiveTab('parents');
      return;
    }
    if (uploadingPhoto || uploadingReceipt) {
      toast.error('Please wait for file upload to finish');
      return;
    }

    const structuredParts = [doorNo, village, mandal, district, stateName]
      .map((p) => p.trim())
      .filter(Boolean);
    const finalAddress = structuredParts.length > 0 ? structuredParts.join(', ') : address.trim();

    const validSiblings = hasSiblings
      ? siblings.filter((s) => s.name.trim().length > 0)
      : [];

    setSaving(true);
    setSavingMode(printAfter ? 'print' : 'save');
    const toastId = toast.loading('Saving admission changes...');

    try {
      const payload = {
        studentName: studentName.trim(),
        classApplied,
        academicYear,
        gender,
        dob: dob || null,
        aadharNo: aadharNo.trim() || null,
        motherTongue: motherTongue.trim() || null,
        studentImage: studentImage || null,

        fatherName: fatherName.trim() || null,
        fatherPhone: fatherPhone.trim() || null,
        fatherOccupation: fatherOccupation.trim() || null,
        fatherAadhar: fatherAadhar.trim() || null,

        motherName: motherName.trim() || null,
        motherPhone: motherPhone.trim() || null,
        motherOccupation: motherOccupation.trim() || null,
        motherAadhar: motherAadhar.trim() || null,

        phone: primaryPhone,
        alternatePhone:
          fatherPhone.trim() && motherPhone.trim() && fatherPhone.trim() !== motherPhone.trim()
            ? motherPhone.trim()
            : null,

        nationality: nationality.trim() || 'Indian',
        religion: religion.trim() || null,
        caste: caste.trim() || null,
        subCaste: subCaste.trim() || null,
        previousSchool: previousSchool.trim() || null,

        doorNo: doorNo.trim() || null,
        village: village.trim() || null,
        mandal: mandal.trim() || null,
        district: district.trim() || null,
        state: stateName.trim() || null,
        address: finalAddress || null,

        hasSiblings: hasSiblings && validSiblings.length > 0,
        siblingsData:
          hasSiblings && validSiblings.length > 0 ? JSON.stringify(validSiblings) : 'NA',

        admissionFee: admissionFee.trim() || null,
        paymentMethod,
        paymentStatus,
        paymentReceipt: paymentReceipt || null,
        cashReceivedByName: cashReceivedByName.trim() || null,
        cashReceivedById: cashReceivedById.trim() || null,
        status,
      };

      const res: any = await api.put(`/api/admissions/${admission.id}`, payload);
      const updated = res.data?.data || { ...admission, ...payload };
      toast.success('Admission application updated!', { id: toastId });
      onSaved(updated, printAfter);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update admission', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const labelCls = 'block text-[11px] font-extrabold text-slate-600 uppercase tracking-wider mb-1.5';
  const inputCls =
    'w-full px-3.5 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all';
  const inputUpperCls = `${inputCls} uppercase`;
  const inputMonoCls = `${inputCls} font-mono tracking-wide`;

  const tabs: { key: TabKey; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: 'student', label: 'Student Details', icon: User },
    { key: 'parents', label: 'Parents & Caste', icon: Users },
    { key: 'address', label: 'Address & Siblings', icon: Home },
    { key: 'fee', label: 'Fee & Status', icon: Wallet },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-5 bg-slate-900/65 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Navy Header */}
        <div className="bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] px-5 sm:px-6 py-4 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
              <Edit3 className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black tracking-tight truncate">
                Edit Admission Application
              </h3>
              <p className="text-[11px] text-blue-200 font-semibold truncate">
                {studentName || admission.studentName} •{' '}
                <span className="font-mono text-amber-300">{regNo}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-4 sm:px-6 pt-3 pb-0 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl text-xs font-extrabold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0E2666] border-[#0E2666] shadow-2xs'
                    : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-white">
          {/* TAB 1: STUDENT DETAILS */}
          {activeTab === 'student' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Photo Editor */}
              <div className="md:col-span-3 flex flex-col items-center">
                <div
                  onClick={() => !uploadingPhoto && photoInputRef.current?.click()}
                  className="w-36 h-44 rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 overflow-hidden flex flex-col items-center justify-center cursor-pointer relative group transition-all"
                >
                  {studentImage ? (
                    <>
                      <img
                        src={resolveFileUrl(studentImage)}
                        alt={studentName}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-900/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                        <Camera className="w-5 h-5 mb-1" />
                        <span className="text-[11px] font-bold">Change Photo</span>
                      </div>
                    </>
                  ) : uploadingPhoto ? (
                    <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin" />
                  ) : (
                    <div className="text-center p-3 text-slate-400">
                      <Camera className="w-7 h-7 mx-auto mb-1.5" />
                      <span className="block text-[11px] font-bold text-slate-600">Upload Photo</span>
                    </div>
                  )}
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                {studentImage && (
                  <button
                    type="button"
                    onClick={() => setStudentImage('')}
                    className="mt-2 px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove Photo
                  </button>
                )}
              </div>

              {/* Fields */}
              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className={labelCls}>
                    Student Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value.toUpperCase())}
                    placeholder="e.g. RAJESH KINJARAPU"
                    className={inputUpperCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Class Applied For</label>
                  <select
                    value={classApplied}
                    onChange={(e) => setClassApplied(e.target.value)}
                    className={inputCls}
                  >
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Academic Year</label>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className={inputCls}
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className={inputCls}
                  >
                    <option value="MALE">MALE (Boy)</option>
                    <option value="FEMALE">FEMALE (Girl)</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Student Aadhaar No.</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={aadharNo}
                    onChange={(e) => setAadharNo(e.target.value.replace(/\D/g, ''))}
                    placeholder="12-digit Aadhaar"
                    className={inputMonoCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Mother Tongue</label>
                  <input
                    type="text"
                    value={motherTongue}
                    onChange={(e) => setMotherTongue(e.target.value)}
                    placeholder="e.g. Telugu"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PARENTS & CASTE */}
          {activeTab === 'parents' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Father Card */}
                <div className="rounded-2xl border border-blue-200/80 bg-blue-50/35 p-4 space-y-3">
                  <h4 className="text-xs font-black text-blue-900 uppercase tracking-wider">
                    Father's Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Father's Name</label>
                      <input
                        type="text"
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value.toUpperCase())}
                        className={inputUpperCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Mobile No.</label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={fatherPhone}
                        onChange={(e) => setFatherPhone(e.target.value.replace(/\D/g, ''))}
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Occupation</label>
                      <input
                        type="text"
                        value={fatherOccupation}
                        onChange={(e) => setFatherOccupation(e.target.value.toUpperCase())}
                        className={inputUpperCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Aadhaar No.</label>
                      <input
                        type="text"
                        maxLength={12}
                        value={fatherAadhar}
                        onChange={(e) => setFatherAadhar(e.target.value.replace(/\D/g, ''))}
                        className={inputMonoCls}
                      />
                    </div>
                  </div>
                </div>

                {/* Mother Card */}
                <div className="rounded-2xl border border-rose-200/80 bg-rose-50/35 p-4 space-y-3">
                  <h4 className="text-xs font-black text-rose-900 uppercase tracking-wider">
                    Mother's Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Mother's Name</label>
                      <input
                        type="text"
                        value={motherName}
                        onChange={(e) => setMotherName(e.target.value.toUpperCase())}
                        className={inputUpperCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Mobile No.</label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={motherPhone}
                        onChange={(e) => setMotherPhone(e.target.value.replace(/\D/g, ''))}
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Occupation</label>
                      <input
                        type="text"
                        value={motherOccupation}
                        onChange={(e) => setMotherOccupation(e.target.value.toUpperCase())}
                        className={inputUpperCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Aadhaar No.</label>
                      <input
                        type="text"
                        maxLength={12}
                        value={motherAadhar}
                        onChange={(e) => setMotherAadhar(e.target.value.replace(/\D/g, ''))}
                        className={inputMonoCls}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Demographics Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Demographics & Previous School
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className={labelCls}>Nationality</label>
                    <input
                      type="text"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value.toUpperCase())}
                      className={inputUpperCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Religion</label>
                    <input
                      type="text"
                      value={religion}
                      onChange={(e) => setReligion(e.target.value)}
                      placeholder="e.g. Hindu"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Caste Category</label>
                    <select
                      value={caste}
                      onChange={(e) => {
                        setCaste(e.target.value);
                        const subs = AP_CASTES.subCastes?.[e.target.value] || [];
                        if (subs.length > 0 && !subs.includes(subCaste)) {
                          setSubCaste(subs[0]);
                        }
                      }}
                      className={inputCls}
                    >
                      <option value="">-- Select --</option>
                      {casteOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Sub-Caste / Category</label>
                    <input
                      type="text"
                      list="edit-admission-subcaste-list"
                      value={subCaste}
                      onChange={(e) => setSubCaste(e.target.value.toUpperCase())}
                      placeholder="Sub-caste"
                      className={inputUpperCls}
                    />
                    <datalist id="edit-admission-subcaste-list">
                      {subCasteOptions.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className={labelCls}>Previous School (If Any)</label>
                    <input
                      type="text"
                      value={previousSchool}
                      onChange={(e) => setPreviousSchool(e.target.value.toUpperCase())}
                      placeholder="School name and location"
                      className={inputUpperCls}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ADDRESS & SIBLINGS */}
          {activeTab === 'address' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-teal-200/80 bg-teal-50/35 p-4 space-y-3">
                <h4 className="text-xs font-black text-teal-900 uppercase tracking-wider">
                  Residential Address
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls}>Door No. / Street</label>
                    <input
                      type="text"
                      value={doorNo}
                      onChange={(e) => setDoorNo(e.target.value.toUpperCase())}
                      placeholder="e.g. 2-142"
                      className={inputUpperCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Village / Ward</label>
                    <input
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value.toUpperCase())}
                      placeholder="Village or Ward"
                      className={inputUpperCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Mandal</label>
                    <input
                      type="text"
                      value={mandal}
                      onChange={(e) => setMandal(e.target.value.toUpperCase())}
                      placeholder="Mandal"
                      className={inputUpperCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>District</label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value.toUpperCase())}
                      placeholder="District"
                      className={inputUpperCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>State</label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Andhra Pradesh"
                      className={inputCls}
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className={labelCls}>Full Address Preview (Override)</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Leave blank to auto-build from fields above"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              {/* Siblings */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div
                    onClick={() => setHasSiblings(!hasSiblings)}
                    className="flex items-center gap-2.5 cursor-pointer select-none"
                  >
                    {hasSiblings ? (
                      <CheckSquare className="w-5 h-5 text-amber-600" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400" />
                    )}
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      Applicant Has Siblings
                    </span>
                  </div>
                  {hasSiblings && (
                    <button
                      type="button"
                      onClick={handleAddSibling}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-50 text-amber-700 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Sibling
                    </button>
                  )}
                </div>

                {hasSiblings && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                        <tr>
                          <th className="p-2.5 w-8 text-center">#</th>
                          <th className="p-2.5">Name</th>
                          <th className="p-2.5 w-32">Class</th>
                          <th className="p-2.5">School Name</th>
                          <th className="p-2.5 w-10 text-center">Del</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {siblings.map((sib, idx) => (
                          <tr key={idx}>
                            <td className="p-2 text-center font-bold text-slate-400">{idx + 1}</td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={sib.name}
                                onChange={(e) => handleSiblingChange(idx, 'name', e.target.value)}
                                placeholder="Sibling Name"
                                className={inputUpperCls}
                              />
                            </td>
                            <td className="p-2">
                              <select
                                value={sib.className}
                                onChange={(e) => handleSiblingChange(idx, 'className', e.target.value)}
                                className={inputCls}
                              >
                                {STANDARD_CLASSES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                                <option value="College">College</option>
                                <option value="Other">Other</option>
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={sib.schoolName}
                                onChange={(e) =>
                                  handleSiblingChange(idx, 'schoolName', e.target.value)
                                }
                                placeholder="School Name"
                                className={inputUpperCls}
                              />
                            </td>
                            <td className="p-2 text-center">
                              {siblings.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSibling(idx)}
                                  className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: FEE & STATUS */}
          {activeTab === 'fee' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-violet-200/80 bg-violet-50/35 p-4 space-y-4">
                <h4 className="text-xs font-black text-violet-900 uppercase tracking-wider">
                  Application Fee & Review Status
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Admission Fee (₹)</label>
                    <input
                      type="number"
                      value={admissionFee}
                      onChange={(e) => setAdmissionFee(e.target.value)}
                      placeholder="0"
                      className={inputMonoCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className={inputCls}
                    >
                      <option value="CASH">Cash Payment</option>
                      <option value="UPI">UPI / Scan QR</option>
                      <option value="LATER">Pay Later</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Payment Status</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value)}
                      className={inputCls}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Application Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className={inputCls}
                    >
                      <option value="PENDING">Pending Review</option>
                      <option value="ENROLLED">Enrolled / Admitted</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Cash Received By (Staff)</label>
                    <select
                      value={cashReceivedByName}
                      onChange={(e) => {
                        const name = e.target.value;
                        setCashReceivedByName(name);
                        const match = teachers.find((t) => (t.user?.name || t.name) === name);
                        setCashReceivedById(match?.id || '');
                      }}
                      className={inputCls}
                    >
                      <option value="">-- Not Specified --</option>
                      {cashReceivedByName &&
                        !teachers.some((t) => (t.user?.name || t.name) === cashReceivedByName) && (
                          <option value={cashReceivedByName}>{cashReceivedByName}</option>
                        )}
                      {teachers.map((t) => {
                        const tName = t.user?.name || t.name || 'Teacher';
                        return (
                          <option key={t.id} value={tName}>
                            {tName}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Payment Receipt */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <label className={labelCls}>Payment Receipt / Screenshot</label>
                  {paymentReceipt ? (
                    <div className="flex items-center justify-between gap-3 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <a
                          href={resolveFileUrl(paymentReceipt)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-[#0E2666] hover:underline truncate"
                        >
                          View Attached Receipt
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPaymentReceipt('')}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => !uploadingReceipt && receiptInputRef.current?.click()}
                      className="flex items-center gap-3 border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-xl p-3 bg-slate-50/60 cursor-pointer transition-colors"
                    >
                      {uploadingReceipt ? (
                        <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
                      ) : (
                        <Upload className="w-5 h-5 text-indigo-600" />
                      )}
                      <div>
                        <p className="text-xs font-bold text-slate-800">Upload Receipt Screenshot</p>
                        <p className="text-[10px] text-slate-400">JPG, PNG, or PDF up to 10MB</p>
                      </div>
                    </div>
                  )}
                  <input
                    ref={receiptInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleReceiptSelect}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving || uploadingPhoto || uploadingReceipt}
              onClick={() => handleSave(true)}
              className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
            >
              {saving && savingMode === 'print' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Printer className="w-3.5 h-3.5" />
              )}
              Save & Print PDF
            </button>
            <button
              type="button"
              disabled={saving || uploadingPhoto || uploadingReceipt}
              onClick={() => handleSave(false)}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-indigo-700 hover:from-[#081742] hover:to-indigo-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer transition-all disabled:opacity-60"
            >
              {saving && savingMode === 'save' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

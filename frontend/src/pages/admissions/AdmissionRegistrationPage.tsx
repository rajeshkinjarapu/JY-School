import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  UserPlus, Camera, Trash2, CheckCircle2, 
  Printer, Phone, User, ArrowLeft,
  CreditCard, RefreshCw, QrCode, Copy, Check, Calendar,
  Upload, Users, Home, BookOpen,
  CheckSquare, Square, Plus, ShieldCheck, MapPin, ChevronRight,
  ChevronLeft, Wallet, GraduationCap, Clock, FileCheck2
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { AdmissionPrintModal } from './AdmissionPrintModal';
import { AP_LOCATIONS } from '../../utils/apLocations';
import { AP_CASTES } from '../../utils/apCastes';
import { SCHOOL_SHORT_NAME, getSchoolBranding } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

const STANDARD_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'
];

interface SiblingItem {
  name: string;
  className: string;
  schoolName: string;
}

export const AdmissionRegistrationPage: React.FC = () => {
  const classesList = STANDARD_CLASSES;
  const [schoolSettings, setSchoolSettings] = useState<any>(null);
  const [qrConfig, setQrConfig] = useState<any>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);

  // Current step for multi-step form UI (1-4)
  const [currentStep, setCurrentStep] = useState(1);

  // Logged in user info (Teacher / Admin)
  const [currentUser, setCurrentUser] = useState<{ id?: string; name?: string; role?: string }>({});

  // Teachers list for Cash collection
  const [teachers, setTeachers] = useState<any[]>([]);
  const [cashReceivedTeacherName, setCashReceivedTeacherName] = useState('');
  const [cashReceivedTeacherId, setCashReceivedTeacherId] = useState('');

  // 1. Student Details State
  const [studentName, setStudentName] = useState('');
  const [classApplied, setClassApplied] = useState('Class 1');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [dob, setDob] = useState('');
  const [aadharNo, setAadharNo] = useState('');
  const [motherTongue, setMotherTongue] = useState('Telugu');
  const [studentImage, setStudentImage] = useState('');

  // 2. Parent Particulars
  const [fatherName, setFatherName] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [fatherAadhar, setFatherAadhar] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');

  const [motherName, setMotherName] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [motherAadhar, setMotherAadhar] = useState('');
  const [motherPhone, setMotherPhone] = useState('');

  // 3. Demographics & Previous School
  const [nationality, setNationality] = useState('Indian');
  const [religion, setReligion] = useState('Hindu');
  const [caste, setCaste] = useState('BC-A');
  const [subCaste, setSubCaste] = useState(AP_CASTES.subCastes['BC-A']?.[0] || '');
  const [customSubCaste, setCustomSubCaste] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');

  // 4. Residential Address Cascading Dropdowns
  const [selectedState, setSelectedState] = useState('Andhra Pradesh');
  const [selectedDistrict, setSelectedDistrict] = useState('Srikakulam');
  const defaultCity = getSchoolBranding().city || '';
  const [selectedMandal, setSelectedMandal] = useState(defaultCity);
  const [selectedVillage, setSelectedVillage] = useState(defaultCity === 'Narasannapeta' ? 'Narasannapeta 1 (Ward 1)' : '');
  const [customVillage, setCustomVillage] = useState('');
  const [doorNo, setDoorNo] = useState('');

  // 5. Sibling Details
  const [hasSiblings, setHasSiblings] = useState(false);
  const [siblings, setSiblings] = useState<SiblingItem[]>([
    { name: '', className: 'Class 1', schoolName: '' }
  ]);

  // 6. Application Fee & Payment
  const [admissionFee, setAdmissionFee] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentReceipt, setPaymentReceipt] = useState('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  // 7. Terms and Conditions Acceptance
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Uploading state
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submitted Application Success State
  const [submittedAdmission, setSubmittedAdmission] = useState<any>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Fetch initial data: teachers, settings, config, current user
  useEffect(() => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        const name = u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || 'Teacher';
        setCurrentUser({
          id: u.id,
          name: name,
          role: u.role || 'TEACHER'
        });
        setCashReceivedTeacherName(name);
        setCashReceivedTeacherId(u.id || '');
      }
    } catch (e) {}

    api.get('/api/teachers?limit=500').then(res => {
      const list = res.data?.data || res.data || [];
      if (Array.isArray(list)) setTeachers(list);
    }).catch(() => {});

    api.get('/api/settings').then(res => {
      if (res.data) setSchoolSettings(res.data);
    }).catch(() => {});

    api.get('/api/admissions/config').then(res => {
      if (res.data) setQrConfig(res.data);
    }).catch(() => {});
  }, []);

  // Cascading Caste Handlers
  const availableSubCastes = AP_CASTES.subCastes[caste] || ['Other Sub-Caste'];

  const handleCasteChange = (cat: string) => {
    setCaste(cat);
    const subs = AP_CASTES.subCastes[cat] || ['Other Sub-Caste'];
    setSubCaste(subs[0] || '');
    setCustomSubCaste('');
  };

  // Cascading Address Handlers
  const availableDistricts = AP_LOCATIONS.districts[selectedState] || ['Other District'];
  const availableMandals = AP_LOCATIONS.mandals[selectedDistrict] || ['Other Mandal'];
  const availableVillages = AP_LOCATIONS.villages[selectedMandal] || ['Other Village/Sachivalayam'];

  const handleStateChange = (st: string) => {
    setSelectedState(st);
    const dists = AP_LOCATIONS.districts[st] || ['Other District'];
    setSelectedDistrict(dists[0] || '');
    const mnds = AP_LOCATIONS.mandals[dists[0]] || ['Other Mandal'];
    setSelectedMandal(mnds[0] || '');
    const vils = AP_LOCATIONS.villages[mnds[0]] || ['Other Village/Sachivalayam'];
    setSelectedVillage(vils[0] || '');
  };

  const handleDistrictChange = (dist: string) => {
    setSelectedDistrict(dist);
    const mnds = AP_LOCATIONS.mandals[dist] || ['Other Mandal'];
    setSelectedMandal(mnds[0] || '');
    const vils = AP_LOCATIONS.villages[mnds[0]] || ['Other Village/Sachivalayam'];
    setSelectedVillage(vils[0] || '');
  };

  const handleMandalChange = (mnd: string) => {
    setSelectedMandal(mnd);
    const vils = AP_LOCATIONS.villages[mnd] || ['Other Village/Sachivalayam'];
    setSelectedVillage(vils[0] || '');
  };

  // Sibling Helpers
  const handleAddSibling = () => {
    setSiblings([...siblings, { name: '', className: 'Class 1', schoolName: '' }]);
  };

  const handleRemoveSibling = (index: number) => {
    setSiblings(siblings.filter((_, i) => i !== index));
  };

  const handleSiblingChange = (index: number, field: keyof SiblingItem, value: string) => {
    const updated = [...siblings];
    updated[index][field] = field === 'className' ? value : value.toUpperCase();
    setSiblings(updated);
  };

  // Handle Photo Upload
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

    // Instant local preview for immediate visual feedback
    const localPreview = URL.createObjectURL(file);
    setStudentImage(localPreview);

    setIsUploadingPhoto(true);
    const toastId = toast.loading('Uploading student photo...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('image', file);
      const res = await api.post('/api/uploads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const url = res.data?.url || res.data?.data?.url;
      if (url) {
        setStudentImage(url);
        toast.success('Photo uploaded successfully!', { id: toastId });
      } else {
        throw new Error('Upload succeeded but no URL was returned');
      }
    } catch (err: any) {
      console.error('Photo Upload Error:', err);
      toast.error(err.response?.data?.message || 'Failed to upload image', { id: toastId });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Handle Payment Receipt Upload (for UPI)
  const handleReceiptSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Receipt file must be under 10MB');
      return;
    }

    // Instant preview for receipt (blob URL for local preview only)
    const localReceipt = URL.createObjectURL(file);
    setPaymentReceipt(localReceipt);

    setIsUploadingReceipt(true);
    const toastId = toast.loading('Uploading payment receipt...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      // Use /share endpoint: saves to disk and returns a proper /uploads/filename URL
      const res = await api.post('/api/uploads/share', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const url = res.data?.url || res.data?.data?.url;
      if (url) {
        setPaymentReceipt(url);
        toast.success('Receipt uploaded successfully!', { id: toastId });
      } else {
        throw new Error('Upload succeeded but no URL was returned');
      }
    } catch (err: any) {
      console.error('Receipt Upload Error:', err);
      toast.error(err.response?.data?.message || 'Failed to upload receipt', { id: toastId });
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  // Helper to construct image URL
  const resolveFileUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) return url;
    return getPhotoUrl(url) || '';
  };

  // Active School UPI Config
  const activeBranding = getSchoolBranding();
  const activeUpiId = qrConfig?.upiId || schoolSettings?.upiId || activeBranding.upiId;
  const directQrUrl = resolveFileUrl(qrConfig?.qrCodeUrl || schoolSettings?.qrCodeUrl);
  const upiPayName = encodeURIComponent(qrConfig?.schoolName || schoolSettings?.schoolName || activeBranding.shortName || 'School');
  const dynamicQrCodeUrl = activeUpiId
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
        `upi://pay?pa=${activeUpiId}&pn=${upiPayName}&cu=INR${admissionFee ? `&am=${admissionFee}` : ''}`
      )}`
    : '';

  const handleCopyUpi = (upi: string) => {
    navigator.clipboard.writeText(upi);
    setCopiedUpi(true);
    toast.success('UPI ID copied to clipboard!');
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  // Submit Admission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!studentName.trim()) {
      toast.error('Student Full Name is required');
      setCurrentStep(1);
      return;
    }

    const contactMobile = (fatherPhone || motherPhone).trim();
    if (!contactMobile) {
      toast.error("Please enter Father's or Mother's Mobile Number");
      setCurrentStep(2);
      return;
    }
    if (contactMobile.replace(/\D/g, '').length < 10) {
      toast.error("Please enter a valid 10-digit mobile number for Father or Mother");
      setCurrentStep(2);
      return;
    }

    // Mandatory UPI Receipt Check
    if (paymentMethod === 'UPI' && !paymentReceipt) {
      toast.error('Payment receipt / transaction screenshot is mandatory for UPI payments');
      setCurrentStep(4);
      return;
    }

    // Mandatory Cash Teacher Check
    if (paymentMethod === 'CASH' && !cashReceivedTeacherName) {
      toast.error('Please select the teacher who received the cash payment');
      setCurrentStep(4);
      return;
    }

    // Mandatory Terms Acceptance Check
    if (!termsAccepted) {
      toast.error('Please read and tick the Terms and Conditions agreement checkbox before submitting');
      setCurrentStep(4);
      return;
    }

    // Build consolidated residence address
    const finalVillage = selectedVillage === 'Other Village/Sachivalayam' ? customVillage : selectedVillage;
    const finalSubCaste = subCaste === 'Other Sub-Caste' ? customSubCaste : subCaste;
    const addressParts = [
      doorNo.trim(),
      finalVillage.trim(),
      selectedMandal.trim(),
      selectedDistrict.trim(),
      selectedState.trim()
    ].filter(Boolean);
    const fullAddress = addressParts.join(', ');

    // Filter valid siblings if enabled
    const validSiblings = hasSiblings
      ? siblings.filter(s => s.name.trim().length > 0)
      : [];

    setIsSubmitting(true);
    const toastId = toast.loading('Submitting student registration...');

    try {
      const payload = {
        studentName: studentName.trim(),
        classApplied,
        academicYear,
        gender,
        dob: dob || undefined,
        aadharNo: aadharNo.trim() || undefined,
        motherTongue: motherTongue.trim() || undefined,
        studentImage: studentImage || undefined,

        // Parents info
        fatherName: fatherName.trim() || undefined,
        fatherOccupation: fatherOccupation.trim() || undefined,
        fatherAadhar: fatherAadhar.trim() || undefined,
        fatherPhone: fatherPhone.trim() || undefined,

        motherName: motherName.trim() || undefined,
        motherOccupation: motherOccupation.trim() || undefined,
        motherAadhar: motherAadhar.trim() || undefined,
        motherPhone: motherPhone.trim() || undefined,

        phone: contactMobile,
        alternatePhone: (fatherPhone && motherPhone && fatherPhone.trim() !== motherPhone.trim()) ? motherPhone.trim() : undefined,

        // Demographics & Previous School
        nationality: nationality.trim() || 'Indian',
        religion: religion.trim() || undefined,
        caste: caste.trim() || undefined,
        subCaste: finalSubCaste.trim() || undefined,
        previousSchool: previousSchool.trim() || undefined,

        // Residence
        state: selectedState,
        district: selectedDistrict,
        mandal: selectedMandal,
        village: finalVillage || undefined,
        doorNo: doorNo.trim() || undefined,
        address: fullAddress,

        // Siblings
        hasSiblings,
        siblingsData: hasSiblings ? JSON.stringify(validSiblings) : 'NA',

        // Fee & Payment
        admissionFee: admissionFee.trim() || undefined,
        paymentMethod,
        paymentReceipt: paymentMethod === 'UPI' ? paymentReceipt : undefined,
        cashReceivedByName: paymentMethod === 'CASH' ? cashReceivedTeacherName : undefined,
        cashReceivedById: paymentMethod === 'CASH' ? cashReceivedTeacherId : undefined,
        paymentStatus: (paymentMethod === 'CASH' || (paymentMethod === 'UPI' && paymentReceipt)) && admissionFee ? 'COMPLETED' : 'PENDING',

        // Terms
        termsAccepted: true,
        registeredByName: currentUser.name || undefined,
        registeredById: currentUser.id || undefined
      };

      const res: any = await api.post('/api/admissions/apply', payload);
      const admissionData = res.data?.data || res.data || res;

      if (admissionData && (admissionData.id || admissionData.studentName)) {
        toast.success('Student Registered Successfully!', { id: toastId });
        setSubmittedAdmission(admissionData);
      } else {
        throw new Error(res.data?.message || res.message || 'Registration failed');
      }
    } catch (err: any) {
      console.error('Submit Admission Error:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to submit admission';
      toast.error(msg, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset Form for another student
  const handleResetForm = () => {
    setStudentName('');
    setClassApplied('Class 1');
    setAcademicYear('2026-2027');
    setGender('MALE');
    setDob('');
    setAadharNo('');
    setMotherTongue('Telugu');
    setStudentImage('');

    setFatherName('');
    setFatherOccupation('');
    setFatherAadhar('');
    setFatherPhone('');

    setMotherName('');
    setMotherOccupation('');
    setMotherAadhar('');
    setMotherPhone('');

    setNationality('Indian');
    setReligion('Hindu');
    setCaste('BC-A');
    setSubCaste(AP_CASTES.subCastes['BC-A']?.[0] || '');
    setCustomSubCaste('');
    setPreviousSchool('');

    setSelectedState('Andhra Pradesh');
    setSelectedDistrict('Srikakulam');
    setSelectedMandal(defaultCity);
    setSelectedVillage(defaultCity === 'Narasannapeta' ? 'Narasannapeta 1 (Ward 1)' : '');
    setCustomVillage('');
    setDoorNo('');

    setHasSiblings(false);
    setSiblings([{ name: '', className: 'Class 1', schoolName: '' }]);

    setAdmissionFee('');
    setPaymentMethod('CASH');
    setPaymentReceipt('');
    setTermsAccepted(false);

    setCurrentStep(1);
    setSubmittedAdmission(null);
  };

  // Step configuration
  const steps = [
    { num: 1, label: 'Student Details', sub: 'Photo & profile', icon: User },
    { num: 2, label: 'Parents & Demographics', sub: 'Guardians & caste', icon: Users },
    { num: 3, label: 'Address & Siblings', sub: 'Location & family', icon: Home },
    { num: 4, label: 'Fee & Confirmation', sub: 'Payment & terms', icon: Wallet }
  ];

  // Live completion checklist for right-side preview card
  const hasPhoto = Boolean(studentImage);
  const hasName = studentName.trim().length > 0;
  const hasParentPhone = (fatherPhone || motherPhone).replace(/\D/g, '').length >= 10;
  const hasPaymentReady =
    paymentMethod === 'LATER' ||
    (paymentMethod === 'CASH' && Boolean(cashReceivedTeacherName)) ||
    (paymentMethod === 'UPI' && Boolean(paymentReceipt));
  const checkItems = [
    { label: 'Student Name & Class', done: hasName && Boolean(classApplied) },
    { label: 'Passport Photo', done: hasPhoto },
    { label: 'Parent Mobile (10 digits)', done: hasParentPhone },
    { label: 'Payment Details Ready', done: hasPaymentReady },
    { label: 'Terms & Conditions', done: termsAccepted },
  ];
  const completionPct = Math.round((checkItems.filter((c) => c.done).length / checkItems.length) * 100);
  const isStaffAdmin = currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'ADMIN';
  const primaryContact = (fatherPhone || motherPhone || '').trim();
  const displayVillage = selectedVillage === 'Other Village/Sachivalayam' ? customVillage : selectedVillage;
  const previewAddress = [displayVillage, selectedMandal, selectedDistrict].filter(Boolean).join(', ');
  const initials = (studentName || 'NS')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  // Reusable refined form input styles
  const labelCls = 'block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5';
  const inputCls =
    'w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0E2666]/10 focus:border-[#0E2666] transition-all';
  const inputUpperCls = `${inputCls} uppercase`;
  const inputMonoCls = `${inputCls} font-mono tracking-wide`;

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-12">
      {/* Unified Dark Navy ERP Page Header */}
      <PageHeader
        title="Student Admission Registration"
        icon={<UserPlus className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold backdrop-blur-sm">
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span>Session {academicYear}</span>
            </div>
            {isStaffAdmin && (
              <Link
                to="/admissions"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#0E2666] hover:bg-blue-50 text-xs font-extrabold shadow-sm transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Applications</span>
              </Link>
            )}
          </div>
        }
      />

      {/* Sleek Compact Interactive Stepper Bar */}
      {!submittedAdmission && (
        <div className="bg-white border-b border-slate-200/80 shadow-xs sticky top-0 z-30">
          <div className="w-full px-4 sm:px-6 lg:px-8 py-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
              {steps.map((step) => {
                const Icon = step.icon;
                const isActive = currentStep === step.num;
                const isComplete = currentStep > step.num;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setCurrentStep(step.num)}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-[#0E2666] border-[#0E2666] text-white shadow-md shadow-[#0E2666]/20'
                        : isComplete
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 hover:bg-emerald-50'
                        : 'bg-slate-50/60 border-slate-200/80 text-slate-500 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                        isActive
                          ? 'bg-white/15 text-amber-300 border border-white/20'
                          : isComplete
                          ? 'bg-emerald-500 text-white'
                          : 'bg-white text-slate-400 border border-slate-200'
                      }`}
                    >
                      {isComplete ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[10px] font-black uppercase tracking-wider leading-none ${
                          isActive ? 'text-amber-300' : isComplete ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        Step {step.num}
                      </p>
                      <p
                        className={`text-xs sm:text-[13px] font-extrabold truncate mt-0.5 ${
                          isActive ? 'text-white' : isComplete ? 'text-slate-800' : 'text-slate-600'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          {/* Thin animated step progress bar */}
          <div className="h-0.5 w-full bg-slate-100">
            <div
              className="h-full bg-gradient-to-r from-[#0E2666] via-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${(currentStep / steps.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5">
        {submittedAdmission ? (
          // SUCCESS SCREEN
          <div className="max-w-2xl mx-auto py-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/5 overflow-hidden text-center">
              <div className="bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] px-6 py-8 text-white relative overflow-hidden">
                <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 ring-4 ring-white/15 mb-4">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-black uppercase tracking-wider">
                    <FileCheck2 className="w-3.5 h-3.5" /> Registration Confirmed
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-3">
                    {submittedAdmission.studentName}
                  </h2>
                  <p className="text-blue-200 text-sm font-medium mt-1">
                    Applied for <strong className="text-white">{submittedAdmission.classApplied}</strong> • Session{' '}
                    <strong className="text-amber-300">{submittedAdmission.academicYear || academicYear}</strong>
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Application No</p>
                    <p className="font-mono font-black text-[#0E2666] text-sm mt-1">
                      ADM-{new Date().getFullYear()}-{submittedAdmission.id?.slice(0, 6).toUpperCase()}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Primary Contact</p>
                    <p className="font-bold text-slate-800 text-sm mt-1">{submittedAdmission.phone}</p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4">
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Application Fee</p>
                    <p className="font-black text-emerald-700 text-sm mt-1">
                      ₹ {submittedAdmission.admissionFee || '0'} • {submittedAdmission.paymentMethod || 'CASH'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(true)}
                    className="w-full sm:w-auto px-7 py-3 bg-[#0E2666] hover:bg-[#081742] text-white rounded-xl text-sm font-extrabold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-amber-300" /> Print Official Form
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="w-full sm:w-auto px-7 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" /> Register Another Student
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // FULL-WIDTH 12-COLUMN PREMIUM BENTO LAYOUT
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Main Registration Form (9 Columns) */}
            <div className="xl:col-span-9 min-w-0">
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* STEP 1: STUDENT DETAILS */}
                {currentStep === 1 && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-fadeIn">
                    <div className="h-1 bg-gradient-to-r from-[#0E2666] via-indigo-500 to-blue-500" />
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#0E2666]/10 text-[#0E2666] flex items-center justify-center shrink-0">
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight">Student Details</h3>
                          <p className="text-xs text-slate-500 font-medium">Applicant profile, academic class & passport photo</p>
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[11px] font-black">
                        STEP 1 OF 4
                      </span>
                    </div>

                    <div className="p-5 sm:p-6">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                        {/* Photo Upload Tile */}
                        <div className="md:col-span-3 flex flex-col items-center">
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className={`w-full max-w-[180px] aspect-[4/5] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group ${
                              studentImage
                                ? 'border-[#0E2666]/40 bg-slate-50 shadow-sm'
                                : 'border-slate-300 hover:border-[#0E2666] bg-slate-50/70 hover:bg-indigo-50/30'
                            }`}
                          >
                            {studentImage ? (
                              <>
                                <img src={resolveFileUrl(studentImage)} alt="Student" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white backdrop-blur-[2px]">
                                  <Camera className="w-6 h-6 mb-1.5" />
                                  <span className="text-xs font-bold">Change Photo</span>
                                </div>
                              </>
                            ) : isUploadingPhoto ? (
                              <div className="flex flex-col items-center text-[#0E2666] gap-2">
                                <RefreshCw className="w-7 h-7 animate-spin" />
                                <span className="text-xs font-bold">Uploading...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center text-slate-400 gap-2.5 p-4 text-center group-hover:text-[#0E2666] transition-colors">
                                <div className="w-13 h-13 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center group-hover:scale-105 group-hover:border-[#0E2666]/30 transition-all">
                                  <Camera className="w-6 h-6" />
                                </div>
                                <div>
                                  <span className="block text-xs font-extrabold text-slate-700">Upload Photo</span>
                                  <span className="block text-[10px] text-slate-400 mt-0.5">JPG, PNG • Max 5MB</span>
                                </div>
                              </div>
                            )}
                          </div>
                          <input type="file" ref={fileInputRef} onChange={handlePhotoSelect} accept="image/*" className="hidden" />
                          {studentImage && (
                            <button
                              type="button"
                              onClick={() => setStudentImage('')}
                              className="mt-2.5 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Remove
                            </button>
                          )}
                        </div>

                        {/* Student Fields Grid */}
                        <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className={labelCls}>
                              Student Full Name <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={studentName}
                              onChange={e => setStudentName(e.target.value.toUpperCase())}
                              placeholder="e.g. RAHUL KUMAR"
                              className={inputUpperCls}
                            />
                          </div>

                          <div>
                            <label className={labelCls}>
                              Class Applied For <span className="text-rose-500">*</span>
                            </label>
                            <select value={classApplied} onChange={e => setClassApplied(e.target.value)} className={inputCls}>
                              {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                          </div>

                          <div>
                            <label className={labelCls}>
                              Academic Year <span className="text-rose-500">*</span>
                            </label>
                            <select value={academicYear} onChange={e => setAcademicYear(e.target.value)} className={inputCls}>
                              <option value="2026-2027">2026-2027</option>
                              <option value="2027-2028">2027-2028</option>
                            </select>
                          </div>

                          <div>
                            <label className={labelCls}>
                              Gender <span className="text-rose-500">*</span>
                            </label>
                            <div className="flex bg-slate-100 border border-slate-200 rounded-xl p-1 gap-1">
                              {(['MALE', 'FEMALE'] as const).map(g => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => setGender(g)}
                                  className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wide transition-all cursor-pointer ${
                                    gender === g
                                      ? 'bg-[#0E2666] text-white shadow-sm'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  {g}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className={labelCls}>Date of Birth</label>
                            <input
                              type="date"
                              value={dob}
                              onChange={e => setDob(e.target.value)}
                              className={inputCls}
                            />
                          </div>

                          <div>
                            <label className={labelCls}>Aadhaar Number</label>
                            <input
                              type="text"
                              maxLength={12}
                              value={aadharNo}
                              onChange={e => setAadharNo(e.target.value.replace(/\D/g, ''))}
                              placeholder="12-digit Aadhaar"
                              className={inputMonoCls}
                            />
                          </div>

                          <div>
                            <label className={labelCls}>Mother Tongue</label>
                            <select value={motherTongue} onChange={e => setMotherTongue(e.target.value)} className={inputCls}>
                              <option value="Telugu">Telugu</option>
                              <option value="English">English</option>
                              <option value="Hindi">Hindi</option>
                              <option value="Odia">Odia</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">Fields marked * are mandatory</span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="px-6 py-2.5 bg-[#0E2666] hover:bg-[#081742] text-white rounded-xl text-sm font-extrabold flex items-center gap-1.5 shadow-md shadow-[#0E2666]/15 transition-all group cursor-pointer"
                      >
                        <span>Next: Parents Details</span>
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: PARENTS & DEMOGRAPHICS */}
                {currentStep === 2 && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-fadeIn">
                    <div className="h-1 bg-gradient-to-r from-[#0E2666] via-blue-500 to-cyan-500" />
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight">Parents & Demographics</h3>
                          <p className="text-xs text-slate-500 font-medium">Father/Mother particulars, caste category & previous school</p>
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 text-[11px] font-black">
                        STEP 2 OF 4
                      </span>
                    </div>

                    <div className="p-5 sm:p-6 space-y-5">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Father Card */}
                        <div className="rounded-2xl border border-blue-200/70 bg-blue-50/30 p-4 sm:p-5 space-y-3.5">
                          <div className="flex items-center gap-2 pb-2 border-b border-blue-100">
                            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                              <User className="w-3.5 h-3.5" />
                            </span>
                            <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Father's Information</h4>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className={labelCls}>Name</label>
                              <input type="text" value={fatherName} onChange={e => setFatherName(e.target.value.toUpperCase())} placeholder="Father Name" className={inputUpperCls} />
                            </div>
                            <div>
                              <label className={labelCls}>Occupation</label>
                              <input type="text" value={fatherOccupation} onChange={e => setFatherOccupation(e.target.value.toUpperCase())} placeholder="e.g. BUSINESS" className={inputUpperCls} />
                            </div>
                            <div>
                              <label className={labelCls}>Aadhaar No</label>
                              <input type="text" maxLength={12} value={fatherAadhar} onChange={e => setFatherAadhar(e.target.value.replace(/\D/g, ''))} placeholder="12-digits" className={inputMonoCls} />
                            </div>
                            <div>
                              <label className={labelCls}>Mobile No</label>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">+91</span>
                                <input type="tel" maxLength={10} value={fatherPhone} onChange={e => setFatherPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digits" className={`${inputMonoCls} pl-10`} />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mother Card */}
                        <div className="rounded-2xl border border-rose-200/70 bg-rose-50/30 p-4 sm:p-5 space-y-3.5">
                          <div className="flex items-center gap-2 pb-2 border-b border-rose-100">
                            <span className="w-7 h-7 rounded-lg bg-rose-500 text-white flex items-center justify-center">
                              <User className="w-3.5 h-3.5" />
                            </span>
                            <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Mother's Information</h4>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className={labelCls}>Name</label>
                              <input type="text" value={motherName} onChange={e => setMotherName(e.target.value.toUpperCase())} placeholder="Mother Name" className={inputUpperCls} />
                            </div>
                            <div>
                              <label className={labelCls}>Occupation</label>
                              <input type="text" value={motherOccupation} onChange={e => setMotherOccupation(e.target.value.toUpperCase())} placeholder="e.g. HOMEMAKER" className={inputUpperCls} />
                            </div>
                            <div>
                              <label className={labelCls}>Aadhaar No</label>
                              <input type="text" maxLength={12} value={motherAadhar} onChange={e => setMotherAadhar(e.target.value.replace(/\D/g, ''))} placeholder="12-digits" className={inputMonoCls} />
                            </div>
                            <div>
                              <label className={labelCls}>Mobile No</label>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">+91</span>
                                <input type="tel" maxLength={10} value={motherPhone} onChange={e => setMotherPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digits" className={`${inputMonoCls} pl-10`} />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Demographics Card */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-3.5">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-200/80">
                          <span className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center">
                            <BookOpen className="w-3.5 h-3.5" />
                          </span>
                          <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Demographics & Previous School</h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                          <div>
                            <label className={labelCls}>Nationality</label>
                            <input type="text" value={nationality} onChange={e => setNationality(e.target.value.toUpperCase())} className={inputUpperCls} />
                          </div>
                          <div>
                            <label className={labelCls}>Religion</label>
                            <select value={religion} onChange={e => setReligion(e.target.value)} className={inputCls}>
                              <option value="Hindu">Hindu</option>
                              <option value="Muslim">Muslim</option>
                              <option value="Christian">Christian</option>
                              <option value="Jain">Jain</option>
                              <option value="Sikh">Sikh</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Caste Category <span className="text-rose-500">*</span></label>
                            <select value={caste} onChange={e => handleCasteChange(e.target.value)} className={inputCls}>
                              {AP_CASTES.categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Sub-Caste <span className="text-rose-500">*</span></label>
                            <select value={subCaste} onChange={e => setSubCaste(e.target.value)} className={inputCls}>
                              {availableSubCastes.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                            </select>
                          </div>

                          {subCaste === 'Other Sub-Caste' && (
                            <div className="sm:col-span-2">
                              <label className={labelCls}>Specify Sub-Caste <span className="text-rose-500">*</span></label>
                              <input type="text" value={customSubCaste} onChange={e => setCustomSubCaste(e.target.value.toUpperCase())} placeholder="e.g. KAPU" className={inputUpperCls} />
                            </div>
                          )}

                          <div className={subCaste === 'Other Sub-Caste' ? 'sm:col-span-2' : 'sm:col-span-2 lg:col-span-4'}>
                            <label className={labelCls}>Previous School (If Any)</label>
                            <input type="text" value={previousSchool} onChange={e => setPreviousSchool(e.target.value.toUpperCase())} placeholder="School name and location" className={inputUpperCls} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        className="px-6 py-2.5 bg-[#0E2666] hover:bg-[#081742] text-white rounded-xl text-sm font-extrabold flex items-center gap-1.5 shadow-md shadow-[#0E2666]/15 transition-all group cursor-pointer"
                      >
                        <span>Next: Address & Siblings</span>
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: ADDRESS & SIBLINGS */}
                {currentStep === 3 && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-fadeIn">
                    <div className="h-1 bg-gradient-to-r from-[#0E2666] via-teal-500 to-emerald-500" />
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                          <Home className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight">Address & Siblings</h3>
                          <p className="text-xs text-slate-500 font-medium">Residential location and brother/sister details</p>
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200/70 text-[11px] font-black">
                        STEP 3 OF 4
                      </span>
                    </div>

                    <div className="p-5 sm:p-6 space-y-5">
                      {/* Address Card */}
                      <div className="rounded-2xl border border-teal-200/70 bg-teal-50/30 p-4 sm:p-5 space-y-3.5">
                        <div className="flex items-center gap-2 pb-2 border-b border-teal-100">
                          <span className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                            <MapPin className="w-3.5 h-3.5" />
                          </span>
                          <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Residential Address</h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                          <div>
                            <label className={labelCls}>State <span className="text-rose-500">*</span></label>
                            <select value={selectedState} onChange={e => handleStateChange(e.target.value)} className={inputCls}>
                              {AP_LOCATIONS.states.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>District <span className="text-rose-500">*</span></label>
                            <select value={selectedDistrict} onChange={e => handleDistrictChange(e.target.value)} className={inputCls}>
                              {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Mandal <span className="text-rose-500">*</span></label>
                            <select value={selectedMandal} onChange={e => handleMandalChange(e.target.value)} className={inputCls}>
                              {availableMandals.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Village / Sachivalayam <span className="text-rose-500">*</span></label>
                            <select value={selectedVillage} onChange={e => setSelectedVillage(e.target.value)} className={inputCls}>
                              {availableVillages.map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                          </div>

                          {selectedVillage === 'Other Village/Sachivalayam' && (
                            <div className="sm:col-span-2">
                              <label className={labelCls}>Specify Village <span className="text-rose-500">*</span></label>
                              <input type="text" required value={customVillage} onChange={e => setCustomVillage(e.target.value.toUpperCase())} placeholder="Village Name" className={inputUpperCls} />
                            </div>
                          )}

                          <div className={selectedVillage === 'Other Village/Sachivalayam' ? 'sm:col-span-2' : 'sm:col-span-2 lg:col-span-4'}>
                            <label className={labelCls}>Door No / Street / Landmark</label>
                            <input type="text" value={doorNo} onChange={e => setDoorNo(e.target.value.toUpperCase())} placeholder="e.g. 4-12, MAIN ROAD" className={inputUpperCls} />
                          </div>
                        </div>
                      </div>

                      {/* Siblings Card */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-200/80">
                          <span className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                            <Users className="w-3.5 h-3.5" />
                          </span>
                          <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Sibling Details</h4>
                        </div>

                        <div
                          onClick={() => setHasSiblings(!hasSiblings)}
                          className={`flex items-center gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
                            hasSiblings
                              ? 'bg-amber-50 border-amber-300 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-amber-300'
                          }`}
                        >
                          <div className={hasSiblings ? 'text-amber-600' : 'text-slate-400'}>
                            {hasSiblings ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-extrabold text-sm text-slate-800">Does the applicant have siblings?</p>
                            <p className="text-xs font-medium text-slate-500">Tick if the student has a brother or sister studying</p>
                          </div>
                        </div>

                        {hasSiblings && (
                          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left">
                                <thead className="bg-slate-50 border-b border-slate-200">
                                  <tr>
                                    <th className="px-3 py-2.5 text-[10px] font-black text-slate-500 uppercase tracking-wider w-10 text-center">#</th>
                                    <th className="px-3 py-2.5 text-[10px] font-black text-slate-500 uppercase tracking-wider">Name</th>
                                    <th className="px-3 py-2.5 text-[10px] font-black text-slate-500 uppercase tracking-wider w-36">Class</th>
                                    <th className="px-3 py-2.5 text-[10px] font-black text-slate-500 uppercase tracking-wider">School</th>
                                    <th className="px-3 py-2.5 text-[10px] font-black text-slate-500 uppercase tracking-wider w-14 text-center">Del</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {siblings.map((sib, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                      <td className="px-3 py-2 text-center text-xs font-bold text-slate-400">{idx + 1}</td>
                                      <td className="p-2">
                                        <input type="text" value={sib.name} onChange={e => handleSiblingChange(idx, 'name', e.target.value)} placeholder="Name" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:bg-white focus:outline-none focus:border-[#0E2666] uppercase" />
                                      </td>
                                      <td className="p-2">
                                        <select value={sib.className} onChange={e => handleSiblingChange(idx, 'className', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:bg-white focus:outline-none focus:border-[#0E2666]">
                                          {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                                          <option value="College">College</option>
                                          <option value="Other">Other</option>
                                        </select>
                                      </td>
                                      <td className="p-2">
                                        <input type="text" value={sib.schoolName} onChange={e => handleSiblingChange(idx, 'schoolName', e.target.value)} placeholder="School Name" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:bg-white focus:outline-none focus:border-[#0E2666] uppercase" />
                                      </td>
                                      <td className="p-2 text-center">
                                        {siblings.length > 1 && (
                                          <button type="button" onClick={() => handleRemoveSibling(idx)} className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer">
                                            <Trash2 className="w-4 h-4" />
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-200 flex justify-end">
                              <button type="button" onClick={handleAddSibling} className="px-4 py-1.5 bg-white border border-amber-300 hover:bg-amber-50 text-amber-700 rounded-lg text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer">
                                <Plus className="w-3.5 h-3.5" /> Add Sibling
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(4)}
                        className="px-6 py-2.5 bg-[#0E2666] hover:bg-[#081742] text-white rounded-xl text-sm font-extrabold flex items-center gap-1.5 shadow-md shadow-[#0E2666]/15 transition-all group cursor-pointer"
                      >
                        <span>Next: Fee & Confirmation</span>
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: FEE & CONFIRMATION */}
                {currentStep === 4 && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-fadeIn">
                    <div className="h-1 bg-gradient-to-r from-[#0E2666] via-violet-500 to-emerald-500" />
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
                          <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight">Fee & Confirmation</h3>
                          <p className="text-xs text-slate-500 font-medium">Payment details, receipt & declaration</p>
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200/70 text-[11px] font-black">
                        STEP 4 OF 4
                      </span>
                    </div>

                    <div className="p-5 sm:p-6 space-y-5">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        <div className={paymentMethod === 'UPI' ? 'lg:col-span-8 space-y-4' : 'lg:col-span-12 space-y-4'}>
                          <div className="rounded-2xl border border-violet-200/70 bg-violet-50/30 p-4 sm:p-5 space-y-4">
                            <div className="flex items-center gap-2 pb-2 border-b border-violet-100">
                              <span className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center">
                                <CreditCard className="w-3.5 h-3.5" />
                              </span>
                              <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Payment Information</h4>
                            </div>

                            <div className={`grid grid-cols-1 gap-3.5 ${paymentMethod === 'CASH' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                              <div>
                                <label className={labelCls}>Application Fee (₹)</label>
                                <input
                                  type="number"
                                  value={admissionFee}
                                  onChange={e => setAdmissionFee(e.target.value)}
                                  placeholder="0"
                                  className={`${inputCls} font-black text-base text-[#0E2666]`}
                                />
                              </div>
                              <div>
                                <label className={labelCls}>Payment Method <span className="text-rose-500">*</span></label>
                                <select
                                  value={paymentMethod}
                                  onChange={e => { setPaymentMethod(e.target.value); if (e.target.value !== 'UPI') setPaymentReceipt(''); }}
                                  className={inputCls}
                                >
                                  <option value="CASH">Cash Payment</option>
                                  <option value="UPI">UPI / Scan QR</option>
                                  <option value="LATER">Pay Later</option>
                                </select>
                              </div>
                              {paymentMethod === 'CASH' && (
                                <div>
                                  <label className={labelCls}>Cash Receiver <span className="text-rose-500">*</span></label>
                                  <select
                                    value={cashReceivedTeacherName}
                                    onChange={e => {
                                      const selectedName = e.target.value;
                                      setCashReceivedTeacherName(selectedName);
                                      const found = teachers.find(t => (t.user?.name || t.name) === selectedName);
                                      setCashReceivedTeacherId(found?.id || '');
                                    }}
                                    className={`${inputCls} border-amber-300`}
                                  >
                                    <option value="">-- Select Teacher --</option>
                                    {currentUser.name && <option value={currentUser.name}>{currentUser.name} (Logged-in)</option>}
                                    {teachers.filter(t => (t.user?.name || t.name) !== currentUser.name).map(t => {
                                      const tName = t.user?.name || t.name || 'Teacher';
                                      return <option key={t.id} value={tName}>{tName}</option>;
                                    })}
                                  </select>
                                </div>
                              )}
                            </div>

                            {paymentMethod === 'UPI' && (
                              <div className="bg-white border border-violet-200 rounded-xl p-4">
                                <label className={labelCls}>
                                  Upload Payment Screenshot <span className="text-rose-500">*</span>
                                </label>
                                {paymentReceipt ? (
                                  <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 bg-emerald-500 text-white rounded-lg flex items-center justify-center">
                                        <CheckCircle2 className="w-5 h-5" />
                                      </div>
                                      <div>
                                        <p className="text-xs font-black text-slate-800">Receipt Attached</p>
                                        <a href={resolveFileUrl(paymentReceipt)} target="_blank" rel="noreferrer" className="text-[11px] text-[#0E2666] font-bold hover:underline">
                                          View Uploaded Image
                                        </a>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setPaymentReceipt('')}
                                      className="text-xs text-rose-600 hover:bg-rose-50 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => receiptInputRef.current?.click()}
                                    className="flex items-center gap-3.5 border-2 border-dashed border-violet-200 hover:border-[#0E2666] bg-slate-50/60 rounded-xl p-3.5 cursor-pointer transition-colors"
                                  >
                                    <div className="w-10 h-10 bg-violet-100 text-violet-700 rounded-lg flex items-center justify-center shrink-0">
                                      {isUploadingReceipt ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                                    </div>
                                    <div>
                                      <p className="text-xs font-extrabold text-slate-800">Click to Upload Transaction Screenshot</p>
                                      <p className="text-[11px] text-slate-500">JPG, PNG, PDF up to 10MB</p>
                                    </div>
                                    <input type="file" ref={receiptInputRef} onChange={handleReceiptSelect} accept="image/*,application/pdf" className="hidden" />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {paymentMethod === 'UPI' && (
                          <div className="lg:col-span-4 bg-gradient-to-br from-[#0E2666] to-[#081742] rounded-2xl p-5 flex flex-col items-center justify-center text-center text-white shadow-lg relative overflow-hidden">
                            <div className="flex items-center gap-1.5 text-xs font-black text-amber-300 uppercase tracking-wider mb-3">
                              <QrCode className="w-4 h-4" /> Scan to Pay UPI
                            </div>
                            <div className="p-2.5 bg-white rounded-xl shadow-md">
                              {directQrUrl && !qrImgError ? (
                                <img src={directQrUrl} alt="School UPI QR" onError={() => setQrImgError(true)} className="w-36 h-36 object-contain rounded-lg" />
                              ) : dynamicQrCodeUrl ? (
                                <img src={dynamicQrCodeUrl} alt="School UPI QR" className="w-36 h-36 object-contain rounded-lg" />
                              ) : (
                                <div className="w-36 h-36 flex items-center justify-center text-slate-400 text-xs bg-slate-50 rounded-lg border border-slate-100">
                                  QR Unavailable
                                </div>
                              )}
                            </div>
                            {activeUpiId && (
                              <div className="mt-3.5 flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 max-w-full">
                                <span className="text-xs font-mono font-bold text-white truncate">{activeUpiId}</span>
                                <button type="button" onClick={() => handleCopyUpi(activeUpiId)} className="text-amber-300 hover:text-white cursor-pointer shrink-0">
                                  {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Terms Card */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-3.5">
                        <div className="flex items-center gap-2 pb-2 border-b border-slate-200/80">
                          <span className="w-7 h-7 rounded-lg bg-rose-500 text-white flex items-center justify-center">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </span>
                          <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider">Terms and Conditions</h4>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-4 text-slate-700 text-xs sm:text-[13px] font-medium leading-relaxed">
                          <ol className="list-decimal pl-5 space-y-1.5">
                            <li>Student should obey the rules and regulations set by the management.</li>
                            <li>Student would not be allowed to move around the premises of the school without uniform.</li>
                            <li>During school time no visitor is allowed.</li>
                            <li>The management has the right to reject or accept the application if rules are not followed.</li>
                            <li>In case of any damage done to school property, the parent shall pay the equivalent loss value.</li>
                            <li>The fee must be paid in 3 terms as notified by management; otherwise fee concession will not apply.</li>
                            <li>The fee once paid will not be refunded.</li>
                          </ol>
                        </div>

                        <div
                          onClick={() => setTermsAccepted(!termsAccepted)}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                            termsAccepted
                              ? 'bg-emerald-50 border-emerald-400 shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className={termsAccepted ? 'text-emerald-600 mt-0.5' : 'text-slate-400 mt-0.5'}>
                            {termsAccepted ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 text-xs sm:text-sm">
                              I / We agree to abide by all the Terms and Conditions. <span className="text-rose-500">*</span>
                            </p>
                            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                              By checking this box, the parent/guardian acknowledges full responsibility.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" /> Previous
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-7 py-3 bg-gradient-to-r from-[#0E2666] to-emerald-600 hover:from-[#081742] hover:to-emerald-700 text-white rounded-xl text-sm font-black flex items-center gap-2 shadow-lg shadow-[#0E2666]/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isSubmitting ? (
                          <><RefreshCw className="w-4 h-4 animate-spin" /> Submitting...</>
                        ) : (
                          <><UserPlus className="w-4 h-4" /> Submit Registration</>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>

            {/* Right Sticky Live Application Preview & Checklist (3 Columns) */}
            <aside className="xl:col-span-3 space-y-4 xl:sticky xl:top-24">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                {/* Navy Identity Preview Header */}
                <div className="bg-gradient-to-br from-[#0E2666] via-[#0B1F54] to-[#081742] p-4 text-white">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                      Live Application Card
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black">
                      {academicYear}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 overflow-hidden flex items-center justify-center shrink-0">
                      {studentImage ? (
                        <img src={resolveFileUrl(studentImage)} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-black text-amber-300">{initials}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-white truncate">
                        {studentName.trim() || 'NEW APPLICANT'}
                      </p>
                      <p className="text-[11px] text-blue-200 font-semibold flex items-center gap-1 mt-0.5">
                        <GraduationCap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{classApplied} • {gender}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Metadata */}
                <div className="p-4 space-y-2.5 text-xs border-b border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 font-bold inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> Contact
                    </span>
                    <span className="font-mono font-bold text-slate-800 truncate">
                      {primaryContact ? `+91 ${primaryContact}` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 font-bold inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Location
                    </span>
                    <span className="font-bold text-slate-800 truncate max-w-[150px]">
                      {previewAddress || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 font-bold inline-flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" /> Fee
                    </span>
                    <span className="font-extrabold text-emerald-700">
                      {admissionFee ? `₹${admissionFee}` : '₹0'} • {paymentMethod}
                    </span>
                  </div>
                </div>

                {/* Progress Bar & Checklist */}
                <div className="p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-black mb-1.5">
                      <span className="text-slate-600 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0E2666]" /> Completion
                      </span>
                      <span className={completionPct === 100 ? 'text-emerald-600' : 'text-[#0E2666]'}>
                        {completionPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          completionPct === 100
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-[#0E2666] to-indigo-500'
                        }`}
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {checkItems.map((item) => (
                      <div key={item.label} className="flex items-center gap-2 text-xs">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            item.done ? 'text-emerald-500' : 'text-slate-300'
                          }`}
                        />
                        <span className={item.done ? 'font-bold text-slate-800' : 'font-medium text-slate-500'}>
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {showPrintModal && submittedAdmission && (
        <AdmissionPrintModal
          admission={submittedAdmission}
          schoolSettings={schoolSettings}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  );
};

export default AdmissionRegistrationPage;

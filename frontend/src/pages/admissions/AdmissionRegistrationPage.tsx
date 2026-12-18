import React, { useState, useEffect, useRef } from 'react';
import { 
  UserPlus, Camera, Trash2, CheckCircle2, 
  Printer, Phone, User, 
  CreditCard, RefreshCw, QrCode, Copy, Check, UserCheck, Calendar,
  Upload, FileText, Eye, AlertCircle, Users, Home, BookOpen,
  CheckSquare, Square, Plus, ShieldCheck, MapPin, Sparkles, ChevronRight,
  Info, Award, Building2, IdCard, Wallet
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
    setSubCaste('');
    setPreviousSchool('');

    setSelectedState('Andhra Pradesh');
    setSelectedDistrict('Srikakulam');
    setSelectedMandal(defaultCity);
    setSelectedVillage(defaultCity === 'Narasannapeta' ? 'Narasannapeta Main (Ward 1)' : '');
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
    { num: 1, label: 'Student Details', icon: User, color: 'indigo' },
    { num: 2, label: 'Parents & Demographics', icon: Users, color: 'blue' },
    { num: 3, label: 'Address & Siblings', icon: Home, color: 'teal' },
    { num: 4, label: 'Fee & Confirmation', icon: Wallet, color: 'purple' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/20 to-blue-50/30 pb-20">
      {/* Modern Header with Gradient */}
      <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 text-white shadow-xl shadow-indigo-500/20">
        <div className="px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center ring-4 ring-white/20">
                <UserPlus className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black tracking-tight">Student Admission Registration</h1>
                <p className="text-indigo-100 font-medium mt-1 text-sm">Academic Year {academicYear}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20">
              <Calendar className="w-5 h-5 text-indigo-200" />
              <div>
                <p className="text-xs font-semibold text-indigo-200">Session</p>
                <p className="text-sm font-black text-white">{academicYear}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step Progress Indicator - Separate Section Below Header */}
      {!submittedAdmission && (
        <div className="bg-white border-b-2 border-indigo-100 shadow-sm sticky top-0 z-50">
          <div className="px-4 sm:px-6 lg:px-8 py-6">
            <div className="max-w-5xl mx-auto">
              <div className="grid grid-cols-4 gap-2 md:gap-4">
                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  const isActive = currentStep === step.num;
                  const isComplete = currentStep > step.num;
                  return (
                    <div key={step.num} className="relative">
                      {/* Connecting Line */}
                      {idx < steps.length - 1 && (
                        <div className="hidden md:block absolute top-6 left-[60%] w-full h-0.5 z-0">
                          <div className={`h-full transition-all duration-500 ${
                            currentStep > step.num ? 'bg-emerald-400' : 'bg-slate-200'
                          }`}></div>
                        </div>
                      )}
                      
                      {/* Step Card */}
                      <div className={`relative z-10 flex flex-col items-center text-center transition-all duration-300 cursor-pointer ${
                        isActive ? 'scale-105' : 'scale-100 hover:scale-102'
                      }`}>
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 mb-3 ${
                          isComplete ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/30 ring-4 ring-emerald-100' :
                          isActive ? 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-500/30 ring-4 ring-indigo-100' :
                          'bg-slate-100 text-slate-400 border-2 border-slate-200'
                        }`}>
                          {isComplete ? <CheckCircle2 className="w-7 h-7" /> : <Icon className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className={`text-xs font-black uppercase tracking-wider mb-1 ${
                            isActive ? 'text-indigo-600' : isComplete ? 'text-emerald-600' : 'text-slate-400'
                          }`}>
                            Step {step.num}
                          </p>
                          <p className={`text-xs md:text-sm font-bold ${
                            isActive ? 'text-slate-900' : isComplete ? 'text-slate-700' : 'text-slate-500'
                          }`}>
                            {step.label}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-8">
        {submittedAdmission ? (
          // SUCCESS SCREEN
          <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-3xl p-8 md:p-12 border-2 border-emerald-100 shadow-2xl shadow-emerald-500/10 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500"></div>
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-100 rounded-full blur-3xl opacity-50 translate-x-1/2 -translate-y-1/2"></div>
              
              <div className="relative z-10">
                <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30 ring-8 ring-emerald-50">
                  <CheckCircle2 className="w-12 h-12 text-white" />
                </div>

                <div className="inline-block px-4 py-1.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-black uppercase tracking-wider mb-4">
                  Registration Successful
                </div>

                <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-2">
                  {submittedAdmission.studentName}
                </h2>

                <p className="text-slate-500 font-semibold mb-8">
                  Applied for <strong className="text-indigo-600">{submittedAdmission.classApplied}</strong> • Academic Year <strong className="text-indigo-600">{submittedAdmission.academicYear || academicYear}</strong>
                </p>

                <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 border-2 border-indigo-100 rounded-2xl p-6 max-w-md mx-auto text-left space-y-4 mb-8">
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                    <span className="text-sm font-bold text-slate-500">Application No</span>
                    <span className="font-mono font-black text-indigo-600 text-lg">ADM-{new Date().getFullYear()}-{submittedAdmission.id?.slice(0, 6).toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200">
                    <span className="text-sm font-bold text-slate-500">Primary Contact</span>
                    <span className="font-bold text-slate-800">{submittedAdmission.phone}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-500">Application Fee</span>
                    <span className="font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">₹ {submittedAdmission.admissionFee || '0'} ({submittedAdmission.paymentMethod || 'CASH'})</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(true)}
                    className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2 group"
                  >
                    <Printer className="w-5 h-5 group-hover:scale-110 transition-transform" /> Print Official Form
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="w-full sm:w-auto px-8 py-4 bg-white border-2 border-slate-200 hover:border-slate-300 text-slate-700 rounded-2xl font-bold transition-all flex items-center justify-center gap-2"
                  >
                    <UserPlus className="w-5 h-5" /> Register Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // REGISTRATION FORM
          <div className="flex flex-col lg:flex-row gap-8 max-w-7xl mx-auto">
            {/* Left Sidebar - Quick Tips */}
            <div className="lg:w-80 shrink-0 space-y-6">
              <div className="bg-gradient-to-br from-amber-50 to-orange-50/50 rounded-3xl p-6 border-2 border-amber-100 shadow-lg shadow-amber-500/10 sticky top-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-white">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className="font-black text-lg text-slate-800">Quick Tips</h3>
                </div>
                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 shrink-0"></div>
                    <span className="font-medium"><strong className="font-black">Student Photo:</strong> Clear passport-size photo recommended</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 shrink-0"></div>
                    <span className="font-medium"><strong className="font-black">Mobile:</strong> At least one parent's mobile is mandatory</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 shrink-0"></div>
                    <span className="font-medium"><strong className="font-black">UPI Payment:</strong> Screenshot is mandatory for UPI</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 shrink-0"></div>
                    <span className="font-medium"><strong className="font-black">Terms:</strong> Read & accept before submitting</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Main Form */}
            <div className="flex-1">
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* STEP 1: STUDENT DETAILS */}
                {currentStep === 1 && (
                  <div className="bg-white rounded-3xl shadow-xl shadow-indigo-500/5 border-2 border-indigo-100 overflow-hidden animate-fadeIn">
                    <div className="bg-gradient-to-r from-indigo-500 to-blue-500 p-6">
                      <div className="flex items-center gap-3 text-white">
                        <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-xl">Student Details</h3>
                          <p className="text-indigo-100 text-sm font-medium">Basic information and passport photo</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 md:p-8 space-y-8">
                      {/* Photo Upload Section */}
                      <div className="flex flex-col md:flex-row gap-8 items-start">
                        <div className="flex flex-col items-center w-full md:w-auto">
                          <div 
                            onClick={() => fileInputRef.current?.click()}
                            className={`w-48 h-56 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group ${
                              studentImage ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 bg-slate-50 hover:bg-indigo-50/30'
                            }`}
                          >
                            {studentImage ? (
                              <>
                                <img src={resolveFileUrl(studentImage)} alt="Student" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white backdrop-blur-sm">
                                  <Camera className="w-7 h-7 mb-2" />
                                  <span className="text-sm font-bold">Change Photo</span>
                                </div>
                              </>
                            ) : isUploadingPhoto ? (
                              <div className="flex flex-col items-center text-indigo-500 gap-3">
                                <RefreshCw className="w-8 h-8 animate-spin" />
                                <span className="text-sm font-bold">Uploading...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center text-slate-400 gap-3 p-6 text-center group-hover:text-indigo-500 transition-colors">
                                <div className="w-16 h-16 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center group-hover:scale-110 group-hover:border-indigo-300 transition-all duration-300">
                                  <Camera className="w-7 h-7" />
                                </div>
                                <div>
                                  <span className="block text-sm font-bold text-slate-700">Upload Photo</span>
                                  <span className="block text-xs text-slate-400 mt-1">JPG, PNG up to 5MB</span>
                                </div>
                              </div>
                            )}
                          </div>
                          <input type="file" ref={fileInputRef} onChange={handlePhotoSelect} accept="image/*" className="hidden" />
                          {studentImage && (
                            <button type="button" onClick={() => setStudentImage('')} className="mt-3 text-sm font-bold text-rose-500 hover:text-rose-600 bg-rose-50 hover:bg-rose-100 px-4 py-2 rounded-xl transition-colors flex items-center gap-2">
                              <Trash2 className="w-4 h-4" /> Remove Photo
                            </button>
                          )}
                        </div>

                        {/* Student Details Form */}
                        <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div className="md:col-span-2">
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Student Full Name <span className="text-rose-500">*</span>
                            </label>
                            <input 
                              type="text" required value={studentName} onChange={e => setStudentName(e.target.value.toUpperCase())}
                              placeholder="e.g. RAHUL KUMAR"
                              className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all uppercase"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Class Applied For <span className="text-rose-500">*</span>
                            </label>
                            <select value={classApplied} onChange={e => setClassApplied(e.target.value)} className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all">
                              {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Academic Year <span className="text-rose-500">*</span>
                            </label>
                            <select value={academicYear} onChange={e => setAcademicYear(e.target.value)} className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all">
                              <option value="2026-2027">2026-2027</option>
                              <option value="2027-2028">2027-2028</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Gender <span className="text-rose-500">*</span>
                            </label>
                            <div className="flex bg-slate-50 border-2 border-slate-200 rounded-xl p-1.5 gap-1">
                              {(['MALE', 'FEMALE'] as const).map(g => (
                                <button
                                  key={g} type="button" onClick={() => setGender(g)}
                                  className={`flex-1 py-2.5 rounded-lg text-xs font-black uppercase tracking-wide transition-all ${
                                    gender === g ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  {g}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Date of Birth
                            </label>
                            <input 
                              type="date" value={dob} onChange={e => setDob(e.target.value)}
                              className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Aadhaar Number
                            </label>
                            <input 
                              type="text" maxLength={12} value={aadharNo} onChange={e => setAadharNo(e.target.value.replace(/\D/g, ''))}
                              placeholder="12-digit Aadhaar"
                              className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                              Mother Tongue
                            </label>
                            <select value={motherTongue} onChange={e => setMotherTongue(e.target.value)} className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all">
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

                    <div className="p-6 bg-slate-50 border-t-2 border-slate-100 flex justify-end">
                      <button 
                        type="button" 
                        onClick={() => setCurrentStep(2)}
                        className="px-8 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all group"
                      >
                        Next Step <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: PARENTS & DEMOGRAPHICS */}
                {currentStep === 2 && (
                  <div className="bg-white rounded-3xl shadow-xl shadow-blue-500/5 border-2 border-blue-100 overflow-hidden animate-fadeIn">
                    <div className="bg-gradient-to-r from-blue-500 to-teal-500 p-6">
                      <div className="flex items-center gap-3 text-white">
                        <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-xl">Parents & Demographics</h3>
                          <p className="text-blue-100 text-sm font-medium">Guardian details and government information</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 md:p-8 space-y-8">
                      {/* Father Details */}
                      <div className="bg-gradient-to-br from-blue-50 to-sky-50/50 border-2 border-blue-100 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-5">
                          <div className="w-8 h-8 rounded-lg bg-blue-500 text-white flex items-center justify-center">
                            <User className="w-4 h-4" />
                          </div>
                          <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Father's Information</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Name</label>
                            <input type="text" value={fatherName} onChange={e => setFatherName(e.target.value.toUpperCase())} placeholder="Father Name" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all uppercase" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Occupation</label>
                            <input type="text" value={fatherOccupation} onChange={e => setFatherOccupation(e.target.value.toUpperCase())} placeholder="e.g. BUSINESS" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all uppercase" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Aadhaar No</label>
                            <input type="text" maxLength={12} value={fatherAadhar} onChange={e => setFatherAadhar(e.target.value.replace(/\D/g, ''))} placeholder="12-digits" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Mobile No</label>
                            <div className="relative">
                              <span className="absolute left-4 top-3.5 text-xs font-bold text-slate-400">+91</span>
                              <input type="tel" maxLength={10} value={fatherPhone} onChange={e => setFatherPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digits" className="w-full pl-12 pr-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all" />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Mother Details */}
                      <div className="bg-gradient-to-br from-pink-50 to-rose-50/50 border-2 border-pink-100 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-5">
                          <div className="w-8 h-8 rounded-lg bg-pink-500 text-white flex items-center justify-center">
                            <User className="w-4 h-4" />
                          </div>
                          <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Mother's Information</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Name</label>
                            <input type="text" value={motherName} onChange={e => setMotherName(e.target.value.toUpperCase())} placeholder="Mother Name" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 transition-all uppercase" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Occupation</label>
                            <input type="text" value={motherOccupation} onChange={e => setMotherOccupation(e.target.value.toUpperCase())} placeholder="e.g. HOMEMAKER" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 transition-all uppercase" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Aadhaar No</label>
                            <input type="text" maxLength={12} value={motherAadhar} onChange={e => setMotherAadhar(e.target.value.replace(/\D/g, ''))} placeholder="12-digits" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 transition-all" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Mobile No</label>
                            <div className="relative">
                              <span className="absolute left-4 top-3.5 text-xs font-bold text-slate-400">+91</span>
                              <input type="tel" maxLength={10} value={motherPhone} onChange={e => setMotherPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digits" className="w-full pl-12 pr-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-pink-500/10 focus:border-pink-500 transition-all" />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Demographics */}
                      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-5">
                          <div className="w-8 h-8 rounded-lg bg-slate-700 text-white flex items-center justify-center">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Demographics & Previous School</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Nationality</label>
                            <input type="text" value={nationality} onChange={e => setNationality(e.target.value.toUpperCase())} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-slate-500/10 focus:border-slate-500 transition-all uppercase" />
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Religion</label>
                            <select value={religion} onChange={e => setReligion(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-slate-500/10 focus:border-slate-500 transition-all">
                              <option value="Hindu">Hindu</option>
                              <option value="Muslim">Muslim</option>
                              <option value="Christian">Christian</option>
                              <option value="Jain">Jain</option>
                              <option value="Sikh">Sikh</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Caste Category <span className="text-rose-500">*</span></label>
                            <select value={caste} onChange={e => handleCasteChange(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-slate-500/10 focus:border-slate-500 transition-all">
                              {AP_CASTES.categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Sub-Caste <span className="text-rose-500">*</span></label>
                            <select value={subCaste} onChange={e => setSubCaste(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-slate-500/10 focus:border-slate-500 transition-all">
                              {availableSubCastes.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                            </select>
                          </div>

                          {subCaste === 'Other Sub-Caste' && (
                            <div className="md:col-span-2">
                              <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Specify Sub-Caste <span className="text-rose-500">*</span></label>
                              <input type="text" value={customSubCaste} onChange={e => setCustomSubCaste(e.target.value.toUpperCase())} placeholder="e.g. KAPU" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-slate-500/10 focus:border-slate-500 transition-all uppercase" />
                            </div>
                          )}

                          <div className={subCaste === 'Other Sub-Caste' ? '' : 'md:col-span-2'}>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Previous School</label>
                            <input type="text" value={previousSchool} onChange={e => setPreviousSchool(e.target.value.toUpperCase())} placeholder="Name and location (if any)" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-slate-500/10 focus:border-slate-500 transition-all uppercase" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-slate-50 border-t-2 border-slate-100 flex justify-between">
                      <button 
                        type="button" 
                        onClick={() => setCurrentStep(1)}
                        className="px-6 py-3.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold flex items-center gap-2 transition-all"
                      >
                        <ChevronRight className="w-5 h-5 rotate-180" /> Previous
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setCurrentStep(3)}
                        className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all group"
                      >
                        Next Step <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: ADDRESS & SIBLINGS */}
                {currentStep === 3 && (
                  <div className="bg-white rounded-3xl shadow-xl shadow-teal-500/5 border-2 border-teal-100 overflow-hidden animate-fadeIn">
                    <div className="bg-gradient-to-r from-teal-500 to-emerald-500 p-6">
                      <div className="flex items-center gap-3 text-white">
                        <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                          <Home className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-xl">Address & Siblings</h3>
                          <p className="text-teal-100 text-sm font-medium">Residential address and family information</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 md:p-8 space-y-8">
                      {/* Address Section */}
                      <div className="bg-gradient-to-br from-teal-50 to-emerald-50/50 border-2 border-teal-100 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-5">
                          <div className="w-8 h-8 rounded-lg bg-teal-500 text-white flex items-center justify-center">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Residential Address</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">State <span className="text-rose-500">*</span></label>
                            <select value={selectedState} onChange={e => handleStateChange(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all">
                              {AP_LOCATIONS.states.map(st => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">District <span className="text-rose-500">*</span></label>
                            <select value={selectedDistrict} onChange={e => handleDistrictChange(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all">
                              {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Mandal <span className="text-rose-500">*</span></label>
                            <select value={selectedMandal} onChange={e => handleMandalChange(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all">
                              {availableMandals.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Village / Sachivalayam <span className="text-rose-500">*</span></label>
                            <select value={selectedVillage} onChange={e => setSelectedVillage(e.target.value)} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all">
                              {availableVillages.map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                          </div>

                          {selectedVillage === 'Other Village/Sachivalayam' && (
                            <div className="md:col-span-2">
                              <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Specify Village <span className="text-rose-500">*</span></label>
                              <input type="text" required value={customVillage} onChange={e => setCustomVillage(e.target.value.toUpperCase())} placeholder="Village Name" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all uppercase" />
                            </div>
                          )}

                          <div className={selectedVillage === 'Other Village/Sachivalayam' ? "md:col-span-2" : "md:col-span-4"}>
                            <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Door No / Street / Landmark</label>
                            <input type="text" value={doorNo} onChange={e => setDoorNo(e.target.value.toUpperCase())} placeholder="e.g. 4-12, MAIN ROAD" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 transition-all uppercase" />
                          </div>
                        </div>
                      </div>

                      {/* Siblings Section */}
                      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-5">
                          <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                            <Users className="w-4 h-4" />
                          </div>
                          <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Sibling Details</h4>
                        </div>

                        <div 
                          onClick={() => setHasSiblings(!hasSiblings)}
                          className={`flex items-center gap-4 p-5 rounded-xl border-2 transition-all cursor-pointer mb-5 ${
                            hasSiblings ? 'bg-amber-50 border-amber-400' : 'bg-white border-slate-200 hover:border-amber-300'
                          }`}
                        >
                          <div className={hasSiblings ? 'text-amber-500' : 'text-slate-400'}>
                            {hasSiblings ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
                          </div>
                          <div>
                            <p className="font-black text-slate-800">Does the applicant have siblings?</p>
                            <p className="text-xs font-semibold text-slate-500 mt-1">Check this if the student has a brother or sister</p>
                          </div>
                        </div>

                        {hasSiblings && (
                          <div className="border-2 border-slate-200 rounded-xl overflow-hidden bg-white">
                            <div className="overflow-x-auto">
                              <table className="w-full text-left">
                                <thead className="bg-slate-50 border-b-2 border-slate-200">
                                  <tr>
                                    <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider w-12 text-center">#</th>
                                    <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">Name</th>
                                    <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider w-40">Class</th>
                                    <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">School</th>
                                    <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider w-16 text-center">Action</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {siblings.map((sib, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                      <td className="p-4 text-center font-bold text-slate-400">{idx + 1}</td>
                                      <td className="p-3">
                                        <input type="text" value={sib.name} onChange={e => handleSiblingChange(idx, 'name', e.target.value)} placeholder="Name" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all uppercase" />
                                      </td>
                                      <td className="p-3">
                                        <select value={sib.className} onChange={e => handleSiblingChange(idx, 'className', e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all">
                                          {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                                          <option value="College">College</option>
                                          <option value="Other">Other</option>
                                        </select>
                                      </td>
                                      <td className="p-3">
                                        <input type="text" value={sib.schoolName} onChange={e => handleSiblingChange(idx, 'schoolName', e.target.value)} placeholder="School Name" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all uppercase" />
                                      </td>
                                      <td className="p-3 text-center">
                                        {siblings.length > 1 && (
                                          <button type="button" onClick={() => handleRemoveSibling(idx)} className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors">
                                            <Trash2 className="w-5 h-5" />
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="p-4 bg-slate-50 border-t-2 border-slate-200 flex justify-end">
                              <button type="button" onClick={handleAddSibling} className="px-5 py-2.5 bg-white border-2 border-amber-300 hover:border-amber-500 text-amber-700 rounded-xl font-bold text-sm flex items-center gap-2 shadow-sm transition-all hover:shadow-md">
                                <Plus className="w-4 h-4" /> Add Another Sibling
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-6 bg-slate-50 border-t-2 border-slate-100 flex justify-between">
                      <button 
                        type="button" 
                        onClick={() => setCurrentStep(2)}
                        className="px-6 py-3.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold flex items-center gap-2 transition-all"
                      >
                        <ChevronRight className="w-5 h-5 rotate-180" /> Previous
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setCurrentStep(4)}
                        className="px-8 py-3.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-teal-500/20 transition-all group"
                      >
                        Next Step <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: FEE & CONFIRMATION */}
                {currentStep === 4 && (
                  <div className="bg-white rounded-3xl shadow-xl shadow-purple-500/5 border-2 border-purple-100 overflow-hidden animate-fadeIn">
                    <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-6">
                      <div className="flex items-center gap-3 text-white">
                        <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                          <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-xl">Fee & Confirmation</h3>
                          <p className="text-purple-100 text-sm font-medium">Payment details and terms acceptance</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 md:p-8 space-y-8">
                      {/* Payment Section */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className={paymentMethod === 'UPI' ? "lg:col-span-7 space-y-6" : "lg:col-span-12 space-y-6"}>
                          <div className="bg-gradient-to-br from-purple-50 to-pink-50/50 border-2 border-purple-100 rounded-2xl p-6">
                            <div className="flex items-center gap-2 mb-5">
                              <div className="w-8 h-8 rounded-lg bg-purple-500 text-white flex items-center justify-center">
                                <CreditCard className="w-4 h-4" />
                              </div>
                              <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Payment Information</h4>
                            </div>

                            <div className={`grid grid-cols-1 gap-4 ${paymentMethod === 'CASH' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                              <div>
                                <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Application Fee (₹)</label>
                                <input type="number" value={admissionFee} onChange={e => setAdmissionFee(e.target.value)} placeholder="0" className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-lg font-black text-purple-700 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all" />
                              </div>
                              <div>
                                <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Payment Method <span className="text-rose-500">*</span></label>
                                <select value={paymentMethod} onChange={e => { setPaymentMethod(e.target.value); if (e.target.value !== 'UPI') setPaymentReceipt(''); }} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all">
                                  <option value="CASH">Cash Payment</option>
                                  <option value="UPI">UPI / Scan QR</option>
                                  <option value="LATER">Pay Later</option>
                                </select>
                              </div>
                              {paymentMethod === 'CASH' && (
                                <div>
                                  <label className="block text-xs font-black text-slate-600 uppercase tracking-wider mb-2">Cash Receiver <span className="text-rose-500">*</span></label>
                                  <select value={cashReceivedTeacherName} onChange={e => { const selectedName = e.target.value; setCashReceivedTeacherName(selectedName); const found = teachers.find(t => (t.user?.name || t.name) === selectedName); setCashReceivedTeacherId(found?.id || ''); }} className="w-full px-4 py-3 bg-white border-2 border-amber-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all">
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
                              <div className="mt-6 bg-purple-100 border-2 border-purple-200 rounded-xl p-5">
                                <label className="block text-xs font-black text-purple-900 uppercase tracking-wider mb-3">Upload Payment Screenshot <span className="text-rose-500">*</span></label>
                                {paymentReceipt ? (
                                  <div className="flex items-center justify-between bg-white border-2 border-emerald-200 rounded-xl p-4 shadow-sm">
                                    <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                                        <CheckCircle2 className="w-6 h-6" />
                                      </div>
                                      <div>
                                        <p className="text-sm font-black text-slate-800">Receipt Attached</p>
                                        <a href={resolveFileUrl(paymentReceipt)} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 font-bold hover:underline">View Uploaded Image</a>
                                      </div>
                                    </div>
                                    <button type="button" onClick={() => setPaymentReceipt('')} className="text-xs text-rose-500 hover:text-rose-700 font-bold px-4 py-2 rounded-lg hover:bg-rose-50 transition-colors">Remove</button>
                                  </div>
                                ) : (
                                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border-2 border-dashed border-purple-200 rounded-xl p-4 cursor-pointer hover:border-purple-400 transition-colors" onClick={() => receiptInputRef.current?.click()}>
                                    <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                                        {isUploadingReceipt ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
                                      </div>
                                      <div className="text-left">
                                        <p className="text-sm font-black text-slate-800">Upload Transaction Screenshot</p>
                                        <p className="text-xs font-semibold text-slate-500">JPG, PNG, PDF up to 10MB</p>
                                      </div>
                                    </div>
                                    <input type="file" ref={receiptInputRef} onChange={handleReceiptSelect} accept="image/*,application/pdf" className="hidden" />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {paymentMethod === 'UPI' && (
                          <div className="lg:col-span-5 bg-slate-900 rounded-3xl p-6 flex flex-col items-center text-center shadow-2xl shadow-slate-900/30 text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-3xl opacity-20 translate-x-1/2 -translate-y-1/2"></div>
                            <div className="flex items-center gap-2 text-sm font-black text-white/90 mb-4 z-10">
                              <QrCode className="w-5 h-5 text-purple-400" /> School UPI QR Code
                            </div>
                            <div className="p-3 bg-white rounded-2xl shadow-xl z-10">
                              {directQrUrl && !qrImgError ? (
                                <img src={directQrUrl} alt="School UPI QR" onError={() => setQrImgError(true)} className="w-40 h-40 object-contain rounded-xl" />
                              ) : dynamicQrCodeUrl ? (
                                <img src={dynamicQrCodeUrl} alt="School UPI QR" className="w-40 h-40 object-contain rounded-xl" />
                              ) : (
                                <div className="w-40 h-40 flex items-center justify-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-100">QR Unavailable</div>
                              )}
                            </div>
                            {activeUpiId && (
                              <div className="mt-5 flex items-center gap-3 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20 z-10">
                                <span className="text-sm font-mono font-bold text-white">{activeUpiId}</span>
                                <button type="button" onClick={() => handleCopyUpi(activeUpiId)} className="text-purple-300 hover:text-white p-1 rounded transition-colors">
                                  {copiedUpi ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Terms Section */}
                      <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-6">
                        <div className="flex items-center gap-2 mb-5">
                          <div className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <h4 className="font-black text-sm text-slate-800 uppercase tracking-wide">Terms and Conditions</h4>
                        </div>

                        <div className="bg-white border-2 border-slate-200 rounded-xl p-5 text-slate-700 text-sm font-medium leading-relaxed mb-5">
                          <ol className="list-decimal pl-5 space-y-2.5">
                            <li>Student should obey the rules and regulations set by the management.</li>
                            <li>Student would not be allowed to move around the premises of the school without uniform.</li>
                            <li>During school time no visitor is allowed.</li>
                            <li>The management has the right to reject or accept the application. The name of the student will be struck out if the students fail to follow the rules and regulations of the school.</li>
                            <li>In case of any damage done to any of property of the school, the parent would pay the loss equal to the value of damage property.</li>
                            <li>The fee would be collected in 3 terms and mentioned by management. Otherwise fee concession will not be allowed.</li>
                            <li>The fee once paid will not be refunded.</li>
                          </ol>
                        </div>

                        <div 
                          onClick={() => setTermsAccepted(!termsAccepted)}
                          className={`flex items-start gap-4 p-5 rounded-xl border-2 transition-all cursor-pointer ${
                            termsAccepted ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className={termsAccepted ? 'text-emerald-500' : 'text-slate-400'}>
                            {termsAccepted ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
                          </div>
                          <div>
                            <p className="font-black text-slate-800 text-sm md:text-base">I / We agree to abide by all the Terms and Conditions. <span className="text-rose-500">*</span></p>
                            <p className="text-xs font-semibold text-slate-500 mt-1">By checking this box, the parent/guardian acknowledges full legal responsibility.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-slate-50 border-t-2 border-slate-100 flex justify-between">
                      <button 
                        type="button" 
                        onClick={() => setCurrentStep(3)}
                        className="px-6 py-3.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold flex items-center gap-2 transition-all"
                      >
                        <ChevronRight className="w-5 h-5 rotate-180" /> Previous
                      </button>
                      <button 
                        type="submit" 
                        disabled={isSubmitting}
                        className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-black flex items-center gap-2 shadow-lg shadow-purple-500/30 transition-all group disabled:opacity-70 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? (
                          <><RefreshCw className="w-5 h-5 animate-spin" /> Submitting...</>
                        ) : (
                          <><UserPlus className="w-5 h-5 group-hover:scale-110 transition-transform" /> Submit Registration <ChevronRight className="w-5 h-5" /></>
                        )}
                      </button>
                    </div>
                  </div>
                )}

              </form>
            </div>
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

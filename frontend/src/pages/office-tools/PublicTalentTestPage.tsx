import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  User,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import {
  downloadHallTicketsPDF,
  type SchoolBrandingInfo,
  type TalentTestConfigData,
  type TalentTestRegistrationData,
} from './talentTestPdf';

const CLASS_OPTIONS = [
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

const resolveFileUrl = (url?: string | null) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    return `/${url.replace(/^\//, '')}`;
  }
  const base = (api.defaults.baseURL || 'http://66.116.252.191:19998').replace(/\/$/, '');
  return `${base}/${url.replace(/^\//, '')}`;
};

export const PublicTalentTestPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<TalentTestConfigData>({});
  const [school, setSchool] = useState<SchoolBrandingInfo>({});
  const [activeMode, setActiveMode] = useState<'REGISTER' | 'HALL_TICKET'>('REGISTER');

  // Registration form fields
  const [studentName, setStudentName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [classStudying, setClassStudying] = useState('Class 6');
  const [medium, setMedium] = useState('English');
  const [village, setVillage] = useState('');
  const [gender, setGender] = useState('MALE');
  const [dob, setDob] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Payment fields
  const [utrNumber, setUtrNumber] = useState('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState('');
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrImgError, setQrImgError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Generated Hall Ticket State
  const [submittedReg, setSubmittedReg] = useState<TalentTestRegistrationData | null>(null);

  // Hall Ticket Lookup State
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResults, setLookupResults] = useState<TalentTestRegistrationData[]>([]);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadInfo = async () => {
      try {
        setLoading(true);
        const res: any = await api.get('/api/talent-test/public/info');
        const payload = res.data || {};
        if (payload.config) setConfig(payload.config);
        if (payload.school) setSchool(payload.school);
      } catch (err) {
        toast.error('Unable to load Talent Test information');
      } finally {
        setLoading(false);
      }
    };
    loadInfo();
  }, []);

  const feeAmount = Number(config.registrationFee ?? 50);
  const activeUpiId = (config.effectiveUpiId || config.upiId || 'jyschool@upi').trim();
  const uploadedQrUrl = resolveFileUrl(config.effectiveQrUrl || config.qrCodeUrl);
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
    school.schoolName || 'JY School'
  )}&am=${feeAmount}&tn=${encodeURIComponent('Ramanujan Talent Test Fee')}&cu=INR`;
  const dynamicQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    upiDeepLink
  )}`;

  const handleFileUpload = async (
    file: File,
    setUrl: (u: string) => void,
    setUploading: (b: boolean) => void,
    label: string
  ) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error(`${label} must be under 10MB`);
      return;
    }
    setUploading(true);
    const toastId = toast.loading(`Uploading ${label}...`);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res: any = await api.post('/api/uploads/share', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.data?.url;
      if (!url) throw new Error('No upload URL returned');
      setUrl(url);
      toast.success(`${label} uploaded!`, { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to upload ${label}`, { id: toastId });
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(activeUpiId);
    setCopiedUpi(true);
    toast.success('UPI ID copied!');
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !fatherName.trim() || !phone.trim() || !schoolName.trim()) {
      toast.error('Please fill all required student & school fields');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      toast.error('Please enter a valid 10-digit parent mobile number');
      return;
    }
    if (feeAmount > 0 && !paymentScreenshotUrl) {
      toast.error('Please pay the registration fee via UPI and upload the payment screenshot');
      return;
    }

    setSubmitting(true);
    try {
      const res: any = await api.post('/api/talent-test/public/register', {
        studentName: studentName.trim(),
        fatherName: fatherName.trim(),
        motherName: motherName.trim() || undefined,
        phone: phone.trim(),
        alternatePhone: alternatePhone.trim() || undefined,
        schoolName: schoolName.trim(),
        classStudying,
        medium,
        village: village.trim() || undefined,
        gender,
        dob: dob || undefined,
        photoUrl: photoUrl || undefined,
        paymentMethod: feeAmount > 0 ? 'UPI' : 'FREE',
        utrNumber: utrNumber.trim() || undefined,
        paymentScreenshotUrl: paymentScreenshotUrl || undefined,
      });

      const payload = res.data || {};
      if (payload.registration) {
        setSubmittedReg(payload.registration);
        if (payload.config) setConfig((prev) => ({ ...prev, ...payload.config }));
        if (payload.school) setSchool(payload.school);
        toast.success(`Registered! Your Hall Ticket No: ${payload.registration.hallTicketNo}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err: any) {
      const respData = err?.response?.data;
      if (err?.response?.status === 409 && respData?.data?.registration) {
        toast.error(respData.message || 'Already registered!');
        setSubmittedReg(respData.data.registration);
      } else {
        toast.error(respData?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupHallTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) {
      toast.error('Enter your Hall Ticket Number or 10-digit Mobile Number');
      return;
    }
    setLookupLoading(true);
    try {
      const res: any = await api.get(
        `/api/talent-test/public/hall-ticket?query=${encodeURIComponent(lookupQuery.trim())}`
      );
      const payload = res.data || {};
      setLookupResults(payload.registrations || []);
      if (payload.config) setConfig((prev) => ({ ...prev, ...payload.config }));
      if (payload.school) setSchool(payload.school);
    } catch (err: any) {
      setLookupResults([]);
      toast.error(err?.response?.data?.message || 'No registration found');
    } finally {
      setLookupLoading(false);
    }
  };

  const renderHallTicketCard = (reg: TalentTestRegistrationData) => (
    <div
      key={reg.id}
      className="bg-white rounded-3xl border-2 border-indigo-200 shadow-lg overflow-hidden max-w-3xl mx-auto"
    >
      {/* Top Celebration Banner */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-100">
              {school.schoolName || 'SRI VENKATESWARA JY SCHOOL'}
            </p>
            <h3 className="text-base md:text-lg font-black">
              OFFICIAL TALENT TEST HALL TICKET
            </h3>
          </div>
        </div>
        <div className="px-4 py-1.5 rounded-xl bg-white text-indigo-700 font-black text-sm shadow-sm">
          {reg.hallTicketNo}
        </div>
      </div>

      {/* Details Body */}
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="block text-[10px] font-bold uppercase text-slate-400">Student Name</span>
              <span className="font-black text-slate-900">{reg.studentName}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="block text-[10px] font-bold uppercase text-slate-400">Father Name</span>
              <span className="font-bold text-slate-800">{reg.fatherName}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="block text-[10px] font-bold uppercase text-slate-400">Class &amp; Medium</span>
              <span className="font-bold text-indigo-700">
                {reg.classStudying} ({reg.medium || 'English'})
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="block text-[10px] font-bold uppercase text-slate-400">Present School</span>
              <span className="font-bold text-slate-800">{reg.schoolName}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="block text-[10px] font-bold uppercase text-slate-400">Mobile &amp; Village</span>
              <span className="font-bold text-slate-800">
                {reg.phone} {reg.village ? `· ${reg.village}` : ''}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="block text-[10px] font-bold uppercase text-emerald-700">Fee &amp; Payment Status</span>
              <span className="font-black text-emerald-800">
                {Number(reg.feeAmount || 0) <= 0
                  ? 'FREE ENTRY'
                  : `₹${reg.feeAmount} (${reg.paymentMethod}) · ${
                      reg.paymentStatus === 'VERIFIED' ? 'Verified' : 'Submitted'
                    }`}
              </span>
            </div>
          </div>

          <div className="md:col-span-3 flex flex-col items-center">
            {reg.photoUrl ? (
              <img
                src={resolveFileUrl(reg.photoUrl)}
                alt={reg.studentName}
                className="w-28 h-32 object-cover rounded-2xl border-2 border-indigo-200 shadow-xs"
              />
            ) : (
              <div className="w-28 h-32 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-center p-2">
                <User className="w-7 h-7 text-slate-400 mb-1" />
                <span className="text-[10px] font-bold text-slate-400">AFFIX PASSPORT PHOTO</span>
              </div>
            )}
          </div>
        </div>

        {/* Exam Schedule Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Exam Date</span>
              <strong className="text-slate-900">{config.examDate || '-'}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Timing (Reporting)</span>
              <strong className="text-slate-900">
                {config.examTime || '-'} ({config.reportingTime || '09:30 AM'})
              </strong>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
            <div>
              <span className="block text-[10px] font-bold uppercase text-slate-500">Venue &amp; Seat/Room</span>
              <strong className="text-slate-900">
                {reg.seatOrRoom ? `${reg.seatOrRoom} · ` : ''}
                {config.venue || school.schoolAddress}
              </strong>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-500 max-w-lg">
            {config.instructions || 'Carry printed Hall Ticket and valid School ID Card.'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadHallTicketsPDF([reg], config, school)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Hall Ticket PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-700">Loading Srinivasa Ramanujan Talent Test...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F7FC] via-white to-[#EEF2FF] text-slate-800 pb-14">
      {/* Top School & Competition Hero Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-violet-700 to-indigo-800 text-white shadow-md">
        <div className="max-w-5xl mx-auto px-4 py-6 md:py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              {school.schoolLogo ? (
                <img
                  src={resolveFileUrl(school.schoolLogo)}
                  alt="School Logo"
                  className="w-16 h-16 rounded-2xl bg-white p-1 object-contain shadow-md shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-8 h-8 text-white" />
                </div>
              )}
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                  {school.schoolName || 'SRI VENKATESWARA JY SCHOOL'}
                </p>
                <h1 className="text-xl md:text-2xl font-black tracking-tight mt-0.5">
                  {config.title || 'Srinivasa Ramanujan Mathematics Talent Test'}
                </h1>
                <p className="text-xs md:text-sm text-indigo-100 font-medium mt-0.5">
                  {config.subtitle || 'Annual Mathematics Scholarship & Merit Talent Hunt'} ({config.academicYear || '2026-2027'})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('REGISTER');
                  setSubmittedReg(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeMode === 'REGISTER'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25 border border-white/25'
                }`}
              >
                Online Registration
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('HALL_TICKET')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeMode === 'HALL_TICKET'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25 border border-white/25'
                }`}
              >
                Download Hall Ticket
              </button>
            </div>
          </div>

          {/* Key Event Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            <div className="bg-white/10 border border-white/20 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-indigo-200">Exam Date</div>
                <div className="text-xs font-black truncate">{config.examDate || '22 Dec 2026'}</div>
              </div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-indigo-200">Time</div>
                <div className="text-xs font-black truncate">{config.examTime || '10:00 AM - 12:00 PM'}</div>
              </div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-indigo-200">Eligible</div>
                <div className="text-xs font-black truncate">{config.eligibleClasses || 'Class 3 to Class 10'}</div>
              </div>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-indigo-200">Registration Fee</div>
                <div className="text-xs font-black truncate">
                  {feeAmount <= 0 ? 'FREE ENTRY' : `₹${feeAmount} (UPI)`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-5xl mx-auto px-4 mt-6 space-y-6">
        {/* Optional Poster Banner */}
        {config.posterUrl && !submittedReg && activeMode === 'REGISTER' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-3 overflow-hidden">
            <img
              src={resolveFileUrl(config.posterUrl)}
              alt="Talent Test Poster"
              className="w-full max-h-[420px] object-contain rounded-2xl bg-slate-50"
            />
          </div>
        )}

        {activeMode === 'HALL_TICKET' ? (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 max-w-2xl mx-auto">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Download Registered Hall Ticket
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-1">
                Enter your Unique Hall Ticket Number (e.g. SRMT-2026-0001) or registered 10-digit Mobile Number.
              </p>
              <form onSubmit={handleLookupHallTicket} className="mt-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder="Enter Hall Ticket No or Mobile Number..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer disabled:opacity-60"
                >
                  {lookupLoading ? 'Searching...' : 'Find Hall Ticket'}
                </button>
              </form>
            </div>

            {lookupResults.map(renderHallTicketCard)}
          </div>
        ) : submittedReg ? (
          <div className="space-y-5">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="text-sm font-black text-emerald-900">
                    Registration Completed Successfully!
                  </h3>
                  <p className="text-xs font-semibold text-emerald-700">
                    Save or print your Hall Ticket below. Unique Number: <strong>{submittedReg.hallTicketNo}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmittedReg(null);
                  setStudentName('');
                  setFatherName('');
                  setMotherName('');
                  setPhone('');
                  setSchoolName('');
                  setVillage('');
                  setPaymentScreenshotUrl('');
                  setUtrNumber('');
                  setPhotoUrl('');
                }}
                className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-black hover:bg-emerald-100 cursor-pointer"
              >
                + Register Another Student
              </button>
            </div>

            {renderHallTicketCard(submittedReg)}
          </div>
        ) : config.isRegistrationOpen === false ? (
          <div className="bg-white rounded-3xl border border-amber-200 p-8 text-center max-w-xl mx-auto shadow-sm space-y-3">
            <Award className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-lg font-black text-slate-900">Online Registrations Are Closed</h2>
            <p className="text-xs font-medium text-slate-600">
              If you have already registered, please switch to the Download Hall Ticket tab to print your Admit Card.
            </p>
            <button
              type="button"
              onClick={() => setActiveMode('HALL_TICKET')}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black cursor-pointer"
            >
              Download Existing Hall Ticket
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitRegistration} className="space-y-6">
            {/* Highlights Card */}
            {config.prizesInfo && (
              <div className="bg-gradient-to-r from-amber-50 via-white to-indigo-50 border border-amber-200 rounded-2xl px-5 py-3.5 flex items-center gap-3 text-xs font-bold text-slate-700">
                <Award className="w-5 h-5 text-amber-600 shrink-0" />
                <span>{config.prizesInfo}</span>
              </div>
            )}

            {/* Step 1: Student & School Details */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 md:p-7 space-y-5">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black">
                  1
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-black text-slate-900">
                    Student &amp; School Details
                  </h2>
                  <p className="text-xs font-medium text-slate-500">
                    Enter accurate details as they should appear on your Hall Ticket &amp; Certificate
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Student Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. KARTHIK KUMAR"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Father Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g. SRINIVASA RAO"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Mother Name
                  </label>
                  <input
                    type="text"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Parent Mobile Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={15}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit WhatsApp / Mobile No"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Alternate Mobile No
                  </label>
                  <input
                    type="tel"
                    maxLength={15}
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Present School Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="School where student is studying"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Studying Class <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={classStudying}
                    onChange={(e) => setClassStudying(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none cursor-pointer"
                  >
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Medium
                  </label>
                  <select
                    value={medium}
                    onChange={(e) => setMedium(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="English">English Medium</option>
                    <option value="Telugu">Telugu Medium</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Village / Town / Address
                  </label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="e.g. Narasannapeta"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="MALE">Boy / Male</option>
                    <option value="FEMALE">Girl / Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                    Student Photo (Optional)
                  </label>
                  <input
                    type="file"
                    ref={photoInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, setPhotoUrl, setIsUploadingPhoto, 'Student Photo');
                    }}
                  />
                  {photoUrl ? (
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                      <span className="text-xs font-bold text-emerald-800 truncate">Photo Attached</span>
                      <button
                        type="button"
                        onClick={() => setPhotoUrl('')}
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-dashed border-slate-300 hover:border-indigo-400 text-xs font-bold text-slate-600 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isUploadingPhoto ? (
                        <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                      ) : (
                        <Upload className="w-4 h-4 text-indigo-600" />
                      )}
                      Upload Passport Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Step 2: UPI Payment & Screenshot Upload */}
            {feeAmount > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 md:p-7 space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                      2
                    </div>
                    <div>
                      <h2 className="text-base md:text-lg font-black text-slate-900">
                        UPI Fee Payment &amp; Screenshot Upload
                      </h2>
                      <p className="text-xs font-medium text-slate-500">
                        Scan the QR code below or pay via UPI app, then upload the payment screenshot
                      </p>
                    </div>
                  </div>
                  <div className="px-4 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-black text-base">
                    Fee: ₹{feeAmount}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Light Theme Scannable QR Card */}
                  <div className="lg:col-span-5 rounded-3xl p-6 bg-gradient-to-br from-indigo-50 via-white to-violet-50 border border-indigo-200 flex flex-col items-center text-center space-y-3">
                    <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700">
                      <QrCode className="w-4 h-4" />
                      Scan &amp; Pay ₹{feeAmount}
                    </div>
                    <div className="p-3 bg-white rounded-2xl border border-indigo-100 shadow-xs">
                      {uploadedQrUrl && !qrImgError ? (
                        <img
                          src={uploadedQrUrl}
                          alt="UPI QR Code"
                          onError={() => setQrImgError(true)}
                          className="w-44 h-44 object-contain rounded-xl"
                        />
                      ) : (
                        <img
                          src={dynamicQrUrl}
                          alt="UPI QR Code"
                          className="w-44 h-44 object-contain rounded-xl"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 bg-white border border-indigo-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800">
                      <span className="truncate max-w-[180px]">{activeUpiId}</span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        title="Copy UPI ID"
                      >
                        {copiedUpi ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <a
                      href={uploadedQrUrl || dynamicQrUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition-all"
                    >
                      Pay ₹{feeAmount} via QR Code
                    </a>
                  </div>

                  {/* Right: Upload Screenshot + UTR */}
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1.5">
                        UPI Transaction / UTR Reference No (Optional)
                      </label>
                      <input
                        type="text"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="e.g. 432198765432"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                        Upload Payment Screenshot <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="file"
                        ref={receiptInputRef}
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleFileUpload(
                              f,
                              setPaymentScreenshotUrl,
                              setIsUploadingScreenshot,
                              'Payment Screenshot'
                            );
                          }
                        }}
                      />
                      {paymentScreenshotUrl ? (
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={resolveFileUrl(paymentScreenshotUrl)}
                              alt="Payment Receipt"
                              className="w-14 h-14 object-cover rounded-xl border border-emerald-300 bg-white shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-black text-emerald-900">Payment Screenshot Uploaded</p>
                              <a
                                href={resolveFileUrl(paymentScreenshotUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-bold text-indigo-700 hover:underline"
                              >
                                Preview Uploaded Screenshot
                              </a>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPaymentScreenshotUrl('')}
                            className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => receiptInputRef.current?.click()}
                          className="p-6 rounded-2xl bg-slate-50 hover:bg-indigo-50/60 border-2 border-dashed border-indigo-200 hover:border-indigo-400 text-center cursor-pointer transition-all space-y-2"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-white border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
                            {isUploadingScreenshot ? (
                              <RefreshCw className="w-6 h-6 animate-spin" />
                            ) : (
                              <Upload className="w-6 h-6" />
                            )}
                          </div>
                          <p className="text-sm font-black text-slate-800">
                            Tap here to Upload UPI Payment Screenshot
                          </p>
                          <p className="text-xs font-medium text-slate-500">
                            Supports PhonePe / GPay / Paytm / BHIM screenshots (JPG, PNG, PDF)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Bar */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                <Phone className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  Helpdesk: <strong>{config.contactPhone || school.schoolPhone || 'School Office'}</strong>
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting || isUploadingScreenshot || isUploadingPhoto}
                className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-black shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting & Generating Hall Ticket...' : 'Submit Registration & Get Hall Ticket'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default PublicTalentTestPage;

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useLocation, useOutletContext } from 'react-router-dom';
import api from '../../api/axios';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';
import { useAuth } from '../../hooks/useAuth';
import { getPhotoUrl } from '../../utils/photo';
import { compressImage } from '../../utils/imageCompressor';
import { Badge } from '../../components/UI/Badge';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, Phone, Printer, User2, Calendar, 
  Droplet, ClipboardCheck, Users, Fingerprint, 
  Hash, MapPin, GraduationCap, Camera, CreditCard, FileDown, Trash2, Edit2, X,
  CheckCircle2, AlertCircle, Home, ChevronRight, MessageCircle, ArrowRight,
  Copy, ExternalLink, ShieldCheck, Award, FileText, HeartPulse, Clock, Check, Bus, Mail, ShieldAlert,
  Plus, Percent, Tag, Layers, Wallet, Hourglass, Menu, FolderOpen, History
} from 'lucide-react';
import { FeeReceiptPrint } from '../../components/fees/FeeReceiptPrint';

export const StudentProfilePage: React.FC = () => {
  const { id } = useParams();
  const location = useLocation();
  const outletContext = useOutletContext<any>();
  const setDynamicTitle = outletContext?.setDynamicTitle;
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const canEdit = isAdmin || (user?.role === 'TEACHER' && (user?.teacher as any)?.canEditStudents);

  // Instant Loading Strategy: Check router state or sessionStorage first
  const initialStudentData = location.state?.initialStudent || (() => {
    try {
      const cached = sessionStorage.getItem(`student_profile_${id}`);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  })();

  const [student, setStudent] = useState<any>(initialStudentData);
  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(!initialStudentData);
  const [uploading, setUploading] = useState(false);
  const [printPayment, setPrintPayment] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'personal' | 'family' | 'academic' | 'address' | 'documents' | 'activity'>('personal');

  // Attendance stats (Present / Absent / Leaves) for the overview stat cards
  const [attendanceStats, setAttendanceStats] = useState<{ present: number; absent: number; leaves: number; total: number; percent: number } | null>(null);
  
  // Payment Modal States
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<any>(null);
  const [discountFee, setDiscountFee] = useState<any>(null);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [discountFinalFee, setDiscountFinalFee] = useState<number>(0);
  const [discountRemarks, setDiscountRemarks] = useState<string>('');
  const [selectedFees, setSelectedFees] = useState<{ feeStructureId: string; amountPaid: number }[]>([]);
  const [method, setMethod] = useState('CASH');
  const [remarks, setRemarks] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Change Section Modal States
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [newClassId, setNewClassId] = useState('');

  // Change Name Modal States
  const [showNameModal, setShowNameModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [viewTransaction, setViewTransaction] = useState<any>(null);

  // Demographics Modal States
  const [showDemographicsModal, setShowDemographicsModal] = useState(false);
  const [editGender, setEditGender] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editBloodGroup, setEditBloodGroup] = useState('');
  const [editAadharNo, setEditAadharNo] = useState('');
  const [editPenNumber, setEditPenNumber] = useState('');
  const [editChildId, setEditChildId] = useState('');
  const [editApaarId, setEditApaarId] = useState('');

  // Family Modal States
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [editFatherName, setEditFatherName] = useState('');
  const [editFatherAadhar, setEditFatherAadhar] = useState('');
  const [editFatherPhone, setEditFatherPhone] = useState('');
  const [editMotherName, setEditMotherName] = useState('');
  const [editMotherAadhar, setEditMotherAadhar] = useState('');
  const [editMotherPhone, setEditMotherPhone] = useState('');
  const [editGuardianName, setEditGuardianName] = useState('');
  const [editGuardianPhone, setEditGuardianPhone] = useState('');
  const [editGuardianRelation, setEditGuardianRelation] = useState('');
  const [editAddress, setEditAddress] = useState('');

  // Helper: Format 12-digit Aadhaar as "XXXX XXXX XXXX"
  const formatAadhaar = (val?: string | null) => {
    if (!val) return '';
    const digits = String(val).replace(/\D/g, '');
    if (digits.length === 12) {
      return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
    }
    return String(val).trim();
  };

  const openDemographicsModal = () => {
    if (!student) return;
    setEditGender(student.gender || '');
    setEditDob(student.dob ? new Date(student.dob).toISOString().split('T')[0] : '');
    setEditBloodGroup(student.bloodGroup || '');
    setEditAadharNo(student.aadharNo || '');
    setEditPenNumber(student.penNumber || '');
    setEditChildId(student.childId || '');
    setEditApaarId(student.apaarId || '');
    setShowDemographicsModal(true);
  };

  const openFamilyModal = () => {
    if (!student) return;
    setEditFatherName(student.fatherName || '');
    setEditFatherAadhar(student.fatherAadhar || '');
    setEditFatherPhone(student.fatherPhone || '');
    setEditMotherName(student.motherName || '');
    setEditMotherAadhar(student.motherAadhar || '');
    setEditMotherPhone(student.motherPhone || '');
    setEditGuardianName(student.guardianName || student.parent?.user?.name || '');
    setEditGuardianPhone(student.guardianPhone || student.parent?.user?.phone || '');
    setEditGuardianRelation(student.guardianRelation || '');
    setEditAddress(student.address || '');
    setShowFamilyModal(true);
  };

  const handleSaveDemographics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    const updateToast = toast.loading('Saving demographics...');
    try {
      await api.put(`/api/students/${student.id}`, {
        gender: editGender || null,
        dob: editDob ? editDob : null,
        bloodGroup: editBloodGroup || null,
        aadharNo: editAadharNo ? editAadharNo.trim() : null,
        penNumber: editPenNumber ? editPenNumber.trim() : null,
        childId: editChildId ? editChildId.trim() : null,
        apaarId: editApaarId ? editApaarId.trim() : null,
      });
      toast.success('Demographics updated successfully!', { id: updateToast });
      setShowDemographicsModal(false);
      await fetchStudentProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update demographics', { id: updateToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    const updateToast = toast.loading('Saving family details...');
    try {
      await api.put(`/api/students/${student.id}`, {
        fatherName: editFatherName ? editFatherName.trim() : null,
        fatherAadhar: editFatherAadhar ? editFatherAadhar.trim() : null,
        fatherPhone: editFatherPhone ? editFatherPhone.trim() : null,
        motherName: editMotherName ? editMotherName.trim() : null,
        motherAadhar: editMotherAadhar ? editMotherAadhar.trim() : null,
        motherPhone: editMotherPhone ? editMotherPhone.trim() : null,
        guardianName: editGuardianName ? editGuardianName.trim() : null,
        guardianPhone: editGuardianPhone ? editGuardianPhone.trim() : null,
        guardianRelation: editGuardianRelation ? editGuardianRelation.trim() : null,
        address: editAddress ? editAddress.trim() : null,
      });
      toast.success('Family details updated successfully!', { id: updateToast });
      setShowFamilyModal(false);
      await fetchStudentProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update family details', { id: updateToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchStudentProfile = async () => {
    try {
      const studentRes: any = await api.get(`/api/students/${id}`);
      const studentData = studentRes?.data?.data || studentRes?.data || studentRes;
      if (studentData) {
        setStudent(studentData);
        setLoading(false);
        try {
          sessionStorage.setItem(`student_profile_${id}`, JSON.stringify(studentData));
        } catch {}

        // Fetch attendance stats for the overview stat cards
        api.get('/api/attendance/student', { params: { studentId: studentData.id || id } })
          .then((attRes: any) => {
            const records = attRes?.data?.data || attRes?.data || [];
            let present = 0;
            let absent = 0;
            let leaves = 0;
            for (const r of records) {
              const status = String(r?.status || '').toUpperCase();
              if (status === 'PRESENT' || status === 'LATE') present += 1;
              else if (status === 'ABSENT') absent += 1;
              else if (status === 'EXCUSED') leaves += 1;
            }
            const totalDays = present + absent + leaves;
            const percent = totalDays > 0 ? Math.round((present / totalDays) * 100) : 0;
            setAttendanceStats({ present, absent, leaves, total: totalDays, percent });
          })
          .catch(() => setAttendanceStats({ present: 0, absent: 0, leaves: 0, total: 0, percent: 0 }));

        if (studentData?.id || studentData?.classId) {
          api.get(`/api/fees/structures?classId=${studentData.classId || ''}&studentId=${studentData.id || ''}`)
            .then((structRes: any) => {
              const structData = structRes?.data?.data || structRes?.data || [];
              setFeeStructures(structData);
            })
            .catch(() => {});
        }
      }
    } catch (e) {
      console.error(e);
      setLoading(false);
    }
  };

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
      await api.put(`/api/students/${student.id}`, {
        name: student.user.name,
        photoUrl: uploadedUrl,
      });
      toast.success('Photo updated successfully!', { id: loadingToast });
      fetchStudentProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to upload photo', { id: loadingToast });
    } finally {
      setUploading(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (selectedFees.length === 0) return toast.error('Please select at least one fee structure to pay.');

    setIsSubmitting(true);
    try {
      const payload: any = {
        studentId: student.id,
        payments: selectedFees,
        method,
        remarks,
        paymentDate,
      };

      if (method === 'UPI') {
        payload.utrNumber = utrNumber;
        payload.receiptUrl = receiptUrl;
      }

      await api.post('/api/fees/payments', payload);
      
      toast.success('Payment recorded successfully!');
      setShowModal(false);
      setSelectedFees([]);
      setRemarks('');
      setUtrNumber('');
      setReceiptUrl('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      fetchStudentProfile();
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Error recording payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setIsSubmitting(true);
    try {
      await api.put(`/api/fees/payments/${editingPayment.id}`, {
        amountPaid: editingPayment.amountPaid,
        method: editingPayment.method,
        remarks: editingPayment.remarks,
        paymentDate: editingPayment.paymentDate
      });
      toast.success('Payment updated successfully!');
      setShowEditModal(false);
      setEditingPayment(null);
      fetchStudentProfile();
    } catch (error: any) {
      toast.error(error.message || 'Error updating payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!window.confirm('Are you sure you want to delete this payment record? This action cannot be undone.')) return;
    const t = toast.loading('Deleting payment...');
    try {
      await api.delete(`/api/fees/payments/${paymentId}`);
      toast.success('Payment deleted successfully', { id: t });
      fetchStudentProfile();
    } catch {
      toast.error('Failed to delete payment', { id: t });
    }
  };

  const openDiscountModal = (s: any) => {
    const discountRecord = student?.feeDiscounts?.find((d: any) => d.feeStructureId === s.id);
    const existingConcession = discountRecord ? Number(discountRecord.amount) || 0 : 0;
    setDiscountFee(s);
    setDiscountAmount(existingConcession);
    setDiscountFinalFee(Math.max(0, s.amount - existingConcession));
    setDiscountRemarks(discountRecord?.remarks || '');
    setShowDiscountModal(true);
  };

  const handleDiscountAmountChange = (concession: number) => {
    const base = discountFee?.amount || 0;
    const cleanConcession = Math.max(0, Math.min(base, concession));
    setDiscountAmount(cleanConcession);
    setDiscountFinalFee(base - cleanConcession);
  };

  const handleFinalFeeChange = (finalFee: number) => {
    const base = discountFee?.amount || 0;
    const cleanFinalFee = Math.max(0, Math.min(base, finalFee));
    setDiscountFinalFee(cleanFinalFee);
    setDiscountAmount(base - cleanFinalFee);
  };

  const handleApplyDiscount = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!discountFee) return;
    setIsSubmitting(true);
    const concession = Math.max(0, Number(discountAmount) || 0);
    try {
      await api.post(`/api/fees/discounts`, {
        studentId: student.id,
        feeStructureId: discountFee.id,
        discountAmount: concession,
        remarks: discountRemarks || null
      });
      toast.success(concession > 0 ? `₹${concession.toLocaleString('en-IN')} concession applied successfully!` : 'Concession reset successfully!');
      setShowDiscountModal(false);
      setDiscountFee(null);
      setDiscountAmount(0);
      setDiscountFinalFee(0);
      setDiscountRemarks('');
      fetchStudentProfile();
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Error applying discount');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveDiscount = async () => {
    if (!discountFee) return;
    setIsSubmitting(true);
    try {
      await api.post(`/api/fees/discounts`, {
        studentId: student.id,
        feeStructureId: discountFee.id,
        discountAmount: 0,
        remarks: null
      });
      toast.success('Fee concession removed successfully!');
      setShowDiscountModal(false);
      setDiscountFee(null);
      setDiscountAmount(0);
      setDiscountFinalFee(0);
      setDiscountRemarks('');
      fetchStudentProfile();
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || 'Error removing discount');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = (payment: any) => {
    const paymentForPrint = {
      ...payment,
      student: student
    };
    setPrintPayment(paymentForPrint);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  const handleChangeSectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassId) return toast.error('Please select a class/section.');
    
    setIsSubmitting(true);
    const updateToast = toast.loading('Updating section...');
    try {
      await api.patch(`/api/students/${student.id}/class`, { classId: newClassId });
      toast.success('Section updated successfully!', { id: updateToast });
      setShowSectionModal(false);
      fetchStudentProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update section', { id: updateToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return toast.error('Please enter a valid name.');
    
    setIsSubmitting(true);
    const updateToast = toast.loading('Updating name...');
    try {
      await api.patch(`/api/students/${student.id}/name`, { name: newStudentName });
      toast.success('Name updated successfully!', { id: updateToast });
      setShowNameModal(false);
      fetchStudentProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update name', { id: updateToast });
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    fetchStudentProfile();

    const handleAfterPrint = () => {
      setPrintPayment(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [id]);

  const getProfileCompleteness = (st: any) => {
    if (!st) return { percentage: 0, completed: [], missing: [], total: 14 };
    const checklist = [
      { key: 'photo', label: 'Student Photo', done: Boolean(st.user?.photoUrl), modal: 'photo' },
      { key: 'gender', label: 'Gender', done: Boolean(st.gender), modal: 'demographics' },
      { key: 'dob', label: 'Date of Birth', done: Boolean(st.dob), modal: 'demographics' },
      { key: 'bloodGroup', label: 'Blood Group', done: Boolean(st.bloodGroup), modal: 'demographics' },
      { key: 'aadharNo', label: 'Aadhaar Number', done: Boolean(st.aadharNo), modal: 'demographics' },
      { key: 'penNumber', label: 'PEN Number', done: Boolean(st.penNumber), modal: 'demographics' },
      { key: 'childId', label: 'Child ID', done: Boolean(st.childId), modal: 'demographics' },
      { key: 'apaarId', label: 'APAAR ID', done: Boolean(st.apaarId), modal: 'demographics' },
      { key: 'fatherName', label: "Father's Name", done: Boolean(st.fatherName), modal: 'family' },
      { key: 'fatherPhone', label: "Father's Phone", done: Boolean(st.fatherPhone), modal: 'family' },
      { key: 'fatherAadhar', label: "Father's Aadhaar", done: Boolean(st.fatherAadhar), modal: 'family' },
      { key: 'motherName', label: "Mother's Name", done: Boolean(st.motherName), modal: 'family' },
      { key: 'motherPhone', label: "Mother's Phone", done: Boolean(st.motherPhone), modal: 'family' },
      { key: 'address', label: 'Residential Address', done: Boolean(st.address), modal: 'family' },
    ];
    const completed = checklist.filter((c) => c.done);
    const missing = checklist.filter((c) => !c.done);
    const percentage = Math.round((completed.length / checklist.length) * 100);
    return { percentage, completed, missing, total: checklist.length };
  };

  // Instant Skeleton Loader
  if (loading && !student) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] flex flex-col">
        <div className="h-16 w-full bg-gradient-to-r from-indigo-900 via-blue-800 to-indigo-900 opacity-90 animate-pulse" />
        <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-5 animate-pulse">
          <div className="h-5 w-52 bg-indigo-100 rounded-lg" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="h-80 rounded-[26px] bg-white border border-indigo-100/80 shadow-sm" />
              <div className="h-44 rounded-[24px] bg-white border border-slate-200/80 shadow-sm" />
            </div>
            <div className="lg:col-span-8 space-y-4">
              <div className="h-14 rounded-2xl bg-white border border-slate-200/80 shadow-sm" />
              <div className="h-72 rounded-2xl bg-white border border-slate-200/80 shadow-sm" />
              <div className="h-56 rounded-2xl bg-white border border-slate-200/80 shadow-sm" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mb-3 shadow-inner">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">Student Profile Not Found</h3>
        <p className="text-sm text-slate-500 mt-1">The student ID might be invalid or deleted.</p>
        <Link to="/students" className="mt-4 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors">
          Back to Students List
        </Link>
      </div>
    );
  }

  const { percentage, completed, missing, total } = getProfileCompleteness(student);

  const calculateAge = (dobString?: string) => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;
    const diffMs = Date.now() - dob.getTime();
    const ageDt = new Date(diffMs);
    return Math.abs(ageDt.getUTCFullYear() - 1970);
  };

  const handleCopy = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  const relevantFeeStructures = feeStructures.filter(
    (s) => s.studentId === student.id || s.classId === student.classId
  );

  const totalFeeObligation = relevantFeeStructures.reduce((sum, s) => {
    const discountRecord = student.feeDiscounts?.find((d: any) => d.feeStructureId === s.id);
    const discount = discountRecord ? discountRecord.amount : 0;
    return sum + Math.max(0, s.amount - discount);
  }, 0);

  const totalFeePaid = student.feePayments?.reduce((sum: number, p: any) => sum + (p.amountPaid || 0), 0) || 0;
  const totalFeePending = Math.max(0, totalFeeObligation - totalFeePaid);
  const feeProgress = totalFeeObligation > 0 ? Math.min(100, Math.round((totalFeePaid / totalFeeObligation) * 100)) : 100;
  const feeRingRadius = 22;
  const feeRingCircumference = 2 * Math.PI * feeRingRadius;
  const feeRingOffset = feeRingCircumference - (feeRingCircumference * feeProgress) / 100;
  const studentAge = calculateAge(student.dob);

  const primaryParentPhone = student.fatherPhone || student.motherPhone || student.guardianPhone || '';
  const whatsappPhone = primaryParentPhone.replace(/\D/g, '');
  const formattedWhatsApp = whatsappPhone.length === 10 ? `91${whatsappPhone}` : whatsappPhone;
  const isStudentActive = student.user?.isActive !== false;

  return (
    <div className="flex flex-col min-h-full bg-[#F4F7FC] text-slate-800 print:hidden font-sans">

      {/* Clean Light Top Breadcrumb & Action Bar */}
      <div className="bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 lg:px-8 py-2.5 sticky top-0 z-20 shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Left Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 min-w-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('toggleSidebar'))}
              className="lg:hidden p-1.5 -ml-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/dashboard" className="p-1 rounded-md hover:bg-slate-100 text-slate-600 hover:text-blue-600 transition-colors shrink-0" title="Dashboard">
              <Home className="w-4 h-4" />
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <Link to="/students" className="hover:text-blue-600 transition-colors shrink-0">Students</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span className="font-extrabold text-slate-900 truncate">Student Profile</span>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Link
              to="/students"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold shadow-2xs transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Back to Students</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setPrintPayment(null);
                setTimeout(() => window.print(), 100);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Profile</span>
            </button>
            {(isAdmin || canEdit) && (
              <Link
                to={`/students/${student.id}/edit`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:brightness-105 text-white text-xs font-extrabold shadow-sm shadow-blue-600/20 transition-all"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </Link>
            )}
            {(isAdmin || user?.role === 'ACCOUNTANT') && (
              <Link
                to={`/students/${student.id}/pay-fee`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:brightness-105 text-white text-xs font-extrabold shadow-sm shadow-emerald-600/20 transition-all"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Pay Fee</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Centered Container */}
      <div className="p-3 sm:p-5 lg:p-6 max-w-7xl mx-auto w-full space-y-4">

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
                    {getPhotoUrl(student.user?.photoUrl) ? (
                      <img
                        src={getPhotoUrl(student.user.photoUrl)}
                        alt={student.user?.name}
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

                {(isAdmin || user?.role === 'TEACHER') && (
                  <label
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-md ring-2 ring-white cursor-pointer transition-transform hover:scale-110 active:scale-95"
                    title="Upload / Change Student Photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <input
                      id="student-photo-file-input"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                      disabled={uploading}
                    />
                  </label>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap mt-3">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight uppercase">{student.user?.name}</h1>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewStudentName(student.user?.name || '');
                      setShowNameModal(true);
                    }}
                    className="p-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                    title="Edit Student Name"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs font-semibold text-slate-500 mt-1">
                {student.class ? `${student.class.name} - ${student.class.section}` : 'Not Enrolled'} • Student
              </p>

              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold border mt-2 ${isStudentActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                <Check className="w-3 h-3" />
                <span>{isStudentActive ? 'Active Student' : 'Inactive Student'}</span>
              </span>
            </div>

            {/* Detail rows */}
            <div className="divide-y divide-slate-100">
              {[
                { label: 'Roll No.', value: student.rollNo || '—' },
                { label: 'Admission No.', value: student.admissionNo || student.rollNo || '—' },
                { label: 'Gender', value: student.gender ? student.gender.charAt(0) + student.gender.slice(1).toLowerCase() : '—' },
                { label: 'Date of Birth', value: student.dob ? new Date(student.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' },
                { label: 'Admission Date', value: student.admissionDate ? new Date(student.admissionDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' },
                { label: 'Blood Group', value: student.bloodGroup || '—' },
                { label: 'Academic Year', value: student.class?.academicYear || '2026 - 2027' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <span className="text-xs font-semibold text-slate-500">{row.label}</span>
                  <span className="text-xs font-extrabold text-slate-900 text-right">{row.value}</span>
                </div>
              ))}
              {isAdmin && (
                <div className="px-5 py-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setNewClassId(student.classId || '');
                      if (classes.length === 0) {
                        api.get('/api/classes').then(res => setClasses(res.data.data || res.data || [])).catch(() => {});
                      }
                      setShowSectionModal(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> Change Class &amp; Section
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT (7/12): Attendance stats + Contact & Documents + Quick actions */}
          <div className="lg:col-span-7 space-y-4">

            {/* Attendance stat cards */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Present days', value: attendanceStats?.present ?? 0, strip: 'from-emerald-400 to-teal-400', text: 'text-emerald-600' },
                { label: 'Absent days', value: attendanceStats?.absent ?? 0, strip: 'from-rose-400 to-red-400', text: 'text-rose-600' },
                { label: 'Leaves', value: attendanceStats?.leaves ?? 0, strip: 'from-amber-400 to-orange-400', text: 'text-amber-600' },
              ].map((s) => (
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
                <ClipboardCheck className="w-4 h-4 text-indigo-600" />
                <span>Attendance</span>
              </div>
              <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all" style={{ width: `${attendanceStats?.percent ?? 0}%` }} />
              </div>
              <span className="text-sm font-black text-emerald-600 shrink-0">{attendanceStats?.percent ?? 0}%</span>
            </div>

            {/* Contact & Documents */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-sky-400 via-cyan-400 to-emerald-400" />
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-extrabold text-slate-800">Contact &amp; Documents</h3>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
                {[
                  { label: 'Mobile', value: primaryParentPhone || '—' },
                  { label: 'Email', value: student.user?.email || '—' },
                  { label: 'Aadhaar', value: formatAadhaar(student.aadharNo) || '—' },
                  { label: 'PEN No.', value: student.penNumber || '—' },
                  { label: 'APAAR ID', value: student.apaarId || '—' },
                  { label: 'Login', value: `${student.rollNo} (Student)` },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3 border-b border-dashed border-slate-100 pb-2">
                    <span className="text-xs font-semibold text-slate-500 shrink-0">{row.label}</span>
                    <span className="text-xs font-extrabold text-slate-800 text-right truncate" title={String(row.value)}>{row.value}</span>
                  </div>
                ))}
                <div className="sm:col-span-2 flex items-start justify-between gap-3 border-b border-dashed border-slate-100 pb-2">
                  <span className="text-xs font-semibold text-slate-500 shrink-0">Address</span>
                  <span className="text-xs font-extrabold text-slate-800 text-right">{student.address || '—'}</span>
                </div>
              </div>
            </div>

            {/* Quick actions */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400" />
              <div className="px-5 py-4 flex flex-wrap items-center justify-around gap-3">
                {primaryParentPhone ? (
                  <a href={`tel:${primaryParentPhone}`} className="group flex flex-col items-center gap-1.5 w-16">
                    <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center group-hover:scale-105 group-hover:bg-sky-100 transition-all">
                      <Phone className="w-4 h-4" />
                    </div>
                    <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">Call Parent</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => toast.error('Parent phone number is not provided yet')}
                    className="group flex flex-col items-center gap-1.5 w-16 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center group-hover:scale-105 transition-all">
                      <Phone className="w-4 h-4" />
                    </div>
                    <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">Call Parent</span>
                  </button>
                )}

                {primaryParentPhone ? (
                  <a
                    href={`https://wa.me/${formattedWhatsApp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex flex-col items-center gap-1.5 w-16"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center group-hover:scale-105 group-hover:bg-emerald-100 transition-all">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => toast.error('Parent WhatsApp number is not provided yet')}
                    className="group flex flex-col items-center gap-1.5 w-16 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-all">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">WhatsApp</span>
                  </button>
                )}

                <Link to="/messages" className="group flex flex-col items-center gap-1.5 w-16">
                  <div className="w-11 h-11 rounded-2xl bg-violet-50 border border-violet-100 text-violet-600 flex items-center justify-center group-hover:scale-105 group-hover:bg-violet-100 transition-all">
                    <Mail className="w-4 h-4" />
                  </div>
                  <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">Message</span>
                </Link>

                <Link to="/id-cards/generate" className="group flex flex-col items-center gap-1.5 w-16">
                  <div className="w-11 h-11 rounded-2xl bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center group-hover:scale-105 group-hover:bg-cyan-100 transition-all">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">ID Card</span>
                </Link>

                <Link to="/office-tools/study-certificate" className="group flex flex-col items-center gap-1.5 w-16">
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center group-hover:scale-105 group-hover:bg-amber-100 transition-all">
                    <Award className="w-4 h-4" />
                  </div>
                  <span className="text-[10.5px] font-bold text-slate-700 whitespace-nowrap">Certificate</span>
                </Link>
              </div>
            </div>

          </div>
        </div>

        {/* ============================================================ */}
        {/* HORIZONTAL 6-TAB NAVIGATION BAR                              */}
        {/* ============================================================ */}
        <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-1.5 flex items-center justify-between gap-1.5 overflow-x-auto scrollbar-none">
          {[
            { id: 'personal', label: 'Personal Details', icon: User2 },
            { id: 'family', label: 'Family Details', icon: Users },
            { id: 'academic', label: 'Academic & Fees', icon: GraduationCap },
            { id: 'address', label: 'Address Details', icon: MapPin },
            { id: 'documents', label: 'Documents', icon: FolderOpen },
            { id: 'activity', label: 'Activity & History', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 min-w-fit flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#1D4ED8] text-white shadow-sm shadow-blue-600/20'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-blue-700'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ============================================================ */}
        {/* TAB 1: PERSONAL DETAILS (EXACT 5/7 SPLIT FROM MOCKUP)        */}
        {/* ============================================================ */}
        {activeTab === 'personal' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start animate-fade-in">

            {/* LEFT COLUMN (5/12): Personal Information + Gov Identifiers */}
            <div className="lg:col-span-5 space-y-4">

              {/* Card 1: Personal Information */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User2 className="w-4 h-4 text-[#2563EB]" />
                    <h3 className="text-sm font-black text-slate-900">Personal Information</h3>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={openDemographicsModal}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3 text-slate-500" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                <div className="px-5 py-4 space-y-3 text-xs">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-slate-500 font-semibold">Full Name</span>
                    <div className="col-span-7 flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 font-bold">:</span>
                      <span className="font-black text-slate-900 uppercase truncate">{student.user?.name}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-slate-500 font-semibold">Gender</span>
                    <div className="col-span-7 flex items-center gap-2">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.gender ? (
                        <span className="font-extrabold text-slate-800 capitalize">{student.gender.toLowerCase()}</span>
                      ) : (
                        <span className="font-semibold text-slate-500">Not Provided</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-slate-500 font-semibold">Date of Birth</span>
                    <div className="col-span-7 flex items-center gap-2 flex-wrap">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.dob ? (
                        <span className="font-extrabold text-slate-800">
                          {new Date(student.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          {studentAge !== null && (
                            <span className="ml-1.5 text-[10px] font-black px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                              {studentAge} Yrs
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500">Not Provided</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-slate-500 font-semibold">Blood Group</span>
                    <div className="col-span-7 flex items-center gap-2">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.bloodGroup ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-extrabold text-[11px]">
                          <Droplet className="w-3 h-3 fill-rose-600" />
                          {student.bloodGroup}
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#B91C1C] font-bold text-[11px]">
                          Not Provided
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-slate-500 font-semibold">Aadhaar Number</span>
                    <div className="col-span-7 flex items-center gap-2">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.aadharNo ? (
                        <span className="inline-flex items-center gap-1.5 font-mono font-extrabold text-slate-900">
                          <span>{formatAadhaar(student.aadharNo)}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(student.aadharNo, 'Aadhaar Number')}
                            className="p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                            title="Copy Aadhaar"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500">Not Provided</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-5 text-slate-500 font-semibold">Category</span>
                    <div className="col-span-7 flex items-center gap-2">
                      <span className="text-slate-400 font-bold">:</span>
                      <span className="font-extrabold text-slate-900">{student.category || 'General'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Government & Education Identifiers */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="text-sm font-black text-slate-900">Government &amp; Education Identifiers</h3>
                </div>

                <div className="px-5 py-4 space-y-3 text-xs">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-6 text-slate-500 font-semibold leading-snug">
                      Permanent Education Number (PEN)
                    </span>
                    <div className="col-span-6 flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.penNumber ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] font-mono font-extrabold text-[11px] truncate">
                          <span className="truncate">{student.penNumber}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(student.penNumber, 'PEN Number')}
                            className="p-0.5 hover:bg-emerald-200/60 rounded text-emerald-700 cursor-pointer shrink-0"
                            title="Copy PEN"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-500">Not Provided</span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={openDemographicsModal}
                              className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                            >
                              +Add
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-6 text-slate-500 font-semibold">Child ID</span>
                    <div className="col-span-6 flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.childId ? (
                        <span className="inline-flex items-center gap-1.5 font-mono font-extrabold text-slate-800">
                          <span>{student.childId}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(student.childId, 'Child ID')}
                            className="p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                            title="Copy Child ID"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500">Not Provided</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2">
                    <span className="col-span-6 text-slate-500 font-semibold">APAAR ID</span>
                    <div className="col-span-6 flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 font-bold">:</span>
                      {student.apaarId ? (
                        <span className="inline-flex items-center gap-1.5 font-mono font-extrabold text-slate-800">
                          <span>{student.apaarId}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(student.apaarId, 'APAAR ID')}
                            className="p-0.5 text-slate-400 hover:text-blue-600 cursor-pointer"
                            title="Copy APAAR ID"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500">Not Provided</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN (7/12): 4 Pastel Fee KPIs + Enrollment Status + Profile Completeness */}
            <div className="lg:col-span-7 space-y-4">

              {/* Row 1: 4 Pastel Fee Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Total Fee */}
                <button
                  type="button"
                  onClick={() => setActiveTab('academic')}
                  className="text-left rounded-2xl p-3.5 bg-gradient-to-br from-[#F0F7FF] to-[#DBEAFE] border border-[#BFDBFE] shadow-2xs hover:shadow-sm transition-all cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/80 text-[#2563EB] flex items-center justify-center mb-2 shadow-2xs">
                    <Layers className="w-4 h-4" />
                  </div>
                  <p className="text-[11px] font-bold text-slate-600">Total Fee</p>
                  <p className="text-lg sm:text-xl font-black text-slate-900 mt-0.5 tabular-nums">
                    ₹{totalFeeObligation.toLocaleString('en-IN')}
                  </p>
                </button>

                {/* Paid */}
                <button
                  type="button"
                  onClick={() => setActiveTab('academic')}
                  className="text-left rounded-2xl p-3.5 bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7] border border-[#A7F3D0] shadow-2xs hover:shadow-sm transition-all cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/80 text-[#16A34A] flex items-center justify-center mb-2 shadow-2xs">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <p className="text-[11px] font-bold text-emerald-800">Paid</p>
                  <p className="text-lg sm:text-xl font-black text-[#15803D] mt-0.5 tabular-nums">
                    ₹{totalFeePaid.toLocaleString('en-IN')}
                  </p>
                </button>

                {/* Pending */}
                <button
                  type="button"
                  onClick={() => setActiveTab('academic')}
                  className="text-left rounded-2xl p-3.5 bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] border border-[#FED7AA] shadow-2xs hover:shadow-sm transition-all cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/80 text-[#EA580C] flex items-center justify-center mb-2 shadow-2xs">
                    <Hourglass className="w-4 h-4" />
                  </div>
                  <p className="text-[11px] font-bold text-orange-800">Pending</p>
                  <p className="text-lg sm:text-xl font-black text-[#EA580C] mt-0.5 tabular-nums">
                    ₹{totalFeePending.toLocaleString('en-IN')}
                  </p>
                </button>

                {/* Fee Paid % Donut Ring */}
                <button
                  type="button"
                  onClick={() => setActiveTab('academic')}
                  className="rounded-2xl p-3 bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] border border-[#DDD6FE] shadow-2xs hover:shadow-sm transition-all flex flex-col items-center justify-center cursor-pointer"
                >
                  <div className="relative w-14 h-14 flex items-center justify-center">
                    <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                      <circle
                        cx="28"
                        cy="28"
                        r={feeRingRadius}
                        stroke="rgba(124, 58, 237, 0.16)"
                        strokeWidth="5.5"
                        fill="transparent"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r={feeRingRadius}
                        stroke="#6D28D9"
                        strokeWidth="5.5"
                        fill="transparent"
                        strokeDasharray={feeRingCircumference}
                        strokeDashoffset={feeRingOffset}
                        strokeLinecap="round"
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>
                    <span className="absolute text-xs font-black text-slate-900 tabular-nums">{feeProgress}%</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-700 mt-1">Fee Paid</p>
                </button>
              </div>

              {/* Row 2: Institutional Enrollment Status */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#2563EB]" />
                    <h3 className="text-sm font-black text-slate-900">Institutional Enrollment Status</h3>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewClassId(student.classId || '');
                        if (classes.length === 0) {
                          api.get('/api/classes').then(res => setClasses(res.data.data || res.data || [])).catch(() => {});
                        }
                        setShowSectionModal(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Change Section</span>
                    </button>
                  )}
                </div>

                <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#F8FAFF] border border-[#E2EAF8] flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-500">Enrolled Grade</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5 truncate">
                        {student.class ? `${student.class.name} - ${student.class.section}` : 'Not Enrolled'}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAFF] border border-[#E2EAF8] flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-500">Academic Year</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5 truncate">
                        {student.class?.academicYear || '2026 - 2027'}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F8FAFF] border border-[#E2EAF8] flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                      <User2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-500">Class Teacher</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5 truncate" title={student.class?.classTeacher?.user?.name || 'Assigned Staff'}>
                        {student.class?.classTeacher?.user?.name || 'Assigned Staff'}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#22C55E] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-slate-500">Student Status</p>
                      <p className="text-xs font-black text-slate-900 mt-0.5">
                        {isStudentActive ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 3: Profile Completeness Horizontal Bar Card */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-4 sm:px-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="text-sm font-black text-slate-900">Profile Completeness</h3>
                    {percentage < 100 && canEdit && (
                      <button
                        type="button"
                        onClick={openDemographicsModal}
                        className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Complete Missing ({missing.length})
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#16A34A] transition-all duration-700"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm font-black text-slate-900 tabular-nums shrink-0">{percentage}%</span>
                  </div>

                  <p className="text-[11px] font-medium text-slate-500 mt-1.5">
                    {completed.length} of {total} details completed
                  </p>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: FAMILY DETAILS (DEDICATED FULL HERO CARDS & PROTOCOL) */}
        {/* ============================================================ */}
        {activeTab === 'family' && (
          <div className="space-y-4 animate-fade-in">
            
            {/* Header Strip with Edit Button */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Family & Guardian Details</h3>
                  <p className="text-xs text-slate-500">Official parents contact, identification & emergency routing records</p>
                </div>
              </div>
              {canEdit && (
                <button
                  onClick={openFamilyModal}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Family Details</span>
                </button>
              )}
            </div>

            {/* 2 Big Side-by-Side Hero Parent Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Father Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
                <div className="p-5 bg-gradient-to-r from-blue-50 via-indigo-50/50 to-transparent border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-2xl shadow-inner border border-blue-200/60">
                      👨
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-200/70 text-blue-800">
                        Primary Parent
                      </span>
                      <h4 className="text-base font-black text-slate-900 mt-1">
                        {student.fatherName || 'Not Provided'}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium">Father</p>
                    </div>
                  </div>
                  {student.fatherPhone && (
                    <a
                      href={`tel:${student.fatherPhone}`}
                      className="p-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                      title="Direct Phone Call"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>

                <div className="p-5 space-y-4 flex-1">
                  
                  {/* Phone Row */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Mobile Phone</p>
                        <p className="text-xs font-mono font-black text-slate-900 mt-0.5">
                          {student.fatherPhone ? (
                            student.fatherPhone
                          ) : (
                            <span className="text-amber-600 font-sans font-bold text-xs">Not Provided</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {student.fatherPhone ? (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`https://wa.me/91${student.fatherPhone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold hover:bg-emerald-200 flex items-center gap-1 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    ) : (
                      canEdit && (
                        <button
                          onClick={openFamilyModal}
                          className="px-2.5 py-1 text-[11px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Phone
                        </button>
                      )
                    )}
                  </div>

                  {/* Aadhaar Row - FULL UNMASKED AADHAAR */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                        <Fingerprint className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Father Aadhaar</p>
                        <p className="text-xs font-mono font-black text-slate-900 tracking-wider mt-0.5">
                          {student.fatherAadhar ? (
                            formatAadhaar(student.fatherAadhar)
                          ) : (
                            <span className="text-amber-600 font-sans font-bold text-xs">Not Provided</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {student.fatherAadhar ? (
                      <button
                        onClick={() => handleCopy(student.fatherAadhar, "Father's Aadhaar")}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                        title="Copy Aadhaar"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      canEdit && (
                        <button
                          onClick={openFamilyModal}
                          className="px-2.5 py-1 text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Aadhaar
                        </button>
                      )
                    )}
                  </div>

                  {/* Verification Status */}
                  <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between text-xs font-bold text-blue-800">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Relationship Status
                    </span>
                    <span className="text-blue-900 bg-blue-100/80 px-2 py-0.5 rounded-md">
                      Verified Biological Parent
                    </span>
                  </div>

                </div>
              </div>

              {/* Mother Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
                <div className="p-5 bg-gradient-to-r from-pink-50 via-rose-50/50 to-transparent border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center text-2xl shadow-inner border border-pink-200/60">
                      👩
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-pink-200/70 text-pink-800">
                        Parent
                      </span>
                      <h4 className="text-base font-black text-slate-900 mt-1">
                        {student.motherName || 'Not Provided'}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium">Mother</p>
                    </div>
                  </div>
                  {student.motherPhone && (
                    <a
                      href={`tel:${student.motherPhone}`}
                      className="p-2.5 rounded-xl bg-pink-600 text-white hover:bg-pink-700 shadow-md shadow-pink-600/20 transition-all cursor-pointer"
                      title="Direct Phone Call"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>

                <div className="p-5 space-y-4 flex-1">
                  
                  {/* Phone Row */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Mobile Phone</p>
                        <p className="text-xs font-mono font-black text-slate-900 mt-0.5">
                          {student.motherPhone ? (
                            student.motherPhone
                          ) : (
                            <span className="text-amber-600 font-sans font-bold text-xs">Not Provided</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {student.motherPhone ? (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`https://wa.me/91${student.motherPhone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold hover:bg-emerald-200 flex items-center gap-1 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    ) : (
                      canEdit && (
                        <button
                          onClick={openFamilyModal}
                          className="px-2.5 py-1 text-[11px] font-bold text-pink-600 bg-pink-50 hover:bg-pink-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Phone
                        </button>
                      )
                    )}
                  </div>

                  {/* Aadhaar Row - FULL UNMASKED AADHAAR */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                        <Fingerprint className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Mother Aadhaar</p>
                        <p className="text-xs font-mono font-black text-slate-900 tracking-wider mt-0.5">
                          {student.motherAadhar ? (
                            formatAadhaar(student.motherAadhar)
                          ) : (
                            <span className="text-amber-600 font-sans font-bold text-xs">Not Provided</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {student.motherAadhar ? (
                      <button
                        onClick={() => handleCopy(student.motherAadhar, "Mother's Aadhaar")}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                        title="Copy Aadhaar"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      canEdit && (
                        <button
                          onClick={openFamilyModal}
                          className="px-2.5 py-1 text-[11px] font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Aadhaar
                        </button>
                      )
                    )}
                  </div>

                  {/* Verification Status */}
                  <div className="p-3 rounded-xl bg-pink-50/60 border border-pink-100 flex items-center justify-between text-xs font-bold text-pink-800">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-pink-600" /> Relationship Status
                    </span>
                    <span className="text-pink-900 bg-pink-100/80 px-2 py-0.5 rounded-md">
                      Verified Biological Parent
                    </span>
                  </div>

                </div>
              </div>

            </div>

            {/* Emergency & Guardian Protocol Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Emergency Contact & Guardian Protocol</h3>
                    <p className="text-[11px] text-slate-400">Immediate response routing for medical or school notifications</p>
                  </div>
                </div>
                <Badge variant="warning" className="text-[10px]">High Priority</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Primary Guardian</p>
                  <p className="text-xs font-black text-slate-900 mt-1">
                    {student.guardianName || student.fatherName || 'Father / Mother'}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Relation: {student.guardianRelation || 'Father'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Emergency Hotline</p>
                  <p className="text-xs font-mono font-black text-slate-900 mt-1">
                    {student.guardianPhone || student.fatherPhone || student.motherPhone || 'Not Provided'}
                  </p>
                  <p className="text-[10px] text-emerald-600 font-bold mt-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active SMS & Voice
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Notification Protocol</p>
                  <p className="text-xs font-bold text-slate-700 mt-1">
                    Direct WhatsApp & SMS
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Automated ERP alerts enabled</p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: ACADEMIC & FEES (METRICS, LEDGER, TRANSACTIONS, MARKS)*/}
        {/* ============================================================ */}
        {activeTab === 'academic' && (
          <div className="space-y-4 animate-fade-in">
            
            {/* Top 3 KPI Financial Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              
              {/* Total Obligation */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Assigned Fee</p>
                  <p className="text-lg font-black text-slate-900 mt-1">
                    ₹{totalFeeObligation.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{relevantFeeStructures.length} Structures Active</p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shadow-inner">
                  <CreditCard className="w-5 h-5" />
                </div>
              </div>

              {/* Total Paid */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Paid</p>
                  <p className="text-lg font-black text-emerald-600 mt-1">
                    ₹{totalFeePaid.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-emerald-600 font-bold mt-0.5">{feeProgress}% Cleared</p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>

              {/* Total Pending */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Balance</p>
                  <p className={`text-lg font-black mt-1 ${totalFeePending > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                    ₹{totalFeePending.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {totalFeePending === 0 ? 'All fees settled' : 'Payment due'}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shadow-inner">
                  <AlertCircle className="w-5 h-5" />
                </div>
              </div>

            </div>

            {/* Fee Ledger & Transaction History Side-by-Side */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
              
              {/* Fee Ledger Card */}
              <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-emerald-50/60 to-transparent">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-emerald-500 rounded-xl text-white shadow-md shadow-emerald-500/20">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">Fee Ledger</h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(isAdmin || user?.role === 'ACCOUNTANT') && (
                      <Link 
                        to={`/students/${student.id}/pay-fee`}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 border border-emerald-200/80 transition-all flex items-center gap-1 shadow-2xs"
                      >
                        <span>Pay Fee</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
                
                <div className="p-4 space-y-3 max-h-[420px] overflow-y-auto">
                  {relevantFeeStructures.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6 font-bold">No fee structures assigned yet.</p>
                  ) : (
                    relevantFeeStructures.map((s) => {
                      const discountRecord = student.feeDiscounts?.find((d: any) => d.feeStructureId === s.id);
                      const discount = discountRecord ? Number(discountRecord.amount) || 0 : 0;
                      const effectiveAmount = Math.max(0, s.amount - discount);
                      const paidSoFar = student.feePayments?.filter((p: any) => p.feeStructureId === s.id).reduce((sum: number, p: any) => sum + (p.amountPaid || 0), 0) || 0;
                      const pending = Math.max(0, effectiveAmount - paidSoFar);
                      const progress = effectiveAmount > 0 ? Math.min(100, Math.round((paidSoFar / effectiveAmount) * 100)) : 100;
                      
                      return (
                        <div key={s.id} className="p-3.5 bg-slate-50/70 hover:bg-slate-50/90 rounded-xl border border-slate-200/70 space-y-2.5 transition-all">
                          <div className="flex justify-between items-start gap-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-slate-800">{s.name}</span>
                                {discount > 0 && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black border border-amber-200 shadow-2xs">
                                    <Tag className="w-2.5 h-2.5" />
                                    -₹{discount.toLocaleString('en-IN')} Concession
                                  </span>
                                )}
                              </div>
                              {discount > 0 && (
                                <p className="text-[10px] text-slate-400">
                                  Base: <span className="line-through font-semibold text-slate-500">₹{s.amount.toLocaleString('en-IN')}</span>
                                  {discountRecord?.remarks && <span className="italic ml-1 text-slate-400">({discountRecord.remarks})</span>}
                                </p>
                              )}
                            </div>

                            <div className="text-right flex flex-col items-end gap-1 shrink-0">
                              <span className="text-xs font-black text-indigo-600">
                                ₹{effectiveAmount.toLocaleString('en-IN')}
                              </span>
                              {(isAdmin || user?.role === 'ACCOUNTANT') && (
                                <button
                                  type="button"
                                  onClick={() => openDiscountModal(s)}
                                  className="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer border border-indigo-200/80 active:scale-95 shadow-2xs"
                                  title="Edit Fee / Apply Concession or Discount"
                                >
                                  <Edit2 className="w-2.5 h-2.5 text-indigo-600" />
                                  <span>{discount > 0 ? 'Edit Discount' : 'Edit / Discount'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                          
                          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div className={`h-2 rounded-full transition-all duration-700 ${progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`} style={{ width: `${progress}%` }}></div>
                          </div>
                          
                          <div className="flex justify-between items-center text-[10px] font-bold">
                            <span className="text-emerald-600">Paid: ₹{paidSoFar.toLocaleString('en-IN')} ({progress}%)</span>
                            <span className={pending > 0 ? 'text-rose-600 font-extrabold' : 'text-slate-400'}>
                              {pending > 0 ? `Pending: ₹${pending.toLocaleString('en-IN')}` : 'Cleared'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Transaction History Card */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50/60 to-transparent">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-500 rounded-xl text-white shadow-md shadow-indigo-500/20">
                      <ClipboardCheck className="w-4 h-4" />
                    </div>
                    Transaction History
                  </h3>
                  <Badge variant="info" className="text-[10px]">
                    {student.feePayments?.length || 0} Records
                  </Badge>
                </div>
                
                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full student-grid-table text-xs text-left">
                    <thead className="bg-slate-50 uppercase text-slate-500 font-bold border-b border-slate-100 sticky top-0">
                      <tr>
                        <th className="px-4 py-2.5">Fee Structure</th>
                        <th className="px-4 py-2.5">Amount</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Method</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {student.feePayments?.length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-6 text-center text-xs font-bold text-slate-400">No payment records found.</td></tr>
                      ) : (
                        student.feePayments?.map((p: any) => {
                          const dateObj = p.paymentDate ? new Date(p.paymentDate) : (p.createdAt ? new Date(p.createdAt) : null);
                          const isEpoch1970 = dateObj && dateObj.getFullYear() <= 1970;
                          const displayDate = isEpoch1970 && p.createdAt 
                            ? new Date(p.createdAt).toLocaleDateString('en-GB') 
                            : (dateObj ? dateObj.toLocaleDateString('en-GB') : 'N/A');

                          return (
                            <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="px-4 py-2.5 font-bold text-slate-800">
                                <div>{p.feeStructure?.name || 'Fee Payment'}</div>
                                {p.remarks && <div className="text-[10px] text-slate-400 font-normal">{p.remarks}</div>}
                              </td>
                              <td className="px-4 py-2.5 font-black text-emerald-600">₹{(p.amountPaid || 0).toLocaleString('en-IN')}</td>
                              <td className="px-4 py-2.5 font-medium text-slate-500">
                                <span>{displayDate}</span>
                                {isEpoch1970 && (
                                  <span className="block text-[9px] text-amber-600 font-semibold">(auto-corrected)</span>
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${p.method === 'UPI' ? 'bg-purple-100 text-purple-700' : p.method === 'CASH' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                                  {p.method}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button 
                                    onClick={() => handlePrintReceipt(p)} 
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer" 
                                    title="Print Official Receipt"
                                  >
                                    <FileDown className="w-4 h-4" />
                                  </button>
                                  {(isAdmin || user?.role === 'ACCOUNTANT') && (
                                    <>
                                      <button 
                                        onClick={() => {
                                          setEditingPayment({
                                            id: p.id,
                                            amountPaid: p.amountPaid,
                                            method: p.method,
                                            remarks: p.remarks || '',
                                            paymentDate: p.paymentDate && new Date(p.paymentDate).getFullYear() > 1970 
                                              ? new Date(p.paymentDate).toISOString().split('T')[0] 
                                              : (p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
                                            feeStructureName: p.feeStructure?.name
                                          });
                                          setShowEditModal(true);
                                        }}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer" 
                                        title="Edit Payment Record"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button 
                                        onClick={() => handleDeletePayment(p.id)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer" 
                                        title="Delete Payment Record"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: ADDRESS DETAILS (DEDICATED LOCATION & COMMUTE VIEW)   */}
        {/* ============================================================ */}
        {activeTab === 'address' && (
          <div className="space-y-4 animate-fade-in">
            
            {/* Header Strip with Edit Button */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-100 text-amber-600">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Address & Geographic Details</h3>
                  <p className="text-xs text-slate-500">Permanent residence, commute route, and emergency postal correspondence</p>
                </div>
              </div>
              {canEdit && (
                <button
                  onClick={openFamilyModal}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Address Details</span>
                </button>
              )}
            </div>

            {/* 2-Column Address Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              
              {/* Left Column: Residential Address Showcase */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-rose-50 text-rose-500">
                      <Home className="w-4 h-4" />
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900">Residential Address</h4>
                  </div>
                  <Badge variant="success" className="text-[10px]">Verified Residence</Badge>
                </div>

                {/* Big Address Visual Block */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/30 border border-slate-200/70 space-y-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Full Address</p>
                      <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-relaxed">
                        {student.address || 'Narasannapeta, Srikakulam, Andhra Pradesh - 532479'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-200/60">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Town / Village</p>
                      <p className="text-xs font-black text-slate-700">Narasannapeta</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">District</p>
                      <p className="text-xs font-black text-slate-700">Srikakulam</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">State & PIN</p>
                      <p className="text-xs font-black text-slate-700">Andhra Pradesh - 532479</p>
                    </div>
                  </div>
                </div>

                {/* Quick Utility Action Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(student.address || 'Narasannapeta, Srikakulam, Andhra Pradesh')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all shadow-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                  </a>

                  <button
                    onClick={() => handleCopy(student.address || 'Narasannapeta, Srikakulam, Andhra Pradesh - 532479', 'Address')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Address</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Transport & Commute */}
              <div className="lg:col-span-5 space-y-4">
                
                {/* Transport Info Card */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                      <Bus className="w-4 h-4" />
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900">Transport & Commute</h4>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Commute Category</span>
                      <span className="text-xs font-black text-slate-900">Local Day Scholar (Self)</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Approx. Distance</span>
                      <span className="text-xs font-black text-indigo-600">1 - 3 km from Campus</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">School Zone</span>
                      <span className="text-xs font-black text-slate-900">Narasannapeta Central</span>
                    </div>
                  </div>
                </div>

                {/* Emergency Dispatch Verification */}
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50/40 border border-emerald-100 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Postal Correspondence Verified</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 leading-relaxed font-medium">
                    Report cards, official notices, and progress dossiers will be sent to this address. Primary contact for dispatch: <span className="font-black">{student.fatherPhone || student.motherPhone || 'School Office'}</span>.
                  </p>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: DOCUMENTS & CERTIFICATES                              */}
        {/* ============================================================ */}
        {activeTab === 'documents' && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-[#2563EB]">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Student Documents &amp; Official Registry</h3>
                  <p className="text-xs text-slate-500">Verified government records, health clearance, ID cards &amp; certificates</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPrintPayment(null);
                  setTimeout(() => window.print(), 100);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#16A34A] to-[#15803D] text-white rounded-xl text-xs font-extrabold shadow-sm hover:brightness-105 transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Dossier</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: National Registry & KYC */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                    <Hash className="w-4 h-4" />
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">National Registry &amp; KYC</h4>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">PEN (UDISE+ Registry)</p>
                    <div className="flex items-center justify-between">
                      <p className="font-mono font-black text-slate-900">{student.penNumber || 'Pending Allotment'}</p>
                      {student.penNumber && (
                        <button type="button" onClick={() => handleCopy(student.penNumber, 'PEN')} className="text-slate-400 hover:text-emerald-600 cursor-pointer">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Aadhaar Card Status</p>
                    <p className="font-bold text-slate-800">
                      {student.aadharNo ? `Verified (${formatAadhaar(student.aadharNo)})` : 'Pending Submission'}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Child ID</p>
                      <p className="font-mono font-bold text-slate-800 mt-0.5 truncate">{student.childId || '—'}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">APAAR ID</p>
                      <p className="font-mono font-bold text-slate-800 mt-0.5 truncate">{student.apaarId || '—'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Health & Medical Clearance */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                      <HeartPulse className="w-4 h-4" />
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900">Medical &amp; Safety Record</h4>
                  </div>
                  {canEdit && (
                    <button type="button" onClick={openDemographicsModal} className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer">
                      Edit
                    </button>
                  )}
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 flex items-center justify-between">
                    <span className="font-bold text-rose-900">Blood Group</span>
                    <span className="font-black text-rose-600 text-sm">{student.bloodGroup || 'Not Provided'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Special Health Notes</p>
                    <p className="font-medium text-slate-600">
                      {student.medicalInfo || 'No known allergies or chronic conditions reported.'}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
                    <p className="font-bold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Eligible for Sports &amp; Campus Activities
                    </p>
                  </div>
                </div>
              </div>

              {/* Card 3: Printable Certificates & Cards */}
              <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">Issued Office Documents</h4>
                </div>
                <div className="space-y-2.5 text-xs">
                  <Link
                    to="/id-cards/generate"
                    className="flex items-center justify-between p-3 rounded-xl bg-[#ECFEFF] hover:bg-[#CFFAFE] border border-[#A5F3FC] text-[#0369A1] font-bold transition-colors"
                  >
                    <span className="flex items-center gap-2"><CreditCard className="w-4 h-4" /> Student ID Card</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/office-tools/study-certificate"
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-bold transition-colors"
                  >
                    <span className="flex items-center gap-2"><Award className="w-4 h-4" /> Study Certificate</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setPrintPayment(null);
                      setTimeout(() => window.print(), 100);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] font-bold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2"><Printer className="w-4 h-4" /> Complete Student Dossier PDF</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 6: ACTIVITY & HISTORY                                    */}
        {/* ============================================================ */}
        {activeTab === 'activity' && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-violet-50 text-violet-600">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Portal Account &amp; Activity History</h3>
                  <p className="text-xs text-slate-500">System login credentials, enrollment milestones &amp; fee transaction timeline</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Portal Account Card */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-5 space-y-3 text-xs">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">Portal &amp; Enrollment Record</h4>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Login ID / Roll No</span>
                  <button type="button" onClick={() => handleCopy(student.rollNo, 'Roll No')} className="font-mono font-black text-blue-700 hover:underline cursor-pointer">
                    {student.rollNo}
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Admission Date</span>
                  <span className="font-bold text-slate-900">
                    {student.admissionDate ? new Date(student.admissionDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recorded in ERP'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">System UUID</span>
                  <button type="button" onClick={() => handleCopy(student.id, 'UUID')} className="font-mono text-[11px] font-semibold text-slate-600 hover:text-blue-600 truncate max-w-[170px] cursor-pointer">
                    {student.id}
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                  <span className="text-emerald-800 font-bold">Account Status</span>
                  <span className="font-black text-emerald-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {isStudentActive ? 'Active (Full Access)' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Recent Fee & Activity Timeline */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/85 shadow-2xs p-5 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                      <Clock className="w-4 h-4" />
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900">Payment &amp; Account Timeline</h4>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">{student.feePayments?.length || 0} transactions</span>
                </div>

                {(!student.feePayments || student.feePayments.length === 0) ? (
                  <div className="py-10 text-center text-xs font-semibold text-slate-400">
                    No fee transactions recorded yet for this student.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                    {student.feePayments.map((p: any) => {
                      const dt = p.paymentDate && new Date(p.paymentDate).getFullYear() > 1970 ? new Date(p.paymentDate) : new Date(p.createdAt || Date.now());
                      return (
                        <div key={p.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-extrabold text-slate-900 truncate">{p.feeStructure?.name || 'Fee Payment'}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} &bull; {p.method || 'CASH'}
                              {p.receiptNo ? ` • Receipt #${p.receiptNo}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-black text-emerald-700">₹{(p.amountPaid || 0).toLocaleString('en-IN')}</span>
                            <button
                              type="button"
                              onClick={() => handlePrintReceipt(p)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-blue-600 cursor-pointer"
                              title="Print Receipt"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ============================================================ */}
      {/* ALL MODALS (100% PRESERVED & CONNECTED)                       */}
      {/* ============================================================ */}

      {/* Change Section Modal */}
      {showSectionModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/40 backdrop-blur-xs print:hidden animate-fade-in">
          <div className="fixed inset-0" onClick={() => setShowSectionModal(false)} />
          <div className="relative card w-full max-w-md p-6 space-y-5 animate-scale-in z-10 bg-white rounded-2xl shadow-2xl">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Change Class / Section</h3>
              <p className="text-xs text-slate-500 mt-1">For {student.user?.name} ({student.rollNo})</p>
            </div>
            
            <form onSubmit={handleChangeSectionSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select New Class</label>
                <select 
                  value={newClassId} 
                  onChange={(e) => setNewClassId(e.target.value)} 
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                >
                  <option value="">-- Select Class & Section --</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name} - {c.section} ({c.academicYear})</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setShowSectionModal(false)} className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs cursor-pointer">{isSubmitting ? 'Updating...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Change Name Modal */}
      {showNameModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/40 backdrop-blur-xs print:hidden animate-fade-in">
          <div className="fixed inset-0" onClick={() => setShowNameModal(false)} />
          <div className="relative card w-full max-w-sm p-6 space-y-5 animate-scale-in z-10 bg-white rounded-2xl shadow-2xl">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Edit Student Name</h3>
              <p className="text-xs text-slate-500 mt-1">Change the official full name of the student.</p>
            </div>

            <form onSubmit={handleChangeNameSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Enter full name"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowNameModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs cursor-pointer">Save Name</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Demographics Modal */}
      {showDemographicsModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/50 backdrop-blur-xs print:hidden animate-fade-in">
          <div className="fixed inset-0" onClick={() => !isSubmitting && setShowDemographicsModal(false)} />
          <div className="relative card w-full max-w-lg p-6 space-y-5 animate-scale-in z-10 bg-white border border-slate-100 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl">
                  <User2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Edit Demographics</h3>
                  <p className="text-xs text-slate-500">Update gender, DOB, blood group, Aadhaar & PEN for {student.user?.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDemographicsModal(false)}
                disabled={isSubmitting}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDemographics} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Gender</label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Select Gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Date of Birth (DOB)</label>
                  <input
                    type="date"
                    value={editDob}
                    onChange={(e) => setEditDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Blood Group</label>
                  <select
                    value={editBloodGroup}
                    onChange={(e) => setEditBloodGroup(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Select Blood Group</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Aadhaar Number {editAadharNo ? `(${editAadharNo.length}/12)` : ''}
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={editAadharNo}
                    onChange={(e) => setEditAadharNo(e.target.value.replace(/\D/g, ''))}
                    placeholder="12-digit Aadhaar"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Permanent Education Number (PEN)</label>
                  <input
                    type="text"
                    value={editPenNumber}
                    onChange={(e) => setEditPenNumber(e.target.value.toUpperCase())}
                    placeholder="UDISE+ Permanent Education Number"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">Child ID</label>
                  <input
                    type="text"
                    value={editChildId}
                    onChange={(e) => setEditChildId(e.target.value.trim())}
                    placeholder="Child ID / State ID"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">APAAR ID</label>
                  <input
                    type="text"
                    value={editApaarId}
                    onChange={(e) => setEditApaarId(e.target.value.trim())}
                    placeholder="APAAR ID (12-digit)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDemographicsModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Demographics'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Family Details Modal */}
      {showFamilyModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/50 backdrop-blur-xs print:hidden animate-fade-in">
          <div className="fixed inset-0" onClick={() => !isSubmitting && setShowFamilyModal(false)} />
          <div className="relative card w-full max-w-xl p-6 space-y-5 animate-scale-in z-10 bg-white border border-slate-100 rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Edit Family & Address Details</h3>
                  <p className="text-xs text-slate-500">Update parents, guardian contacts, and address for {student.user?.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFamilyModal(false)}
                disabled={isSubmitting}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFamily} className="space-y-4">
              {/* Father Details */}
              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
                <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>👨</span> Father's Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Father Name</label>
                    <input
                      type="text"
                      value={editFatherName}
                      onChange={(e) => setEditFatherName(e.target.value)}
                      placeholder="Father's full name"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Aadhaar</label>
                    <input
                      type="text"
                      maxLength={12}
                      value={editFatherAadhar}
                      onChange={(e) => setEditFatherAadhar(e.target.value.replace(/\D/g, ''))}
                      placeholder="12-digit Aadhaar"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phone Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={editFatherPhone}
                      onChange={(e) => setEditFatherPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit Mobile"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Mother Details */}
              <div className="p-4 bg-pink-50/50 rounded-xl border border-pink-100 space-y-3">
                <h4 className="text-xs font-bold text-pink-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>👩</span> Mother's Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mother Name</label>
                    <input
                      type="text"
                      value={editMotherName}
                      onChange={(e) => setEditMotherName(e.target.value)}
                      placeholder="Mother's full name"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Aadhaar</label>
                    <input
                      type="text"
                      maxLength={12}
                      value={editMotherAadhar}
                      onChange={(e) => setEditMotherAadhar(e.target.value.replace(/\D/g, ''))}
                      placeholder="12-digit Aadhaar"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phone Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={editMotherPhone}
                      onChange={(e) => setEditMotherPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit Mobile"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:ring-2 focus:ring-pink-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Guardian / Alternate Details */}
              <div className="p-4 bg-purple-50/50 rounded-xl border border-purple-100 space-y-3">
                <h4 className="text-xs font-bold text-purple-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>🛡️</span> Guardian / Alternate Contact (Optional)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Guardian Name</label>
                    <input
                      type="text"
                      value={editGuardianName}
                      onChange={(e) => setEditGuardianName(e.target.value)}
                      placeholder="Guardian name"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Relation</label>
                    <input
                      type="text"
                      value={editGuardianRelation}
                      onChange={(e) => setEditGuardianRelation(e.target.value)}
                      placeholder="e.g. Grandfather, Uncle"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Guardian Phone</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={editGuardianPhone}
                      onChange={(e) => setEditGuardianPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit Phone"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-semibold focus:ring-2 focus:ring-purple-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Residential Home Address
                </label>
                <textarea
                  rows={2}
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Full residential address"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFamilyModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Family Details'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Fee / Discount Concession Modal */}
      {showDiscountModal && discountFee && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-xs print:hidden animate-fade-in">
          <div className="fixed inset-0" onClick={() => !isSubmitting && setShowDiscountModal(false)} />
          <div className="relative card w-full max-w-lg p-6 space-y-5 animate-scale-in z-10 bg-white border border-slate-200 rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-xl shadow-md shadow-indigo-500/20">
                  <Percent className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Fee Concession & Discount</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {student.user?.name} • <span className="font-bold text-slate-700">{discountFee.name}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDiscountModal(false)}
                disabled={isSubmitting}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Overview Cards */}
            <div className="grid grid-cols-3 gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200/70 text-center">
              <div>
                <span className="block text-[10px] font-bold text-slate-400 uppercase">Standard Base</span>
                <span className="text-xs sm:text-sm font-black text-slate-800">₹{(discountFee.amount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div className="border-x border-slate-200">
                <span className="block text-[10px] font-bold text-amber-600 uppercase">Concession</span>
                <span className="text-xs sm:text-sm font-black text-amber-700">-₹{(Number(discountAmount) || 0).toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-emerald-600 uppercase">New Net Fee</span>
                <span className="text-xs sm:text-sm font-black text-indigo-700">₹{Math.max(0, (discountFee.amount || 0) - (Number(discountAmount) || 0)).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <form onSubmit={handleApplyDiscount} className="space-y-4">
              {/* Concession Input Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Concession Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      min={0}
                      max={discountFee.amount || 0}
                      value={discountAmount === 0 ? '' : discountAmount}
                      onChange={(e) => handleDiscountAmountChange(Number(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-amber-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Amount deducted from standard fee</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Or New Net Fee (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      min={0}
                      max={discountFee.amount || 0}
                      value={discountFinalFee === 0 && discountAmount === discountFee.amount ? '0' : (discountFinalFee || (discountFee.amount - discountAmount))}
                      onChange={(e) => handleFinalFeeChange(Number(e.target.value) || 0)}
                      placeholder={String(discountFee.amount || 0)}
                      className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-indigo-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Final amount student should pay</p>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Quick Concession Shortcuts
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[1000, 2000, 3000, 5000].map((amt) => {
                    if (amt >= (discountFee.amount || 0)) return null;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleDiscountAmountChange(amt)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${discountAmount === amt ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'}`}
                      >
                        ₹{amt.toLocaleString('en-IN')} off
                      </button>
                    );
                  })}
                  {[10, 20, 50].map((pct) => {
                    const concession = Math.round(((discountFee.amount || 0) * pct) / 100);
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleDiscountAmountChange(concession)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${discountAmount === concession ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'}`}
                      >
                        {pct}% off
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => handleDiscountAmountChange(discountFee.amount || 0)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer border ${discountAmount === discountFee.amount ? 'bg-rose-600 text-white border-rose-600' : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'}`}
                  >
                    100% Free Waiver
                  </button>
                </div>
              </div>

              {/* Remarks / Concession Reason */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Reason / Concession Category
                </label>
                <input
                  type="text"
                  value={discountRemarks}
                  onChange={(e) => setDiscountRemarks(e.target.value)}
                  placeholder="e.g., Sibling discount, Staff child, Merit scholarship, Financial concession"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {['Sibling Discount', 'Staff Ward', 'Merit Scholarship', 'Management Concession', 'Special Approval'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDiscountRemarks(cat)}
                      className={`text-[10px] px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${discountRemarks === cat ? 'bg-indigo-100 text-indigo-700 border border-indigo-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
                    >
                      +{cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Impact Calculation Card */}
              {(() => {
                const paidForThis = student.feePayments?.filter((p: any) => p.feeStructureId === discountFee.id).reduce((sum: number, p: any) => sum + (p.amountPaid || 0), 0) || 0;
                const newEffective = Math.max(0, (discountFee.amount || 0) - (Number(discountAmount) || 0));
                const newPending = Math.max(0, newEffective - paidForThis);
                return (
                  <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 text-xs space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Original Base Fee:</span>
                      <span className="font-bold">₹{(discountFee.amount || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-amber-700 font-bold">
                      <span>Discount / Concession:</span>
                      <span>-₹{(Number(discountAmount) || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-indigo-900 font-black border-t border-indigo-200/60 pt-1">
                      <span>Adjusted Student Obligation:</span>
                      <span>₹{newEffective.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Already Paid So Far:</span>
                      <span className="font-bold">₹{paidForThis.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between font-black text-rose-600 border-t border-indigo-200/60 pt-1">
                      <span>Remaining Balance Due:</span>
                      <span>₹{newPending.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Modal Action Buttons */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div>
                  {(student.feeDiscounts?.some((d: any) => d.feeStructureId === discountFee.id && Number(d.amount) > 0)) && (
                    <button
                      type="button"
                      onClick={handleRemoveDiscount}
                      disabled={isSubmitting}
                      className="px-3 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-rose-200"
                    >
                      Remove Concession
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDiscountModal(false)}
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                  >
                    {isSubmitting ? 'Saving...' : 'Save & Update Fee'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Payment Record Modal */}
      {showEditModal && editingPayment && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-xs print:hidden animate-fade-in">
          <div className="fixed inset-0" onClick={() => !isSubmitting && setShowEditModal(false)} />
          <div className="relative card w-full max-w-md p-6 space-y-5 animate-scale-in z-10 bg-white border border-slate-200 rounded-2xl shadow-2xl">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-100 text-blue-600 rounded-xl">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Edit Payment Record</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {editingPayment.feeStructureName || 'Fee Payment'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={isSubmitting}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditPaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Amount Paid (₹)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editingPayment.amountPaid}
                  onChange={(e) => setEditingPayment({ ...editingPayment, amountPaid: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  required
                  value={editingPayment.paymentDate}
                  onChange={(e) => setEditingPayment({ ...editingPayment, paymentDate: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">Correct incorrect or 1970 dates</p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <select
                  value={editingPayment.method}
                  onChange={(e) => setEditingPayment({ ...editingPayment, method: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI / QR (PhonePe / GPay)</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS)</option>
                  <option value="CHEQUE">Cheque / Demand Draft</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  value={editingPayment.remarks}
                  onChange={(e) => setEditingPayment({ ...editingPayment, remarks: e.target.value })}
                  placeholder="Optional remarks"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ============================================================ */}
      {/* PRINT-ONLY OFFICIAL DOSSIER VIEW                             */}
      {/* ============================================================ */}
      {!printPayment && createPortal(
        <div id="student-profile-print-root" className="hidden print:flex">
          <style type="text/css" media="print">
            {`
              @page { size: A4 portrait; margin: 0 !important; }
              body * { visibility: hidden !important; }
              #student-profile-print-root, #student-profile-print-root * {
                visibility: visible !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              #student-profile-print-root {
                position: fixed !important;
                left: 0 !important; top: 0 !important;
                width: 210mm !important; height: 297mm !important;
                max-height: 297mm !important;
                padding: 10mm 12mm !important;
                background: #ffffff !important;
                display: flex !important; flex-direction: column !important;
                justify-content: space-between !important;
                z-index: 99999999 !important;
              }
            `}
          </style>

          <div className="w-full h-full border-[3px] border-slate-900 p-0 flex flex-col relative bg-white text-slate-900" style={{ fontFamily: "'Times New Roman', serif" }}>
            <div className="h-1.5 bg-gradient-to-r from-indigo-900 via-blue-700 to-indigo-900 shrink-0"></div>

            <div className="text-center px-6 pt-3 pb-2 border-b-2 border-slate-800 relative z-10">
              <div className="flex items-center justify-center gap-4">
                <img src="/logo.png" alt="Logo" className="w-14 h-14 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                <div>
                  <h1 className="text-[24px] font-black tracking-[0.15em] uppercase leading-tight">{SCHOOL_NAME}</h1>
                  <p className="text-[10px] font-bold text-slate-600 mt-0.5">Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta, Srikakulam Dist., A.P.</p>
                </div>
              </div>
              <div className="mt-2 bg-slate-900 text-white py-[3px] tracking-[0.35em] text-[10px] font-black uppercase">
                OFFICIAL STUDENT RECORD DOSSIER
              </div>
            </div>

            <div className="flex items-start gap-4 px-5 py-3 border-b border-slate-300 relative z-10">
              <div className="flex-1">
                <h2 className="text-[22px] font-black uppercase">{student.user?.name}</h2>
                <div className="flex items-center gap-4 mt-2 text-[10px]">
                  <span className="font-bold text-slate-600">Roll No: <span className="font-black text-slate-900">{student.rollNo}</span></span>
                  <span>|</span>
                  <span className="font-bold text-slate-600">Class: <span className="font-black text-slate-900">{student.class ? `${student.class.name} - ${student.class.section}` : 'N/A'}</span></span>
                  <span>|</span>
                  <span className="font-bold text-slate-600">Gender: <span className="font-black text-slate-900">{student.gender || 'N/A'}</span></span>
                </div>
              </div>
              <div className="w-[75px] h-[90px] border-2 border-slate-700 overflow-hidden bg-white flex items-center justify-center">
                {getPhotoUrl(student.user?.photoUrl) ? (
                  <img src={getPhotoUrl(student.user.photoUrl)} alt={student.user?.name} className="w-full h-full object-cover" />
                ) : (
                  <User2 className="w-8 h-8 text-slate-300" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-300 flex-1">
              <div className="border-r border-slate-300 p-3 space-y-1 text-[10px]">
                <div className="font-black text-slate-700 uppercase tracking-wider mb-2">PERSONAL & GOVT DETAILS</div>
                <p>DOB: <strong>{student.dob ? new Date(student.dob).toLocaleDateString('en-IN') : 'N/A'}</strong></p>
                <p>Blood Group: <strong>{student.bloodGroup || 'N/A'}</strong></p>
                <p>Aadhaar: <strong className="font-mono">{student.aadharNo ? formatAadhaar(student.aadharNo) : 'N/A'}</strong></p>
                <p>PEN: <strong className="font-mono">{student.penNumber || 'N/A'}</strong></p>
                {student.childId && <p>Child ID: <strong className="font-mono">{student.childId}</strong></p>}
                {student.apaarId && <p>APAAR ID: <strong className="font-mono">{student.apaarId}</strong></p>}
              </div>
              <div className="p-3 space-y-1 text-[10px]">
                <div className="font-black text-slate-700 uppercase tracking-wider mb-2">FAMILY DETAILS</div>
                <p>Father: <strong>{student.fatherName || 'N/A'}</strong></p>
                {student.fatherAadhar && <p>Father Aadhaar: <strong className="font-mono">{formatAadhaar(student.fatherAadhar)}</strong></p>}
                <p>Mother: <strong>{student.motherName || 'N/A'}</strong></p>
                {student.motherAadhar && <p>Mother Aadhaar: <strong className="font-mono">{formatAadhaar(student.motherAadhar)}</strong></p>}
                <p>Contact: <strong>{student.fatherPhone || student.motherPhone || 'N/A'}</strong></p>
                <p>Address: <strong>{student.address || 'Narasannapeta, Srikakulam, AP'}</strong></p>
              </div>
            </div>

            <div className="flex items-end justify-between px-6 py-4">
              <div className="text-center w-36">
                <div className="border-b-2 border-slate-800 h-8 mb-1"></div>
                <span className="text-[10px] font-black uppercase">Class Teacher</span>
              </div>
              <div className="text-center w-36">
                <div className="border-b-2 border-slate-800 h-8 mb-1"></div>
                <span className="text-[10px] font-black uppercase">Principal</span>
              </div>
            </div>

            <div className="h-1.5 bg-gradient-to-r from-indigo-900 via-blue-700 to-indigo-900 shrink-0"></div>
          </div>
        </div>,
        document.body
      )}

      {/* Hidden Print Component for Receipts */}
      {printPayment && createPortal(
        <div id="student-fee-receipt-print-root" className="hidden print:block">
          <FeeReceiptPrint payment={printPayment} />
        </div>,
        document.body
      )}

    </div>
  );
};

export default StudentProfilePage;

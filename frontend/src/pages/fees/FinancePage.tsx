import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { getSchoolBranding } from '../../config/branding';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';

import { Badge } from '../../components/UI/Badge';
import {
  CreditCard, Plus, FileDown, ShieldCheck, Printer, ArrowRight,
  TrendingUp, Wallet, Award, Briefcase, DollarSign, Layers,
  Receipt, FileText, Search, Filter, Trash2, Edit3, Calendar,
  Clock, CheckCircle, AlertTriangle, Users, Upload, UserCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { sortClasses } from '../../utils/sortClasses';
import { StudentFeeDetailsTab } from './StudentFeeDetailsTab';
import { ClassWiseFeeReportTab } from './ClassWiseFeeReportTab';
import { DailyCollectionTeacherTab } from './DailyCollectionTeacherTab';
import { InstallmentReportTab } from './InstallmentReportTab';
import { FeeStructurePage } from './FeeStructurePage';
import { FeeSettingsTabs } from './FeeSettingsTabs';
import { SCHOOL_SHORT_NAME } from '../../config/branding';
import { printFeeReceipt } from '../../components/fees/FeeReceiptPrint';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

export const FinancePage: React.FC = () => {
  const { user } = useAuth();
  const { getCustomUrl } = useModuleVisuals('finance-hub');
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'ACCOUNTANT';

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'home';
  const navigate = useNavigate();

  const [baseLoading, setBaseLoading] = useState(false);
  const [heavyLoading, setHeavyLoading] = useState(false);
  const [baseDataLoaded, setBaseDataLoaded] = useState(false);
  const [heavyDataLoaded, setHeavyDataLoaded] = useState(false);

  // Initialize mock data synchronously from localStorage (instant)
  const initMockSync = (key: string, defaults: any[]) => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : defaults;
    } catch { return defaults; }
  };

  // Database-backed states
  const [payments, setPayments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [structures, setStructures] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);

  // CRUD States for Structures (Admin only)
  const [showStructureModal, setShowStructureModal] = useState(false);
  const [structClassId, setStructClassId] = useState('');
  const [structGroup, setStructGroup] = useState('Tuition fee');
  const [structName, setStructName] = useState('');
  const [structAmount, setStructAmount] = useState('');
  const [structStatus, setStructStatus] = useState('Active');
  // CRUD States for Payments  // ── Modals & State ──
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionData, setTransactionData] = useState<any>(null);

  // Bulk Payment Import
  const paymentFileInputRef = useRef<HTMLInputElement>(null);

  const handleBulkPaymentImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const importToast = toast.loading('Uploading payments...');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res: any = await api.post('/api/fees/payments/bulk-import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data?.data || res.data || {};
      toast.success(`Import complete! ✅ Success: ${data.success || 0} | ❌ Failed: ${data.failed || 0}`, { id: importToast, duration: 5000 });
      fetchData(); // Refresh UI
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Bulk import failed. Please verify format rules.', { id: importToast });
    } finally {
      if (paymentFileInputRef.current) paymentFileInputRef.current.value = '';
    }
  };

  const [payStudentId, setPayStudentId] = useState('');
  const [payStructureId, setPayStructureId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('CASH');
  const [payRemarks, setPayRemarks] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  // Local storage states - initialized synchronously for INSTANT render
  const [paymentMethods, setPaymentMethods] = useState<any[]>(() => initMockSync('fin_payment_methods', [
    { id: '1', name: 'Cash', isActive: true, notes: 'Direct cash collection at counter' },
    { id: '2', name: 'UPI / PhonePe / GPay', isActive: true, notes: 'Instant UPI transfer' },
    { id: '3', name: 'Bank Transfer / IMPS', isActive: true, notes: 'Direct bank settlement' },
    { id: '4', name: 'Credit / Debit Card', isActive: false, notes: 'POS machine or payment gateway' },
  ]));
  const [feeGroups, setFeeGroups] = useState<any[]>([]);
  const [feeHeads, setFeeHeads] = useState<any[]>([]);
  const [feeConcessions, setFeeConcessions] = useState<any[]>([]);
  const [ledgerTypes, setLedgerTypes] = useState<any[]>(() => initMockSync('fin_ledger_types', [
    { id: '1', name: 'Revenue (Income)' },
    { id: '2', name: 'Expense' },
    { id: '3', name: 'Asset (Bank/Cash)' },
    { id: '4', name: 'Liability' },
  ]));
  const [ledgers, setLedgers] = useState<any[]>(() => initMockSync('fin_ledgers', [
    { id: '1', name: 'Tuition Fee Revenue A/C', typeId: '1' },
    { id: '2', name: 'Bus Fee Revenue A/C', typeId: '1' },
    { id: '3', name: 'School Operations Bank A/C', typeId: '3' },
    { id: '4', name: 'Petty Cash Counter A/C', typeId: '3' },
  ]));

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [filterClass, setFilterClass] = useState('ALL');
  const [filterSection, setFilterSection] = useState('ALL');

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  
  // Expandable Row State for Mobile
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const toggleRow = (id: string) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // KPI Calculations
  const dashboardStats = React.useMemo(() => {
    const totalStructuresAmount = structures.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const totalCollected = payments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
    const now = new Date();
    const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayCollected = payments
      .filter(p => {
        let d = new Date(p.paymentDate || p.createdAt || '');
        if (isNaN(d.getTime()) || d.getFullYear() < 2000) d = new Date(p.createdAt || '');
        if (isNaN(d.getTime())) return false;
        const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return dStr === todayLocal;
      })
      .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
    const pendingDues = Math.max(0, totalStructuresAmount - totalCollected);

    // Monthly data for chart
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyMap: Record<string, number> = {};
    payments.forEach(p => {
      const d = new Date(p.paymentDate || p.createdAt);
      if (d.getFullYear() === new Date().getFullYear()) {
        const m = monthNames[d.getMonth()];
        monthlyMap[m] = (monthlyMap[m] || 0) + (Number(p.amountPaid) || 0);
      }
    });
    const monthlyData = Object.keys(monthlyMap).map(k => ({ name: k, amount: monthlyMap[k] }));

    const pieData = [
      { name: 'Collected', value: totalCollected, color: '#10b981' },
      { name: 'Pending', value: pendingDues, color: '#f43f5e' }
    ];

    return { totalCollected, todayCollected, pendingDues, totalStructuresAmount, monthlyData, pieData };
  }, [structures, payments]);

  const handleApprovePayment = async (id: string) => {
    try {
      await api.put(`/api/fees/payments/${id}`, { status: 'PAID' });
      toast.success('Payment approved successfully');
      fetchData();
    } catch (e: any) {
      toast.error('Failed to approve payment');
    }
  };

  // Bulk Upload Ref
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fetchBaseData = async () => {
    try {
      const isStudent = user?.role === 'STUDENT';
      const [structRes, classRes, groupsRes, headsRes, concessionsRes]: any = await Promise.allSettled([
        isStudent ? Promise.resolve({ data: [] }) : api.get('/api/fees/structures?limit=500'),
        isStudent ? Promise.resolve({ data: [] }) : api.get('/api/classes?limit=500'),
        isStudent ? Promise.resolve({ data: [] }) : api.get('/api/fees/groups'),
        isStudent ? Promise.resolve({ data: [] }) : api.get('/api/fees/heads'),
        isStudent ? Promise.resolve({ data: [] }) : api.get('/api/fees/concessions'),
      ]);

      const getVal = (res: any) => {
        if (res.status !== 'fulfilled') return [];
        const val = res.value?.data || res.value || [];
        if (Array.isArray(val)) return val;
        if (val && Array.isArray(val.data)) return val.data;
        return [];
      };

      const newStructures = getVal(structRes);
      const newClasses = getVal(classRes);
      setStructures(newStructures);
      setClasses(newClasses);
      setFeeGroups(getVal(groupsRes));
      setFeeHeads(getVal(headsRes));
      setFeeConcessions(getVal(concessionsRes));
      const cached = JSON.parse(localStorage.getItem('fin_dashboard_cache') || '{}');
      localStorage.setItem('fin_dashboard_cache', JSON.stringify({ ...cached, structures: newStructures, classes: newClasses }));
    } catch(e) {
      console.error("fetchBaseData error:", e);
    }
  };

  // Helper to get all students with pagination — cached for 5 min
  const fetchAllStudents = async (): Promise<any[]> => {
    const CACHE_KEY = 'jy_students_cache';
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    // Return from memory cache if fresh
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const { data, ts } = JSON.parse(raw);
        if (Date.now() - ts < CACHE_TTL && Array.isArray(data) && data.length > 0) {
          return data;
        }
      }
    } catch (_) {}

    // Fetch page 1 with limit=200 (no photos since limit>50) to get pagination info
    const firstRes: any = await api.get('/api/students?limit=200&page=1', { timeout: 60000 });
    
    const extractArray = (res: any) => {
      let d = res?.data;
      if (d && !Array.isArray(d) && Array.isArray(d.data)) return d.data;
      if (!Array.isArray(d) && Array.isArray(res?.data?.data)) return res.data.data;
      return Array.isArray(d) ? d : [];
    };

    const firstPayload = extractArray(firstRes);
    const pagination = firstRes?.data?.meta || firstRes?.data?.pagination || {};
    const totalPages: number = pagination.totalPages || 1;

    let allStudents: any[] = firstPayload;

    // Fetch remaining pages IN PARALLEL (not sequentially) for maximum speed
    if (totalPages > 1) {
      const pagePromises = [];
      for (let p = 2; p <= totalPages; p++) {
        pagePromises.push(
          api.get(`/api/students?limit=200&page=${p}`, { timeout: 60000 })
            .then((r: any) => extractArray(r))
            .catch((err: any) => { console.error(`Failed to fetch students page ${p}`, err); return []; })
        );
      }
      const pageResults = await Promise.all(pagePromises);
      for (const pageData of pageResults) {
        if (Array.isArray(pageData)) allStudents = [...allStudents, ...pageData];
      }
    }

    // Save to localStorage cache with timestamp
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ data: allStudents, ts: Date.now() }));
    } catch (_) {}

    return allStudents;
  };

  // Helper to get all payments with pagination — fetch all pages in parallel
  const fetchAllPayments = async (): Promise<any[]> => {
    try {
      const extractArray = (res: any) => {
        let d = res?.data;
        if (d && !Array.isArray(d) && Array.isArray(d.data)) return d.data;
        if (!Array.isArray(d) && Array.isArray(res?.data?.data)) return res.data.data;
        return Array.isArray(d) ? d : [];
      };

      const firstRes: any = await api.get('/api/fees/payments?limit=500&page=1', { timeout: 60000 });
      const firstPayload = extractArray(firstRes);
      const pagination = firstRes?.data?.meta || firstRes?.data?.pagination || {};
      const totalPages: number = pagination.totalPages || 1;

      let allPayments: any[] = firstPayload;

      // Fetch remaining pages IN PARALLEL for maximum speed
      if (totalPages > 1) {
        const pagePromises = [];
        for (let p = 2; p <= totalPages; p++) {
          pagePromises.push(
            api.get(`/api/fees/payments?limit=500&page=${p}`, { timeout: 60000 })
              .then((r: any) => extractArray(r))
              .catch((err: any) => { console.error(`Failed to fetch payments page ${p}`, err); return []; })
          );
        }
        const pageResults = await Promise.all(pagePromises);
        for (const pageData of pageResults) {
          if (Array.isArray(pageData)) allPayments = [...allPayments, ...pageData];
        }
      }
      return allPayments;
    } catch (e) {
      console.error("Failed to fetch all payments", e);
      return [];
    }
  };

  const fetchHeavyData = async (silent = false) => {
    try {
      const isStudent = user?.role === 'STUDENT';

      // Run students & payments in parallel
      const [studResult, payRes]: any = await Promise.allSettled([
        isStudent ? Promise.resolve([]) : fetchAllStudents(),
        fetchAllPayments(),
      ]);

      let paymentArray: any[] = [];

      if (payRes.status === 'rejected') {
        if (!silent) toast.error('Failed to load payments: ' + (payRes.reason?.message || 'Network error'));
      } else if (payRes.status === 'fulfilled') {
        paymentArray = Array.isArray(payRes.value) ? payRes.value : [];
        setPayments(paymentArray);
      }

      if (studResult.status === 'fulfilled') {
        const allStudents: any[] = studResult.value || [];
        if (allStudents.length > 0) setStudents(allStudents);
      } else {
        if (!silent) toast.error('Failed to load students');
      }

      const cached = JSON.parse(localStorage.getItem('fin_dashboard_cache') || '{}');
      localStorage.setItem('fin_dashboard_cache', JSON.stringify({ ...cached, payments: paymentArray }));
    } catch(e) { console.error('fetchHeavyData error:', e); }
  };

  const fetchData = async () => {
    setBaseLoading(true);
    setHeavyLoading(true);
    await Promise.all([fetchBaseData(), fetchHeavyData()]);
    setBaseDataLoaded(true);
    setHeavyDataLoaded(true);
    setBaseLoading(false);
    setHeavyLoading(false);
  };

  // Load cache INSTANTLY on mount — no spinner, no wait
  useEffect(() => {
    try {
      // Load students from dedicated cache
      const studentCacheRaw = localStorage.getItem('jy_students_cache');
      if (studentCacheRaw) {
        const { data } = JSON.parse(studentCacheRaw);
        if (Array.isArray(data) && data.length > 0) setStudents(data);
      }
      // Load other fin data from dashboard cache
      const cached = localStorage.getItem('fin_dashboard_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.payments) setPayments(parsed.payments);
        if (parsed.structures) setStructures(parsed.structures);
        if (parsed.classes) setClasses(parsed.classes);
      }
    } catch(e) {}
  }, []);

  // Fetch fresh data in background when tab changes — show cache FIRST, refresh silently
  useEffect(() => {
    if (activeTab === 'home') return;

    const needsBase = ['fee-structure', 'transaction', 'student-fee-details', 'class-wise-fee-report', 'installment-report'].includes(activeTab);
    const needsHeavy = ['transaction', 'student-fee-details', 'class-wise-fee-report', 'installment-report'].includes(activeTab);

    if (needsBase && !baseDataLoaded) {
      fetchBaseData().then(() => {
        setBaseDataLoaded(true);
      });
    }

    if (needsHeavy) {
      // Silent background refresh — cache shown instantly, fresh data loads quietly
      fetchHeavyData(true).then(() => {
        setHeavyDataLoaded(true);
      });
    }
  }, [user, activeTab]);

  // Save mocks back to local storage
  const saveMock = (key: string, data: any[]) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  /* ── Tab Change Helper ── */
  const setTab = (tab: string) => {
    if (tab === 'transaction') {
      window.location.href = '/fee-payment?action=collect';
      return;
    }
    React.startTransition(() => {
      setSearchParams({ tab });
    });
  };

  /* ── CRUD Functions ── */
  const handleAddStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = structGroup === 'Other Fee' ? structName : structGroup;
    try {
      const res: any = await api.post('/api/fees/structures', {
        classId: structClassId,
        term: 'General',
        name: finalName,
        amount: Number(structAmount),
        dueDate: new Date(new Date().getFullYear() + 1, 11, 31).toISOString(),
      });
      
      const newStructure = res.data || res;
      if (newStructure && newStructure.id) {
        // Save metadata to localStorage
        const storedMeta = localStorage.getItem('fin_structure_metadata');
        const meta = storedMeta ? JSON.parse(storedMeta) : {};
        meta[newStructure.id] = {
          group: structGroup,
          status: structStatus
        };
        localStorage.setItem('fin_structure_metadata', JSON.stringify(meta));
      }

      toast.success('Fee structure added successfully!');
      setShowStructureModal(false);
      fetchData();
      setStructName('');
      setStructAmount('');
      setStructGroup('Tuition fee');
      setStructStatus('Active');
    } catch (err: any) {
      toast.error(err.message || 'Failed to add structure');
    }
  };

  const handleBulkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const importToast = toast.loading('Uploading fees...');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res: any = await api.post('/api/fees/payments/bulk-import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data || res;
      if (data.failed && data.failed > 0) {
        toast.success(`Import complete! Added ${data.success} fees. Failed: ${data.failed} (check Student IDs)`, { id: importToast, duration: 5000 });
      } else {
        toast.success(`Import complete! Added ${data.success} fees.`, { id: importToast });
      }
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Bulk import failed. Please verify format rules.', { id: importToast });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingPayment) return;
    if (!payStudentId || !payStructureId || !payAmount || Number(payAmount) <= 0) {
      toast.error('Please select a student, fee component and enter a valid amount.');
      return;
    }
    setIsSubmittingPayment(true);
    try {
      await api.post('/api/fees/payments', {
        studentId: payStudentId,
        feeStructureId: payStructureId,
        amountPaid: Number(payAmount),
        method: payMethod,
        remarks: payRemarks,
      });
      toast.success('Payment transaction recorded!');
      setShowPaymentModal(false);
      fetchData();
      setPayStudentId('');
      setPayStructureId('');
      setPayAmount('');
      setPayRemarks('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to record payment');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handlePrintReceipt = async (paymentId: string) => {
    try {
      const response: any = await api.get(`/api/fees/payments/${paymentId}/invoice`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data || response], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Receipt_${paymentId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (e) {
      toast.error('Failed to generate receipt');
    }
  };

  // Helper selectors
  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.id === classId);
    return cls ? `${cls.name}-${cls.section}` : '';
  };

  // Filtered Payments for transaction tab
  const filteredPayments = payments.filter(p => {
    const studentName = p.student?.user?.name?.toLowerCase() || '';
    const feeName = p.feeStructure?.name?.toLowerCase() || '';
    const matchesSearch = studentName.includes(searchTerm.toLowerCase()) || feeName.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const matchesClass = filterClass === 'ALL' || p.student?.class?.name === filterClass;
    const matchesSection = filterSection === 'ALL' || p.student?.class?.section === filterSection;
    return matchesSearch && matchesStatus && matchesClass && matchesSection;
  }).sort((a, b) => new Date(b.paymentDate || b.createdAt || new Date()).getTime() - new Date(a.paymentDate || a.createdAt || new Date()).getTime());

  const uniqueClassNames = sortClasses([...new Set(classes.map(c => c.name))].filter(Boolean));
  const availableSections = filterClass === 'ALL' ? [] : [...new Set(classes.filter(c => c.name === filterClass).map(c => c.section))].sort();

  const getDisplayDate = (p: any) => {
    let d = new Date(p.paymentDate || p.createdAt || new Date());
    if (d.getFullYear() < 2000) d = new Date(p.createdAt || new Date());
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const FINANCE_MENU = [
    { key: 'collect-payment', label: 'Collect Fee', icon: Wallet, gradient: 'from-green-500 to-emerald-600', desc: 'Search & Pay', isRoute: true },
    { key: 'finance/pending-approvals', label: 'Fee Approvals', icon: ShieldCheck, gradient: 'from-amber-500 to-orange-600', desc: 'Verify UPI & payment proofs', isRoute: true },
    { key: 'payment-method', label: 'Payment Method', icon: CreditCard, gradient: 'from-indigo-500 to-blue-600', desc: 'Cash, UPI, Bank transfers' },
    { key: 'fee-group', label: 'Fee Group', icon: Layers, gradient: 'from-emerald-500 to-teal-600', desc: 'Academic, Transport, Hostel' },
    { key: 'fee-head', label: 'Fee Head', icon: DollarSign, gradient: 'from-amber-500 to-orange-500', desc: 'Tuition, Admission, Books' },
    { key: 'fee-concession', label: 'Fee Concession', icon: Award, gradient: 'from-rose-500 to-pink-600', desc: 'Sibling waiver, Merit scholarship' },
    { key: 'fee-structure', label: 'Fee Structure', icon: Briefcase, gradient: 'from-violet-500 to-purple-600', desc: 'Class-wise fee configuration' },
    { key: 'student-fee-details', label: 'Student Fee Details', icon: Users, gradient: 'from-cyan-500 to-sky-600', desc: 'Student balances & dues' },
    { key: 'class-wise-fee-report', label: 'Class Wise Fee Report', icon: FileText, gradient: 'from-orange-500 to-amber-600', desc: 'Class-wise fee collection status' },
    { key: 'daily-collection-report', label: "Today's Fee & Teacher", icon: UserCheck, gradient: 'from-sky-500 to-indigo-600', desc: "Today's paid students with class teacher" },
    { key: 'installment-report', label: 'Payment Installment Log', icon: FileText, gradient: 'from-teal-500 to-emerald-600', desc: 'Chronological payments checklist' },
    { key: 'transaction', label: 'Transaction', icon: Receipt, gradient: 'from-fuchsia-500 to-purple-600', desc: 'All payment transactions' },
    { key: 'receipt', label: 'Receipt', icon: FileText, gradient: 'from-lime-500 to-green-600', desc: 'Fee receipts & invoices' },
    { key: 'report', label: 'Report', icon: TrendingUp, gradient: 'from-blue-500 to-indigo-600', desc: 'Financial analytics & reports' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader 
        title={activeTab === 'home' ? 'Finance & Fee Desk' : FINANCE_MENU.find(m => m.key === activeTab)?.label || 'Finance'}
        icon={<CreditCard className="w-5 h-5" />}
        action={
          activeTab !== 'home' ? (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition-all cursor-pointer"
            >
              <span>← Finance Hub</span>
            </button>
          ) : undefined
        }
      />

      <div className={`flex-1 overflow-auto ${activeTab === 'home' ? 'p-4 md:p-6 max-w-[1600px] w-full mx-auto' : 'p-0'}`}>
      {/* ══ HOME GRID VIEW ══ */}
      {activeTab === 'home' && (
        <div className="w-full animate-fade-in space-y-6">
          {/* KPI Dashboard Section — Glossy Light Pastel Cards */}
          <div className="hidden md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'transaction' })}
              className="text-left rounded-2xl p-5 bg-gradient-to-br from-[#D1FAE5] via-[#ECFDF5] to-white border border-[#A7F3D0] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">Total Collected</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-1">₹{dashboardStats.totalCollected.toLocaleString('en-IN')}</h3>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                <DollarSign className="w-5 h-5" />
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'student-fee-details' })}
              className="text-left rounded-2xl p-5 bg-gradient-to-br from-[#FFE4E6] via-[#FFF1F2] to-white border border-[#FECDD3] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#BE123C]">Pending Dues</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-1">₹{dashboardStats.pendingDues.toLocaleString('en-IN')}</h3>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#BE123C] text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-500/20">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'daily-collection-report' })}
              className="text-left rounded-2xl p-5 bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-white border border-[#BAE6FD] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0369A1]">Today&apos;s Collection</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-1">₹{dashboardStats.todayCollected.toLocaleString('en-IN')}</h3>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/20">
                <Clock className="w-5 h-5" />
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ tab: 'fee-structure' })}
              className="text-left rounded-2xl p-5 bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-white border border-[#DDD6FE] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">Total Expected</p>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-1">₹{dashboardStats.totalStructuresAmount.toLocaleString('en-IN')}</h3>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shrink-0 shadow-md shadow-violet-500/20">
                <Briefcase className="w-5 h-5" />
              </div>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5 mt-6">
            {FINANCE_MENU.map((item, idx) => {
              const Icon = item.icon;
              const customCardUrl = getCustomUrl(item.key);
              const handleItemClick = () => {
                if ((item as any).isRoute) {
                  navigate(`/${item.key}`);
                } else {
                  setTab(item.key);
                }
              };
              if (customCardUrl) {
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={item.label}
                    onClick={handleItemClick}
                    className="group relative overflow-hidden rounded-2xl min-h-[126px] text-left bg-white border border-[#DDD7F3] shadow-sm hover:shadow-lg hover:border-[#C4B5FD] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <img
                      src={customCardUrl}
                      alt={item.label}
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                );
              }
              return (
                <button
                  key={item.key}
                  onClick={handleItemClick}
                  className="group relative overflow-hidden rounded-2xl p-5 text-left bg-white border border-[#DDD7F3] shadow-sm hover:shadow-lg hover:border-[#C4B5FD] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center shadow-sm`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500 -rotate-45 group-hover:rotate-0 transition-all" />
                    </div>
                    <div className="mt-auto">
                      <h3 className="text-gray-900 font-black text-sm leading-tight mb-1">{item.label}</h3>
                      <p className="text-gray-400 text-xs font-medium leading-tight">{item.desc}</p>
                    </div>
                  </div>
                  <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-0 group-hover:opacity-[0.04] transition-opacity duration-300 pointer-events-none`} />
                </button>
              );
            })}
          </div>
        </div>
      )}


      {/* ══ TAB CONTENT PANEL (when not on home) ══ */}
      {activeTab !== 'home' && (
        <>
      <div className="flex-1 bg-[#F4F7FC] p-4 md:p-6 md:px-8">
        <>
          {/* ── 1. STUDENT FEE DETAILS TAB ── */}
            {activeTab === 'student-fee-details' && (
              heavyLoading && students.length === 0 ? (
                <div className="space-y-3 animate-pulse">
                  {[1,2,3,4,5].map(i => <div key={i} className="h-14 bg-white border border-[#DDD7F3] rounded-xl" />)}
                </div>
              ) : (
                <StudentFeeDetailsTab 
                  students={students} 
                  structures={structures} 
                  payments={payments} 
                  classes={classes} 
                />
              )
            )}

            {activeTab === 'payment-method' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between pb-4 border-b border-[#DDD7F3]">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">Payment Methods</h3>
                    <p className="text-xs text-slate-500">Configure modes of payments available for school fees.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {paymentMethods.map(m => (
                    <div key={m.id} className="p-5 bg-white border border-[#DDD7F3] rounded-2xl flex items-center justify-between shadow-2xs">
                      <div className="space-y-1">
                        <span className="font-bold text-sm text-slate-900">{m.name}</span>
                        <p className="text-xs text-slate-500">{m.notes}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${m.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                          {m.isActive ? 'Active' : 'Disabled'}
                        </span>
                        {isAdmin && (
                          <button
                            onClick={() => {
                              const updated = paymentMethods.map(item => item.id === m.id ? { ...item, isActive: !item.isActive } : item);
                              setPaymentMethods(updated);
                              saveMock('fin_payment_methods', updated);
                              toast.success('Status updated!');
                            }}
                            className="text-xs text-[#6D28D9] font-bold hover:underline cursor-pointer"
                          >
                            Toggle
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── 2. FEE GROUP TAB ── */}
            {activeTab === 'fee-group' && (
              <FeeSettingsTabs type="fee-group" data={feeGroups} onRefresh={fetchBaseData} />
            )}

            {/* ── 3. FEE HEAD TAB ── */}
            {activeTab === 'fee-head' && (
              <FeeSettingsTabs type="fee-head" data={feeHeads} groups={feeGroups} onRefresh={fetchBaseData} />
            )}

            {/* ── 4. FEE CONCESSION TAB ── */}
            {activeTab === 'fee-concession' && (
              <FeeSettingsTabs type="fee-concession" data={feeConcessions} onRefresh={fetchBaseData} />
            )}

            { activeTab === 'fee-structure' && <FeeStructurePage structures={structures} setStructures={setStructures} classes={classes} refresh={fetchData} />}
            { activeTab === 'class-wise-fee-report' && <ClassWiseFeeReportTab classes={classes} students={students} payments={payments} structures={structures} />}
            { activeTab === 'daily-collection-report' && <DailyCollectionTeacherTab classes={classes} students={students} payments={payments} structures={structures} onPrintReceipt={handlePrintReceipt} />}
            { activeTab === 'installment-report' && <InstallmentReportTab classes={classes} students={students} payments={payments} structures={structures} />}

            {/* ── 8. TRANSACTION TAB ── */}
            {activeTab === 'transaction' && (
              <div className="space-y-4 animate-fade-in -mx-4 -mt-4 sm:mx-0 sm:mt-0">
                
                {/* Compact Toolbar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl shadow-sm border border-[#DDD7F3] w-full">
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1">
                    <div className="relative flex-1 min-w-[150px] max-w-xs">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        className="w-full bg-[#F8FAFC] border border-[#DDD7F3] rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#7C3AED]/20 font-medium outline-none"
                        placeholder="Search student or fee..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                      />
                    </div>
                    {/* Compact Filters */}
                    <select className="bg-gray-50 border-none rounded-xl py-2 px-3 text-xs font-bold text-gray-600 cursor-pointer focus:ring-2 focus:ring-indigo-500" value={filterClass} onChange={e => { setFilterClass(e.target.value); setFilterSection('ALL'); }}>
                      <option value="ALL">Class</option>
                      {uniqueClassNames.map(cName => <option key={cName} value={cName}>{cName}</option>)}
                    </select>
                    {filterClass !== 'ALL' && (
                      <select className="bg-gray-50 border-none rounded-xl py-2 px-3 text-xs font-bold text-gray-600 cursor-pointer focus:ring-2 focus:ring-indigo-500" value={filterSection} onChange={e => setFilterSection(e.target.value)}>
                        <option value="ALL">Sec</option>
                        {availableSections.map(sec => <option key={sec} value={sec}>{sec}</option>)}
                      </select>
                    )}
                    <select className="bg-gray-50 border-none rounded-xl py-2 px-3 text-xs font-bold text-gray-600 cursor-pointer focus:ring-2 focus:ring-indigo-500" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                      <option value="ALL">Status</option>
                      <option value="PAID">Paid</option>
                      <option value="PENDING">Pending</option>
                    </select>
                  </div>
                  
                  {isAdmin && (
                    <div className="hidden md:flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end overflow-x-auto pb-1 sm:pb-0">
                      <input
                        type="file"
                        ref={paymentFileInputRef}
                        className="hidden"
                        accept=".xlsx, .xls"
                        onChange={handleBulkPaymentImport}
                      />
                      <button
                        onClick={async () => {
                          const XLSX = await import('xlsx');
                          const ws = XLSX.utils.json_to_sheet([{ "Student ID": "JY26-0001", "Amount Paid": 15000, "Payment Mode": "UPI", "Payment Date": new Date().toISOString().split('T')[0] }]);
                          const wb = XLSX.utils.book_new();
                          XLSX.utils.book_append_sheet(wb, ws, "Payments");
                          XLSX.writeFile(wb, "Fee_Payments_Import_Template.xlsx");
                        }}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <FileDown className="w-4 h-4" /> Template
                      </button>
                      <button
                        onClick={() => paymentFileInputRef.current?.click()}
                        className="bg-amber-50 hover:bg-amber-100 text-amber-700 py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Upload className="w-4 h-4" /> Import
                      </button>
                      <button
                        onClick={() => {
                          if (students.length === 0 || structures.length === 0) { toast.error('Ensure students and structures exist'); return; }
                          const firstStudentId = students[0]?.id || '';
                          const firstStructureId = structures[0]?.id || '';
                          setPayStudentId(firstStudentId);
                          setPayStructureId(firstStructureId);
                          const paidSoFar = payments.filter(p => p.studentId === firstStudentId && p.feeStructureId === firstStructureId).reduce((sum, p) => sum + p.amountPaid, 0);
                          const initialAmount = Math.max(0, (structures[0]?.amount || 0) - paidSoFar);
                          setPayAmount(initialAmount.toString());
                          setShowPaymentModal(true);
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md shadow-indigo-500/30 transition-all"
                      >
                        <Plus className="w-4 h-4" /> Record
                      </button>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-[#DDD7F3] overflow-hidden">
                  
                  {/* Mobile View */}
                  <div className="md:hidden flex flex-col p-2 bg-[#F8FAFC]">
                    {filteredPayments.map((p) => (
                      <div key={p.id} className="bg-white flex flex-col relative py-3.5 px-4 border border-[#DDD7F3] rounded-2xl mb-2.5 shadow-2xs">
                        <div 
                          className="flex items-center justify-between gap-1 cursor-pointer"
                          onClick={() => toggleRow(p.id)}
                        >
                          <div className="flex-1 min-w-0 flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center text-indigo-700 font-bold text-xs shrink-0">
                              {(p.student?.user?.name || 'S').charAt(0)}
                            </div>
                            <div>
                              <h4 className="font-extrabold text-sm text-slate-900 truncate">{p.student?.user?.name || 'Student'}</h4>
                              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded-md border border-teal-100 mt-0.5 inline-block">
                                {getDisplayDate(p)}
                              </span>
                            </div>
                          </div>
                          <div className="shrink-0 flex items-center gap-2">
                            <span className="font-black text-[#6D28D9] text-sm">₹{p.amountPaid.toLocaleString()}</span>
                            <div className={`transform transition-transform ${expandedRows[p.id] ? 'rotate-180' : ''}`}>
                              <ArrowRight className="w-4 h-4 text-slate-400" />
                            </div>
                          </div>
                        </div>

                        {expandedRows[p.id] && (
                          <div className="mt-3 pt-3 border-t border-slate-100 space-y-3 animate-fade-in text-xs">
                            <div className="grid grid-cols-2 gap-2 bg-[#F8FAFC] rounded-xl p-3 border border-slate-200">
                              <div>
                                <span className="block text-slate-400 font-bold mb-0.5 text-[10px] uppercase">Payment Method</span>
                                <span className="font-bold text-indigo-900 bg-indigo-100 px-2 py-0.5 rounded-md text-[10px]">{p.method}</span>
                              </div>
                              <div>
                                <span className="block text-slate-400 font-bold mb-0.5 text-[10px] uppercase">Date</span>
                                <span className="font-semibold text-slate-700">{getDisplayDate(p)}</span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <div>
                                <Badge variant={p.status === 'PAID' ? 'success' : 'warning'}>{p.status}</Badge>
                              </div>
                              <div className="flex items-center gap-2">
                                {p.status === 'PENDING' && isAdmin && (
                                  <button onClick={() => handleApprovePayment(p.id)} className="px-3 py-1.5 bg-teal-500 hover:bg-teal-600 text-white rounded-lg font-bold text-[11px] shadow-md transition-all">Approve</button>
                                )}
                                <button onClick={() => handlePrintReceipt(p.id)} className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold text-[11px] border border-indigo-200 transition-all">Receipt</button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {filteredPayments.length === 0 && (
                      <div className="py-12 text-center text-slate-400 font-semibold text-sm">No transactions recorded.</div>
                    )}
                  </div>

                  {/* Desktop View */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full student-grid-table text-sm text-left border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white font-black text-xs uppercase tracking-wider">
                          <th className="px-5 py-4 w-12 text-center !text-white">S.No</th>
                          <th className="px-5 py-4 !text-white">Student ID</th>
                          <th className="px-5 py-4 !text-white">Student Name</th>
                          <th className="px-5 py-4 !text-white">Fee Category</th>
                          <th className="px-5 py-4 text-right !text-white">Amount Paid</th>
                          <th className="px-5 py-4 text-center !text-white">Status</th>
                          <th className="px-5 py-4 text-center !text-white">Method</th>
                          <th className="px-5 py-4 text-center !text-white">Date</th>
                          <th className="px-5 py-4 text-right !text-white">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDE9FE]">
                        {filteredPayments.map((p, idx) => (
                          <tr key={p.id} className="hover:bg-[#F5F3FF]/60 transition-all duration-200">
                            <td className="px-5 py-4 text-center font-bold text-slate-400 text-xs">{idx + 1}</td>
                            <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-500">{p.student?.rollNo || '-'}</td>
                            <td className="px-5 py-4">
                              <div className="font-extrabold text-[14px] text-slate-900">{p.student?.user?.name || 'Student'}</div>
                              <div className="text-[11px] font-bold text-[#6D28D9] mt-0.5">{p.student?.class?.name}-{p.student?.class?.section}</div>
                            </td>
                            <td className="px-5 py-4">
                              <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-100 shadow-2xs">{p.feeStructure?.name || 'Fees'}</span>
                            </td>
                            <td className="px-5 py-4 font-black text-[#6D28D9] text-right text-[15px]">₹{p.amountPaid.toLocaleString()}</td>
                            <td className="px-5 py-4 text-center">
                              <Badge variant={p.status === 'PAID' ? 'success' : 'warning'}>{p.status}</Badge>
                            </td>
                            <td className="px-5 py-4 text-center">
                              <span className="text-[10px] font-black tracking-wider text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-100">{p.method}</span>
                            </td>
                            <td className="px-5 py-4 text-center text-xs text-slate-600 font-bold">
                              {getDisplayDate(p)}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {p.status === 'PENDING' && isAdmin && (
                                  <button onClick={() => handleApprovePayment(p.id)} className="px-3 py-1.5 bg-teal-500 hover:bg-teal-600 text-white rounded-lg font-bold text-[11px] shadow-md shadow-teal-500/20 transition-all cursor-pointer">
                                    Approve
                                  </button>
                                )}
                                <button
                                  onClick={() => handlePrintReceipt(p.id)}
                                  className="p-2 rounded-xl text-[#6D28D9] bg-[#F5F3FF] hover:text-white hover:bg-[#6D28D9] shadow-2xs transition-all border border-[#DDD6FE] cursor-pointer"
                                  title="Download Receipt"
                                >
                                  <FileDown className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredPayments.length === 0 && (
                          <tr>
                            <td colSpan={9} className="py-16 text-center">
                              <div className="inline-flex flex-col items-center justify-center p-6 bg-[#F8FAFC] rounded-3xl border border-slate-100">
                                <Receipt className="w-10 h-10 text-slate-300 mb-3" />
                                <span className="text-slate-500 font-bold">No transactions found</span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Transaction Entry Modal */}
                {showPaymentModal && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-xs">
                    <div className="bg-white p-6 rounded-3xl border border-[#DDD7F3] shadow-xl max-w-md w-full space-y-4 animate-scale-in">
                      <h4 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-2 mb-2">Record Payment Transaction</h4>
                      <form onSubmit={handleAddPayment} className="space-y-4">
                        <div className="space-y-1">
                          <label className="label">Student</label>
                          <select className="input" value={payStudentId} onChange={e => {
                            setPayStudentId(e.target.value);
                            const selectedStructure = structures.find(s => s.id === payStructureId);
                            if (selectedStructure) {
                              const paidSoFar = payments.filter(p => p.studentId === e.target.value && p.feeStructureId === payStructureId).reduce((sum, p) => sum + p.amountPaid, 0);
                              setPayAmount(Math.max(0, selectedStructure.amount - paidSoFar).toString());
                            }
                          }} required>
                            {students.map(s => <option key={s.id} value={s.id}>{s.user?.name} ({s.rollNo})</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="label">Fee Structure Component</label>
                          <select
                            className="input"
                            value={payStructureId}
                            onChange={e => {
                              setPayStructureId(e.target.value);
                              const selected = structures.find(s => s.id === e.target.value);
                              if (selected) {
                                const paidSoFar = payments.filter(p => p.studentId === payStudentId && p.feeStructureId === e.target.value).reduce((sum, p) => sum + p.amountPaid, 0);
                                setPayAmount(Math.max(0, selected.amount - paidSoFar).toString());
                              }
                            }}
                            required
                          >
                            {structures.map(s => <option key={s.id} value={s.id}>{s.name} - ₹{s.amount}</option>)}
                          </select>
                          {payStructureId && payStudentId && (
                            <p className="text-xs text-red-500 font-bold mt-1">
                              Pending Amount: ₹{Math.max(0, (structures.find(s => s.id === payStructureId)?.amount || 0) - payments.filter(p => p.studentId === payStudentId && p.feeStructureId === payStructureId).reduce((sum, p) => sum + p.amountPaid, 0))}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="label">Amount to Pay Now (₹)</label>
                          <input type="number" className="input" value={payAmount} onChange={e => setPayAmount(e.target.value)} required />
                        </div>
                        <div className="space-y-1">
                          <label className="label">Payment Method</label>
                          <select className="input" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                            <option value="CASH">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="BANK_TRANSFER">Bank Transfer</option>
                            <option value="CARD">Credit/Debit Card</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="label">Remarks</label>
                          <input type="text" className="input" value={payRemarks} onChange={e => setPayRemarks(e.target.value)} placeholder="Optional transaction notes" />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button type="button" onClick={() => setShowPaymentModal(false)} className="btn-secondary">Cancel</button>
                          <button
                            type="submit"
                            disabled={isSubmittingPayment}
                            className={`btn-primary ${isSubmittingPayment ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            {isSubmittingPayment ? 'Recording...' : 'Submit Transaction'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── 9. RECEIPT TAB ── */}
            {activeTab === 'receipt' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between pb-4 border-b border-[#DDD7F3]">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">Payment Receipts</h3>
                    <p className="text-xs text-slate-500">Download and print official fee payment invoices.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {payments.map(p => (
                    <div key={p.id} className="p-5 bg-white border border-[#DDD7F3] rounded-2xl space-y-3 shadow-xs">
                      <div className="flex items-start justify-between">
                        <div className="space-y-0.5">
                          <span className="font-extrabold text-xs text-slate-400">Receipt Code: #{p.receiptNo.slice(0, 8)}</span>
                          <h4 className="font-black text-sm text-slate-900">{p.student?.user?.name || 'Student'}</h4>
                        </div>
                        <Badge variant="success">Paid</Badge>
                      </div>

                      <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-3">
                        <div className="space-y-0.5">
                          <p className="text-slate-500">{p.feeStructure?.name || 'Fees'}</p>
                          <p className="font-extrabold text-[#6D28D9]">₹{p.amountPaid.toLocaleString()}</p>
                        </div>
                        <button
                          onClick={() => setSelectedReceipt(p)}
                          className="px-3 py-1.5 bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#6D28D9] border border-[#DDD6FE] rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> View Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                  {payments.length === 0 && (
                    <div className="col-span-2 py-8 text-center text-slate-400 text-sm">No payment records found to display receipts.</div>
                  )}
                </div>

                {/* Receipt Invoice Modal (Printable) */}
                {selectedReceipt && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-xs">
                    <div className="bg-white p-8 rounded-3xl max-w-xl w-full border border-gray-250 shadow-2xl relative space-y-6">
                      {/* Close button */}
                      <button
                        onClick={() => setSelectedReceipt(null)}
                        className="print:hidden absolute top-4 right-4 p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full font-bold cursor-pointer"
                      >
                        ✕
                      </button>

                      {/* Receipt Layout */}
                      <div className="text-center space-y-1">
                        <h2 className="text-2xl font-black text-indigo-700 uppercase tracking-wide">{getSchoolBranding().schoolName}</h2>
                        <p className="text-xs text-gray-500">{getSchoolBranding().address || getSchoolBranding().city || ''}</p>
                        <p className="text-xs text-gray-450 font-bold border-y py-1.5 mt-2 uppercase tracking-widest text-gray-700">Official Fee Receipt</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-gray-400 font-semibold">Student Name:</p>
                          <p className="font-extrabold text-gray-800">{selectedReceipt.student?.user?.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-gray-400 font-semibold">Receipt No:</p>
                          <p className="font-extrabold text-gray-800">#{selectedReceipt.receiptNo.slice(0, 16)}</p>
                        </div>
                        <div>
                          <p className="text-gray-400 font-semibold">Roll Number:</p>
                          <p className="font-bold text-gray-800">{selectedReceipt.student?.rollNo}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-gray-400 font-semibold">Payment Date:</p>
                          <p className="font-bold text-gray-800">{new Date(selectedReceipt.paymentDate).toLocaleDateString()}</p>
                        </div>
                      </div>

                      <table className="w-full text-xs text-left border-t border-b">
                        <thead>
                          <tr className="bg-gray-50 font-extrabold text-gray-700">
                            <th className="py-2.5 px-2">Description</th>
                            <th className="py-2.5 px-2 text-right">Amount Paid</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="py-3 px-2 font-medium text-gray-800">{selectedReceipt.feeStructure?.name}</td>
                            <td className="py-3 px-2 text-right font-extrabold text-gray-900">₹{selectedReceipt.amountPaid.toLocaleString()}</td>
                          </tr>
                          <tr className="bg-gray-50/50 font-black border-t text-sm">
                            <td className="py-2.5 px-2 text-gray-700">Total</td>
                            <td className="py-2.5 px-2 text-right text-indigo-700">₹{selectedReceipt.amountPaid.toLocaleString()}</td>
                          </tr>
                        </tbody>
                      </table>

                      <div className="flex justify-between items-center text-xs pt-4">
                        <div>
                          <span className="text-gray-450 block">Payment Mode</span>
                          <span className="font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md text-[10px] mt-0.5 inline-block">{selectedReceipt.method}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-gray-450 block">Receiver Signature</span>
                          <div className="w-32 h-0.5 bg-gray-300 mt-6 inline-block"></div>
                        </div>
                      </div>

                      <div className="print:hidden flex justify-end gap-2 pt-4 border-t">
                        <button onClick={() => setSelectedReceipt(null)} className="btn-secondary">Close</button>
                        <button onClick={() => printFeeReceipt(selectedReceipt)} className="btn-primary flex items-center gap-1.5">
                          <Printer className="w-4 h-4" /> Print Receipt
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── 10. REPORT TAB ── */}
            {activeTab === 'report' && (
              <div className="space-y-6 animate-fade-in">
                <div className="pb-4 border-b border-[#DDD7F3]">
                  <h3 className="text-lg font-black text-slate-900">Financial Statement Reports</h3>
                  <p className="text-xs text-slate-500">Aggregated collection matrices and cash flow audits.</p>
                </div>

                {/* Dashboard stats cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="p-6 bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white rounded-3xl space-y-2 shadow-lg shadow-violet-500/15">
                    <span className="text-[10px] font-black uppercase tracking-wider opacity-85">Total Collection</span>
                    <h4 className="text-3xl font-black">₹{payments.reduce((acc, curr) => acc + curr.amountPaid, 0).toLocaleString()}</h4>
                    <p className="text-[10px] opacity-80">All successful recorded transactions</p>
                  </div>
                  <div className="p-6 bg-white border border-[#DDD7F3] rounded-3xl space-y-2 shadow-xs">
                    <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Total Active Structures</span>
                    <h4 className="text-3xl font-black text-slate-900">{structures.length}</h4>
                    <p className="text-[10px] text-slate-500">Currently configured schedules</p>
                  </div>
                  <div className="p-6 bg-white border border-[#DDD7F3] rounded-3xl space-y-2 shadow-xs">
                    <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Cash-in-Hand Settlement</span>
                    <h4 className="text-3xl font-black text-emerald-700">
                      ₹{payments.filter(p => p.method === 'CASH').reduce((acc, curr) => acc + curr.amountPaid, 0).toLocaleString()}
                    </h4>
                    <p className="text-[10px] text-slate-500">Collected via counter cash payments</p>
                  </div>
                </div>
              </div>
            )}
        </>
      </div>
      </>
      )}
      </div>
    </div>
  );


};
export default FinancePage;


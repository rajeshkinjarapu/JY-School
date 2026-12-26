import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { Clock, AlertTriangle, ShieldAlert, Eye, LogOut, LayoutGrid, X, ChevronLeft, ChevronRight, RotateCcw, Flag, Lock, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { SCHOOL_NAME } from '../../config/branding';
import { getPhotoUrl } from '../../utils/photo';

const resolveExamImageUrl = (raw?: string): string => {
  const s = (raw || '').trim();
  if (!s) return '';
  if (s.startsWith('data:image/') || s.startsWith('blob:')) return s;
  return getPhotoUrl(s) || s;
};

// KaTeX LaTeX renderer with Diagram & Image support for CBT interface
const LatexRenderer: React.FC<{ content?: string; text?: string; className?: string }> = ({ content, text, className = '' }) => {
  const raw = content ?? text ?? '';
  if (!raw) return null;
  const trimmed = raw.trim();

  // Handle [IMAGE:url|...] inline tags pasted from Question Paper Studio
  if (trimmed.includes('[IMAGE:')) {
    const tagParts = trimmed.split(/(\[IMAGE:[^\]]+\])/gi);
    return (
      <span className={`inline-latex-content ${className}`}>
        {tagParts.map((part, pIdx) => {
          const match = part.match(/^\[IMAGE:([^\]]+)\]$/i);
          if (match) {
            const rawSrc = match[1].split('|')[0].trim();
            const src = resolveExamImageUrl(rawSrc);
            if (!src) return null;
            return (
              <span key={pIdx} className="block my-2">
                <img src={src} alt="Diagram" className="max-h-64 max-w-full rounded-xl object-contain border border-slate-200 shadow-xs" />
              </span>
            );
          }
          return <LatexRenderer key={pIdx} content={part} />;
        })}
      </span>
    );
  }

  // If content is purely an image URL or data URI
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('/uploads/') || trimmed.match(/^https?:\/\/.*\.(png|jpg|jpeg|gif|webp|svg)($|\?)/i)) {
    return (
      <div className="my-1.5 inline-block">
        <img src={resolveExamImageUrl(trimmed)} alt="Diagram" className="max-h-52 max-w-full rounded-xl object-contain border border-slate-200 shadow-xs" />
      </div>
    );
  }

  // Handle markdown images: ![alt](url)
  if (trimmed.includes('![') && trimmed.includes('](')) {
    const mdParts = trimmed.split(/(!\[.*?\]\(.*?\))/g);
    return (
      <span className={`inline-latex-content ${className}`}>
        {mdParts.map((part, pIdx) => {
          const match = part.match(/^!\[(.*?)\]\((.*?)\)$/);
          if (match) {
            return (
              <span key={pIdx} className="block my-2">
                <img src={resolveExamImageUrl(match[2])} alt={match[1] || 'Diagram'} className="max-h-52 max-w-full rounded-xl object-contain border border-slate-200 shadow-xs" />
              </span>
            );
          }
          return <LatexRenderer key={pIdx} content={part} />;
        })}
      </span>
    );
  }

  // Auto-detect bare LaTeX formulas without $ (e.g. \frac{1}{4\pi\varepsilon_0}\frac{q}{a}, \sqrt{3}/2, x^2)
  const hasDollar = raw.includes('$');
  const hasLatexCommands = /\\[a-zA-Z]+|\^\{?[0-9a-zA-Z+\-]+\}?|_\{?[0-9a-zA-Z+\-]+\}?/.test(trimmed);

  if (!hasDollar && hasLatexCommands) {
    try {
      const html = katex.renderToString(trimmed, { displayMode: false, throwOnError: false });
      return <span className={`inline-latex-content ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
    } catch {
      // If direct render fails, fallback to tokenized flow below
    }
  }

  // Normalize single dollar imbalance line-by-line
  let normalized = raw;
  const dollars = (normalized.match(/(?<!\\)\$/g) || []).length;
  if (dollars % 2 !== 0) {
    normalized = normalized + '$';
  }

  const parts = normalized.split(/(\$\$[\s\S]*?\$\$|\$[^$]+?\$)/g);
  return (
    <span className={`inline-latex-content ${className}`}>
      {parts.map((part, index) => {
        if (!part) return null;
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const math = part.slice(2, -2).trim();
          try {
            const html = katex.renderToString(math, { displayMode: true, throwOnError: false });
            return <span key={index} dangerouslySetInnerHTML={{ __html: html }} className="block my-2" />;
          } catch {
            return <code key={index} className="block my-2 bg-slate-100 p-2 rounded">{math}</code>;
          }
        }
        if (part.startsWith('$') && part.endsWith('$')) {
          const math = part.slice(1, -1).trim();
          try {
            const html = katex.renderToString(math, { displayMode: false, throwOnError: false });
            return <span key={index} dangerouslySetInnerHTML={{ __html: html }} className="inline-block px-0.5" />;
          } catch {
            return <code key={index} className="bg-slate-100 px-1 rounded">{math}</code>;
          }
        }

        // Check if inline part contains bare LaTeX commands like \frac, \sqrt, \alpha, \varepsilon, \pi
        if (/\\(?:frac|sqrt|vec|mathbf|mathrm|text|operatorname|alpha|beta|theta|pi|varepsilon|times|pm|le|ge|neq|in|ln|log|sin|cos|tan)\b/.test(part)) {
          try {
            const rendered = part.replace(/(\\(?:frac|sqrt|vec|mathbf|mathrm|text|operatorname)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\[a-zA-Z]+(?:\^\{[^{}]*\}|_\{[^{}]*\})*)/g, (m) => {
              try {
                return katex.renderToString(m, { displayMode: false, throwOnError: false });
              } catch {
                return m;
              }
            });
            return <span key={index} dangerouslySetInnerHTML={{ __html: rendered }} />;
          } catch {}
        }

        return <span key={index}>{part}</span>;
      })}
    </span>
  );
};

const TakeCompetitiveExamPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes((user?.role || '').toUpperCase());

  const [schoolInfo, setSchoolInfo] = useState<{ schoolName: string; logoUrl?: string }>({
    schoolName: SCHOOL_NAME,
    logoUrl: '/logo.png?v=1'
  });

  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);

  const [answers, setAnswers] = useState<Record<string, { option: string, timeSpent: number }>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionStatuses, setQuestionStatuses] = useState<Record<string, 'not_visited' | 'not_answered' | 'answered' | 'marked_review' | 'answered_marked_review'>>({});

  const [warnings, setWarnings] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasStartedExam, setHasStartedExam] = useState(false);
  const [instructionsAccepted, setInstructionsAccepted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [isSessionLocked, setIsSessionLocked] = useState(false);
  const [lockReasonText, setLockReasonText] = useState('');
  const [checkingUnlock, setCheckingUnlock] = useState(false);
  const [activeSectionTab, setActiveSectionTab] = useState<string>('ALL');
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const activeQuestionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);
  const latestStateRef = useRef({ answers, timeLeft, warnings, currentQuestionIndex });
  const pendingProctorEventsRef = useRef<Array<{ at: string; type: string; questionIndex: number }>>([]);
  const lastWarningAtRef = useRef<number>(0);
  const hadFullscreenRef = useRef<boolean>(false);
  const examRef = useRef<any>(null);
  const strictLockedRef = useRef<boolean>(false);
  const hasStartedRef = useRef<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const baselineWindowRef = useRef<{ w: number; h: number }>({ w: typeof window !== 'undefined' ? window.innerWidth : 1280, h: typeof window !== 'undefined' ? window.innerHeight : 720 });
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const tabInstanceIdRef = useRef<string>(Math.random().toString(36).slice(2, 10));

  examRef.current = exam;
  strictLockedRef.current = isSessionLocked;
  hasStartedRef.current = hasStartedExam;
  isSubmittingRef.current = isSubmitting;

  useEffect(() => {
    latestStateRef.current = { answers, timeLeft, warnings, currentQuestionIndex };
  }, [answers, timeLeft, warnings, currentQuestionIndex]);

  useEffect(() => {
    api.get('/api/settings').then(res => {
      const data = res.data?.data || res.data;
      if (data) {
        setSchoolInfo({
          schoolName: data.schoolName || SCHOOL_NAME,
          logoUrl: data.schoolLogoUrl || data.logoUrl || '/logo.png?v=1'
        });
      }
    }).catch(() => { });
  }, []);

  useEffect(() => {
    fetchExam();
    enterFullScreen();

    // Check if opened in another tab within the session
    const tabKey = `exam_running_${id}`;
    sessionStorage.setItem(tabKey, 'true');

    return () => {
      exitFullScreen();
      removeAntiCheat();
      sessionStorage.removeItem(tabKey);
      if (timerRef.current) clearInterval(timerRef.current);
      if (activeQuestionTimerRef.current) clearInterval(activeQuestionTimerRef.current);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [id]);

  const flushHeartbeat = async (
    overrideAnswers?: Record<string, { option: string; timeSpent: number }>,
    overrideIndex?: number,
    extraLock?: { lockSession?: boolean; lockReason?: string }
  ) => {
    if (!hasStartedRef.current || isStaff || isSubmittingRef.current) return null;
    const eventsToSend = [...pendingProctorEventsRef.current];
    try {
      const snap = latestStateRef.current;
      const res = await api.post(`/api/competitive-exams/${id}/heartbeat`, {
        answers: overrideAnswers ?? snap.answers,
        remainingSeconds: snap.timeLeft,
        warnings: snap.warnings,
        currentQuestionIndex: overrideIndex ?? snap.currentQuestionIndex,
        proctorEvents: eventsToSend,
        ...(extraLock?.lockSession ? { lockSession: true, lockReason: extraLock.lockReason } : {}),
      });
      if (eventsToSend.length > 0) {
        pendingProctorEventsRef.current = pendingProctorEventsRef.current.slice(eventsToSend.length);
      }
      if (res.data?.status === 'FORCE_SUBMITTED' || res.data?.status === 'TIME_UP') {
        setIsSessionLocked(false);
        strictLockedRef.current = false;
        toast.error(res.data?.status === 'TIME_UP' ? 'Exam time has ended. Submitting your responses.' : 'Exam has been force-submitted by the proctor.');
        autoSubmit();
      } else if (res.data?.status === 'LOCKED') {
        if (!strictLockedRef.current) {
          strictLockedRef.current = true;
          setIsSessionLocked(true);
        }
        if (res.data?.lockReason) {
          setLockReasonText(res.data.lockReason);
        }
      } else if (res.data?.status === 'ACTIVE' && strictLockedRef.current) {
        strictLockedRef.current = false;
        setIsSessionLocked(false);
        setLockReasonText('');
        setShowWarningModal(false);
        toast.success('Proctor unlocked your exam! Resuming session.');
        if (examRef.current?.strictLockMode) {
          enterFullScreen();
        }
      } else if (typeof res.data?.remainingSeconds === 'number' && Math.abs(res.data.remainingSeconds - snap.timeLeft) > 5) {
        setTimeLeft(res.data.remainingSeconds);
      }
      return res.data;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (hasStartedExam && !isStaff) {
      setupAntiCheat();
      const onBeforeUnload = () => {
        flushHeartbeat();
      };
      window.addEventListener('beforeunload', onBeforeUnload);
      return () => {
        removeAntiCheat();
        window.removeEventListener('beforeunload', onBeforeUnload);
      };
    }
    return () => {
      removeAntiCheat();
    };
  }, [hasStartedExam, isStaff]);

  // Adaptive heartbeat: 4s when locked (fast unlock detection), 10s when active
  useEffect(() => {
    if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    if (hasStartedExam && !isStaff) {
      const intervalMs = isSessionLocked ? 4000 : 10000;
      heartbeatRef.current = setInterval(() => {
        flushHeartbeat();
      }, intervalMs);
    }
    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [hasStartedExam, isStaff, isSessionLocked]);

  // Accurate per-question timer bound cleanly to currentQuestionIndex & exam (pauses while session is locked)
  useEffect(() => {
    if (!hasStartedExam || isSubmitting || isSessionLocked || !exam?.questions?.[currentQuestionIndex]) return;
    const activeQId = exam.questions[currentQuestionIndex].id;
    const qTimer = setInterval(() => {
      setAnswers(prev => {
        const currentAns = prev[activeQId] || { option: '', timeSpent: 0 };
        return {
          ...prev,
          [activeQId]: { ...currentAns, timeSpent: (currentAns.timeSpent || 0) + 1 }
        };
      });
    }, 1000);
    return () => clearInterval(qTimer);
  }, [hasStartedExam, isSubmitting, isSessionLocked, currentQuestionIndex, exam]);

  const fetchExam = async () => {
    try {
      const res = await api.get(`/api/competitive-exams/${id}/student`);
      const alreadySub = res.data?.alreadySubmitted ?? res.data?.data?.alreadySubmitted;
      const existingSubId = res.data?.submissionId ?? res.data?.data?.submissionId;
      if (alreadySub) {
        toast.success('You have already submitted this exam. Opening your scorecard.');
        navigate(`/competitive-exam-result/${id}${existingSubId ? `?submissionId=${existingSubId}` : ''}`, { replace: true });
        return;
      }
      const examData = res.data?.data || res.data;
      if (!examData) throw new Error('No exam data received');
      setExam(examData);

      const savedSession = examData.savedSession;
      const qs = examData.questions || [];
      const initStatuses: any = {};
      qs.forEach((q: any) => initStatuses[q.id] = 'not_visited');

      if (savedSession && savedSession.remainingSeconds > 0) {
        const restoredAns = savedSession.answers || {};
        setAnswers(restoredAns);
        setTimeLeft(savedSession.remainingSeconds);
        setWarnings(savedSession.warnings || 0);
        setCurrentQuestionIndex(Math.min(qs.length - 1, savedSession.currentQuestionIndex || 0));
        qs.forEach((q: any, idx: number) => {
          if (restoredAns[q.id]?.option) initStatuses[q.id] = 'answered';
          else if (idx === (savedSession.currentQuestionIndex || 0)) initStatuses[q.id] = 'not_answered';
        });
        setInstructionsAccepted(true);
        setHasStartedExam(true);
        hasStartedRef.current = true;
        startTimers();
        if (savedSession.status === 'LOCKED' && !isStaff) {
          strictLockedRef.current = true;
          setIsSessionLocked(true);
          setLockReasonText(savedSession.lockReason || 'Exam session is locked due to a Strict Proctor violation.');
          toast.error('Your exam session is locked. Ask your proctor to unlock it.');
        } else {
          toast.success('Resumed your saved exam session!');
        }
      } else {
        setTimeLeft((examData.duration || 180) * 60);
        if (qs.length > 0) {
          initStatuses[qs[0].id] = 'not_answered';
        }
      }
      setQuestionStatuses(initStatuses);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load exam or unauthorized.');
      navigate('/competitive-exams');
    } finally {
      setLoading(false);
    }
  };

  const startExamRun = async () => {
    if (!instructionsAccepted) return;
    if (!isStaff && examRef.current?.strictLockMode) {
      baselineWindowRef.current = {
        w: Math.max(window.innerWidth, window.screen?.availWidth || window.innerWidth),
        h: Math.max(window.innerHeight, window.screen?.availHeight || window.innerHeight),
      };
      await enterFullScreen();
    }
    hasStartedRef.current = true;
    setHasStartedExam(true);
    startTimers();
  };

  const startTimers = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          autoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const setupAntiCheat = () => {
    if (isStaff) return; // Completely disabled for staff previewing exams
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopyAttempt);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleWindowResize);
    window.addEventListener('blur', handleWindowBlur);

    if (typeof BroadcastChannel !== 'undefined' && !broadcastChannelRef.current) {
      try {
        const ch = new BroadcastChannel(`jy_exam_strict_guard_${id}`);
        broadcastChannelRef.current = ch;
        ch.onmessage = (ev) => {
          const data = ev.data;
          if (!data || data.tabId === tabInstanceIdRef.current) return;
          if (data.type === 'EXAM_TAB_OPENED') {
            ch.postMessage({ type: 'EXAM_TAB_EXISTS', tabId: tabInstanceIdRef.current });
            if (examRef.current?.strictLockMode && !strictLockedRef.current) {
              triggerWarning('Another exam browser tab was opened simultaneously', 'MULTI_TAB_DETECTED');
            }
          } else if (data.type === 'EXAM_TAB_EXISTS') {
            if (examRef.current?.strictLockMode && !strictLockedRef.current) {
              triggerWarning('Multiple simultaneous exam tabs detected', 'MULTI_TAB_DETECTED');
            }
          }
        };
        ch.postMessage({ type: 'EXAM_TAB_OPENED', tabId: tabInstanceIdRef.current });
      } catch {}
    }
  };

  const removeAntiCheat = () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    document.removeEventListener('copy', handleCopyAttempt);
    document.removeEventListener('contextmenu', handleContextMenu);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('resize', handleWindowResize);
    window.removeEventListener('blur', handleWindowBlur);
    if (broadcastChannelRef.current) {
      try { broadcastChannelRef.current.close(); } catch {}
      broadcastChannelRef.current = null;
    }
  };

  const handleVisibilityChange = () => {
    if (isStaff || !hasStartedRef.current || isSubmittingRef.current) return;
    if (document.visibilityState === 'hidden') {
      triggerWarning('Tab switch or window minimizing detected', 'TAB_SWITCH');
    }
  };

  const handleFullscreenChange = () => {
    if (document.fullscreenElement) {
      hadFullscreenRef.current = true;
      return;
    }
    if (hadFullscreenRef.current && !isStaff && hasStartedRef.current && !isSubmittingRef.current) {
      triggerWarning('Fullscreen mode exited during exam', 'FULLSCREEN_EXIT');
    }
  };

  const handleWindowBlur = () => {
    if (isStaff || !hasStartedRef.current || isSubmittingRef.current) return;
    if (!document.hidden) {
      triggerWarning('Focus shifted outside the exam window', 'WINDOW_BLUR');
    }
  };

  const handleWindowResize = () => {
    if (isStaff || !hasStartedRef.current || isSubmittingRef.current || strictLockedRef.current) return;
    if (!examRef.current?.strictLockMode) return;
    const availW = window.screen?.availWidth || baselineWindowRef.current.w;
    if (availW >= 900 && window.innerWidth < availW * 0.62) {
      triggerWarning('Split-screen or side-by-side window resizing detected', 'SPLIT_SCREEN');
    }
  };

  const handleContextMenu = (e: MouseEvent) => {
    if (isStaff || !hasStartedRef.current || isSubmittingRef.current) return;
    e.preventDefault();
    toast.error('Right-click is disabled during the exam.');
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (isStaff || !hasStartedRef.current || isSubmittingRef.current) return;
    const keyUpper = e.key?.toUpperCase() || '';
    const isDevToolsShortcut =
      e.key === 'F12' ||
      ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C', 'K'].includes(keyUpper)) ||
      ((e.ctrlKey || e.metaKey) && ['U'].includes(keyUpper));
    const isBlockedClipboardOrNav =
      (e.ctrlKey || e.metaKey) && ['P', 'C', 'X', 'V', 'S', 'T', 'N'].includes(keyUpper);

    if (isDevToolsShortcut) {
      e.preventDefault();
      e.stopPropagation();
      triggerWarning('Developer tools or inspect shortcut blocked', 'DEVTOOLS_BLOCKED');
      return;
    }
    if (isBlockedClipboardOrNav) {
      e.preventDefault();
      e.stopPropagation();
      toast.error('Keyboard shortcuts are disabled during the exam.');
    }
  };

  const handleCopyAttempt = (e: ClipboardEvent) => {
    if (isStaff || !hasStartedRef.current || isSubmittingRef.current) return;
    e.preventDefault();
    pendingProctorEventsRef.current.push({
      at: new Date().toISOString(),
      type: 'COPY_ATTEMPT',
      questionIndex: latestStateRef.current.currentQuestionIndex,
    });
    toast.error('Copying exam content is disabled.');
    flushHeartbeat();
  };

  const handleManualUnlockCheck = async () => {
    setCheckingUnlock(true);
    try {
      const data = await flushHeartbeat();
      if (data?.status === 'LOCKED') {
        toast.error('Still locked. Ask your proctor or teacher to click Unlock in Live Monitor.');
      }
    } finally {
      setCheckingUnlock(false);
    }
  };

  const triggerWarning = (reasonText = 'Tab switch or window minimizing detected', eventType = 'TAB_SWITCH') => {
    if (isSubmittingRef.current || isStaff || strictLockedRef.current) return;
    const now = Date.now();
    // Deduplicate simultaneous blur + visibilitychange triggers within 1.5s
    if (now - lastWarningAtRef.current < 1500) return;
    lastWarningAtRef.current = now;

    pendingProctorEventsRef.current.push({
      at: new Date(now).toISOString(),
      type: eventType,
      questionIndex: latestStateRef.current.currentQuestionIndex,
    });

    if (examRef.current?.strictLockMode) {
      strictLockedRef.current = true;
      setIsSessionLocked(true);
      setLockReasonText(reasonText);
      const nextWarn = (latestStateRef.current.warnings || 0) + 1;
      latestStateRef.current.warnings = nextWarn;
      setWarnings(nextWarn);
      flushHeartbeat(undefined, undefined, { lockSession: true, lockReason: reasonText });
      return;
    }

    setWarnings(w => {
      const newWarnings = w + 1;
      latestStateRef.current.warnings = newWarnings;
      if (newWarnings >= 3) {
        setWarningMessage(`Maximum proctoring violations reached (3/3): ${reasonText}. Your exam is being automatically submitted.`);
        setShowWarningModal(true);
        flushHeartbeat();
        setTimeout(() => autoSubmit(), 2000);
      } else {
        setWarningMessage(`${reasonText} (Warning ${newWarnings}/3). Please remain focused on the exam screen. Further violations will trigger auto-submission.`);
        setShowWarningModal(true);
        flushHeartbeat();
      }
      return newWarnings;
    });
  };

  const enterFullScreen = async () => {
    try {
      const docElm = document.documentElement;
      if (docElm.requestFullscreen) await docElm.requestFullscreen();
    } catch (e) {
      console.log('Fullscreen failed');
    }
  };

  const exitFullScreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch (e) { }
  };

  const autoSubmit = () => {
    handleSubmit(true);
  };

  const handleSubmit = async (force = false) => {
    if (!force && !showSubmitModal) {
      setShowSubmitModal(true);
      return;
    }
    setShowSubmitModal(false);

    setIsSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);
    if (activeQuestionTimerRef.current) clearInterval(activeQuestionTimerRef.current);

    const snapAnswers = latestStateRef.current.answers;
    const formattedAnswers = Object.entries(snapAnswers).map(([questionId, data]) => ({
      questionId,
      selectedOption: data.option ? String(data.option).trim() : null,
      timeTakenSeconds: Math.max(0, Number(data.timeSpent) || 0)
    }));

    const examDurationSecs = (Number(exam?.duration) || 180) * 60;
    const elapsedByClock = Math.max(0, examDurationSecs - Math.max(0, Number(latestStateRef.current.timeLeft) || 0));
    const totalTimeTaken = elapsedByClock > 0
      ? elapsedByClock
      : Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000));

    try {
      const res = await api.post(`/api/competitive-exams/${id}/submit`, {
        answers: formattedAnswers,
        totalTimeTaken
      });

      sessionStorage.removeItem(`exam_running_${id}`);
      exitFullScreen();
      if (res.data?.isPreview) {
        if (res.data?.previewResult) {
          try {
            sessionStorage.setItem(`cbt_preview_result_${id}`, JSON.stringify(res.data.previewResult));
          } catch {}
          toast.success(res.data?.message || `Preview Completed! Score: ${res.data?.previewScore ?? 0}`);
          navigate(`/competitive-exam-result/${id}?preview=1`, {
            replace: true,
            state: { previewResult: res.data.previewResult },
          });
          return;
        }
        toast.success(res.data?.message || `Staff Preview Completed! Score: ${res.data?.previewScore ?? 0}`);
        navigate(`/competitive-exams/exams?examId=${id}`, { replace: true });
        return;
      }
      const submissionId = res.data?.submissionId || res.data?.data?.id || res.data?.id;
      toast.success("Exam submitted successfully!");
      navigate(`/competitive-exam-result/${id}${submissionId ? `?submissionId=${submissionId}` : ''}`, { replace: true });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to submit exam. Please contact admin.");
      setIsSubmitting(false);
    }
  };

  const handleOptionSelect = (qId: string, option: string) => {
    setAnswers(prev => {
      const next = {
        ...prev,
        [qId]: { ...prev[qId], option }
      };
      flushHeartbeat(next);
      return next;
    });
  };

  const getSelectedMultiLetters = (rawVal: string | undefined, opts: string[]): string[] => {
    if (!rawVal) return [];
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    return String(rawVal)
      .split(/\s*(?:\|\||,|;)\s*/)
      .map((tok) => {
        const t = tok.trim();
        if (!t) return '';
        if (letters.includes(t.toUpperCase())) return t.toUpperCase();
        const idx = opts.findIndex((o) => o === t || o.toLowerCase() === t.toLowerCase());
        return idx >= 0 && letters[idx] ? letters[idx] : '';
      })
      .filter(Boolean);
  };

  const handleMultiOptionToggle = (qId: string, optionLabel: string, opts: string[]) => {
    setAnswers(prev => {
      const currentRaw = prev[qId]?.option || '';
      const selected = new Set(getSelectedMultiLetters(currentRaw, opts));
      if (selected.has(optionLabel)) {
        selected.delete(optionLabel);
      } else {
        selected.add(optionLabel);
      }
      const nextVal = Array.from(selected).sort().join(',');
      const next = {
        ...prev,
        [qId]: { ...prev[qId], option: nextVal }
      };
      flushHeartbeat(next);
      return next;
    });
  };

  const getQuestionSectionName = (q: any): string => {
    const sec = String(q?.sectionName || '').trim();
    if (sec) return sec;
    const ch = String(q?.chapterName || '').trim();
    if (ch) return ch.includes(':') ? ch.split(':')[0].trim() : ch;
    return 'General';
  };

  const handleSaveAndNext = () => {
    const qId = exam.questions[currentQuestionIndex].id;
    const hasAnswered = !!answers[qId]?.option;

    setQuestionStatuses(prev => ({
      ...prev,
      [qId]: hasAnswered ? 'answered' : 'not_answered'
    }));

    if (currentQuestionIndex < exam.questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      const nextQ = exam.questions[nextIndex];
      const nextQId = nextQ.id;
      if (activeSectionTab !== 'ALL') {
        setActiveSectionTab(getQuestionSectionName(nextQ));
      }
      setQuestionStatuses(prev => ({
        ...prev,
        [nextQId]: prev[nextQId] === 'not_visited' ? 'not_answered' : prev[nextQId]
      }));
    }
  };

  const handleClearResponse = () => {
    const qId = exam.questions[currentQuestionIndex].id;
    setAnswers(prev => {
      const newAnswers = { ...prev };
      if (newAnswers[qId]) {
        newAnswers[qId] = { ...newAnswers[qId], option: '' };
      }
      return newAnswers;
    });
  };

  const handleMarkForReview = () => {
    const qId = exam.questions[currentQuestionIndex].id;
    const hasAnswered = !!answers[qId]?.option;

    setQuestionStatuses(prev => ({
      ...prev,
      [qId]: hasAnswered ? 'answered_marked_review' : 'marked_review'
    }));

    if (currentQuestionIndex < exam.questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      const nextQ = exam.questions[nextIndex];
      if (activeSectionTab !== 'ALL') {
        setActiveSectionTab(getQuestionSectionName(nextQ));
      }
    }
  };

  const navigateToQuestion = (index: number) => {
    // Current question status update before leaving
    const currentQId = exam.questions[currentQuestionIndex].id;
    if (questionStatuses[currentQId] === 'not_visited' || questionStatuses[currentQId] === 'not_answered') {
      const hasAnswered = !!answers[currentQId]?.option;
      setQuestionStatuses(prev => ({
        ...prev,
        [currentQId]: hasAnswered ? 'answered' : 'not_answered'
      }));
    }

    setCurrentQuestionIndex(index);

    const targetQ = exam.questions[index];
    const targetQId = targetQ.id;
    if (activeSectionTab !== 'ALL') {
      setActiveSectionTab(getQuestionSectionName(targetQ));
    }
    if (questionStatuses[targetQId] === 'not_visited') {
      setQuestionStatuses(prev => ({
        ...prev,
        [targetQId]: 'not_answered'
      }));
    }
  };

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Group questions into ordered Section tabs preserving backend Exam Settings section order
  const sectionTabs = useMemo(() => {
    const qs: any[] = exam?.questions || [];
    const list: Array<{ name: string; count: number; startIdx: number }> = [];
    const idxByName = new Map<string, number>();
    qs.forEach((q: any, idx: number) => {
      const secName = getQuestionSectionName(q);
      if (!idxByName.has(secName)) {
        idxByName.set(secName, list.length);
        list.push({ name: secName, count: 1, startIdx: idx });
      } else {
        list[idxByName.get(secName)!].count += 1;
      }
    });
    return list;
  }, [exam?.questions]);

  const visibleQuestionIndices = useMemo(() => {
    const qs: any[] = exam?.questions || [];
    if (activeSectionTab === 'ALL') return qs.map((_, idx) => idx);
    return qs.reduce((acc: number[], q: any, idx: number) => {
      if (getQuestionSectionName(q) === activeSectionTab) acc.push(idx);
      return acc;
    }, []);
  }, [exam?.questions, activeSectionTab]);

  const renderPaletteButton = (idx: number) => {
    const q = exam.questions[idx];
    const status = questionStatuses[q.id];
    let bgClass = 'bg-slate-200 text-slate-700 rounded-lg border border-slate-300/70';
    if (status === 'answered') bgClass = 'bg-emerald-500 text-white rounded-t-lg rounded-br-lg shadow-2xs';
    else if (status === 'not_answered') bgClass = 'bg-rose-500 text-white rounded-t-lg rounded-br-lg shadow-2xs';
    else if (status === 'marked_review') bgClass = 'bg-purple-600 text-white rounded-full shadow-2xs';
    else if (status === 'answered_marked_review') bgClass = 'bg-purple-600 text-white rounded-full border-2 border-emerald-400 shadow-2xs';

    return (
      <button
        key={q.id}
        type="button"
        onClick={() => {
          navigateToQuestion(idx);
          setMobilePaletteOpen(false);
        }}
        className={`h-9 w-full flex items-center justify-center text-xs font-extrabold relative ${bgClass} hover:opacity-85 cursor-pointer transition ${
          currentQuestionIndex === idx ? 'ring-2 ring-indigo-600 ring-offset-2 scale-105' : ''
        }`}
      >
        {idx + 1}
        {status === 'answered_marked_review' && (
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border border-white" />
        )}
      </button>
    );
  };

  if (loading || !exam) {
    return <div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center font-bold text-slate-700">Loading Exam Environment...</div>;
  }

  if (!exam.questions || exam.questions.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md border border-slate-200">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-black text-slate-800">No Questions Found</h2>
          <p className="text-sm text-slate-500 mt-2">This exam does not have any questions populated yet. Please add questions from the Question Bank first.</p>
          <button onClick={() => navigate('/competitive-exams')} className="mt-6 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow cursor-pointer">
            Back to Competitive Exams
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = exam.questions[currentQuestionIndex];
  const qId = currentQuestion.id;

  // Stats for palette
  const stats = {
    answered: 0,
    not_answered: 0,
    not_visited: 0,
    marked_review: 0,
    answered_marked_review: 0
  };
  Object.values(questionStatuses).forEach(s => stats[s]++);

  if (!hasStartedExam) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex flex-col font-sans select-none">
        <div className="w-full flex-1 bg-white flex flex-col min-h-screen">
          {/* Institutional School Branding Header */}
          <div className="w-full bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] text-white px-5 py-5 sm:px-8 sm:py-6 border-b border-blue-950/60 shrink-0 shadow-sm">
            <div className="w-full flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white p-1.5 shadow-lg flex items-center justify-center shrink-0 border border-white/20">
                  <img
                    src={schoolInfo.logoUrl || '/logo.png?v=1'}
                    alt="School Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => { (e.currentTarget as any).src = '/logo.png?v=1'; }}
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black tracking-widest uppercase bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full shadow-xs">
                      CBT ONLINE ASSESSMENT PORTAL
                    </span>
                    {isStaff && (
                      <span className="text-[10px] font-bold bg-indigo-500/30 text-indigo-100 px-2.5 py-0.5 rounded-full border border-indigo-400/30">
                        Staff Preview Mode
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-wide text-white mt-1 uppercase">
                    {schoolInfo.schoolName}
                  </h1>
                  <p className="text-xs sm:text-sm text-indigo-100 font-medium mt-0.5">
                    Computer Based Examination System &bull; Secure Digital Assessment
                  </p>
                </div>
              </div>

              <div className="w-full md:w-auto bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/15 text-left md:text-right shrink-0">
                <p className="text-[10px] font-black uppercase text-indigo-200 tracking-wider">Exam Title</p>
                <p className="text-lg sm:text-xl font-black text-amber-300 truncate max-w-full md:max-w-md">{exam.title}</p>
                <p className="text-xs text-white/90 font-bold mt-0.5">Subject: {exam.subject?.name || 'General'}</p>
              </div>
            </div>
          </div>

          {/* Full-Width Instructions Workspace */}
          <div className="w-full px-5 py-6 sm:px-8 sm:py-8 flex-1 overflow-y-auto bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">Exam Instructions</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Please review the test parameters and navigation palette rules carefully before starting.</p>
              </div>
            </div>

            {/* 4-Column Metric Strip across Full Width */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Duration</p>
                <p className="text-xl sm:text-2xl font-black text-slate-800 mt-1">{exam.duration} Minutes</p>
              </div>
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Marks</p>
                <p className="text-xl sm:text-2xl font-black text-slate-800 mt-1">{exam.totalMarks}</p>
              </div>
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Questions</p>
                <p className="text-xl sm:text-2xl font-black text-slate-800 mt-1">{exam.questions?.length || 0}</p>
              </div>
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Marking Scheme</p>
                <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                  +{exam.marksPerQuestion || exam.questions?.[0]?.marks || 4} / <span className={Number(exam.negativeMarks ?? 0) > 0 ? 'text-rose-600' : 'text-slate-600'}>-{Number(exam.negativeMarks ?? 0)}</span>
                </p>
              </div>
            </div>

            {/* Two-Column Full-Width Rules Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-slate-50/70 border border-slate-200 rounded-2xl p-5 sm:p-6">
                <h3 className="font-extrabold text-slate-800 text-base sm:text-lg mb-4">Navigation Rules & Symbols</h3>
                <ul className="space-y-4 text-sm text-slate-700">
                  <li className="flex gap-4 items-center">
                    <div className="w-9 h-9 shrink-0 bg-slate-200 rounded-lg text-slate-700 flex items-center justify-center font-bold border border-slate-300">1</div>
                    <span>You have not visited the question yet.</span>
                  </li>
                  <li className="flex gap-4 items-center">
                    <div className="w-9 h-9 shrink-0 bg-red-500 text-white rounded-t-lg rounded-br-lg flex items-center justify-center font-bold shadow-xs">2</div>
                    <span>You have visited the question but have not answered it.</span>
                  </li>
                  <li className="flex gap-4 items-center">
                    <div className="w-9 h-9 shrink-0 bg-emerald-500 text-white rounded-t-lg rounded-br-lg flex items-center justify-center font-bold shadow-xs">3</div>
                    <span>You have answered the question.</span>
                  </li>
                  <li className="flex gap-4 items-center">
                    <div className="w-9 h-9 shrink-0 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold shadow-xs">4</div>
                    <span>You have NOT answered the question, but have marked the question for review.</span>
                  </li>
                  <li className="flex gap-4 items-center">
                    <div className="w-9 h-9 shrink-0 bg-purple-600 text-white rounded-full border-2 border-emerald-400 flex items-center justify-center font-bold relative shadow-xs"><span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full"></span>5</div>
                    <span>The question(s) "Answered and Marked for Review" will be considered for evaluation.</span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-5 space-y-4">
                {exam.strictLockMode && !isStaff && (
                  <div className="p-5 sm:p-6 bg-rose-50 border border-rose-200 rounded-2xl">
                    <div className="flex items-center gap-2 text-rose-900 font-extrabold text-base">
                      <Lock size={17} className="text-rose-600 shrink-0" />
                      <span>Strict Lock Mode Enabled</span>
                    </div>
                    <p className="text-rose-800 text-sm mt-2 leading-relaxed">
                      Fullscreen lock is strictly enforced. Switching browser tabs, opening multiple exam tabs, exiting fullscreen, or splitting the window will <strong>immediately lock your exam</strong> until a proctor unlocks your session.
                    </p>
                  </div>
                )}

                <div className="p-5 sm:p-6 bg-amber-50 border border-amber-200 rounded-2xl">
                  <p className="font-extrabold text-amber-900 text-base">Submission Rules</p>
                  <p className="text-amber-800 text-sm mt-2 leading-relaxed">
                    The exam will be auto-submitted when the timer reaches 00:00:00. Do not switch tabs or resize the window during the exam.
                  </p>
                </div>

                <div className="p-5 sm:p-6 bg-indigo-50 border border-indigo-200 rounded-2xl">
                  <p className="font-extrabold text-indigo-900 text-base">General Guidelines</p>
                  <ul className="text-indigo-800 text-sm mt-2 space-y-1.5 list-disc list-inside">
                    <li>Use the Question Palette to jump directly to any question.</li>
                    <li>Click <strong>Save & Next</strong> to store your answer and move forward.</li>
                    <li>Ensure stable internet connectivity throughout the assessment.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Sticky Bottom Declaration Bar */}
          <div className="w-full px-5 py-4 sm:px-8 sm:py-5 bg-slate-50 border-t border-slate-200 shrink-0 sticky bottom-0 z-10">
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <label className="flex items-start sm:items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={instructionsAccepted}
                  onChange={(e) => setInstructionsAccepted(e.target.checked)}
                  className="w-5 h-5 mt-0.5 sm:mt-0 text-indigo-600 rounded border-slate-300 shrink-0"
                />
                <span className="font-bold text-sm sm:text-base text-slate-700">
                  I have read and understood the instructions. I agree to abide by the rules.
                </span>
              </label>
              <button
                onClick={startExamRun}
                disabled={!instructionsAccepted}
                className={`w-full sm:w-auto px-10 py-3.5 rounded-xl font-extrabold text-base sm:text-lg transition-all shadow-md shrink-0 ${instructionsAccepted ? 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-0.5' : 'bg-slate-300 text-slate-500 cursor-not-allowed'}`}
              >
                START EXAM
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cbt-exam-surface min-h-screen bg-white flex flex-col font-sans select-none" style={{ height: '100vh', overflow: 'hidden' }}>
      <style>{`
        .cbt-exam-surface {
          font-family: 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .cbt-exam-surface .katex {
          font-size: 1.05em;
          line-height: 1.5;
        }
        .cbt-exam-surface .katex .mord.text {
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif !important;
        }
      `}</style>
      {/* Institutional School Branding Header */}
      <header className="bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] text-white px-4 py-2.5 sm:px-6 sm:py-3 flex justify-between items-center shadow-lg shrink-0 border-b border-blue-950/60 w-full">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white p-1 shadow-md flex items-center justify-center shrink-0 border border-white/20">
            <img
              src={schoolInfo.logoUrl || '/logo.png?v=1'}
              alt="School Logo"
              className="w-full h-full object-contain"
              onError={(e) => { (e.currentTarget as any).src = '/logo.png?v=1'; }}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black tracking-wide text-white uppercase leading-tight">
                {schoolInfo.schoolName}
              </h2>
              {isStaff && (
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-bold">
                  <Eye size={11} /> Staff Preview
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <p className="text-xs sm:text-sm font-bold text-amber-300 truncate max-w-xs sm:max-w-md">
                {exam.title}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {isStaff && (
            <button
              onClick={() => {
                exitFullScreen();
                navigate('/competitive-exams');
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition cursor-pointer flex items-center gap-1"
            >
              <LogOut size={13} /> Exit Preview
            </button>
          )}
          {exam.strictLockMode && !isStaff && (
            <div className="hidden sm:inline-flex items-center gap-1.5 text-emerald-100 font-bold bg-emerald-500/25 border border-emerald-300/35 px-3 py-1 rounded-xl text-xs">
              <Lock size={13} /> Strict Lock On
            </div>
          )}
          {warnings > 0 && !isStaff && (
            <div className="flex items-center gap-2 text-rose-100 font-bold bg-rose-600/80 border border-rose-300/40 px-3 py-1 rounded-xl text-xs">
              <ShieldAlert size={16} /> Violations: {warnings}
            </div>
          )}
          <div className="flex items-center gap-2 bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/25 shadow-xs">
            <Clock size={18} className={timeLeft < 300 ? 'text-amber-300 animate-pulse' : 'text-white'} />
            <span className={`text-lg sm:text-xl font-mono font-black ${timeLeft < 300 ? 'text-amber-300' : 'text-white'}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobilePaletteOpen(v => !v)}
            className="lg:hidden px-3 py-2 rounded-xl bg-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 border border-white/25 cursor-pointer"
          >
            <LayoutGrid size={15} /> Palette
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden w-full relative">
        {/* Left Area: Clean Distraction-Free Question Workspace */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white">
          {/* Clean Question Sub-Header (No topic hint, no negative marks clutter) */}
          <div className="bg-white px-5 sm:px-7 py-3 border-b border-slate-200/90 flex justify-between items-center shrink-0 flex-wrap gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-sm font-extrabold tracking-tight">
                Question No. {currentQuestionIndex + 1}
              </span>
              {(() => {
                const qt = String(currentQuestion.questionType || 'MCQ').toUpperCase();
                if (qt === 'MCQ_MULTI') {
                  return (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 font-extrabold border border-violet-200">
                      Multi-Correct
                    </span>
                  );
                }
                if (qt === 'NUMERIC' || qt === 'INTEGER') {
                  return (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-extrabold border border-sky-200">
                      Numerical Value
                    </span>
                  );
                }
                if (qt === 'ASSERTION_REASON') {
                  return (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-extrabold border border-amber-200">
                      Assertion &amp; Reason
                    </span>
                  );
                }
                if (qt === 'TRUE_FALSE') {
                  return (
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 font-extrabold border border-teal-200">
                      True / False
                    </span>
                  );
                }
                return null;
              })()}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-500">
                Question <strong className="text-slate-800">{currentQuestionIndex + 1}</strong> of{' '}
                <strong className="text-slate-800">{exam.questions.length}</strong>
              </span>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontScale(sz)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold transition cursor-pointer ${
                      fontScale === sz
                        ? 'bg-white text-indigo-700 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title={`Font size: ${sz.toUpperCase()}`}
                  >
                    {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 sm:p-7 md:p-8 bg-[#FAFBFD]">
            <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 md:p-7 shadow-[0_2px_14px_rgba(15,23,42,0.035)] mb-5">
              <div
                className={`font-semibold text-slate-800 leading-[1.78] tracking-[-0.005em] ${
                  fontScale === 'sm'
                    ? 'text-[15.5px] sm:text-[17px]'
                    : fontScale === 'lg'
                      ? 'text-[19px] sm:text-[22px]'
                      : 'text-[17px] sm:text-[19px] md:text-[20px]'
                }`}
              >
                <LatexRenderer content={currentQuestion.questionText} />
              </div>

              {currentQuestion.imageUrl && (
                <div className="mt-5 p-3 bg-slate-50 border border-slate-200 rounded-2xl inline-block">
                  <img
                    src={resolveExamImageUrl(currentQuestion.imageUrl)}
                    alt="Question Graphic"
                    className="max-w-full max-h-80 object-contain rounded-xl"
                  />
                </div>
              )}
            </div>

            {(() => {
              const qt = String(currentQuestion.questionType || 'MCQ').toUpperCase();
              const isNumeric = qt === 'NUMERIC' || qt === 'INTEGER';
              const isMulti = qt === 'MCQ_MULTI';
              const opts: string[] = Array.isArray(currentQuestion.options) ? currentQuestion.options : [];

              if (isNumeric) {
                const currentVal = String(answers[qId]?.option || '');
                const pressKey = (k: string) => {
                  if (k === 'CLEAR') {
                    handleOptionSelect(qId, '');
                  } else if (k === 'BACK') {
                    handleOptionSelect(qId, currentVal.slice(0, -1));
                  } else if (k === '-') {
                    handleOptionSelect(qId, currentVal.startsWith('-') ? currentVal.slice(1) : `-${currentVal}`);
                  } else if (k === '.') {
                    if (!currentVal.includes('.')) handleOptionSelect(qId, currentVal ? `${currentVal}.` : '0.');
                  } else {
                    handleOptionSelect(qId, `${currentVal}${k}`);
                  }
                };

                return (
                  <div className="max-w-md bg-slate-50 border-2 border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Enter Numerical / Integer Answer
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={currentVal}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (/^-?\d*\.?\d*$/.test(v)) handleOptionSelect(qId, v);
                        }}
                        placeholder="Type value or use keypad..."
                        className="w-full px-4 py-3.5 text-xl font-black tracking-wide text-slate-900 bg-white border-2 border-indigo-200 focus:border-indigo-600 rounded-xl outline-none shadow-inner"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '0', '.'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => pressKey(k)}
                          className="py-2.5 rounded-xl bg-white hover:bg-indigo-50 text-slate-800 font-black text-base border border-slate-200 shadow-2xs transition cursor-pointer"
                        >
                          {k}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => pressKey('BACK')}
                        className="col-span-1 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-extrabold text-xs border border-amber-200 transition cursor-pointer"
                      >
                        Backspace
                      </button>
                      <button
                        type="button"
                        onClick={() => pressKey('CLEAR')}
                        className="col-span-2 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-xs border border-rose-200 transition cursor-pointer"
                      >
                        Clear Answer
                      </button>
                    </div>
                  </div>
                );
              }

              if (isMulti) {
                const selectedLetters = getSelectedMultiLetters(answers[qId]?.option, opts);
                return (
                  <div className="space-y-4 w-full">
                    <div className="text-xs font-bold text-violet-700 bg-violet-50 border border-violet-200 rounded-xl px-3.5 py-2 inline-flex items-center gap-2">
                      One or more options may be correct. Partial marks awarded when only correct options are chosen.
                    </div>
                    {opts.map((opt: string, idx: number) => {
                      const optionLabel = String.fromCharCode(65 + idx);
                      const isSelected = selectedLetters.includes(optionLabel);
                      return (
                        <label
                          key={idx}
                          className={`flex items-start p-4 md:p-5 border-2 rounded-2xl cursor-pointer transition-all ${isSelected
                            ? 'bg-violet-50/80 border-violet-600 shadow-md ring-2 ring-violet-500/20'
                            : 'hover:bg-slate-50 border-slate-200 hover:border-slate-300 bg-white shadow-xs'
                            }`}
                        >
                          <div className="flex items-center gap-3 shrink-0 mr-3">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all ${isSelected
                              ? 'bg-violet-600 text-white shadow-sm'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                              }`}>
                              {optionLabel}
                            </div>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleMultiOptionToggle(qId, optionLabel, opts)}
                              className="w-5 h-5 text-violet-600 border-slate-300 rounded focus:ring-violet-500"
                            />
                          </div>
                          <div className="flex-1 pt-0.5">
                            <span
                              className={`leading-[1.6] tracking-[-0.005em] ${
                                fontScale === 'sm'
                                  ? 'text-[14.5px] sm:text-[15.5px]'
                                  : fontScale === 'lg'
                                    ? 'text-[17px] sm:text-[19px]'
                                    : 'text-[15.5px] sm:text-[17px]'
                              } ${isSelected ? 'font-semibold text-slate-900' : 'font-medium text-slate-800'}`}
                            >
                              <LatexRenderer content={opt} />
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                );
              }

              return (
                <div className="space-y-4 w-full">
                  {opts.map((opt: string, idx: number) => {
                    const isSelected = answers[qId]?.option === opt;
                    const optionLabel = String.fromCharCode(65 + idx);
                    return (
                      <label
                        key={idx}
                        className={`flex items-start p-4 md:p-5 border-2 rounded-2xl cursor-pointer transition-all ${isSelected
                          ? 'bg-indigo-50/80 border-indigo-600 shadow-md ring-2 ring-indigo-500/20'
                          : 'hover:bg-slate-50 border-slate-200 hover:border-slate-300 bg-white shadow-xs'
                          }`}
                      >
                        <div className="flex items-center gap-3 shrink-0 mr-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all ${isSelected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }`}>
                            {optionLabel}
                          </div>
                          <input
                            type="radio"
                            name={`question-${qId}`}
                            checked={isSelected}
                            onChange={() => handleOptionSelect(qId, opt)}
                            className="w-5 h-5 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="flex-1 pt-0.5">
                          <span
                            className={`leading-[1.6] tracking-[-0.005em] ${
                              fontScale === 'sm'
                                ? 'text-[14.5px] sm:text-[15.5px]'
                                : fontScale === 'lg'
                                  ? 'text-[17px] sm:text-[19px]'
                                  : 'text-[15.5px] sm:text-[17px]'
                            } ${isSelected ? 'font-semibold text-slate-900' : 'font-medium text-slate-800'}`}
                          >
                            <LatexRenderer content={opt} />
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Clean Modern Action Footer */}
          <div className="bg-white px-4 sm:px-7 py-3.5 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              {currentQuestionIndex > 0 && (
                <button
                  type="button"
                  onClick={() => navigateToQuestion(currentQuestionIndex - 1)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <ChevronLeft size={15} /> Previous
                </button>
              )}
              <button
                type="button"
                onClick={handleMarkForReview}
                className="px-4 py-2.5 border border-purple-200 text-purple-700 bg-purple-50/70 hover:bg-purple-100 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Flag size={14} /> Mark for Review &amp; Next
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw size={14} /> Clear Response
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveAndNext}
              className="px-7 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl font-extrabold text-sm sm:text-base shadow-sm inline-flex items-center gap-2 transition cursor-pointer"
            >
              <span>Save &amp; Next</span>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        {/* Right Area: Professional Sidebar with Sections Switcher + Question Palette */}
        <div className={`${mobilePaletteOpen ? 'fixed inset-y-0 right-0 z-40 flex shadow-2xl' : 'hidden lg:flex'} w-80 xl:w-[348px] flex-col bg-white overflow-hidden border-l border-slate-200`}>
          {/* Compact Candidate Strip */}
          <div className="px-4 py-3 border-b border-slate-100 bg-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 bg-[#EFEAFE] rounded-xl text-[#5B3DF5] flex items-center justify-center font-black text-sm shrink-0 border border-indigo-100">
                {(user?.name || 'S').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 text-sm truncate leading-tight">{user?.name || 'Candidate'}</p>
                <p className="text-[11px] text-slate-500 font-semibold truncate">
                  {isStaff ? 'Staff Preview Mode' : 'Candidate Assessment'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobilePaletteOpen(false)}
              className="lg:hidden p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Compact Status Counter Legend */}
          <div className="px-4 py-2.5 border-b border-slate-200/80 text-[11px] font-bold text-slate-700 grid grid-cols-2 gap-x-2 gap-y-2 bg-slate-50/60 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-t-md rounded-br-md bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">{stats.answered}</div>
              <span className="truncate">Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-t-md rounded-br-md bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">{stats.not_answered}</div>
              <span className="truncate">Not Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-black flex items-center justify-center shrink-0">{stats.not_visited}</div>
              <span className="truncate">Not Visited</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">{stats.marked_review}</div>
              <span className="truncate">Marked Review</span>
            </div>
            <div className="flex items-center gap-2 col-span-2">
              <div className="w-5 h-5 rounded-full bg-purple-600 border-2 border-emerald-400 text-white text-[10px] font-black flex items-center justify-center relative shrink-0">
                {stats.answered_marked_review}
              </div>
              <span className="truncate">Answered &amp; Marked for Review</span>
            </div>
          </div>

          {/* Sidebar Sections Switcher (Moved from top to right sidebar) */}
          {sectionTabs.length > 1 && (
            <div className="px-4 py-3 border-b border-slate-200/80 bg-white shrink-0 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Sections</span>
                <span className="text-[10px] font-bold text-slate-500">{sectionTabs.length} Subjects</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveSectionTab('ALL')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer flex items-center gap-1.5 border ${
                    activeSectionTab === 'ALL'
                      ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-transparent shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>All</span>
                  <span className={`text-[10px] px-1.5 rounded-full ${activeSectionTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {exam.questions.length}
                  </span>
                </button>
                {sectionTabs.map((sec) => {
                  const isActive = activeSectionTab === sec.name;
                  return (
                    <button
                      key={sec.name}
                      type="button"
                      onClick={() => {
                        setActiveSectionTab(sec.name);
                        if (sec.startIdx >= 0) navigateToQuestion(sec.startIdx);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer flex items-center gap-1.5 border ${
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-transparent shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>{sec.name}</span>
                      <span className={`text-[10px] px-1.5 rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                        {sec.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Palette Grid (Grouped cleanly by section when viewing All) */}
          <div className="flex-1 overflow-y-auto p-4 bg-[#F8FAFC] space-y-4">
            {activeSectionTab === 'ALL' && sectionTabs.length > 1 ? (
              sectionTabs.map((sec) => {
                const secEnd = sec.startIdx + sec.count;
                const secIndices = exam.questions
                  .map((_: any, i: number) => i)
                  .filter((i: number) => getQuestionSectionName(exam.questions[i]) === sec.name);
                return (
                  <div key={sec.name} className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                        {sec.name}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        Q{sec.startIdx + 1}–Q{secEnd}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {secIndices.map((idx: number) => renderPaletteButton(idx))}
                    </div>
                  </div>
                );
              })
            ) : (
              <div>
                <h3 className="font-black text-slate-600 mb-2.5 text-[11px] uppercase tracking-wider">
                  {activeSectionTab === 'ALL' ? 'Question Palette' : `${activeSectionTab} Palette`}
                </h3>
                <div className="grid grid-cols-5 gap-2">
                  {visibleQuestionIndices.map((idx: number) => renderPaletteButton(idx))}
                </div>
              </div>
            )}
          </div>

          {/* Final Submit */}
          <div className="p-4 bg-white border-t border-slate-200 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-extrabold text-sm sm:text-base shadow-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Exam'}
            </button>
          </div>
        </div>
      </div>

      {showSubmitModal && (
        <div className="fixed inset-0 bg-slate-200/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-black text-indigo-900 mb-6 text-center uppercase tracking-wider">Submit Exam?</h2>

            <div className="bg-slate-50 rounded-2xl p-6 space-y-4 mb-8 border border-slate-100">
              <div className="flex justify-between items-center text-lg">
                <span className="font-bold text-slate-500 flex items-center gap-2"><div className="w-4 h-4 bg-green-500 rounded-sm"></div> Answered</span>
                <span className="font-extrabold text-slate-800">{stats.answered + stats.answered_marked_review}</span>
              </div>
              <div className="flex justify-between items-center text-lg">
                <span className="font-bold text-slate-500 flex items-center gap-2"><div className="w-4 h-4 bg-red-500 rounded-sm"></div> Not Answered</span>
                <span className="font-extrabold text-slate-800">{stats.not_answered}</span>
              </div>
              <div className="flex justify-between items-center text-lg">
                <span className="font-bold text-slate-500 flex items-center gap-2"><div className="w-4 h-4 bg-purple-600 rounded-full"></div> Marked Review</span>
                <span className="font-extrabold text-slate-800">{stats.marked_review}</span>
              </div>
            </div>

            <p className="text-center font-bold text-slate-600 mb-8">Are you sure you want to submit?</p>

            <div className="flex gap-4">
              <button onClick={() => setShowSubmitModal(false)} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-lg transition-colors">
                CANCEL
              </button>
              <button onClick={() => handleSubmit(true)} disabled={isSubmitting} className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-lg transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
                SUBMIT EXAM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modern In-App Warning Modal (Replaces native browser alert) */}
      {showWarningModal && (
        <div className="fixed inset-0 bg-slate-200/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center space-y-4 border border-rose-200 animate-in fade-in zoom-in-95">
            <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
              <ShieldAlert size={36} />
            </div>
            <h3 className="text-xl font-black text-slate-900">Proctoring Alert</h3>
            <p className="text-sm text-slate-600 leading-relaxed font-medium">
              {warningMessage}
            </p>
            {warnings < 3 ? (
              <button
                onClick={() => setShowWarningModal(false)}
                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-md transition cursor-pointer"
              >
                I Understand & Return to Exam
              </button>
            ) : (
              <div className="p-3 bg-rose-50 text-rose-700 font-bold text-xs rounded-xl">
                Auto-submitting exam now...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Strict Lock Mode Fullscreen Freeze Overlay */}
      {isSessionLocked && !isStaff && (
        <div className="fixed inset-0 bg-slate-50/95 backdrop-blur-md z-[60] flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border-2 border-rose-200 text-center space-y-5">
            <div className="w-20 h-20 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
              <Lock size={40} />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold uppercase tracking-wider">
                <ShieldAlert size={13} /> Strict Proctoring Lockdown
              </span>
              <h2 className="text-2xl font-black text-slate-900">Exam Session Locked</h2>
              <p className="text-sm text-slate-600 font-medium leading-relaxed">
                {lockReasonText || 'Your exam screen has been frozen because you left the exam window or triggered a security rule.'}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">How to Resume</p>
              <p className="text-sm text-slate-700 leading-relaxed">
                Your saved answers are safe. Please inform your invigilator or teacher to click <strong>Unlock</strong> for your name in the <strong>Live Exam Monitor</strong>. This screen will unlock automatically once approved.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={handleManualUnlockCheck}
                disabled={checkingUnlock}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-extrabold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw size={16} className={checkingUnlock ? 'animate-spin' : ''} />
                {checkingUnlock ? 'Checking...' : 'Check Unlock Status'}
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                disabled={isSubmitting}
                className="py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm border border-slate-200 transition cursor-pointer"
              >
                Submit Exam Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TakeCompetitiveExamPage;

import React, { useState, useEffect, useMemo } from 'react';
import { Key, Save, CheckCircle2, AlertTriangle, FileText, ChevronDown, ListOrdered, Sparkles, Printer } from 'lucide-react';
import { api } from '../../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { SCHOOL_SHORT_NAME, getSchoolBranding } from '../../config/branding';

const isSubjectMatch = (questionSubj: string, filterSubj: string) => {
  if (!filterSubj) return true;
  const qSub = (questionSubj || '').toLowerCase().trim();
  const fSub = filterSubj.toLowerCase().trim();
  if (fSub === 'science') {
    return ['science', 'biology', 'physics', 'chemistry', 'natural science', 'physical science', 'general science'].includes(qSub);
  }
  if (fSub === 'maths') {
    return qSub.includes('math') || qSub.includes('arithmetic');
  }
  return qSub === fSub;
};

const parseQuestionsWithSubjects = (content: string): { qNo: number, subject: string }[] => {
  const rawText = getRawContentText(content);
  const lines = rawText.split('\n');
  let currentSubject = 'General';
  const questions: { qNo: number, subject: string }[] = [];
  
  for (const line of lines) {
    const headingMatch = line.match(/^##\s*(.+)/);
    if (headingMatch) {
      currentSubject = headingMatch[1].trim();
      continue;
    }
    
    // Match optional whitespace, followed by numbers, followed by dot or parenthesis
    const match = line.match(/^\s*(\d+)[\.\)]/);
    if (match) {
      const num = parseInt(match[1], 10);
      questions.push({ qNo: num, subject: currentSubject });
    }
  }
  
  const unique = new Map();
  questions.forEach(q => {
    if (!unique.has(q.qNo)) unique.set(q.qNo, q);
  });
  
  return Array.from(unique.values()).sort((a, b) => a.qNo - b.qNo);
};

const getRawContentText = (content: string): string => {
  if (content && content.includes("<!--MCQ_DATA_V2-->")) {
    try {
      const jsonStr = content.replace("<!--MCQ_DATA_V2-->", "").trim();
      const parsed = JSON.parse(jsonStr);
      const subjectContents = parsed.subjectContents || {};
      return Object.entries(subjectContents)
        .map(([subj, text]) => `## ${subj}\n${text}`)
        .join('\n\n');
    } catch (e) {
      console.error("Failed to parse V2 data in AnswerKeyManager", e);
    }
  }
  return content || '';
};

const getSubjectContentText = (content: string, subject: string): string => {
  if (!subject) return getRawContentText(content);
  
  if (content && content.includes("<!--MCQ_DATA_V2-->")) {
    try {
      const jsonStr = content.replace("<!--MCQ_DATA_V2-->", "").trim();
      const parsed = JSON.parse(jsonStr);
      const subjectContents = parsed.subjectContents || {};
      const key = Object.keys(subjectContents).find(k => k.toLowerCase() === subject.toLowerCase());
      if (key) {
        return subjectContents[key] || '';
      }
      return '';
    } catch (e) {
      console.error("Error parsing V2 data in getSubjectContentText", e);
    }
  }
  
  const escapedSubj = subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`##\\s*${escapedSubj}\\s*\\n([\\s\\S]*?)(?:\\n##|$)`, 'i');
  const match = content.match(regex);
  if (match) {
    return match[1].trim();
  }
  
  return content || '';
};

interface GeneratedPaper {
  id: string;
  examName: string;
  examClass?: string;
  examSubject: string;
  examDate: string;
  time: string;
  content: string;
}

interface Answer {
  qNo: number;
  answer: string;
  subject?: string;
}

export const AnswerKeyManager = ({ prefilledPaperId }: { prefilledPaperId?: string | null }) => {
  const { user } = useAuth();
  const isAdminOrSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const [papers, setPapers] = useState<GeneratedPaper[]>([]);
  
  // Helper for flexible subject matching
  const isMatch = (qSubj: string, selSubj: string) => {
    if (!selSubj) return true;
    const qSub = (qSubj || '').toLowerCase().trim();
    const sSub = selSubj.toLowerCase().trim();
    return qSub === sSub || qSub.includes(sSub) || sSub.includes(qSub);
  };
  
  // Filters
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedPaperId, setSelectedPaperId] = useState<string>('');
  
  const [allAnswers, setAllAnswers] = useState<Answer[]>([]);
  const [manualCount, setManualCount] = useState<number>(50);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  const geminiApiKey = typeof window !== 'undefined' ? localStorage.getItem('jy_gemini_api_key') : '';

  useEffect(() => {
    fetchPapers();
  }, []);

  useEffect(() => {
    if (prefilledPaperId && papers.length > 0 && !selectedPaperId) {
      setSelectedPaperId(prefilledPaperId);
      const paper = papers.find(p => p.id === prefilledPaperId);
      if (paper) {
        let c = 'General';
        if (paper.examClass) {
          c = paper.examClass;
        } else {
          const cMatch = paper.examName.match(/(\d+(th|st|nd|rd)\s+Class)/i);
          c = cMatch ? cMatch[1] : 'General';
        }
        setSelectedClass(c);
      }
    }
  }, [prefilledPaperId, papers]);

  useEffect(() => {
    setAllAnswers([]);
  }, [selectedPaperId]);

  useEffect(() => {
    if (selectedPaperId) {
      if (allAnswers.length > 0) {
        const currentSubjectAnswers = allAnswers.filter(a => 
          isMatch(a.subject || '', selectedSubject)
        );
        setAnswers(currentSubjectAnswers.sort((a, b) => a.qNo - b.qNo));
      } else {
        loadPaperAndAnswerKey(selectedPaperId);
      }
    } else {
      setAnswers([]);
      setAllAnswers([]);
    }
  }, [selectedPaperId, selectedSubject, allAnswers.length]);

  const fetchPapers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/generated-papers');
      setPapers(res.data);
    } catch (error) {
      toast.error('Failed to load papers');
    } finally {
      setLoading(false);
    }
  };

  // Extract classes
  const classes = useMemo(() => {
    const classSet = new Set<string>();
    papers.forEach(p => {
      if (p.examClass) {
        classSet.add(p.examClass);
      } else {
        // Fallback for old papers
        const match = p.examName.match(/(\d+(th|st|nd|rd)\s+Class)/i);
        if (match) classSet.add(match[1]);
        else classSet.add('General');
      }
    });
    return Array.from(classSet).sort();
  }, [papers]);

  // Extract subjects from headings and examSubject column in papers
  const subjects = useMemo(() => {
    const subjectSet = new Set<string>();
    papers.forEach(p => {
      let c = 'General';
      if (p.examClass) {
        c = p.examClass;
      } else {
        const cMatch = p.examName.match(/(\d+(th|st|nd|rd)\s+Class)/i);
        c = cMatch ? cMatch[1] : 'General';
      }
      
      if (!selectedClass || c === selectedClass) {
        // 1. Parse headings from content
        const headingRegex = /^##\s*(.+)$/gm;
        let match;
        while ((match = headingRegex.exec(p.content)) !== null) {
          subjectSet.add(match[1].trim());
        }
        
        // 2. Split and add individual subjects from examSubject column
        if (p.examSubject) {
          p.examSubject.split(',').forEach(s => {
            const trimmed = s.trim();
            if (trimmed && trimmed !== '') {
              subjectSet.add(trimmed);
            }
          });
        }
      }
    });
    return Array.from(subjectSet).sort();
  }, [papers, selectedClass]);

  const filteredPapers = useMemo(() => {
    return papers.filter(p => {
      let c = 'General';
      if (p.examClass) {
        c = p.examClass;
      } else {
        const cMatch = p.examName.match(/(\d+(th|st|nd|rd)\s+Class)/i);
        c = cMatch ? cMatch[1] : 'General';
      }
      
      const classMatch = selectedClass ? c === selectedClass : true;
      let subjMatch = true;
      if (selectedSubject) {
        const dbSubject = (p.examSubject || '').toLowerCase();
        const selSub = selectedSubject.toLowerCase();
        
        let examSubjectMatches = dbSubject.includes(selSub);
        
        const rawText = getRawContentText(p.content);
        const qList = parseQuestionsWithSubjects(rawText);
        const contentHeadingMatches = qList.some(q => q.subject.toLowerCase() === selSub);
        
        subjMatch = examSubjectMatches || contentHeadingMatches;
      }
      
      return classMatch && subjMatch;
    });
  }, [papers, selectedClass, selectedSubject]);



  const loadPaperAndAnswerKey = async (paperId: string) => {
    try {
      setLoading(true);
      
      const paper = papers.find(p => p.id === paperId);
      if (!paper) return;

      const rawText = getRawContentText(paper.content);
      const allParsedQuestions = parseQuestionsWithSubjects(rawText);
      
      const initialAllAnswers: Answer[] = allParsedQuestions.map(q => ({
        qNo: q.qNo,
        answer: '',
        subject: q.subject || 'General'
      }));

      let hasAnswersInDB = false;
      try {
        const res = await api.get(`/api/answer-keys/${paperId}`);
        if (res.data && res.data.answers) {
          const dbAnswers: Answer[] = res.data.answers;
          
          if (dbAnswers.length > 0 && dbAnswers.some(a => a.answer)) {
            hasAnswersInDB = true;
          }
          
          dbAnswers.forEach(dbA => {
            const index = initialAllAnswers.findIndex(ia => 
              ia.qNo === dbA.qNo && 
              (ia.subject || '').toLowerCase() === (dbA.subject || '').toLowerCase()
            );
            if (index !== -1) {
              initialAllAnswers[index].answer = dbA.answer || '';
            } else {
              initialAllAnswers.push(dbA);
            }
          });
        }
      } catch (err: any) {
        if (err.response?.status !== 404) {
          console.error("Failed to fetch existing answer key");
        }
      }

      setAllAnswers(initialAllAnswers);
      
      const currentSubjectAnswers = initialAllAnswers.filter(a => 
        isMatch(a.subject || '', selectedSubject)
      );
      setAnswers(currentSubjectAnswers.sort((a, b) => a.qNo - b.qNo));

      // Auto-trigger AI generation if no saved answers exist (Only for Admins/SuperAdmins)
      if (!hasAnswersInDB && currentSubjectAnswers.length > 0 && isAdminOrSuperAdmin) {
        autoGenerateAI(paper, currentSubjectAnswers);
      }
    } catch (error) {
      toast.error('Failed to load answer key data');
    } finally {
      setLoading(false);
    }
  };

  const autoGenerateAI = async (paper: GeneratedPaper, currentAnswers: Answer[]) => {
    if (!geminiApiKey) return;
    try {
      setIsGeneratingAI(true);
      toast.loading('AI is reading the paper to auto-generate answers...', { id: 'ai-gen' });
      
      const subjectText = getSubjectContentText(paper.content, selectedSubject);
      const prompt = `Extract the correct answers for the following multiple choice questions if possible. 
Return ONLY a valid JSON array of objects, where each object has "qNo" (number) and "answer" (string, e.g. "A", "B", "C", "D" or the exact text). 
If a question doesn't have a clear answer marked, leave "answer" as "".
Example: [{"qNo": 1, "answer": "A"}, {"qNo": 2, "answer": "B"}]

Questions:
${subjectText}`;
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
        })
      });
      
      const data = await response.json();
      if (data.candidates && data.candidates[0].content.parts[0].text) {
         let text = data.candidates[0].content.parts[0].text;
         let cleanText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
         const match = cleanText.match(/\[[\s\S]*\]/);
         if (match) {
           cleanText = match[0];
         }
         let aiAnswers: Answer[] = JSON.parse(cleanText);
         
         setAnswers(prev => {
           const newAnswers = [...prev];
           aiAnswers.forEach(aiA => {
             const index = newAnswers.findIndex(a => a.qNo === aiA.qNo);
             if (index !== -1 && aiA.answer) {
               newAnswers[index] = { ...newAnswers[index], answer: aiA.answer };
               
               // Also update allAnswers
               setAllAnswers(all => all.map(a => 
                 (a.qNo === aiA.qNo && isMatch(a.subject || '', selectedSubject))
                   ? { ...a, answer: aiA.answer }
                   : a
               ));
             }
           });
           return newAnswers.sort((a, b) => a.qNo - b.qNo);
         });
         toast.success('AI Auto-generated answers! Please review and save.', { id: 'ai-gen', icon: '🤖' });
      }
    } catch(err) {
      console.error("AI Auto-gen error:", err);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSave = async () => {
    if (!selectedPaperId) {
      toast.error('Please select a paper first');
      return;
    }
    try {
      setSaving(true);
      toast.loading('Saving Answer Key...', { id: 'save-ak' });
      await api.post('/api/answer-keys', {
        paperId: selectedPaperId,
        answers: allAnswers
      });
      toast.success('Answer Key saved successfully!', { id: 'save-ak' });
    } catch (error) {
      toast.error('Failed to save answer key. Make sure the database is updated!', { id: 'save-ak' });
    } finally {
      setSaving(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!selectedPaperId || !selectedPaper) return;
    if (!geminiApiKey) {
      toast.error('Gemini API Key is missing. Please set it in Exam Generator settings.', { id: 'ai-gen' });
      return;
    }

    try {
      setIsGeneratingAI(true);
      toast.loading('AI is reading the paper...', { id: 'ai-gen' });
      
      const rawText = getRawContentText(selectedPaper.content);
      const prompt = `Extract the correct answers for the following multiple choice questions if possible. 
Return ONLY a valid JSON array of objects, where each object has "qNo" (number) and "answer" (string, e.g. "A", "B", "C", "D" or the exact text). 
If a question doesn't have a clear answer marked, leave "answer" as "".
Example: [{"qNo": 1, "answer": "A"}, {"qNo": 2, "answer": "B"}]

Questions:
${rawText}`;
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
        })
      });
      
      const data = await response.json();
      if (data.candidates && data.candidates[0].content.parts[0].text) {
         let text = data.candidates[0].content.parts[0].text;
         let cleanText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
         const match = cleanText.match(/\[[\s\S]*\]/);
         if (match) {
           cleanText = match[0];
         }
         let aiAnswers: Answer[] = JSON.parse(cleanText);
         
         setAnswers(prev => {
            const newAnswers = [...prev];
            aiAnswers.forEach(aiA => {
              const index = newAnswers.findIndex(a => a.qNo === aiA.qNo);
              if (index !== -1 && aiA.answer) {
                newAnswers[index] = { ...newAnswers[index], answer: aiA.answer };
                
                // Also update allAnswers
                setAllAnswers(all => all.map(a => 
                  (a.qNo === aiA.qNo && isMatch(a.subject || '', selectedSubject))
                    ? { ...a, answer: aiA.answer }
                    : a
                ));
              }
            });
            return newAnswers.sort((a, b) => a.qNo - b.qNo);
          });
         
         toast.success('Answers generated! Please review and click Save.', { id: 'ai-gen', icon: '🤖' });
      } else {
        toast.error('Failed to parse AI response.', { id: 'ai-gen' });
      }
    } catch(err) {
      console.error("AI Gen Error:", err);
      toast.error('Failed to generate answers.', { id: 'ai-gen' });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleAnswerChange = (qNo: number, value: string) => {
    setAnswers(prev => prev.map(a => a.qNo === qNo ? { ...a, answer: value } : a));
    setAllAnswers(prev => prev.map(a => 
      (a.qNo === qNo && isMatch(a.subject || '', selectedSubject))
        ? { ...a, answer: value }
        : a
    ));
  };

  const handleAddManualQuestions = (count: number) => {
    const startNum = answers.length > 0 ? Math.max(...answers.map(a => a.qNo)) + 1 : 1;
    const newAnswers = [...answers];
    const newAllAnswers = [...allAnswers];
    
    for (let i = 0; i < count; i++) {
      const q = {
        qNo: startNum + i,
        answer: '',
        subject: selectedSubject || 'General'
      };
      newAnswers.push(q);
      newAllAnswers.push(q);
    }
    
    setAnswers(newAnswers.sort((a, b) => a.qNo - b.qNo));
    setAllAnswers(newAllAnswers);
    toast.success(`Added ${count} questions manually!`);
  };

  const handleAddSingleQuestion = () => {
    const nextNum = answers.length > 0 ? Math.max(...answers.map(a => a.qNo)) + 1 : 1;
    const q = {
      qNo: nextNum,
      answer: '',
      subject: selectedSubject || 'General'
    };
    setAnswers(prev => [...prev, q]);
    setAllAnswers(prev => [...prev, q]);
  };

  const selectedPaper = papers.find(p => p.id === selectedPaperId);

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] animate-fade-in pb-16 min-h-[80vh] rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
      
      {/* Dynamic Print CSS */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          /* Hide UI wrappers */
          html, body {
            background: #fff !important;
            color: #000 !important;
          }
          header, nav, aside, footer, button, .print\\:hidden, .no-print {
            display: none !important;
          }
          /* Expand containers */
          .flex-col, .bg-[#f8fafc], .rounded-\\[2rem\\], .border {
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            border-radius: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            min-height: 0 !important;
          }
          .max-w-4xl {
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 auto !important;
          }
          /* Flex display for columns */
          .print\\:flex-row {
            display: flex !important;
            flex-direction: row !important;
            gap: 40px !important;
            width: 100% !important;
          }
          .print\\:flex-1 {
            flex: 1 !important;
          }
          /* Print table styling */
          table {
            border-collapse: collapse !important;
            width: 100% !important;
            margin-top: 15px !important;
          }
          th, td {
            border: 2px solid #000 !important;
            padding: 10px 8px !important;
            text-align: center !important;
            vertical-align: middle !important;
          }
          th {
            background-color: #1e3a8a !important;
            color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            font-weight: 900 !important;
            font-size: 13px !important;
            text-transform: uppercase !important;
            letter-spacing: 0.05em !important;
          }
          td {
            font-weight: 900 !important;
            color: #000000 !important;
            font-size: 14px !important;
          }
        }
      `}} />
      
      {/* Print-only Header */}
      <div className="hidden print:block mb-8 text-center border-b-4 border-slate-900 pb-5">
        {/* Colorful Title Banner */}
        <div className="text-white py-4 px-4 rounded-2xl mb-5" style={{ backgroundColor: '#1e3a8a', color: '#ffffff', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact', textAlign: 'center' }}>
          <h1 className="text-3xl font-extrabold uppercase tracking-widest" style={{ margin: 0, fontSize: '26px' }}>{getSchoolBranding().shortName || getSchoolBranding().schoolName}</h1>
          <h2 className="text-xs font-bold tracking-widest mt-1 opacity-90" style={{ margin: '4px 0 0 0', fontSize: '11px', textTransform: 'uppercase' }}>OFFICIAL ANSWER KEY</h2>
        </div>
        
        {/* Info Rows - Single Line Exam Name! */}
        <div className="text-left space-y-2.5 text-black font-extrabold px-2">
          <div className="border-b-2 border-slate-800 pb-2">
            <span className="text-slate-700 font-extrabold text-xs uppercase tracking-wide mr-2">EXAMINATION:</span>
            <span className="text-slate-900 text-lg font-black uppercase">{selectedPaper?.examName}</span>
          </div>
          <div className="flex justify-between border-b-2 border-slate-800 pb-2">
            <div>
              <span className="text-slate-700 font-extrabold text-xs uppercase tracking-wide mr-2">CLASS:</span>
              <span className="text-slate-900 text-base font-black uppercase">{selectedClass || selectedPaper?.examClass || 'General'}</span>
            </div>
            <div>
              <span className="text-slate-700 font-extrabold text-xs uppercase tracking-wide mr-2">SUBJECT:</span>
              <span className="text-slate-900 text-base font-black uppercase">{selectedSubject || selectedPaper?.examSubject || 'General'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Header & Filters */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-slate-200/80 p-6 flex flex-col gap-5 print:hidden">

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative">
            <select
              value={selectedClass}
              onChange={(e) => { setSelectedClass(e.target.value); }}
              className="appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 min-w-[150px] cursor-pointer"
            >
              <option value="">Select Class...</option>
              {classes.filter(c => c !== 'General').map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={selectedSubject}
              onChange={(e) => { setSelectedSubject(e.target.value); }}
              className="appearance-none pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 min-w-[150px] cursor-pointer"
            >
              <option value="">Select Subject...</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative flex-1 min-w-[250px] flex items-center gap-3">
            <div className="relative flex-1">
              <select
                value={selectedPaperId}
                onChange={(e) => { setSelectedPaperId(e.target.value); }}
                className="appearance-none w-full pl-10 pr-10 py-2.5 bg-white border border-indigo-200 rounded-xl text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
              >
                <option value="">Select Examination...</option>
                {filteredPapers.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.examName}
                  </option>
                ))}
              </select>
              <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400" />
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {selectedPaperId && isAdminOrSuperAdmin && (
              <>
                <button
                  onClick={handleAIGenerate}
                  disabled={isGeneratingAI}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl font-bold shadow-sm shadow-indigo-500/25 hover:shadow-md hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  {isGeneratingAI ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span className="hidden sm:inline">AI Auto Generate</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold shadow-sm hover:bg-slate-50 hover:text-slate-800 transition-all print:hidden"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 overflow-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4" />
            <p className="text-sm font-bold text-slate-500">Loading paper and answers...</p>
          </div>
        ) : !selectedPaperId ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white/50 border border-slate-200 border-dashed rounded-3xl">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-4">
              <Key className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-lg font-black text-slate-700">No Paper Selected</p>
            <p className="text-sm text-slate-400 mt-1">Please select an exam paper from the dropdown above.</p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-[1.5rem] shadow-sm overflow-hidden max-w-4xl mx-auto">
            <div className="flex items-center justify-between p-5 bg-indigo-50/50 border-b border-indigo-100 print:hidden">
              <div className="flex items-center gap-3">
                <ListOrdered className="w-5 h-5 text-indigo-500" />
                <p className="text-sm font-bold text-slate-700">
                  <span className="text-indigo-600 font-black">{answers.length}</span> questions found for <span className="font-black text-slate-900">{selectedPaper?.examName}</span>.
                </p>
              </div>
            </div>
            
            {answers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-slate-50">
                <AlertTriangle className="w-12 h-12 text-amber-500 mb-3" />
                <h3 className="text-lg font-black text-slate-800">No questions found automatically</h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md">
                  We couldn't automatically read any multiple choice questions from this paper. You can generate the question table rows manually below.
                </p>
                
                <div className="flex items-center gap-3 mt-6">
                  <div className="flex items-center border border-slate-200 rounded-xl bg-white px-3 py-2 shadow-sm">
                    <span className="text-xs font-bold text-slate-500 mr-2">Number of Questions:</span>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      value={manualCount}
                      onChange={(e) => setManualCount(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 font-bold text-sm text-slate-700 outline-none text-center"
                    />
                  </div>
                  <button
                    onClick={() => handleAddManualQuestions(manualCount)}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center gap-1.5"
                  >
                    + Add Questions Manually
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Two-column Print Table (Visible in Print Only) */}
                <div className="hidden print:flex-row print:flex-1 print:gap-10 w-full">
                  {/* Left Column: Questions 1 to 13 */}
                  <div className="print:flex-1">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="w-24">Q.No</th>
                          <th>Correct Option</th>
                        </tr>
                      </thead>
                      <tbody>
                        {answers.filter(a => isMatch(a.subject || '', selectedSubject)).slice(0, 13).map((ans, idx) => (
                          <tr key={ans.qNo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}>
                            <td className="text-center font-bold">{idx + 1}</td>
                            <td className="text-center font-extrabold text-lg">{ans.answer || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Right Column: Questions 14 to 25 */}
                  <div className="print:flex-1">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-slate-50">
                          <th className="w-24">Q.No</th>
                          <th>Correct Option</th>
                        </tr>
                      </thead>
                      <tbody>
                        {answers.filter(a => isMatch(a.subject || '', selectedSubject)).slice(13).map((ans, idx) => (
                          <tr key={ans.qNo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}>
                            <td className="text-center font-bold">{idx + 14}</td>
                            <td className="text-center font-extrabold text-lg">{ans.answer || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Table View (Screen Only) */}
                <div className="w-full overflow-x-auto print:hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="py-3 px-6 text-xs font-black uppercase tracking-wider text-slate-500 w-24 text-center border-r border-slate-200">Q.No</th>
                        <th className="py-3 px-6 text-xs font-black uppercase tracking-wider text-slate-500">Correct Answer Option</th>
                        <th className="py-3 px-6 text-xs font-black uppercase tracking-wider text-slate-500 w-20 text-center print:hidden">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {answers.filter(a => isMatch(a.subject || '', selectedSubject)).map((ans, idx) => (
                        <tr key={ans.qNo} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}>
                          <td className="py-3 px-6 text-sm font-black text-slate-700 text-center border-r border-slate-100">
                            {idx + 1}
                            {ans.subject && selectedSubject === '' && <div className="text-[9px] font-bold text-slate-400 leading-tight mt-0.5 max-w-[80px] mx-auto truncate" title={ans.subject}>{ans.subject}</div>}
                          </td>
                          <td className="py-3 px-6">
                            <div className="relative max-w-[200px] print:hidden mx-auto">
                              <select
                                value={ans.answer}
                                onChange={(e) => handleAnswerChange(ans.qNo, e.target.value)}
                                className="appearance-none w-full pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                              >
                                <option value="">- Select -</option>
                                <option value="A">A</option>
                                <option value="B">B</option>
                                <option value="C">C</option>
                                <option value="D">D</option>
                                <option value="BONUS">BONUS / ADD SCORE</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            </div>
                            <span className="hidden print:block font-bold text-center text-lg">{ans.answer || '-'}</span>
                          </td>
                          <td className="py-3 px-6 text-center print:hidden">
                            {ans.answer ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-slate-200 mx-auto" />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {/* Save & Add Row Buttons at Bottom */}
                <div className="p-6 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={handleAddSingleQuestion}
                    className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-indigo-600 rounded-xl font-bold hover:bg-slate-50 hover:text-slate-800 transition-all print:hidden"
                  >
                    + Add Question Row
                  </button>
                  
                  <button
                    onClick={handleSave}
                    disabled={!selectedPaperId || saving}
                    className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed print:hidden"
                  >
                    {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Answer Key
                  </button>
                </div>
              </>
            )}

            
          </div>
        )}
      </div>
    </div>
  );
};

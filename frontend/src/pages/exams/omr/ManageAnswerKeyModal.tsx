import React, { useState, useEffect, useMemo } from 'react';
import { X, Save, Upload, Download, Loader, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import api from '../../../api/axios';

export type OMRTemplateType = 'JEE_75' | 'BOARD_OBJECTIVE_125';

interface SubjectSection {
  key: string;
  label: string;
  shortLabel: string;
  start: number;
  count: number;
  borderClass: string;
  textClass: string;
  ringClass: string;
  activeTabClass: string;
}

const TEMPLATE_SECTIONS: Record<OMRTemplateType, SubjectSection[]> = {
  JEE_75: [
    {
      key: 'maths',
      label: 'MATHS',
      shortLabel: 'Maths',
      start: 1,
      count: 25,
      borderClass: 'border-indigo-500',
      textClass: 'text-indigo-600 dark:text-indigo-400',
      ringClass: 'focus:ring-indigo-500',
      activeTabClass: 'bg-indigo-600 text-white shadow-sm',
    },
    {
      key: 'physics',
      label: 'PHYSICS',
      shortLabel: 'Physics',
      start: 26,
      count: 25,
      borderClass: 'border-teal-500',
      textClass: 'text-teal-600 dark:text-teal-400',
      ringClass: 'focus:ring-teal-500',
      activeTabClass: 'bg-teal-600 text-white shadow-sm',
    },
    {
      key: 'chemistry',
      label: 'CHEMISTRY',
      shortLabel: 'Chemistry',
      start: 51,
      count: 25,
      borderClass: 'border-amber-500',
      textClass: 'text-amber-600 dark:text-amber-400',
      ringClass: 'focus:ring-amber-500',
      activeTabClass: 'bg-amber-500 text-white shadow-sm',
    },
  ],
  BOARD_OBJECTIVE_125: [
    {
      key: 'telugu',
      label: 'TELUGU',
      shortLabel: 'Telugu',
      start: 1,
      count: 25,
      borderClass: 'border-blue-500',
      textClass: 'text-blue-600 dark:text-blue-400',
      ringClass: 'focus:ring-blue-500',
      activeTabClass: 'bg-blue-600 text-white shadow-sm',
    },
    {
      key: 'hindi',
      label: 'HINDI',
      shortLabel: 'Hindi',
      start: 26,
      count: 25,
      borderClass: 'border-orange-500',
      textClass: 'text-orange-600 dark:text-orange-400',
      ringClass: 'focus:ring-orange-500',
      activeTabClass: 'bg-orange-500 text-white shadow-sm',
    },
    {
      key: 'english',
      label: 'ENGLISH',
      shortLabel: 'English',
      start: 51,
      count: 25,
      borderClass: 'border-purple-500',
      textClass: 'text-purple-600 dark:text-purple-400',
      ringClass: 'focus:ring-purple-500',
      activeTabClass: 'bg-purple-600 text-white shadow-sm',
    },
    {
      key: 'biology',
      label: 'BIOLOGY',
      shortLabel: 'Biology',
      start: 76,
      count: 25,
      borderClass: 'border-emerald-500',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      ringClass: 'focus:ring-emerald-500',
      activeTabClass: 'bg-emerald-600 text-white shadow-sm',
    },
    {
      key: 'social',
      label: 'SOCIAL',
      shortLabel: 'Social',
      start: 101,
      count: 25,
      borderClass: 'border-pink-500',
      textClass: 'text-pink-600 dark:text-pink-400',
      ringClass: 'focus:ring-pink-500',
      activeTabClass: 'bg-pink-600 text-white shadow-sm',
    },
  ],
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  examId: string;
  classId: string;
  templateType?: OMRTemplateType;
}

export const ManageAnswerKeyModal: React.FC<Props> = ({
  isOpen,
  onClose,
  examId,
  classId,
  templateType = 'JEE_75',
}) => {
  const [answerKey, setAnswerKey] = useState<Record<number, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('ALL');

  const sections = TEMPLATE_SECTIONS[templateType] || TEMPLATE_SECTIONS.JEE_75;
  const totalQuestions = templateType === 'BOARD_OBJECTIVE_125' ? 125 : 75;
  const isBoard = templateType === 'BOARD_OBJECTIVE_125';

  useEffect(() => {
    setActiveTab('ALL');
  }, [templateType, isOpen]);

  useEffect(() => {
    if (isOpen && examId && classId) {
      fetchAnswerKey();
    }
  }, [isOpen, examId, classId]);

  const fetchAnswerKey = async () => {
    setIsLoading(true);
    try {
      const res = await api.get(`/api/exams/answer-key?examId=${examId}&classId=${classId}`);
      if (res.data && Object.keys(res.data).length > 0) {
        setAnswerKey(res.data);
      } else {
        setAnswerKey({});
      }
    } catch {
      toast.error('Failed to fetch existing answer key');
    } finally {
      setIsLoading(false);
    }
  };

  const saveAnswerKey = async () => {
    const cleanCount = Object.entries(answerKey).filter(
      ([q, val]) => Number(q) >= 1 && Number(q) <= totalQuestions && ['A', 'B', 'C', 'D'].includes(String(val).toUpperCase())
    ).length;
    if (cleanCount === 0) {
      return toast.error('Answer key is empty!');
    }
    setIsSaving(true);
    try {
      await api.post('/api/exams/answer-key', { examId, classId, answers: answerKey });
      toast.success(`Answer Key saved (${cleanCount}/${totalQuestions} questions)!`);
      onClose();
    } catch {
      toast.error('Failed to save answer key');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAnswerChange = (qNum: number, answer: string) => {
    setAnswerKey((prev) => {
      if (!answer) {
        const copy = { ...prev };
        delete copy[qNum];
        return copy;
      }
      return { ...prev, [qNum]: answer };
    });
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        if (!data.length) {
          toast.error('Excel file is empty.');
          return;
        }

        const newKey: Record<number, string> = { ...answerKey };
        let count = 0;

        const firstCell = data[0]?.[0]?.toString().toLowerCase() || '';
        const startIndex = firstCell.includes('q') || isNaN(parseInt(firstCell)) ? 1 : 0;

        // Detect whether Excel has 3 cols (Question Number, Subject, Answer) or 2 cols (Question Number, Answer)
        const headerCol1 = data[0]?.[1]?.toString().toLowerCase() || '';
        const hasSubjectCol = headerCol1.includes('subject');

        for (let i = startIndex; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length < 2) continue;

          const q = parseInt(row[0]);
          let rawAns = '';
          if (hasSubjectCol && row.length >= 3) {
            rawAns = row[2]?.toString().trim().toUpperCase() || '';
          } else {
            const c1 = row[1]?.toString().trim().toUpperCase() || '';
            const c2 = row[2]?.toString().trim().toUpperCase() || '';
            rawAns = ['A', 'B', 'C', 'D'].includes(c1) ? c1 : c2;
          }

          if (!isNaN(q) && q >= 1 && q <= totalQuestions && ['A', 'B', 'C', 'D'].includes(rawAns)) {
            newKey[q] = rawAns;
            count++;
          }
        }
        setAnswerKey(newKey);
        toast.success(`Loaded ${count} answers from Excel!`);
      } catch {
        toast.error('Error reading Excel file.');
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const downloadSampleExcel = () => {
    const wsData: (string | number)[][] = [['Question Number', 'Subject', 'Answer (A/B/C/D)']];
    sections.forEach((sec) => {
      for (let i = 0; i < sec.count; i++) {
        wsData.push([sec.start + i, sec.label, '']);
      }
    });
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 18 }, { wch: 16 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Answer Key');
    const fileName = isBoard
      ? 'Sample_Board_Objective_125Q_Answer_Key.xlsx'
      : 'Sample_JEE_75Q_Answer_Key.xlsx';
    XLSX.writeFile(wb, fileName);
  };

  const filledCount = useMemo(() => {
    let total = 0;
    for (let q = 1; q <= totalQuestions; q++) {
      if (['A', 'B', 'C', 'D'].includes(String(answerKey[q] || '').toUpperCase())) {
        total++;
      }
    }
    return total;
  }, [answerKey, totalQuestions]);

  const visibleSections = activeTab === 'ALL' ? sections : sections.filter((s) => s.key === activeTab);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100">
                Manage Master Answer Key
              </h2>
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                {isBoard ? 'Board Objective (125Q)' : 'JEE Mains (75Q)'}
              </span>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${filledCount === totalQuestions ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                {filledCount} / {totalQuestions} Filled
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {isBoard
                ? 'Q1-25 Telugu • Q26-50 Hindi • Q51-75 English • Q76-100 Biology • Q101-125 Social'
                : 'Q1-25 Maths • Q26-50 Physics • Q51-75 Chemistry'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors cursor-pointer">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 overflow-hidden flex flex-col gap-4 bg-gray-50 dark:bg-gray-950">
          {/* Actions */}
          <div className="flex flex-wrap gap-3 p-3.5 bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-indigo-100 dark:border-indigo-900/30">
            <label className="flex-1 min-w-[160px] bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 py-2.5 px-4 rounded-lg font-bold text-sm cursor-pointer transition-colors flex items-center justify-center gap-2 border border-indigo-200 dark:border-indigo-800">
              <Upload size={16} /> Upload Excel ({totalQuestions}Q)
              <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleExcelUpload} />
            </label>
            <button
              onClick={downloadSampleExcel}
              className="flex-1 min-w-[180px] bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 py-2.5 px-4 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
            >
              <Download size={16} /> Download Sample Excel
            </button>
            {filledCount > 0 && (
              <button
                onClick={() => setAnswerKey({})}
                className="bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 py-2.5 px-4 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-1.5 border border-red-200 dark:border-red-800/50 cursor-pointer"
              >
                <Trash2 size={15} /> Clear
              </button>
            )}
          </div>

          {/* Subject Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'ALL'
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
                  : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-800 hover:bg-gray-100'
              }`}
            >
              ALL ({filledCount}/{totalQuestions})
            </button>
            {sections.map((sec) => {
              let secFilled = 0;
              for (let i = 0; i < sec.count; i++) {
                if (['A', 'B', 'C', 'D'].includes(String(answerKey[sec.start + i] || '').toUpperCase())) {
                  secFilled++;
                }
              }
              return (
                <button
                  key={sec.key}
                  onClick={() => setActiveTab(sec.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === sec.key
                      ? sec.activeTabClass
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-800 hover:bg-gray-100'
                  }`}
                >
                  {sec.label} ({secFilled}/{sec.count})
                </button>
              );
            })}
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="flex-1 flex justify-center items-center">
              <Loader className="animate-spin text-indigo-600" size={32} />
            </div>
          ) : (
            <div
              className={`flex-1 overflow-y-auto custom-scrollbar bg-white dark:bg-gray-900 rounded-xl shadow-sm p-5 border border-gray-200 dark:border-gray-800 grid gap-6 ${
                activeTab !== 'ALL'
                  ? 'grid-cols-1'
                  : isBoard
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 md:grid-cols-3'
              }`}
            >
              {visibleSections.map((sec) => (
                <div key={sec.key}>
                  <div className={`sticky top-0 bg-white dark:bg-gray-900 pb-2.5 mb-3 border-b-2 ${sec.borderClass} font-black text-xs ${sec.textClass} tracking-wider z-10 flex items-center justify-between`}>
                    <span>{sec.label} ({sec.start}–{sec.start + sec.count - 1})</span>
                    {isBoard && (
                      <span className="text-[10px] font-bold text-gray-400">Sheet Q01–Q25</span>
                    )}
                  </div>
                  <div className={`grid gap-x-3 gap-y-2 ${activeTab !== 'ALL' ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5' : 'grid-cols-2'}`}>
                    {Array.from({ length: sec.count }).map((_, i) => {
                      const qNum = sec.start + i;
                      const sheetLocal = String(i + 1).padStart(2, '0');
                      return (
                        <div key={qNum} className="flex items-center gap-1.5">
                          <span className="w-10 text-right text-xs text-gray-500 font-bold tabular-nums" title={isBoard ? `Global Q${qNum} (Sheet #${sheetLocal})` : `Q${qNum}`}>
                            {isBoard ? `${sheetLocal}` : `${qNum}.`}
                            {isBoard && <span className="text-[9px] text-gray-400 ml-0.5">({qNum})</span>}
                          </span>
                          <select
                            className={`flex-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md px-2 py-1 text-xs font-bold focus:ring-2 ${sec.ringClass} outline-none dark:text-gray-100`}
                            value={answerKey[qNum] || ''}
                            onChange={(e) => handleAnswerChange(qNum, e.target.value)}
                          >
                            <option value="">-</option>
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3 bg-gray-50 dark:bg-gray-950 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-6 py-2.5 font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={saveAnswerKey}
            disabled={isSaving || isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-2.5 rounded-xl font-bold transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? <Loader className="animate-spin" size={18} /> : <Save size={18} />} Save to Database
          </button>
        </div>
      </div>
    </div>
  );
};

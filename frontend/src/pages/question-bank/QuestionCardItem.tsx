import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Plus,
  Split,
  Trash2,
  X,
} from 'lucide-react';
import type { FloatingImage } from '../../components/QuestionBank/LiveLatexPreview';
import type { QuestionItem, QuestionKind } from './questionBlockCodec';
import { DEFAULT_AR_OPTIONS } from './questionBlockCodec';

interface QuestionCardItemProps {
  item: QuestionItem;
  displayNumber: number;
  index: number;
  total: number;
  inlineImages: Record<string, FloatingImage>;
  onChange: (updated: QuestionItem) => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
  onAttachImage: (dataUrl: string) => void;
}

const KIND_LABELS: { id: QuestionKind; label: string }[] = [
  { id: 'MCQ', label: 'MCQ (A/B/C/D)' },
  { id: 'ASSERTION_REASON', label: 'Assertion & Reason' },
  { id: 'FILL_BLANKS', label: 'Fill in the Blanks' },
  { id: 'DESCRIPTIVE', label: 'Short / Long Answer' },
  { id: 'CHOICE_OR', label: 'Internal Choice (a OR b)' },
  { id: 'MATCH', label: 'Match the Following' },
  { id: 'DIAGRAM', label: 'Diagram / Case Study' },
];

export const QuestionCardItem: React.FC<QuestionCardItemProps> = ({
  item,
  displayNumber,
  index,
  total,
  inlineImages,
  onChange,
  onMove,
  onDelete,
  onAttachImage,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onAttachImage(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            if (typeof ev.target?.result === 'string') {
              onAttachImage(ev.target.result);
            }
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }
  };

  const handleKindChange = (newKind: QuestionKind) => {
    const next: QuestionItem = { ...item, kind: newKind };
    if (newKind === 'ASSERTION_REASON') {
      next.assertion = next.assertion || next.text || '';
      next.reason = next.reason || '';
      next.optionA = next.optionA || DEFAULT_AR_OPTIONS.optionA;
      next.optionB = next.optionB || DEFAULT_AR_OPTIONS.optionB;
      next.optionC = next.optionC || DEFAULT_AR_OPTIONS.optionC;
      next.optionD = next.optionD || DEFAULT_AR_OPTIONS.optionD;
    } else if (newKind === 'MATCH' && (!next.matchRows || next.matchRows.length === 0)) {
      next.text = next.text || 'Match the following:';
      next.matchRows = [
        { left: '', right: '' },
        { left: '', right: '' },
        { left: '', right: '' },
        { left: '', right: '' },
      ];
    } else if (newKind === 'CHOICE_OR') {
      next.orText = next.orText || '';
    } else if (newKind === 'MCQ') {
      next.optionA = next.optionA ?? '';
      next.optionB = next.optionB ?? '';
      next.optionC = next.optionC ?? '';
      next.optionD = next.optionD ?? '';
    }
    onChange(next);
  };

  const attachedImg = item.imageId ? inlineImages[item.imageId] : undefined;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 shadow-sm p-3.5 space-y-2.5 transition-all">
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-extrabold shadow-sm">
            Q{displayNumber}
          </span>
          <select
            value={item.kind}
            onChange={(e) => handleKindChange(e.target.value as QuestionKind)}
            className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            {KIND_LABELS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-1 bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-0.5 text-xs">
            <span className="text-[10px] font-bold text-indigo-600 uppercase">Marks</span>
            <input
              type="text"
              value={item.marks}
              onChange={(e) => onChange({ ...item, marks: e.target.value })}
              className="w-8 bg-transparent font-extrabold text-indigo-800 text-center focus:outline-none"
              placeholder="1"
            />
          </div>

          <input
            type="file"
            ref={fileRef}
            accept="image/*"
            onChange={handleImageFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="p-1.5 rounded-lg bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 border border-fuchsia-200 cursor-pointer"
            title="Attach Diagram / Image to this Question"
          >
            <ImagePlus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-40 cursor-pointer"
            title="Move Question Up"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-40 cursor-pointer"
            title="Move Question Down"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
            title="Delete Question"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Attached Diagram Preview (if any) */}
      {attachedImg && (
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-fuchsia-50/50 border border-fuchsia-200">
          <img
            src={attachedImg.dataUrl}
            alt="Diagram"
            className="h-16 w-24 object-contain bg-white rounded-lg border border-slate-200 p-1"
          />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="text-[11px] font-bold text-fuchsia-900">Diagram Attached</div>
            <div className="flex items-center gap-1">
              {(['small', 'medium', 'large'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChange({ ...item, imageSize: sz })}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                    (item.imageSize || 'medium') === sz
                      ? 'bg-fuchsia-600 text-white'
                      : 'bg-white border border-fuchsia-200 text-fuchsia-700'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...item, imageId: undefined })}
            className="p-1 rounded-lg bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 cursor-pointer"
            title="Remove Diagram"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Body by Question Kind */}
      {item.kind === 'MCQ' && (
        <div className="space-y-2">
          <textarea
            rows={2}
            value={item.text}
            onPaste={handlePaste}
            onChange={(e) => onChange({ ...item, text: e.target.value })}
            placeholder="Type MCQ question here (supports $math$ or Ctrl+V image)..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(['A', 'B', 'C', 'D'] as const).map((letter) => {
              const key = `option${letter}` as 'optionA' | 'optionB' | 'optionC' | 'optionD';
              return (
                <div key={letter} className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center text-[11px] font-extrabold shrink-0">
                    {letter}
                  </span>
                  <input
                    type="text"
                    value={item[key] || ''}
                    onChange={(e) => onChange({ ...item, [key]: e.target.value })}
                    placeholder={`Option ${letter}`}
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {item.kind === 'ASSERTION_REASON' && (
        <div className="space-y-2">
          <div className="bg-violet-50/50 border border-violet-200 rounded-xl p-2.5 space-y-2">
            <div>
              <label className="block text-[10px] font-extrabold uppercase text-violet-700 mb-0.5">
                Assertion (A)
              </label>
              <input
                type="text"
                value={item.assertion || ''}
                onChange={(e) => onChange({ ...item, assertion: e.target.value })}
                placeholder="Enter Assertion (A) statement..."
                className="w-full rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase text-indigo-700 mb-0.5">
                Reason (R)
              </label>
              <input
                type="text"
                value={item.reason || ''}
                onChange={(e) => onChange({ ...item, reason: e.target.value })}
                placeholder="Enter Reason (R) statement..."
                className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <div className="text-[10.5px] text-slate-500 font-semibold px-1">
            Standard options (A)–(D) are automatically included in the printed paper.
          </div>
        </div>
      )}

      {item.kind === 'FILL_BLANKS' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-sky-700">
              Fill in the Blank Statement
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...item,
                  text: `${item.text ? `${item.text.trim()} ` : ''}_____ `,
                })
              }
              className="px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10.5px] font-bold cursor-pointer"
            >
              + Insert Blank (_____)
            </button>
          </div>
          <textarea
            rows={2}
            value={item.text}
            onChange={(e) => onChange({ ...item, text: e.target.value })}
            placeholder="e.g., The SI unit of force is _____ ."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-sky-500"
          />
        </div>
      )}

      {item.kind === 'CHOICE_OR' && (
        <div className="space-y-2">
          <div>
            <label className="block text-[10px] font-extrabold uppercase text-indigo-700 mb-0.5">
              Option (a)
            </label>
            <textarea
              rows={2}
              value={item.text}
              onPaste={handlePaste}
              onChange={(e) => onChange({ ...item, text: e.target.value })}
              placeholder="Write first choice (a)..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 border-t border-dashed border-slate-300" />
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
              OR
            </span>
            <div className="flex-1 border-t border-dashed border-slate-300" />
          </div>
          <div>
            <label className="block text-[10px] font-extrabold uppercase text-emerald-700 mb-0.5">
              Option (b)
            </label>
            <textarea
              rows={2}
              value={item.orText || ''}
              onPaste={handlePaste}
              onChange={(e) => onChange({ ...item, orText: e.target.value })}
              placeholder="Write alternative choice (b)..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      )}

      {item.kind === 'MATCH' && (
        <div className="space-y-2">
          <input
            type="text"
            value={item.text}
            onChange={(e) => onChange({ ...item, text: e.target.value })}
            placeholder="Match heading (e.g. Match Column A with Column B):"
            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800"
          />
          <div className="space-y-1.5">
            {(item.matchRows || []).map((row, rIdx) => (
              <div key={rIdx} className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 w-5 text-center">
                  ({String.fromCharCode(97 + rIdx)})
                </span>
                <input
                  type="text"
                  value={row.left}
                  onChange={(e) => {
                    const nextRows = [...(item.matchRows || [])];
                    nextRows[rIdx] = { ...row, left: e.target.value };
                    onChange({ ...item, matchRows: nextRows });
                  }}
                  placeholder="Column A item"
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                />
                <span className="text-slate-400 text-xs font-bold">↔</span>
                <input
                  type="text"
                  value={row.right}
                  onChange={(e) => {
                    const nextRows = [...(item.matchRows || [])];
                    nextRows[rIdx] = { ...row, right: e.target.value };
                    onChange({ ...item, matchRows: nextRows });
                  }}
                  placeholder="Column B match"
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextRows = (item.matchRows || []).filter((_, i) => i !== rIdx);
                    onChange({ ...item, matchRows: nextRows });
                  }}
                  className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...item,
                  matchRows: [...(item.matchRows || []), { left: '', right: '' }],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-bold cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Match Row
            </button>
          </div>
        </div>
      )}

      {(item.kind === 'DESCRIPTIVE' || item.kind === 'DIAGRAM') && (
        <div className="space-y-1.5">
          {item.kind === 'DIAGRAM' && !attachedImg && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full py-3 rounded-xl border-2 border-dashed border-fuchsia-300 bg-fuchsia-50/40 hover:bg-fuchsia-50 text-fuchsia-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Click to Upload Diagram Image (or Paste Ctrl+V in box below)</span>
            </button>
          )}
          <textarea
            rows={item.kind === 'DIAGRAM' ? 3 : 2}
            value={item.text}
            onPaste={handlePaste}
            onChange={(e) => onChange({ ...item, text: e.target.value })}
            placeholder="Write question and sub-questions (i), (ii)... Paste image with Ctrl+V anytime."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-indigo-500"
          />
          {item.kind === 'DESCRIPTIVE' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleKindChange('CHOICE_OR')}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-900 cursor-pointer"
              >
                <Split className="w-3 h-3" /> Add Internal Choice (OR)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

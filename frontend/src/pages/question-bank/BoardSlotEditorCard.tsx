import React from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Upload,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import type { BlueprintSlot } from './blueprintTypes';
import { formatSlotRange, slotTypeLabel } from './blueprintTypes';
import {
  createStarterSlotContent,
  type SlotChartConfig,
  type SlotChartKind,
  type SlotContent,
} from './boardSlotTypes';
import { BoardChartSvg } from './BoardChartSvg';

interface BoardSlotEditorCardProps {
  slot: BlueprintSlot;
  content: SlotContent;
  isActiveTarget: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onSelectTarget: () => void;
  onChange: (next: SlotContent) => void;
}

const inputCls =
  'w-full border border-slate-200 rounded-xl px-3 py-1.5 bg-white text-xs sm:text-sm text-slate-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all';
const labelCls = 'block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-1';

const ChartConfigEditor: React.FC<{
  chart: SlotChartConfig;
  onChange: (next: SlotChartConfig) => void;
}> = ({ chart, onChange }) => {
  const kind = chart.kind || 'NONE';

  return (
    <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
          <BarChart3 className="w-3.5 h-3.5 text-indigo-600" /> Visual Diagram / Chart Builder
        </span>
        <select
          className="border border-indigo-200 rounded-lg px-2.5 py-1 bg-white text-xs font-bold text-slate-800 outline-none"
          value={kind}
          onChange={(e) => onChange({ ...chart, kind: e.target.value as SlotChartKind })}
        >
          <option value="NONE">No Chart / Diagram</option>
          <option value="PIE">Pie Chart (Auto-SVG)</option>
          <option value="BAR">Bar Chart (Auto-SVG)</option>
          <option value="TREE">Tree Diagram (Auto-SVG)</option>
          <option value="TABLE">Structured Data Table</option>
          <option value="IMAGE">Upload / Image URL</option>
        </select>
      </div>

      {kind !== 'NONE' && (
        <div>
          <label className={labelCls}>Chart / Diagram Heading</label>
          <input
            className={inputCls}
            value={chart.title || ''}
            onChange={(e) => onChange({ ...chart, title: e.target.value })}
            placeholder="e.g. Monthly Household Expenditure / Classification of..."
          />
        </div>
      )}

      {(kind === 'PIE' || kind === 'BAR') && (
        <div className="space-y-2">
          {(chart.items || []).map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                className={inputCls}
                value={item.label}
                onChange={(e) => {
                  const copy = [...(chart.items || [])];
                  copy[idx] = { ...copy[idx], label: e.target.value };
                  onChange({ ...chart, items: copy });
                }}
                placeholder="Label (e.g. Food)"
              />
              <input
                type="number"
                className={`${inputCls} w-28`}
                value={item.value}
                onChange={(e) => {
                  const copy = [...(chart.items || [])];
                  copy[idx] = { ...copy[idx], value: Number(e.target.value) };
                  onChange({ ...chart, items: copy });
                }}
                placeholder="Value"
              />
              <button
                type="button"
                onClick={() => {
                  const copy = (chart.items || []).filter((_, i) => i !== idx);
                  onChange({ ...chart, items: copy });
                }}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...chart,
                items: [...(chart.items || []), { label: 'New Item', value: 20 }],
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Data Slice / Bar
          </button>
        </div>
      )}

      {kind === 'TREE' && (
        <div className="space-y-2">
          <div>
            <label className={labelCls}>Root Box Text</label>
            <input
              className={inputCls}
              value={chart.treeRoot || ''}
              onChange={(e) => onChange({ ...chart, treeRoot: e.target.value })}
              placeholder="e.g. Literature / Means of Transport"
            />
          </div>
          {(chart.treeBranches || []).map((br, bi) => (
            <div key={bi} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <div className="sm:col-span-4">
                <input
                  className={inputCls}
                  value={br.label}
                  onChange={(e) => {
                    const copy = [...(chart.treeBranches || [])];
                    copy[bi] = { ...copy[bi], label: e.target.value };
                    onChange({ ...chart, treeBranches: copy });
                  }}
                  placeholder="Branch title"
                />
              </div>
              <div className="sm:col-span-7">
                <input
                  className={inputCls}
                  value={(br.children || []).join(', ')}
                  onChange={(e) => {
                    const copy = [...(chart.treeBranches || [])];
                    copy[bi] = {
                      ...copy[bi],
                      children: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    };
                    onChange({ ...chart, treeBranches: copy });
                  }}
                  placeholder="Sub-items comma separated (e.g. Road, Rail)"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const copy = (chart.treeBranches || []).filter((_, i) => i !== bi);
                    onChange({ ...chart, treeBranches: copy });
                  }}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...chart,
                treeBranches: [...(chart.treeBranches || []), { label: 'Branch', children: ['Sub A', 'Sub B'] }],
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Branch
          </button>
        </div>
      )}

      {kind === 'TABLE' && (
        <div className="space-y-2">
          <div>
            <label className={labelCls}>Column Headers (comma separated)</label>
            <input
              className={inputCls}
              value={(chart.tableHeaders || []).join(', ')}
              onChange={(e) =>
                onChange({
                  ...chart,
                  tableHeaders: e.target.value.split(',').map((s) => s.trim()),
                })
              }
              placeholder="e.g. Year, Boys, Girls"
            />
          </div>
          {(chart.tableRows || []).map((row, ri) => (
            <div key={ri} className="flex items-center gap-2">
              <input
                className={inputCls}
                value={row.join(' | ')}
                onChange={(e) => {
                  const copy = [...(chart.tableRows || [])];
                  copy[ri] = e.target.value.split('|').map((s) => s.trim());
                  onChange({ ...chart, tableRows: copy });
                }}
                placeholder="Cell 1 | Cell 2 | Cell 3"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...chart,
                    tableRows: (chart.tableRows || []).filter((_, i) => i !== ri),
                  })
                }
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...chart,
                tableRows: [
                  ...(chart.tableRows || []),
                  Array.from({ length: Math.max(2, chart.tableHeaders?.length || 2) }, () => 'Value'),
                ],
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Table Row
          </button>
        </div>
      )}

      {kind === 'IMAGE' && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-xs font-bold cursor-pointer hover:bg-indigo-50">
            <Upload className="w-3.5 h-3.5" /> Upload Diagram
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => onChange({ ...chart, imageUrl: String(reader.result || '') });
                reader.readAsDataURL(file);
              }}
            />
          </label>
          <input
            className={`${inputCls} flex-1`}
            value={chart.imageUrl?.startsWith('data:') ? '(Uploaded Diagram Image)' : chart.imageUrl || ''}
            onChange={(e) => onChange({ ...chart, imageUrl: e.target.value })}
            placeholder="or paste image URL..."
          />
        </div>
      )}

      {kind !== 'NONE' && (
        <div className="pt-1">
          <BoardChartSvg chart={chart} />
        </div>
      )}
    </div>
  );
};

export const BoardSlotEditorCard: React.FC<BoardSlotEditorCardProps> = ({
  slot,
  content,
  isActiveTarget,
  isExpanded,
  onToggleExpand,
  onSelectTarget,
  onChange,
}) => {
  const showPassageBox = [
    'PASSAGE_MIXED',
    'POEM_MIXED',
    'PASSAGE_MCQ',
    'JUMBLED_SENTENCES',
    'PARAGRAPH_EDIT_ABCD',
    'WORD_BOX_SYNONYMS',
    'ANTONYMS_PARAGRAPH',
    'COMBINE_SENTENCE',
    'PASSIVE_VOICE',
    'REPORTED_SPEECH',
    'ADVICE_SUGGESTION',
    'LA_SINGLE',
  ].includes(slot.slotType);

  const showWordBox = slot.slotType === 'WORD_BOX_SYNONYMS';
  const showChart = slot.slotType === 'CHART_DATA';
  const showJumbled = slot.slotType === 'JUMBLED_SENTENCES';
  const showDictionary = slot.slotType === 'DICTIONARY_BOX';
  const showMatch = slot.slotType === 'MATCH_HALF_MARKS';
  const showOrChoice = slot.slotType === 'CREATIVE_OR_CHOICE' || Boolean(slot.hasInternalChoice);
  const showSubQuestions =
    Array.isArray(content.subQuestions) ||
    [
      'PASSAGE_MIXED',
      'POEM_MIXED',
      'PASSAGE_MCQ',
      'CHART_DATA',
      'DICTIONARY_BOX',
      'PAIR_PREPOSITIONS',
      'PAIR_ARTICLES',
      'PAIR_USED_TO_WOULD',
      'PAIR_NOUN_MODIFIERS',
      'PAIR_WORD_FORMS',
      'PAIR_PREFIX_SUFFIX',
      'PAIR_MISSPELT_WORD',
      'PAIR_PHRASAL_IDIOM',
      'OBJECTIVE_MIXED',
      'FILL_BLANKS',
      'VSA_SERIES',
      'SA_SERIES',
    ].includes(slot.slotType);

  return (
    <div
      className={`bg-white rounded-2xl border-2 transition-all overflow-hidden ${
        isActiveTarget ? 'border-indigo-500 shadow-md ring-2 ring-indigo-100' : 'border-slate-200 shadow-xs'
      }`}
    >
      {/* Header Row */}
      <div
        onClick={onToggleExpand}
        className="px-4 py-3 bg-slate-50/80 hover:bg-slate-100/70 flex flex-wrap items-center gap-2.5 cursor-pointer"
      >
        <span className="text-slate-400">
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white text-xs font-extrabold">
          {formatSlotRange(slot)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-slate-800 truncate">{slot.title}</div>
          <div className="text-[11px] text-slate-500 truncate">{slotTypeLabel(slot.slotType)}</div>
        </div>
        <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
          {slot.marksLabel || `${slot.totalMarks}M`}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectTarget();
          }}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
            isActiveTarget
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
          }`}
          title="Pick questions from the Question Bank into this slot"
        >
          {isActiveTarget ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Target className="w-3.5 h-3.5" />}
          {isActiveTarget ? 'Bank Target' : 'Pick from Bank'}
        </button>
      </div>

      {/* Expanded Rich Form */}
      {isExpanded && (
        <div className="p-4 space-y-3.5 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              {slot.formatHint || 'Edit directly or pick a question from the Question Bank.'}
            </span>
            <button
              type="button"
              onClick={() => onChange(createStarterSlotContent(slot))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Sample Structure
            </button>
          </div>

          {/* Slot Question Instruction */}
          <div>
            <label className={labelCls}>Question / Prompt Line</label>
            <input
              className={inputCls}
              value={content.prompt ?? slot.promptRule ?? ''}
              onChange={(e) => onChange({ ...content, prompt: e.target.value })}
            />
          </div>

          {/* Synonyms Word Box */}
          {showWordBox && (
            <div>
              <label className={labelCls}>Word Box Options (comma separated)</label>
              <input
                className={inputCls}
                value={(content.wordBox || []).join(', ')}
                onChange={(e) =>
                  onChange({
                    ...content,
                    wordBox: e.target.value
                      .split(',')
                      .map((w) => w.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="e.g. courage, fear, joy, anger, hope, strength"
              />
            </div>
          )}

          {/* Passage / Stanza / Paragraph Textarea */}
          {showPassageBox && (
            <div>
              <label className={labelCls}>
                {slot.slotType === 'POEM_MIXED'
                  ? 'Poem Stanza Lines'
                  : ['PARAGRAPH_EDIT_ABCD', 'WORD_BOX_SYNONYMS', 'ANTONYMS_PARAGRAPH'].includes(slot.slotType)
                    ? 'Paragraph (wrap underlined words in __word__ e.g. (a) __word__)'
                    : 'Passage / Question Text'}
              </label>
              <textarea
                rows={4}
                className={inputCls}
                value={content.passageOrPoem || ''}
                onChange={(e) => onChange({ ...content, passageOrPoem: e.target.value })}
              />
            </div>
          )}

          {/* Chart / Diagram Builder */}
          {showChart && (
            <ChartConfigEditor
              chart={content.chart || { kind: 'TREE', treeRoot: 'Topic', treeBranches: [] }}
              onChange={(nextChart) => onChange({ ...content, chart: nextChart })}
            />
          )}

          {/* Jumbled Sentences (a-e) */}
          {showJumbled && (
            <div className="space-y-2">
              <label className={labelCls}>Jumbled Sentences (a - e)</label>
              {(content.jumbledSentences || []).map((js, ji) => (
                <div key={ji} className="flex items-center gap-2">
                  <span className="w-7 text-xs font-extrabold text-indigo-700">({js.label})</span>
                  <input
                    className={inputCls}
                    value={js.text}
                    onChange={(e) => {
                      const copy = [...(content.jumbledSentences || [])];
                      copy[ji] = { ...copy[ji], text: e.target.value };
                      onChange({ ...content, jumbledSentences: copy });
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Dictionary Entry Box (Q.32) */}
          {showDictionary && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-700">Dictionary Entry Box</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  className={inputCls}
                  value={content.dictionaryEntry?.headword || ''}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      dictionaryEntry: { ...(content.dictionaryEntry || { pronunciation: '', partOfSpeech: '', definitions: [] }), headword: e.target.value },
                    })
                  }
                  placeholder="Headword"
                />
                <input
                  className={inputCls}
                  value={content.dictionaryEntry?.pronunciation || ''}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      dictionaryEntry: { ...(content.dictionaryEntry || { headword: '', partOfSpeech: '', definitions: [] }), pronunciation: e.target.value },
                    })
                  }
                  placeholder="/pronunciation/"
                />
                <input
                  className={inputCls}
                  value={content.dictionaryEntry?.partOfSpeech || ''}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      dictionaryEntry: { ...(content.dictionaryEntry || { headword: '', pronunciation: '', definitions: [] }), partOfSpeech: e.target.value },
                    })
                  }
                  placeholder="noun / verb / adj"
                />
              </div>
              <div>
                <label className={labelCls}>Definitions (one per line)</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={(content.dictionaryEntry?.definitions || []).join('\n')}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      dictionaryEntry: {
                        ...(content.dictionaryEntry || { headword: '', pronunciation: '', partOfSpeech: '' }),
                        definitions: e.target.value.split('\n'),
                      },
                    })
                  }
                />
              </div>
              <input
                className={inputCls}
                value={content.dictionaryEntry?.example || ''}
                onChange={(e) =>
                  onChange({
                    ...content,
                    dictionaryEntry: { ...(content.dictionaryEntry || { headword: '', pronunciation: '', partOfSpeech: '', definitions: [] }), example: e.target.value },
                  })
                }
                placeholder="Optional example sentence..."
              />
            </div>
          )}

          {/* Match Part-A & Part-B */}
          {showMatch && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className={labelCls}>Match Pairs (Part-A & Part-B)</label>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...content,
                      matchPairs: [...(content.matchPairs || []), { left: 'Item', right: 'Match' }],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Row
                </button>
              </div>
              {(content.matchPairs || []).map((pair, pi) => (
                <div key={pi} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 w-6">
                    {['i', 'ii', 'iii', 'iv', 'v', 'vi'][pi] || pi + 1})
                  </span>
                  <input
                    className={inputCls}
                    value={pair.left}
                    onChange={(e) => {
                      const copy = [...(content.matchPairs || [])];
                      copy[pi] = { ...copy[pi], left: e.target.value };
                      onChange({ ...content, matchPairs: copy });
                    }}
                    placeholder="Part A item"
                  />
                  <span className="text-xs font-bold text-slate-500">({String.fromCharCode(97 + pi)})</span>
                  <input
                    className={inputCls}
                    value={pair.right}
                    onChange={(e) => {
                      const copy = [...(content.matchPairs || [])];
                      copy[pi] = { ...copy[pi], right: e.target.value };
                      onChange({ ...content, matchPairs: copy });
                    }}
                    placeholder="Part B match"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...content,
                        matchPairs: (content.matchPairs || []).filter((_, i) => i !== pi),
                      })
                    }
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Sub-Questions / MCQs / Paired Grammar Items */}
          {showSubQuestions && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className={labelCls}>Sub-Questions / Items</label>
                <button
                  type="button"
                  onClick={() => {
                    const existing = content.subQuestions || [];
                    const nextNum = (slot.qStart || 1) + existing.length;
                    onChange({
                      ...content,
                      subQuestions: [...existing, { label: `${nextNum}.`, text: '' }],
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Item
                </button>
              </div>
              {(content.subQuestions || []).map((sq, sqi) => (
                <div key={sqi} className="rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      className={`${inputCls} w-16 font-bold text-center`}
                      value={sq.label}
                      onChange={(e) => {
                        const copy = [...(content.subQuestions || [])];
                        copy[sqi] = { ...copy[sqi], label: e.target.value };
                        onChange({ ...content, subQuestions: copy });
                      }}
                    />
                    <input
                      className={`${inputCls} flex-1`}
                      value={sq.text}
                      onChange={(e) => {
                        const copy = [...(content.subQuestions || [])];
                        copy[sqi] = { ...copy[sqi], text: e.target.value };
                        onChange({ ...content, subQuestions: copy });
                      }}
                      placeholder="Question text..."
                    />
                    {!sq.options && (
                      <button
                        type="button"
                        onClick={() => {
                          const copy = [...(content.subQuestions || [])];
                          copy[sqi] = { ...copy[sqi], options: ['Option A', 'Option B', 'Option C'] };
                          onChange({ ...content, subQuestions: copy });
                        }}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-600 hover:text-indigo-700 cursor-pointer shrink-0"
                        title="Add MCQ options"
                      >
                        +MCQ
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...content,
                          subQuestions: (content.subQuestions || []).filter((_, i) => i !== sqi),
                        })
                      }
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {Array.isArray(sq.options) && (
                    <div className="pl-16 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {sq.options.map((opt, oi) => (
                        <input
                          key={oi}
                          className={inputCls}
                          value={opt}
                          onChange={(e) => {
                            const copy = [...(content.subQuestions || [])];
                            const nextOpts = [...(copy[sqi].options || [])];
                            nextOpts[oi] = e.target.value;
                            copy[sqi] = { ...copy[sqi], options: nextOpts };
                            onChange({ ...content, subQuestions: copy });
                          }}
                          placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Internal OR Choice (Section C / Long Essay OR) */}
          {showOrChoice && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                <label className={labelCls}>Internal Choice A ({slot.choiceLabels?.[0] || 'A)'})</label>
                <input
                  className={`${inputCls} font-bold`}
                  value={content.choiceA?.heading ?? slot.choiceLabels?.[0] ?? 'A)'}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      choiceA: { ...(content.choiceA || { body: '' }), heading: e.target.value },
                    })
                  }
                  placeholder="Label e.g. A) Conversation"
                />
                <textarea
                  rows={3}
                  className={inputCls}
                  value={content.choiceA?.body || ''}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      choiceA: { ...(content.choiceA || {}), body: e.target.value },
                    })
                  }
                  placeholder="Write Choice A full prompt..."
                />
              </div>

              <div className="text-center text-[11px] font-black tracking-widest text-indigo-700">— (OR) —</div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                <label className={labelCls}>Internal Choice B ({slot.choiceLabels?.[1] || 'B)'})</label>
                <input
                  className={`${inputCls} font-bold`}
                  value={content.choiceB?.heading ?? slot.choiceLabels?.[1] ?? 'B)'}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      choiceB: { ...(content.choiceB || { body: '' }), heading: e.target.value },
                    })
                  }
                  placeholder="Label e.g. B) Diary Entry"
                />
                <textarea
                  rows={3}
                  className={inputCls}
                  value={content.choiceB?.body || ''}
                  onChange={(e) =>
                    onChange({
                      ...content,
                      choiceB: { ...(content.choiceB || {}), body: e.target.value },
                    })
                  }
                  placeholder="Write Choice B full prompt..."
                />
                <ChartConfigEditor
                  chart={content.choiceB?.chart || { kind: 'NONE' }}
                  onChange={(nextChart) =>
                    onChange({
                      ...content,
                      choiceB: { ...(content.choiceB || { body: '' }), chart: nextChart },
                    })
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BoardSlotEditorCard;

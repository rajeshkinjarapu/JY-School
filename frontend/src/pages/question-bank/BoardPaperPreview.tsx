import React, { useMemo, useState } from 'react';
import { Printer, FileDown, Building2, Award } from 'lucide-react';
import { MathText } from '../../components/MathText';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';
import type { BlueprintSection, BlueprintSlot } from './blueprintTypes';
import { computeSectionMarks, formatSlotRange } from './blueprintTypes';
import { BoardChartSvg } from './BoardChartSvg';
import type { PaperMetaPayload, SlotChartConfig, SlotContent } from './boardSlotTypes';
import { createStarterSlotContent } from './boardSlotTypes';

export interface BoardPaperPreviewProps {
  title: string;
  className?: string;
  subjectName?: string;
  totalMarks: number;
  duration: number;
  instructions?: string;
  paperCode?: string;
  schoolName?: string;
  schoolSubtitle?: string;
  schoolAddress?: string;
  logoUrl?: string;
  paperMeta: PaperMetaPayload;
  showPrintButton?: boolean;
}

const FormattedText: React.FC<{ text?: string | null; className?: string }> = ({ text, className }) => {
  if (!text) return null;
  const normalized = text.replace(/<u>(.*?)<\/u>/gi, '__$1__');
  const parts = normalized.split(/(__[^_]+__)/g);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('__') && part.endsWith('__') && part.length > 4) {
          const inner = part.slice(2, -2);
          return (
            <span key={idx} className="underline decoration-1 underline-offset-2 font-bold">
              {inner}
            </span>
          );
        }
        return <MathText key={idx} text={part} />;
      })}
    </span>
  );
};

const formatDurationDisplay = (minutes: number, fallbackLabel?: string): string => {
  if (fallbackLabel) return fallbackLabel;
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}.${String(m).padStart(2, '0')} Hours`;
  if (h) return `${h} Hours`;
  return `${m} Min`;
};

const escHtml = (s: any) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const formatInlineForDocx = (s: any) =>
  escHtml(s).replace(/__([^_]+)__/g, '<u><b>$1</b></u>').replace(/\n/g, '<br/>');

const chartToDocxHtml = (chart?: SlotChartConfig | null): string => {
  if (!chart || chart.kind === 'NONE') return '';
  if (chart.kind === 'IMAGE' && chart.imageUrl) {
    return `<p style="margin:6px 0;text-align:center;"><i>[Diagram: ${escHtml(chart.title || 'Attached Image')}]</i></p>`;
  }
  if (chart.kind === 'TABLE' && (chart.tableHeaders?.length || chart.tableRows?.length)) {
    const ths = (chart.tableHeaders || [])
      .map((h) => `<th style="border:1px solid #000;padding:4px 8px;background:#f3f4f6;">${escHtml(h)}</th>`)
      .join('');
    const trs = (chart.tableRows || [])
      .map(
        (r) =>
          `<tr>${r.map((c) => `<td style="border:1px solid #000;padding:4px 8px;">${escHtml(c)}</td>`).join('')}</tr>`,
      )
      .join('');
    return `${chart.title ? `<p style="font-weight:bold;text-align:center;margin:4px 0;">${escHtml(chart.title)}</p>` : ''}<table style="width:90%;margin:4px auto;border-collapse:collapse;font-size:10pt;">${ths ? `<thead><tr>${ths}</tr></thead>` : ''}<tbody>${trs}</tbody></table>`;
  }
  if ((chart.kind === 'PIE' || chart.kind === 'BAR') && chart.items?.length) {
    const rows = chart.items
      .map(
        (it) =>
          `<tr><td style="border:1px solid #000;padding:4px 8px;">${escHtml(it.label)}</td><td style="border:1px solid #000;padding:4px 8px;text-align:right;">${escHtml(it.value)}</td></tr>`,
      )
      .join('');
    return `<p style="font-weight:bold;margin:4px 0;">[${chart.kind} CHART${chart.title ? `: ${escHtml(chart.title)}` : ''}]</p><table style="width:75%;margin:4px auto;border-collapse:collapse;font-size:10pt;"><tbody>${rows}</tbody></table>`;
  }
  if (chart.kind === 'TREE') {
    const branches = (chart.treeBranches || [])
      .map((b) => `<li><b>${escHtml(b.label)}:</b> ${(b.children || []).map(escHtml).join(', ')}</li>`)
      .join('');
    return `<div style="border:1px solid #000;padding:6px 10px;margin:6px 0;"><p style="margin:0;font-weight:bold;">[TREE DIAGRAM] ${escHtml(chart.treeRoot || chart.title || '')}</p><ul style="margin:4px 0 0 18px;">${branches}</ul></div>`;
  }
  return '';
};

export const BoardPaperPreview: React.FC<BoardPaperPreviewProps> = ({
  title,
  className,
  subjectName,
  totalMarks,
  duration,
  instructions,
  paperCode,
  schoolName,
  schoolSubtitle,
  schoolAddress,
  logoUrl,
  paperMeta,
  showPrintButton = true,
}) => {
  let storedBranding: any = {};
  try {
    const raw = localStorage.getItem('jy_academic_paper_branding');
    if (raw) storedBranding = JSON.parse(raw);
  } catch {}
  const fallbackBrand = getSchoolBranding();

  const resolvedSchool = schoolName || storedBranding.schoolName || fallbackBrand.schoolName || SCHOOL_NAME;
  const resolvedSubtitle = schoolSubtitle || storedBranding.schoolSubtitle || fallbackBrand.tagline || '';
  const resolvedAddress = schoolAddress || storedBranding.schoolAddress || fallbackBrand.address || '';
  const resolvedLogo = logoUrl || storedBranding.logoUrl || fallbackBrand.logoUrl || '';

  const headerCfg = paperMeta.headerConfig || {};
  const [headerOverride, setHeaderOverride] = useState<'BOARD_SSC' | 'SCHOOL_HEADER'>(
    headerCfg.headerStyle === 'SCHOOL_HEADER' ? 'SCHOOL_HEADER' : 'BOARD_SSC',
  );

  const sections: BlueprintSection[] = useMemo(
    () => (Array.isArray(paperMeta.templateSections) ? paperMeta.templateSections : []),
    [paperMeta.templateSections],
  );
  const slotContents = useMemo(() => paperMeta.slotContents || {}, [paperMeta.slotContents]);

  const instructionList = useMemo(
    () =>
      (instructions || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [instructions],
  );

  const getSlotData = (slot: BlueprintSlot): SlotContent => {
    const saved = slotContents[slot.id];
    return saved || createStarterSlotContent(slot);
  };

  const handlePrintPaper = () => {
    const el = document.getElementById('board-paper-print-area');
    if (!el) {
      window.print();
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((s) => s.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escHtml(title || 'Question Paper')}</title>
    ${styles}
    <style>
      @page { size: A4 portrait; margin: 11mm 12mm; }
      html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; width: 210mm !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      #board-paper-print-area { box-shadow: none !important; border: none !important; max-width: 100% !important; width: 100% !important; margin: 0 !important; padding: 0 !important; }
      .board-slot-avoid { break-inside: avoid; page-break-inside: avoid; }
    </style>
  </head>
  <body>${el.outerHTML}</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1500);
    }, 450);
  };

  const handleDownloadDocx = () => {
    const timeStr = formatDurationDisplay(duration, headerCfg.timeDisplay);
    const classStr = headerCfg.classDisplay || (className ? `CLASS : ${className.toUpperCase()}` : '');
    const subjectTitle = headerCfg.paperTitle || subjectName || title;

    const headerHtml =
      headerOverride === 'SCHOOL_HEADER'
        ? `<div style="text-align:center;margin-bottom:6px;">
             <div style="font-size:18pt;font-weight:bold;">${escHtml(resolvedSchool)}</div>
             ${resolvedSubtitle ? `<div style="font-size:10pt;">${escHtml(resolvedSubtitle)}</div>` : ''}
             ${resolvedAddress ? `<div style="font-size:9pt;">${escHtml(resolvedAddress)}</div>` : ''}
             <div style="font-size:13pt;font-weight:bold;text-decoration:underline;margin-top:6px;">${escHtml(title)}</div>
           </div>`
        : `<div style="text-align:center;margin-bottom:6px;">
             <div style="font-size:12pt;font-weight:bold;letter-spacing:0.5px;">${escHtml(headerCfg.examHeading || title)}</div>
             <div style="font-size:14pt;font-weight:bold;text-decoration:underline;margin-top:2px;">${escHtml(subjectTitle)}</div>
           </div>`;

    const metaRowHtml = `<table style="width:100%;border-top:1.5px solid #000;border-bottom:1.5px solid #000;border-collapse:collapse;font-size:10.5pt;font-weight:bold;margin:6px 0;">
      <tr>
        <td style="padding:4px 0;text-align:left;">${escHtml(classStr)}</td>
        <td style="padding:4px 0;text-align:center;">Time : ${escHtml(timeStr)}</td>
        <td style="padding:4px 0;text-align:right;">Max. Marks : ${escHtml(totalMarks)}${paperCode ? ` | ${escHtml(paperCode)}` : ''}</td>
      </tr>
    </table>`;

    const instrHtml = instructionList.length
      ? `<div style="border:1px solid #000;padding:6px 10px;margin:8px 0;font-size:10pt;">
           <b>Instructions:</b>
           <ol style="margin:4px 0 0 18px;">${instructionList.map((l) => `<li>${escHtml(l)}</li>`).join('')}</ol>
         </div>`
      : '';

    const sectionsHtml = sections
      .map((sec) => {
        const secMarks = computeSectionMarks(sec);
        const slotsHtml = (sec.slots || [])
          .map((sl) => {
            const data = getSlotData(sl);
            const parts: string[] = [];
            parts.push(
              `<p style="margin:8px 0 4px 0;"><b>${escHtml(formatSlotRange(sl))}.</b> ${formatInlineForDocx(data.prompt || sl.promptRule)} <span style="float:right;font-weight:bold;">[${escHtml(sl.marksLabel || `${sl.totalMarks}M`)}]</span></p>`,
            );
            if (data.wordBox && data.wordBox.length > 0) {
              parts.push(
                `<div style="border:1px solid #000;padding:4px 8px;margin:4px 0;text-align:center;font-weight:bold;">${data.wordBox.map(escHtml).join(' &nbsp;&nbsp;|&nbsp;&nbsp; ')}</div>`,
              );
            }
            if (data.passageOrPoem && sl.slotType !== 'CREATIVE_OR_CHOICE') {
              parts.push(`<div style="margin:4px 0 6px 16px;">${formatInlineForDocx(data.passageOrPoem)}</div>`);
            }
            if (data.chart) parts.push(chartToDocxHtml(data.chart));
            if (data.dictionaryEntry) {
              const d = data.dictionaryEntry;
              parts.push(
                `<div style="border:2px solid #000;padding:6px 10px;margin:6px 16px;">
                  <b>${escHtml(d.headword)}</b> ${escHtml(d.pronunciation)} <i>(${escHtml(d.partOfSpeech)})</i><br/>
                  ${(d.definitions || []).map((df, i) => `${i + 1}. ${escHtml(df)}`).join('<br/>')}
                  ${d.example ? `<br/><i>Ex: ${escHtml(d.example)}</i>` : ''}
                </div>`,
              );
            }
            if (data.jumbledSentences?.length) {
              data.jumbledSentences.forEach((j) =>
                parts.push(`<p style="margin:2px 0 2px 20px;"><b>(${escHtml(j.label)})</b> ${escHtml(j.text)}</p>`),
              );
            }
            if (data.matchPairs?.length) {
              const rows = data.matchPairs
                .map(
                  (r, i) =>
                    `<tr><td style="padding:2px 8px;">${i + 1}. ${escHtml(r.left)}</td><td style="padding:2px 8px;">${String.fromCharCode(97 + i)}) ${escHtml(r.right)}</td></tr>`,
                )
                .join('');
              parts.push(`<table style="margin:4px 0 6px 20px;border-collapse:collapse;font-size:10.5pt;"><tr><th>Part - A</th><th>Part - B</th></tr>${rows}</table>`);
            }
            if (data.subQuestions?.length) {
              data.subQuestions.forEach((sq) => {
                parts.push(`<p style="margin:3px 0 2px 18px;"><b>${escHtml(sq.label)}</b> ${formatInlineForDocx(sq.text)}</p>`);
                if (sq.options?.length) {
                  parts.push(
                    `<p style="margin:1px 0 3px 32px;">${sq.options
                      .map((o, oi) => `(${String.fromCharCode(65 + oi)}) ${escHtml(o)}`)
                      .join(' &nbsp;&nbsp;&nbsp; ')}</p>`,
                  );
                }
              });
            }
            if (sl.slotType === 'CREATIVE_OR_CHOICE' || sl.hasInternalChoice) {
              parts.push(
                `<div style="margin:4px 0 4px 16px;"><b>${escHtml(data.choiceA?.heading || 'A)')}</b> ${formatInlineForDocx(data.choiceA?.body || '')}</div>`,
              );
              parts.push(`<p style="text-align:center;font-weight:bold;margin:4px 0;">(OR)</p>`);
              parts.push(
                `<div style="margin:4px 0 4px 16px;"><b>${escHtml(data.choiceB?.heading || 'B)')}</b> ${formatInlineForDocx(data.choiceB?.body || '')}${chartToDocxHtml(data.choiceB?.chart)}</div>`,
              );
            }
            return parts.join('');
          })
          .join('');

        return `<div style="margin-top:12px;">
          <p style="text-align:center;font-weight:bold;font-size:12pt;text-decoration:underline;margin:10px 0 4px 0;">${escHtml(sec.name)}${sec.subtitle ? ` : ${escHtml(sec.subtitle)}` : ''} (${secMarks} Marks)</p>
          ${sec.sectionNote ? `<p style="font-style:italic;font-size:10pt;margin:2px 0 6px 0;">${escHtml(sec.sectionNote)}</p>` : ''}
          ${slotsHtml}
        </div>`;
      })
      .join('');

    const html = `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escHtml(title || 'Academic Paper')}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { font-family: 'Times New Roman', serif; font-size: 11pt; color: #000; line-height: 1.45; }
  </style>
</head>
<body>
  ${headerHtml}
  ${metaRowHtml}
  ${instrHtml}
  ${sectionsHtml}
</body>
</html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'Board-Model-Paper').replace(/[^\w\-]+/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderSlot = (slot: BlueprintSlot) => {
    const data = getSlotData(slot);
    const isShortSlot =
      slot.slotType !== 'PASSAGE_MIXED' &&
      slot.slotType !== 'PASSAGE_MCQ' &&
      slot.slotType !== 'OBJECTIVE_MIXED' &&
      slot.slotType !== 'VSA_SERIES' &&
      slot.slotType !== 'SA_SERIES';

    return (
      <div key={slot.id} className={`py-2.5 border-b border-dotted border-slate-300 last:border-b-0 ${isShortSlot ? 'board-slot-avoid' : ''}`}>
        {/* Slot Prompt + Right Marks */}
        <div className="flex items-start justify-between gap-4">
          <div className="text-[13.5px] leading-snug text-black">
            <span className="font-bold mr-1.5">{formatSlotRange(slot)}.</span>
            <FormattedText text={data.prompt || slot.promptRule} />
          </div>
          <span className="shrink-0 font-bold text-[12.5px] text-black whitespace-nowrap">
            {slot.marksLabel || `${slot.totalMarks}M`}
          </span>
        </div>

        {/* Synonyms Word Box (Q.27) */}
        {Array.isArray(data.wordBox) && data.wordBox.length > 0 && (
          <div className="my-2 ml-6 mr-12 border border-black px-3 py-1.5 bg-slate-50/40 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] font-bold">
            {data.wordBox.map((w, wi) => (
              <span key={wi}>{w}</span>
            ))}
          </div>
        )}

        {/* Passage / Stanza / Editing Paragraph */}
        {data.passageOrPoem && slot.slotType !== 'CREATIVE_OR_CHOICE' && (
          <div
            className={`mt-2 ml-6 text-[13.5px] leading-relaxed text-black whitespace-pre-line ${
              slot.slotType === 'POEM_MIXED'
                ? 'pl-4 border-l-2 border-slate-500 italic font-medium'
                : 'text-justify'
            }`}
          >
            <FormattedText text={data.passageOrPoem} />
          </div>
        )}

        {/* Visual Chart / Tree / Bar / Pie / Table (Q.16) */}
        {data.chart && data.chart.kind !== 'NONE' && (
          <div className="mt-2 ml-6">
            <BoardChartSvg chart={data.chart} printFriendly />
          </div>
        )}

        {/* Dictionary Entry Double Box (Q.32) */}
        {data.dictionaryEntry && (
          <div className="my-2.5 ml-6 mr-6 border-2 border-black p-3 bg-white text-[13px] leading-snug">
            <div className="flex flex-wrap items-baseline gap-2 mb-1">
              <span className="font-black text-[14.5px]">{data.dictionaryEntry.headword}</span>
              {data.dictionaryEntry.pronunciation && (
                <span className="text-slate-700 font-medium">{data.dictionaryEntry.pronunciation}</span>
              )}
              {data.dictionaryEntry.partOfSpeech && (
                <span className="italic font-semibold text-slate-800">({data.dictionaryEntry.partOfSpeech})</span>
              )}
            </div>
            <div className="space-y-0.5 pl-2">
              {(data.dictionaryEntry.definitions || []).map((def, di) => (
                <div key={di}>
                  <span className="font-bold mr-1">{di + 1}.</span>
                  {def}
                </div>
              ))}
            </div>
            {data.dictionaryEntry.example && (
              <div className="mt-1 pl-2 italic text-slate-800">Ex: {data.dictionaryEntry.example}</div>
            )}
          </div>
        )}

        {/* Jumbled Sentences (Q.17) */}
        {Array.isArray(data.jumbledSentences) && data.jumbledSentences.length > 0 && (
          <div className="mt-2 ml-6 space-y-1 text-[13px]">
            {data.jumbledSentences.map((js, ji) => (
              <div key={ji} className="flex items-start gap-2">
                <span className="font-bold shrink-0">({js.label})</span>
                <span>
                  <FormattedText text={js.text} />
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Match Part-A / Part-B (Q.34) */}
        {Array.isArray(data.matchPairs) && data.matchPairs.length > 0 && (
          <div className="mt-2 ml-6 mr-8">
            <table className="w-full max-w-xl border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-black">
                  <th className="py-1 px-2 text-left font-bold w-1/2">Part - A</th>
                  <th className="py-1 px-2 text-left font-bold w-1/2">Part - B</th>
                </tr>
              </thead>
              <tbody>
                {data.matchPairs.map((pair, pi) => (
                  <tr key={pi}>
                    <td className="py-1 px-2">
                      <span className="font-bold mr-1.5">
                        {['i', 'ii', 'iii', 'iv', 'v', 'vi'][pi] || pi + 1})
                      </span>
                      {pair.left}
                    </td>
                    <td className="py-1 px-2">
                      <span className="font-bold mr-1.5">({String.fromCharCode(97 + pi)})</span>
                      {pair.right}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Sub-Questions / MCQs / Paired Grammar Items */}
        {Array.isArray(data.subQuestions) && data.subQuestions.length > 0 && (
          <div className="mt-2 ml-6 space-y-1.5 text-[13.5px]">
            {data.subQuestions.map((sq, sqi) => (
              <div key={sqi}>
                <div className="flex items-start gap-1.5">
                  <span className="font-bold shrink-0">{sq.label}</span>
                  <div className="flex-1">
                    <FormattedText text={sq.text} />
                    {Array.isArray(sq.options) && sq.options.length > 0 && (
                      <div className="mt-0.5 ml-2 flex flex-wrap gap-x-6 gap-y-0.5 text-[13px]">
                        {sq.options.map((opt, oi) => (
                          <span key={oi}>
                            <span className="font-semibold">({String.fromCharCode(65 + oi)})</span>{' '}
                            <FormattedText text={opt} />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Editing Helper Line for PARAGRAPH_EDIT_ABCD (Q.22) */}
        {slot.slotType === 'PARAGRAPH_EDIT_ABCD' && (
          <div className="mt-2 ml-6 text-[12.5px] font-semibold text-slate-800 flex flex-wrap gap-x-6 gap-y-1">
            <span>a) ______________</span>
            <span>b) ______________</span>
            <span>c) ______________</span>
            <span>d) ______________</span>
          </div>
        )}

        {/* Internal Choice (Section C Q.35-37 / Maths-Science Long OR) */}
        {(slot.slotType === 'CREATIVE_OR_CHOICE' || slot.hasInternalChoice) && (
          <div className="mt-2 ml-6 space-y-2 text-[13.5px]">
            <div>
              <span className="font-bold mr-1.5">{data.choiceA?.heading || slot.choiceLabels?.[0] || 'A)'}</span>
              <span className="whitespace-pre-line">
                <FormattedText text={data.choiceA?.body || ''} />
              </span>
            </div>

            <div className="text-center font-black text-xs tracking-widest py-0.5">(OR)</div>

            <div>
              <span className="font-bold mr-1.5">{data.choiceB?.heading || slot.choiceLabels?.[1] || 'B)'}</span>
              <span className="whitespace-pre-line">
                <FormattedText text={data.choiceB?.body || ''} />
              </span>
              {data.choiceB?.chart && data.choiceB.chart.kind !== 'NONE' && (
                <div className="mt-2">
                  <BoardChartSvg chart={data.choiceB.chart} printFriendly />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full">
      {showPrintButton && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 print:hidden">
          <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setHeaderOverride('BOARD_SSC')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                headerOverride === 'BOARD_SSC' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Award className="w-3.5 h-3.5" /> Board Model Header
            </button>
            <button
              type="button"
              onClick={() => setHeaderOverride('SCHOOL_HEADER')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                headerOverride === 'SCHOOL_HEADER' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" /> School Header
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleDownloadDocx}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-indigo-200 text-indigo-700 font-bold text-sm shadow-sm hover:bg-indigo-50 cursor-pointer"
            >
              <FileDown className="w-4 h-4" /> Download DOCX
            </button>
            <button
              type="button"
              onClick={handlePrintPaper}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold text-sm shadow-md hover:shadow-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
          </div>
        </div>
      )}

      {/* A4 Exam Paper Canvas */}
      <div
        id="board-paper-print-area"
        className="w-full max-w-[210mm] mx-auto bg-white text-black px-7 py-6 sm:px-10 sm:py-8 shadow-lg border border-slate-200 print:shadow-none print:border-0"
        style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
      >
        {/* Header */}
        {headerOverride === 'SCHOOL_HEADER' ? (
          <div className="border-b-2 border-black pb-2.5 mb-3">
            <div className="flex items-center gap-4">
              {resolvedLogo && (
                <img
                  src={resolvedLogo}
                  alt="School Logo"
                  className="w-16 h-16 object-contain shrink-0"
                />
              )}
              <div className="flex-1 text-center">
                <div className="text-xl font-black uppercase tracking-wide">{resolvedSchool}</div>
                {resolvedSubtitle && <div className="text-xs font-bold">{resolvedSubtitle}</div>}
                {resolvedAddress && <div className="text-[11px]">{resolvedAddress}</div>}
              </div>
              {paperCode && (
                <div className="border border-black px-2 py-0.5 text-xs font-black shrink-0">{paperCode}</div>
              )}
            </div>
            <div className="text-center mt-2">
              <div className="text-[15px] font-black uppercase underline underline-offset-4">{title}</div>
            </div>
          </div>
        ) : (
          <div className="mb-2.5 text-center relative">
            {paperCode && (
              <div className="absolute right-0 top-0 border border-black px-2 py-0.5 text-[11px] font-black">
                {paperCode}
              </div>
            )}
            <div className="text-[13px] font-black uppercase tracking-wider">
              {headerCfg.examHeading || title}
            </div>
            <div className="text-[17px] font-black uppercase tracking-wide underline underline-offset-4 mt-0.5">
              {headerCfg.paperTitle || subjectName || title}
            </div>
          </div>
        )}

        {/* Class / Time / Max Marks Strip */}
        <div className="border-y-2 border-black py-1.5 px-1 flex flex-wrap items-center justify-between text-[13px] font-black mb-3">
          <span>{headerCfg.classDisplay || (className ? `CLASS : ${className.toUpperCase()}` : 'CLASS : —')}</span>
          <span>Time : {formatDurationDisplay(duration, headerCfg.timeDisplay)}</span>
          <span>Max. Marks : {totalMarks}</span>
        </div>

        {/* General Instructions */}
        {instructionList.length > 0 && (
          <div className="border border-black px-3.5 py-2 mb-4 text-[12.5px]">
            <div className="font-black uppercase underline mb-1 text-[12px]">Instructions :</div>
            <ol className="list-decimal pl-5 space-y-0.5">
              {instructionList.map((inst, i) => (
                <li key={i}>{inst}</li>
              ))}
            </ol>
          </div>
        )}

        {/* Sections & Slots */}
        <div className="space-y-4">
          {sections.map((sec) => {
            const secMarks = computeSectionMarks(sec);
            return (
              <div key={sec.id} className="pt-1">
                <div className="flex items-baseline justify-between border-b-2 border-black pb-1 mb-1.5">
                  <div className="w-20 shrink-0" />
                  <div className="text-center flex-1">
                    <span className="text-[14.5px] font-black uppercase tracking-wide">
                      {sec.name}
                      {sec.subtitle ? ` : ${sec.subtitle}` : ''}
                    </span>
                  </div>
                  <div className="w-20 text-right font-black text-[13px] shrink-0">[{secMarks} Marks]</div>
                </div>

                {sec.sectionNote && (
                  <div className="text-[12.5px] italic font-semibold mb-2 text-black">{sec.sectionNote}</div>
                )}

                <div>{(sec.slots || []).map((sl) => renderSlot(sl))}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BoardPaperPreview;

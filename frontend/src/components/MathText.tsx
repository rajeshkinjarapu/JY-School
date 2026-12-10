import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

// Balance braces in math strings so KaTeX doesn't crash on bad AI output
const balanceMath = (math: string) => {
  let m = math.trim();
  if (m.endsWith('\\')) m = m.slice(0, -1);

  let unescapedOpen = 0, unescapedClose = 0;
  let escapedOpen = 0, escapedClose = 0;

  for (let i = 0; i < m.length; i++) {
    if (m[i] === '\\') {
      if (m[i + 1] === '{') escapedOpen++;
      else if (m[i + 1] === '}') escapedClose++;
      i++;
    } else if (m[i] === '{') unescapedOpen++;
    else if (m[i] === '}') unescapedClose++;
  }

  if (escapedOpen > escapedClose) m = m + '\\}'.repeat(escapedOpen - escapedClose);
  else if (escapedClose > escapedOpen) m = '\\{'.repeat(escapedClose - escapedOpen) + m;

  if (unescapedOpen > unescapedClose) m = m + '}'.repeat(unescapedOpen - unescapedClose);
  else if (unescapedClose > unescapedOpen) m = '{'.repeat(unescapedClose - unescapedOpen) + m;

  return m;
};

const renderInline = (math: string): string => {
  try {
    return katex.renderToString(balanceMath(math), { displayMode: false, throwOnError: false });
  } catch {
    return math;
  }
};

const renderMath = (text: string): string => {
  if (!text) return '';
  try {
    let normalized = text.replace(/\\\(/g, '$').replace(/\\\)/g, '$');
    normalized = normalized.replace(/\\\[/g, '$$').replace(/\\\]/g, '$$');

    // Auto-balance single $ line-by-line
    const balancedLines = normalized.split('\n').map((line) => {
      const withoutDouble = line.replace(/\$\$[\s\S]*?\$\$/g, '');
      const dollars = (withoutDouble.match(/(?<!\\)\$/g) || []).length;
      return dollars % 2 !== 0 ? line + '$' : line;
    });
    normalized = balancedLines.join('\n');

    // Display math $$...$$
    const parts = normalized.split(/(\$\$[\s\S]*?\$\$)/g);
    return parts
      .map((part) => {
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const math = balanceMath(part.slice(2, -2));
          try {
            return katex.renderToString(math, { displayMode: true, throwOnError: false });
          } catch {
            return part;
          }
        }
        // Inline math $...$
        return part
          .split(/(\$[\s\S]*?\$)/g)
          .map((inlinePart) => {
            if (inlinePart.startsWith('$') && inlinePart.endsWith('$') && inlinePart.length > 1) {
              return renderInline(inlinePart.slice(1, -1));
            }
            // Auto-render bare LaTeX like \sqrt{2}, \frac{a}{b}
            if (/\\(?:sqrt|frac|vec|hat|mathbf|mathrm|text|operatorname|alpha|beta|theta|pi|times|pm|le|ge|in|ln|log|sin|cos|tan|cot|sec|csc|dots|cdots|ldots|Delta|neq|ne)\b/.test(inlinePart)) {
              return inlinePart.replace(/(\\(?:sqrt|frac|vec|hat|mathbf|mathrm|text|operatorname)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\[a-zA-Z]+(?:\^\{[^{}]*\}|_\{[^{}]*\})*)/g, (m) => renderInline(m));
            }
            return inlinePart;
          })
          .join('');
      })
      .join('');
  } catch {
    return text.replace(/\n/g, '<br/>');
  }
};

export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  if (!text) return null;
  const html = renderMath(text);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html.replace(/\n/g, '<br/>') }} />;
};

export { renderMath };
export default MathText;

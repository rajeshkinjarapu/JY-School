const replaceKeepCase = (input: string, pattern: RegExp, word: string) =>
  input.replace(pattern, (match) =>
    match === match.toUpperCase() ? word.toUpperCase() : word
  );

export const formatExamOptionLabel = (name: string): string => {
  if (!name) return '';
  let out = name;
  out = replaceKeepCase(out, /Model Examination/gi, 'Model Exam');
  out = replaceKeepCase(out, /Examination/gi, 'Exam');
  out = replaceKeepCase(out, /Grand Test/gi, 'GT');
  return out.replace(/\s+-\s+/g, ' - ');
};

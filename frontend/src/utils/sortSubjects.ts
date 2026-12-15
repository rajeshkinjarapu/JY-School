export const getSubjectOrderIndex = (name?: string | null): number => {
  if (!name) return 99;
  const lower = name.toLowerCase().trim();

  // Languages first
  if (lower.includes('telugu') || lower === 'tel') return 1;
  if (lower.includes('hindi') || lower === 'hin') return 2;
  if (lower.includes('sanskrit')) return 2.5;
  if (lower.includes('english') || lower === 'eng') return 3;

  // Core Maths & Sciences
  if (lower.includes('math') || lower === 'mat') return 4;
  if (lower.includes('evs') || lower.includes('environmental')) return 5;
  if (lower.includes('physical education') || lower === 'pt' || lower === 'p.t' || lower.includes('sports') || lower.includes('games')) return 15;
  if (lower.includes('phys') || lower.includes('physical science')) return 7;
  if (lower.includes('chem')) return 8;
  if (lower.includes('bio') || lower.includes('botany') || lower.includes('zoology')) return 9;
  if (lower.includes('science') || lower === 'sci' || lower === 'gs') return 6;

  // Social & Humanities
  if (lower.includes('social') || lower === 'soc' || lower.includes('history') || lower.includes('geography') || lower.includes('civics')) return 10;

  // Additional / Co-curricular
  if (lower.includes('comp') || lower === 'cs' || lower === 'it') return 11;
  if (lower.includes('general knowledge') || lower === 'gk' || lower === 'g.k') return 12;
  if (lower.includes('moral') || lower.includes('value')) return 13;
  if (lower.includes('draw') || lower.includes('art') || lower.includes('craft')) return 14;

  return 99;
};

export const compareSubjects = (nameA?: string | null, nameB?: string | null): number => {
  const idxA = getSubjectOrderIndex(nameA);
  const idxB = getSubjectOrderIndex(nameB);
  if (idxA !== idxB) return idxA - idxB;
  return (nameA || '').localeCompare(nameB || '', undefined, { numeric: true, sensitivity: 'base' });
};

export const sortSubjects = <T extends { name?: string | null; subjectName?: string | null } | string>(subjects: T[]): T[] => {
  if (!Array.isArray(subjects)) return [];
  return [...subjects].sort((a, b) => {
    const nameA = typeof a === 'string' ? a : (a?.name ?? a?.subjectName ?? '');
    const nameB = typeof b === 'string' ? b : (b?.name ?? b?.subjectName ?? '');
    return compareSubjects(nameA, nameB);
  });
};

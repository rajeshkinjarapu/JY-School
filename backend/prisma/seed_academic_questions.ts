import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedQuestionSpec {
  subjectKeyword: string;
  preferredClasses: string[];
  examType: 'SA_1' | 'FA_1' | 'SA_2' | 'FA_2' | 'UNIT' | 'STATE_BOARD' | 'MODEL' | 'CUSTOM';
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  type:
    | 'MCQ'
    | 'VSA_2M'
    | 'SA_4M'
    | 'LA_8M'
    | 'ASSERTION_REASON'
    | 'MATCH'
    | 'FILL_BLANKS'
    | 'PASSAGE'
    | 'DIAGRAM'
    | 'DESCRIPTIVE';
  marks: number;
  chapter: string;
  topic: string;
  questionText: string;
  options?: string[];
  correctAnswer?: string;
  assertion?: string;
  reason?: string;
  matchRows?: { left: string; right: string }[];
  passageText?: string;
  solution?: string;
  tags: string;
}

const SAMPLE_QUESTIONS: SeedQuestionSpec[] = [
  // ── 1. MCQ (1M) across subjects & exam types ──
  {
    subjectKeyword: 'math',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'STATE_BOARD',
    difficulty: 'EASY',
    type: 'MCQ',
    marks: 1,
    chapter: 'Quadratic Equations',
    topic: 'Discriminant & Roots',
    questionText: 'If the quadratic equation $ax^2 + bx + c = 0$ has equal real roots, then the discriminant $b^2 - 4ac$ is:',
    options: ['Greater than 0', 'Equal to 0', 'Less than 0', 'Equal to 1'],
    correctAnswer: 'B',
    solution: 'For real and equal roots, the discriminant $\\Delta = b^2 - 4ac = 0$.',
    tags: 'quadratic,roots,state-board',
  },
  {
    subjectKeyword: 'math',
    preferredClasses: ['10th', '9th'],
    examType: 'SA_1',
    difficulty: 'MEDIUM',
    type: 'MCQ',
    marks: 1,
    chapter: 'Trigonometry',
    topic: 'Standard Angles',
    questionText: 'The value of $\\sin^2 30^\\circ + \\cos^2 30^\\circ$ is equal to:',
    options: ['0', '1/2', '1', '2'],
    correctAnswer: 'C',
    solution: 'By trigonometric identity, $\\sin^2 \\theta + \\cos^2 \\theta = 1$ for any angle $\\theta$.',
    tags: 'trigonometry,identity,sa1',
  },
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'FA_1',
    difficulty: 'EASY',
    type: 'MCQ',
    marks: 1,
    chapter: 'Electricity',
    topic: 'SI Units',
    questionText: 'What is the SI unit of electrical resistance?',
    options: ['Volt', 'Ampere', 'Ohm', 'Watt'],
    correctAnswer: 'C',
    solution: 'The SI unit of electrical resistance is Ohm ($\\Omega$).',
    tags: 'electricity,units,fa1',
  },
  {
    subjectKeyword: 'chem',
    preferredClasses: ['10th', '9th'],
    examType: 'STATE_BOARD',
    difficulty: 'MEDIUM',
    type: 'MCQ',
    marks: 1,
    chapter: 'Acids, Bases and Salts',
    topic: 'pH Scale',
    questionText: 'A solution turns red litmus paper blue. Its pH value is likely to be:',
    options: ['1', '4', '5', '10'],
    correctAnswer: 'D',
    solution: 'Bases turn red litmus blue and have pH greater than 7 (here 10).',
    tags: 'acids,bases,ph,state-board',
  },
  {
    subjectKeyword: 'bio',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'FA_2',
    difficulty: 'EASY',
    type: 'MCQ',
    marks: 1,
    chapter: 'Life Processes',
    topic: 'Nutrition in Plants',
    questionText: 'Which gas is released as a by-product during photosynthesis in green plants?',
    options: ['Carbon dioxide', 'Nitrogen', 'Oxygen', 'Hydrogen'],
    correctAnswer: 'C',
    solution: 'During photosynthesis, plants take in $CO_2$ and water to produce glucose and release $O_2$.',
    tags: 'photosynthesis,biology,fa2',
  },
  {
    subjectKeyword: 'eng',
    preferredClasses: ['10th', '9th', '8th', '7th'],
    examType: 'UNIT',
    difficulty: 'EASY',
    type: 'MCQ',
    marks: 1,
    chapter: 'Grammar & Usage',
    topic: 'Prepositions',
    questionText: 'Choose the correct preposition: She has been waiting at the bus stop _____ 8:00 AM.',
    options: ['for', 'since', 'from', 'by'],
    correctAnswer: 'B',
    solution: 'We use "since" for a specific point in time (8:00 AM).',
    tags: 'grammar,prepositions,english',
  },
  {
    subjectKeyword: 'soc',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'STATE_BOARD',
    difficulty: 'MEDIUM',
    type: 'MCQ',
    marks: 1,
    chapter: 'Indian Freedom Struggle',
    topic: 'National Movement',
    questionText: 'Who gave the famous slogan "Swaraj is my birthright and I shall have it"?',
    options: ['Mahatma Gandhi', 'Bal Gangadhar Tilak', 'Subhas Chandra Bose', 'Jawaharlal Nehru'],
    correctAnswer: 'B',
    solution: 'Lokmanya Bal Gangadhar Tilak popularized this slogan during the freedom movement.',
    tags: 'history,freedom-struggle,social',
  },

  // ── 2. VERY SHORT ANSWER (VSA_2M) ──
  {
    subjectKeyword: 'math',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'FA_1',
    difficulty: 'EASY',
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Real Numbers',
    topic: 'HCF & LCM',
    questionText: 'Find the HCF and LCM of $12$ and $18$ using the prime factorization method.',
    correctAnswer: 'HCF = 6, LCM = 36',
    solution: '$12 = 2^2 \\times 3$, $18 = 2 \\times 3^2$. Hence HCF $= 2 \\times 3 = 6$ and LCM $= 2^2 \\times 3^2 = 36$.',
    tags: 'real-numbers,hcf,lcm',
  },
  {
    subjectKeyword: 'chem',
    preferredClasses: ['10th', '9th'],
    examType: 'UNIT',
    difficulty: 'EASY',
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Chemical Reactions',
    topic: 'Balanced Equations',
    questionText: 'Why should a magnesium ribbon be cleaned with sandpaper before burning in air?',
    correctAnswer: 'To remove the protective layer of basic magnesium oxide / carbonate formed on its surface.',
    solution: 'Cleaning removes the oxide coating so magnesium burns readily in oxygen.',
    tags: 'chemical-reactions,magnesium',
  },
  {
    subjectKeyword: 'bio',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'SA_1',
    difficulty: 'EASY',
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Respiration',
    topic: 'Aerobic vs Anaerobic',
    questionText: 'Write any two differences between aerobic respiration and anaerobic respiration.',
    correctAnswer: 'Aerobic uses oxygen and releases 38 ATP; anaerobic occurs without oxygen and releases 2 ATP.',
    solution: '1. Presence of $O_2$. 2. Complete vs incomplete breakdown of glucose.',
    tags: 'respiration,biology,vsa',
  },
  {
    subjectKeyword: 'eng',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'FA_2',
    difficulty: 'MEDIUM',
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Grammar & Transformation',
    topic: 'Active & Passive Voice',
    questionText: 'Change the following sentence into passive voice: "The teacher praised the diligent student."',
    correctAnswer: 'The diligent student was praised by the teacher.',
    solution: 'Past simple active ("praised") converts to "was praised by".',
    tags: 'voice,grammar,english',
  },

  // ── 3. SHORT ANSWER (SA_4M) ──
  {
    subjectKeyword: 'math',
    preferredClasses: ['10th', '9th'],
    examType: 'STATE_BOARD',
    difficulty: 'MEDIUM',
    type: 'SA_4M',
    marks: 4,
    chapter: 'Arithmetic Progressions',
    topic: 'Sum of n Terms',
    questionText: 'Find the sum of the first $20$ terms of the Arithmetic Progression: $3, 7, 11, 15, \\dots$',
    correctAnswer: '820',
    solution: 'Here $a = 3, d = 4, n = 20$. $S_{20} = \\frac{20}{2}[2(3) + (20-1)(4)] = 10[6 + 76] = 820$.',
    tags: 'ap,progression,state-board',
  },
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th'],
    examType: 'SA_1',
    difficulty: 'MEDIUM',
    type: 'SA_4M',
    marks: 4,
    chapter: 'Reflection & Refraction',
    topic: 'Mirror Formula',
    questionText: 'An object $4\\text{ cm}$ tall is placed at $15\\text{ cm}$ in front of a concave mirror of focal length $10\\text{ cm}$. Find the position and nature of the image.',
    correctAnswer: 'v = -30 cm (real, inverted, magnified)',
    solution: 'Using $\\frac{1}{f} = \\frac{1}{v} + \\frac{1}{u}$: $\\frac{1}{-10} = \\frac{1}{v} + \\frac{1}{-15} \\Rightarrow v = -30\\text{ cm}$.',
    tags: 'optics,mirror,physics',
  },
  {
    subjectKeyword: 'soc',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'SA_2',
    difficulty: 'MEDIUM',
    type: 'SA_4M',
    marks: 4,
    chapter: 'Climate of India',
    topic: 'Monsoon Factors',
    questionText: 'Explain any four major factors that influence the climate and monsoon pattern of India.',
    correctAnswer: 'Latitude, Altitude (Himalayas), Pressure & Wind Systems, and Distance from the Sea.',
    solution: 'Discuss latitude, Himalayan barrier, differential heating of land & water, and monsoon winds.',
    tags: 'geography,climate,monsoon',
  },

  // ── 4. LONG ANSWER (LA_8M) ──
  {
    subjectKeyword: 'math',
    preferredClasses: ['10th', '9th'],
    examType: 'STATE_BOARD',
    difficulty: 'HARD',
    type: 'LA_8M',
    marks: 8,
    chapter: 'Triangles',
    topic: 'Basic Proportionality Theorem',
    questionText: 'State and prove the Basic Proportionality Theorem (Thales Theorem). Using it, prove that a line drawn through the mid-point of one side of a triangle parallel to another side bisects the third side.',
    correctAnswer: 'Complete geometric proof using area ratios of triangles on the same base and between same parallels.',
    solution: 'Draw perpendiculars $DM \\perp AC$ and $EN \\perp AB$, equate $\\frac{ar(\\triangle ADE)}{ar(\\triangle BDE)} = \\frac{ar(\\triangle ADE)}{ar(\\triangle CDE)}$.',
    tags: 'theorem,geometry,state-board,8m',
  },
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th'],
    examType: 'SA_2',
    difficulty: 'HARD',
    type: 'LA_8M',
    marks: 8,
    chapter: 'Electricity',
    topic: 'Resistors in Series & Parallel',
    questionText: 'Derive the expression for the equivalent resistance when three resistors $R_1, R_2, R_3$ are connected in (a) Series and (b) Parallel. Explain why household appliances are connected in parallel.',
    correctAnswer: 'Series: $R_s = R_1 + R_2 + R_3$; Parallel: $\\frac{1}{R_p} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3}$.',
    solution: 'Show $V = V_1 + V_2 + V_3$ for series and $I = I_1 + I_2 + I_3$ for parallel; parallel gives equal voltage and independent switches.',
    tags: 'electricity,derivation,8m',
  },
  {
    subjectKeyword: 'bio',
    preferredClasses: ['10th', '9th'],
    examType: 'MODEL',
    difficulty: 'MEDIUM',
    type: 'LA_8M',
    marks: 8,
    chapter: 'Human Circulatory System',
    topic: 'Heart Structure & Double Circulation',
    questionText: 'Describe the internal structure of the human heart and explain the mechanism of double circulation with its significance.',
    correctAnswer: 'Four chambers (RA, RV, LA, LV), valves, pulmonary & systemic circulation.',
    solution: 'Explain oxygenated and deoxygenated blood separation in warm-blooded mammals.',
    tags: 'heart,circulation,biology,8m',
  },

  // ── 5. ASSERTION & REASON ──
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th'],
    examType: 'MODEL',
    difficulty: 'MEDIUM',
    type: 'ASSERTION_REASON',
    marks: 1,
    chapter: 'Human Eye & Colourful World',
    topic: 'Scattering of Light',
    questionText: 'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
    assertion: 'The clear sky appears blue to an observer on Earth.',
    reason: 'Blue light has a shorter wavelength than red light and is scattered much more strongly by atmospheric molecules.',
    correctAnswer: 'Both Assertion (A) and Reason (R) are true, and Reason (R) is the correct explanation of Assertion (A).',
    solution: 'Rayleigh scattering is inversely proportional to $\\lambda^4$, so shorter blue wavelengths scatter more.',
    tags: 'assertion-reason,optics,scattering',
  },
  {
    subjectKeyword: 'chem',
    preferredClasses: ['10th', '9th'],
    examType: 'STATE_BOARD',
    difficulty: 'MEDIUM',
    type: 'ASSERTION_REASON',
    marks: 1,
    chapter: 'Metals and Non-Metals',
    topic: 'Reactivity Series',
    questionText: 'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
    assertion: 'Sodium metal is stored under kerosene oil.',
    reason: 'Sodium reacts vigorously with oxygen and moisture in the air at room temperature.',
    correctAnswer: 'Both Assertion (A) and Reason (R) are true, and Reason (R) is the correct explanation of Assertion (A).',
    solution: 'Sodium is highly reactive and catches fire if exposed to moist air, so kerosene prevents contact.',
    tags: 'assertion-reason,chemistry,sodium',
  },

  // ── 6. MATCH THE FOLLOWING ──
  {
    subjectKeyword: 'chem',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'SA_1',
    difficulty: 'EASY',
    type: 'MATCH',
    marks: 4,
    chapter: 'Acids, Bases and Salts',
    topic: 'Natural Sources of Acids',
    questionText: 'Match the following natural sources in Column A with the acids present in Column B.',
    matchRows: [
      { left: 'Vinegar', right: 'Acetic Acid' },
      { left: 'Tamarind', right: 'Tartaric Acid' },
      { left: 'Lemon', right: 'Citric Acid' },
      { left: 'Curd', right: 'Lactic Acid' },
    ],
    correctAnswer: '1-Acetic Acid, 2-Tartaric Acid, 3-Citric Acid, 4-Lactic Acid',
    solution: 'Vinegar contains acetic acid; tamarind has tartaric acid; lemon has citric acid; curd has lactic acid.',
    tags: 'match,acids,chemistry',
  },
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'FA_1',
    difficulty: 'EASY',
    type: 'MATCH',
    marks: 4,
    chapter: 'Physical Quantities',
    topic: 'Quantities & SI Units',
    questionText: 'Match the physical quantities in Column A with their SI units in Column B.',
    matchRows: [
      { left: 'Electric Current', right: 'Ampere (A)' },
      { left: 'Potential Difference', right: 'Volt (V)' },
      { left: 'Electric Power', right: 'Watt (W)' },
      { left: 'Electric Charge', right: 'Coulomb (C)' },
    ],
    correctAnswer: '1-Ampere, 2-Volt, 3-Watt, 4-Coulomb',
    solution: 'Standard SI units of electricity.',
    tags: 'match,si-units,physics',
  },

  // ── 7. FILL IN THE BLANKS ──
  {
    subjectKeyword: 'math',
    preferredClasses: ['10th', '9th', '8th', '7th'],
    examType: 'FA_1',
    difficulty: 'EASY',
    type: 'FILL_BLANKS',
    marks: 1,
    chapter: 'Coordinate Geometry',
    topic: 'Distance & Origin',
    questionText: 'The coordinates of the origin in a Cartesian plane are __________, and the distance of point $(3, 4)$ from the origin is __________ units.',
    correctAnswer: '(0, 0) and 5',
    solution: '$\\sqrt{3^2 + 4^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5$ units.',
    tags: 'fill-blanks,coordinate-geometry',
  },
  {
    subjectKeyword: 'bio',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'UNIT',
    difficulty: 'EASY',
    type: 'FILL_BLANKS',
    marks: 1,
    chapter: 'Cell Structure',
    topic: 'Cell Organelles',
    questionText: '__________ is known as the powerhouse of the cell because it synthesizes energy in the form of __________.',
    correctAnswer: 'Mitochondria, ATP',
    solution: 'Mitochondria generate cellular energy as Adenosine Triphosphate (ATP).',
    tags: 'fill-blanks,cell,biology',
  },

  // ── 8. PASSAGE / CASE STUDY ──
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th'],
    examType: 'MODEL',
    difficulty: 'HARD',
    type: 'PASSAGE',
    marks: 4,
    chapter: 'Light - Refraction',
    topic: 'Refractive Index Case Study',
    passageText:
      'When a ray of light travels obliquely from one transparent medium to another, its direction changes at the boundary due to a change in speed. The refractive index of medium 2 with respect to medium 1 is given by $n_{21} = \\frac{v_1}{v_2}$. The refractive index of water is $1.33$ and that of crown glass is $1.52$.',
    questionText:
      'Based on the passage: (a) In which medium does light travel slower — water or crown glass? (b) If the speed of light in vacuum is $3 \\times 10^8\\text{ m/s}$, calculate the speed of light in water.',
    correctAnswer: '(a) Crown glass (higher refractive index); (b) $2.25 \\times 10^8$ m/s',
    solution: '$v_{water} = \\frac{c}{n} = \\frac{3 \\times 10^8}{1.33} \\approx 2.25 \\times 10^8\\text{ m/s}$.',
    tags: 'passage,case-study,refraction',
  },
  {
    subjectKeyword: 'eng',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'SA_1',
    difficulty: 'MEDIUM',
    type: 'PASSAGE',
    marks: 4,
    chapter: 'Reading Comprehension',
    topic: 'Unseen Prose Passage',
    passageText:
      'Regular reading habits strengthen vocabulary, improve concentration, and develop empathy by exposing learners to diverse perspectives. Even twenty minutes of focused daily reading noticeably improves academic writing and analytical thinking.',
    questionText:
      'Answer based on the passage: (1) Mention two benefits of regular reading. (2) How much daily focused reading can improve analytical thinking?',
    correctAnswer: '(1) Strengthens vocabulary & improves concentration/empathy; (2) Twenty minutes daily.',
    solution: 'Directly stated in sentences 1 and 2 of the passage.',
    tags: 'passage,comprehension,english',
  },

  // ── 9. DIAGRAM BASED ──
  {
    subjectKeyword: 'bio',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'STATE_BOARD',
    difficulty: 'MEDIUM',
    type: 'DIAGRAM',
    marks: 4,
    chapter: 'Control & Coordination',
    topic: 'Neuron Structure',
    questionText: 'Draw a neat labelled diagram of a Neuron (nerve cell) and label: (a) Dendrite, (b) Cell Body, (c) Axon, and (d) Nerve Ending.',
    correctAnswer: 'Neat diagram showing dendrite receiving impulse, cell body, elongated axon with myelin sheath, and axon terminals.',
    solution: 'Dendrites receive signals -> Cell body processes -> Axon transmits electrical impulse -> Nerve endings release neurotransmitters.',
    tags: 'diagram,neuron,biology',
  },
  {
    subjectKeyword: 'phys',
    preferredClasses: ['10th', '9th'],
    examType: 'SA_2',
    difficulty: 'MEDIUM',
    type: 'DIAGRAM',
    marks: 4,
    chapter: 'Ray Optics',
    topic: 'Convex Lens Ray Diagram',
    questionText: 'Draw a neat ray diagram showing image formation by a convex lens when the object is placed between $F_1$ and $2F_1$. State the nature and size of the image.',
    correctAnswer: 'Image is formed beyond $2F_2$, and is real, inverted, and magnified.',
    solution: 'Draw one ray parallel to principal axis passing through $F_2$ and one through optical centre $O$.',
    tags: 'diagram,convex-lens,ray-diagram',
  },

  // ── 10. DESCRIPTIVE ──
  {
    subjectKeyword: 'soc',
    preferredClasses: ['10th', '9th', '8th'],
    examType: 'FA_2',
    difficulty: 'MEDIUM',
    type: 'DESCRIPTIVE',
    marks: 2,
    chapter: 'Indian Constitution',
    topic: 'Fundamental Rights',
    questionText: 'List any four Fundamental Rights guaranteed by the Constitution of India.',
    correctAnswer: 'Right to Equality, Right to Freedom, Right against Exploitation, Right to Freedom of Religion.',
    solution: 'Six Fundamental Rights exist in Part III of the Indian Constitution.',
    tags: 'descriptive,civics,constitution',
  },
  {
    subjectKeyword: 'eng',
    preferredClasses: ['10th', '9th', '8th', '7th'],
    examType: 'CUSTOM',
    difficulty: 'EASY',
    type: 'DESCRIPTIVE',
    marks: 2,
    chapter: 'Writing Skills',
    topic: 'Formal Letter Opening',
    questionText: 'Write a short formal request (4–5 lines) to your Principal requesting two days of leave for attending a family function.',
    correctAnswer: 'Formal salutation, clear date range, polite reason, and closing ("Yours obediently").',
    solution: 'Include Subject, Respected Sir/Madam, exact dates, and student name/class.',
    tags: 'descriptive,letter-writing,english',
  },
];

function findMatchingSubject(subjectsForClass: any[], keyword: string) {
  const kw = keyword.toLowerCase();
  const exact = subjectsForClass.find((s) => (s.name || '').toLowerCase().includes(kw));
  if (exact) return exact;
  if (kw === 'phys' || kw === 'chem' || kw === 'bio') {
    const sci = subjectsForClass.find((s) => (s.name || '').toLowerCase().includes('scien'));
    if (sci) return sci;
  }
  return subjectsForClass[0] || null;
}

async function main() {
  console.log('🌱 Seeding Academic Question Bank dummy questions...');

  const [classes, subjects, adminUser] = await Promise.all([
    prisma.class.findMany({ orderBy: { name: 'asc' } }),
    prisma.subject.findMany(),
    prisma.user.findFirst({ where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } }, select: { id: true } }),
  ]);

  if (classes.length === 0 || subjects.length === 0) {
    throw new Error('No classes or subjects found in database. Create classes & subjects first.');
  }

  let createdCount = 0;
  let skippedCount = 0;

  for (const spec of SAMPLE_QUESTIONS) {
    // Pick matching class (e.g. 10th / 9th / 8th), or fallback to first available class with matching subject
    let targetClass = classes.find((c) =>
      spec.preferredClasses.some((p) => (c.name || '').toLowerCase().includes(p.toLowerCase()))
    );
    if (!targetClass) targetClass = classes[0];

    let classSubjects = subjects.filter((s) => s.classId === targetClass!.id);
    if (classSubjects.length === 0) {
      classSubjects = subjects;
    }

    const matchedSub = findMatchingSubject(classSubjects, spec.subjectKeyword);
    if (!matchedSub) continue;

    // Idempotent check so running twice never creates duplicate dummy questions
    const existing = await prisma.academicQuestion.findFirst({
      where: {
        questionText: spec.questionText,
        classId: targetClass.id,
        subjectId: matchedSub.id,
      },
      select: { id: true },
    });

    if (existing) {
      skippedCount++;
      continue;
    }

    await prisma.academicQuestion.create({
      data: {
        classId: targetClass.id,
        subjectId: matchedSub.id,
        examType: spec.examType,
        chapter: spec.chapter,
        topic: spec.topic,
        difficulty: spec.difficulty,
        type: spec.type,
        marks: spec.marks,
        questionText: spec.questionText,
        optionsJson: spec.options ? JSON.stringify(spec.options) : null,
        correctAnswer: spec.correctAnswer || null,
        assertion: spec.assertion || null,
        reason: spec.reason || null,
        matchRowsJson: spec.matchRows ? JSON.stringify(spec.matchRows) : null,
        passageText: spec.passageText || null,
        solution: spec.solution || null,
        tags: spec.tags,
        createdById: adminUser?.id || null,
      },
    });
    createdCount++;
  }

  console.log(`✅ Academic Question Bank Seed Complete: ${createdCount} added, ${skippedCount} already existed.`);
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

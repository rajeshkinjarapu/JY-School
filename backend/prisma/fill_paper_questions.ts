import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_PAPER_ID = '4c0941dc-6a17-4416-b393-c6d3d37c0a44';

interface BiologyBankItem {
  type: string;
  marks: number;
  chapter: string;
  topic: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  questionText: string;
  options?: string[];
  correctAnswer?: string;
  assertion?: string;
  reason?: string;
  matchRows?: { left: string; right: string }[];
  passageText?: string;
  solution?: string;
}

const BIOLOGY_POOL: BiologyBankItem[] = [
  // VSA_2M (Very Short Answer - 2M)
  {
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Nutrition',
    topic: 'Photosynthesis',
    difficulty: 'EASY',
    questionText: 'Write the balanced chemical equation for photosynthesis and name the organelle where it occurs.',
    correctAnswer: '$6CO_2 + 12H_2O \\xrightarrow{\\text{Light, Chlorophyll}} C_6H_{12}O_6 + 6O_2 + 6H_2O$; occurs in Chloroplast.',
    tags: 'biology,photosynthesis',
  } as any,
  {
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Respiration',
    topic: 'Types of Respiration',
    difficulty: 'EASY',
    questionText: 'Differentiate between aerobic and anaerobic respiration in two points.',
    correctAnswer: 'Aerobic requires $O_2$ (38 ATP); Anaerobic occurs without $O_2$ (2 ATP).',
  },
  {
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Excretion',
    topic: 'Nephron',
    difficulty: 'MEDIUM',
    questionText: 'What is the structural and functional unit of the kidney? Name its two main parts.',
    correctAnswer: 'Nephron; Malpighian body (Bowman’s capsule + Glomerulus) and Renal tubule.',
  },
  {
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Control & Coordination',
    topic: 'Plant Hormones',
    difficulty: 'EASY',
    questionText: 'Name any two plant growth regulators and mention one function of each.',
    correctAnswer: 'Auxin (cell elongation), Gibberellin (stem elongation / seed germination).',
  },
  {
    type: 'VSA_2M',
    marks: 2,
    chapter: 'Reproduction',
    topic: 'Asexual Reproduction',
    difficulty: 'EASY',
    questionText: 'What is vegetative propagation? Give two examples of plants grown by this method.',
    correctAnswer: 'Formation of new plants from vegetative parts (root, stem, leaf). Examples: Potato, Bryophyllum.',
  },

  // SA_4M (Short Answer - 4M)
  {
    type: 'SA_4M',
    marks: 4,
    chapter: 'Transportation',
    topic: 'Blood Vessels',
    difficulty: 'MEDIUM',
    questionText: 'Write four major structural and functional differences between Arteries and Veins.',
    correctAnswer: 'Arteries carry blood away from heart under high pressure with thick elastic walls and no valves; Veins carry blood towards heart under low pressure with thin walls and valves.',
  },
  {
    type: 'SA_4M',
    marks: 4,
    chapter: 'Nutrition',
    topic: 'Human Digestive System',
    difficulty: 'MEDIUM',
    questionText: 'Explain the role of saliva, hydrochloric acid (HCl), bile juice, and pancreatic enzymes in human digestion.',
    correctAnswer: 'Saliva digests starch; HCl kills microbes & activates pepsin; Bile emulsifies fats; Pancreatic juice digests proteins, carbs, and fats.',
  },
  {
    type: 'SA_4M',
    marks: 4,
    chapter: 'Excretion',
    topic: 'Urine Formation',
    difficulty: 'MEDIUM',
    questionText: 'Describe the three main steps involved in urine formation inside a nephron.',
    correctAnswer: '1. Glomerular filtration, 2. Tubular reabsorption, 3. Tubular secretion.',
  },
  {
    type: 'SA_4M',
    marks: 4,
    chapter: 'Heredity',
    topic: 'Mendel Laws',
    difficulty: 'HARD',
    questionText: 'Explain Mendel’s monohybrid cross between tall ($TT$) and dwarf ($tt$) pea plants up to the $F_2$ generation with phenotypic and genotypic ratios.',
    correctAnswer: 'Phenotypic ratio = 3:1 (Tall : Dwarf); Genotypic ratio = 1:2:1 (TT : Tt : tt).',
  },

  // MCQ (1M)
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Nutrition',
    topic: 'Chlorophyll & Light',
    difficulty: 'EASY',
    questionText: 'Which metal ion is present at the centre of a chlorophyll molecule?',
    options: ['Iron (Fe)', 'Magnesium (Mg)', 'Calcium (Ca)', 'Zinc (Zn)'],
    correctAnswer: 'B',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Respiration',
    topic: 'Energy Currency',
    difficulty: 'EASY',
    questionText: 'The energy currency of the living cell is:',
    options: ['DNA', 'RNA', 'ATP', 'NADP'],
    correctAnswer: 'C',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Transportation',
    topic: 'Human Heart',
    difficulty: 'EASY',
    questionText: 'Which blood vessel carries oxygenated blood from the lungs to the left atrium of the human heart?',
    options: ['Pulmonary artery', 'Pulmonary vein', 'Aorta', 'Vena cava'],
    correctAnswer: 'B',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Excretion',
    topic: 'Nitrogenous Wastes',
    difficulty: 'MEDIUM',
    questionText: 'The primary nitrogenous waste excreted by humans is:',
    options: ['Ammonia', 'Uric acid', 'Urea', 'Creatinine'],
    correctAnswer: 'C',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Control & Coordination',
    topic: 'Brain',
    difficulty: 'MEDIUM',
    questionText: 'Which part of the human brain maintains posture and equilibrium of the body?',
    options: ['Cerebrum', 'Cerebellum', 'Medulla oblongata', 'Hypothalamus'],
    correctAnswer: 'B',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Reproduction',
    topic: 'Pollination',
    difficulty: 'EASY',
    questionText: 'In flowering plants, fertilization takes place inside the:',
    options: ['Anther', 'Stigma', 'Style', 'Ovule'],
    correctAnswer: 'D',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Heredity',
    topic: 'Sex Determination',
    difficulty: 'EASY',
    questionText: 'Which sex chromosome combination in humans determines a male child?',
    options: ['XX', 'XY', 'XO', 'YY'],
    correctAnswer: 'B',
  },
  {
    type: 'MCQ',
    marks: 1,
    chapter: 'Our Environment',
    topic: 'Food Chain',
    difficulty: 'MEDIUM',
    questionText: 'According to Lindeman’s law, how much energy is transferred from one trophic level to the next?',
    options: ['1%', '10%', '50%', '90%'],
    correctAnswer: 'B',
  },

  // MATCH
  {
    type: 'MATCH',
    marks: 4,
    chapter: 'Control & Coordination',
    topic: 'Endocrine Glands',
    difficulty: 'EASY',
    questionText: 'Match the endocrine glands in List A with the hormones they secrete in List B.',
    matchRows: [
      { left: 'Pancreas', right: 'Insulin' },
      { left: 'Thyroid Gland', right: 'Thyroxine' },
      { left: 'Adrenal Gland', right: 'Adrenaline' },
      { left: 'Pituitary Gland', right: 'Growth Hormone' },
    ],
    correctAnswer: '1-Insulin, 2-Thyroxine, 3-Adrenaline, 4-Growth Hormone',
  },
  {
    type: 'MATCH',
    marks: 4,
    chapter: 'Excretion',
    topic: 'Excretory Organs',
    difficulty: 'MEDIUM',
    questionText: 'Match the organisms in List A with their excretory structures in List B.',
    matchRows: [
      { left: 'Earthworm', right: 'Nephridia' },
      { left: 'Cockroach', right: 'Malpighian tubules' },
      { left: 'Human', right: 'Kidneys (Nephrons)' },
      { left: 'Amoeba', right: 'Contractile vacuole' },
    ],
    correctAnswer: '1-Nephridia, 2-Malpighian tubules, 3-Kidneys, 4-Contractile vacuole',
  },

  // LA_8M (Long Answer - 8M)
  {
    type: 'LA_8M',
    marks: 8,
    chapter: 'Transportation',
    topic: 'Human Heart & Double Circulation',
    difficulty: 'MEDIUM',
    questionText: 'Describe the internal structure of the human heart with a neat labelled diagram and explain double circulation.',
    correctAnswer: 'Four chambers, valves (tricuspid, bicuspid, semilunar), pulmonary circulation and systemic circulation.',
  },
  {
    type: 'LA_8M',
    marks: 8,
    chapter: 'Nutrition',
    topic: 'Photosynthesis Experiments',
    difficulty: 'HARD',
    questionText: 'Explain Mohl’s half-leaf experiment to prove that carbon dioxide is essential for photosynthesis, and describe the light and dark reactions briefly.',
    correctAnswer: 'KOH absorbs $CO_2$; covered leaf portion tests negative with iodine. Light reaction (grana) produces ATP/NADPH; Dark reaction (stroma) fixes $CO_2$.',
  },

  // FILL_BLANKS
  {
    type: 'FILL_BLANKS',
    marks: 1,
    chapter: 'Respiration',
    topic: 'Lungs',
    difficulty: 'EASY',
    questionText: 'The functional units of the lungs where gaseous exchange takes place are called __________.',
    correctAnswer: 'Alveoli',
  },
  {
    type: 'FILL_BLANKS',
    marks: 1,
    chapter: 'Control & Coordination',
    topic: 'Synapse',
    difficulty: 'MEDIUM',
    questionText: 'The microscopic gap between two adjacent neurons across which nerve impulses pass is called a __________.',
    correctAnswer: 'Synapse',
  },

  // DIAGRAM
  {
    type: 'DIAGRAM',
    marks: 4,
    chapter: 'Control & Coordination',
    topic: 'Neuron',
    difficulty: 'MEDIUM',
    questionText: 'Draw a neat labelled diagram of a Neuron and label Dendrites, Cell Body (Cyton), Axon, and Nerve Ending.',
    correctAnswer: 'Labelled diagram of Neuron.',
  },

  // PASSAGE
  {
    type: 'PASSAGE',
    marks: 4,
    chapter: 'Our Environment',
    topic: 'Ozone Layer',
    difficulty: 'MEDIUM',
    passageText:
      'Ozone ($O_3$) at higher levels of the atmosphere shields the surface of the Earth from harmful ultraviolet (UV) radiation from the Sun. Chlorofluorocarbons (CFCs) used in refrigerants deplete this protective layer.',
    questionText: 'Based on the passage: (1) Why is the ozone layer important? (2) Name one chemical responsible for ozone depletion.',
    correctAnswer: '(1) Protects Earth from harmful UV rays; (2) Chlorofluorocarbons (CFCs).',
  },

  // ASSERTION_REASON
  {
    type: 'ASSERTION_REASON',
    marks: 1,
    chapter: 'Transportation',
    topic: 'Xylem & Phloem',
    difficulty: 'MEDIUM',
    questionText: 'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
    assertion: 'Xylem transports water and minerals unidirectionally from roots to leaves.',
    reason: 'Transpiration pull creates a suction force that pulls water upward through xylem vessels.',
    correctAnswer: 'Both A and R are true and R is the correct explanation of A.',
  },

  // DESCRIPTIVE
  {
    type: 'DESCRIPTIVE',
    marks: 2,
    chapter: 'Our Environment',
    topic: 'Waste Management',
    difficulty: 'EASY',
    questionText: 'Distinguish between biodegradable and non-biodegradable wastes with one example each.',
    correctAnswer: 'Biodegradable: broken down by microbes (vegetable peels); Non-biodegradable: persist in environment (plastic).',
  },
];

async function main() {
  const paperId = process.argv[2] || DEFAULT_PAPER_ID;
  let paper = await prisma.academicPaper.findUnique({ where: { id: paperId } });

  if (!paper) {
    paper = await prisma.academicPaper.findFirst({ orderBy: { createdAt: 'desc' } });
  }
  if (!paper) {
    throw new Error('No AcademicPaper found in database.');
  }

  console.log(`📄 Filling Paper: "${paper.title}" (${paper.id})`);

  const [adminUser, fallbackSubject] = await Promise.all([
    prisma.user.findFirst({ where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } }, select: { id: true } }),
    prisma.subject.findFirst({ where: { classId: paper.classId } }),
  ]);

  const targetSubjectId = paper.subjectId || fallbackSubject?.id;
  if (!targetSubjectId) {
    throw new Error('No subject found for this paper class.');
  }

  let sections: any[] = [];
  try {
    sections = JSON.parse(paper.sectionsJson || '[]');
  } catch {
    sections = [];
  }

  if (sections.length === 0) {
    throw new Error('Paper has no sections configured in sectionsJson.');
  }

  // Clear existing items for a clean refill
  await prisma.academicPaperItem.deleteMany({ where: { paperId: paper.id } });

  let orderCounter = 1;
  let totalQuestionsLinked = 0;

  for (const sec of sections) {
    const secType = String(sec.type || 'MCQ').toUpperCase();
    const needed = Math.max(1, Number(sec.totalQuestions) || Number(sec.attemptCount) || 3);
    const secMarks = Number(sec.marksPerQuestion) || (secType === 'LA_8M' ? 8 : secType === 'SA_4M' || secType === 'MATCH' ? 4 : secType === 'VSA_2M' ? 2 : 1);

    // 1. Look for existing questions of this type in this class/subject (or across subject)
    let candidates = await prisma.academicQuestion.findMany({
      where: {
        type: secType,
        classId: paper.classId,
        subjectId: targetSubjectId,
      },
      take: needed,
    });

    // 2. If not enough, create rich Biology dummy questions for this section type
    if (candidates.length < needed) {
      const poolMatches = BIOLOGY_POOL.filter((b) => b.type === secType);
      const fallbackPool = poolMatches.length > 0 ? poolMatches : BIOLOGY_POOL;

      for (let i = candidates.length; i < needed; i++) {
        const tmpl = fallbackPool[i % fallbackPool.length];
        const qText =
          i < fallbackPool.length
            ? tmpl.questionText
            : `${tmpl.questionText} (Practice Set ${i + 1})`;

        const created = await prisma.academicQuestion.create({
          data: {
            classId: paper.classId,
            subjectId: targetSubjectId,
            examType: paper.examType || 'CUSTOM',
            chapter: tmpl.chapter,
            topic: tmpl.topic,
            difficulty: tmpl.difficulty,
            type: secType,
            marks: secMarks,
            questionText: qText,
            optionsJson: tmpl.options ? JSON.stringify(tmpl.options) : null,
            correctAnswer: tmpl.correctAnswer || null,
            assertion: tmpl.assertion || null,
            reason: tmpl.reason || null,
            matchRowsJson: tmpl.matchRows ? JSON.stringify(tmpl.matchRows) : null,
            passageText: tmpl.passageText || null,
            tags: 'biology,10th,daily-practice',
            createdById: adminUser?.id || null,
          },
        });
        candidates.push(created);
      }
    }

    const chosen = candidates.slice(0, needed);
    sec.questionIds = chosen.map((q) => q.id);

    for (const q of chosen) {
      await prisma.academicPaperItem.create({
        data: {
          paperId: paper.id,
          questionId: q.id,
          sectionId: sec.id,
          orderNo: orderCounter++,
          marksOverride: secMarks,
        },
      });
      totalQuestionsLinked++;
    }
  }

  await prisma.academicPaper.update({
    where: { id: paper.id },
    data: {
      sectionsJson: JSON.stringify(sections),
    },
  });

  console.log(`✅ Successfully filled "${paper.title}" with ${totalQuestionsLinked} questions across ${sections.length} sections!`);
}

main()
  .catch((err) => {
    console.error('❌ Failed to fill paper:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import type { PaperSection } from '../../components/QuestionBank/LiveLatexPreview';

export type SectionTypeId =
  | 'MCQ'
  | 'ASSERTION_REASON'
  | 'FILL_BLANKS'
  | 'MATCH'
  | 'VSA_2M'
  | 'SA_4M'
  | 'LA_8M'
  | 'DIAGRAM'
  | 'MIXED';

export interface SectionTypeMeta {
  id: SectionTypeId;
  label: string;
  shortLabel: string;
  defaultInstructions: string;
  defaultMarks: string;
  defaultCount: string;
  defaultLayout: '1-col' | '2-col';
  badgeClass: string;
  sampleSnippet: string;
}

export const SECTION_TYPE_META: Record<SectionTypeId, SectionTypeMeta> = {
  MCQ: {
    id: 'MCQ',
    label: 'Multiple Choice (MCQs)',
    shortLabel: 'MCQs',
    defaultInstructions: 'Choose the correct option. Each question carries 1 Mark.',
    defaultMarks: '1',
    defaultCount: '10',
    defaultLayout: '1-col',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    sampleSnippet:
      '1. Which of the following is a balanced chemical equation? [MARKS:1]\n(A) $H_2 + O_2 \\rightarrow H_2O$\n(B) $2H_2 + O_2 \\rightarrow 2H_2O$\n(C) $H_2 + 2O_2 \\rightarrow H_2O$\n(D) $2H_2 + 2O_2 \\rightarrow H_2O$',
  },
  ASSERTION_REASON: {
    id: 'ASSERTION_REASON',
    label: 'Assertion & Reason',
    shortLabel: 'A & R',
    defaultInstructions:
      'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
    defaultMarks: '1',
    defaultCount: '4',
    defaultLayout: '1-col',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    sampleSnippet:
      '1. Assertion (A): Metals are good conductors of electricity.\nReason (R): Metals have free electrons in their valence shell. [MARKS:1]\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
  },
  FILL_BLANKS: {
    id: 'FILL_BLANKS',
    label: 'Fill in the Blanks',
    shortLabel: 'Blanks',
    defaultInstructions: 'Fill in the blanks with appropriate words or values.',
    defaultMarks: '1',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    sampleSnippet:
      '1. The SI unit of electric current is _____ . [MARKS:1]\n\n2. Photosynthesis takes place in the _____ of plant cells. [MARKS:1]',
  },
  MATCH: {
    id: 'MATCH',
    label: 'Match the Following',
    shortLabel: 'Match',
    defaultInstructions: 'Match the items in List A with those in List B.',
    defaultMarks: '4',
    defaultCount: '1',
    defaultLayout: '1-col',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    sampleSnippet:
      '1. Match the following physical quantities with their SI units: [MARKS:4]\nList - A | List - B\n1. Force | (a) Watt\n2. Work / Energy | (b) Newton\n3. Power | (c) Pascal\n4. Pressure | (d) Joule',
  },
  VSA_2M: {
    id: 'VSA_2M',
    label: 'Very Short Answer (2M)',
    shortLabel: '2 Marks',
    defaultInstructions: 'Answer the following questions in 2–3 sentences.',
    defaultMarks: '2',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    sampleSnippet:
      '1. Define Ohm’s law and write its mathematical formula. [MARKS:2]\n\n2. Why are convex mirrors used as rear-view mirrors in vehicles? [MARKS:2]',
  },
  SA_4M: {
    id: 'SA_4M',
    label: 'Short Answer (4M)',
    shortLabel: '4 Marks',
    defaultInstructions: 'Answer the following questions briefly. Support with equations/diagrams.',
    defaultMarks: '4',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    sampleSnippet:
      '1. Explain the differences between aerobic and anaerobic respiration. [MARKS:4]\n\n2. (a) Derive the mirror formula for a concave mirror. [MARKS:4]\n[OR]\n(b) An object 4 cm tall is placed 25 cm in front of a convex lens of focal length 10 cm. Find position and nature of the image. [MARKS:4]',
  },
  LA_8M: {
    id: 'LA_8M',
    label: 'Long Answer / Essay (8M)',
    shortLabel: '8 Marks',
    defaultInstructions: 'Answer ALL questions. Internal choice is provided for each question.',
    defaultMarks: '8',
    defaultCount: '3',
    defaultLayout: '1-col',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    sampleSnippet:
      '1. (a) Explain the construction and working of an AC electric generator with a neat labelled diagram. [MARKS:8]\n[OR]\n(b) State and prove Pythagoras Theorem. Using it, find the length of diagonal of a rectangle of sides 6 cm and 8 cm. [MARKS:8]',
  },
  DIAGRAM: {
    id: 'DIAGRAM',
    label: 'Diagram / Case Study',
    shortLabel: 'Diagram',
    defaultInstructions: 'Observe the diagram / passage carefully and answer the questions below.',
    defaultMarks: '4',
    defaultCount: '2',
    defaultLayout: '1-col',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    sampleSnippet:
      '1. [DIAGRAM_NOTE: Paste or upload a neat labelled diagram here using Ctrl+V or Insert Image]\nObserve the given figure and answer the following:\n(i) Identify the labelled parts A and B. [MARKS:2]\n(ii) Write the main function of part A. [MARKS:2]',
  },
  MIXED: {
    id: 'MIXED',
    label: 'Mixed / Custom Section',
    shortLabel: 'Custom',
    defaultInstructions: 'Answer the following questions as directed.',
    defaultMarks: '2',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    sampleSnippet: '1. Write your custom question here. [MARKS:2]',
  },
};

export interface BlueprintStarter {
  id: string;
  name: string;
  badge: string;
  examName: string;
  maxMarks: string;
  time: string;
  instructions: string;
  sections: PaperSection[];
}

export const BLUEPRINT_STARTERS: BlueprintStarter[] = [
  {
    id: 'board-80m',
    name: '80 Marks Board / Academic Mixed',
    badge: '80M Full',
    examName: 'SUMMATIVE ASSESSMENT EXAMINATION',
    maxMarks: '80',
    time: '3 Hours',
    instructions:
      'All questions are compulsory unless internal choice is mentioned.\nMarks allotted to each question/section are indicated on the right.\nDraw neat and labelled diagrams wherever necessary.',
    sections: [
      {
        id: 'sec-a',
        name: 'SECTION - A',
        sectionType: 'MCQ',
        instructions: 'Choose the correct option. Each question carries 1 Mark.',
        totalQuestions: '16',
        attemptCount: '16',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. Solve for $x$: $3x - 7 = 14$\n(A) 5\n(B) 7\n(C) 9\n(D) 21\n\n2. The SI unit of force is:\n(A) Joule\n(B) Watt\n(C) Newton\n(D) Pascal',
      },
      {
        id: 'sec-b',
        name: 'SECTION - B',
        sectionType: 'ASSERTION_REASON',
        instructions: 'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '17. Assertion (A): Pure water is a poor conductor of electricity.\nReason (R): Pure water lacks free ions to conduct electric charge.\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
      },
      {
        id: 'sec-c',
        name: 'SECTION - C',
        sectionType: 'FILL_BLANKS',
        instructions: 'Fill in the blanks with suitable terms. Each carries 1 Mark.',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '21. The chemical formula of common salt is _____ .\n\n22. A polygon with 8 sides is called an _____ .',
      },
      {
        id: 'sec-d',
        name: 'SECTION - D',
        sectionType: 'VSA_2M',
        instructions: 'Answer all the following questions in 2–3 sentences.',
        totalQuestions: '6',
        attemptCount: '6',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '25. Define photosynthesis and write its balanced chemical equation. [MARKS:2]\n\n26. Find the roots of the quadratic equation $x^2 - 5x + 6 = 0$. [MARKS:2]',
      },
      {
        id: 'sec-e',
        name: 'SECTION - E',
        sectionType: 'SA_4M',
        instructions: 'Answer any FIVE (5) of the following six questions.',
        totalQuestions: '6',
        attemptCount: '5',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '31. [DIAGRAM_NOTE: Paste or upload your labelled diagram here]\nObserve the diagram and answer:\n(i) Name parts A and B. [MARKS:2]\n(ii) State the function of part A. [MARKS:2]\n\n32. Match the following:\nColumn A | Column B\n(a) Ammeter | (i) Potential Difference\n(b) Voltmeter | (ii) Electric Current\n(c) Ohmmeter | (iii) Electric Charge\n(d) Coulomb | (iv) Resistance [MARKS:4]',
      },
      {
        id: 'sec-f',
        name: 'SECTION - F',
        sectionType: 'LA_8M',
        instructions: 'Answer ALL questions. Internal choice (OR) is given in each question.',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '37. (a) State and prove the Basic Proportionality Theorem (Thales Theorem). [MARKS:8]\n[OR]\n(b) Explain the human respiratory system with a neat labelled diagram and describe the mechanism of breathing. [MARKS:8]',
      },
    ],
  },
  {
    id: 'ap-ssc-telugu-100m',
    name: 'AP SSC Telugu 100M (Board Model)',
    badge: '100M Telugu',
    examName: 'మాదిరి ప్రశ్న పత్రము (1) - 2026-27',
    maxMarks: '100',
    time: '3 గం. 15 ని॥',
    instructions:
      'ప్రశ్నపత్రంలో మూడు విభాగాలుంటాయి.\nప్రశ్న పత్రం చదువుకోవడానికి 15 ని.లు, జవాబులు రాయడానికి 3 గం॥లు సమయం ఉంటుంది.\nప్రశ్నలన్నింటికీ సమాధానాలు సమాధాన పత్రంలోనే రాయాలి.\nసమాధానాలు గుండ్రంగా, స్పష్టంగా రాయాలి.',
    sections: [
      {
        id: 'sec-tel-1',
        name: 'విభాగం - I',
        sectionType: 'MIXED',
        instructions: 'I. అవగాహన (60 మా)',
        totalQuestions: '25',
        attemptCount: '25',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'none',
        content:
          '[SUBHEADER:కింది ప్రశ్నలకు సూచించిన విధంగా జవాబులు రాయండి. | 3 × 8 = 24]\n\n' +
          '1. కింది పద్యాలలో ఒక దానికి ప్రతిపదార్థం రాయండి.\n' +
          '[POEM]లేవో గానలఁ గందమూల ఫలముల్, లేవో గుహల్తో యముల్\nలేవో యేఱులఁ బల్లవాస్తరణముల్ లేవో సదాయాత్మలో\nలేవో నీవు విరక్తుల న్నునవ జాలింబొంది భూపాలురన్\nసేవల్సేయంగఁబోదు రేలొకొ జనుల్ శ్రీకాళహస్తీశ్వరా![/POEM]\n' +
          '[OR]\n' +
          '[POEM]యూరపు దేశ మెక్కి డల హూణకిరాటపుళిందు లేడ? యా\nఘోరరణంబునం దరులఁ గూల్చి జయధ్వజ మెత్తినట్టి మా\nభారతవీరయోధు లొక పాటి నిరంకుశ శాసనాగ్ని సం\nస్కారముచేసినారు; సిత జాతికి నీతియటంచు నున్నదే.[/POEM]\n\n' +
          '2. కింది పరిచిత గద్యాన్ని చదివి, ఇచ్చిన ప్రశ్నలకు జవాబులు రాయండి.\n' +
          'ఒక రోజున పాఠాలు చెప్పడం అయిపోయాక, యింకా చీకటి పడలేదు కదా! అని బొమ్మలు వెయ్యమన్నారు. నేను విమానం బొమ్మ, ఇల్లు బొమ్మ, కిరసనాయిలు బుడ్డిదీపం బొమ్మ వేసాను. ఆ రోజుల్లో మావూళ్ళో పెద్దపెద్ద రోడ్లలో మాత్రమే కరెంటు దీపాలు ఉండేవి. మిగతా వీధులన్నిట్లో కిరసనాయిలు దీపాలే.\n' +
          'ప్రశ్నలు :\n' +
          'అ) బొమ్మలు ఎప్పుడు వెయ్యమన్నారు ?\n' +
          'ఆ) రచయిత విమానం బొమ్మ వేయడానికి కారణం ఏమిటి ?\n' +
          'ఇ) కరెంటు దీపాలు ఎక్కడ ఉండేవి ?\n' +
          'ఈ) గద్యం ఆధారంగా ఒక అర్థవంతమైన ప్రశ్నను తయారు చేయండి.\n\n' +
          '3. రామాయణం నుండి ఇచ్చిన కింది వాక్యాలు ఏయే కాండములకు చెందినవో వాక్య రూపంలో రాయండి.\n' +
          'అ) ఆలస్యం చేయకుండా శూర్పణఖను విరూపిని చేయమన్నాడు శ్రీరాముడు.\n' +
          'ఆ) వాలి సుగ్రీవుల పోరు తీవ్రంగా సాగుతున్నది.\n' +
          'ఇ) అన్న ఆదేశం ప్రకారం అక్కడ నేరేడు కర్రలతో కుటీరాన్ని నిర్మించాడు లక్ష్మణుడు.\n' +
          'ఈ) శ్రీరాముడి కోరిక మేరకు ఇంద్రుడు మృతులై పడివున్న వానరులను మళ్లీ బ్రతికించాడు.\n\n' +
          '[SUBHEADER:కింది ప్రశ్నలకు నాలుగేసి వాక్యాలలో సమాధానాలు రాయండి. | 3 × 4 = 12]\n\n' +
          '4. “ప్రకృతి సందేశం” పాఠ్యభాగ కవి జీవిత విశేషాలను తెలపండి.\n\n' +
          '5. “కథానిక” ప్రక్రియను సమగ్రంగా వివరించండి.\n\n' +
          '6. “మారీచుడు” పాత్ర స్వభావాన్ని రాయండి.\n\n' +
          '[SUBHEADER:కింది ప్రశ్నలకు సూచించిన విధంగా జవాబులు గుర్తించండి. | 5 × 2 = 10]\n\n' +
          '7. గీత గీసిన పదాలకు సరైన అర్థాలను గుర్తించండి.\n' +
          'అ) అనాథలకు <u>ఆశ్రయం</u> కల్పించడం ఉత్తమ లక్షణం.\n' +
          'అ) కోరిక\nఆ) వెలుగు\nఇ) ఆధారం\nఈ) ఆహారం\n\n' +
          '8. గీత గీసిన పదాలకు సరైన పర్యాయపదాలు గుర్తించండి.\n' +
          'అ) మిత్రుడు మనలో ఉన్న <u>ఆర్తి</u> ని తొలగిస్తాడు.\n' +
          'అ) ఆకలి, క్షుధ\nఆ) కోరిక, కాంక్ష\nఇ) సంపద, ధనం\nఈ) బాధ, దుఃఖం\n\n' +
          '9. గీత గీసిన పదాలకు సూచించిన విధంగా జవాబులను గుర్తించండి.\n' +
          'అ) వేడుకల్లో <u>బంతి</u>లో కూర్చొని భోజనాలు చేస్తారు. (ప్రకృతి పదం గుర్తించండి)\n' +
          'అ) పకితి\nఆ) పదతి\nఇ) పంక్తి\nఈ) పమక్తి\n\n' +
          '10. గీత గీసిన పదాలకు నానార్థాలను గుర్తించండి.\n' +
          'అ) వాగ్గేయకారులు <u>సుధ</u> వంటి కీర్తనలను అందించారు.\n' +
          'అ) అమృతం, పాలు\nఆ) క్షీరం, పాలు\nఇ) నీరు, జలం\nఈ) పాలు, నీళ్ళు\n\n' +
          '11. గీత గీసిన పదాలకు వ్యుత్పత్త్యర్థాలను గుర్తించండి.\n' +
          'అ) ఆకాశంలో దట్టమైన <u>మేఘం</u> అలముకుంది.\n' +
          'అ) సమస్తమును వ్యాపించినది (వాయువు)\nఆ) ఆకాశంలో పయనించేది (పక్షి)\nఇ) వర్షములచే భూమిని తడుపునది (మబ్బు)\nఈ) చలనం లేనిది (కొండ)\n\n' +
          '[SUBHEADER:కింది ప్రశ్నలకు సూచించిన విధంగా జవాబులను గుర్తించండి. | 5 × 1 = 5]\n\n' +
          '12. అన్నమయ్య గొప్ప <u>సంకీర్తనాచార్యుడు</u>గా పేరుపొందాడు. (గీత గీసిన పదాన్ని విడదీసి గుర్తించండి)\n' +
          'అ) సంకీర్తనా + ఆచార్యుడు\nఆ) సంకీర్తన + ఆచార్యుడు\nఇ) సంకీర్తన + నాచార్యుడు\nఈ) సంకీర్తన + చార్యుడు\n\n' +
          '13. కింది పదాలలో “అనునాసికసంధి”కి చెందిన పదాన్ని గుర్తించండి.\n' +
          'అ) జగన్నాథుడు\nఆ) జగదీశ\nఇ) జ్ఞానార్థంబు\nఈ) జగజ్జనని\n\n' +
          '14. విద్యార్థి <u>దుశ్చేష్టితములు</u> చేయరాదు. (గీత గీసిన పదం ఏ సంధికి చెందిందో గుర్తించండి)\n' +
          'అ) శ్చుత్వ సంధి\nఆ) జశ్త్వ సంధి\nఇ) విసర్గ సంధి\nఈ) వృద్ధి సంధి\n\n' +
          '15. తెలుగు <u>సాహిత్యాభిరుచి</u> వున్నవారు అన్ని రంగాల్లో రాణిస్తారు. (విగ్రహ వాక్యం గుర్తించండి)\n' +
          'అ) సాహిత్యం వలన అభిరుచి\nఆ) సాహిత్యము నందు అభిరుచి\nఇ) సాహిత్యం యొక్క అభిరుచి\nఈ) సాహిత్యము చేత అభిరుచి\n\n' +
          '16. యుద్ధం వలన <u>చరాచరములకు</u> నష్టం కలుగుతుంది. (ఏ సమాసమో గుర్తించండి)\n' +
          'అ) ద్విగు సమాసం\nఆ) రూపక సమాసం\nఇ) ద్వంద్వ సమాసం\nఈ) అవ్యయీభావ సమాసం\n\n' +
          '[SUBHEADER:కింది ప్రశ్నలకు సూచించిన విధంగా జవాబులు రాయండి. | 9 × 1 = 9]\n\n' +
          '17. ఇమ్మహాత్ముండు మనసన్ జూడ వేడ్క నిటవచ్చెనని చెప్పిన (ఆధునిక వచనాన్ని రాయండి)\n\n' +
          '18. విరసవర్తనం తనకు తోటివారికి దుఃఖాన్ని కలిగిస్తుంది. (వ్యతిరేకార్థక వాక్యం రాయండి)\n\n' +
          '19. ప్రకృతి మానవులను రక్షిస్తున్నది. ప్రకృతి జంతుజాలాన్ని రక్షిస్తున్నది. (సంయుక్త వాక్యంగా రాయండి)\n\n' +
          '20. అన్నమయ్య గీత రచన చేశారు. అన్నమయ్య గానం చేశారు. (సంక్లిష్ట వాక్యంగా రాయండి)\n\n' +
          '21. అతడు కండక్టర్ ఉద్యోగం చేశాడు. (కర్మణి వాక్యాన్ని రాయండి)\n\n' +
          '22. “నీవు ఎక్కడలచిన ట్రైను జీవితకాలం లేటు” అని ఆరుద్ర అన్నాడు. (పరోక్ష వాక్యంగా రాయండి)\n\n' +
          '23. ముందు మాట్లాడిన వక్త అభిమానులు శ్రోతల్లో ఉండవచ్చునేమో. (ఏ రకమైన సామాన్య వాక్యమో రాయండి)\n\n' +
          '24. వర్షాలు కురవక పంటలు పండలేదు. (ఏ రకమైన సామాన్య వాక్యమో రాయండి)\n\n' +
          '25. సామర్థ్యార్థక వాక్యానికి ఒక ఉదాహరణ రాయండి.',
      },
      {
        id: 'sec-tel-2',
        name: 'విభాగం - II',
        sectionType: 'MIXED',
        instructions: 'II. సున్నితత్వం (20 మా)',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:ఈ కింది ప్రశ్నలకు 8 నుండి 10 వాక్యాలలో సమాధానాలు రాయండి. | 2 × 8 = 16]\n\n' +
          '26. ప్రత్యక్ష దైవాలు పాఠం ఆధారంగా ధర్మవ్యాధుని వ్యక్తిత్వాన్ని విశ్లేషించండి ?\n[OR]\nయుద్ధ విజేత పాఠ్య భాగ సారాంశాన్ని మీ సొంత మాటల్లో రాయండి.\n\n' +
          '27. జీవినిని ఉన్నతంగా తీర్చిదిద్దడంలో తల్లి పాత్రను వివరించండి.\n[OR]\nఆధునిక విద్య వలన కలిగే ప్రయోజనాలను విపులీకరించండి.\n\n' +
          '[SUBHEADER:కింది ప్రశ్నలకు సూచించిన విధంగా జవాబులు రాయండి. | 2 × 2 = 4]\n\n' +
          '28. “పెరుగును ఎంత చిలికినా వెన్ననే ఇస్తుంది. అలాగే మంచి వారిని ఎంత బాధించినా మంచే చేస్తారు”\n(పై వాక్యంలో గల అలంకారం గుర్తించి, లక్షణం రాయండి)\n\n' +
          '29. “నీతిం దాన తలంచి చేయఁ బని గానీ కాకపోనీ బల (వ్రా)”\n(గురులఘువులు గుర్తించి, గణ విభజన చేసి, పద్యం పేరు రాయండి)',
      },
      {
        id: 'sec-tel-3',
        name: 'విభాగం - III',
        sectionType: 'MIXED',
        instructions: 'III. సృజనాత్మకత (20 మా)',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:ఈ కింది ప్రశ్నలకు 8 నుండి 10 వాక్యాలలో సమాధానాలు రాయండి. | 2 × 8 = 16]\n\n' +
          '30. మీ పాఠశాల విద్యార్థికి వక్తృత్వ పోటీలో జిల్లాస్థాయి బహుమతి వచ్చింది. అతనిని అభినందిస్తూ అభినందన పత్రం రాయండి.\n[OR]\nమీరు పాఠశాలకు నాయకులైతే ఏయే కార్యక్రమాలను ఏవిధంగా నిర్వహిస్తారో తెలియజేస్తూ ఒక వ్యాసం రాయండి.\n\n' +
          '31. సీతారామ కళ్యాణాన్ని రాయండి.\n[OR]\nసేతువు నిర్మాణాన్ని గురించి రాయండి.\n\n' +
          '[SUBHEADER:కింది ప్రశ్నలకు సూచించిన విధంగా జవాబులు రాయండి. | 2 × 2 = 4]\n\n' +
          '32. ఊరికి వెళ్ళిన నాన్న ఎప్పుడు వస్తాడోనని కళ్ళకాయలు కాసేటట్లు ఎదురుచూశాను.\n(పై వాక్యంలోని జాతీయాన్ని గుర్తించి విడిగా రాయండి)\n\n' +
          '33. “అగస్త్యభ్రాత”–ఈ జాతీయాన్ని ఏ అర్థంలో / సందర్భంలో ఉపయోగిస్తారో రాయండి.',
      },
    ],
  },
  {
    id: 'sa-50m',
    name: '50 Marks Formative / Mid-Term',
    badge: '50M',
    examName: 'MID-TERM EXAMINATION',
    maxMarks: '50',
    time: '2 Hours',
    instructions: 'Answer all sections carefully.\nWrite neat and legible answers.',
    sections: [
      {
        id: 'sec-50-a',
        name: 'SECTION - A',
        sectionType: 'MCQ',
        instructions: 'Answer ALL questions. Each carries 1 Mark.',
        totalQuestions: '10',
        attemptCount: '10',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. What is the value of $\\sqrt{144}$?\n(A) 10\n(B) 11\n(C) 12\n(D) 14\n\n2. The boiling point of pure water at sea level is _____ °C.',
      },
      {
        id: 'sec-50-b',
        name: 'SECTION - B',
        sectionType: 'VSA_2M',
        instructions: 'Answer any SIX (6) questions.',
        totalQuestions: '7',
        attemptCount: '6',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '11. Define acceleration and write its SI unit. [MARKS:2]',
      },
      {
        id: 'sec-50-c',
        name: 'SECTION - C',
        sectionType: 'SA_4M',
        instructions: 'Answer all FIVE (5) questions.',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '18. Explain Newton’s three laws of motion with examples. [MARKS:4]',
      },
      {
        id: 'sec-50-d',
        name: 'SECTION - D',
        sectionType: 'LA_8M',
        instructions: 'Answer ONE question (Internal choice provided).',
        totalQuestions: '1',
        attemptCount: '1',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '23. (a) Explain the structure and working of the human heart with a diagram. [MARKS:8]\n[OR]\n(b) Derive the three equations of uniformly accelerated motion graphically. [MARKS:8]',
      },
    ],
  },
  {
    id: 'unit-40m',
    name: '40 Marks Unit / Slip Test',
    badge: '40M',
    examName: 'UNIT ASSESSMENT TEST',
    maxMarks: '40',
    time: '90 Mins',
    instructions: 'Answer all questions cleanly.',
    sections: [
      {
        id: 'sec-40-a',
        name: 'SECTION - A',
        sectionType: 'MIXED',
        instructions: 'Answer all 10 objective questions.',
        totalQuestions: '10',
        attemptCount: '10',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. Assertion (A): Sound needs a medium to travel.\nReason (R): Sound waves are mechanical longitudinal waves.\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
      },
      {
        id: 'sec-40-b',
        name: 'SECTION - B',
        sectionType: 'VSA_2M',
        instructions: 'Answer all 5 questions.',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '11. Write two differences between speed and velocity. [MARKS:2]',
      },
      {
        id: 'sec-40-c',
        name: 'SECTION - C',
        sectionType: 'SA_4M',
        instructions: 'Answer any THREE (3) out of 4 questions.',
        totalQuestions: '4',
        attemptCount: '3',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '16. State Archimedes’ principle and mention two applications. [MARKS:4]',
      },
      {
        id: 'sec-40-d',
        name: 'SECTION - D',
        sectionType: 'LA_8M',
        instructions: 'Answer ONE question.',
        totalQuestions: '1',
        attemptCount: '1',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '20. (a) Derive expression for kinetic energy. [MARKS:8]\n[OR]\n(b) Explain electromagnetic induction with an activity. [MARKS:8]',
      },
    ],
  },
  {
    id: 'grand-100m',
    name: 'Model Grand Test (100M)',
    badge: '100M',
    examName: 'MODEL GRAND TEST',
    maxMarks: '100',
    time: '75 Mins',
    instructions:
      'Answer all questions.\nEach question carries equal marks.\nRead questions carefully before answering.',
    sections: [
      {
        id: 'sec-nav-1',
        name: 'SECTION - A',
        sectionType: 'MCQ',
        instructions: 'Answer ALL the following questions. Each question carries 1 Mark.',
        totalQuestions: '20',
        attemptCount: '20',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. What is 25% of 200?\n(A) 25\n(B) 50\n(C) 75\n(D) 100\n\n2. The perimeter of a rectangle is 40 cm. If its length is 12 cm, what is its breadth?\n(A) 8 cm\n(B) 10 cm\n(C) 12 cm\n(D) 16 cm',
      },
    ],
  },
  {
    id: 'blank-custom',
    name: 'Blank Custom Paper (Start Empty)',
    badge: 'Custom',
    examName: 'SCHOOL EXAMINATION',
    maxMarks: '80',
    time: '3 Hours',
    instructions: 'Answer all questions.',
    sections: [
      {
        id: 'sec-blank-1',
        name: 'SECTION - A',
        sectionType: 'MIXED',
        instructions: 'Answer ALL questions.',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content: '',
      },
    ],
  },
];

export const QUESTION_SNIPPETS: Record<string, { label: string; snippet: string }> = {
  MCQ: {
    label: '+ MCQ',
    snippet:
      '1. Question text here?\n(A) Option 1\n(B) Option 2\n(C) Option 3\n(D) Option 4 [MARKS:1]',
  },
  ASSERTION_REASON: {
    label: '+ Assertion-Reason',
    snippet:
      '1. Assertion (A): Write assertion statement here.\nReason (R): Write reason statement here. [MARKS:1]\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
  },
  FILL_BLANKS: {
    label: '+ Blank (___)',
    snippet: '1. The process of _____ takes place in _____ . [MARKS:1]',
  },
  VSA_2M: {
    label: '+ 2M Q',
    snippet: '1. Define / Explain briefly in 2–3 sentences. [MARKS:2]',
  },
  SA_4M: {
    label: '+ 4M Q',
    snippet: '1. Explain in detail with suitable examples/equations. [MARKS:4]',
  },
  LA_8M_OR: {
    label: '+ 8M (OR)',
    snippet:
      '1. (a) Detailed essay / derivation question here. [MARKS:8]\n[OR]\n(b) Alternative essay question here. [MARKS:8]',
  },
  OR_LINE: {
    label: '+ [OR]',
    snippet: '[OR]',
  },
  MATCH: {
    label: '+ Match Table',
    snippet:
      '1. Match the following: [MARKS:4]\nColumn A | Column B\n(a) Item 1 | (i) Match 1\n(b) Item 2 | (ii) Match 2\n(c) Item 3 | (iii) Match 3\n(d) Item 4 | (iv) Match 4',
  },
  DIAGRAM: {
    label: '+ Diagram Q',
    snippet:
      '1. [DIAGRAM_NOTE: Paste diagram via Ctrl+V or click Insert Diagram]\nStudy the diagram carefully and answer:\n(i) Question 1 [MARKS:2]\n(ii) Question 2 [MARKS:2]',
  },
};

export function calculateSectionMarks(section: PaperSection): number {
  if (section.marksMode === 'none') return 0;
  if (section.marksMode === 'per-question') {
    const matches = Array.from((section.content || '').matchAll(/\[MARKS:\s*(\d+(?:\.\d+)?)\]/gi));
    return matches.reduce((sum, m) => sum + Number(m[1] || 0), 0);
  }
  const count = Number(section.attemptCount || section.totalQuestions || 0);
  const mpq = Number(section.marksPerQuestion || 0);
  if (Number.isNaN(count) || Number.isNaN(mpq) || count <= 0 || mpq <= 0) return 0;
  return count * mpq;
}

export function calculatePaperTotalMarks(sections: PaperSection[]): number {
  return sections.reduce((total, sec) => total + calculateSectionMarks(sec), 0);
}

const stripOuterLatexFormatting = (val: string): string => {
  let out = val.trim();
  for (let i = 0; i < 3; i++) {
    out = out
      .replace(/\\textbf\{([^{}]*)\}/g, '$1')
      .replace(/\\textit\{([^{}]*)\}/g, '$1')
      .replace(/\\emph\{([^{}]*)\}/g, '$1')
      .replace(/\\underline\{([^{}]*)\}/g, '$1');
  }
  return out.replace(/\*\*([^*]+)\*\*/g, '$1').trim();
};

const convertLatexDocumentToStructuredText = (raw: string): string => {
  let s = raw.replace(/\r\n/g, '\n');

  // Discard preamble before \begin{document}
  const docStart = s.indexOf('\\begin{document}');
  if (docStart !== -1) {
    s = s.slice(docStart + '\\begin{document}'.length);
  }
  s = s.replace(/\\end\{document\}[\s\S]*$/i, '');

  // Remove non-escaped LaTeX % comments
  s = s.replace(/(^|\n)\s*%[^\n]*/g, '$1');
  s = s.replace(/([^\n\\])%[^\n]*/g, '$1');

  // Remove harmless LaTeX layout commands
  s = s.replace(/\\(?:maketitle|noindent|centering|medskip|bigskip|smallskip|clearpage|newpage)\b/g, '');
  s = s.replace(/\\(?:vspace|hspace|setlength|pagestyle|thispagestyle)\*?\{[^}]*\}(?:\{[^}]*\})?/g, '');
  s = s.replace(/\\(?:begin|end)\{multicols\}(?:\{\d+\})?/g, '');
  s = s.replace(/\\underline\{\\hspace\*?\{[^}]*\}\}/g, '_____');
  s = s.replace(/\\rule\{[^}]*\}\{[^}]*\}/g, '_____');

  // Preserve marks hints inside \hfill [...] or \hfill (...)
  s = s.replace(/\\hfill\s*(?:\[|\()([^\])]+)(?:\]|\))/g, ' [MARKS_HINT:$1]');
  s = s.replace(/\\hfill/g, ' ');

  // Normalize \section*{...} / \section{...} / \subsection*{...}
  s = s.replace(/\\(?:sub)?section\*?\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, '\n@@SEC@@ $1\n');

  // Normalize \begin{center}...\end{center} that contain SECTION/PART headings
  s = s.replace(/\\begin\{center\}([\s\S]*?)\\end\{center\}/g, (_, inner) => {
    const cleaned = stripOuterLatexFormatting(inner.replace(/\\\\/g, ' '));
    if (/(?:section|part)\s*[-–:\s]/i.test(cleaned)) {
      return `\n@@SEC@@ ${cleaned}\n`;
    }
    return '';
  });

  // Convert \begin{tabular}...\end{tabular} into pipe table ("A | B")
  s = s.replace(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/g, (_, body) => {
    const rows = body
      .replace(/\\hline|\\cline\{[^}]*\}/g, '')
      .split(/\\\\|\n/)
      .map((r: string) => r.trim())
      .filter((r: string) => r.includes('&'))
      .map((r: string) => r.split('&').map((c: string) => c.trim()).join(' | '));
    return rows.length > 0 ? `\n${rows.join('\n')}\n` : '';
  });

  // Convert enumerate/itemize lists line-by-line
  const lines = s.split('\n');
  const outLines: string[] = [];
  const envStack: { type: 'enum' | 'item'; count: number }[] = [];

  for (const rawLine of lines) {
    let line = rawLine;
    if (/\\begin\{enumerate\}/.test(line)) {
      envStack.push({ type: 'enum', count: 0 });
      line = line.replace(/\\begin\{enumerate\}(?:\[[^\]]*\])?/g, '').trim();
      if (!line) continue;
    }
    if (/\\begin\{itemize\}/.test(line)) {
      envStack.push({ type: 'item', count: 0 });
      line = line.replace(/\\begin\{itemize\}/g, '').trim();
      if (!line) continue;
    }
    if (/\\end\{(?:enumerate|itemize)\}/.test(line)) {
      envStack.pop();
      line = line.replace(/\\end\{(?:enumerate|itemize)\}/g, '').trim();
      if (!line) continue;
    }

    if (/\\item\b/.test(line)) {
      const top = envStack[envStack.length - 1];
      if (top) {
        top.count += 1;
        if (top.type === 'enum' && envStack.length <= 1) {
          line = line.replace(/\\item\b\s*/, `\n${top.count}. `);
        } else if (top.type === 'enum') {
          const letter = String.fromCharCode(96 + top.count);
          line = line.replace(/\\item\b\s*/, `(${letter}) `);
        } else {
          line = line.replace(/\\item\b\s*/, '• ');
        }
      } else {
        line = line.replace(/\\item\b\s*/, '• ');
      }
    }
    outLines.push(line);
  }

  return outLines.join('\n');
};

/**
 * Zero-AI local parser: converts copied LaTeX, JSON code, or plain/ChatGPT exam papers
 * directly into structured PaperSection[] with Roman rows, marks formulas (e.g. 2 × 2 = 4 Marks),
 * and click-to-edit question blocks.
 */
export function parseRawCodeToSections(rawInput: string): PaperSection[] | null {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return null;

  // 1. Direct JSON paper payload support
  const jsonWrap = trimmed.match(/<!--BOARD_EXAM_JSON:([\s\S]*?)-->/);
  if (jsonWrap) {
    try {
      const parsed = JSON.parse(jsonWrap[1]);
      if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
        return parsed.sections;
      }
    } catch {
      // fall through to text/LaTeX parser
    }
  }

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : parsed?.sections;
      if (Array.isArray(arr) && arr.length > 0 && arr[0]?.content !== undefined) {
        return arr;
      }
    } catch {
      // fall through
    }
  }

  // 2. Convert LaTeX commands into structured text lines
  const normalized = convertLatexDocumentToStructuredText(trimmed);
  const lines = normalized.split('\n');

  interface DraftSec {
    name: string;
    marksHint: string;
    rawInstrLines: string[];
    bodyLines: string[];
    inBody: boolean;
  }

  const hasExplicitSecHeading = lines.some((l) => {
    const t = stripOuterLatexFormatting(l).replace(/^#{1,4}\s*/, '').trim();
    return (
      l.trim().startsWith('@@SEC@@') ||
      /^(?:SECTION|PART)\s*[-–:\s]*[A-Z0-9IVXLCDM]+\b/i.test(t)
    );
  });

  const sections: DraftSec[] = [];
  let current: DraftSec | null = null;

  const ensureSection = () => {
    if (!current) {
      current = {
        name: `SECTION - ${String.fromCharCode(65 + sections.length)}`,
        marksHint: '',
        rawInstrLines: [],
        bodyLines: [],
        inBody: false,
      };
      sections.push(current);
    }
    return current;
  };

  for (const rawLine of lines) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) {
      if (current?.inBody) current.bodyLines.push('');
      continue;
    }

    // Explicit @@SEC@@ marker or plain SECTION / PART line
    const isTaggedSec = trimmedLine.startsWith('@@SEC@@');
    const cleanForSec = stripOuterLatexFormatting(
      trimmedLine.replace(/^@@SEC@@\s*/, '').replace(/^#{1,4}\s*/, ''),
    );

    const plainSecMatch = cleanForSec.match(
      /^((?:SECTION|PART)\s*[-–:\s]*[A-Z0-9IVXLCDM]+(?:\s*[-–:]\s*[^[\]()]+)?)(.*)$/i,
    );

    if (isTaggedSec || plainSecMatch) {
      let titlePart = cleanForSec;
      let marksHint = '';

      const hintMatch = titlePart.match(/\[MARKS_HINT:\s*([^\]]+)\]/i);
      if (hintMatch) {
        marksHint = hintMatch[1].trim();
        titlePart = titlePart.replace(/\[MARKS_HINT:\s*[^\]]+\]/gi, '').trim();
      }

      const inlineFormula = titlePart.match(
        /(?:\[|\()?\s*(\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?\s*=\s*\d+(?:\.\d+)?\s*(?:M|Marks?)?|\d+(?:\.\d+)?\s*Marks?)\s*(?:\]|\))?\s*$/i,
      );
      if (inlineFormula) {
        if (!marksHint) marksHint = inlineFormula[1].trim();
        titlePart = titlePart.slice(0, inlineFormula.index).replace(/[-–:\s]+$/, '').trim();
      }

      current = {
        name: titlePart || `SECTION - ${String.fromCharCode(65 + sections.length)}`,
        marksHint,
        rawInstrLines: [],
        bodyLines: [],
        inBody: false,
      };
      sections.push(current);
      continue;
    }

    // Roman-numbered section line when no explicit SECTION - A headings are present
    const cleanLine = stripOuterLatexFormatting(trimmedLine);
    const romanSecMatch = cleanLine.match(/^([IVXLCDM]+)\.\s+(.+)$/i);
    if (!hasExplicitSecHeading && romanSecMatch && !/^(?:\d+)\.\s+/.test(cleanLine)) {
      let instrRest = romanSecMatch[2].trim();
      let marksHint = '';
      const hintM = instrRest.match(/\[MARKS_HINT:\s*([^\]]+)\]/i);
      if (hintM) {
        marksHint = hintM[1].trim();
        instrRest = instrRest.replace(/\[MARKS_HINT:\s*[^\]]+\]/gi, '').trim();
      }
      const endFormula = instrRest.match(
        /\s+(\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?\s*=\s*\d+(?:\.\d+)?\s*(?:M|Marks?)?)\s*$/i,
      );
      if (endFormula) {
        if (!marksHint) marksHint = endFormula[1].trim();
        instrRest = instrRest.slice(0, endFormula.index).trim();
      }

      current = {
        name: `SECTION - ${String.fromCharCode(65 + sections.length)}`,
        marksHint,
        rawInstrLines: [instrRest],
        bodyLines: [],
        inBody: false,
      };
      sections.push(current);
      continue;
    }

    const sec = ensureSection();
    const isQuestionStart = /^\d+\.\s+/.test(trimmedLine);
    const isOptionOrSub = /^(?:\([A-Da-d]\)|[A-Da-d]\)|\([ivx]+\)|\[OR\]|---\s*OR\s*---|\|)/i.test(trimmedLine);
    const isInstrCandidate =
      !sec.inBody &&
      !isQuestionStart &&
      !isOptionOrSub &&
      (/\\(?:textit|emph)\{/.test(trimmedLine) ||
        /^(?:Note\s*:|[IVXLCDM]+\.\s+|\([ivxlcdm]+\)\s+|Answer\b|Attempt\b|Choose\b|Fill\b|Match\b|Read\b|Observe\b|Write\b|Solve\b)/i.test(cleanLine));

    if (isInstrCandidate) {
      let instrLine = cleanLine.replace(/^\s*(?:Note\s*:\s*|[IVXLCDM]+\.\s+)/i, '').trim();
      const hintM = instrLine.match(/\[MARKS_HINT:\s*([^\]]+)\]/i);
      if (hintM) {
        if (!sec.marksHint) sec.marksHint = hintM[1].trim();
        instrLine = instrLine.replace(/\[MARKS_HINT:\s*[^\]]+\]/gi, '').trim();
      }
      const endFormula = instrLine.match(
        /\s+(\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?\s*=\s*\d+(?:\.\d+)?\s*(?:M|Marks?)?)\s*$/i,
      );
      if (endFormula) {
        if (!sec.marksHint) sec.marksHint = endFormula[1].trim();
        instrLine = instrLine.slice(0, endFormula.index).trim();
      }
      if (instrLine) sec.rawInstrLines.push(instrLine);
    } else {
      sec.inBody = true;
      // Normalize inline [MARKS_HINT:...] on a question into [MARKS:...]
      const bodyLine = trimmedLine.replace(/\[MARKS_HINT:\s*([^\]]+)\]/gi, '[MARKS:$1]');
      sec.bodyLines.push(bodyLine);
    }
  }

  // Filter out completely empty preamble-only sections
  const validDrafts = sections.filter(
    (s) => s.bodyLines.join('\n').trim().length > 0 || s.rawInstrLines.length > 0,
  );
  if (validDrafts.length === 0) return null;

  let runningQ = 0;
  return validDrafts.map((sec, idx) => {
    let bodyText = sec.bodyLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    // Keep pipe-table rows attached so Match the Following tables never split into separate questions
    bodyText = bodyText.replace(/(\|[^\n]*\n)\n+([^\n]*\|)/g, '$1$2');
    // Ensure top-level numbered questions split cleanly by \n\n (skip pipe-table rows!)
    bodyText = bodyText.replace(/([^\n])\n(\d+\.\s+(?![^\n]*\|))/g, '$1\n\n$2');
    // Keep (A)-(D) options attached to their question
    bodyText = bodyText.replace(/(\n)\n+(\s*\(?[A-Da-d][\)\.]\s+)/gi, '$1$2');

    const blocks = bodyText
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    const questionBlocks = blocks.filter((b) => /^\d+\.\s+/.test(b));
    const qCount = questionBlocks.length || blocks.length || 1;
    const instrText = sec.rawInstrLines.join(' ').trim() || 'Answer the following questions.';

    // Infer marks formula cleanly
    let attemptCount = qCount;
    let marksPerQuestion = 1;

    const formulaM = sec.marksHint.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i) ||
      instrText.match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i);

    const eachM =
      instrText.match(/(?:carries|carry|worth|each)\s+(\d+(?:\.\d+)?)\s*(?:m|marks?)/i) ||
      instrText.match(/(\d+(?:\.\d+)?)\s*(?:m|marks?)\s+each/i);

    const anyCountM = instrText.match(/\bany\s+(\d+)\b/i);

    const totalMarksHintM = sec.marksHint.match(/(\d+(?:\.\d+)?)\s*(?:m|marks?)?/i);
    const totalHintNum = totalMarksHintM ? Number(totalMarksHintM[1]) : 0;

    const qTagMarks = Array.from(bodyText.matchAll(/\[MARKS:\s*(\d+(?:\.\d+)?)\s*(?:M|Marks?)?\]/gi))
      .map((m) => Number(m[1]))
      .filter((n) => n > 0);

    if (formulaM) {
      attemptCount = Number(formulaM[1]);
      marksPerQuestion = Number(formulaM[2]);
    } else if (eachM) {
      marksPerQuestion = Number(eachM[1]);
      if (anyCountM) {
        attemptCount = Number(anyCountM[1]);
      } else if (totalHintNum > 0 && marksPerQuestion > 0) {
        attemptCount = Math.max(1, Math.round(totalHintNum / marksPerQuestion));
      } else {
        attemptCount = qCount;
      }
    } else if (totalHintNum > 0 && qCount > 0) {
      attemptCount = anyCountM ? Number(anyCountM[1]) : qCount;
      marksPerQuestion = Math.max(0.5, Number((totalHintNum / attemptCount).toFixed(2)));
    } else if (qTagMarks.length > 0) {
      marksPerQuestion = qTagMarks[0];
      attemptCount = anyCountM ? Number(anyCountM[1]) : qCount;
    }

    // Renumber questions continuously cleanly
    const renumberedBody = blocks
      .map((blk) => {
        if (/^\d+\.\s+/.test(blk)) {
          runningQ += 1;
          return blk.replace(/^\d+\.\s+/, `${runningQ}. `);
        }
        return blk;
      })
      .join('\n\n');

    return {
      id: `sec-code-${Date.now()}-${idx}`,
      name: sec.name,
      instructions: instrText,
      marksPerQuestion: String(marksPerQuestion),
      totalQuestions: String(qCount),
      attemptCount: String(attemptCount),
      sectionType: 'MIXED',
      layout: '1-col',
      numberingMode: idx === 0 ? 'restart' : 'continue',
      marksMode: 'uniform',
      content: renumberedBody,
    };
  });
}

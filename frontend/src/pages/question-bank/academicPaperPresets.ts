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
    id: 'ap-ssc-hindi-100m',
    name: 'AP SSC Hindi 100M (Board Model)',
    badge: '100M Hindi',
    examName: 'नमूना प्रश्न पत्र - 2 (09H)',
    maxMarks: '100',
    time: '3h.15 min.',
    instructions:
      'प्रश्न पत्र पढ़ने के लिए 15 मिनट का समय निर्धारित है।\nसभी प्रश्नों के उत्तर, उत्तर-पुस्तिका में ही लिखिए।\nप्रश्न पत्र में कुल छह भाग है।\nभाग III, IV और V में आंतरिक विकल्प हैं।',
    sections: [
      {
        id: 'sec-hin-1',
        name: 'भाग - I',
        sectionType: 'MIXED',
        instructions: 'निम्नलिखित प्रश्नों के उत्तर सूचना के अनुसार लिखिए। (प्रश्न संख्या 1 से 3 तक 6, 7 और अनुच्छेदों के पहला प्रश्न (अ) का उत्तर एक वाक्य में लिखना होगा। आ, इ, ई के प्रश्नों के उत्तर विकल्पों में से पहचानकर लिखना होगा।)',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'none',
        content:
          '[SUBHEADER:1) निम्नलिखित गद्यांश पढ़कर दिए गए प्रश्नों के उत्तर निर्देश के अनुसार लिखिए। | 5 M]\n\n' +
          'भारतीय स्वतंत्रता संग्राम में देश को एकता के सूत्र में बांधने के लिए एक भाषा की आवश्यकता हुई। यह काम हिंदी से ही साध्य हो सका। आज हमारे लिए एक से अधिक भाषाएं सीखना जरूरी है। जिनमें हिंदी और अंग्रेजी का स्थान महत्वपूर्ण है। हिंदी से हम सारे भारत की पहचान अच्छी तरह से कर सकते हैं। भारत के अलग-अलग प्रांतों में अलग-अलग भाषाएँ बोली जाती है।\n' +
          'प्रश्न :\n' +
          'अ) हिंदी से हम किसकी पहचान कर सकते हैं ? [2 M]\n' +
          'आ) देश को एकता के सूत्र में बांधने की आवश्यकता कब हुई? [1 M]\n' +
          '[OPTS2:A) हर्ष के समय | B) उल्लास के | C) भाषण के समय | D) स्वतंत्रता संग्राम के समय]\n' +
          'इ) भारत में किस भाषाओं का महत्वपूर्ण स्थान है? [1 M]\n' +
          '[OPTS4:A) अंग्रेजी और तेलुगु | B) तेलुगु और तमिल | C) हिंदी और तेलुगु | D) हिंदी और अंग्रेजी]\n' +
          'ई) सारे भारत की पहचान किस भाषा से होती है ? [1 M]\n' +
          '[OPTS4:A) तेलुगु | B) कन्नड़ | C) हिंदी | D) बिहार]\n\n' +
          '[SUBHEADER:2) निम्न लिखित पद्यांश पढ़कर दिए गए प्रश्नों के उत्तर निर्देश के अनुसार लिखिए। | 5 M]\n\n' +
          '[POEM]जो कुछ न्यस्थ प्रकृति में है,\nवह मनुज मात्र का धन है,\nधर्मराज उसके कण-कण का\nअधिकारी जन-जन है।।[/POEM]\n' +
          'प्रश्न :\n' +
          'अ) प्रकृति में जो कुछ निहित है, उस पर किसका अधिकार है? [2 M]\n' +
          'आ) कवि के अनुसार प्रकृति की संपदा के कण-कण के अधिकारी कौन हैं? [1 M]\n' +
          '[OPTS2:A) केवल राजा | B) केवल धनवान लोग | C) जन-जन (प्रत्येक मनुष्य) | D) केवल भाग्यशाली लोग]\n' +
          'इ) प्रकृति की संपत्ती किसके लिए है? [1 M]\n' +
          '[OPTS2:A) मनुज मात्र के लिए | B) देवता के लिए | C) सरकार के लिए | D) शक्तिशाली लोगों के लिए]\n' +
          'ई) उपर्युक्त पद्यांश में कवि कौन है ? [1 M]\n' +
          '[OPTS4:A) पंत | B) दिनकर | C) निशंक | D) रैदास]\n\n' +
          '[SUBHEADER:3) निम्नलिखित गद्यांश पढ़कर दिए गए प्रश्नों के उत्तर निर्देश के अनुसार लिखिए। | 5 M]\n\n' +
          'देखते-देखते वह दिन आ ही गया। राजा कुमारवर्मा का पड़ोसी राज्य में भव्य स्वागत हुआ। राज्य देखकर राजा आश्चर्यचकित होने लगे। चारों तरफ जलाशय भरे हुए थे, नदियाँ लबालब थीं, नहरें वह रही थीं, ठंडी बहाएं सनसनाती हुई वह रही थीं, खेत भरी हरियाली से लह-लहा रहे थे, फूलों के चमन खुशबू से महक रहे थे, बाग-बगीचे फल-फूलों से लदे थे, ये सारी चीज़ें देखकर राजा कुमारवर्मा को बेहद खुशी हुई।\n' +
          'प्रश्न :\n' +
          'अ) पड़ोसी राज्य में किसका भव्य स्वागत हुआ? [2 M]\n' +
          'आ) खुशबू से क्या महक रहे थे? [1 M]\n' +
          '[OPTS4:A) खेत | B) फूल | C) नदियाँ | D) फल]\n' +
          'इ) राज्य को देखकर कौन आश्चर्यचकित हुए ? [1 M]\n' +
          '[OPTS4:A) राजा सत्यसिंह | B) राजा जयसिंह | C) राजा कुमारवर्मा | D) राजा धर्मवीर]\n' +
          'ई) राजा कुमारवर्मा को बेहद खुशी किससे हुई? [1 M]\n' +
          '[OPTS4:A) हरियाली | B) जेवर | C) अनुशासन | D) सूखे फसल]\n\n' +
          '[SUBHEADER:4) संकेतों के आधार पर किसी एक कवि के बारे में पाँच वाक्य लिखिए। | 5 M]\n\n' +
          'अ) रहीम :\n\t\t1. पूरा नाम\n\t\t2. जीवन काल 1556-1626\n\t\t3. अकबर के मित्र\n\t\t4. संस्कृत, अरबी, फारसी\n\t\t5. रहीम सतसई, वरवै नायिका भेद\n[OR]\nआ) डॉ. रामधारी सिंह ‘दिनकर’ :\n\t\t1. जीवन काल 1908-1974\n\t\t2. सिमरिया गाँव\n\t\t3. राष्ट्र कवि\n\t\t4. ज्ञानपीठ पुरस्कार\n\t\t5. रेणुका, कुरुक्षेत्र, रश्मिरथी\n\n' +
          '[SUBHEADER:5) निम्नलिखित लेखक परिचय पढ़कर रिक्त स्थानों की पूर्ति कीजिए। | 5 M]\n\n' +
          'काका कालेलकर का पूरा नाम दत्तात्रेय बालकृष्ण कालेलकर है। उनका जन्म सन् 1885 में हुआ और सन् 1991 में उनका निधन हुआ। इन्होंने आजीवन गांधीवादी विचारधारा का पालन किया। इन्होंने हिंदुस्तानी प्रचार सभा, वर्धा के माध्यम से हिंदी की खूब सेवा की, वे राज्यसभा के सदस्य भी रह चुके हैं।\n' +
          'प्रश्न :\n' +
          'अ) काका कालेलकर का पूरा नाम _____ है।\n' +
          'आ) _____ आजीवन गांधीवादी विचारधारा का पालन किया।\n' +
          'इ) काका कालेलकर ने _____ के माध्यम से हिंदी की खूब सेवा की।\n' +
          'ई) कालेलकर का जन्म सन् _____ में हुआ।\n' +
          'उ) राज्यसभा के सदस्य _____ थे।',
      },
      {
        id: 'sec-hin-2',
        name: 'भाग - II',
        sectionType: 'MIXED',
        instructions: 'निम्नलिखित अपठित पद्यांश, गद्यांश पढ़कर दिए गए प्रश्नों के उत्तर निर्देश के अनुसार लिखिए।',
        totalQuestions: '2',
        attemptCount: '2',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:6) निम्नलिखित अपठित पद्यांश पढ़कर दिए गए प्रश्नों के उत्तर निर्देश के अनुसार लिखिए। | 5 M]\n\n' +
          '[POEM]एक दिन ही रहता है\nघास के झूले में झूलता है।\nचाँदी जैसा चमकता है\nचाँदनी को भी लाजाता है।\nघास का फूल धरती का लाडला रे गत्ता।[/POEM]\n' +
          'प्रश्न :\n' +
          'अ) घास का फूल कितने दिन रहता है? [2 M]\n' +
          'आ) घास का फूल कैसा चमकता है? [1 M]\n' +
          '[OPTS4:A) चाँदी सा | B) सोने सा | C) लोहे सा | D) ताँबे सा]\n' +
          'इ) फूल किसके झूले में झूलता है? [1 M]\n' +
          '[OPTS4:A) लड़की के | B) डाली के | C) घास के | D) बंस के]\n' +
          'ई) धरती का लाडला कौन है? [1 M]\n' +
          '[OPTS4:A) गुलाब | B) घास का फूल | C) चमेली | D) जूही]\n\n' +
          '[SUBHEADER:7) निम्नलिखित अपठित गद्यांश पढ़कर दिए गए प्रश्नों के उत्तर निर्देश के अनुसार लिखिए। | 5 M]\n\n' +
          'भारत गाँवों का देश है। आजादी के पहले लगभग सात लाख गाँव थे। आज करीब बारह लाख गाँव हैं। भारत की पचहत्तर प्रतिशत आबादी इन गाँवों में रहती है। भारत तो गाँवों में ही रहता है। इस कारण “गाँवों की उन्नति देश की उन्नति है”।\n' +
          'प्रश्न :\n' +
          'अ) भारत की कितनी प्रतिशत आबादी गाँवों में रहती है? [2 M]\n' +
          'आ) अनुच्छेद के अनुरूप वाक्य का सही क्रम पहचानिए। [1 M]\n' +
          'भारत गाँवों का देश है। | गाँवों का देश भारत है। | भारत देश का गाँवों है।\n' +
          'इ) गाँवों की उन्नति देश की उन्नति है। (वाक्य का सही प्रश्नवाचक रूप पहचान कर लिखिए।) [1 M]\n' +
          'क्या उन्नति देश की उन्नति है? | कौन उन्नति देश की उन्नति है? | किसकी उन्नति देश की उन्नति है?\n' +
          'ई) अनुच्छेद में दिया गया “ ” चिह्न किसको सूचित करता है? [1 M]\n' +
          'योजक चिह्न | उद्धारण चिह्न | अल्प विराम',
      },
      {
        id: 'sec-hin-3',
        name: 'भाग - III',
        sectionType: 'MIXED',
        instructions: 'नीचे दिए गए प्रश्नों के उत्तर चार वाक्यों में लिखिए।',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:निम्नलिखित प्रश्नों के उत्तर लिखिए। | 4 × 4 = 16 M]\n\n' +
          '8. अ) कहि रहीम.......... साँचे मीत ।।\n[OR]\nआ) प्रकृति की कौन-कौन सी चीज़ें मन को छू लेती है?\n\n' +
          '9. अ) अपनी दादी के प्रति हामिद की भावनाएँ कैसी थी? अपने शब्दों में लिखिए।\n[OR]\nआ) किन-किन देशों में हिंदी की माँग बढ़ती जा रही है?\n\n' +
          '10. अ) लक्ष्मीबाई को किस बात की चिंता सता रही है?\n[OR]\nआ) भारत को भ्रष्टाचार से मुक्त कराने में छात्रों का क्या योगदान होगा?\n\n' +
          '11. अ) “प्रार्थना करने वाले होठों से कहीं अच्छे सहायता करने वाले हाथ हैं,” - पंक्ति का भाव स्पष्ट कीजिए।\n[OR]\nआ) राजू ने अपने स्कूल को किस तरह उपहार समर्पित किया?',
      },
      {
        id: 'sec-hin-4',
        name: 'भाग - IV',
        sectionType: 'MIXED',
        instructions: 'नीचे दिए गए प्रश्नों के उत्तर सूचना के अनुसार लिखिए।',
        totalQuestions: '2',
        attemptCount: '2',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:12. किसी एक प्रश्न का उत्तर आठ वाक्यों में लिखिए। | 1 × 8 = 8 M]\n\n' +
          '1) “वर्षा ऋतु हमेशा सबकी प्रिय ऋतु हैं”, कविता के आधार पर अपने विचार प्रकट कीजिए। ऐसा क्यों?\n[OR]\n2) श्रीकृष्ण के प्रति मीरा की भक्ति भावना कैसी है ? अपने शब्दों में लिखिए।\n\n' +
          '[SUBHEADER:13. किसी एक प्रश्न का उत्तर आठ वाक्यों में लिखिए। | 1 × 8 = 8 M]\n\n' +
          '1) चिमटा खरीदते समय हामिद में कौन-सा भाव व्यक्त हुए है? कहानी के आधार पर स्पष्ट कीजिए।\n[OR]\n2) साहस, वीरता, आत्मविश्वास और आत्मनिर्भरता जैसे महान गुण वीरांगना लक्ष्मीबाई में दिखते हैं। एकांकी के आधार पर लक्ष्मीबाई की देशभक्ति स्पष्ट कीजिए।',
      },
      {
        id: 'sec-hin-5',
        name: 'भाग - V',
        sectionType: 'MIXED',
        instructions: 'निम्न लिखित प्रश्नों के उत्तर सूचना के अनुसार लिखिए।',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:14. किसी एक प्रश्न का उत्तर लिखिए। | 1 × 6 = 6 M]\n\n' +
          'अ) सरिता हैदराबाद में रहती है। उसे हिंदी की पुस्तकों की आवश्यकता है। तथ्य को आधार बनाकर पुस्तक विक्रेता के नाम पत्र लिखिए।\n[OR]\nआ) विहार यात्रा जाने की अनुमति और पैसे माँगते हुए अपने पिताजी को पत्र लिखिए।\n\n' +
          '[SUBHEADER:15. किसी एक विषय पर 6 वाक्यों में निबंध लिखिए। | 1 × 6 = 6 M]\n\n' +
          'अ) पर्यावरण - प्रदूषण\nआ) दूरदर्शन\n\n' +
          '[SUBHEADER:16. मेरे प्रिय हिंदी लेखक | 1 × 6 = 6 M]\n\n' +
          'लेखक का नाम\nलेखक का जन्म\nसाहित्य का रूप (विधा)\nप्रसिद्ध रचना / रचनाएँ\nविशेषताएँ / पुरस्कार (सम्मान)\nप्रिय होने के कारण',
      },
      {
        id: 'sec-hin-6',
        name: 'भाग - VI (भाषा की बात)',
        sectionType: 'MIXED',
        instructions: 'निम्न लिखित प्रश्नों के उत्तर सूचना के अनुसार लिखिए।',
        totalQuestions: '15',
        attemptCount: '15',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:निम्नलिखित प्रश्नों के सही उत्तर पहचानकर लिखिए। | 15 × 1 = 15 M]\n\n' +
          '17. आज का <u>सूर्य</u> देखो, कितना प्यारा, कितना शीतल है। (रेखांकित शब्द का तद्भव रूप पहचानिए।)\nसूरथा | सूरज | सुरर्ज\n\n' +
          '18. सफलता अवश्य हमारे कदम <u>चूमेगी</u>। (वाक्य में क्रिया शब्द पहचानिए।)\nचूमेगी | सफलता | अवश्य\n\n' +
          '19. उन्नीस सौ छीहत्तर (हिंदी अक्षरों को पढ़कर संख्याओं को विकल्पों में से पहचानकर लिखिए।)\n1900 | 1947 | 1974\n\n' +
          '20. पकड़ पारी _____ धार झूलता है मेरा मन। (सही कारक चिह्न को विकल्पों में से पहचानकर लिखिए।)\nकी | का | से\n\n' +
          '21. <u>पृथ्वी</u> पर मानव ने काफ़ी प्रगति कर ली थी। (रेखांकित शब्द का सही पर्याय शब्द पहचानिए।)\nजल | धरती | आकाश\n\n' +
          '22. एक समय था जब <u>शास्त्रीय</u> संगीत के सामने लोकगीत को हेय समझा जाता था। (विलोम शब्द पहचानिए।)\nनिशास्त्रीय | परशास्त्रीय | अशास्त्रीय\n\n' +
          '23. हम खुशियों के दीप जला, <u>जीवनज्योत</u> जलायेंगे। (रेखांकित शब्द का समास लिखिए।)\nद्वंद्व समास | तत्पुरुष समास | बहुव्रीहि समास\n\n' +
          '24. मार्ग में <u>हिमालय</u> अड़ जाता है। (रेखांकित शब्द का संधि विच्छेद पहचानिए।)\nहिम + आलय | हिमा + आलय | हिमा + अलय\n\n' +
          '25. क्या, तुम अपने परिवार के साथ <u>सकुशल</u> हो? (रेखांकित शब्द का उपसर्ग पहचानिए।)\nसु | स | कुशल\n\n' +
          '26. लेखक ने गोदावरी नदी के <u>प्राकृतिक</u> सौंदर्य का वर्णन किया है। (रेखांकित शब्द का प्रत्यय पहचानिए।)\nक | प्र | इक\n\n' +
          '27. भारतीय सेना ने दुश्मनों की नींद हराम कर दी।। (रेखांकित शब्द का मुहावरा पहचानिए।)\nदुश्मनों | नींद हराम करना | सेना ने\n\n' +
          '28. वह रविदास का <u>शिष्य</u> है। (वाक्य का लिंग परिवर्तन विकल्पों में से पहचानकर लिखिए।)\nवह रविदास की शिष्या है। | वह रविदास का शिष्य है। | वे रविदास का शिष्या है।\n\n' +
          '29. दादुर टर-टर करते हैं। (वाक्य का वचन परिवर्तन रूप विकल्पों में से पहचानकर लिखिए।)\nदादुर टर-टर करते हैं। | दादुर टर-टर करती है। | दादुर टर-टर करता है।\n\n' +
          '30. हम सही-गलत में भेद कर सकते हैं। (वाक्य का भूतकाल रूप पहचानकर लिखिए।)\nहम सही-गलत में भेद किया था। | हम सही-गलत में भेद करेंगे। | हम सही-गलत में भेद करती हैं।\n\n' +
          '31. वह ने यह काम किया। (वाक्य का शुद्ध रूप विकल्पों में से पहचानकर लिखिए।)\nवह काम किया। | वह ने काम किया। | उसने यह काम किया।',
      },
    ],
  },
  {
    id: 'ap-ssc-english-100m',
    name: 'AP SSC English 100M (Board Model)',
    badge: '100M English',
    examName: 'MODEL QUESTION PAPER - 1',
    maxMarks: '100',
    time: '3 Hrs. 15 Min.',
    instructions:
      'The question paper has 35 questions in three sections (A, B and C).\nAnswer all the questions on a separate answer booklet.\n15 minutes are allotted exclusively for reading the question paper and 3 hours for writing the answers.\nAnswer all the questions of Section - B (Grammar & Vocabulary) in the same order at one place in your answer booklet.',
    sections: [
      {
        id: 'sec-eng-a',
        name: 'SECTION - A',
        sectionType: 'MIXED',
        instructions: 'READING COMPREHENSION (30 Marks)',
        totalQuestions: '15',
        attemptCount: '15',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'none',
        content:
          '[SUBHEADER:(Q.No. 1 - 5) Read the following passage carefully. | 5 × 2 = 10 M]\n\n' +
          'The house—the only one in the entire valley—sat on the crest of a low hill. From this height one could see the river and the field of ripe corn dotted with the flowers that always promised a good harvest. The only thing the earth needed was a downpour or at least a shower.\n' +
          '**Now, answer the following questions.**\n' +
          '1. Where was Lencho’s house situated?\n' +
          '2. What could one see from the crest of the low hill?\n' +
          '3. What was the only thing the earth needed? [1x1]\n(A) Strong wind\n(B) A downpour or a shower\n(C) Bright sunlight\n' +
          '4. The flowers on the corn field always promised _____ .\n(A) a storm\n(B) a good harvest\n(C) a drought\n' +
          '5. Find the synonym of the word “top / peak” from the passage.\n(A) valley\n(B) crest\n(C) shower\n\n' +
          '[SUBHEADER:(Q.No. 6 - 10) Read the following stanza carefully. | 5 × 1 = 5 M]\n\n' +
          '[POEM]The way a crow\nShook down on me\nThe dust of snow\nFrom a hemlock tree\nHas given my heart\nA change of mood.[/POEM]\n' +
          '**Now, answer the following questions.**\n' +
          '6. Who shook down the dust of snow?\n' +
          '7. Which tree is mentioned in the stanza?\n' +
          '8. What change did the snow bring to the poet?\n(A) Change of dress\n(B) Change of mood\n(C) Change of home\n' +
          '9. Name the poet of the above lines.\n(A) Robert Frost\n(B) Walt Whitman\n(C) Robin Klein\n' +
          '10. The tone of the stanza shifts from:\n(A) anger to fear\n(B) gloom to hope\n(C) pride to shame\n\n' +
          '[SUBHEADER:(Q.No. 11 - 15) Read the following passage carefully and choose the correct answers. | 5 × 1 = 5 M]\n\n' +
          'Mrs. Pumphrey was worried about Tricki because he refused to eat even his favourite dishes and spent all his time lying on a rug, panting.\n' +
          '11. Who was Tricki?\n(A) A cat\n(B) A pet dog\n(C) A parrot\n' +
          '12. Why was Mrs. Pumphrey worried?\n(A) Tricki ran away\n(B) Tricki stopped eating\n(C) Tricki broke a vase\n' +
          '13. What was Tricki doing on the rug?\n(A) Playing\n(B) Barking\n(C) Panting\n' +
          '14. Who is the narrator of the story?\n(A) James Herriot\n(B) Ruskin Bond\n(C) Robert Arthur\n' +
          '15. Choose the word similar in meaning to “worried”:\n(A) anxious\n(B) happy\n(C) careless\n\n' +
          '[SUBHEADER:16. Study the following table and answer the questions given below. | 5 × 2 = 10 M]\n\n' +
          'Student | Maths | Science | English | Total\n' +
          'Raju | 92 | 88 | 85 | 265\n' +
          'Anitha | 85 | 94 | 91 | 270\n' +
          'Kiran | 78 | 81 | 84 | 243\n' +
          '(a) Who scored the highest total marks?\n' +
          '(b) How many marks did Raju score in Science?\n' +
          '(c) Which subject did Anitha score the lowest in?\n' +
          '(d) What is the difference between Anitha’s and Kiran’s total marks?\n' +
          '(e) Name the student who topped in Mathematics.',
      },
      {
        id: 'sec-eng-b',
        name: 'SECTION - B',
        sectionType: 'MIXED',
        instructions: 'GRAMMAR & VOCABULARY (40 Marks)',
        totalQuestions: '16',
        attemptCount: '16',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:17. Combine the following sentences using “who”. | 2 M]\n' +
          'Nelson Mandela led the freedom struggle. He became the President of South Africa.\n\n' +
          '[SUBHEADER:18. Change the following sentence into Passive Voice. | 2 M]\n' +
          'Lencho wrote a letter to God.\n\n' +
          '[SUBHEADER:19. Combine the following sentences using “so...that”. | 2 M]\n' +
          'The box was very heavy. The boy could not lift it.\n\n' +
          '[SUBHEADER:20. Fill in the blanks with suitable prepositions given in brackets. | 2 × 1 = 2 M]\n' +
          '(a) She is fond _____ music. (of / off / for)\n' +
          '(b) We started early _____ the morning. (at / in / on)\n\n' +
          '[SUBHEADER:21. Fill in the blanks with suitable forms of the verbs given in brackets. | 2 × 1 = 2 M]\n' +
          '(a) Ravi _____ (go) to school by bus every day.\n' +
          '(b) They _____ (play) cricket when it started raining.\n\n' +
          '[SUBHEADER:22. Your friend wastes a lot of time on mobile games. Advise him to focus on studies. | 2 M]\n\n' +
          '[SUBHEADER:23. Change the following into a polite request. | 2 M]\n' +
          'You to a stranger: “Tell me the way to the railway station.”\n\n' +
          '[SUBHEADER:24. Change the following into Indirect Speech. | 2 M]\n' +
          'The teacher said, “The Earth revolves around the Sun.”\n\n' +
          '[SUBHEADER:25. Read the paragraph and write the synonyms of the underlined words. | 4 × 1 = 4 M]\n' +
          'It was a <u>peaceful</u> (a) village surrounded by <u>huge</u> (b) hills. The people were <u>kind</u> (c) and <u>generous</u> (d) to travellers.\n\n' +
          '[SUBHEADER:26. Read the paragraph and write the antonyms of the underlined words. | 4 × 1 = 4 M]\n' +
          'He felt <u>proud</u> (a) of his <u>success</u> (b), though his <u>ancient</u> (c) house looked <u>simple</u> (d).\n\n' +
          '[SUBHEADER:27. Complete the spelling with appropriate vowel clusters / letters. | 2 × 1 = 2 M]\n' +
          '(a) b _ _ utiful     (b) sc _ _ nce\n\n' +
          '[SUBHEADER:28. Arrange the following words under correct headings. | 4 × ½ = 2 M]\n' +
          'doctor, honest, courage, bravely\n' +
          'Person | Quality | Adjective | Adverb\n | | | \n\n' +
          '[SUBHEADER:29. Complete the following sentences using the correct words from brackets. | 4 × 1 = 4 M]\n' +
          '(a) Please _____ (accept / except) my invitation.\n' +
          '(b) The bird flew _____ (above / over) the trees.\n' +
          '(c) She speaks English _____ (fluent / fluently).\n' +
          '(d) Honesty is the best _____ (policy / police).\n\n' +
          '[SUBHEADER:30. Read the following passage and edit the underlined parts. | 4 × 1 = 4 M]\n' +
          'Yesterday I <u>go</u> (a) to the market with my sister. We bought <u>an</u> (b) kilo of apples <u>but</u> (c) some fresh oranges. It was <u>many</u> (d) fun.\n\n' +
          '[SUBHEADER:31. Choose the right word meanings (Dictionary Entry). | 2 × 1 = 2 M]\n' +
          'courage (n): the ability to do something frightening.\n' +
          '(a) What part of speech is “courage”?     (b) Write the noun form of “brave”.\n\n' +
          '[SUBHEADER:32. Match the following one-word substitutes with their meanings. | 4 × ½ = 2 M]\n' +
          'Column - A | Column - B\n' +
          '1. Optimist | (a) One who cannot read or write\n' +
          '2. Illiterate | (b) One who looks at the bright side of things\n' +
          '3. Biography | (c) A person who travels for pleasure\n' +
          '4. Tourist | (d) Life story written by someone else',
      },
      {
        id: 'sec-eng-c',
        name: 'SECTION - C',
        sectionType: 'MIXED',
        instructions: 'CREATIVE EXPRESSION (30 Marks)',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'none',
        content:
          '[SUBHEADER:33. Conversation / Diary Entry | 10 M]\n\n' +
          '(A) Imagine you are Lencho. After receiving the money from the post office, you feel angry thinking the staff stole the rest. Write a possible conversation between you and your wife.\n[OR]\n' +
          '(B) Imagine you are Anne Frank. Write a diary entry describing your feelings after being punished by Mr. Keesing for talking in class.\n\n' +
          '[SUBHEADER:34. Letter Writing / Biographical Sketch | 10 M]\n\n' +
          '(A) Write a letter to your friend inviting him/her to spend the summer vacation in your village.\n[OR]\n' +
          '(B) Write a biographical sketch of Dr. A. P. J. Abdul Kalam using the hints: Born 15 Oct 1931, Rameswaram – Aerospace Scientist – Missile Man of India – 11th President of India (2002–2007) – Bharat Ratna (1997) – Wings of Fire.\n\n' +
          '[SUBHEADER:35. Story Framing / Poster Making | 10 M]\n\n' +
          '(A) Write a meaningful story using the hints: A thirsty crow – hot summer day – little water in pot – picks pebbles – drops into pot – water rises – drinks and flies away happily.\n[OR]\n' +
          '(B) Prepare a neat poster on “SAVE WATER – SAVE LIFE” highlighting at least five practical ways students can conserve water at school and home.',
      },
    ],
  },
  {
    id: 'ap-ssc-physical-science-50m',
    name: 'AP SSC Physical Science 50M (Board Model)',
    badge: '50M Phy Sci',
    examName: 'S.S.C. PUBLIC EXAMINATIONS (2026 - 2027) — MODEL PAPER - 3',
    maxMarks: '50',
    time: '2 Hours',
    instructions:
      'Question paper consists of 4 sections and 17 Questions.\nInternal Choice is there only for Q.No. 12 in Section - III and for all the Questions in Section - IV.\nIn the duration of 2 hours, 15 minutes of time is allotted to read the Question paper.\nAll answers should be written in the answer booklet only.\nAnswers should be written neatly and legibly.',
    sections: [
      {
        id: 'sec-ps-1',
        name: 'SECTION - I',
        sectionType: 'MIXED',
        instructions: '1) Answer ALL the Questions.\n2) Each question carries 1 mark.',
        totalQuestions: '8',
        attemptCount: '8',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. Anitha: A chemical equation should always be balanced.\nSowmya: Balancing a chemical equation is optional.\nWhose opinion is correct?\n\n' +
          '2. A farmer finds that the soil in a field is too acidic for proper plant growth. What type of substance could be added to the soil to reduce its acidity?\n\n' +
          '3. Ravi and his friend Sai disagree about which type of toothpaste should be used to help prevent tooth decay. What would you suggest?\n' +
          '(A) Use a basic toothpaste to neutralise excess acid\n' +
          '(B) Use an acidic toothpaste to increase mouth acidity\n' +
          '(C) Use a neutral toothpaste with pH 7\n' +
          '(D) Use only water to clean the teeth\n\n' +
          '4. A group of students is discussing which material should be used for electrical wires. Different suggestions are given. Which material should the group agree upon? [1x4]\n' +
          '(A) Copper\n' +
          '(B) Mercury\n' +
          '(C) Phosphorus\n' +
          '(D) Iodine\n\n' +
          '5. Write the formula of Propene?\n\n' +
          '6. Aditya has the misconception that a virtual image can be obtained on a screen. What question would help Aditya identify the condition required for an image to be obtained on a screen?\n\n' +
          '7. The power of a lens is measured in: _____ [1x4]\n' +
          '(A) Metre\n' +
          '(B) Watt\n' +
          '(C) Dioptre\n' +
          '(D) Pascal\n\n' +
          '8. A student wants to verify Ohm’s law using a simple circuit. Suggest one method she can make in the circuit to obtain a different current while keeping the resistance constant.',
      },
      {
        id: 'sec-ps-2',
        name: 'SECTION - II',
        sectionType: 'VSA_2M',
        instructions: '1) Answer ALL the Questions.\n2) Each question carries 2 marks.',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '9. Write the name and formula of the compounds formed when a $\\text{CH}_3$ group is attached to:\n' +
          'i) OH group     ii) COOH group\n\n' +
          '10. A group has two lenses of powers $+2\\text{ D}$ and $-2\\text{ D}$. They need a lens that converges light among them. Which lens should they select? Why?\n\n' +
          '11. A student is using two wires made of the same material. The first wire is longer than the second wire. If the same potential difference is applied across both wires, which wire would you expect to have a lower electric current? Give a reason.',
      },
      {
        id: 'sec-ps-3',
        name: 'SECTION - III',
        sectionType: 'SA_4M',
        instructions: '1) Answer ALL the Questions.\n2) Each question carries 4 marks.',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '12. (A) Draw the ray diagrams of image formed when the object is placed in front of a bi-convex lens in the following positions: a) beyond $2F_1$     b) At focus $F_1$\n' +
          '[OR]\n' +
          '(B) Draw a diagram to show the water of crystallization in salts?\n\n' +
          '13. Arun observes that an acidic solution turns blue litmus red. His friend Ravi says that an acid will turn every indicator red.\n' +
          '1) Whose statement is correct?\n' +
          '2) What happens to blue litmus in $\\text{HCl}$ solution?\n' +
          '3) What colour develops by phenolphthalein in $\\text{HCl}$ solution?\n' +
          '4) Name one olfactory indicator.\n\n' +
          '14. A student is given a spherical mirror. When parallel light rays are incident on it, the reflected rays meet at a point $15\\text{ cm}$ in front of the mirror.\n' +
          'Answer the following questions:\n' +
          'i) Identify the type of mirror.\n' +
          'ii) What is the point at which the reflected rays meet called?\n' +
          'iii) Find its focal length.\n' +
          'iv) Calculate its radius of curvature.',
      },
      {
        id: 'sec-ps-4',
        name: 'SECTION - IV',
        sectionType: 'LA_8M',
        instructions: '1) Answer ALL the Questions.\n2) Each question carries 8 marks.\n3) Each question has an internal choice.',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '15. (A) Explain the following:\n' +
          'i) Twinkling of stars     ii) Formation of rainbow\n' +
          '[OR]\n' +
          '(B) (i) Derive $H = i^2Rt$\n' +
          '(ii) An electric iron of resistance $20\\,\\Omega$ takes a current of $5\\text{ A}$. Calculate the heat developed in $30\\text{ s}$.\n\n' +
          '16. (A) Write the balanced chemical equations for the following reactions:\n' +
          'a) Calcium hydroxide + Carbon dioxide $\\rightarrow$ Calcium carbonate + Water\n' +
          'b) Zinc + Silver nitrate $\\rightarrow$ Zinc nitrate + Silver\n' +
          'c) Aluminium + Copper chloride $\\rightarrow$ Aluminium chloride + Copper\n' +
          'd) Barium chloride + Potassium sulphate $\\rightarrow$ Barium sulphate + Potassium chloride\n' +
          '[OR]\n' +
          '(B) Explain the cleansing action of soap with a neat labelled diagram.\n\n' +
          '17. (A) Describe, with the help of an activity, how to draw the magnetic field lines around a bar magnet.\n' +
          '[OR]\n' +
          '(B) How do metals react with solutions of other metal salts? Describe an activity.',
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

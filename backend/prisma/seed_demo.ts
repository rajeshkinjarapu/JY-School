import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function ensureDemoExtraColumns() {
  const statements = [
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "pattern" TEXT DEFAULT 'CUSTOM'`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "sectionsJson" TEXT`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "marksPerQuestion" DOUBLE PRECISION DEFAULT 4`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "targetClassNames" TEXT`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "targetClassIds" TEXT`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "allowRetake" BOOLEAN DEFAULT true`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "shuffleQuestions" BOOLEAN DEFAULT false`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "showResultImmediately" BOOLEAN DEFAULT true`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "answerKeyPublished" BOOLEAN DEFAULT true`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "strictLockMode" BOOLEAN DEFAULT false`,
    `ALTER TABLE "CompetitiveExamQuestion" ADD COLUMN IF NOT EXISTS "masterQuestionId" TEXT`,
    `ALTER TABLE "CompetitiveExamQuestion" ADD COLUMN IF NOT EXISTS "explanation" TEXT`,
  ];
  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql).catch(() => {});
  }
}

async function safeDelete(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch {
    // Table may not exist yet or already empty
  }
}

async function main() {
  const dbUrl = (process.env.DATABASE_URL || '').toLowerCase();
  const forceFlag = process.argv.includes('--force-demo');
  if (!dbUrl.includes('demo') && !forceFlag) {
    throw new Error(
      'SAFETY ABORT: seed_demo.ts refused to run because DATABASE_URL does not point to a demo database (name must contain "demo").'
    );
  }

  console.log('🌱 Starting isolated Commercial Sales Demo seed...');
  await ensureDemoExtraColumns();

  // Clear existing demo data safely in dependency order
  await safeDelete(() => prisma.competitiveExamResponse.deleteMany());
  await safeDelete(() => prisma.competitiveExamSubmission.deleteMany());
  await safeDelete(() => prisma.competitiveExamQuestion.deleteMany());
  await safeDelete(() => prisma.competitiveExam.deleteMany());
  await safeDelete(() => prisma.masterQuestion.deleteMany());
  await safeDelete(() => prisma.answerKey.deleteMany());
  await safeDelete(() => prisma.generatedPaper.deleteMany());
  await safeDelete(() => prisma.studentTransport.deleteMany());
  await safeDelete(() => prisma.routeStop.deleteMany());
  await safeDelete(() => prisma.transportRoute.deleteMany());
  await safeDelete(() => prisma.transportStaff.deleteMany());
  await safeDelete(() => prisma.transportFuelLog.deleteMany());
  await safeDelete(() => prisma.transportMaintenanceLog.deleteMany());
  await safeDelete(() => prisma.vehicle.deleteMany());
  await safeDelete(() => prisma.gatePass.deleteMany());
  await safeDelete(() => prisma.homework.deleteMany());
  await safeDelete(() => prisma.mark.deleteMany());
  await safeDelete(() => prisma.examAnswerKey.deleteMany());
  await safeDelete(() => prisma.examPlan.deleteMany());
  await safeDelete(() => prisma.exam.deleteMany());
  await safeDelete(() => prisma.attendance.deleteMany());
  await safeDelete(() => prisma.teacherAttendance.deleteMany());
  await safeDelete(() => prisma.feePayment.deleteMany());
  await safeDelete(() => prisma.feeDiscount.deleteMany());
  await safeDelete(() => prisma.feeStructure.deleteMany());
  await safeDelete(() => prisma.feeHead.deleteMany());
  await safeDelete(() => prisma.feeGroup.deleteMany());
  await safeDelete(() => prisma.salary.deleteMany());
  await safeDelete(() => prisma.leaveRequest.deleteMany());
  await safeDelete(() => prisma.timetable.deleteMany());
  await safeDelete(() => prisma.classSubjectTeacher.deleteMany());
  await safeDelete(() => prisma.subject.deleteMany());
  await safeDelete(() => prisma.student.deleteMany());
  await safeDelete(() => prisma.teacher.deleteMany());
  await safeDelete(() => prisma.class.deleteMany());
  await safeDelete(() => prisma.announcementRead.deleteMany());
  await safeDelete(() => prisma.announcement.deleteMany());
  await safeDelete(() => prisma.message.deleteMany());
  await safeDelete(() => prisma.notification.deleteMany());
  await safeDelete(() => prisma.auditLog.deleteMany());
  await safeDelete(() => prisma.event.deleteMany());
  await safeDelete(() => prisma.schoolSettings.deleteMany());
  await safeDelete(() => prisma.user.deleteMany());

  // 1. Sample School Profile
  await prisma.schoolSettings.create({
    data: {
      schoolName: 'Rajesh International Academy',
      address: 'Knowledge Park Campus, Cyber Towers Road, Hyderabad',
      phone: '+91 90000 12345',
      email: 'demo@rajeshacademy.edu.in',
      website: 'https://rajeshacademy.edu.in',
      currentYear: '2026-2027',
      examGradingSystem: 'CBSE Standard (A1-E2)',
      examAutoPublish: true,
      examSendSms: true,
      examShowGradesOnAdmitCard: true,
      upiId: 'rajeshacademy@upi',
    },
  });

  // 1b. Seed WebsiteSettings for Public Website (if table exists)
  await prisma
    .$executeRawUnsafe(
      `INSERT INTO "WebsiteSettings" (
        "id", "heroTitle", "heroSubtitle", "heroDescription",
        "contactPhone", "contactEmail", "contactAddress",
        "headerConfigJson", "footerConfigJson", "updatedAt"
      ) VALUES (
        '1',
        'Shaping Brilliant Minds, Building Futures',
        'IIT / NEET / OLYMPIAD FOUNDATION',
        'At Rajesh International Academy, we nurture young minds with knowledge, values, and skills to become responsible global citizens.',
        '+91 90000 12345',
        'demo@rajeshacademy.edu.in',
        'Knowledge Park Campus, Cyber Towers Road, Hyderabad',
        NULL,
        NULL,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT ("id") DO UPDATE SET
        "heroDescription" = EXCLUDED."heroDescription",
        "contactPhone" = EXCLUDED."contactPhone",
        "contactEmail" = EXCLUDED."contactEmail",
        "contactAddress" = EXCLUDED."contactAddress",
        "headerConfigJson" = NULL,
        "footerConfigJson" = NULL,
        "updatedAt" = CURRENT_TIMESTAMP`
    )
    .catch(() => {});

  // 2. Demo Login Accounts (All with password: Demo@123)
  const demoPasswordHash = await bcrypt.hash('Demo@123', 10);

  const superAdmin = await prisma.user.create({
    data: {
      name: 'Demo Super Admin',
      email: 'admin@demo.school',
      password: demoPasswordHash,
      plainPassword: 'Demo@123',
      role: 'SUPER_ADMIN',
      phone: '9000000001',
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Dr. Kavitha Rao (Principal)',
      email: 'principal@demo.school',
      password: demoPasswordHash,
      plainPassword: 'Demo@123',
      role: 'ADMIN',
      phone: '9000000002',
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Ramesh Security Officer',
      email: 'security@demo.school',
      password: demoPasswordHash,
      plainPassword: 'Demo@123',
      role: 'SECURITY',
      phone: '9000000008',
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Venkat Transport Incharge',
      email: 'transport@demo.school',
      password: demoPasswordHash,
      plainPassword: 'Demo@123',
      role: 'TRANSPORT_MANAGER',
      phone: '9000000009',
      isActive: true,
    },
  });

  // 3. Teachers
  const teacherDefs = [
    {
      name: 'Prof. Arjun Sharma',
      email: 'teacher@demo.school',
      phone: '9000000011',
      empId: 'EMP-DEMO-01',
      qual: 'M.Sc Mathematics, B.Ed',
      spec: 'Mathematics (IIT-JEE)',
    },
    {
      name: 'Dr. Sneha Iyer',
      email: 'sneha.demo@demo.school',
      phone: '9000000012',
      empId: 'EMP-DEMO-02',
      qual: 'Ph.D Physics',
      spec: 'Physics & Mechanics',
    },
    {
      name: 'Mr. Vikram Reddy',
      email: 'vikram.demo@demo.school',
      phone: '9000000013',
      empId: 'EMP-DEMO-03',
      qual: 'M.Sc Chemistry',
      spec: 'Organic & Inorganic Chemistry',
    },
    {
      name: 'Ms. Ananya Nair',
      email: 'ananya.demo@demo.school',
      phone: '9000000014',
      empId: 'EMP-DEMO-04',
      qual: 'M.A English, B.Ed',
      spec: 'English Literature',
    },
  ];

  const createdTeachers: Array<{ user: any; teacher: any }> = [];
  for (const td of teacherDefs) {
    const u = await prisma.user.create({
      data: {
        name: td.name,
        email: td.email,
        password: demoPasswordHash,
        plainPassword: 'Demo@123',
        role: 'TEACHER',
        phone: td.phone,
        isActive: true,
      },
    });
    const t = await prisma.teacher.create({
      data: {
        userId: u.id,
        employeeId: td.empId,
        qualification: td.qual,
        specialization: td.spec,
        canEditStudents: true,
        canUploadQuestionPapers: true,
        canViewAllStudents: true,
      },
    });
    createdTeachers.push({ user: u, teacher: t });

    await prisma.teacherAttendance.create({
      data: {
        teacherId: t.id,
        date: new Date(),
        status: 'PRESENT',
        markedById: superAdmin.id,
      },
    });
  }

  // 4. Classes & Subjects
  const classDefs = [
    { name: '8th Class', section: 'A', teacherIdx: 3 },
    { name: '9th Class', section: 'A', teacherIdx: 1 },
    { name: '10th Class', section: 'A', teacherIdx: 0 },
    { name: '10th Class', section: 'B', teacherIdx: 2 },
  ];

  const createdClasses: any[] = [];
  for (const cd of classDefs) {
    const cls = await prisma.class.create({
      data: {
        name: cd.name,
        section: cd.section,
        academicYear: '2026-2027',
        capacity: 40,
        classTeacherId: createdTeachers[cd.teacherIdx].teacher.id,
      },
    });
    createdClasses.push(cls);
  }

  const subjectTemplates = [
    { name: 'Mathematics', code: 'MATH', tIdx: 0 },
    { name: 'Physics', code: 'PHY', tIdx: 1 },
    { name: 'Chemistry', code: 'CHEM', tIdx: 2 },
    { name: 'Biology', code: 'BIO', tIdx: 2 },
    { name: 'English', code: 'ENG', tIdx: 3 },
    { name: 'Social Studies', code: 'SOC', tIdx: 3 },
  ];

  const subjectsByClass: Record<string, any[]> = {};
  for (const cls of createdClasses) {
    subjectsByClass[cls.id] = [];
    for (const st of subjectTemplates) {
      const sub = await prisma.subject.create({
        data: {
          name: st.name,
          code: `${st.code}-${cls.name.replace(/\s+/g, '')}${cls.section}`,
          classId: cls.id,
        },
      });
      subjectsByClass[cls.id].push(sub);
      await prisma.classSubjectTeacher.create({
        data: {
          classId: cls.id,
          subjectId: sub.id,
          teacherId: createdTeachers[st.tIdx].teacher.id,
        },
      });
    }
  }

  // 5. Sample Students (20 realistic fictional profiles across classes)
  const studentSamples = [
    { name: 'Aarav Sharma', email: 'student@demo.school', gender: 'MALE', clsIdx: 2, father: 'Rajeev Sharma', blood: 'O+' },
    { name: 'Diya Patel', email: 'diya.demo@demo.school', gender: 'FEMALE', clsIdx: 2, father: 'Kiran Patel', blood: 'A+' },
    { name: 'Rohan Verma', email: 'rohan.demo@demo.school', gender: 'MALE', clsIdx: 2, father: 'Suresh Verma', blood: 'B+' },
    { name: 'Ananya Reddy', email: 'ananya.s.demo@demo.school', gender: 'FEMALE', clsIdx: 2, father: 'Prakash Reddy', blood: 'AB+' },
    { name: 'Karthik Rao', email: 'karthik.demo@demo.school', gender: 'MALE', clsIdx: 2, father: 'Mohan Rao', blood: 'O+' },
    { name: 'Meera Nair', email: 'meera.demo@demo.school', gender: 'FEMALE', clsIdx: 3, father: 'Gopal Nair', blood: 'A+' },
    { name: 'Siddharth Gupta', email: 'siddharth.demo@demo.school', gender: 'MALE', clsIdx: 3, father: 'Vinod Gupta', blood: 'B+' },
    { name: 'Niharika Joshi', email: 'niharika.demo@demo.school', gender: 'FEMALE', clsIdx: 3, father: 'Ashok Joshi', blood: 'O-' },
    { name: 'Aditya Menon', email: 'aditya.demo@demo.school', gender: 'MALE', clsIdx: 1, father: 'Harish Menon', blood: 'A+' },
    { name: 'Sanya Kapoor', email: 'sanya.demo@demo.school', gender: 'FEMALE', clsIdx: 1, father: 'Deepak Kapoor', blood: 'B+' },
    { name: 'Pranav Kulkarni', email: 'pranav.demo@demo.school', gender: 'MALE', clsIdx: 1, father: 'Nitin Kulkarni', blood: 'O+' },
    { name: 'Ishita Sen', email: 'ishita.demo@demo.school', gender: 'FEMALE', clsIdx: 0, father: 'Subhash Sen', blood: 'AB+' },
    { name: 'Vivaan Tiwari', email: 'vivaan.demo@demo.school', gender: 'MALE', clsIdx: 0, father: 'Rakesh Tiwari', blood: 'B+' },
    { name: 'Tanvi Deshmukh', email: 'tanvi.demo@demo.school', gender: 'FEMALE', clsIdx: 0, father: 'Sanjay Deshmukh', blood: 'A+' },
    { name: 'Nikhil Varma', email: 'nikhil.demo@demo.school', gender: 'MALE', clsIdx: 1, father: 'Mahesh Varma', blood: 'O+' },
    { name: 'Pooja Choudhary', email: 'pooja.demo@demo.school', gender: 'FEMALE', clsIdx: 3, father: 'Ramesh Choudhary', blood: 'B+' },
  ];

  const createdStudents: any[] = [];
  for (let i = 0; i < studentSamples.length; i++) {
    const s = studentSamples[i];
    const cls = createdClasses[s.clsIdx];
    const rollNo = `HIA-26-${String(101 + i).padStart(3, '0')}`;
    const u = await prisma.user.create({
      data: {
        name: s.name,
        email: s.email,
        password: demoPasswordHash,
        plainPassword: 'Demo@123',
        role: 'STUDENT',
        phone: `9000010${String(101 + i)}`,
        isActive: true,
      },
    });
    const st = await prisma.student.create({
      data: {
        userId: u.id,
        rollNo,
        classId: cls.id,
        gender: s.gender,
        dob: new Date('2011-05-14'),
        fatherName: s.father,
        motherName: `Lakshmi ${s.father.split(' ').slice(-1)[0]}`,
        fatherPhone: `9000020${String(101 + i)}`,
        bloodGroup: s.blood,
        address: 'Model Colony, Knowledge Park, Hyderabad',
      },
    });
    createdStudents.push({ user: u, student: st, cls });
  }

  // 6. Fee Structures & Payments
  const feeStructuresByClass: Record<string, any> = {};
  for (const cls of createdClasses) {
    const fs = await prisma.feeStructure.create({
      data: {
        classId: cls.id,
        term: 'Term 1 (2026-27)',
        name: 'Annual Tuition & Lab Fee',
        amount: 25000,
        dueDate: new Date(Date.now() + 30 * 86400000),
      },
    });
    feeStructuresByClass[cls.id] = fs;
  }

  for (let i = 0; i < createdStudents.length; i++) {
    const { student, cls } = createdStudents[i];
    const fs = feeStructuresByClass[cls.id];
    const isPaidFull = i % 3 !== 2;
    await prisma.feePayment.create({
      data: {
        studentId: student.id,
        feeStructureId: fs.id,
        amountPaid: isPaidFull ? 25000 : 12500,
        paymentDate: new Date(Date.now() - (i % 7) * 86400000),
        method: i % 2 === 0 ? 'UPI' : 'CASH',
        status: i === 2 ? 'PENDING' : 'PAID',
        receiptNo: `HIA-REC-2026-${1001 + i}`,
        remarks: isPaidFull ? 'Full Term 1 Fee Received' : 'First Installment Paid',
      },
    });
  }

  // 7. Attendance (Today + Past 4 Days)
  for (let d = 0; d < 5; d++) {
    const dt = new Date();
    dt.setDate(dt.getDate() - d);
    dt.setHours(0, 0, 0, 0);
    for (let i = 0; i < createdStudents.length; i++) {
      const { student, cls } = createdStudents[i];
      await prisma.attendance.create({
        data: {
          studentId: student.id,
          classId: cls.id,
          date: dt,
          status: (i + d) % 9 === 0 ? 'ABSENT' : 'PRESENT',
          markedById: superAdmin.id,
          teacherId: createdTeachers[0].teacher.id,
        },
      });
    }
  }

  // 8. Exams & Marks
  const sa1Exam = await prisma.exam.create({
    data: {
      name: 'Mid-Term Assessment (SA-1)',
      term: 'Term 1',
      category: 'SA',
      examDate: new Date(Date.now() - 10 * 86400000),
      maxMarks: 100,
      passingMarks: 35,
      admitCardPublished: true,
    },
  });

  for (const { student, cls } of createdStudents) {
    const subs = subjectsByClass[cls.id] || [];
    for (let sIdx = 0; sIdx < Math.min(4, subs.length); sIdx++) {
      const marks = 72 + ((student.rollNo.charCodeAt(7) + sIdx * 7) % 26);
      await prisma.mark.create({
        data: {
          studentId: student.id,
          examId: sa1Exam.id,
          subjectId: subs[sIdx].id,
          marksObtained: marks,
          maxMarks: 100,
          grade: marks >= 90 ? 'A1' : marks >= 80 ? 'A2' : 'B1',
        },
      });
    }
  }

  // 9. Master Question Bank (Mathematics, Physics, Chemistry with crisp KaTeX)
  const sampleClass = createdClasses[2]; // 10th Class - A
  const sampleClassSubs = subjectsByClass[sampleClass.id];
  const mathSub = sampleClassSubs.find((s) => s.name === 'Mathematics')!;
  const phySub = sampleClassSubs.find((s) => s.name === 'Physics')!;
  const chemSub = sampleClassSubs.find((s) => s.name === 'Chemistry')!;

  const sampleQuestions = [
    { sub: mathSub, sName: 'Mathematics', ch: 'Mathematics: Quadratic Equations', diff: 'MEDIUM', text: 'If the roots of $x^2 - 5x + k = 0$ are equal, find the value of $k$.', opts: ['$\\frac{25}{4}$', '$\\frac{5}{2}$', '$25$', '$4$'], ans: '$\\frac{25}{4}$', exp: 'For equal roots, discriminant $b^2 - 4ac = 0 \\Rightarrow 25 - 4k = 0 \\Rightarrow k = \\frac{25}{4}$.' },
    { sub: mathSub, sName: 'Mathematics', ch: 'Mathematics: Trigonometry', diff: 'EASY', text: 'If $\\sin\\theta = \\cos\\theta$ for $0^\\circ \\le \\theta \\le 90^\\circ$, then $\\theta$ equals:', opts: ['$30^\\circ$', '$45^\\circ$', '$60^\\circ$', '$90^\\circ$'], ans: '$45^\\circ$', exp: '$\\tan\\theta = 1 \\Rightarrow \\theta = 45^\\circ$.' },
    { sub: mathSub, sName: 'Mathematics', ch: 'Mathematics: Arithmetic Progressions', diff: 'MEDIUM', text: 'Find the 10th term of the AP: $2, 7, 12, \\dots$', opts: ['$45$', '$47$', '$49$', '$52$'], ans: '$47$', exp: '$a_{10} = a + 9d = 2 + 9(5) = 47$.' },
    { sub: mathSub, sName: 'Mathematics', ch: 'Mathematics: Coordinate Geometry', diff: 'EASY', text: 'The distance between the points $(0, 0)$ and $(6, 8)$ is:', opts: ['$8$ units', '$10$ units', '$12$ units', '$14$ units'], ans: '$10$ units', exp: '$d = \\sqrt{6^2 + 8^2} = \\sqrt{100} = 10$ units.' },
    { sub: phySub, sName: 'Physics', ch: 'Physics: Units and Measurements', diff: 'EASY', text: 'Which of the following is the SI unit of electrical resistance?', opts: ['Volt', 'Ampere', 'Ohm', 'Watt'], ans: 'Ohm', exp: 'Resistance is measured in Ohm ($\\Omega$).' },
    { sub: phySub, sName: 'Physics', ch: 'Physics: Laws of Motion', diff: 'MEDIUM', text: 'A force of $20\\text{ N}$ acts on a body of mass $4\\text{ kg}$. Find its acceleration.', opts: ['$2\\text{ m/s}^2$', '$4\\text{ m/s}^2$', '$5\\text{ m/s}^2$', '$80\\text{ m/s}^2$'], ans: '$5\\text{ m/s}^2$', exp: '$a = \\frac{F}{m} = \\frac{20}{4} = 5\\text{ m/s}^2$.' },
    { sub: phySub, sName: 'Physics', ch: 'Physics: Work and Energy', diff: 'MEDIUM', text: 'Kinetic energy of a body of mass $2\\text{ kg}$ moving with velocity $3\\text{ m/s}$ is:', opts: ['$6\\text{ J}$', '$9\\text{ J}$', '$12\\text{ J}$', '$18\\text{ J}$'], ans: '$9\\text{ J}$', exp: '$KE = \\frac{1}{2}mv^2 = \\frac{1}{2}(2)(3^2) = 9\\text{ J}$.' },
    { sub: phySub, sName: 'Physics', ch: 'Physics: Optics', diff: 'HARD', text: 'The focal length of a convex lens of power $+2.5\\text{ D}$ is:', opts: ['$25\\text{ cm}$', '$40\\text{ cm}$', '$50\\text{ cm}$', '$2.5\\text{ m}$'], ans: '$40\\text{ cm}$', exp: '$f = \\frac{1}{P} = \\frac{1}{2.5}\\text{ m} = 0.4\\text{ m} = 40\\text{ cm}$.' },
    { sub: chemSub, sName: 'Chemistry', ch: 'Chemistry: Periodic Table', diff: 'EASY', text: 'Which element has the highest electronegativity in the periodic table?', opts: ['Oxygen', 'Chlorine', 'Fluorine', 'Nitrogen'], ans: 'Fluorine', exp: 'Fluorine has a Pauling electronegativity of $3.98$, the highest among all elements.' },
    { sub: chemSub, sName: 'Chemistry', ch: 'Chemistry: Chemical Bonding', diff: 'MEDIUM', text: 'The bond angle in a tetrahedral molecule like $\\text{CH}_4$ is:', opts: ['$90^\\circ$', '$104.5^\\circ$', '$109.5^\\circ$', '$120^\\circ$'], ans: '$109.5^\\circ$', exp: '$sp^3$ hybridization gives a bond angle of $109^\\circ 28\' \\approx 109.5^\\circ$.' },
    { sub: chemSub, sName: 'Chemistry', ch: 'Chemistry: Acids and Bases', diff: 'EASY', text: 'The pH of pure neutral water at $25^\\circ\\text{C}$ is:', opts: ['$0$', '$5$', '$7$', '$14$'], ans: '$7$', exp: 'At $298\\text{ K}$, $[\\text{H}^+] = 10^{-7}\\text{ M}$, so $\\text{pH} = 7$.' },
    { sub: chemSub, sName: 'Chemistry', ch: 'Chemistry: Atomic Structure', diff: 'HARD', text: 'Maximum number of electrons that can occupy the $M$ shell ($n = 3$) is:', opts: ['$8$', '$18$', '$32$', '$2$'], ans: '$18$', exp: 'Maximum electrons in shell $n$ is $2n^2 = 2(3)^2 = 18$.' },
  ];

  const createdMasterQs: any[] = [];
  for (const mq of sampleQuestions) {
    const row = await prisma.masterQuestion.create({
      data: {
        category: 'JEE',
        subjectId: mq.sub.id,
        subjectName: mq.sName,
        className: '10th',
        chapterName: mq.ch,
        topicName: mq.ch.split(':')[1]?.trim() || 'General',
        difficulty: mq.diff,
        questionType: 'MCQ',
        questionText: mq.text,
        options: JSON.stringify(mq.opts),
        correctAnswer: mq.ans,
        marks: 4,
        negativeMarks: 1,
        explanation: mq.exp,
      },
    });
    createdMasterQs.push(row);
  }

  // 10. Live Competitive CBT Exam
  const compExam = await prisma.competitiveExam.create({
    data: {
      title: 'Demo JEE Foundation Grand Mock Test',
      classId: sampleClass.id,
      subjectId: mathSub.id,
      teacherId: createdTeachers[0].teacher.id,
      duration: 60,
      startTime: new Date(Date.now() - 3600000),
      endTime: new Date(Date.now() + 7 * 86400000),
      totalMarks: 48,
      passMarks: 16,
      negativeMarks: 1,
      isPublished: true,
    },
  });

  await prisma.$executeRawUnsafe(
    `UPDATE "CompetitiveExam" SET "pattern" = $1, "sectionsJson" = $2, "marksPerQuestion" = $3, "targetClassNames" = $4, "targetClassIds" = $5, "allowRetake" = true, "shuffleQuestions" = true, "showResultImmediately" = true, "answerKeyPublished" = true, "strictLockMode" = true WHERE "id" = $6`,
    'JEE_MAINS',
    JSON.stringify([
      { subject: 'Mathematics', questions: 4 },
      { subject: 'Physics', questions: 4 },
      { subject: 'Chemistry', questions: 4 },
    ]),
    4,
    JSON.stringify(['10th Class', '9th Class']),
    JSON.stringify([createdClasses[2].id, createdClasses[3].id, createdClasses[1].id])
    , compExam.id
  ).catch(() => {});

  for (const mq of createdMasterQs) {
    await prisma.competitiveExamQuestion.create({
      data: {
        competitiveExamId: compExam.id,
        masterQuestionId: mq.id,
        questionText: mq.questionText,
        questionType: 'MCQ',
        options: mq.options,
        correctAnswer: mq.correctAnswer,
        marks: 4,
        chapterName: mq.chapterName,
        difficulty: mq.difficulty,
      },
    });
  }

  // 11. Sample Saved Generated Paper
  await prisma.generatedPaper.create({
    data: {
      examName: 'MODEL FOUNDATION TEST - PAPER 1',
      examClass: '10th Class',
      examSubject: 'Maths, Physics, Chemistry',
      examDate: '09-12-2026',
      time: '90 Mins',
      instructions: 'Answer all questions.\nEach correct answer carries 4 marks.',
      content:
        '<!--MCQ_DATA_V2-->\n' +
        JSON.stringify({
          subjectContents: {
            Maths: '1. If $\\sin\\theta = \\cos\\theta$, find $\\theta$ ($0^\\circ \\le \\theta \\le 90^\\circ$).\n(A) $30^\\circ$\n(B) $45^\\circ$\n(C) $60^\\circ$\n(D) $90^\\circ$',
            Physics: '2. SI unit of electric current is:\n(A) Volt\n(B) Ohm\n(C) Ampere\n(D) Watt',
            Chemistry: '3. Chemical formula of water is:\n(A) $\\text{H}_2\\text{O}$\n(B) $\\text{CO}_2$\n(C) $\\text{NaCl}$\n(D) $\\text{H}_2\\text{SO}_4$',
          },
          inlineImages: {},
          answerKeys: {},
          settings: {
            fontSize: 'medium',
            questionSpacing: 'normal',
            showPaperHeader: true,
            maxMarks: '100',
            time: '90 Mins',
            headerSubject: '',
            schoolName: 'RAJESH INTERNATIONAL ACADEMY',
            schoolSubtitle: '(Demo School ERP Showcase)',
            schoolAddress: 'Knowledge Park Campus, Hyderabad',
            logoBase64: '',
          },
        }),
    },
  });

  // 12. Transport Bus, Route & Stops
  const bus = await prisma.vehicle.create({
    data: {
      registrationNo: 'TS-09-DEMO-101',
      make: 'Ashok Leyland',
      model: 'Lynx Smart Bus',
      capacity: 45,
      status: 'ACTIVE',
    },
  });

  const route = await prisma.transportRoute.create({
    data: {
      name: 'Route 01 - Knowledge Park Express',
      startPoint: 'City Central Circle',
      endPoint: 'Rajesh International Academy Campus',
      vehicleId: bus.id,
    },
  });

  const stop1 = await prisma.routeStop.create({
    data: {
      routeId: route.id,
      stopName: 'Green Park Junction',
      pickupTime: '07:45 AM',
      dropTime: '04:15 PM',
      distance: 6.5,
      monthlyFee: 1500,
    },
  });

  await prisma.studentTransport.create({
    data: {
      studentId: createdStudents[0].student.id,
      routeId: route.id,
      stopId: stop1.id,
      status: 'ACTIVE',
    },
  });

  // 13. Gate Pass & Homework & Announcements
  await prisma.gatePass.create({
    data: {
      requesterId: createdTeachers[0].user.id,
      studentId: createdStudents[0].student.id,
      requestType: 'STUDENT',
      reason: 'Dental Appointment with Parent',
      destination: 'City Hospital',
      exitTime: '01:30 PM',
      expectedReturnTime: '03:30 PM',
      status: 'APPROVED',
      approvedById: superAdmin.id,
      approvedAt: new Date(),
      slipNumber: 'GP-DEMO-4821',
    },
  });

  await prisma.homework.create({
    data: {
      title: 'Quadratic Equations Practice Sheet',
      description: 'Solve Exercise 4.2 questions 1 to 10 in Mathematics notebook.',
      dueDate: new Date(Date.now() + 2 * 86400000),
      classId: sampleClass.id,
      subjectId: mathSub.id,
      teacherId: createdTeachers[0].teacher.id,
      status: 'ACTIVE',
    },
  });

  await prisma.announcement.create({
    data: {
      title: 'Welcome to Rajesh International Academy Demo ERP',
      content: 'Explore Attendance, Fee Receipts, CBSE Progress Cards, AI Paper Generator & CBT Online Exams.',
      targetRoles: 'ADMIN,TEACHER,STUDENT',
      priority: 'HIGH',
      status: 'PUBLISHED',
      isPinned: true,
      createdById: superAdmin.id,
      isActive: true,
    },
  });

  console.log('\n🎉 ===== DEMO SEED COMPLETE =====');
  console.log('   Admin:     admin@demo.school     / Demo@123');
  console.log('   Teacher:   teacher@demo.school   / Demo@123');
  console.log('   Student:   student@demo.school   / Demo@123');
  console.log('   Security:  security@demo.school  / Demo@123');
  console.log('   Transport: transport@demo.school / Demo@123');
  console.log('=================================\n');
}

main()
  .catch((err) => {
    console.error('❌ Demo seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

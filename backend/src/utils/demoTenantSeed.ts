import bcrypt from 'bcryptjs';
import { getCurrentDbKey, getMasterDatabaseName, prisma, runWithTenantDb } from './prisma';

export interface DemoSeedSummary {
  students: number;
  teachers: number;
  classes: number;
  questions: number;
}

async function safeDelete(fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch {
    // Ignore optional/unpopulated table errors during reset
  }
}

/**
 * Seeds rich, realistic showcase data for RAJESH INTERNATIONAL ACADEMY
 * strictly inside an isolated tenant database (`jy_tenant_*`).
 */
export async function seedDemoDataIntoTenant(
  dbName: string,
  schoolId: string
): Promise<DemoSeedSummary> {
  if (!dbName || !dbName.startsWith('jy_tenant_') || dbName === getMasterDatabaseName()) {
    throw new Error(
      `Safety Lock: Refusing to seed demo data into non-isolated database "${dbName}".`
    );
  }

  return runWithTenantDb(
    dbName,
    async () => {
      const currentDb = getCurrentDbKey();
      const masterDb = getMasterDatabaseName();
      if (!currentDb || currentDb === 'MASTER' || currentDb === masterDb || !currentDb.startsWith('jy_tenant_')) {
        throw new Error(`Safety Lock: Active DB context "${currentDb}" is not an isolated tenant DB.`);
      }

      // 1. Clean wipe inside the isolated demo tenant DB only
      await safeDelete(() => prisma.competitiveExamResponse.deleteMany());
      await safeDelete(() => prisma.competitiveExamSubmission.deleteMany());
      await safeDelete(() => prisma.competitiveExamQuestion.deleteMany());
      await safeDelete(() => prisma.competitiveExam.deleteMany());
      await safeDelete(() => prisma.masterQuestion.deleteMany());
      await safeDelete(() => prisma.answerKey.deleteMany());
      await safeDelete(() => prisma.generatedPaper.deleteMany());
      await safeDelete(() => prisma.slipTestMark.deleteMany());
      await safeDelete(() => prisma.slipTest.deleteMany());
      await safeDelete(() => prisma.mark.deleteMany());
      await safeDelete(() => prisma.examPlan.deleteMany());
      await safeDelete(() => prisma.exam.deleteMany());
      await safeDelete(() => prisma.examTemplate.deleteMany());
      await safeDelete(() => prisma.attendance.deleteMany());
      await safeDelete(() => prisma.homework.deleteMany());
      await safeDelete(() => prisma.timetable.deleteMany());
      await safeDelete(() => prisma.substitute.deleteMany());
      await safeDelete(() => prisma.feeDiscount.deleteMany());
      await safeDelete(() => prisma.feePayment.deleteMany());
      await safeDelete(() => prisma.feeStructure.deleteMany());
      await safeDelete(() => prisma.feeHead.deleteMany());
      await safeDelete(() => prisma.feeGroup.deleteMany());
      await safeDelete(() => prisma.feeConcession.deleteMany());
      await safeDelete(() => prisma.gatePass.deleteMany());
      await safeDelete(() => prisma.visitor.deleteMany());
      await safeDelete(() => prisma.incident.deleteMany());
      await safeDelete(() => prisma.studentTransport.deleteMany());
      await safeDelete(() => prisma.routeStop.deleteMany());
      await safeDelete(() => prisma.transportRoute.deleteMany());
      await safeDelete(() => prisma.transportStaff.deleteMany());
      await safeDelete(() => prisma.transportFuelLog.deleteMany());
      await safeDelete(() => prisma.transportMaintenanceLog.deleteMany());
      await safeDelete(() => prisma.vehicle.deleteMany());
      await safeDelete(() => prisma.announcementRead.deleteMany());
      await safeDelete(() => prisma.announcement.deleteMany());
      await safeDelete(() => prisma.notification.deleteMany());
      await safeDelete(() => prisma.message.deleteMany());
      await safeDelete(() => prisma.event.deleteMany());
      await safeDelete(() => prisma.auditLog.deleteMany());
      await safeDelete(() => prisma.leaveRequest.deleteMany());
      await safeDelete(() => prisma.leaveBalance.deleteMany());
      await safeDelete(() => prisma.classSubjectTeacher.deleteMany());
      await safeDelete(() => prisma.subject.deleteMany());
      await safeDelete(() => prisma.student.deleteMany());
      await safeDelete(() => prisma.class.deleteMany());
      await safeDelete(() => prisma.teacher.deleteMany());
      await safeDelete(() => prisma.user.deleteMany());
      await safeDelete(() => prisma.schoolSettings.deleteMany());
      await safeDelete(() => prisma.websiteSettings.deleteMany());
      await safeDelete(() => prisma.websiteStat.deleteMany());
      await safeDelete(() => prisma.websiteProgram.deleteMany());
      await safeDelete(() => prisma.websiteTestimonial.deleteMany());
      await safeDelete(() => prisma.websiteNews.deleteMany());

      const hashedPassword = await bcrypt.hash('Demo@123', 10);
      const academicYear = '2026-2027';

      // 2. School Settings & Branding
      await prisma.schoolSettings.create({
        data: {
          schoolName: 'RAJESH INTERNATIONAL ACADEMY',
          address: 'Knowledge Park Campus, Banjara Hills, Hyderabad, Telangana - 500034',
          phone: '+91 98765 43210',
          email: 'admissions@rajeshacademy.edu.in',
          website: 'https://rajeshacademy.edu.in',
          currentYear: academicYear,
          examGradingSystem: 'CBSE Standard (A1-E2)',
          examAutoPublish: true,
          examSendSms: true,
          examShowGradesOnAdmitCard: true,
          examAdmitCardInstructions:
            '1. Carry your printed Hall Ticket and valid Academy ID Card.\n2. Electronic gadgets and smartwatches are prohibited.\n3. Report to the exam hall 30 minutes prior to commencement.',
          bankName: 'HDFC Bank Ltd.',
          upiId: 'rajeshacademy@okaxis',
        },
      });

      // 3. Website CMS Settings
      await prisma.websiteSettings.create({
        data: {
          id: '1',
          heroTitle: 'Shaping Future Leaders at Rajesh International Academy',
          heroSubtitle: 'CBSE • IIT-JEE / NEET FOUNDATION • OLYMPIADS',
          heroDescription:
            'Empowering curious minds with AI-enabled classrooms, experiential STEM laboratories, and personalized mentorship.',
          admissionsBannerTitle: 'ADMISSIONS OPEN FOR',
          admissionsYear: '2026 – 2027',
          missionText:
            'To nurture intellectual curiosity, integrity, and lifelong leadership through modern pedagogy and holistic education.',
          visionText:
            'To stand as a benchmark smart K-12 academy producing globally competitive scholars and compassionate citizens.',
          contactPhone: '+91 98765 43210',
          contactEmail: 'admissions@rajeshacademy.edu.in',
          contactAddress: 'Knowledge Park Campus, Banjara Hills, Hyderabad, Telangana - 500034',
        },
      });

      await prisma.websiteStat.createMany({
        data: [
          { label: 'Happy Scholars', value: '1,450+', color: 'blue', icon: 'fas fa-user-graduate', order: 1 },
          { label: 'Board Pass Rate', value: '100%', color: 'green', icon: 'fas fa-award', order: 2 },
          { label: 'IIT / NEET Selections', value: '85+', color: 'orange', icon: 'fas fa-trophy', order: 3 },
          { label: 'Expert Mentors', value: '72', color: 'purple', icon: 'fas fa-chalkboard-teacher', order: 4 },
        ],
      });

      await prisma.websiteProgram.createMany({
        data: [
          {
            title: 'IIT-JEE & NEET Foundation',
            description: 'Integrated conceptual coaching from Grade 6 onwards with weekly CBT assessments.',
            icon: 'fas fa-atom',
            color: 'blue',
            order: 1,
          },
          {
            title: 'AI & Robotics Lab',
            description: 'Hands-on coding, IoT prototyping, and mathematical modeling studios.',
            icon: 'fas fa-robot',
            color: 'purple',
            order: 2,
          },
          {
            title: 'Sports & Performing Arts',
            description: 'Olympic-grade athletic tracks, indoor arenas, and classical arts academy.',
            icon: 'fas fa-medal',
            color: 'orange',
            order: 3,
          },
        ],
      });

      await prisma.websiteTestimonial.createMany({
        data: [
          {
            name: 'Suresh & Kavitha Nair',
            role: 'Parents of Grade 10 Scholar',
            text: 'The live attendance alerts, transparent fee portal, and structured IIT foundation support made a huge difference for our daughter.',
            rating: 5,
            order: 1,
          },
          {
            name: 'Dr. Anand Kulkarni',
            role: 'Parent of Grade 9 Student',
            text: 'Rajesh International Academy combines academic rigor with genuine care and real-time parent communication.',
            rating: 5,
            order: 2,
          },
        ],
      });

      await prisma.websiteNews.createMany({
        data: [
          {
            title: 'Annual Science & Robotics Expo 2026',
            description: 'Over 60 student teams showcased AI prototypes and renewable energy projects.',
            date: new Date(),
            tag: 'Campus Event',
            order: 1,
          },
          {
            title: 'National Olympiad Gold Medals Won',
            description: '14 scholars qualified for the State Mathematics & Physics Olympiad finals.',
            date: new Date(Date.now() - 5 * 86400000),
            tag: 'Achievement',
            order: 2,
          },
        ],
      });

      // 4. Core Staff & Role Accounts
      const adminUser = await prisma.user.create({
        data: {
          name: 'Dr. Rajesh Verma (Admin)',
          email: 'admin@demo.school',
          password: hashedPassword,
          plainPassword: 'Demo@123',
          role: 'SUPER_ADMIN',
          phone: '+91 90001 10001',
          isActive: true,
        },
      });

      await prisma.user.create({
        data: {
          name: 'Mrs. Sunita Rao (Principal)',
          email: 'principal@demo.school',
          password: hashedPassword,
          plainPassword: 'Demo@123',
          role: 'ADMIN',
          phone: '+91 90001 10002',
          isActive: true,
        },
      });

      const securityUser = await prisma.user.create({
        data: {
          name: 'Vikram Singh (Chief Security)',
          email: 'security@demo.school',
          password: hashedPassword,
          plainPassword: 'Demo@123',
          role: 'SECURITY',
          phone: '+91 90001 10003',
          isActive: true,
        },
      });

      const transportUser = await prisma.user.create({
        data: {
          name: 'Ramesh Babu (Fleet Manager)',
          email: 'transport@demo.school',
          password: hashedPassword,
          plainPassword: 'Demo@123',
          role: 'TRANSPORT_MANAGER',
          phone: '+91 90001 10004',
          isActive: true,
        },
      });

      await prisma.user.create({
        data: {
          name: 'Kiran Kumar (Accountant)',
          email: 'accountant@demo.school',
          password: hashedPassword,
          plainPassword: 'Demo@123',
          role: 'ACCOUNTANT',
          phone: '+91 90001 10005',
          isActive: true,
        },
      });

      await prisma.user.create({
        data: {
          name: 'Sri Rajesh (Chairman)',
          email: 'chairman@demo.school',
          password: hashedPassword,
          plainPassword: 'Demo@123',
          role: 'GROUP_CHAIRMAN',
          phone: '+91 90001 10006',
          isActive: true,
        },
      });

      // 5. Teachers
      const teacherSeeds = [
        {
          name: 'Prof. Ananya Sharma',
          email: 'teacher@demo.school',
          employeeId: 'RIA-FAC-01',
          specialization: 'Mathematics',
          designation: 'Senior IIT Foundation Faculty',
          qualification: 'M.Sc Mathematics, B.Ed',
          phone: '+91 98480 11001',
        },
        {
          name: 'Mrs. Meera Krishnan',
          email: 'meera.t@demo.school',
          employeeId: 'RIA-FAC-02',
          specialization: 'Physics',
          designation: 'PGT Physics',
          qualification: 'M.Sc Physics, B.Ed',
          phone: '+91 98480 11002',
        },
        {
          name: 'Mr. Karthik Reddy',
          email: 'karthik.t@demo.school',
          employeeId: 'RIA-FAC-03',
          specialization: 'Chemistry',
          designation: 'PGT Chemistry',
          qualification: 'M.Sc Organic Chemistry',
          phone: '+91 98480 11003',
        },
        {
          name: 'Ms. Priya Nair',
          email: 'priya.t@demo.school',
          employeeId: 'RIA-FAC-04',
          specialization: 'English',
          designation: 'Academic Coordinator',
          qualification: 'M.A English Literature, B.Ed',
          phone: '+91 98480 11004',
        },
      ];

      const EXTRA_TEACHER_FIRST = ['Suresh', 'Ramesh', 'Kavitha', 'Lakshmi', 'Venkatesh', 'Padma', 'Nagesh', 'Sunitha', 'Harish', 'Deepika', 'Prasad', 'Swapna', 'Srinivas', 'Divya', 'Mahesh', 'Bhavana', 'Naveen', 'Archana', 'kiran', 'Sowmya'];
      const EXTRA_TEACHER_LAST = ['Rao', 'Reddy', 'Sharma', 'Naidu', 'Murthy', 'Kulkarni', 'Verma', 'Iyer', 'Nair', 'Gupta', 'Patel', 'Deshmukh', 'Joshi', 'Menon', 'Chowdary'];
      const EXTRA_SPECS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Telugu', 'Hindi', 'Social Studies', 'Computer Science'];
      const EXTRA_DESIGS = ['PGT Faculty', 'TGT Faculty', 'Foundation Mentor', 'Senior Lecturer', 'Lab & Olympiad Coach'];
      const EXTRA_QUALS = ['M.Sc, B.Ed', 'M.A, B.Ed', 'B.Tech, M.Tech', 'M.Sc (Hons), Ph.D', 'M.Com, B.Ed'];
      for (let ti = 5; ti <= 50; ti++) {
        const fn = EXTRA_TEACHER_FIRST[(ti * 3) % EXTRA_TEACHER_FIRST.length];
        const ln = EXTRA_TEACHER_LAST[(ti * 7) % EXTRA_TEACHER_LAST.length];
        const prefix = ti % 2 === 0 ? 'Mrs.' : 'Mr.';
        teacherSeeds.push({
          name: `${prefix} ${fn.charAt(0).toUpperCase() + fn.slice(1)} ${ln}`,
          email: `faculty${ti}@demo.school`,
          employeeId: `RIA-FAC-${String(ti).padStart(2, '0')}`,
          specialization: EXTRA_SPECS[ti % EXTRA_SPECS.length],
          designation: EXTRA_DESIGS[ti % EXTRA_DESIGS.length],
          qualification: EXTRA_QUALS[ti % EXTRA_QUALS.length],
          phone: `+91 98480 ${11000 + ti}`,
        });
      }

      const teachers: any[] = [];
      for (const ts of teacherSeeds) {
        const u = await prisma.user.create({
          data: {
            name: ts.name,
            email: ts.email,
            password: hashedPassword,
            plainPassword: 'Demo@123',
            role: 'TEACHER',
            phone: ts.phone,
            isActive: true,
          },
        });
        const t = await prisma.teacher.create({
          data: {
            userId: u.id,
            employeeId: ts.employeeId,
            specialization: ts.specialization,
            designation: ts.designation,
            qualification: ts.qualification,
            gender: ts.name.startsWith('Mr.') ? 'MALE' : 'FEMALE',
            address: 'Banjara Hills, Hyderabad',
            canEditStudents: true,
            canUploadQuestionPapers: true,
            canViewAllStudents: true,
          },
        });
        await prisma.leaveBalance.create({
          data: {
            userId: u.id,
            casualTotal: 12,
            casualUsed: 2,
            sickTotal: 8,
            sickUsed: 1,
            earnedTotal: 6,
            earnedUsed: 0,
          },
        });
        teachers.push({ ...t, user: u });
      }

      // 6. Classes
      const classDefs = [
        { name: 'Grade 8', section: 'A', teacherIdx: 3 },
        { name: 'Grade 9', section: 'A', teacherIdx: 2 },
        { name: 'Grade 10', section: 'A', teacherIdx: 0 },
        { name: 'Grade 10', section: 'B', teacherIdx: 1 },
      ];

      const classes: any[] = [];
      for (const cd of classDefs) {
        const cls = await prisma.class.create({
          data: {
            name: cd.name,
            section: cd.section,
            academicYear,
            capacity: 40,
            classTeacherId: teachers[cd.teacherIdx].id,
          },
        });
        classes.push(cls);
      }

      // 7. Subjects & ClassSubjectTeacher mappings
      const subjectDefs = [
        { name: 'Mathematics', code: 'MATH', teacherIdx: 0 },
        { name: 'Physics', code: 'PHY', teacherIdx: 1 },
        { name: 'Chemistry', code: 'CHEM', teacherIdx: 2 },
        { name: 'English', code: 'ENG', teacherIdx: 3 },
        { name: 'Science', code: 'SCI', teacherIdx: 1 },
        { name: 'Social Studies', code: 'SOC', teacherIdx: 3 },
      ];

      const classSubjectsMap: Record<string, any[]> = {};
      for (const cls of classes) {
        const createdSubs: any[] = [];
        for (const sd of subjectDefs) {
          const sub = await prisma.subject.create({
            data: {
              name: sd.name,
              code: sd.code,
              classId: cls.id,
            },
          });
          await prisma.classSubjectTeacher.create({
            data: {
              classId: cls.id,
              subjectId: sub.id,
              teacherId: teachers[sd.teacherIdx].id,
            },
          });
          createdSubs.push(sub);
        }
        classSubjectsMap[cls.id] = createdSubs;
      }

      // 8. Fee Structures per class
      const feeStructuresByClass: Record<string, any[]> = {};
      const dueDate = new Date(Date.now() + 20 * 86400000);
      for (const cls of classes) {
        const fs1 = await prisma.feeStructure.create({
          data: {
            classId: cls.id,
            term: 'Term 1',
            name: 'Tuition Fee - Term 1',
            amount: 18000,
            dueDate,
          },
        });
        const fs2 = await prisma.feeStructure.create({
          data: {
            classId: cls.id,
            term: 'Term 1',
            name: 'Smart Lab & Assessment Fee',
            amount: 3500,
            dueDate,
          },
        });
        feeStructuresByClass[cls.id] = [fs1, fs2];
      }

      // 9. Students (16 students across 4 classes, #1 is student@demo.school in Grade 10 A)
      const studentRoster = [
        { name: 'Aarav Sharma', email: 'student@demo.school', rollNo: 'RIA-10A-01', classIdx: 2, gender: 'MALE', father: 'Vikram Sharma', phone: '9848100001' },
        { name: 'Ananya Reddy', email: 'ananya.10a@demo.school', rollNo: 'RIA-10A-02', classIdx: 2, gender: 'FEMALE', father: 'Prakash Reddy', phone: '9848100002' },
        { name: 'Vivaan Kulkarni', email: 'vivaan.10a@demo.school', rollNo: 'RIA-10A-03', classIdx: 2, gender: 'MALE', father: 'Anand Kulkarni', phone: '9848100003' },
        { name: 'Diya Nair', email: 'diya.10a@demo.school', rollNo: 'RIA-10A-04', classIdx: 2, gender: 'FEMALE', father: 'Suresh Nair', phone: '9848100004' },
        { name: 'Rohan Varma', email: 'rohan.10b@demo.school', rollNo: 'RIA-10B-01', classIdx: 3, gender: 'MALE', father: 'Srinivas Varma', phone: '9848100005' },
        { name: 'Ishita Patel', email: 'ishita.10b@demo.school', rollNo: 'RIA-10B-02', classIdx: 3, gender: 'FEMALE', father: 'Nilesh Patel', phone: '9848100006' },
        { name: 'Kabir Mehta', email: 'kabir.10b@demo.school', rollNo: 'RIA-10B-03', classIdx: 3, gender: 'MALE', father: 'Rajesh Mehta', phone: '9848100007' },
        { name: 'Saanvi Rao', email: 'saanvi.10b@demo.school', rollNo: 'RIA-10B-04', classIdx: 3, gender: 'FEMALE', father: 'Venkatesh Rao', phone: '9848100008' },
        { name: 'Aditya Joshi', email: 'aditya.9a@demo.school', rollNo: 'RIA-09A-01', classIdx: 1, gender: 'MALE', father: 'Deepak Joshi', phone: '9848100009' },
        { name: 'Meera Iyer', email: 'meera.9a@demo.school', rollNo: 'RIA-09A-02', classIdx: 1, gender: 'FEMALE', father: 'Raghav Iyer', phone: '9848100010' },
        { name: 'Arjun Deshmukh', email: 'arjun.9a@demo.school', rollNo: 'RIA-09A-03', classIdx: 1, gender: 'MALE', father: 'Sanjay Deshmukh', phone: '9848100011' },
        { name: 'Kavya Menon', email: 'kavya.9a@demo.school', rollNo: 'RIA-09A-04', classIdx: 1, gender: 'FEMALE', father: 'Gopal Menon', phone: '9848100012' },
        { name: 'Siddharth Gupta', email: 'sid.8a@demo.school', rollNo: 'RIA-08A-01', classIdx: 0, gender: 'MALE', father: 'Manish Gupta', phone: '9848100013' },
        { name: 'Niharika Bose', email: 'niharika.8a@demo.school', rollNo: 'RIA-08A-02', classIdx: 0, gender: 'FEMALE', father: 'Subhash Bose', phone: '9848100014' },
        { name: 'Pranav Chowdary', email: 'pranav.8a@demo.school', rollNo: 'RIA-08A-03', classIdx: 0, gender: 'MALE', father: 'Kiran Chowdary', phone: '9848100015' },
        { name: 'Tanvi Verma', email: 'tanvi.8a@demo.school', rollNo: 'RIA-08A-04', classIdx: 0, gender: 'FEMALE', father: 'Alok Verma', phone: '9848100016' },
      ];

      const STU_BOYS = ['Rishabh', 'Karthik', 'Nikhil', 'Varun', 'Sai', 'Harsha', 'Tarun', 'Abhinav', 'Praneeth', 'Vikram', 'Teja', 'Surya', 'Dev', 'Yash', 'Manoj', 'Lohith', 'Rohith', 'Akash', 'Chaitanya', 'Gautam'];
      const STU_GIRLS = ['Keerthi', 'Snigdha', 'Pooja', 'Nandini', 'Harika', 'Vaishnavi', 'Aishwarya', 'Shreya', 'Bhavya', 'Sruthi', 'Lasya', 'Moksha', 'Sahithi', 'Roshni', 'Jahnavi', 'Lavanya', 'Spandana', 'Kruthi', 'Deekshitha', 'Amrutha'];
      const STU_LAST = ['Reddy', 'Rao', 'Sharma', 'Naidu', 'Verma', 'Patel', 'Nair', 'Iyer', 'Gupta', 'Kulkarni', 'Chowdary', 'Menon', 'Joshi', 'Deshmukh', 'Babu'];
      const CLASS_PREFIXES = ['08A', '09A', '10A', '10B'];
      const classCounts = [4, 4, 4, 4];
      for (let si = 17; si <= 100; si++) {
        const classIdx = (si - 1) % 4;
        classCounts[classIdx] += 1;
        const isFemale = si % 2 === 0;
        const first = isFemale ? STU_GIRLS[(si * 3) % STU_GIRLS.length] : STU_BOYS[(si * 5) % STU_BOYS.length];
        const last = STU_LAST[(si * 7) % STU_LAST.length];
        const seq = String(classCounts[classIdx]).padStart(2, '0');
        studentRoster.push({
          name: `${first} ${last}`,
          email: `student${si}@demo.school`,
          rollNo: `RIA-${CLASS_PREFIXES[classIdx]}-${seq}`,
          classIdx,
          gender: isFemale ? 'FEMALE' : 'MALE',
          father: `Ramesh ${last}`,
          phone: String(9848100000 + si),
        });
      }

      const students: any[] = [];
      for (let i = 0; i < studentRoster.length; i++) {
        const sr = studentRoster[i];
        const cls = classes[sr.classIdx];
        const u = await prisma.user.create({
          data: {
            name: sr.name,
            email: sr.email,
            password: hashedPassword,
            plainPassword: 'Demo@123',
            role: 'STUDENT',
            phone: sr.phone,
            isActive: true,
          },
        });
        // Dynamic birthdays: first 2 students have TODAY's birthday, next 3 upcoming within 30 days
        const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
        let dobYear = 2011;
        let dobMonth = (i * 2) % 12;
        let dobDay = 10 + (i % 15);
        if (i < 2) {
          dobMonth = nowIst.getUTCMonth();
          dobDay = nowIst.getUTCDate();
          dobYear = 2011 - i;
        } else if (i < 5) {
          const offsetDays = i === 2 ? 2 : i === 3 ? 5 : 12;
          const target = new Date(nowIst.getTime() + offsetDays * 86400000);
          dobMonth = target.getUTCMonth();
          dobDay = target.getUTCDate();
          dobYear = 2010 + (i % 2);
        }
        const stu = await prisma.student.create({
          data: {
            userId: u.id,
            rollNo: sr.rollNo,
            classId: cls.id,
            gender: sr.gender,
            dob: new Date(Date.UTC(dobYear, dobMonth, dobDay, 0, 0, 0)),
            fatherName: sr.father,
            motherName: `Lakshmi ${sr.father.split(' ').slice(-1)[0] || 'Devi'}`,
            fatherPhone: sr.phone,
            bloodGroup: i % 2 === 0 ? 'O+' : 'B+',
            address: `Plot ${12 + i}, Road No. ${3 + (i % 5)}, Jubilee Hills, Hyderabad`,
          },
        });
        students.push({ ...stu, user: u, classObj: cls });

        // Fee payments: first 65 fully paid (130 records), next 25 partial (25 records), last 10 pending => 155 payments
        const classFees = feeStructuresByClass[cls.id] || [];
        if (i < 65 && classFees[0]) {
          await prisma.feePayment.create({
            data: {
              studentId: stu.id,
              feeStructureId: classFees[0].id,
              amountPaid: 18000,
              method: i % 3 === 0 ? 'UPI' : i % 3 === 1 ? 'ONLINE' : 'CASH',
              status: 'PAID',
              receiptNo: `RIA-REC-${1001 + i}`,
              verifiedBy: adminUser.name,
            },
          });
          if (classFees[1]) {
            await prisma.feePayment.create({
              data: {
                studentId: stu.id,
                feeStructureId: classFees[1].id,
                amountPaid: 3500,
                method: i % 2 === 0 ? 'UPI' : 'ONLINE',
                status: 'PAID',
                receiptNo: `RIA-LAB-${1001 + i}`,
                verifiedBy: adminUser.name,
              },
            });
          }
        } else if (i < 90 && classFees[0]) {
          await prisma.feePayment.create({
            data: {
              studentId: stu.id,
              feeStructureId: classFees[0].id,
              amountPaid: i % 2 === 0 ? 9000 : 12000,
              method: i % 2 === 0 ? 'CASH' : 'UPI',
              status: 'PARTIAL',
              receiptNo: `RIA-REC-${1001 + i}`,
              verifiedBy: adminUser.name,
            },
          });
        }
      }

      // 10. Attendance for last 5 days
      for (let d = 0; d < 5; d++) {
        const attDate = new Date();
        attDate.setUTCHours(0, 0, 0, 0);
        attDate.setUTCDate(attDate.getUTCDate() - d);

        for (let sIdx = 0; sIdx < students.length; sIdx++) {
          const stu = students[sIdx];
          const status =
            d === 0 && sIdx === 5
              ? 'ABSENT'
              : d === 1 && sIdx === 9
                ? 'LATE'
                : 'PRESENT';
          await prisma.attendance.create({
            data: {
              studentId: stu.id,
              classId: stu.classId,
              date: attDate,
              status,
              markedById: adminUser.id,
              teacherId: teachers[0].id,
            },
          });
        }
      }

      // 11. Academic Exam & Marks (Grade 10 A & B)
      const sa1Exam = await prisma.exam.create({
        data: {
          name: 'SA-1 Half Yearly Examination',
          term: 'Term 1',
          category: 'SA',
          examDate: new Date(Date.now() - 10 * 86400000),
          maxMarks: 100,
          passingMarks: 35,
          admitCardPublished: true,
          classes: {
            connect: classes.map((c) => ({ id: c.id })),
          },
        },
      });

      const g10aSubs = classSubjectsMap[classes[2].id] || [];
      for (let idx = 0; idx < 4 && idx < g10aSubs.length; idx++) {
        await prisma.examPlan.create({
          data: {
            examId: sa1Exam.id,
            subjectId: g10aSubs[idx].id,
            examDate: new Date(Date.now() - (10 - idx) * 86400000),
            startTime: '09:30 AM',
            endTime: '12:30 PM',
            room: 'Hall A-101',
            maxMarks: 100,
            passingMarks: 35,
          },
        });
      }

      const fa1Exam = await prisma.exam.create({
        data: {
          name: 'FA-1 Formative Assessment',
          term: 'Term 1',
          category: 'FA',
          examDate: new Date(Date.now() - 25 * 86400000),
          maxMarks: 50,
          passingMarks: 18,
          admitCardPublished: true,
          classes: { connect: classes.map((c) => ({ id: c.id })) },
        },
      });

      for (let sIdx = 0; sIdx < students.length; sIdx++) {
        const stu = students[sIdx];
        const subs = (classSubjectsMap[stu.classId] || []).slice(0, 4);
        for (let subIdx = 0; subIdx < subs.length; subIdx++) {
          const score = Math.min(98, 72 + ((sIdx * 5 + subIdx * 3) % 26));
          await prisma.mark.create({
            data: {
              studentId: stu.id,
              examId: sa1Exam.id,
              subjectId: subs[subIdx].id,
              marksObtained: score,
              maxMarks: 100,
              grade: score >= 91 ? 'A1' : score >= 81 ? 'A2' : score >= 71 ? 'B1' : 'B2',
              enteredByTeacherId: teachers[0].id,
              enteredByName: teachers[0].user.name,
            },
          });

          const faScore = Math.min(49, 36 + ((sIdx * 3 + subIdx * 2) % 14));
          await prisma.mark.create({
            data: {
              studentId: stu.id,
              examId: fa1Exam.id,
              subjectId: subs[subIdx].id,
              marksObtained: faScore,
              maxMarks: 50,
              grade: faScore >= 45 ? 'A1' : faScore >= 40 ? 'A2' : 'B1',
              enteredByTeacherId: teachers[0].id,
              enteredByName: teachers[0].user.name,
            },
          });
        }
      }

      // 11b. Clash-free Weekly Timetable for all 4 classes (Monday-Saturday, 8 periods)
      const ttDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const ttPeriods = [
        { periodNumber: 1, startTime: '09:00', endTime: '09:45' },
        { periodNumber: 2, startTime: '09:45', endTime: '10:30' },
        { periodNumber: 3, startTime: '10:45', endTime: '11:30' },
        { periodNumber: 4, startTime: '11:30', endTime: '12:15' },
        { periodNumber: 5, startTime: '13:00', endTime: '13:45' },
        { periodNumber: 6, startTime: '13:45', endTime: '14:30' },
        { periodNumber: 7, startTime: '14:30', endTime: '15:15' },
        { periodNumber: 8, startTime: '15:15', endTime: '16:00' },
      ];
      for (let cIdx = 0; cIdx < classes.length; cIdx++) {
        const cls = classes[cIdx];
        const subs = classSubjectsMap[cls.id] || [];
        if (subs.length === 0) continue;
        for (let dIdx = 0; dIdx < ttDays.length; dIdx++) {
          for (let pIdx = 0; pIdx < ttPeriods.length; pIdx++) {
            const p = ttPeriods[pIdx];
            const teacher = teachers[(cIdx + pIdx + dIdx) % teachers.length];
            const subject = subs[(pIdx + dIdx) % subs.length];
            await prisma.timetable.create({
              data: {
                classId: cls.id,
                subjectId: subject.id,
                teacherId: teacher.id,
                day: ttDays[dIdx],
                periodNumber: p.periodNumber,
                startTime: p.startTime,
                endTime: p.endTime,
                room: `Room ${101 + cIdx}`,
              },
            });
          }
        }
      }

      // 11c. Sample Teacher Salaries for Finance & Payroll Section
      const curDate = new Date();
      const curMonth = curDate.getMonth() + 1;
      const curYear = curDate.getFullYear();
      const prevMonth = curMonth === 1 ? 12 : curMonth - 1;
      const prevYear = curMonth === 1 ? curYear - 1 : curYear;
      for (let tIdx = 0; tIdx < teachers.length; tIdx++) {
        const basic = 42000 + tIdx * 3500;
        const allow = 4000;
        const ded = 1500;
        await prisma.salary.create({
          data: {
            teacherId: teachers[tIdx].id,
            month: prevMonth,
            year: prevYear,
            basicSalary: basic,
            allowances: allow,
            deductions: ded,
            netSalary: basic + allow - ded,
            status: 'PAID',
            paidOn: new Date(Date.now() - 18 * 86400000),
            remarks: 'NEFT Bank Transfer',
          },
        });
        await prisma.salary.create({
          data: {
            teacherId: teachers[tIdx].id,
            month: curMonth,
            year: curYear,
            basicSalary: basic,
            allowances: allow,
            deductions: ded,
            netSalary: basic + allow - ded,
            status: tIdx < 2 ? 'PAID' : 'PENDING',
            paidOn: tIdx < 2 ? new Date(Date.now() - 2 * 86400000) : null,
            remarks: tIdx < 2 ? 'Bank Transfer Cleared' : 'Scheduled for Payroll Run',
          },
        });
      }

      // 12. Competitive Question Bank (12 JEE/Foundation LaTeX Questions)
      const g10Math = g10aSubs.find((s) => s.code === 'MATH') || g10aSubs[0];
      const g10Phy = g10aSubs.find((s) => s.code === 'PHY') || g10aSubs[1];
      const g10Chem = g10aSubs.find((s) => s.code === 'CHEM') || g10aSubs[2];

      const masterQSeeds = [
        {
          subjectId: g10Math.id,
          subjectName: 'Mathematics',
          chapterName: 'Quadratic Equations',
          difficulty: 'MEDIUM',
          questionText: 'If the roots of $x^2 - 5x + k = 0$ differ by $1$, find the value of $k$.',
          options: JSON.stringify(['$6$', '$4$', '$8$', '$5$']),
          correctAnswer: 'A',
          explanation: '$|\\alpha - \\beta| = \\sqrt{25 - 4k} = 1 \\implies 4k = 24 \\implies k = 6$.',
        },
        {
          subjectId: g10Math.id,
          subjectName: 'Mathematics',
          chapterName: 'Trigonometry',
          difficulty: 'EASY',
          questionText: 'Evaluate $\\sin^2 30^\\circ + \\cos^2 30^\\circ + \\tan^2 45^\\circ$.',
          options: JSON.stringify(['$1$', '$2$', '$1.5$', '$2.5$']),
          correctAnswer: 'B',
          explanation: '$\\sin^2\\theta + \\cos^2\\theta = 1$, and $\\tan 45^\\circ = 1$, so total $= 2$.',
        },
        {
          subjectId: g10Math.id,
          subjectName: 'Mathematics',
          chapterName: 'Arithmetic Progressions',
          difficulty: 'MEDIUM',
          questionText: 'Find the $15^{\\text{th}}$ term of the AP: $3, 8, 13, 18, \\dots$',
          options: JSON.stringify(['$68$', '$73$', '$78$', '$63$']),
          correctAnswer: 'B',
          explanation: '$a_{15} = 3 + 14(5) = 73$.',
        },
        {
          subjectId: g10Math.id,
          subjectName: 'Mathematics',
          chapterName: 'Coordinate Geometry',
          difficulty: 'MEDIUM',
          questionText: 'Find the distance between points $A(3, 4)$ and $B(0, 0)$.',
          options: JSON.stringify(['$5\\text{ units}$', '$7\\text{ units}$', '$25\\text{ units}$', '$\\sqrt{7}\\text{ units}$']),
          correctAnswer: 'A',
          explanation: '$d = \\sqrt{(3-0)^2 + (4-0)^2} = \\sqrt{25} = 5$.',
        },
        {
          subjectId: g10Phy.id,
          subjectName: 'Physics',
          chapterName: 'Kinematics',
          difficulty: 'EASY',
          questionText: 'A car accelerates uniformly from rest to $20\\text{ m/s}$ in $4\\text{ s}$. What is its acceleration?',
          options: JSON.stringify(['$4\\text{ m/s}^2$', '$5\\text{ m/s}^2$', '$8\\text{ m/s}^2$', '$10\\text{ m/s}^2$']),
          correctAnswer: 'B',
          explanation: '$a = \\frac{v - u}{t} = \\frac{20 - 0}{4} = 5\\text{ m/s}^2$.',
        },
        {
          subjectId: g10Phy.id,
          subjectName: 'Physics',
          chapterName: 'Current Electricity',
          difficulty: 'MEDIUM',
          questionText: 'Three resistors of $6\\,\\Omega$ each are connected in parallel. What is their equivalent resistance?',
          options: JSON.stringify(['$18\\,\\Omega$', '$3\\,\\Omega$', '$2\\,\\Omega$', '$1\\,\\Omega$']),
          correctAnswer: 'C',
          explanation: '$\\frac{1}{R_{eq}} = \\frac{1}{6}+\\frac{1}{6}+\\frac{1}{6} = \\frac{1}{2} \\implies R_{eq} = 2\\,\\Omega$.',
        },
        {
          subjectId: g10Phy.id,
          subjectName: 'Physics',
          chapterName: 'Ray Optics',
          difficulty: 'MEDIUM',
          questionText: 'The focal length of a convex lens is $25\\text{ cm}$. Calculate its optical power in diopters.',
          options: JSON.stringify(['$+2\\text{ D}$', '$+4\\text{ D}$', '$-4\\text{ D}$', '$+0.04\\text{ D}$']),
          correctAnswer: 'B',
          explanation: '$P = \\frac{100}{f(\\text{cm})} = \\frac{100}{25} = +4\\text{ D}$.',
        },
        {
          subjectId: g10Phy.id,
          subjectName: 'Physics',
          chapterName: 'Gravitation',
          difficulty: 'HARD',
          questionText: 'If the radius of Earth shrinks by $50\\%$ without change in mass, acceleration due to gravity $g$ becomes:',
          options: JSON.stringify(['$2g$', '$4g$', '$g/2$', '$g/4$']),
          correctAnswer: 'B',
          explanation: '$g \\propto \\frac{1}{R^2}$; when $R \\to R/2$, $g \\to 4g$.',
        },
        {
          subjectId: g10Chem.id,
          subjectName: 'Chemistry',
          chapterName: 'Acids, Bases & Salts',
          difficulty: 'EASY',
          questionText: 'What is the $\\text{pH}$ of a neutral aqueous solution at $25^\\circ\\text{C}$?',
          options: JSON.stringify(['$0$', '$5$', '$7$', '$14$']),
          correctAnswer: 'C',
          explanation: 'Pure water at $298\\text{ K}$ has $[\\text{H}^+] = 10^{-7}\\text{ M}$, so $\\text{pH} = 7$.',
        },
        {
          subjectId: g10Chem.id,
          subjectName: 'Chemistry',
          chapterName: 'Atomic Structure',
          difficulty: 'MEDIUM',
          questionText: 'What is the maximum number of electrons that can occupy the $M$-shell ($n = 3$)?',
          options: JSON.stringify(['$8$', '$18$', '$32$', '$2$']),
          correctAnswer: 'B',
          explanation: 'Maximum electrons in shell $n$ is $2n^2 = 2(3)^2 = 18$.',
        },
        {
          subjectId: g10Chem.id,
          subjectName: 'Chemistry',
          chapterName: 'Carbon Compounds',
          difficulty: 'MEDIUM',
          questionText: 'Which functional group is present in ethanoic acid ($\\text{CH}_3\\text{COOH}$)?',
          options: JSON.stringify(['Aldehyde ($-\\text{CHO}$)', 'Ketone ($>\\text{C}=\\text{O}$)', 'Carboxylic acid ($-\\text{COOH}$)', 'Alcohol ($-\\text{OH}$)']),
          correctAnswer: 'C',
          explanation: 'Ethanoic acid contains the $-\\text{COOH}$ carboxyl functional group.',
        },
        {
          subjectId: g10Chem.id,
          subjectName: 'Chemistry',
          chapterName: 'Periodic Classification',
          difficulty: 'EASY',
          questionText: 'Which halogen has the highest electronegativity on the Pauling scale?',
          options: JSON.stringify(['Chlorine ($\\text{Cl}$)', 'Fluorine ($\\text{F}$)', 'Bromine ($\\text{Br}$)', 'Iodine ($\\text{I}$)']),
          correctAnswer: 'B',
          explanation: 'Fluorine ($\\text{F}$, electronegativity $\\approx 3.98$) is the most electronegative element.',
        },
      ];

      const createdMasterQuestions: any[] = [];
      for (const mq of masterQSeeds) {
        const created = await prisma.masterQuestion.create({
          data: {
            subjectId: mq.subjectId,
            category: 'JEE',
            subjectName: mq.subjectName,
            className: 'Grade 10',
            chapterName: mq.chapterName,
            difficulty: mq.difficulty,
            questionType: 'MCQ',
            questionText: mq.questionText,
            options: mq.options,
            correctAnswer: mq.correctAnswer,
            marks: 4,
            negativeMarks: 1,
            explanation: mq.explanation,
          },
        });
        createdMasterQuestions.push(created);
      }

      // 13. NTA-style Competitive Mock Test
      const compExam = await prisma.competitiveExam.create({
        data: {
          title: 'IIT-JEE & Foundation Grand Mock Test 1',
          classId: classes[2].id,
          subjectId: g10Math.id,
          teacherId: teachers[0].id,
          duration: 60,
          startTime: new Date(Date.now() - 86400000),
          endTime: new Date(Date.now() + 30 * 86400000),
          totalMarks: 48,
          passMarks: 16,
          negativeMarks: 1,
          isPublished: true,
        },
      });

      for (const mq of createdMasterQuestions) {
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

      // 14. Saved LaTeX Paper Showcase
      const samplePaper = await prisma.generatedPaper.create({
        data: {
          examName: 'Grade 10 IIT Foundation Practice Paper',
          examClass: 'Grade 10',
          examSubject: 'Mathematics, Physics & Chemistry',
          examDate: new Date().toISOString().slice(0, 10),
          time: '60 Mins',
          instructions: 'All questions are compulsory. +4 for correct, -1 for incorrect answer.',
          content: JSON.stringify(
            createdMasterQuestions.slice(0, 6).map((q, idx) => ({
              id: q.id,
              number: idx + 1,
              subject: q.subjectName,
              questionText: q.questionText,
              options: JSON.parse(q.options),
              correctAnswer: q.correctAnswer,
            }))
          ),
        },
      });

      await prisma.answerKey.create({
        data: {
          paperId: samplePaper.id,
          answers: JSON.stringify(
            Object.fromEntries(
              createdMasterQuestions.slice(0, 6).map((q, idx) => [String(idx + 1), q.correctAnswer])
            )
          ),
        },
      });

      // 15. Transport Fleet, Route & Assignments
      const bus = await prisma.vehicle.create({
        data: {
          registrationNo: 'TS-09-RIA-4045',
          make: 'Tata',
          model: 'Starbus Ultra AC',
          capacity: 42,
          status: 'ACTIVE',
        },
      });

      await prisma.transportStaff.create({
        data: {
          userId: transportUser.id,
          vehicleId: bus.id,
          role: 'DRIVER',
          licenseNo: 'TS09-2019004512',
        },
      });

      const route = await prisma.transportRoute.create({
        data: {
          name: 'Route 1 - Banjara & Jubilee Hills Express',
          startPoint: 'Gachibowli Circle',
          endPoint: 'Rajesh International Academy',
          vehicleId: bus.id,
        },
      });

      const stop1 = await prisma.routeStop.create({
        data: {
          routeId: route.id,
          stopName: 'Jubilee Hills Checkpost',
          pickupTime: '07:45 AM',
          dropTime: '04:15 PM',
          distance: 6.5,
          monthlyFee: 1800,
        },
      });

      await prisma.routeStop.create({
        data: {
          routeId: route.id,
          stopName: 'KBR Park Gate',
          pickupTime: '08:00 AM',
          dropTime: '04:00 PM',
          distance: 3.2,
          monthlyFee: 1400,
        },
      });

      for (let i = 0; i < 6 && i < students.length; i++) {
        await prisma.studentTransport.create({
          data: {
            studentId: students[i].id,
            routeId: route.id,
            stopId: stop1.id,
            status: 'ACTIVE',
          },
        });
      }

      // 16. Gate Passes, Visitors, Homework & Announcements
      await prisma.gatePass.createMany({
        data: [
          {
            requesterId: students[0].user.id,
            studentId: students[0].id,
            requestType: 'STUDENT',
            reason: 'Dentist Appointment',
            destination: 'Apollo Dental Clinic',
            exitTime: '01:30 PM',
            returnTime: '03:30 PM',
            status: 'APPROVED',
            approvedById: adminUser.id,
            approvedAt: new Date(),
            slipNumber: 'GP-DEMO-101',
          },
          {
            requesterId: students[1].user.id,
            studentId: students[1].id,
            requestType: 'STUDENT',
            reason: 'Inter-School Olympiad Registration',
            destination: 'District Science Centre',
            exitTime: '11:30 AM',
            status: 'PENDING',
            slipNumber: 'GP-DEMO-102',
          },
        ],
      });

      await prisma.visitor.createMany({
        data: [
          {
            name: 'Mr. Prakash Reddy',
            phone: '9848100002',
            purpose: 'Parent-Teacher Progress Review',
            host: 'Prof. Ananya Sharma',
            gate: 'Main Gate',
            status: 'INSIDE',
            createdById: securityUser.id,
          },
          {
            name: 'K. Srinivas (Lab Vendor)',
            phone: '9988776655',
            purpose: 'Physics Lab Equipment Calibration',
            host: 'Dr. Rajesh Verma',
            gate: 'Gate 2',
            status: 'CHECKED_OUT',
            checkedOutAt: new Date(),
            createdById: securityUser.id,
          },
        ],
      });

      await prisma.homework.createMany({
        data: [
          {
            title: 'Quadratic Equations Exercise 4.3 (Q1 - Q10)',
            description: 'Solve using discriminant formula and verify nature of roots.',
            dueDate: new Date(Date.now() + 2 * 86400000),
            classId: classes[2].id,
            subjectId: g10Math.id,
            teacherId: teachers[0].id,
            status: 'ACTIVE',
          },
          {
            title: 'Ohm’s Law & Circuit Diagrams Lab Worksheet',
            description: 'Draw equivalent resistance circuits for parallel combinations.',
            dueDate: new Date(Date.now() + 3 * 86400000),
            classId: classes[2].id,
            subjectId: g10Phy.id,
            teacherId: teachers[1].id,
            status: 'ACTIVE',
          },
        ],
      });

      await prisma.announcement.createMany({
        data: [
          {
            title: 'Welcome to Rajesh International Academy Live SaaS Demo',
            content:
              'Explore Students, Fees, Attendance, Exams, LaTeX Paper Generator, CBT Mock Tests, Transport & HR in this isolated sandbox.',
            targetRoles: 'ADMIN,TEACHER,STUDENT,SECURITY',
            priority: 'HIGH',
            status: 'PUBLISHED',
            isPinned: true,
            createdById: adminUser.id,
          },
          {
            title: 'IIT-JEE / NEET Grand Mock Test Open',
            content: 'Grade 10 scholars can attempt the online CBT Mock Test from the Online Exams section.',
            targetRoles: 'STUDENT,TEACHER',
            priority: 'NORMAL',
            status: 'PUBLISHED',
            createdById: adminUser.id,
          },
        ],
      });

      return {
        students: students.length,
        teachers: teachers.length,
        classes: classes.length,
        questions: createdMasterQuestions.length,
      };
    },
    schoolId
  );
}

let extraDemoRolesSynced = false;

/**
 * Idempotently ensures Accountant, Chairman, and corrected Transport Manager accounts
 * exist in an already-provisioned DEMO tenant DB without wiping existing demo data.
 */
export async function ensureExtraDemoRoleAccounts(dbName: string, schoolId: string): Promise<void> {
  if (extraDemoRolesSynced) return;
  await runWithTenantDb(
    dbName,
    async () => {
      const hashedPassword = await bcrypt.hash('Demo@123', 10);

      // Fix legacy TRANSPORT_ADMIN role on transport@demo.school if present
      await prisma.user
        .updateMany({
          where: { email: 'transport@demo.school', role: 'TRANSPORT_ADMIN' },
          data: { role: 'TRANSPORT_MANAGER' },
        })
        .catch(() => {});

      const extras = [
        {
          name: 'Kiran Kumar (Accountant)',
          email: 'accountant@demo.school',
          role: 'ACCOUNTANT',
          phone: '+91 90001 10005',
        },
        {
          name: 'Sri Rajesh (Chairman)',
          email: 'chairman@demo.school',
          role: 'GROUP_CHAIRMAN',
          phone: '+91 90001 10006',
        },
      ];

      for (const acc of extras) {
        const existing = await prisma.user.findUnique({ where: { email: acc.email } });
        if (!existing) {
          await prisma.user.create({
            data: {
              name: acc.name,
              email: acc.email,
              password: hashedPassword,
              plainPassword: 'Demo@123',
              role: acc.role,
              phone: acc.phone,
              isActive: true,
            },
          });
        }
      }

      // Backfill Timetable if empty in existing DEMO DB
      const ttCount = await prisma.timetable.count().catch(() => 0);
      if (ttCount === 0) {
        const classes = await prisma.class.findMany({ orderBy: { name: 'asc' } });
        const teachers = await prisma.teacher.findMany({ orderBy: { employeeId: 'asc' } });
        const subjects = await prisma.subject.findMany();
        if (classes.length > 0 && teachers.length > 0 && subjects.length > 0) {
          const ttDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const ttPeriods = [
            { periodNumber: 1, startTime: '09:00', endTime: '09:45' },
            { periodNumber: 2, startTime: '09:45', endTime: '10:30' },
            { periodNumber: 3, startTime: '10:45', endTime: '11:30' },
            { periodNumber: 4, startTime: '11:30', endTime: '12:15' },
            { periodNumber: 5, startTime: '13:00', endTime: '13:45' },
            { periodNumber: 6, startTime: '13:45', endTime: '14:30' },
            { periodNumber: 7, startTime: '14:30', endTime: '15:15' },
            { periodNumber: 8, startTime: '15:15', endTime: '16:00' },
          ];
          for (let cIdx = 0; cIdx < classes.length; cIdx++) {
            const cls = classes[cIdx];
            const subs = subjects.filter((s) => s.classId === cls.id);
            if (subs.length === 0) continue;
            for (let dIdx = 0; dIdx < ttDays.length; dIdx++) {
              for (let pIdx = 0; pIdx < ttPeriods.length; pIdx++) {
                const p = ttPeriods[pIdx];
                const teacher = teachers[(cIdx + pIdx + dIdx) % teachers.length];
                const subject = subs[(pIdx + dIdx) % subs.length];
                await prisma.timetable
                  .create({
                    data: {
                      classId: cls.id,
                      subjectId: subject.id,
                      teacherId: teacher.id,
                      day: ttDays[dIdx],
                      periodNumber: p.periodNumber,
                      startTime: p.startTime,
                      endTime: p.endTime,
                      room: `Room ${101 + cIdx}`,
                    },
                  })
                  .catch(() => {});
              }
            }
          }
        }
      }

      // Refresh first 5 students' DOBs so Today's & Upcoming Birthdays always show live data
      const allStudents = await prisma.student.findMany({ take: 5, orderBy: { rollNo: 'asc' } });
      const nowIst = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
      for (let i = 0; i < allStudents.length; i++) {
        const offsetDays = i < 2 ? 0 : i === 2 ? 2 : i === 3 ? 5 : 12;
        const target = new Date(nowIst.getTime() + offsetDays * 86400000);
        await prisma.student
          .update({
            where: { id: allStudents[i].id },
            data: {
              dob: new Date(Date.UTC(2011 - (i % 2), target.getUTCMonth(), target.getUTCDate(), 0, 0, 0)),
            },
          })
          .catch(() => {});
      }

      // Backfill Salaries if empty in existing DEMO DB
      const salCount = await prisma.salary.count().catch(() => 0);
      if (salCount === 0) {
        const teachers = await prisma.teacher.findMany({ orderBy: { employeeId: 'asc' } });
        const curDate = new Date();
        const curMonth = curDate.getMonth() + 1;
        const curYear = curDate.getFullYear();
        const prevMonth = curMonth === 1 ? 12 : curMonth - 1;
        const prevYear = curMonth === 1 ? curYear - 1 : curYear;
        for (let tIdx = 0; tIdx < teachers.length; tIdx++) {
          const basic = 42000 + tIdx * 3500;
          await prisma.salary
            .create({
              data: {
                teacherId: teachers[tIdx].id,
                month: prevMonth,
                year: prevYear,
                basicSalary: basic,
                allowances: 4000,
                deductions: 1500,
                netSalary: basic + 2500,
                status: 'PAID',
                paidOn: new Date(Date.now() - 18 * 86400000),
                remarks: 'NEFT Bank Transfer',
              },
            })
            .catch(() => {});
          await prisma.salary
            .create({
              data: {
                teacherId: teachers[tIdx].id,
                month: curMonth,
                year: curYear,
                basicSalary: basic,
                allowances: 4000,
                deductions: 1500,
                netSalary: basic + 2500,
                status: tIdx < 2 ? 'PAID' : 'PENDING',
                paidOn: tIdx < 2 ? new Date(Date.now() - 2 * 86400000) : null,
                remarks: tIdx < 2 ? 'Bank Transfer Cleared' : 'Scheduled for Payroll Run',
              },
            })
            .catch(() => {});
        }
      }

      // Backfill FA-1 Exam & Marks for all classes if FA-1 doesn't exist
      const existingFa1 = await prisma.exam.findFirst({ where: { name: 'FA-1 Formative Assessment' } });
      if (!existingFa1) {
        const classes = await prisma.class.findMany();
        const students = await prisma.student.findMany({ orderBy: { rollNo: 'asc' } });
        const subjects = await prisma.subject.findMany();
        const firstTeacher = await prisma.teacher.findFirst({ include: { user: true } });
        const sa1Exam = await prisma.exam.findFirst({ where: { category: 'SA' } });
        if (classes.length > 0 && students.length > 0 && subjects.length > 0) {
          const fa1 = await prisma.exam.create({
            data: {
              name: 'FA-1 Formative Assessment',
              term: 'Term 1',
              category: 'FA',
              examDate: new Date(Date.now() - 25 * 86400000),
              maxMarks: 50,
              passingMarks: 18,
              admitCardPublished: true,
              classes: { connect: classes.map((c) => ({ id: c.id })) },
            },
          });
          for (let sIdx = 0; sIdx < students.length; sIdx++) {
            const stu = students[sIdx];
            const subs = subjects.filter((s) => s.classId === stu.classId).slice(0, 4);
            for (let subIdx = 0; subIdx < subs.length; subIdx++) {
              const faScore = Math.min(49, 36 + ((sIdx * 3 + subIdx * 2) % 14));
              await prisma.mark
                .create({
                  data: {
                    studentId: stu.id,
                    examId: fa1.id,
                    subjectId: subs[subIdx].id,
                    marksObtained: faScore,
                    maxMarks: 50,
                    grade: faScore >= 45 ? 'A1' : faScore >= 40 ? 'A2' : 'B1',
                    enteredByTeacherId: firstTeacher?.id || null,
                    enteredByName: firstTeacher?.user?.name || 'Faculty',
                  },
                })
                .catch(() => {});
              if (sa1Exam) {
                const saScore = Math.min(98, 72 + ((sIdx * 5 + subIdx * 3) % 26));
                await prisma.mark
                  .create({
                    data: {
                      studentId: stu.id,
                      examId: sa1Exam.id,
                      subjectId: subs[subIdx].id,
                      marksObtained: saScore,
                      maxMarks: 100,
                      grade: saScore >= 91 ? 'A1' : saScore >= 81 ? 'A2' : saScore >= 71 ? 'B1' : 'B2',
                      enteredByTeacherId: firstTeacher?.id || null,
                      enteredByName: firstTeacher?.user?.name || 'Faculty',
                    },
                  })
                  .catch(() => {});
              }
            }
          }
        }
      }

      // Backfill Teachers up to 50 in existing DEMO DB
      const curTeacherCount = await prisma.teacher.count().catch(() => 0);
      if (curTeacherCount < 50) {
        const EXTRA_T_FIRST = ['Suresh', 'Ramesh', 'Kavitha', 'Lakshmi', 'Venkatesh', 'Padma', 'Nagesh', 'Sunitha', 'Harish', 'Deepika', 'Prasad', 'Swapna', 'Srinivas', 'Divya', 'Mahesh', 'Bhavana', 'Naveen', 'Archana', 'Kiran', 'Sowmya'];
        const EXTRA_T_LAST = ['Rao', 'Reddy', 'Sharma', 'Naidu', 'Murthy', 'Kulkarni', 'Verma', 'Iyer', 'Nair', 'Gupta', 'Patel', 'Deshmukh', 'Joshi', 'Menon', 'Chowdary'];
        const EXTRA_SPECS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Telugu', 'Hindi', 'Social Studies', 'Computer Science'];
        const curDate = new Date();
        const curMonth = curDate.getMonth() + 1;
        const curYear = curDate.getFullYear();
        for (let ti = 5; ti <= 50; ti++) {
          const email = `faculty${ti}@demo.school`;
          const exists = await prisma.user.findUnique({ where: { email } });
          if (exists) continue;
          const fn = EXTRA_T_FIRST[(ti * 3) % EXTRA_T_FIRST.length];
          const ln = EXTRA_T_LAST[(ti * 7) % EXTRA_T_LAST.length];
          const u = await prisma.user.create({
            data: {
              name: `${ti % 2 === 0 ? 'Mrs.' : 'Mr.'} ${fn} ${ln}`,
              email,
              password: hashedPassword,
              plainPassword: 'Demo@123',
              role: 'TEACHER',
              phone: `+91 98480 ${11000 + ti}`,
              isActive: true,
            },
          });
          const t = await prisma.teacher.create({
            data: {
              userId: u.id,
              employeeId: `RIA-FAC-${String(ti).padStart(2, '0')}`,
              specialization: EXTRA_SPECS[ti % EXTRA_SPECS.length],
              designation: ti % 2 === 0 ? 'PGT Faculty' : 'TGT Faculty',
              qualification: 'M.Sc, B.Ed',
              gender: ti % 2 === 0 ? 'FEMALE' : 'MALE',
              address: 'Banjara Hills, Hyderabad',
              canEditStudents: true,
              canUploadQuestionPapers: true,
              canViewAllStudents: true,
            },
          });
          const basic = 42000 + (ti % 6) * 3000;
          await prisma.salary
            .create({
              data: {
                teacherId: t.id,
                month: curMonth,
                year: curYear,
                basicSalary: basic,
                allowances: 4000,
                deductions: 1500,
                netSalary: basic + 2500,
                status: ti <= 35 ? 'PAID' : 'PENDING',
                paidOn: ti <= 35 ? new Date(Date.now() - 3 * 86400000) : null,
                remarks: ti <= 35 ? 'NEFT Bank Transfer' : 'Scheduled for Payroll Run',
              },
            })
            .catch(() => {});
        }
      }

      // Backfill Students up to 100 + FeePayments (>100) + Marks in existing DEMO DB
      const curStudentCount = await prisma.student.count().catch(() => 0);
      if (curStudentCount < 100) {
        const classes = await prisma.class.findMany({ orderBy: { name: 'asc' } });
        const feeStructures = await prisma.feeStructure.findMany();
        const subjects = await prisma.subject.findMany();
        const sa1Exam = await prisma.exam.findFirst({ where: { category: 'SA' } });
        const fa1Exam = await prisma.exam.findFirst({ where: { name: 'FA-1 Formative Assessment' } });
        const adminUser = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
        const firstTeacher = await prisma.teacher.findFirst({ include: { user: true } });

        const STU_BOYS = ['Rishabh', 'Karthik', 'Nikhil', 'Varun', 'Sai', 'Harsha', 'Tarun', 'Abhinav', 'Praneeth', 'Vikram', 'Teja', 'Surya', 'Dev', 'Yash', 'Manoj'];
        const STU_GIRLS = ['Keerthi', 'Snigdha', 'Pooja', 'Nandini', 'Harika', 'Vaishnavi', 'Aishwarya', 'Shreya', 'Bhavya', 'Sruthi', 'Lasya', 'Moksha', 'Sahithi', 'Roshni', 'Jahnavi'];
        const STU_LAST = ['Reddy', 'Rao', 'Sharma', 'Naidu', 'Verma', 'Patel', 'Nair', 'Iyer', 'Gupta', 'Kulkarni', 'Chowdary', 'Menon', 'Joshi', 'Deshmukh', 'Babu'];
        const CLASS_PREFIXES = ['08A', '09A', '10A', '10B'];

        if (classes.length > 0) {
          for (let si = 17; si <= 100; si++) {
            const email = `student${si}@demo.school`;
            const exists = await prisma.user.findUnique({ where: { email } });
            if (exists) continue;
            const classIdx = (si - 1) % classes.length;
            const cls = classes[classIdx];
            const isFemale = si % 2 === 0;
            const first = isFemale ? STU_GIRLS[(si * 3) % STU_GIRLS.length] : STU_BOYS[(si * 5) % STU_BOYS.length];
            const last = STU_LAST[(si * 7) % STU_LAST.length];
            const seq = String(Math.ceil(si / 4)).padStart(2, '0');

            const u = await prisma.user.create({
              data: {
                name: `${first} ${last}`,
                email,
                password: hashedPassword,
                plainPassword: 'Demo@123',
                role: 'STUDENT',
                phone: String(9848100000 + si),
                isActive: true,
              },
            });
            const stu = await prisma.student.create({
              data: {
                userId: u.id,
                rollNo: `RIA-${CLASS_PREFIXES[classIdx] || '10A'}-${seq}`,
                classId: cls.id,
                gender: isFemale ? 'FEMALE' : 'MALE',
                dob: new Date(Date.UTC(2010 + (si % 3), (si * 2) % 12, 5 + (si % 20), 0, 0, 0)),
                fatherName: `Ramesh ${last}`,
                motherName: `Lakshmi ${last}`,
                fatherPhone: String(9848100000 + si),
                bloodGroup: si % 2 === 0 ? 'O+' : 'B+',
                address: `Plot ${12 + si}, Jubilee Hills, Hyderabad`,
              },
            });

            const classFees = feeStructures.filter((f) => f.classId === cls.id);
            if (si <= 70 && classFees[0]) {
              await prisma.feePayment
                .create({
                  data: {
                    studentId: stu.id,
                    feeStructureId: classFees[0].id,
                    amountPaid: 18000,
                    method: si % 2 === 0 ? 'UPI' : 'ONLINE',
                    status: 'PAID',
                    receiptNo: `RIA-REC-${1000 + si}`,
                    verifiedBy: adminUser?.name || 'Admin',
                  },
                })
                .catch(() => {});
              if (classFees[1]) {
                await prisma.feePayment
                  .create({
                    data: {
                      studentId: stu.id,
                      feeStructureId: classFees[1].id,
                      amountPaid: 3500,
                      method: 'UPI',
                      status: 'PAID',
                      receiptNo: `RIA-LAB-${1000 + si}`,
                      verifiedBy: adminUser?.name || 'Admin',
                    },
                  })
                  .catch(() => {});
              }
            } else if (si <= 90 && classFees[0]) {
              await prisma.feePayment
                .create({
                  data: {
                    studentId: stu.id,
                    feeStructureId: classFees[0].id,
                    amountPaid: 9000,
                    method: 'CASH',
                    status: 'PARTIAL',
                    receiptNo: `RIA-REC-${1000 + si}`,
                    verifiedBy: adminUser?.name || 'Admin',
                  },
                })
                .catch(() => {});
            }

            const clsSubs = subjects.filter((s) => s.classId === cls.id).slice(0, 4);
            for (let subIdx = 0; subIdx < clsSubs.length; subIdx++) {
              if (sa1Exam) {
                const saScore = Math.min(98, 70 + ((si * 5 + subIdx * 3) % 28));
                await prisma.mark
                  .create({
                    data: {
                      studentId: stu.id,
                      examId: sa1Exam.id,
                      subjectId: clsSubs[subIdx].id,
                      marksObtained: saScore,
                      maxMarks: 100,
                      grade: saScore >= 91 ? 'A1' : saScore >= 81 ? 'A2' : saScore >= 71 ? 'B1' : 'B2',
                      enteredByTeacherId: firstTeacher?.id || null,
                      enteredByName: firstTeacher?.user?.name || 'Faculty',
                    },
                  })
                  .catch(() => {});
              }
              if (fa1Exam) {
                const faScore = Math.min(49, 35 + ((si * 3 + subIdx * 2) % 15));
                await prisma.mark
                  .create({
                    data: {
                      studentId: stu.id,
                      examId: fa1Exam.id,
                      subjectId: clsSubs[subIdx].id,
                      marksObtained: faScore,
                      maxMarks: 50,
                      grade: faScore >= 45 ? 'A1' : faScore >= 40 ? 'A2' : 'B1',
                      enteredByTeacherId: firstTeacher?.id || null,
                      enteredByName: firstTeacher?.user?.name || 'Faculty',
                    },
                  })
                  .catch(() => {});
              }
            }
          }
        }
      }

      extraDemoRolesSynced = true;
    },
    schoolId
  );
}

import express from 'express';
import { prisma, getCurrentDbKey } from '../utils/prisma';
import { authenticate, authorize } from '../middlewares/auth';

const router = express.Router();

// Ensure table and columns exist in Postgres safely (per tenant DB)
const checkedAdmissionDbs = new Set<string>();
async function ensureAdmissionsTable() {
  const dbKey = getCurrentDbKey();
  if (checkedAdmissionDbs.has(dbKey)) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AdmissionInquiry" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "studentName" TEXT NOT NULL,
        "fatherName" TEXT,
        "motherName" TEXT,
        "phone" TEXT NOT NULL,
        "aadharNo" TEXT,
        "dob" TIMESTAMP(3),
        "gender" TEXT,
        "classApplied" TEXT,
        "address" TEXT,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "studentImage" TEXT,
        "admissionFee" TEXT,
        "paymentMethod" TEXT,
        "paymentReceipt" TEXT,
        "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "studentImage" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "admissionFee" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "paymentMethod" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "paymentReceipt" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "paymentStatus" TEXT DEFAULT 'PENDING';`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "academicYear" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "registeredByName" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "registeredById" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "cashReceivedByName" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "cashReceivedById" TEXT;`);
    
    // New fields
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "alternatePhone" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "motherTongue" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "fatherOccupation" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "fatherAadhar" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "fatherPhone" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "motherOccupation" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "motherAadhar" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "motherPhone" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "nationality" TEXT DEFAULT 'Indian';`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "state" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "district" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "mandal" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "village" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "doorNo" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "religion" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "caste" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "subCaste" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "previousSchool" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "hasSiblings" BOOLEAN DEFAULT false;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "siblingsData" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "AdmissionInquiry" ADD COLUMN IF NOT EXISTS "termsAccepted" BOOLEAN DEFAULT true;`);

    checkedAdmissionDbs.add(dbKey);
  } catch (err: any) {
    console.warn('Admission table check notice:', err?.message || err);
  }
}

// Public route to fetch admission settings (like QR Code)
router.get('/config', async (req, res) => {
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const settings = await prisma.settings.findFirst();
    res.json({ 
      success: true, 
      schoolName: settings?.schoolName,
      qrCodeUrl: settings?.qrCodeUrl, 
      upiId: settings?.upiId 
    });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

// Location Hierarchy API
router.get('/locations', (req, res) => {
  const data = {
    states: ['Andhra Pradesh', 'Telangana', 'Odisha', 'Other'],
    districts: {
      'Andhra Pradesh': [
        'Srikakulam', 'Vizianagaram', 'Visakhapatnam', 'Anakapalli', 'Parvathipuram Manyam',
        'Alluri Sitharama Raju', 'Kakinada', 'East Godavari', 'Dr. B.R. Ambedkar Konaseema',
        'West Godavari', 'Eluru', 'Krishna', 'NTR', 'Guntur', 'Bapatla', 'Palnadu',
        'Prakasam', 'SPS Nellore', 'Kurnool', 'Nandyal', 'Ananthapuramu', 'Sri Sathya Sai',
        'YSR Kadapa', 'Annamayya', 'Chittoor', 'Tirupati'
      ],
      'Telangana': ['Hyderabad', 'Rangareddy', 'Medchal-Malkajgiri', 'Warangal', 'Khammam', 'Nizamabad', 'Karimnagar'],
      'Odisha': ['Ganjam', 'Gajapati', 'Rayagada', 'Koraput', 'Khordha (Bhubaneswar)']
    },
    mandals: {
      'Srikakulam': [
        'Narasannapeta', 'Polaki', 'Jalumuru', 'Kotabommali', 'Sarubujjili',
        'Srikakulam', 'Amadalavalasa', 'Tekkali', 'Gara', 'Ranasthalam',
        'Etcherla', 'Laveru', 'Ponduru', 'Burja', 'Santhabommali',
        'Sompeta', 'Palasa', 'Mandasa', 'Itchapuram', 'Kanchili', 'Kaviti',
        'Kalingapatnam', 'Pathapatnam', 'Meliaputti', 'Hiramandalam', 'Kotturu',
        'Bhamini', 'Seethampeta', 'Regidi Amadalavalasa', 'Vangara', 'Rajam', 'G.Sigadam'
      ]
    },
    villages: {
      'Narasannapeta': [
        'Narasannapeta Main (Ward 1)', 'Raja Veedhi / Market (Ward 2)', 'RTC Complex Area (Ward 3)',
        'Shanti Nagar (Ward 4)', 'Madapam', 'Makivalasa', 'Komarthi', 'Satyavaram', 'Karavanja',
        'Urlam', 'Jamachakram', 'Borubhadra', 'Gopalapenta', 'Kambakaya', 'Mabagam', 'Nadagam',
        'Potnuru', 'Thamminaidupeta', 'Yaragam', 'Gorripadu', 'Tilaru'
      ],
      'Polaki': [
        'Polaki', 'Priyagraharam', 'Susaram', 'Dola', 'Gujjuvada', 'Ampolu',
        'Mulasavalapuram', 'Temburu', 'Chintada'
      ],
      'Jalumuru': [
        'Jalumuru', 'Challavanipeta', 'Makannapeta', 'Timadam', 'Ranastalam', 'Karada', 'Gothivada'
      ],
      'Kotabommali': [
        'Kotabommali', 'Komanapalli', 'Pakivalasa', 'Nimzada', 'Thilavada'
      ],
      'Sarubujjili': [
        'Sarubujjili', 'Purushottapuram', 'Kusalapuram', 'Shalantri'
      ],
      'Srikakulam': [
        'Srikakulam Town', 'Arasavalli', 'Balaga', 'Gujarathipeta', 'Peddapadu',
        'Killi Veedhi', 'Fazulbegpeta', 'Chapuram'
      ]
    }
  };
  res.json({ success: true, data });
});

// Helper for admission creation
const handleCreateAdmission = async (req: express.Request, res: express.Response) => {
  try {
    await ensureAdmissionsTable();

    const { 
      studentName, fatherName, motherName, phone, 
      aadharNo, dob, gender, classApplied, address,
      studentImage, admissionFee, paymentMethod, paymentReceipt, paymentStatus,
      academicYear, registeredByName, registeredById,
      cashReceivedByName, cashReceivedById,
      alternatePhone, motherTongue, fatherOccupation, fatherAadhar, fatherPhone,
      motherOccupation, motherAadhar, motherPhone,
      nationality, state, district, mandal, village, doorNo,
      religion, caste, subCaste, previousSchool,
      hasSiblings, siblingsData, termsAccepted
    } = req.body;

    if (!studentName || (!phone && !fatherPhone && !motherPhone)) {
      return res.status(400).json({ success: false, message: 'Student Name and at least one Contact Phone are required' });
    }

    const primaryPhone = String(phone || fatherPhone || motherPhone).trim();
    const parsedDob = dob && !isNaN(new Date(dob).getTime()) ? new Date(dob) : null;
    const finalPaymentStatus = paymentStatus || (paymentReceipt || paymentMethod === 'CASH' ? 'COMPLETED' : 'PENDING');

    // Build consolidated address if structured parts provided
    let fullAddress = address ? String(address).trim() : '';
    if (!fullAddress && (doorNo || village || mandal || district)) {
      const parts = [doorNo, village, mandal, district, state].filter(Boolean);
      fullAddress = parts.join(', ');
    }

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const application = await prisma.admissionInquiry.create({
      data: {
        studentName: String(studentName).trim(),
        fatherName: fatherName ? String(fatherName).trim() : null,
        motherName: motherName ? String(motherName).trim() : null,
        phone: primaryPhone,
        aadharNo: aadharNo ? String(aadharNo).trim() : null,
        dob: parsedDob,
        gender: gender || null,
        classApplied: classApplied || null,
        address: fullAddress || null,
        studentImage: studentImage || null,
        admissionFee: admissionFee ? String(admissionFee).trim() : null,
        paymentMethod: paymentMethod || 'CASH',
        paymentReceipt: paymentReceipt || null,
        paymentStatus: finalPaymentStatus,
        academicYear: academicYear ? String(academicYear).trim() : null,
        registeredByName: registeredByName ? String(registeredByName).trim() : null,
        registeredById: registeredById ? String(registeredById).trim() : null,
        cashReceivedByName: cashReceivedByName ? String(cashReceivedByName).trim() : null,
        cashReceivedById: cashReceivedById ? String(cashReceivedById).trim() : null,

        // Extended fields
        alternatePhone: alternatePhone ? String(alternatePhone).trim() : null,
        motherTongue: motherTongue ? String(motherTongue).trim() : null,
        fatherOccupation: fatherOccupation ? String(fatherOccupation).trim() : null,
        fatherAadhar: fatherAadhar ? String(fatherAadhar).trim() : null,
        fatherPhone: fatherPhone ? String(fatherPhone).trim() : null,
        motherOccupation: motherOccupation ? String(motherOccupation).trim() : null,
        motherAadhar: motherAadhar ? String(motherAadhar).trim() : null,
        motherPhone: motherPhone ? String(motherPhone).trim() : null,
        nationality: nationality ? String(nationality).trim() : 'Indian',
        state: state ? String(state).trim() : null,
        district: district ? String(district).trim() : null,
        mandal: mandal ? String(mandal).trim() : null,
        village: village ? String(village).trim() : null,
        doorNo: doorNo ? String(doorNo).trim() : null,
        religion: religion ? String(religion).trim() : null,
        caste: caste ? String(caste).trim() : null,
        subCaste: subCaste ? String(subCaste).trim() : null,
        previousSchool: previousSchool ? String(previousSchool).trim() : null,
        hasSiblings: Boolean(hasSiblings),
        siblingsData: typeof siblingsData === 'object' ? JSON.stringify(siblingsData) : (siblingsData ? String(siblingsData) : null),
        termsAccepted: termsAccepted !== undefined ? Boolean(termsAccepted) : true
      }
    });

    res.status(201).json({ success: true, data: application, message: 'Application submitted successfully' });
  } catch (error: any) {
    console.error('Admission Submit Error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Server error while submitting application' });
  }
};

// Public route: Submit a new admission application
router.post('/apply', handleCreateAdmission);
router.post('/register', handleCreateAdmission);

// Protected route: Get all admission inquiries
router.get('/', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), async (req, res) => {
  try {
    await ensureAdmissionsTable();
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const admissions = await prisma.admissionInquiry.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: admissions });
  } catch (error: any) {
    console.error('Fetch admissions error:', error);
    try {
      await ensureAdmissionsTable();
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const retryAdmissions = await prisma.admissionInquiry.findMany({
        orderBy: { createdAt: 'desc' }
      });
      return res.json({ success: true, data: retryAdmissions });
    } catch (retryErr) {
      return res.json({ success: true, data: [] });
    }
  }
});

// Protected route: Get single admission inquiry by ID
router.get('/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN', 'TEACHER'), async (req, res) => {
  try {
    await ensureAdmissionsTable();
    const { id } = req.params;
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const admission = await prisma.admissionInquiry.findUnique({ where: { id } });
    if (!admission) {
      return res.status(404).json({ success: false, message: 'Admission application not found' });
    }
    res.json({ success: true, data: admission });
  } catch (error: any) {
    console.error('Fetch single admission error:', error);
    res.status(500).json({ success: false, message: 'Failed to load admission details' });
  }
});

// Protected route: Update admission status OR full application fields
router.put('/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    await ensureAdmissionsTable();
    const { id } = req.params;
    const body = req.body || {};

    const toNullableStr = (v: any) => {
      if (v === undefined) return undefined;
      if (v === null) return null;
      const s = String(v).trim();
      return s.length > 0 ? s : null;
    };

    const data: Record<string, any> = {};

    if (body.status !== undefined) data.status = String(body.status).trim();
    if (body.studentName !== undefined) {
      const cleaned = String(body.studentName).trim();
      if (!cleaned) {
        return res.status(400).json({ success: false, message: 'Student Name cannot be empty' });
      }
      data.studentName = cleaned;
    }
    if (body.fatherName !== undefined) data.fatherName = toNullableStr(body.fatherName);
    if (body.motherName !== undefined) data.motherName = toNullableStr(body.motherName);
    if (body.phone !== undefined) {
      const phoneVal = String(body.phone || body.fatherPhone || body.motherPhone || '').trim();
      if (!phoneVal) {
        return res.status(400).json({ success: false, message: 'At least one contact phone number is required' });
      }
      data.phone = phoneVal;
    }
    if (body.alternatePhone !== undefined) data.alternatePhone = toNullableStr(body.alternatePhone);
    if (body.aadharNo !== undefined) data.aadharNo = toNullableStr(body.aadharNo);
    if (body.dob !== undefined) {
      if (!body.dob) {
        data.dob = null;
      } else {
        const parsedDob = new Date(body.dob);
        data.dob = !isNaN(parsedDob.getTime()) ? parsedDob : null;
      }
    }
    if (body.gender !== undefined) data.gender = toNullableStr(body.gender);
    if (body.classApplied !== undefined) data.classApplied = toNullableStr(body.classApplied);
    if (body.academicYear !== undefined) data.academicYear = toNullableStr(body.academicYear);
    if (body.studentImage !== undefined) data.studentImage = toNullableStr(body.studentImage);
    if (body.motherTongue !== undefined) data.motherTongue = toNullableStr(body.motherTongue);
    if (body.fatherOccupation !== undefined) data.fatherOccupation = toNullableStr(body.fatherOccupation);
    if (body.fatherAadhar !== undefined) data.fatherAadhar = toNullableStr(body.fatherAadhar);
    if (body.fatherPhone !== undefined) data.fatherPhone = toNullableStr(body.fatherPhone);
    if (body.motherOccupation !== undefined) data.motherOccupation = toNullableStr(body.motherOccupation);
    if (body.motherAadhar !== undefined) data.motherAadhar = toNullableStr(body.motherAadhar);
    if (body.motherPhone !== undefined) data.motherPhone = toNullableStr(body.motherPhone);
    if (body.nationality !== undefined) data.nationality = toNullableStr(body.nationality) || 'Indian';
    if (body.religion !== undefined) data.religion = toNullableStr(body.religion);
    if (body.caste !== undefined) data.caste = toNullableStr(body.caste);
    if (body.subCaste !== undefined) data.subCaste = toNullableStr(body.subCaste);
    if (body.previousSchool !== undefined) data.previousSchool = toNullableStr(body.previousSchool);
    if (body.state !== undefined) data.state = toNullableStr(body.state);
    if (body.district !== undefined) data.district = toNullableStr(body.district);
    if (body.mandal !== undefined) data.mandal = toNullableStr(body.mandal);
    if (body.village !== undefined) data.village = toNullableStr(body.village);
    if (body.doorNo !== undefined) data.doorNo = toNullableStr(body.doorNo);
    if (body.address !== undefined) {
      data.address = toNullableStr(body.address);
    } else if (
      body.doorNo !== undefined ||
      body.village !== undefined ||
      body.mandal !== undefined ||
      body.district !== undefined ||
      body.state !== undefined
    ) {
      const parts = [body.doorNo, body.village, body.mandal, body.district, body.state]
        .map((p) => (p ? String(p).trim() : ''))
        .filter(Boolean);
      if (parts.length > 0) data.address = parts.join(', ');
    }
    if (body.hasSiblings !== undefined) data.hasSiblings = Boolean(body.hasSiblings);
    if (body.siblingsData !== undefined) {
      data.siblingsData =
        typeof body.siblingsData === 'object' && body.siblingsData !== null
          ? JSON.stringify(body.siblingsData)
          : toNullableStr(body.siblingsData);
    }
    if (body.admissionFee !== undefined) data.admissionFee = toNullableStr(body.admissionFee);
    if (body.paymentMethod !== undefined) data.paymentMethod = toNullableStr(body.paymentMethod);
    if (body.paymentReceipt !== undefined) data.paymentReceipt = toNullableStr(body.paymentReceipt);
    if (body.paymentStatus !== undefined) data.paymentStatus = toNullableStr(body.paymentStatus) || 'PENDING';
    if (body.cashReceivedByName !== undefined) data.cashReceivedByName = toNullableStr(body.cashReceivedByName);
    if (body.cashReceivedById !== undefined) data.cashReceivedById = toNullableStr(body.cashReceivedById);
    if (body.termsAccepted !== undefined) data.termsAccepted = Boolean(body.termsAccepted);

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, message: 'No fields provided to update' });
    }

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const updated = await prisma.admissionInquiry.update({
      where: { id },
      data
    });
    res.json({
      success: true,
      data: updated,
      message: Object.keys(data).length === 1 && data.status ? 'Status updated' : 'Admission application updated successfully'
    });
  } catch (error: any) {
    console.error('Update admission error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to update admission application' });
  }
});

// Protected route: Delete admission inquiry
router.delete('/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    await ensureAdmissionsTable();
    const { id } = req.params;
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    await prisma.admissionInquiry.delete({ where: { id } });
    res.json({ success: true, message: 'Inquiry deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to delete inquiry' });
  }
});

export default router;

import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import multer from 'multer';
import { upload, getFileUrl } from '../utils/upload';
import { authenticate } from '../middlewares/auth';
import { successResponse } from '../utils/response';

const paymentScreenshotsDir = path.join(__dirname, '../../uploads/payment-screenshots');
if (!fs.existsSync(paymentScreenshotsDir)) {
  fs.mkdirSync(paymentScreenshotsDir, { recursive: true });
}

const ALLOWED_SCREENSHOT_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ALLOWED_SCREENSHOT_EXTS = new Set(['.jpg', '.jpeg', '.png']);
const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // 5 MB

const paymentScreenshotStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, paymentScreenshotsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ext === '.png' ? '.png' : '.jpg';
    cb(null, `payment-${Date.now()}-${randomUUID()}${safeExt}`);
  },
});

const paymentScreenshotUpload = multer({
  storage: paymentScreenshotStorage,
  limits: { fileSize: MAX_SCREENSHOT_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    if (ALLOWED_SCREENSHOT_EXTS.has(ext) && (ALLOWED_SCREENSHOT_MIMES.has(mime) || mime === 'application/octet-stream')) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG and PNG screenshot files are allowed.'));
    }
  },
});

function hasValidJpgOrPngMagicBytes(filePath: string): boolean {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, buf, 0, 4, 0);
    if (bytesRead < 4) return false;
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    return isJpeg || isPng;
  } finally {
    fs.closeSync(fd);
  }
}

const router = Router();

// Public / Admission Image Upload (accepts student photos & receipts with or without auth)
router.post('/image', (req, res) => {
  upload.any()(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    const uploadedFile = (req.files && Array.isArray(req.files) && req.files.length > 0)
      ? (req.files[0] as Express.Multer.File)
      : req.file;

    if (!uploadedFile) {
      return res.status(400).json({ success: false, message: 'No file uploaded or invalid format' });
    }
    
    try {
      // Read the uploaded file
      const fileBuffer = fs.readFileSync(uploadedFile.path);
      const base64Str = fileBuffer.toString('base64');
      const mimeType = uploadedFile.mimetype || 'image/jpeg';
      const url = `data:${mimeType};base64,${base64Str}`;
      
      // Clean up the local file since we are saving it as base64
      if (fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
      
      successResponse(res, { url }, 'Image uploaded successfully');
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to process image' });
    }
  });
});

// /share: saves file to disk and returns a public URL
// NOTE: kept public (before authenticate) so admission registration can upload receipts without auth
router.post('/share', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No file uploaded or invalid format' });
    return;
  }
  const url = getFileUrl(req.file.filename);
  successResponse(res, { url }, 'File uploaded successfully');
});

// Protect remaining routes with authentication
router.use(authenticate);

router.post('/document', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No file uploaded or invalid format' });
    return;
  }
  const url = getFileUrl(req.file.filename);
  successResponse(res, { url }, 'Document uploaded successfully');
});

// Secure Payment Screenshot Upload (Authenticated, JPG/PNG only, <= 5 MB, magic-byte checked)
router.post('/payment-screenshot', (req, res) => {
  paymentScreenshotUpload.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Screenshot size must not exceed 5 MB.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err?.message || 'Only JPG and PNG screenshot files are allowed.',
      });
    }

    const uploadedFile = req.file;
    if (!uploadedFile) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid JPG or PNG payment screenshot.',
      });
    }

    try {
      if (!hasValidJpgOrPngMagicBytes(uploadedFile.path)) {
        if (fs.existsSync(uploadedFile.path)) {
          fs.unlinkSync(uploadedFile.path);
        }
        return res.status(400).json({
          success: false,
          message: 'Invalid image signature. Only genuine JPG and PNG screenshots are allowed.',
        });
      }

      const url = `/uploads/payment-screenshots/${uploadedFile.filename}`;
      return successResponse(
        res,
        {
          url,
          fileName: uploadedFile.filename,
          sizeBytes: uploadedFile.size,
        },
        'Payment screenshot uploaded securely'
      );
    } catch {
      if (fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
      return res.status(500).json({
        success: false,
        message: 'Failed to store payment screenshot securely.',
      });
    }
  });
});

export default router;

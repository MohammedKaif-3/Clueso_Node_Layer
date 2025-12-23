import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { InfoController } from '../../controllers/index.js';
import recordingRoutes from './recording-routes.js';
import frontendRoutes from './frontend-routes.js';
import pythonRoutes from './python-routes.js';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

/* =====================
   Multer: store audio in /uploads
===================== */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, `audio_${Date.now()}.mp3`);
  },
});

const upload = multer({ storage });

router.post(
  '/upload-audio',
  upload.single('audio'),
  (req, res) => {
    console.log('Received audio from Python!');

    return res.json({
      message: 'Audio received successfully',
      file: req.file.filename,
      text: req.body.text,
    });
  }
);

router.use('/recording', recordingRoutes);
router.use('/frontend', frontendRoutes);
router.use('/python', pythonRoutes);

router.get('/info', InfoController.info);

export default router;

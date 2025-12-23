import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import * as frontendController from '../../controllers/frontend-controller.js';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

/* =====================
   Multer config: Audio uploads
===================== */
const audioStorage = multer.diskStorage({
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

const uploadAudio = multer({ storage: audioStorage });

/* =====================
   Multer config: Video uploads
===================== */
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const recordingsPath = path.join(__dirname, '../../../recordings');
    if (!fs.existsSync(recordingsPath)) {
      fs.mkdirSync(recordingsPath, { recursive: true });
    }
    cb(null, recordingsPath);
  },
  filename: (req, file, cb) => {
    cb(null, `recording_${Date.now()}.webm`);
  },
});

const uploadVideo = multer({ storage: videoStorage });

/**
 * Python sends instructions
 */
router.post(
  '/send-instructions',
  frontendController.sendInstructions
);

/**
 * Python sends audio
 */
router.post(
  '/send-audio',
  uploadAudio.single('audio'),
  frontendController.sendAudio
);

/**
 * Python sends video
 */
router.post(
  '/send-video',
  uploadVideo.single('video'),
  frontendController.sendVideo
);

/**
 * Check session status
 */
router.get(
  '/session/:sessionId/status',
  frontendController.checkSession
);

/**
 * Send demo data
 */
router.get(
  '/demo-data',
  frontendController.sendDemoData
);

/**
 * Store DOM events
 */
router.post(
  '/store-dom-events',
  frontendController.storeDomEvents
);

/**
 * Trigger fallback
 */
router.post(
  '/trigger-fallback',
  frontendController.triggerFallback
);

export default router;

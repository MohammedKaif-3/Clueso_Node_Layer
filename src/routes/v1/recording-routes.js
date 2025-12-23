// routes/recording-routes.js
import express from 'express';
import multer from 'multer';
import userAuth from '../../middlewares/userAuth.js'
import * as recordingController from '../../controllers/recording-controller.js';

const router = express.Router();

/* =====================
   Multer: chunk uploads (memory)
===================== */
const chunkUpload = multer({
  storage: multer.memoryStorage(), // Keep in memory
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per chunk
});

/* =====================
   Request logger
===================== */
const requestLogger = (req, res, next) => {
  const requestId = `${Date.now()}_${Math.random()
    .toString(36)
    .substr(2, 9)}`;
  req.requestId = requestId;
  console.log(
    `[ROUTE] ${new Date().toISOString()} - ${req.method} ${req.path}`
  );
  console.log(`[ROUTE] Request ID: ${requestId}`);
  next();
};

/* =====================
   Routes
===================== */

// Video chunk upload
router.post(
  '/video-chunk',
  requestLogger,
  chunkUpload.single('chunk'),
  recordingController.uploadVideoChunk
);

// Audio chunk upload
router.post(
  '/audio-chunk',
  requestLogger,
  chunkUpload.single('chunk'),
  recordingController.uploadAudioChunk
);

// Process recording
router.post(
  '/process-recording',
  userAuth,  // REQUIRED
  multer({
    dest: 'uploads/',
    limits: {
      fileSize: 100 * 1024 * 1024, // 100MB files
      fieldSize: 50 * 1024 * 1024, // 50MB fields
    },
  }).fields([
    { name: 'events', maxCount: 1 },
    { name: 'video', maxCount: 1 },
    { name: 'audio', maxCount: 1 },
    { name: 'metadata', maxCount: 1 },
  ]),
  recordingController.processRecording
);

export default router;

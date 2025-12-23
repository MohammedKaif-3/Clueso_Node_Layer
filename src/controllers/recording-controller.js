// Controller - recording-controller.js (ESM)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import * as recordingService from '../services/recording-service.js';
import DeepgramService from '../services/deepgram-service.js';
import * as pythonController from './python-controller.js';
import { Logger } from '../config/index.js';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Upload video chunk
 */
export const uploadVideoChunk = async (req, res) => {
  try {
    const sessionId = req.body.sessionId;
    const sequence = parseInt(req.body.sequence);
    const chunk = req.file.buffer; // ← From multer

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    Logger.info(
      `[CONTROLLER] Video chunk - Session: ${sessionId}, Sequence: ${sequence}`
    );

    await recordingService.saveChunk({
      sessionId,
      type: 'video',
      chunk,
      sequence,
      requestId: req.requestId,
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    Logger.error(`[CONTROLLER] Video chunk error:`, err);
    res.status(500).json({ error: 'Failed to save video chunk' });
  }
};

/**
 * Upload audio chunk
 */
export const uploadAudioChunk = async (req, res) => {
  try {
    const sessionId = req.body.sessionId;
    const sequence = parseInt(req.body.sequence);
    const chunk = req.file.buffer; // ← From multer

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    Logger.info(
      `[CONTROLLER] Audio chunk - Session: ${sessionId}, Sequence: ${sequence}`
    );

    await recordingService.saveChunk({
      sessionId,
      type: 'audio',
      chunk,
      sequence,
      requestId: req.requestId,
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    Logger.error(`[CONTROLLER] Audio chunk error:`, err);
    res.status(500).json({ error: 'Failed to save audio chunk' });
  }
};

/**
 * Transcribe audio file using Deepgram
 */
export const transcribeAudio = async (audioPath, sessionId, metadata) => {
  try {
    if (!audioPath || !fs.existsSync(audioPath)) {
      Logger.warn(
        `[Recording Controller] No audio file found at ${audioPath}, skipping transcription`
      );
      return null;
    }

    Logger.info(
      `[Recording Controller] Processing audio file: ${audioPath}`
    );

    const transcription =
      await DeepgramService.transcribeFile(audioPath);

    const transcribedText = transcription.text;
    const deepgramFullResponse = transcription;

    Logger.info(
      `[Recording Controller] Transcribed text from Deepgram:`
    );
    Logger.info(
      `[Recording Controller] Text: "${transcribedText}"`
    );
    Logger.info(
      `[Recording Controller] Timeline segments: ${
        transcription.timeline?.length || 0
      }`
    );
    Logger.info(
      `[Recording Controller] Metadata: ${JSON.stringify(
        transcription.metadata
      )}`
    );

    // Broadcast raw audio to frontend
    const { default: frontendService } = await import(
      '../services/frontend-service.js'
    );

    frontendService.sendAudio(sessionId, {
      filename: path.basename(audioPath),
      path: `/recordings/${path.basename(audioPath)}`,
      text: transcribedText,
      timestamp: new Date().toISOString(),
    });

    return {
      text: transcribedText,
      deepgramResponse: deepgramFullResponse,
    };
  } catch (deepgramError) {
    Logger.error(
      `[Recording Controller] Error processing audio with Deepgram: ${deepgramError}`
    );

    const { default: frontendService } = await import(
      '../services/frontend-service.js'
    );

    frontendService.sendInstructions(sessionId, {
      action: 'error',
      target: 'Transcription Failed',
      metadata: { error: deepgramError.message },
    });

    if (audioPath && fs.existsSync(audioPath)) {
      frontendService.sendAudio(sessionId, {
        filename: path.basename(audioPath),
        path: `/recordings/${path.basename(audioPath)}`,
        text: 'Transcription failed',
        timestamp: new Date().toISOString(),
      });
    }

    return null;
  }
};

/**
 * Process recording
 */
export const processRecording = async (req, res) => {
  const {userId} = req.user;
  try {
    const events = req.body.events
      ? JSON.parse(req.body.events)
      : [];
    const metadata = req.body.metadata
      ? JSON.parse(req.body.metadata)
      : {};

    const videoPath = req.files?.video?.[0]?.path;
    let audioPath = req.files?.audio?.[0]?.path;

    const result = await recordingService.processRecording({
      userId,
      events,
      metadata,
      videoPath,
      audioPath,
    });

    const permanentAudioPath = result.audioPath;
    const permanentVideoPath = result.videoPath;
    const actualSessionId = result.sessionId;

    console.log('[Controller] video' + permanentVideoPath);

    // 1. Broadcast video immediately
    try {
      if (permanentVideoPath) {
        const { default: frontendService } = await import(
          '../services/frontend-service.js'
        );

        frontendService.sendVideo(actualSessionId, {
          filename: path.basename(permanentVideoPath),
          path: `/recordings/${path.basename(permanentVideoPath)}`,
          metadata,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (broadcastError) {
      Logger.error(
        `[Recording Controller] Error broadcasting video (continuing):`,
        broadcastError
      );
    }

    // 2. Transcribe audio
    const transcriptionResult = await transcribeAudio(
      permanentAudioPath,
      actualSessionId,
      metadata
    );

    // Store DOM events for fallback
    try {
      const { default: frontendService } = await import(
        '../services/frontend-service.js'
      );

      if (events && events.length > 0) {
        frontendService.storeDomEvents(actualSessionId, events);
        Logger.info(
          `[Recording Controller] Stored ${events.length} DOM events for fallback`
        );
      }
    } catch (storageError) {
      Logger.error(
        `[Recording Controller] Error storing DOM events:`,
        storageError
      );
    }

    // 3. Process with AI
    let pythonResponse = null;

    if (transcriptionResult?.text) {
      pythonResponse = await pythonController.processWithAI(
        transcriptionResult.text,
        events,
        metadata,
        transcriptionResult.deepgramResponse,
        actualSessionId,
        permanentAudioPath
      );

      if (!pythonResponse) {
        const { default: frontendService } = await import(
          '../services/frontend-service.js'
        );
        frontendService.sendDomEventsAsFallback(actualSessionId);
      }
    } else {
      const { default: frontendService } = await import(
        '../services/frontend-service.js'
      );
      frontendService.sendDomEventsAsFallback(actualSessionId);
    }

    if (transcriptionResult) {
      result.transcription = {
        text: transcriptionResult.text,
        sentToPython: pythonResponse !== null,
        pythonResponse,
        deepgramResponse: transcriptionResult.deepgramResponse,
      };
    }

    return res.status(200).json(result);
  } catch (err) {
    Logger.error('Process recording error:', err);
    res.status(500).json({
      error: 'Failed to process recording',
      message: err.message,
    });
  }
};

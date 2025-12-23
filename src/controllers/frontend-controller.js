import frontendService from '../services/frontend-service.js';
import { Logger } from '../config/index.js';

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Receive instructions from Python layer and forward to frontend
 */
export const sendInstructions = async (req, res) => {
  try {
    const { sessionId, instructions } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required',
      });
    }

    if (!instructions) {
      return res.status(400).json({
        success: false,
        error: 'Instructions are required',
      });
    }

    Logger.info(
      `[Frontend Controller] Received instructions for session: ${sessionId}`
    );
    Logger.debug(
      `[Frontend Controller] Instructions:`,
      instructions
    );

    const sent = frontendService.sendInstructions(
      sessionId,
      instructions
    );

    if (!sent) {
      return res.status(404).json({
        success: false,
        error: `No frontend client connected for session: ${sessionId}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Instructions sent to frontend',
      sessionId,
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error sending instructions:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to send instructions',
      message: err.message,
    });
  }
};

/**
 * Receive audio from Python layer and forward to frontend
 */
export const sendAudio = async (req, res) => {
  try {
    const { sessionId, text } = req.body;
    const audioFile = req.file;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required',
      });
    }

    if (!audioFile) {
      return res.status(400).json({
        success: false,
        error: 'Audio file is required',
      });
    }

    Logger.info(
      `[Frontend Controller] Received audio for session: ${sessionId}`
    );
    Logger.info(
      `[Frontend Controller] Audio file: ${audioFile.filename}`
    );
    Logger.info(`[Frontend Controller] Text: ${text}`);

    const audioData = {
      filename: audioFile.filename,
      path: `/uploads/${audioFile.filename}`,
      text: text || '',
      timestamp: new Date().toISOString(),
    };

    const sent = frontendService.sendAudio(
      sessionId,
      audioData
    );

    if (!sent) {
      return res.status(404).json({
        success: false,
        error: `No frontend client connected for session: ${sessionId}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Audio sent to frontend',
      sessionId,
      audioData,
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error sending audio:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to send audio',
      message: err.message,
    });
  }
};

/**
 * Receive screen recording video from Python layer and forward to frontend
 */
export const sendVideo = async (req, res) => {
  try {
    const { sessionId, metadata } = req.body;
    const videoFile = req.file;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required',
      });
    }

    if (!videoFile) {
      return res.status(400).json({
        success: false,
        error: 'Video file is required',
      });
    }

    Logger.info(
      `[Frontend Controller] Received screen recording for session: ${sessionId}`
    );
    Logger.info(
      `[Frontend Controller] Video file: ${videoFile.filename}`
    );
    Logger.info(`[Frontend Controller] Metadata: ${metadata}`);

    const videoData = {
      filename: videoFile.filename,
      path: `/recordings/${videoFile.filename}`,
      metadata: metadata ? JSON.parse(metadata) : {},
      timestamp: new Date().toISOString(),
    };

    const sent = frontendService.sendVideo(
      sessionId,
      videoData
    );

    if (!sent) {
      return res.status(404).json({
        success: false,
        error: `No frontend client connected for session: ${sessionId}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Screen recording sent to frontend',
      sessionId,
      videoData,
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error sending video:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to send video',
      message: err.message,
    });
  }
};

/**
 * Check if a session has an active frontend connection
 */
export const checkSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const isActive =
      frontendService.isSessionActive(sessionId);

    return res.status(200).json({
      success: true,
      sessionId,
      isActive,
      activeSessionCount:
        frontendService.getActiveSessionCount(),
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error checking session:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to check session',
      message: err.message,
    });
  }
};

/**
 * Send demo/test data to frontend
 */
export const sendDemoData = async (req, res) => {
  try {
    const TEST_SESSION = {
      sessionId: 'session_1765089986708_lyv7icnrb',
      videoFile:
        'recording_session_1765089986708_lyv7icnrb_video.webm',
      audioFile:
        'processed_audio_session_1765089986708_lyv7icnrb_1765090041930.webm',
      eventsFile:
        'recording_session_1765089986708_lyv7icnrb_1765090028574.json',
    };

    const VIDEO_PATH = path.join(
      __dirname,
      '../../src/recordings',
      TEST_SESSION.videoFile
    );
    const AUDIO_PATH = path.join(
      __dirname,
      '../../recordings',
      TEST_SESSION.audioFile
    );
    const EVENTS_PATH = path.join(
      __dirname,
      '../../src/recordings',
      TEST_SESSION.eventsFile
    );

    if (!fs.existsSync(VIDEO_PATH)) {
      return res.status(404).json({
        success: false,
        error: 'Video file not found',
        path: VIDEO_PATH,
      });
    }

    if (!fs.existsSync(AUDIO_PATH)) {
      return res.status(404).json({
        success: false,
        error: 'Audio file not found',
        path: AUDIO_PATH,
      });
    }

    if (!fs.existsSync(EVENTS_PATH)) {
      return res.status(404).json({
        success: false,
        error: 'Events file not found',
        path: EVENTS_PATH,
      });
    }

    const eventsData = JSON.parse(
      fs.readFileSync(EVENTS_PATH, 'utf8')
    );
    const events = eventsData.events || [];

    frontendService.sendVideo(TEST_SESSION.sessionId, {
      filename: TEST_SESSION.videoFile,
      path: `/recordings/${TEST_SESSION.videoFile}`,
      metadata: eventsData,
      timestamp: new Date().toISOString(),
    });

    frontendService.sendAudio(TEST_SESSION.sessionId, {
      filename: TEST_SESSION.audioFile,
      path: `/recordings/${TEST_SESSION.audioFile}`,
      text:
        'Hello, guys. This is Tushar, and this is my website on Vercel.',
      timestamp: new Date().toISOString(),
    });

    events.forEach((event) =>
      frontendService.sendInstructions(
        TEST_SESSION.sessionId,
        event
      )
    );

    return res.status(200).json({
      success: true,
      message: 'Demo data sent to frontend',
      sessionId: TEST_SESSION.sessionId,
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error sending demo data:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to send demo data',
      message: err.message,
    });
  }
};

/**
 * Store DOM events for a session
 */
export const storeDomEvents = async (req, res) => {
  try {
    const { sessionId, events } = req.body;

    if (!sessionId || !Array.isArray(events)) {
      return res.status(400).json({
        success: false,
        error: 'Session ID and events array are required',
      });
    }

    const stored =
      frontendService.storeDomEvents(sessionId, events);

    if (!stored) {
      return res.status(500).json({
        success: false,
        error: 'Failed to store DOM events',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'DOM events stored successfully',
      sessionId,
      eventsCount: events.length,
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error storing DOM events:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to store DOM events',
      message: err.message,
    });
  }
};

/**
 * Trigger fallback to send DOM events as instructions
 */
export const triggerFallback = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'Session ID is required',
      });
    }

    const sent =
      frontendService.sendDomEventsAsFallback(sessionId);

    if (!sent) {
      return res.status(404).json({
        success: false,
        error: `No DOM events available or Python instructions already received for session: ${sessionId}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'DOM events sent as fallback instructions',
      sessionId,
    });
  } catch (err) {
    Logger.error(
      '[Frontend Controller] Error triggering fallback:',
      err
    );
    return res.status(500).json({
      success: false,
      error: 'Failed to trigger fallback',
      message: err.message,
    });
  }
};

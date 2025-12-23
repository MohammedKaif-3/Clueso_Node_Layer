// Controller for Python AI processing
import PythonService from '../services/python-service.js';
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
 * Process text with AI (Python service)
 */
export const processWithAI = async (
  text,
  events = [],
  metadata = {},
  deepgramResponse = null,
  sessionId = null,
  audioPath = null
) => {
  try {
    if (!text || text.trim().length === 0) {
      Logger.warn(
        `[Python Controller] Text is empty, skipping AI processing`
      );
      return null;
    }

    Logger.info(`[Python Controller] Processing with AI:`);
    Logger.info(
      `[Python Controller] - Text: "${text.substring(0, 100)}${
        text.length > 100 ? '...' : ''
      }"`
    );
    Logger.info(
      `[Python Controller] - DOM Events: ${events.length}`
    );
    Logger.info(
      `[Python Controller] - Has Deepgram Response: ${!!deepgramResponse}`
    );
    Logger.info(
      `[Python Controller] - Audio Path: ${audioPath || 'none'}`
    );
    Logger.info(
      `[Python Controller] - Session ID: ${sessionId || 'none'}`
    );

    const pythonResponse =
      await PythonService.sendTextWithDomEvents(
        text,
        events,
        metadata,
        deepgramResponse
      );

    Logger.info(
      `[Python Controller] Successfully received response from Python layer`
    );
    Logger.info(
      `[Python Controller] Python response:`,
      JSON.stringify(pythonResponse)
    );

    if (sessionId) {
      const { default: frontendService } = await import(
        '../services/frontend-service.js'
      );

      if (
        pythonResponse &&
        pythonResponse.instructions &&
        Array.isArray(pythonResponse.instructions) &&
        pythonResponse.instructions.length > 0
      ) {
        Logger.info(
          `[Python Controller] Broadcasting ${pythonResponse.instructions.length} instructions to frontend`
        );

        pythonResponse.instructions.forEach(
          (instruction, index) => {
            frontendService.sendInstructions(
              sessionId,
              instruction,
              'python'
            );
            Logger.info(
              `[Python Controller] Sent instruction ${index + 1}/${pythonResponse.instructions.length}`
            );
          }
        );
      } else {
        Logger.info(
          `[Python Controller] No instructions from Python, using DOM events as fallback`
        );

        if (events && Array.isArray(events) && events.length > 0) {
          Logger.info(
            `[Python Controller] Broadcasting ${events.length} DOM events as instructions to frontend`
          );

          events.forEach((event, index) => {
            frontendService.sendInstructions(
              sessionId,
              event,
              'dom'
            );
            Logger.info(
              `[Python Controller] Sent DOM event ${index + 1}/${events.length} as instruction`
            );
          });
        } else {
          Logger.warn(
            `[Python Controller] No instructions from Python and no DOM events available`
          );
        }
      }

      if (pythonResponse?.processed_audio_filename) {
        const processedAudioPath = path.join(
          __dirname,
          '../../recordings',
          pythonResponse.processed_audio_filename
        );

        Logger.info(
          `[Python Controller] Checking for processed audio at: ${processedAudioPath}`
        );

        if (fs.existsSync(processedAudioPath)) {
          frontendService.sendAudio(sessionId, {
            filename: pythonResponse.processed_audio_filename,
            path: `/recordings/${pythonResponse.processed_audio_filename}`,
            text,
            timestamp: new Date().toISOString(),
          });
        } else if (audioPath && fs.existsSync(audioPath)) {
          frontendService.sendAudio(sessionId, {
            filename: path.basename(audioPath),
            path: `/recordings/${path.basename(audioPath)}`,
            text,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    return pythonResponse;
  } catch (pythonError) {
    Logger.error(
      `[Python Controller] Error processing with AI: ${pythonError}`
    );

    if (sessionId) {
      const { default: frontendService } = await import(
        '../services/frontend-service.js'
      );

      frontendService.sendInstructions(sessionId, {
        action: 'error',
        target: 'AI Processing Failed',
        metadata: {
          error:
            pythonError.message ||
            'Failed to connect to AI engine',
        },
      });
    }

    return null;
  }
};

/**
 * Process chat message with AI
 */
export const processChatMessage = async (req, res) => {
  try {
    const { text, sessionId, events = [] } = req.body;

    if (!text) {
      return res.status(400).json({
        error: 'Text is required',
      });
    }

    if (!sessionId) {
      return res.status(400).json({
        error: 'Session ID is required',
      });
    }

    Logger.info(
      `[Python Controller] Processing chat message for session: ${sessionId}`
    );

    const metadata = {
      sessionId,
      source: 'chat',
      timestamp: new Date().toISOString(),
      ...req.body.metadata,
    };

    const result = await processWithAI(
      text,
      events,
      metadata,
      null,
      sessionId,
      null
    );

    if (result) {
      return res.status(200).json({
        success: true,
        response: result,
      });
    }

    return res.status(500).json({
      success: false,
      error: 'AI processing failed',
    });
  } catch (err) {
    Logger.error(
      '[Python Controller] Chat message error:',
      err
    );
    return res.status(500).json({
      error: 'Failed to process chat message',
      message: err.message,
    });
  }
};

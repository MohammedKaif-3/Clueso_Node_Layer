import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';
import { Logger } from '../config/index.js';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PythonService {
  constructor() {
    this.pythonBaseUrl =
      process.env.PYTHON_LAYER_URL || 'http://localhost:8000';
    this.timeout = parseInt(
      process.env.PYTHON_SERVICE_TIMEOUT || '3000',
      10
    );
  }

  /**
   * Send text with DOM events to Python layer
   */
  async sendTextWithDomEvents(
    text,
    domEvents = [],
    metadata = {},
    deepgramResponse = null
  ) {
    try {
      const payload = {
        text: text,
        domEvents: domEvents,
        recordingsPath: path.resolve(
          __dirname,
          '../../recordings'
        ),
        deepgramResponse: deepgramResponse,
        metadata: {
          sessionId: metadata.sessionId,
          url: metadata.url,
          viewport: metadata.viewport,
          startTime: metadata.startTime,
          endTime: metadata.endTime,
          timestamp: new Date().toISOString(),
          ...metadata,
        },
      };

      Logger.info(
        `[Python Service] Sending text with ${domEvents.length} DOM events to Python layer`
      );

      Logger.debug(`[Python Service] Payload:`, {
        textLength: text.length,
        eventsCount: domEvents.length,
        sessionId: metadata.sessionId,
        hasDeepgramResponse: !!deepgramResponse,
        deepgramTimelineSegments:
          deepgramResponse?.timeline?.length || 0,
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        this.timeout
      );

      const response = await fetch(
        `${this.pythonBaseUrl}/audio-full-process`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        Logger.error(
          `[Python Service] Error response from Python layer: ${response.status} - ${errorText}`
        );
        throw new Error(
          `Python layer returned error: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();
      Logger.info(
        '[Python Service] Successfully received response from Python layer'
      );

      return result;
    } catch (error) {
      Logger.error(
        '[Python Service] Error sending data to Python layer:',
        error
      );

      if (
        error.name === 'AbortError' ||
        error.message.includes('timeout')
      ) {
        throw new Error(
          `Request to Python layer timed out after ${this.timeout}ms`
        );
      }

      if (
        error.code === 'ECONNREFUSED' ||
        error.code === 'ENOTFOUND'
      ) {
        throw new Error(
          `Cannot connect to Python layer at ${this.pythonBaseUrl}. Is the Python server running?`
        );
      }

      throw error;
    }
  }

  /**
   * Send raw text with DOM events
   */
  async sendRawTextWithDomEvents(data) {
    try {
      Logger.info(
        `[Python Service] Sending raw text with DOM events to Python layer`
      );

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        this.timeout
      );

      const response = await fetch(
        `${this.pythonBaseUrl}/api/process-raw`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        Logger.error(
          `[Python Service] Error response from Python layer: ${response.status} - ${errorText}`
        );
        throw new Error(
          `Python layer returned error: ${response.status} - ${errorText}`
        );
      }

      const result = await response.json();
      Logger.info(
        '[Python Service] Successfully received response from Python layer'
      );

      return result;
    } catch (error) {
      Logger.error(
        '[Python Service] Error sending raw data to Python layer:',
        error
      );

      if (
        error.name === 'AbortError' ||
        error.message.includes('timeout')
      ) {
        throw new Error(
          `Request to Python layer timed out after ${this.timeout}ms`
        );
      }

      if (
        error.code === 'ECONNREFUSED' ||
        error.code === 'ENOTFOUND'
      ) {
        throw new Error(
          `Cannot connect to Python layer at ${this.pythonBaseUrl}. Is the Python server running?`
        );
      }

      throw error;
    }
  }

  /**
   * Health check for Python layer
   */
  async healthCheck() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        5000
      );

      const response = await fetch(
        `${this.pythonBaseUrl}/health`,
        {
          method: 'GET',
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      Logger.warn(
        '[Python Service] Health check failed:',
        error.message
      );
      return false;
    }
  }
}

export default new PythonService();

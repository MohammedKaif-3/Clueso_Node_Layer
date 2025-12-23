import { Server } from 'socket.io';
import { Logger } from '../config/index.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FrontendService {
  constructor() {
    this.io = null;
    this.sessions = new Map(); // sessionId -> socket
    this.messageQueue = new Map(); // sessionId -> [messages]
    this.sessionDomEvents = new Map(); // sessionId -> DOM events array
    this.pythonInstructionsReceived = new Map(); // sessionId -> boolean
  }

  /**
   * Initialize Socket.IO server
   */
  initialize(httpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });

    this.io.on('connection', socket => {
      Logger.info(
        `[Frontend Service] Client connected: ${socket.id}`
      );

      socket.on('register', sessionId => {
        if (!sessionId) {
          Logger.warn(
            `[Frontend Service] Client ${socket.id} tried to register without sessionId`
          );
          socket.emit('error', {
            message: 'Session ID is required',
          });
          return;
        }

        if (this.sessions.has(sessionId)) {
          const existingSocket =
            this.sessions.get(sessionId);
          Logger.warn(
            `[Frontend Service] Session ${sessionId} already has a client, disconnecting old client`
          );
          existingSocket.disconnect();
        }

        this.sessions.set(sessionId, socket);
        socket.sessionId = sessionId;

        Logger.info(
          `[Frontend Service] Client ${socket.id} registered for session: ${sessionId}`
        );

        socket.emit('registered', {
          sessionId,
          message: 'Successfully registered',
        });

        this._flushQueue(sessionId, socket);

        const DEMO_SESSION_ID =
          'session_1765089986708_lyv7icnrb';
        if (sessionId === DEMO_SESSION_ID) {
          setTimeout(() => {
            this._sendDemoData(sessionId);
          }, 500);
        }
      });

      socket.on('disconnect', () => {
        if (socket.sessionId) {
          this.sessions.delete(socket.sessionId);
          Logger.info(
            `[Frontend Service] Client disconnected and removed from session: ${socket.sessionId}`
          );
        } else {
          Logger.info(
            `[Frontend Service] Unregistered client disconnected: ${socket.id}`
          );
        }
      });
    });

    Logger.info(
      '[Frontend Service] Socket.IO server initialized'
    );
  }

  sendInstructions(sessionId, instructions, source = 'python') {
    const socket = this.sessions.get(sessionId);

    if (!socket) {
      this._queueMessage(
        sessionId,
        'instructions',
        instructions
      );
      return true;
    }

    if (source === 'python') {
      this.pythonInstructionsReceived.set(sessionId, true);
    }

    socket.emit('instructions', instructions);
    return true;
  }

  sendAudio(sessionId, audioData) {
    const socket = this.sessions.get(sessionId);

    if (!socket) {
      this._queueMessage(sessionId, 'audio', audioData);
      return true;
    }

    socket.emit('audio', audioData);
    return true;
  }

  sendVideo(sessionId, videoData) {
    const socket = this.sessions.get(sessionId);

    if (!socket) {
      this._queueMessage(sessionId, 'video', videoData);
      return true;
    }

    socket.emit('video', videoData);
    return true;
  }

  _queueMessage(sessionId, type, data) {
    if (!this.messageQueue.has(sessionId)) {
      this.messageQueue.set(sessionId, []);
    }

    this.messageQueue
      .get(sessionId)
      .push({ type, data, timestamp: Date.now() });
  }

  _flushQueue(sessionId, socket) {
    if (!this.messageQueue.has(sessionId)) return;

    const queue = this.messageQueue.get(sessionId);
    queue.forEach(msg => {
      socket.emit(msg.type, msg.data);
    });

    this.messageQueue.delete(sessionId);
  }

  isSessionActive(sessionId) {
    return this.sessions.has(sessionId);
  }

  getActiveSessionCount() {
    return this.sessions.size;
  }

  disconnectSession(sessionId) {
    const socket = this.sessions.get(sessionId);
    if (!socket) return false;

    socket.disconnect();
    this.sessions.delete(sessionId);
    this.sessionDomEvents.delete(sessionId);
    this.pythonInstructionsReceived.delete(sessionId);
    return true;
  }

  storeDomEvents(sessionId, events) {
    if (!Array.isArray(events)) return false;
    this.sessionDomEvents.set(sessionId, events);
    return true;
  }

  getDomEvents(sessionId) {
    return this.sessionDomEvents.get(sessionId) || null;
  }

  hasPythonInstructions(sessionId) {
    return this.pythonInstructionsReceived.get(sessionId) || false;
  }

  sendDomEventsAsFallback(sessionId) {
    const domEvents = this.getDomEvents(sessionId);
    if (!domEvents || this.hasPythonInstructions(sessionId))
      return false;

    domEvents.forEach(event => {
      this.sendInstructions(sessionId, event, 'dom');
    });

    return true;
  }

  _sendDemoData(sessionId) {
    try {
      const TEST_SESSION = {
        sessionId:
          'session_1765089986708_lyv7icnrb',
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

      if (
        !fs.existsSync(VIDEO_PATH) ||
        !fs.existsSync(AUDIO_PATH) ||
        !fs.existsSync(EVENTS_PATH)
      ) {
        return;
      }

      const eventsData = JSON.parse(
        fs.readFileSync(EVENTS_PATH, 'utf8')
      );

      this.sendVideo(sessionId, {
        filename: TEST_SESSION.videoFile,
        path: `/recordings/${TEST_SESSION.videoFile}`,
        metadata: eventsData,
        timestamp: new Date().toISOString(),
      });

      this.sendAudio(sessionId, {
        filename: TEST_SESSION.audioFile,
        path: `/recordings/${TEST_SESSION.audioFile}`,
        text:
          'Hello, guys. This is Tushar, and this is my website on Vercel.',
        timestamp: new Date().toISOString(),
      });

      eventsData.events.forEach(event =>
        this.sendInstructions(sessionId, event)
      );
    } catch (err) {
      Logger.error(
        '[Frontend Service] Error auto-sending demo data:',
        err
      );
    }
  }
}

export default new FrontendService();

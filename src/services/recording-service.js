// recording-service.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Logger } from '../config/index.js';
import Recording from '../models/recordingModel.js';

/* =====================
   __dirname fix for ESM
===================== */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '..', 'uploads');
const recordingsDir = path.join(__dirname, '..', 'recordings');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
if (!fs.existsSync(recordingsDir)) {
  fs.mkdirSync(recordingsDir, { recursive: true });
}

// Per-session file streams
const activeStreams = new Map();
// sessionId -> {
//   videoFile, audioFile,
//   videoFilePath, audioFilePath,
//   videoBytesWritten, audioBytesWritten,
//   videoChunks, audioChunks
// }

const getOrCreateStream = (sessionId, type) => {
  if (!activeStreams.has(sessionId)) {
    activeStreams.set(sessionId, {
      videoFile: null,
      audioFile: null,
      videoFilePath: null,
      audioFilePath: null,
      videoBytesWritten: 0,
      audioBytesWritten: 0,
      videoChunks: [],
      audioChunks: [],
    });
  }

  const session = activeStreams.get(sessionId);

  if (type === 'video' && !session.videoFile) {
    const filename = `video_${sessionId}.webm`;
    session.videoFilePath = path.join(uploadDir, filename);
    session.videoFile = fs.createWriteStream(session.videoFilePath);
    Logger.info(
      `[SERVICE] Created video stream for session: ${sessionId}`
    );
  }

  if (type === 'audio' && !session.audioFile) {
    const filename = `audio_${sessionId}.webm`;
    session.audioFilePath = path.join(uploadDir, filename);
    session.audioFile = fs.createWriteStream(session.audioFilePath);
    Logger.info(
      `[SERVICE] Created audio stream for session: ${sessionId}`
    );
  }

  return session;
};

export const saveChunk = async ({
  sessionId,
  type,
  chunk,
  sequence,
  requestId,
}) => {
  return new Promise((resolve, reject) => {
    try {
      if (!sessionId) {
        return reject(new Error('sessionId is required'));
      }

      const session = getOrCreateStream(sessionId, type);
      const stream =
        type === 'video'
          ? session.videoFile
          : session.audioFile;

      if (!stream) {
        return reject(
          new Error(`Failed to create ${type} stream`)
        );
      }

      Logger.info(
        `[SERVICE] Saving ${type} chunk for session ${sessionId}`
      );
      Logger.info(
        `[SERVICE] Sequence: ${sequence}, Size: ${chunk.length} bytes`
      );

      const chunks =
        type === 'video'
          ? session.videoChunks
          : session.audioChunks;

      chunks.push({
        sequence,
        size: chunk.length,
        timestamp: Date.now(),
      });

      stream.write(chunk, err => {
        if (err) {
          Logger.error(
            `[SERVICE] Error writing ${type} chunk:`,
            err
          );
          return reject(err);
        }

        if (type === 'video') {
          session.videoBytesWritten += chunk.length;
          Logger.info(
            `[SERVICE] Video bytes written: ${session.videoBytesWritten}`
          );
        } else {
          session.audioBytesWritten += chunk.length;
          Logger.info(
            `[SERVICE] Audio bytes written: ${session.audioBytesWritten}`
          );
        }

        resolve();
      });
    } catch (err) {
      Logger.error('[SERVICE] Error in saveChunk:', err);
      reject(err);
    }
  });
};

const finalizeStream = (sessionId, type) => {
  return new Promise(resolve => {
    if (!activeStreams.has(sessionId)) {
      return resolve(null);
    }

    const session = activeStreams.get(sessionId);

    if (type === 'video' && session.videoFile) {
      Logger.info(
        `[SERVICE] Finalizing video for session ${sessionId}`
      );

      session.videoFile.end(() => {
        const p = session.videoFilePath;
        Logger.info(`[SERVICE] Video stream closed: ${p}`);
        resolve(p);
      });
    } else if (type === 'audio' && session.audioFile) {
      Logger.info(
        `[SERVICE] Finalizing audio for session ${sessionId}`
      );

      session.audioFile.end(() => {
        const p = session.audioFilePath;
        Logger.info(`[SERVICE] Audio stream closed: ${p}`);
        resolve(p);
      });
    } else {
      resolve(null);
    }
  });
};


export const processRecording = async ({
  userId,            // ✅ NEW
  events,
  metadata,
  videoPath,
  audioPath,
}) => {
  try {
    let sessionId = metadata.sessionId;

    Logger.info(
      `[SERVICE] Processing recording for session: ${sessionId}`
    );

    if (
      !activeStreams.has(sessionId) &&
      activeStreams.size > 0
    ) {
      const activeSessions = Array.from(activeStreams.keys());
      const fallbackSession =
        activeSessions[activeSessions.length - 1];

      Logger.warn(
        `[SERVICE] SessionId mismatch! Requested: ${sessionId}, Using fallback: ${fallbackSession}`
      );

      sessionId = fallbackSession;
    }

    const finalAudioPath =
      audioPath || (await finalizeStream(sessionId, 'audio'));
    const finalVideoPath =
      videoPath || (await finalizeStream(sessionId, 'video'));

    if (activeStreams.has(sessionId)) {
      activeStreams.delete(sessionId);
    }

    let permanentVideoPath = null;
    let permanentAudioPath = null;

    if (finalVideoPath && fs.existsSync(finalVideoPath)) {
      permanentVideoPath = path.join(
        recordingsDir,
        `recording_${sessionId}_video.webm`
      );
      fs.copyFileSync(finalVideoPath, permanentVideoPath);
      fs.unlinkSync(finalVideoPath);
    }

    if (finalAudioPath && fs.existsSync(finalAudioPath)) {
      permanentAudioPath = path.join(
        recordingsDir,
        `recording_${sessionId}_audio.webm`
      );
      fs.copyFileSync(finalAudioPath, permanentAudioPath);
      fs.unlinkSync(finalAudioPath);
    }

    /* ===============================
       ✅ SAVE TO MONGODB (NEW)
    =============================== */
    const videoFilename = permanentVideoPath
      ? path.basename(permanentVideoPath)
      : null;

    const audioFilename = permanentAudioPath
      ? path.basename(permanentAudioPath)
      : null;

    const dbRecording = await Recording.create({
      userId,
      sessionId: metadata.sessionId,
      startTime: metadata.startTime,
      endTime: metadata.endTime,
      url: metadata.url,
      viewport: metadata.viewport,
      events,
      processedAt: new Date(),
      media: {
        videoUrl: videoFilename
          ? `/recordings/${videoFilename}`
          : null,
        audioUrl: audioFilename
          ? `/recordings/${audioFilename}`
          : null,
      },
      status: videoFilename ? 'processed' : 'partial',
    });


    /* ===============================
       (OPTIONAL) KEEP JSON FILE
    =============================== */
    const recordingData = {
      sessionId: metadata.sessionId,
      startTime: metadata.startTime,
      endTime: metadata.endTime,
      url: metadata.url,
      viewport: metadata.viewport,
      events,
      videoPath: permanentVideoPath,
      audioPath: permanentAudioPath,
      processedAt: new Date().toISOString(),
    };

    const filename = `recording_${metadata.sessionId}_${Date.now()}.json`;
    const filePath = path.join(recordingsDir, filename);

    fs.writeFileSync(
      filePath,
      JSON.stringify(recordingData, null, 2),
      'utf8'
    );

    Logger.info(`[SERVICE] Recording saved: ${filename}`);
    Logger.info(`[SERVICE] Recording saved to DB: ${dbRecording._id}`);

    return {
      success: true,
      sessionId: metadata.sessionId,
      recordingId: dbRecording._id,   // ✅ return DB id
      eventsProcessed: events.length,
      message: 'Recording saved successfully',
      audioPath: permanentAudioPath,
      videoPath: permanentVideoPath,
    };
  } catch (err) {
    Logger.error('[SERVICE] Error processing recording:', err);
    throw err;
  }
};


import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import { Logger } from '../config/index.js';
import deepgramService from '../services/deepgram-service.js';
import { translateText } from '../services/google-translate-service.js';

export const dubVideo = async (req, res) => {
  let audioPath;

  try {
    /* ===============================
       0️⃣ Validate input
    =============================== */
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Video file is required',
      });
    }

    const { targetLang } = req.body;
    const videoPath = req.file.path;

    if (!targetLang) {
      return res.status(400).json({
        success: false,
        message: 'targetLang is required',
      });
    }

    /* ===============================
       1️⃣ Extract audio from video
    =============================== */
    audioPath = path.join(
      path.dirname(videoPath),
      `${path.parse(videoPath).name}.wav`
    );

    await new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .noVideo()
        .audioCodec('pcm_s16le')
        .on('end', resolve)
        .on('error', reject)
        .save(audioPath);
    });

    /* ===============================
       2️⃣ Transcribe with Deepgram
    =============================== */
    const transcriptResult =
      await deepgramService.transcribeFile(audioPath);

    const transcriptText = transcriptResult.text;

    /* ===============================
       3️⃣ Translate transcript
    =============================== */
    const translatedText = await translateText(
      transcriptText,
      targetLang
    );

    Logger.info('[Node]: Audio transcript done')

    const ttsRes = await fetch(
      'http://localhost:8000/tts',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: translatedText }),
      }
    );

    const ttsData = await ttsRes.json();


    Logger.info('[NODE]: Audio Dubbing Successfull')
    return res.json({
      success: true,
      transcript: transcriptText,
      translatedText,
      dubbedAudioUrl: ttsData.audioUrl,
      note:
        'Audio dubbing (TTS + remux) intentionally left as future enhancement',
    });

  } catch (err) {
    console.error('Dub video error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to dub video',
    });
  } finally {
    /* ===============================
       🧹 Cleanup temp files
    =============================== */
    if (audioPath && fs.existsSync(audioPath)) {
      fs.unlinkSync(audioPath);
    }

    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  }
};

import userModel from "../models/userModel.js";
import Recording from '../models/recordingModel.js';
import fs from 'fs';
import { Logger } from '../config/index.js';


export const getUserData = async (req, res) => {
  try {

    const { userId } = req.user;
    const user = await userModel.findById(userId);

    if (!user) {
      return res.json({
        status: false,
        message: "Account not found"
      })
    }

    return res.json({
      success: true,
      userData: {
        name: user.name,
        email: user.email,
        photo: user.photo,
        isAccountVerified: user.isAccountVerified
      }
    })

  } catch (err) {
    return res.json({
      success: false,
      message: err.message
    })
  }
}

/* =========================
   CREATE RECORDING
========================= */
export const createRecording = async (req, res) => {
  try {
    const {userId} = req.user;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const {
      sessionId,
      startTime,
      endTime,
      url,
      viewport,
      events,
      videoPath,
      audioPath,
      processedAt,
    } = req.body;

    if (!sessionId || !startTime || !endTime || !url) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }

    // prevent duplicate session save
    const exists = await Recording.findOne({ sessionId, user: userId });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'Recording already exists',
      });
    }

    const recording = await Recording.create({
      user: userId,
      sessionId,
      startTime,
      endTime,
      url,
      viewport,
      events,
      processedAt,
      media: {
        videoUrl: videoPath,
        audioUrl: audioPath,
      },
      status: 'processed',
    });

    Logger.info('[NODE Data Controller]: Recording saved')

    return res.status(201).json({
      success: true,
      message: 'Recording saved successfully',
      recordingId: recording._id,
    });

  } catch (error) {
    console.error('Create recording error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to save recording',
    });
  }
};

/* =========================
   GET RECORDINGS
========================= */
export const getRecordings = async (req, res) => {
  try {
    const {userId} = req.user;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const recordings = await Recording.find({ userId })
      .sort({ createdAt: -1 });

    Logger.info('[NODE Data Controller]: Fetched Recordings')

    return res.status(200).json({
      success: true,
      recordings,
    });

  } catch (error) {
    console.error('Get recordings error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch recordings',
    });
  }
};


export const getRecordingBySessionId = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId } = req.user;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required',
      });
    }

    const recording = await Recording.findOne({
      sessionId,
      userId, // 🔐 ensure ownership
    });

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found',
      });
    }

     Logger.info(`[NODE Data Controller]: Fetched Recording with sessionId: ${sessionId}`)

    return res.status(200).json({
      success: true,
      recording,
    });
  } catch (error) {
    console.error('Get recording by sessionId error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch recording',
    });
  }
};


export const deleteRecording = async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const recording = await Recording.findById(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found',
      });
    }

    // 🔒 Ownership check
    if (recording.userId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    // 🧹 Optional: delete files
    if (recording.media?.videoUrl) {
      const videoPath = `.${recording.media.videoUrl}`;
      if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
    }

    if (recording.media?.audioUrl) {
      const audioPath = `.${recording.media.audioUrl}`;
      if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
    }

    await recording.deleteOne();

    Logger.info(`[NODE Data Controller]: Recording deleted with Id: ${id}`)

    return res.json({
      success: true,
      message: 'Recording deleted successfully',
    });
  } catch (err) {
    console.error('Delete recording error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to delete recording',
    });
  }
};


export const addFeedback = async (req, res) => {
  const { recordingId } = req.params;
  const { text, timestamp } = req.body;
  const { userId } = req.user;

  const recording = await Recording.findOne({
    _id: recordingId,
    userId,
  });

  if (!recording) {
    return res.status(404).json({ success: false });
  }

  const feedback = {
    text,
    timestamp,
    author: { id: userId },
  };

  recording.feedback.push(feedback);
  await recording.save();

  Logger.info(`[NODE Data Controller]: Recording Feedback saved with recording Id: ${recordingId}`)

  res.json({
    success: true,
    feedback: recording.feedback.at(-1),
  });
};


export const getFeedbacks = async (req, res) => {
  try {
    const { recordingId } = req.params;

    const recording = await Recording.findById(recordingId)
      .select('feedback');

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found',
      });
    }

    Logger.info(`[NODE Data Controller]: Fetched Feedbacks of recordingId: ${recordingId}`)
    return res.status(200).json({
      success: true,
      feedbacks: recording.feedback,
    });
  } catch (err) {
    console.error('Get feedbacks error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedbacks',
    });
  }
};

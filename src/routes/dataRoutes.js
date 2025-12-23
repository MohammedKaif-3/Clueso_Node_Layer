import express from 'express';
import userAuth from '../middlewares/userAuth.js';
import { getUserData, createRecording, getRecordings, deleteRecording, addFeedback, getFeedbacks, getRecordingBySessionId  } from '../controllers/dataControllers.js';

const dataRouter = express.Router();

dataRouter.get('/user', userAuth, getUserData);
dataRouter.get('/get', userAuth, getRecordings);
dataRouter.post('/add', userAuth, createRecording);
dataRouter.delete('/recordings/:id', userAuth, deleteRecording);
dataRouter.get(
  '/recordings/session/:sessionId',
  userAuth,
  getRecordingBySessionId
);
dataRouter.post(
  '/recordings/add-feedback/:recordingId',
  userAuth,
  addFeedback
);
dataRouter.get(
  '/recordings/:recordingId/feedback',
  userAuth,
  getFeedbacks
);

// Add other data storing/fetching routes

export default dataRouter;
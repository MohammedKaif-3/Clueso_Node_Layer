// Routes for Python AI processing
import express from 'express';
import * as pythonController from '../../controllers/python-controller.js';

const router = express.Router();

/**
 * POST /api/python/process
 * Process text with AI
 */
router.post(
  '/process',
  pythonController.processWithAI
);

/**
 * POST /api/python/chat
 * Process chat message with AI
 */
router.post(
  '/chat',
  pythonController.processChatMessage
);

export default router;

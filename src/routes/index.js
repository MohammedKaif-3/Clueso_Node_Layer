import express from 'express';
import v1Routes from './v1/index.js';

const router = express.Router();

router.use('/v1', v1Routes);
// Note: recording routes are registered directly in index.js
// before global body parsers to prevent binary data corruption

export default router;

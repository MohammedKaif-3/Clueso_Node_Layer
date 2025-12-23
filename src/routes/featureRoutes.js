import express from  'express';
import multer from 'multer';
import { dubVideo } from '../controllers/featureControllers.js';

const featureRouter = express.Router();

const upload = multer({ dest: 'uploads/' });

featureRouter.post(
  '/dub-video',
  upload.single('video'),
  dubVideo
);

export default featureRouter;
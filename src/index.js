import express from 'express';
import http from 'http';
import cors from 'cors';

import { ServerConfig, Logger } from './config/index.js';
import apiRoutes from './routes/index.js';
import connectDB from './config/mongodb.js';
// import { connectSQL } from './models/index.js';
import cookieParser from 'cookie-parser';
import recordingRoutes from './routes/v1/recording-routes.js';
import pythonRoutes from './routes/v1/python-routes.js';
import { FrontendService } from './services/index.js';
import authRouter from './routes/authRoutes.js';
import dataRouter from './routes/dataRoutes.js';
import passport from 'passport';
import './config/passport.js'; 
import path from 'path';
import featureRouter from './routes/featureRoutes.js';

const app = express();
const httpServer = http.createServer(app);

// Initialize Socket.IO for frontend communication
FrontendService.initialize(httpServer);

// Enable CORS
const allowedOrigins = ['http://localhost:3000']
app.use(cors({credentials: true, origin: allowedOrigins}));
app.use(cookieParser());

app.use(passport.initialize());

// Serve static files
app.use('/uploads', express.static('uploads'));
app.use('/recordings', express.static('recordings'));
app.use('/recordings', express.static('src/recordings'));

connectDB();
// connectSQL();

// IMPORTANT: Recording routes MUST come BEFORE body parsers
app.use('/api/recording', recordingRoutes);

app.use(
  '/recordings',
  express.static(path.join(process.cwd(), 'src/recordings'))
);

// Python AI processing routes
app.use('/api/python', pythonRoutes);

// Body parsers (after binary routes)
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.status(200).send('OK');
});

// Auth routes
app.use('/api', authRouter);

// Data routes
app.use('/api', dataRouter)

// Features routes
app.use('/api', featureRouter)

// Other API routes
app.use('/api', apiRoutes);

httpServer.listen(ServerConfig.PORT, () => {
  console.log(
    `Successfully started server on PORT ${ServerConfig.PORT}`
  );
  Logger.info('Server started');
  Logger.info(
    'Socket.IO server ready for frontend connections'
  );
});

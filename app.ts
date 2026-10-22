
import express from 'express';
import authRoutes from './routes/authRoutes.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import requestLogger from './middleware/requestLogger.js';
import groupRoutes from './routes/groupRoutes.js';
import './models/associations.js';
import friendRoutes from './routes/friendRoutes.js';

const app = express();

app.use(requestLogger);

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    message: 'Splitify API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/auth', authRoutes);

app.use('/groups', groupRoutes);

app.use('/friends', friendRoutes);

app.use(errorMiddleware);

export default app;

import express from 'express';
import cors from 'cors';
import {config} from './config/config.js';

import errorMiddleware from './middleware/errorMiddleware.js';
import requestLogger from './middleware/requestLogger.js';

import helmet from 'helmet';

import route from './routes/index.js';

const app = express();

app.use(cors({
  origin: config.frontendUrl,
}));
app.use(helmet());

app.use(requestLogger);

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    message: 'Splitify API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/', route);

app.use(errorMiddleware);

export default app;

import express from 'express';
import cors from 'cors';
import {config} from './config/config.js';

import authRoutes from './routes/authRoutes.js';
import errorMiddleware from './middleware/errorMiddleware.js';
import requestLogger from './middleware/requestLogger.js';
import groupRoutes from './routes/groupRoutes.js';
import './models/associations.js';
import friendRoutes from './routes/friendRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import settlementRoutes from './routes/settlementRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import balancesRoutes from './routes/balancesRoutes.js';
import dashboardRoute from './routes/dashboardRoute.js';
import helmet from 'helmet';
import notificationsRoute from './routes/notificationsRoutes.js';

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

app.use('/auth', authRoutes);

app.use('/groups', groupRoutes);

app.use('/friends', friendRoutes);

app.use('/expenses', expenseRoutes);

app.use('/settlements', settlementRoutes);

app.use('/activities', activityRoutes);

app.use('/balances', balancesRoutes);

app.use('/dashboard', dashboardRoute);

app.use('/notifications', notificationsRoute);

app.use(errorMiddleware);

export default app;

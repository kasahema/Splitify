import {Router} from 'express';


import authRoutes from './authRoutes.js';

import expenseRoutes from './expenseRoutes.js';
import settlementRoutes from './settlementRoutes.js';
import activityRoutes from './activityRoutes.js';
import balancesRoutes from './balancesRoutes.js';
import dashboardRoute from './dashboardRoute.js';
import groupRoutes from './groupRoutes.js';
import friendRoutes from './friendRoutes.js';
import notificationsRoute from './notificationsRoutes.js';

const route = Router();

route.use('/auth', authRoutes);

route.use('/groups', groupRoutes);

route.use('/friends', friendRoutes);

route.use('/expenses', expenseRoutes);

route.use('/settlements', settlementRoutes);

route.use('/activities', activityRoutes);

route.use('/balances', balancesRoutes);

route.use('/dashboard', dashboardRoute);

route.use('/notifications', notificationsRoute);

export default route;

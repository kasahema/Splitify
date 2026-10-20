
import app from './app.js';
import {config} from './config/config.js';
import sequelize from './connection/database.js';
import logger from './utils/logger.js';

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();

    logger.info('Database connected successfully');

    app.listen(config.port, () => {
      logger.info('Splitify server started', {
        port: config.port,
        environment: config.nodeEnv,
      });
    });
  } catch (error) {
    logger.error('Failed to start Splitify server', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
  }
};

startServer();

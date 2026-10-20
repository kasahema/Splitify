
import app from './app.js';
import {config} from './config/config.js';
import sequelize from './connection/database.js';

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();

    console.log('Database connected successfully');

    app.listen(config.port, () => {
      console.log(
          `Splitify API running on port ${config.port}`,
      );
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

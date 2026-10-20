const {config} = require('./config.ts');

const databaseConfig = {
  username: config.database.user,
  password: config.database.password,
  database: config.database.name,
  host: config.database.host,
  port: config.database.port,
  dialect: 'postgres',
};

module.exports = {
  development: databaseConfig,
};

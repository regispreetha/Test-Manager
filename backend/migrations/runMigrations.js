require('dotenv').config();
const { initializeDatabase } = require('../config/database');
const logger = require('../utils/logger');

const migrations = [
  require('./001_initial_schema')
];

const runMigrations = async () => {
  try {
    console.log('Starting database migrations...');

    await initializeDatabase();
    console.log('Database connection established');

    for (let i = 0; i < migrations.length; i++) {
      console.log(`Running migration ${i + 1}/${migrations.length}...`);
      await migrations[i].up();
    }

    console.log('✅ All migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    logger.error('Migration error:', error);
    process.exit(1);
  }
};

runMigrations();

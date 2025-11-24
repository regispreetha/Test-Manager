const sqlite3 = require('sqlite3').verbose();
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs').promises;
const logger = require('../utils/logger');

let db = null;

const initializeDatabase = async () => {
  const dbType = process.env.DB_TYPE || 'sqlite';

  if (dbType === 'sqlite') {
    return initializeSQLite();
  } else if (dbType === 'postgres') {
    return initializePostgreSQL();
  } else {
    throw new Error('Invalid DB_TYPE specified');
  }
};

const initializeSQLite = async () => {
  const dbPath = process.env.DB_PATH || './database/testmanager.db';
  const dbDir = path.dirname(dbPath);

  // Create database directory if it doesn't exist
  try {
    await fs.mkdir(dbDir, { recursive: true });
  } catch (error) {
    logger.error('Error creating database directory:', error);
  }

  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        logger.error('Error opening SQLite database:', err);
        reject(err);
      } else {
        logger.info('SQLite database connected successfully');
        // Enable foreign keys
        db.run('PRAGMA foreign_keys = ON', (err) => {
          if (err) {
            logger.error('Error enabling foreign keys:', err);
            reject(err);
          } else {
            resolve(db);
          }
        });
      }
    });
  });
};

const initializePostgreSQL = async () => {
  db = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'testmanager',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
  });

  try {
    const client = await db.connect();
    logger.info('PostgreSQL database connected successfully');
    client.release();
    return db;
  } catch (error) {
    logger.error('Error connecting to PostgreSQL:', error);
    throw error;
  }
};

const getDb = () => {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
};

const query = (sql, params = []) => {
  const dbType = process.env.DB_TYPE || 'sqlite';

  return new Promise((resolve, reject) => {
    if (dbType === 'sqlite') {
      db.all(sql, params, (err, rows) => {
        if (err) {
          logger.error('SQLite query error:', { sql, error: err.message });
          reject(err);
        } else {
          resolve(rows);
        }
      });
    } else {
      db.query(sql, params)
        .then(result => resolve(result.rows))
        .catch(err => {
          logger.error('PostgreSQL query error:', { sql, error: err.message });
          reject(err);
        });
    }
  });
};

const run = (sql, params = []) => {
  const dbType = process.env.DB_TYPE || 'sqlite';

  return new Promise((resolve, reject) => {
    if (dbType === 'sqlite') {
      db.run(sql, params, function(err) {
        if (err) {
          logger.error('SQLite run error:', { sql, error: err.message });
          reject(err);
        } else {
          resolve({ lastID: this.lastID, changes: this.changes });
        }
      });
    } else {
      db.query(sql, params)
        .then(result => resolve({
          lastID: result.rows[0]?.id,
          changes: result.rowCount
        }))
        .catch(err => {
          logger.error('PostgreSQL run error:', { sql, error: err.message });
          reject(err);
        });
    }
  });
};

const get = (sql, params = []) => {
  const dbType = process.env.DB_TYPE || 'sqlite';

  return new Promise((resolve, reject) => {
    if (dbType === 'sqlite') {
      db.get(sql, params, (err, row) => {
        if (err) {
          logger.error('SQLite get error:', { sql, error: err.message });
          reject(err);
        } else {
          resolve(row);
        }
      });
    } else {
      db.query(sql, params)
        .then(result => resolve(result.rows[0]))
        .catch(err => {
          logger.error('PostgreSQL get error:', { sql, error: err.message });
          reject(err);
        });
    }
  });
};

module.exports = {
  initializeDatabase,
  getDb,
  query,
  run,
  get
};

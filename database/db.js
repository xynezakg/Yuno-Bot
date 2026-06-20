const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('\n⚠️ [WARNING] DATABASE_URL is not set in your .env file. Yuno Bot requires a PostgreSQL database connection string to function correctly.\n');
}

const pool = connectionString ? new Pool({
  connectionString: connectionString,
  ssl: { rejectUnauthorized: false }
}) : null;

// Helper for running queries
const db = {
  query: (text, params) => {
    if (!pool) {
      return Promise.reject(new Error('Database connection is not initialized. Please set DATABASE_URL in your .env file.'));
    }
    return pool.query(text, params);
  },
  pool
};

// Initialize schema if pool is available
if (pool) {
  db.query(`
      CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY, 
          discord_id TEXT UNIQUE, 
          username TEXT
      );
      CREATE TABLE IF NOT EXISTS tasks (
          id SERIAL PRIMARY KEY, 
          title TEXT, 
          assigned_to TEXT, 
          created_by TEXT, 
          status TEXT DEFAULT 'Pending', 
          deadline TEXT, 
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS deadlines (
          id SERIAL PRIMARY KEY, 
          title TEXT, 
          description TEXT, 
          due_date TEXT
      );
      CREATE TABLE IF NOT EXISTS meetings (
          id SERIAL PRIMARY KEY, 
          date TEXT, 
          time TEXT, 
          agenda TEXT, 
          organizer TEXT
      );
      CREATE TABLE IF NOT EXISTS notes (
          id SERIAL PRIMARY KEY, 
          meeting_id INTEGER REFERENCES meetings(id) ON DELETE CASCADE, 
          author TEXT, 
          content TEXT, 
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
  `).then(() => {
      console.log('Database tables verified/created successfully.');
  }).catch(err => {
      console.error('Failed to initialize database tables:', err);
  });
}

module.exports = db;
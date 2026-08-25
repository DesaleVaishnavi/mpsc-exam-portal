const mysql = require('mysql2/promise');

let db = null;
let connectionAttempts = 0;
const MAX_RETRIES = 5;

const initDB = async () => {
  try {
    connectionAttempts++;
    console.log(`📡 Attempting database connection (attempt ${connectionAttempts})...`);

    db = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'mpsc_exam_system',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Test the connection
    await db.query('SELECT 1');

    console.log('✅ MySQL database connected successfully');
    console.log(`   Host: ${process.env.DB_HOST || 'localhost'}`);
    console.log(`   Database: ${process.env.DB_NAME || 'mpsc_exam_system'}`);

    // Handle connection errors after initial connection
    db.on('error', (err) => {
      console.error('Database connection error:', err);
      if (err.code === 'PROTOCOL_CONNECTION_LOST') {
        console.log('🔄 Reconnecting to database...');
        initDB();
      } else {
        throw err;
      }
    });

  } catch (error) {
    console.error('❌ Database connection failed:', error.message);

    if (error.code === 'ECONNREFUSED') {
      console.error('\n📌 Possible solutions:');
      console.error('   1. Make sure MySQL/MariaDB is running');
      console.error('   2. Start XAMPP/WAMP and enable MySQL');
      console.error('   3. Check if MySQL service is running in Windows Services');
      console.error(`   4. Verify connection settings in .env file\n`);
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('\n📌 Access denied:');
      console.error('   1. Check DB_USER and DB_PASSWORD in .env file');
      console.error('   2. Make sure the user has access to the database\n');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error('\n📌 Database does not exist:');
      console.error('   1. Create the database: CREATE DATABASE mpsc_exam_system;');
      console.error('   2. Run the schema: mysql -u root -p < database/schema.sql\n');
    }

    // Retry connection after delay
    if (connectionAttempts < MAX_RETRIES) {
      const delay = connectionAttempts * 3000; // 3s, 6s, 9s, etc.
      console.log(`⏳ Retrying in ${delay / 1000} seconds...\n`);
      setTimeout(initDB, delay);
    } else {
      console.error('💀 Max connection attempts reached. Please fix the database issue and restart the server.');
    }
  }
};

// Initialize connection
initDB();

// Export a function that returns the connection
const getDB = () => {
  if (!db) {
    console.warn('⚠️ Database not connected yet. Queries may fail.');
  }
  return db;
};

module.exports = { db: getDB, initDB };
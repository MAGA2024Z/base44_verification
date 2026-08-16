const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

// Create database connection
const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'verification.db');
const db = new sqlite3.Database(dbPath);

// Create verification records table if it doesn't exist
function initializeDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS verification_records (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        base44_record_id TEXT NOT NULL,
        vin TEXT NOT NULL,
        driver_name TEXT,
        driver_license TEXT,
        driver_state TEXT,
        insurance_policy TEXT,
        insurance_provider TEXT,
        overall_status TEXT CHECK (overall_status IN ('pending', 'verified', 'failed', 'partial')),
        verification_details TEXT,
        verified_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    db.run(`CREATE INDEX IF NOT EXISTS idx_verification_vin ON verification_records(vin);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_verification_base44_id ON verification_records(base44_record_id);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_verification_overall_status ON verification_records(overall_status);`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_verification_created_at ON verification_records(created_at);`);
    
    console.log('Database tables initialized successfully');
  });
}

// Create a verification record
function createVerificationRecord(data) {
  return new Promise((resolve, reject) => {
    db.run(`
      INSERT INTO verification_records (
        base44_record_id, vin, driver_name, driver_license, driver_state,
        insurance_policy, insurance_provider, overall_status,
        verification_details, verified_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      );
    `, [
      data.base44RecordId,
      data.vin,
      data.driverName,
      data.driverLicense,
      data.driverState,
      data.insurancePolicy,
      data.insuranceProvider,
      data.overallStatus,
      JSON.stringify(data.verificationDetails || {}),
      data.verifiedAt || new Date().toISOString()
    ], function(err) {
      if (err) {
        reject(err);
      } else {
        db.get(`SELECT * FROM verification_records WHERE id = ?`, [this.lastID], (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row);
          }
        });
      }
    });
  });
}

// Get verification records with filtering and pagination
function getVerificationRecords(options = {}) {
  return new Promise((resolve, reject) => {
    const { limit = 50, offset = 0, filters = {} } = options;
    
    let query = 'SELECT * FROM verification_records WHERE 1=1';
    const params = [];
    
    if (filters.overall_status) {
      query += ' AND overall_status = ?';
      params.push(filters.overall_status);
    }
    
    if (filters.vin) {
      query += ' AND vin = ?';
      params.push(filters.vin);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      
      let countQuery = 'SELECT COUNT(*) FROM verification_records WHERE 1=1';
      const countParams = [];
      
      if (filters.overall_status) {
        countQuery += ' AND overall_status = ?';
        countParams.push(filters.overall_status);
      }
      
      if (filters.vin) {
        countQuery += ' AND vin = ?';
        countParams.push(filters.vin);
      }
      
      db.get(countQuery, countParams, (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        
        const total = result['COUNT(*)'];
        resolve({
          records: rows,
          total
        });
      });
    });
  });
}

// Get a verification record by ID
function getVerificationRecordById(id) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM verification_records WHERE id = ?', [id], (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row || null);
      }
    });
  });
}

// Get verification summary for dashboard
function getVerificationSummary() {
  return new Promise((resolve, reject) => {
    db.all(`
      SELECT 
        overall_status,
        COUNT(*) as count
      FROM verification_records 
      GROUP BY overall_status
    `, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      
      const summary = {};
      rows.forEach(row => {
        summary[row.overall_status] = row.count;
      });
      
      ['pending', 'verified', 'failed', 'partial'].forEach(status => {
        if (!(status in summary)) {
          summary[status] = 0;
        }
      });
      
      resolve(summary);
    });
  });
}

// Get verification trends over time
function getVerificationTrends(days = 30) {
  return new Promise((resolve, reject) => {
    db.all(`
      SELECT 
        DATE(created_at) as date,
        overall_status,
        COUNT(*) as count
      FROM verification_records 
      WHERE created_at >= DATE('now', '-${days} days')
      GROUP BY DATE(created_at), overall_status
      ORDER BY date ASC, overall_status
    `, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      
      const trends = {};
      rows.forEach(row => {
        const dateString = row.date;
        if (!trends[dateString]) {
          trends[dateString] = {
            pending: 0,
            verified: 0,
            failed: 0,
            partial: 0
          };
        }
        trends[dateString][row.overall_status] = row.count;
      });
      
      resolve(trends);
    });
  });
}

// Initialize database on module load
initializeDatabase();

module.exports = {
  createVerificationRecord,
  getVerificationRecords,
  getVerificationRecordById,
  getVerificationSummary,
  getVerificationTrends
};

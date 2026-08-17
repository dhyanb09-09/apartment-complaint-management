const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '/')));

// Initialize SQLite Database
const db = new sqlite3.Database('./complaints.db', (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite database successfully.');
  }
});

// Create Complaints Table
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      residentName TEXT NOT NULL,
      roomNumber TEXT NOT NULL,
      contactInfo TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT DEFAULT 'Medium',
      status TEXT DEFAULT 'Pending',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

// Helper for input validation
function validateComplaintInput(body) {
  const { residentName, roomNumber, contactInfo, category, description } = body;
  if (!residentName || !roomNumber || !contactInfo || !category || !description) {
    return 'Resident Name, Room/Flat Number, Contact, Category, and Description are required.';
  }
  return null;
}

// API Routes

// 1. Create a Complaint
app.post('/api/complaints', (req, res) => {
  const validationError = validateComplaintInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const { residentName, roomNumber, contactInfo, category, description, priority } = req.body;
  const sql = `
    INSERT INTO complaints (residentName, roomNumber, contactInfo, category, description, priority, status)
    VALUES (?, ?, ?, ?, ?, ?, 'Pending')
  `;
  const params = [residentName, roomNumber, contactInfo, category, description, priority || 'Medium'];

  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ error: 'Database error while saving complaint: ' + err.message });
    }
    db.get(`SELECT * FROM complaints WHERE id = ?`, [this.lastID], (err, row) => {
      res.status(201).json({ message: 'Complaint submitted successfully!', complaint: row });
    });
  });
});

// 2. Retrieve All Complaints (With Search & Filter)
app.get('/api/complaints', (req, res) => {
  const { category, status, search } = req.query;
  let sql = `SELECT * FROM complaints WHERE 1=1`;
  const params = [];

  if (category) {
    sql += ` AND category = ?`;
    params.push(category);
  }
  if (status) {
    sql += ` AND status = ?`;
    params.push(status);
  }
  if (search) {
    sql += ` AND (residentName LIKE ? OR roomNumber LIKE ? OR description LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  sql += ` ORDER BY id DESC`;

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows || []);
  });
});

// 3. Retrieve Single Complaint
app.get('/api/complaints/:id', (req, res) => {
  const sql = `SELECT * FROM complaints WHERE id = ?`;
  db.get(sql, [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Complaint not found.' });
    res.json(row);
  });
});

// 4. Update Complaint Information
app.put('/api/complaints/:id', (req, res) => {
  const validationError = validateComplaintInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const { residentName, roomNumber, contactInfo, category, description, priority } = req.body;
  const sql = `
    UPDATE complaints
    SET residentName = ?, roomNumber = ?, contactInfo = ?, category = ?, description = ?, priority = ?
    WHERE id = ?
  `;
  const params = [residentName, roomNumber, contactInfo, category, description, priority, req.params.id];

  db.run(sql, params, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Complaint not found.' });
    res.json({ message: 'Complaint updated successfully.' });
  });
});

// 5. Update Status
app.patch('/api/complaints/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['Pending', 'In Progress', 'Resolved', 'Cancelled'];

  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value provided.' });
  }

  const sql = `UPDATE complaints SET status = ? WHERE id = ?`;
  db.run(sql, [status, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Complaint not found.' });
    res.json({ message: `Status updated to ${status}.` });
  });
});

// 6. Delete Complaint
app.delete('/api/complaints/:id', (req, res) => {
  const sql = `DELETE FROM complaints WHERE id = ?`;
  db.run(sql, [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Complaint not found.' });
    res.json({ message: 'Complaint deleted successfully.' });
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
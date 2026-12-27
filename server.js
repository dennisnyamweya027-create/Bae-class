const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Stores confirmed classes in memory (newest first)
let confirmedClasses = [];

// Admin endpoint: post a confirmed class
app.post('/api/confirm-class', (req, res) => {
  const { unitCode, venue, time, lecturer } = req.body;

  if (!unitCode || !venue || !time) {
    return res.status(400).json({ error: 'Unit code, venue, and time are required.' });
  }

  const newClass = {
    id: Date.now(),
    unitCode: unitCode.trim().toUpperCase(),
    venue: venue.trim(),
    time: time.trim(),
    lecturer: lecturer ? lecturer.trim() : '',
    postedAt: new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })
  };

  confirmedClasses.unshift(newClass);
  res.json({ success: true, data: newClass });
});

// Admin endpoint: delete a class (e.g., if cancelled or finished)
app.delete('/api/classes/:id', (req, res) => {
  const id = Number(req.params.id);
  confirmedClasses = confirmedClasses.filter(c => c.id !== id);
  res.json({ success: true });
});

// Student endpoint: lightweight JSON list
app.get('/api/classes', (req, res) => {
  res.json(confirmedClasses);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Admin Portal:   http://localhost:${PORT}/`);
  console.log(`Student Portal: http://localhost:${PORT}/students.html`);
});
// server.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin123'; // change via env if you want

// ensure uploads directory
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, path.basename(file.originalname))
});
const upload = multer({ storage });

// Serve static public folder
app.use(express.static(path.join(__dirname, 'public')));

// Helper: admin auth middleware
function adminAuth(req, res, next) {
  // Accept header 'x-admin-token' OR query param 'token' (for convenience)
  const token = (req.get('x-admin-token') || req.query.token || '').trim();
  if (!token || token !== ADMIN_TOKEN) {
    return res.status(401).json({ success: false, message: 'Unauthorized: admin token required' });
  }
  next();
}

// GET /files => list files (public)
app.get('/files', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ success: false, message: 'Unable to list files' });
    const visible = files.filter(f => !f.startsWith('.'));
    res.json(visible);
  });
});

// GET /download/:filename => download file (public)
app.get('/download/:filename', (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.access(filePath, fs.constants.R_OK, (err) => {
    if (err) return res.status(404).send('File not found');
    res.download(filePath, filename);
  });
});

// POST /upload => upload file (admin-only)
app.post('/upload', adminAuth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  res.json({ success: true, filename: req.file.filename });
});

// DELETE /delete/:filename => delete file (admin-only)
app.delete('/delete/:filename', adminAuth, (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.unlink(filePath, (err) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ success: false, message: 'File not found' });
      return res.status(500).json({ success: false, message: 'Unable to delete file' });
    }
    res.json({ success: true, filename });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log(`Admin token (env ADMIN_TOKEN) = ${ADMIN_TOKEN}`);
});

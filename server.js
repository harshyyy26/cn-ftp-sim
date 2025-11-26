// server.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR);
}

// Multer storage (preserve original name)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    // keep original filename - but sanitize
    cb(null, path.basename(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'public')));

// POST /upload -> upload file (STOR)
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  res.json({ success: true, filename: req.file.filename });
});

// GET /files -> list files (LIST)
app.get('/files', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ success: false, message: 'Unable to list files' });
    // filter hidden files
    const visible = files.filter(f => !f.startsWith('.'));
    res.json(visible);
  });
});

// GET /download/:filename -> download file (RETR)
app.get('/download/:filename', (req, res) => {
  const filename = path.basename(req.params.filename); // basic sanitization
  const filePath = path.join(UPLOAD_DIR, filename);
  fs.access(filePath, fs.constants.R_OK, (err) => {
    if (err) return res.status(404).send('File not found');
    res.download(filePath, filename);
  });
});

// DELETE /delete/:filename -> delete file (DELE)
app.delete('/delete/:filename', (req, res) => {
  const filename = path.basename(req.params.filename); // basic sanitization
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
});

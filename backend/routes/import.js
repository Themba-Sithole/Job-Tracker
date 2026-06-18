const express = require('express');
const multer = require('multer');
const Job = require('../models/Job');
const auth = require('../middleware/auth');
const gemini = require('../services/gemini');
const groq = require('../services/groq');
const { scrapeUrl } = require('../services/scraper');

const router = express.Router();
router.use(auth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

const toJobFields = (extracted) => ({
  company: extracted.company || 'Unknown',
  role: extracted.role || 'Unknown Role',
  location: extracted.location || '',
  salary: extracted.salary || '',
  description: extracted.description || '',
  techStack: extracted.techStack || '',
  deadline: extracted.deadline || undefined,
  status: 'saved',
});

router.post('/screenshot', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Image file is required' });
    const base64 = req.file.buffer.toString('base64');
    const extracted = await gemini.extractJobFromImage(base64, req.file.mimetype);
    res.json({ extracted: toJobFields(extracted) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/url', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });
    const scraped = await scrapeUrl(url);
    const text = `Title: ${scraped.title}\nDescription: ${scraped.metaDesc}\n\n${scraped.bodyText}`;
    const extracted = await groq.extractJobFromText(text);
    res.json({ extracted: toJobFields(extracted) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/save', async (req, res) => {
  try {
    const data = { ...req.body, userId: req.user._id };
    if (data.deadline) data.deadline = data.deadline ? new Date(data.deadline) : undefined;
    const job = await Job.create(data);
    res.status(201).json({ job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

const express = require('express');
const Job = require('../models/Job');
const auth = require('../middleware/auth');
const groq = require('../services/groq');

const router = express.Router();
router.use(auth);

router.post('/cover-letter', async (req, res) => {
  try {
    const { jobTitle, description } = req.body;
    if (!jobTitle) return res.status(400).json({ error: 'Job title is required' });
    const text = await groq.generateCoverLetter(jobTitle, description || '', req.user.profile);
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/interview-questions', async (req, res) => {
  try {
    const { role, company } = req.body;
    if (!role) return res.status(400).json({ error: 'Role is required' });
    const text = await groq.generateInterviewQuestions(role, company);
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/salary-estimate', async (req, res) => {
  try {
    const { role, location } = req.body;
    if (!role) return res.status(400).json({ error: 'Role is required' });
    const text = await groq.estimateSalary(role, location || 'USA');
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/cv-generate', async (req, res) => {
  try {
    const { jobId, template, summaryOverride } = req.body;
    const job = await Job.findOne({ _id: jobId, userId: req.user._id });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    const text = await groq.generateCV(template || 'classic', job, req.user.profile, summaryOverride);
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

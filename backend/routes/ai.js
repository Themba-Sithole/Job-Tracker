const express = require('express');
const Job = require('../models/Job');
const auth = require('../middleware/auth');
const groq = require('../services/groq');

const router = express.Router();
router.use(auth);

const saveToJob = async (userId, jobId, fields) => {
  if (!jobId) return null;
  return Job.findOneAndUpdate(
    { _id: jobId, userId },
    fields,
    { new: true }
  );
};

router.post('/cover-letter', async (req, res) => {
  try {
    const { jobId, jobTitle, description } = req.body;
    const title = jobTitle || '';
    if (!title) return res.status(400).json({ error: 'Job title is required' });

    let job = null;
    if (jobId) {
      job = await Job.findOne({ _id: jobId, userId: req.user._id });
      if (!job) return res.status(404).json({ error: 'Job not found' });
    }

    const desc = description || job?.description || '';
    const text = await groq.generateCoverLetter(
      job ? `${job.role} at ${job.company}` : title,
      desc,
      req.user.profile
    );

    if (job) {
      job = await saveToJob(req.user._id, jobId, { coverLetter: text });
    }

    res.json({ text, job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/interview-questions', async (req, res) => {
  try {
    const { jobId, role, company } = req.body;
    let job = null;
    if (jobId) job = await Job.findOne({ _id: jobId, userId: req.user._id });

    const jobRole = role || job?.role;
    const jobCompany = company || job?.company;
    if (!jobRole) return res.status(400).json({ error: 'Role is required' });

    const text = await groq.generateInterviewQuestions(jobRole, jobCompany);

    if (job) {
      const notes = job.notes
        ? `${job.notes}\n\n--- Interview prep ---\n${text}`
        : `--- Interview prep ---\n${text}`;
      job = await saveToJob(req.user._id, jobId, { notes });
    }

    res.json({ text, job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/salary-estimate', async (req, res) => {
  try {
    const { jobId, role, location } = req.body;
    let job = null;
    if (jobId) job = await Job.findOne({ _id: jobId, userId: req.user._id });

    const jobRole = role || job?.role;
    const jobLoc = location || job?.location || 'USA';
    if (!jobRole) return res.status(400).json({ error: 'Role is required' });

    const text = await groq.estimateSalary(jobRole, jobLoc);
    res.json({ text, job });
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
    const updated = await saveToJob(req.user._id, jobId, {
      generatedCv: text,
      cvVersion: `${template || 'classic'}_${new Date().toISOString().slice(0, 10)}`,
    });

    res.json({ text, job: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

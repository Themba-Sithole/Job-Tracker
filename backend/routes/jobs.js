const express = require('express');
const Job = require('../models/Job');
const Contact = require('../models/Contact');
const Reminder = require('../models/Reminder');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const parseDate = (val) => (val ? new Date(val) : undefined);

router.get('/stats', async (req, res) => {
  try {
    const jobs = await Job.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    const counts = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
    jobs.forEach((j) => { counts[j.status] = (counts[j.status] || 0) + 1; });

    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const thisWeek = jobs.filter((j) => j.appliedAt >= weekAgo && j.status !== 'saved').length;

    const appliedOrMore = jobs.filter((j) => j.status !== 'saved');
    const interviews = jobs.filter((j) => ['interview', 'offer'].includes(j.status)).length;
    const responseRate = appliedOrMore.length
      ? Math.round((interviews / appliedOrMore.length) * 100)
      : 0;

    const salaries = jobs
      .map((j) => j.salary)
      .filter(Boolean)
      .map((s) => {
        const nums = s.match(/\d+/g);
        if (!nums?.length) return null;
        return nums.map(Number).reduce((a, b) => a + b, 0) / nums.length;
      })
      .filter(Boolean);
    const avgSalary = salaries.length
      ? `$${Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length / 1000)}k`
      : '—';

    const weekly = [];
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now - (i + 1) * 7 * 24 * 60 * 60 * 1000);
      const end = new Date(now - i * 7 * 24 * 60 * 60 * 1000);
      const count = jobs.filter((j) => j.appliedAt >= start && j.appliedAt < end).length;
      weekly.push({ week: `W${6 - i}`, count });
    }

    res.json({
      counts,
      totalApplied: counts.applied + counts.interview + counts.offer + counts.rejected,
      thisWeek,
      responseRate,
      avgSalary,
      weekly,
      recent: jobs.slice(0, 8),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const jobs = await Job.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const data = { ...req.body, userId: req.user._id };
    if (data.deadline) data.deadline = parseDate(data.deadline);
    if (data.interviewDate) data.interviewDate = parseDate(data.interviewDate);
    const job = await Job.create(data);
    res.status(201).json({ job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/sync', async (req, res) => {
  try {
    const { createContact, createReminders } = req.body;
    const job = await Job.findOne({ _id: req.params.id, userId: req.user._id });
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const created = { contact: null, reminders: [] };

    if (createContact && job.recruiterName) {
      const exists = await Contact.findOne({
        userId: req.user._id,
        jobId: job._id,
        email: job.recruiterEmail || undefined,
        name: job.recruiterName,
      });
      if (!exists) {
        created.contact = await Contact.create({
          userId: req.user._id,
          jobId: job._id,
          name: job.recruiterName,
          role: 'Recruiter',
          company: job.company,
          email: job.recruiterEmail || '',
        });
      } else {
        created.contact = exists;
      }
    }

    if (createReminders) {
      if (job.interviewDate) {
        const title = `${job.role} — Interview`;
        const exists = await Reminder.findOne({ userId: req.user._id, jobId: job._id, type: 'interview' });
        if (!exists) {
          created.reminders.push(await Reminder.create({
            userId: req.user._id,
            jobId: job._id,
            title,
            company: job.company,
            type: 'interview',
            date: job.interviewDate,
          }));
        }
      }
      if (job.deadline) {
        const exists = await Reminder.findOne({ userId: req.user._id, jobId: job._id, type: 'deadline' });
        if (!exists) {
          created.reminders.push(await Reminder.create({
            userId: req.user._id,
            jobId: job._id,
            title: `${job.role} — Application deadline`,
            company: job.company,
            type: 'deadline',
            date: job.deadline,
          }));
        }
      }
    }

    res.json({ job, ...created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const data = { ...req.body };
    delete data.userId;
    if (data.deadline) data.deadline = parseDate(data.deadline);
    if (data.interviewDate) data.interviewDate = parseDate(data.interviewDate);

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      data,
      { new: true, runValidators: true }
    );
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

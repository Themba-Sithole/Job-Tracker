const mongoose = require('mongoose');

const STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'];

const jobSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  location: { type: String, default: '' },
  salary: { type: String, default: '' },
  status: { type: String, enum: STATUSES, default: 'applied' },
  description: { type: String, default: '' },
  techStack: { type: String, default: '' },
  deadline: { type: Date },
  interviewDate: { type: Date },
  recruiterName: { type: String, default: '' },
  recruiterEmail: { type: String, default: '' },
  cvVersion: { type: String, default: '' },
  coverLetter: { type: String, default: '' },
  generatedCv: { type: String, default: '' },
  sourceUrl: { type: String, default: '' },
  notes: { type: String, default: '' },
  appliedAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);
module.exports.STATUSES = STATUSES;

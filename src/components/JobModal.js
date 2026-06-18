import { useState } from 'react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { useJobs } from '../context/JobsContext';

const STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'];

const emptyJob = {
  company: '',
  role: '',
  salary: '',
  status: 'applied',
  location: '',
  deadline: '',
  interviewDate: '',
  recruiterName: '',
  recruiterEmail: '',
  cvVersion: '',
  notes: '',
  description: '',
  techStack: '',
};

const toInputDate = (val) => {
  if (!val) return '';
  try { return format(new Date(val), 'yyyy-MM-dd'); } catch { return ''; }
};

export default function JobModal({ job, onClose, onSaved }) {
  const { saveJob, syncWorkflow } = useJobs();
  const [form, setForm] = useState(job ? {
    ...job,
    deadline: toInputDate(job.deadline),
    interviewDate: toInputDate(job.interviewDate),
  } : emptyJob);
  const [saving, setSaving] = useState(false);
  const [syncAfterSave, setSyncAfterSave] = useState(true);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company || !form.role) {
      toast.error('Company and role are required');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form };
      delete payload._id;
      delete payload.userId;
      delete payload.createdAt;
      delete payload.updatedAt;
      delete payload.__v;
      delete payload.coverLetter;
      delete payload.generatedCv;

      const saved = await saveJob(payload, job?._id);
      if (syncAfterSave) {
        await syncWorkflow(saved._id, {
          createContact: !!saved.recruiterName,
          createReminders: !!(saved.interviewDate || saved.deadline),
        });
      }
      toast.success(job?._id ? 'Job updated & synced' : 'Job added & synced');
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save job');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{job ? 'Edit job' : 'Add new job'}</span>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row form-row-2">
            <div className="form-group">
              <label>Company</label>
              <input value={form.company} onChange={(e) => set('company', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Role</label>
              <input value={form.role} onChange={(e) => set('role', e.target.value)} required />
            </div>
          </div>
          <div className="form-row form-row-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label>Location</label>
              <input value={form.location} onChange={(e) => set('location', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Salary range</label>
              <input value={form.salary} onChange={(e) => set('salary', e.target.value)} />
            </div>
          </div>
          <div className="form-row form-row-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => set('status', e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Tech stack</label>
              <input value={form.techStack} onChange={(e) => set('techStack', e.target.value)} />
            </div>
          </div>
          <div className="form-row form-row-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label>Interview date</label>
              <input type="date" value={form.interviewDate} onChange={(e) => set('interviewDate', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Deadline</label>
              <input type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} />
            </div>
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label>Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="form-row form-row-2">
            <div className="form-group">
              <label>Recruiter name</label>
              <input value={form.recruiterName} onChange={(e) => set('recruiterName', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Recruiter email</label>
              <input type="email" value={form.recruiterEmail} onChange={(e) => set('recruiterEmail', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea rows={3} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginTop: 8, cursor: 'pointer' }}>
            <input type="checkbox" checked={syncAfterSave} onChange={(e) => setSyncAfterSave(e.target.checked)} />
            Auto-sync contacts & reminders from this job
          </label>
          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

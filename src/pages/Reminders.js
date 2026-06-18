import { useEffect, useState } from 'react';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useJobs } from '../context/JobsContext';
import JobPicker from '../components/JobPicker';
import './Reminders.css';

const empty = { title: '', company: '', type: 'interview', date: '', notes: '', jobId: '' };

const daysLabel = (date) => {
  const d = differenceInDays(new Date(date), new Date());
  if (d < 0) return { text: 'Past', cls: 'days-warn' };
  if (d === 0) return { text: 'Today', cls: 'days-urgent' };
  if (d === 1) return { text: 'Tomorrow', cls: 'days-urgent' };
  if (d <= 5) return { text: `${d} days`, cls: 'days-warn' };
  return { text: `${d} days`, cls: 'days-ok' };
};

const toInputDate = (val) => {
  if (!val) return '';
  try { return format(new Date(val), 'yyyy-MM-dd'); } catch { return ''; }
};

export default function Reminders() {
  const { activeJob, activeJobId, selectJob, syncWorkflow } = useJobs();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty);

  const load = () => {
    api.get('/reminders')
      .then((res) => setReminders(res.data.reminders))
      .catch(() => toast.error('Failed to load reminders'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const prefillFromJob = () => {
    if (!activeJob) {
      toast.error('Select a job first');
      return;
    }
    setShowForm(true);
    const date = activeJob.interviewDate || activeJob.deadline;
    setForm({
      title: activeJob.interviewDate ? `${activeJob.role} — Interview` : `${activeJob.role} — Deadline`,
      company: activeJob.company,
      type: activeJob.interviewDate ? 'interview' : 'deadline',
      date: toInputDate(date),
      notes: '',
      jobId: activeJobId,
    });
  };

  const syncFromJob = async () => {
    if (!activeJobId) {
      toast.error('Select a job first');
      return;
    }
    try {
      const res = await syncWorkflow(activeJobId, { createReminders: true });
      if (res.reminders?.length) {
        setReminders((prev) => [...prev, ...res.reminders].sort((a, b) => new Date(a.date) - new Date(b.date)));
        toast.success('Reminders synced from job dates');
      } else {
        toast('No new dates to sync — add interview/deadline on the job', { icon: 'ℹ️' });
      }
      load();
    } catch {
      toast.error('Sync failed');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.date) return;
    const payload = { ...form };
    if (!payload.jobId) delete payload.jobId;
    try {
      const res = await api.post('/reminders', payload);
      setReminders((prev) => [...prev, res.data.reminder].sort((a, b) => new Date(a.date) - new Date(b.date)));
      toast.success('Reminder added');
      setShowForm(false);
      setForm(empty);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this reminder?')) return;
    try {
      await api.delete(`/reminders/${id}`);
      setReminders((prev) => prev.filter((r) => r._id !== id));
      toast.success('Reminder deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) return <div className="page-subtitle">Loading reminders...</div>;

  const filtered = activeJobId
    ? reminders.filter((r) => !r.jobId || r.jobId === activeJobId)
    : reminders;

  return (
    <div>
      <div className="reminders-header">
        <div>
          <h1 className="page-title">Reminders</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>Auto-synced from job interview dates and deadlines</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn-ghost" onClick={syncFromJob} disabled={!activeJobId}>
            Sync from job
          </button>
          <button type="button" className="btn-ghost" onClick={prefillFromJob} disabled={!activeJob}>
            + From active job
          </button>
          <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>+ Add reminder</button>
        </div>
      </div>

      <JobPicker label="Filter by job (optional)" onChange={selectJob} allowEmpty />

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <form onSubmit={handleSubmit}>
            <div className="form-row form-row-2">
              <div className="form-group">
                <label>Title</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Company</label>
                <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </div>
            </div>
            <div className="form-row form-row-2" style={{ marginTop: 12 }}>
              <div className="form-group">
                <label>Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="interview">Interview</option>
                  <option value="deadline">Application deadline</option>
                  <option value="follow-up">Follow-up</option>
                </select>
              </div>
              <div className="form-group">
                <label>Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </div>
            </div>
            <div className="modal-footer" style={{ border: 'none', paddingTop: 12 }}>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No reminders yet</h3>
          <p>Save a job with dates or click &quot;Sync from job&quot;</p>
        </div>
      ) : (
        <div className="reminder-list">
          {filtered.map((r) => {
            const dl = daysLabel(r.date);
            const urgent = dl.cls === 'days-urgent';
            return (
              <div key={r._id} className={`reminder-row ${urgent ? 'urgent' : dl.cls === 'days-ok' ? 'ok' : ''}`}>
                <div className="reminder-date">{format(new Date(r.date), 'MMM d')}</div>
                <div className="reminder-info">
                  <div className="reminder-company">{r.company ? `${r.company} — ` : ''}{r.title}</div>
                  <div className="reminder-type">{r.type}</div>
                </div>
                <span className={`days-badge ${dl.cls}`}>{dl.text}</span>
                <button type="button" className="btn-ghost" style={{ padding: '4px 8px' }} onClick={() => handleDelete(r._id)}>×</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

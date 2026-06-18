import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useJobs } from '../context/JobsContext';
import './ImportJob.css';

const FIELDS = ['company', 'role', 'location', 'salary', 'deadline', 'techStack'];

export default function ImportJob() {
  const navigate = useNavigate();
  const { saveJob, selectJob, syncWorkflow } = useJobs();
  const fileRef = useRef();
  const [extracted, setExtracted] = useState(null);
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [savedJobId, setSavedJobId] = useState(null);

  useEffect(() => {
    if (extracted) setSavedJobId(null);
  }, [extracted]);

  const handleFile = async (file) => {
    if (!file?.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await api.post('/import/screenshot', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setExtracted(res.data.extracted);
      toast.success('Job details extracted — review and save');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Screenshot extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleUrl = async () => {
    if (!url.trim()) return;
    setLoading(true);
    try {
      const res = await api.post('/import/url', { url: url.trim() });
      setExtracted({ ...res.data.extracted, sourceUrl: url.trim() });
      toast.success('Job details extracted — review and save');
    } catch (err) {
      toast.error(err.response?.data?.error || 'URL extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const saveAndContinue = async (nextPath) => {
    if (!extracted) return;
    setLoading(true);
    try {
      const job = await saveJob({ ...extracted, status: 'applied' });
      setSavedJobId(job._id);
      selectJob(job);
      await syncWorkflow(job._id, { createContact: !!job.recruiterName, createReminders: true });
      toast.success('Job saved — synced across all tabs');
      if (nextPath) navigate(nextPath);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Import Job</h1>
      <p className="page-subtitle">Import once — AI, CV, contacts, and reminders pick it up automatically</p>

      <div className="import-wrap">
        <div
          className={`upload-zone ${dragOver ? 'dragover' : ''}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
        >
          <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleFile(e.target.files[0])} />
          <div className="upload-icon">📷</div>
          <p style={{ fontWeight: 500, marginBottom: 4 }}>{loading ? 'Processing...' : 'Upload a screenshot'}</p>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Gemini Vision extracts job details automatically</p>
        </div>

        <div className="url-row">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste a job listing URL (LinkedIn, Indeed, etc.)"
            onKeyDown={(e) => e.key === 'Enter' && handleUrl()}
          />
          <button type="button" className="btn-primary" onClick={handleUrl} disabled={loading || !url.trim()}>
            Extract
          </button>
        </div>

        {extracted && (
          <div className="extract-result">
            <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 10 }}>
              {savedJobId ? '✓ Saved to board' : 'Review extracted details'}
            </p>
            {FIELDS.map((key) => (
              <div key={key} className="extract-field">
                <span className="extract-key">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                <input
                  className="extract-edit"
                  value={extracted[key] || ''}
                  onChange={(e) => setExtracted({ ...extracted, [key]: e.target.value })}
                />
              </div>
            ))}
            {extracted.description !== undefined && (
              <div className="form-group" style={{ marginTop: 10 }}>
                <label>Description</label>
                <textarea
                  rows={3}
                  value={extracted.description || ''}
                  onChange={(e) => setExtracted({ ...extracted, description: e.target.value })}
                />
              </div>
            )}
            <div className="import-actions">
              <button type="button" className="btn-primary" onClick={() => saveAndContinue('/board')} disabled={loading}>
                Save to board
              </button>
              <button type="button" className="btn-ghost" onClick={() => saveAndContinue('/ai')} disabled={loading}>
                Save & generate cover letter
              </button>
              <button type="button" className="btn-ghost" onClick={() => saveAndContinue('/cv')} disabled={loading}>
                Save & build CV
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

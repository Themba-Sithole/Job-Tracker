import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './ImportJob.css';

const FIELDS = ['company', 'role', 'location', 'salary', 'deadline', 'techStack'];

export default function ImportJob() {
  const navigate = useNavigate();
  const fileRef = useRef();
  const [extracted, setExtracted] = useState(null);
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);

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
      toast.success('Job details extracted');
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
      setExtracted(res.data.extracted);
      toast.success('Job details extracted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'URL extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const saveToBoard = async () => {
    if (!extracted) return;
    setLoading(true);
    try {
      await api.post('/import/save', { ...extracted, status: 'applied' });
      toast.success('Job saved to your board!');
      navigate('/board');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Import Job</h1>
      <p className="page-subtitle">Upload a screenshot, paste a URL, or enter details manually</p>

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
            <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 10 }}>Extracted job details</p>
            {FIELDS.map((key) => (
              <div key={key} className="extract-field">
                <span className="extract-key">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                <span className="extract-val">{extracted[key] || '—'}</span>
              </div>
            ))}
            {extracted.description && (
              <div className="extract-field">
                <span className="extract-key">Description</span>
                <span className="extract-val" style={{ fontSize: 11 }}>{extracted.description.slice(0, 120)}...</span>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button type="button" className="btn-primary" onClick={saveToBoard} disabled={loading}>
                Save to board
              </button>
              <button type="button" className="btn-ghost" onClick={() => navigate('/ai')}>
                Generate cover letter
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

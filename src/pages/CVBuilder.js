import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './CVBuilder.css';

const TEMPLATES = [
  { id: 'classic', name: 'Classic', desc: 'Clean, ATS-friendly', icon: '📄' },
  { id: 'modern', name: 'Modern', desc: 'Two-column layout', icon: '📐' },
  { id: 'creative', name: 'Creative', desc: 'Bold & visual', icon: '🎨' },
];

export default function CVBuilder() {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('');
  const [template, setTemplate] = useState('classic');
  const [summary, setSummary] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/jobs').then((res) => {
      setJobs(res.data.jobs);
      if (res.data.jobs.length) setJobId(res.data.jobs[0]._id);
    });
  }, []);

  const generate = async () => {
    if (!jobId) {
      toast.error('Add a job first to tailor your CV');
      return;
    }
    setLoading(true);
    setOutput('Generating tailored CV...');
    try {
      const res = await api.post('/ai/cv-generate', { jobId, template, summaryOverride: summary });
      setOutput(res.data.text);
    } catch (err) {
      toast.error(err.response?.data?.error || 'CV generation failed');
      setOutput('');
    } finally {
      setLoading(false);
    }
  };

  const download = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cv.txt';
    a.click();
  };

  return (
    <div>
      <h1 className="page-title">CV Builder</h1>
      <p className="page-subtitle">AI auto-fills your CV tailored to a specific job</p>

      <div className="cv-templates">
        {TEMPLATES.map((t) => (
          <div
            key={t.id}
            className={`cv-tpl ${template === t.id ? 'selected' : ''}`}
            onClick={() => setTemplate(t.id)}
            onKeyDown={(e) => e.key === 'Enter' && setTemplate(t.id)}
            role="button"
            tabIndex={0}
          >
            <div className="cv-tpl-icon">{t.icon}</div>
            <div className="cv-tpl-name">{t.name}</div>
            <div className="cv-tpl-desc">{t.desc}</div>
          </div>
        ))}
      </div>

      <div className="form-group">
        <label>Select job to tailor for</label>
        <select value={jobId} onChange={(e) => setJobId(e.target.value)}>
          {jobs.length === 0 && <option value="">No jobs yet — add one first</option>}
          {jobs.map((j) => (
            <option key={j._id} value={j._id}>{j.company} — {j.role}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Your summary (optional override)</label>
        <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Leave blank to let AI write it from your profile..." />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn-primary" onClick={generate} disabled={loading || !jobId}>
          {loading ? 'Generating...' : '✦ Auto-fill & generate CV'}
        </button>
        <button type="button" className="btn-ghost" onClick={download} disabled={!output}>
          Download
        </button>
      </div>
      <div className="cv-output">{output || 'Your tailored CV preview will appear here...'}</div>
    </div>
  );
}

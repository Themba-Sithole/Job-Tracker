import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useJobs } from '../context/JobsContext';
import JobPicker from '../components/JobPicker';
import './CVBuilder.css';

const TEMPLATES = [
  { id: 'classic', name: 'Classic', desc: 'Clean, ATS-friendly', icon: '📄' },
  { id: 'modern', name: 'Modern', desc: 'Two-column layout', icon: '📐' },
  { id: 'creative', name: 'Creative', desc: 'Bold & visual', icon: '🎨' },
];

export default function CVBuilder() {
  const { activeJob, activeJobId, selectJob, upsertJob, jobLabel } = useJobs();
  const [template, setTemplate] = useState('classic');
  const [summary, setSummary] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeJob) {
      setOutput(activeJob.generatedCv || '');
    } else {
      setOutput('');
    }
  }, [activeJobId, activeJob]);

  const generate = async () => {
    if (!activeJobId) {
      toast.error('Select a job first');
      return;
    }
    setLoading(true);
    setOutput('Generating tailored CV...');
    try {
      const res = await api.post('/ai/cv-generate', { jobId: activeJobId, template, summaryOverride: summary });
      setOutput(res.data.text);
      if (res.data.job) upsertJob(res.data.job);
      toast.success('CV saved to job');
    } catch (err) {
      toast.error(err.response?.data?.error || 'CV generation failed');
      setOutput(activeJob?.generatedCv || '');
    } finally {
      setLoading(false);
    }
  };

  const download = () => {
    if (!output || !activeJob) return;
    const blob = new Blob([output], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `CV_${activeJob.company.replace(/\s+/g, '_')}_${activeJob.role.replace(/\s+/g, '_')}.txt`;
    a.click();
  };

  return (
    <div>
      <h1 className="page-title">CV Builder</h1>
      <p className="page-subtitle">Tailored CV for your active job — regenerates anytime</p>

      <JobPicker label="Job to tailor CV for" onChange={selectJob} />

      {activeJob && (
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
          Building for: <strong>{jobLabel(activeJob)}</strong>
          {activeJob.generatedCv && ' — previous version loaded'}
        </p>
      )}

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
        <label>Your summary (optional override)</label>
        <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Leave blank to use your Profile data..." />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn-primary" onClick={generate} disabled={loading || !activeJobId}>
          {loading ? 'Generating...' : '✦ Auto-fill & generate CV'}
        </button>
        <button type="button" className="btn-ghost" onClick={download} disabled={!output}>
          Download
        </button>
      </div>
      <div className="cv-output">{output || 'Select a job and generate — CV is saved to that job'}</div>
    </div>
  );
}

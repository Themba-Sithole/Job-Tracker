import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useJobs } from '../context/JobsContext';
import JobPicker from '../components/JobPicker';
import './AITools.css';

export default function AITools() {
  const {
    activeJob, activeJobId, selectJob, upsertJob, setAiOutput, getAiOutput, jobLabel,
  } = useJobs();

  const [clOut, setClOut] = useState('');
  const [clLoading, setClLoading] = useState(false);
  const [iqOut, setIqOut] = useState('');
  const [iqLoading, setIqLoading] = useState(false);
  const [salOut, setSalOut] = useState('');
  const [salLoading, setSalLoading] = useState(false);

  useEffect(() => {
    if (!activeJobId) {
      setClOut('');
      setIqOut('');
      setSalOut('');
      return;
    }
    setClOut(activeJob?.coverLetter || getAiOutput(activeJobId, 'coverLetter') || '');
    setIqOut(getAiOutput(activeJobId, 'interview') || '');
    setSalOut(getAiOutput(activeJobId, 'salary') || '');
  }, [activeJobId, activeJob, getAiOutput]);

  const genCoverLetter = async () => {
    if (!activeJob) {
      toast.error('Select a job first (Board or Import)');
      return;
    }
    setClLoading(true);
    setClOut('Generating...');
    try {
      const res = await api.post('/ai/cover-letter', {
        jobId: activeJobId,
        jobTitle: `${activeJob.role} at ${activeJob.company}`,
        description: activeJob.description,
      });
      setClOut(res.data.text);
      setAiOutput(activeJobId, 'coverLetter', res.data.text);
      if (res.data.job) upsertJob(res.data.job);
      toast.success('Cover letter saved to job');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
      setClOut(activeJob.coverLetter || '');
    } finally {
      setClLoading(false);
    }
  };

  const genInterview = async () => {
    if (!activeJob) {
      toast.error('Select a job first');
      return;
    }
    setIqLoading(true);
    setIqOut('Generating...');
    try {
      const res = await api.post('/ai/interview-questions', {
        jobId: activeJobId,
        role: activeJob.role,
        company: activeJob.company,
      });
      setIqOut(res.data.text);
      setAiOutput(activeJobId, 'interview', res.data.text);
      if (res.data.job) upsertJob(res.data.job);
      toast.success('Interview prep saved to job notes');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
      setIqOut('');
    } finally {
      setIqLoading(false);
    }
  };

  const genSalary = async () => {
    if (!activeJob) {
      toast.error('Select a job first');
      return;
    }
    setSalLoading(true);
    setSalOut('Estimating...');
    try {
      const res = await api.post('/ai/salary-estimate', {
        jobId: activeJobId,
        role: activeJob.role,
        location: activeJob.location,
      });
      setSalOut(res.data.text);
      setAiOutput(activeJobId, 'salary', res.data.text);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Estimation failed');
      setSalOut('');
    } finally {
      setSalLoading(false);
    }
  };

  const copyText = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  return (
    <div>
      <h1 className="page-title">AI Tools</h1>
      <p className="page-subtitle">All tools use your active job — no copy-paste needed</p>

      <JobPicker label="Job for AI tools" onChange={selectJob} />

      {activeJob && (
        <div className="ai-job-context card" style={{ marginBottom: 16, padding: 12 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Using: <strong style={{ color: 'var(--text-primary)' }}>{jobLabel(activeJob)}</strong>
            {activeJob.description && <span> — description loaded from job</span>}
          </div>
        </div>
      )}

      <div className="ai-panel">
        <div className="ai-card">
          <div className="ai-card-title"><span>✦</span> Cover letter generator</div>
          <button type="button" className="btn-primary" onClick={genCoverLetter} disabled={clLoading || !activeJob}>
            {clLoading ? 'Generating...' : '✦ Generate cover letter'}
          </button>
          <div className="ai-output">{clOut || 'Select a job, then generate — result saves to that job automatically'}</div>
          {clOut && clOut !== 'Generating...' && (
            <button type="button" className="btn-ghost" style={{ marginTop: 8 }} onClick={() => copyText(clOut)}>Copy</button>
          )}
        </div>

        <div className="ai-card">
          <div className="ai-card-title"><span>✦</span> Interview question prep</div>
          <button type="button" className="btn-primary" onClick={genInterview} disabled={iqLoading || !activeJob}>
            {iqLoading ? 'Generating...' : '✦ Suggest questions'}
          </button>
          <div className="ai-output">{iqOut || 'Questions save to the job notes on the Board'}</div>
        </div>

        <div className="ai-card ai-full">
          <div className="ai-card-title"><span>✦</span> Salary estimator</div>
          <button type="button" className="btn-primary" onClick={genSalary} disabled={salLoading || !activeJob}>
            {salLoading ? 'Estimating...' : '✦ Estimate salary'}
          </button>
          <div className="ai-output">{salOut || 'Uses role and location from your active job'}</div>
        </div>
      </div>
    </div>
  );
}

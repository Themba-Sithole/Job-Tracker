import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './AITools.css';

export default function AITools() {
  const [clJob, setClJob] = useState('');
  const [clDesc, setClDesc] = useState('');
  const [clOut, setClOut] = useState('');
  const [clLoading, setClLoading] = useState(false);

  const [iqRole, setIqRole] = useState('');
  const [iqCompany, setIqCompany] = useState('');
  const [iqOut, setIqOut] = useState('');
  const [iqLoading, setIqLoading] = useState(false);

  const [salRole, setSalRole] = useState('');
  const [salLoc, setSalLoc] = useState('');
  const [salOut, setSalOut] = useState('');
  const [salLoading, setSalLoading] = useState(false);

  const genCoverLetter = async () => {
    setClLoading(true);
    setClOut('Generating...');
    try {
      const res = await api.post('/ai/cover-letter', { jobTitle: clJob, description: clDesc });
      setClOut(res.data.text);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
      setClOut('');
    } finally {
      setClLoading(false);
    }
  };

  const genInterview = async () => {
    setIqLoading(true);
    setIqOut('Generating...');
    try {
      const res = await api.post('/ai/interview-questions', { role: iqRole, company: iqCompany });
      setIqOut(res.data.text);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
      setIqOut('');
    } finally {
      setIqLoading(false);
    }
  };

  const genSalary = async () => {
    setSalLoading(true);
    setSalOut('Estimating...');
    try {
      const res = await api.post('/ai/salary-estimate', { role: salRole, location: salLoc });
      setSalOut(res.data.text);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Estimation failed');
      setSalOut('');
    } finally {
      setSalLoading(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">AI Tools</h1>
      <p className="page-subtitle">Powered by Groq — cover letters, interview prep, and salary insights</p>

      <div className="ai-panel">
        <div className="ai-card">
          <div className="ai-card-title"><span>✦</span> Cover letter generator</div>
          <div className="form-group">
            <label>Job title</label>
            <input value={clJob} onChange={(e) => setClJob(e.target.value)} placeholder="e.g. Frontend Engineer at Stripe" />
          </div>
          <div className="form-group">
            <label>Paste job description</label>
            <textarea rows={4} value={clDesc} onChange={(e) => setClDesc(e.target.value)} placeholder="Paste the job description..." />
          </div>
          <button type="button" className="btn-primary" onClick={genCoverLetter} disabled={clLoading || !clJob}>
            {clLoading ? 'Generating...' : '✦ Generate cover letter'}
          </button>
          <div className="ai-output">{clOut || 'Your cover letter will appear here...'}</div>
        </div>

        <div className="ai-card">
          <div className="ai-card-title"><span>✦</span> Interview question prep</div>
          <div className="form-group">
            <label>Job role</label>
            <input value={iqRole} onChange={(e) => setIqRole(e.target.value)} placeholder="e.g. Full-stack Developer" />
          </div>
          <div className="form-group">
            <label>Company (optional)</label>
            <input value={iqCompany} onChange={(e) => setIqCompany(e.target.value)} placeholder="e.g. Vercel" />
          </div>
          <button type="button" className="btn-primary" onClick={genInterview} disabled={iqLoading || !iqRole}>
            {iqLoading ? 'Generating...' : '✦ Suggest questions'}
          </button>
          <div className="ai-output">{iqOut || 'Interview questions will appear here...'}</div>
        </div>

        <div className="ai-card ai-full">
          <div className="ai-card-title"><span>✦</span> Salary estimator</div>
          <div className="form-row form-row-2">
            <div className="form-group">
              <label>Job title</label>
              <input value={salRole} onChange={(e) => setSalRole(e.target.value)} placeholder="e.g. React Developer" />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input value={salLoc} onChange={(e) => setSalLoc(e.target.value)} placeholder="e.g. New York, USA" />
            </div>
          </div>
          <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={genSalary} disabled={salLoading || !salRole}>
            {salLoading ? 'Estimating...' : '✦ Estimate salary'}
          </button>
          <div className="ai-output">{salOut || 'Salary estimate will appear here...'}</div>
        </div>
      </div>
    </div>
  );
}

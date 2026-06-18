import { Link } from 'react-router-dom';
import { useJobs } from '../context/JobsContext';
import './ActiveJobBar.css';

export default function ActiveJobBar() {
  const { activeJob, jobs, setActiveJobId, jobLabel } = useJobs();

  if (!jobs?.length) return null;

  return (
    <div className="active-job-bar">
      <div className="active-job-left">
        <span className="active-job-label">Working on</span>
        {activeJob ? (
          <>
            <span className="active-job-name">{jobLabel(activeJob)}</span>
            <span className={`badge badge-${activeJob.status}`}>{activeJob.status}</span>
          </>
        ) : (
          <span className="active-job-empty">Select a job on the Board or Import tab</span>
        )}
      </div>
      {activeJob && (
        <div className="active-job-actions">
          <Link to="/ai" className="active-job-btn">✦ AI</Link>
          <Link to="/cv" className="active-job-btn">CV</Link>
          <Link to="/reminders" className="active-job-btn">◷ Remind</Link>
          <Link to="/contacts" className="active-job-btn">◎ Contact</Link>
          <button type="button" className="active-job-clear" onClick={() => setActiveJobId('')} title="Clear selection">×</button>
        </div>
      )}
    </div>
  );
}

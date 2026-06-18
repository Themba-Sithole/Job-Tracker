import { useJobs } from '../context/JobsContext';
import './JobPicker.css';

export default function JobPicker({ value, onChange, label = 'Active job', allowEmpty = false, className = '' }) {
  const { jobs, activeJobId, selectJob, jobLabel } = useJobs();
  const selected = value ?? activeJobId;

  const handleChange = (e) => {
    const id = e.target.value;
    if (onChange) onChange(id);
    else selectJob(id);
  };

  return (
    <div className={`form-group job-picker ${className}`}>
      {label && <label>{label}</label>}
      <select value={selected} onChange={handleChange}>
        {allowEmpty && <option value="">— Select a job —</option>}
        {!(jobs ?? []).length && <option value="">No jobs yet — import or add one</option>}
        {(jobs ?? []).map((j) => (
          <option key={j._id} value={j._id}>{jobLabel(j)}</option>
        ))}
      </select>
    </div>
  );
}

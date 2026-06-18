import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../utils/api';
import { useJobs } from '../context/JobsContext';
import './Dashboard.css';

const COLORS = { applied: '#7F77DD', interview: '#EF9F27', offer: '#1D9E75', rejected: '#E24B4A', saved: '#55556a' };
const STATUS_LABELS = { applied: 'Applied', interview: 'Interview', offer: 'Offer', rejected: 'Rejected', saved: 'Saved' };

export default function Dashboard() {
  const navigate = useNavigate();
  const { selectJob } = useJobs();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const openJob = (job) => {
    selectJob(job);
    navigate('/board');
  };

  useEffect(() => {
    api.get('/jobs/stats')
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-subtitle">Loading dashboard...</div>;
  if (!stats) return <div className="empty-state"><h3>Could not load dashboard</h3></div>;

  const pieData = ['applied', 'interview', 'offer', 'rejected'].map((k) => ({
    name: STATUS_LABELS[k],
    value: stats.counts[k] || 0,
    key: k,
  })).filter((d) => d.value > 0);

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Overview of your job search progress</p>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Total applied</div>
          <div className="stat-val">{stats.totalApplied}</div>
          <div className="stat-sub">+{stats.thisWeek} this week</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Interviews</div>
          <div className="stat-val">{stats.counts.interview + stats.counts.offer}</div>
          <div className="stat-sub">{stats.responseRate}% response rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Offers</div>
          <div className="stat-val">{stats.counts.offer}</div>
          <div className="stat-sub">{stats.counts.offer > 0 ? '🎉 Nice work!' : 'Keep going!'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg salary est.</div>
          <div className="stat-val">{stats.avgSalary}</div>
          <div className="stat-sub">Based on your roles</div>
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-card">
          <div className="chart-title">Application status</div>
          <div className="legend">
            {pieData.map((d) => (
              <span key={d.key}>
                <span className="legend-dot" style={{ background: COLORS[d.key] }} />
                {d.name} {d.value}
              </span>
            ))}
          </div>
          <div className="chart-wrap">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                    {pieData.map((d) => <Cell key={d.key} fill={COLORS[d.key]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: 24 }}>No applications yet</div>
            )}
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-title">Applications per week</div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weekly}>
                <XAxis dataKey="week" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
                <Bar dataKey="count" fill="#7F77DD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="timeline-card">
        <div className="chart-title">Recent activity</div>
        {stats.recent.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>
            <h3>No activity yet</h3>
            <p>Add a job or import one to get started</p>
          </div>
        ) : (
          stats.recent.map((job) => (
            <div
              key={job._id}
              className="tl-item tl-clickable"
              onClick={() => openJob(job)}
              onKeyDown={(e) => e.key === 'Enter' && openJob(job)}
              role="button"
              tabIndex={0}
            >
              <div className={`tl-dot ${job.status}`} />
              <div className="tl-info">
                <div className="tl-company">{job.company}</div>
                <div className="tl-role">{job.role}</div>
                <div className="tl-date">{format(new Date(job.updatedAt), 'MMM d, yyyy')}</div>
              </div>
              <span className={`badge badge-${job.status}`}>{STATUS_LABELS[job.status]}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

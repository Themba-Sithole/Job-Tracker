import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'jt_active_job';
const AI_CACHE_KEY = 'jt_ai_cache';

const JobsContext = createContext(null);

const loadAiCache = () => {
  try {
    return JSON.parse(sessionStorage.getItem(AI_CACHE_KEY) || '{}');
  } catch {
    return {};
  }
};

export const JobsProvider = ({ children }) => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeJobId, setActiveJobIdState] = useState(() => sessionStorage.getItem(STORAGE_KEY) || '');
  const [aiCache, setAiCache] = useState(loadAiCache);

  const setActiveJobId = useCallback((id) => {
    setActiveJobIdState(id || '');
    if (id) sessionStorage.setItem(STORAGE_KEY, id);
    else sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const refreshJobs = useCallback(async () => {
    if (!localStorage.getItem('jt_token')) {
      setJobs([]);
      setLoading(false);
      return [];
    }
    setLoading(true);
    try {
      const res = await api.get('/jobs');
      const list = Array.isArray(res.data?.jobs) ? res.data.jobs : [];
      setJobs(list);
      return list;
    } catch {
      setJobs([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      refreshJobs();
    } else {
      setJobs([]);
      setLoading(false);
    }
  }, [user, refreshJobs]);

  const activeJob = useMemo(
    () => jobs.find((j) => j._id === activeJobId) || null,
    [jobs, activeJobId]
  );

  const upsertJob = useCallback((job) => {
    setJobs((prev) => {
      const list = prev ?? [];
      const idx = list.findIndex((j) => j._id === job._id);
      if (idx >= 0) {
        const next = [...list];
        next[idx] = job;
        return next;
      }
      return [job, ...list];
    });
  }, []);

  const removeJob = useCallback((id) => {
    setJobs((prev) => (prev ?? []).filter((j) => j._id !== id));
    if (activeJobId === id) setActiveJobId('');
  }, [activeJobId, setActiveJobId]);

  const selectJob = useCallback((jobOrId) => {
    const id = typeof jobOrId === 'string' ? jobOrId : jobOrId?._id;
    if (id) setActiveJobId(id);
    else setActiveJobId('');
  }, [setActiveJobId]);

  const saveJob = useCallback(async (data, existingId) => {
    const res = existingId
      ? await api.patch(`/jobs/${existingId}`, data)
      : await api.post('/jobs', data);
    const job = res.data.job;
    upsertJob(job);
    setActiveJobId(job._id);
    return job;
  }, [upsertJob, setActiveJobId]);

  const updateJobField = useCallback(async (jobId, fields) => {
    const res = await api.patch(`/jobs/${jobId}`, fields);
    upsertJob(res.data.job);
    return res.data.job;
  }, [upsertJob]);

  const setAiOutput = useCallback((jobId, key, value) => {
    setAiCache((prev) => {
      const next = {
        ...prev,
        [jobId]: { ...(prev[jobId] || {}), [key]: value },
      };
      sessionStorage.setItem(AI_CACHE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const getAiOutput = useCallback((jobId, key) => aiCache[jobId]?.[key] || '', [aiCache]);

  const syncWorkflow = useCallback(async (jobId, { createContact, createReminders } = {}) => {
    const res = await api.post(`/jobs/${jobId}/sync`, { createContact, createReminders });
    if (res.data.job) upsertJob(res.data.job);
    return res.data;
  }, [upsertJob]);

  const jobLabel = useCallback((job) => {
    if (!job) return '';
    return `${job.company} — ${job.role}`;
  }, []);

  return (
    <JobsContext.Provider value={{
      jobs,
      loading,
      activeJob,
      activeJobId,
      setActiveJobId,
      selectJob,
      refreshJobs,
      upsertJob,
      removeJob,
      saveJob,
      updateJobField,
      setAiOutput,
      getAiOutput,
      syncWorkflow,
      jobLabel,
    }}>
      {children}
    </JobsContext.Provider>
  );
};

export const useJobs = () => {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error('useJobs must be used within JobsProvider');
  return ctx;
};

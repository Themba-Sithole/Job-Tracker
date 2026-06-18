import { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../utils/api';
import JobModal from '../components/JobModal';
import './Board.css';

const COLUMNS = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'rejected', label: 'Rejected' },
];

export default function Board() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalJob, setModalJob] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const loadJobs = () => {
    api.get('/jobs')
      .then((res) => setJobs(res.data.jobs))
      .catch(() => toast.error('Failed to load jobs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadJobs(); }, []);

  const byStatus = (status) => jobs.filter((j) => j.status === status);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId;
    setJobs((prev) => prev.map((j) => (j._id === draggableId ? { ...j, status: newStatus } : j)));

    try {
      await api.patch(`/jobs/${draggableId}`, { status: newStatus });
      toast.success('Job moved');
    } catch {
      loadJobs();
      toast.error('Failed to move job');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this job?')) return;
    try {
      await api.delete(`/jobs/${id}`);
      setJobs((prev) => prev.filter((j) => j._id !== id));
      toast.success('Job deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) return <div className="page-subtitle">Loading board...</div>;

  return (
    <div>
      <div className="board-header">
        <div>
          <h1 className="page-title">Board</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>Drag cards to update status</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => { setModalJob(null); setShowModal(true); }}>
          + Add job
        </button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="kanban">
          {COLUMNS.map((col) => (
            <Droppable key={col.id} droppableId={col.id}>
              {(provided) => (
                <div className="kb-col" ref={provided.innerRef} {...provided.droppableProps}>
                  <div className="kb-col-title">
                    {col.label}
                    <span className="count">{byStatus(col.id).length}</span>
                  </div>
                  {byStatus(col.id).map((job, index) => (
                    <Draggable key={job._id} draggableId={job._id} index={index}>
                      {(prov, snapshot) => (
                        <div
                          className={`kb-card ${snapshot.isDragging ? 'dragging' : ''}`}
                          ref={prov.innerRef}
                          {...prov.draggableProps}
                          {...prov.dragHandleProps}
                        >
                          <div className="kb-card-company">{job.company}</div>
                          <div className="kb-card-role">{job.role}</div>
                          {job.salary && <div className="kb-card-salary">{job.salary}</div>}
                          <div className="kb-card-meta">
                            <span className="kb-card-date">
                              {format(new Date(job.appliedAt || job.createdAt), 'MMM d')}
                            </span>
                            <div className="kb-card-actions">
                              <button type="button" onClick={() => { setModalJob(job); setShowModal(true); }} title="Edit">✎</button>
                              <button type="button" onClick={() => handleDelete(job._id)} title="Delete">×</button>
                            </div>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      {showModal && (
        <JobModal
          job={modalJob}
          onClose={() => setShowModal(false)}
          onSaved={(saved) => {
            setJobs((prev) => {
              const idx = prev.findIndex((j) => j._id === saved._id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = saved;
                return next;
              }
              return [saved, ...prev];
            });
          }}
        />
      )}
    </div>
  );
}

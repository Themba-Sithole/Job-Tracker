import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useJobs } from '../context/JobsContext';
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
  const navigate = useNavigate();
  const {
    jobs, loading, activeJobId, selectJob, upsertJob, removeJob, updateJobField, syncWorkflow,
  } = useJobs();
  const [modalJob, setModalJob] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const byStatus = (status) => (jobs ?? []).filter((j) => j.status === status);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId;
    const job = (jobs ?? []).find((j) => j._id === draggableId);
    if (job) upsertJob({ ...job, status: newStatus });

    try {
      const updated = await updateJobField(draggableId, { status: newStatus });
      selectJob(updated);
      if (newStatus === 'interview') {
        await syncWorkflow(draggableId, { createReminders: true });
        toast.success('Job moved — reminders synced');
      } else {
        toast.success('Job moved');
      }
    } catch {
      toast.error('Failed to move job');
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this job?')) return;
    try {
      await api.delete(`/jobs/${id}`);
      removeJob(id);
      toast.success('Job deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const openWorkflow = (path, job, e) => {
    e.stopPropagation();
    selectJob(job);
    navigate(path);
  };

  if (loading) return <div className="page-subtitle">Loading board...</div>;

  return (
    <div>
      <div className="board-header">
        <div>
          <h1 className="page-title">Board</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            Click a card to select it — all tabs use the same active job
          </p>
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
                          className={`kb-card ${snapshot.isDragging ? 'dragging' : ''} ${activeJobId === job._id ? 'active' : ''}`}
                          ref={prov.innerRef}
                          {...prov.draggableProps}
                          {...prov.dragHandleProps}
                          onClick={() => selectJob(job)}
                          onKeyDown={(e) => e.key === 'Enter' && selectJob(job)}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="kb-card-company">{job.company}</div>
                          <div className="kb-card-role">{job.role}</div>
                          {job.salary && <div className="kb-card-salary">{job.salary}</div>}
                          {job.coverLetter && <div className="kb-card-tag">✦ Cover letter ready</div>}
                          <div className="kb-card-meta">
                            <span className="kb-card-date">
                              {format(new Date(job.appliedAt || job.createdAt), 'MMM d')}
                            </span>
                            <div className="kb-card-actions">
                              <button type="button" onClick={(e) => openWorkflow('/ai', job, e)} title="AI Tools">✦</button>
                              <button type="button" onClick={(e) => openWorkflow('/cv', job, e)} title="CV">◈</button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); setModalJob(job); setShowModal(true); }} title="Edit">✎</button>
                              <button type="button" onClick={(e) => handleDelete(job._id, e)} title="Delete">×</button>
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
          onSaved={() => setShowModal(false)}
        />
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import './Contacts.css';

const empty = { name: '', role: '', company: '', email: '', phone: '', notes: '' };

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);

  const load = () => {
    api.get('/contacts')
      .then((res) => setContacts(res.data.contacts))
      .catch(() => toast.error('Failed to load contacts'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const initials = (name) => name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) return;
    try {
      if (editId) {
        const res = await api.patch(`/contacts/${editId}`, form);
        setContacts((prev) => prev.map((c) => (c._id === editId ? res.data.contact : c)));
        toast.success('Contact updated');
      } else {
        const res = await api.post('/contacts', form);
        setContacts((prev) => [...prev, res.data.contact]);
        toast.success('Contact added');
      }
      setShowForm(false);
      setForm(empty);
      setEditId(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await api.delete(`/contacts/${id}`);
      setContacts((prev) => prev.filter((c) => c._id !== id));
      toast.success('Contact deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const startEdit = (c) => {
    setForm({ name: c.name, role: c.role, company: c.company, email: c.email, phone: c.phone, notes: c.notes });
    setEditId(c._id);
    setShowForm(true);
  };

  if (loading) return <div className="page-subtitle">Loading contacts...</div>;

  return (
    <div>
      <div className="contacts-header">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>Recruiters and hiring managers</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => { setShowForm(true); setEditId(null); setForm(empty); }}>
          + Add contact
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <form onSubmit={handleSubmit}>
            <div className="form-row form-row-2">
              <div className="form-group">
                <label>Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Role</label>
                <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
              </div>
            </div>
            <div className="form-row form-row-2" style={{ marginTop: 12 }}>
              <div className="form-group">
                <label>Company</label>
                <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer" style={{ border: 'none', paddingTop: 12 }}>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary">{editId ? 'Update' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}

      {contacts.length === 0 ? (
        <div className="empty-state">
          <h3>No contacts yet</h3>
          <p>Add recruiters and hiring managers you meet during your search</p>
        </div>
      ) : (
        <div className="contacts-list">
          {contacts.map((c) => (
            <div key={c._id} className="contact-row">
              <div className="contact-avatar">{initials(c.name)}</div>
              <div className="contact-info">
                <div className="contact-name">{c.name}</div>
                <div className="contact-role">{c.role}</div>
                <div className="contact-company">{c.company}</div>
              </div>
              {c.email && <a className="contact-email" href={`mailto:${c.email}`}>{c.email}</a>}
              <div className="contact-actions">
                <button type="button" onClick={() => startEdit(c)} title="Edit">✎</button>
                <button type="button" onClick={() => handleDelete(c._id)} title="Delete">×</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

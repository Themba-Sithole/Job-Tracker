import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [profile, setProfile] = useState({
    summary: user?.profile?.summary || '',
    skills: user?.profile?.skills || '',
    experience: user?.profile?.experience || '',
    education: user?.profile?.education || '',
    phone: user?.profile?.phone || '',
    location: user?.profile?.location || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (key, val) => setProfile((p) => ({ ...p, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(profile, name);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Profile</h1>
      <p className="page-subtitle">Your details power AI cover letters and CV generation</p>

      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input value={user?.email || ''} disabled />
          </div>
          <div className="form-row form-row-2">
            <div className="form-group">
              <label>Phone</label>
              <input value={profile.phone} onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input value={profile.location} onChange={(e) => set('location', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Professional summary</label>
            <textarea rows={3} value={profile.summary} onChange={(e) => set('summary', e.target.value)} placeholder="Brief overview of your background..." />
          </div>
          <div className="form-group">
            <label>Skills</label>
            <textarea rows={2} value={profile.skills} onChange={(e) => set('skills', e.target.value)} placeholder="React, Node.js, TypeScript..." />
          </div>
          <div className="form-group">
            <label>Experience</label>
            <textarea rows={4} value={profile.experience} onChange={(e) => set('experience', e.target.value)} placeholder="Job titles, companies, key achievements..." />
          </div>
          <div className="form-group">
            <label>Education</label>
            <textarea rows={2} value={profile.education} onChange={(e) => set('education', e.target.value)} />
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function AdminPanelPage() {
  const [params] = useSearchParams();
  const activeTab = params.get('tab') || 'templates';
  const { showToast } = useToast();

  const [stats, setStats] = useState({ users: 0, seeded_jobs: 0, bounties: 0, pending_reviews: 0 });
  const [bounties, setBounties] = useState([]);
  const [skills, setSkills] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [newSkill, setNewSkill] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [tplForm, setTplForm] = useState({
    title: '',
    technology: 'React',
    difficulty: 'Intermediate',
    points: 60,
    status: 'Active',
    description: '',
  });

  const loadAll = useCallback(async () => {
    try {
      const [sRes, bRes, skRes, uRes] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest(`/admin/bounties?search=${encodeURIComponent(search)}`),
        apiRequest('/admin/skills'),
        apiRequest('/admin/users'),
      ]);
      setStats(sRes);
      setBounties(bRes.bounties || []);
      setSkills(skRes.skills || []);
      setUsers(uRes.users || []);
    } catch (err) {
      showToast(err.message);
    }
  }, [search, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setTplForm({ title: '', technology: 'React', difficulty: 'Intermediate', points: 60, status: 'Active', description: '' });
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setTplForm({
      title: b.title,
      technology: b.technology,
      difficulty: b.difficulty,
      points: b.points,
      status: b.status,
      description: b.description,
    });
    setModalOpen(true);
  };

  const saveTemplate = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiRequest(`/admin/bounties/${editing.id}`, { method: 'PUT', body: tplForm });
        showToast('Bounty template updated.');
      } else {
        await apiRequest('/admin/bounties', { method: 'POST', body: tplForm });
        showToast('Bounty template created.');
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const deleteTemplate = async (id) => {
    try {
      await apiRequest(`/admin/bounties/${id}`, { method: 'DELETE' });
      showToast('Bounty template deleted.');
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const addSkill = async (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    try {
      await apiRequest('/admin/skills', { method: 'POST', body: { name: newSkill.trim() } });
      setNewSkill('');
      showToast('Skill added to taxonomy.');
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const removeSkill = async (id) => {
    try {
      await apiRequest(`/admin/skills/${id}`, { method: 'DELETE' });
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSeed = async (reset) => {
    try {
      const res = await apiRequest('/admin/seed', { method: 'POST', body: { reset } });
      showToast(res.message);
      loadAll();
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <div className="page-main">
      <div className="container">
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <div className="card kpi-card">
            <span className="kpi-label">Users</span>
            <span className="kpi-value">{stats.users}</span>
          </div>
          <div className="card kpi-card">
            <span className="kpi-label">Seeded jobs</span>
            <span className="kpi-value">{stats.seeded_jobs}</span>
          </div>
          <div className="card kpi-card">
            <span className="kpi-label">Bounties</span>
            <span className="kpi-value">{stats.bounties}</span>
          </div>
          <div className="card kpi-card">
            <span className="kpi-label">Pending reviews</span>
            <span className="kpi-value">{stats.pending_reviews}</span>
          </div>
        </div>

        {activeTab === 'users' ? (
          <section className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-default)' }}>
              <h2 style={{ margin: 0 }}>Registered users</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>University / Org</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td className="mono" style={{ fontSize: 13 }}>{u.email}</td>
                      <td><span className="tag">{u.role}</span></td>
                      <td className="text-muted">{u.university || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : activeTab === 'seed' ? (
          <section className="card" style={{ maxWidth: 640 }}>
            <h2 style={{ marginBottom: 8 }}>Seed data management</h2>
            <p className="text-muted" style={{ fontSize: 14, marginBottom: 14 }}>
              Ensure the local SQLite database has the full offline demonstration dataset of jobs, bounties, candidate accounts, and sample reviews.
            </p>
            <p className="mono text-muted" style={{ fontSize: 13, marginBottom: 20 }}>
              Current DB: {stats.seeded_jobs} jobs · {stats.bounties} bounties · {stats.users} users · {stats.pending_reviews} pending reviews
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => handleSeed(false)}>
                Load seed dataset
              </button>
              <button type="button" className="btn btn-outline" onClick={() => handleSeed(true)}>
                Reset demo data
              </button>
            </div>
          </section>
        ) : activeTab === 'skills' ? (
          <section className="card" style={{ maxWidth: 760 }}>
            <h2 style={{ marginBottom: 8 }}>Skill taxonomy</h2>
            <p className="text-muted" style={{ fontSize: 14, marginBottom: 16 }}>
              Canonical skills used for manual job extraction, profile quick-add suggestions, and ATS matching.
            </p>
            <div className="tag-row" style={{ marginBottom: 18 }}>
              {skills.map((s) => (
                <span key={s.id} className="tag tag-verified" style={{ paddingRight: 6 }}>
                  {s.name}
                  <button
                    type="button"
                    onClick={() => removeSkill(s.id)}
                    aria-label={`Remove ${s.name}`}
                    style={{ border: 'none', background: 'transparent', padding: 0, marginLeft: 4, display: 'inline-flex' }}
                  >
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
            <form onSubmit={addSkill} style={{ display: 'flex', gap: 10 }}>
              <input
                className="input"
                placeholder="Add skill"
                aria-label="Add skill to taxonomy"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
              />
              <button type="submit" className="btn btn-outline">Add skill</button>
            </form>
          </section>
        ) : (
          <>
            <section className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
              <div
                style={{
                  padding: '18px 20px',
                  borderBottom: '1px solid var(--border-default)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <h2 style={{ margin: 0 }}>Bounty templates</h2>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <input
                    className="input"
                    style={{ width: 220, minHeight: 38 }}
                    placeholder="Search templates"
                    aria-label="Search templates"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                    Create template
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Template</th>
                      <th>Technology</th>
                      <th>Difficulty</th>
                      <th>Points</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bounties.map((b) => (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 500 }}>{b.title}</td>
                        <td>{b.technology}</td>
                        <td>{b.difficulty}</td>
                        <td className="mono">{b.points} pts</td>
                        <td><StatusBadge status={b.status} /></td>
                        <td>
                          <div style={{ display: 'flex', gap: 14 }}>
                            <button type="button" className="btn btn-ghost btn-sm" style={{ padding: 0, minHeight: 'auto', fontWeight: 600 }} onClick={() => openEdit(b)}>
                              Edit
                            </button>
                            <button type="button" className="btn btn-danger-text btn-sm" style={{ padding: 0, minHeight: 'auto', fontWeight: 600 }} onClick={() => deleteTemplate(b.id)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid-2">
              <section className="card">
                <h2 style={{ marginBottom: 8 }}>Seed data</h2>
                <p className="mono text-muted" style={{ fontSize: 12, marginBottom: 18 }}>
                  {stats.seeded_jobs} jobs · {stats.bounties} bounties · {stats.users} users
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-primary" onClick={() => handleSeed(false)}>
                    Load seed dataset
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => handleSeed(true)}>
                    Reset demo data
                  </button>
                </div>
              </section>

              <section className="card">
                <h2 style={{ marginBottom: 14 }}>Skill taxonomy</h2>
                <div className="tag-row" style={{ marginBottom: 16 }}>
                  {skills.map((s) => (
                    <span key={s.id} className="tag tag-verified" style={{ paddingRight: 6 }}>
                      {s.name}
                      <button
                        type="button"
                        onClick={() => removeSkill(s.id)}
                        aria-label={`Remove ${s.name}`}
                        style={{ border: 'none', background: 'transparent', padding: 0, marginLeft: 4, display: 'inline-flex' }}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={addSkill} style={{ display: 'flex', gap: 10 }}>
                  <input
                    className="input"
                    placeholder="Add skill"
                    aria-label="Add skill to taxonomy"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                  />
                  <button type="submit" className="btn btn-outline">Add skill</button>
                </form>
              </section>
            </div>
          </>
        )}
      </div>

      {/* Create/Edit Bounty Template Modal */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <div className="modal-card">
            <div className="modal-head">
              <h2 style={{ margin: 0 }}>{editing ? 'Edit bounty template' : 'Create bounty template'}</h2>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveTemplate}>
              <div className="field">
                <label htmlFor="tpl-title">Title</label>
                <input id="tpl-title" className="input" required minLength={3} value={tplForm.title} onChange={(e) => setTplForm({ ...tplForm, title: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="tpl-tech">Technology</label>
                  <input id="tpl-tech" className="input" required value={tplForm.technology} onChange={(e) => setTplForm({ ...tplForm, technology: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="tpl-diff">Difficulty</label>
                  <select id="tpl-diff" className="select" value={tplForm.difficulty} onChange={(e) => setTplForm({ ...tplForm, difficulty: e.target.value })}>
                    <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="tpl-pts">Points</label>
                  <input id="tpl-pts" className="input mono" type="number" min={10} max={250} value={tplForm.points} onChange={(e) => setTplForm({ ...tplForm, points: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label htmlFor="tpl-status">Status</label>
                  <select id="tpl-status" className="select" value={tplForm.status} onChange={(e) => setTplForm({ ...tplForm, status: e.target.value })}>
                    <option>Active</option><option>Draft</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="tpl-desc">Description</label>
                <textarea id="tpl-desc" className="textarea" value={tplForm.description} onChange={(e) => setTplForm({ ...tplForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Save changes' : 'Create template'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

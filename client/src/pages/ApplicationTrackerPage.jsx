import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ImportJobModal from '../components/ImportJobModal.jsx';

const BOARD_STAGES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
const ALL_STAGES = [...BOARD_STAGES, 'Withdrawn'];

export default function ApplicationTrackerPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [apps, setApps] = useState([]);
  const [search, setSearch] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [viewMode, setViewMode] = useState('board');
  const [openMenuId, setOpenMenuId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/applications');
      setApps(res.applications || []);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const moveStage = async (appId, status) => {
    setOpenMenuId(null);
    try {
      await apiRequest(`/applications/${appId}`, {
        method: 'PATCH',
        body: { status },
      });
      setApps((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      showToast(`Moved application to ${status}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const deleteApp = async (appId) => {
    setOpenMenuId(null);
    try {
      await apiRequest(`/applications/${appId}`, { method: 'DELETE' });
      setApps((prev) => prev.filter((a) => a.id !== appId));
      showToast('Application removed from tracker.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const filtered = apps.filter((a) => {
    const matchesSearch =
      !search.trim() ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.company.toLowerCase().includes(search.toLowerCase());
    const matchesMode = !workMode || a.work_mode === workMode;
    return matchesSearch && matchesMode;
  });

  const withdrawnCount = filtered.filter((a) => a.status === 'Withdrawn').length;

  return (
    <div className="page-main" onClick={() => openMenuId && setOpenMenuId(null)}>
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Application tracker</h1>
          </div>
          <div className="header-actions-row">
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Search applications"
              aria-label="Search applications"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="select"
              style={{ width: 'auto' }}
              aria-label="Filter by work mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
            >
              <option value="">All work modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="On-site">On-site</option>
            </select>

            <div className="segmented" role="group" aria-label="Tracker view">
              <button type="button" className={viewMode === 'board' ? 'active' : ''} onClick={() => setViewMode('board')}>
                Board
              </button>
              <button type="button" className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')}>
                List
              </button>
            </div>

            <button type="button" className="btn btn-primary" onClick={() => setImportOpen(true)}>
              Add a job
            </button>
          </div>
        </div>

        {viewMode === 'board' && withdrawnCount > 0 && (
          <div
            className="card"
            style={{
              padding: '10px 16px',
              marginBottom: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 13,
            }}
          >
            <span className="text-muted">
              {withdrawnCount} withdrawn {withdrawnCount === 1 ? 'application is' : 'applications are'} hidden from the active board.
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setViewMode('list')}>
              View in List →
            </button>
          </div>
        )}

        {loading ? (
          <div className="empty-state">Loading your applications…</div>
        ) : viewMode === 'board' ? (
          <div className="kanban-board">
            {BOARD_STAGES.map((stage) => {
              const items = filtered.filter((a) => a.status === stage);
              const isOver = dragOverStage === stage;
              return (
                <section
                  key={stage}
                  className={`kanban-col ${isOver ? 'drag-over' : ''}`}
                  aria-label={`${stage} column`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStage !== stage) setDragOverStage(stage);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                      setDragOverStage((prev) => (prev === stage ? null : prev));
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = Number(e.dataTransfer.getData('text/plain') || draggingId);
                    setDragOverStage(null);
                    setDraggingId(null);
                    const targetApp = apps.find((a) => a.id === droppedId);
                    if (targetApp && targetApp.status !== stage) {
                      moveStage(droppedId, stage);
                    }
                  }}
                >
                  <div className="kanban-col-head">
                    <span>{stage}</span>
                    <span className="kanban-count">{items.length}</span>
                  </div>

                  {items.map((app) => (
                    <article
                      key={app.id}
                      className={`kanban-card ${draggingId === app.id ? 'dragging' : ''}`}
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(app.id);
                        setOpenMenuId(null);
                        e.dataTransfer.setData('text/plain', String(app.id));
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStage(null);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{app.title}</div>
                          <div className="text-muted" style={{ fontSize: 12, marginBottom: 10 }}>{app.company}</div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          style={{ width: 28, height: 28, minHeight: 28 }}
                          aria-label={`Actions for ${app.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(openMenuId === app.id ? null : app.id);
                          }}
                        >
                          <MoreVertical size={15} />
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>{app.match_score}%</span>
                        {app.resume_version && (
                          <span className="mono text-muted" style={{ fontSize: 12 }}>· {app.resume_version}</span>
                        )}
                        {['Interview', 'Offer', 'Rejected'].includes(app.status) && (
                          <StatusBadge status={app.status} />
                        )}
                      </div>

                      {openMenuId === app.id && (
                        <div className="kanban-menu" onClick={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => navigate(`/jobs/${app.job_id}/match`)}>
                            View analysis
                          </button>
                          <button type="button" onClick={() => navigate(`/resume?job=${app.job_id}`)}>
                            View resume
                          </button>
                          <div style={{ borderTop: '1px solid var(--border-default)', margin: '4px 0', padding: '4px 14px 2px', fontSize: 11, color: 'var(--text-muted)' }}>
                            Move to
                          </div>
                          {BOARD_STAGES.filter((s) => s !== app.status).map((s) => (
                            <button key={s} type="button" onClick={() => moveStage(app.id, s)}>
                              → {s}
                            </button>
                          ))}
                          <div style={{ borderTop: '1px solid var(--border-default)', margin: '4px 0' }} />
                          <button type="button" onClick={() => moveStage(app.id, 'Withdrawn')}>
                            Withdraw
                          </button>
                          <button type="button" className="danger" onClick={() => deleteApp(app.id)}>
                            Delete
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Company</th>
                    <th>Work mode</th>
                    <th>ATS Match</th>
                    <th>Stage</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((app) => (
                    <tr key={app.id}>
                      <td style={{ fontWeight: 600 }}>{app.title}</td>
                      <td>{app.company}</td>
                      <td><span className="tag">{app.work_mode}</span></td>
                      <td className="mono" style={{ fontWeight: 600 }}>{app.match_score}%</td>
                      <td>
                        <select
                          className="select"
                          style={{ minHeight: 34, padding: '4px 8px', width: 'auto' }}
                          value={app.status}
                          onChange={(e) => moveStage(app.id, e.target.value)}
                        >
                          {ALL_STAGES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button type="button" className="btn btn-danger-text btn-sm" onClick={() => deleteApp(app.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ImportJobModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(job) => {
          setImportOpen(false);
          showToast('Job imported! Opening match analysis.');
          navigate(`/jobs/${job.id}/match`);
        }}
      />
    </div>
  );
}

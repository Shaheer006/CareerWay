import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CountdownTimer from '../components/CountdownTimer.jsx';
import ImportJobModal from '../components/ImportJobModal.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [claims, setClaims] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [importOpen, setImportOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest('/profile'),
      apiRequest('/jobs?sort=best_match'),
      apiRequest('/applications'),
      apiRequest('/bounties/claims/me'),
      apiRequest('/resumes'),
    ])
      .then(([p, j, a, c, r]) => {
        setProfile(p);
        setJobs((j.jobs || []).slice(0, 3));
        setApps(a.applications || []);
        setClaims(c.claims || []);
        setResumes(r.resumes || []);
      })
      .catch((err) => showToast(err.message))
      .finally(() => setLoading(false));
  }, [showToast]);

  const activeApps = apps.filter((a) => !['Rejected', 'Withdrawn'].includes(a.status));
  const interviews = apps.filter((a) => a.status === 'Interview').length;
  const activeClaims = claims.filter((c) => ['claimed', 'submitted', 'under_review', 'changes_requested'].includes(c.status));
  const primaryClaim = activeClaims[0] || null;
  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Welcome back, {firstName}</h1>
            <p>
              You have {interviews} {interviews === 1 ? 'interview' : 'interviews'} in progress and {activeClaims.length} active {activeClaims.length === 1 ? 'bounty' : 'bounties'}.
            </p>
          </div>
          <div className="header-actions-row">
            <Link to="/jobs" className="btn btn-outline">Browse jobs</Link>
            <button type="button" className="btn btn-primary" onClick={() => setImportOpen(true)}>
              Add a job
            </button>
          </div>
        </div>

        <div className="grid-4" style={{ marginBottom: 28 }}>
          <div className="card kpi-card">
            <span className="kpi-label">Active applications</span>
            <span className="kpi-value">{activeApps.length}</span>
          </div>
          <div className="card kpi-card">
            <span className="kpi-label">Claimed bounties</span>
            <span className="kpi-value">{activeClaims.length}</span>
          </div>
          <div className="card kpi-card">
            <span className="kpi-label">Verified badges</span>
            <span className="kpi-value">{profile?.verified_badges?.length || 0}</span>
          </div>
          <div className="card kpi-card">
            <span className="kpi-label">Profile strength</span>
            <span className="kpi-value">{profile?.profile_strength || 0}%</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${profile?.profile_strength || 0}%` }} />
            </div>
          </div>
        </div>

        <div className="sidebar-right-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <section>
              <h2 style={{ marginBottom: 14 }}>Recommended for you</h2>
              {loading ? (
                <div className="card text-muted">Loading recommendations…</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {jobs.map((job) => (
                    <article
                      key={job.id}
                      className="card"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 20,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <h3 style={{ marginBottom: 4 }}>{job.title}</h3>
                        <p className="text-muted" style={{ fontSize: 13, marginBottom: 10 }}>
                          {job.company} · {job.location.split(',')[0]}
                        </p>
                        <div className="tag-row">
                          <span className="tag">{job.work_mode}</span>
                          {job.salary && <span className="tag mono">{job.salary}</span>}
                        </div>
                      </div>

                      <div style={{ minWidth: 170, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                        <div>
                          <span className="mono" style={{ fontSize: 20, fontWeight: 700 }}>{job.match_score ?? 0}%</span>{' '}
                          <span className="text-muted" style={{ fontSize: 12 }}>ATS</span>
                        </div>
                        <div className="progress-track" style={{ width: 150 }}>
                          <div className="progress-fill" style={{ width: `${job.match_score ?? 0}%` }} />
                        </div>
                        <Link to={`/jobs/${job.id}/match`} className="btn btn-outline btn-sm">
                          View analysis
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ margin: 0 }}>Recent applications</h2>
                <Link to="/tracker" className="text-secondary" style={{ fontSize: 13, textDecoration: 'underline' }}>
                  Open tracker →
                </Link>
              </div>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {apps.length === 0 ? (
                  <div style={{ padding: 28 }} className="text-muted">
                    No applications yet. Save a role from the <Link to="/jobs" className="text-teal">Job feed</Link>.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Role</th>
                          <th>Company</th>
                          <th>Status</th>
                          <th>Match</th>
                        </tr>
                      </thead>
                      <tbody>
                        {apps.slice(0, 5).map((app) => (
                          <tr key={app.id}>
                            <td style={{ fontWeight: 500 }}>
                              <Link to={`/jobs/${app.job_id}/match`}>{app.title}</Link>
                            </td>
                            <td className="text-secondary">{app.company}</td>
                            <td><StatusBadge status={app.status} /></td>
                            <td className="mono text-muted">{app.match_score}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <h3 style={{ marginBottom: 14 }}>Next steps</h3>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
                <li>
                  <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" readOnly checked={(profile?.skills_list?.length || 0) >= 5} />
                    <span>Add technical skills to profile</span>
                  </Link>
                </li>
                <li>
                  <Link to="/bounties" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" readOnly checked={(profile?.verified_badges?.length || 0) > 0} />
                    <span>Complete active coding bounty</span>
                  </Link>
                </li>
                <li>
                  <Link to="/resume" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" readOnly checked={resumes.length > 0} />
                    <span>Generate tailored ATS resume</span>
                  </Link>
                </li>
              </ul>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 10 }}>Active bounty</h3>
              {primaryClaim ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{primaryClaim.title}</div>
                  <div className="tag-row">
                    <span className="tag">{primaryClaim.technology}</span>
                    <span className="tag mono">{primaryClaim.points} pts</span>
                  </div>
                  <CountdownTimer expiresAt={primaryClaim.expires_at} suffix="left" />
                  <Link to={`/bounties/${primaryClaim.bounty_id}`} className="btn btn-primary" style={{ width: '100%' }}>
                    Open submission
                  </Link>
                </div>
              ) : (
                <div>
                  <p className="text-muted" style={{ fontSize: 13, marginBottom: 14 }}>
                    No active bounty claim. Claim a coding challenge to earn a GitHub-verified badge.
                  </p>
                  <Link to="/bounties" className="btn btn-outline" style={{ width: '100%' }}>
                    Browse bounties
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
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

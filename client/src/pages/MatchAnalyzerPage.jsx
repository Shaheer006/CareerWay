import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import SkillTag from '../components/SkillTag.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CountdownTimer from '../components/CountdownTimer.jsx';

const STAGES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];

export default function MatchAnalyzerPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [reqOpen, setReqOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/jobs/${id}/match`);
      setData(res);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleClaim = async (bountyId) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (user.role !== 'candidate') {
      showToast('Switch to a Candidate account to claim bounties.');
      return;
    }
    try {
      await apiRequest(`/bounties/${bountyId}/claim`, { method: 'POST' });
      showToast('Bounty claimed! 48-hour reservation started.');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: { job_id: Number(id), status: newStatus },
      });
      showToast(`Application status updated to ${newStatus}.`);
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDownloadResume = async (resume) => {
    try {
      const blob = await apiRequest(`/resumes/${resume.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resume.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      showToast(err.message);
    }
  };

  if (loading) {
    return (
      <div className="page-main">
        <div className="container"><div className="empty-state">Analyzing role match…</div></div>
      </div>
    );
  }

  if (!data?.job) {
    return (
      <div className="page-main">
        <div className="container">
          <div className="empty-state">
            Job not found. <Link to="/jobs" className="text-teal">Back to Job feed</Link>
          </div>
        </div>
      </div>
    );
  }

  const { job, analysis, recommended_bounties: bounties, application, resumes } = data;

  return (
    <div className="page-main">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/jobs">Jobs</Link>
          <span>/</span>
          <span>{job.title}</span>
          <span>/</span>
          <span className="current">Match analysis</span>
        </nav>

        <section
          className="card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
            flexWrap: 'wrap',
            marginBottom: 20,
          }}
        >
          <div>
            <h1 style={{ fontSize: 28, marginBottom: 6 }}>{job.title}</h1>
            <p className="text-muted" style={{ marginBottom: 12 }}>
              {job.company} · {job.location}
            </p>
            <div className="tag-row">
              <span className="tag">{job.work_mode}</span>
              <span className="tag">{job.experience_level}</span>
              {job.salary && <span className="tag mono">{job.salary}</span>}
              {application && <StatusBadge status={application.status} />}
            </div>
          </div>

          <div className="header-actions-row">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setReqOpen(true);
                setTimeout(() => document.getElementById('job-req-section')?.scrollIntoView({ behavior: 'smooth' }), 40);
              }}
            >
              View job
            </button>
            <Link to={`/resume?job=${job.id}`} className="btn btn-primary">
              Generate tailored resume
            </Link>
          </div>
        </section>

        <div className="sidebar-right-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
                <span className="mono" style={{ fontSize: 44, fontWeight: 700, lineHeight: 1 }}>
                  {analysis.score}%
                </span>
                <span className="text-muted" style={{ fontSize: 15 }}>ATS match score</span>
              </div>
              <div className="progress-track" style={{ marginBottom: 14 }}>
                <div className="progress-fill" style={{ width: `${analysis.score}%` }} />
              </div>
              <p style={{ fontWeight: 600, marginBottom: 6 }}>
                {user
                  ? `You match ${analysis.matched_count} of ${analysis.required_count} required skills`
                  : 'Sign in to calculate your personalized ATS match score'}
              </p>
              <p className="mono text-muted" style={{ fontSize: 12, margin: 0 }}>
                Skills {analysis.matched_count}/{analysis.required_count} · Experience {analysis.experience_match}/1 · Education {analysis.education_match}/1
              </p>
            </section>

            <section className="card">
              <div className="grid-2" style={{ gap: 28 }}>
                <div>
                  <h3 style={{ marginBottom: 12 }}>Matched skills</h3>
                  {analysis.matched.length === 0 ? (
                    <p className="text-muted" style={{ fontSize: 13 }}>No matched skills yet.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {analysis.matched.map((item) => (
                        <li
                          key={item.skill}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 0',
                            borderBottom: '1px solid var(--border-default)',
                            fontSize: 14,
                          }}
                        >
                          <span>{item.skill}</span>
                          {item.verified && <SkillTag label="Verified" variant="verified" />}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 style={{ marginBottom: 12 }}>Skill gaps</h3>
                  {analysis.gaps.length === 0 ? (
                    <p className="text-teal" style={{ fontSize: 14 }}>All required skills matched!</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {analysis.gaps.map((gap) => (
                        <li
                          key={gap.skill}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '10px 0',
                            borderBottom: '1px solid var(--border-default)',
                            fontSize: 14,
                          }}
                        >
                          <span>{gap.skill}</span>
                          <SkillTag
                            label={gap.priority}
                            variant={gap.priority === 'High' ? 'high' : 'medium'}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            <section id="job-req-section" className="card" style={{ scrollMarginTop: 84 }}>
              <button
                type="button"
                onClick={() => setReqOpen((v) => !v)}
                style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
              >
                <h3 style={{ margin: 0 }}>Job requirements</h3>
                {reqOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {reqOpen && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-default)' }}>
                  <p className="text-secondary" style={{ marginBottom: 12 }}>{job.description}</p>
                  <div className="tag-row">
                    {job.skills_list.map((s) => (
                      <span key={s} className="tag">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <h3 style={{ marginBottom: 14 }}>Close your gaps</h3>
              {bounties.length === 0 ? (
                <p className="text-muted" style={{ fontSize: 13 }}>
                  No linked bounties right now. <Link to="/bounties" className="text-teal">Explore all bounties</Link>.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {bounties.map((b) => (
                    <div
                      key={b.id}
                      style={{
                        border: '1px solid var(--border-default)',
                        borderRadius: 2,
                        padding: 14,
                        background: 'var(--bg-subtle)',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{b.title}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                        <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{b.points} pts</span>
                        {b.claim && ['claimed', 'submitted'].includes(b.claim.status) && (
                          <CountdownTimer expiresAt={b.claim.expires_at} />
                        )}
                      </div>

                      {b.claim ? (
                        b.claim.status === 'under_review' || b.claim.status === 'approved' ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <StatusBadge status={b.claim.status} />
                            <Link to={`/bounties/${b.id}`} className="text-secondary" style={{ fontSize: 12, textDecoration: 'underline' }}>
                              Details
                            </Link>
                          </div>
                        ) : (
                          <Link to={`/bounties/${b.id}`} className="btn btn-outline btn-sm">
                            Open submission
                          </Link>
                        )
                      ) : (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleClaim(b.id)}>
                          Claim bounty
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Resume history</h3>
              {resumes.length === 0 ? (
                <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                  No tailored resume for this role yet.
                </p>
              ) : (
                resumes.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 0',
                      borderTop: '1px solid var(--border-default)',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{r.filename}</div>
                      <div className="mono text-muted" style={{ fontSize: 11 }}>{r.created_at.slice(0, 10)}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '0 6px' }}
                      onClick={() => handleDownloadResume(r)}
                    >
                      Download
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="card">
              <label htmlFor="match-app-status" style={{ display: 'block', fontWeight: 600, fontSize: 15, marginBottom: 10 }}>
                Application status
              </label>
              <select
                id="match-app-status"
                className="select"
                value={application?.status || ''}
                onChange={(e) => {
                  if (e.target.value) handleStatusChange(e.target.value);
                }}
              >
                <option value="" disabled>Not saved yet</option>
                {STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

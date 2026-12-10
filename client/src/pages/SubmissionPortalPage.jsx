import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Check } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CountdownTimer from '../components/CountdownTimer.jsx';

export default function SubmissionPortalPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bounty, setBounty] = useState(null);
  const [claim, setClaim] = useState(null);
  const [checkedCriteria, setCheckedCriteria] = useState({});
  const [githubUrl, setGithubUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/bounties/${id}`);
      setBounty(res.bounty);
      setClaim(res.claim);
      if (res.claim) {
        setGithubUrl(res.claim.github_url || '');
        setNotes(res.claim.notes || '');
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleClaim = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (user.role !== 'candidate') {
      showToast('Switch to a Candidate account to claim bounties.');
      return;
    }
    try {
      await apiRequest(`/bounties/${id}/claim`, { method: 'POST' });
      showToast('Bounty claimed! 48-hour reservation started.');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!confirmed) {
      setError('Please confirm this submission is your own work.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/bounties/claims/${claim.id}/submit`, {
        method: 'POST',
        body: { github_url: githubUrl, notes },
      });
      showToast('Submission sent for recruiter review!');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async () => {
    if (!claim) return;
    try {
      await apiRequest(`/bounties/claims/${claim.id}`, { method: 'DELETE' });
      showToast('Bounty claim released.');
      navigate('/bounties');
    } catch (err) {
      showToast(err.message);
    }
  };

  if (loading) {
    return (
      <div className="page-main">
        <div className="container"><div className="empty-state">Loading submission portal…</div></div>
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="page-main">
        <div className="container">
          <div className="empty-state">Bounty not found. <Link to="/bounties" className="text-teal">Back to Bounties</Link></div>
        </div>
      </div>
    );
  }

  const completedSteps = !claim
    ? 0
    : claim.status === 'claimed'
      ? 1
      : ['submitted', 'under_review', 'changes_requested'].includes(claim.status)
        ? 2
        : claim.status === 'approved'
          ? 4
          : 1;

  const canSubmit = claim && ['claimed', 'changes_requested'].includes(claim.status);

  return (
    <div className="page-main">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/bounties">Bounties</Link>
          <span>/</span>
          <span className="current">{bounty.title}</span>
        </nav>

        <div className="sidebar-right-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="card">
              <h1 style={{ fontSize: 26, marginBottom: 10 }}>{bounty.title}</h1>
              <div className="tag-row" style={{ marginBottom: 16 }}>
                <span className="tag">{bounty.technology}</span>
                <span className="tag">{bounty.difficulty}</span>
                <span className="tag mono">{bounty.points} pts</span>
              </div>
              <p className="text-secondary" style={{ marginBottom: 20 }}>{bounty.description}</p>

              <h3 style={{ marginBottom: 12 }}>Acceptance criteria</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(bounty.acceptance_criteria || []).map((item, idx) => (
                  <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={
                        Boolean(checkedCriteria[idx]) ||
                        ['submitted', 'under_review', 'approved'].includes(claim?.status)
                      }
                      onChange={() => setCheckedCriteria((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="card">
              <h2 style={{ marginBottom: 16 }}>Submit your work</h2>
              {!claim ? (
                <div>
                  <p className="text-muted" style={{ marginBottom: 16 }}>
                    Claim this bounty to start your 48-hour reservation window and unlock the submission form.
                  </p>
                  <button type="button" className="btn btn-primary" onClick={handleClaim}>
                    Claim bounty
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="field">
                    <label htmlFor="sub-github">GitHub pull request or repository link</label>
                    <input
                      id="sub-github"
                      className="input mono"
                      type="url"
                      required
                      disabled={!canSubmit}
                      placeholder="https://github.com/username/repo/pull/14"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="sub-notes">Implementation notes</label>
                    <textarea
                      id="sub-notes"
                      className="textarea"
                      disabled={!canSubmit}
                      placeholder="Summarize what you built and how to verify it."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  {canSubmit && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, fontSize: 14, cursor: 'pointer' }}>
                      <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                      <span>I confirm this is my own work</span>
                    </label>
                  )}

                  {error && (
                    <div className="field-error" role="alert" style={{ marginBottom: 14 }}>
                      <AlertCircle size={15} /> {error}
                    </div>
                  )}

                  {canSubmit ? (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Submitting…' : 'Submit for review'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-teal" style={{ fontSize: 14, margin: 0 }}>
                      Your pull request is recorded ({claim.status.replace('_', ' ')}).
                    </p>
                  )}
                </form>
              )}
            </section>
          </div>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="text-muted" style={{ fontSize: 13, marginBottom: 6 }}>Time remaining</div>
              {claim ? (
                <>
                  <CountdownTimer expiresAt={claim.expires_at} large />
                  <div className="text-muted" style={{ fontSize: 12, marginTop: 4, paddingBottom: 14, borderBottom: '1px solid var(--border-default)' }}>
                    {claim.status === 'approved' ? 'Bounty completed and verified' : 'Your claim expires in 48 hours'}
                  </div>
                </>
              ) : (
                <>
                  <div className="mono text-amber" style={{ fontSize: 28, fontWeight: 700 }}>48h window</div>
                  <div className="text-muted" style={{ fontSize: 12, marginTop: 4, paddingBottom: 14, borderBottom: '1px solid var(--border-default)' }}>
                    Timer starts once you claim this bounty
                  </div>
                </>
              )}

              <ul style={{ listStyle: 'none', padding: '14px 0', margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {['Claimed', 'Submitted', 'Under review', 'Approved'].map((label, idx) => {
                  const done = completedSteps > idx;
                  const current = completedSteps === 2 && idx === 2;
                  return (
                    <li key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 2,
                          display: 'inline-grid',
                          placeItems: 'center',
                          background: done ? 'var(--text-primary)' : 'transparent',
                          color: done ? 'var(--bg-card)' : 'var(--teal)',
                          border: `1.5px solid ${done ? 'var(--text-primary)' : current ? 'var(--teal)' : 'var(--border-input)'}`,
                        }}
                      >
                        {done && <Check size={12} />}
                        {!done && current && (
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--teal)' }} />
                        )}
                      </span>
                      <span className={done || current ? '' : 'text-muted'} style={{ fontWeight: done || current ? 600 : 400 }}>
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {claim && claim.status !== 'approved' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, minHeight: 'auto', color: 'var(--text-secondary)' }}
                  onClick={handleRelease}
                >
                  Release this bounty
                </button>
              )}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 12 }}>Status log</h3>
              {claim?.status_log?.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {claim.status_log.map((entry, idx) => (
                    <div key={idx}>
                      <div className="mono text-muted" style={{ fontSize: 11 }}>{entry.time}</div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{entry.label}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                  Claim this bounty to begin tracking activity.
                </p>
              )}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 10 }}>Reviewer feedback</h3>
              {claim?.score ? (
                <div>
                  <div className="mono" style={{ fontWeight: 700, marginBottom: 6 }}>
                    Score: {claim.score}/5
                  </div>
                  <p className="text-secondary" style={{ fontSize: 13, margin: 0 }}>
                    {claim.feedback}
                  </p>
                </div>
              ) : (
                <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                  Feedback and your 1–5 rubric score will appear here once a recruiter reviews your PR.
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

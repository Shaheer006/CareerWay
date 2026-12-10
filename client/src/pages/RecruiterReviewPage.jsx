import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ExternalLink } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

function initials(name = '') {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('');
}

export default function RecruiterReviewPage() {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') === 'post' ? 'post' : 'queue';
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [counts, setCounts] = useState({ pending: 0, approved: 0, changes_requested: 0 });
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [score, setScore] = useState(4);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Post job + linked bounty form
  const [postForm, setPostForm] = useState({
    title: '',
    company: 'Techlogix',
    location: 'Lahore, Pakistan',
    work_mode: 'Hybrid',
    experience_level: 'Internship',
    salary: 'PKR 80k–120k',
    skills: 'React,TypeScript,Jest',
    description: '',
    attach_bounty: true,
    bounty_title: '',
    bounty_technology: 'TypeScript',
    bounty_difficulty: 'Intermediate',
    bounty_points: 75,
  });

  const loadQueue = useCallback(async () => {
    try {
      const q = new URLSearchParams({ search, status: statusFilter });
      const res = await apiRequest(`/review/queue?${q.toString()}`);
      setCounts(res.counts || { pending: 0, approved: 0, changes_requested: 0 });
      const list = res.items || [];
      setItems(list);
      if (list.length > 0 && !list.some((i) => i.id === selectedId)) {
        setSelectedId(list[0].id);
        setScore(list[0].score || 4);
        setFeedback(list[0].feedback || '');
      }
    } catch (err) {
      showToast(err.message);
    }
  }, [search, statusFilter, selectedId, showToast]);

  useEffect(() => {
    if (activeTab === 'queue') loadQueue();
  }, [activeTab, loadQueue]);

  const selected = items.find((i) => i.id === selectedId) || items[0] || null;

  const submitReview = async (decision) => {
    if (!selected) return;
    if (feedback.trim().length < 3) {
      showToast('Please enter brief feedback before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/review/${selected.id}`, {
        method: 'POST',
        body: { score, decision, feedback },
      });
      showToast(decision === 'approved' ? 'Submission approved! Verified badge awarded.' : 'Changes requested.');
      loadQueue();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/review/post-job', { method: 'POST', body: postForm });
      showToast('Job posting published (with linked screening bounty).');
      setPostForm((prev) => ({ ...prev, title: '', description: '', bounty_title: '' }));
      setParams({});
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>{activeTab === 'post' ? 'Post job and bounty' : 'Review queue'}</h1>
          </div>
          {activeTab === 'queue' && (
            <div className="tag-row">
              <span className="tag tag-pending">Pending {counts.pending}</span>
              <span className="tag tag-approved">Approved {counts.approved}</span>
              <span className="tag">Needs changes {counts.changes_requested}</span>
            </div>
          )}
        </div>

        {activeTab === 'post' ? (
          <form className="card" style={{ maxWidth: 740 }} onSubmit={handlePostJob}>
            <h2 style={{ marginBottom: 16 }}>Create a job listing</h2>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="pj-title">Job title</label>
                <input id="pj-title" className="input" required value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} placeholder="Frontend Developer Intern" />
              </div>
              <div className="field">
                <label htmlFor="pj-company">Company</label>
                <input id="pj-company" className="input" required value={postForm.company} onChange={(e) => setPostForm({ ...postForm, company: e.target.value })} />
              </div>
            </div>
            <div className="grid-3">
              <div className="field">
                <label htmlFor="pj-loc">Location</label>
                <input id="pj-loc" className="input" value={postForm.location} onChange={(e) => setPostForm({ ...postForm, location: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="pj-mode">Work mode</label>
                <select id="pj-mode" className="select" value={postForm.work_mode} onChange={(e) => setPostForm({ ...postForm, work_mode: e.target.value })}>
                  <option>Hybrid</option><option>Remote</option><option>On-site</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="pj-salary">Salary range</label>
                <input id="pj-salary" className="input mono" value={postForm.salary} onChange={(e) => setPostForm({ ...postForm, salary: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="pj-skills">Required skills (comma-separated)</label>
              <input id="pj-skills" className="input" value={postForm.skills} onChange={(e) => setPostForm({ ...postForm, skills: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="pj-desc">Job description</label>
              <textarea id="pj-desc" className="textarea" required minLength={10} value={postForm.description} onChange={(e) => setPostForm({ ...postForm, description: e.target.value })} placeholder="Describe responsibilities and technical expectations..." />
            </div>

            <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 18, marginTop: 18 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, marginBottom: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={postForm.attach_bounty} onChange={(e) => setPostForm({ ...postForm, attach_bounty: e.target.checked })} />
                <span>Attach a job-linked screening bounty (routes directly to your review queue)</span>
              </label>

              {postForm.attach_bounty && (
                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="pb-title">Bounty title</label>
                    <input id="pb-title" className="input" value={postForm.bounty_title} onChange={(e) => setPostForm({ ...postForm, bounty_title: e.target.value })} placeholder="Build typed task board" />
                  </div>
                  <div className="field">
                    <label htmlFor="pb-tech">Technology</label>
                    <input id="pb-tech" className="input" value={postForm.bounty_technology} onChange={(e) => setPostForm({ ...postForm, bounty_technology: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="pb-pts">Points</label>
                    <input id="pb-pts" className="input mono" type="number" min={10} max={200} value={postForm.bounty_points} onChange={(e) => setPostForm({ ...postForm, bounty_points: Number(e.target.value) })} />
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Publishing…' : 'Publish job posting'}
            </button>
          </form>
        ) : (
          <div className="sidebar-left-layout" style={{ gridTemplateColumns: '340px minmax(0, 1fr)' }}>
            <aside className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <input
                  className="input"
                  style={{ minHeight: 38 }}
                  placeholder="Search submissions"
                  aria-label="Search submissions"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="select"
                  style={{ width: 145, flexShrink: 0, minHeight: 38, whiteSpace: 'nowrap' }}
                  aria-label="Filter status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="changes_requested">Needs changes</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {items.length === 0 ? (
                  <p className="text-muted" style={{ fontSize: 13, padding: 12 }}>No submissions match this filter.</p>
                ) : (
                  items.map((item) => {
                    const isSelected = selected?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setScore(item.score || 4);
                          setFeedback(item.feedback || '');
                        }}
                        className={`card ${isSelected ? 'teal-card' : ''}`}
                        style={{ textAlign: 'left', padding: 14, display: 'flex', gap: 12, alignItems: 'flex-start' }}
                      >
                        <span className="avatar-square">{initials(item.candidate_name)}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{item.candidate_name}</div>
                          <div className="text-muted" style={{ fontSize: 12, marginBottom: 8 }}>{item.bounty_title}</div>
                          <StatusBadge status={item.status} />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            <section className="card">
              {!selected ? (
                <div className="empty-state">Select a submission from the queue to review.</div>
              ) : (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                    <span className="avatar-square lg">{initials(selected.candidate_name)}</span>
                    <div>
                      <h2 style={{ marginBottom: 2 }}>{selected.candidate_name}</h2>
                      <div className="mono text-muted" style={{ fontSize: 12 }}>
                        {selected.candidate_university || 'University Candidate'} · {selected.candidate_badges_count} verified badges · {selected.candidate_points} pts
                      </div>
                    </div>
                  </div>

                  <h3 style={{ marginBottom: 14 }}>{selected.bounty_title}</h3>

                  <div style={{ marginBottom: 20 }}>
                    <div className="text-muted" style={{ fontSize: 13, marginBottom: 8 }}>Acceptance criteria</div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
                      {(selected.acceptance_criteria || []).map((c, idx) => (
                        <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Check size={14} className="text-teal" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ marginBottom: 20 }}>
                    <div className="text-muted" style={{ fontSize: 13, marginBottom: 8 }}>GitHub pull request</div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 14px',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 2,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="mono" style={{ fontSize: 13, wordBreak: 'break-all' }}>
                        {selected.github_url.replace(/^https?:\/\//, '')}
                      </span>
                      <a
                        href={selected.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        Open on GitHub <ExternalLink size={13} />
                      </a>
                    </div>
                  </div>

                  <div style={{ marginBottom: 20 }}>
                    <div className="text-muted" style={{ fontSize: 13, marginBottom: 8 }}>Candidate implementation notes</div>
                    <div
                      style={{
                        padding: '12px 14px',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 2,
                        fontSize: 14,
                      }}
                    >
                      {selected.notes || 'No implementation notes provided.'}
                    </div>
                  </div>

                  <div className="field">
                    <label>Score (1–5)</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setScore(n)}
                          className={`btn mono ${score === n ? 'btn-primary' : 'btn-subtle'}`}
                          style={{ width: 44, padding: 0 }}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="review-fb">Feedback</label>
                    <textarea
                      id="review-fb"
                      className="textarea"
                      placeholder="Write feedback for the candidate..."
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="button" className="btn btn-primary" disabled={submitting} onClick={() => submitReview('approved')}>
                      Approve
                    </button>
                    <button type="button" className="btn btn-outline" disabled={submitting} onClick={() => submitReview('changes_requested')}>
                      Request changes
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

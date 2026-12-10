import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CountdownTimer from '../components/CountdownTimer.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const PAGE_SIZE = 9;

export default function BountyDirectoryPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bounties, setBounties] = useState([]);
  const [recommendedIds, setRecommendedIds] = useState([]);
  const [claims, setClaims] = useState([]);
  const [search, setSearch] = useState('');
  const [technology, setTechnology] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [postedBy, setPostedBy] = useState('All');
  const [sort, setSort] = useState('points');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        technology,
        difficulty,
        posted_by: postedBy === 'All' ? '' : postedBy,
        sort,
      });
      const bRes = await apiRequest(`/bounties?${params.toString()}`);
      setBounties(bRes.bounties || []);
      setRecommendedIds(bRes.recommended_ids || []);
      setPage(1);

      if (user) {
        const cRes = await apiRequest('/bounties/claims/me');
        setClaims(cRes.claims || []);
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, technology, difficulty, postedBy, sort, user, showToast]);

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
      showToast('Bounty claimed! 48-hour timer started.');
      navigate(`/bounties/${bountyId}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const recommended = recommendedIds.length > 0
    ? recommendedIds.map((id) => bounties.find((b) => b.id === id)).filter(Boolean)
    : bounties.slice(0, 3);
  const activeClaims = claims.filter((c) => ['claimed', 'submitted', 'under_review', 'changes_requested'].includes(c.status));
  const totalPages = Math.max(1, Math.ceil(bounties.length / PAGE_SIZE));
  const paginated = bounties.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Bounties</h1>
            <p>Complete real engineering tasks, submit your GitHub PR, and earn verified skill badges.</p>
          </div>
        </div>

        {recommended.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 18, marginBottom: 14 }}>Recommended for your skill gaps</h2>
            <div className="grid-3">
              {recommended.map((b) => (
                <article key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="tag-row">
                    <span className="tag">{b.technology}</span>
                    <span className="tag">{b.difficulty}</span>
                  </div>
                  <h3 style={{ margin: 0 }}>{b.title}</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontWeight: 700, fontSize: 15 }}>{b.points} pts</span>
                    <span className="text-muted" style={{ fontSize: 12 }}>Posted by {b.posted_by}</span>
                  </div>
                  <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                    {b.user_claim ? (
                      <Link to={`/bounties/${b.id}`} className="btn btn-outline btn-sm">
                        Open submission
                      </Link>
                    ) : (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleClaim(b.id)}>
                        Claim bounty
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 24,
            padding: 14,
          }}
        >
          <input
            className="input"
            style={{ width: 200, minHeight: 38 }}
            placeholder="Search bounties"
            aria-label="Search bounties"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 150, minHeight: 38 }}
            aria-label="Filter by technology"
            value={technology}
            onChange={(e) => setTechnology(e.target.value)}
          >
            <option value="">Technology</option>
            {['TypeScript', 'React', 'Node.js', 'SQL', 'Python', 'HTML/CSS', 'Jest', 'REST API', 'Redux', 'Next.js', 'Git', 'Java', 'Flutter'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="text-muted" style={{ fontSize: 13 }}>Difficulty</span>
            {['Beginner', 'Intermediate', 'Advanced'].map((d) => (
              <button
                key={d}
                type="button"
                className={`btn btn-sm ${difficulty === d ? 'btn-outline' : 'btn-subtle'}`}
                style={difficulty === d ? { borderColor: 'var(--teal)', color: 'var(--teal)' } : undefined}
                onClick={() => setDifficulty(difficulty === d ? '' : d)}
              >
                {d}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="text-muted" style={{ fontSize: 13 }}>Posted by</span>
            {['All', 'Admin', 'Recruiters'].map((p) => (
              <button
                key={p}
                type="button"
                className={`btn btn-sm ${postedBy === p ? 'btn-outline' : 'btn-subtle'}`}
                style={postedBy === p ? { borderColor: 'var(--teal)', color: 'var(--teal)' } : undefined}
                onClick={() => setPostedBy(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <select
            className="select"
            style={{ width: 'auto', minHeight: 38, marginLeft: 'auto' }}
            aria-label="Sort bounties"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="points">Most points</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        <div className="sidebar-right-layout">
          <div>
            {loading ? (
              <div className="empty-state">Loading bounties…</div>
            ) : paginated.length === 0 ? (
              <div className="empty-state">No bounties match these filters.</div>
            ) : (
              <>
                <div className="grid-3">
                  {paginated.map((b) => (
                    <article key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="tag-row">
                        <span className="tag">{b.technology}</span>
                        <span className="tag">{b.difficulty}</span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: 15 }}>{b.title}</h3>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono" style={{ fontWeight: 700, fontSize: 14 }}>{b.points} pts</span>
                        <span className="text-muted" style={{ fontSize: 12 }}>Posted by {b.posted_by}</span>
                      </div>
                      <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                        {b.user_claim ? (
                          <Link to={`/bounties/${b.id}`} className="btn btn-outline btn-sm">
                            {b.user_claim.status === 'approved' ? 'View proof' : 'Open submission'}
                          </Link>
                        ) : (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleClaim(b.id)}>
                            Claim bounty
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav className="pagination" aria-label="Bounty pagination">
                    <button type="button" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                      ‹ Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                      <button key={n} type="button" className={n === page ? 'active' : ''} onClick={() => setPage(n)}>
                        {n}
                      </button>
                    ))}
                    <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                      Next ›
                    </button>
                  </nav>
                )}
              </>
            )}
          </div>

          <aside className="card">
            <h3 style={{ marginBottom: 14 }}>My active claims</h3>
            {!user ? (
              <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                <Link to="/auth" className="text-teal">Sign in</Link> to claim bounties and track your 48-hour timers.
              </p>
            ) : activeClaims.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                No active claims yet. Claim a bounty to start building verified proof.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {activeClaims.map((c, idx) => (
                  <div
                    key={c.id}
                    style={{
                      paddingBottom: idx === activeClaims.length - 1 ? 0 : 14,
                      borderBottom: idx === activeClaims.length - 1 ? 'none' : '1px solid var(--border-default)',
                    }}
                  >
                    <Link to={`/bounties/${c.bounty_id}`} style={{ fontWeight: 600, fontSize: 14, display: 'block', marginBottom: 4 }}>
                      {c.title}
                    </Link>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <CountdownTimer expiresAt={c.expires_at} suffix="left" />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

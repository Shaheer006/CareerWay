import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import SkillTag from '../components/SkillTag.jsx';
import Footer from '../components/Footer.jsx';

export default function LeaderboardPage() {
  const [search, setSearch] = useState('');
  const [technology, setTechnology] = useState('');
  const [period, setPeriod] = useState('month');
  const [data, setData] = useState({ leaderboard: [], top3: [], active_this_week: [], technologies: [], total: 0, total_all: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ search, technology, period });
    apiRequest(`/leaderboard?${params.toString()}`)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, technology, period]);

  const top3 = data.top3 || data.leaderboard.slice(0, 3);
  const isSearching = search.trim().length > 0;

  return (
    <div>
      <div className="page-main">
        <div className="container">
          <div className="page-header">
            <div>
              <h1>Talent leaderboard</h1>
              <p>Ranked by verified reputation points from approved GitHub bounties.</p>
            </div>
          </div>

          <div
            className="card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 24,
              padding: 16,
            }}
          >
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1 }}>
              <input
                className="input"
                style={{ maxWidth: 280 }}
                placeholder="Search candidates"
                aria-label="Search candidates"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="select"
                style={{ maxWidth: 220 }}
                aria-label="Filter by technology"
                value={technology}
                onChange={(e) => setTechnology(e.target.value)}
              >
                <option value="">All technologies</option>
                {data.technologies.map((tech) => (
                  <option key={tech} value={tech}>{tech}</option>
                ))}
              </select>
            </div>

            <div className="segmented" role="group" aria-label="Leaderboard timeframe">
              <button
                type="button"
                className={period === 'month' ? 'active' : ''}
                onClick={() => setPeriod('month')}
              >
                This month
              </button>
              <button
                type="button"
                className={period === 'all' ? 'active' : ''}
                onClick={() => setPeriod('all')}
              >
                All time
              </button>
            </div>
          </div>

          {!isSearching && top3.length > 0 && (
            <div className="grid-3" style={{ marginBottom: 24 }}>
              {top3.map((person, index) => (
                <article
                  key={person.id}
                  className={`card ${index === 0 ? 'active-card' : ''}`}
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: 20, fontWeight: 700 }}>#{person.rank}</span>
                    <span className="tag">{person.badges_count} badges</span>
                  </div>
                  <div>
                    <h3 style={{ marginBottom: 2 }}>{person.name}</h3>
                    <div className="text-muted" style={{ fontSize: 13 }}>{person.university}</div>
                  </div>
                  <div className="tag-row">
                    {person.verified_skills.slice(0, 2).map((s) => (
                      <SkillTag key={s} label={s} variant="verified" />
                    ))}
                  </div>
                  <div
                    className="mono"
                    style={{
                      borderTop: '1px solid var(--border-default)',
                      paddingTop: 12,
                      marginTop: 'auto',
                      fontSize: 20,
                      fontWeight: 700,
                    }}
                  >
                    {person.points.toLocaleString()} pts
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="sidebar-right-layout">
            <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {loading ? (
                <div style={{ padding: 32 }} className="text-muted">Loading rankings…</div>
              ) : data.leaderboard.length === 0 ? (
                <div style={{ padding: 32 }} className="text-muted">No candidates match this filter.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Candidate</th>
                        <th>Top verified skills</th>
                        <th>Badges</th>
                        <th style={{ textAlign: 'right' }}>Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.leaderboard.map((person) => (
                        <tr key={person.id}>
                          <td className="mono" style={{ fontWeight: 600 }}>{person.rank}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{person.name}</div>
                            <div className="text-muted" style={{ fontSize: 12 }}>{person.university}</div>
                          </td>
                          <td>
                            <div className="tag-row">
                              {person.verified_skills.slice(0, 2).map((s) => (
                                <SkillTag key={s} label={s} variant="verified" />
                              ))}
                            </div>
                          </td>
                          <td className="mono">{person.badges_count}</td>
                          <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                            {person.points.toLocaleString()} pts
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {!loading && data.leaderboard.length > 0 && (
                <div
                  className="text-muted"
                  style={{
                    padding: '12px 16px',
                    borderTop: '1px solid var(--border-default)',
                    fontSize: 13,
                    background: 'var(--bg-subtle)',
                  }}
                >
                  Showing 1–{data.leaderboard.length} of {data.total} candidates
                </div>
              )}
            </section>

            <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card">
                <h3 style={{ marginBottom: 14 }}>Active this week</h3>
                {data.active_this_week.length > 0 ? (
                  data.active_this_week.map((row) => (
                    <div
                      key={row.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '10px 0',
                        borderTop: '1px solid var(--border-default)',
                        fontSize: 14,
                      }}
                    >
                      <span>{row.name}</span>
                      <span className="mono" style={{ fontWeight: 600 }}>+{row.recent_points} pts</span>
                    </div>
                  ))
                ) : (
                  <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                    Approved bounties this week will appear here.
                  </p>
                )}
              </div>

              <div id="how-points-work" className="card" style={{ scrollMarginTop: 84 }}>
                <h3 style={{ marginBottom: 14 }}>How points work</h3>
                {[
                  ['Beginner', 'Small, guided tasks', '25–50 pts'],
                  ['Intermediate', 'Real feature work', '60–75 pts'],
                  ['Advanced', 'Architecture and scale', '100+ pts'],
                ].map(([lvl, desc, pts]) => (
                  <div
                    key={lvl}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      padding: '10px 0',
                      borderTop: '1px solid var(--border-default)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{lvl}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>{desc}</div>
                    </div>
                    <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{pts}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

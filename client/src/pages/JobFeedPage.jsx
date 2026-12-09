import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import JobCard from '../components/JobCard.jsx';
import ImportJobModal from '../components/ImportJobModal.jsx';

const PAGE_SIZE = 6;

export default function JobFeedPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [workModes, setWorkModes] = useState([]);
  const [location, setLocation] = useState('');
  const [levels, setLevels] = useState([]);
  const [skills, setSkills] = useState('');
  const [sort, setSort] = useState('best_match');
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [importOpen, setImportOpen] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        work_mode: workModes.join(','),
        location,
        experience_level: levels.join(','),
        skills,
        sort,
      });
      const res = await apiRequest(`/jobs?${params.toString()}`);
      setJobs(res.jobs || []);
      setTotal(res.total || 0);
      setPage(1);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, workModes, location, levels, skills, sort, showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const clearAll = () => {
    setSearch('');
    setWorkModes([]);
    setLocation('');
    setLevels([]);
    setSkills('');
  };

  const handleSaveJob = async (job) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (user.role !== 'candidate') {
      showToast('Switch to a Candidate account to save jobs to the tracker.');
      return;
    }
    if (job.is_saved) {
      navigate('/tracker');
      return;
    }
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: { job_id: job.id, status: 'Saved' },
      });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, is_saved: true } : j)));
      showToast(`Saved "${job.title}" to your Application Tracker.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const paginated = jobs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Find your next role</h1>
          </div>
          <div className="header-actions-row" style={{ flex: 1, justifyContent: 'flex-end' }}>
            <input
              className="input"
              style={{ maxWidth: 340 }}
              placeholder="Search by role, company or skill"
              aria-label="Search jobs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!user) navigate('/auth');
                else setImportOpen(true);
              }}
            >
              Add a job
            </button>
          </div>
        </div>

        <div className="sidebar-left-layout">
          <aside className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0 }}>Filters</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} style={{ padding: '0 4px', minHeight: 'auto' }}>
                Clear all
              </button>
            </div>

            <div className="field">
              <label>Work mode</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['Remote', 'Hybrid', 'On-site'].map((m) => (
                  <label key={m} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 400, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={workModes.includes(m)}
                      onChange={() => toggleItem(workModes, setWorkModes, m)}
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="filter-loc">Location</label>
              <input
                id="filter-loc"
                className="input"
                placeholder="Lahore, Islamabad, Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="field">
              <label>Experience level</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['Internship', 'Entry', 'Junior'].map((lvl) => (
                  <label key={lvl} style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 400, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={levels.includes(lvl)}
                      onChange={() => toggleItem(levels, setLevels, lvl)}
                    />
                    <span>{lvl}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="filter-skills">Skills</label>
              <input
                id="filter-skills"
                className="input"
                placeholder="React, TypeScript, Node.js"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </div>
          </aside>

          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <h2 style={{ fontSize: 18, margin: 0 }}>{total} jobs match your profile</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label htmlFor="job-sort" className="text-muted" style={{ fontSize: 13 }}>Sort by</label>
                <select
                  id="job-sort"
                  className="select"
                  style={{ width: 'auto', minHeight: 38 }}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="best_match">Best match</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="empty-state">Loading opportunities…</div>
            ) : paginated.length === 0 ? (
              <div className="empty-state">
                No jobs match your filters. Try clearing one or two filters.
              </div>
            ) : (
              <>
                <div className="grid-2">
                  {paginated.map((job) => (
                    <JobCard key={job.id} job={job} onSave={handleSaveJob} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav className="pagination" aria-label="Job feed pagination">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      ‹ Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={n === page ? 'active' : ''}
                        onClick={() => setPage(n)}
                      >
                        {n}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next ›
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>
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

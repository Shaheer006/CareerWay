import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

const SKILL_ALIASES = {
  'git': 'git & github',
  'git & github': 'git & github',
  'jest': 'unit testing (jest)',
  'unit testing (jest)': 'unit testing (jest)',
  'html': 'html/css',
  'css': 'html/css',
  'html/css': 'html/css',
};
const canon = (s) => {
  const k = String(s || '').trim().toLowerCase();
  return SKILL_ALIASES[k] || k;
};

export default function ResumeWorkspacePage() {
  const [params] = useSearchParams();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [template, setTemplate] = useState('Clean Technical (ATS)');
  const [zoom, setZoom] = useState(100);
  const [tailoredSummary, setTailoredSummary] = useState('');
  const [summaryEdited, setSummaryEdited] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [sections, setSections] = useState({
    summary: true,
    skills: true,
    projects: true,
    experience: true,
    education: true,
  });
  const [disabledProofs, setDisabledProofs] = useState({});

  const loadAll = async () => {
    try {
      const [jRes, pRes, rRes] = await Promise.all([
        apiRequest('/jobs'),
        apiRequest('/profile'),
        apiRequest('/resumes'),
      ]);
      const jobList = jRes.jobs || [];
      setJobs(jobList);
      setProfile(pRes);
      setHistory(rRes.resumes || []);

      const qJob = params.get('job');
      if (qJob && jobList.some((j) => String(j.id) === qJob)) {
        setSelectedJobId(qJob);
      } else if (jobList.length > 0 && !selectedJobId) {
        setSelectedJobId(String(jobList[0].id));
      }
    } catch (err) {
      showToast(err.message);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedJob = jobs.find((j) => String(j.id) === String(selectedJobId));
  const verifiedBadges = profile?.verified_badges || [];
  const verifiedCanon = useMemo(() => new Set(verifiedBadges.map(canon)), [verifiedBadges]);
  const verifiedProofs = (profile?.verified_proof || []).slice(0, 4);

  // Build default summary for the selected job unless user edited it
  useEffect(() => {
    if (!profile || !selectedJob || summaryEdited) return;
    const base = profile.about || profile.headline || 'Early-career software engineering student';
    const cleanBase = base.replace(/\.\s*$/, '');
    setTailoredSummary(
      `${cleanBase}. Targeting the ${selectedJob.title} role at ${selectedJob.company} with verified proof of practical engineering work.`
    );
  }, [profile, selectedJob, summaryEdited]);

  const toggleProof = (url) => {
    setDisabledProofs((prev) => ({ ...prev, [url]: !prev[url] }));
  };

  const activeProofs = verifiedProofs.filter((p) => p.github_url && !disabledProofs[p.github_url]);

  // Put skills matching the selected job first
  const jobCanon = useMemo(
    () => new Set((selectedJob?.skills_list || []).map(canon)),
    [selectedJob]
  );

  const orderedSkills = useMemo(() => {
    const all = profile?.skills_list || [];
    const matched = all.filter((s) => jobCanon.has(canon(s)));
    const other = all.filter((s) => !jobCanon.has(canon(s)));
    return [...matched, ...other];
  }, [profile, jobCanon]);

  // Keyword coverage for the selected job
  const reqSkills = selectedJob?.skills_list || [];
  const ownedCanon = new Set((profile?.skills_list || []).map(canon));
  const activeProofCanon = new Set(
    activeProofs.flatMap((p) => String(`${p.technology},${p.skills}`).split(',').map(canon))
  );
  const matchedCount = sections.skills
    ? reqSkills.filter((s) => ownedCanon.has(canon(s)) || activeProofCanon.has(canon(s))).length
    : 0;
  const coverage = reqSkills.length > 0 ? Math.min(100, Math.round((matchedCount / reqSkills.length) * 100)) : 0;

  const currentConfig = {
    sections,
    template,
    tailoredSummary,
    includeProof: activeProofs.length > 0,
    disabledProofUrls: Object.keys(disabledProofs).filter((k) => disabledProofs[k]),
  };

  const handleGenerate = async (saveOnly = false) => {
    if (!selectedJobId) return;
    setGenerating(true);
    try {
      if (saveOnly) {
        await apiRequest('/resumes/generate', {
          method: 'POST',
          body: { job_id: Number(selectedJobId), template, config: currentConfig, save_only: true },
        });
        showToast('Resume version saved to history.');
      } else {
        const blob = await apiRequest('/resumes/generate', {
          method: 'POST',
          body: { job_id: Number(selectedJobId), template, config: currentConfig, save_only: false },
          responseType: 'blob',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CareerWay_${(selectedJob?.company || 'Resume').replace(/\s+/g, '')}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast('Tailored 1-page PDF resume downloaded and saved!');
      }
      const rRes = await apiRequest('/resumes');
      setHistory(rRes.resumes || []);
    } catch (err) {
      showToast(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadSaved = async (item) => {
    try {
      const blob = await apiRequest(`/resumes/${item.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleAttach = async (item) => {
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: { job_id: item.job_id, resume_id: item.id, status: 'Saved', preserve_status: true },
      });
      showToast(`Attached ${item.version_label} to ${item.company} application (stage preserved).`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const isCompact = template === 'Compact Student (ATS)';

  return (
    <div className="page-main">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Tailored resume</h1>
          </div>
          <div className="header-actions-row">
            <select
              className="select"
              style={{ width: 'auto', minWidth: 240 }}
              aria-label="Select target job"
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(e.target.value);
                setSummaryEdited(false);
              }}
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.company}
                </option>
              ))}
            </select>
            <select
              className="select"
              style={{ width: 'auto' }}
              aria-label="Select resume template"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
            >
              <option value="Clean Technical (ATS)">Clean Technical (ATS)</option>
              <option value="Compact Student (ATS)">Compact Student (ATS)</option>
            </select>
            <button type="button" className="btn btn-primary" onClick={() => handleGenerate(false)} disabled={generating}>
              {generating ? 'Generating…' : 'Generate resume'}
            </button>
          </div>
        </div>

        <div className="sidebar-left-layout" style={{ gridTemplateColumns: '320px minmax(0, 1fr)', marginBottom: 24 }}>
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <h3 style={{ marginBottom: 14 }}>Include in resume</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  ['summary', 'Summary'],
                  ['skills', 'Skills'],
                  ['projects', 'Projects'],
                  ['experience', 'Experience'],
                  ['education', 'Education'],
                ].map(([key, label]) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14 }}>
                    <input
                      type="checkbox"
                      checked={sections[key]}
                      onChange={() => setSections((prev) => ({ ...prev, [key]: !prev[key] }))}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {sections.summary && (
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label htmlFor="tailored-summary" style={{ fontWeight: 600, fontSize: 14 }}>Tailored summary</label>
                  {summaryEdited && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 0, minHeight: 'auto', fontSize: 12 }}
                      onClick={() => setSummaryEdited(false)}
                    >
                      Reset
                    </button>
                  )}
                </div>
                <textarea
                  id="tailored-summary"
                  className="textarea"
                  style={{ minHeight: 88, fontSize: 13 }}
                  value={tailoredSummary}
                  onChange={(e) => {
                    setTailoredSummary(e.target.value);
                    setSummaryEdited(true);
                  }}
                />
              </div>
            )}

            <div className="card">
              <h3 style={{ marginBottom: 14 }}>Verified proof</h3>
              {verifiedProofs.length === 0 ? (
                <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>
                  Approved GitHub bounties will appear here as toggleable proof links.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {verifiedProofs.map((proof, idx) => {
                    const active = !disabledProofs[proof.github_url];
                    return (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{proof.technology || proof.title} →</div>
                          <div className="mono text-muted" style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {proof.github_url.replace(/^https?:\/\//, '')}
                          </div>
                        </div>
                        <label className="switch">
                          <input type="checkbox" checked={active} onChange={() => toggleProof(proof.github_url)} />
                          <span className="switch-slider" />
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>Keyword coverage</span>
                <span className="mono" style={{ fontWeight: 700, fontSize: 15 }}>{coverage}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${coverage}%` }} />
              </div>
              {selectedJob && (
                <p className="text-muted" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
                  {matchedCount} of {reqSkills.length} target keywords for {selectedJob.company}
                </p>
              )}
            </div>
          </aside>

          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
              <div className="segmented">
                <button type="button" onClick={() => setZoom((z) => Math.max(80, z - 10))} aria-label="Zoom out">−</button>
                <button type="button" disabled className="mono">{zoom}%</button>
                <button type="button" onClick={() => setZoom((z) => Math.min(115, z + 10))} aria-label="Zoom in">+</button>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => handleGenerate(true)} disabled={generating}>
                  Save version
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleGenerate(false)} disabled={generating}>
                  Download PDF
                </button>
              </div>
            </div>

            <div className="resume-stage">
              <div
                className="resume-paper"
                style={{
                  fontSize: `${zoom}%`,
                  padding: isCompact ? '28px 32px' : '40px 44px',
                }}
              >
                <div style={{ textAlign: isCompact ? 'center' : 'left' }}>
                  <h2 style={{ fontSize: isCompact ? '1.45em' : '1.7em', marginBottom: 4 }}>
                    {profile?.name || 'Candidate Name'}
                  </h2>
                  <p style={{ fontSize: '0.8em', color: '#52525B', marginBottom: 4 }}>
                    {[profile?.city && `${profile.city}, ${profile.country}`, profile?.email, profile?.github?.replace(/^https?:\/\//, '')]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {selectedJob && (
                    <div className="mono" style={{ fontSize: '0.72em', color: '#0F766E', marginBottom: 14 }}>
                      Target: {selectedJob.title} · {selectedJob.company}
                    </div>
                  )}
                </div>

                {sections.summary && (
                  <>
                    <div className="resume-section-title">SUMMARY</div>
                    <p style={{ fontSize: '0.86em', color: '#27272A', margin: 0 }}>{tailoredSummary}</p>
                  </>
                )}

                {sections.skills && (
                  <>
                    <div className="resume-section-title">SKILLS</div>
                    <div className="tag-row">
                      {orderedSkills.map((skill) => {
                        const isVer = verifiedCanon.has(canon(skill));
                        const isJobMatch = jobCanon.has(canon(skill));
                        return (
                          <span
                            key={skill}
                            style={{
                              fontSize: '0.75em',
                              padding: '3px 8px',
                              borderRadius: 2,
                              border: `1px solid ${isVer ? '#0F766E' : isJobMatch ? '#18181B' : '#D4D4D8'}`,
                              background: isVer ? '#ECFDF5' : '#F4F4F5',
                              color: isVer ? '#0F766E' : '#27272A',
                              fontWeight: isVer || isJobMatch ? 600 : 400,
                            }}
                          >
                            {skill}{isVer ? ' ✓ GitHub Verified' : ''}
                          </span>
                        );
                      })}
                    </div>
                  </>
                )}

                {activeProofs.length > 0 && (
                  <>
                    <div className="resume-section-title">VERIFIED PROOF OF WORK</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {activeProofs.map((proof, idx) => (
                        <div key={idx}>
                          <div style={{ fontWeight: 700, fontSize: '0.85em', color: '#18181B' }}>
                            {proof.title} ({proof.technology})
                          </div>
                          <div className="mono" style={{ fontSize: '0.74em', color: '#0F766E' }}>
                            {proof.github_url.replace(/^https?:\/\//, '')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {sections.projects && (profile?.projects || []).length > 0 && (
                  <>
                    <div className="resume-section-title">PROJECTS</div>
                    {(profile.projects || []).map((proj, idx) => (
                      <div key={idx} style={{ marginBottom: isCompact ? 8 : 12 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.86em' }}>{proj.name}</div>
                        {proj.url && (
                          <div className="mono" style={{ fontSize: '0.74em', color: '#0F766E', marginBottom: 3 }}>
                            {proj.url.replace(/^https?:\/\//, '')}
                          </div>
                        )}
                        {(proj.bullets || []).map((b, bi) => (
                          <div key={bi} style={{ fontSize: '0.82em', color: '#27272A' }}>• {b}</div>
                        ))}
                      </div>
                    ))}
                  </>
                )}

                {sections.experience && (profile?.experience || []).length > 0 && (
                  <>
                    <div className="resume-section-title">EXPERIENCE</div>
                    {(profile.experience || []).map((exp, idx) => (
                      <div key={idx} style={{ marginBottom: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86em', fontWeight: 700 }}>
                          <span>{exp.role} · {exp.company}</span>
                          <span className="mono" style={{ fontWeight: 400, fontSize: '0.85em', color: '#52525B' }}>{exp.period}</span>
                        </div>
                        {exp.summary && <div style={{ fontSize: '0.82em', color: '#27272A' }}>• {exp.summary}</div>}
                      </div>
                    ))}
                  </>
                )}

                {sections.education && profile?.education && (
                  <>
                    <div className="resume-section-title">EDUCATION</div>
                    <div style={{ fontWeight: 700, fontSize: '0.86em' }}>{profile.education}</div>
                  </>
                )}
              </div>
            </div>
          </section>
        </div>

        <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-default)' }}>
            <h3 style={{ margin: 0 }}>Resume history</h3>
          </div>
          {history.length === 0 ? (
            <div style={{ padding: 24 }} className="text-muted">No saved resume versions yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Target</th>
                    <th>Template</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>{item.version_label}</td>
                      <td>{item.company} — {item.job_title}</td>
                      <td className="text-muted" style={{ fontSize: 13 }}>{item.template}</td>
                      <td className="mono text-muted" style={{ fontSize: 13 }}>{item.created_at.slice(0, 10)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 14 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: 0, minHeight: 'auto', fontWeight: 600 }}
                            onClick={() => handleDownloadSaved(item)}
                          >
                            Download
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: 0, minHeight: 'auto', fontWeight: 600 }}
                            onClick={() => handleAttach(item)}
                          >
                            Attach
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

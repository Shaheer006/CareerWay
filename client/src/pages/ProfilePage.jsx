import { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, X } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const SECTIONS = [
  { id: 'basic', label: 'Basic information' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Work experience' },
  { id: 'preferences', label: 'Job preferences' },
  { id: 'links', label: 'Portfolio links' },
];

export default function ProfilePage() {
  const { setUser } = useAuth();
  const { showToast } = useToast();

  const [activeNav, setActiveNav] = useState('skills');
  const [openSections, setOpenSections] = useState({
    basic: true,
    education: true,
    projects: false,
    experience: false,
    links: false,
    preferences: true,
  });
  const [previewMode, setPreviewMode] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [taxonomy, setTaxonomy] = useState([]);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(null);

  const [form, setForm] = useState({
    name: '',
    university: '',
    headline: '',
    education: '',
    skills_list: [],
    verified_badges: [],
    verified_proof: [],
    projects: [],
    experience: [],
    country: 'Pakistan',
    city: '',
    preferred_roles: '',
    salary_range: '',
    work_mode_pref: 'Hybrid',
    github: '',
    linkedin: '',
    about: '',
    profile_strength: 0,
  });

  useEffect(() => {
    Promise.all([apiRequest('/profile'), apiRequest('/profile/taxonomy')])
      .then(([p, tax]) => {
        const next = {
          name: p.name || '',
          university: p.university || '',
          headline: p.headline || '',
          education: p.education || '',
          skills_list: p.skills_list || [],
          verified_badges: p.verified_badges || [],
          verified_proof: p.verified_proof || [],
          projects: p.projects || [],
          experience: p.experience || [],
          country: p.country || 'Pakistan',
          city: p.city || '',
          preferred_roles: p.preferred_roles || '',
          salary_range: p.salary_range || '',
          work_mode_pref: p.work_mode_pref || 'Hybrid',
          github: p.github || '',
          linkedin: p.linkedin || '',
          about: p.about || '',
          profile_strength: p.profile_strength || 0,
        };
        setForm(next);
        setSavedSnapshot(next);
        setTaxonomy((tax.skills || []).map((s) => s.name));
        setOpenSections((prev) => ({
          ...prev,
          basic: next.profile_strength < 70,
          education: next.profile_strength < 70,
        }));
      })
      .catch((err) => showToast(err.message));
  }, [showToast]);

  const updateField = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
    setActiveNav(key);
  };

  const jumpToSection = (id) => {
    setActiveNav(id);
    if (id !== 'skills') {
      setOpenSections((prev) => ({ ...prev, [id]: true }));
    }
    setTimeout(() => {
      document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const addSkillName = (raw) => {
    const cleaned = String(raw || '').trim();
    if (!cleaned) return;
    if (form.skills_list.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setNewSkill('');
      return;
    }
    updateField({ skills_list: [...form.skills_list, cleaned] });
    setNewSkill('');
  };

  const removeSkill = (skill) => {
    updateField({ skills_list: form.skills_list.filter((s) => s !== skill) });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await apiRequest('/profile', {
        method: 'PUT',
        body: {
          name: form.name,
          university: form.university,
          headline: form.headline,
          education: form.education,
          skills_list: form.skills_list,
          projects: form.projects,
          experience: form.experience,
          country: form.country,
          city: form.city,
          preferred_roles: form.preferred_roles,
          salary_range: form.salary_range,
          work_mode_pref: form.work_mode_pref,
          github: form.github,
          linkedin: form.linkedin,
          about: form.about,
        },
      });
      const synced = { ...form, profile_strength: updated.profile_strength };
      setForm(synced);
      setSavedSnapshot(synced);
      setDirty(false);
      setUser((prev) => (prev ? { ...prev, name: updated.name, university: updated.university } : prev));
      showToast('Profile saved successfully.');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (savedSnapshot) {
      setForm(savedSnapshot);
      setDirty(false);
      showToast('Unsaved changes discarded.');
    }
  };

  const verifiedSet = new Set(form.verified_badges.map((b) => b.toLowerCase()));
  const ownedLower = new Set(form.skills_list.map((s) => s.toLowerCase()));
  const suggestedSkills = taxonomy.filter((s) => !ownedLower.has(s.toLowerCase())).slice(0, 10);

  return (
    <div className="page-main" style={{ paddingBottom: 120 }}>
      <div className="container">
        <div className="page-header">
          <div style={{ flex: 1, minWidth: 260 }}>
            <h1>Your profile</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10 }}>
              <div className="progress-track" style={{ maxWidth: 240 }}>
                <div className="progress-fill" style={{ width: `${form.profile_strength}%` }} />
              </div>
              <span className="mono" style={{ fontSize: 13 }}>{form.profile_strength}% complete</span>
            </div>
          </div>
          <div className="header-actions-row">
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPreviewMode((v) => !v)}
            >
              {previewMode ? 'Back to editor' : 'Preview public profile'}
            </button>
          </div>
        </div>

        {form.profile_strength < 50 && !previewMode && (
          <div
            className="card"
            style={{
              marginBottom: 20,
              borderLeft: '3px solid var(--teal)',
              background: 'var(--teal-soft)',
            }}
          >
            <strong style={{ display: 'block', marginBottom: 4 }}>Finish setting up your profile</strong>
            <span className="text-secondary" style={{ fontSize: 13 }}>
              Add your education, city, and at least 5 technical skills below so CareerWay can calculate accurate ATS match scores and build your tailored PDF resume.
            </span>
          </div>
        )}

        {previewMode ? (
          <div className="card" style={{ maxWidth: 780 }}>
            <h2 style={{ marginBottom: 4 }}>{form.name}</h2>
            <p className="text-muted" style={{ marginBottom: 14 }}>
              {[form.city && `${form.city}, ${form.country}`, form.university, form.education].filter(Boolean).join(' · ')}
            </p>
            {form.about && <p style={{ marginBottom: 20 }}>{form.about}</p>}

            <h3 style={{ marginBottom: 10 }}>Skills & Verified Proof</h3>
            <div className="tag-row" style={{ marginBottom: 22 }}>
              {form.skills_list.length === 0 ? (
                <span className="text-muted" style={{ fontSize: 13 }}>No skills added yet.</span>
              ) : (
                form.skills_list.map((s) => {
                  const isVer = verifiedSet.has(s.toLowerCase());
                  return (
                    <span key={s} className={`tag ${isVer ? 'tag-verified' : ''}`}>
                      {s}{isVer ? ' ✓ GitHub verified' : ''}
                    </span>
                  );
                })
              )}
            </div>

            {form.verified_proof.length > 0 && (
              <div style={{ marginBottom: 22 }}>
                <h3 style={{ marginBottom: 10 }}>Approved GitHub Bounties ({form.verified_proof.length})</h3>
                {form.verified_proof.map((vp, idx) => (
                  <div key={idx} style={{ marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{vp.title}</div>
                    <a href={vp.github_url} target="_blank" rel="noopener noreferrer" className="mono text-teal" style={{ fontSize: 12 }}>
                      {vp.github_url}
                    </a>
                  </div>
                ))}
              </div>
            )}

            <h3 style={{ marginBottom: 10 }}>Projects ({form.projects.length})</h3>
            {form.projects.length === 0 ? (
              <p className="text-muted" style={{ fontSize: 13 }}>No projects added yet.</p>
            ) : (
              form.projects.map((p, idx) => (
                <div key={idx} style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 600 }}>{p.name}</div>
                  {p.url && <div className="mono text-teal" style={{ fontSize: 12 }}>{p.url}</div>}
                  {(p.bullets || []).map((b, bi) => (
                    <div key={bi} className="text-secondary" style={{ fontSize: 13 }}>• {b}</div>
                  ))}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="sidebar-left-layout">
            <aside className="card" style={{ padding: 10, position: 'sticky', top: 84 }}>
              <nav aria-label="Profile sections" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => jumpToSection(sec.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 2,
                      fontSize: 14,
                      fontWeight: activeNav === sec.id ? 600 : 500,
                      color: activeNav === sec.id ? 'var(--teal)' : 'var(--text-secondary)',
                      background: 'transparent',
                      border: activeNav === sec.id ? '1.5px solid var(--teal)' : '1px solid transparent',
                    }}
                  >
                    {sec.label}
                  </button>
                ))}
              </nav>
            </aside>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <section id="sec-skills" className="card" style={{ scrollMarginTop: 84 }}>
                <h3 style={{ marginBottom: 14 }}>Your skills</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSkillName(newSkill);
                  }}
                  style={{ display: 'flex', gap: 10, marginBottom: 14 }}
                >
                  <input
                    className="input"
                    placeholder="Add a skill (e.g. TypeScript, Docker)"
                    aria-label="Add a skill"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                  />
                  <button type="submit" className="btn btn-outline">
                    <Plus size={15} /> Add
                  </button>
                </form>

                <div className="tag-row" style={{ marginBottom: 14 }}>
                  {form.skills_list.length === 0 ? (
                    <span className="text-muted" style={{ fontSize: 13 }}>No skills added yet — type one above or pick from suggestions below.</span>
                  ) : (
                    form.skills_list.map((skill) => {
                      const isVerified = verifiedSet.has(skill.toLowerCase());
                      return (
                        <span
                          key={skill}
                          className={`tag ${isVerified ? 'tag-verified' : ''}`}
                          style={{ paddingRight: 6 }}
                        >
                          {skill}
                          {isVerified && (
                            <>
                              {' '}<Check size={12} /> GitHub verified
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            aria-label={`Remove ${skill}`}
                            style={{ border: 'none', background: 'transparent', padding: 0, marginLeft: 4, display: 'inline-flex' }}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>

                {suggestedSkills.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 12, marginBottom: 10 }}>
                    <div className="field-hint" style={{ marginBottom: 8 }}>Quick-add popular skills:</div>
                    <div className="tag-row">
                      {suggestedSkills.map((s) => (
                        <button
                          key={s}
                          type="button"
                          className="tag"
                          style={{ cursor: 'pointer' }}
                          onClick={() => addSkillName(s)}
                        >
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="field-hint" style={{ margin: 0 }}>
                  Verified skills come from approved bounties and appear on your resume.
                </p>
              </section>

              <section id="sec-basic" className="card" style={{ scrollMarginTop: 84 }}>
                <button
                  type="button"
                  onClick={() => toggleSection('basic')}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <div>
                    <strong style={{ marginRight: 12 }}>Basic information</strong>
                    <span className="text-muted" style={{ fontSize: 13 }}>
                      {form.name}{form.city ? ` · ${form.city}, ${form.country}` : ''}
                    </span>
                  </div>
                  {openSections.basic ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openSections.basic && (
                  <div style={{ marginTop: 18 }}>
                    <div className="grid-2">
                      <div className="field">
                        <label htmlFor="prof-name">Full name</label>
                        <input id="prof-name" className="input" value={form.name} onChange={(e) => updateField({ name: e.target.value })} />
                      </div>
                      <div className="field">
                        <label htmlFor="prof-uni">University</label>
                        <input id="prof-uni" className="input" placeholder="NUST Islamabad" value={form.university} onChange={(e) => updateField({ university: e.target.value })} />
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="prof-headline">Headline</label>
                      <input id="prof-headline" className="input" placeholder="BS Software Engineering student at NUST" value={form.headline} onChange={(e) => updateField({ headline: e.target.value })} />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="prof-about">Summary / About</label>
                      <textarea id="prof-about" className="textarea" placeholder="Brief summary of your technical focus and goals..." value={form.about} onChange={(e) => updateField({ about: e.target.value })} />
                    </div>
                  </div>
                )}
              </section>

              <section id="sec-education" className="card" style={{ scrollMarginTop: 84 }}>
                <button
                  type="button"
                  onClick={() => toggleSection('education')}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <div>
                    <strong style={{ marginRight: 12 }}>Education</strong>
                    <span className="text-muted" style={{ fontSize: 13 }}>{form.education || 'Not added'}</span>
                  </div>
                  {openSections.education ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openSections.education && (
                  <div className="field" style={{ marginTop: 18, marginBottom: 0 }}>
                    <label htmlFor="prof-edu">Degree & Institution</label>
                    <input
                      id="prof-edu"
                      className="input"
                      placeholder="BS Software Engineering · NUST Islamabad (2023 – 2027)"
                      value={form.education}
                      onChange={(e) => updateField({ education: e.target.value })}
                    />
                  </div>
                )}
              </section>

              <section id="sec-projects" className="card" style={{ scrollMarginTop: 84 }}>
                <button
                  type="button"
                  onClick={() => toggleSection('projects')}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <div>
                    <strong style={{ marginRight: 12 }}>Projects</strong>
                    <span className="text-muted" style={{ fontSize: 13 }}>{form.projects.length} projects</span>
                  </div>
                  {openSections.projects ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openSections.projects && (
                  <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {form.projects.map((proj, idx) => (
                      <div key={idx} style={{ border: '1px solid var(--border-default)', borderRadius: 2, padding: 14 }}>
                        <div className="grid-2">
                          <div className="field" style={{ marginBottom: 10 }}>
                            <label>Project name</label>
                            <input
                              className="input"
                              placeholder="CareerWay — Full-stack career platform"
                              value={proj.name || ''}
                              onChange={(e) => {
                                const next = [...form.projects];
                                next[idx] = { ...next[idx], name: e.target.value };
                                updateField({ projects: next });
                              }}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 10 }}>
                            <label>GitHub URL</label>
                            <input
                              className="input mono"
                              placeholder="https://github.com/username/project"
                              value={proj.url || ''}
                              onChange={(e) => {
                                const next = [...form.projects];
                                next[idx] = { ...next[idx], url: e.target.value };
                                updateField({ projects: next });
                              }}
                            />
                          </div>
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Key highlight (shown as bullet on resume)</label>
                          <input
                            className="input"
                            placeholder="Built REST API and responsive React UI..."
                            value={(proj.bullets && proj.bullets[0]) || ''}
                            onChange={(e) => {
                              const next = [...form.projects];
                              next[idx] = { ...next[idx], bullets: [e.target.value] };
                              updateField({ projects: next });
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-danger-text btn-sm"
                          onClick={() => updateField({ projects: form.projects.filter((_, i) => i !== idx) })}
                        >
                          Remove project
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={() =>
                        updateField({
                          projects: [...form.projects, { name: '', url: '', bullets: [''] }],
                        })
                      }
                    >
                      <Plus size={14} /> Add project
                    </button>
                  </div>
                )}
              </section>

              <section id="sec-experience" className="card" style={{ scrollMarginTop: 84 }}>
                <button
                  type="button"
                  onClick={() => toggleSection('experience')}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <div>
                    <strong style={{ marginRight: 12 }}>Work experience</strong>
                    <span className="text-muted" style={{ fontSize: 13 }}>
                      {form.experience.length} {form.experience.length === 1 ? 'role' : 'roles'}
                    </span>
                  </div>
                  {openSections.experience ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openSections.experience && (
                  <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {form.experience.map((exp, idx) => (
                      <div key={idx} style={{ border: '1px solid var(--border-default)', borderRadius: 2, padding: 14 }}>
                        <div className="grid-3">
                          <div className="field" style={{ marginBottom: 10 }}>
                            <label>Role</label>
                            <input
                              className="input"
                              placeholder="Web Development Intern"
                              value={exp.role || ''}
                              onChange={(e) => {
                                const next = [...form.experience];
                                next[idx] = { ...next[idx], role: e.target.value };
                                updateField({ experience: next });
                              }}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 10 }}>
                            <label>Company</label>
                            <input
                              className="input"
                              placeholder="SEECS Digital Lab, NUST"
                              value={exp.company || ''}
                              onChange={(e) => {
                                const next = [...form.experience];
                                next[idx] = { ...next[idx], company: e.target.value };
                                updateField({ experience: next });
                              }}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 10 }}>
                            <label>Period</label>
                            <input
                              className="input mono"
                              placeholder="Summer 2025"
                              value={exp.period || ''}
                              onChange={(e) => {
                                const next = [...form.experience];
                                next[idx] = { ...next[idx], period: e.target.value };
                                updateField({ experience: next });
                              }}
                            />
                          </div>
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>Summary</label>
                          <input
                            className="input"
                            placeholder="What did you build or improve?"
                            value={exp.summary || ''}
                            onChange={(e) => {
                              const next = [...form.experience];
                              next[idx] = { ...next[idx], summary: e.target.value };
                              updateField({ experience: next });
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-danger-text btn-sm"
                          onClick={() => updateField({ experience: form.experience.filter((_, i) => i !== idx) })}
                        >
                          Remove role
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={() =>
                        updateField({
                          experience: [...form.experience, { role: '', company: '', period: '', summary: '' }],
                        })
                      }
                    >
                      <Plus size={14} /> Add experience
                    </button>
                  </div>
                )}
              </section>

              <section id="sec-links" className="card" style={{ scrollMarginTop: 84 }}>
                <button
                  type="button"
                  onClick={() => toggleSection('links')}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <div>
                    <strong style={{ marginRight: 12 }}>Portfolio links</strong>
                    <span className="text-muted" style={{ fontSize: 13 }}>GitHub · LinkedIn</span>
                  </div>
                  {openSections.links ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openSections.links && (
                  <div className="grid-2" style={{ marginTop: 18 }}>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="prof-github">GitHub URL</label>
                      <input id="prof-github" className="input mono" placeholder="https://github.com/username" value={form.github} onChange={(e) => updateField({ github: e.target.value })} />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="prof-linkedin">LinkedIn URL</label>
                      <input id="prof-linkedin" className="input mono" placeholder="https://linkedin.com/in/username" value={form.linkedin} onChange={(e) => updateField({ linkedin: e.target.value })} />
                    </div>
                  </div>
                )}
              </section>

              <section id="sec-preferences" className="card" style={{ scrollMarginTop: 84 }}>
                <button
                  type="button"
                  onClick={() => toggleSection('preferences')}
                  style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <strong>Job preferences</strong>
                  {openSections.preferences ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {openSections.preferences && (
                  <div style={{ marginTop: 18 }}>
                    <div className="grid-2">
                      <div className="field">
                        <label htmlFor="pref-country">Country</label>
                        <input id="pref-country" className="input" value={form.country} onChange={(e) => updateField({ country: e.target.value })} />
                      </div>
                      <div className="field">
                        <label htmlFor="pref-city">City</label>
                        <input id="pref-city" className="input" placeholder="Islamabad" value={form.city} onChange={(e) => updateField({ city: e.target.value })} />
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="field">
                        <label htmlFor="pref-roles">Preferred roles</label>
                        <input id="pref-roles" className="input" placeholder="Frontend Developer, Full-Stack Intern" value={form.preferred_roles} onChange={(e) => updateField({ preferred_roles: e.target.value })} />
                      </div>
                      <div className="field">
                        <label htmlFor="pref-salary">Salary range</label>
                        <input id="pref-salary" className="input mono" placeholder="PKR 80,000 - 150,000" value={form.salary_range} onChange={(e) => updateField({ salary_range: e.target.value })} />
                      </div>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Work mode</label>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {['Remote', 'Hybrid', 'On-site'].map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            className={`btn btn-sm ${form.work_mode_pref === mode ? 'btn-outline' : 'btn-subtle'}`}
                            style={form.work_mode_pref === mode ? { borderColor: 'var(--teal)', color: 'var(--teal)' } : undefined}
                            onClick={() => updateField({ work_mode_pref: mode })}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'var(--bg-card)',
          borderTop: '1px solid var(--border-default)',
          padding: '12px 0',
          zIndex: 40,
        }}
      >
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <span className={dirty ? 'text-amber' : 'text-muted'} style={{ fontSize: 13, fontWeight: dirty ? 600 : 400 }}>
            {dirty ? 'You have unsaved changes' : 'All changes saved to database'}
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleCancel} disabled={!dirty || saving}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

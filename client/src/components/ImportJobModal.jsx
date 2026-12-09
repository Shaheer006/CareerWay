import { useEffect, useState } from 'react';
import { X, AlertCircle, Clock } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function ImportJobModal({ open, onClose, onImported }) {
  const [tab, setTab] = useState('description');
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('Islamabad, Pakistan');
  const [workMode, setWorkMode] = useState('Hybrid');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await apiRequest('/jobs/import', {
        method: 'POST',
        body: {
          title,
          company,
          location,
          work_mode: workMode,
          description,
        },
      });
      setTitle('');
      setCompany('');
      setDescription('');
      onImported?.(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h2 id="import-modal-title" style={{ marginBottom: 4 }}>Add a job</h2>
            <p className="text-muted" style={{ fontSize: 14, margin: 0 }}>
              Bring a role you found elsewhere and see how well you match.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'description'}
            className={tab === 'description' ? 'active' : ''}
            onClick={() => setTab('description')}
          >
            Paste job description
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'linkedin'}
            className={tab === 'linkedin' ? 'active' : ''}
            onClick={() => setTab('linkedin')}
          >
            Paste LinkedIn link
          </button>
        </div>

        {tab === 'linkedin' ? (
          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-default)',
              borderRadius: 4,
              padding: '28px 24px',
              textAlign: 'center',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12 }} className="tag tag-pending">
              <Clock size={12} /> Coming in Future Work
            </div>
            <h3 style={{ marginBottom: 8 }}>Direct LinkedIn URL import is planned for v2</h3>
            <p className="text-muted" style={{ fontSize: 14, maxWidth: 420, margin: '0 auto 20px' }}>
              To respect third-party terms and avoid brittle scraping in the MVP, automatic LinkedIn URL parsing is deferred to future work. You can paste any job description directly right now for instant ATS skill analysis.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
                Close
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setTab('description')}>
                Use Paste job description →
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="import-title">Job title</label>
              <input
                id="import-title"
                className="input"
                required
                minLength={3}
                placeholder="Frontend Developer Intern"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="import-company">Company</label>
                <input
                  id="import-company"
                  className="input"
                  required
                  minLength={2}
                  placeholder="Techlogix"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="import-mode">Work mode</label>
                <select
                  id="import-mode"
                  className="select"
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                >
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="import-location">Location</label>
              <input
                id="import-location"
                className="input"
                placeholder="Islamabad, Pakistan"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="import-desc">Job description</label>
              <textarea
                id="import-desc"
                className="textarea"
                required
                minLength={10}
                placeholder="Paste the full job description here: responsibilities, required skills and qualifications."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {error && (
              <div className="field-error" role="alert" style={{ marginBottom: 14 }}>
                <AlertCircle size={15} /> {error}
              </div>
            )}

            <p className="field-hint" style={{ marginBottom: 18 }}>
              We analyse the text you paste to extract required skills. We never apply for you.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Importing…' : 'Import and analyse'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

export default function JobCard({ job, onSave, saving = false }) {
  const score = job.match_score;
  const visibleSkills = (job.skills_list || []).slice(0, 3);

  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h3 style={{ marginBottom: 4 }}>{job.title}</h3>
        <p className="text-muted" style={{ fontSize: 13, marginBottom: 4 }}>
          {job.company} · {job.location.split(',')[0]} · {job.work_mode}
        </p>
        {job.salary && (
          <p className="mono text-secondary" style={{ fontSize: 13, marginBottom: 0 }}>
            {job.salary}
          </p>
        )}
      </div>

      <div className="tag-row">
        {visibleSkills.map((skill) => (
          <span key={skill} className="tag">{skill}</span>
        ))}
      </div>

      {score !== null && score !== undefined ? (
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
            <span className="mono" style={{ fontWeight: 700, fontSize: 15 }}>{score}%</span>
            <span className="text-muted" style={{ fontSize: 13 }}>ATS match</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${score}%` }} />
          </div>
        </div>
      ) : (
        <p className="text-muted" style={{ fontSize: 12, marginBottom: 0 }}>
          Sign in to see your personalized ATS match score
        </p>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
        <button
          type="button"
          className={`btn btn-sm ${job.is_saved ? 'btn-subtle' : 'btn-outline'}`}
          onClick={() => onSave?.(job)}
          disabled={saving}
        >
          {job.is_saved ? (
            <>
              <Check size={14} /> Saved
            </>
          ) : (
            'Save'
          )}
        </button>
        <Link to={`/jobs/${job.id}/match`} className="btn btn-outline btn-sm">
          View analysis
        </Link>
      </div>
    </article>
  );
}

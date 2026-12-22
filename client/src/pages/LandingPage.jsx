import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import SkillTag from '../components/SkillTag.jsx';
import Footer from '../components/Footer.jsx';

export default function LandingPage() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState([]);
  const primaryHref = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'recruiter'
        ? '/review'
        : '/dashboard'
    : '/auth?mode=register';

  useEffect(() => {
    apiRequest('/leaderboard?period=all')
      .then((res) => setLeaders((res.leaderboard || []).slice(0, 5)))
      .catch(() => {});
  }, []);

  return (
    <div>
      <section
        style={{
          background: 'var(--hero-wash)',
          padding: '64px 0 56px',
          borderBottom: '1px solid var(--border-default)',
        }}
      >
        <div className="container" style={{ textAlign: 'center' }}>
          <h1
            style={{
              fontSize: 'clamp(36px, 5vw, 56px)',
              maxWidth: 680,
              margin: '0 auto 18px',
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            Don&apos;t just list skills.
            <br />
            Prove them.
          </h1>
          <p
            className="text-secondary"
            style={{ maxWidth: 540, margin: '0 auto 28px', fontSize: 16 }}
          >
            Match your profile to real jobs, close skill gaps with GitHub-verified bounties, and
            apply with a resume tailored to each role.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 40 }}>
            <Link to={primaryHref} className="btn btn-primary">
              {user ? 'Go to dashboard' : 'Get started'}
            </Link>
            <Link to="/leaderboard" className="btn btn-outline">
              View leaderboard
            </Link>
          </div>

          <div
            className="card"
            style={{
              maxWidth: 520,
              margin: '0 auto',
              textAlign: 'left',
              padding: 26,
            }}
          >
            <div className="mono text-muted" style={{ fontSize: 11, letterSpacing: '0.06em', marginBottom: 8 }}>
              LIVE MATCH PREVIEW
            </div>
            <h2 style={{ fontSize: 17, marginBottom: 8 }}>Frontend Developer Intern · Techlogix</h2>
            <div className="tag-row" style={{ marginBottom: 16 }}>
              <span className="tag">Lahore</span>
              <span className="tag">Hybrid</span>
              <span className="tag mono">PKR 80k–120k</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 8 }}>
              <span className="mono" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>72%</span>
              <span className="text-muted" style={{ fontSize: 13 }}>ATS match</span>
            </div>
            <div className="progress-track" style={{ marginBottom: 8 }}>
              <div className="progress-fill" style={{ width: '72%' }} />
            </div>
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 16 }}>
              6 of 9 skills matched
            </p>

            <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>Verified skills</div>
                <div className="tag-row">
                  <SkillTag label="React" variant="verified" />
                  <SkillTag label="JavaScript" variant="verified" />
                  <SkillTag label="Git" variant="verified" />
                </div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 12, marginBottom: 6 }}>Skill gaps</div>
                <div className="tag-row">
                  <SkillTag label="TypeScript" variant="high" />
                  <SkillTag label="Jest" variant="high" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ padding: '40px 0 64px', display: 'flex', flexDirection: 'column', gap: 40 }}>
        <section className="card" style={{ padding: '24px 16px' }}>
          <div className="grid-3" style={{ textAlign: 'center' }}>
            <div>
              <div className="mono" style={{ fontSize: 28, fontWeight: 700 }}>30+</div>
              <div className="text-muted" style={{ fontSize: 13 }}>seeded jobs</div>
            </div>
            <div>
              <div className="mono" style={{ fontSize: 28, fontWeight: 700 }}>16+</div>
              <div className="text-muted" style={{ fontSize: 13 }}>coding bounties</div>
            </div>
            <div>
              <div className="mono" style={{ fontSize: 28, fontWeight: 700 }}>100%</div>
              <div className="text-muted" style={{ fontSize: 13 }}>verified proof on resumes</div>
            </div>
          </div>
        </section>

        <section id="how-it-works">
          <h2 style={{ marginBottom: 16 }}>How CareerWay works</h2>
          <div className="grid-4">
            {[
              ['1', 'Build your profile', 'Add your education, projects and skills in one structured profile.'],
              ['2', 'Find a job', 'Import a job link or browse listings and see your match score instantly.'],
              ['3', 'Prove your skills', 'Complete GitHub bounties to earn verified badges for the skills you lack.'],
              ['4', 'Apply and track', 'Send a tailored resume and follow every application on one board.'],
            ].map(([num, title, desc]) => (
              <article key={num} className="card">
                <span className="tag mono" style={{ marginBottom: 12 }}>{num}</span>
                <h3 style={{ marginBottom: 6 }}>{title}</h3>
                <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>{desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className="grid-3">
          {[
            ['Match Analyzer', 'Know your match', 'See an ATS score and a ranked list of the skills you are still missing for each job.'],
            ['Bounties', 'Earn verified badges', 'Ship real coding tasks, submit your GitHub link and get reviewed by recruiters.'],
            ['Tailored resumes', 'Apply with confidence', 'Generate a resume that highlights verified proof for the exact role you want.'],
          ].map(([eyebrow, title, desc]) => (
            <article key={title} className="card">
              <span className="tag" style={{ marginBottom: 12 }}>{eyebrow}</span>
              <h3 style={{ marginBottom: 6 }}>{title}</h3>
              <p className="text-muted" style={{ fontSize: 13, margin: 0 }}>{desc}</p>
            </article>
          ))}
        </section>

        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>Top contributors this month</h3>
            <Link to="/leaderboard" className="text-secondary" style={{ fontSize: 13, textDecoration: 'underline' }}>
              See full leaderboard
            </Link>
          </div>
          {leaders.length > 0 ? (
            <div>
              {leaders.map((person) => (
                <div
                  key={person.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 0',
                    borderTop: '1px solid var(--border-default)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span className="mono text-muted" style={{ width: 20 }}>{person.rank}</span>
                    <span style={{ fontWeight: 500 }}>{person.name}</span>
                  </div>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {person.points.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted" style={{ fontSize: 14, margin: 0 }}>
              Loading verified contributors…
            </p>
          )}
        </section>

        <section className="card" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <h2 style={{ marginBottom: 16 }}>Your next role starts with proof.</h2>
          <Link to={primaryHref} className="btn btn-primary">
            {user ? 'Open your workspace' : 'Create your free account'}
          </Link>
        </section>
      </div>

      <Footer />
    </div>
  );
}

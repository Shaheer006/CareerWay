import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function AuthPage() {
  const [params, setParams] = useSearchParams();
  const [mode, setMode] = useState(() => (params.get('mode') === 'register' ? 'register' : 'login'));
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    setMode(params.get('mode') === 'register' ? 'register' : 'login');
    setError('');
  }, [params]);

  const routeForRole = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'recruiter') return '/review';
    return '/dashboard';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const signedIn =
        mode === 'register'
          ? await register({ name, email, password, university })
          : await login(email, password);
      showToast(`Welcome, ${signedIn.name}`);
      navigate(mode === 'register' ? '/profile' : routeForRole(signedIn.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoEmail) => {
    setError('');
    setLoading(true);
    try {
      const signedIn = await login(demoEmail, 'DemoPass123!');
      showToast(`Signed in as ${signedIn.name}`);
      navigate(routeForRole(signedIn.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="page-main"
      style={{ display: 'flex', alignItems: 'center', minHeight: 'calc(100vh - 65px)' }}
    >
      <div className="container" style={{ maxWidth: 1060 }}>
        <div
          className="card"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          }}
        >
          <div
            style={{
              background: 'var(--bg-subtle)',
              padding: '52px 44px',
              borderRight: '1px solid var(--border-default)',
            }}
          >
            <h1 style={{ fontSize: 30, marginBottom: 14 }}>Welcome to CareerWay</h1>
            <p className="text-secondary" style={{ marginBottom: 32 }}>
              One place to understand your match, prove your skills and track every application.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {[
                ['Match scores you can understand', 'See exactly which skills you have and which you lack.'],
                ['Bounties that prove your skills', 'Real tasks, reviewed by real recruiters.'],
                ['Resumes built from verified work', 'Every badge links back to your GitHub proof.'],
              ].map(([title, desc]) => (
                <div key={title} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      border: '1px solid var(--border-active)',
                      borderRadius: 2,
                      display: 'inline-grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Check size={14} />
                  </span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 2 }}>{title}</div>
                    <div className="text-muted" style={{ fontSize: 13 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ padding: '52px 44px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
              <button
                type="button"
                className={`btn ${mode === 'login' ? 'btn-outline' : 'btn-subtle'}`}
                onClick={() => setParams({})}
              >
                Log in
              </button>
              <button
                type="button"
                className={`btn ${mode === 'register' ? 'btn-outline' : 'btn-subtle'}`}
                onClick={() => setParams({ mode: 'register' })}
              >
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <>
                  <div className="field">
                    <label htmlFor="auth-name">Full name</label>
                    <input
                      id="auth-name"
                      className="input"
                      required
                      minLength={2}
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="auth-uni">University (optional)</label>
                    <input
                      id="auth-uni"
                      className="input"
                      placeholder="NUST Islamabad"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="field">
                <label htmlFor="auth-email">Email address</label>
                <input
                  id="auth-email"
                  className={`input ${error ? 'error-input' : ''}`}
                  type="email"
                  required
                  placeholder="name@university.edu.pk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="auth-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-password"
                    className={`input ${error ? 'error-input' : ''}`}
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingRight: 64 }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ position: 'absolute', right: 4, top: 4 }}
                    onClick={() => setShowPass((v) => !v)}
                  >
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {error && (
                <div className="field-error" role="alert" style={{ marginBottom: 14 }}>
                  <AlertCircle size={15} /> {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Log in'}
              </button>
            </form>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                margin: '20px 0',
                color: 'var(--text-muted)',
                fontSize: 13,
              }}
            >
              <span style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
              <span>or</span>
              <span style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
            </div>

            <div
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-default)',
                borderRadius: 2,
                padding: '12px 14px',
                fontSize: 13,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span className="text-muted">Quick demo access:</span>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, minHeight: 'auto', textDecoration: 'underline' }}
                  onClick={() => handleQuickDemo('shaheer.qaiser@nust.edu.pk')}
                >
                  Candidate →
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, minHeight: 'auto', textDecoration: 'underline' }}
                  onClick={() => handleQuickDemo('recruiter@careerway.demo')}
                >
                  Recruiter →
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, minHeight: 'auto', textDecoration: 'underline' }}
                  onClick={() => handleQuickDemo('admin@careerway.demo')}
                >
                  Admin →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

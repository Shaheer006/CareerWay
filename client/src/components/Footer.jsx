import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-logo" style={{ marginBottom: 10 }}>
              <span className="brand-mark"><span className="brand-mark-inner" /></span>
              CareerWay
            </Link>
            <p className="text-muted" style={{ fontSize: 13, maxWidth: 260, marginTop: 8 }}>
              Proof-first careers for students and fresh graduates.
            </p>
          </div>

          <div className="footer-col">
            <h3>Product</h3>
            <ul>
              <li><Link to="/jobs">Job feed</Link></li>
              <li><Link to="/jobs/1/match">Match Analyzer</Link></li>
              <li><Link to="/bounties">Bounties</Link></li>
              <li><Link to="/resume">Resume Workspace</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Company</h3>
            <ul>
              <li><a href="/#how-it-works">About</a></li>
              <li><Link to="/leaderboard">Leaderboard</Link></li>
              <li><Link to="/auth">Demo access</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Support</h3>
            <ul>
              <li><Link to="/leaderboard#how-points-work">How points work</Link></li>
              <li><Link to="/tracker">Application tracker</Link></li>
              <li><Link to="/profile">Candidate profile</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 CareerWay. All rights reserved.</span>
          <span>Built for students and early-career developers</span>
        </div>
      </div>
    </footer>
  );
}

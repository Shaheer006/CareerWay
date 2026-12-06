import { Router } from 'express';
import { getDb } from '../db/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { canonicalSkill, parseSkillList, safeJsonParse } from '../services/matcher.js';

const router = Router();

function isValidGithubUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && ['github.com', 'www.github.com'].includes(parsed.hostname) && parsed.pathname.length > 1;
  } catch {
    return false;
  }
}

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const { search = '', technology = '', difficulty = '', posted_by = '', sort = 'points' } = req.query;

  let sql = "SELECT * FROM bounties WHERE status = 'Active'";
  const params = [];

  if (search.trim()) {
    const q = `%${search.trim()}%`;
    sql += ' AND (title LIKE ? OR description LIKE ? OR technology LIKE ? OR skills LIKE ?)';
    params.push(q, q, q, q);
  }
  if (technology.trim()) {
    sql += ' AND (technology LIKE ? OR skills LIKE ?)';
    params.push(`%${technology.trim()}%`, `%${technology.trim()}%`);
  }
  if (difficulty.trim()) {
    sql += ' AND difficulty = ?';
    params.push(difficulty.trim());
  }
  if (posted_by === 'Admin') {
    sql += " AND posted_by = 'Admin'";
  } else if (posted_by === 'Recruiters') {
    sql += " AND posted_by != 'Admin'";
  }

  sql += sort === 'newest' ? ' ORDER BY id DESC' : ' ORDER BY points DESC, id ASC';
  const rows = db.prepare(sql).all(...params);

  const userClaims = req.user
    ? db.prepare("SELECT * FROM claims WHERE user_id = ? AND status != 'released' ORDER BY id DESC").all(req.user.id)
    : [];
  const claimMap = new Map();
  for (const c of userClaims) {
    if (!claimMap.has(c.bounty_id)) claimMap.set(c.bounty_id, c);
  }

  const bounties = rows.map((b) => ({
    ...b,
    acceptance_criteria: safeJsonParse(b.acceptance_criteria_json, []),
    skills_list: parseSkillList(b.skills),
    user_claim: claimMap.get(b.id) || null,
  }));

  // Find bounties that cover missing skills for logged-in candidates
  let recommended_ids = [];
  if (req.user) {
    const profile = db.prepare('SELECT skills FROM profiles WHERE user_id = ?').get(req.user.id);
    const ownedCanon = new Set(parseSkillList(profile?.skills || '').map(canonicalSkill));
    const savedJobs = db.prepare(`
      SELECT j.skills FROM applications a JOIN jobs j ON j.id = a.job_id
      WHERE a.user_id = ? AND a.status IN ('Saved', 'Applied', 'Interview')
    `).all(req.user.id);

    const gapSkills = new Set();
    for (const row of savedJobs) {
      for (const s of parseSkillList(row.skills)) {
        const c = canonicalSkill(s);
        if (!ownedCanon.has(c)) gapSkills.add(c);
      }
    }

    const gapMatched = bounties.filter((b) => {
      if (b.user_claim?.status === 'approved') return false;
      const bSkills = parseSkillList(`${b.technology},${b.skills}`).map(canonicalSkill);
      return bSkills.some((bs) => gapSkills.has(bs) || !ownedCanon.has(bs));
    });
    recommended_ids = gapMatched.slice(0, 3).map((b) => b.id);
  }
  if (recommended_ids.length === 0) {
    recommended_ids = bounties.slice(0, 3).map((b) => b.id);
  }

  res.json({ bounties, recommended_ids });
});

router.get('/claims/me', requireAuth, (req, res) => {
  const db = getDb();
  const claims = db.prepare(`
    SELECT c.*, b.title, b.description, b.acceptance_criteria_json, b.technology, b.skills, b.difficulty, b.points, b.posted_by
    FROM claims c
    JOIN bounties b ON b.id = c.bounty_id
    WHERE c.user_id = ? AND c.status != 'released'
    ORDER BY c.id DESC
  `).all(req.user.id);

  res.json({
    claims: claims.map((c) => ({
      ...c,
      acceptance_criteria: safeJsonParse(c.acceptance_criteria_json, []),
      status_log: safeJsonParse(c.status_log_json, []),
    })),
  });
});

router.get('/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const bounty = db.prepare('SELECT * FROM bounties WHERE id = ?').get(Number(req.params.id));
  if (!bounty) return res.status(404).json({ error: 'Bounty not found.' });

  const claim = req.user
    ? db.prepare("SELECT * FROM claims WHERE bounty_id = ? AND user_id = ? AND status != 'released' ORDER BY id DESC").get(bounty.id, req.user.id) || null
    : null;

  res.json({
    bounty: {
      ...bounty,
      acceptance_criteria: safeJsonParse(bounty.acceptance_criteria_json, []),
      skills_list: parseSkillList(bounty.skills),
    },
    claim: claim
      ? { ...claim, status_log: safeJsonParse(claim.status_log_json, []) }
      : null,
  });
});

router.post('/:id/claim', requireAuth, (req, res) => {
  const bountyId = Number(req.params.id);
  const db = getDb();
  const bounty = db.prepare("SELECT * FROM bounties WHERE id = ? AND status = 'Active'").get(bountyId);
  if (!bounty) return res.status(404).json({ error: 'Bounty is not available.' });

  const existing = db.prepare(`
    SELECT id FROM claims
    WHERE bounty_id = ? AND user_id = ?
      AND status IN ('claimed', 'submitted', 'under_review', 'approved', 'changes_requested')
  `).get(bountyId, req.user.id);

  if (existing) {
    return res.status(409).json({ error: 'You already have an active or approved claim for this bounty.' });
  }

  const expires = new Date(Date.now() + 48 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);
  const log = [{ time: 'Just now', label: 'Claimed bounty (48h reservation started)' }];

  const info = db.prepare(`
    INSERT INTO claims (bounty_id, user_id, status, expires_at, status_log_json)
    VALUES (?, ?, 'claimed', ?, ?)
  `).run(bountyId, req.user.id, expires, JSON.stringify(log));

  const created = db.prepare('SELECT * FROM claims WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ claim: { ...created, status_log: log } });
});

router.post('/claims/:claimId/submit', requireAuth, (req, res) => {
  const claimId = Number(req.params.claimId);
  const github_url = String(req.body.github_url || '').trim();
  const notes = String(req.body.notes || '').trim();

  if (!isValidGithubUrl(github_url)) {
    return res.status(422).json({ error: 'Please provide a valid https://github.com/... repository or pull request link.' });
  }

  const db = getDb();
  const claim = db.prepare('SELECT * FROM claims WHERE id = ? AND user_id = ?').get(claimId, req.user.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found.' });

  if (!['claimed', 'changes_requested'].includes(claim.status)) {
    return res.status(409).json({ error: 'This claim cannot be submitted in its current state.' });
  }

  // Check 48h expiry on initial claims; allow resubmitting when changes were requested
  if (claim.status === 'claimed' && new Date(claim.expires_at.replace(' ', 'T') + 'Z').getTime() < Date.now()) {
    db.prepare("UPDATE claims SET status = 'expired' WHERE id = ?").run(claimId);
    return res.status(409).json({ error: 'This 48-hour claim window has expired. Please claim again.' });
  }

  const log = safeJsonParse(claim.status_log_json, []);
  log.unshift({ time: 'Just now', label: 'Submitted GitHub pull request for review' });

  db.prepare(`
    UPDATE claims SET status = 'submitted', github_url = ?, notes = ?, status_log_json = ?
    WHERE id = ?
  `).run(github_url, notes, JSON.stringify(log), claimId);

  const updated = db.prepare('SELECT * FROM claims WHERE id = ?').get(claimId);
  res.json({ claim: { ...updated, status_log: log } });
});

router.delete('/claims/:claimId', requireAuth, (req, res) => {
  const claimId = Number(req.params.claimId);
  const db = getDb();
  const claim = db.prepare('SELECT * FROM claims WHERE id = ? AND user_id = ?').get(claimId, req.user.id);
  if (!claim) return res.status(404).json({ error: 'Claim not found.' });
  if (claim.status === 'approved') {
    return res.status(409).json({ error: 'Approved claims cannot be released.' });
  }

  db.prepare("UPDATE claims SET status = 'released' WHERE id = ?").run(claimId);
  res.json({ ok: true });
});

export default router;

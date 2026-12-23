import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getVerifiedSkillsForUser, parseSkillList, safeJsonParse } from '../services/matcher.js';

const router = Router();

router.get('/queue', requireAuth, requireRole('recruiter', 'admin'), (req, res) => {
  const db = getDb();
  const { search = '', status = '' } = req.query;

  let sql = `
    SELECT c.*, u.name AS candidate_name, u.university AS candidate_university,
           b.title AS bounty_title, b.description AS bounty_description,
           b.acceptance_criteria_json, b.technology, b.skills AS bounty_skills, b.points
    FROM claims c
    JOIN users u ON u.id = c.user_id
    JOIN bounties b ON b.id = c.bounty_id
    WHERE c.status IN ('submitted', 'under_review', 'approved', 'changes_requested')
  `;
  const params = [];

  if (search.trim()) {
    const q = `%${search.trim()}%`;
    sql += ' AND (u.name LIKE ? OR b.title LIKE ? OR b.technology LIKE ?)';
    params.push(q, q, q);
  }
  if (status.trim() && status !== 'all') {
    if (status === 'pending') {
      sql += " AND c.status IN ('submitted', 'under_review')";
    } else {
      sql += ' AND c.status = ?';
      params.push(status.trim());
    }
  }

  sql += " ORDER BY CASE WHEN c.status IN ('submitted','under_review') THEN 0 ELSE 1 END, c.id DESC";
  const rows = db.prepare(sql).all(...params);

  const counts = db.prepare(`
    SELECT
      SUM(CASE WHEN status IN ('submitted', 'under_review') THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
      SUM(CASE WHEN status = 'changes_requested' THEN 1 ELSE 0 END) AS changes_requested
    FROM claims
  `).get();

  const items = rows.map((row) => {
    const verified = getVerifiedSkillsForUser(row.user_id);
    return {
      ...row,
      acceptance_criteria: safeJsonParse(row.acceptance_criteria_json, []),
      candidate_badges_count: verified.badges.length,
      candidate_points: verified.points,
    };
  });

  res.json({
    counts: {
      pending: Number(counts.pending || 0),
      approved: Number(counts.approved || 0),
      changes_requested: Number(counts.changes_requested || 0),
    },
    items,
  });
});

// Post a new job and optional linked screening bounty
router.post('/post-job', requireAuth, requireRole('recruiter', 'admin'), (req, res) => {
  const title = String(req.body.title || '').trim();
  const company = String(req.body.company || req.user.university || 'Partner Company').trim();
  const location = String(req.body.location || 'Lahore, Pakistan').trim();
  const work_mode = String(req.body.work_mode || 'Hybrid').trim();
  const experience_level = String(req.body.experience_level || 'Internship').trim();
  const salary = String(req.body.salary || '').trim();
  const skills = parseSkillList(req.body.skills || '').join(',');
  const description = String(req.body.description || '').trim();

  if (title.length < 3) return res.status(422).json({ error: 'Job title is required.' });
  if (description.length < 10) return res.status(422).json({ error: 'Job description must be at least 10 characters.' });
  if (!['Remote', 'Hybrid', 'On-site'].includes(work_mode)) return res.status(422).json({ error: 'Invalid work mode.' });

  const db = getDb();
  const info = db.prepare(`
    INSERT INTO jobs (title, company, location, work_mode, experience_level, salary, skills, description, source, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Recruiter Posted', NULL)
  `).run(title, company, location, work_mode, experience_level, salary, skills, description);

  const jobId = Number(info.lastInsertRowid);
  let bounty = null;

  if (req.body.attach_bounty && req.body.bounty_title) {
    const bInfo = db.prepare(`
      INSERT INTO bounties (title, description, acceptance_criteria_json, technology, skills, difficulty, points, posted_by, job_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')
    `).run(
      String(req.body.bounty_title).trim(),
      String(req.body.bounty_description || 'Role-specific screening challenge.').trim(),
      JSON.stringify(Array.isArray(req.body.acceptance_criteria) ? req.body.acceptance_criteria : ['Meets role screening specifications', 'Clean GitHub pull request with README']),
      String(req.body.bounty_technology || parseSkillList(skills)[0] || 'JavaScript').trim(),
      String(req.body.bounty_skills || skills).trim(),
      ['Beginner', 'Intermediate', 'Advanced'].includes(req.body.bounty_difficulty) ? req.body.bounty_difficulty : 'Intermediate',
      Number(req.body.bounty_points) || 60,
      company,
      jobId
    );
    bounty = db.prepare('SELECT * FROM bounties WHERE id = ?').get(Number(bInfo.lastInsertRowid));
  }

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  res.status(201).json({ job, bounty });
});

router.post('/:claimId', requireAuth, requireRole('recruiter', 'admin'), (req, res) => {
  const claimId = Number(req.params.claimId);
  const score = Number(req.body.score);
  const decision = String(req.body.decision || '').trim();
  const feedback = String(req.body.feedback || '').trim();

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(422).json({ error: 'Score must be an integer between 1 and 5.' });
  }
  if (!['approved', 'changes_requested'].includes(decision)) {
    return res.status(422).json({ error: 'Decision must be approved or changes_requested.' });
  }
  if (feedback.length < 3) {
    return res.status(422).json({ error: 'Please write brief feedback for the candidate.' });
  }

  const db = getDb();
  const claim = db.prepare(`
    SELECT c.*, b.technology, b.skills AS bounty_skills
    FROM claims c JOIN bounties b ON b.id = c.bounty_id
    WHERE c.id = ?
  `).get(claimId);

  if (!claim) return res.status(404).json({ error: 'Submission not found.' });

  const log = safeJsonParse(claim.status_log_json, []);
  log.unshift({
    time: 'Just now',
    label: decision === 'approved' ? `Approved (${score}/5) by ${req.user.name}` : `Changes requested (${score}/5) by ${req.user.name}`,
  });

  db.prepare(`
    UPDATE claims
    SET status = ?, score = ?, feedback = ?, status_log_json = ?, reviewed_at = datetime('now')
    WHERE id = ?
  `).run(decision, score, feedback, JSON.stringify(log), claimId);

  // Add approved bounty skills to the candidate's profile
  if (decision === 'approved') {
    const profile = db.prepare('SELECT skills FROM profiles WHERE user_id = ?').get(claim.user_id);
    const existing = parseSkillList(profile?.skills || '');
    const added = parseSkillList(`${claim.technology},${claim.bounty_skills}`);
    const merged = parseSkillList([...existing, ...added].join(',')).join(',');
    db.prepare('INSERT OR IGNORE INTO profiles (user_id) VALUES (?)').run(claim.user_id);
    db.prepare("UPDATE profiles SET skills = ?, updated_at = datetime('now') WHERE user_id = ?").run(merged, claim.user_id);
  }

  res.json({ ok: true, status: decision, score });
});

export default router;

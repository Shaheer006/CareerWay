import { Router } from 'express';
import { getDb } from '../db/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  canonicalSkill,
  computeJobMatch,
  extractSkillsFromText,
  parseSkillList,
  safeJsonParse,
} from '../services/matcher.js';

const router = Router();

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const { search = '', work_mode = '', location = '', experience_level = '', skills = '', sort = 'best_match' } = req.query;

  // Public jobs plus the signed-in user's own imported jobs
  let sql = 'SELECT * FROM jobs WHERE (owner_id IS NULL';
  const params = [];
  if (req.user) {
    sql += ' OR owner_id = ?)';
    params.push(req.user.id);
  } else {
    sql += ')';
  }

  if (search.trim()) {
    const q = `%${search.trim()}%`;
    sql += ' AND (title LIKE ? OR company LIKE ? OR skills LIKE ? OR description LIKE ?)';
    params.push(q, q, q, q);
  }

  if (work_mode.trim()) {
    const modes = work_mode.split(',').map((m) => m.trim()).filter(Boolean);
    if (modes.length > 0) {
      sql += ` AND work_mode IN (${modes.map(() => '?').join(',')})`;
      params.push(...modes);
    }
  }

  if (location.trim()) {
    const locs = location.split(',').map((l) => l.trim()).filter(Boolean);
    if (locs.length > 0) {
      sql += ` AND (${locs.map(() => '(location LIKE ? OR work_mode LIKE ?)').join(' OR ')})`;
      for (const l of locs) params.push(`%${l}%`, `%${l}%`);
    }
  }

  if (experience_level.trim()) {
    const levels = experience_level.split(',').map((l) => l.trim()).filter(Boolean);
    if (levels.length > 0) {
      sql += ` AND experience_level IN (${levels.map(() => '?').join(',')})`;
      params.push(...levels);
    }
  }

  if (skills.trim()) {
    const skillTerms = skills.split(',').map((s) => s.trim()).filter(Boolean);
    if (skillTerms.length > 0) {
      sql += ` AND (${skillTerms.map(() => 'skills LIKE ?').join(' OR ')})`;
      for (const s of skillTerms) params.push(`%${s}%`);
    }
  }

  sql += ' ORDER BY id DESC';
  const rows = db.prepare(sql).all(...params);

  const profile = req.user
    ? db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id)
    : null;

  const savedJobIds = new Set(
    req.user
      ? db.prepare('SELECT job_id FROM applications WHERE user_id = ?').all(req.user.id).map((r) => r.job_id)
      : []
  );

  let enriched = rows.map((job) => {
    const match = req.user ? computeJobMatch(job, profile, req.user.id) : null;
    return {
      ...job,
      skills_list: parseSkillList(job.skills),
      match_score: match ? match.score : null,
      matched_count: match ? match.matched_count : null,
      required_count: parseSkillList(job.skills).length,
      is_saved: savedJobIds.has(job.id),
    };
  });

  if (sort === 'best_match' && req.user) {
    enriched.sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0) || a.id - b.id);
  }

  res.json({ total: enriched.length, jobs: enriched });
});

router.post('/import', requireAuth, (req, res) => {
  const title = String(req.body.title || '').trim();
  const company = String(req.body.company || '').trim();
  const location = String(req.body.location || 'Remote').trim();
  const work_mode = String(req.body.work_mode || 'Remote').trim();
  const experience_level = String(req.body.experience_level || 'Internship').trim();
  const salary = String(req.body.salary || '').trim();
  const description = String(req.body.description || '').trim();
  const source_url = String(req.body.source_url || '').trim();

  if (title.length < 3) return res.status(422).json({ error: 'Job title must be at least 3 characters.' });
  if (company.length < 2) return res.status(422).json({ error: 'Company name is required.' });
  if (!['Remote', 'Hybrid', 'On-site'].includes(work_mode)) {
    return res.status(422).json({ error: 'Work mode must be Remote, Hybrid, or On-site.' });
  }
  if (!['Internship', 'Entry', 'Junior'].includes(experience_level)) {
    return res.status(422).json({ error: 'Experience level must be Internship, Entry, or Junior.' });
  }
  if (description.length < 10) {
    return res.status(422).json({ error: 'Please paste a job description (at least 10 characters).' });
  }
  if (source_url) {
    try {
      const parsed = new URL(source_url);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
    } catch {
      return res.status(422).json({ error: 'Source URL must be a valid http(s) link.' });
    }
  }

  const extracted = extractSkillsFromText(`${title} ${description}`);
  const skillsStr = extracted.length > 0 ? extracted.join(',') : 'JavaScript,Git & GitHub';

  const db = getDb();
  const info = db.prepare(`
    INSERT INTO jobs (title, company, location, work_mode, experience_level, salary, skills, description, source, source_url, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    title,
    company,
    location,
    work_mode,
    experience_level,
    salary,
    skillsStr,
    description,
    source_url ? 'LinkedIn Import' : 'Manual Paste',
    source_url,
    req.user.id
  );

  const created = db.prepare('SELECT * FROM jobs WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ ...created, skills_list: parseSkillList(created.skills) });
});

router.get('/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(Number(req.params.id));
  if (!job || (job.owner_id !== null && job.owner_id !== req.user?.id)) {
    return res.status(404).json({ error: 'Job not found.' });
  }
  res.json({ ...job, skills_list: parseSkillList(job.skills) });
});

router.get('/:id/match', optionalAuth, (req, res) => {
  const db = getDb();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(Number(req.params.id));
  if (!job || (job.owner_id !== null && job.owner_id !== req.user?.id)) {
    return res.status(404).json({ error: 'Job not found.' });
  }

  const profile = req.user
    ? db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id)
    : null;

  const analysis = computeJobMatch(job, profile, req.user?.id || null);

  // Bounties linked to this job or matching its skill gaps
  const activeBounties = db.prepare("SELECT * FROM bounties WHERE status = 'Active' ORDER BY points DESC").all();
  const gapCanon = new Set(analysis.gaps.map((g) => canonicalSkill(g.skill)));

  const userClaims = req.user
    ? db.prepare("SELECT * FROM claims WHERE user_id = ? AND status != 'released' ORDER BY id DESC").all(req.user.id)
    : [];
  const claimByBounty = new Map();
  for (const c of userClaims) {
    if (!claimByBounty.has(c.bounty_id)) claimByBounty.set(c.bounty_id, c);
  }

  const recommended = activeBounties
    .filter((b) => {
      if (b.job_id === job.id) return true;
      const bSkills = parseSkillList(`${b.technology},${b.skills}`).map(canonicalSkill);
      return bSkills.some((bs) => gapCanon.has(bs));
    })
    .slice(0, 4)
    .map((b) => ({
      ...b,
      acceptance_criteria: safeJsonParse(b.acceptance_criteria_json, []),
      claim: claimByBounty.get(b.id) || null,
    }));

  const application = req.user
    ? db.prepare('SELECT * FROM applications WHERE user_id = ? AND job_id = ?').get(req.user.id, job.id) || null
    : null;

  const resumes = req.user
    ? db.prepare('SELECT * FROM resumes WHERE user_id = ? AND job_id = ? ORDER BY id DESC').all(req.user.id, job.id)
    : [];

  res.json({
    job: { ...job, skills_list: parseSkillList(job.skills) },
    analysis,
    recommended_bounties: recommended,
    application,
    resumes,
  });
});

export default router;

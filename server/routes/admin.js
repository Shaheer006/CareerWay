import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { seedDatabase } from '../db/seed.js';
import { safeJsonParse } from '../services/matcher.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/stats', (_req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  const jobs = db.prepare('SELECT COUNT(*) AS cnt FROM jobs WHERE owner_id IS NULL').get().cnt;
  const bounties = db.prepare('SELECT COUNT(*) AS cnt FROM bounties').get().cnt;
  const pending_reviews = db.prepare("SELECT COUNT(*) AS cnt FROM claims WHERE status IN ('submitted', 'under_review')").get().cnt;

  res.json({
    users: Number(users),
    seeded_jobs: Number(jobs),
    bounties: Number(bounties),
    pending_reviews: Number(pending_reviews),
  });
});

router.get('/bounties', (req, res) => {
  const db = getDb();
  const search = String(req.query.search || '').trim();
  const rows = search
    ? db.prepare('SELECT * FROM bounties WHERE title LIKE ? OR technology LIKE ? ORDER BY id DESC').all(`%${search}%`, `%${search}%`)
    : db.prepare('SELECT * FROM bounties ORDER BY id DESC').all();

  res.json({
    bounties: rows.map((b) => ({
      ...b,
      acceptance_criteria: safeJsonParse(b.acceptance_criteria_json, []),
    })),
  });
});

router.post('/bounties', (req, res) => {
  const title = String(req.body.title || '').trim();
  const technology = String(req.body.technology || '').trim();
  const difficulty = String(req.body.difficulty || 'Intermediate').trim();
  const points = Number(req.body.points) || 50;
  const status = ['Active', 'Draft'].includes(req.body.status) ? req.body.status : 'Active';
  const description = String(req.body.description || 'Complete the task and submit a clean GitHub PR.').trim();
  const criteria = Array.isArray(req.body.acceptance_criteria)
    ? req.body.acceptance_criteria
    : ['Code compiles cleanly', 'Tests pass', 'README explains setup'];

  if (title.length < 3) return res.status(422).json({ error: 'Template title must be at least 3 characters.' });
  if (!technology) return res.status(422).json({ error: 'Technology is required.' });
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
    return res.status(422).json({ error: 'Invalid difficulty level.' });
  }

  const db = getDb();
  const info = db.prepare(`
    INSERT INTO bounties (title, description, acceptance_criteria_json, technology, skills, difficulty, points, posted_by, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Admin', ?)
  `).run(title, description, JSON.stringify(criteria), technology, req.body.skills || technology, difficulty, points, status);

  const created = db.prepare('SELECT * FROM bounties WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ bounty: { ...created, acceptance_criteria: criteria } });
});

router.put('/bounties/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM bounties WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Bounty template not found.' });

  const title = String(req.body.title ?? existing.title).trim();
  const technology = String(req.body.technology ?? existing.technology).trim();
  const difficulty = String(req.body.difficulty ?? existing.difficulty).trim();
  const points = req.body.points !== undefined ? Number(req.body.points) : existing.points;
  const status = req.body.status !== undefined ? String(req.body.status) : existing.status;
  const description = String(req.body.description ?? existing.description).trim();

  if (title.length < 3) return res.status(422).json({ error: 'Template title must be at least 3 characters.' });
  if (!technology) return res.status(422).json({ error: 'Technology is required.' });
  if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
    return res.status(422).json({ error: 'Invalid difficulty level.' });
  }
  if (!['Active', 'Draft'].includes(status)) {
    return res.status(422).json({ error: 'Invalid status.' });
  }
  if (!Number.isFinite(points) || points < 1) {
    return res.status(422).json({ error: 'Points must be a positive number.' });
  }

  db.prepare(`
    UPDATE bounties SET title = ?, technology = ?, skills = ?, difficulty = ?, points = ?, status = ?, description = ?
    WHERE id = ?
  `).run(title, technology, req.body.skills ?? existing.skills, difficulty, points, status, description, id);

  const updated = db.prepare('SELECT * FROM bounties WHERE id = ?').get(id);
  res.json({ bounty: updated });
});

router.delete('/bounties/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM bounties WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) return res.status(404).json({ error: 'Bounty template not found.' });
  res.status(204).end();
});

router.get('/skills', (_req, res) => {
  const db = getDb();
  const skills = db.prepare('SELECT * FROM skill_taxonomy ORDER BY name ASC').all();
  res.json({ skills });
});

router.post('/skills', (req, res) => {
  const name = String(req.body.name || '').trim();
  const category = String(req.body.category || 'General').trim();
  if (name.length < 2) return res.status(422).json({ error: 'Skill name must be at least 2 characters.' });

  const db = getDb();
  const exists = db.prepare('SELECT id FROM skill_taxonomy WHERE name = ?').get(name);
  if (exists) return res.status(409).json({ error: 'Skill already exists in taxonomy.' });

  const info = db.prepare('INSERT INTO skill_taxonomy (name, category) VALUES (?, ?)').run(name, category);
  const created = db.prepare('SELECT * FROM skill_taxonomy WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ skill: created });
});

router.delete('/skills/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM skill_taxonomy WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) return res.status(404).json({ error: 'Skill not found.' });
  res.status(204).end();
});

router.get('/users', (_req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT id, name, email, role, university, created_at FROM users ORDER BY id DESC').all();
  res.json({ users });
});

router.post('/seed', (req, res) => {
  const reset = Boolean(req.body?.reset);
  const result = seedDatabase({ reset });
  res.json(result);
});

export default router;

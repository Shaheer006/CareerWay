import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { computeJobMatch } from '../services/matcher.js';

const router = Router();
const VALID_STAGES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT a.*, j.title, j.company, j.location, j.work_mode, j.salary, j.skills,
           r.version_label AS resume_version, r.filename AS resume_filename
    FROM applications a
    JOIN jobs j ON j.id = a.job_id
    LEFT JOIN resumes r ON r.id = a.resume_id
    WHERE a.user_id = ?
    ORDER BY a.updated_at DESC, a.id DESC
  `).all(req.user.id);

  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  const enriched = rows.map((row) => ({
    ...row,
    match_score: computeJobMatch(row, profile, req.user.id).score,
  }));

  res.json({ applications: enriched });
});

router.post('/', requireAuth, (req, res) => {
  const jobId = Number(req.body.job_id);
  const status = String(req.body.status || 'Saved');
  const resumeId = req.body.resume_id ? Number(req.body.resume_id) : null;
  const notes = String(req.body.notes || '').trim();

  if (!VALID_STAGES.includes(status)) {
    return res.status(422).json({ error: 'Invalid application status.' });
  }

  const db = getDb();
  const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!job) return res.status(404).json({ error: 'Job not found.' });

  const preserveStatus = Boolean(req.body.preserve_status);

  db.prepare(`
    INSERT INTO applications (user_id, job_id, resume_id, status, notes, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id, job_id) DO UPDATE SET
      status = CASE WHEN ? = 1 THEN applications.status ELSE excluded.status END,
      resume_id = COALESCE(excluded.resume_id, applications.resume_id),
      notes = CASE WHEN excluded.notes != '' THEN excluded.notes ELSE applications.notes END,
      updated_at = datetime('now')
  `).run(req.user.id, jobId, resumeId, status, notes, preserveStatus ? 1 : 0);

  const saved = db.prepare('SELECT * FROM applications WHERE user_id = ? AND job_id = ?').get(req.user.id, jobId);
  res.status(201).json({ application: saved });
});

router.patch('/:id', requireAuth, (req, res) => {
  const appId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?').get(appId, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Application not found.' });

  const nextStatus = req.body.status !== undefined ? String(req.body.status) : existing.status;
  if (!VALID_STAGES.includes(nextStatus)) {
    return res.status(422).json({ error: 'Invalid application status.' });
  }

  const nextNotes = req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes;
  const nextResumeId = req.body.resume_id !== undefined
    ? (req.body.resume_id ? Number(req.body.resume_id) : null)
    : existing.resume_id;

  db.prepare(`
    UPDATE applications SET status = ?, notes = ?, resume_id = ?, updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(nextStatus, nextNotes, nextResumeId, appId, req.user.id);

  const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(appId);
  res.json({ application: updated });
});

router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM applications WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Application not found.' });
  res.status(204).end();
});

export default router;

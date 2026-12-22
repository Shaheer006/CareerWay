import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import { getVerifiedSkillsForUser, safeJsonParse } from '../services/matcher.js';
import { buildResumePdfBuffer } from '../services/pdfResume.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT r.*, j.title AS job_title, j.company
    FROM resumes r
    JOIN jobs j ON j.id = r.job_id
    WHERE r.user_id = ?
    ORDER BY r.id DESC
  `).all(req.user.id);

  res.json({
    resumes: rows.map((r) => ({
      ...r,
      config: safeJsonParse(r.config_json, {}),
    })),
  });
});

router.post('/generate', requireAuth, async (req, res) => {
  const jobId = Number(req.body.job_id);
  const template = String(req.body.template || 'Clean Technical (ATS)').trim();
  const config = req.body.config || {};
  const saveOnly = Boolean(req.body.save_only);

  const db = getDb();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job || (job.owner_id !== null && job.owner_id !== req.user.id)) {
    return res.status(404).json({ error: 'Target job not found.' });
  }

  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!profile || (!profile.skills && !profile.education)) {
    return res.status(422).json({ error: 'Complete your profile skills or education before generating a resume.' });
  }

  const count = db.prepare('SELECT COUNT(*) AS cnt FROM resumes WHERE user_id = ?').get(req.user.id).cnt;
  const versionLabel = `v${Number(count) + 1}`;
  const safeCompany = job.company.replace(/[^A-Za-z0-9]+/g, '');
  const safeRole = job.title.split(' ')[0].replace(/[^A-Za-z0-9]+/g, '');
  const filename = `${versionLabel}_${safeCompany}_${safeRole}.pdf`;

  const info = db.prepare(`
    INSERT INTO resumes (user_id, job_id, version_label, template, config_json, filename)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.id, jobId, versionLabel, template, JSON.stringify(config), filename);

  const resumeId = Number(info.lastInsertRowid);
  const saved = db.prepare(`
    SELECT r.*, j.title AS job_title, j.company
    FROM resumes r JOIN jobs j ON j.id = r.job_id
    WHERE r.id = ?
  `).get(resumeId);

  if (saveOnly) {
    return res.status(201).json({ resume: { ...saved, config } });
  }

  const verified = getVerifiedSkillsForUser(req.user.id);
  const pdfBuffer = await buildResumePdfBuffer({
    user: req.user,
    profile,
    job,
    verified,
    config,
    template,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Resume-Id', String(resumeId));
  res.send(pdfBuffer);
});

router.get('/:id/download', requireAuth, async (req, res) => {
  const db = getDb();
  const resume = db.prepare('SELECT * FROM resumes WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.user.id);
  if (!resume) return res.status(404).json({ error: 'Resume version not found.' });

  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(resume.job_id);
  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  const verified = getVerifiedSkillsForUser(req.user.id);
  const config = safeJsonParse(resume.config_json, {});

  const pdfBuffer = await buildResumePdfBuffer({
    user: req.user,
    profile,
    job: job || { title: 'Software Role', company: 'CareerWay' },
    verified,
    config,
    template: resume.template,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${resume.filename}"`);
  res.send(pdfBuffer);
});

export default router;

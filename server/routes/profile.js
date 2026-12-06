import { Router } from 'express';
import { getDb } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';
import {
  computeProfileStrength,
  getVerifiedSkillsForUser,
  parseSkillList,
  safeJsonParse,
} from '../services/matcher.js';

const router = Router();

function isValidGithubUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && ['github.com', 'www.github.com'].includes(parsed.hostname) && parsed.pathname.length > 1;
  } catch {
    return false;
  }
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  let profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!profile) {
    db.prepare('INSERT OR IGNORE INTO profiles (user_id) VALUES (?)').run(req.user.id);
    profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  }
  const verified = getVerifiedSkillsForUser(req.user.id);
  const strength = computeProfileStrength(profile, verified.badges.length);

  res.json({
    ...req.user,
    ...profile,
    skills_list: parseSkillList(profile.skills),
    projects: safeJsonParse(profile.projects_json, []),
    experience: safeJsonParse(profile.experience_json, []),
    verified_badges: verified.badges,
    verified_proof: verified.proof,
    reputation_points: verified.points,
    profile_strength: strength,
  });
});

router.put('/', requireAuth, (req, res) => {
  const body = req.body || {};
  const github = String(body.github ?? '').trim();
  if (github && !isValidGithubUrl(github)) {
    return res.status(422).json({ error: 'GitHub link must be a valid https://github.com/... URL.' });
  }

  const db = getDb();
  db.prepare('INSERT OR IGNORE INTO profiles (user_id) VALUES (?)').run(req.user.id);

  if (typeof body.name === 'string' && body.name.trim().length >= 2) {
    db.prepare('UPDATE users SET name = ?, university = ? WHERE id = ?').run(
      body.name.trim(),
      String(body.university ?? req.user.university ?? '').trim(),
      req.user.id
    );
  }

  const skillsStr = Array.isArray(body.skills_list)
    ? parseSkillList(body.skills_list.join(',')).join(',')
    : parseSkillList(body.skills ?? '').join(',');

  const projectsJson = Array.isArray(body.projects)
    ? JSON.stringify(body.projects)
    : typeof body.projects_json === 'string'
      ? body.projects_json
      : undefined;

  const experienceJson = Array.isArray(body.experience)
    ? JSON.stringify(body.experience)
    : typeof body.experience_json === 'string'
      ? body.experience_json
      : undefined;

  const current = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);

  db.prepare(`
    UPDATE profiles
    SET headline = ?, education = ?, skills = ?, projects_json = ?, experience_json = ?,
        country = ?, city = ?, preferred_roles = ?, salary_range = ?, work_mode_pref = ?,
        github = ?, linkedin = ?, about = ?, updated_at = datetime('now')
    WHERE user_id = ?
  `).run(
    String(body.headline ?? current.headline).trim(),
    String(body.education ?? current.education).trim(),
    body.skills !== undefined || body.skills_list !== undefined ? skillsStr : current.skills,
    projectsJson ?? current.projects_json,
    experienceJson ?? current.experience_json,
    String(body.country ?? current.country).trim(),
    String(body.city ?? current.city).trim(),
    String(body.preferred_roles ?? current.preferred_roles).trim(),
    String(body.salary_range ?? current.salary_range).trim(),
    String(body.work_mode_pref ?? current.work_mode_pref).trim(),
    body.github !== undefined ? github : current.github,
    String(body.linkedin ?? current.linkedin).trim(),
    String(body.about ?? current.about).trim(),
    req.user.id
  );

  const updatedUser = db.prepare('SELECT id, name, email, role, university, created_at FROM users WHERE id = ?').get(req.user.id);
  const updatedProfile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  const verified = getVerifiedSkillsForUser(req.user.id);

  res.json({
    ...updatedUser,
    ...updatedProfile,
    skills_list: parseSkillList(updatedProfile.skills),
    projects: safeJsonParse(updatedProfile.projects_json, []),
    experience: safeJsonParse(updatedProfile.experience_json, []),
    verified_badges: verified.badges,
    verified_proof: verified.proof,
    reputation_points: verified.points,
    profile_strength: computeProfileStrength(updatedProfile, verified.badges.length),
  });
});

router.get('/verified-skills', requireAuth, (req, res) => {
  const verified = getVerifiedSkillsForUser(req.user.id);
  res.json({
    badges: verified.badges,
    proof: verified.proof,
    points: verified.points,
  });
});

router.get('/taxonomy', (_req, res) => {
  const db = getDb();
  const skills = db.prepare('SELECT id, name, category FROM skill_taxonomy ORDER BY name ASC').all();
  res.json({ skills });
});

export default router;

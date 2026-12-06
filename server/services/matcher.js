import { getDb } from '../db/database.js';

// Common skill name aliases used during matching
const SKILL_ALIASES = {
  'git': 'git & github',
  'git & github': 'git & github',
  'github': 'git & github',
  'jest': 'unit testing (jest)',
  'unit testing (jest)': 'unit testing (jest)',
  'html': 'html/css',
  'css': 'html/css',
  'html/css': 'html/css',
  'html5/css3': 'html/css',
  'rest': 'rest api',
  'rest api': 'rest api',
  'rest apis': 'rest api',
};

export function canonicalSkill(skill) {
  const key = String(skill || '').trim().toLowerCase();
  return SKILL_ALIASES[key] || key;
}

export function parseSkillList(str) {
  if (!str) return [];
  const seen = new Set();
  const out = [];
  for (const raw of String(str).split(',')) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

export function extractSkillsFromText(text) {
  const db = getDb();
  const taxonomy = db.prepare('SELECT name FROM skill_taxonomy').all().map((r) => r.name);
  const content = String(text || '');
  const matched = [];
  for (const skill of taxonomy) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![\\w])${escaped}(?![\\w])`, 'i');
    if (regex.test(content)) {
      matched.push(skill);
    }
  }
  return matched;
}

export function getVerifiedSkillsForUser(userId) {
  const db = getDb();
  const rows = db.prepare(`
    SELECT b.id AS bounty_id, b.title, b.technology, b.skills, b.points,
           c.github_url, c.score, c.reviewed_at
    FROM claims c
    JOIN bounties b ON b.id = c.bounty_id
    WHERE c.user_id = ? AND c.status = 'approved'
    ORDER BY c.reviewed_at DESC, c.id DESC
  `).all(userId);

  const badgeMap = new Map();
  let totalPoints = 0;
  for (const row of rows) {
    totalPoints += Number(row.points || 0);
    const list = parseSkillList(`${row.technology},${row.skills}`);
    for (const s of list) {
      const canon = canonicalSkill(s);
      if (!badgeMap.has(canon)) {
        badgeMap.set(canon, { skill: s, github_url: row.github_url, bounty_title: row.title });
      }
    }
  }

  return {
    badges: [...badgeMap.values()].map((b) => b.skill),
    badgeMap,
    proof: rows,
    points: totalPoints,
  };
}

export function computeProfileStrength(profile, verifiedCount = 0) {
  if (!profile) return 0;
  let score = 0;
  if (profile.headline) score += 12;
  if (profile.education) score += 16;
  const skillCount = parseSkillList(profile.skills).length;
  if (skillCount >= 5) score += 20;
  else if (skillCount > 0) score += 10;
  if (profile.city && profile.preferred_roles) score += 14;
  if (profile.github) score += 12;
  const projects = safeJsonParse(profile.projects_json, []);
  if (projects.length > 0) score += 14;
  if (verifiedCount > 0) score += 12;
  return Math.min(100, score);
}

export function computeJobMatch(job, profile, userId) {
  const required = parseSkillList(job.skills);
  const ownedList = parseSkillList(profile?.skills || '');
  const ownedCanonical = new Set(ownedList.map(canonicalSkill));

  const verified = userId
    ? getVerifiedSkillsForUser(userId)
    : { badgeMap: new Map(), badges: [], proof: [], points: 0 };

  const matched = [];
  const gaps = [];

  required.forEach((reqSkill, index) => {
    const canon = canonicalSkill(reqSkill);
    const verifiedEntry = verified.badgeMap.get(canon);
    const isVerified = Boolean(verifiedEntry);
    const isOwned = ownedCanonical.has(canon) || isVerified;

    if (isOwned) {
      matched.push({
        skill: reqSkill,
        verified: isVerified,
        proof_url: verifiedEntry?.github_url || '',
      });
    } else {
      let priority = 'Medium';
      if (index < Math.ceil(required.length * 0.5) || gaps.length < 2) priority = 'High';
      else if (index >= required.length - 1) priority = 'Partial';
      gaps.push({ skill: reqSkill, priority });
    }
  });

  const skillRatio = required.length > 0 ? matched.length / required.length : 0;
  const hasEdu = profile?.education ? 1 : 0;
  const hasExp =
    safeJsonParse(profile?.experience_json, []).length > 0 ||
    safeJsonParse(profile?.projects_json, []).length > 0
      ? 1
      : 0;

  // Score breakdown: 84% required skills, 8% education, 8% projects/experience
  const score =
    required.length > 0 && matched.length > 0
      ? Math.min(100, Math.round(skillRatio * 84 + hasEdu * 8 + hasExp * 8))
      : 0;

  return {
    score,
    matched_count: matched.length,
    required_count: required.length,
    education_match: hasEdu,
    experience_match: hasExp,
    matched,
    gaps,
    method: 'Deterministic skill-overlap score (84% required skills + 8% education + 8% projects/experience).',
  };
}

export function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

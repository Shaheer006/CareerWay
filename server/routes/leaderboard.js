import { Router } from 'express';
import { getDb } from '../db/database.js';
import { parseSkillList } from '../services/matcher.js';

const router = Router();

router.get('/', (req, res) => {
  const db = getDb();
  const { search = '', technology = '', period = 'month' } = req.query;

  const candidates = db.prepare(`
    SELECT u.id, u.name, u.university, p.headline, p.github
    FROM users u
    LEFT JOIN profiles p ON p.user_id = u.id
    WHERE u.role = 'candidate'
  `).all();

  const dateFilter = period === 'month' ? "AND c.reviewed_at >= datetime('now', '-30 days')" : '';
  const approvedClaims = db.prepare(`
    SELECT c.user_id, c.reviewed_at, b.technology, b.skills, b.points
    FROM claims c
    JOIN bounties b ON b.id = c.bounty_id
    WHERE c.status = 'approved' ${dateFilter}
  `).all();

  const claimsByUser = new Map();
  for (const row of approvedClaims) {
    if (!claimsByUser.has(row.user_id)) claimsByUser.set(row.user_id, []);
    claimsByUser.get(row.user_id).push(row);
  }

  let ranked = candidates.map((cand) => {
    const userClaims = claimsByUser.get(cand.id) || [];
    const filteredClaims = technology.trim()
      ? userClaims.filter((cl) =>
          `${cl.technology},${cl.skills}`.toLowerCase().includes(technology.trim().toLowerCase())
        )
      : userClaims;

    const points = filteredClaims.reduce((sum, cl) => sum + Number(cl.points || 0), 0);
    const verifiedSkills = parseSkillList(
      filteredClaims.map((cl) => cl.technology || cl.skills).join(',')
    );

    return {
      id: cand.id,
      name: cand.name,
      university: cand.university || 'University Student',
      headline: cand.headline || '',
      github: cand.github || '',
      badges_count: filteredClaims.length,
      verified_skills: verifiedSkills.slice(0, 3),
      points,
    };
  });

  if (technology.trim()) {
    ranked = ranked.filter((r) => r.points > 0);
  }

  // Assign ranks before applying the search filter so ranks stay accurate
  ranked.sort((a, b) => b.points - a.points || b.badges_count - a.badges_count || a.name.localeCompare(b.name));
  ranked = ranked.map((r, idx) => ({ rank: idx + 1, ...r }));

  const top3 = ranked.slice(0, 3);
  const totalAll = ranked.length;

  if (search.trim()) {
    const q = search.trim().toLowerCase();
    ranked = ranked.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.university.toLowerCase().includes(q) ||
        r.verified_skills.some((s) => s.toLowerCase().includes(q))
    );
  }

  // Weekly points for sidebar
  const activeWeek = db.prepare(`
    SELECT u.name, SUM(b.points) AS recent_points
    FROM claims c
    JOIN users u ON u.id = c.user_id
    JOIN bounties b ON b.id = c.bounty_id
    WHERE c.status = 'approved' AND c.reviewed_at >= datetime('now', '-7 days')
    GROUP BY u.id
    ORDER BY recent_points DESC
    LIMIT 5
  `).all();

  const technologies = db.prepare("SELECT DISTINCT technology FROM bounties WHERE technology != '' ORDER BY technology ASC")
    .all()
    .map((r) => r.technology);

  res.json({
    total: ranked.length,
    total_all: totalAll,
    top3,
    leaderboard: ranked,
    active_this_week: activeWeek,
    technologies,
  });
});

export default router;

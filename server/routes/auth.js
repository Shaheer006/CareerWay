import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const university = String(req.body.university || '').trim();

  if (name.length < 2) {
    return res.status(422).json({ error: 'Please provide your full name (at least 2 characters).' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(422).json({ error: 'Enter a valid email address.' });
  }
  if (password.length < 8) {
    return res.status(422).json({ error: 'Password must be at least 8 characters.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, university) VALUES (?, ?, ?, ?, ?)'
  ).run(name, email, hash, 'candidate', university);

  const userId = Number(info.lastInsertRowid);
  db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(userId);

  const user = db.prepare('SELECT id, name, email, role, university, created_at FROM users WHERE id = ?').get(userId);
  return res.status(201).json({ token: signToken(user), user });
});

router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    return res.status(422).json({ error: 'Email and password are required.' });
  }

  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    university: row.university,
    created_at: row.created_at,
  };
  return res.json({ token: signToken(user), user });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;

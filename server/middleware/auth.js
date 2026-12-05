import jwt from 'jsonwebtoken';
import { getDb } from '../db/database.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'CAREERWAY_LOCAL_DEV_SECRET_CHANGE_IN_PROD';

export function signToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: '3d' }
  );
}

function loadUserFromHeader(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const db = getDb();
    const user = db.prepare('SELECT id, name, email, role, university, created_at FROM users WHERE id = ?').get(Number(payload.sub));
    return user || null;
  } catch {
    return null;
  }
}

export function optionalAuth(req, _res, next) {
  req.user = loadUserFromHeader(req.headers.authorization);
  next();
}

export function requireAuth(req, res, next) {
  const user = loadUserFromHeader(req.headers.authorization);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}.` });
    }
    next();
  };
}

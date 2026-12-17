import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'senja-diseduh-jwt-secret-2026';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const dk = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  return `${salt}$${dk}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes('$')) return false;
  const [salt, expectedHex] = storedHash.split('$');
  const dk = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
  const a = Buffer.from(dk, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createAccessToken(username, adminId) {
  return jwt.sign(
    { sub: username, admin_id: adminId, role: 'admin' },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

export function getCurrentAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ detail: 'Token admin tidak ditemukan. Silakan login terlebih dahulu.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.role !== 'admin') {
      return res.status(403).json({ detail: 'Akses khusus admin.' });
    }
    req.admin = payload;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ detail: 'Sesi login telah berakhir.' });
    }
    return res.status(401).json({ detail: 'Token tidak valid.' });
  }
}

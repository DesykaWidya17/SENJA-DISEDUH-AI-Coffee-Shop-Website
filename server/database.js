import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { hashPassword } from './auth.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'rag_db.json');

const EMPTY_DB = {
  counters: { roles: 0, admins: 0, documents: 0, chunks: 0, usageLogs: 0 },
  roles: [],
  admins: [],
  documents: [],
  document_roles: [], // { document_id, role_id }
  document_chunks: [], // { id, document_id, chunk_index, text, embedding }
  ai_usage_logs: []
};

export function readDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    return structuredClone(EMPTY_DB);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    return {
      ...structuredClone(EMPTY_DB),
      ...parsed,
      counters: { ...EMPTY_DB.counters, ...(parsed.counters || {}) }
    };
  } catch {
    return structuredClone(EMPTY_DB);
  }
}

export function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

export function initDb() {
  const db = readDb();
  const now = new Date().toISOString();

  const defaultRoles = [
    { name: 'pelanggan', description: 'Akses informasi menu, layanan, pembayaran, membership & reservasi untuk pelanggan' },
    { name: 'staff', description: 'Akses SOP internal barista, kasir POS, stok minimum & kebijakan margin khusus staff/admin' }
  ];

  for (const r of defaultRoles) {
    const exists = db.roles.find((x) => x.name.toLowerCase() === r.name.toLowerCase());
    if (!exists) {
      db.counters.roles += 1;
      db.roles.push({
        id: db.counters.roles,
        name: r.name,
        description: r.description,
        created_at: now
      });
    }
  }

  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || '123456789';
  const existingAdmin = db.admins.find((a) => a.username === adminUsername);
  if (!existingAdmin) {
    db.counters.admins += 1;
    db.admins.push({
      id: db.counters.admins,
      username: adminUsername,
      password_hash: hashPassword(adminPassword),
      created_at: now
    });
  }

  writeDb(db);
}

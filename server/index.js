import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';

import { createAccessToken, getCurrentAdmin, verifyPassword } from './auth.js';
import { initDb, readDb, writeDb } from './database.js';
import { extractTextFromBuffer } from './extractor.js';
import { chunkText, generateAnswer, generateEmbedding, searchChunksByRole } from './rag.js';
import {
  getWhatsAppState,
  logoutWhatsAppClient,
  normalizeIndonesianPhone,
  restartWhatsAppClient,
  sendWhatsAppMessage,
  startWhatsAppClient
} from './whatsapp.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_DIR = path.resolve(__dirname, '..');
const DATASET_DIR = path.join(BASE_DIR, 'dataset');
const UPLOAD_DIR = path.join(BASE_DIR, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

const PORT = process.env.PORT || 3001;

// ---------- Seed Default Coffee Shop Knowledge Base (mirip seed_default_documents) ----------
async function seedDefaultDocuments() {
  if (!fs.existsSync(DATASET_DIR)) return;
  const db = readDb();
  if (db.documents.length > 0) return;

  const pelangganRole = db.roles.find((r) => r.name.toLowerCase() === 'pelanggan');
  const staffRole = db.roles.find((r) => r.name.toLowerCase() === 'staff');
  if (!pelangganRole || !staffRole) return;

  const files = fs.readdirSync(DATASET_DIR).sort();
  for (const filename of files) {
    const ext = path.extname(filename).toLowerCase();
    if (!['.txt', '.md', '.pdf', '.docx', '.csv', '.xlsx'].includes(ext)) continue;

    const fullPath = path.join(DATASET_DIR, filename);
    const buffer = fs.readFileSync(fullPath);

    let extractedText = '';
    try {
      extractedText = await extractTextFromBuffer(buffer, filename);
    } catch {
      continue;
    }
    if (!extractedText) continue;

    const chunks = chunkText(extractedText);
    if (chunks.length === 0) continue;

    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storedFilename = `default_${safeName}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, storedFilename), buffer);

    db.counters.documents += 1;
    const docId = db.counters.documents;
    const docTitle = path.basename(filename, ext).replace(/_/g, ' ');
    const now = new Date().toISOString();

    db.documents.push({
      id: docId,
      title: docTitle,
      filename: storedFilename,
      file_type: ext.replace('.', '') || 'txt',
      total_chunks: chunks.length,
      is_active: true,
      uploaded_at: now
    });

    // SOP Internal hanya untuk role 'staff' (RBAC isolation), dokumen lain untuk 'pelanggan' & 'staff'
    const isStaffOnly = filename.toLowerCase().includes('sop_internal');
    const targetRoleIds = isStaffOnly ? [staffRole.id] : [pelangganRole.id, staffRole.id];

    for (const rid of targetRoleIds) {
      db.document_roles.push({ document_id: docId, role_id: rid });
    }

    chunks.forEach((ch, idx) => {
      db.counters.chunks += 1;
      db.document_chunks.push({
        id: db.counters.chunks,
        document_id: docId,
        chunk_index: idx,
        text: ch,
        embedding: generateEmbedding(ch)
      });
    });
  }

  writeDb(db);
}

// ---------- 1. Health & Status ----------
app.get('/api/status', (req, res) => {
  const wa = getWhatsAppState();
  res.json({
    service: 'SENJA DISEDUH RAG & WhatsApp QR Gateway',
    status: 'ONLINE',
    whatsappStatus: wa.status,
    whatsappPhone: wa.connectedPhone,
    groqConfigured: Boolean((process.env.GROQ_API_KEY || '').trim()),
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim() && !process.env.GEMINI_API_KEY.includes('your_gemini')),
    timestamp: new Date().toISOString()
  });
});

// ---------- 2. Admin JWT Auth (mirip /api/auth/login & /api/auth/me) ----------
app.post('/api/auth/login', (req, res) => {
  const { username = '', password = '' } = req.body || {};
  const db = readDb();
  const admin = db.admins.find((a) => a.username === username.trim());

  if (!admin || !verifyPassword(password, admin.password_hash)) {
    return res.status(401).json({ detail: 'Username atau password admin salah.' });
  }

  const token = createAccessToken(admin.username, admin.id);
  return res.json({ success: true, token, username: admin.username, role: 'admin' });
});

app.get('/api/auth/me', getCurrentAdmin, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

// ---------- 3. WhatsApp QR Barcode Endpoints (Tanpa Meta Cloud API) ----------
app.get('/api/whatsapp/qr', (req, res) => {
  res.json({ success: true, ...getWhatsAppState() });
});

app.post('/api/whatsapp/connect', async (req, res) => {
  const state = await startWhatsAppClient();
  res.json({ success: true, ...state });
});

app.post('/api/whatsapp/restart', async (req, res) => {
  const state = await restartWhatsAppClient();
  res.json({ success: true, ...state });
});

app.post('/api/whatsapp/logout', async (req, res) => {
  const state = await logoutWhatsAppClient();
  res.json({ success: true, ...state });
});

// ---------- 4. User Registration Activation via Linked WhatsApp QR ----------
app.post('/api/auth/send-activation', async (req, res) => {
  const { name = 'Member Senja', phone, email, activationLink } = req.body || {};
  if (!phone || !activationLink) {
    return res.status(400).json({ error: 'Nomor WhatsApp dan link aktivasi wajib diisi.' });
  }

  const normalizedPhone = normalizeIndonesianPhone(phone);
  const waMessage = [
    `Halo *${name}*! 👋`,
    ``,
    `Terima kasih sudah mendaftar akun di *SENJA DISEDUH* ("Sejenak nikmati senja sambil nyeduh kopi").`,
    `Email terdaftar: ${email || '-'}`,
    ``,
    `Klik link aktivasi berikut untuk mengaktifkan akun Anda agar bisa login dan mulai memesan:`,
    `${activationLink}`,
    ``,
    `_Abaikan pesan ini jika Anda tidak merasa mendaftar._`
  ].join('\n');

  const directSend = await sendWhatsAppMessage(phone, waMessage);

  return res.json({
    success: true,
    deliveryMode: directSend.sent ? 'whatsapp_qr_direct' : 'wa_preview',
    phone: normalizedPhone,
    message: waMessage,
    waUrl: `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(waMessage)}`
  });
});

// ---------- 5. Role CRUD (RBAC Management) ----------
app.get('/api/roles', (req, res) => {
  const db = readDb();
  const roles = db.roles.map((r) => ({
    ...r,
    document_count: db.document_roles.filter((dr) => dr.role_id === r.id).length
  }));
  res.json({ success: true, roles });
});

app.post('/api/roles', getCurrentAdmin, (req, res) => {
  const roleName = String(req.body?.name || '').trim().toLowerCase();
  const description = String(req.body?.description || '').trim();
  if (!roleName) return res.status(400).json({ detail: 'Nama role tidak boleh kosong.' });

  const db = readDb();
  if (db.roles.some((r) => r.name.toLowerCase() === roleName)) {
    return res.status(400).json({ detail: `Role '${roleName}' sudah ada.` });
  }

  db.counters.roles += 1;
  const newRole = {
    id: db.counters.roles,
    name: roleName,
    description,
    created_at: new Date().toISOString()
  };
  db.roles.push(newRole);
  writeDb(db);

  res.status(201).json({ success: true, role: newRole });
});

app.delete('/api/roles/:roleId', getCurrentAdmin, (req, res) => {
  const roleId = Number(req.params.roleId);
  const db = readDb();
  const found = db.roles.find((r) => r.id === roleId);
  if (!found) return res.status(404).json({ detail: 'Role tidak ditemukan.' });

  db.roles = db.roles.filter((r) => r.id !== roleId);
  db.document_roles = db.document_roles.filter((dr) => dr.role_id !== roleId);
  writeDb(db);

  res.json({ success: true, message: `Role '${found.name}' berhasil dihapus.` });
});

// ---------- 6. Document Knowledge Base Routes (Admin Only) ----------
app.get('/api/documents', getCurrentAdmin, (req, res) => {
  const db = readDb();
  const docs = [...db.documents]
    .sort((a, b) => b.id - a.id)
    .map((doc) => {
      const roleIds = db.document_roles
        .filter((dr) => dr.document_id === doc.id)
        .map((dr) => dr.role_id);
      const roles = db.roles
        .filter((r) => roleIds.includes(r.id))
        .map((r) => ({ id: r.id, name: r.name }));
      return { ...doc, roles };
    });

  res.json({ success: true, documents: docs });
});

app.get('/api/documents/:docId/chunks', getCurrentAdmin, (req, res) => {
  const docId = Number(req.params.docId);
  const db = readDb();
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return res.status(404).json({ detail: 'Dokumen tidak ditemukan.' });

  const chunks = db.document_chunks
    .filter((c) => c.document_id === docId)
    .sort((a, b) => a.chunk_index - b.chunk_index)
    .map((c) => ({ chunk_index: c.chunk_index, text: c.text }));

  res.json({ success: true, document: doc, chunks });
});

app.post('/api/documents/upload', getCurrentAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ detail: 'File wajib dipilih.' });

  let parsedRoleIds = [];
  try {
    const rawIds = String(req.body?.role_ids || '').trim();
    parsedRoleIds = rawIds.startsWith('[')
      ? JSON.parse(rawIds).map(Number)
      : rawIds.split(',').map((x) => Number(x.trim())).filter(Boolean);
  } catch {
    return res.status(400).json({ detail: 'Format role_ids tidak valid.' });
  }

  if (parsedRoleIds.length === 0) {
    return res.status(400).json({ detail: 'Pilih minimal satu role untuk dokumen ini.' });
  }

  let extractedText = '';
  try {
    extractedText = await extractTextFromBuffer(req.file.buffer, req.file.originalname);
  } catch (err) {
    return res.status(400).json({ detail: err.message });
  }

  if (!extractedText) {
    return res.status(400).json({ detail: 'Teks tidak dapat diekstrak dari dokumen ini.' });
  }

  const chunks = chunkText(extractedText);
  if (chunks.length === 0) {
    return res.status(400).json({ detail: 'Dokumen tidak menghasilkan chunk teks.' });
  }

  const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storedFilename = `${Date.now()}_${safeName}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, storedFilename), req.file.buffer);

  const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase() || 'txt';
  const docTitle = String(req.body?.title || '').trim() || path.basename(req.file.originalname, path.extname(req.file.originalname));

  const db = readDb();
  db.counters.documents += 1;
  const docId = db.counters.documents;

  db.documents.push({
    id: docId,
    title: docTitle,
    filename: storedFilename,
    file_type: ext,
    total_chunks: chunks.length,
    is_active: true,
    uploaded_at: new Date().toISOString()
  });

  for (const rid of parsedRoleIds) {
    if (db.roles.some((r) => r.id === rid)) {
      db.document_roles.push({ document_id: docId, role_id: rid });
    }
  }

  chunks.forEach((ch, idx) => {
    db.counters.chunks += 1;
    db.document_chunks.push({
      id: db.counters.chunks,
      document_id: docId,
      chunk_index: idx,
      text: ch,
      embedding: generateEmbedding(ch)
    });
  });

  writeDb(db);
  res.status(201).json({
    success: true,
    message: `Dokumen '${docTitle}' berhasil diunggah (${chunks.length} chunks).`,
    document_id: docId
  });
});

app.patch('/api/documents/:docId/toggle', getCurrentAdmin, (req, res) => {
  const docId = Number(req.params.docId);
  const db = readDb();
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return res.status(404).json({ detail: 'Dokumen tidak ditemukan.' });

  doc.is_active = !doc.is_active;
  writeDb(db);

  res.json({
    success: true,
    is_active: doc.is_active,
    message: `Dokumen '${doc.title}' berhasil ${doc.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`
  });
});

app.delete('/api/documents/:docId', getCurrentAdmin, (req, res) => {
  const docId = Number(req.params.docId);
  const db = readDb();
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return res.status(404).json({ detail: 'Dokumen tidak ditemukan.' });

  db.documents = db.documents.filter((d) => d.id !== docId);
  db.document_roles = db.document_roles.filter((dr) => dr.document_id !== docId);
  db.document_chunks = db.document_chunks.filter((dc) => dc.document_id !== docId);
  writeDb(db);

  const filePath = path.join(UPLOAD_DIR, doc.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  res.json({ success: true, message: `Dokumen '${doc.title}' berhasil dihapus.` });
});

// ---------- 7. Public RAG Chat Route (Role-Filtered RBAC) ----------
app.post('/api/chat', async (req, res) => {
  const question = String(req.body?.question || '').trim();
  const roleName = String(req.body?.role || 'pelanggan').trim().toLowerCase();

  if (!question) return res.status(400).json({ detail: 'Pertanyaan tidak boleh kosong.' });

  const db = readDb();
  const roleRow = db.roles.find((r) => r.name.toLowerCase() === roleName);
  if (!roleRow) return res.status(404).json({ detail: `Role '${roleName}' tidak ditemukan.` });

  const relevantChunks = searchChunksByRole(question, roleRow.name, 5, 0.16);
  const result = await generateAnswer(question, roleRow.name, relevantChunks);

  res.json({
    success: true,
    role: roleRow.name,
    answer: result.answer,
    sources: result.sources,
    provider: result.provider,
    model: result.model
  });
});

// Backward-compatible alias for floating chat widget
app.post('/api/chat/looping', async (req, res) => {
  const message = String(req.body?.message || '').trim();
  const role = String(req.body?.role || 'pelanggan').trim().toLowerCase();
  if (!message) return res.status(400).json({ error: 'Message is required' });

  const relevantChunks = searchChunksByRole(message, role, 5, 0.16);
  const result = await generateAnswer(message, role, relevantChunks);

  res.json({
    success: true,
    reply: result.answer,
    sources: result.sources,
    engine: `${result.provider.toUpperCase()} (${result.model}) • RAG RBAC`
  });
});

// ---------- 8. Public Document Preview Modal (Role-Filtered) ----------
app.get('/api/public/documents/:docId', async (req, res) => {
  const docId = Number(req.params.docId);
  const roleName = String(req.query.role || 'pelanggan').trim().toLowerCase();
  const db = readDb();

  const roleRow = db.roles.find((r) => r.name.toLowerCase() === roleName);
  const doc = db.documents.find((d) => d.id === docId && d.is_active !== false);
  const allowed = roleRow && doc && db.document_roles.some((dr) => dr.document_id === doc.id && dr.role_id === roleRow.id);

  if (!allowed) {
    return res.status(404).json({ detail: 'Dokumen tidak ditemukan atau tidak tersedia untuk role ini.' });
  }

  let fullText = '';
  const filePath = path.join(UPLOAD_DIR, doc.filename);
  if (fs.existsSync(filePath)) {
    try {
      fullText = await extractTextFromBuffer(fs.readFileSync(filePath), doc.filename);
    } catch {
      fullText = '';
    }
  }
  if (!fullText) {
    fullText = db.document_chunks
      .filter((c) => c.document_id === doc.id)
      .sort((a, b) => a.chunk_index - b.chunk_index)
      .map((c) => c.text)
      .join('\n\n');
  }

  res.json({
    success: true,
    document: doc,
    url: `/uploads/${doc.filename}`,
    content: fullText
  });
});

// ---------- 9. AI Usage & Quota Monitoring (mirip /api/admin/groq-quota) ----------
app.get('/api/admin/ai-quota', getCurrentAdmin, (req, res) => {
  const db = readDb();
  const logs = db.ai_usage_logs || [];
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayLogs = logs.filter((l) => String(l.created_at || '').startsWith(todayPrefix));
  const latestWithLimits = logs.find((l) => l.limit_requests !== null || l.limit_tokens !== null) || null;

  res.json({
    success: true,
    has_groq_key: Boolean(groqKey && !groqKey.includes('your_groq')),
    has_gemini_key: Boolean(geminiKey && !geminiKey.includes('your_gemini')),
    configured_model: groqKey ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile') : 'gemini-2.0-flash',
    latest: latestWithLimits,
    today: {
      requests_today: todayLogs.length,
      total_tokens_today: todayLogs.reduce((acc, l) => acc + (l.total_tokens || 0), 0)
    },
    total: {
      total_requests: logs.length,
      total_tokens: logs.reduce((acc, l) => acc + (l.total_tokens || 0), 0)
    },
    recent_logs: logs.slice(0, 10)
  });
});

// ---------- 10. Multi-Agent Team Discussion Orchestrator ----------
app.post('/api/agents/discuss', async (req, res) => {
  const { period = 'Harian', businessSnapshot } = req.body;
  const { revenue = 0, expense = 0, lowStockItems = [], topMenu = 'Senja Signature Aren Latte', leadsCount = 5 } = businessSnapshot || {};
  const netProfit = revenue - expense;

  res.json({
    period,
    timestamp: new Date().toLocaleString('id-ID'),
    agents: [
      {
        agent: 'Finance Agent',
        role: 'Analis Arus Kas & Profitabilitas',
        message: `Laporan ${period}: Total pemasukan tercatat Rp ${revenue.toLocaleString('id-ID')} dengan pengeluaran Rp ${expense.toLocaleString('id-ID')}. Laba bersih sementara berada di angka Rp ${netProfit.toLocaleString('id-ID')} (Margin ${revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0}%).`
      },
      {
        agent: 'Logistics & Stock Agent',
        role: 'Pengawas Gudang & Bahan Baku',
        message: lowStockItems.length > 0
          ? `PERINGATAN STOK: Terdapat ${lowStockItems.length} bahan baku di bawah batas minimum (${lowStockItems.map((i) => i.name).join(', ')}).`
          : `Seluruh stok bahan baku dalam kondisi aman di atas batas minimum.`
      },
      {
        agent: 'Sales & POS Agent',
        role: 'Analis Penjualan & Performa Menu',
        message: `Menu terlaris dipimpin oleh ${topMenu}, diikuti Twilight Hologram Cold Brew dan Almond Croissant Feuilleté.`
      },
      {
        agent: 'Social Media & WA Lead Agent',
        role: 'Analis Konversi Sosmed & WhatsApp QR RAG Bot',
        message: `Tercatat ${leadsCount} prospek aktif dari Sosmed & WhatsApp QR RAG Chatbot.`
      },
      {
        agent: 'AI Manager (Orchestrator)',
        role: 'Sintesis Keputusan untuk Manager',
        message: `REKOMENDASI UTAMA (${period.toUpperCase()}): Setujui restock prioritas, jalankan promo Senja Pairing, dan pantau Knowledge Base RAG.`
      }
    ]
  });
});

// Initialize DB, Seed Coffee Shop Dataset & Start Server
initDb();
seedDefaultDocuments()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🌅 SENJA DISEDUH Server berjalan di http://localhost:${PORT}`);
      if (String(process.env.WA_QR_AUTOSTART || 'true').toLowerCase() === 'true') {
        startWhatsAppClient();
      }
    });
  })
  .catch((err) => {
    console.error('Startup error:', err);
  });

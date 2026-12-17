import dotenv from 'dotenv';
import Groq from 'groq-sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { readDb, writeDb } from './database.js';

dotenv.config();

const VECTOR_SIZE = 384;

export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashToken(token) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function generateEmbedding(text) {
  const normalized = normalizeText(text);
  const vector = new Array(VECTOR_SIZE).fill(0);
  if (!normalized) return vector;

  const words = normalized.split(' ');
  for (const word of words) {
    vector[hashToken(`w:${word}`) % VECTOR_SIZE] += 2.0;
    const padded = ` ${word} `;
    for (const n of [3, 4, 5]) {
      if (padded.length >= n) {
        for (let i = 0; i <= padded.length - n; i += 1) {
          const ngram = padded.slice(i, i + n);
          vector[hashToken(`ng:${ngram}`) % VECTOR_SIZE] += 0.5;
        }
      }
    }
  }

  for (let i = 0; i < words.length - 1; i += 1) {
    const bigram = `${words[i]}_${words[i + 1]}`;
    vector[hashToken(`bg:${bigram}`) % VECTOR_SIZE] += 1.5;
  }

  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) return vector;
  return vector.map((v) => v / norm);
}

export function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

const STOPWORDS_ID = new Set([
  'apa', 'itu', 'ini', 'yang', 'dan', 'atau', 'di', 'ke', 'dari', 'untuk',
  'dengan', 'adalah', 'ialah', 'merupakan', 'ya', 'kah', 'dong', 'sih', 'nih',
  'bagaimana', 'gimana', 'kenapa', 'mengapa', 'bedanya', 'perbedaan', 'sama',
  'antara', 'cara', 'berapa', 'kapan', 'siapa', 'dimana', 'mana', 'saja',
  'sebutkan', 'jelaskan', 'tolong', 'coba', 'bisa', 'mau', 'tanya', 'tentang',
  'soal', 'mengenai', 'terkait', 'kalau', 'kalo', 'jika', 'bila', 'apakah'
]);

export function lexicalBonus(question, title, chunkText) {
  const rawWords = normalizeText(question).split(' ').filter(Boolean);
  let qWords = rawWords.filter((w) => w.length >= 2 && !STOPWORDS_ID.has(w));
  if (qWords.length === 0) qWords = rawWords.filter((w) => w.length >= 2);
  if (qWords.length === 0) return 0;

  const titleTokens = new Set(normalizeText(title).split(' '));
  const normChunk = normalizeText(chunkText);
  const chunkTokens = new Set(normChunk.split(' '));

  const titleHits = qWords.filter((w) => titleTokens.has(w)).length;
  const textHits = qWords.filter((w) => chunkTokens.has(w)).length;
  const phrase = qWords.join(' ');
  const phraseBonus = qWords.length >= 2 && normChunk.includes(phrase) ? 0.25 : 0;

  return (
    Math.min(textHits / qWords.length, 1.0) * 0.25 +
    Math.min(titleHits / qWords.length, 1.0) * 0.20 +
    phraseBonus
  );
}

function splitLongBlock(block, chunkSize = 900, overlap = 150) {
  if (block.length <= chunkSize) return [block];
  const chunks = [];
  let start = 0;

  while (start < block.length) {
    let end = Math.min(start + chunkSize, block.length);
    if (end < block.length) {
      const minSplit = start + Math.floor(chunkSize * 0.5);
      let splitPos = block.lastIndexOf('\n\n', end);
      if (splitPos < minSplit) splitPos = block.lastIndexOf('\n', end);
      if (splitPos < minSplit) splitPos = block.lastIndexOf(' ', end);
      if (splitPos >= minSplit) end = splitPos;
    }

    const piece = block.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= block.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return chunks;
}

export function chunkText(text, chunkSize = 900, overlap = 150) {
  const clean = String(text || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) return [];

  const blocks = [];
  const lines = clean.split('\n');
  let buf = [];
  let inTable = false;

  const flushBuf = (isTable) => {
    if (buf.length > 0) {
      const content = buf.join('\n').trim();
      if (content) blocks.push({ content, isTable });
      buf = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const isTblLine = trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2;
    if (isTblLine) {
      if (!inTable) {
        flushBuf(false);
        inTable = true;
      }
      buf.push(line);
    } else {
      if (inTable) {
        flushBuf(true);
        inTable = false;
      }
      if (trimmed === '') flushBuf(false);
      else buf.push(line);
    }
  }
  flushBuf(inTable);

  const chunks = [];
  let current = '';

  for (const { content, isTable } of blocks) {
    if (isTable) {
      if (current && current.length + 2 + content.length <= Math.max(chunkSize, 1400)) {
        current = `${current}\n\n${content}`;
      } else {
        if (current) {
          chunks.push(current);
          current = '';
        }
        if (content.length <= 2000) {
          chunks.push(content);
        } else {
          const tblLines = content.split('\n');
          const header = tblLines.length >= 2 ? tblLines.slice(0, 2).join('\n') : '';
          let sub = header;
          for (const row of tblLines.slice(2)) {
            if (sub.length + 1 + row.length > chunkSize && sub !== header) {
              chunks.push(sub);
              sub = header ? `${header}\n${row}` : row;
            } else {
              sub = sub ? `${sub}\n${row}` : row;
            }
          }
          if (sub) chunks.push(sub);
        }
      }
      continue;
    }

    if (content.length > chunkSize) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      chunks.push(...splitLongBlock(content, chunkSize, overlap));
      continue;
    }

    if (!current) {
      current = content;
    } else if (current.length + 2 + content.length <= chunkSize) {
      current = `${current}\n\n${content}`;
    } else {
      chunks.push(current);
      current = content;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export function searchChunksByRole(question, roleName, topK = 5, minScore = 0.16) {
  if (!question || !question.trim()) return [];

  const db = readDb();
  const roleRow = db.roles.find((r) => r.name.toLowerCase() === roleName.trim().toLowerCase());
  if (!roleRow) return [];

  const allowedDocIds = new Set(
    db.document_roles
      .filter((dr) => dr.role_id === roleRow.id)
      .map((dr) => dr.document_id)
  );

  const activeDocs = new Map(
    db.documents
      .filter((d) => d.is_active !== false && allowedDocIds.has(d.id))
      .map((d) => [d.id, d])
  );

  if (activeDocs.size === 0) return [];

  const qEmbedding = generateEmbedding(question);
  const scored = [];

  for (const ch of db.document_chunks) {
    const doc = activeDocs.get(ch.document_id);
    if (!doc) continue;

    const vecScore = cosineSimilarity(qEmbedding, ch.embedding);
    const bonus = lexicalBonus(question, doc.title, ch.text);
    const totalScore = vecScore + bonus;

    if (totalScore >= minScore) {
      scored.push({
        chunk_id: ch.id,
        document_id: doc.id,
        document_title: doc.title,
        document_filename: doc.filename,
        chunk_index: ch.chunk_index,
        text: ch.text,
        score: Number(totalScore.toFixed(4))
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export function getUniqueSources(chunks) {
  const seen = new Map();
  for (const ch of chunks) {
    if (!seen.has(ch.document_id)) {
      seen.set(ch.document_id, {
        document_id: ch.document_id,
        title: ch.document_title,
        filename: ch.document_filename,
        url: `/uploads/${ch.document_filename}`,
        score: ch.score
      });
    }
  }
  return Array.from(seen.values());
}

const GREETING_PATTERNS = new Set([
  'hai', 'halo', 'hallo', 'hi', 'hello', 'hey', 'p',
  'pagi', 'selamat pagi', 'siang', 'selamat siang',
  'sore', 'selamat sore', 'malam', 'selamat malam',
  'assalamualaikum', 'apa kabar', 'siapa kamu', 'kamu siapa',
  'terima kasih', 'makasih', 'thanks', 'thank you', 'oke', 'ok', 'sip'
]);

export function isGreetingOrSmalltalk(question) {
  const cleaned = normalizeText(question);
  if (!cleaned) return false;
  if (GREETING_PATTERNS.has(cleaned)) return true;
  const words = cleaned.split(' ');
  const greetingWords = new Set(['hai', 'halo', 'hallo', 'hi', 'hello', 'assalamualaikum', 'makasih', 'thanks']);
  return words.length <= 3 && words.some((w) => greetingWords.has(w));
}

function logAiUsage({ provider, model, promptTokens = 0, completionTokens = 0, totalTokens = 0, headers = null, status = 'success' }) {
  try {
    const db = readDb();
    db.counters.usageLogs += 1;
    const h = headers || {};
    const toInt = (val) => {
      const n = Number(val);
      return Number.isFinite(n) && val !== null && val !== '' ? Math.trunc(n) : null;
    };
    db.ai_usage_logs.unshift({
      id: db.counters.usageLogs,
      provider,
      model,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: totalTokens,
      limit_requests: toInt(h['x-ratelimit-limit-requests']),
      remaining_requests: toInt(h['x-ratelimit-remaining-requests']),
      reset_requests: String(h['x-ratelimit-reset-requests'] || ''),
      limit_tokens: toInt(h['x-ratelimit-limit-tokens']),
      remaining_tokens: toInt(h['x-ratelimit-remaining-tokens']),
      reset_tokens: String(h['x-ratelimit-reset-tokens'] || ''),
      status,
      created_at: new Date().toISOString()
    });
    db.ai_usage_logs = db.ai_usage_logs.slice(0, 200);
    writeDb(db);
  } catch {
    // non-fatal
  }
}

export async function generateAnswer(question, roleName, relevantChunks) {
  if (!relevantChunks || relevantChunks.length === 0) {
    if (isGreetingOrSmalltalk(question)) {
      const cleaned = normalizeText(question);
      if (cleaned.includes('terima kasih') || cleaned.includes('makasih') || cleaned.includes('thanks')) {
        return {
          answer: 'Sama-sama Kak! Jika masih ada pertanyaan seputar menu SENJA DISEDUH, reservasi, atau pembayaran, silakan tanyakan lagi ya ☕✨',
          sources: [],
          provider: 'local',
          model: 'smalltalk'
        };
      }
      return {
        answer: 'Halo Kak! Selamat datang di *SENJA DISEDUH* ("Sejenak nikmati senja sambil nyeduh kopi") ☕✨\n\nSilakan tanyakan seputar *73 menu kopi, mocktail & makanan*, *harga*, *cara pembayaran (QRIS / Cash Kasir / Bank VA)*, *program membership*, atau *reservasi meja*!',
        sources: [],
        provider: 'local',
        model: 'smalltalk'
      };
    }

    return {
      answer: `Maaf Kak, informasi tersebut belum tersedia atau tidak termasuk dalam akses role '${roleName}' saat ini.`,
      sources: [],
      provider: 'local',
      model: 'rbac-guard'
    };
  }

  const sources = getUniqueSources(relevantChunks);
  const context = relevantChunks.map((c) => `[${c.document_title}]\n${c.text}`).join('\n\n---\n\n');

  const systemPrompt =
    'Kamu adalah "Senja AI", Asisten Resmi & Virtual Barista Coffee Shop "SENJA DISEDUH" ("Sejenak nikmati senja sambil nyeduh kopi"). ' +
    'Jawablah pertanyaan secara langsung hanya berdasarkan informasi referensi yang disediakan, tanpa mengarang fakta baru. ' +
    'ATURAN KONSISTENSI: ' +
    '1) Jangan pernah menyebut frasa seperti "berdasarkan dokumen", "dalam dokumen", "menurut konteks", atau merujuk pada kata "dokumen"/"konteks" dalam jawabanmu. ' +
    '2) Sampaikan informasi secara ramah, ringkas, rapi (boleh memakai bullet/poin dan harga Rupiah yang akurat) seolah-olah itu adalah pengetahuan langsung layanan SENJA DISEDUH. ' +
    '3) Jika informasi benar-benar tidak ada pada referensi, katakan dengan sopan bahwa informasi tersebut belum tersedia saat ini. ' +
    '4) Akhiri dengan kalimat ajakan atau pertanyaan lanjutan singkat yang ramah agar pelanggan terbantu.';

  const userPrompt = `Role pengguna: ${roleName}\nPertanyaan: ${question}\n\nReferensi informasi:\n${context}\n\nJawablah dengan bahasa Indonesia yang hangat, rapi, dan akurat.`;

  // Priority 1: Groq Cloud LLM (if GROQ_API_KEY configured)
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  const groqModel = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  if (groqKey && !groqKey.includes('your_groq')) {
    try {
      const client = new Groq({ apiKey: groqKey });
      const rawResp = await client.chat.completions.withResponse({
        model: groqModel,
        temperature: 0.1,
        max_tokens: 700,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      });
      const completion = rawResp.data;
      const headers = Object.fromEntries(rawResp.response.headers.entries());
      const usage = completion.usage || {};
      logAiUsage({
        provider: 'groq',
        model: groqModel,
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0,
        headers,
        status: 'success'
      });
      const rawAnswer = (completion.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      return { answer: rawAnswer || 'Maaf, model tidak mengembalikan jawaban.', sources, provider: 'groq', model: groqModel };
    } catch (err) {
      logAiUsage({ provider: 'groq', model: groqModel, status: 'error' });
      console.warn('Groq API error, falling back to Gemini/RAG extract:', err.message);
    }
  }

  // Priority 2: Google Gemini (already configured in .env)
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (geminiKey && !geminiKey.includes('your_gemini')) {
    const geminiModel = 'gemini-2.0-flash';
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({ model: geminiModel, systemInstruction: systemPrompt });
      const result = await model.generateContent(userPrompt);
      const text = result.response.text().trim();
      const meta = result.response.usageMetadata || {};
      logAiUsage({
        provider: 'gemini',
        model: geminiModel,
        promptTokens: meta.promptTokenCount || 0,
        completionTokens: meta.candidatesTokenCount || 0,
        totalTokens: meta.totalTokenCount || 0,
        status: 'success'
      });
      return { answer: text, sources, provider: 'gemini', model: geminiModel };
    } catch (err) {
      logAiUsage({ provider: 'gemini', model: geminiModel, status: 'error' });
      console.warn('Gemini API error, using RAG extractive fallback:', err.message);
    }
  }

  // Priority 3: Offline RAG Extractive Fallback (still RBAC-filtered!)
  const topSnippet = relevantChunks.slice(0, 2).map((c) => c.text).join('\n\n');
  return {
    answer: `Berikut informasi yang ditemukan untuk pertanyaan Anda:\n\n${topSnippet}\n\nAda menu atau layanan lain yang ingin Kakak tanyakan?`,
    sources,
    provider: 'rag-local',
    model: 'extractive-rbac'
  };
}

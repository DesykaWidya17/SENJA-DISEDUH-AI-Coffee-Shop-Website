import fs from 'fs';
import pkg from 'whatsapp-web.js';
import QRCode from 'qrcode';
import qrcodeTerminal from 'qrcode-terminal';
import { searchChunksByRole, generateAnswer } from './rag.js';

const { Client, LocalAuth } = pkg;

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

function findBrowserExecutable() {
  for (const p of BROWSER_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

const waState = {
  status: 'idle', // idle | initializing | qr_ready | authenticated | connected | error
  qrDataUrl: null,
  qrRaw: null,
  connectedPhone: null,
  connectedName: null,
  lastError: null,
  updatedAt: new Date().toISOString()
};

let client = null;
let isStarting = false;

function setState(patch) {
  Object.assign(waState, patch, { updatedAt: new Date().toISOString() });
}

export function getWhatsAppState() {
  return { ...waState };
}

export function normalizeIndonesianPhone(rawPhone = '') {
  const digits = String(rawPhone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export async function startWhatsAppClient() {
  if (isStarting || waState.status === 'connected' || waState.status === 'qr_ready') {
    return getWhatsAppState();
  }

  isStarting = true;
  setState({ status: 'initializing', lastError: null, qrDataUrl: null });

  try {
    const executablePath = findBrowserExecutable();
    client = new Client({
      authStrategy: new LocalAuth({ dataPath: '.wwebjs_auth' }),
      puppeteer: {
        headless: true,
        ...(executablePath ? { executablePath } : {}),
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu'
        ]
      }
    });

    client.on('qr', async (qr) => {
      try {
        console.log('\n📱 [SENJA DISEDUH WA] Scan Barcode QR ini lewat WhatsApp HP (Perangkat Tertaut):');
        qrcodeTerminal.generate(qr, { small: true });
        const dataUrl = await QRCode.toDataURL(qr, {
          width: 300,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' }
        });
        setState({ status: 'qr_ready', qrDataUrl: dataUrl, qrRaw: qr, lastError: null });
      } catch (err) {
        setState({ status: 'error', lastError: err.message });
      }
    });

    client.on('authenticated', () => {
      console.log('🔐 [SENJA DISEDUH WA] Terautentikasi! Menunggu koneksi siap...');
      setState({ status: 'authenticated', qrDataUrl: null, qrRaw: null });
    });

    client.on('ready', () => {
      const info = client.info || {};
      const phone = info.wid?.user || null;
      const name = info.pushname || 'Senja Diseduh WA';
      console.log(`✅ [SENJA DISEDUH WA] Terhubung sebagai ${name} (${phone || 'WA'})!`);
      setState({
        status: 'connected',
        qrDataUrl: null,
        qrRaw: null,
        connectedPhone: phone,
        connectedName: name,
        lastError: null
      });
    });

    client.on('auth_failure', (msg) => {
      console.error('❌ [SENJA DISEDUH WA] Auth failure:', msg);
      setState({ status: 'error', lastError: `Auth gagal: ${msg}`, qrDataUrl: null });
    });

    client.on('disconnected', (reason) => {
      console.warn('⚠️ [SENJA DISEDUH WA] Terputus:', reason);
      setState({
        status: 'idle',
        qrDataUrl: null,
        qrRaw: null,
        connectedPhone: null,
        connectedName: null,
        lastError: `Terputus: ${reason}`
      });
    });

    // Auto-reply incoming WhatsApp chats using RBAC RAG Engine (role: 'pelanggan')
    client.on('message', async (msg) => {
      try {
        if (!msg.body || msg.fromMe || msg.from.endsWith('@g.us') || msg.from === 'status@broadcast') {
          return;
        }
        const incomingText = msg.body.trim();
        console.log(`📩 [WA Incoming] ${msg.from}: ${incomingText}`);

        const relevantChunks = searchChunksByRole(incomingText, 'pelanggan', 5, 0.16);
        const result = await generateAnswer(incomingText, 'pelanggan', relevantChunks);
        await msg.reply(result.answer);
        console.log(`📤 [WA Replied] Ke ${msg.from} (${result.provider}/${result.model})`);
      } catch (err) {
        console.error('WA auto-reply error:', err.message);
      }
    });

    await client.initialize();
  } catch (err) {
    console.error('Gagal menginisialisasi WhatsApp QR Client:', err.message);
    setState({ status: 'error', lastError: err.message });
  } finally {
    isStarting = false;
  }

  return getWhatsAppState();
}

export async function logoutWhatsAppClient() {
  try {
    if (client) {
      await client.logout();
      await client.destroy();
    }
  } catch {
    // ignore cleanup errors
  } finally {
    client = null;
    isStarting = false;
    setState({
      status: 'idle',
      qrDataUrl: null,
      qrRaw: null,
      connectedPhone: null,
      connectedName: null,
      lastError: null
    });
  }
  return getWhatsAppState();
}

export async function restartWhatsAppClient() {
  await logoutWhatsAppClient();
  return startWhatsAppClient();
}

export async function sendWhatsAppMessage(rawPhone, text) {
  const normalized = normalizeIndonesianPhone(rawPhone);
  if (!normalized || !client || waState.status !== 'connected') {
    return { sent: false, normalizedPhone: normalized, reason: 'WhatsApp QR belum terhubung.' };
  }

  try {
    const chatId = `${normalized}@c.us`;
    const isReg = await client.isRegisteredUser(chatId);
    if (!isReg) {
      return { sent: false, normalizedPhone: normalized, reason: 'Nomor belum terdaftar di WhatsApp.' };
    }
    await client.sendMessage(chatId, text);
    console.log(`📤 [WA Sent Direct] Ke ${normalized}`);
    return { sent: true, normalizedPhone: normalized };
  } catch (err) {
    return { sent: false, normalizedPhone: normalized, reason: err.message };
  }
}

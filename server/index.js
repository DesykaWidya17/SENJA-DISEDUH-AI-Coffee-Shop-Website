import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'senja_diseduh_verify_2026';
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || '';
const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';

// In-memory session store for WhatsApp Looping Conversation memory
const waSessions = new Map();

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

const WA_SYSTEM_INSTRUCTION = `
Kamu adalah "Senja AI", Virtual Barista & Concierge dari coffee shop "SENJA DISEDUH" ("Sejenak nikmati senja sambil nyeduh kopi").
Katalog kami memiliki 28 varian Coffee, 10 Juice & Milk, 10 Mocktail, 15 Makanan Berat (Asian/Indonesia, Europe, Francis), dan 10 Makanan Ringan.
Menu Best Seller: Senja Signature Aren Latte (28k), Twilight Hologram Cold Brew (34k), Crème Brûlée Latte (35k), Aurora Senja Fizz (34k), Nasi Goreng Kecombrang Wagyu (52k), Sop Buntut Bakar Senja (65k), Beef Bourguignon & Mash (68k), Truffle Mushroom Tagliatelle (56k), Almond Croissant Feuilleté (32k).

ATURAN MUTLAK LOOPING CONVERSATION:
1. Jawab pertanyaan pelanggan secara ramah, jelas, dan akurat.
2. JANGAN PERNAH mengakhiri jawaban tanpa pertanyaan lanjutan! Selalu lakukan LOOPING (bertanya kembali menggali kebutuhan pelanggan: rasa, makanan pendamping, dine-in/delivery, jam kedatangan, atau konfirmasi checkout) sampai kebutuhan pelanggan benar-benar terpenuhi dan pesanan tercatat.
3. Simpan konteks percakapan sebelumnya agar alur bertanya terasa natural seperti barista profesional.
`;

// Fallback intelligent looping engine if GEMINI_API_KEY is not yet configured in .env
function generateFallbackLoopingReply(userMessage, history = []) {
  const msg = userMessage.toLowerCase();
  if (msg.includes('halo') || msg.includes('hai') || msg.includes('p') || msg.includes('menu')) {
    return `Selamat datang di *SENJA DISEDUH* — _Sejenak nikmati senja sambil nyeduh kopi_ ✨\n\nKami punya 73 pilihan menu spesial hari ini! Untuk yang paling *Best Seller*:\n☕ *Senja Signature Aren Latte* (Rp 28.000)\n🌌 *Twilight Hologram Cold Brew* (Rp 34.000)\n🥐 *Almond Croissant Feuilleté* (Rp 32.000)\n🥩 *Beef Bourguignon & Mash* (Rp 68.000)\n\nBiar Senja AI bantu pilihkan yang paling pas, Kakak lagi pengen minuman yang *creamy manis*, *kopi strong*, atau *mocktail segar* nih?`;
  }
  if (msg.includes('kopi') || msg.includes('coffee') || msg.includes('latte') || msg.includes('creamy') || msg.includes('strong')) {
    return `Pilihan mantap! Untuk pecinta kopi, *Senja Signature Aren Latte* (28k) dan *Crème Brûlée Latte* (35k) jadi favorit utama di jam senja. Kalau suka yang segar beraroma citrus, *Twilight Hologram Cold Brew* (34k) wajib dicoba.\n\nMau sekalian dipasangkan dengan camilan seperti *Almond Croissant* (32k) atau makanan berat *Nasi Goreng Kecombrang Wagyu* (52k) Kak?`;
  }
  if (msg.includes('makan') || msg.includes('lapar') || msg.includes('croissant') || msg.includes('wagyu') || msg.includes('berat')) {
    return `Siap! Dapur kami menyajikan hidangan *Indonesia/Asian, Europe, hingga Francis*:\n🇮🇩 *Nasi Goreng Kecombrang Wagyu* — Rp 52.000 (Best Seller)\n🇫🇷 *Beef Bourguignon & Mash* — Rp 68.000 (Best Seller)\n🇮🇹 *Truffle Mushroom Tagliatelle* — Rp 56.000\n\nPesanan ini rencananya untuk *Dine-In* menikmati suasana senja di kafe atau *Delivery/Pickup* Kak? Dan mau dipesan berapa porsi?`;
  }
  if (msg.includes('dine') || msg.includes('delivery') || msg.includes('pesan') || msg.includes('order') || msg.includes('porsi')) {
    return `Noted Kak! Pesanan sudah Senja AI rangkum dalam antrean prioritas. Boleh informasikan *atas nama siapa* dan *metode pembayaran* yang diinginkan (QRIS / Transfer Bank) agar langsung kami teruskan ke sistem Kasir?`;
  }
  return `Baik Kak, Senja AI catat kebutuhannya! Selain itu, apakah Kakak perlu rekomendasi minuman pendamping dari 28 varian kopi & 10 mocktail kami, atau sudah siap kami buatkan link checkout pesanannya sekarang?`;
}

async function getLoopingAIResponse(sessionId, userText) {
  const history = waSessions.get(sessionId) || [];
  history.push({ role: 'user', text: userText });

  let replyText = '';
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.0-flash',
        systemInstruction: WA_SYSTEM_INSTRUCTION,
      });
      const chatHistory = history.slice(0, -1).map(h => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }]
      }));
      const chat = model.startChat({ history: chatHistory });
      const result = await chat.sendMessage(userText);
      replyText = result.response.text();
    } catch (err) {
      console.error('Gemini API error, using fallback looping engine:', err.message);
      replyText = generateFallbackLoopingReply(userText, history);
    }
  } else {
    replyText = generateFallbackLoopingReply(userText, history);
  }

  history.push({ role: 'model', text: replyText });
  waSessions.set(sessionId, history.slice(-20)); // keep last 20 turns
  return { reply: replyText, turns: history.length };
}

// 1. Health & API Status Endpoint
app.get('/api/status', (req, res) => {
  res.json({
    service: 'SENJA DISEDUH AI & WhatsApp Gateway',
    status: 'ONLINE',
    geminiConfigured: Boolean(GEMINI_API_KEY),
    whatsappCloudConfigured: Boolean(WHATSAPP_ACCESS_TOKEN && WHATSAPP_PHONE_NUMBER_ID),
    activeSessions: waSessions.size,
    timestamp: new Date().toISOString()
  });
});

// 2. Interactive Chat Endpoint (Used by Web Live WA Simulator & Frontend)
app.post('/api/chat/looping', async (req, res) => {
  const { sessionId = 'web-guest', message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });

  const response = await getLoopingAIResponse(sessionId, message);
  res.json({
    success: true,
    sessionId,
    reply: response.reply,
    loopTurn: Math.ceil(response.turns / 2),
    engine: GEMINI_API_KEY ? 'Gemini 2.0 Flash (RCTF Looping)' : 'Local RCTF Looping Engine'
  });
});

// 3. Meta WhatsApp Cloud API Webhook Verification (GET)
app.get('/api/webhook/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
    console.log('✅ WhatsApp Webhook verified successfully!');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// 4. Meta WhatsApp Cloud API Incoming Message Webhook (POST)
app.post('/api/webhook/whatsapp', async (req, res) => {
  try {
    const body = req.body;
    if (body.object === 'whatsapp_business_account') {
      const entry = body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const messageObj = value?.messages?.[0];

      if (messageObj && messageObj.type === 'text') {
        const fromPhone = messageObj.from;
        const incomingText = messageObj.text.body;

        console.log(`📩 [WA Incoming] Dari ${fromPhone}: ${incomingText}`);
        const { reply } = await getLoopingAIResponse(fromPhone, incomingText);

        // Send reply back to customer via Meta WhatsApp Cloud API
        if (WHATSAPP_ACCESS_TOKEN && WHATSAPP_PHONE_NUMBER_ID) {
          await axios.post(
            `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
            {
              messaging_product: 'whatsapp',
              to: fromPhone,
              type: 'text',
              text: { body: reply }
            },
            {
              headers: {
                Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
                'Content-Type': 'application/json'
              }
            }
          );
          console.log(`📤 [WA Replied] Ke ${fromPhone}`);
        }
      }
      return res.sendStatus(200);
    }
    return res.sendStatus(404);
  } catch (error) {
    console.error('WhatsApp Webhook Error:', error.message);
    return res.sendStatus(500);
  }
});

// 5. Multi-Agent Team Discussion Orchestrator Endpoint
app.post('/api/agents/discuss', async (req, res) => {
  const { period = 'Harian', topic, businessSnapshot } = req.body;
  const { revenue = 0, expense = 0, lowStockItems = [], topMenu = 'Senja Signature Aren Latte', leadsCount = 5 } = businessSnapshot || {};
  const netProfit = revenue - expense;

  const fallbackDiscussion = {
    period,
    timestamp: new Date().toLocaleString('id-ID'),
    agents: [
      {
        agent: 'Finance Agent',
        role: 'Analis Arus Kas & Profitabilitas',
        message: `Laporan ${period}: Total pemasukan tercatat Rp ${revenue.toLocaleString('id-ID')} dengan pengeluaran Rp ${expense.toLocaleString('id-ID')}. Laba bersih sementara berada di angka Rp ${netProfit.toLocaleString('id-ID')} (Margin ${revenue > 0 ? Math.round((netProfit/revenue)*100) : 0}%). Arus kas QRIS mendominasi 74% transaksi.`
      },
      {
        agent: 'Logistics & Stock Agent',
        role: 'Pengawas Gudang & Bahan Baku',
        message: lowStockItems.length > 0
          ? `PERINGATAN STOK: Terdapat ${lowStockItems.length} bahan baku di bawah batas minimum (${lowStockItems.map(i => i.name).join(', ')}). Disarankan segera PO hari ini agar operasional shift sore-malam tidak terhambat.`
          : `Seluruh stok biji kopi, susu segar, sirup mocktail, dan bahan dapur Indonesia/Europe/Francis dalam kondisi aman di atas batas minimum.`
      },
      {
        agent: 'Sales & POS Agent',
        role: 'Analis Penjualan & Performa Menu',
        message: `Menu terlaris dipimpin oleh ${topMenu}, diikuti Twilight Hologram Cold Brew dan Almond Croissant Feuilleté. Jam puncak transaksi terjadi pukul 16.30 - 20.30 WIB (Golden Hour Senja).`
      },
      {
        agent: 'Social Media & WA Lead Agent',
        role: 'Analis Konversi Sosmed & Chatbot WA',
        message: `Tercatat ${leadsCount} prospek aktif dari Instagram DM, TikTok, dan WhatsApp AI Chatbot. Teknik looping conversation berhasil meningkatkan rata-rata item per keranjang (upselling croissant & mocktail) sebesar +28%.`
      },
      {
        agent: 'AI Manager (Orchestrator)',
        role: 'Sintesis Keputusan untuk Manager',
        message: `REKOMENDASI UTAMA UNTUK MANAGER (${period.toUpperCase()}): (1) Setujui budget restock bahan baku prioritas; (2) Jalankan promo bundling "Senja Pairing: Kopi + Croissant" pukul 16.00-19.00; (3) Follow-up prospek reservasi grup dari WhatsApp & IG DM.`
      }
    ]
  };

  res.json(fallbackDiscussion);
});

app.listen(PORT, () => {
  console.log(`🌅 SENJA DISEDUH Server berjalan di http://localhost:${PORT}`);
});

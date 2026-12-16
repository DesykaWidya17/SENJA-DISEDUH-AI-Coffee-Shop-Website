import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Sparkles, RefreshCw, PhoneCall, CheckCircle2 } from 'lucide-react';

export default function FloatingWhatsAppBot({ onQuickOrderAdd }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loopCount, setLoopCount] = useState(1);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Halo Kak! Selamat datang di *SENJA DISEDUH* — _Sejenak nikmati senja sambil nyeduh kopi_ ✨\n\nAku Senja AI (terhubung ke WhatsApp Business API). Kami punya *28 varian Coffee*, *10 Juice & Milk*, *10 Mocktail*, plus *25 makanan Asian/Indonesia, Europe & Francis*!\n\nBiar aku bantu pilihkan, Kakak lagi pengen minuman kopi yang *creamy manis*, *strong espresso*, atau *mocktail segar* nih?',
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      isLooping: true
    }
  ]);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Client-side smart looping fallback if backend server isn't running yet
  const localLoopingFallback = (text, turn) => {
    const q = text.toLowerCase();
    if (q.includes('creamy') || q.includes('manis') || q.includes('latte') || q.includes('kopi')) {
      return `Wah pas banget! Untuk pecinta rasa creamy & manis berkarakter, ini *Best Seller* kita:\n• *Senja Signature Aren Latte* (Rp 28.000)\n• *Crème Brûlée Latte* (Rp 35.000)\n• *Pandan Klepon Latte* (Rp 31.000)\n\nBiar makin lengkap menikmati senja, mau dipasangkan dengan *Almond Croissant* (Rp 32k) atau makanan berat *Nasi Goreng Kecombrang Wagyu* (Rp 52k) Kak?`;
    }
    if (q.includes('segar') || q.includes('mocktail') || q.includes('non') || q.includes('jus')) {
      return `Kalau mau yang segar berkilau warna senja, cobain *Aurora Senja Fizz* (Rp 34.000) atau *Lychee Rose Elixir* (Rp 32.000) — keduanya Best Seller!\n\nKakak rencananya mau *Dine-In* santai di kafe atau *Delivery/Takeaway* nih? Dan buat berapa orang Kak?`;
    }
    if (q.includes('makan') || q.includes('croissant') || q.includes('wagyu') || q.includes('francis') || q.includes('europe')) {
      return `Siap! Dapur kami punya menu autentik lintas negara:\n🇮🇩 *Sop Buntut Bakar Senja* (Rp 65.000 - Best Seller)\n🇫🇷 *Beef Bourguignon & Mash* (Rp 68.000 - Best Seller)\n🇮🇹 *Truffle Mushroom Tagliatelle* (Rp 56.000)\n\nMau sekalian Senja AI catatkan ke keranjang pesanan sekarang, atau masih ada menu lain yang ingin Kakak tanyakan?`;
    }
    if (q.includes('pesan') || q.includes('order') || q.includes('dine') || q.includes('delivery') || q.includes('ya') || q.includes('mau')) {
      return `Mantap Kak! Kebutuhan Kakak sudah aku kunci dalam daftar prioritas. Boleh info *Nama Pemesan* dan *Catatan Khusus* (misal: Less Sugar / Extra Ice) supaya langsung masuk ke layar Kasir & Barista kita?`;
    }
    return `Siap Kak, sudah aku catat detailnya! Sebelum aku teruskan ke Barista, apakah masih ada tambahan camilan ringan seperti *Pisang Goreng Madu Keju* (Rp 25k) atau *Truffle Fries* (Rp 32k) yang ingin disertakan?`;
  };

  const handleSend = async (customText) => {
    const query = (customText || input).trim();
    if (!query) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    if (!customText) setInput('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/chat/looping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: 'web-customer-demo', message: query })
      });
      if (res.ok) {
        const data = await res.json();
        setLoopCount(data.loopTurn || loopCount + 1);
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: 'bot',
          text: data.reply,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          isLooping: true
        }]);
      } else {
        throw new Error('Offline mode');
      }
    } catch {
      setTimeout(() => {
        const reply = localLoopingFallback(query, loopCount + 1);
        setLoopCount(prev => prev + 1);
        setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: 'bot',
          text: reply,
          time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          isLooping: true
        }]);
        setIsTyping(false);
      }, 650);
      return;
    }
    setIsTyping(false);
  };

  const openRealWhatsApp = () => {
    const lastMessages = messages.slice(-3).map(m => `${m.sender === 'user' ? 'Pelanggan' : 'Senja AI'}: ${m.text}`).join('\n');
    const waText = encodeURIComponent(`Halo Admin SENJA DISEDUH! Saya lanjut dari AI Chatbot Website:\n\n${lastMessages}`);
    window.open(`https://wa.me/6281234567890?text=${waText}`, '_blank');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Floating Chat Window */}
      {isOpen && (
        <div className="mb-4 w-[360px] sm:w-[400px] rounded-3xl holo-glass border border-pink-400/30 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="holo-gradient-bg p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-lg shadow-inner">
                ☕
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-display font-bold text-sm">Senja AI — WA Concierge</h4>
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-emerald-400/30 border border-emerald-200/50 font-semibold">
                    API LIVE
                  </span>
                </div>
                <p className="text-[11px] text-white/90 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Looping Mode Aktif (Putaran #{loopCount})
                </p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-xl bg-black/20 hover:bg-black/40 transition">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Looping Info Banner */}
          <div className="bg-fuchsia-950/60 border-b border-white/10 px-4 py-2 text-[11px] text-pink-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Bot selalu menggali kebutuhanmu hingga tuntas
            </span>
            <button onClick={openRealWhatsApp} className="text-emerald-300 hover:underline font-semibold flex items-center gap-1">
              <PhoneCall className="w-3 h-3" /> Lanjut ke WA
            </button>
          </div>

          {/* Chat Body */}
          <div className="h-80 overflow-y-auto p-4 space-y-3 bg-[#0D0A1A]/90">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white rounded-br-sm shadow-lg'
                      : 'bg-white/10 border border-white/15 text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
                <div className="flex items-center gap-1.5 mt-1 px-1">
                  <span className="text-[10px] text-slate-400">{m.time}</span>
                  {m.isLooping && (
                    <span className="text-[10px] text-pink-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Auto-FollowUp
                    </span>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-pink-300 bg-white/5 w-fit px-3 py-2 rounded-2xl">
                <span className="w-2 h-2 rounded-full bg-pink-400 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce delay-100" />
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce delay-200" />
                <span>Senja AI menyusun pertanyaan lanjutan...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Replies */}
          <div className="px-3 py-2 bg-[#120E24] border-t border-white/10 flex gap-1.5 overflow-x-auto">
            {['Rekomendasi Kopi Creamy', 'Mocktail Segar Senja', 'Menu Makanan Prancis', 'Mau Dine-In 2 Orang'].map((chip) => (
              <button
                key={chip}
                onClick={() => handleSend(chip)}
                className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-pink-500/20 border border-white/15 text-pink-200 transition"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-[#0B0914] border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya menu, reservasi, atau pesan..."
              className="flex-1 bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-400"
            />
            <button
              type="submit"
              className="p-2.5 rounded-xl holo-gradient-bg text-white shadow-lg hover:opacity-90 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button with Anti-Gravity Animation */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group relative flex items-center gap-3 px-5 py-3.5 rounded-full holo-gradient-bg text-white font-semibold shadow-[0_10px_35px_rgba(236,72,153,0.5)] animate-float hover:scale-105 transition"
      >
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-400 border-2 border-[#0B0914]"></span>
        </span>
        <MessageCircle className="w-5 h-5" />
        <span className="text-sm font-display tracking-wide">Chat Senja AI (WA Live)</span>
      </button>
    </div>
  );
}

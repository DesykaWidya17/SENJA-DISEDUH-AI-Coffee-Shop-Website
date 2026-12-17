import React, { useState } from 'react';
import { QrCode, Banknote, Building2, Copy, Check, ShieldCheck } from 'lucide-react';
import { generateVirtualAccount } from '../utils/storage';

const BANK_OPTIONS = ['BCA VA', 'Mandiri VA', 'BNI VA', 'BRI VA'];

export default function PaymentPreviewBox({
  paymentMethod,
  setPaymentMethod,
  selectedBank,
  setSelectedBank,
  grandTotal,
  userPhone,
}) {
  const [copied, setCopied] = useState(false);
  const vaNumber = generateVirtualAccount(selectedBank, userPhone);

  const handleCopyVA = () => {
    navigator.clipboard?.writeText(vaNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const methods = [
    {
      id: 'QRIS',
      label: 'QRIS',
      sub: 'Scan instan semua e-wallet & m-banking',
      icon: QrCode,
    },
    {
      id: 'Cash ke Kasir',
      label: 'Cash ke Kasir',
      sub: 'Bayar tunai langsung di meja kasir',
      icon: Banknote,
    },
    {
      id: 'Bank VA',
      label: 'Bank VA',
      sub: 'Virtual Account BCA / Mandiri / BNI / BRI',
      icon: Building2,
    },
  ];

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold text-slate-300">
        Pilih Metode Pembayaran
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {methods.map((m) => {
          const Icon = m.icon;
          const active = paymentMethod === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setPaymentMethod(m.id)}
              className={`p-3 rounded-2xl border text-left transition ${
                active
                  ? 'bg-pink-500/20 border-pink-400 shadow-[0_0_20px_rgba(236,72,153,0.2)]'
                  : 'bg-white/5 border-white/10 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className={`w-4 h-4 ${active ? 'text-pink-300' : 'text-slate-400'}`} />
                <span className="text-xs font-bold text-white">{m.label}</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">{m.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Dynamic Payment Details Panel */}
      {paymentMethod === 'QRIS' && (
        <div className="rounded-2xl bg-white/5 border border-cyan-400/30 p-4 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-white p-2.5 rounded-xl shrink-0 shadow-lg">
            {/* Clean deterministic QRIS visual pattern */}
            <svg width="88" height="88" viewBox="0 0 88 88" className="text-slate-900">
              <rect width="88" height="88" fill="#ffffff" />
              <rect x="4" y="4" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="4" />
              <rect x="11" y="11" width="10" height="10" fill="#0f172a" />
              <rect x="60" y="4" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="4" />
              <rect x="67" y="11" width="10" height="10" fill="#0f172a" />
              <rect x="4" y="60" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="4" />
              <rect x="11" y="67" width="10" height="10" fill="#0f172a" />
              <rect x="34" y="8" width="6" height="6" fill="#0f172a" />
              <rect x="46" y="8" width="6" height="6" fill="#0f172a" />
              <rect x="34" y="20" width="12" height="6" fill="#0f172a" />
              <rect x="8" y="34" width="6" height="12" fill="#0f172a" />
              <rect x="20" y="38" width="12" height="6" fill="#0f172a" />
              <rect x="38" y="34" width="12" height="12" fill="#db2777" />
              <rect x="56" y="34" width="8" height="6" fill="#0f172a" />
              <rect x="70" y="34" width="12" height="6" fill="#0f172a" />
              <rect x="34" y="54" width="8" height="8" fill="#0f172a" />
              <rect x="48" y="54" width="12" height="6" fill="#0f172a" />
              <rect x="66" y="54" width="14" height="8" fill="#0f172a" />
              <rect x="34" y="68" width="14" height="6" fill="#0f172a" />
              <rect x="54" y="68" width="10" height="12" fill="#0f172a" />
              <rect x="70" y="70" width="12" height="10" fill="#0f172a" />
            </svg>
          </div>
          <div className="space-y-1 text-xs text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3" /> QRIS NMID: ID20261217001
            </div>
            <div className="font-bold text-white">SENJA DISEDUH ROASTERY</div>
            <p className="text-[11px] text-slate-300">
              Scan QRIS dengan GoPay, OVO, DANA, ShopeePay, atau Mobile Banking. Total:{' '}
              <strong className="text-cyan-300">Rp {grandTotal.toLocaleString('id-ID')}</strong>
            </p>
          </div>
        </div>
      )}

      {paymentMethod === 'Cash ke Kasir' && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-4 text-xs space-y-1">
          <div className="font-bold text-amber-200 flex items-center gap-2">
            <Banknote className="w-4 h-4" /> Bayar Tunai di Kasir
          </div>
          <p className="text-[11px] text-slate-300">
            Setelah klik <strong>Proses Pesanan</strong>, tunjukkan kode order Anda ke Kasir Senja Diseduh
            untuk menyelesaikan pembayaran tunai sebesar{' '}
            <strong className="text-white">Rp {grandTotal.toLocaleString('id-ID')}</strong>.
          </p>
        </div>
      )}

      {paymentMethod === 'Bank VA' && (
        <div className="rounded-2xl bg-white/5 border border-purple-400/30 p-4 space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            {BANK_OPTIONS.map((bank) => (
              <button
                key={bank}
                type="button"
                onClick={() => setSelectedBank(bank)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                  selectedBank === bank
                    ? 'holo-gradient-bg text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {bank}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5">
            <div>
              <div className="text-[10px] text-slate-400">Nomor Virtual Account ({selectedBank})</div>
              <div className="font-display font-bold text-base tracking-wider text-cyan-300">
                {vaNumber}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyVA}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Tersalin' : 'Salin VA'}
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            Transfer tepat sebesar <strong className="text-white">Rp {grandTotal.toLocaleString('id-ID')}</strong> ke nomor VA di atas. Terverifikasi otomatis ke sistem Kasir.
          </p>
        </div>
      )}
    </div>
  );
}

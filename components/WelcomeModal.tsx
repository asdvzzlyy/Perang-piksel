import { useState } from 'react';
import { Copy, Check, Store, Gift } from 'lucide-react';
import { Modal } from './Modal';
import { NEW_USER_PROMO_CODE, STORE_URL } from '../lib/supabase';

interface WelcomeModalProps {
  open: boolean;
  onClose: () => void;
}

/** Pop-up sambutan pengguna baru dengan kode promo N3W. */
export function WelcomeModal({ open, onClose }: WelcomeModalProps) {
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(NEW_USER_PROMO_CODE);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = NEW_USER_PROMO_CODE;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal open={open} onClose={onClose} title="Selamat Datang, Komandan Piksel!">
      <div className="space-y-4">
        <div className="flex items-center gap-3 bg-gradient-to-r from-amber-400/15 to-sky-400/15 border border-amber-400/30 rounded-xl p-4">
          <Gift size={32} className="text-amber-300 shrink-0" />
          <div>
            <p className="text-sm text-slate-300">
              Khusus untuk pengguna baru, gunakan kode promo diskon ini saat isi ulang koin:
            </p>
            <div className="flex items-center gap-2 mt-2">
              <code className="font-display font-bold text-2xl tracking-widest text-amber-300 bg-night-900 border border-amber-400/40 rounded-lg px-4 py-1.5">
                {NEW_USER_PROMO_CODE}
              </code>
              <button
                onClick={copyCode}
                className="btn-ghost px-3 py-2 text-xs"
                aria-label="Salin kode promo"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                {copied ? 'Tersalin' : 'Salin Kode'}
              </button>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-400">
          Tunjukkan kode ini saat checkout di toko untuk mendapatkan diskon pengisian Koin Kuning
          Reguler maupun Koin Biru Premium.
        </p>

        <a
          href={STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary w-full py-2.5"
        >
          <Store size={16} />
          Menuju Toko sociabuzz.com
        </a>
      </div>
    </Modal>
  );
}

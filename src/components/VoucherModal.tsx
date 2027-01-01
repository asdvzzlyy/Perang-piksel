import { useState } from 'react';
import { KeyRound, Loader2, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Modal } from './Modal';
import { supabase } from '../lib/supabase';
import { useWallet } from '../hooks/useWallet';

interface VoucherModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  onWalletUpdated: () => void;
}

type RedeemResult =
  | { ok: true; reward_type: string; amount: number }
  | { ok: false; error: string };

/** Pop-up Pengaturan / Isi Kode voucher. */
export function VoucherModal({ open, onClose, userId, onWalletUpdated }: VoucherModalProps) {
  const [code, setCode] = useState('');
  const [voucherUsername, setVoucherUsername] = useState('');
  const [voucherPassword, setVoucherPassword] = useState('');
  const [needsCredentials, setNeedsCredentials] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RedeemResult | null>(null);
  const { refresh } = useWallet({ id: userId });

  const handleRedeem = async () => {
    if (!code.trim()) return;
    setSubmitting(true);
    setResult(null);

    const { data, error } = await supabase.rpc('redeem_voucher', {
      p_code: code.trim(),
      p_username: needsCredentials ? voucherUsername : null,
      p_password: needsCredentials ? voucherPassword : null,
    });

    setSubmitting(false);

    if (error) {
      setResult({ ok: false, error: 'Terjadi kesalahan. Coba lagi.' });
      return;
    }
    const res = data as RedeemResult;
    setResult(res);
    if (res.ok) {
      onWalletUpdated();
      setCode('');
      setVoucherUsername('');
      setVoucherPassword('');
      setNeedsCredentials(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Pengaturan / Isi Kode">
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="voucher-code">Kode voucher</label>
          <input
            id="voucher-code"
            type="text"
            className="input font-display tracking-widest uppercase"
            placeholder="MASUKKAN KODE"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={32}
          />
        </div>

        {/* Kredensial voucher terkunci (opsi kunci identitas) */}
        {needsCredentials && (
          <div className="space-y-2 bg-night-900 border border-night-600 rounded-lg p-3">
            <p className="text-xs text-slate-400 flex items-center gap-1">
              <KeyRound size={12} /> Voucher ini dikunci dengan Username & Sandi khusus.
            </p>
            <input
              type="text"
              className="input"
              placeholder="Username voucher"
              value={voucherUsername}
              onChange={(e) => setVoucherUsername(e.target.value)}
            />
            <input
              type="password"
              className="input"
              placeholder="Sandi voucher"
              value={voucherPassword}
              onChange={(e) => setVoucherPassword(e.target.value)}
            />
          </div>
        )}

        {!needsCredentials && (
          <button
            onClick={() => setNeedsCredentials(true)}
            className="text-xs text-slate-500 hover:text-slate-400 underline cursor-pointer"
          >
            Voucher ini butuh Username & Sandi khusus? Klik di sini.
          </button>
        )}

        {result && (
          <div
            className={`rounded-lg p-3 flex items-start gap-2 text-sm border ${
              result.ok
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                : 'bg-red-500/10 border-red-500/40 text-red-300'
            }`}
          >
            {result.ok ? (
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            ) : (
              <XCircle size={16} className="mt-0.5 shrink-0" />
            )}
            {result.ok ? (
              <span>
                Berhasil!{' '}
                {result.reward_type === 'yellow' && `+${result.amount} Koin Kuning`}
                {result.reward_type === 'blue' && `+${result.amount} Koin Biru`}
                {result.reward_type === 'hours_ticket' &&
                  `Tiket bebas pasang ${result.amount} jam aktif`}
              </span>
            ) : (
              <span>{result.error}</span>
            )}
          </div>
        )}

        <button
          onClick={handleRedeem}
          disabled={submitting || !code.trim()}
          className="btn-primary w-full py-2.5"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
          {submitting ? 'Memeriksa…' : 'Tukar Kode'}
        </button>

        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Clock size={12} />
          Tiket bebas pasang memberi kekebalan timpa berdasarkan durasi jam.
        </p>
      </div>
    </Modal>
  );
}

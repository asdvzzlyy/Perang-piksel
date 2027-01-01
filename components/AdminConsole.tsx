import { useEffect, useState } from 'react';
import {
  Shield,
  Trash2,
  UserPlus,
  Ticket,
  Loader2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Modal } from './Modal';
import { supabase } from '../lib/supabase';
import type { VoucherRow } from '../lib/supabase';

interface AdminConsoleProps {
  open: boolean;
  onClose: () => void;
  onPixelsChanged: () => void;
}

type Tab = 'pixels' | 'admins' | 'vouchers';
type Feedback = { ok: boolean; msg: string } | null;

export function AdminConsole({ open, onClose, onPixelsChanged }: AdminConsoleProps) {
  const [tab, setTab] = useState<Tab>('pixels');
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Tab piksel
  const [pixels, setPixels] = useState<Array<{ id: string; x: number; y: number; size: number; social_link: string | null; image_url: string }>>([]);
  const [loadingPixels, setLoadingPixels] = useState(false);

  // Tab admin
  const [admins, setAdmins] = useState<Array<{ email: string }>>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');

  // Tab voucher
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [newCode, setNewCode] = useState('');
  const [rewardType, setRewardType] = useState<'yellow' | 'blue' | 'hours_ticket'>('yellow');
  const [amount, setAmount] = useState(100);
  const [quota, setQuota] = useState(10);
  const [lockIdentity, setLockIdentity] = useState(false);
  const [vUsername, setVUsername] = useState('');
  const [vPassword, setVPassword] = useState('');

  const loadAll = async () => {
    setLoadingPixels(true);
    const [px, ad, vc] = await Promise.all([
      supabase.from('pixel_board').select('id, x, y, size, social_link, image_url').order('created_at', { ascending: false }).limit(200),
      supabase.from('admin_emails').select('email').order('created_at', { ascending: true }),
      supabase.from('vouchers').select('*').order('created_at', { ascending: false }),
    ]);
    setPixels(px.data ?? []);
    setAdmins(ad.data ?? []);
    setVouchers(vc.data ?? []);
    setLoadingPixels(false);
  };

  useEffect(() => {
    if (open) loadAll();
  }, [open]);

  const showFeedback = (ok: boolean, msg: string) => {
    setFeedback({ ok, msg });
    setTimeout(() => setFeedback(null), 3500);
  };

  const deletePixel = async (id: string) => {
    const { error } = await supabase.from('pixel_board').delete().eq('id', id);
    if (error) {
      showFeedback(false, 'Gagal menghapus piksel.');
      return;
    }
    setPixels((prev) => prev.filter((p) => p.id !== id));
    onPixelsChanged();
    showFeedback(true, 'Piksel pelanggaran dihapus.');
  };

  const addAdmin = async () => {
    const email = newAdminEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      showFeedback(false, 'Email tidak valid.');
      return;
    }
    const { error } = await supabase.from('admin_emails').insert({ email });
    if (error) {
      showFeedback(false, 'Gagal menambah admin (mungkin sudah ada).');
      return;
    }
    setAdmins((prev) => [...prev, { email }]);
    setNewAdminEmail('');
    showFeedback(true, 'Admin baru ditambahkan.');
  };

  const removeAdmin = async (email: string) => {
    const { error } = await supabase.from('admin_emails').delete().eq('email', email);
    if (error) {
      showFeedback(false, 'Gagal menghapus admin.');
      return;
    }
    setAdmins((prev) => prev.filter((a) => a.email !== email));
    showFeedback(true, 'Akses admin dicabut.');
  };

  const createVoucher = async () => {
    const code = newCode.trim().toUpperCase();
    if (!code) {
      showFeedback(false, 'Kode voucher wajib diisi.');
      return;
    }
    const payload = {
      code,
      reward_type: rewardType,
      amount,
      quota,
      require_username_password: lockIdentity,
      voucher_username: lockIdentity ? vUsername : null,
      voucher_password: lockIdentity ? vPassword : null,
    };
    const { error } = await supabase.from('vouchers').insert(payload);
    if (error) {
      showFeedback(false, 'Gagal membuat voucher (kode mungkin sudah dipakai).');
      return;
    }
    setVouchers((prev) => [
      { ...payload, used_count: 0, expires_at: null, created_at: new Date().toISOString() },
      ...prev,
    ]);
    setNewCode('');
    setVUsername('');
    setVPassword('');
    showFeedback(true, `Voucher ${code} dibuat.`);
  };

  const deleteVoucher = async (code: string) => {
    const { error } = await supabase.from('vouchers').delete().eq('code', code);
    if (error) {
      showFeedback(false, 'Gagal menghapus voucher.');
      return;
    }
    setVouchers((prev) => prev.filter((v) => v.code !== code));
    showFeedback(true, 'Voucher dihapus.');
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'pixels', label: 'Piksel' },
    { id: 'admins', label: 'Admin' },
    { id: 'vouchers', label: 'Voucher' },
  ];

  return (
    <Modal open={open} onClose={onClose} title="Admin Console" maxWidth="max-w-2xl">
      <div className="flex gap-1 mb-4 bg-night-900 rounded-lg p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2 rounded-md text-xs font-display font-semibold transition-colors cursor-pointer ${
              tab === t.id ? 'bg-night-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`mb-3 rounded-lg px-3 py-2 text-sm flex items-center gap-2 border ${
            feedback.ok
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
              : 'bg-red-500/10 border-red-500/40 text-red-300'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
          {feedback.msg}
        </div>
      )}

      {/* Tab Piksel: hapus yang melanggar aturan */}
      {tab === 'pixels' && (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {loadingPixels ? (
            <div className="flex justify-center py-6 text-slate-500">
              <Loader2 className="animate-spin" size={20} />
            </div>
          ) : pixels.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-6">Belum ada piksel terpasang.</p>
          ) : (
            pixels.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3 bg-night-900 border border-night-600 rounded-lg p-2"
              >
                <img src={p.image_url} alt="" className="w-9 h-9 rounded object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-200">
                    ({p.x}, {p.y}) — {p.size}×{p.size}
                  </p>
                  {p.social_link && (
                    <p className="text-[11px] text-slate-500 truncate">{p.social_link}</p>
                  )}
                </div>
                <button
                  onClick={() => deletePixel(p.id)}
                  className="p-2 rounded-lg bg-red-500/10 border border-red-500/40 text-red-400 hover:bg-red-500/20 cursor-pointer transition-colors"
                  title="Hapus piksel pelanggaran"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab Admin: kelola email admin */}
      {tab === 'admins' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="email"
              className="input"
              placeholder="email.google@gmail.com"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
            />
            <button onClick={addAdmin} className="btn-blue px-4 shrink-0 text-sm">
              <UserPlus size={14} />
              Tambah
            </button>
          </div>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {admins.map((a) => (
              <div
                key={a.email}
                className="flex items-center gap-2 bg-night-900 border border-night-600 rounded-lg px-3 py-2"
              >
                <Shield size={14} className="text-emerald-400 shrink-0" />
                <span className="text-sm text-slate-200 flex-1 truncate">{a.email}</span>
                <button
                  onClick={() => removeAdmin(a.email)}
                  className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                  title="Hapus akses admin"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab Voucher: buat & kelola kode custom */}
      {tab === 'vouchers' && (
        <div className="space-y-4">
          <div className="bg-night-900 border border-night-600 rounded-lg p-3 space-y-3">
            <p className="text-xs font-display font-semibold text-slate-300 flex items-center gap-1.5">
              <Ticket size={13} /> Buat Voucher Baru
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label className="label">Kode</label>
                <input
                  type="text"
                  className="input uppercase tracking-widest"
                  placeholder="PROMOHEBAT"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  maxLength={32}
                />
              </div>
              <div>
                <label className="label">Jenis hadiah</label>
                <select
                  className="input"
                  value={rewardType}
                  onChange={(e) => setRewardType(e.target.value as typeof rewardType)}
                >
                  <option value="yellow">Koin Kuning</option>
                  <option value="blue">Koin Biru</option>
                  <option value="hours_ticket">Tiket Bebas Pasang (jam)</option>
                </select>
              </div>
              <div>
                <label className="label">
                  {rewardType === 'hours_ticket' ? 'Durasi (jam)' : 'Jumlah koin'}
                </label>
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={amount}
                  onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <div className="col-span-2">
                <label className="label">Kuota penukar (jumlah orang yang bisa menukar)</label>
                <input
                  type="number"
                  min={1}
                  className="input"
                  value={quota}
                  onChange={(e) => setQuota(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={lockIdentity}
                onChange={(e) => setLockIdentity(e.target.checked)}
                className="accent-sky-400"
              />
              Kunci dengan Username & Sandi khusus
            </label>

            {lockIdentity && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  className="input"
                  placeholder="Username voucher"
                  value={vUsername}
                  onChange={(e) => setVUsername(e.target.value)}
                />
                <input
                  type="password"
                  className="input"
                  placeholder="Sandi voucher"
                  value={vPassword}
                  onChange={(e) => setVPassword(e.target.value)}
                />
              </div>
            )}

            <button onClick={createVoucher} className="btn-primary w-full py-2 text-sm">
              Buat Voucher
            </button>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {vouchers.map((v) => (
              <div
                key={v.code}
                className="flex items-center gap-2 bg-night-900 border border-night-600 rounded-lg px-3 py-2"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-display font-semibold text-amber-300">{v.code}</p>
                  <p className="text-[11px] text-slate-500">
                    {v.reward_type === 'yellow' && `+${v.amount} Koin Kuning`}
                    {v.reward_type === 'blue' && `+${v.amount} Koin Biru`}
                    {v.reward_type === 'hours_ticket' && `Tiket ${v.amount} jam`}
                    {' · '}kuota {v.used_count}/{v.quota}
                    {v.require_username_password && ' · terkunci'}
                  </p>
                </div>
                <button
                  onClick={() => deleteVoucher(v.code)}
                  className="p-1.5 rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                  title="Hapus voucher"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

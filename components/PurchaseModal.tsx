import { useRef, useState } from 'react';
import { Image as ImageIcon, Store, AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { CoinIcon } from './CoinIcon';
import { priceForSize, MAX_IMAGE_BYTES, PREMIUM_PROTECT_DAYS } from '../lib/gameConfig';
import { STORE_URL } from '../lib/supabase';

export type CoinChoice = 'regular' | 'premium';

interface PurchaseModalProps {
  open: boolean;
  onClose: () => void;
  x: number;
  y: number;
  size: number;
  yellowCoins: number;
  blueCoins: number;
  onConfirm: (opts: {
    imageDataUrl: string;
    socialLink: string;
    coinType: CoinChoice;
  }) => Promise<string | null>;
}

export function PurchaseModal({
  open,
  onClose,
  x,
  y,
  size,
  yellowCoins,
  blueCoins,
  onConfirm,
}: PurchaseModalProps) {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [socialLink, setSocialLink] = useState('');
  const [coinType, setCoinType] = useState<CoinChoice>('regular');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const price = priceForSize(size);
  const cost = coinType === 'regular' ? price : price * 2;
  const balance = coinType === 'regular' ? yellowCoins : blueCoins;
  const insufficient = balance < cost;

  const handleFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (PNG, JPG, WebP, GIF).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(`Ukuran gambar maksimal 100KB. Gambar kamu ${Math.round(file.size / 1024)}KB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageDataUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!imageDataUrl) {
      setError('Upload gambar terlebih dahulu (maksimal 100KB).');
      return;
    }
    if (insufficient) {
      setError('Saldo koin tidak mencukupi. Silakan isi ulang melalui toko.');
      return;
    }
    setSubmitting(true);
    const err = await onConfirm({ imageDataUrl, socialLink, coinType });
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    // reset & tutup
    setImageDataUrl(null);
    setSocialLink('');
    setCoinType('regular');
    setError(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Pasang Piksel ${size}×${size} di (${x}, ${y})`}>
      <div className="space-y-4">
        {/* Upload gambar */}
        <div>
          <span className="label">Gambar (maksimal 100KB)</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          {imageDataUrl ? (
            <div className="relative">
              <img
                src={imageDataUrl}
                alt="Pratinjau"
                className="w-24 h-24 object-cover rounded-lg border border-night-600"
              />
              <button
                onClick={() => setImageDataUrl(null)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs font-bold cursor-pointer"
                aria-label="Hapus gambar"
              >
                ×
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-night-600 rounded-lg py-6 flex flex-col items-center gap-2 text-slate-400 hover:border-sky-400/50 hover:text-sky-300 transition-colors cursor-pointer"
            >
              <ImageIcon size={24} />
              <span className="text-xs">Klik untuk pilih gambar</span>
            </button>
          )}
        </div>

        {/* Link medsos */}
        <div>
          <label className="label" htmlFor="social-link">Link / username medsos (opsional)</label>
          <input
            id="social-link"
            type="text"
            className="input"
            placeholder="@username atau https://instagram.com/…"
            value={socialLink}
            onChange={(e) => setSocialLink(e.target.value)}
            maxLength={200}
          />
        </div>

        {/* Pilih koin */}
        <div>
          <span className="label">Jenis koin</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setCoinType('regular')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                coinType === 'regular'
                  ? 'border-amber-400 bg-amber-400/10 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                  : 'border-night-600 bg-night-900 hover:border-night-600/80'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <CoinIcon type="yellow" size={16} />
                <span className="font-display font-semibold text-sm text-white">Kuning Reguler</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Bisa ditimpa setelah 3 menit. Timer mundur tampil di blok.
              </p>
              <p className="text-xs font-bold text-amber-300 mt-1">{price} Koin</p>
            </button>

            <button
              onClick={() => setCoinType('premium')}
              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                coinType === 'premium'
                  ? 'border-sky-400 bg-sky-400/10 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                  : 'border-night-600 bg-night-900 hover:border-night-600/80'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <CoinIcon type="blue" size={16} />
                <span className="font-display font-semibold text-sm text-white">Biru Premium</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Kebal timpa {PREMIUM_PROTECT_DAYS} hari dengan bingkai emas.
              </p>
              <p className="text-xs font-bold text-sky-300 mt-1">{price * 2} Koin</p>
            </button>
          </div>
        </div>

        {/* Peringatan saldo kurang */}
        {insufficient && (
          <div className="bg-red-500/10 border border-red-500/40 rounded-lg p-3 flex items-start gap-2">
            <AlertTriangle size={16} className="text-red-400 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-300 font-medium">
                Saldo {coinType === 'regular' ? 'Koin Kuning' : 'Koin Biru'} tidak mencukupi
                <span className="text-slate-400 font-normal">
                  {' '}({balance} / {cost})
                </span>
              </p>
              <a
                href={STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-xs px-3 py-1.5 mt-2"
              >
                <Store size={14} />
                Isi Ulang di sociabuzz.com
              </a>
            </div>
          </div>
        )}

        {error && !insufficient && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-night-600">
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-slate-400">Total:</span>
            <CoinIcon type={coinType === 'regular' ? 'yellow' : 'blue'} size={16} />
            <span className="font-display font-bold text-white">{cost} Koin</span>
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting || insufficient || !imageDataUrl}
            className={coinType === 'regular' ? 'btn-primary px-5' : 'btn-blue px-5'}
          >
            {submitting ? 'Memproses…' : 'Pasang Sekarang'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

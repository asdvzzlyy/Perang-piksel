import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LogOut,
  Settings,
  Shield,
  Store,
  Wifi,
  LogIn,
  Coins,
  ShoppingCart,
  AlertTriangle,
} from 'lucide-react';
import { CanvasGrid } from './components/CanvasGrid';
import { PurchaseModal } from './components/PurchaseModal';
import type { CoinChoice } from './components/PurchaseModal';
import { WelcomeModal } from './components/WelcomeModal';
import { VoucherModal } from './components/VoucherModal';
import { AdminConsole } from './components/AdminConsole';
import { SeasonAndLeaderboard } from './components/SeasonAndLeaderboard';
// supabase diimpor dari lib
import { Odometer } from './components/Odometer';
import { CoinIcon } from './components/CoinIcon';
import { useAuth } from './hooks/useAuth';
import { useAdminStatus } from './hooks/useAdminStatus';
import { useWallet } from './hooks/useWallet';
import { usePixelBoard } from './hooks/usePixelBoard';
import { useOnlinePresence } from './hooks/useOnlinePresence';
import { supabase, STORE_URL, NEW_USER_PROMO_CODE } from './lib/supabase';
import { REGULAR_OVERRIDE_SECONDS, PREMIUM_PROTECT_DAYS } from './lib/gameConfig';

export default function App() {
  const { user, loading: authLoading, signInWithGoogle, signOut } = useAuth();
  const isAdmin = useAdminStatus(user);
  const { wallet, refresh: refreshWallet } = useWallet(user);
  const { pixels, loading: boardLoading } = usePixelBoard();
  const { total: onlineCount, increased: onlineIncreased } = useOnlinePresence(user?.id);

  const [now, setNow] = useState(Date.now());
  const [selection, setSelection] = useState<{ x: number; y: number; size: number } | null>(null);
  const [showVoucher, setShowVoucher] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [balanceWarning, setBalanceWarning] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const welcomeCheckedRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Pop-up sambutan pengguna baru (sekali per login, per browser)
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      welcomeCheckedRef.current = false;
      return;
    }
    if (welcomeCheckedRef.current) return;
    welcomeCheckedRef.current = true;
    const key = `pp_welcomed_${user.id}`;
    if (!localStorage.getItem(key)) {
      setShowWelcome(true);
      localStorage.setItem(key, '1');
    }
  }, [user, authLoading]);

  // Pesan sambatan error supabase global
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setBalanceWarning(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const handleAreaSelected = (x: number, y: number, size: number) => {
    if (!user) {
      setBalanceWarning('Silakan login dengan Google terlebih dahulu untuk memasang piksel.');
      return;
    }
    setSelection({ x, y, size });
  };

  const handleConfirmPurchase = async (opts: {
    imageDataUrl: string;
    socialLink: string;
    coinType: CoinChoice;
  }): Promise<string | null> => {
    if (!selection || !user || !wallet) return 'Terjadi kesalahan. Coba lagi.';

    const price =
      opts.coinType === 'regular'
        ? { yellow: costOf(selection.size), blue: 0 }
        : { yellow: 0, blue: costOf(selection.size) * 2 };

    const cost =
      opts.coinType === 'regular' ? costOf(selection.size) : costOf(selection.size) * 2;
    const balance = opts.coinType === 'regular' ? wallet.yellow_coins : wallet.blue_coins;
    if (balance < cost) return 'Saldo koin tidak mencukupi.';

    // Potong saldo
    const newYellow = wallet.yellow_coins - price.yellow;
    const newBlue = wallet.blue_coins - price.blue;
    const { error: walletError } = await supabase
      .from('user_wallets')
      .update({ yellow_coins: newYellow, blue_coins: newBlue })
      .eq('user_id', user.id);
    if (walletError) return 'Gagal memotong saldo. Coba lagi.';

    // Bersihkan piksel reguler yang sudah kedaluwarsa di area target agar bisa ditimpa
    await supabase.rpc('clear_expired_pixel', { p_x: selection.x, p_y: selection.y });

    // Simpan piksel
    const expiresAt =
      opts.coinType === 'regular'
        ? new Date(now + REGULAR_OVERRIDE_SECONDS * 1000).toISOString()
        : new Date(now + PREMIUM_PROTECT_DAYS * 24 * 60 * 60 * 1000).toISOString();

    const { error: pixelError } = await supabase.from('pixel_board').insert({
      x: selection.x,
      y: selection.y,
      size: selection.size,
      image_url: opts.imageDataUrl,
      social_link: opts.socialLink || null,
      coin_type: opts.coinType,
      owner_email: user.email ?? null,
      owner_name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null,
      expires_at: expiresAt,
    });

    if (pixelError) {
      // Kembalikan saldo jika gagal
      await supabase
        .from('user_wallets')
        .update({ yellow_coins: wallet.yellow_coins, blue_coins: wallet.blue_coins })
        .eq('user_id', user.id);
      if (pixelError.code === '23505') {
        return 'Area sudah ditempati piksel lain. Pilih area yang lain.';
      }
      return 'Gagal memasang piksel. Coba lagi.';
    }

    refreshWallet();
    return null;
  };

  const costOf = useCallback(
    (size: number): number => {
      const tierPrice = ({ 5: 25, 10: 50, 15: 100, 20: 200, 25: 400, 30: 800 } as Record<number, number>)[size] ?? 25;
      return tierPrice;
    },
    []
  );

  const activePixelCount = useMemo(
    () =>
      pixels.filter(
        (p) => p.coin_type === 'premium' || !p.expires_at || new Date(p.expires_at).getTime() > now
      ).length,
    [pixels, now]
  );

  return (
    <div className="min-h-screen bg-night-950 bg-grid-texture">
      {/* kilatan hijau saat orang online bertambah */}
      {onlineIncreased && (
        <div className="fixed inset-0 pointer-events-none z-40 animate-flash-green bg-[radial-gradient(ellipse_at_top,rgba(34,255,136,0.25),transparent_60%)]" />
      )}

      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-night-950/85 backdrop-blur-md border-b border-night-600/60">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Logo */}
            <h1 className="font-display font-bold text-xl text-white tracking-tight shrink-0">
              Perang<span className="text-neon-green">Piksel</span>
            </h1>

            <SeasonAndLeaderboard pixels={pixels} now={now} />

            {/* Online indicator */}
            <div className="panel px-3 py-2 flex items-center gap-2 shrink-0">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 animate-pulse-dot" />
              </span>
              <Odometer value={onlineCount} className="font-display font-bold text-emerald-300" />
              <span className="text-xs text-slate-300 font-medium">Orang Sedang Online</span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {/* Saldo */}
              {user && wallet && (
                <div className="panel px-3 py-2 flex items-center gap-3 shrink-0">
                  <span className="flex items-center gap-1.5" title="Koin Kuning Reguler">
                    <CoinIcon type="yellow" size={16} />
                    <span className="font-display font-bold text-sm text-amber-300 tabular-digits">
                      {wallet.yellow_coins.toLocaleString('id-ID')}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5" title="Koin Biru Premium">
                    <CoinIcon type="blue" size={16} />
                    <span className="font-display font-bold text-sm text-sky-300 tabular-digits">
                      {wallet.blue_coins.toLocaleString('id-ID')}
                    </span>
                  </span>
                </div>
              )}

              {/* Tombol toko */}
              <a
                href={STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost px-3 py-2 text-xs shrink-0"
                title="Isi ulang koin"
              >
                <ShoppingCart size={14} />
                <span className="hidden sm:inline">Isi Koin</span>
              </a>

              {/* Pengaturan / Isi Kode */}
              {user && (
                <button
                  onClick={() => setShowVoucher(true)}
                  className="btn-ghost px-3 py-2 text-xs shrink-0"
                  title="Pengaturan / Isi Kode"
                >
                  <Settings size={14} />
                  <span className="hidden sm:inline">Isi Kode</span>
                </button>
              )}

              {/* Login / user */}
              {authLoading ? (
                <div className="w-24 h-9 rounded-lg bg-night-700 animate-pulse" />
              ) : user ? (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden md:flex items-center gap-2 panel px-3 py-1.5">
                    {user.user_metadata?.avatar_url && (
                      <img
                        src={user.user_metadata.avatar_url}
                        alt=""
                        className="w-6 h-6 rounded-full"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span className="text-xs text-slate-200 max-w-[110px] truncate">
                      {user.user_metadata?.full_name ?? user.email}
                    </span>
                  </div>
                  <button
                    onClick={signOut}
                    className="btn-ghost px-3 py-2 text-xs"
                    title="Keluar"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              ) : (
                <button onClick={signInWithGoogle} className="btn-primary px-4 py-2 text-xs shrink-0">
                  <LogIn size={14} />
                  Login dengan Google
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {balanceWarning && (
          <div className="mb-4 bg-amber-400/10 border border-amber-400/40 rounded-lg px-4 py-3 flex items-center gap-2 text-sm text-amber-300">
            <AlertTriangle size={16} className="shrink-0" />
            {balanceWarning}
            <button
              onClick={() => setBalanceWarning(null)}
              className="ml-auto text-slate-400 hover:text-white cursor-pointer"
              aria-label="Tutup"
            >
              ×
            </button>
          </div>
        )}

        <CanvasGrid
          pixels={pixels}
          userId={user?.id}
          now={now}
          onAreaSelected={handleAreaSelected}
          adminMode={isAdmin}
          onDeletePixel={(id) => {
            supabase.from('pixel_board').delete().eq('id', id);
          }}
        />

        {boardLoading && (
          <p className="text-center text-sm text-slate-500 mt-4">Memuat kanvas…</p>
        )}
        {boardError && (
          <p className="text-center text-sm text-red-400 mt-4">{boardError}</p>
        )}

        <div className="flex justify-center mt-6">
          <a
            href={STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-blue px-6 py-2.5 text-sm"
          >
            <Store size={16} />
            Isi Ulang Koin di sociabuzz.com
          </a>
        </div>
      </main>

      {/* Admin Console button */}
      {isAdmin && (
        <button
          onClick={() => setShowAdmin(true)}
          className="fixed bottom-5 right-5 z-30 btn bg-emerald-500 text-night-950 px-4 py-3 shadow-[0_0_24px_rgba(34,255,136,0.35)] hover:bg-emerald-400"
        >
          <Shield size={16} />
          <span className="hidden sm:inline">Admin Console</span>
        </button>
      )}

      {/* Modals */}
      {selection && (
        <PurchaseModal
          open
          onClose={() => setSelection(null)}
          x={selection.x}
          y={selection.y}
          size={selection.size}
          yellowCoins={wallet?.yellow_coins ?? 0}
          blueCoins={wallet?.blue_coins ?? 0}
          onConfirm={handleConfirmPurchase}
        />
      )}
      <WelcomeModal open={showWelcome} onClose={() => setShowWelcome(false)} />
      {user && (
        <VoucherModal
          open={showVoucher}
          onClose={() => setShowVoucher(false)}
          userId={user.id}
          onWalletUpdated={refreshWallet}
        />
      )}
      <AdminConsole
        open={showAdmin}
        onClose={() => setShowAdmin(false)}
        onPixelsChanged={() => setNow(Date.now())}
      />

      {/* Footer mini info */}
      <footer className="max-w-7xl mx-auto px-4 pb-8 pt-2 flex items-center justify-center gap-2 text-xs text-slate-600">
        <Coins size={12} />
        <span>
          {activePixelCount.toLocaleString('id-ID')} piksel aktif · Kode promo pengguna baru:{' '}
          <span className="text-amber-400/80 font-display font-semibold">{NEW_USER_PROMO_CODE}</span>
        </span>
      </footer>
    </div>
  );
}

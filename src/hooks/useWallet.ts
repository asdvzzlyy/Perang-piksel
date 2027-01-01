import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export type Wallet = {
  yellow_coins: number;
  blue_coins: number;
};

export function useWallet(user: { id: string } | null) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!user) {
        setWallet(null);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from('user_wallets')
        .select('yellow_coins, blue_coins')
        .eq('user_id', user.id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        console.error('Gagal memuat saldo:', error.message);
        setLoading(false);
        return;
      }

      if (!data) {
        // Buat dompet baru dengan saldo awal
        const { data: created, error: insertError } = await supabase
          .from('user_wallets')
          .insert({ user_id: user.id, yellow_coins: 100, blue_coins: 5 })
          .select('yellow_coins, blue_coins')
          .maybeSingle();
        if (!cancelled && !insertError && created) {
          setWallet(created);
        } else if (!cancelled && insertError) {
          console.error('Gagal membuat dompet:', insertError.message);
          setWallet({ yellow_coins: 0, blue_coins: 0 });
        }
      } else {
        setWallet(data);
      }
      if (!cancelled) setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const refresh = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_wallets')
      .select('yellow_coins, blue_coins')
      .eq('user_id', user.id)
      .maybeSingle();
    if (data) setWallet(data);
  };

  return { wallet, loading, refresh, setWallet };
}

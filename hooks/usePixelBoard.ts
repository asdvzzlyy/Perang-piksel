import { useEffect, useRef, useState } from 'react';
import type { PixelRow } from '../lib/supabase';
import { supabase } from '../lib/supabase';

/**
 * Memuat piksel aktif dari kanvas + berlangganan perubahan real-time.
 * Menyediakan pembaruan timer mundur koin reguler (kadaluarsa 3 menit).
 */
export function usePixelBoard() {
  const [pixels, setPixels] = useState<PixelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [, forceTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error } = await supabase
        .from('pixel_board')
        .select('*')
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (error) {
        console.error('Gagal memuat kanvas:', error.message);
        setLoading(false);
        return;
      }
      setPixels(data ?? []);
      setLoading(false);
    }

    load();

    const channel = supabase
      .channel('pixel-board-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pixel_board' },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            setPixels((prev) => [payload.new as PixelRow, ...prev]);
          } else if (payload.eventType === 'DELETE' && payload.old) {
            setPixels((prev) => prev.filter((p) => p.id !== (payload.old as { id: string }).id));
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            setPixels((prev) =>
              prev.map((p) => (p.id === (payload.new as PixelRow).id ? (payload.new as PixelRow) : p))
            );
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  // Deteksi piksel reguler yang kedaluwarsa (3 menit) — paksa re-render tiap detik
  useEffect(() => {
    const timer = setInterval(() => {
      forceTick((t) => t + 1);
      const now = Date.now();
      setPixels((prev) =>
        prev.filter(
          (p) =>
            p.coin_type !== 'regular' ||
            !p.expires_at ||
            new Date(p.expires_at).getTime() > now
        )
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return { pixels, loading };
}

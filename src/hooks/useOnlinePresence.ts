import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

const BASE_MIN = 45;
const BASE_MAX = 120;

/**
 * Gabungan Supabase Presence (real-time) + angka dasar dinamis 45-120 yang
 * naik-turun perlahan. Mengembalikan total, jumlah real-time, dan sinyal
 * kenaikan untuk efek kilatan hijau.
 */
export function useOnlinePresence(userId: string | undefined) {
  const [realtimeCount, setRealtimeCount] = useState(0);
  const [baseCount, setBaseCount] = useState(() =>
    Math.floor(BASE_MIN + Math.random() * (BASE_MAX - BASE_MIN))
  );
  const [increased, setIncreased] = useState(false);
  const prevTotalRef = useRef<number | null>(null);
  const flashTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Presence real-time
  useEffect(() => {
    const channel = supabase.channel('online-presence', {
      config: { presence: { key: userId ?? crypto.randomUUID() } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setRealtimeCount(Object.keys(state).length);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // Angka dasar dinamis, berubah tiap 4-8 detik secara perlahan
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setBaseCount((prev) => {
        const drift = Math.floor(Math.random() * 7) - 3; // -3..+3
        let next = prev + drift;
        if (next < BASE_MIN) next = BASE_MIN + Math.floor(Math.random() * 5);
        if (next > BASE_MAX) next = BASE_MAX - Math.floor(Math.random() * 5);
        return next;
      });
      timer = setTimeout(tick, 4000 + Math.random() * 4000);
    };
    timer = setTimeout(tick, 3000);
    return () => clearTimeout(timer);
  }, []);

  const total = realtimeCount + baseCount;

  // Sinyal kenaikan untuk kilatan hijau
  useEffect(() => {
    const prev = prevTotalRef.current;
    prevTotalRef.current = total;
    if (prev !== null && total > prev) {
      setIncreased(true);
      if (flashTimeout.current) clearTimeout(flashTimeout.current);
      flashTimeout.current = setTimeout(() => setIncreased(false), 900);
    }
  }, [total]);

  return { total, realtimeCount, increased };
}

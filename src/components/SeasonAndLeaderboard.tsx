import { useEffect, useMemo, useState } from 'react';
import { Crown, Shield } from 'lucide-react';
import type { PixelRow } from '../lib/supabase';
import { formatCountdown } from '../lib/gameConfig';

interface SeasonAndLeaderboardProps {
  pixels: PixelRow[];
  now: number;
}

/** Hitung mundur Season 1 (14 hari) + papan peringkat Top 3 penguasa piksel. */
export function SeasonAndLeaderboard({ pixels, now }: SeasonAndLeaderboardProps) {
  const [seasonEnd, setSeasonEnd] = useState<string | null>(null);

  useEffect(() => {
    supabaseSeasonEnd(setSeasonEnd);
  }, []);

  const remaining = seasonEnd
    ? Math.max(0, Math.floor((new Date(seasonEnd).getTime() - now) / 1000))
    : 0;

  const top3 = useMemo(() => {
    const active = pixels.filter(
      (p) => p.coin_type === 'premium' || !p.expires_at || new Date(p.expires_at).getTime() > now
    );
    const byOwner = new Map<string, { name: string; count: number; premium: number }>();
    for (const p of active) {
      const key = p.owner_id ?? p.owner_email ?? 'anon';
      const label = p.owner_name || p.owner_email?.split('@')[0] || 'Anonim';
      const entry = byOwner.get(key) ?? { name: label, count: 0, premium: 0 };
      entry.count += p.size * p.size;
      if (p.coin_type === 'premium') entry.premium += 1;
      byOwner.set(key, entry);
    }
    return [...byOwner.entries()]
      .map(([, v]) => v)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [pixels, now]);

  const medals = ['text-amber-300', 'text-slate-300', 'text-orange-400'];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
      {/* Timer Season 1 */}
      <div className="panel px-4 py-2 flex items-center gap-2.5">
        <Crown size={16} className="text-amber-300 shrink-0" />
        <div className="leading-tight">
          <p className="text-[10px] uppercase tracking-wider text-slate-500 font-display font-semibold">
            Season 1 Berakhir
          </p>
          <p className="font-display font-bold text-sm text-white tabular-digits">
            {seasonEnd ? formatCountdown(remaining) : '—'}
          </p>
        </div>
      </div>

      {/* Top 3 */}
      <div className="panel px-4 py-2 min-w-[220px]">
        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-display font-semibold mb-1">
          Top 3 Penguasa Piksel
        </p>
        {top3.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada penguasa — jadilah yang pertama!</p>
        ) : (
          <ol className="space-y-0.5">
            {top3.map((t, i) => (
              <li key={i} className="flex items-center gap-1.5 text-xs">
                <span className={`font-display font-bold ${medals[i]}`}>#{i + 1}</span>
                <span className="text-slate-200 truncate max-w-[100px]">{t.name}</span>
                <span className="ml-auto text-slate-400 tabular-digits font-medium">
                  {t.count.toLocaleString('id-ID')} piksel
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

import { supabase } from '../lib/supabase';

async function supabaseSeasonEnd(set: (v: string | null) => void) {
  const { data } = await supabase.from('seasons').select('ends_at').eq('id', 1).maybeSingle();
  set(data?.ends_at ?? null);
}

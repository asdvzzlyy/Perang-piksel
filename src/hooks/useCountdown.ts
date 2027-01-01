import { useEffect, useState } from 'react';

/** Menghitung mundur menuju timestamp tertentu, diperbarui tiap detik. */
export function useCountdown(targetIso: string | null | undefined): number {
  const [remaining, setRemaining] = useState(() =>
    targetIso ? Math.max(0, Math.floor((new Date(targetIso).getTime() - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    if (!targetIso) {
      setRemaining(0);
      return;
    }
    const update = () =>
      setRemaining(Math.max(0, Math.floor((new Date(targetIso).getTime() - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetIso]);

  return remaining;
}

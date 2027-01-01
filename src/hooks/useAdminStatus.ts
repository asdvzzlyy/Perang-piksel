import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, DEFAULT_ADMIN_EMAIL } from '../lib/supabase';

export function useAdminStatus(user: User | null) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      if (!user?.email) {
        setIsAdmin(false);
        return;
      }
      // Admin default selalu berwenang
      if (user.email.toLowerCase() === DEFAULT_ADMIN_EMAIL) {
        setIsAdmin(true);
        return;
      }
      const { data, error } = await supabase
        .from('admin_emails')
        .select('email');
      if (cancelled) return;
      if (error) {
        setIsAdmin(false);
        return;
      }
      setIsAdmin(
        (data ?? []).some((r) => r.email?.toLowerCase() === user.email!.toLowerCase())
      );
    }

    check();
    return () => {
      cancelled = true;
    };
  }, [user?.email]);

  return isAdmin;
}

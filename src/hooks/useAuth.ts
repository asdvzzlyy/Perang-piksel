import { useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, DEFAULT_ADMIN_EMAIL } from '../lib/supabase';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: string, newSession: Session | null) => {
        setSession(newSession);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const user: User | null = session?.user ?? null;

  const isAdmin =
    !!user &&
    (user.email?.toLowerCase() === DEFAULT_ADMIN_EMAIL ||
      // cek daftar admin tambahan via JWT email dicocokkan di komponen AdminConsole
      false);

  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { session, user, loading, isAdmin, signInWithGoogle, signOut };
}

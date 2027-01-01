import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const STORE_URL = 'https://sociabuzz.com';
export const NEW_USER_PROMO_CODE = 'N3W';
export const DEFAULT_ADMIN_EMAIL = 'asdvzzlyy@gmail.com';

export type PixelRow = {
  id: string;
  x: number;
  y: number;
  size: number;
  image_url: string;
  social_link: string | null;
  coin_type: 'regular' | 'premium';
  owner_id: string | null;
  owner_email: string | null;
  owner_name: string | null;
  expires_at: string | null;
  created_at: string;
};

export type VoucherRow = {
  code: string;
  reward_type: 'yellow' | 'blue' | 'hours_ticket';
  amount: number;
  quota: number;
  used_count: number;
  require_username_password: boolean;
  voucher_username: string | null;
  voucher_password: string | null;
  expires_at: string | null;
  created_at: string;
};

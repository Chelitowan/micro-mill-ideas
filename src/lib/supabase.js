import { createClient } from '@supabase/supabase-js';

export const productImagesBucket = 'product-images';
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

function isValidSupabaseUrl(value) {
  try {
    const url = new URL(value);
    return !url.username &&
      !url.password &&
      (url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && isValidSupabaseUrl(supabaseUrl)
);

export const supabaseConfigMessage = isSupabaseConfigured
  ? ''
  : 'Configura VITE_SUPABASE_URL (HTTPS) y VITE_SUPABASE_ANON_KEY con los valores públicos del proyecto.';

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: false,
        detectSessionInUrl: false
      }
    })
  : null;

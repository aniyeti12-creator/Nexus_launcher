// Conexión pública con Supabase (NUNCA poner aquí la secret key)
const SUPABASE_URL = "https://mtqswaptaygimspteuin.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = sb_publishable_rTjB0bKVgqZ0aBTtwhV01g_YQAOjCQm;

window.nexusSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);
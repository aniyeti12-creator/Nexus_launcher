import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://mtqswaptaygimspteuin.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "TU_CLAVE_PUBLICA_AQUI";

const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

window.nexusSupabase = client;
window.supabaseClient = client;

export const sb = client;
export default client;
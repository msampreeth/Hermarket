import { createClient } from "@supabase/supabase-js";

// Read Supabase project URL and anonymous public key from .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Check that the URL looks like a valid HTTP/HTTPS URL and the key is non-empty
const hasValidUrl =
  typeof supabaseUrl === "string" &&
  /^https?:\/\//i.test(supabaseUrl.trim());
const hasValidKey =
  typeof supabaseAnonKey === "string" && supabaseAnonKey.trim().length > 0;

// Export this flag so UI components can show a friendly setup message if keys are missing
export const isSupabaseConfigured = hasValidUrl && hasValidKey;

// Create the Supabase client only when configured so the app still builds safely without keys
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl.trim(), supabaseAnonKey.trim())
  : null;


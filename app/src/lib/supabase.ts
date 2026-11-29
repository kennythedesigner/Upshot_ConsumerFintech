/**
 * The calculator's Supabase client (D53b).
 *
 * Unlike the marketing signup — a single unauthenticated POST, done with plain
 * fetch to keep the page light — the calculator needs real auth: anonymous
 * sign-in (D58), a token that survives a refresh, and silent renewal. That is
 * what supabase-js is for, so here it earns its weight.
 *
 * The key is the PUBLISHABLE key, which is public by design. What protects the
 * data is RLS keyed on auth.uid(), not secrecy. A service-role key must never
 * appear in this file or anywhere else the browser can reach.
 *
 * The client is created lazily: the app runs perfectly well with no Supabase
 * configured — Onboarding is the only screen that needs it, and it says so
 * rather than failing silently.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** The Turnstile site key (D58). Public; the secret half lives in Supabase. */
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

let client: SupabaseClient | null = null;
let tried = false;

/** True when the build has somewhere to save to. */
export const isConfigured = (): boolean => Boolean(URL && KEY);

/**
 * The shared client, or null when this build has no Supabase configured.
 * Built once and reused: a second client would fight the first over the
 * stored session.
 */
export function getClient(): SupabaseClient | null {
  if (tried) return client;
  tried = true;
  if (!URL || !KEY) return null;
  try {
    client = createClient(URL, KEY, {
      auth: {
        // The anonymous session is how a visitor gets their portfolio back
        // after a refresh (D58). Nothing else about them is stored here.
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  } catch {
    client = null;
  }
  return client;
}

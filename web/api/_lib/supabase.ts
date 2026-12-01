import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _readClient: SupabaseClient | null = null;
let _adminClient: SupabaseClient | null = null;

/**
 * Lazy-initialized server-side Supabase client.
 * Uses SUPABASE_SERVICE_ROLE_KEY when configured; falls back to SUPABASE_PUBLISHABLE_KEY
 * for public read-only queries (protected by Row Level Security).
 */
export function getSupabase(requireAdminKey = false): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url) {
    throw new Error("SUPABASE_URL must be configured.");
  }

  if (requireAdminKey) {
    if (!serviceKey) {
      throw new Error("SUPABASE_SERVICE_ROLE_KEY must be configured for admin writes and uploads.");
    }
    if (!_adminClient) {
      _adminClient = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    return _adminClient;
  }

  const readKey = publicKey || serviceKey;
  if (!readKey) {
    throw new Error("SUPABASE_PUBLISHABLE_KEY or SUPABASE_SERVICE_ROLE_KEY must be configured.");
  }
  if (!_readClient) {
    _readClient = createClient(url, readKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _readClient;
}

export function getStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "posters";
}

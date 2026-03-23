'use client';

// ── FRONTEND-ONLY STUB ────────────────────────────────────────────
// Real Supabase is disabled until you add env vars.
// To activate: add NEXT_PUBLIC_SUPABASE_URL and
// NEXT_PUBLIC_SUPABASE_ANON_KEY to your .env.local, then
// replace this file with the real implementation below.
// ─────────────────────────────────────────────────────────────────

/* REAL IMPLEMENTATION (uncomment when env vars are ready):

import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

let _client: ReturnType<typeof createClient> | null = null;
export function getClient() {
  if (!_client) _client = createClient();
  return _client;
}
*/

const noop = () => {};

const mockAuth = {
  getUser:           async () => ({ data: { user: null }, error: null }),
  onAuthStateChange: (_e: unknown, _cb: unknown) => ({
    data: { subscription: { unsubscribe: noop } },
  }),
  signOut:         async () => ({ error: null }),
  signInWithOtp:   async (_opts: unknown) => ({ data: {}, error: null }),
  verifyOtp:       async (_opts: unknown) => ({ data: { user: null }, error: null }),
  signInWithOAuth: async (_opts: unknown) => ({ data: {}, error: null }),
  signInWithPassword: async (_opts: unknown) => ({ data: { user: null }, error: null }),
  signUp:          async (_opts: unknown) => ({ data: { user: null }, error: null }),
};

const mockClient = {
  auth: mockAuth,
  from: (_table: string) => ({
    select:  () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }),
    insert:  async () => ({ error: null }),
    update:  () => ({ eq: () => Promise.resolve({ error: null }) }),
  }),
  rpc: async () => ({ error: null }),
};

export function createClient() { return mockClient as never; }

let _client: typeof mockClient | null = null;
export function getClient() {
  if (!_client) _client = mockClient;
  return _client;
}

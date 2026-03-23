// ── FRONTEND-ONLY STUB ────────────────────────────────────────────
// Supabase server client is disabled until backend is wired up.
// All operations return safe no-op responses.
// ─────────────────────────────────────────────────────────────────

const mockQuery: Record<string, (...args: unknown[]) => unknown> = {};
mockQuery.select  = (..._args: unknown[]) => mockQuery;
mockQuery.insert  = (..._args: unknown[]) => Promise.resolve({ data: null, error: null });
mockQuery.update  = (..._args: unknown[]) => mockQuery;
mockQuery.eq      = (..._args: unknown[]) => mockQuery;
mockQuery.neq     = (..._args: unknown[]) => mockQuery;
mockQuery.single  = () => Promise.resolve({ data: null, error: null });

const mockClient = {
  from:  (_table: string) => mockQuery,
  rpc:   async (_fn: string, _args?: unknown) => ({ data: null, error: null }),
};

export async function createClient() {
  return mockClient as never;
}

export function createAdminClient() {
  return mockClient as never;
}

import { NextResponse } from 'next/server';

// ── STUB — replace when backend is ready ─────────────────────────
export async function POST() {
  return NextResponse.json(
    { error: 'Payments not configured yet' },
    { status: 503 }
  );
}

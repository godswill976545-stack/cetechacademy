import { NextResponse } from 'next/server';

/** Standardized success envelope: { success: true, data }. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

/** Standardized error envelope: { success: false, error }. Message must be safe to expose. */
export function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

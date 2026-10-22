import { NextResponse } from 'next/server';
import { API_VERSION } from '@fitness/config';
import type { HealthStatus } from '@fitness/types';
import { success } from '@fitness/utils';

/**
 * GET /api/v1/health
 *
 * Liveness probe. Returns the standard success envelope
 * (06_API_Architecture.md §5). Contains no business logic per ADR-002.
 */
export function GET() {
  const payload: HealthStatus = { status: 'ok', version: API_VERSION };
  return NextResponse.json(success(payload));
}

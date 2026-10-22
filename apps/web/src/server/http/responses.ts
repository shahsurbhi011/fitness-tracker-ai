import { NextResponse } from 'next/server';
import type { ApiMeta } from '@fitness/types';
import { failure, success } from '@fitness/utils';
import type { ApiException } from './errors';

/** Build a success envelope response with correlation metadata. */
export function jsonOk(data: unknown, meta: ApiMeta, status = 200): NextResponse {
  return NextResponse.json(success(data, meta), { status });
}

/** Build a standardized error envelope response. */
export function jsonError(error: ApiException, meta: ApiMeta): NextResponse {
  return NextResponse.json(failure(error.code, error.message, meta), { status: error.status });
}

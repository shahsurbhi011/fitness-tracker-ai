import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { ApiClientError } from '@/lib/api';
import { useCompleteSession, useLatestPlan, workoutKeys } from '../use-workout';
import { makeWrapper, sampleSession } from './test-utils';

const latest = vi.fn();
const sessions = vi.fn();
const completeSession = vi.fn();
const generate = vi.fn();
const history = vi.fn();

vi.mock('@/lib/api', async (importActual) => {
  const actual = await importActual<typeof import('@/lib/api')>();
  return {
    ...actual,
    workoutApi: {
      latest: () => latest(),
      sessions: (w: number) => sessions(w),
      completeSession: (id: string, status: string) => completeSession(id, status),
      generate: () => generate(),
      history: (c?: number) => history(c),
      planById: vi.fn(),
    },
  };
});

beforeEach(() => vi.clearAllMocks());

describe('useLatestPlan', () => {
  it('maps NOT_FOUND to null (no plan, not an error)', async () => {
    latest.mockRejectedValueOnce(new ApiClientError('NOT_FOUND', 'none', 404));
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useLatestPlan(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toBeNull();
    expect(result.current.isError).toBe(false);
  });

  it('propagates non-NOT_FOUND errors', async () => {
    latest.mockRejectedValueOnce(new ApiClientError('INTERNAL_ERROR', 'boom', 500));
    const { Wrapper } = makeWrapper();
    const { result } = renderHook(() => useLatestPlan(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useCompleteSession (optimistic)', () => {
  it('optimistically flips status and keeps it on success', async () => {
    completeSession.mockResolvedValueOnce({ session: { ...sampleSession, status: 'completed' } });
    const { client, Wrapper } = makeWrapper();
    client.setQueryData(workoutKeys.sessions(0), { sessions: [{ ...sampleSession }] });

    const { result } = renderHook(() => useCompleteSession(0), { wrapper: Wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: 's1', status: 'completed' });
    });

    const cached = client.getQueryData<{ sessions: Array<{ status: string }> }>(
      workoutKeys.sessions(0),
    );
    expect(cached?.sessions[0]!.status).toBe('completed');
  });

  it('rolls back on error', async () => {
    completeSession.mockRejectedValueOnce(new ApiClientError('CONFLICT', 'already', 409));
    const { client, Wrapper } = makeWrapper();
    client.setQueryData(workoutKeys.sessions(0), { sessions: [{ ...sampleSession }] });

    const { result } = renderHook(() => useCompleteSession(0), { wrapper: Wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: 's1', status: 'completed' }).catch(() => {});
    });

    const cached = client.getQueryData<{ sessions: Array<{ status: string }> }>(
      workoutKeys.sessions(0),
    );
    expect(cached?.sessions[0]!.status).toBe('scheduled');
  });
});

// errors.ts — Utility to create structured AppError objects.
import type { AppError, AppErrorCode } from '../types';

export function createAppError(
  code: AppErrorCode,
  message: string,
  retryable: boolean,
  cause?: unknown,
): AppError {
  return { code, message, retryable, cause };
}

export function isAppError(err: unknown): err is AppError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    'message' in err &&
    'retryable' in err
  );
}

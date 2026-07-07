/** Standard shape returned by our route handlers. */
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

/** Extract a human-readable message from an unknown (axios) error. */
export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (typeof err === 'object' && err !== null) {
    const anyErr = err as {
      response?: { data?: { error?: string } };
      message?: string;
    };
    return anyErr.response?.data?.error || anyErr.message || fallback;
  }
  return fallback;
}

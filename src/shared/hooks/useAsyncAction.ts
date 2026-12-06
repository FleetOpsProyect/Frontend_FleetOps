import { useCallback, useState } from 'react';
import type { NormalizedApiError } from '../types/domain';
import { normalizeApiError } from '../utils/errorHandler';

export function useAsyncAction<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>,
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<NormalizedApiError | null>(null);

  const execute = useCallback(
    async (...args: TArgs): Promise<TResult | null> => {
      setLoading(true);
      setError(null);
      try {
        return await action(...args);
      } catch (err) {
        const normalized = normalizeApiError(err);
        setError(normalized);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [action],
  );

  const clearError = useCallback(() => setError(null), []);

  return { execute, loading, error, clearError };
}

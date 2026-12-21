export const MAX_WAKEUP_RETRIES = 3;
export const DEFAULT_RETRY_DELAYS_MS = [2000, 4000, 6000];
export const SAFE_RETRY_METHODS = new Set(['get', 'head', 'options']);
export const RETRYABLE_HTTP_STATUSES = new Set([502, 503, 504]);
export const RETRY_EXHAUSTED_MESSAGE = 'SpareLink is taking longer than expected to respond.';
export const POST_TIMEOUT_UNCERTAIN_MESSAGE =
  'The request timed out before confirmation was received. Its outcome may be unknown — please check whether it succeeded before submitting again.';

export function isTimeoutError(error) {
  if (!error) return false;
  const code = String(error.code || '').toUpperCase();
  if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') return true;
  if (error.response?.status === 504) return true;
  return /timeout/i.test(String(error.message || ''));
}

export function isCanceledError(error) {
  if (!error) return false;
  return (
    error.name === 'AbortError' ||
    error.name === 'CanceledError' ||
    error.code === 'ERR_CANCELED' ||
    Boolean(error.__CANCEL__)
  );
}

export function isTemporaryBackendError(error) {
  if (!error || isCanceledError(error)) return false;

  const status = error.response?.status;
  if (typeof status === 'number') {
    return RETRYABLE_HTTP_STATUSES.has(status);
  }

  const code = String(error.code || '').toUpperCase();
  if (
    code === 'ERR_NETWORK' ||
    code === 'ECONNREFUSED' ||
    code === 'ECONNRESET' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNABORTED'
  ) {
    return true;
  }

  if (error.request) return true;

  const msg = String(error.message || '').toLowerCase();
  return msg.includes('network error') || msg.includes('timeout') || msg.includes('econnrefused');
}

export function canRetryMethod(method, allowUnsafeRetry = false) {
  if (allowUnsafeRetry) return true;
  const normalized = String(method || 'get').toLowerCase();
  return SAFE_RETRY_METHODS.has(normalized);
}

export function sleepWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('Request canceled');
      abortErr.name = 'AbortError';
      abortErr.code = 'ERR_CANCELED';
      reject(abortErr);
      return;
    }

    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      const abortErr = new Error('Request canceled');
      abortErr.name = 'AbortError';
      abortErr.code = 'ERR_CANCELED';
      reject(abortErr);
    }

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

/**
 * Execute an HTTP request function with controlled retries for temporary wake-up failures.
 * Never retries non-idempotent methods (e.g., POST) unless explicitly opted in.
 */
export async function executeWithRetry(
  requestFn,
  {
    method = 'get',
    signal,
    maxRetries = MAX_WAKEUP_RETRIES,
    retryDelays = DEFAULT_RETRY_DELAYS_MS,
    allowUnsafeRetry = false,
    onWaking,
    onSuccess,
    onExhausted,
  } = {}
) {
  let attempt = 0;

  while (true) {
    if (signal?.aborted) {
      const abortErr = new Error('Request canceled');
      abortErr.name = 'AbortError';
      abortErr.code = 'ERR_CANCELED';
      throw abortErr;
    }

    try {
      const result = await requestFn();
      onSuccess?.();
      return result;
    } catch (error) {
      if (isCanceledError(error)) {
        throw error;
      }

      const isTemp = isTemporaryBackendError(error);
      const methodAllowed = canRetryMethod(method, allowUnsafeRetry);

      if (!isTemp) {
        onSuccess?.();
        throw error;
      }

      if (methodAllowed && attempt < maxRetries) {
        onWaking?.(attempt + 1);
        const delayMs = retryDelays[attempt] ?? retryDelays[retryDelays.length - 1] ?? 2000;
        attempt += 1;
        await sleepWithSignal(delayMs, signal);
        continue;
      }

      onExhausted?.();
      const useUncertainTimeoutMsg = !methodAllowed && isTimeoutError(error);
      const friendlyError = new Error(
        useUncertainTimeoutMsg ? POST_TIMEOUT_UNCERTAIN_MESSAGE : RETRY_EXHAUSTED_MESSAGE
      );
      friendlyError.isServerWaking = true;
      friendlyError.isRetryExhausted = !useUncertainTimeoutMsg;
      friendlyError.isTimeoutUncertain = useUncertainTimeoutMsg;
      friendlyError.status = error.response?.status;
      throw friendlyError;
    }
  }
}

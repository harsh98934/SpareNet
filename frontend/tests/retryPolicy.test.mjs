import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executeWithRetry,
  isTemporaryBackendError,
  POST_TIMEOUT_UNCERTAIN_MESSAGE,
  RETRY_EXHAUSTED_MESSAGE,
} from '../src/utils/retryPolicy.js';
import {
  getServerStatus,
  markRequestSettled,
  markRequestWaking,
  setServerStatus,
} from '../src/utils/serverStatus.js';

const FAST_DELAYS = [1, 1, 1];

test('initial 502 followed by successful GET response retries and succeeds', async () => {
  setServerStatus('idle');
  let calls = 0;
  const statuses = [];

  const result = await executeWithRetry(
    async () => {
      calls += 1;
      if (calls === 1) {
        const err = new Error('Bad Gateway');
        err.response = { status: 502 };
        throw err;
      }
      return { ok: true };
    },
    {
      method: 'get',
      retryDelays: FAST_DELAYS,
      onWaking: () => {
        setServerStatus('waking');
        statuses.push(getServerStatus());
      },
      onSuccess: () => {
        setServerStatus('idle');
        statuses.push(getServerStatus());
      },
    }
  );

  assert.equal(calls, 2);
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(statuses, ['waking', 'idle']);
});

test('initial timeout followed by successful GET response retries and succeeds', async () => {
  let calls = 0;
  const result = await executeWithRetry(
    async () => {
      calls += 1;
      if (calls === 1) {
        const err = new Error('timeout of 15000ms exceeded');
        err.code = 'ECONNABORTED';
        throw err;
      }
      return { data: 'recovered' };
    },
    { method: 'get', retryDelays: FAST_DELAYS }
  );

  assert.equal(calls, 2);
  assert.deepEqual(result, { data: 'recovered' });
});

test('repeated 503 responses retry up to 3 times and succeed on 4th attempt', async () => {
  let calls = 0;
  const wakingAttempts = [];

  const result = await executeWithRetry(
    async () => {
      calls += 1;
      if (calls <= 3) {
        const err = new Error('Service Unavailable');
        err.response = { status: 503 };
        throw err;
      }
      return { awake: true };
    },
    {
      method: 'get',
      retryDelays: FAST_DELAYS,
      onWaking: (n) => wakingAttempts.push(n),
    }
  );

  assert.equal(calls, 4);
  assert.deepEqual(wakingAttempts, [1, 2, 3]);
  assert.deepEqual(result, { awake: true });
});

test('retry exhaustion throws friendly message and supports subsequent manual retry', async () => {
  setServerStatus('idle');
  let calls = 0;
  let exhaustedCalled = false;

  await assert.rejects(
    () =>
      executeWithRetry(
        async () => {
          calls += 1;
          const err = new Error('Gateway Timeout');
          err.response = { status: 504 };
          throw err;
        },
        {
          method: 'get',
          retryDelays: FAST_DELAYS,
          onWaking: () => setServerStatus('waking'),
          onExhausted: () => {
            exhaustedCalled = true;
            setServerStatus('exhausted');
          },
        }
      ),
    (err) => {
      assert.equal(err.message, RETRY_EXHAUSTED_MESSAGE);
      assert.equal(err.isServerWaking, true);
      assert.equal(err.isRetryExhausted, true);
      return true;
    }
  );

  assert.equal(calls, 4); // 1 initial + 3 retries
  assert.equal(exhaustedCalled, true);
  assert.equal(getServerStatus(), 'exhausted');

  // Manual retry button after exhaustion succeeds and clears status
  const retryRes = await executeWithRetry(async () => ({ recovered: true }), {
    method: 'get',
    retryDelays: FAST_DELAYS,
    onSuccess: () => setServerStatus('idle'),
  });
  assert.deepEqual(retryRes, { recovered: true });
  assert.equal(getServerStatus(), 'idle');
});

test('401 and 403 are not treated as wake-up failures and do not retry', async () => {
  for (const status of [401, 403, 404, 422]) {
    let calls = 0;
    const err = new Error(`HTTP ${status}`);
    err.response = { status };
    assert.equal(isTemporaryBackendError(err), false);

    await assert.rejects(
      () =>
        executeWithRetry(
          async () => {
            calls += 1;
            throw err;
          },
          { method: 'get', retryDelays: FAST_DELAYS }
        ),
      (caught) => caught.response?.status === status
    );
    assert.equal(calls, 1);
  }
});

test('POST requests are never duplicated on temporary failures', async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      executeWithRetry(
        async () => {
          calls += 1;
          const err = new Error('Network Error');
          err.code = 'ERR_NETWORK';
          throw err;
        },
        { method: 'post', retryDelays: FAST_DELAYS }
      ),
    (err) => err.message === RETRY_EXHAUSTED_MESSAGE && err.isServerWaking === true
  );
  assert.equal(calls, 1);
});

test('user cancellation via AbortController stops retries immediately', async () => {
  const controller = new AbortController();
  let calls = 0;

  await assert.rejects(
    () =>
      executeWithRetry(
        async () => {
          calls += 1;
          const err = new Error('Bad Gateway');
          err.response = { status: 502 };
          controller.abort();
          throw err;
        },
        {
          method: 'get',
          signal: controller.signal,
          retryDelays: [5000, 5000, 5000],
        }
      ),
    (err) => err.name === 'AbortError' || err.code === 'ERR_CANCELED'
  );
  assert.equal(calls, 1);
});

test('POST timeout communicates uncertain outcome without duplicating submission', async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      executeWithRetry(
        async () => {
          calls += 1;
          const err = new Error('timeout of 15000ms exceeded');
          err.code = 'ECONNABORTED';
          throw err;
        },
        { method: 'post', retryDelays: FAST_DELAYS }
      ),
    (err) => {
      assert.equal(err.message, POST_TIMEOUT_UNCERTAIN_MESSAGE);
      assert.equal(err.isTimeoutUncertain, true);
      assert.equal(err.isServerWaking, true);
      return true;
    }
  );
  assert.equal(calls, 1);
});

test('multiple simultaneous GET requests do not clear waking state until all settle', () => {
  setServerStatus('idle');
  markRequestWaking(1);
  markRequestWaking(2);
  assert.equal(getServerStatus(), 'waking');

  markRequestSettled(1);
  assert.equal(getServerStatus(), 'waking');

  markRequestSettled(2);
  assert.equal(getServerStatus(), 'idle');
});

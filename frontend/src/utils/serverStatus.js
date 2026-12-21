let currentStatus = 'idle'; // 'idle' | 'waking' | 'exhausted'
const activeWakingRequests = new Set();
const listeners = new Set();

function notifyListeners(nextStatus) {
  if (currentStatus === nextStatus) return;
  currentStatus = nextStatus;
  listeners.forEach((listener) => listener(currentStatus));
}

export function getServerStatus() {
  return currentStatus;
}

export function setServerStatus(nextStatus) {
  if (nextStatus === 'idle') {
    activeWakingRequests.clear();
  }
  notifyListeners(nextStatus);
}

export function markRequestWaking(requestId) {
  activeWakingRequests.add(requestId);
  notifyListeners('waking');
}

export function markRequestSettled(requestId) {
  activeWakingRequests.delete(requestId);
  if (activeWakingRequests.size > 0) {
    notifyListeners('waking');
    return;
  }
  notifyListeners('idle');
}

export function markRequestExhausted(requestId) {
  activeWakingRequests.delete(requestId);
  if (activeWakingRequests.size > 0) {
    notifyListeners('waking');
    return;
  }
  notifyListeners('exhausted');
}

export function subscribeServerStatus(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

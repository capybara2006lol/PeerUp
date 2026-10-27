const storageKey = 'peerup.authSession';
const oldTokenKey = 'peerup.authToken';
export const sessionLifetimeMs = 5 * 24 * 60 * 60 * 1000;

function storage(name) {
  try { return globalThis[name] ?? null; } catch { return null; }
}

function read(storage, key) {
  try { return storage?.getItem(key) ?? null; } catch { return null; }
}

function remove(storage, key) {
  try { storage?.removeItem(key); } catch { /* Storage may be disabled. */ }
}

export function clearToken() {
  remove(storage('localStorage'), storageKey);
  remove(storage('sessionStorage'), storageKey);
  remove(storage('sessionStorage'), oldTokenKey);
}

export function rememberToken(token, serverExpiresAt) {
  const serverExpiry = Date.parse(serverExpiresAt || '');
  const expiresAt = Math.min(Date.now() + sessionLifetimeMs,
    Number.isFinite(serverExpiry) ? serverExpiry : Infinity);
  const payload = JSON.stringify({ token, expiresAt });
  try {
    storage('localStorage').setItem(storageKey, payload);
    remove(storage('sessionStorage'), storageKey);
  } catch {
    try { storage('sessionStorage').setItem(storageKey, payload); } catch { /* Storage is unavailable. */ }
  }
  remove(storage('sessionStorage'), oldTokenKey);
}

export function savedToken() {
  const raw = read(storage('localStorage'), storageKey)
    || read(storage('sessionStorage'), storageKey);
  if (raw) {
    try {
      const session = JSON.parse(raw);
      if (typeof session.token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(session.token)
        && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now()) return session.token;
    } catch { /* Drop malformed or expired data. */ }
    clearToken();
    return null;
  }
  const oldToken = read(storage('sessionStorage'), oldTokenKey);
  if (oldToken && /^[A-Za-z0-9_-]{43}$/.test(oldToken)) {
    rememberToken(oldToken);
    return oldToken;
  }
  remove(storage('sessionStorage'), oldTokenKey);
  return null;
}

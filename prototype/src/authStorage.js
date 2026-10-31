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

function saveSession(session) {
  const payload = JSON.stringify(session);
  try {
    storage('localStorage').setItem(storageKey, payload);
    remove(storage('sessionStorage'), storageKey);
  } catch {
    try { storage('sessionStorage').setItem(storageKey, payload); } catch { /* Storage is unavailable. */ }
  }
}

function currentSession() {
  for (const target of [storage('localStorage'), storage('sessionStorage')]) {
    const raw = read(target, storageKey);
    if (!raw) continue;
    try {
      const session = JSON.parse(raw);
      if (typeof session.token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(session.token)
        && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now()) return session;
    } catch { /* Drop malformed data from this storage only. */ }
    remove(target, storageKey);
  }
  return null;
}

export function clearToken() {
  remove(storage('localStorage'), storageKey);
  remove(storage('sessionStorage'), storageKey);
  remove(storage('sessionStorage'), oldTokenKey);
}

export function rememberToken(token, serverExpiresAt, user = null) {
  const serverExpiry = Date.parse(serverExpiresAt || '');
  const expiresAt = Math.min(Date.now() + sessionLifetimeMs,
    Number.isFinite(serverExpiry) ? serverExpiry : Infinity);
  saveSession({ token, expiresAt, ...(user ? { user } : {}) });
  remove(storage('sessionStorage'), oldTokenKey);
}

export function rememberUser(user) {
  const session = currentSession();
  if (session && user?.id && user?.role) saveSession({ ...session, user });
}

export function storedUser() {
  const session = currentSession();
  const user = session?.user;
  return user && typeof user.id === 'string' && typeof user.displayName === 'string'
    && typeof user.role === 'string' ? user : null;
}

export function savedToken() {
  const session = currentSession();
  if (session) return session.token;
  const oldToken = read(storage('sessionStorage'), oldTokenKey);
  if (oldToken && /^[A-Za-z0-9_-]{43}$/.test(oldToken)) {
    rememberToken(oldToken);
    return oldToken;
  }
  remove(storage('sessionStorage'), oldTokenKey);
  return null;
}

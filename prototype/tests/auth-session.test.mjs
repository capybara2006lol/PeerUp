import test from 'node:test';
import assert from 'node:assert/strict';
import { clearToken, rememberToken, rememberUser, savedToken, storedUser, sessionLifetimeMs } from '../src/authStorage.js';

const token = 'a'.repeat(43);
const makeStorage = () => {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
    clear: () => values.clear(),
  };
};

test('login survives closing the tab and expires after five days', () => {
  const realNow = Date.now;
  const startingAt = Date.now();
  globalThis.localStorage = makeStorage();
  globalThis.sessionStorage = makeStorage();
  try {
    Date.now = () => startingAt;
    rememberToken(token, new Date(startingAt + sessionLifetimeMs).toISOString());
    globalThis.sessionStorage.clear();
    assert.equal(savedToken(), token);
    Date.now = () => startingAt + sessionLifetimeMs;
    assert.equal(savedToken(), null);
    assert.equal(globalThis.localStorage.getItem('peerup.authSession'), null);
  } finally {
    Date.now = realNow;
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});

test('server expiry is respected and logout removes the stored token', () => {
  const realNow = Date.now;
  const startingAt = Date.now();
  globalThis.localStorage = makeStorage();
  globalThis.sessionStorage = makeStorage();
  try {
    Date.now = () => startingAt;
    rememberToken(token, new Date(startingAt + 60_000).toISOString());
    assert.equal(savedToken(), token);
    clearToken();
    assert.equal(savedToken(), null);
    assert.equal(storedUser(), null);
    rememberToken(token, new Date(startingAt + 60_000).toISOString());
    Date.now = () => startingAt + 60_000;
    assert.equal(savedToken(), null);
  } finally {
    Date.now = realNow;
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});

test('a valid previous tab session migrates to persistent storage', () => {
  globalThis.localStorage = makeStorage();
  globalThis.sessionStorage = makeStorage();
  try {
    globalThis.sessionStorage.setItem('peerup.authToken', token);
    assert.equal(savedToken(), token);
    assert.equal(globalThis.sessionStorage.getItem('peerup.authToken'), null);
    assert.equal(savedToken(), token);
  } finally {
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});

test('account stays available across reloads and temporary API outages without extending expiry', () => {
  const realNow = Date.now;
  const startingAt = Date.now();
  globalThis.localStorage = makeStorage();
  globalThis.sessionStorage = makeStorage();
  const account = { id: 'student-1', displayName: 'Student', role: 'STUDENT', email: 'student@peerup.test' };
  try {
    Date.now = () => startingAt;
    rememberToken(token, new Date(startingAt + sessionLifetimeMs).toISOString(), account);
    globalThis.sessionStorage.clear();
    assert.deepEqual(storedUser(), account);
    Date.now = () => startingAt + 60_000;
    rememberUser({ ...account, displayName: 'Updated' });
    assert.equal(storedUser().displayName, 'Updated');
    assert.equal(JSON.parse(globalThis.localStorage.getItem('peerup.authSession')).expiresAt,
      startingAt + sessionLifetimeMs);
    Date.now = () => startingAt + sessionLifetimeMs;
    assert.equal(storedUser(), null);
  } finally {
    Date.now = realNow;
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});

test('a damaged local copy does not discard a valid tab session', () => {
  globalThis.localStorage = makeStorage();
  globalThis.sessionStorage = makeStorage();
  try {
    globalThis.localStorage.setItem('peerup.authSession', '{broken');
    globalThis.sessionStorage.setItem('peerup.authSession', JSON.stringify({
      token, expiresAt: Date.now() + 60_000,
      user: { id: 'student-1', displayName: 'Student', role: 'STUDENT' },
    }));
    assert.equal(savedToken(), token);
    assert.equal(storedUser().id, 'student-1');
  } finally {
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});

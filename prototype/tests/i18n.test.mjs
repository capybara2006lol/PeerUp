import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { translationOverrides } from '../src/translationOverrides.js';

test('every Russian source phrase has English and Uzbek text', () => {
  const extracted = spawnSync(process.execPath, ['scripts/extract-i18n.mjs'], {
    cwd: new URL('..', import.meta.url), encoding: 'utf8',
  });
  assert.equal(extracted.status, 0, extracted.stderr);
  const keys = JSON.parse(extracted.stdout);
  const translations = JSON.parse(readFileSync(new URL('../src/translations.json', import.meta.url), 'utf8'));
  const missing = keys.filter(key => {
    const value = translationOverrides[key] || translations[key];
    return !value?.en || !value?.uz;
  });
  assert.deepEqual(missing, []);
});

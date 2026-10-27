import test from 'node:test';
import assert from 'node:assert/strict';
import { localizedNotification } from '../src/notificationText.js';

test('server notifications have readable Uzbek and English versions', () => {
  const item = { type: 'WAITLIST_ASSIGNED', title: 'Для вас освободилось место',
    body: 'Вы автоматически записаны на урок. Проверьте детали занятия.' };
  assert.match(localizedNotification(item, 'uz').body, /avtomatik/);
  assert.match(localizedNotification(item, 'en').body, /booked automatically/);
  assert.equal(localizedNotification(item, 'ru').title, item.title);
});

test('a mentor decision keeps the accepted or declined outcome', () => {
  const accepted = { type: 'LESSON_DECISION', title: 'Ментор согласился', body: '' };
  const declined = { ...accepted, title: 'Ментор отклонил заявку' };
  assert.match(localizedNotification(accepted, 'en').title, /accepted/);
  assert.match(localizedNotification(declined, 'en').title, /declined/);
  assert.notEqual(localizedNotification(accepted, 'uz').body, localizedNotification(declined, 'uz').body);
});

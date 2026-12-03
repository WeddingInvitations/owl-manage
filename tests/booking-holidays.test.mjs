import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBookingConfirmation, remainingOwnSessions } from '../public-reservas/js/schedule-cache.mjs';

test('cached booking and cancellation confirmations never reenable holiday booking', () => {
  const sessions = [
    { id: 'normal', dateKey: '2026-12-15', activeForMonth: true, monthlyUsed: 1, monthlyLimit: 4, attendees: [] },
    { id: 'holiday', dateKey: '2026-12-08', isHoliday: true, holidayName: 'Inmaculada Concepción',
      activeForMonth: true, monthlyUsed: 1, monthlyLimit: 4, canBook: false, canBookForOthers: true, attendees: [] },
  ];
  for (const cancelled of [true, false]) {
    for (const own of [true, false]) {
      const result = applyBookingConfirmation(sessions, 'normal', { monthlyUsed: 2, reservedCount: 1,
        attendee: { athleteId: 'student' } }, { cancelled, own });
      assert.equal(result[1].canBook, false);
      assert.equal(result[1].canBookForOthers, false);
      assert.equal(result[1].holidayName, 'Inmaculada Concepción');
    }
  }
});

test('holiday does not hide the paid student monthly remaining quota', () => {
  assert.equal(remainingOwnSessions([{ isHoliday: true, activeForMonth: true, monthlyUsed: 1, monthlyLimit: 4 }]), 3);
});
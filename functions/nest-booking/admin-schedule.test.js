const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the real callable handlers with an in-memory Firestore substitute.
// No Firebase account, network requests or production writes are involved.
function setup(role = 'OWNER', entries = {}, { now, beforeTransaction } = {}) {
  let currentTime = new Date(now || '2099-01-01T10:00:00Z').getTime();
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [currentTime])); }
    static now() { return currentTime; }
  }
  const records = new Map(Object.entries({ 'users/staff': { role }, ...entries }));
  const reads = [];
  let transactionQueue = Promise.resolve();
  function snapshot(key) {
    return { id: key.split('/').pop(), ref: reference(key), exists: records.has(key), data: () => records.get(key) };
  }
  function reference(key) {
    return { key, id: key.split('/').pop(), get: async () => snapshot(key) };
  }
  function query(name, filters = []) {
    return {
      name, filters,
      doc(id) { return reference(`${name}/${id}`); },
      where(field, operator, value) { return query(name, [...filters, { field, operator, value }]); },
      async get() {
        reads.push(name);
        return { docs: [...records.keys()].filter((key) => key.startsWith(`${name}/`) && filters.every(({ field, operator, value }) => {
          const actual = records.get(key)[field];
          if (operator === '==') return actual === value;
          if (operator === '>=') return actual >= value;
          if (operator === '<=') return actual <= value;
          if (operator === '<') return actual < value;
          if (operator === 'in') return value.includes(actual);
          throw new Error(`Unexpected operator: ${operator}`);
        })).map(snapshot) };
      },
    };
  }
  const db = {
    collection: query,
    async getAll(...refs) { return refs.filter((ref) => ref.key).map((ref) => snapshot(ref.key)); },
    async runTransaction(callback) {
      // Model Firestore's serializable transaction isolation, not real network latency.
      const previous = transactionQueue;
      let release;
      transactionQueue = new Promise((resolve) => { release = resolve; });
      await previous;
      try {
      beforeTransaction?.((value) => { currentTime = new Date(value).getTime(); }, records);
      const writes = [];
      const result = await callback({
        async get(ref) {
          reads.push(ref.key || ref.name);
          if (ref.key) return snapshot(ref.key);
          return ref.get();
        },
        set(ref, value, options) { writes.push([ref.key, options?.merge ? { ...records.get(ref.key), ...value } : value]); },
        update(ref, value) { writes.push([ref.key, { ...records.get(ref.key), ...value }]); },
      });
      writes.forEach(([key, value]) => records.set(key, value));
      return result;
      } finally { release(); }
    },
  };
  class HttpsError extends Error {
    constructor(code, message, details) { super(message); this.code = code; this.details = details; }
  }
  const exported = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8'), {
    exports: exported,
    require(name) {
      if (name === './monthly-repeat') return require('./monthly-repeat');
      if (name === './holidays') return require('./holidays');
      if (name === 'firebase-functions') {
        const https = { onCall: (handler) => handler, HttpsError };
        return { https, runWith: (options) => { assert.equal(options.invoker, 'public'); return { https }; } };
      }
      if (name === 'firebase-admin') {
        const firestore = () => db;
        firestore.FieldValue = { serverTimestamp: () => 'timestamp' };
        return { firestore };
      }
      throw new Error(`Unexpected dependency: ${name}`);
    },
    Intl, Date: TestDate, console,
  });
  return { handlers: exported, records, reads };
}

const context = { auth: { uid: 'staff' } };
const slot = { id: 'managed-slot', daysOfWeek: [1, 3], startTime: '18:00', capacity: 6 };
const configKey = 'nest_calendar/pilates__booking-slots';
const futureMonday = '2099-01-05';
assert.equal(new Date(`${futureMonday}T12:00:00Z`).getUTCDay(), 1);

function withReservation(reservedCount = 2) {
  return {
    [configKey]: { slots: [slot], version: 3 },
    'nest_class_sessions/session': {
      family: 'pilates', dateKey: futureMonday, slotId: slot.id, startTime: slot.startTime, reservedCount,
    },
    'nest_bookings/booking-1': { family: 'pilates', dateKey: futureMonday, sessionId: 'session', status: 'BOOKED' },
    'nest_bookings/booking-2': { family: 'pilates', dateKey: futureMonday, sessionId: 'session', status: 'BOOKED' },
  };
}

for (const role of ['ADMIN', 'OWNER', 'RECEPTION', 'COACH', 'TEAM_LEADER']) {
  test(`${role} can load the weekly schedule`, async () => {
    const { handlers } = setup(role);
    const result = await handlers.getNestAdminSchedule({ family: 'pilates' }, context);
    assert.equal(result.version, 0);
    assert.ok(result.slots.length > 0);
  });
}

for (const role of ['NEST_STUDENT', 'NEST_INSTRUCTOR', 'PENDING']) {
  test(`${role} cannot administer classes`, async () => {
    const { handlers } = setup(role);
    await assert.rejects(handlers.getNestAdminSchedule({ family: 'pilates' }, context), { code: 'permission-denied' });
    await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [], version: 0 }, context), { code: 'permission-denied' });
  });
}

test('anonymous users cannot administer classes', async () => {
  const { handlers } = setup();
  await assert.rejects(handlers.getNestAdminSchedule({ family: 'pilates' }, {}), { code: 'unauthenticated' });
});

test('creates classes with configurable capacity and version', async () => {
  const { handlers, records } = setup();
  const result = await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, capacity: 10 }], version: 0 }, context);
  assert.equal(result.version, 1);
  assert.equal(records.get(configKey).slots[0].capacity, 10);
});

test('explicitly empty configuration does not restore default classes', async () => {
  const { handlers } = setup();
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [], version: 0 }, context);
  assert.equal((await handlers.getNestAdminSchedule({ family: 'pilates' }, context)).slots.length, 0);
});

for (const [name, slots, code] of [
  ['overlapping classes', [slot, { ...slot, id: 'other' }], 'already-exists'],
  ['invalid capacity', [{ ...slot, capacity: 0 }], 'invalid-argument'],
  ['fractional capacity', [{ ...slot, capacity: 2.5 }], 'invalid-argument'],
  ['invalid time', [{ ...slot, startTime: '18:30' }], 'invalid-argument'],
  ['weekend', [{ ...slot, daysOfWeek: [6] }], 'invalid-argument'],
  ['duplicate identifier', [slot, { ...slot, startTime: '19:00' }], 'invalid-argument'],
]) {
  test(`rejects ${name} without writing`, async () => {
    const { handlers, records } = setup();
    await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots, version: 0 }, context), { code });
    assert.equal(records.has(configKey), false);
  });
}

for (const [name, slots] of [
  ['delete a reserved class', []],
  ['move a reserved class', [{ ...slot, startTime: '19:00' }]],
  ['remove a reserved weekday', [{ ...slot, daysOfWeek: [3] }]],
  ['reduce below confirmed reservations', [{ ...slot, capacity: 1 }]],
]) {
  test(`cannot ${name}`, async () => {
    const { handlers, records } = setup('OWNER', withReservation());
    await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots, version: 3 }, context), { code: 'failed-precondition' });
    assert.equal(records.get(configKey).version, 3);
  });
}

test('uses actual bookings even when reservedCount is stale', async () => {
  const { handlers } = setup('OWNER', withReservation(0));
  await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, capacity: 1 }], version: 3 }, context), { code: 'failed-precondition' });
});

test('increases capacity without altering reservations; checks inside transaction', async () => {
  const { handlers, records, reads } = setup('OWNER', withReservation());
  const result = await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, capacity: 8 }], version: 3 }, context);
  assert.equal(result.version, 4);
  assert.equal(records.get('nest_class_sessions/session').reservedCount, 2);
  assert.equal(records.get('nest_bookings/booking-1').status, 'BOOKED');
  assert.ok(reads.includes('nest_class_sessions'));
  assert.ok(reads.includes('nest_bookings'));
});

test('rejects stale schedule version rather than overwriting another manager', async () => {
  const { handlers, records } = setup('OWNER', withReservation());
  await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [slot], version: 2 }, context), { code: 'aborted' });
  assert.equal(records.get(configKey).version, 3);
});

test('protects active bookings even if their session document is missing', async () => {
  const entries = withReservation();
  delete entries['nest_class_sessions/session'];
  const { handlers } = setup('OWNER', entries);
  await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [], version: 3 }, context), { code: 'failed-precondition' });
});

test('edits time, weekdays and capacity of an unreserved class', async () => {
  const { handlers, records } = setup('OWNER', { [configKey]: { slots: [slot], version: 1 } });
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [5], startTime: '21:00', capacity: 12 }], version: 1 }, context);
  const saved = records.get(configKey).slots[0];
  assert.equal(saved.startTime, '21:00');
  assert.equal(saved.daysOfWeek[0], 5);
  assert.equal(saved.capacity, 12);
});

test('deletes an unreserved class and reloads the remaining schedule', async () => {
  const { handlers } = setup('OWNER', { [configKey]: { slots: [slot], version: 1 } });
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [], version: 1 }, context);
  const result = await handlers.getNestAdminSchedule({ family: 'pilates' }, context);
  assert.equal(result.slots.length, 0);
  assert.equal(result.version, 2);
});

test('editing Barre leaves Pilates configuration unchanged', async () => {
  const { handlers, records } = setup('OWNER', { [configKey]: { slots: [slot], version: 1 } });
  await handlers.saveNestAdminSchedule({ family: 'barre', slots: [slot], version: 0 }, context);
  assert.equal(records.get(configKey).version, 1);
  assert.equal(records.get('nest_calendar/barre__booking-slots').version, 1);
});

function studentEntries(count) {
  const entries = { [configKey]: { slots: [slot], version: 1 } };
  for (let i = 0; i < count; i += 1) {
    entries[`users/user${i}`] = { role: 'NEST_STUDENT', athleteId: `athlete${i}`, email: `user${i}@example.com`, nestFamilies: ['pilates'] };
    entries[`athletes_pilates/athlete${i}`] = { authUid: `user${i}`, email: `user${i}@example.com`, name: `Student ${i}` };
    entries[`athlete_pilates_months/month${i}`] = { athleteId: `athlete${i}`, month: '2099-01', paid: true, tariff: 'Reformer 4' };
  }
  return entries;
}
const bookingInput = { family: 'pilates', dateKey: futureMonday, slotId: slot.id, startTime: slot.startTime };

test('holiday list matches the existing Owl Manage calendar across years', () => {
  const { holidayName, holidaysInRange } = require('./holidays');
  const calendar = fs.readFileSync(path.join(__dirname, '../../public/js/data.js'), 'utf8');
  const source = calendar.match(/export function getHolidaysForYear\(year\) \{[\s\S]*?\n\}/)[0].replace('export ', '');
  for (const year of [2026, 2027, 2099]) {
    const expected = vm.runInNewContext(`${source}; getHolidaysForYear(${year})`, { Date });
    const actual = holidaysInRange(`${year}-01-01`, `${year}-12-31`);
    assert.equal(actual.length, expected.length);
    for (const holiday of expected) {
      assert.equal(holidayName(holiday.date), holiday.name);
      assert.ok(actual.some((item) => item.date === holiday.date && item.name === holiday.name));
    }
    assert.equal(holidayName(`${year}-12-09`), null);
  }
  assert.equal(holidayName('2026-12-07'), 'Día de la Constitución (traslado)');
  assert.equal(holidayName('2027-12-07'), null);
  assert.equal(holidayName('2099-12-07'), null);
  assert.deepEqual(holidaysInRange('2026-12-24', '2027-01-07').map((item) => item.date),
    ['2026-12-25', '2027-01-01', '2027-01-06']);
});

for (const role of ['ADMIN', 'OWNER', 'RECEPTION', 'COACH', 'TEAM_LEADER', 'NEST_STUDENT']) {
  for (const family of ['pilates', 'barre']) {
    test(`${role} cannot book any existing calendar holiday in ${family}, with no writes`, async () => {
      const entries = studentEntries(1);
      entries['users/user0'].nestFamilies = [family];
      entries['athlete_pilates_months/month0'] = { athleteId: 'athlete0', month: '2026-12',
        paid: true, tariff: family === 'pilates' ? 'Reformer 4' : 'Barre 4' };
      const { handlers, records } = setup(role, entries, { now: '2025-12-01T10:00:00Z' });
      const before = JSON.stringify([...records]);
      for (const holiday of require('./holidays').holidaysInRange('2026-01-01', '2026-12-31')) {
        await assert.rejects(handlers.bookNestClass({ ...bookingInput, family, dateKey: holiday.date,
          ...(role === 'NEST_STUDENT' ? {} : { athleteId: 'athlete0' }) }, role === 'NEST_STUDENT' ? studentContext : context),
        (error) => error.code === 'failed-precondition' && /festivos/.test(error.message));
      }
      assert.equal(JSON.stringify([...records]), before);
    });
  }
}

test('schedule includes holidays without slots and disables student and staff holiday bookings', async () => {
  for (const family of ['pilates', 'barre']) {
    const entries = studentEntries(1);
    entries[`nest_calendar/${family}__booking-slots`] = { slots: [{ ...slot, daysOfWeek: [2] }] };
    entries['users/user0'].nestFamilies = [family];
    entries['athlete_pilates_months/month0'] = { athleteId: 'athlete0', month: '2026-12', paid: true,
      tariff: family === 'pilates' ? 'Reformer 4' : 'Barre 4' };
    const { handlers } = setup('OWNER', entries, { now: '2026-12-01T10:00:00Z' });
    for (const caller of [context, studentContext]) {
      const result = await handlers.getNestBookingSchedule({ family, startDate: '2026-12-01', endDate: '2026-12-31' }, caller);
      assert.deepEqual(Array.from(result.holidays, (holiday) => holiday.date), ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-25']);
      const holiday = result.sessions.find((session) => session.dateKey === '2026-12-08');
      assert.equal(holiday.isHoliday, true);
      assert.equal(holiday.holidayName, 'Inmaculada Concepción');
      assert.equal(holiday.canBook, false);
      assert.equal(holiday.canBookForOthers, false);
      const normal = result.sessions.find((session) => session.dateKey === '2026-12-15');
      assert.equal(normal.isHoliday, false);
      assert.equal(caller === context ? normal.canBookForOthers : normal.canBook, true);
      assert.equal(result.sessions.some((session) => session.dateKey === '2026-12-25'), false);
    }
    entries[`nest_calendar/${family}__booking-slots`].slots = [];
    const empty = await handlers.getNestBookingSchedule({ family, startDate: '2026-12-25', endDate: '2026-12-25' }, context);
    assert.equal(empty.sessions.length, 0);
    assert.equal(empty.holidays[0].name, 'Navidad');
  }
});

test('automatic repetition and explicit monthly copy skip holidays without consuming quota', async () => {
  const entries = studentEntries(1);
  entries[configKey].slots = [{ ...slot, daysOfWeek: [2] }];
  entries['athlete_pilates_months/month0'] = { athleteId: 'athlete0', month: '2026-12', paid: false, tariff: 'Reformer 4' };
  const { handlers, records } = setup('OWNER', entries, { now: '2026-11-26T10:00:00Z' });
  const input = { ...bookingInput, dateKey: '2026-12-01', athleteId: 'athlete0' };
  const booked = await handlers.bookNestClass(input, context);
  assert.deepEqual(Array.from(booked.repeated, (item) => item.status), ['SKIPPED', 'BOOKED', 'BOOKED', 'BOOKED']);
  assert.equal(booked.repeated[0].dateKey, '2026-12-08');
  assert.equal(booked.repeated[0].reason, 'HOLIDAY');
  assert.equal(records.has(`nest_bookings/pilates__2026-12-08__${slot.id}__athlete0`), false);
  assert.equal(records.has(`nest_class_sessions/pilates__2026-12-08__${slot.id}`), false);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 4);
  const copy = await handlers.copyNestMonthBookings({ family: 'pilates', sourceMonday: '2026-11-30', month: '2026-12' }, context);
  assert.equal(copy.results[0].repeated[0].reason, 'HOLIDAY');
  assert.equal(copy.results[0].repeated.filter((item) => item.status === 'BOOKED').length, 0);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 4);
});

test('existing holiday reservations stay visible and staff can remove them individually', async () => {
  const entries = studentEntries(2);
  entries[configKey].slots = [{ ...slot, daysOfWeek: [2] }];
  const id = `pilates__2026-12-08__${slot.id}`;
  for (let index = 0; index < 2; index += 1) {
    entries[`nest_bookings/${id}__athlete${index}`] = { sessionId: id, family: 'pilates', dateKey: '2026-12-08',
      slotId: slot.id, startTime: '18:00', athleteId: `athlete${index}`, status: 'BOOKED' };
    entries[`nest_monthly_usage/athlete${index}__pilates__2026-12`] = { bookedCount: 1 };
    entries[`athlete_pilates_months/month${index}`].month = '2026-12';
  }
  entries[`nest_class_sessions/${id}`] = { reservedCount: 2 };
  const { handlers, records } = setup('OWNER', entries, { now: '2026-12-03T10:00:00Z' });
  const schedule = await handlers.getNestBookingSchedule({ family: 'pilates', startDate: '2026-12-08', endDate: '2026-12-08' }, studentContext);
  assert.equal(schedule.sessions[0].isBooked, true);
  assert.equal(schedule.sessions[0].canCancel, true);
  assert.equal(schedule.sessions[0].canBook, false);
  await handlers.cancelNestBooking({ ...bookingInput, dateKey: '2026-12-08', athleteId: 'athlete0' }, context);
  assert.equal(records.get(`nest_bookings/${id}__athlete0`).status, 'CANCELLED');
  assert.equal(records.get(`nest_bookings/${id}__athlete1`).status, 'BOOKED');
  assert.equal(records.get(`nest_class_sessions/${id}`).reservedCount, 1);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 0);
  assert.equal(records.get(configKey).slots.length, 1);
});

for (const role of ['ADMIN', 'OWNER', 'RECEPTION', 'COACH', 'TEAM_LEADER', 'admin', 'owner', 'reception', 'coach', 'team leader']) {
  test(`${role} can search students and reserve by ID without an email`, async () => {
    const entries = studentEntries(1);
    delete entries['athletes_pilates/athlete0'].email;
    const { handlers, records } = setup(role, entries);
    const list = await handlers.getNestBookingAthletes({ family: 'pilates' }, context);
    assert.equal(list.athletes[0].id, 'athlete0');
    const result = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context);
    assert.equal(result.attendee.athleteId, 'athlete0');
    assert.equal(result.attendee.isCurrentUser, false);
    assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 1);
  });
}

for (const role of ['NEST_STUDENT', 'NEST_INSTRUCTOR', 'PENDING']) {
  test(`${role} cannot read the staff student directory`, async () => {
    const { handlers, reads } = setup(role, studentEntries(1));
    await assert.rejects(handlers.getNestBookingAthletes({ family: 'pilates' }, context), { code: 'permission-denied' });
    assert.ok(!reads.includes('athletes_pilates'));
  });
}

test('staff directory requires auth and lists all Nest athletes without exposing private fields', async () => {
  const entries = studentEntries(1);
  entries['athletes_pilates/athlete0'].privateNotes = 'Must not leave backend';
  entries['athletes_pilates/barre-only'] = { name: 'Ana', email: 'ANA@example.com', nestFamilies: ['barre'] };
  entries['athletes_pilates/both'] = { name: 'Bea', nestFamilies: ['pilates', 'barre'] };
  const { handlers } = setup('OWNER', entries);
  await assert.rejects(handlers.getNestBookingAthletes({ family: 'pilates' }, {}), { code: 'unauthenticated' });
  await assert.rejects(handlers.getNestBookingAthletes({ family: 'other' }, context), { code: 'invalid-argument' });
  const pilates = await handlers.getNestBookingAthletes({ family: 'pilates' }, context);
  assert.equal(pilates.athletes.length, 3);
  assert.ok(pilates.athletes.some((athlete) => athlete.id === 'barre-only'));
  assert.deepEqual(Object.keys(pilates.athletes[0]).sort(), ['email', 'id', 'name']);
  const barre = await handlers.getNestBookingAthletes({ family: 'barre' }, context);
  assert.equal(barre.athletes[0].email, 'ana@example.com');
});

test('staff reservation by ID distinguishes identical names and preserves old email flow', async () => {
  const entries = studentEntries(2);
  entries['athletes_pilates/athlete0'].name = 'Ana';
  entries['athletes_pilates/athlete1'].name = 'Ana';
  const { handlers } = setup('OWNER', entries);
  assert.equal((await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete1' }, context)).attendee.athleteId, 'athlete1');
  assert.equal((await handlers.bookNestClass({ ...bookingInput, athleteEmail: 'user0@example.com' }, context)).attendee.athleteId, 'athlete0');
  await assert.rejects(handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete1' }, context), { code: 'already-exists' });
});

test('students cannot use another athlete ID to impersonate a classmate', async () => {
  const { handlers } = setup('OWNER', studentEntries(2));
  const result = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete1' }, { auth: { uid: 'user0' } });
  assert.equal(result.attendee.athleteId, 'athlete0');
});

test('staff ID booking rejects invalid IDs and absent records but allows missing tariffs', async () => {
  const entries = studentEntries(1);
  delete entries['athlete_pilates_months/month0'].tariff;
  const { handlers } = setup('OWNER', entries);
  for (const athleteId of ['', '../athlete0', 123]) {
    await assert.rejects(handlers.bookNestClass({ ...bookingInput, athleteId }, context), { code: 'invalid-argument' });
  }
  await assert.rejects(handlers.bookNestClass({ ...bookingInput, athleteId: 'missing' }, context), { code: 'not-found' });
  const result = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context);
  assert.equal(result.attendee.paymentPending, true);
  assert.equal(result.monthlyLimit, null);
});

test('staff ID booking rechecks the student still exists inside the transaction', async () => {
  const { handlers } = setup('OWNER', studentEntries(1), {
    beforeTransaction: (_, records) => records.delete('athletes_pilates/athlete0'),
  });
  await assert.rejects(handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context), { code: 'permission-denied' });
});

test('20 simultaneous students compete for 6 seats without overbooking (transaction simulator)', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(20));
  const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) =>
    handlers.bookNestClass(bookingInput, { auth: { uid: `user${i}` } })));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 6);
  assert.equal(results.filter((result) => result.status === 'rejected' && result.reason.code === 'resource-exhausted').length, 14);
  const id = `pilates__${futureMonday}__${slot.id}`;
  assert.equal(records.get(`nest_class_sessions/${id}`).reservedCount, 6);
  assert.equal([...records.keys()].filter((key) => key.startsWith('nest_bookings/')).length, 6);
});

test('20 duplicate requests book exactly one seat and use one session', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(1));
  const results = await Promise.allSettled(Array.from({ length: 20 }, () => handlers.bookNestClass(bookingInput, { auth: { uid: 'user0' } })));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 1);
});

test('20 simultaneous schedule loads preserve booked status and counters', async () => {
  const { handlers } = setup('OWNER', studentEntries(20));
  await handlers.bookNestClass(bookingInput, { auth: { uid: 'user0' } });
  const results = await Promise.all(Array.from({ length: 20 }, (_, i) => handlers.getNestBookingSchedule({
    family: 'pilates', startDate: '2099-01-01', endDate: '2099-01-31',
  }, { auth: { uid: `user${i}` } })));
  for (let i = 0; i < 20; i += 1) {
    const session = results[i].sessions.find((item) => item.dateKey === futureMonday);
    assert.equal(session.reservedCount, 1);
    assert.equal(session.isBooked, i === 0);
    assert.equal(session.monthlyUsed, i === 0 ? 1 : 0);
  }
});

test('confirmed cancellation returns counters and frees a seat', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(1));
  const context = { auth: { uid: 'user0' } };
  const booked = await handlers.bookNestClass(bookingInput, context);
  assert.equal(booked.monthlyUsed, 1);
  assert.equal(booked.reservedCount, 1);
  const cancelled = await handlers.cancelNestBooking(bookingInput, context);
  assert.equal(cancelled.monthlyUsed, 0);
  assert.equal(cancelled.reservedCount, 0);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 0);
});

test('simultaneous bookings for different dates cannot exceed the monthly four-session quota', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(1));
  const dates = ['2099-01-05', '2099-01-07', '2099-01-12', '2099-01-14', '2099-01-19', '2099-01-21'];
  const results = await Promise.allSettled(dates.map((dateKey) => handlers.bookNestClass({ ...bookingInput, dateKey }, { auth: { uid: 'user0' } })));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 4);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 4);
});

const studentContext = { auth: { uid: 'user0' } };
const graceBooking = { ...bookingInput, dateKey: '2099-01-12' };
const januarySchedule = { family: 'pilates', startDate: '2099-01-01', endDate: '2099-01-31' };

for (const family of ['pilates', 'barre']) {
  for (const now of ['2099-01-01T09:00:00Z', '2099-01-05T22:59:59Z', '2099-01-06T12:00:00Z']) {
    test(`${family}: unpaid actions blocked without grace (${now}); Owl Manage payment unlocks them`, async () => {
      const entries = studentEntries(1);
      entries[`nest_calendar/${family}__booking-slots`] = { slots: [slot], version: 1 };
      entries['users/user0'].nestFamilies = [family];
      entries['athlete_pilates_months/month0'].tariff = family === 'barre' ? 'Barre 4' : 'Reformer 4';
      entries['athlete_pilates_months/month0'].paid = false;
      const { handlers, records } = setup('OWNER', entries, { now });
      const schedule = await handlers.getNestBookingSchedule({ ...januarySchedule, family }, studentContext);
      assert.ok(schedule.sessions.every((session) => session.actionsBlocked && !session.canBook && !session.canCancel && !session.paymentGrace));
      await assert.rejects(handlers.bookNestClass({ ...graceBooking, family, athleteId: 'athlete0' }, studentContext), { code: 'failed-precondition' });
      assert.equal(records.has(`nest_monthly_usage/athlete0__${family}__2099-01`), false);
      records.get('athlete_pilates_months/month0').paid = true;
      const paid = await handlers.getNestBookingSchedule({ ...januarySchedule, family }, studentContext);
      assert.ok(paid.sessions.some((session) => session.canBook && !session.actionsBlocked));
      assert.equal((await handlers.bookNestClass({ ...graceBooking, family }, studentContext)).monthlyUsed, 1);
      assert.equal((await handlers.cancelNestBooking({ ...graceBooking, family }, studentContext)).monthlyUsed, 0);
    });
  }
}

for (const [name, change] of [
  ['missing tariff', (entries) => { delete entries['athlete_pilates_months/month0'].tariff; }],
  ['missing month', (entries) => { delete entries['athlete_pilates_months/month0']; }],
  ['previous paid month', (entries) => { entries['athlete_pilates_months/month0'].month = '2098-12'; }],
  ['another discipline', (entries) => { entries['athlete_pilates_months/month0'].tariff = 'Barre 4'; }],
  ['string paid flag', (entries) => { entries['athlete_pilates_months/month0'].paid = 'true'; }],
]) {
  test(`payment cannot be inferred from ${name}`, async () => {
    const entries = studentEntries(1);
    change(entries);
    const { handlers } = setup('OWNER', entries);
    await assert.rejects(handlers.bookNestClass(graceBooking, studentContext), { code: 'failed-precondition' });
  });
}

test('revoking payment blocks cancellation without changing an existing reservation or counters', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(1));
  const result = await handlers.bookNestClass(graceBooking, studentContext);
  records.get('athlete_pilates_months/month0').paid = false;
  const schedule = await handlers.getNestBookingSchedule(januarySchedule, studentContext);
  const session = schedule.sessions.find((item) => item.id === result.sessionId);
  assert.equal(session.isBooked, true);
  assert.equal(session.canCancel, false);
  assert.equal(session.actionsBlocked, true);
  await assert.rejects(handlers.cancelNestBooking(graceBooking, studentContext), { code: 'failed-precondition' });
  assert.equal(records.get(`nest_bookings/${result.sessionId}__athlete0`).status, 'BOOKED');
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 1);
});

test('booking transaction rechecks paid status after a concurrent payment reversal', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(1), {
    beforeTransaction: (_, records) => { records.get('athlete_pilates_months/month0').paid = false; },
  });
  await assert.rejects(handlers.bookNestClass(graceBooking, studentContext), { code: 'failed-precondition' });
  assert.equal(records.has('nest_monthly_usage/athlete0__pilates__2099-01'), false);
});

test('paid future classes do not bypass an unpaid current month for students; staff can assign them', async () => {
  const entries = studentEntries(1);
  const { handlers } = setup('OWNER', entries, { now: '2098-12-05T12:00:00Z' });
  const schedule = await handlers.getNestBookingSchedule(januarySchedule, studentContext);
  assert.ok(schedule.sessions.every((session) => session.actionsBlocked && !session.canBook));
  await assert.rejects(handlers.bookNestClass(graceBooking, studentContext), { code: 'failed-precondition' });
  assert.equal((await handlers.bookNestClass({ ...graceBooking, athleteId: 'athlete0' }, context)).monthlyUsed, 1);
});

test('student access expires at Madrid month rollover, including DST', async () => {
  for (const [month, now, expiresAt] of [
    ['2099-01', '2099-01-01T10:00:00Z', '2099-01-31T23:00:00.000Z'],
    ['2099-07', '2099-07-01T10:00:00Z', '2099-07-31T22:00:00.000Z'],
  ]) {
    const entries = studentEntries(1);
    entries['athlete_pilates_months/month0'].month = month;
    const { handlers } = setup('OWNER', entries, { now });
    const schedule = await handlers.getNestBookingSchedule({ family: 'pilates', startDate: `${month}-01`, endDate: `${month}-31` }, studentContext);
    assert.ok(schedule.sessions.length);
    assert.ok(schedule.sessions.every((session) => session.bookingAccessExpiresAt === expiresAt));
  }
});

test('booking rechecks the current month if midnight passes inside the transaction', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'].paid = false;
  entries['athlete_pilates_months/december'] = { athleteId: 'athlete0', month: '2098-12', paid: true, tariff: 'Reformer 4' };
  entries['athlete_pilates_months/february'] = { athleteId: 'athlete0', month: '2099-02', paid: true, tariff: 'Reformer 4' };
  const { handlers, records } = setup('OWNER', entries, { now: '2098-12-31T22:59:59Z',
    beforeTransaction: (setTime) => setTime('2098-12-31T23:00:00Z') });
  await assert.rejects(handlers.bookNestClass({ ...bookingInput, dateKey: '2099-02-02' }, studentContext), { code: 'failed-precondition' });
  assert.equal(records.has('nest_monthly_usage/athlete0__pilates__2099-02'), false);
});

for (const family of ['pilates', 'barre']) {
  for (const role of ['ADMIN', 'OWNER', 'RECEPTION', 'COACH', 'TEAM_LEADER']) {
    test(`${role} can assign unpaid ${family} students, remove them and reserve another class`, async () => {
      const entries = studentEntries(1);
      entries[`nest_calendar/${family}__booking-slots`] = { slots: [slot], version: 1 };
      entries['athlete_pilates_months/month0'].tariff = family === 'barre' ? 'Barre 4' : 'Reformer 4';
      entries['athlete_pilates_months/month0'].paid = false;
      const { handlers, records } = setup(role, entries);
      const input = { ...bookingInput, family, athleteId: 'athlete0' };
      const booked = await handlers.bookNestClass(input, context);
      assert.equal(booked.attendee.paymentPending, true);
      assert.equal(records.get('athlete_pilates_months/month0').paid, false);
      const cancelled = await handlers.cancelNestBooking(input, context);
      assert.equal(cancelled.reservedCount, 0);
      assert.equal(cancelled.monthlyUsed, 0);
      const record = records.get(`nest_bookings/${booked.sessionId}__athlete0`);
      assert.equal(record.cancelledBy, 'staff');
      assert.equal(record.cancellationReason, 'STAFF_REMOVED');
      assert.equal((await handlers.bookNestClass({ ...input, dateKey: '2099-01-07' }, context)).monthlyUsed, 1);
      assert.equal(records.get(`nest_monthly_usage/athlete0__${family}__2099-01`).bookedCount, 1);
    });
  }
}

for (const role of ['ADMIN', 'OWNER', 'RECEPTION', 'COACH', 'TEAM_LEADER']) {
  test(`${role} can book December 1 without a monthly record or any tariff, then remove only that athlete`, async () => {
    const entries = studentEntries(2);
    delete entries['athlete_pilates_months/month0'];
    delete entries['athlete_pilates_months/month1'];
    // December 1, 2026 is Tuesday. No memberships or historical tariffs exist.
    entries[configKey] = { slots: [{ ...slot, daysOfWeek: [2] }], version: 1 };
    const { handlers, records } = setup(role, entries, { now: '2026-11-26T10:00:00Z' });
    const input = { ...bookingInput, dateKey: '2026-12-01' };
    const first = await handlers.bookNestClass({ ...input, athleteId: 'athlete0' }, context);
    await handlers.bookNestClass({ ...input, athleteId: 'athlete1' }, context);
    assert.equal(first.attendee.paymentPending, true);
    assert.equal(first.monthlyLimit, null);
    assert.equal(records.get(`nest_bookings/${first.sessionId}__athlete0`).staffPaymentOverride, true);
    assert.equal([...records.keys()].filter((key) => key.startsWith('athlete_pilates_months/')).length, 0);
    await assert.rejects(handlers.bookNestClass(input, studentContext), { code: 'failed-precondition' });
    const removed = await handlers.cancelNestBooking({ ...input, athleteId: 'athlete0' }, context);
    assert.equal(removed.reservedCount, 1);
    assert.equal(records.get(`nest_bookings/${first.sessionId}__athlete1`).status, 'BOOKED');
    assert.equal(records.get(configKey).slots.length, 1);
    assert.equal(records.get(configKey).version, 1);
  });
}

test('staff can use a prior tariff without registering or copying a payment to the new month', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'].month = '2098-12';
  entries['athlete_pilates_months/month0'].tariff = 'Reformer 8';
  const { handlers, records } = setup('OWNER', entries);
  const result = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context);
  assert.equal(result.monthlyLimit, 8);
  assert.equal(result.attendee.paymentPending, true);
  assert.equal([...records.keys()].filter((key) => key.startsWith('athlete_pilates_months/')).length, 1);
  await assert.rejects(handlers.bookNestClass(graceBooking, studentContext), { code: 'failed-precondition' });
});

test('current unpaid tariff takes precedence over old tariff and is rechecked transactionally', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'].paid = false;
  entries['athlete_pilates_months/old'] = { athleteId: 'athlete0', month: '2098-12', tariff: 'Reformer 12', paid: true };
  const { handlers } = setup('OWNER', entries, { beforeTransaction: (_, records) => {
    records.get('athlete_pilates_months/month0').tariff = 'Reformer 8';
  } });
  const result = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context);
  assert.equal(result.monthlyLimit, 8);
  assert.equal(result.attendee.paymentPending, true);
});

test('staff bypass does not bypass monthly quota or class capacity', async () => {
  for (const full of [true, false]) {
    const entries = studentEntries(1);
    entries['athlete_pilates_months/month0'].paid = false;
    if (full) entries[`nest_class_sessions/pilates__${futureMonday}__${slot.id}`] = { reservedCount: 6 };
    else entries['nest_monthly_usage/athlete0__pilates__2099-01'] = { bookedCount: 4 };
    const { handlers, records } = setup('OWNER', entries);
    await assert.rejects(handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context), { code: 'resource-exhausted' });
    assert.equal([...records.keys()].filter((key) => key.startsWith('nest_bookings/')).length, 0);
  }
});

test('staff sees live payment warnings; students see only their own and external instructors see none', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'].paid = false;
  entries['users/instructor'] = { role: 'NEST_INSTRUCTOR', teacherId: 'teacher', email: 'teacher@example.com', nestFamilies: ['pilates'] };
  entries['teachers/teacher'] = { email: 'teacher@example.com', nestFamilies: ['pilates'] };
  const { handlers, records } = setup('OWNER', entries);
  const result = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context);
  const rosterInput = { ...bookingInput };
  for (const paid of [false, true, false]) {
    records.get('athlete_pilates_months/month0').paid = paid;
    const schedule = await handlers.getNestBookingSchedule(januarySchedule, context);
    const session = schedule.sessions.find((session) => session.id === result.sessionId);
    assert.equal(session.attendees[0].paymentPending, !paid);
    assert.equal(session.canRemoveOthers, true);
    const roster = await handlers.getNestClassRoster(rosterInput, context);
    assert.equal(roster.attendees[0].paymentPending, !paid);
    const directory = await handlers.getNestBookingAthletes({ family: 'pilates', month: '2099-01' }, context);
    assert.equal(directory.athletes[0].paymentPending, !paid);
  }
  for (const actor of [studentContext, { auth: { uid: 'instructor' } }]) {
    const schedule = await handlers.getNestBookingSchedule(januarySchedule, actor);
    const session = schedule.sessions.find((session) => session.id === result.sessionId);
    assert.equal('paymentPending' in session.attendees[0], actor === studentContext);
    if (actor === studentContext) assert.equal(session.attendees[0].paymentPending, true);
    assert.equal(session.canRemoveOthers, false);
  }
  const roster = await handlers.getNestClassRoster(rosterInput, { auth: { uid: 'instructor' } });
  assert.equal('paymentPending' in roster.attendees[0], false);
});

test('each student receives only her own live payment flag, never a classmates payment status', async () => {
  const entries = studentEntries(2);
  entries['athlete_pilates_months/month0'].paid = false;
  entries['athlete_pilates_months/month1'].paid = false;
  const { handlers, records } = setup('OWNER', entries);
  for (const athleteId of ['athlete0', 'athlete1']) {
    await handlers.bookNestClass({ ...bookingInput, athleteId }, context);
  }
  for (const paid of [false, true]) {
    records.get('athlete_pilates_months/month0').paid = paid;
    for (const index of [0, 1]) {
      const schedule = await handlers.getNestBookingSchedule(januarySchedule, { auth: { uid: `user${index}` } });
      const session = schedule.sessions.find((item) => item.dateKey === futureMonday);
      const own = session.attendees.find((attendee) => attendee.athleteId === `athlete${index}`);
      const other = session.attendees.find((attendee) => attendee.athleteId !== `athlete${index}`);
      assert.equal(own.paymentPending, index === 0 ? !paid : true);
      assert.equal('paymentPending' in other, false);
      assert.equal(session.canRemoveOthers, false);
    }
  }
});

test('unpaid student cannot cancel a staff-created booking; instructor cannot remove anyone', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'].paid = false;
  entries['users/instructor'] = { role: 'NEST_INSTRUCTOR' };
  const { handlers } = setup('OWNER', entries);
  const input = { ...bookingInput, athleteId: 'athlete0' };
  await handlers.bookNestClass(input, context);
  await assert.rejects(handlers.cancelNestBooking(input, studentContext), { code: 'failed-precondition' });
  await assert.rejects(handlers.cancelNestBooking(input, { auth: { uid: 'instructor' } }), { code: 'permission-denied' });
  await assert.rejects(handlers.cancelNestBooking(input, {}), { code: 'unauthenticated' });
});

test('students cannot remove a classmate by passing her ID', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(2));
  await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete1' }, context);
  await assert.rejects(handlers.cancelNestBooking({ ...bookingInput, athleteId: 'athlete1' }, studentContext), { code: 'failed-precondition' });
  assert.equal(records.get(`nest_bookings/pilates__${futureMonday}__${slot.id}__athlete1`).status, 'BOOKED');
});

test('staff can remove within two hours but cannot erase past classes; students retain two-hour cutoff', async () => {
  let time;
  const { handlers, records } = setup('OWNER', studentEntries(1), { beforeTransaction: (setTime) => { if (time) setTime(time); } });
  const input = { ...bookingInput, athleteId: 'athlete0' };
  const result = await handlers.bookNestClass(input, context);
  time = '2099-01-05T16:00:00Z'; // 18:00 Madrid class starts in one hour.
  await assert.rejects(handlers.cancelNestBooking(input, studentContext), { code: 'failed-precondition' });
  assert.equal((await handlers.cancelNestBooking(input, context)).monthlyUsed, 0);
  await handlers.bookNestClass(input, context);
  time = '2099-01-05T17:00:00Z';
  await assert.rejects(handlers.cancelNestBooking(input, context), { code: 'failed-precondition' });
  assert.equal(records.get(`nest_bookings/${result.sessionId}__athlete0`).status, 'BOOKED');
});

test('concurrent staff removals refund only once and rebooking clears cancellation metadata', async () => {
  const { handlers, records } = setup('OWNER', studentEntries(1));
  const input = { ...bookingInput, athleteId: 'athlete0' };
  const booked = await handlers.bookNestClass(input, context);
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => handlers.cancelNestBooking(input, context)));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 0);
  await handlers.bookNestClass(input, context);
  const record = records.get(`nest_bookings/${booked.sessionId}__athlete0`);
  assert.equal(record.cancellationReason, null);
  assert.equal(record.cancelledBy, null);
  assert.equal(record.attendedAt, null);
});

test('staff removal validates class and athlete identifiers without touching other records', async () => {
  const { handlers } = setup('OWNER', studentEntries(1));
  for (const athleteId of [undefined, '', '../athlete0', 123]) {
    await assert.rejects(handlers.cancelNestBooking({ ...bookingInput, athleteId }, context), { code: 'invalid-argument' });
  }
  for (const slotId of ['', '../slot', 'class__other']) {
    await assert.rejects(handlers.cancelNestBooking({ ...bookingInput, slotId, athleteId: 'athlete0' }, context), { code: 'invalid-argument' });
  }
});

test('malformed legacy booking times cannot bypass removal date checks or modify usage', async () => {
  for (const startTime of [null, '', '1800', '25:00']) {
    const { handlers, records } = setup('OWNER', studentEntries(1));
    const input = { ...bookingInput, athleteId: 'athlete0' };
    const result = await handlers.bookNestClass(input, context);
    records.get(`nest_bookings/${result.sessionId}__athlete0`).startTime = startTime;
    await assert.rejects(handlers.cancelNestBooking(input, context), { code: 'failed-precondition' });
    assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 1);
  }
});

function removableSchedule() {
  const entries = { [configKey]: { slots: [slot], version: 1 } };
  for (const [id, dateKey] of [['monday', '2099-01-05'], ['wednesday', '2099-01-07'], ['past', '2098-12-29']]) {
    entries[`nest_class_sessions/${id}`] = { family: 'pilates', slotId: slot.id, dateKey, startTime: '18:00', reservedCount: 1 };
    entries[`nest_bookings/${id}`] = { family: 'pilates', slotId: slot.id, sessionId: id, athleteId: 'student', dateKey,
      startTime: '18:00', status: 'BOOKED' };
  }
  entries['nest_monthly_usage/student__pilates__2099-01'] = { bookedCount: 2 };
  return entries;
}

test('staff first-week booking repeats each matching December weekday without changing November usage', async () => {
  const entries = studentEntries(1);
  delete entries['athlete_pilates_months/month0'];
  const { handlers, records } = setup('OWNER', entries, { now: '2026-11-26T10:00:00Z' });
  const result = await handlers.bookNestClass({ ...bookingInput, dateKey: '2026-11-30', athleteId: 'athlete0' }, context);
  assert.equal(result.repeatMonth, '2026-12');
  assert.deepEqual(Array.from(result.repeated, (item) => item.dateKey), ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
  assert.deepEqual(Array.from(result.repeated, (item) => item.status), ['SKIPPED', 'BOOKED', 'BOOKED', 'BOOKED']);
  assert.equal(result.repeated[0].reason, 'HOLIDAY');
  assert.equal(records.has(`nest_bookings/pilates__2026-12-07__${slot.id}__athlete0`), false);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-11').bookedCount, 1);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 3);
  const copied = await handlers.copyNestMonthBookings({ family: 'pilates', sourceMonday: '2026-11-30', month: '2026-12' }, context);
  assert.equal(copied.results[0].repeated.filter((item) => item.status === 'BOOKED').length, 0);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 3);
});

test('monthly copy preserves cancellations, capacity and quota and reports blocked dates', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'] = { athleteId: 'athlete0', month: '2026-12', tariff: 'Reformer 4', paid: false };
  const sourceId = `pilates__2026-11-30__${slot.id}`;
  entries[`nest_bookings/${sourceId}__athlete0`] = { family: 'pilates', dateKey: '2026-11-30',
    slotId: slot.id, startTime: '18:00', athleteId: 'athlete0', status: 'BOOKED' };
  entries[`nest_class_sessions/pilates__2026-12-14__${slot.id}`] = { reservedCount: 6 };
  entries[`nest_bookings/pilates__2026-12-21__${slot.id}__athlete0`] = { status: 'CANCELLED' };
  entries['nest_monthly_usage/athlete0__pilates__2026-12'] = { bookedCount: 3 };
  const { handlers, records } = setup('OWNER', entries, { now: '2026-11-26T10:00:00Z' });
  const result = await handlers.copyNestMonthBookings({ family: 'pilates', sourceMonday: '2026-11-30', month: '2026-12' }, context);
  assert.deepEqual(Array.from(result.results[0].repeated, (item) => item.status), ['SKIPPED', 'FAILED', 'SKIPPED', 'BOOKED']);
  assert.equal(result.results[0].repeated[0].reason, 'HOLIDAY');
  assert.equal(result.results[0].repeated[1].code, 'resource-exhausted');
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 4);
});

test('students and instructors cannot copy a monthly roster', async () => {
  for (const role of ['NEST_STUDENT', 'NEST_INSTRUCTOR', 'PENDING']) {
    const { handlers } = setup(role);
    await assert.rejects(handlers.copyNestMonthBookings({ family: 'pilates', sourceMonday: '2026-11-30', month: '2026-12' }, context), { code: 'permission-denied' });
  }
});

test('students booking in the first week get only the selected class', async () => {
  const entries = studentEntries(1);
  entries['athlete_pilates_months/month0'].month = '2026-12';
  const { handlers, records } = setup('OWNER', entries, { now: '2026-12-01T10:00:00Z' });
  const result = await handlers.bookNestClass({ ...bookingInput, dateKey: '2026-12-02' }, studentContext);
  assert.equal(result.repeated, undefined);
  assert.equal([...records.keys()].filter((key) => key.startsWith('nest_bookings/')).length, 1);
});

test('individual weekday deletion requires explicit confirmation with reserved classes', async () => {
  const { handlers, records } = setup('OWNER', removableSchedule(), { now: '2099-01-01T10:00:00Z' });
  let warning;
  await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1 }, context), (error) => {
    warning = error.details;
    return error.code === 'failed-precondition' && warning.requiresDeletionConfirmation;
  });
  assert.equal(warning.affectedClasses.length, 1);
  assert.equal(warning.affectedClasses[0].dayOfWeek, 1);
  assert.equal(warning.affectedClasses[0].reservationCount, 1);
  assert.equal(records.get(configKey).version, 1);
  assert.equal(records.get('nest_bookings/monday').status, 'BOOKED');
  const result = await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1,
    confirmDeletedClasses: warning.affectedClasses }, context);
  assert.equal(result.cancelledBookings, 1);
  assert.equal(result.version, 2);
  assert.equal(records.get(configKey).slots[0].daysOfWeek[0], 3);
  assert.equal(records.get('nest_bookings/monday').status, 'CANCELLED');
  assert.equal(records.get('nest_bookings/monday').cancellationReason, 'CLASS_REMOVED');
  assert.equal(records.get('nest_bookings/wednesday').status, 'BOOKED');
  assert.equal(records.get('nest_bookings/past').status, 'BOOKED');
  assert.equal(records.get('nest_class_sessions/monday').reservedCount, 0);
  assert.equal(records.get('nest_class_sessions/wednesday').reservedCount, 1);
  assert.equal(records.get('nest_monthly_usage/student__pilates__2099-01').bookedCount, 1);
});

test('confirmed complete removal cancels future bookings, preserves past and refunds once', async () => {
  const { handlers, records } = setup('OWNER', removableSchedule(), { now: '2099-01-01T10:00:00Z' });
  const result = await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [], version: 1, confirmDeletedClasses: [
    { slotId: slot.id, dayOfWeek: 1, reservationCount: 1 }, { slotId: slot.id, dayOfWeek: 3, reservationCount: 1 },
  ] }, context);
  assert.equal(result.cancelledBookings, 2);
  assert.equal(records.get('nest_monthly_usage/student__pilates__2099-01').bookedCount, 0);
  assert.equal(records.get('nest_bookings/past').status, 'BOOKED');
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [], version: 2 }, context);
  assert.equal(records.get('nest_monthly_usage/student__pilates__2099-01').bookedCount, 0);
});

test('confirmation for another day or too few reservations cannot authorize deletion', async () => {
  for (const confirmation of [{ slotId: slot.id, dayOfWeek: 3, reservationCount: 10 },
    { slotId: slot.id, dayOfWeek: 1, reservationCount: 0 }]) {
    const { handlers, records } = setup('OWNER', removableSchedule(), { now: '2099-01-01T10:00:00Z' });
    await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1,
      confirmDeletedClasses: [confirmation] }, context), { code: 'failed-precondition' });
    assert.equal(records.get('nest_bookings/monday').status, 'BOOKED');
  }
});

test('deletion checks new reservations inside transaction and requests a fresh confirmation', async () => {
  const { handlers, records } = setup('OWNER', removableSchedule(), { now: '2099-01-01T10:00:00Z', beforeTransaction: (_, records) => {
    records.set('nest_bookings/new', { ...records.get('nest_bookings/monday'), athleteId: 'another' });
  } });
  await assert.rejects(handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1,
    confirmDeletedClasses: [{ slotId: slot.id, dayOfWeek: 1, reservationCount: 1 }] }, context), (error) =>
    error.details.affectedClasses[0].reservationCount === 2);
  assert.equal(records.get(configKey).version, 1);
});

test('confirmed deletion cancels bookings with missing sessions and clamps stale usage', async () => {
  const entries = removableSchedule();
  delete entries['nest_class_sessions/monday'];
  entries['nest_monthly_usage/student__pilates__2099-01'].bookedCount = 0;
  const { handlers, records } = setup('OWNER', entries, { now: '2099-01-01T10:00:00Z' });
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1,
    confirmDeletedClasses: [{ slotId: slot.id, dayOfWeek: 1, reservationCount: 1 }] }, context);
  assert.equal(records.get('nest_bookings/monday').status, 'CANCELLED');
  assert.equal(records.get('nest_monthly_usage/student__pilates__2099-01').bookedCount, 0);
});

test('deletion keeps earlier classes on the current date in the history', async () => {
  const entries = removableSchedule();
  const { handlers, records } = setup('OWNER', entries, { now: '2099-01-05T18:00:00Z' });
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1 }, context);
  assert.equal(records.get('nest_bookings/monday').status, 'BOOKED');
  assert.equal(records.get('nest_class_sessions/monday').reservedCount, 1);
});

test('removed future classes do not reappear in the student schedule from cancelled bookings', async () => {
  const entries = studentEntries(1);
  const { handlers } = setup('OWNER', entries, { now: '2099-01-01T10:00:00Z' });
  await handlers.bookNestClass(bookingInput, { auth: { uid: 'user0' } });
  await handlers.saveNestAdminSchedule({ family: 'pilates', slots: [{ ...slot, daysOfWeek: [3] }], version: 1,
    confirmDeletedClasses: [{ slotId: slot.id, dayOfWeek: 1, reservationCount: 1 }] }, context);
  const schedule = await handlers.getNestBookingSchedule({ family: 'pilates', startDate: '2099-01-01', endDate: '2099-01-31' }, { auth: { uid: 'user0' } });
  assert.ok(!schedule.sessions.some((session) => session.dateKey === futureMonday));
  assert.ok(schedule.sessions.some((session) => session.dateKey === '2099-01-07'));
});

test('Barre weekday removal cancels all matching weeks and leaves Pilates untouched', async () => {
  const entries = removableSchedule();
  entries['nest_calendar/barre__booking-slots'] = { slots: [slot], version: 1 };
  for (const [id, dateKey] of [['barre-1', '2099-01-05'], ['barre-2', '2099-01-12']]) {
    entries[`nest_bookings/${id}`] = { family: 'barre', slotId: slot.id, dateKey, startTime: '18:00', athleteId: 'student', status: 'BOOKED' };
  }
  entries['nest_monthly_usage/student__barre__2099-01'] = { bookedCount: 2 };
  const { handlers, records } = setup('OWNER', entries, { now: '2099-01-01T10:00:00Z' });
  const result = await handlers.saveNestAdminSchedule({ family: 'barre', slots: [{ ...slot, daysOfWeek: [3] }], version: 1,
    confirmDeletedClasses: [{ slotId: slot.id, dayOfWeek: 1, reservationCount: 2 }] }, context);
  assert.equal(result.cancelledBookings, 2);
  assert.equal(records.get('nest_bookings/barre-1').status, 'CANCELLED');
  assert.equal(records.get('nest_bookings/barre-2').status, 'CANCELLED');
  assert.equal(records.get('nest_bookings/monday').status, 'BOOKED');
  assert.equal(records.get('nest_monthly_usage/student__barre__2099-01').bookedCount, 0);
  assert.equal(records.get(configKey).version, 1);
});

function holidayEntries() {
  const entries = studentEntries(2);
  const id = `pilates__${futureMonday}__${slot.id}`;
  const barreId = `barre__${futureMonday}__barre-slot`;
  for (let index = 0; index < 2; index += 1) {
    entries[`nest_bookings/${id}__athlete${index}`] = { sessionId: id, family: 'pilates', dateKey: futureMonday,
      slotId: slot.id, startTime: '18:00', athleteId: `athlete${index}`, status: 'BOOKED', attended: false };
    entries[`nest_monthly_usage/athlete${index}__pilates__2099-01`] = { bookedCount: 3 };
  }
  entries[`nest_bookings/${barreId}__athlete0`] = { sessionId: barreId, family: 'barre', dateKey: futureMonday,
    slotId: 'barre-slot', startTime: '11:00', athleteId: 'athlete0', status: 'BOOKED', attended: false };
  entries['nest_monthly_usage/athlete0__barre__2099-01'] = { bookedCount: 1 };
  entries[`nest_bookings/pilates__2099-01-07__${slot.id}__athlete0`] = { sessionId: `pilates__2099-01-07__${slot.id}`,
    family: 'pilates', dateKey: '2099-01-07', slotId: slot.id, startTime: '18:00', athleteId: 'athlete0', status: 'BOOKED' };
  entries[`nest_class_sessions/${id}`] = { family: 'pilates', dateKey: futureMonday, slotId: slot.id, reservedCount: 2 };
  entries[`nest_class_sessions/${barreId}`] = { family: 'barre', dateKey: futureMonday, slotId: 'barre-slot', reservedCount: 1 };
  return { entries, id, barreId };
}

for (const role of ['NEST_STUDENT', 'NEST_INSTRUCTOR', 'PENDING']) {
  test(`${role} cannot manage holidays`, async () => {
    const { handlers, records } = setup(role);
    const before = JSON.stringify([...records]);
    await assert.rejects(handlers.getNestHolidays({}, context), { code: 'permission-denied' });
    await assert.rejects(handlers.saveNestHoliday({ date: futureMonday }, context), { code: 'permission-denied' });
    await assert.rejects(handlers.deleteNestHoliday({ date: futureMonday }, context), { code: 'permission-denied' });
    await assert.rejects(handlers.saveNestHoliday({ date: futureMonday }, {}), { code: 'unauthenticated' });
    assert.equal(JSON.stringify([...records]), before);
  });
}

test('adding a holiday asks for confirmation, then cancels both disciplines and refunds the quota', async () => {
  const { entries, id, barreId } = holidayEntries();
  const { handlers, records } = setup('ADMIN', entries);
  const before = JSON.stringify([...records]);
  for (const confirmedReservations of [undefined, 2]) {
    await assert.rejects(handlers.saveNestHoliday({ date: futureMonday, name: 'Fiesta local', confirmedReservations }, context),
      (error) => error.details.requiresHolidayConfirmation && error.details.reservationCount === 3);
  }
  assert.equal(JSON.stringify([...records]), before);

  const saved = await handlers.saveNestHoliday({ date: futureMonday, name: ' Fiesta local ', confirmedReservations: 3 }, context);
  assert.equal(saved.cancelledBookings, 3);
  for (const key of [`${id}__athlete0`, `${id}__athlete1`, `${barreId}__athlete0`]) {
    assert.equal(records.get(`nest_bookings/${key}`).status, 'CANCELLED');
    assert.equal(records.get(`nest_bookings/${key}`).cancellationReason, 'HOLIDAY');
  }
  assert.equal(records.get(`nest_bookings/pilates__2099-01-07__${slot.id}__athlete0`).status, 'BOOKED');
  assert.equal(records.get(`nest_class_sessions/${id}`).reservedCount, 0);
  assert.equal(records.get(`nest_class_sessions/${barreId}`).reservedCount, 0);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 2);
  assert.equal(records.get('nest_monthly_usage/athlete1__pilates__2099-01').bookedCount, 2);
  assert.equal(records.get('nest_monthly_usage/athlete0__barre__2099-01').bookedCount, 0);

  // Saving again must not refund twice.
  assert.equal((await handlers.saveNestHoliday({ date: futureMonday, name: 'Fiesta local' }, context)).cancelledBookings, 0);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2099-01').bookedCount, 2);
  assert.equal(records.get('nest_holidays/custom').days.length, 1);
});

test('a staff holiday blocks bookings and repetition until it is deleted', async () => {
  const { entries } = holidayEntries();
  const { handlers } = setup('OWNER', entries, { now: '2098-12-20T10:00:00Z' });
  await handlers.saveNestHoliday({ date: futureMonday, name: 'Fiesta local', confirmedReservations: 3 }, context);
  await handlers.saveNestHoliday({ date: '2099-01-12' }, context);
  for (const [data, caller] of [[bookingInput, studentContext], [{ ...bookingInput, athleteId: 'athlete0' }, context]]) {
    await assert.rejects(handlers.bookNestClass(data, caller),
      (error) => error.code === 'failed-precondition' && /festivos: Fiesta local/.test(error.message));
  }
  const range = { family: 'pilates', startDate: futureMonday, endDate: futureMonday };
  const schedule = await handlers.getNestBookingSchedule(range, studentContext);
  assert.equal(schedule.holidays[0].name, 'Fiesta local');
  assert.equal(schedule.sessions[0].holidayName, 'Fiesta local');
  assert.equal(schedule.sessions[0].canBook, false);
  assert.equal(schedule.sessions[0].myCancellationReason, 'HOLIDAY');

  const { holidays } = await handlers.getNestHolidays({}, context);
  assert.deepEqual(holidays.filter((holiday) => holiday.custom).map((holiday) => holiday.name), ['Fiesta local', 'Festivo']);

  await handlers.deleteNestHoliday({ date: futureMonday }, context);
  await assert.rejects(handlers.deleteNestHoliday({ date: futureMonday }, context), { code: 'not-found' });
  const booked = await handlers.bookNestClass({ ...bookingInput, athleteId: 'athlete0' }, context);
  assert.equal(booked.monthlyUsed, 3);
  // December 29 belongs to January's first working week, so it repeats through January.
  const seed = await handlers.bookNestClass({ ...bookingInput, dateKey: '2098-12-29', athleteId: 'athlete1' }, context);
  assert.equal(seed.repeated.find((item) => item.dateKey === '2099-01-12').reason, 'HOLIDAY');
});

test('a booking that races with a new holiday is rejected inside its transaction', async () => {
  const { entries } = holidayEntries();
  delete entries[`nest_bookings/pilates__${futureMonday}__${slot.id}__athlete0`];
  const { handlers, records } = setup('OWNER', entries, {
    beforeTransaction: (_setTime, all) => all.set('nest_holidays/custom', { days: [{ date: futureMonday, name: 'Fiesta local' }] }),
  });
  await assert.rejects(handlers.bookNestClass(bookingInput, studentContext), (error) => /festivos/.test(error.message));
  assert.equal(records.has(`nest_bookings/pilates__${futureMonday}__${slot.id}__athlete0`), false);
});

test('fixed holidays can be cleared of old bookings without duplicating or deleting them', async () => {
  const entries = studentEntries(1);
  const id = `pilates__2026-12-25__${slot.id}`;
  entries[`nest_bookings/${id}__athlete0`] = { sessionId: id, family: 'pilates', dateKey: '2026-12-25', slotId: slot.id,
    startTime: '18:00', athleteId: 'athlete0', status: 'BOOKED', attended: false };
  entries['nest_monthly_usage/athlete0__pilates__2026-12'] = { bookedCount: 4 };
  const { handlers, records } = setup('OWNER', entries, { now: '2026-12-22T10:00:00Z' });
  const christmas = (await handlers.getNestHolidays({}, context)).holidays[0];
  assert.deepEqual({ ...christmas }, { date: '2026-12-25', name: 'Navidad', custom: false, reservationCount: 1 });
  await handlers.saveNestHoliday({ date: '2026-12-25', confirmedReservations: 1 }, context);
  assert.equal(records.get('nest_monthly_usage/athlete0__pilates__2026-12').bookedCount, 3);
  assert.equal(records.has('nest_holidays/custom'), false);
  await assert.rejects(handlers.deleteNestHoliday({ date: '2026-12-25' }, context), { code: 'not-found' });
});

test('holidays reject past or invalid dates and keep classes already attended today', async () => {
  const { entries, id } = holidayEntries();
  entries[`nest_bookings/${id}__athlete1`].attended = true;
  const { handlers, records } = setup('OWNER', entries, { now: `${futureMonday}T20:00:00Z` });
  for (const date of ['2099-01-04', '2099-02-30', '', undefined]) {
    await assert.rejects(handlers.saveNestHoliday({ date }, context), { code: 'invalid-argument' });
  }
  await assert.rejects(handlers.saveNestHoliday({ date: futureMonday, name: 'x'.repeat(61) }, context), { code: 'invalid-argument' });
  const saved = await handlers.saveNestHoliday({ date: futureMonday, confirmedReservations: 2 }, context);
  assert.equal(saved.cancelledBookings, 2);
  assert.equal(records.get(`nest_bookings/${id}__athlete1`).status, 'BOOKED');
  assert.equal(records.get(`nest_class_sessions/${id}`).reservedCount, 1);
  assert.equal(records.get('nest_monthly_usage/athlete1__pilates__2099-01').bookedCount, 3);
});

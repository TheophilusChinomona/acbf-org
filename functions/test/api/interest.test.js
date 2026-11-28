'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createApiServer } = require('../../src/api/app');
const { DomainError, ERROR_CODES } = require('../../src/errors');
const {
  DUBAI_SUMMIT_EVENT_ID,
  LIMITS,
  createInterestStore,
  validateInterest,
} = require('../../src/events/interest');

const ORIGIN = 'https://acbf.org.za';
const quiet = { warn() {}, error() {}, info() {} };

const valid = {
  eventId: DUBAI_SUMMIT_EVENT_ID,
  firstName: 'Ada',
  surname: 'Lovelace',
  email: 'Ada@Example.com',
  phone: '+971 50 123 4567',
};

async function withServer(options, run) {
  const server = createApiServer({
    castVote: async () => ({}),
    lookupInvitation: async () => ({}),
    acceptInvitation: async () => ({}),
    readiness: async () => {},
    allowedOrigin: ORIGIN,
    logger: quiet,
    ...options,
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const post = (base, body, ip = '41.0.0.1', origin = ORIGIN) =>
  fetch(`${base}/api/v1/events/interest`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin, 'x-acbf-client-ip': ip },
    body: JSON.stringify(body),
  });

test('validateInterest: trims, lowercases email, phone is optional', () => {
  const clean = validateInterest({ ...valid, firstName: '  Ada  ', phone: '' });
  assert.equal(clean.firstName, 'Ada');
  assert.equal(clean.email, 'ada@example.com');
  assert.equal(clean.phone, null);
  assert.equal(validateInterest(valid).phone, '+971 50 123 4567');
});

test('validateInterest: rejects missing names, bad email, bad phone and unknown events', () => {
  assert.throws(() => validateInterest({ ...valid, firstName: '' }), /Name is required/);
  assert.throws(() => validateInterest({ ...valid, surname: '   ' }), /Surname is required/);
  assert.throws(() => validateInterest({ ...valid, email: 'nope' }), /valid email/);
  assert.throws(() => validateInterest({ ...valid, phone: 'call me' }), /valid phone/);
  assert.throws(() => validateInterest({ ...valid, phone: '123' }), /valid phone/);
  assert.throws(() => validateInterest({ ...valid, eventId: 'other' }), /Unknown event/);
});

test('store: registering twice with the same email updates the row instead of duplicating', async () => {
  let t = 1_000;
  const store = createInterestStore({ path: ':memory:', now: () => t });
  assert.deepEqual(await store.registerInterest(valid, { clientIp: '1.1.1.1' }), { status: 'registered' });
  t = 2_000;
  await store.registerInterest(
    { ...valid, email: 'ada@example.com', surname: 'King', phone: undefined },
    { clientIp: '1.1.1.1' },
  );
  const rows = store.list();
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], {
    firstName: 'Ada',
    surname: 'King',
    email: 'ada@example.com',
    phone: '+971 50 123 4567', // a later sign-up without a phone keeps the earlier one
    createdAt: 1_000,
    updatedAt: 2_000,
  });
  store.close();
});

test('store: persists to a SQLite file and survives reopening', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acbf-interest-'));
  const file = path.join(dir, 'awards.sqlite');
  try {
    const first = createInterestStore({ path: file });
    await first.registerInterest(valid, { clientIp: '1.1.1.1' });
    first.close();
    const second = createInterestStore({ path: file });
    assert.equal(second.list().length, 1);
    second.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('store: per-network hourly cap', async () => {
  const store = createInterestStore({ path: ':memory:' });
  for (let i = 0; i < LIMITS.perNetworkPerHour; i += 1) {
    await store.registerInterest({ ...valid, email: `p${i}@example.com` }, { clientIp: '2.2.2.2' });
  }
  await assert.rejects(
    store.registerInterest({ ...valid, email: 'late@example.com' }, { clientIp: '2.2.2.2' }),
    (error) => error.code === ERROR_CODES.RESOURCE_EXHAUSTED,
  );
  // Another network is unaffected.
  await store.registerInterest({ ...valid, email: 'other@example.com' }, { clientIp: '3.3.3.3' });
  store.close();
});

test('http: registers through the API and enforces origin and fields', async () => {
  const store = createInterestStore({ path: ':memory:' });
  await withServer({ registerInterest: store.registerInterest }, async (base) => {
    const ok = await post(base, valid);
    assert.equal(ok.status, 200);
    assert.deepEqual((await ok.json()).data, { status: 'registered' });

    assert.equal((await post(base, valid, '41.0.0.1', 'https://evil.example')).status, 403);
    assert.equal((await post(base, { ...valid, extra: 1 })).status, 400);
    const bad = await post(base, { ...valid, email: 'bad' });
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).error.code, 'invalid-argument');
  });
  assert.equal(store.list().length, 1);
  store.close();
});

test('http: interest route is 404 when not configured', async () => {
  await withServer({}, async (base) => {
    assert.equal((await post(base, valid)).status, 404);
  });
});

test('http: admin interest export requires an authorised token', async () => {
  const readAdminInterest = async (token) => {
    if (token === 'admin-token') return { registrations: [{ email: 'ada@example.com' }] };
    throw new DomainError(ERROR_CODES.PERMISSION_DENIED, 'nope');
  };
  await withServer({ readAdminInterest }, async (base) => {
    const url = `${base}/api/v1/admin/events/interest`;
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await fetch(url, { headers: { authorization: 'Bearer x' } })).status, 403);
    const res = await fetch(url, { headers: { authorization: 'Bearer admin-token' } });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.registrations.length, 1);
  });
});

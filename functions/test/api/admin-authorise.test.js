'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createAdminAuthoriser, parseAdminEmails } = require('../../src/admin/authorise');
const { ERROR_CODES } = require('../../src/errors');

const TOKENS = {
  'super-token': 'Chinomonatinotenda19@gmail.com',
  'approved-token': 'Approved.Admin@example.com',
  'revoked-token': 'revoked@example.com',
  'member-token': 'member@example.com',
  'listed-token': 'listed@example.com',
  'noemail-token': '',
};

function fakeAuth() {
  return {
    async verifyIdToken(token) {
      if (!(token in TOKENS)) throw new Error('bad token');
      return { email: TOKENS[token] };
    },
  };
}

function fakeDb(records, { fail = false } = {}) {
  const reads = [];
  return {
    reads,
    doc(path) {
      return {
        async get() {
          reads.push(path);
          if (fail) throw new Error('firestore down');
          const id = path.slice('approved_admins/'.length);
          const data = records[id];
          return { exists: data !== undefined, data: () => data };
        },
      };
    },
  };
}

const RECORDS = {
  'Approved.Admin@example.com': { status: 'approved' },
  'revoked@example.com': { status: 'revoked' },
};

async function rejectsWith(promise, code) {
  await assert.rejects(promise, (error) => error.code === code);
}

test('parseAdminEmails trims, lower-cases and drops blanks', () => {
  assert.deepEqual([...parseAdminEmails(' A@x.com, ,b@Y.com ')], ['a@x.com', 'b@y.com']);
  assert.equal(parseAdminEmails(undefined).size, 0);
});

test('an admin approved in the dashboard is authorised', async () => {
  const db = fakeDb(RECORDS);
  const authorise = createAdminAuthoriser({ auth: fakeAuth(), db });
  assert.deepEqual(await authorise('approved-token'), { email: 'approved.admin@example.com' });
  assert.deepEqual(db.reads, ['approved_admins/Approved.Admin@example.com']);
});

test('the super admin and AWARDS_ADMIN_EMAILS need no Firestore read', async () => {
  const db = fakeDb({}, { fail: true });
  const authorise = createAdminAuthoriser({
    auth: fakeAuth(),
    db,
    adminEmails: parseAdminEmails('listed@example.com'),
  });
  await authorise('super-token');
  await authorise('listed-token');
  assert.equal(db.reads.length, 0);
});

test('revoked admins, members and email-less tokens are denied', async () => {
  const authorise = createAdminAuthoriser({ auth: fakeAuth(), db: fakeDb(RECORDS) });
  await rejectsWith(authorise('revoked-token'), ERROR_CODES.PERMISSION_DENIED);
  await rejectsWith(authorise('member-token'), ERROR_CODES.PERMISSION_DENIED);
  await rejectsWith(authorise('noemail-token'), ERROR_CODES.PERMISSION_DENIED);
});

test('an invalid sign-in token is unauthenticated', async () => {
  const authorise = createAdminAuthoriser({ auth: fakeAuth(), db: fakeDb(RECORDS) });
  await rejectsWith(authorise('forged'), ERROR_CODES.UNAUTHENTICATED);
});

test('a Firestore failure is unavailable, not a silent denial', async () => {
  const authorise = createAdminAuthoriser({ auth: fakeAuth(), db: fakeDb(RECORDS, { fail: true }) });
  await rejectsWith(authorise('approved-token'), ERROR_CODES.UNAVAILABLE);
});

test('answers are cached per email until cacheMs passes', async () => {
  let t = 0;
  const records = { ...RECORDS };
  const db = fakeDb(records);
  const authorise = createAdminAuthoriser({ auth: fakeAuth(), db, cacheMs: 1000, now: () => t });

  await authorise('approved-token');
  records['Approved.Admin@example.com'] = { status: 'revoked' };
  await authorise('approved-token'); // still cached
  assert.equal(db.reads.length, 1);

  t = 1000;
  await rejectsWith(authorise('approved-token'), ERROR_CODES.PERMISSION_DENIED);
});

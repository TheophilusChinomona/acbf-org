'use strict';

/**
 * Who may read private admin data from the API (award totals, the vote export
 * and Dubai Summit sign-ups).
 *
 * The same authority the dashboard and the Firestore rules use:
 * - the hard-coded super admin (see firestore.rules and useAdminManagement.js);
 * - anyone with an `approved_admins/{email}` record whose status is `approved`,
 *   so approving or promoting someone in the dashboard is enough.
 *
 * `AWARDS_ADMIN_EMAILS` stays as an extra allow-list that needs no Firestore
 * read, so a listed account still works if Firestore is unavailable.
 *
 * Firestore answers are cached briefly per email: the admin panels poll every
 * 15-30 seconds and each poll would otherwise cost a document read. A revoked
 * admin therefore loses access within `cacheMs`.
 */

const { DomainError, ERROR_CODES } = require('../errors');

const APPROVED_ADMINS_COLLECTION = 'approved_admins';
const SUPER_ADMIN_EMAILS = Object.freeze(['chinomonatinotenda19@gmail.com']);
const DEFAULT_CACHE_MS = 60_000;
const MAX_CACHE_ENTRIES = 500;

const SESSION_EXPIRED = 'Your session has expired. Sign in again.';
const NOT_AUTHORISED = 'Your account is not authorised to view this admin data.';
const UNAVAILABLE = 'Admin access could not be checked. Please try again.';

/** Parse the comma-separated AWARDS_ADMIN_EMAILS value. */
function parseAdminEmails(raw) {
  return new Set(
    String(raw || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * @param {{
 *   auth: {verifyIdToken: (token: string) => Promise<{email?: string}>},
 *   db: {doc: (path: string) => {get: () => Promise<{exists: boolean, data: () => any}>}},
 *   adminEmails?: Set<string>,
 *   superAdminEmails?: readonly string[],
 *   cacheMs?: number,
 *   now?: () => number,
 * }} options
 * @returns {(idToken: string) => Promise<{email: string}>}
 */
function createAdminAuthoriser({
  auth,
  db,
  adminEmails = new Set(),
  superAdminEmails = SUPER_ADMIN_EMAILS,
  cacheMs = DEFAULT_CACHE_MS,
  now = Date.now,
} = {}) {
  if (!auth || typeof auth.verifyIdToken !== 'function') {
    throw new TypeError('createAdminAuthoriser requires an auth instance');
  }
  if (!db || typeof db.doc !== 'function') {
    throw new TypeError('createAdminAuthoriser requires a Firestore instance');
  }

  const alwaysAllowed = new Set([
    ...adminEmails,
    ...superAdminEmails.map((email) => email.toLowerCase()),
  ]);
  const cache = new Map();

  async function readApproval(email, tokenEmail) {
    // Dashboard records use the email as typed at sign-up as the document id,
    // so try the token's own spelling first, then the lower-case form.
    const ids = [...new Set([tokenEmail, email])];
    for (const id of ids) {
      if (id.includes('/')) continue; // never build a different document path
      const snapshot = await db.doc(`${APPROVED_ADMINS_COLLECTION}/${id}`).get();
      if (snapshot.exists) {
        return snapshot.data()?.status === 'approved';
      }
    }
    return false;
  }

  async function isApprovedAdmin(email, tokenEmail) {
    const t = now();
    const cached = cache.get(email);
    if (cached && t - cached.at < cacheMs) return cached.approved;

    let approved;
    try {
      approved = await readApproval(email, tokenEmail);
    } catch {
      throw new DomainError(ERROR_CODES.UNAVAILABLE, UNAVAILABLE);
    }

    if (cache.size >= MAX_CACHE_ENTRIES) cache.clear();
    cache.set(email, { approved, at: t });
    return approved;
  }

  return async function authoriseAdmin(idToken) {
    let decoded;
    try {
      decoded = await auth.verifyIdToken(idToken);
    } catch {
      throw new DomainError(ERROR_CODES.UNAUTHENTICATED, SESSION_EXPIRED);
    }

    const tokenEmail = String(decoded?.email || '').trim();
    const email = tokenEmail.toLowerCase();
    if (email === '') {
      throw new DomainError(ERROR_CODES.PERMISSION_DENIED, NOT_AUTHORISED);
    }
    if (alwaysAllowed.has(email)) return { email };
    if (await isApprovedAdmin(email, tokenEmail)) return { email };

    throw new DomainError(ERROR_CODES.PERMISSION_DENIED, NOT_AUTHORISED);
  };
}

module.exports = {
  APPROVED_ADMINS_COLLECTION,
  SUPER_ADMIN_EMAILS,
  createAdminAuthoriser,
  parseAdminEmails,
};

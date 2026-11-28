'use strict';

/**
 * "Register your interest" sign-ups for ACBF events (first: the Annual Summit
 * in Dubai).
 *
 * Rows live in SQLite next to the award votes (same database file on the
 * `awards-data` volume), so a registration never depends on Firestore quota.
 * One row per event and email address: registering again with the same email
 * updates the name and phone instead of creating a duplicate, and the reply is
 * the same either way so the endpoint cannot be used to test which emails are
 * already registered.
 *
 * A per-network and global hourly cap (in memory, reset on restart) limits
 * abuse. The per-network cap is generous because people scanning the QR code
 * at a venue share one Wi-Fi address.
 */

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const { DomainError, ERROR_CODES, normalizeDomainError } = require('../errors');

const DUBAI_SUMMIT_EVENT_ID = 'acbf-annual-summit-dubai';
const EVENT_IDS = Object.freeze(new Set([DUBAI_SUMMIT_EVENT_ID]));

const ALLOWED_INTEREST_FIELDS = Object.freeze(['eventId', 'firstName', 'surname', 'email', 'phone']);

const HOUR_MS = 60 * 60 * 1000;
const LIMITS = Object.freeze({ perNetworkPerHour: 30, globalPerHour: 2000 });
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const UNAVAILABLE_MESSAGE = 'Registration is temporarily unavailable. Please try again.';
const BUSY_MESSAGE = 'Too many registrations from this network. Please try again later.';

function invalid(message) {
  return new DomainError(ERROR_CODES.INVALID_ARGUMENT, message);
}

function text(value, label, { max, required = false }) {
  if (value === undefined || value === null || value === '') {
    if (required) throw invalid(`${label} is required.`);
    return '';
  }
  if (typeof value !== 'string') throw invalid(`${label} must be text.`);
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (required && trimmed === '') throw invalid(`${label} is required.`);
  if (trimmed.length > max) throw invalid(`${label} must be ${max} characters or fewer.`);
  return trimmed;
}

/**
 * @param {unknown} data
 * @returns {{eventId: string, firstName: string, surname: string, email: string, phone: string|null}}
 */
function validateInterest(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw invalid('The request was not valid.');
  }
  const eventId = text(data.eventId, 'Event', { max: 80, required: true });
  if (!EVENT_IDS.has(eventId)) throw invalid('Unknown event.');

  const email = text(data.email, 'Email', { max: 254, required: true }).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw invalid('Please enter a valid email address.');

  const phone = text(data.phone, 'Phone number', { max: 40 });
  if (phone !== '') {
    if (!/^[0-9+()\-.\s]+$/.test(phone) || phone.replace(/\D/g, '').length < 7) {
      throw invalid('Please enter a valid phone number.');
    }
  }

  return {
    eventId,
    firstName: text(data.firstName, 'Name', { max: 120, required: true }),
    surname: text(data.surname, 'Surname', { max: 120, required: true }),
    email,
    phone: phone === '' ? null : phone,
  };
}

function createLimiter({ now }) {
  const buckets = new Map();
  return function allow(key, limit) {
    const t = now();
    const recent = (buckets.get(key) ?? []).filter((at) => t - at < HOUR_MS);
    if (recent.length >= limit) {
      buckets.set(key, recent);
      return false;
    }
    recent.push(t);
    buckets.set(key, recent);
    if (buckets.size > 5000) {
      for (const [k, list] of buckets) if (list.every((at) => t - at >= HOUR_MS)) buckets.delete(k);
    }
    return true;
  };
}

/**
 * @param {{path: string, now?: () => number}} options
 */
function createInterestStore({ path: dbPath, now = Date.now } = {}) {
  if (typeof dbPath !== 'string' || dbPath === '') {
    throw new TypeError('createInterestStore requires a database path');
  }

  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS event_interest (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id   TEXT NOT NULL,
      first_name TEXT NOT NULL,
      surname    TEXT NOT NULL,
      email      TEXT NOT NULL,
      phone      TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE (event_id, email)
    );
  `);

  const upsert = db.prepare(
    `INSERT INTO event_interest (event_id, first_name, surname, email, phone, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (event_id, email) DO UPDATE SET
       first_name = excluded.first_name,
       surname    = excluded.surname,
       phone      = COALESCE(excluded.phone, event_interest.phone),
       updated_at = excluded.updated_at`,
  );
  const selectAll = db.prepare(
    `SELECT first_name AS firstName, surname, email, phone,
            created_at AS createdAt, updated_at AS updatedAt
     FROM event_interest WHERE event_id = ? ORDER BY created_at, id`,
  );

  const allow = createLimiter({ now });

  /**
   * @param {unknown} data
   * @param {{clientIp?: string}} [context]
   */
  async function registerInterest(data, context = {}) {
    try {
      const input = validateInterest(data);
      const ip = typeof context.clientIp === 'string' ? context.clientIp : 'unknown';
      if (
        !allow(`interest:ip:${ip}`, LIMITS.perNetworkPerHour) ||
        !allow('interest:all', LIMITS.globalPerHour)
      ) {
        throw new DomainError(ERROR_CODES.RESOURCE_EXHAUSTED, BUSY_MESSAGE);
      }
      const t = now();
      upsert.run(input.eventId, input.firstName, input.surname, input.email, input.phone, t, t);
      return { status: 'registered' };
    } catch (error) {
      throw normalizeDomainError(error, { context: 'registerInterest', message: UNAVAILABLE_MESSAGE });
    }
  }

  /**
   * Every registration for one event, oldest first, for the private admin export.
   *
   * @param {string} [eventId]
   */
  function list(eventId = DUBAI_SUMMIT_EVENT_ID) {
    return selectAll.all(eventId).map((row) => ({
      ...row,
      createdAt: Number(row.createdAt),
      updatedAt: Number(row.updatedAt),
    }));
  }

  return { registerInterest, list, close: () => db.close() };
}

module.exports = {
  ALLOWED_INTEREST_FIELDS,
  DUBAI_SUMMIT_EVENT_ID,
  LIMITS,
  createInterestStore,
  validateInterest,
};

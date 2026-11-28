import { useState } from 'react';
import { auth } from '../lib/firebase';
import { API_PATHS, getBackendApi, postBackendApi } from '../lib/backendApi';

/** Must match `DUBAI_SUMMIT_EVENT_ID` in functions/src/events/interest.js. */
export const DUBAI_SUMMIT_EVENT_ID = 'acbf-annual-summit-dubai';

/**
 * Submit a "register your interest" sign-up to the API (stored in SQLite).
 *
 * @param {string} [eventId]
 */
export function useEventInterest(eventId = DUBAI_SUMMIT_EVENT_ID) {
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [error, setError] = useState(null);

  const register = async ({ firstName, surname, email, phone }) => {
    setSubmitting(true);
    setError(null);
    try {
      await postBackendApi(API_PATHS.eventInterest, {
        eventId,
        firstName,
        surname,
        email,
        phone: phone?.trim() ? phone.trim() : '',
      });
      setRegistered(true);
      return true;
    } catch (submitError) {
      setError(submitError.message || 'Registration failed. Please try again.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setRegistered(false);
    setError(null);
  };

  return { register, submitting, registered, error, reset };
}

/**
 * Every interest registration for the admin export. Only accounts on the API's
 * admin allow-list (AWARDS_ADMIN_EMAILS) are served.
 */
export async function fetchAdminEventInterest() {
  const user = auth.currentUser;
  if (!user) {
    throw Object.assign(new Error('Sign in to export registrations.'), { code: 'unauthenticated' });
  }
  const token = await user.getIdToken();
  const { data } = await getBackendApi(API_PATHS.adminEventInterest, {
    headers: { authorization: `Bearer ${token}` },
  });
  return data.registrations ?? [];
}

export default useEventInterest;

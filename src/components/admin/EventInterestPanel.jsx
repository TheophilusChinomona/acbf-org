import { useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import toast from 'react-hot-toast';
import {
  FiAlertTriangle,
  FiCalendar,
  FiDownload,
  FiExternalLink,
  FiLoader,
  FiPhone,
  FiRotateCw,
  FiSearch,
  FiUsers,
} from 'react-icons/fi';
import { useAdminEventInterest } from '../../hooks/useEventInterest';
import { exportEventInterest } from '../../utils/exportData';

function formatWhen(ms) {
  return ms ? format(new Date(ms), 'd MMM yyyy, HH:mm') : '—';
}

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs md:text-sm font-medium text-gray-800">{label}</h3>
        <Icon className="h-4 w-4 md:h-5 md:w-5 text-gray-500" aria-hidden="true" />
      </div>
      <p className="text-xl md:text-2xl font-bold text-gray-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-600">{hint}</p>}
    </div>
  );
}

/**
 * Admin view of "register your interest" sign-ups for the ACBF Annual Summit
 * Dubai. Data comes from the API (SQLite); only approved admins (or AWARDS_ADMIN_EMAILS accounts)
 * are served.
 */
export default function EventInterestPanel() {
  const { registrations, loading, refreshing, error, lastUpdated, refresh } = useAdminEventInterest();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return registrations;
    return registrations.filter((row) =>
      [row.firstName, row.surname, `${row.firstName} ${row.surname}`, row.email, row.phone]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [registrations, search]);

  const stats = useMemo(() => {
    const weekAgo = subDays(new Date(), 7).getTime();
    return {
      total: registrations.length,
      withPhone: registrations.filter((row) => row.phone).length,
      lastWeek: registrations.filter((row) => row.createdAt >= weekAgo).length,
    };
  }, [registrations]);

  const handleExport = () => {
    try {
      exportEventInterest(registrations);
      toast.success(`Exported ${registrations.length} registrations.`);
    } catch (exportError) {
      toast.error(exportError.message || 'Could not export registrations.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-gray-600">
        <FiLoader className="h-5 w-5 animate-spin" aria-hidden="true" />
        Loading registrations…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg md:text-xl font-semibold text-gray-900">ACBF Annual Summit Dubai</h2>
          <p className="mt-1 text-sm text-gray-600">
            People who registered their interest on{' '}
            <a
              href="/dubai-summit"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary-dark hover:underline"
            >
              /dubai-summit
              <FiExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            . Updates every 30 seconds.
            {lastUpdated && ` Last updated ${format(lastUpdated, 'HH:mm:ss')}.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
          >
            <FiRotateCw className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={registrations.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
          >
            <FiDownload aria-hidden="true" />
            Export (Excel)
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <FiAlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">{error}</p>
            <p className="mt-1 text-red-700">
              Only approved admins can see registrations. Ask the super admin to approve your account, then sign out and back in.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon={FiUsers} label="Total registrations" value={stats.total} hint="One per email address" />
        <StatCard icon={FiCalendar} label="Last 7 days" value={stats.lastWeek} hint="New sign-ups this week" />
        <StatCard icon={FiPhone} label="With phone number" value={stats.withPhone} hint="Phone is optional" />
      </div>

      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, email or phone"
          aria-label="Search registrations"
          className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center text-gray-600">
          {registrations.length === 0 ? 'No registrations yet.' : 'No registrations match your search.'}
        </div>
      ) : (
        <>
          {search && (
            <p className="text-xs md:text-sm text-gray-600">
              {filtered.length} of {registrations.length} registrations
            </p>
          )}

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-lg border border-gray-200 md:block">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Name</th>
                  <th scope="col" className="px-4 py-3">Email</th>
                  <th scope="col" className="px-4 py-3">Phone</th>
                  <th scope="col" className="px-4 py-3">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filtered.map((row) => (
                  <tr key={row.email} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                      {row.firstName} {row.surname}
                    </td>
                    <td className="px-4 py-3">
                      <a href={`mailto:${row.email}`} className="text-primary-dark hover:underline">
                        {row.email}
                      </a>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      {row.phone ? (
                        <a href={`tel:${row.phone.replace(/[^0-9+]/g, '')}`} className="hover:underline">
                          {row.phone}
                        </a>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{formatWhen(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((row) => (
              <li key={row.email} className="rounded-lg border border-gray-200 bg-white p-4">
                <p className="font-medium text-gray-900">
                  {row.firstName} {row.surname}
                </p>
                <a href={`mailto:${row.email}`} className="mt-1 block break-all text-sm text-primary-dark hover:underline">
                  {row.email}
                </a>
                {row.phone && (
                  <a href={`tel:${row.phone.replace(/[^0-9+]/g, '')}`} className="mt-1 block text-sm text-gray-700">
                    {row.phone}
                  </a>
                )}
                <p className="mt-2 text-xs text-gray-500">Registered {formatWhen(row.createdAt)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

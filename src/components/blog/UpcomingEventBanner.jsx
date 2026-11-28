import { Link } from 'react-router-dom';
import { FiArrowRight, FiCalendar, FiMapPin } from 'react-icons/fi';

/**
 * Featured "upcoming event" call to action shown above the Posts & Events grid.
 * Currently promotes the ACBF Annual Summit in Dubai (register-your-interest page).
 */
export default function UpcomingEventBanner() {
  return (
    <Link
      to="/dubai-summit"
      className="group relative mb-8 block overflow-hidden rounded-2xl bg-gradient-to-br from-secondary-dark via-secondary to-primary-dark p-6 md:p-8 shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
    >
      <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/25 blur-3xl" aria-hidden="true" />

      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 font-semibold text-secondary-dark">
              <FiCalendar aria-hidden="true" />
              Upcoming event
            </span>
            <span className="inline-flex items-center gap-1.5 text-white/80">
              <FiMapPin aria-hidden="true" />
              Dubai, United Arab Emirates
            </span>
          </div>
          <h2 className="mb-2 text-2xl md:text-3xl font-bold leading-tight text-white">
            ACBF Annual Summit <span className="text-primary">Dubai</span>
          </h2>
          <p className="text-white/85">
            Investment, partnerships and global market access for African businesses. Register
            your interest to be first to hear about dates, the programme and registration.
          </p>
        </div>

        <span className="inline-flex flex-shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-primary px-6 py-3 font-semibold text-secondary-dark transition-colors group-hover:bg-primary-light md:self-center">
          Register your interest
          <FiArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

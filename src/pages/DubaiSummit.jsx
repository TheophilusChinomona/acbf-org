import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiGlobe,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSend,
  FiTrendingUp,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import { Button, Container, SEO, Section } from '../components/common';
import { useEventInterest } from '../hooks/useEventInterest';

const HIGHLIGHTS = [
  {
    icon: FiTrendingUp,
    title: 'Investment & deal-making',
    text: 'Meet investors, funders and partners looking for African and diaspora businesses.',
  },
  {
    icon: FiUsers,
    title: 'Business leaders',
    text: 'Connect with entrepreneurs and executives from across Africa and the Gulf.',
  },
  {
    icon: FiGlobe,
    title: 'Global market access',
    text: 'Explore trade and partnership opportunities through Dubai, a gateway to world markets.',
  },
];

const inputClass = (hasError) =>
  `w-full pl-10 pr-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors ${
    hasError ? 'border-red-500' : 'border-gray-300'
  }`;

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
      <FiAlertCircle className="text-xs" aria-hidden="true" />
      {error.message}
    </p>
  );
}

export default function DubaiSummit() {
  const { register: submitInterest, submitting, registered, error, reset: resetStatus } = useEventInterest();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { firstName: '', surname: '', email: '', phone: '' } });

  const onSubmit = async (values) => {
    const ok = await submitInterest(values);
    if (ok) {
      reset();
      toast.success('Thank you! Your interest has been registered.');
    }
  };

  return (
    <>
      <SEO
        title="ACBF Annual Summit Dubai – Register Your Interest"
        description="Register your interest in the ACBF Annual Summit in Dubai. Be first to hear about dates, programme and registration."
        url={`${typeof window !== 'undefined' ? window.location.origin : ''}/dubai-summit`}
        keywords="ACBF, Annual Summit, Dubai, African business, investment summit, register interest"
      />

      {/* Hero */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-secondary-dark via-secondary to-primary-dark py-14 md:py-20 lg:py-24">
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-white/10 rounded-full blur-3xl"></div>
        </div>

        <Container>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="relative z-10 text-center max-w-4xl mx-auto"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm mb-6">
              <FiMapPin aria-hidden="true" />
              Dubai, United Arab Emirates
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              ACBF Annual Summit <span className="text-primary">Dubai</span>
            </h1>
            <p className="text-lg md:text-2xl text-white/90 max-w-3xl mx-auto leading-relaxed">
              Register your interest and be the first to hear about dates, the programme and
              registration for our annual summit in Dubai.
            </p>
          </motion.div>
        </Container>

        <div className="absolute bottom-0 left-0 right-0" aria-hidden="true">
          <svg className="w-full h-12 text-white" viewBox="0 0 1200 120" preserveAspectRatio="none" fill="none">
            <path d="M0,0 C300,120 900,0 1200,120 L1200,120 L0,120 Z" fill="white"></path>
          </svg>
        </div>
      </section>

      <Section>
        <Container>
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 lg:gap-14 items-start">
            {/* About the summit */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="space-y-8"
            >
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Why attend?</h2>
                <p className="text-gray-600 leading-relaxed">
                  The ACBF Annual Summit brings together entrepreneurs, investors and business
                  leaders to build partnerships and unlock investment for African businesses. This
                  edition takes the conversation to Dubai.
                </p>
              </div>

              <ul className="space-y-6">
                {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Icon className="text-primary text-xl" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
                      <p className="text-gray-600">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <p className="text-sm text-gray-500">
                Questions? Email{' '}
                <a href="mailto:info@acbf.org.za" className="text-primary-dark hover:underline">
                  info@acbf.org.za
                </a>{' '}
                or call{' '}
                <a href="tel:+27767750044" className="text-primary-dark hover:underline">
                  +27 76 775 0044
                </a>
                .
              </p>
            </motion.div>

            {/* Form */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-lg"
            >
              {registered ? (
                <div className="text-center py-8">
                  <FiCheckCircle className="mx-auto text-green-600 w-14 h-14 mb-4" aria-hidden="true" />
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">You&apos;re on the list!</h2>
                  <p className="text-gray-600 mb-6">
                    Thank you for registering your interest. We&apos;ll be in touch with summit
                    details as soon as they are announced.
                  </p>
                  <button
                    type="button"
                    onClick={resetStatus}
                    className="text-primary-dark font-medium hover:underline"
                  >
                    Register someone else
                  </button>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-bold text-gray-900 mb-1">Register your interest</h2>
                  <p className="text-gray-600 mb-6">It takes less than a minute.</p>

                  {error && (
                    <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                      <FiAlertCircle className="text-red-600 text-xl flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
                          Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                          <input
                            {...register('firstName', {
                              required: 'Name is required',
                              validate: (v) => v.trim() !== '' || 'Name is required',
                              maxLength: { value: 120, message: 'Name is too long' },
                            })}
                            id="firstName"
                            type="text"
                            autoComplete="given-name"
                            placeholder="Your name"
                            className={inputClass(errors.firstName)}
                          />
                        </div>
                        <FieldError error={errors.firstName} />
                      </div>

                      <div>
                        <label htmlFor="surname" className="block text-sm font-medium text-gray-700 mb-2">
                          Surname <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                          <input
                            {...register('surname', {
                              required: 'Surname is required',
                              validate: (v) => v.trim() !== '' || 'Surname is required',
                              maxLength: { value: 120, message: 'Surname is too long' },
                            })}
                            id="surname"
                            type="text"
                            autoComplete="family-name"
                            placeholder="Your surname"
                            className={inputClass(errors.surname)}
                          />
                        </div>
                        <FieldError error={errors.surname} />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                        <input
                          {...register('email', {
                            required: 'Email is required',
                            pattern: {
                              value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
                              message: 'Please enter a valid email address',
                            },
                          })}
                          id="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          placeholder="you@example.com"
                          className={inputClass(errors.email)}
                        />
                      </div>
                      <FieldError error={errors.email} />
                    </div>

                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                        Phone number <span className="text-gray-400 font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                        <input
                          {...register('phone', {
                            validate: (v) => {
                              const value = v.trim();
                              if (value === '') return true;
                              if (!/^[0-9+()\-.\s]+$/.test(value) || value.replace(/\D/g, '').length < 7) {
                                return 'Please enter a valid phone number';
                              }
                              return true;
                            },
                          })}
                          id="phone"
                          type="tel"
                          autoComplete="tel"
                          inputMode="tel"
                          placeholder="+27 82 000 0000"
                          className={inputClass(errors.phone)}
                        />
                      </div>
                      <FieldError error={errors.phone} />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={submitting}
                      className="flex items-center justify-center gap-2"
                    >
                      <FiSend aria-hidden="true" />
                      {submitting ? 'Registering…' : 'Register my interest'}
                    </Button>

                    <p className="text-xs text-gray-500 text-center">
                      We&apos;ll only use your details to contact you about the ACBF Annual Summit.
                      See our{' '}
                      <a href="/privacy-policy" className="underline hover:text-gray-700">
                        privacy policy
                      </a>
                      .
                    </p>
                  </form>
                </>
              )}
            </motion.div>
          </div>
        </Container>
      </Section>
    </>
  );
}

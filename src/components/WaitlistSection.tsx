import { useState, type FormEvent, type RefObject } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

interface WaitlistSectionProps {
  emailInputRef: RefObject<HTMLInputElement | null>;
  sectionRef?: RefObject<HTMLElement | null>;
  isDark?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function WaitlistSection({
  emailInputRef,
  sectionRef,
  isDark = true,
}: WaitlistSectionProps) {
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setErrorMessage('Please enter an email address.');
      return;
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setErrorMessage('');
    setSubmittedEmail(trimmed);
    setEmail('');
  };

  return (
    <section
      ref={sectionRef}
      id="early-access"
      className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
    >
      <div className="mx-auto max-w-[1360px]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className={`p-6 sm:p-12 md:p-16 transition-colors duration-700 ${
            isDark ? 'bg-white/[0.03]' : 'bg-zinc-100'
          }`}
        >
          <div className="max-w-[680px]">
            <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-4 sm:mb-5">
              06 / THE NEXT CHAPTER STARTS WITH YOU
            </p>

            <h2
              className={`font-display font-bold text-[30px] sm:text-[44px] lg:text-[52px] leading-[1.08] tracking-[-0.03em] mb-4 sm:mb-5 text-balance transition-colors duration-700 ${
                isDark ? 'text-white' : 'text-[#09090B]'
              }`}
            >
              Be here at the beginning.
            </h2>

            <p
              className={`text-[15.5px] sm:text-[17px] leading-[1.6] mb-8 sm:mb-10 max-w-[540px] transition-colors duration-700 ${
                isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
              }`}
            >
              Register your interest in Sushruta. Hear about development and
              early-access opportunities as we move forward.
            </p>

            <div className="max-w-[460px]">
              {submittedEmail ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={`p-6 sm:p-7 rounded-none flex flex-col gap-4 ${
                    isDark ? 'bg-zinc-950 text-white' : 'bg-white text-zinc-950'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-6 h-6 bg-[#1450D8] text-white shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                    <p className="font-display font-semibold text-[18px]">
                      Interest registered.
                    </p>
                  </div>

                  <p className="text-[15px] leading-[1.55] text-zinc-400">
                    We&rsquo;ve noted{' '}
                    <span className={isDark ? 'text-white font-medium' : 'text-zinc-950 font-medium'}>
                      {submittedEmail}
                    </span>{' '}
                    for future development updates and early-access
                    opportunities.
                  </p>

                  <button
                    type="button"
                    onClick={() => setSubmittedEmail(null)}
                    className="self-start font-mono-label text-[11px] font-semibold hover:text-zinc-400 transition-colors cursor-pointer"
                  >
                    Register another address
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="flex flex-col">
                  <label
                    htmlFor="waitlist-email"
                    className="text-[12px] font-bold text-zinc-400 mb-2.5"
                  >
                    Email address
                  </label>

                  <input
                    ref={emailInputRef}
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errorMessage)}
                    aria-describedby={
                      errorMessage ? 'waitlist-email-error' : undefined
                    }
                    className={`w-full h-[52px] sm:h-[54px] px-4 text-[15px] font-medium rounded-none focus:outline-2 focus:outline-offset-2 focus:outline-[#1450D8] transition-colors ${
                      isDark
                        ? 'bg-white/[0.06] text-white placeholder:text-zinc-500'
                        : 'bg-white text-zinc-950 placeholder:text-zinc-400'
                    }`}
                  />

                  {errorMessage && (
                    <p
                      id="waitlist-email-error"
                      role="alert"
                      className="mt-2 text-[13px] font-medium text-white bg-zinc-950 px-3 py-1.5"
                    >
                      {errorMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="mt-3 w-full h-[52px] sm:h-[54px] bg-[#1450D8] hover:bg-[#1142B5] active:bg-[#0B2C94] text-white text-[14px] font-semibold rounded-none transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Enter your email
                  </button>
                </form>
              )}

              <p className="mt-4 font-mono-label text-[10px] font-semibold text-zinc-500">
                IN DEVELOPMENT. NO LAUNCH DATE ANNOUNCED.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

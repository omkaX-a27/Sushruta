/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import { Navbar } from './components/Navbar';
import { HeroActionBar } from './components/HeroActionBar';
import { SushrutaFlowDiagram } from './components/SushrutaFlowDiagram';
import { DesktopPreviewSection } from './components/DesktopPreviewSection';
import { EverydayClaritySection } from './components/EverydayClaritySection';
import { WaitlistSection } from './components/WaitlistSection';
import { Footer } from './components/Footer';
import { ProductPage } from './pages/ProductPage';

function normalizePath(pathname: string): '/' | '/product' {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/product' ? '/product' : '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<'/' | '/product'>(() =>
    normalizePath(window.location.pathname)
  );
  const [pendingHash, setPendingHash] = useState<string | null>(
    () => window.location.hash || null
  );

  // Home section refs for smooth Light → Dark → Light → Dark scroll transitions
  const heroRef = useRef<HTMLElement | null>(null);
  const section01Ref = useRef<HTMLElement | null>(null);
  const darkTriggerRef = useRef<HTMLElement | null>(null); // Section 02
  const section03Ref = useRef<HTMLElement | null>(null); // Desktop Preview
  const section04Ref = useRef<HTMLElement | null>(null); // Trust & Privacy (returns to Light)
  const section05Ref = useRef<HTMLElement | null>(null); // Beyond Desktop (returns to Dark)
  const section06Ref = useRef<HTMLElement | null>(null); // Waitlist (Dark)

  const [isDark, setIsDark] = useState(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
      setPendingHash(window.location.hash || null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (currentPath === '/product') {
      document.title = 'Product — SUSHRUTA';
    } else {
      document.title = 'SUSHRUTA — Human Intelligence & Mental Fitness';
    }
  }, [currentPath]);

  // Smooth scroll-triggered Light ↔ Dark transitions on Home
  useEffect(() => {
    if (currentPath !== '/') {
      return;
    }

    const zones: Array<{ el: HTMLElement | null; dark: boolean }> = [
      { el: heroRef.current, dark: false },
      { el: section01Ref.current, dark: false },
      { el: darkTriggerRef.current, dark: true },
      { el: section03Ref.current, dark: true },
      { el: section04Ref.current, dark: false },
      { el: section05Ref.current, dark: true },
      { el: section06Ref.current, dark: true },
    ];

    let rafId = 0;

    const evaluateTheme = () => {
      rafId = 0;
      if (window.scrollY < 40) {
        setIsDark(false);
        return;
      }

      const focalY = window.innerHeight * 0.45;
      for (const zone of zones) {
        if (!zone.el) continue;
        const rect = zone.el.getBoundingClientRect();
        if (rect.top <= focalY && rect.bottom >= focalY) {
          setIsDark(zone.dark);
          return;
        }
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(evaluateTheme);
      }
    };

    evaluateTheme();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [currentPath]);

  useEffect(() => {
    if (currentPath !== '/' || !pendingHash) {
      return;
    }

    const targetId = pendingHash.replace(/^#/, '');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        if (targetId === 'early-access') {
          window.setTimeout(() => {
            emailInputRef.current?.focus({ preventScroll: true });
          }, 400);
        }
      }
      setPendingHash(null);
    }, 60);

    return () => window.clearTimeout(timer);
  }, [currentPath, pendingHash]);

  const navigate = useCallback(
    (path: string, hash?: string) => {
      const normalized = normalizePath(path);
      const nextUrl = hash
        ? `${normalized === '/' ? '' : normalized}/${hash}`.replace(/^\/\//, '/')
        : normalized;

      if (window.location.pathname + window.location.hash !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }

      setCurrentPath(normalized);

      if (hash) {
        setPendingHash(hash);
        if (normalized === '/' && currentPath === '/') {
          const el = document.getElementById(hash.replace(/^#/, ''));
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
            if (hash === '#early-access') {
              window.setTimeout(() => {
                emailInputRef.current?.focus({ preventScroll: true });
              }, 400);
            }
            setPendingHash(null);
          }
        }
      } else {
        setPendingHash(null);
        setIsDark(normalized === '/product');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentPath]
  );

  const scrollToWaitlist = useCallback(() => {
    navigate('/', '#early-access');
  }, [navigate]);

  return (
    <div
      id="top"
      className={`min-h-screen flex flex-col overflow-x-clip transition-colors duration-700 ease-out ${
        isDark ? 'bg-black text-white' : 'bg-white text-zinc-950'
      }`}
    >
      {/* Top Navigation Bar */}
      <Navbar
        currentPath={currentPath}
        isDark={isDark}
        onNavigate={navigate}
        onEarlyAccessClick={scrollToWaitlist}
      />

      {currentPath === '/product' ? (
        <>
          <ProductPage isDark={isDark} onDarkChange={setIsDark} />
          <Footer isDark={isDark} />
        </>
      ) : (
        <>
          <main>
            {/* B. Hero Section (Pure White #FFFFFF) */}
            <section
              ref={heroRef}
              className="bg-transparent pt-10 pb-14 sm:pt-16 sm:pb-20 md:pt-24 md:pb-28 px-5 sm:px-6 md:px-12 lg:px-16"
            >
              <div className="mx-auto max-w-[1360px]">
                <div className="max-w-5xl mx-auto">
                  {/* Top Eyebrow */}
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className={`font-mono-label text-[10.5px] sm:text-[11px] font-semibold mb-6 sm:mb-8 md:mb-10 transition-colors duration-700 ${
                      isDark ? 'text-zinc-500' : 'text-[#3F3F46]'
                    }`}
                  >
                    SUSHRUTA / HUMAN INTELLIGENCE &amp; MENTAL FITNESS
                  </motion.p>

                  {/* Hero Copy & Primary Actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.55,
                      delay: 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="flex flex-col items-start"
                  >
                    <h1
                      className={`font-display font-bold text-[36px] sm:text-[56px] lg:text-[68px] xl:text-[76px] leading-[0.98] tracking-[-0.03em] uppercase mb-5 sm:mb-7 transition-colors duration-700 ${
                        isDark ? 'text-white' : 'text-[#09090B]'
                      }`}
                    >
                      <span className="block">YOUR MIND.</span>
                      <span className="block">MORE</span>
                      <span className="block">UNDERSTOOD.</span>
                    </h1>

                    <p
                      className={`text-[15.5px] sm:text-[18px] leading-[1.6] max-w-[540px] transition-colors duration-700 ${
                        isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                      }`}
                    >
                      An intelligent companion for emotional awareness, personal
                      understanding and human connection.
                    </p>

                    <HeroActionBar />

                    {/* Micro-status line */}
                    <p className="font-mono-label text-[10.5px] sm:text-[11px] font-semibold text-zinc-500 mt-5 sm:mt-6">
                      DESKTOP FIRST / IN DEVELOPMENT
                    </p>
                  </motion.div>
                </div>

                {/* High-Density Animated Blueprint Diagram floating seamlessly */}
                <SushrutaFlowDiagram />
              </div>
            </section>

            {/* C. Section 01: The Human Gap (Pure White #FFFFFF) */}
            <section
              ref={section01Ref}
              className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
            >
              <div className="mx-auto max-w-[1360px]">
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p
                    className={`font-mono-label text-[11px] font-semibold mb-6 sm:mb-8 md:mb-10 transition-colors duration-700 ${
                      isDark ? 'text-zinc-500' : 'text-[#3F3F46]'
                    }`}
                  >
                    01 / THE HUMAN GAP
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-16 items-start">
                    <h2
                      className={`font-display font-semibold text-[28px] sm:text-[42px] lg:text-[52px] leading-[1.08] tracking-[-0.03em] text-balance transition-colors duration-700 ${
                        isDark ? 'text-white' : 'text-[#09090B]'
                      }`}
                    >
                      Always connected. Not always understood.
                    </h2>

                    <div
                      className={`flex flex-col gap-5 sm:gap-6 text-[15.5px] sm:text-[17px] leading-[1.65] max-w-[540px] transition-colors duration-700 ${
                        isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                      }`}
                    >
                      <p>
                        We have more ways to communicate than ever. But finding
                        the words for what we feel—and knowing where to turn—can
                        still be difficult.
                      </p>
                      <p>Progress should make room for our inner lives, too.</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* D. Section 02: Everyday Clarity 3-Column Section (Shifts Page to Dark) */}
            <EverydayClaritySection
              sectionRef={darkTriggerRef}
              isDark={isDark}
            />

            {/* E. Section 03: Desktop Product Preview (Dark) */}
            <DesktopPreviewSection sectionRef={section03Ref} isDark={isDark} />

            {/* F. Section 04: Trust & Privacy (Shifts Page Back to Light!) */}
            <section
              ref={section04Ref}
              className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
            >
              <div className="mx-auto max-w-[1360px]">
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-6 sm:mb-8 md:mb-10">
                    04 / TRUST IS PART OF THE DESIGN
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-16 items-start">
                    <h2
                      className={`font-display font-semibold text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] tracking-[-0.03em] text-balance transition-colors duration-700 ${
                        isDark ? 'text-white' : 'text-[#09090B]'
                      }`}
                    >
                      Your humanity isn&rsquo;t a data point.
                    </h2>

                    <div
                      className={`flex flex-col gap-5 sm:gap-6 text-[15.5px] sm:text-[17px] leading-[1.65] max-w-[540px] transition-colors duration-700 ${
                        isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                      }`}
                    >
                      <p>
                        Emotions are personal. As we develop Sushruta, privacy,
                        clear boundaries and responsible AI are central design
                        priorities.
                      </p>
                      <p>
                        Technology should support human connection—not replace
                        it. Sushruta is not an emergency service or a substitute
                        for professional care.
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* G. Section 05: Beyond The Desktop (Shifts Page Back to Dark + Hover-to-Light Card) */}
            <section
              ref={section05Ref}
              className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
            >
              <div className="mx-auto max-w-[1360px]">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-12 lg:gap-16 items-stretch">
                  {/* Left Column */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col justify-between gap-8 sm:gap-12 py-2"
                  >
                    <div>
                      <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-4 sm:mb-6">
                        05 / BEYOND THE DESKTOP
                      </p>
                      <h2
                        className={`font-display font-bold text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] tracking-[-0.03em] mb-5 sm:mb-6 text-balance transition-colors duration-700 ${
                          isDark ? 'text-white' : 'text-[#09090B]'
                        }`}
                      >
                        Human, wherever life happens.
                      </h2>
                      <p
                        className={`text-[15.5px] sm:text-[17px] leading-[1.6] max-w-[460px] transition-colors duration-700 ${
                          isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                        }`}
                      >
                        A mobile application is planned for a future launch. The
                        same human-first ambition, in a new form.
                      </p>
                    </div>

                    <p className="font-mono-label text-[11px] font-semibold text-zinc-500">
                      MOBILE / COMING LATER
                    </p>
                  </motion.div>

                  {/* Right Column: Interactive Dark-to-Light Feature Block */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.55,
                      delay: 0.08,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`group rounded-none min-h-[280px] sm:min-h-[380px] lg:min-h-[440px] p-6 sm:p-10 lg:p-12 flex flex-col justify-between transition-colors duration-500 ease-out ${
                      isDark
                        ? 'bg-white/[0.03] hover:bg-white'
                        : 'bg-zinc-100 hover:bg-zinc-950'
                    }`}
                  >
                    <p className="font-mono-label text-[11px] font-semibold text-zinc-500">
                      NEXT CHAPTER
                    </p>

                    <p
                      className={`font-display font-bold text-[40px] sm:text-[56px] leading-[1.0] tracking-[-0.03em] transition-colors duration-500 ${
                        isDark
                          ? 'text-white group-hover:text-zinc-950'
                          : 'text-[#09090B] group-hover:text-white'
                      }`}
                    >
                      Closer.
                    </p>

                    <p className="font-mono-label text-[11px] font-semibold text-[#1450D8]">
                      MOBILE APPLICATION / PLANNED
                    </p>
                  </motion.div>
                </div>
              </div>
            </section>

            {/* H. Section 06: Waitlist Section */}
            <WaitlistSection
              sectionRef={section06Ref}
              emailInputRef={emailInputRef}
              isDark={isDark}
            />
          </main>

          {/* I. Monumental Footer */}
          <Footer isDark={isDark} />
        </>
      )}
    </div>
  );
}

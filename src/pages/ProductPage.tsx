import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { AgentWorkspaceModal } from '../components/AgentWorkspaceModal';

interface ProductPageProps {
  isDark: boolean;
  onDarkChange: (dark: boolean) => void;
}

const SESSION_PHASES = [
  {
    code: '01 / LISTEN',
    title: 'Be heard first',
    description:
      'Share what is on your mind without being rushed into premature advice or checklists.',
  },
  {
    code: '02 / ORGANISE',
    title: 'Make sense of context',
    description:
      'Clarify tangled thoughts and emotions through calm, thoughtful questions.',
  },
  {
    code: '03 / NEXT STEP',
    title: 'Identify steady ground',
    description:
      'Understand general wellbeing concepts and choose a constructive next step on your own terms.',
  },
];

const CONVERSATIONAL_TRAITS = [
  {
    label: 'Thoughtful',
    detail: 'Measured responses that stay grounded in what you actually shared.',
  },
  {
    label: 'Calm',
    detail: 'Unhurried pacing free of urgency, noise, or performative enthusiasm.',
  },
  {
    label: 'Clear',
    detail: 'Plain, direct human language without jargon or clinical clutter.',
  },
  {
    label: 'Non-judgmental',
    detail: 'An open space where unfinished or difficult feelings are accepted.',
  },
  {
    label: 'Human-centred',
    detail: 'Designed around your autonomy—never pressuring you toward an answer.',
  },
  {
    label: 'Concise without being dismissive',
    detail: 'Focused reflections that respect your attention and move toward clarity.',
  },
];

const CORE_PRINCIPLES = [
  {
    number: '01',
    title: 'Listen before advising',
    description:
      'Does not immediately offer solutions when you share a personal experience.',
  },
  {
    number: '02',
    title: 'Understand context',
    description:
      'Asks relevant, gentle questions when information is missing.',
  },
  {
    number: '03',
    title: 'Be natural',
    description:
      'Avoids robotic language, generic motivational statements, and repetitive reassurance.',
  },
  {
    number: '04',
    title: 'Respect autonomy',
    description: 'Never pressures you into following any suggestion.',
  },
  {
    number: '05',
    title: 'Be transparent',
    description:
      'Always clear that Sushruta is AI, not a human professional.',
  },
  {
    number: '06',
    title: 'Know its limits',
    description:
      'Never diagnoses, prescribes medication, or replaces qualified healthcare professionals.',
  },
  {
    number: '07',
    title: 'Encourage human connection',
    description:
      'When professional support is appropriate, explains why and helps you access it.',
  },
  {
    number: '08',
    title: 'Respect privacy',
    description:
      'Does not claim to remember information unless it has actually been stored with your permission.',
  },
  {
    number: '09',
    title: 'Never fabricate',
    description:
      'Never invents professional credentials, medical facts, or available services.',
  },
  {
    number: '10',
    title: 'Prioritise safety',
    description:
      'Follows independent safety protocols. If a situation indicates immediate danger, responds calmly and encourages reaching out to a trusted person and emergency services.',
  },
];

export function ProductPage({ isDark, onDarkChange }: ProductPageProps) {
  const [isAgentOpen, setIsAgentOpen] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const section01Ref = useRef<HTMLElement | null>(null);
  const section02Ref = useRef<HTMLElement | null>(null);
  const section03Ref = useRef<HTMLElement | null>(null);
  const section04Ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const zones: Array<{ el: HTMLElement | null; dark: boolean }> = [
      { el: heroRef.current, dark: true },
      { el: section01Ref.current, dark: false },
      { el: section02Ref.current, dark: true },
      { el: section03Ref.current, dark: false },
      { el: section04Ref.current, dark: true },
    ];

    let rafId = 0;

    const evaluateTheme = () => {
      rafId = 0;
      if (window.scrollY < 40) {
        onDarkChange(true);
        return;
      }

      const focalY = window.innerHeight * 0.45;
      for (const zone of zones) {
        if (!zone.el) continue;
        const rect = zone.el.getBoundingClientRect();
        if (rect.top <= focalY && rect.bottom >= focalY) {
          onDarkChange(zone.dark);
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
  }, [onDarkChange]);

  return (
    <main className="bg-transparent">
      {/* Product Hero (Starts Dark) */}
      <section
        ref={heroRef}
        className="bg-transparent pt-12 pb-16 sm:py-24 md:py-28 px-5 sm:px-6 md:px-12 lg:px-16"
      >
        <div className="mx-auto max-w-[1360px]">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-6 sm:mb-10 md:mb-12"
          >
            PRODUCT / SUSHRUTA AI AGENT
          </motion.p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 items-start">
            {/* Left Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col items-start"
            >
              <h1
                className={`font-display font-bold text-[34px] sm:text-[54px] lg:text-[66px] xl:text-[74px] leading-[1.0] tracking-[-0.03em] uppercase mb-6 sm:mb-8 text-balance transition-colors duration-700 ${
                  isDark ? 'text-white' : 'text-[#09090B]'
                }`}
              >
                A CALM SPACE TO HEAR YOURSELF THINK.
              </h1>

              <p
                className={`text-[15.5px] sm:text-[18px] leading-[1.6] max-w-[540px] mb-8 sm:mb-10 transition-colors duration-700 ${
                  isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                }`}
              >
                Sushruta is a human-centred emotional wellbeing and personal
                reflection companion—designed to help you feel heard, organise
                your thoughts, understand general wellbeing concepts, and
                identify constructive next steps.
              </p>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-7 sm:mb-8">
                <button
                  type="button"
                  onClick={() => setIsAgentOpen(true)}
                  className="bg-[#1450D8] hover:bg-[#1142B5] text-white font-sans font-medium text-[14px] sm:text-[15px] tracking-tight px-5 sm:px-6 h-11 rounded-[2px] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1450D8]"
                >
                  <span>Open Sushruta Agent</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>

                <a
                  href="#core-principles"
                  className={`font-sans font-medium text-[14px] sm:text-[15px] tracking-tight px-5 sm:px-6 h-11 rounded-[2px] transition-colors duration-150 whitespace-nowrap shrink-0 inline-flex items-center ${
                    isDark
                      ? 'bg-white/[0.05] hover:bg-white hover:text-zinc-950 text-white'
                      : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-950'
                  }`}
                >
                  Read agent principles
                </a>
              </div>

              <p className="font-mono-label text-[10.5px] sm:text-[11px] font-semibold text-zinc-500">
                MVP ENTRY POINT / EMOTIONAL WELLBEING &amp; PERSONAL REFLECTION
              </p>
            </motion.div>

            {/* Right Column: Interactive Dark-to-Light Hover Architecture Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className={`group lg:col-span-5 w-full rounded-none transition-colors duration-500 ease-out ${
                isDark
                  ? 'bg-zinc-950 hover:bg-white'
                  : 'bg-zinc-100 hover:bg-zinc-950'
              }`}
            >
              <div
                className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-4 transition-colors duration-500 ${
                  isDark
                    ? 'bg-white/[0.03] group-hover:bg-zinc-100'
                    : 'bg-zinc-200/70 group-hover:bg-white/[0.04]'
                }`}
              >
                <span
                  className={`font-mono-label text-[10.5px] sm:text-[11px] font-semibold transition-colors duration-500 ${
                    isDark
                      ? 'text-white group-hover:text-zinc-950'
                      : 'text-zinc-950 group-hover:text-white'
                  }`}
                >
                  SUSHRUTA / COMPANION ARCHITECTURE
                </span>
                <span className="font-mono-label text-[11px] font-semibold text-zinc-500">
                  MVP
                </span>
              </div>

              <div className="p-2 flex flex-col gap-2">
                {SESSION_PHASES.map((phase) => (
                  <div
                    key={phase.code}
                    className={`p-4 sm:p-5 flex flex-col gap-2 transition-colors duration-500 ${
                      isDark
                        ? 'bg-white/[0.02] group-hover:bg-zinc-50'
                        : 'bg-white group-hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="font-mono-label text-[11px] font-semibold text-[#1450D8]">
                      {phase.code}
                    </span>
                    <h2
                      className={`font-display font-semibold text-[18px] sm:text-[20px] tracking-[-0.02em] transition-colors duration-500 ${
                        isDark
                          ? 'text-white group-hover:text-zinc-950'
                          : 'text-zinc-950 group-hover:text-white'
                      }`}
                    >
                      {phase.title}
                    </h2>
                    <p
                      className={`text-[13.5px] sm:text-[14px] leading-[1.6] transition-colors duration-500 ${
                        isDark
                          ? 'text-zinc-400 group-hover:text-zinc-600'
                          : 'text-zinc-600 group-hover:text-zinc-400'
                      }`}
                    >
                      {phase.description}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className={`px-5 sm:px-6 py-4 transition-colors duration-500 ${
                  isDark
                    ? 'bg-white/[0.02] group-hover:bg-zinc-100'
                    : 'bg-zinc-200/50 group-hover:bg-white/[0.03]'
                }`}
              >
                <p className="font-mono-label text-[10px] font-medium text-zinc-500">
                  AI COMPANION · NOT A HUMAN PROFESSIONAL OR EMERGENCY SERVICE
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 01: Purpose & Conversational Style (Transitions to Light on Scroll) */}
      <section
        ref={section01Ref}
        className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
      >
        <div className="mx-auto max-w-[1360px]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-6 sm:mb-8">
              01 / PURPOSE &amp; CONVERSATIONAL STYLE
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-16 items-start mb-12 sm:mb-16">
              <h2
                className={`font-display font-semibold text-[28px] sm:text-[42px] lg:text-[50px] leading-[1.08] tracking-[-0.03em] text-balance transition-colors duration-700 ${
                  isDark ? 'text-white' : 'text-[#09090B]'
                }`}
              >
                Built to help you find clarity, not keep you talking indefinitely.
              </h2>

              <div
                className={`flex flex-col gap-5 sm:gap-6 text-[15.5px] sm:text-[17px] leading-[1.65] max-w-[540px] transition-colors duration-700 ${
                  isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                }`}
              >
                <p>
                  Most digital tools optimize for engagement—more messages, more
                  time spent, endless loops. Sushruta is built around the
                  opposite objective: helping you understand your situation and
                  identify an appropriate next step.
                </p>
                <p>
                  Every interaction is paced to feel thoughtful, clear, and
                  grounded in real human context.
                </p>
              </div>
            </div>

            {/* 6-Cell Conversational Style Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {CONVERSATIONAL_TRAITS.map((trait, idx) => (
                <div
                  key={trait.label}
                  className={`group p-6 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6 transition-colors duration-500 ease-out ${
                    isDark
                      ? 'bg-white/[0.03] hover:bg-white'
                      : 'bg-zinc-100 hover:bg-zinc-950'
                  }`}
                >
                  <span className="font-mono-label text-[11px] font-semibold text-[#1450D8] tabular-nums">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3
                      className={`font-display font-semibold text-[18px] sm:text-[20px] tracking-[-0.02em] mb-2 transition-colors duration-500 ${
                        isDark
                          ? 'text-white group-hover:text-zinc-950'
                          : 'text-[#09090B] group-hover:text-white'
                      }`}
                    >
                      {trait.label}
                    </h3>
                    <p
                      className={`text-[14.5px] sm:text-[15px] leading-[1.6] transition-colors duration-500 ${
                        isDark
                          ? 'text-zinc-400 group-hover:text-zinc-600'
                          : 'text-[#3F3F46] group-hover:text-zinc-400'
                      }`}
                    >
                      {trait.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 02: Core Principles (Transitions Back to Dark on Scroll + Hover-to-Light Cards) */}
      <section
        ref={section02Ref}
        id="core-principles"
        className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
      >
        <div className="mx-auto max-w-[1360px]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mb-10 sm:mb-14 md:mb-16"
          >
            <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-4 sm:mb-5">
              02 / CORE AGENT PRINCIPLES
            </p>
            <h2
              className={`font-display font-bold text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] tracking-[-0.03em] text-balance max-w-[740px] transition-colors duration-700 ${
                isDark ? 'text-white' : 'text-[#09090B]'
              }`}
            >
              Ten commitments built into every response.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {CORE_PRINCIPLES.map((principle, idx) => (
              <motion.div
                key={principle.number}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(idx * 0.03, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`group p-6 sm:p-10 flex flex-col gap-3.5 sm:gap-4 transition-colors duration-500 ease-out ${
                  isDark
                    ? 'bg-white/[0.03] hover:bg-white'
                    : 'bg-zinc-100 hover:bg-zinc-950'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className="font-mono-label text-[12px] font-semibold text-zinc-500 tabular-nums">
                    {principle.number}
                  </span>
                  <span
                    className="block w-6 h-[2px] bg-[#1450D8]"
                    aria-hidden="true"
                  />
                </div>

                <h3
                  className={`font-display font-semibold text-[19px] sm:text-[22px] tracking-[-0.02em] transition-colors duration-500 ${
                    isDark
                      ? 'text-white group-hover:text-zinc-950'
                      : 'text-[#09090B] group-hover:text-white'
                  }`}
                >
                  {principle.title}
                </h3>

                <p
                  className={`text-[14.5px] sm:text-[15px] leading-[1.6] transition-colors duration-500 ${
                    isDark
                      ? 'text-zinc-400 group-hover:text-zinc-600'
                      : 'text-[#3F3F46] group-hover:text-zinc-400'
                  }`}
                >
                  {principle.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 03: Boundaries & Safety (Transitions Back to Light on Scroll) */}
      <section
        ref={section03Ref}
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
              03 / BOUNDARIES &amp; SAFETY
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-16 items-start">
              <h2
                className={`font-display font-semibold text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] tracking-[-0.03em] text-balance transition-colors duration-700 ${
                  isDark ? 'text-white' : 'text-[#09090B]'
                }`}
              >
                Support that knows where it stops.
              </h2>

              <div
                className={`flex flex-col gap-5 sm:gap-6 text-[15.5px] sm:text-[17px] leading-[1.65] max-w-[540px] transition-colors duration-700 ${
                  isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                }`}
              >
                <p>
                  Sushruta is an AI companion—not a therapist, doctor, or human
                  professional. It never diagnoses conditions, prescribes
                  medication, or invents medical facts or services.
                </p>
                <p>
                  When a situation calls for qualified human care or immediate
                  safety support, Sushruta responds calmly and encourages
                  reaching out to a trusted person, healthcare professional, or
                  local emergency service.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 04: Entry Point CTA (Transitions Back to Dark on Scroll + Hover-to-Light Card) */}
      <section
        ref={section04Ref}
        className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
      >
        <div className="mx-auto max-w-[1360px]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`group p-6 sm:p-12 md:p-16 transition-colors duration-500 ease-out ${
              isDark
                ? 'bg-white/[0.03] hover:bg-white'
                : 'bg-zinc-100 hover:bg-zinc-950'
            }`}
          >
            <div className="max-w-[680px]">
              <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-4 sm:mb-5">
                04 / ENTER THE MVP
              </p>

              <h2
                className={`font-display font-bold text-[30px] sm:text-[44px] lg:text-[52px] leading-[1.08] tracking-[-0.03em] mb-4 sm:mb-5 text-balance transition-colors duration-500 ${
                  isDark
                    ? 'text-white group-hover:text-zinc-950'
                    : 'text-[#09090B] group-hover:text-white'
                }`}
              >
                Ready when you are.
              </h2>

              <p
                className={`text-[15.5px] sm:text-[17px] leading-[1.6] mb-8 sm:mb-10 max-w-[520px] transition-colors duration-500 ${
                  isDark
                    ? 'text-zinc-400 group-hover:text-zinc-600'
                    : 'text-[#3F3F46] group-hover:text-zinc-400'
                }`}
              >
                Open the Sushruta reflection companion to begin a calm, private
                session grounded in listening before advising.
              </p>

              <button
                type="button"
                onClick={() => setIsAgentOpen(true)}
                className="bg-[#1450D8] hover:bg-[#1142B5] text-white font-sans font-medium text-[14px] sm:text-[15px] tracking-tight px-6 sm:px-7 h-11 rounded-[2px] transition-colors duration-150 cursor-pointer inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1450D8]"
              >
                <span>Open Sushruta Agent</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <p className="mt-5 font-mono-label text-[10px] font-semibold text-zinc-500">
                CURRENT SESSION ONLY · NO PERSISTENT MEMORY ACROSS SESSIONS
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {isAgentOpen && (
        <AgentWorkspaceModal onClose={() => setIsAgentOpen(false)} />
      )}
    </main>
  );
}

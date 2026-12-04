import { useState, type RefObject } from 'react';
import { motion } from 'motion/react';

interface EverydayClaritySectionProps {
  sectionRef: RefObject<HTMLElement | null>;
  isDark: boolean;
}

interface SettingToggleItem {
  id: 'voice' | 'insights' | 'routines' | 'escalation';
  label: string;
  subtitle: string;
}

const SETTING_ITEMS: SettingToggleItem[] = [
  {
    id: 'voice',
    label: 'Voice Analysis',
    subtitle: 'Express your thoughts',
  },
  {
    id: 'insights',
    label: 'Emotional Insights',
    subtitle: 'Understand your emotions',
  },
  {
    id: 'routines',
    label: 'Custom Routines',
    subtitle: 'Build healthier habits',
  },
  {
    id: 'escalation',
    label: 'Clinical Escalation',
    subtitle: 'Off until support is needed',
  },
];

function StippledAtmosphereOverlay({ variant }: { variant: 1 | 2 | 3 }) {
  const gradientStyle =
    variant === 1
      ? 'radial-gradient(circle at 18% 22%, rgba(20, 80, 216, 0.78) 0%, rgba(17, 66, 212, 0.45) 45%, transparent 75%), radial-gradient(circle at 86% 78%, rgba(217, 249, 157, 0.72) 0%, rgba(234, 179, 8, 0.32) 48%, transparent 78%), linear-gradient(155deg, rgba(17, 66, 212, 0.72) 0%, rgba(10, 14, 30, 0.72) 55%, rgba(132, 204, 22, 0.35) 100%)'
      : variant === 2
        ? 'radial-gradient(circle at 82% 18%, rgba(217, 249, 157, 0.68) 0%, rgba(250, 204, 21, 0.28) 42%, transparent 72%), radial-gradient(circle at 22% 76%, rgba(20, 80, 216, 0.85) 0%, rgba(17, 66, 212, 0.5) 48%, transparent 78%), linear-gradient(145deg, rgba(15, 23, 42, 0.7) 0%, rgba(20, 80, 216, 0.58) 55%, rgba(163, 230, 53, 0.28) 100%)'
        : 'radial-gradient(circle at 50% 14%, rgba(20, 80, 216, 0.82) 0%, rgba(17, 66, 212, 0.48) 46%, transparent 74%), radial-gradient(circle at 15% 86%, rgba(217, 249, 157, 0.65) 0%, rgba(202, 138, 4, 0.28) 44%, transparent 76%), linear-gradient(165deg, rgba(17, 66, 212, 0.68) 0%, rgba(9, 9, 11, 0.82) 60%, rgba(190, 242, 100, 0.25) 100%)';

  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: gradientStyle }}
        aria-hidden="true"
      />
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.42] mix-blend-overlay"
        aria-hidden="true"
      >
        <filter id={`sushruta-grain-${variant}`}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.88"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect
          width="100%"
          height="100%"
          filter={`url(#sushruta-grain-${variant})`}
        />
      </svg>
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.55) 0.75px, transparent 0.75px)',
          backgroundSize: '8px 8px',
        }}
        aria-hidden="true"
      />
    </>
  );
}

export function EverydayClaritySection({
  sectionRef,
  isDark,
}: EverydayClaritySectionProps) {
  const [toggles, setToggles] = useState<
    Record<SettingToggleItem['id'], boolean>
  >({
    voice: true,
    insights: true,
    routines: true,
    escalation: false,
  });
  const [empathyScale, setEmpathyScale] = useState(0.8);

  const handleToggle = (id: SettingToggleItem['id']) => {
    setToggles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      ref={sectionRef}
      id="explore"
      className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 sm:mb-14 md:mb-16 max-w-[820px]"
        >
          <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-4 sm:mb-5">
            02 / INTRODUCING SUSHRUTA
          </p>

          <h2
            style={{ fontFamily: 'var(--font-serif)' }}
            className={`text-[30px] sm:text-[44px] lg:text-[54px] font-normal leading-[1.12] tracking-[-0.02em] text-left text-balance transition-colors duration-700 ${
              isDark ? 'text-white' : 'text-[#09090B]'
            }`}
          >
            Human intelligence and emotional clarity for your everyday life.
          </h2>
        </motion.div>

        {/* Responsive 3-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-8 items-start">
          {/* COLUMN 1: Regulate */}
          <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col"
          >
            <div className="relative min-h-[380px] sm:min-h-[430px] lg:aspect-[5/6] w-full overflow-hidden bg-[#102364] p-4 sm:p-6 flex flex-col justify-center gap-2.5">
              <img
                src="/src/assets/images/regenerated_image_1796416108713.jpg"
                alt="Atmospheric texture representing emotional reflection"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-55 transition-opacity duration-300"
              />
              <StippledAtmosphereOverlay variant={1} />

              {/* Layered Stacked UI Cards */}
              <div className="relative z-10 flex flex-col gap-2.5 my-auto">
                <div className="bg-zinc-950/75 backdrop-blur-md px-3 sm:px-3.5 py-2.5 flex items-center justify-between gap-2 text-white">
                  <span className="text-[11.5px] sm:text-[12px] font-medium text-zinc-200 truncate">
                    Feeling overwhelmed with exam stress
                  </span>
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-lime-300 shrink-0">
                    RESOLVED
                  </span>
                </div>

                <div className="bg-zinc-950/70 backdrop-blur-md px-3 sm:px-3.5 py-2.5 flex items-center justify-between gap-2 text-white">
                  <span className="text-[11.5px] sm:text-[12px] font-medium text-zinc-300 truncate">
                    Experiencing sleep difficulties
                  </span>
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-zinc-400 shrink-0">
                    NOTED
                  </span>
                </div>

                <div className="bg-white text-zinc-950 p-4 sm:p-5 flex flex-col gap-2.5 sm:gap-3 mt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] sm:text-[11px] font-medium text-zinc-500">
                      user_sushruta
                    </span>
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-[#1450D8]">
                      CURRENT
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-semibold text-[15px] sm:text-[16px] leading-snug text-zinc-950 mb-1.5">
                      Building healthier routines
                    </h3>
                    <p className="text-[12px] sm:text-[12.5px] leading-[1.5] text-zinc-600">
                      Identifying everyday challenges and focus. Exploring
                      natural voice and text conversations to help manage
                      burnout and find direction.
                    </p>
                  </div>

                  <p className="font-mono text-[9.5px] sm:text-[10px] font-medium tracking-wider text-zinc-400 pt-1">
                    V3 | UPDATED 2D AGO | SUSHRUTA AI
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 sm:mt-6">
              <h3
                className={`font-display font-semibold text-[17px] sm:text-[19px] leading-[1.35] tracking-[-0.01em] mb-2.5 sm:mb-3 transition-colors duration-700 ${
                  isDark ? 'text-white' : 'text-[#09090B]'
                }`}
              >
                01 · Regulate — Reflection that grows with your self-awareness
              </h3>
              <p
                className={`text-[14.5px] sm:text-[15px] leading-[1.65] transition-colors duration-700 ${
                  isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                }`}
              >
                Sushruta listens across natural voice and text conversations to
                help you understand your emotions and express your thoughts
                clearly. Personalised reflection evolves over time to help you
                manage everyday challenges and build healthier routines.
              </p>
            </div>
          </motion.article>

          {/* COLUMN 2: Express */}
          <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col"
          >
            <div className="relative min-h-[380px] sm:min-h-[430px] lg:aspect-[5/6] w-full overflow-hidden bg-[#102364] p-4 sm:p-6 flex flex-col justify-center">
              <img
                src="/src/assets/images/regenerated_image_1796416113001.jpg"
                alt="Atmospheric texture representing personalised guidance"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-55 transition-opacity duration-300"
              />
              <StippledAtmosphereOverlay variant={2} />

              {/* Frosted Glass Settings Panel */}
              <div className="relative z-10 bg-zinc-950/75 backdrop-blur-xl text-white p-4 sm:p-5 flex flex-col gap-3">
                {SETTING_ITEMS.map((item) => {
                  const enabled = toggles[item.id];
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-1"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] sm:text-[13px] font-medium text-white leading-tight">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`Toggle ${item.label}`}
                        onClick={() => handleToggle(item.id)}
                        className={`relative w-10 h-5 shrink-0 transition-colors duration-150 cursor-pointer flex items-center px-0.5 ${
                          enabled ? 'bg-[#1450D8]' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 bg-white transition-transform duration-150 ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}

                {/* Bottom Slider Row */}
                <div className="pt-2.5 mt-1 bg-white/[0.04] px-3 py-2.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <label
                      htmlFor="empathy-scale-slider"
                      className="text-zinc-300"
                    >
                      empathyScale
                    </label>
                    <span className="text-lime-300 tabular-nums font-semibold">
                      {empathyScale.toFixed(1)}
                    </span>
                  </div>
                  <input
                    id="empathy-scale-slider"
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.1"
                    value={empathyScale}
                    onChange={(e) => setEmpathyScale(parseFloat(e.target.value))}
                    className="w-full accent-[#1450D8] h-1.5 bg-zinc-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 sm:mt-6">
              <h3
                className={`font-display font-semibold text-[17px] sm:text-[19px] leading-[1.35] tracking-[-0.01em] mb-2.5 sm:mb-3 transition-colors duration-700 ${
                  isDark ? 'text-white' : 'text-[#09090B]'
                }`}
              >
                02 · Express — Guidance included, but deeply personal
              </h3>
              <p
                className={`text-[14.5px] sm:text-[15px] leading-[1.65] transition-colors duration-700 ${
                  isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                }`}
              >
                Sushruta brings together voice dialogue, intelligent analysis of
                uploaded documents, and practical daily guidance in one calm
                space. It bridges the gap between what you experience, what you
                understand, and knowing what to do next.
              </p>
            </div>
          </motion.article>

          {/* COLUMN 3: Connect */}
          <motion.article
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col"
          >
            <div className="relative min-h-[380px] sm:min-h-[430px] lg:aspect-[5/6] w-full overflow-hidden bg-[#102364] p-4 sm:p-6 flex flex-col justify-center">
              <img
                src="/src/assets/images/regenerated_image_1796416118265.jpg"
                alt="Atmospheric texture representing private session filtering and care connection"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.opacity = '0';
                }}
                className="absolute inset-0 w-full h-full object-cover opacity-55 transition-opacity duration-300"
              />
              <StippledAtmosphereOverlay variant={3} />

              {/* Session Filter UI */}
              <div className="relative z-10 flex flex-col gap-2.5 text-white min-w-0">
                <div className="bg-zinc-950/90 backdrop-blur-md px-3 sm:px-3.5 py-2.5 font-mono text-[10.5px] sm:text-[11px] text-zinc-200 truncate">
                  <span className="text-[#60A5FA]">search</span>
                  <span>(&quot;sushruta_session&quot;, &#123; q, filter &#125;)</span>
                </div>

                <pre className="bg-zinc-950/90 backdrop-blur-md p-3 sm:p-4 font-mono text-[10px] sm:text-[11px] leading-[1.6] text-zinc-300 whitespace-pre-wrap break-words">
                  <code>
{`filter: {
  operator: "and",
  operands: [
    { field: "category", operator: "eq", value: "wellbeing" },
    { field: "intensity", operator: "gte", value: 3 },
    { field: "or", operands: [ ... ] },
  ],
}`}
                  </code>
                </pre>

                <div className="bg-zinc-950/85 backdrop-blur-md px-3 sm:px-3.5 py-2.5 flex items-center justify-between gap-2 font-mono text-[10.5px] sm:text-[11px]">
                  <span className="text-lime-300 tracking-wide">
                    ◆◆◆ 3 insights, and only those
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 sm:mt-6">
              <h3
                className={`font-display font-semibold text-[17px] sm:text-[19px] leading-[1.35] tracking-[-0.01em] mb-2.5 sm:mb-3 transition-colors duration-700 ${
                  isDark ? 'text-white' : 'text-[#09090B]'
                }`}
              >
                03 · Connect — Privacy and human care built-in
              </h3>
              <p
                className={`text-[14.5px] sm:text-[15px] leading-[1.65] transition-colors duration-700 ${
                  isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
                }`}
              >
                Your personal reflections, uploaded files, and emotional context
                stay strictly private and under your control. Sushruta also
                recognizes when deeper care is needed—connecting you to a
                qualified doctor, psychologist, or specialist.
              </p>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}

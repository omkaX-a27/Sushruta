import { useState, type FormEvent, type RefObject } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, RotateCcw } from 'lucide-react';

type WorkspaceMode = 'Regulate' | 'Express' | 'Connect';

interface DesktopPreviewSectionProps {
  sectionRef?: RefObject<HTMLElement | null>;
  isDark?: boolean;
}

interface ModePrompt {
  heading: string;
  subtitle: string;
  placeholder: string;
  guidance: string;
}

const WORKSPACE_MODES: Record<WorkspaceMode, ModePrompt> = {
  Regulate: {
    heading: 'Start where you are.',
    subtitle: 'There’s no perfect way to feel.',
    placeholder: 'A space to put it into words...',
    guidance:
      'Take one slow breath before responding. Naming the state is enough for now.',
  },
  Express: {
    heading: 'Find the shape of it.',
    subtitle: 'Incomplete thoughts are welcome here.',
    placeholder: 'What has been difficult to put into words...',
    guidance:
      'You do not need neat sentences. Rough edges help clarify what matters most.',
  },
  Connect: {
    heading: 'Know where to turn.',
    subtitle: 'Support should feel human and reachable.',
    placeholder: 'Who or what kind of support feels steady right now...',
    guidance:
      'A trusted friend, mentor, or qualified professional can share what you are carrying.',
  },
};

export function DesktopPreviewSection({
  sectionRef,
  isDark = true,
}: DesktopPreviewSectionProps) {
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('Regulate');
  const [draftText, setDraftText] = useState('');
  const [capturedNote, setCapturedNote] = useState<string | null>(null);

  const current = WORKSPACE_MODES[activeMode];

  const handleModeSwitch = (mode: WorkspaceMode) => {
    setActiveMode(mode);
    setCapturedNote(null);
  };

  const handleSubmitNote = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draftText.trim();
    if (!trimmed) return;
    setCapturedNote(trimmed);
    setDraftText('');
  };

  return (
    <section
      ref={sectionRef}
      id="desktop-agent"
      className="bg-transparent py-16 sm:py-24 md:py-32 px-5 sm:px-6 md:px-12 lg:px-16"
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Top Header Row (2-Column Split) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-end mb-10 sm:mb-14 md:mb-16"
        >
          <div className="lg:col-span-7">
            <p className="font-mono-label text-[11px] font-semibold text-zinc-500 mb-4 sm:mb-5">
              03 / FIRST, ON YOUR DESKTOP
            </p>
            <h2
              className={`font-display font-bold text-[28px] sm:text-[42px] lg:text-[52px] leading-[1.08] tracking-[-0.03em] text-balance transition-colors duration-700 ${
                isDark ? 'text-white' : 'text-[#09090B]'
              }`}
            >
              A little space. For your headspace.
            </h2>
          </div>

          <div className="lg:col-span-5 lg:pb-1">
            <p
              className={`text-[15.5px] sm:text-[17px] leading-[1.6] max-w-[440px] transition-colors duration-700 ${
                isDark ? 'text-zinc-400' : 'text-[#3F3F46]'
              }`}
            >
              Our first product is a desktop AI agent. Currently in development,
              with the human experience at its centre.
            </p>
          </div>
        </motion.div>

        {/* Interactive App Window Mockup — borderless dark surface */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className={`rounded-none transition-colors duration-700 ${
            isDark ? 'bg-zinc-950' : 'bg-zinc-100'
          }`}
        >
          {/* Window Top Bar */}
          <div
            className={`px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 sm:gap-4 transition-colors duration-700 ${
              isDark ? 'bg-white/[0.03]' : 'bg-zinc-200/70'
            }`}
          >
            <span
              className={`font-display font-bold text-[13px] tracking-[-0.02em] ${
                isDark ? 'text-white' : 'text-zinc-950'
              }`}
            >
              SUSHRUTA
            </span>
            <span className="font-mono-label text-[9.5px] sm:text-[10px] font-semibold text-zinc-500">
              DESIGN EXPLORATION / NOT A LIVE PRODUCT
            </span>
          </div>

          {/* Window Body (Sidebar + Main Workspace) */}
          <div className="flex flex-col md:flex-row min-h-[360px] sm:min-h-[380px]">
            {/* Left Sidebar (25%) */}
            <aside
              className={`w-full md:w-1/4 p-5 sm:p-6 md:p-8 flex flex-col justify-between gap-6 sm:gap-8 transition-colors duration-700 ${
                isDark ? 'bg-white/[0.015]' : 'bg-zinc-50'
              }`}
            >
              <div>
                <p className="font-mono-label text-[10px] font-semibold text-zinc-500 mb-4 sm:mb-6">
                  A MOMENT FOR YOU
                </p>

                <ul
                  className="flex flex-wrap md:flex-col gap-4 sm:gap-5 md:gap-4"
                  role="tablist"
                  aria-label="Desktop workspace sections"
                >
                  {(['Regulate', 'Express', 'Connect'] as WorkspaceMode[]).map(
                    (mode) => {
                      const isActive = activeMode === mode;
                      return (
                        <li key={mode}>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => handleModeSwitch(mode)}
                            className={`text-left text-[14px] sm:text-[15px] py-1.5 transition-colors duration-150 cursor-pointer flex items-center gap-2.5 sm:gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1450D8] ${
                              isActive
                                ? isDark
                                  ? 'text-white font-semibold'
                                  : 'text-zinc-950 font-semibold'
                                : 'text-zinc-500 font-normal hover:text-zinc-300'
                            }`}
                          >
                            <span
                              className={`inline-block w-3 h-[2px] transition-colors duration-150 ${
                                isActive ? 'bg-[#1450D8]' : 'bg-transparent'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{mode}</span>
                          </button>
                        </li>
                      );
                    }
                  )}
                </ul>
              </div>

              <p className="hidden md:block font-mono-label text-[10px] text-zinc-500">
                {activeMode}
              </p>
            </aside>

            {/* Right Main Panel (75%) — supports hover-to-light inversion on dark mode */}
            <div className="w-full md:w-3/4 p-4 sm:p-6 md:p-10 flex items-stretch">
              <div
                className={`group w-full p-5 sm:p-10 md:p-12 flex flex-col justify-between gap-8 sm:gap-10 transition-colors duration-500 ease-out ${
                  isDark
                    ? 'bg-white/[0.03] hover:bg-white'
                    : 'bg-white'
                }`}
              >
                <div className="max-w-[540px]">
                  <h3
                    className={`font-display font-semibold text-[22px] sm:text-[28px] leading-[1.2] tracking-[-0.02em] mb-2.5 transition-colors duration-500 ${
                      isDark
                        ? 'text-white group-hover:text-zinc-950'
                        : 'text-zinc-950'
                    }`}
                  >
                    {current.heading}
                  </h3>
                  <p
                    className={`text-[14.5px] sm:text-[15px] leading-[1.6] transition-colors duration-500 ${
                      isDark
                        ? 'text-zinc-400 group-hover:text-zinc-600'
                        : 'text-zinc-600'
                    }`}
                  >
                    {current.subtitle}
                  </p>
                </div>

                <div className="flex flex-col gap-4">
                  <form
                    onSubmit={handleSubmitNote}
                    className={`relative flex items-stretch transition-colors duration-500 ${
                      isDark
                        ? 'bg-white/[0.04] group-hover:bg-zinc-100 focus-within:bg-white/[0.07]'
                        : 'bg-zinc-100'
                    }`}
                  >
                    <label htmlFor="desktop-preview-input" className="sr-only">
                      {current.placeholder}
                    </label>
                    <input
                      id="desktop-preview-input"
                      type="text"
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder={current.placeholder}
                      className={`w-full bg-transparent px-4 sm:px-5 py-3.5 sm:py-4 text-[14.5px] sm:text-[15px] placeholder:text-zinc-500 focus:outline-none rounded-none transition-colors duration-500 ${
                        isDark
                          ? 'text-white group-hover:text-zinc-950'
                          : 'text-zinc-950'
                      }`}
                    />
                    <button
                      type="submit"
                      aria-label="Capture thought in preview"
                      disabled={!draftText.trim()}
                      className={`px-4 sm:px-5 text-zinc-400 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default flex items-center justify-center rounded-none ${
                        isDark
                          ? 'hover:text-white group-hover:text-zinc-700'
                          : 'hover:text-zinc-950'
                      }`}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  {capturedNote ? (
                    <div
                      className={`p-4 flex items-start justify-between gap-4 transition-colors duration-500 ${
                        isDark
                          ? 'bg-white/[0.04] group-hover:bg-zinc-100'
                          : 'bg-zinc-100'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-[14px] mb-1.5 transition-colors duration-500 ${
                            isDark
                              ? 'text-white group-hover:text-zinc-950'
                              : 'text-zinc-950'
                          }`}
                        >
                          &ldquo;{capturedNote}&rdquo;
                        </p>
                        <p
                          className={`text-[13px] transition-colors duration-500 ${
                            isDark
                              ? 'text-zinc-400 group-hover:text-zinc-600'
                              : 'text-zinc-600'
                          }`}
                        >
                          {current.guidance}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCapturedNote(null)}
                        aria-label="Clear preview note"
                        className="text-zinc-400 hover:text-zinc-950 p-1.5 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <p
                      className={`text-[12px] transition-colors duration-500 ${
                        isDark
                          ? 'text-zinc-500 group-hover:text-zinc-600'
                          : 'text-zinc-500'
                      }`}
                    >
                      {current.guidance}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Caption below mockup */}
        <p className="mt-4 font-mono-label text-[10px] font-medium text-zinc-500">
          CONCEPTUAL INTERFACE. FINAL EXPERIENCE AND CAPABILITIES MAY CHANGE.
        </p>
      </div>
    </section>
  );
}

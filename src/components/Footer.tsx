import { motion } from 'motion/react';

interface FooterProps {
  isDark?: boolean;
}

export function Footer({ isDark = true }: FooterProps) {
  return (
    <footer className="bg-transparent pt-14 pb-8 md:pt-24 md:pb-12 overflow-hidden">
      {/* Top Metadata Bar */}
      <div className="mx-auto max-w-[1360px] px-5 sm:px-6 md:px-12 lg:px-16 pb-10 sm:pb-12 md:pb-16 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <p className="font-mono-label text-[11px] font-semibold text-zinc-500">
          BUILT IN INDIA. FOR BEING HUMAN.
        </p>
        <p className="font-mono-label text-[11px] font-semibold text-zinc-500 tabular-nums">
          © 2026 SUSHRUTA
        </p>
      </div>

      {/* Bottom Edge-to-Edge Monumental Wordmark */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-[94%] mx-auto flex justify-center select-none overflow-hidden"
      >
        <span
          className={`font-display font-extrabold text-[14.8vw] leading-[0.84] tracking-[-0.045em] uppercase whitespace-nowrap block text-center transition-colors duration-700 ${
            isDark ? 'text-white' : 'text-[#09090B]'
          }`}
        >
          SUSHRUTA
        </span>
      </motion.div>
    </footer>
  );
}

import { type MouseEvent } from 'react';

interface NavbarProps {
  currentPath: string;
  isDark: boolean;
  onNavigate: (path: string, hash?: string) => void;
  onEarlyAccessClick: () => void;
}

export function Navbar({
  currentPath,
  isDark,
  onNavigate,
  onEarlyAccessClick,
}: NavbarProps) {
  const isProductActive = currentPath === '/product';

  const handleProductClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavigate('/product');
  };

  const handleBrandClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavigate('/');
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full backdrop-blur-md transition-colors duration-700 ease-out ${
        isDark ? 'bg-black/90 text-white' : 'bg-white/90 text-zinc-950'
      }`}
    >
      <div className="mx-auto max-w-[1360px] h-[72px] sm:h-[80px] px-5 sm:px-6 md:px-12 lg:px-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Left: Bold geometric wordmark → Home (/) */}
        <a
          href="/"
          onClick={handleBrandClick}
          className={`font-display font-extrabold text-[17px] sm:text-[19px] tracking-[-0.04em] whitespace-nowrap shrink-0 transition-colors duration-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1450D8] ${
            isDark ? 'text-white' : 'text-zinc-950'
          }`}
        >
          SUSHRUTA
        </a>

        {/* Center: Product (/product) */}
        <nav aria-label="Primary navigation" className="flex items-center">
          <a
            href="/product"
            onClick={handleProductClick}
            aria-current={isProductActive ? 'page' : undefined}
            className={`font-mono-label text-[11px] sm:text-[12px] font-semibold transition-colors duration-300 whitespace-nowrap shrink-0 py-2 px-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1450D8] ${
              isDark
                ? isProductActive
                  ? 'text-white'
                  : 'text-zinc-400 hover:text-white'
                : isProductActive
                  ? 'text-zinc-950'
                  : 'text-zinc-500 hover:text-zinc-950'
            }`}
          >
            Product
          </a>
        </nav>

        {/* Right: Cobalt Blue Early access CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onEarlyAccessClick}
            className="bg-[#1450D8] hover:bg-[#1142B5] text-white text-[12px] sm:text-[13px] font-semibold px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-[2px] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1450D8]"
          >
            Early access
          </button>
        </div>
      </div>
    </header>
  );
}

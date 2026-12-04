import React, { useState } from "react";

export function HeroActionBar() {
  const [copied, setCopied] = useState(false);
  const promptText =
    "Help me reflect on my thoughts today, organize my priorities, and build a calmer daily routine with Sushruta.";

  const handleCopy = () => {
    void navigator.clipboard?.writeText(promptText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mt-7 w-full">
      {/* 1. Primary Blue Button */}
      <a
        href="#explore"
        className="h-11 px-4 sm:px-5 rounded-[2px] bg-[#1450D8] hover:bg-[#1142B5] border border-[#1D4ED8] text-white font-sans font-medium text-[14px] sm:text-[15px] tracking-tight inline-flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_6px_rgba(20,80,216,0.2)] transition-colors whitespace-nowrap shrink-0"
      >
        <span>Explore Sushruta</span>
        <span className="text-[14px] leading-none opacity-90">↗</span>
      </a>

      {/* 2. Secondary Bordered Button */}
      <a
        href="#desktop-agent"
        className="h-11 px-4 sm:px-5 rounded-[2px] bg-[#FAFAFA] hover:bg-zinc-100 border border-zinc-200 text-zinc-900 font-sans font-medium text-[14px] sm:text-[15px] tracking-tight inline-flex items-center transition-colors whitespace-nowrap shrink-0"
      >
        Meet the desktop agent
      </a>

      {/* 3. Inline Command / Prompt Copy Box */}
      <div className="h-11 pl-3 sm:pl-3.5 pr-1.5 rounded-[2px] bg-[#FAFAFA] border border-zinc-200 inline-flex items-center justify-between gap-3 sm:gap-4 w-full sm:w-auto max-w-full min-w-0">
        <div className="flex items-center gap-2 font-mono text-[12px] sm:text-[13px] text-zinc-800 overflow-hidden min-w-0 flex-1">
          <span className="text-zinc-400 select-none shrink-0">{">"}</span>
          <span className="truncate sm:max-w-[290px]">{promptText}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="h-7 px-3 rounded-[2px] bg-white hover:bg-zinc-50 border border-zinc-200 font-mono text-[12px] text-zinc-500 hover:text-zinc-900 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? "copied" : "copy"}
        </button>
      </div>
    </div>
  );
}

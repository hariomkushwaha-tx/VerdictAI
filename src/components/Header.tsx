import React from 'react';
import { Play } from 'lucide-react';

interface HeaderProps {
  onStartDemo: () => void;
  onOpenHistory: () => void;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  onStartDemo,
  onOpenHistory,
  historyCount,
}) => {
  return (
    <header className="border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-[#0B0F17]/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
        >
          VerdictAI
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#studio"
            className="hover:text-slate-900 dark:hover:text-white transition-colors underline-offset-4 hover:underline whitespace-nowrap shrink-0"
          >
            Input Studio
          </a>
          <a
            href="#verdict-dashboard"
            className="hover:text-slate-900 dark:hover:text-white transition-colors underline-offset-4 hover:underline whitespace-nowrap shrink-0"
          >
            Verdict
          </a>
          <button
            type="button"
            onClick={onOpenHistory}
            className="hover:text-slate-900 dark:hover:text-white transition-colors underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Saved ({historyCount})
          </button>
          <a
            href="#methodology"
            className="hover:text-slate-900 dark:hover:text-white transition-colors underline-offset-4 hover:underline whitespace-nowrap shrink-0"
          >
            Methodology
          </a>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Demo Tour</span>
          </button>
        </div>
      </div>
    </header>
  );
};

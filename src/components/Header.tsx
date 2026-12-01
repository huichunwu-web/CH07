import React from 'react';
import { FileDown } from 'lucide-react';

export type ActiveTab = 'models' | 'flashcards' | 'quiz' | 'scenarios';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenReport: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'models', label: '核心模型' },
  { id: 'flashcards', label: '學習字卡' },
  { id: 'quiz', label: '模擬測驗' },
  { id: 'scenarios', label: '情境分析' },
];

export const Header: React.FC<HeaderProps> = ({ activeTab, onSelectTab, onOpenReport }) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('models');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F766E]"
        >
          食安微觀研習室
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="主導覽列"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F766E] ${
                  isActive
                    ? 'text-[#0F766E] font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0F766E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>學習報告 PDF</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip (keeps <= 15% viewport cap) */}
      <nav
        aria-label="行動版導覽列"
        className="flex md:hidden items-center justify-around border-t border-slate-100 px-2 py-1.5 bg-white"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#0F766E]/10 text-[#0F766E] font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};

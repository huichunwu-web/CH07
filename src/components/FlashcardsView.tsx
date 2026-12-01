import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkX,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { FLASHCARDS } from '../data/curriculumData';
import {
  FlashcardStatus,
  UNIT_SHORT_LABELS,
  UnitId,
} from '../types/learning';
import { soundFX } from '../utils/soundEffects';

interface FlashcardsViewProps {
  statusMap: Record<string, FlashcardStatus>;
  onUpdateStatus: (cardId: string, status: FlashcardStatus) => void;
  onResetAll: () => void;
}

type FilterMode = 'all' | UnitId | 'review';

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  statusMap,
  onUpdateStatus,
  onResetAll,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [orderIds, setOrderIds] = useState<string[]>(() => FLASHCARDS.map((c) => c.id));
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  const filteredCards = useMemo(() => {
    const ordered = orderIds
      .map((id) => FLASHCARDS.find((c) => c.id === id))
      .filter((c): c is (typeof FLASHCARDS)[number] => Boolean(c));

    if (filter === 'all') return ordered;
    if (filter === 'review') {
      return ordered.filter((c) => statusMap[c.id] === 'review');
    }
    return ordered.filter((c) => c.unit === filter);
  }, [filter, orderIds, statusMap]);

  const safeIndex = filteredCards.length > 0 ? Math.min(currentIndex, filteredCards.length - 1) : 0;
  const currentCard = filteredCards[safeIndex];

  const masteredTotal = FLASHCARDS.filter((c) => statusMap[c.id] === 'mastered').length;
  const reviewTotal = FLASHCARDS.filter((c) => statusMap[c.id] === 'review').length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        soundFX.playFlip();
        setIsFlipped((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        soundFX.playClick();
        setIsFlipped(false);
        setCurrentIndex((prev) =>
          filteredCards.length > 0 ? (prev + 1) % filteredCards.length : 0
        );
      } else if (e.code === 'ArrowLeft') {
        soundFX.playClick();
        setIsFlipped(false);
        setCurrentIndex((prev) =>
          filteredCards.length > 0
            ? (prev - 1 + filteredCards.length) % filteredCards.length
            : 0
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredCards.length]);

  const handleFilterChange = (nextFilter: FilterMode) => {
    soundFX.playClick();
    setFilter(nextFilter);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleShuffle = () => {
    soundFX.playFlip();
    const copy = [...orderIds];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setOrderIds(copy);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleMarkAndAdvance = (status: FlashcardStatus) => {
    if (!currentCard) return;
    if (status === 'mastered') {
      soundFX.playCorrect();
    } else {
      soundFX.playReview();
    }
    onUpdateStatus(currentCard.id, status);
    setIsFlipped(false);
    if (filteredCards.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar & Stats */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">重點概念學習字卡</h1>
            <p className="text-sm text-slate-500 mt-1">
              點擊字卡或按空白鍵翻面檢視詳解 · 支援左右方向鍵切換卡片
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="text-slate-600">
              已熟記：
              <span className="font-mono-tabular font-bold text-[#059669] ml-1">
                {masteredTotal} / {FLASHCARDS.length}
              </span>
            </div>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <div className="text-slate-600">
              待複習：
              <span className="font-mono-tabular font-bold text-[#D97706] ml-1">
                {reviewTotal}
              </span>
            </div>
          </div>
        </div>

        {/* Filter Segmented Controls + Utility Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: `全部 (${FLASHCARDS.length})` },
                { id: UnitId.Microbiology, label: UNIT_SHORT_LABELS[UnitId.Microbiology] },
                { id: UnitId.Preservatives, label: UNIT_SHORT_LABELS[UnitId.Preservatives] },
                { id: UnitId.HACCP, label: UNIT_SHORT_LABELS[UnitId.HACCP] },
                { id: 'review', label: `僅看需複習 (${reviewTotal})` },
              ] as { id: FilterMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>隨機洗牌</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setIsFlipped(false);
                setCurrentIndex(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重設進度</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Flashcard Stage */}
      {filteredCards.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">目前此篩選分類沒有待複習字卡</p>
          <p className="text-sm text-slate-500">
            您可以切換回「全部」檢視所有 22 張教材重點字卡。
          </p>
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className="mt-2 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] rounded-lg hover:bg-[#115E59] transition-colors cursor-pointer"
          >
            顯示全部字卡
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Card Flipper (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="perspective-1200">
              <div
                role="button"
                tabIndex={0}
                aria-label="翻轉學習字卡"
                onClick={() => {
                  soundFX.playFlip();
                  setIsFlipped((prev) => !prev);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    soundFX.playFlip();
                    setIsFlipped((prev) => !prev);
                  }
                }}
                className={`relative w-full min-h-[360px] sm:min-h-[400px] cursor-pointer preserve-3d transition-transform duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F766E] rounded-xl ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-xl p-6 sm:p-10 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span>{currentCard.sectionRef}</span>
                      <span aria-hidden="true">·</span>
                      <span>{UNIT_SHORT_LABELS[currentCard.unit]}</span>
                    </div>
                    <div className="font-mono-tabular">
                      {safeIndex + 1} / {filteredCards.length}
                    </div>
                  </div>

                  <div className="my-auto py-8 text-center space-y-3">
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      {currentCard.term}
                    </h2>
                    <p className="text-sm sm:text-base text-slate-500">{currentCard.subtitle}</p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-slate-100">
                    <span>
                      狀態：
                      {statusMap[currentCard.id] === 'mastered'
                        ? '已熟記'
                        : statusMap[currentCard.id] === 'review'
                        ? '標記需複習'
                        : '尚未標記'}
                    </span>
                    <span className="text-[#0F766E] font-medium">點擊卡片翻看解析 →</span>
                  </div>
                </div>

                {/* Back Face */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-slate-900 text-slate-100 border border-slate-800 rounded-xl p-6 sm:p-10 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <span>{currentCard.sectionRef}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentCard.term}</span>
                    </div>
                    <div className="font-mono-tabular">
                      {safeIndex + 1} / {filteredCards.length}
                    </div>
                  </div>

                  <div className="my-auto py-4 space-y-5">
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-teal-400">核心定義與法規細節</div>
                      <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line text-slate-100">
                        {currentCard.definition}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-slate-800/80 border border-slate-700 space-y-1">
                      <div className="text-xs font-semibold text-amber-300">必考關鍵提示</div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {currentCard.keyTakeaway}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-slate-800">
                    <span>按空白鍵可再次翻面</span>
                    <span>點擊下方按鈕紀錄學習狀態</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Action Controls */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setIsFlipped(false);
                    setCurrentIndex(
                      (safeIndex - 1 + filteredCards.length) % filteredCards.length
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>上一張</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playClick();
                    setIsFlipped(false);
                    setCurrentIndex((safeIndex + 1) % filteredCards.length);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <span>下一張</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMarkAndAdvance('review')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    statusMap[currentCard.id] === 'review'
                      ? 'bg-amber-50 text-[#D97706] border-amber-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:text-[#D97706]'
                  }`}
                >
                  <BookmarkX className="w-4 h-4" />
                  <span>標記需複習</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAndAdvance('mastered')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    statusMap[currentCard.id] === 'mastered'
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                  }`}
                >
                  <BookmarkCheck className="w-4 h-4" />
                  <span>標記已熟記</span>
                </button>
              </div>
            </div>
          </div>

          {/* Deck Directory (4 cols) */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">字卡目錄索引</h3>
              <span className="text-xs text-slate-500 font-mono-tabular">
                共 {filteredCards.length} 張
              </span>
            </div>
            <div className="max-h-[410px] overflow-y-auto divide-y divide-slate-100 pr-1">
              {filteredCards.map((card, idx) => {
                const st = statusMap[card.id] || 'unseen';
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setIsFlipped(false);
                    }}
                    className={`w-full text-left py-2.5 px-2.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isActive ? 'bg-[#0F766E]/10' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-medium truncate ${
                          isActive ? 'text-[#0F766E] font-semibold' : 'text-slate-800'
                        }`}
                      >
                        {idx + 1}. {card.term}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {card.sectionRef} · {UNIT_SHORT_LABELS[card.unit]}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        st === 'mastered'
                          ? 'text-[#059669]'
                          : st === 'review'
                          ? 'text-[#D97706]'
                          : 'text-slate-400'
                      }`}
                    >
                      {st === 'mastered' ? '已熟記' : st === 'review' ? '待複習' : '未讀'}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/curriculumData';
import {
  QuizAttemptRecord,
  QuizQuestion,
  UNIT_SHORT_LABELS,
  UnitId,
} from '../types/learning';
import { soundFX } from '../utils/soundEffects';

interface QuizViewProps {
  attempts: QuizAttemptRecord[];
  onRecordAttempt: (attempt: QuizAttemptRecord) => void;
}

type QuizMode = 'full20' | 'quick10' | UnitId;

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const QuizView: React.FC<QuizViewProps> = ({ attempts, onRecordAttempt }) => {
  const [phase, setPhase] = useState<'setup' | 'active' | 'result'>('setup');
  const [selectedMode, setSelectedMode] = useState<QuizMode>('full20');
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong'>('all');
  const [latestResult, setLatestResult] = useState<QuizAttemptRecord | null>(null);

  const startQuiz = (mode: QuizMode) => {
    soundFX.playClick();
    let pool: QuizQuestion[] = [];
    if (mode === 'full20') {
      pool = [...QUIZ_QUESTIONS];
    } else if (mode === 'quick10') {
      pool = [...QUIZ_QUESTIONS]
        .sort(() => Math.random() - 0.5)
        .slice(0, 10);
    } else {
      pool = QUIZ_QUESTIONS.filter((q) => q.unit === mode);
    }

    setSelectedMode(mode);
    setActiveQuestions(pool);
    setAnswers({});
    setCurrentIdx(0);
    setReviewFilter('all');
    setLatestResult(null);
    setPhase('active');
  };

  const getModeLabel = (mode: QuizMode) => {
    if (mode === 'full20') return '全真模擬測驗（20 題）';
    if (mode === 'quick10') return '精選隨機測驗（10 題）';
    return `${UNIT_SHORT_LABELS[mode]}專項練習`;
  };

  const answeredCount = Object.keys(answers).length;
  const currentQuestion = activeQuestions[currentIdx];

  const handleSubmitExam = () => {
    const unitBreakdown: Record<UnitId, { correct: number; total: number }> = {
      [UnitId.Microbiology]: { correct: 0, total: 0 },
      [UnitId.Preservatives]: { correct: 0, total: 0 },
      [UnitId.HACCP]: { correct: 0, total: 0 },
    };

    let correctCount = 0;
    const wrongIds: string[] = [];

    activeQuestions.forEach((q) => {
      unitBreakdown[q.unit].total += 1;
      const userChoice = answers[q.id];
      if (userChoice === q.correctIndex) {
        correctCount += 1;
        unitBreakdown[q.unit].correct += 1;
      } else {
        wrongIds.push(q.id);
      }
    });

    const totalQuestions = activeQuestions.length;
    const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const record: QuizAttemptRecord = {
      id: `attempt-${Date.now()}`,
      timestamp: new Date().toLocaleString('zh-TW', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      modeLabel: getModeLabel(selectedMode),
      totalQuestions,
      correctCount,
      scorePercent,
      unitBreakdown,
      wrongQuestionIds: wrongIds,
    };

    setLatestResult(record);
    onRecordAttempt(record);
    if (scorePercent >= 60) {
      soundFX.playSuccess();
    } else {
      soundFX.playReview();
    }
    setPhase('result');
  };

  const reviewedQuestions = useMemo(() => {
    if (reviewFilter === 'wrong') {
      return activeQuestions.filter((q) => answers[q.id] !== q.correctIndex);
    }
    return activeQuestions;
  }, [activeQuestions, answers, reviewFilter]);

  return (
    <div className="space-y-6">
      {/* Phase 1: Setup & Mode Selector */}
      {phase === 'setup' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">第七章模擬測驗中心</h1>
              <p className="text-sm text-slate-500 mt-1">
                依據三份課堂簡報命題，涵蓋指標菌標準、分子毒理排序、法規限量與 HACCP 判定樹
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => startQuiz('full20')}
                className="text-left p-5 rounded-xl border border-[#0F766E] bg-[#0F766E]/5 hover:bg-[#0F766E]/10 transition-colors cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#0F766E]">全真模擬測驗</span>
                  <span className="text-xs font-mono-tabular font-semibold text-[#0F766E]">
                    20 題
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  完整涵蓋微生物指標、防腐劑毒理與 HACCP 制度，最適合作為學習報告評量基準。
                </p>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] pt-1">
                  <Play className="w-3.5 h-3.5" />
                  <span>立即開始測驗</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => startQuiz('quick10')}
                className="text-left p-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">隨機快速測驗</span>
                  <span className="text-xs font-mono-tabular font-semibold text-slate-500">
                    10 題
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  從題庫隨機抽取 10 題跨單元混合測試，適合課間快速自我檢核。
                </p>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 pt-1">
                  <Play className="w-3.5 h-3.5" />
                  <span>開始隨機抽題</span>
                </div>
              </button>

              {(
                [
                  {
                    id: UnitId.Microbiology,
                    desc: '總生菌數、大腸桿菌倍增、MPN 與 2021 新制腸桿菌科。',
                    count: QUIZ_QUESTIONS.filter((q) => q.unit === UnitId.Microbiology).length,
                  },
                  {
                    id: UnitId.Preservatives,
                    desc: '醇酸毒性、乙酸與丙酸比較、順反丁烯二酸、Paraben 與二氧化氯。',
                    count: QUIZ_QUESTIONS.filter((q) => q.unit === UnitId.Preservatives).length,
                  },
                  {
                    id: UnitId.HACCP,
                    desc: 'PRP 99%、OPRP 柵欄效性、GHP 表 5-2、法規時數與 CCP 判定樹。',
                    count: QUIZ_QUESTIONS.filter((q) => q.unit === UnitId.HACCP).length,
                  },
                ] as { id: UnitId; desc: string; count: number }[]
              ).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => startQuiz(u.id)}
                  className="text-left p-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      {UNIT_SHORT_LABELS[u.id]}專項
                    </span>
                    <span className="text-xs font-mono-tabular font-semibold text-slate-500">
                      {u.count} 題
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{u.desc}</p>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 pt-1">
                    <Play className="w-3.5 h-3.5" />
                    <span>練習此單元</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Past Attempts History */}
          {attempts.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">近期測驗紀錄（將自動納入學習報告）</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">測驗時間</th>
                      <th className="py-2.5 pr-4 font-medium">測驗模式</th>
                      <th className="py-2.5 pr-4 font-medium">答對題數</th>
                      <th className="py-2.5 font-medium text-right">得分</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.slice(0, 5).map((att) => (
                      <tr key={att.id}>
                        <td className="py-2.5 pr-4 font-mono-tabular text-xs text-slate-500">
                          {att.timestamp}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-800 font-medium">{att.modeLabel}</td>
                        <td className="py-2.5 pr-4 font-mono-tabular text-slate-700">
                          {att.correctCount} / {att.totalQuestions}
                        </td>
                        <td className="py-2.5 text-right font-mono-tabular font-bold text-[#0F766E]">
                          {att.scorePercent} 分
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Phase 2: Active Question View */}
      {phase === 'active' && currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Stage (8 cols) */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span>{currentQuestion.sectionRef}</span>
                <span aria-hidden="true">·</span>
                <span>{UNIT_SHORT_LABELS[currentQuestion.unit]}</span>
              </div>
              <div className="font-mono-tabular font-semibold text-slate-700">
                第 {currentIdx + 1} 題 / 共 {activeQuestions.length} 題
              </div>
            </div>

            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-relaxed">
              {currentQuestion.question}
            </h2>

            <div className="space-y-3">
              {currentQuestion.options.map((opt, oIdx) => {
                const isSelected = answers[currentQuestion.id] === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => {
                      soundFX.playClick();
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: oIdx }));
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'border-[#0F766E] bg-[#0F766E]/8 text-slate-900'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {OPTION_LETTERS[oIdx]}
                    </span>
                    <span className="text-sm sm:text-base leading-relaxed">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  上一題
                </button>
                {currentIdx < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((prev) => Math.min(activeQuestions.length - 1, prev + 1))
                    }
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    下一題
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitExam}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>交卷並查看解析</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                離開測驗
              </button>
            </div>
          </div>

          {/* Question Navigator Sidebar (4 cols) */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">作答進度格</h3>
              <span className="text-xs text-slate-500 font-mono-tabular">
                已完成 {answeredCount} / {activeQuestions.length}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeQuestions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : isAnswered
                        ? 'border-[#0F766E]/40 bg-[#0F766E]/10 text-[#0F766E]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSubmitExam}
              className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              立即交卷評分（{answeredCount}/{activeQuestions.length}）
            </button>
          </aside>
        </div>
      )}

      {/* Phase 3: Results & Diagnostics */}
      {phase === 'result' && latestResult && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">{latestResult.modeLabel} · 測驗結果</div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl font-bold text-slate-900 font-mono-tabular">
                    {latestResult.scorePercent} 分
                  </span>
                  <span className="text-sm text-slate-600 font-mono-tabular">
                    答對 {latestResult.correctCount} / {latestResult.totalQuestions} 題
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                    latestResult.scorePercent >= 80
                      ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                      : latestResult.scorePercent >= 60
                      ? 'bg-amber-50 text-[#D97706] border-amber-200'
                      : 'bg-red-50 text-[#DC2626] border-red-200'
                  }`}
                >
                  {latestResult.scorePercent >= 80 ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>觀念精熟</span>
                    </>
                  ) : latestResult.scorePercent >= 60 ? (
                    <>
                      <AlertCircle className="w-4 h-4" />
                      <span>及格但建議複習錯題</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      <span>建議搭配字卡重新研讀</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>返回測驗選單</span>
                </button>
              </div>
            </div>

            {/* Unit Diagnostic Bars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
              {([UnitId.Microbiology, UnitId.Preservatives, UnitId.HACCP] as UnitId[]).map(
                (unit) => {
                  const data = latestResult.unitBreakdown[unit];
                  if (data.total === 0) return null;
                  const pct = Math.round((data.correct / data.total) * 100);
                  return (
                    <div
                      key={unit}
                      className="p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {UNIT_SHORT_LABELS[unit]}
                        </span>
                        <span className="font-mono-tabular text-slate-600">
                          {data.correct}/{data.total} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* Detailed Question Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">試題詳解與錯題診斷</h2>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    reviewFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  全部試題 ({activeQuestions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('wrong')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    reviewFilter === 'wrong'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  僅看錯題 ({latestResult.wrongQuestionIds.length})
                </button>
              </div>
            </div>

            {reviewedQuestions.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                太棒了！本次測驗全數答對，沒有錯題。
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {reviewedQuestions.map((q, idx) => {
                  const userChoice = answers[q.id];
                  const isCorrect = userChoice === q.correctIndex;
                  return (
                    <div key={q.id} className="py-5 first:pt-2 last:pb-2 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono-tabular font-semibold text-slate-700">
                            #{idx + 1}
                          </span>
                          <span>{q.sectionRef}</span>
                          <span aria-hidden="true">·</span>
                          <span>{UNIT_SHORT_LABELS[q.unit]}</span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isCorrect ? 'text-[#059669]' : 'text-[#DC2626]'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>答對</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              <span>答錯</span>
                            </>
                          )}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-semibold text-slate-900">
                        {q.question}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <span className="text-slate-500">您的答案：</span>
                          <span
                            className={`font-semibold ${
                              isCorrect ? 'text-[#059669]' : 'text-[#DC2626]'
                            }`}
                          >
                            {userChoice !== undefined
                              ? `${OPTION_LETTERS[userChoice]}. ${q.options[userChoice]}`
                              : '未作答'}
                          </span>
                        </div>
                        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
                          <span className="text-slate-600">正確答案：</span>
                          <span className="font-semibold text-[#059669]">
                            {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50 rounded-lg p-3.5">
                        <strong className="text-slate-800">解析：</strong>
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SCENARIO_CASES } from '../data/curriculumData';
import { ScenarioResult, UNIT_SHORT_LABELS } from '../types/learning';
import { soundFX } from '../utils/soundEffects';

interface ScenarioAnalysisViewProps {
  results: Record<string, ScenarioResult>;
  onSaveResult: (result: ScenarioResult) => void;
}

export const ScenarioAnalysisView: React.FC<ScenarioAnalysisViewProps> = ({
  results,
  onSaveResult,
}) => {
  const [selectedId, setSelectedId] = useState<string>(SCENARIO_CASES[0].id);
  const [draftSelections, setDraftSelections] = useState<
    Record<string, Record<string, string>>
  >(() => {
    const initial: Record<string, Record<string, string>> = {};
    Object.values(results).forEach((res) => {
      initial[res.scenarioId] = res.selectedOptionIds;
    });
    return initial;
  });

  const activeCase =
    SCENARIO_CASES.find((c) => c.id === selectedId) || SCENARIO_CASES[0];
  const currentSelections = draftSelections[activeCase.id] || {};
  const savedResult = results[activeCase.id];

  const allStepsAnswered = activeCase.steps.every(
    (step) => Boolean(currentSelections[step.id])
  );

  const handleSelectOption = (stepId: string, optionId: string) => {
    const step = activeCase.steps.find((s) => s.id === stepId);
    const chosenOption = step?.options.find((o) => o.id === optionId);
    if (chosenOption) {
      if (chosenOption.isOptimal) {
        soundFX.playCorrect();
      } else {
        soundFX.playWrong();
      }
    }

    const nextCaseSelections = {
      ...currentSelections,
      [stepId]: optionId,
    };

    setDraftSelections((prev) => ({
      ...prev,
      [activeCase.id]: nextCaseSelections,
    }));

    // Auto-save result once all steps in the case have been answered
    const isComplete = activeCase.steps.every((s) => Boolean(nextCaseSelections[s.id]));
    if (isComplete) {
      let earned = 0;
      let max = 0;
      activeCase.steps.forEach((s) => {
        const stepMax = Math.max(...s.options.map((o) => o.points));
        max += stepMax;
        const chosen = s.options.find((o) => o.id === nextCaseSelections[s.id]);
        if (chosen) earned += chosen.points;
      });

      onSaveResult({
        scenarioId: activeCase.id,
        completedAt: new Date().toLocaleString('zh-TW', {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
        earnedPoints: earned,
        maxPoints: max,
        selectedOptionIds: nextCaseSelections,
      });
    }
  };

  const handleResetCase = () => {
    setDraftSelections((prev) => ({
      ...prev,
      [activeCase.id]: {},
    }));
  };

  const completedCount = Object.keys(results).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">食安實務情境分析</h1>
          <p className="text-sm text-slate-500 mt-1">
            模擬品管專員、研發顧問、衛生稽查員與飯店專責人員角色，逐題做出專業判斷
          </p>
        </div>
        <div className="text-sm text-slate-600 shrink-0">
          已完成案例：
          <span className="font-mono-tabular font-bold text-[#0F766E] ml-1">
            {completedCount} / {SCENARIO_CASES.length}
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Case Selector List (4 cols) */}
        <aside className="lg:col-span-4 space-y-2.5">
          {SCENARIO_CASES.map((sc, idx) => {
            const isSelected = sc.id === activeCase.id;
            const res = results[sc.id];
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  soundFX.playClick();
                  setSelectedId(sc.id);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-white border-[#0F766E] ring-1 ring-[#0F766E]'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    0{idx + 1}. {UNIT_SHORT_LABELS[sc.unit]}
                  </span>
                  {res ? (
                    <span className="font-mono-tabular font-semibold text-[#059669]">
                      {res.earnedPoints}/{res.maxPoints} 分
                    </span>
                  ) : (
                    <span>尚未完成</span>
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900 leading-snug">
                  {sc.title}
                </div>
                <div className="text-xs text-slate-500">擔任角色：{sc.role}</div>
              </button>
            );
          })}
        </aside>

        {/* Right Case Interactive Stage (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{activeCase.sectionRef}</span>
                <span aria-hidden="true">·</span>
                <span>角色：{activeCase.role}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">{activeCase.title}</h2>
            </div>

            {savedResult && (
              <div className="flex items-center gap-3 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-[#059669] border border-emerald-200 font-mono-tabular">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    得分 {savedResult.earnedPoints} / {savedResult.maxPoints}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleResetCase}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重做</span>
                </button>
              </div>
            )}
          </div>

          {/* Case Background & Key Data */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">情境背景描述</div>
              <p className="text-sm text-slate-800 leading-relaxed">{activeCase.background}</p>
            </div>

            <div className="pt-3 border-t border-slate-200/80 space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">現場關鍵線索與法規數據</div>
              <ul className="space-y-1 text-xs sm:text-sm text-slate-600">
                {activeCase.keyDataPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#0F766E] font-bold">·</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Decision Steps */}
          <div className="space-y-6">
            {activeCase.steps.map((step, sIdx) => {
              const chosenId = currentSelections[step.id];
              const chosenOption = step.options.find((o) => o.id === chosenId);

              return (
                <div
                  key={step.id}
                  className="border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[#0F766E]">
                      決策步驟 {sIdx + 1} · {step.contextNote}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {step.prompt}
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {step.options.map((opt) => {
                      const isPicked = chosenId === opt.id;
                      let optionStyle =
                        'border-slate-200 bg-white hover:bg-slate-50 text-slate-700';

                      if (isPicked) {
                        optionStyle = opt.isOptimal
                          ? 'border-[#059669] bg-emerald-50/70 text-slate-900'
                          : 'border-[#DC2626] bg-red-50/70 text-slate-900';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(step.id, opt.id)}
                          className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${optionStyle}`}
                        >
                          <ChevronRight className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                          <span className="text-sm leading-relaxed">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Immediate Feedback */}
                  {chosenOption && (
                    <div
                      className={`p-4 rounded-lg border text-xs sm:text-sm leading-relaxed flex items-start gap-2.5 ${
                        chosenOption.isOptimal
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-red-50 border-red-200 text-red-950'
                      }`}
                    >
                      {chosenOption.isOptimal ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#059669]" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
                      )}
                      <div>
                        <div className="font-semibold mb-0.5">
                          {chosenOption.isOptimal
                            ? `專家評析：最佳決策（+${chosenOption.points} 分）`
                            : '專家評析：決策需修正（0 分）'}
                        </div>
                        <p>{chosenOption.feedback}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Summary Takeaway when all steps answered */}
          {allStepsAnswered && (
            <div className="bg-slate-900 text-slate-100 rounded-xl p-5 space-y-1.5">
              <div className="text-xs font-semibold text-teal-400">本案核心學習總結</div>
              <p className="text-sm leading-relaxed">{activeCase.summaryLesson}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

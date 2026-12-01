import React, { useRef, useState } from 'react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { FLASHCARDS, QUIZ_QUESTIONS, SCENARIO_CASES } from '../data/curriculumData';
import {
  LearningProgressState,
  StudentProfile,
  UNIT_SHORT_LABELS,
  UnitId,
} from '../types/learning';
import { soundFX } from '../utils/soundEffects';

interface ReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: LearningProgressState;
  onUpdateProfile: (profile: StudentProfile) => void;
}

export const ReportExportModal: React.FC<ReportExportModalProps> = ({
  isOpen,
  onClose,
  progress,
  onUpdateProfile,
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!isOpen) return null;

  const { studentProfile, flashcardStatus, quizAttempts, scenarioResults } = progress;

  const masteredCards = FLASHCARDS.filter((c) => flashcardStatus[c.id] === 'mastered');
  const reviewCards = FLASHCARDS.filter((c) => flashcardStatus[c.id] === 'review');
  const flashcardPct = Math.round((masteredCards.length / FLASHCARDS.length) * 100);

  const latestQuiz = quizAttempts[0] || null;
  const bestQuizScore =
    quizAttempts.length > 0
      ? Math.max(...quizAttempts.map((a) => a.scorePercent))
      : null;

  const completedScenarios = SCENARIO_CASES.filter((sc) =>
    Boolean(scenarioResults[sc.id])
  );
  const totalScenarioEarned = completedScenarios.reduce(
    (sum, sc) => sum + (scenarioResults[sc.id]?.earnedPoints || 0),
    0
  );
  const totalScenarioMax = SCENARIO_CASES.length * 100;

  const wrongQuestionsFromLatest = latestQuiz
    ? latestQuiz.wrongQuestionIds
        .map((id) => QUIZ_QUESTIONS.find((q) => q.id === id))
        .filter((q): q is (typeof QUIZ_QUESTIONS)[number] => Boolean(q))
    : [];

  const todayFormatted = new Date().toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    setExportError(null);

    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const printableWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * printableWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, 'PNG', margin, position, printableWidth, imgHeight);
      heightLeft -= pageHeight - margin * 2;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, position, printableWidth, imgHeight);
        heightLeft -= pageHeight - margin * 2;
      }

      const safeName = (studentProfile.name || '研習學員').trim().replace(/\s+/g, '_');
      pdf.save(`食安第七章學習報告_${safeName}.pdf`);
      soundFX.playSuccess();
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `PDF 產生失敗：${err.message}。您也可以使用「列印 / 另存 PDF」按鈕。`
          : 'PDF 產生失敗，請嘗試使用「列印 / 另存 PDF」功能。'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs overflow-y-auto p-4 sm:p-6 flex justify-center items-start"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-4">
        {/* Modal Control Header (no-print) */}
        <div className="no-print px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="report-modal-title" className="text-lg font-bold text-slate-900">
              學習成果報告預覽與 PDF 輸出
            </h2>
            <p className="text-xs text-slate-500">
              填寫學員資料與學習心得後，即可一鍵匯出為 A4 學習報告書（PDF）
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>瀏覽器列印</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isExporting ? '正在生成 PDF...' : '下載 PDF 學習報告'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉報告視窗"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Editable Student Info Form (no-print) */}
        <div className="no-print px-6 py-5 bg-white border-b border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="report-student-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              學員姓名
            </label>
            <input
              id="report-student-name"
              type="text"
              placeholder="例如：王小明"
              value={studentProfile.name}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, name: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div>
            <label
              htmlFor="report-student-id"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              學號 / 班級
            </label>
            <input
              id="report-student-id"
              type="text"
              placeholder="例如：B11203045 · 食品衛生甲班"
              value={studentProfile.studentId}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, studentId: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div>
            <label
              htmlFor="report-course"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              課程名稱
            </label>
            <input
              id="report-course"
              type="text"
              placeholder="例如：食品安全與衛生管理"
              value={studentProfile.course}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, course: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div className="md:col-span-3">
            <label
              htmlFor="report-reflection"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              研習心得與反思筆記（將印製於報告末段）
            </label>
            <textarea
              id="report-reflection"
              rows={2}
              placeholder="記錄本章對微生物指標菌、防腐劑毒性迷思或 HACCP 管制制度的心得..."
              value={studentProfile.reflection}
              onChange={(e) =>
                onUpdateProfile({ ...studentProfile, reflection: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          {exportError && (
            <div className="md:col-span-3 p-3 text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg">
              {exportError}
            </div>
          )}
        </div>

        {/* Printable A4 Report Preview Container */}
        <div className="bg-slate-100 p-4 sm:p-8 overflow-x-auto">
          <div
            ref={reportRef}
            className="print-only-area max-w-[794px] mx-auto bg-white border border-slate-200 p-8 sm:p-10 space-y-7 text-slate-900"
          >
            {/* Report Title Header */}
            <div className="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#0F766E] tracking-wide">
                  Chapter 7 細菌及防腐劑不是我們想像中的那麼壞
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mt-1">
                  食品安全與衛生管理 · 學習成果報告書
                </h1>
              </div>
              <div className="text-xs text-slate-600 space-y-0.5 sm:text-right font-mono-tabular">
                <div>產出日期：{todayFormatted}</div>
                <div>教材範圍：CH07-1 ~ CH07-3</div>
              </div>
            </div>

            {/* Student Metadata Grid */}
            <div className="grid grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
              <div>
                <span className="text-slate-500">學員姓名：</span>
                <span className="font-semibold text-slate-900">
                  {studentProfile.name || '未填寫'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">學號／班級：</span>
                <span className="font-semibold text-slate-900">
                  {studentProfile.studentId || '未填寫'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">修課科目：</span>
                <span className="font-semibold text-slate-900">
                  {studentProfile.course || '食品安全與衛生管理'}
                </span>
              </div>
            </div>

            {/* Section 1: Summary Metrics */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                一、學習成效量化總覽
              </h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500">字卡概念熟記率</div>
                  <div className="mt-1 text-2xl font-bold text-[#0F766E] font-mono-tabular">
                    {flashcardPct}%
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono-tabular">
                    已熟記 {masteredCards.length} / {FLASHCARDS.length} 張 · 待複習{' '}
                    {reviewCards.length} 張
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500">模擬測驗成績</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 font-mono-tabular">
                    {bestQuizScore !== null ? `${bestQuizScore} 分` : '尚未測驗'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono-tabular">
                    累計作答 {quizAttempts.length} 次
                    {latestQuiz ? ` · 最近 ${latestQuiz.scorePercent} 分` : ''}
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4">
                  <div className="text-xs text-slate-500">實務情境分析評核</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 font-mono-tabular">
                    {totalScenarioEarned} / {totalScenarioMax}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono-tabular">
                    已完成 {completedScenarios.length} / {SCENARIO_CASES.length} 則案例
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Unit Mastery Breakdown (from latest quiz if available) */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                二、三大主題學習單元達成分析
              </h2>
              <div className="space-y-2.5">
                {([UnitId.Microbiology, UnitId.Preservatives, UnitId.HACCP] as UnitId[]).map(
                  (unit) => {
                    const unitCards = FLASHCARDS.filter((c) => c.unit === unit);
                    const unitMastered = unitCards.filter(
                      (c) => flashcardStatus[c.id] === 'mastered'
                    ).length;
                    const cardPct = Math.round((unitMastered / unitCards.length) * 100);
                    const quizUnit = latestQuiz?.unitBreakdown[unit];
                    const quizPct =
                      quizUnit && quizUnit.total > 0
                        ? Math.round((quizUnit.correct / quizUnit.total) * 100)
                        : null;

                    return (
                      <div
                        key={unit}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="font-semibold text-slate-900">
                          {UNIT_SHORT_LABELS[unit]}
                        </div>
                        <div className="flex items-center gap-4 font-mono-tabular text-slate-600">
                          <span>
                            字卡熟記：{unitMastered}/{unitCards.length} ({cardPct}%)
                          </span>
                          <span>
                            最近測驗：
                            {quizPct !== null
                              ? `${quizUnit?.correct}/${quizUnit?.total} (${quizPct}%)`
                              : '尚無紀錄'}
                          </span>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {/* Section 3: Flashcards needing review */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                三、待加強複習核心概念清單
              </h2>
              {reviewCards.length === 0 ? (
                <p className="text-xs text-slate-500 py-1">
                  目前無標記「需複習」的字卡。建議善用字卡功能標記易混淆概念，系統將自動彙整至此清單。
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {reviewCards.map((c) => (
                    <li
                      key={c.id}
                      className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 space-y-1"
                    >
                      <div className="font-semibold text-slate-900">
                        {c.term}（{c.sectionRef}）
                      </div>
                      <div className="text-slate-700">{c.keyTakeaway}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Section 4: Wrong Questions Review */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                四、最近一次模擬測驗錯題診斷
              </h2>
              {!latestQuiz ? (
                <p className="text-xs text-slate-500 py-1">
                  尚未完成模擬測驗。完成一次測驗後，錯題與詳細法規解析將自動收錄於此。
                </p>
              ) : wrongQuestionsFromLatest.length === 0 ? (
                <p className="text-xs text-[#059669] font-medium py-1">
                  最近一次測驗（{latestQuiz.modeLabel}）全數答對，滿分 100 分！
                </p>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {wrongQuestionsFromLatest.map((q) => (
                    <div
                      key={q.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-1"
                    >
                      <div className="font-semibold text-slate-900">
                        [{q.sectionRef}] {q.question}
                      </div>
                      <div className="text-[#059669] font-medium">
                        正確解答：{q.options[q.correctIndex]}
                      </div>
                      <div className="text-slate-600">{q.explanation}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section 5: Scenario Results */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                五、實務情境分析評核紀錄
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {SCENARIO_CASES.map((sc) => {
                  const res = scenarioResults[sc.id];
                  return (
                    <div
                      key={sc.id}
                      className="p-3 rounded-lg border border-slate-200 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 truncate">
                          {sc.title}
                        </span>
                        <span className="font-mono-tabular font-bold text-[#0F766E] shrink-0">
                          {res ? `${res.earnedPoints}/${res.maxPoints}` : '未完成'}
                        </span>
                      </div>
                      <div className="text-slate-500">{sc.summaryLesson}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section 6: Personal Reflection */}
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                六、學員研習心得與總結
              </h2>
              <div className="min-h-[64px] p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {studentProfile.reflection.trim()
                  ? studentProfile.reflection
                  : '（尚未填寫個人心得筆記。可於上方表單輸入後再輸出 PDF。）'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

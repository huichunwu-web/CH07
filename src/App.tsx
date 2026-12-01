/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ActiveTab, Header } from './components/Header';
import { InteractiveSimulations } from './components/InteractiveSimulations';
import { FlashcardsView } from './components/FlashcardsView';
import { QuizView } from './components/QuizView';
import { ScenarioAnalysisView } from './components/ScenarioAnalysisView';
import { ReportExportModal } from './components/ReportExportModal';
import { soundFX } from './utils/soundEffects';
import {
  FlashcardStatus,
  LearningProgressState,
  QuizAttemptRecord,
  ScenarioResult,
  StudentProfile,
} from './types/learning';

const STORAGE_KEY = 'food-safety-ch07-progress-v1';

const DEFAULT_PROGRESS: LearningProgressState = {
  flashcardStatus: {},
  quizAttempts: [],
  scenarioResults: {},
  studentProfile: {
    name: '',
    studentId: '',
    course: '食品安全與衛生管理',
    reflection: '',
  },
};

function loadInitialProgress(): LearningProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgressState>;
    return {
      flashcardStatus: parsed.flashcardStatus || {},
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      scenarioResults: parsed.scenarioResults || {},
      studentProfile: {
        ...DEFAULT_PROGRESS.studentProfile,
        ...(parsed.studentProfile || {}),
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('models');
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundFX.isMuted());
  const [progress, setProgress] = useState<LearningProgressState>(loadInitialProgress);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    soundFX.setMuted(nextMuted);
    setIsMuted(nextMuted);
    if (!nextMuted) {
      soundFX.playClick();
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    soundFX.playClick();
    setActiveTab(tab);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [progress]);

  const handleUpdateFlashcardStatus = (cardId: string, status: FlashcardStatus) => {
    setProgress((prev) => ({
      ...prev,
      flashcardStatus: {
        ...prev.flashcardStatus,
        [cardId]: status,
      },
    }));
  };

  const handleResetFlashcards = () => {
    setProgress((prev) => ({
      ...prev,
      flashcardStatus: {},
    }));
  };

  const handleRecordQuizAttempt = (attempt: QuizAttemptRecord) => {
    setProgress((prev) => ({
      ...prev,
      quizAttempts: [attempt, ...prev.quizAttempts].slice(0, 20),
    }));
  };

  const handleSaveScenarioResult = (result: ScenarioResult) => {
    setProgress((prev) => ({
      ...prev,
      scenarioResults: {
        ...prev.scenarioResults,
        [result.scenarioId]: result,
      },
    }));
  };

  const handleUpdateProfile = (studentProfile: StudentProfile) => {
    setProgress((prev) => ({
      ...prev,
      studentProfile,
    }));
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenReport={() => {
          soundFX.playClick();
          setIsReportOpen(true);
        }}
      />

      <main className="no-print flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={!isMuted}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                <span>音效：靜音</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>音效：開啟</span>
              </>
            )}
          </button>
        </div>

        {activeTab === 'models' && (
          <InteractiveSimulations
            progress={progress}
            onJumpToTab={(tab) => handleSelectTab(tab)}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            statusMap={progress.flashcardStatus}
            onUpdateStatus={handleUpdateFlashcardStatus}
            onResetAll={handleResetFlashcards}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            attempts={progress.quizAttempts}
            onRecordAttempt={handleRecordQuizAttempt}
          />
        )}

        {activeTab === 'scenarios' && (
          <ScenarioAnalysisView
            results={progress.scenarioResults}
            onSaveResult={handleSaveScenarioResult}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-6 mt-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            教材依據：Chapter 7《細菌及防腐劑不是我們想像中的那麼壞》（CH07-1 ~ CH07-3）
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsReportOpen(true)}
              className="text-[#0F766E] font-medium hover:underline cursor-pointer"
            >
              檢視並匯出學習報告 (PDF)
            </button>
          </div>
        </div>
      </footer>

      <ReportExportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        progress={progress}
        onUpdateProfile={handleUpdateProfile}
      />
    </div>
  );
}

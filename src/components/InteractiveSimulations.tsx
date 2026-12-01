import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { LearningProgressState, UnitId } from '../types/learning';
import { FLASHCARDS, SCENARIO_CASES } from '../data/curriculumData';
import { soundFX } from '../utils/soundEffects';

type SimulationModelId = 'ecoli' | 'toxicity' | 'ccp';

interface InteractiveSimulationsProps {
  progress: LearningProgressState;
  onJumpToTab: (tab: 'flashcards' | 'quiz' | 'scenarios') => void;
}

const ECOLI_MILESTONES = [
  { hour: 0, count: 1, divisions: 0 },
  { hour: 1, count: 8, divisions: 3 },
  { hour: 2, count: 64, divisions: 6 },
  { hour: 3, count: 512, divisions: 9 },
  { hour: 4, count: 4096, divisions: 12 },
  { hour: 5, count: 32768, divisions: 15 },
  { hour: 6, count: 262144, divisions: 18 },
];

type ChemicalSeries = 'alcohols' | 'acids' | 'butenedioic' | 'preservatives';

interface ChemicalItem {
  id: string;
  name: string;
  formulaOrNote: string;
  molecularSize: string;
  toxicityRank: number; // 1 = highest
  toxicityLabel: string;
  legalCategory: string;
  statusLevel: 'danger' | 'warning' | 'safe';
  detail: string;
}

const CHEMICAL_SERIES_DATA: Record<
  ChemicalSeries,
  { title: string; ruleSummary: string; items: ChemicalItem[] }
> = {
  alcohols: {
    title: '醇類分子量與毒性階梯（假酒 vs 真酒）',
    ruleSummary: '極性物質通常「分子量越小越毒」。假酒為甲醇，真酒為乙醇，毒性：甲醇 > 乙醇 > 丙醇 > 丁醇 > 戊醇。',
    items: [
      {
        id: 'alc-1',
        name: '甲醇（假酒）',
        formulaOrNote: 'CH₃OH · 碳數 1',
        molecularSize: '最小分子量（32 g/mol）',
        toxicityRank: 1,
        toxicityLabel: '毒性最高',
        legalCategory: '工業溶劑／嚴禁食用',
        statusLevel: 'danger',
        detail: '假酒事件元兇，極易穿透生物體並代謝為毒性極高的甲酸，導致失明甚至死亡。',
      },
      {
        id: 'alc-2',
        name: '乙醇（真酒）',
        formulaOrNote: 'C₂H₅OH · 碳數 2',
        molecularSize: '較小分子量（46 g/mol）',
        toxicityRank: 2,
        toxicityLabel: '具醉酒／肝臟代謝負荷',
        legalCategory: '合法酒類成分',
        statusLevel: 'warning',
        detail: '真酒主要成分，毒性低於甲醇，但仍需經肝臟代謝，過量攝取仍有害健康。',
      },
      {
        id: 'alc-3',
        name: '丙醇 → 丁醇 → 戊醇',
        formulaOrNote: 'C₃ ~ C₅ · 碳鏈遞增',
        molecularSize: '分子量逐漸增大',
        toxicityRank: 3,
        toxicityLabel: '隨分子量增加而遞減',
        legalCategory: '高碳鏈醇類',
        statusLevel: 'safe',
        detail: '在同系醇類極性物質中，隨著碳鏈增長與分子量上升，急性毒性趨勢逐漸下降。',
      },
    ],
  },
  acids: {
    title: '有機酸分子量毒性與「乙酸 vs 丙酸」悖論',
    ruleSummary: '酸類毒性：甲酸 > 乙酸 > 丙酸 > 丁酸 > 戊酸。證明「防腐劑（丙酸）不一定比可無限量使用的調味劑（乙酸）毒」。',
    items: [
      {
        id: 'acid-1',
        name: '甲酸（蟻酸）',
        formulaOrNote: 'HCOOH · 碳數 1',
        molecularSize: '分子量最小（46 g/mol）',
        toxicityRank: 1,
        toxicityLabel: '毒性最強',
        legalCategory: '強刺激性有機酸',
        statusLevel: 'danger',
        detail: '分子量最小的羧酸，腐蝕性與毒性最高。',
      },
      {
        id: 'acid-2',
        name: '乙酸（醋酸 / 冰醋酸）',
        formulaOrNote: 'CH₃COOH · 碳數 2',
        molecularSize: '分子量次小（60 g/mol）',
        toxicityRank: 2,
        toxicityLabel: '毒性大於丙酸',
        legalCategory: '調味劑（可無限量使用）',
        statusLevel: 'warning',
        detail: '冰醋酸具較大毒性；日常發酵食用醋濃度低於 5% 且含多種有機酸具緩衝性，毒性遠低於冰醋酸。',
      },
      {
        id: 'acid-3',
        name: '丙酸（例：麵包丙酸鈣）',
        formulaOrNote: 'C₂H₅COOH · 碳數 3',
        molecularSize: '分子量較乙酸大（74 g/mol）',
        toxicityRank: 3,
        toxicityLabel: '毒性微弱',
        legalCategory: '防腐劑（限量使用）',
        statusLevel: 'safe',
        detail: '雖然在法規上被歸類為「防腐劑」而限量使用，但其化學毒性其實小於可無限量使用的乙酸！',
      },
      {
        id: 'acid-4',
        name: '丁酸 / 戊酸',
        formulaOrNote: 'C₄ ~ C₅ · 碳數 4~5',
        molecularSize: '分子量較大',
        toxicityRank: 4,
        toxicityLabel: '毒性已弱很多',
        legalCategory: '香料／食品成分',
        statusLevel: 'safe',
        detail: '酸到了丁酸之後，毒性已經弱了很多。',
      },
    ],
  },
  butenedioic: {
    title: '順丁烯二酸 vs 反丁烯二酸（毒澱粉事件）',
    ruleSummary: '一般反式結構較安定、毒性較大；但丁烯二酸是例外：「順丁烯二酸毒性 > 反丁烯二酸」，惟反丁烯二酸在法規上卻不限量。',
    items: [
      {
        id: 'but-1',
        name: '順丁烯二酸（Maleic acid）',
        formulaOrNote: '順式結構 · 加熱脫水變酸酐環氧化物',
        molecularSize: '毒澱粉化製澱粉主因',
        toxicityRank: 1,
        toxicityLabel: '毒性極大（> 反式）',
        legalCategory: '列為毒性物質，全面禁用',
        statusLevel: 'danger',
        detail: '順丁烯二酸酐加熱脫水後變成環氧化學物，具較大毒性（腎毒性），全世界皆未列為食品添加物。',
      },
      {
        id: 'but-2',
        name: '反丁烯二酸（Fumaric acid）',
        formulaOrNote: '對稱反式結構 · 最小分子量反式脂肪酸',
        molecularSize: '穩定性好、作用力持久',
        toxicityRank: 2,
        toxicityLabel: '毒性與防腐力強於己二烯酸',
        legalCategory: '列為調味劑，不限量使用',
        statusLevel: 'warning',
        detail: '容易製造、價錢不貴，且因被歸類為「調味劑」不限量使用，於是常被食品工業大量用來替代防腐劑。',
      },
    ],
  },
  preservatives: {
    title: '防腐劑三級毒性分類與日常建議',
    ruleSummary: '選購與廠商應用指標：應優先使用第一類微弱毒性防腐劑，減少苯甲酸，並盡量避免結構類似塑化劑的 Paraben。',
    items: [
      {
        id: 'pres-1',
        name: '第一類：丙酸、己二烯酸',
        formulaOrNote: '常用於麵包、糕餅',
        molecularSize: '毒性微弱',
        toxicityRank: 3,
        toxicityLabel: '建議廠商多用（低風險）',
        legalCategory: '合法限量防腐劑',
        statusLevel: 'safe',
        detail: '相對溫和且易代謝，若烘焙產品需抑制黴菌，優先選用此類比標榜「不含防腐劑」卻亂加複方更安全。',
      },
      {
        id: 'pres-2',
        name: '第二類：苯甲酸、去水醋酸',
        formulaOrNote: '豆干限 0.6 g/kg · 豆腐不得檢出',
        molecularSize: '毒性較大',
        toxicityRank: 2,
        toxicityLabel: '建議少用（需嚴控限量）',
        legalCategory: '限量防腐劑（部分品項禁用）',
        statusLevel: 'warning',
        detail: '市場抽驗常見豆干苯甲酸超標（如 1.71 g/kg）或調味粉／豆腐違規檢出。',
      },
      {
        id: 'pres-3',
        name: '第三類：對羥苯甲酸乙酯（Paraben）',
        formulaOrNote: '化學結構與塑化劑極相似（含丁酯）',
        molecularSize: '毒性最大',
        toxicityRank: 1,
        toxicityLabel: '最好不要用（高風險）',
        legalCategory: '高關注防腐劑（常見於部分醬油標籤）',
        statusLevel: 'danger',
        detail: '對羥苯甲酸酯類結構與塑化劑（鄰苯二甲酸酯）非常相似，教材明確建議最好不要使用。',
      },
    ],
  },
};

interface CcpStepData {
  id: string;
  stepNumber: string;
  name: string;
  hazard: string;
  q1: { answer: '是' | '否'; reason: string };
  q2: { answer: '是' | '否'; reason: string };
  q3: { answer: '是' | '否'; reason: string };
  q4: { answer: '是' | '否'; reason: string };
  isCcp: boolean;
  controlMeasure: string;
  correctiveAction: string;
}

const CCP_STEPS_DATA: CcpStepData[] = [
  {
    id: 'step-4',
    stepNumber: '步驟 4*',
    name: '鳳梨分切',
    hazard: '生物性：病原菌汙染（刀具、砧板交叉汙染）',
    q1: { answer: '是', reason: '已訂定刀具與砧板清潔消毒預防措施。' },
    q2: { answer: '否', reason: '分切步驟本身無法完全消除水果表面殘留菌。' },
    q3: { answer: '是', reason: '若刀具砧板不潔，交叉汙染會使病原菌超過容許水準。' },
    q4: { answer: '否', reason: '鳳梨分切後「不再經過油炸加熱」，直接鋪盤供應，無後續殺菌步驟！' },
    isCcp: true,
    controlMeasure: '每餐期目視檢查刀具、砧板清潔度（二廚負責）。',
    correctiveAction: '發現未潔立即再清洗並重新消毒器具。',
  },
  {
    id: 'step-5',
    stepNumber: '步驟 5*',
    name: '明蝦驗收',
    hazard: '生物性：腸炎弧菌汙染',
    q1: { answer: '是', reason: '向合格廠商購買並索取微生物檢驗合格證明。' },
    q2: { answer: '是', reason: '驗收檢驗把關可直接篩除帶菌原料（依判定樹 Q2=是 直接進入 CCP）。' },
    q3: { answer: '是', reason: '存在於水域中的腸炎弧菌會導致嚴重食品中毒。' },
    q4: { answer: '否', reason: '源頭帶入高風險病原菌，須於驗收端即時攔截。' },
    isCcp: true,
    controlMeasure: '每批驗收核對廠商微生物檢驗合格證明（副主廚負責）。',
    correctiveAction: '1. 立即退貨拒收；2. 評估更換合格供應商。',
  },
  {
    id: 'step-6',
    stepNumber: '步驟 6*',
    name: '明蝦冷藏儲存',
    hazard: '生物性：溫度偏高導致細菌大量增殖',
    q1: { answer: '是', reason: '具備冷藏設備與定期溫度記錄制度。' },
    q2: { answer: '否', reason: '冷藏僅抑制生長，無法完全殺滅既有細菌。' },
    q3: { answer: '是', reason: '若失溫導致菌數暴增或產生毒素，將超過容許水準。' },
    q4: { answer: '否', reason: '過高菌量或毒素在後續油炸未必能完全消除至安全水準。' },
    isCcp: true,
    controlMeasure: '嚴格監控冷藏溫度符合低溫規範（7°C 以下）。',
    correctiveAction: '檢修冷凍冷藏設備，確認品溫異常時報廢食材。',
  },
  {
    id: 'step-18',
    stepNumber: '步驟 18',
    name: '蝦仁沾炸粉',
    hazard: '顯著危害：無（常溫短時操作）',
    q1: { answer: '是', reason: '人員手部衛生與器具清潔屬於基礎 PRP 管理。' },
    q2: { answer: '否', reason: '沾粉非殺菌步驟。' },
    q3: { answer: '否', reason: '在正常作業時間內不會演變至不可接受水準。' },
    q4: { answer: '是', reason: '緊接著即為高溫「油炸（19*）」步驟可殺滅病原菌。' },
    isCcp: false,
    controlMeasure: '依 GHP／PRP 人員衛生與作業環境管理即可。',
    correctiveAction: '維持標準操作流程，避免長時間暴露室溫。',
  },
  {
    id: 'step-19',
    stepNumber: '步驟 19*',
    name: '油炸',
    hazard: '生物性：病原菌殘存',
    q1: { answer: '是', reason: '設定中心溫度達 85°C 以上之加熱殺菌程序。' },
    q2: { answer: '是', reason: '85°C 以上高溫油炸可直接將病原菌消除或降至可接受程度（Q2=是 → CCP）。' },
    q3: { answer: '是', reason: '若加熱不足，病原菌將直接殘留於即食成品。' },
    q4: { answer: '否', reason: '油炸後僅剩盛盤步驟，無任何後續加熱殺菌程序！' },
    isCcp: true,
    controlMeasure: '每批以探針溫度計測量中心溫度須達 85°C 以上（溫度計每半年校正）。',
    correctiveAction: '中心溫度未達 85°C 時，立即持續加熱至 85°C 以上。',
  },
];

export const InteractiveSimulations: React.FC<InteractiveSimulationsProps> = ({
  progress,
  onJumpToTab,
}) => {
  const [activeModel, setActiveModel] = useState<SimulationModelId>('ecoli');

  // Model A state: E. coli hours (0 to 6)
  const [hours, setHours] = useState<number>(3);

  // Model B state: Chemical series & selected compound
  const [series, setSeries] = useState<ChemicalSeries>('acids');
  const [selectedChemId, setSelectedChemId] = useState<string>('acid-2');

  // Model C state: CCP interactive tester
  const [selectedStepId, setSelectedStepId] = useState<string>('step-4');
  const [revealedQuestions, setRevealedQuestions] = useState<number>(4);

  const ecoliCount = Math.pow(2, Math.round(hours * 3));
  const divisions = Math.round(hours * 3);

  const getEcoliRisk = (count: number) => {
    if (count <= 8) {
      return {
        label: '安全可控（初發期）',
        toneClass: 'text-[#059669] bg-emerald-50 border-emerald-200',
        icon: <CheckCircle2 className="w-4 h-4 shrink-0 text-[#059669]" />,
      };
    }
    if (count <= 512) {
      return {
        label: '風險警示（對數增殖）',
        toneClass: 'text-[#D97706] bg-amber-50 border-amber-200',
        icon: <AlertTriangle className="w-4 h-4 shrink-0 text-[#D97706]" />,
      };
    }
    return {
      label: '嚴重超標（指數爆發）',
      toneClass: 'text-[#DC2626] bg-red-50 border-red-200',
      icon: <ShieldAlert className="w-4 h-4 shrink-0 text-[#DC2626]" />,
    };
  };

  const ecoliRisk = getEcoliRisk(ecoliCount);
  const currentSeries = CHEMICAL_SERIES_DATA[series];
  const selectedChem =
    currentSeries.items.find((item) => item.id === selectedChemId) || currentSeries.items[0];
  const currentCcpStep =
    CCP_STEPS_DATA.find((step) => step.id === selectedStepId) || CCP_STEPS_DATA[0];

  // Progress metrics for top summary strip
  const masteredCount = Object.values(progress.flashcardStatus).filter(
    (s) => s === 'mastered'
  ).length;
  const bestQuizScore =
    progress.quizAttempts.length > 0
      ? Math.max(...progress.quizAttempts.map((a) => a.scorePercent))
      : null;
  const completedScenarios = Object.keys(progress.scenarioResults).length;

  const handleSelectSeries = (nextSeries: ChemicalSeries) => {
    soundFX.playClick();
    setSeries(nextSeries);
    setSelectedChemId(CHEMICAL_SERIES_DATA[nextSeries].items[0].id);
  };

  const handleSelectCcpStep = (stepId: string) => {
    soundFX.playClick();
    setSelectedStepId(stepId);
    setRevealedQuestions(1);
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner & Quick Progress Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>Chapter 7 教材研習</span>
              <span aria-hidden="true">·</span>
              <span>食品衛生指標菌</span>
              <span aria-hidden="true">·</span>
              <span>防腐劑毒理學</span>
              <span aria-hidden="true">·</span>
              <span>HACCP 實務</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              細菌及防腐劑不是我們想像中的那麼壞
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              結合微生物指標判讀、化學分子量與防腐劑毒理光譜、以及鳳梨蝦球 HACCP 重要管制點判定樹，協助您系統化掌握急性與慢性食品安全衛生管理核心。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onJumpToTab('flashcards')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              開始字卡複習
            </button>
            <button
              type="button"
              onClick={() => onJumpToTab('quiz')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              進入模擬測驗
            </button>
          </div>
        </div>

        {/* 4-column full-width KPI strip */}
        <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onJumpToTab('flashcards')}
            className="text-left p-3.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <div className="text-xs text-slate-500">學習字卡熟記進度</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-tabular">
              {masteredCount} / {FLASHCARDS.length}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onJumpToTab('quiz')}
            className="text-left p-3.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <div className="text-xs text-slate-500">模擬測驗最佳成績</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-tabular">
              {bestQuizScore !== null ? `${bestQuizScore} 分` : '尚未作答'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onJumpToTab('scenarios')}
            className="text-left p-3.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <div className="text-xs text-slate-500">情境案例分析完成</div>
            <div className="mt-1 text-xl font-bold text-slate-900 font-mono-tabular">
              {completedScenarios} / {SCENARIO_CASES.length}
            </div>
          </button>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500">PRPS 管理任務貢獻度</div>
            <div className="mt-1 text-xl font-bold text-[#0F766E] font-mono-tabular">
              99% 基礎防線
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Scientific Sandbox */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">互動式核心原理實驗室</h2>
            <p className="text-sm text-slate-500">
              透過即時參數操控與邏輯驗證，直觀理解第七章三大核心科學模型
            </p>
          </div>

          {/* Model Switcher */}
          <div
            role="tablist"
            aria-label="核心模擬模型切換"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeModel === 'ecoli'}
              onClick={() => {
                soundFX.playClick();
                setActiveModel('ecoli');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeModel === 'ecoli'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>大腸桿菌倍增模擬</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeModel === 'toxicity'}
              onClick={() => {
                soundFX.playClick();
                setActiveModel('toxicity');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeModel === 'toxicity'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>防腐劑與毒理光譜</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeModel === 'ccp'}
              onClick={() => {
                soundFX.playClick();
                setActiveModel('ccp');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeModel === 'ccp'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>CCP 判定樹實作</span>
            </button>
          </div>
        </div>

        {/* Model A: E. coli Exponential Growth */}
        {activeModel === 'ecoli' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Stage (7 cols) */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    大腸桿菌（E. coli）生殖速度與指數成長曲線
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    適宜溫度下每 20 分鐘分裂 1 次 · N(t) = 2^(3t)
                  </p>
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border ${ecoliRisk.toneClass}`}
                >
                  {ecoliRisk.icon}
                  <span>{ecoliRisk.label}</span>
                </div>
              </div>

              {/* SVG Chart */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                <svg
                  viewBox="0 0 560 220"
                  className="w-full h-52 overflow-visible"
                  role="img"
                  aria-label="大腸桿菌 0 至 6 小時指數倍增曲線圖"
                >
                  {/* Grid lines */}
                  {[0, 1, 2, 3, 4].map((step) => {
                    const y = 180 - step * 40;
                    return (
                      <g key={step}>
                        <line
                          x1="50"
                          y1={y}
                          x2="530"
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="3 3"
                        />
                        <text
                          x="42"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          {step === 0
                            ? '10⁰'
                            : step === 1
                            ? '10¹'
                            : step === 2
                            ? '10³'
                            : step === 3
                            ? '10⁴'
                            : '10⁵+'}
                        </text>
                      </g>
                    );
                  })}

                  {/* X axis labels */}
                  {ECOLI_MILESTONES.map((pt, idx) => {
                    const x = 60 + idx * 76;
                    return (
                      <text
                        key={pt.hour}
                        x={x}
                        y="202"
                        textAnchor="middle"
                        className={`text-[11px] font-mono ${
                          Math.round(hours) === pt.hour
                            ? 'fill-[#0F766E] font-bold'
                            : 'fill-slate-500'
                        }`}
                      >
                        {pt.hour}h
                      </text>
                    );
                  })}

                  {/* Log-scaled smooth polyline */}
                  <polyline
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="2.5"
                    points={ECOLI_MILESTONES.map((pt, idx) => {
                      const x = 60 + idx * 76;
                      const logVal = Math.log10(pt.count); // 0 to ~5.42
                      const y = 180 - (logVal / 5.5) * 160;
                      return `${x},${y}`;
                    }).join(' ')}
                  />

                  {/* Highlight active point */}
                  {(() => {
                    const x = 60 + (hours / 6) * (6 * 76);
                    const logVal = Math.log10(Math.max(1, ecoliCount));
                    const y = 180 - (logVal / 5.5) * 160;
                    return (
                      <g>
                        <line
                          x1={x}
                          y1="20"
                          x2={x}
                          y2="180"
                          stroke="#0F766E"
                          strokeWidth="1"
                          strokeDasharray="4 4"
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r="7"
                          fill="#FFFFFF"
                          stroke={ecoliCount > 512 ? '#DC2626' : '#0F766E'}
                          strokeWidth="3"
                        />
                        <text
                          x={Math.min(480, Math.max(90, x))}
                          y={Math.max(16, y - 14)}
                          textAnchor="middle"
                          className="fill-slate-900 text-[12px] font-mono font-semibold"
                        >
                          {ecoliCount.toLocaleString()} 隻
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </div>

              {/* Milestone table matching CH07-1 p.5 */}
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {ECOLI_MILESTONES.map((m) => {
                  const isCurrent = Math.round(hours) === m.hour;
                  return (
                    <button
                      key={m.hour}
                      type="button"
                      onClick={() => setHours(m.hour)}
                      className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="opacity-80">{m.hour} 小時</div>
                      <div className="font-mono-tabular font-semibold mt-0.5 truncate">
                        {m.count.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Control & Concept Deck (5 cols) */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200/80 rounded-lg p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="ecoli-hours-slider"
                    className="text-sm font-semibold text-slate-900"
                  >
                    置於常溫失溫時間：{hours.toFixed(1)} 小時
                  </label>
                  <button
                    type="button"
                    onClick={() => setHours(0)}
                    className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>重置</span>
                  </button>
                </div>

                <input
                  id="ecoli-hours-slider"
                  type="range"
                  min={0}
                  max={6}
                  step={1 / 3}
                  value={hours}
                  onChange={(e) => setHours(parseFloat(e.target.value))}
                  className="w-full accent-[#0F766E] cursor-pointer"
                />

                <div className="flex justify-between text-xs text-slate-500 font-mono-tabular">
                  <span>0 小時 (1)</span>
                  <span>3 小時 (512)</span>
                  <span>6 小時 (262,144)</span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <div className="text-xs text-slate-500">累計分裂次數</div>
                    <div className="text-lg font-bold text-slate-900 font-mono-tabular mt-0.5">
                      {divisions} 次
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <div className="text-xs text-slate-500">即時推估菌數</div>
                    <div className="text-lg font-bold text-[#0F766E] font-mono-tabular mt-0.5">
                      {ecoliCount.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs text-slate-700 leading-relaxed">
                <div className="font-semibold text-slate-900">教材核心判讀對照</div>
                <p>
                  • <strong className="text-slate-900">生菌數（Total Count）</strong>：中溫好氧菌總數，以 CFU 計數，代表產品品質與保存衛生；數值越高有病原菌機率越高，但「不一定」有病原菌。
                </p>
                <p>
                  • <strong className="text-slate-900">大腸桿菌（E. coli）</strong>：棲息於人畜大腸，檢出代表「糞便污染」，食品衛生標準通常為<strong className="text-[#DC2626]">陰性</strong>。
                </p>
                <p>
                  • <strong className="text-slate-900">2021 新制腸桿菌科</strong>：涵蓋沙門氏菌（Salmonella）與志賀菌（Shigella），更能有效監測食品風險。
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Model B: Chemical Toxicity & Preservatives */}
        {activeModel === 'toxicity' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Stage (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'alcohols', label: '醇類毒性（假酒 vs 真酒）' },
                    { id: 'acids', label: '有機酸（乙酸 vs 丙酸）' },
                    { id: 'butenedioic', label: '順／反丁烯二酸' },
                    { id: 'preservatives', label: '防腐劑三級分類' },
                  ] as { id: ChemicalSeries; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectSeries(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      series === tab.id
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div>
                <h3 className="text-base font-semibold text-slate-900">{currentSeries.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {currentSeries.ruleSummary}
                </p>
              </div>

              <div className="space-y-2.5">
                {currentSeries.items.map((item) => {
                  const isSelected = selectedChem.id === item.id;
                  const statusBadge =
                    item.statusLevel === 'danger'
                      ? 'text-[#DC2626] bg-red-50 border-red-200'
                      : item.statusLevel === 'warning'
                      ? 'text-[#D97706] bg-amber-50 border-amber-200'
                      : 'text-[#059669] bg-emerald-50 border-emerald-200';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedChemId(item.id)}
                      className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-slate-50 border-[#0F766E] ring-1 ring-[#0F766E]'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                            {item.formulaOrNote} · {item.molecularSize}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border ${statusBadge}`}
                        >
                          {item.toxicityLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Detail Deck (5 cols) */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200/80 rounded-lg p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="text-xs font-medium text-slate-500">選中物質毒理與法規解析</div>
                <h4 className="text-lg font-bold text-slate-900">{selectedChem.name}</h4>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between py-2 border-b border-slate-200">
                    <span className="text-slate-500">法規定位</span>
                    <span className="font-semibold text-slate-900">{selectedChem.legalCategory}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-200">
                    <span className="text-slate-500">毒性評估</span>
                    <span className="font-semibold text-slate-900">{selectedChem.toxicityLabel}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-200">
                    <span className="text-slate-500">結構特徵</span>
                    <span className="font-mono-tabular text-slate-900">
                      {selectedChem.molecularSize}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed bg-white border border-slate-200 rounded-lg p-4">
                  {selectedChem.detail}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600 leading-relaxed">
                <div className="font-semibold text-slate-900">實務避險要訣</div>
                <p>1. 防腐劑主要是「抑菌」而非「殺菌」，絕大多數添加物皆有防腐效果。</p>
                <p>2. pH 值調整劑從細菌內殺菌；二氧化氯從細菌外殺菌（氧化力強但氯味不重）。</p>
                <p>3. 選購建議：成分表中「酸」字超過三次以上之食品，應降低食用頻率。</p>
              </div>
            </div>
          </div>
        )}

        {/* Model C: HACCP CCP Decision Tree */}
        {activeModel === 'ccp' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Stage (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    鳳梨蝦球製程 · 重要管制點判定樹（圖 4-3 / 表 4-6）
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    點選製程步驟，逐步展開 Q1～Q4 邏輯驗證是否列為 CCP
                  </p>
                </div>
              </div>

              {/* Process Step Selector */}
              <div className="flex flex-wrap gap-2">
                {CCP_STEPS_DATA.map((step) => {
                  const isActive = step.id === currentCcpStep.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleSelectCcpStep(step.id)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {step.stepNumber} {step.name}
                    </button>
                  );
                })}
              </div>

              {/* Step-by-Step Decision Tree Cards */}
              <div className="space-y-3">
                {[
                  {
                    qNum: 1,
                    title: 'Q1. 對於顯著危害是否有適當的預防措施？',
                    data: currentCcpStep.q1,
                  },
                  {
                    qNum: 2,
                    title: 'Q2. 此步驟是否能將危害消除或降低至可接受的程度？',
                    data: currentCcpStep.q2,
                  },
                  {
                    qNum: 3,
                    title: 'Q3. 汙染是否能使危害超過容許水準或演變至不可接受水準？',
                    data: currentCcpStep.q3,
                  },
                  {
                    qNum: 4,
                    title: 'Q4. 後續步驟是否能把危害消除或降低至可接受的程度？',
                    data: currentCcpStep.q4,
                  },
                ].map((q) => {
                  const isVisible = q.qNum <= revealedQuestions;
                  if (!isVisible) return null;
                  return (
                    <div
                      key={q.qNum}
                      className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-slate-900">{q.title}</div>
                        <div className="text-xs text-slate-600">{q.data.reason}</div>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-xs font-semibold rounded border shrink-0 ${
                          q.data.answer === '是'
                            ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        判定：{q.data.answer}
                      </span>
                    </div>
                  );
                })}

                {revealedQuestions < 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextQ = Math.min(4, revealedQuestions + 1);
                      if (nextQ === 4) {
                        soundFX.playCorrect();
                      } else {
                        soundFX.playClick();
                      }
                      setRevealedQuestions(nextQ);
                    }}
                    className="w-full py-2.5 text-xs font-semibold text-[#0F766E] bg-[#0F766E]/10 hover:bg-[#0F766E]/15 rounded-lg transition-colors cursor-pointer"
                  >
                    展開下一步判定（Q{revealedQuestions + 1}）
                  </button>
                )}
              </div>
            </div>

            {/* Right Result & Table 4-6 Details (5 cols) */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200/80 rounded-lg p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {currentCcpStep.stepNumber} 評估結論
                  </span>
                  {revealedQuestions === 4 ? (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded border ${
                        currentCcpStep.isCcp
                          ? 'bg-red-50 text-[#DC2626] border-red-200'
                          : 'bg-emerald-50 text-[#059669] border-emerald-200'
                      }`}
                    >
                      {currentCcpStep.isCcp ? '★ 判定為 CCP（重要管制點）' : '● 非 CCP（OPRP / GHP 管理）'}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">請展開至 Q4 查看最終判定</span>
                  )}
                </div>

                <div>
                  <h4 className="text-lg font-bold text-slate-900">{currentCcpStep.name}</h4>
                  <p className="text-xs text-slate-600 mt-1">{currentCcpStep.hazard}</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs leading-relaxed">
                  <div>
                    <div className="font-semibold text-slate-900">防治與監控措施（管制界限）</div>
                    <p className="text-slate-600 mt-0.5">{currentCcpStep.controlMeasure}</p>
                  </div>
                  <div className="border-t border-slate-100 pt-2.5">
                    <div className="font-semibold text-slate-900">異常矯正措施（第五原則）</div>
                    <p className="text-slate-600 mt-0.5">{currentCcpStep.correctiveAction}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1.5">
                <div className="font-semibold text-slate-900">HACCP 法定實施架構</div>
                <p>• 五個預備步驟：成立小組（≥3人）→ 產品特性 → 目標用途 → 流程圖 → 現場確認</p>
                <p>• 七大原則：危害評估 → CCP → 管制界限 → 監控 → 矯正 → 紀錄 → 確認有效性</p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

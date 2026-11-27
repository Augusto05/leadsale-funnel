import { useMemo, useState } from 'react';
import { Calendar, ChevronDown, Download } from 'lucide-react';
import type { FunnelVision, OfficeId } from './types/funnel';
import {
  MONTHLY_CONSOLIDATIONS,
  MONTHLY_DETAILS_C6,
  OFFICE_PROFILES,
} from './data/rulesAndDetails';
import { useFunnelData } from './hooks/useFunnelData';
import { computeChannelFunnel } from './utils/funnelAggregator';
import { FunnelCard } from './components/FunnelCard';
import { StageGuidePanel } from './components/StageGuidePanel';
import { RawDataView } from './components/RawDataView';
import { DetailsC6View } from './components/DetailsC6View';

type ActiveTab = 'visual' | 'raw' | 'details';
type PresetMode = 'month-oct' | 'month-nov' | 'all' | 'single-day' | 'custom';

export function App() {
  const {
    allDailyRecords,
    customRecordsCount,
    premisesMap,
    upsertDailyRecord,
    upsertBatchRecords,
    deleteDailyRecord,
    updatePremises,
    resetAllCustomChanges,
  } = useFunnelData();

  const [activeTab, setActiveTab] = useState<ActiveTab>('visual');
  const [officeId, setOfficeId] = useState<OfficeId>('SISCOM');
  const [vision, setVision] = useState<FunnelVision>('Únicos');
  const [presetMode, setPresetMode] = useState<PresetMode>('month-oct');
  const [startDate, setStartDate] = useState<string>('2026-10-01');
  const [endDate, setEndDate] = useState<string>('2026-10-31');
  const [selectedStageIndex, setSelectedStageIndex] = useState<number | null>(null);

  const officeProfile = OFFICE_PROFILES[officeId];
  const currentPremises = premisesMap[officeId];

  const applyPreset = (mode: PresetMode) => {
    setPresetMode(mode);
    if (mode === 'month-oct') {
      setStartDate('2026-10-01');
      setEndDate('2026-10-31');
    } else if (mode === 'month-nov') {
      setStartDate('2026-11-01');
      setEndDate('2026-11-30');
    } else if (mode === 'all') {
      setStartDate('2026-10-01');
      setEndDate('2026-11-30');
    }
  };

  const handleStartDateChange = (val: string) => {
    if (!val) return;
    setStartDate(val);
    if (val > endDate) {
      setEndDate(val);
      setPresetMode('single-day');
    } else if (val === endDate) {
      setPresetMode('single-day');
    } else {
      setPresetMode('custom');
    }
  };

  const handleEndDateChange = (val: string) => {
    if (!val) return;
    setEndDate(val);
    if (val < startDate) {
      setStartDate(val);
      setPresetMode('single-day');
    } else if (val === startDate) {
      setPresetMode('single-day');
    } else {
      setPresetMode('custom');
    }
  };

  const discadorResult = useMemo(
    () =>
      computeChannelFunnel({
        officeId,
        channel: 'Discador',
        vision,
        startDate,
        endDate,
        presetMode,
        dailyRecords: allDailyRecords,
        monthlyConsolidations: MONTHLY_CONSOLIDATIONS,
        premises: currentPremises,
      }),
    [officeId, vision, startDate, endDate, presetMode, allDailyRecords, currentPremises]
  );

  const agvResult = useMemo(
    () =>
      computeChannelFunnel({
        officeId,
        channel: 'AGV',
        vision,
        startDate,
        endDate,
        presetMode,
        dailyRecords: allDailyRecords,
        monthlyConsolidations: MONTHLY_CONSOLIDATIONS,
        premises: currentPremises,
      }),
    [officeId, vision, startDate, endDate, presetMode, allDailyRecords, currentPremises]
  );

  return (
    <div className="min-h-screen bg-[#18181B] text-[#FAFAFA]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* Minimalist Single-Row Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#26262C]">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FAFAFA]">
            Funil C6 por canal
          </h1>

          <div className="flex items-center gap-2">
            <nav className="inline-flex items-center gap-1 rounded-lg bg-[#1F1F23] p-1 border border-[#2A2A30]">
              {[
                { id: 'visual', label: 'Funil' },
                {
                  id: 'raw',
                  label: customRecordsCount > 0 ? `Dados Brutos (${customRecordsCount})` : 'Dados Brutos',
                },
                { id: 'details', label: 'Detalhe C6' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as ActiveTab)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#F4F4F5] text-[#18181B]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            <a
              href="/Funil_C6_LeadSale.xlsx"
              download="Funil_C6_LeadSale.xlsx"
              title="Baixar planilha Excel interativa com o mesmo layout"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F23] border border-[#2A2A30] text-xs font-semibold text-[#D4D4D8] hover:text-[#FAFAFA] hover:border-[#3F3F46] transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Excel</span>
            </a>
          </div>
        </header>

        {/* Compact Minimalist Filter Strip */}
        {activeTab === 'visual' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Escritório (Dropdown) */}
              <div className="relative inline-flex items-center">
                <select
                  value={officeId}
                  onChange={(e) => setOfficeId(e.target.value as OfficeId)}
                  aria-label="Selecionar escritório"
                  className="appearance-none rounded-lg bg-[#F4F4F5] text-[#18181B] pl-3.5 pr-8 py-1.5 text-xs font-bold border border-[#E4E4E7] focus:outline-none cursor-pointer"
                >
                  <option value="SISCOM">SISCOM</option>
                  <option value="ABJ">ABJ</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#18181B] pointer-events-none absolute right-2.5" />
              </div>

              {/* Visão */}
              <div className="inline-flex rounded-lg bg-[#1F1F23] p-0.5 border border-[#2A2A30]">
                {(['Únicos', 'Acumulado'] as FunnelVision[]).map((vis) => (
                  <button
                    key={vis}
                    type="button"
                    onClick={() => setVision(vis)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                      vision === vis
                        ? 'bg-[#F4F4F5] text-[#18181B]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {vis}
                  </button>
                ))}
              </div>

              {/* Período rápido */}
              <div className="inline-flex rounded-lg bg-[#1F1F23] p-0.5 border border-[#2A2A30]">
                {[
                  { id: 'month-oct', label: 'Outubro' },
                  { id: 'month-nov', label: 'Novembro' },
                  { id: 'all', label: 'Out + Nov' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyPreset(item.id as PresetMode)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                      presetMode === item.id
                        ? 'bg-[#2E2E33] text-[#FAFAFA]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Seletor de período personalizado compacto */}
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#1F1F23] px-3 py-1 border border-[#2A2A30]">
              <Calendar className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                aria-label="Data inicial"
                className="dark-date bg-transparent text-xs font-medium text-[#FAFAFA] focus:outline-none font-mono-num"
              />
              <span className="text-[#52525B] text-xs">→</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                aria-label="Data final"
                className="dark-date bg-transparent text-xs font-medium text-[#FAFAFA] focus:outline-none font-mono-num"
              />
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mt-5">
          {activeTab === 'visual' && (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
                <FunnelCard
                  officeId={officeId}
                  channel="Discador"
                  subtitle={officeProfile.discadorSubtitle}
                  footnote={officeProfile.discadorFootnote}
                  result={discadorResult}
                  selectedStageIndex={selectedStageIndex}
                  onSelectStage={setSelectedStageIndex}
                  onGoToInsertData={() => setActiveTab('raw')}
                />

                <FunnelCard
                  officeId={officeId}
                  channel="AGV"
                  subtitle={officeProfile.agvSubtitle}
                  footnote={officeProfile.agvFootnote}
                  result={agvResult}
                  selectedStageIndex={selectedStageIndex}
                  onSelectStage={setSelectedStageIndex}
                  onGoToInsertData={() => setActiveTab('raw')}
                />
              </div>

              <StageGuidePanel
                selectedStageIndex={selectedStageIndex}
                onSelectStage={setSelectedStageIndex}
              />
            </>
          )}

          {activeTab === 'raw' && (
            <RawDataView
              officeId={officeId}
              onChangeOffice={setOfficeId}
              startDate={startDate}
              endDate={endDate}
              allDailyRecords={allDailyRecords}
              customRecordsCount={customRecordsCount}
              onUpsertRecord={upsertDailyRecord}
              onUpsertBatch={upsertBatchRecords}
              onDeleteRecord={deleteDailyRecord}
              onResetCustom={resetAllCustomChanges}
            />
          )}

          {activeTab === 'details' && (
            <DetailsC6View
              officeId={officeId}
              premises={currentPremises}
              onUpdatePremises={(updated) => updatePremises(officeId, updated)}
              monthlyConsolidations={MONTHLY_CONSOLIDATIONS}
              monthlyDetails={MONTHLY_DETAILS_C6}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

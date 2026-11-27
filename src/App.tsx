import { useMemo, useState } from 'react';
import { BarChart3, Calendar, Database, SlidersHorizontal } from 'lucide-react';
import type { FunnelVision, OfficeId } from './types/funnel';
import {
  MONTHLY_CONSOLIDATIONS,
  MONTHLY_DETAILS_C6,
  OFFICE_PROFILES,
} from './data/rulesAndDetails';
import { useFunnelData } from './hooks/useFunnelData';
import { computeChannelFunnel, formatInt } from './utils/funnelAggregator';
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

  // Available dates for quick single-day dropdown in current office
  const availableOfficeDates = useMemo(() => {
    const set = new Set<string>();
    for (const r of allDailyRecords) {
      if (r.officeId === officeId) set.add(r.date);
    }
    return Array.from(set).sort();
  }, [allDailyRecords, officeId]);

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
    } else if (mode === 'single-day') {
      const fallback =
        availableOfficeDates[availableOfficeDates.length - 1] ?? '2026-10-30';
      setStartDate(fallback);
      setEndDate(fallback);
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

  const totalContasCombined =
    (discadorResult.stages[5]?.value ?? 0) + (agvResult.stages[5]?.value ?? 0);
  const totalLeadsCombined =
    (discadorResult.stages[4]?.value ?? 0) + (agvResult.stages[4]?.value ?? 0);

  return (
    <div className="min-h-screen bg-[#18181B] text-[#FAFAFA]">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Top Header & Navigation */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#27272D]">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#FFDF00]" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#A1A1AA]">
                LeadSale · Ecossistema C6 Bank
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FAFAFA]">
              Funil C6 por canal
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
              {officeProfile.fullName} · Discador e AGV lado a lado · passe o mouse ou clique nas etapas para ler a regra
            </p>
          </div>

          {/* Main Page Tabs */}
          <nav className="inline-flex rounded-xl bg-[#1F1F23] p-1 border border-[#2C2C32] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('visual')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'visual'
                  ? 'bg-[#F4F4F5] text-[#18181B] shadow-xs'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Funil Visual
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('raw')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'raw'
                  ? 'bg-[#F4F4F5] text-[#18181B] shadow-xs'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Dados Brutos & Gestão
              {customRecordsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#4ADE80]/20 text-[#4ADE80]">
                  +{customRecordsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'details'
                  ? 'bg-[#F4F4F5] text-[#18181B] shadow-xs'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Detalhe C6 & Premissas
            </button>
          </nav>
        </header>

        {/* Global Filter Bar inspired by the white selector cells in Excel Visual sheet */}
        {activeTab === 'visual' && (
          <section className="mt-5 bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-4 sm:p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-end">
              {/* 1. ESCRITÓRIO */}
              <div className="xl:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-1.5">
                  ESCRITÓRIO
                </label>
                <div className="grid grid-cols-2 rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
                  {(['SISCOM', 'ABJ'] as OfficeId[]).map((off) => (
                    <button
                      key={off}
                      type="button"
                      onClick={() => setOfficeId(off)}
                      className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        officeId === off
                          ? 'bg-[#F4F4F5] text-[#18181B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {off}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. VISÃO (Únicos vs Acumulado) */}
              <div className="xl:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-1.5">
                  VISÃO
                </label>
                <div className="grid grid-cols-2 rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
                  {(['Únicos', 'Acumulado'] as FunnelVision[]).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      onClick={() => setVision(vis)}
                      className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        vision === vis
                          ? 'bg-[#F4F4F5] text-[#18181B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {vis}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. PERÍODO RÁPIDO */}
              <div className="xl:col-span-4">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-1.5">
                  ATALHOS DE PERÍODO
                </label>
                <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
                  {[
                    { id: 'month-oct', label: 'Outubro' },
                    { id: 'month-nov', label: 'Novembro' },
                    { id: 'all', label: 'Out + Nov' },
                    { id: 'single-day', label: 'Dia Único' },
                    { id: 'custom', label: 'Personalizado' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => applyPreset(item.id as PresetMode)}
                      className={`flex-1 min-w-[74px] py-2 px-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        presetMode === item.id
                          ? 'bg-[#F4F4F5] text-[#18181B]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. SELETOR DE DATA / PERÍODO PERSONALIZADO */}
              <div className="xl:col-span-4">
                <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA] mb-1.5">
                  <Calendar className="w-3 h-3" />
                  {presetMode === 'single-day'
                    ? 'SELECIONAR DIA ESPECÍFICO'
                    : 'PERÍODO PERSONALIZADO (DE → ATÉ)'}
                </label>

                {presetMode === 'single-day' ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        setEndDate(e.target.value);
                      }}
                      className="flex-1 px-3 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold focus:outline-none"
                    />
                    {availableOfficeDates.length > 0 && (
                      <select
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          setEndDate(e.target.value);
                        }}
                        className="px-3 py-2 rounded-xl bg-[#18181B] border border-[#2E2E35] text-xs text-[#FAFAFA] font-mono-num"
                      >
                        {availableOfficeDates.map((dt) => (
                          <option key={dt} value={dt}>
                            {dt.slice(8, 10)}/{dt.slice(5, 7)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold focus:outline-none"
                    />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => handleEndDateChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Compact Combined Summary Strip */}
            <div className="mt-3.5 pt-3 border-t border-[#28282E] flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
              <span>{officeProfile.referenceDateNote}</span>
              <div className="flex items-center gap-4 font-mono-num">
                <span>
                  Leads somados (Discador + AGV):{' '}
                  <strong className="text-[#FAFAFA]">{formatInt(totalLeadsCombined)}</strong>
                </span>
                <span>
                  Contas abertas somadas:{' '}
                  <strong className="text-[#4ADE80]">{formatInt(totalContasCombined)}</strong>
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Main Content Switch */}
        <main className="mt-6">
          {activeTab === 'visual' && (
            <>
              {/* Side-by-Side Funnels: Discador (Left) & AGV (Right) */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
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

              {/* Stage Descriptions & Ecosystem Guide */}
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

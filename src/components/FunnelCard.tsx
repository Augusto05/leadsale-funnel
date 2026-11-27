import { useState } from 'react';
import { HelpCircle, PlusCircle } from 'lucide-react';
import type { ChannelType, OfficeId } from '../types/funnel';
import type { ComputedFunnelResult } from '../utils/funnelAggregator';
import { formatInt } from '../utils/funnelAggregator';

interface FunnelCardProps {
  officeId: OfficeId;
  channel: ChannelType;
  subtitle: string;
  footnote: string;
  result: ComputedFunnelResult;
  selectedStageIndex: number | null;
  onSelectStage: (idx: number | null) => void;
  onGoToInsertData: () => void;
}

// Symmetrical funnel widths faithful to Excel Visual sheet (D..AA -> F..Y -> H..W -> J..U -> L..S -> N..Q)
const STEP_WIDTH_PCT = [100, 84, 68, 54, 40, 28];

export function FunnelCard({
  officeId,
  channel,
  subtitle,
  footnote,
  result,
  selectedStageIndex,
  onSelectStage,
  onGoToInsertData,
}: FunnelCardProps) {
  const [hoveredStage, setHoveredStage] = useState<number | null>(null);

  return (
    <section className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-lg">
      <div>
        {/* Card Header matching Visual Sheet */}
        <div className="flex items-start justify-between gap-3 mb-1">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA]">
                {channel}
              </h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#27272C] text-[#A1A1AA] border border-[#323238]">
                {officeId}
              </span>
            </div>
            <p className="text-xs font-medium text-[#4ADE80] mt-1">
              {subtitle}
            </p>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              {result.periodSummary}
            </p>
          </div>

          <span className="hidden sm:inline-block text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#18181B] text-[#A1A1AA] border border-[#2A2A30] text-right">
            {result.isOfficialMonthlySnapshot ? 'Consolidado Mês' : 'Recorte Diário'}
          </span>
        </div>

        {/* Empty State (e.g. ABJ before data import or empty date range) */}
        {!result.hasData ? (
          <div className="my-8 rounded-xl bg-[#18181B] border border-dashed border-[#32323A] p-8 text-center">
            <p className="text-sm font-medium text-[#E4E4E7]">
              Sem registros de {channel} para {officeId} neste período
            </p>
            <p className="text-xs text-[#A1A1AA] mt-1.5 max-w-sm mx-auto leading-relaxed">
              {officeId === 'ABJ'
                ? 'A estrutura do funil da ABJ já está pronta. Envie os dados ou adicione manualmente na aba Dados Brutos.'
                : 'Ajuste o seletor de datas acima ou insira novos registros diários na aba Dados Brutos.'}
            </p>
            <button
              type="button"
              onClick={onGoToInsertData}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F4F5] text-[#18181B] text-xs font-semibold hover:bg-white transition cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Inserir dados de {channel}
            </button>
          </div>
        ) : (
          /* Stepped Centered Visual Funnel (exact replica of Excel Visual tab) */
          <div className="mt-5 mb-6 select-none">
            {result.stages.map((stage, idx) => {
              const isFinalStage = idx === result.stages.length - 1;
              const isSelected = selectedStageIndex === idx;
              const isHovered = hoveredStage === idx;
              const widthPct = STEP_WIDTH_PCT[idx] ?? 28;

              return (
                <div key={stage.index}>
                  {/* Step conversion connector row between stages */}
                  {stage.stepConnectorLabel !== null && (
                    <div className="grid grid-cols-12 items-center py-0.5">
                      <div className="col-span-4 sm:col-span-3" />
                      <div className="col-span-5 sm:col-span-6 text-center">
                        <span className="text-[11px] font-medium text-[#A1A1AA] font-mono-num tracking-tight">
                          {stage.stepConnectorLabel}
                        </span>
                      </div>
                      <div className="col-span-3" />
                    </div>
                  )}

                  {/* Stage Row: Label (left) | Centered Stepped Bar | % da base (right) */}
                  <div
                    onClick={() => onSelectStage(isSelected ? null : idx)}
                    onMouseEnter={() => setHoveredStage(idx)}
                    onMouseLeave={() => setHoveredStage(null)}
                    className={`group relative grid grid-cols-12 items-center gap-2 py-1 rounded-lg transition cursor-pointer ${
                      isSelected ? 'bg-[#27272D]/70 ring-1 ring-[#3F3F46]' : 'hover:bg-[#25252B]/40'
                    }`}
                  >
                    {/* Left column: Stage Name + Tooltip trigger */}
                    <div className="col-span-4 sm:col-span-3 pl-1.5 flex items-center gap-1 min-w-0">
                      <span className="text-[11px] sm:text-xs text-[#E4E4E7] font-medium truncate" title={stage.label}>
                        {stage.label}
                      </span>
                      <HelpCircle className="w-3 h-3 text-[#71717A] group-hover:text-[#D4D4D8] shrink-0 transition" />
                    </div>

                    {/* Center column: Stepped Funnel Bar */}
                    <div className="col-span-5 sm:col-span-6 flex justify-center">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={`h-9 sm:h-10 rounded-md flex items-center justify-center px-2 transition-all duration-200 font-mono-num ${
                          isFinalStage
                            ? 'bg-[#F4F4F5] text-[#18181B] font-extrabold shadow-sm ring-1 ring-white/80'
                            : 'bg-[#2E2E33] text-[#FAFAFA] font-bold group-hover:bg-[#36363D]'
                        }`}
                      >
                        <span className="text-sm sm:text-[15px] tracking-tight">
                          {formatInt(stage.value)}
                        </span>
                      </div>
                    </div>

                    {/* Right column: % da base */}
                    <div className="col-span-3 pr-1.5 text-right">
                      <span className="text-[10px] sm:text-xs text-[#A1A1AA] font-mono-num">
                        {stage.baseRatioLabel}
                      </span>
                    </div>

                    {/* Floating Hover Popover or Click Rule Detail */}
                    {isHovered && !isSelected && (
                      <div className="hidden lg:block absolute z-30 left-2 -top-2 -translate-y-full w-80 p-3 rounded-xl bg-[#121215] border border-[#32323A] shadow-2xl pointer-events-none">
                        <p className="text-[11px] font-semibold text-[#FAFAFA] mb-1">
                          {stage.shortTitle} · {channel}
                        </p>
                        <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                          {stage.channelRule}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Inline expanded description if clicked */}
                  {isSelected && (
                    <div className="my-1.5 mx-1 p-3 rounded-lg bg-[#18181B] border border-[#2E2E35] text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[#FAFAFA]">
                          Regra da Etapa: {stage.shortTitle} ({channel})
                        </span>
                        <span className="text-[10px] text-[#A1A1AA]">Clique para recolher</span>
                      </div>
                      <p className="text-[#D4D4D8] leading-relaxed text-[11px]">
                        {stage.channelRule}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom KPIs Section ("INDICADORES DO CANAL") matching Visual Sheet */}
      <div className="pt-4 border-t border-[#2A2A30]">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
            INDICADORES DO CANAL
          </h3>
          {result.hasData && (
            <span className="text-[10px] text-[#71717A] truncate max-w-[60%]">
              {result.aggregationNote}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {result.kpis.map((kpi) => (
            <div
              key={kpi.key}
              title={kpi.tooltip}
              className="bg-[#18181B] border border-[#27272D] rounded-xl p-3 flex flex-col justify-between hover:border-[#383842] transition"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] leading-tight">
                {kpi.label}
              </span>
              <span className="text-lg sm:text-xl font-bold text-[#FAFAFA] font-mono-num mt-1.5 tracking-tight">
                {kpi.value}
              </span>
            </div>
          ))}
        </div>

        {/* Extra operational stats pill row */}
        {result.hasData && result.extraStats.length > 0 && (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {result.extraStats.map((st) => (
              <div
                key={st.label}
                className="px-2.5 py-1.5 rounded-lg bg-[#18181B]/60 border border-[#25252B] flex flex-col"
              >
                <span className="text-[10px] text-[#71717A] truncate" title={st.label}>
                  {st.label}
                </span>
                <span className="text-xs font-semibold text-[#D4D4D8] font-mono-num mt-0.5">
                  {st.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Footnote matching Visual Sheet */}
        <p className="mt-3.5 text-[11px] text-[#A1A1AA] leading-relaxed">
          {footnote}
        </p>
      </div>
    </section>
  );
}

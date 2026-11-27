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
    <section className="bg-[#1F1F23] border border-[#2A2A30] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
      <div>
        {/* Clean Minimalist Card Header */}
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FAFAFA]">
            {channel}
          </h2>
          <span className="text-[11px] text-[#71717A] text-right truncate">
            {result.periodSummary}
          </span>
        </div>
        <p className="text-xs text-[#4ADE80]/90 mt-0.5">
          {subtitle}
        </p>

        {!result.hasData ? (
          <div className="my-10 rounded-xl bg-[#18181B] border border-dashed border-[#2E2E35] p-8 text-center">
            <p className="text-sm font-medium text-[#E4E4E7]">
              Sem registros de {channel} ({officeId}) neste período
            </p>
            <p className="text-xs text-[#71717A] mt-1 max-w-xs mx-auto">
              Ajuste as datas acima ou insira os dados na aba Dados Brutos.
            </p>
            <button
              type="button"
              onClick={onGoToInsertData}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F4F5] text-[#18181B] text-xs font-semibold hover:bg-white transition cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Inserir dados
            </button>
          </div>
        ) : (
          <div className="mt-5 mb-5 select-none">
            {result.stages.map((stage, idx) => {
              const isFinalStage = idx === result.stages.length - 1;
              const isSelected = selectedStageIndex === idx;
              const isHovered = hoveredStage === idx;
              const widthPct = STEP_WIDTH_PCT[idx] ?? 28;

              return (
                <div key={stage.index}>
                  {stage.stepConnectorLabel !== null && (
                    <div className="grid grid-cols-12 items-center py-0.5">
                      <div className="col-span-4 sm:col-span-3" />
                      <div className="col-span-5 sm:col-span-6 text-center">
                        <span className="text-[11px] text-[#71717A] font-mono-num">
                          {stage.stepConnectorLabel}
                        </span>
                      </div>
                      <div className="col-span-3" />
                    </div>
                  )}

                  <div
                    onClick={() => onSelectStage(isSelected ? null : idx)}
                    onMouseEnter={() => setHoveredStage(idx)}
                    onMouseLeave={() => setHoveredStage(null)}
                    className={`group relative grid grid-cols-12 items-center gap-2 py-1 rounded-lg transition cursor-pointer ${
                      isSelected ? 'bg-[#27272D]/70' : 'hover:bg-[#25252B]/40'
                    }`}
                  >
                    <div className="col-span-4 sm:col-span-3 pl-1 flex items-center gap-1 min-w-0">
                      <span className="text-[11px] sm:text-xs text-[#D4D4D8] truncate" title={stage.label}>
                        {stage.label}
                      </span>
                      <HelpCircle className="w-3 h-3 text-[#52525B] opacity-0 group-hover:opacity-100 shrink-0 transition" />
                    </div>

                    <div className="col-span-5 sm:col-span-6 flex justify-center">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={`h-9 sm:h-10 rounded-md flex items-center justify-center px-2 transition-colors font-mono-num ${
                          isFinalStage
                            ? 'bg-[#F4F4F5] text-[#18181B] font-extrabold'
                            : 'bg-[#2E2E33] text-[#FAFAFA] font-bold group-hover:bg-[#36363D]'
                        }`}
                      >
                        <span className="text-sm sm:text-[15px] tracking-tight">
                          {formatInt(stage.value)}
                        </span>
                      </div>
                    </div>

                    <div className="col-span-3 pr-1 text-right">
                      <span className="text-[10px] sm:text-[11px] text-[#71717A] font-mono-num">
                        {stage.baseRatioLabel}
                      </span>
                    </div>

                    {isHovered && !isSelected && (
                      <div className="hidden lg:block absolute z-30 left-2 -top-2 -translate-y-full w-72 p-3 rounded-xl bg-[#121215] border border-[#32323A] shadow-2xl pointer-events-none">
                        <p className="text-[11px] font-semibold text-[#FAFAFA] mb-1">
                          {stage.shortTitle}
                        </p>
                        <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                          {stage.channelRule}
                        </p>
                      </div>
                    )}
                  </div>

                  {isSelected && (
                    <div className="my-1.5 mx-1 p-3 rounded-lg bg-[#18181B] border border-[#2A2A30] text-xs">
                      <p className="font-semibold text-[#FAFAFA] text-[11px] mb-1">
                        {stage.shortTitle} · {channel}
                      </p>
                      <p className="text-[#A1A1AA] leading-relaxed text-[11px]">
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

      {/* Clean 6 KPIs Grid matching Visual sheet */}
      <div className="pt-4 border-t border-[#26262C]">
        <h3 className="text-[10px] font-semibold uppercase tracking-widest text-[#71717A] mb-2.5">
          Indicadores do canal
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {result.kpis.map((kpi) => (
            <div
              key={kpi.key}
              title={kpi.tooltip}
              className="bg-[#18181B] border border-[#25252B] rounded-xl px-3 py-2.5 flex flex-col justify-between"
            >
              <span className="text-[9px] font-semibold uppercase tracking-wider text-[#71717A] leading-tight">
                {kpi.label}
              </span>
              <span className="text-lg font-bold text-[#FAFAFA] font-mono-num mt-1 tracking-tight">
                {kpi.value}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-3 text-[10px] text-[#71717A] leading-relaxed">
          {footnote}
        </p>
      </div>
    </section>
  );
}

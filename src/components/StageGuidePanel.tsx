import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Info, Layers } from 'lucide-react';
import { ECOSYSTEM_CONTEXT, STAGE_RULES } from '../data/rulesAndDetails';

interface StageGuidePanelProps {
  selectedStageIndex: number | null;
  onSelectStage: (idx: number | null) => void;
}

export function StageGuidePanel({
  selectedStageIndex,
  onSelectStage,
}: StageGuidePanelProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section className="mt-6 bg-[#1F1F23] border border-[#2C2C32] rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-[#242429] transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#2E2E33] flex items-center justify-center text-[#FAFAFA]">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#FAFAFA]">
              Guia das Etapas e Regras do Ecossistema LeadSale
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Entenda exatamente o que entra e o que fica de fora em cada etapa no Discador (Lemit Vox) e no AGV (Sinergy)
            </p>
          </div>
        </div>
        <span className="text-xs text-[#A1A1AA] flex items-center gap-1">
          {isOpen ? (
            <>
              Recolher <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              Expandir <ChevronDown className="w-4 h-4" />
            </>
          )}
        </span>
      </button>

      {isOpen && (
        <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#2A2A30] space-y-5">
          {/* 6 Stage Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {STAGE_RULES.map((stage) => {
              const isHighlighted = selectedStageIndex === stage.stageIndex;
              return (
                <div
                  key={stage.stageIndex}
                  onClick={() =>
                    onSelectStage(isHighlighted ? null : stage.stageIndex)
                  }
                  className={`rounded-xl p-4 border transition cursor-pointer ${
                    isHighlighted
                      ? 'bg-[#27272E] border-[#F4F4F5]/60'
                      : 'bg-[#18181B] border-[#27272D] hover:border-[#383842]'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-5 h-5 rounded-md bg-[#2E2E33] text-[11px] font-bold text-[#FAFAFA] flex items-center justify-center font-mono-num">
                      {stage.stageIndex + 1}
                    </span>
                    <h4 className="text-xs font-bold text-[#FAFAFA]">
                      {stage.shortTitle}
                    </h4>
                  </div>

                  <p className="text-[11px] text-[#D4D4D8] leading-relaxed mb-3">
                    {stage.summary}
                  </p>

                  <div className="space-y-2 pt-2 border-t border-[#25252B] text-[11px]">
                    <div>
                      <span className="font-semibold text-[#FAFAFA]">Discador: </span>
                      <span className="text-[#A1A1AA]">{stage.discadorRule}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#FAFAFA]">AGV: </span>
                      <span className="text-[#A1A1AA]">{stage.agvRule}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ecosystem Sources & Reading Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-[#18181B] border border-[#27272D] p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Layers className="w-4 h-4 text-[#4ADE80]" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#E4E4E7]">
                  Fontes de Dados (Ecossistema LeadSale)
                </h4>
              </div>
              <div className="space-y-2.5">
                {ECOSYSTEM_CONTEXT.fontes.map((f) => (
                  <div key={f.title} className="text-xs leading-relaxed">
                    <span className="font-semibold text-[#FAFAFA]">{f.title}: </span>
                    <span className="text-[#A1A1AA]">{f.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#18181B] border border-[#27272D] p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Info className="w-4 h-4 text-[#F4F4F5]" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#E4E4E7]">
                  Como Ler (Únicos vs Acumulado & Regras)
                </h4>
              </div>
              <ul className="space-y-2 text-xs text-[#A1A1AA] leading-relaxed list-disc list-inside">
                {ECOSYSTEM_CONTEXT.observacoesImportantes.map((obs, idx) => (
                  <li key={idx}>{obs}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

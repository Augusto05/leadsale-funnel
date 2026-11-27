import { CheckCircle2, AlertTriangle, Sliders } from 'lucide-react';
import type {
  ChannelType,
  MonthlyDetailC6,
  OfficeId,
  OfficePremises,
} from '../types/funnel';
import { formatInt, formatPct } from '../utils/funnelAggregator';

export function PremisesSection({
  officeId,
  premises,
  onUpdatePremises,
}: {
  officeId: OfficeId;
  premises: OfficePremises;
  onUpdatePremises: (updated: OfficePremises) => void;
}) {
  return (
    <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sliders className="w-4 h-4 text-[#FAFAFA]" />
        <h3 className="text-sm font-bold text-[#FAFAFA]">
          Premissas de Custo Editáveis ({officeId})
        </h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="bg-[#18181B] border border-[#27272D] rounded-xl p-3.5">
          <label className="block text-[#A1A1AA] mb-1">
            Tarifa Discador Lemit Vox (R$ / min cobrado)
          </label>
          <input
            type="number"
            step="0.001"
            min="0"
            value={premises.tarifaDiscadorPorMinuto}
            onChange={(e) =>
              onUpdatePremises({
                ...premises,
                tarifaDiscadorPorMinuto: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="w-full px-3 py-1.5 rounded-lg bg-[#1F1F23] border border-[#383842] text-[#FAFAFA] font-mono-num font-semibold"
          />
          <p className="text-[10px] text-[#71717A] mt-1">
            Padrão SISCOM: R$ 0,038/min (carta 0/12/6). Recalcula o Custo por Conta em tempo real.
          </p>
        </div>

        <div className="bg-[#18181B] border border-[#27272D] rounded-xl p-3.5">
          <label className="block text-[#A1A1AA] mb-1">
            Custo Total AGV · Outubro 2026 (R$)
          </label>
          <input
            type="number"
            step="10"
            min="0"
            placeholder="Em branco = —"
            value={premises.custoAgvMensal['2026-10'] ?? ''}
            onChange={(e) =>
              onUpdatePremises({
                ...premises,
                custoAgvMensal: {
                  ...premises.custoAgvMensal,
                  '2026-10': e.target.value === '' ? null : Number(e.target.value),
                },
              })
            }
            className="w-full px-3 py-1.5 rounded-lg bg-[#1F1F23] border border-[#383842] text-[#FAFAFA] font-mono-num font-semibold"
          />
          <p className="text-[10px] text-[#71717A] mt-1">
            Preencha o valor faturado pela Sinergy para calcular o Custo/Conta do AGV.
          </p>
        </div>

        <div className="bg-[#18181B] border border-[#27272D] rounded-xl p-3.5">
          <label className="block text-[#A1A1AA] mb-1">
            Custo Total AGV · Novembro 2026 (R$)
          </label>
          <input
            type="number"
            step="10"
            min="0"
            placeholder="Em branco = —"
            value={premises.custoAgvMensal['2026-11'] ?? ''}
            onChange={(e) =>
              onUpdatePremises({
                ...premises,
                custoAgvMensal: {
                  ...premises.custoAgvMensal,
                  '2026-11': e.target.value === '' ? null : Number(e.target.value),
                },
              })
            }
            className="w-full px-3 py-1.5 rounded-lg bg-[#1F1F23] border border-[#383842] text-[#FAFAFA] font-mono-num font-semibold"
          />
          <p className="text-[10px] text-[#71717A] mt-1">
            Reflete automaticamente nos indicadores do Funil Visual.
          </p>
        </div>
      </div>
    </div>
  );
}

export function KpiStatusBadge({ ok }: { ok: boolean | null }) {
  if (ok === null) return <span className="text-[#71717A]">—</span>;
  if (ok) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-[#4ADE80] font-medium">
        <CheckCircle2 className="w-3.5 h-3.5" /> ok
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-[#FBBF24] font-medium">
      <AlertTriangle className="w-3.5 h-3.5" /> abaixo
    </span>
  );
}

export function TabulationsAndConsultants({
  detail,
  selectedChannel,
}: {
  detail: MonthlyDetailC6;
  selectedChannel: ChannelType;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2A2A30]">
          <h3 className="text-sm font-bold text-[#FAFAFA]">
            {selectedChannel === 'Discador'
              ? 'Tabulações do CRM (Chamadas do Discador)'
              : 'Resultados do Robô Sinergy (Ligações Atendidas)'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#18181B] text-[#A1A1AA] text-[10px] uppercase tracking-wider border-b border-[#2A2A30]">
                <th className="py-2.5 px-4 text-left">Tabulação / Resultado</th>
                <th className="py-2.5 px-3 text-right">Qtd</th>
                <th className="py-2.5 px-3 text-right">% Total</th>
                <th className="py-2.5 px-4 text-right">Classificação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26262C] font-mono-num">
              {detail.tabulations.map((t) => (
                <tr key={t.name} className="text-[#E4E4E7] hover:bg-[#25252B]/40">
                  <td className="py-2 px-4 font-sans">{t.name}</td>
                  <td className="py-2 px-3 text-right font-semibold">{formatInt(t.qty)}</td>
                  <td className="py-2 px-3 text-right text-[#A1A1AA]">
                    {formatPct(t.pctTotal, 1)}
                  </td>
                  <td className="py-2 px-4 text-right font-sans">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        t.category.includes('CPC') || t.category === 'conversou'
                          ? 'bg-[#4ADE80]/15 text-[#4ADE80]'
                          : 'bg-[#27272D] text-[#A1A1AA]'
                      }`}
                    >
                      {t.category}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2A2A30]">
          <h3 className="text-sm font-bold text-[#FAFAFA]">
            Ranking de Consultores · {selectedChannel}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#18181B] text-[#A1A1AA] text-[10px] uppercase tracking-wider border-b border-[#2A2A30]">
                <th className="py-2.5 px-4 text-left">Operador</th>
                <th className="py-2.5 px-3 text-right">
                  {selectedChannel === 'Discador' ? 'Chamadas' : 'Transf. Recebidas'}
                </th>
                {selectedChannel === 'Discador' && (
                  <>
                    <th className="py-2.5 px-3 text-right">CPC</th>
                    <th className="py-2.5 px-3 text-right">Leads</th>
                  </>
                )}
                <th className="py-2.5 px-4 text-right text-[#FAFAFA]">Contas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26262C] font-mono-num">
              {detail.consultants.map((c) => (
                <tr key={c.operator} className="text-[#E4E4E7] hover:bg-[#25252B]/40">
                  <td className="py-2 px-4 font-sans font-medium text-[#FAFAFA]">
                    {c.operator}
                  </td>
                  <td className="py-2 px-3 text-right text-[#A1A1AA]">
                    {formatInt(c.callsOrTransfers)}
                  </td>
                  {selectedChannel === 'Discador' && (
                    <>
                      <td className="py-2 px-3 text-right">{formatInt(c.cpc ?? 0)}</td>
                      <td className="py-2 px-3 text-right">{formatInt(c.leads ?? 0)}</td>
                    </>
                  )}
                  <td className="py-2 px-4 text-right font-bold text-[#FAFAFA]">
                    {formatInt(c.contas)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import type {
  ChannelType,
  MonthlyConsolidation,
  MonthlyDetailC6,
  OfficeId,
  OfficePremises,
} from '../types/funnel';
import { formatCurrency, formatInt, formatPct } from '../utils/funnelAggregator';
import {
  KpiStatusBadge,
  PremisesSection,
  TabulationsAndConsultants,
} from './DetailsSubComponents';

interface DetailsC6ViewProps {
  officeId: OfficeId;
  premises: OfficePremises;
  onUpdatePremises: (updated: OfficePremises) => void;
  monthlyConsolidations: MonthlyConsolidation[];
  monthlyDetails: MonthlyDetailC6[];
}

export function DetailsC6View({
  officeId,
  premises,
  onUpdatePremises,
  monthlyConsolidations,
  monthlyDetails,
}: DetailsC6ViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<'2026-10' | '2026-11'>('2026-10');
  const [selectedChannel, setSelectedChannel] = useState<ChannelType>('Discador');

  const snap = monthlyConsolidations.find(
    (m) =>
      m.officeId === officeId &&
      m.channel === selectedChannel &&
      m.yearMonth === selectedMonth
  );

  const detail = monthlyDetails.find(
    (d) =>
      d.officeId === officeId &&
      d.channel === selectedChannel &&
      d.yearMonth === selectedMonth
  );

  const goals = premises.metas[selectedChannel];

  const kpiComparison = (() => {
    if (!snap) return [];
    const spinReal =
      snap.discagensUnicos > 0 ? snap.discagensTentativas / snap.discagensUnicos : 0;
    const pctAtendReal =
      snap.discagensTentativas > 0
        ? snap.atendidasLigacoes / snap.discagensTentativas
        : 0;
    const pctCpcCompReal =
      snap.completadasAcumulado && snap.completadasAcumulado > 0
        ? snap.cpcAcumulado / snap.completadasAcumulado
        : 0;
    const pctLeadsCpcReal =
      snap.cpcUnicos > 0 ? snap.leadsUnicos / snap.cpcUnicos : 0;
    const pctContasLeadsReal =
      snap.leadsUnicos > 0 ? snap.contas / snap.leadsUnicos : 0;

    const custoTotal =
      selectedChannel === 'Discador'
        ? (snap.minutosCobrados ?? 0) * premises.tarifaDiscadorPorMinuto
        : (premises.custoAgvMensal[selectedMonth] ?? null);
    const custoContaReal =
      custoTotal !== null && snap.contas > 0 ? custoTotal / snap.contas : null;

    return [
      {
        label: 'Spin (tentativas por telefone/CNPJ)',
        realStr: `${spinReal.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`,
        metaStr: `${goals.spin.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`,
        ok: spinReal >= goals.spin,
      },
      {
        label: '% Atendidas vs Tentativas (Acumulado)',
        realStr: formatPct(pctAtendReal, 1),
        metaStr: formatPct(goals.pctAtendidasTentativas, 1),
        ok: pctAtendReal >= goals.pctAtendidasTentativas,
      },
      {
        label: '% CPC vs Completadas',
        realStr: formatPct(pctCpcCompReal, 1),
        metaStr: formatPct(goals.pctCpcCompletadas, 1),
        ok: pctCpcCompReal >= goals.pctCpcCompletadas,
      },
      {
        label: '% Leads vs CPC (Únicos)',
        realStr: formatPct(pctLeadsCpcReal, 1),
        metaStr: formatPct(goals.pctLeadsCpc, 1),
        ok: pctLeadsCpcReal >= goals.pctLeadsCpc,
      },
      {
        label: '% Contas vs Leads (Únicos)',
        realStr: formatPct(pctContasLeadsReal, 1),
        metaStr: formatPct(goals.pctContasLeads, 1),
        ok: pctContasLeadsReal >= goals.pctContasLeads,
      },
      {
        label: 'Custo por Conta (quanto menor, melhor)',
        realStr: custoContaReal !== null ? formatCurrency(custoContaReal) : '—',
        metaStr: formatCurrency(goals.custoPorContaMax),
        ok: custoContaReal !== null ? custoContaReal <= goals.custoPorContaMax : null,
      },
    ];
  })();

  return (
    <div className="space-y-6">
      <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#FAFAFA]">
            Detalhe C6, Tabulações, Consultores & Premissas · {officeId}
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Acompanhamento de metas do protótipo v2, distribuição de tabulações CRM/Sinergy e tarifas editáveis.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
            {(['Discador', 'AGV'] as ChannelType[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setSelectedChannel(ch)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  selectedChannel === ch
                    ? 'bg-[#F4F4F5] text-[#18181B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
            {[
              { id: '2026-10', label: 'Outubro 2026' },
              { id: '2026-11', label: 'Novembro 2026' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMonth(m.id as '2026-10' | '2026-11')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  selectedMonth === m.id
                    ? 'bg-[#2E2E33] text-[#FAFAFA] ring-1 ring-[#3F3F46]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <PremisesSection
        officeId={officeId}
        premises={premises}
        onUpdatePremises={onUpdatePremises}
      />

      {!snap ? (
        <div className="bg-[#1F1F23] border border-dashed border-[#32323A] rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-[#E4E4E7]">
            Detalhamento mensal consolidado ainda não carregado para {officeId} ({selectedChannel} · {selectedMonth})
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Assim que os dados consolidados de tabulações e operadores da {officeId} forem enviados, eles aparecerão aqui.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#2A2A30]">
                <h3 className="text-sm font-bold text-[#FAFAFA]">
                  Realizado × Meta · {selectedChannel} ({snap.label})
                </h3>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#18181B] text-[#A1A1AA] text-[10px] uppercase tracking-wider border-b border-[#2A2A30]">
                    <th className="py-2.5 px-4 text-left">Indicador</th>
                    <th className="py-2.5 px-3 text-right">Realizado</th>
                    <th className="py-2.5 px-3 text-right">Meta</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#26262C] font-mono-num">
                  {kpiComparison.map((row) => (
                    <tr key={row.label} className="text-[#E4E4E7]">
                      <td className="py-2.5 px-4 font-sans">{row.label}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#FAFAFA]">
                        {row.realStr}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#A1A1AA]">{row.metaStr}</td>
                      <td className="py-2.5 px-4 text-right font-sans">
                        <KpiStatusBadge ok={row.ok} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#FAFAFA] mb-1">
                  Volume Complementar no Período ({snap.label})
                </h3>
                <p className="text-xs text-[#A1A1AA] mb-4">
                  Eventos paralelos ao funil principal registrados no CDR / BigQuery.
                </p>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                    <span className="text-[#A1A1AA]">Ligações em caixa postal / máquina (AMD)</span>
                    <span className="font-bold text-[#FAFAFA] font-mono-num">
                      {formatInt(snap.caixaPostalMaquina)}
                    </span>
                  </div>

                  {selectedChannel === 'Discador' ? (
                    <>
                      <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                        <span className="text-[#A1A1AA]">Ligações completadas (entregues ao operador)</span>
                        <span className="font-bold text-[#FAFAFA] font-mono-num">
                          {formatInt(snap.completadasAcumulado)} ({formatInt(snap.completadasUnicos)} CNPJs)
                        </span>
                      </div>
                      <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                        <span className="text-[#A1A1AA]">Atendeu pessoa e nenhum operador pegou (abandono)</span>
                        <span className="font-bold text-[#FAFAFA] font-mono-num">
                          {formatInt(snap.atendeuNinguemPegou)}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                        <span className="text-[#A1A1AA]">Ligações manuais dos ramais (fora do funil)</span>
                        <span className="font-bold text-[#FAFAFA] font-mono-num">
                          {formatInt(snap.ligacoesManuais)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                        <span className="text-[#A1A1AA]">Transferidos pela Sinergy (TRANSFERIDO)</span>
                        <span className="font-bold text-[#FAFAFA] font-mono-num">
                          {formatInt(snap.transferidosSinergy)}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                        <span className="text-[#A1A1AA]">Chegaram ao ramal (CDR Lemit, com operador)</span>
                        <span className="font-bold text-[#FAFAFA] font-mono-num">
                          {formatInt(snap.chegaramRamal)}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]">
                        <span className="text-[#A1A1AA]">SMS da landing enviados (boleto = 1)</span>
                        <span className="font-bold text-[#FAFAFA] font-mono-num">
                          {formatInt(snap.smsEnviados)}
                        </span>
                      </div>
                      {snap.campanhasBreakdown?.map((cb) => (
                        <div
                          key={cb.label}
                          className="flex justify-between py-2 px-3 rounded-lg bg-[#18181B]"
                        >
                          <span className="text-[#A1A1AA]">
                            {cb.label} {cb.note ? `(${cb.note})` : ''}
                          </span>
                          <span className="font-bold text-[#FAFAFA] font-mono-num">{cb.value}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {detail && (
            <TabulationsAndConsultants
              detail={detail}
              selectedChannel={selectedChannel}
            />
          )}
        </>
      )}
    </div>
  );
}

import type {
  ChannelType,
  DailyRecord,
  FunnelVision,
  MonthlyConsolidation,
  OfficeId,
  OfficePremises,
} from '../types/funnel';
import { STAGE_RULES } from '../data/rulesAndDetails';

export interface ComputedStage {
  index: number;
  label: string;
  shortTitle: string;
  value: number;
  stepConnectorLabel: string | null; // Connector FROM previous stage to this stage, e.g. "↓ 63,8%" or "↓ ×2,9"
  baseRatioLabel: string; // e.g. "100,00% da base" or "2,9× a base"
  ruleSummary: string;
  channelRule: string;
}

export interface ComputedKpi {
  key: string;
  label: string;
  value: string;
  tooltip: string;
}

export interface ComputedFunnelResult {
  hasData: boolean;
  isOfficialMonthlySnapshot: boolean;
  aggregationNote: string;
  periodSummary: string;
  daysWithActivity: number;
  stages: ComputedStage[];
  kpis: ComputedKpi[]; // 6 KPIs matching Visual tab
  extraStats: { label: string; value: string }[];
}

export function formatInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Math.round(n).toLocaleString('pt-BR');
}

export function formatPct(ratio: number | null | undefined, decimals = 1): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatCurrency(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return val.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatStepConnector(curr: number, prev: number): string {
  if (!prev || prev <= 0 || !Number.isFinite(curr / prev)) return '—';
  const ratio = curr / prev;
  if (ratio > 1) {
    return `↓ ×${ratio.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  }
  return `↓ ${(ratio * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function formatBaseRatio(curr: number, base: number): string {
  if (!base || base <= 0 || !Number.isFinite(curr / base)) return '—';
  const ratio = curr / base;
  if (ratio > 1) {
    return `${ratio.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}× a base`;
  }
  return `${(ratio * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% da base`;
}

export function formatShortDatePt(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}`;
}

export function formatFullDatePt(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function parseTempoDays(tempo: string): number | null {
  if (!tempo || tempo === '—') return null;
  const match = tempo.match(/D\+(\d+)/i);
  if (!match) return null;
  return Number(match[1]);
}

export function computeChannelFunnel(params: {
  officeId: OfficeId;
  channel: ChannelType;
  vision: FunnelVision;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  presetMode: 'month-oct' | 'month-nov' | 'all' | 'single-day' | 'custom';
  dailyRecords: DailyRecord[];
  monthlyConsolidations: MonthlyConsolidation[];
  premises: OfficePremises;
}): ComputedFunnelResult {
  const {
    officeId,
    channel,
    vision,
    startDate,
    endDate,
    presetMode,
    dailyRecords,
    monthlyConsolidations,
    premises,
  } = params;

  const filteredDaily = dailyRecords
    .filter(
      (r) =>
        r.officeId === officeId &&
        r.channel === channel &&
        r.date >= startDate &&
        r.date <= endDate
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  // Check if we can use the official deduplicated monthly snapshot:
  // Only when preset is month-oct or month-nov AND no custom daily records were added/removed beyond the snapshot
  const targetYearMonth =
    presetMode === 'month-oct' ? '2026-10' : presetMode === 'month-nov' ? '2026-11' : null;

  const snapshot = targetYearMonth
    ? monthlyConsolidations.find(
        (m) =>
          m.officeId === officeId &&
          m.channel === channel &&
          m.yearMonth === targetYearMonth
      )
    : undefined;

  const hasCustomModificationsInMonth =
    targetYearMonth !== null &&
    filteredDaily.some((r) => r.isCustom || (snapshot && r.date > snapshot.lastCoveredDate));

  const useSnapshot = Boolean(snapshot && !hasCustomModificationsInMonth);

  if (!useSnapshot && filteredDaily.length === 0) {
    return {
      hasData: false,
      isOfficialMonthlySnapshot: false,
      aggregationNote: 'Nenhum registro encontrado no período selecionado',
      periodSummary: `${formatFullDatePt(startDate)} a ${formatFullDatePt(endDate)} · Sem registros`,
      daysWithActivity: 0,
      stages: STAGE_RULES.map((rule, idx) => ({
        index: idx,
        label:
          channel === 'Discador'
            ? vision === 'Únicos'
              ? rule.discadorLabelUnicos
              : rule.discadorLabelAcumulado
            : vision === 'Únicos'
              ? rule.agvLabelUnicos
              : rule.agvLabelAcumulado,
        shortTitle: rule.shortTitle,
        value: 0,
        stepConnectorLabel: idx === 0 ? null : '—',
        baseRatioLabel: '—',
        ruleSummary: rule.summary,
        channelRule: channel === 'Discador' ? rule.discadorRule : rule.agvRule,
      })),
      kpis: [
        { key: 'conv', label: 'CONVERSÃO BASE → CONTA', value: '—', tooltip: '' },
        { key: 'contas', label: 'CONTAS ABERTAS', value: '0', tooltip: '' },
        { key: 'cpcConta', label: 'CPC → CONTA', value: '—', tooltip: '' },
        {
          key: 'k4',
          label: channel === 'Discador' ? 'SPIN POR TELEFONE' : 'TRANSFERÊNCIAS POR DIA',
          value: '—',
          tooltip: '',
        },
        { key: 'custoConta', label: 'CUSTO POR CONTA', value: '—', tooltip: '' },
        { key: 'tempo', label: 'TEMPO ATÉ ABRIR', value: '—', tooltip: '' },
      ],
      extraStats: [],
    };
  }

  let base = 0;
  let discagens = 0;
  let discagensTentativasTotal = 0;
  let discagensUnicosTotal = 0;
  let atendidas = 0;
  let cpc = 0;
  let cpcUnicosForKpi = 0;
  let leads = 0;
  let contas = 0;
  let minutosCobrados = 0;
  let transferidosSinergy = 0;
  let chegaramRamal = 0;
  let smsEnviados = 0;
  let entreguesOperador = 0;
  let atendeuNinguemPegou = 0;
  let daysWithActivity = 0;
  let tempoAteAbrir = '—';
  let periodSummary = '';
  let aggregationNote = '';

  const isSingleDay = startDate === endDate;

  if (useSnapshot && snapshot) {
    base = snapshot.base;
    discagensTentativasTotal = snapshot.discagensTentativas;
    discagensUnicosTotal = snapshot.discagensUnicos;
    discagens = vision === 'Únicos' ? snapshot.discagensUnicos : snapshot.discagensTentativas;
    atendidas = vision === 'Únicos' ? snapshot.atendidasUnicos : snapshot.atendidasLigacoes;
    cpc = vision === 'Únicos' ? snapshot.cpcUnicos : snapshot.cpcAcumulado;
    cpcUnicosForKpi = vision === 'Únicos' ? snapshot.cpcUnicos : snapshot.cpcAcumulado;
    leads = vision === 'Únicos' ? snapshot.leadsUnicos : snapshot.leadsAcumulado;
    contas = snapshot.contas;
    minutosCobrados = snapshot.minutosCobrados ?? 0;
    transferidosSinergy = snapshot.transferidosSinergy ?? 0;
    chegaramRamal = snapshot.chegaramRamal ?? 0;
    smsEnviados = snapshot.smsEnviados ?? 0;
    entreguesOperador = snapshot.completadasAcumulado ?? 0;
    atendeuNinguemPegou = snapshot.atendeuNinguemPegou ?? 0;
    daysWithActivity = snapshot.daysWithDialing;
    tempoAteAbrir = snapshot.tempoAteAbrir;
    periodSummary = snapshot.periodDescription;
    aggregationNote =
      vision === 'Únicos'
        ? 'Consolidado oficial do mês (CNPJs/telefones únicos deduplicados)'
        : 'Consolidado oficial do mês (soma de eventos acumulados)';
  } else {
    for (const rec of filteredDaily) {
      base += rec.base;
      discagensTentativasTotal += rec.discagensTentativas;
      discagensUnicosTotal += rec.discagensUnicos;
      discagens += vision === 'Únicos' ? rec.discagensUnicos : rec.discagensTentativas;
      atendidas += vision === 'Únicos' ? rec.atendidasUnicos : rec.atendidasLigacoes;
      cpc += vision === 'Únicos' ? rec.cpcUnicos : rec.cpcAcumulado;
      cpcUnicosForKpi += vision === 'Únicos' ? rec.cpcUnicos : rec.cpcAcumulado;
      leads += vision === 'Únicos' ? rec.leadsUnicos : rec.leadsAcumulado;
      contas += rec.contas;
      minutosCobrados += rec.minutosCobrados ?? 0;
      transferidosSinergy += rec.transferidosSinergy ?? 0;
      chegaramRamal += rec.chegaramRamal ?? 0;
      smsEnviados += rec.smsEnviados ?? 0;
      entreguesOperador += rec.entreguesOperador ?? 0;
      atendeuNinguemPegou += rec.atendeuNinguemPegou ?? 0;
      if (rec.discagensTentativas > 0 || rec.discagensUnicos > 0) {
        daysWithActivity += 1;
      }
    }

    if (isSingleDay && filteredDaily.length === 1) {
      const rec = filteredDaily[0];
      tempoAteAbrir = rec.tempoAteAbrir || '—';
      const wk = rec.weekdayLabel ? ` (${rec.weekdayLabel})` : '';
      if (rec.discagensTentativas === 0 && rec.base === 0) {
        periodSummary = `Dia ${formatShortDatePt(rec.date)}${wk} · Sem discagem neste dia`;
      } else if (channel === 'Discador') {
        periodSummary = `Dia ${formatShortDatePt(rec.date)}${wk} · mailing do dia: ${formatInt(rec.base)} pares`;
      } else {
        periodSummary = `Dia ${formatShortDatePt(rec.date)}${wk} · ${formatInt(rec.base)} CNPJs trabalhados`;
      }
      aggregationNote = 'Dados exatos do dia selecionado';
    } else {
      // Median of available D+X weighted by contas
      const weightedDays: number[] = [];
      for (const rec of filteredDaily) {
        const d = parseTempoDays(rec.tempoAteAbrir);
        if (d !== null && rec.contas > 0) {
          for (let i = 0; i < rec.contas; i++) weightedDays.push(d);
        }
      }
      if (weightedDays.length > 0) {
        weightedDays.sort((a, b) => a - b);
        const mid = Math.floor(weightedDays.length / 2);
        tempoAteAbrir = `D+${weightedDays[mid]}`;
      } else {
        tempoAteAbrir = '—';
      }

      const firstRec = filteredDaily[0];
      const lastRec = filteredDaily[filteredDaily.length - 1];
      periodSummary = `${formatShortDatePt(firstRec.date)} a ${formatShortDatePt(lastRec.date)} (${firstRec.date.slice(0, 4)}) · ${daysWithActivity} ${daysWithActivity === 1 ? 'dia' : 'dias'} com discagem`;
      aggregationNote =
        vision === 'Únicos'
          ? 'Agregação diária do período personalizado (soma dos únicos diários)'
          : 'Agregação diária do período personalizado (eventos acumulados)';
    }
  }

  const rawValues = [base, discagens, atendidas, cpc, leads, contas];
  const stages: ComputedStage[] = STAGE_RULES.map((rule, idx) => {
    const val = rawValues[idx];
    const prev = idx > 0 ? rawValues[idx - 1] : 0;
    const label =
      channel === 'Discador'
        ? vision === 'Únicos'
          ? rule.discadorLabelUnicos
          : rule.discadorLabelAcumulado
        : vision === 'Únicos'
          ? rule.agvLabelUnicos
          : rule.agvLabelAcumulado;

    return {
      index: idx,
      label,
      shortTitle: rule.shortTitle,
      value: val,
      stepConnectorLabel: idx === 0 ? null : formatStepConnector(val, prev),
      baseRatioLabel: formatBaseRatio(val, base),
      ruleSummary: rule.summary,
      channelRule: channel === 'Discador' ? rule.discadorRule : rule.agvRule,
    };
  });

  // Compute KPIs matching Visual sheet formulas
  const convBaseConta = base > 0 ? `${(contas / base * 100).toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%` : '—';
  const cpcToConta = cpcUnicosForKpi > 0 ? `${(contas / cpcUnicosForKpi * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : '—';

  let k4Label = '';
  let k4Value = '—';
  if (channel === 'Discador') {
    k4Label = isSingleDay ? 'SPIN POR TELEFONE (DIA)' : 'SPIN POR TELEFONE';
    if (discagensUnicosTotal > 0) {
      k4Value = `${(discagensTentativasTotal / discagensUnicosTotal).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`;
    }
  } else {
    if (isSingleDay) {
      k4Label = 'TRANSFERIDOS NO DIA';
      k4Value = formatInt(transferidosSinergy);
    } else {
      k4Label = 'TRANSFERÊNCIAS POR DIA';
      k4Value =
        daysWithActivity > 0
          ? Math.round(transferidosSinergy / daysWithActivity).toLocaleString('pt-BR')
          : '—';
    }
  }

  // Cost calculation
  let custoTotal: number | null = null;
  if (channel === 'Discador') {
    custoTotal = minutosCobrados * premises.tarifaDiscadorPorMinuto;
  } else {
    // AGV cost from premises if single month
    const ym = startDate.slice(0, 7);
    const sameMonth = ym === endDate.slice(0, 7);
    if (sameMonth && premises.custoAgvMensal[ym] !== null && premises.custoAgvMensal[ym] !== undefined) {
      custoTotal = premises.custoAgvMensal[ym];
    }
  }

  const custoPorContaStr =
    custoTotal !== null && contas > 0 ? formatCurrency(custoTotal / contas) : '—';

  const kpis: ComputedKpi[] = [
    {
      key: 'conversaoBaseConta',
      label: 'CONVERSÃO BASE → CONTA',
      value: convBaseConta,
      tooltip: 'Contas abertas ÷ Base inicial do canal.',
    },
    {
      key: 'contasAbertas',
      label: 'CONTAS ABERTAS',
      value: formatInt(contas),
      tooltip: 'Total de contas C6 PJ abertas atribuídas aos contatos do período.',
    },
    {
      key: 'cpcConta',
      label: 'CPC → CONTA',
      value: cpcToConta,
      tooltip: 'Contas abertas ÷ CPC no período.',
    },
    {
      key: channel === 'Discador' ? 'spin' : 'transferenciasDia',
      label: k4Label,
      value: k4Value,
      tooltip:
        channel === 'Discador'
          ? 'Tentativas de ligação ÷ Telefones distintos discados.'
          : isSingleDay
            ? 'Total de chamadas transferidas pela Sinergy neste dia.'
            : 'Transferências da Sinergy ÷ Dias ativos com discagem.',
    },
    {
      key: 'custoPorConta',
      label: 'CUSTO POR CONTA',
      value: custoPorContaStr,
      tooltip:
        channel === 'Discador'
          ? `Minutos cobrados (${formatInt(minutosCobrados)} min) × Tarifa (${formatCurrency(premises.tarifaDiscadorPorMinuto)}/min) ÷ Contas.`
          : 'Custo mensal do AGV (configurável em Premissas) ÷ Contas.',
    },
    {
      key: 'tempoAteAbrir',
      label: 'TEMPO ATÉ ABRIR',
      value: tempoAteAbrir,
      tooltip: 'Mediana de dias entre a 1ª indicação/lead e a abertura efetiva da conta.',
    },
  ];

  const extraStats: { label: string; value: string }[] =
    channel === 'Discador'
      ? [
          { label: 'Minutos cobrados', value: `${formatInt(minutosCobrados)} min` },
          {
            label: 'Custo estimado telefonia',
            value: custoTotal !== null ? formatCurrency(custoTotal) : '—',
          },
          { label: 'Entregues ao operador', value: formatInt(entreguesOperador) },
          { label: 'Abandono (ninguém pegou)', value: formatInt(atendeuNinguemPegou) },
        ]
      : [
          {
            label: 'Spin por CNPJ',
            value:
              discagensUnicosTotal > 0
                ? `${(discagensTentativasTotal / discagensUnicosTotal).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`
                : '—',
          },
          { label: 'Transferidos (Sinergy)', value: formatInt(transferidosSinergy) },
          { label: 'Chegaram ao ramal (CDR)', value: formatInt(chegaramRamal) },
          { label: 'SMS Landing enviados', value: formatInt(smsEnviados) },
        ];

  return {
    hasData: true,
    isOfficialMonthlySnapshot: useSnapshot,
    aggregationNote,
    periodSummary,
    daysWithActivity,
    stages,
    kpis,
    extraStats,
  };
}

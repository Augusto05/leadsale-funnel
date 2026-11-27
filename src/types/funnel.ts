export type OfficeId = 'SISCOM' | 'ABJ';
export type ChannelType = 'Discador' | 'AGV';
export type FunnelVision = 'Únicos' | 'Acumulado';

export interface OfficeProfile {
  id: OfficeId;
  name: string;
  fullName: string;
  discadorSubtitle: string;
  agvSubtitle: string;
  discadorFootnote: string;
  agvFootnote: string;
  referenceDateNote: string;
}

export interface DailyRecord {
  id: string; // `${officeId}|${channel}|${date}`
  officeId: OfficeId;
  channel: ChannelType;
  date: string; // YYYY-MM-DD
  weekdayLabel?: string; // e.g. "qui", "sex"
  isCustom?: boolean;

  // Core 6 funnel stages (both visions)
  base: number; // Mailing novo (pares) or CNPJs discados
  discagensTentativas: number; // Acumulado stage 2
  discagensUnicos: number; // Únicos stage 2 (telefones discados / CNPJs discados)
  atendidasLigacoes: number; // Acumulado stage 3
  atendidasUnicos: number; // Únicos stage 3
  cpcAcumulado: number; // Acumulado stage 4
  cpcUnicos: number; // Únicos stage 4
  leadsAcumulado: number; // Acumulado stage 5
  leadsUnicos: number; // Únicos stage 5
  contas: number; // Stage 6 (both)
  tempoAteAbrir: string; // e.g. "D+0", "D+1", "—"

  // Discador specific raw fields
  reenviosDuplicados?: number;
  listaIndicados?: number;
  entreguesOperador?: number;
  atendeuNinguemPegou?: number;
  minutosCobrados?: number;
  mailingsCarregados?: string;

  // AGV specific raw fields
  completadasInteragiu?: number;
  transferidosSinergy?: number;
  chegaramRamal?: number;
  smsEnviados?: number;
}

export interface MonthlyConsolidation {
  officeId: OfficeId;
  channel: ChannelType;
  yearMonth: string; // '2026-10' | '2026-11'
  label: string; // 'Outubro 2026'
  periodDescription: string; // 'Outubro 2026 · 01/10 a 30/10 · 21 dias com discagem'
  daysWithDialing: number;
  lastCoveredDate: string; // e.g. '2026-10-30' or '2026-11-13'

  base: number;
  discagensTentativas: number;
  discagensUnicos: number;
  atendidasLigacoes: number;
  atendidasUnicos: number;
  completadasAcumulado?: number;
  completadasUnicos?: number;
  cpcAcumulado: number;
  cpcUnicos: number;
  leadsAcumulado: number;
  leadsUnicos: number;
  contas: number;
  tempoAteAbrir: string;

  // Extra metrics ("Também no período")
  minutosCobrados?: number;
  transferidosSinergy?: number;
  chegaramRamal?: number;
  smsEnviados?: number;
  caixaPostalMaquina?: number;
  atendeuNinguemPegou?: number;
  ligacoesManuais?: number;
  campanhasBreakdown?: { label: string; value: string; note?: string }[];
}

export interface TabulationRow {
  name: string;
  qty: number;
  pctTotal: number;
  category: string; // 'CPC (produtiva)' | 'improdutiva' | 'conversou' | 'sem conversa' | 'máquina' | '—'
}

export interface ConsultantRow {
  operator: string;
  callsOrTransfers: number;
  cpc?: number;
  leads?: number;
  contas: number;
}

export interface MonthlyDetailC6 {
  officeId: OfficeId;
  channel: ChannelType;
  yearMonth: string;
  totalTabulationsBase: number;
  tabulations: TabulationRow[];
  consultants: ConsultantRow[];
}

export interface ChannelGoals {
  pctMailingTrabalhado: number; // 1.0 = 100%
  spin: number; // 3.0
  pctAtendidasTentativas: number; // 0.15 or 0.35
  pctCpcCompletadas: number; // 0.70
  pctLeadsCpc: number; // 0.15
  pctContasLeads: number; // 0.40
  custoPorContaMax: number; // 40
}

export interface OfficePremises {
  officeId: OfficeId;
  tarifaDiscadorPorMinuto: number; // 0.038
  custoAgvMensal: Record<string, number | null>; // '2026-10': null
  metas: {
    Discador: ChannelGoals;
    AGV: ChannelGoals;
  };
}

export interface StageRuleInfo {
  stageIndex: number;
  shortTitle: string;
  discadorLabelUnicos: string;
  discadorLabelAcumulado: string;
  agvLabelUnicos: string;
  agvLabelAcumulado: string;
  summary: string;
  discadorRule: string;
  agvRule: string;
}

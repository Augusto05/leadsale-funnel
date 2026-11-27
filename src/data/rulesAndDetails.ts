import type {
MonthlyConsolidation,
MonthlyDetailC6,
OfficeId,
OfficePremises,
OfficeProfile,
StageRuleInfo,
} from '../types/funnel';
import { MONTHLY_DETAILS_C6 as SISCOM_DETAILS_C6 } from './c6DetailsSeed';
import { ABJ_MONTHLY_CONSOLIDATIONS, ABJ_MONTHLY_DETAILS_C6 } from './abjMonthly';
export const OFFICE_PROFILES: Record<OfficeId, OfficeProfile> = {
SISCOM: {
id: 'SISCOM',
name: 'SISCOM',
fullName: 'SISCOM · Consultoria C6 Bank',
discadorSubtitle: '● Discador Lemit Vox · campanha C6 BANK - UNIFICADOS',
agvSubtitle: '● AGV Sinergy · TRANSFERENCIA, SMS e LIGHT',
discadorFootnote:
'* Mailing = pares CNPJ + telefone dos mailings novos carregados na Lemit (sem reenvios "falha"/"não classificado" e sem arquivo duplicado no mesmo dia). No dia: o mailing subido naquele dia; os discados podem ser de mailings de dias anteriores.',
agvFootnote:
'Base do AGV = CNPJs com discagem no período (o mailing total da Sinergy não está no BigQuery). Custo do AGV: configurável em Premissas. Passe o mouse ou clique em cada etapa para ver a regra exata.',
referenceDateNote:
'Chamado #287 · base inicial até 13/11/2026 (CDR Lemit + BigQuery Sinergy + CRM SISCOM). Pronto para atualização diária até hoje.',
},
ABJ: {
id: 'ABJ',
name: 'ABJ',
fullName: 'ABJ · Consultoria C6 Bank',
discadorSubtitle: '● Discador Lemit Vox · campanha C6DISCADOR',
agvSubtitle: '● AGV · Operação C6 Bank ABJ',
discadorFootnote:
'* Base = telefones únicos discados na campanha C6DISCADOR (o relatório de mailings subidos na Lemit não vem no CDR). CPC, Leads e Contas seguem as regras PF_CPC, PF_INDICACAO e Performance.',
agvFootnote:
'Base do AGV = CNPJs com discagem no período para o escritório ABJ. Custo e metas configuráveis na aba Premissas.',
referenceDateNote:
'CDR Lemit Vox (C6DISCADOR) + Tabulações CRM + Contas Performance até 27/11/2026.',
},
};
export const STAGE_RULES: StageRuleInfo[] = [
{
stageIndex: 0,
shortTitle: 'Base / Mailing',
discadorLabelUnicos: 'Mailing*',
discadorLabelAcumulado: 'Mailing*',
agvLabelUnicos: 'Base',
agvLabelAcumulado: 'Base',
summary:
'Volume de entrada disponibilizado ou trabalhado no canal no período selecionado.',
discadorRule:
'Pares CNPJ + telefone dos mailings novos carregados na campanha UNIFICADOS (4440) da Lemit. Ficam de fora: reenvios ("falha", "não classificado", "ajustado", "V2"), listas de indicados e arquivos duplicados no mesmo dia.',
agvRule:
'O mailing total bruto da Sinergy não fica armazenado no BigQuery; por isso, a Base corresponde ao nº de CNPJs únicos com ao menos 1 tentativa de discagem no período.',
},
{
stageIndex: 1,
shortTitle: 'Discagens',
discadorLabelUnicos: 'Discagens',
discadorLabelAcumulado: 'Discagens · tentativas',
agvLabelUnicos: 'Discagens',
agvLabelAcumulado: 'Discagens · tentativas',
summary:
'Esforço de acionamento realizado pelo canal. Na visão Únicos mede alcance distinto; na visão Acumulado mede volume total de tentativas (Spin).',
discadorRule:
'Extraído do CDR da Lemit Vox (campanha C6 BANK - UNIFICADOS). Acumulado = total de tentativas disparadas; Únicos = telefones distintos discados (podem incluir contatos de mailings carregados em dias anteriores).',
agvRule:
'BigQuery (resultado_chamadas_detalhado), campanhas TRANSFERENCIA, SMS e LIGHT, excluindo "Bloqueio" (linhas idênticas contam 1 vez). Acumulado = tentativas; Únicos = CNPJs distintos.',
},
{
stageIndex: 2,
shortTitle: 'Atendidas (Pessoa)',
discadorLabelUnicos: 'Atendidas',
discadorLabelAcumulado: 'Atendidas · ligações',
agvLabelUnicos: 'Atendidas',
agvLabelAcumulado: 'Atendidas · ligações',
summary:
'Chamadas efetivamente atendidas por pessoa humana, descartando caixa postal, secretária eletrônica e atendimento automático.',
discadorRule:
'Chamadas com código SIP 200 classificadas com AMD "Pessoa" pela Lemit/Khomp ou efetivamente entregues a um operador. Ligações em caixa postal/máquina (AMD) ficam fora do funil.',
agvRule:
'Registros com resultado "Atendido" na Sinergy. Chamadas classificadas como "Atendimento Eletrônico" (máquina/caixa postal) ficam de fora.',
},
{
stageIndex: 3,
shortTitle: 'CPC (Contato com a Pessoa Certa)',
discadorLabelUnicos: 'CPC',
discadorLabelAcumulado: 'CPC · tabulações',
agvLabelUnicos: 'CPC',
agvLabelAcumulado: 'CPC · interações',
summary:
'Interações produtivas onde houve diálogo qualificado ou identificação junto ao decisor/empresa (a partir desta etapa o funil único é medido em CNPJs).',
discadorRule:
'Tabulações do CRM casadas à chamada da Lemit via webhook (99,7% de match por telefone e horário), pertencentes à lista oficial PF_CPC da tela Performance (inclui "Retorno de Ligação", "Lead Indicado", "Sem Interesse", "Agendar Retorno", etc.).',
agvRule:
'Tabela ultima_interacao_detalhada no BigQuery com flag cpc = 1 marcada pela árvore conversacional do robô Sinergy.',
},
{
stageIndex: 4,
shortTitle: 'Leads / Indicações',
discadorLabelUnicos: 'Leads',
discadorLabelAcumulado: 'Leads · tabulações',
agvLabelUnicos: 'Leads (transf./SMS)',
agvLabelAcumulado: 'Leads (transf./SMS)',
summary:
'Empresas que demonstraram interesse/qualificação e avançaram para indicação C6, transferência a consultor ou envio de link via SMS.',
discadorRule:
'Tabulação de indicação no CRM (lista PF_INDICACAO: Lead Indicado, Promessa, Enviada p/ análise, Conta aberta) registrada em até 14 dias após a chamada.',
agvRule:
'Registros com flag boleto = 1 na Sinergy: cliente transferido ao ramal do escritório (campanha TRANSFERENCIA) ou SMS da landing page enviado (campanha SMS/LIGHT).',
},
{
stageIndex: 5,
shortTitle: 'Contas Abertas',
discadorLabelUnicos: 'Contas abertas',
discadorLabelAcumulado: 'Contas abertas',
agvLabelUnicos: 'Contas abertas',
agvLabelAcumulado: 'Contas abertas',
summary:
'Conversão final confirmada: contas PJ C6 efetivamente abertas originadas pelos contatos do canal.',
discadorRule:
'Régua oficial do Ranking/Performance (pf_abertas): cruzamento da tabulação Conta Aberta no CRM + relatório Analítico do C6 Bank, com data de abertura igual ou posterior ao dia da chamada.',
agvRule:
'Régua oficial pf_abertas com abertura na data do lead ou posterior (inclui contas abertas via atendimento de transferência no ramal e via auto-atendimento na Landing Page do SMS).',
},
];
export const KPI_RULES: Record<string, string> = {
conversaoBaseConta:
'Contas abertas divididas pela Base inicial (Mailing no Discador ou CNPJs trabalhados no AGV). Mede a eficiência ponta a ponta da base.',
contasAbertas:
'Total de contas PJ C6 Bank efetivamente abertas atribuídas aos contatos acionados no período (régua pf_abertas).',
cpcConta:
'Contas abertas divididas pelo volume de CPC. Mede o aproveitamento comercial após falar com a pessoa certa.',
spin:
'Média de tentativas de ligação por telefone/CNPJ distinto discado (Tentativas ÷ Discados únicos). Indica a renitência do discador.',
transferenciasDia:
'Média de chamadas transferidas pelo robô Sinergy (status TRANSFERIDO) por dia ativo de operação (ou total transferido quando filtrado um único dia).',
custoPorConta:
'Custo operacional do canal no período dividido pelo nº de contas abertas. No Discador = (Minutos cobrados × Tarifa Lemit R$/min) ÷ Contas. No AGV = Custo mensal configurado em Premissas ÷ Contas.',
tempoAteAbrir:
'Mediana de dias corridos entre a 1ª indicação/lead e a data efetiva de abertura da conta no C6 Bank (ex: D+0 = abriu no mesmo dia).',
};
export const MONTHLY_CONSOLIDATIONS: MonthlyConsolidation[] = [
{
officeId: 'SISCOM',
channel: 'Discador',
yearMonth: '2026-10',
label: 'Outubro 2026',
periodDescription: 'Outubro 2026 · 01/10 a 30/10 · 21 dias com discagem',
daysWithDialing: 21,
lastCoveredDate: '2026-10-30',
base: 369492,
discagensTentativas: 1088955,
discagensUnicos: 235814,
atendidasLigacoes: 35104,
atendidasUnicos: 26780,
completadasAcumulado: 26180,
completadasUnicos: 21969,
cpcAcumulado: 15706,
cpcUnicos: 13633,
leadsAcumulado: 610,
leadsUnicos: 529,
contas: 36,
tempoAteAbrir: 'D+0',
minutosCobrados: 21093,
caixaPostalMaquina: 184509,
atendeuNinguemPegou: 8924,
ligacoesManuais: 20335,
},
{
officeId: 'SISCOM',
channel: 'Discador',
yearMonth: '2026-11',
label: 'Novembro 2026',
periodDescription: 'Novembro 2026 · 03/11 a 09/11 · 5 dias com discagem',
daysWithDialing: 5,
lastCoveredDate: '2026-11-13',
base: 68156,
discagensTentativas: 71482,
discagensUnicos: 15376,
atendidasLigacoes: 5681,
atendidasUnicos: 4214,
completadasAcumulado: 3613,
completadasUnicos: 3091,
cpcAcumulado: 3177,
cpcUnicos: 2798,
leadsAcumulado: 197,
leadsUnicos: 162,
contas: 0,
tempoAteAbrir: '—',
minutosCobrados: 1873,
caixaPostalMaquina: 25115,
atendeuNinguemPegou: 2068,
ligacoesManuais: 5747,
},
{
officeId: 'SISCOM',
channel: 'AGV',
yearMonth: '2026-10',
label: 'Outubro 2026',
periodDescription: 'Outubro 2026 · 01/10 a 30/10 · 20 dias com discagem',
daysWithDialing: 20,
lastCoveredDate: '2026-10-30',
base: 854009,
discagensTentativas: 2923828,
discagensUnicos: 854009,
atendidasLigacoes: 277548,
atendidasUnicos: 200031,
completadasAcumulado: 74030,
completadasUnicos: 61213,
cpcAcumulado: 31909,
cpcUnicos: 27382,
leadsAcumulado: 3160,
leadsUnicos: 2936,
contas: 195,
tempoAteAbrir: 'D+1',
caixaPostalMaquina: 1418097,
transferidosSinergy: 1146,
chegaramRamal: 959,
smsEnviados: 1378,
campanhasBreakdown: [
{ label: 'Campanha TRANSFERENCIA: leads / contas', value: '1.464 / 95', note: '1.368.561 tentativas' },
{ label: 'Campanha SMS: leads / contas', value: '1.557 / 105', note: '1.555.267 tentativas' },
],
},
{
officeId: 'SISCOM',
channel: 'AGV',
yearMonth: '2026-11',
label: 'Novembro 2026',
periodDescription: 'Novembro 2026 · 03/11 a 12/11 · 8 dias com discagem',
daysWithDialing: 8,
lastCoveredDate: '2026-11-12',
base: 577604,
discagensTentativas: 1683510,
discagensUnicos: 577604,
atendidasLigacoes: 157312,
atendidasUnicos: 129637,
completadasAcumulado: 49203,
completadasUnicos: 40881,
cpcAcumulado: 23122,
cpcUnicos: 19669,
leadsAcumulado: 1904,
leadsUnicos: 1692,
contas: 66,
tempoAteAbrir: 'D+0',
caixaPostalMaquina: 793909,
transferidosSinergy: 1153,
chegaramRamal: 1200,
smsEnviados: 466,
campanhasBreakdown: [
{ label: 'Campanha TRANSFERENCIA: leads / contas', value: '1.396 / 55', note: '1.222.872 tentativas' },
{ label: 'Campanha SMS: leads / contas', value: '264 / 10', note: '435.639 tentativas' },
{ label: 'Campanha LIGHT: leads / contas', value: '48 / 1', note: '24.999 tentativas' },
],
},
...ABJ_MONTHLY_CONSOLIDATIONS,
];
export const DEFAULT_PREMISES: Record<OfficeId, OfficePremises> = {
SISCOM: {
officeId: 'SISCOM',
tarifaDiscadorPorMinuto: 0.038,
custoAgvMensal: {
'2026-10': null,
'2026-11': null,
},
metas: {
Discador: {
pctMailingTrabalhado: 1.0,
spin: 3.0,
pctAtendidasTentativas: 0.15,
pctCpcCompletadas: 0.7,
pctLeadsCpc: 0.15,
pctContasLeads: 0.4,
custoPorContaMax: 40,
},
AGV: {
pctMailingTrabalhado: 1.0,
spin: 3.0,
pctAtendidasTentativas: 0.35,
pctCpcCompletadas: 0.7,
pctLeadsCpc: 0.15,
pctContasLeads: 0.4,
custoPorContaMax: 40,
},
},
},
ABJ: {
officeId: 'ABJ',
tarifaDiscadorPorMinuto: 0.038,
custoAgvMensal: {
'2026-10': null,
'2026-11': null,
},
metas: {
Discador: {
pctMailingTrabalhado: 1.0,
spin: 3.0,
pctAtendidasTentativas: 0.15,
pctCpcCompletadas: 0.7,
pctLeadsCpc: 0.15,
pctContasLeads: 0.4,
custoPorContaMax: 40,
},
AGV: {
pctMailingTrabalhado: 1.0,
spin: 3.0,
pctAtendidasTentativas: 0.35,
pctCpcCompletadas: 0.7,
pctLeadsCpc: 0.15,
pctContasLeads: 0.4,
custoPorContaMax: 40,
},
},
},
};
export const MONTHLY_DETAILS_C6: MonthlyDetailC6[] = [
...SISCOM_DETAILS_C6,
...ABJ_MONTHLY_DETAILS_C6,
];
export const ECOSYSTEM_CONTEXT = {
fontes: [
{
title: 'Discador (Lemit Vox)',
text: 'CDRs da Lemit Vox das campanhas ativas C6 Bank (ex: UNIFICADOS 4440). O CDR bruto não traz CNPJ nem preço; o vínculo Telefone → CNPJ é feito pelas chamadas entregues ao CRM (crm_lemitvox_chamadas, 99,7% de match por telefone e horário).',
},
{
title: 'CRM LeadSale · Performance & Ranking',
text: 'CPC, Leads e Contas seguem exatamente as regras das telas Performance e Ranking do ecossistema LeadSale: listas PF_CPC e PF_INDICACAO (até 14 dias após a chamada) e régua pf_abertas + Analítico do C6 Bank.',
},
{
title: 'AGV (Sinergy · BigQuery)',
text: 'Tabelas resultado_chamadas_detalhado e ultima_interacao_detalhada no BigQuery (campanhas TRANSFERENCIA, SMS e LIGHT). Leads que convertem via Landing Page do SMS entram no funil do AGV.',
},
],
observacoesImportantes: [
'Acumulado = eventos totais (tentativas de ligação, tabulações, interações). Únicos = empresas/telefones distintos (telefone no início do funil do discador; CNPJ do CPC em diante).',
'No discador, a tabulação "Retorno de Ligação" (queda no meio da conversa com cliente) conta como CPC produtivo, exatamente como na tela Performance.',
'Na visão de um mês fechado oficial, os números Únicos são deduplicados no mês inteiro (por isso Mês Únicos é menor que a soma simples dos dias). Em recortes de datas personalizados, os valores diários do intervalo são agregados.',
'Na SISCOM, o discador UNIFICADOS na Lemit parou em 09/11 às 10h38 no recorte inicial do chamado #287; novos dias até hoje podem ser adicionados na aba Dados Brutos.',
],
};

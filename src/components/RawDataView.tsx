import { useState } from 'react';
import {
  ClipboardPaste,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ChannelType, DailyRecord, OfficeId } from '../types/funnel';
import { formatFullDatePt, formatInt, formatPct } from '../utils/funnelAggregator';

interface RawDataViewProps {
  officeId: OfficeId;
  onChangeOffice: (office: OfficeId) => void;
  startDate: string;
  endDate: string;
  allDailyRecords: DailyRecord[];
  customRecordsCount: number;
  onUpsertRecord: (rec: Omit<DailyRecord, 'id'>) => void;
  onUpsertBatch: (recs: Omit<DailyRecord, 'id'>[]) => void;
  onDeleteRecord: (id: string) => void;
  onResetCustom: () => void;
}

const WEEKDAYS_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function getWeekdayPt(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  return WEEKDAYS_PT[dt.getDay()] ?? '';
}

export function RawDataView({
  officeId,
  onChangeOffice,
  startDate,
  endDate,
  allDailyRecords,
  customRecordsCount,
  onUpsertRecord,
  onUpsertBatch,
  onDeleteRecord,
  onResetCustom,
}: RawDataViewProps) {
  const [activeChannel, setActiveChannel] = useState<ChannelType>('Discador');
  const [filterBySelectedPeriod, setFilterBySelectedPeriod] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchText, setBatchText] = useState('');
  const [batchError, setBatchError] = useState<string | null>(null);

  // Single record form state
  const [formDate, setFormDate] = useState('2026-11-14');
  const [formBase, setFormBase] = useState('0');
  const [formTentativas, setFormTentativas] = useState('0');
  const [formDiscadosUnicos, setFormDiscadosUnicos] = useState('0');
  const [formAtendidasUnicos, setFormAtendidasUnicos] = useState('0');
  const [formAtendidasLigacoes, setFormAtendidasLigacoes] = useState('0');
  const [formCpcUnicos, setFormCpcUnicos] = useState('0');
  const [formCpcAcum, setFormCpcAcum] = useState('0');
  const [formLeadsUnicos, setFormLeadsUnicos] = useState('0');
  const [formLeadsAcum, setFormLeadsAcum] = useState('0');
  const [formContas, setFormContas] = useState('0');
  const [formTempoAbrir, setFormTempoAbrir] = useState('D+0');
  // Discador extras
  const [formReenvios, setFormReenvios] = useState('0');
  const [formEntregues, setFormEntregues] = useState('0');
  const [formAbandono, setFormAbandono] = useState('0');
  const [formMinutos, setFormMinutos] = useState('0');
  const [formMailings, setFormMailings] = useState('');
  // AGV extras
  const [formCompletadasAgv, setFormCompletadasAgv] = useState('0');
  const [formTransferidos, setFormTransferidos] = useState('0');
  const [formRamal, setFormRamal] = useState('0');
  const [formSms, setFormSms] = useState('0');

  const records = allDailyRecords.filter((r) => {
    if (r.officeId !== officeId) return false;
    if (r.channel !== activeChannel) return false;
    if (filterBySelectedPeriod && (r.date < startDate || r.date > endDate)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchDate = r.date.includes(q) || formatFullDatePt(r.date).includes(q);
      const matchMailing = (r.mailingsCarregados ?? '').toLowerCase().includes(q);
      return matchDate || matchMailing;
    }
    return true;
  });

  const openNewModal = () => {
    const lastDate =
      records.length > 0 ? records[records.length - 1].date : '2026-11-13';
    const [y, m, d] = lastDate.split('-').map(Number);
    const nextDt = new Date(y, m - 1, d + 1);
    const nextIso = `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, '0')}-${String(nextDt.getDate()).padStart(2, '0')}`;

    setFormDate(nextIso);
    setFormBase('0');
    setFormTentativas('0');
    setFormDiscadosUnicos('0');
    setFormAtendidasUnicos('0');
    setFormAtendidasLigacoes('0');
    setFormCpcUnicos('0');
    setFormCpcAcum('0');
    setFormLeadsUnicos('0');
    setFormLeadsAcum('0');
    setFormContas('0');
    setFormTempoAbrir('—');
    setFormReenvios('0');
    setFormEntregues('0');
    setFormAbandono('0');
    setFormMinutos('0');
    setFormMailings('');
    setFormCompletadasAgv('0');
    setFormTransferidos('0');
    setFormRamal('0');
    setFormSms('0');
    setIsModalOpen(true);
  };

  const openEditModal = (rec: DailyRecord) => {
    setFormDate(rec.date);
    setFormBase(String(rec.base));
    setFormTentativas(String(rec.discagensTentativas));
    setFormDiscadosUnicos(String(rec.discagensUnicos));
    setFormAtendidasUnicos(String(rec.atendidasUnicos));
    setFormAtendidasLigacoes(String(rec.atendidasLigacoes));
    setFormCpcUnicos(String(rec.cpcUnicos));
    setFormCpcAcum(String(rec.cpcAcumulado));
    setFormLeadsUnicos(String(rec.leadsUnicos));
    setFormLeadsAcum(String(rec.leadsAcumulado));
    setFormContas(String(rec.contas));
    setFormTempoAbrir(rec.tempoAteAbrir || '—');
    setFormReenvios(String(rec.reenviosDuplicados ?? 0));
    setFormEntregues(String(rec.entreguesOperador ?? 0));
    setFormAbandono(String(rec.atendeuNinguemPegou ?? 0));
    setFormMinutos(String(rec.minutosCobrados ?? 0));
    setFormMailings(rec.mailingsCarregados ?? '');
    setFormCompletadasAgv(String(rec.completadasInteragiu ?? 0));
    setFormTransferidos(String(rec.transferidosSinergy ?? 0));
    setFormRamal(String(rec.chegaramRamal ?? 0));
    setFormSms(String(rec.smsEnviados ?? 0));
    setIsModalOpen(true);
  };

  const handleSaveSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = (s: string) => Math.max(0, Number(s.replace(/\./g, '').replace(',', '.')) || 0);

    const baseVal = cleanNum(formBase);
    const discUnic = activeChannel === 'AGV' && cleanNum(formDiscadosUnicos) === 0 ? baseVal : cleanNum(formDiscadosUnicos);
    const atendUnic = cleanNum(formAtendidasUnicos);
    const atendAcum = cleanNum(formAtendidasLigacoes) || atendUnic;
    const cpcUnic = cleanNum(formCpcUnicos);
    const cpcAc = cleanNum(formCpcAcum) || cpcUnic;
    const leadsUnic = cleanNum(formLeadsUnicos);
    const leadsAc = cleanNum(formLeadsAcum) || leadsUnic;

    onUpsertRecord({
      officeId,
      channel: activeChannel,
      date: formDate,
      weekdayLabel: getWeekdayPt(formDate),
      base: baseVal,
      discagensTentativas: cleanNum(formTentativas),
      discagensUnicos: discUnic,
      atendidasUnicos: atendUnic,
      atendidasLigacoes: atendAcum,
      cpcUnicos: cpcUnic,
      cpcAcumulado: cpcAc,
      leadsUnicos: leadsUnic,
      leadsAcumulado: leadsAc,
      contas: cleanNum(formContas),
      tempoAteAbrir: formTempoAbrir.trim() || '—',
      ...(activeChannel === 'Discador'
        ? {
            reenviosDuplicados: cleanNum(formReenvios),
            listaIndicados: 0,
            entreguesOperador: cleanNum(formEntregues),
            atendeuNinguemPegou: cleanNum(formAbandono),
            minutosCobrados: cleanNum(formMinutos),
            mailingsCarregados: formMailings.trim(),
          }
        : {
            completadasInteragiu: cleanNum(formCompletadasAgv),
            transferidosSinergy: cleanNum(formTransferidos),
            chegaramRamal: cleanNum(formRamal),
            smsEnviados: cleanNum(formSms),
          }),
    });
    setIsModalOpen(false);
  };

  const handleBatchImport = () => {
    setBatchError(null);
    const lines = batchText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setBatchError('Cole ao menos uma linha separada por TAB ou ponto-e-vírgula.');
      return;
    }

    const parsed: Omit<DailyRecord, 'id'>[] = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].includes('\t') ? lines[i].split('\t') : lines[i].split(';');
      if (cols.length < 6) {
        setBatchError(
          `Linha ${i + 1} possui apenas ${cols.length} colunas. Esperado: Data, Base, Tentativas, Discados Únicos, Atendidos, CPC, Leads, Contas (opcional: Minutos/Transf).`
        );
        return;
      }

      // Parse date YYYY-MM-DD or DD/MM/YYYY or DD/MM
      let rawDate = cols[0].trim();
      let isoDate = '';
      const dmyFull = rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      const dmyShort = rawDate.match(/^(\d{1,2})\/(\d{1,2})/);
      const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (isoMatch) {
        isoDate = rawDate.slice(0, 10);
      } else if (dmyFull) {
        isoDate = `${dmyFull[3]}-${dmyFull[2].padStart(2, '0')}-${dmyFull[1].padStart(2, '0')}`;
      } else if (dmyShort) {
        isoDate = `2026-${dmyShort[2].padStart(2, '0')}-${dmyShort[1].padStart(2, '0')}`;
      } else {
        // skip header line if first line has letters
        if (i === 0) continue;
        setBatchError(`Data inválida na linha ${i + 1}: "${rawDate}". Use DD/MM/2026 ou AAAA-MM-DD.`);
        return;
      }

      const toN = (v?: string) =>
        Math.max(0, Number((v ?? '0').trim().replace(/\./g, '').replace(',', '.')) || 0);

      const base = toN(cols[1]);
      const tentativas = toN(cols[2]);
      const discUnic = toN(cols[3]) || base;
      const atend = toN(cols[4]);
      const cpc = toN(cols[5]);
      const leads = toN(cols[6]);
      const contas = toN(cols[7]);
      const extraCol = toN(cols[8]);

      parsed.push({
        officeId,
        channel: activeChannel,
        date: isoDate,
        weekdayLabel: getWeekdayPt(isoDate),
        base,
        discagensTentativas: tentativas,
        discagensUnicos: discUnic,
        atendidasUnicos: atend,
        atendidasLigacoes: atend,
        cpcUnicos: cpc,
        cpcAcumulado: cpc,
        leadsUnicos: leads,
        leadsAcumulado: leads,
        contas,
        tempoAteAbrir: contas > 0 ? 'D+0' : '—',
        ...(activeChannel === 'Discador'
          ? { minutosCobrados: extraCol }
          : { transferidosSinergy: extraCol }),
      });
    }

    if (parsed.length === 0) {
      setBatchError('Nenhuma linha válida encontrada.');
      return;
    }

    onUpsertBatch(parsed);
    setBatchText('');
    setIsBatchModalOpen(false);
  };

  const exportCsv = () => {
    const headers =
      activeChannel === 'Discador'
        ? [
            'Data',
            'Dia Semana',
            'Mailing Novo (pares)',
            'Reenvios/Duplicados',
            'Tentativas',
            'Telefones Discados',
            'Atendidos (Únicos)',
            'Atendidas (Ligações)',
            'Entregues Operador',
            'Abandono',
            'CPC (CNPJs)',
            'CPC (Tabulações)',
            'Leads (CNPJs)',
            'Leads (Tabulações)',
            'Contas',
            'Minutos Cobrados',
            'Tempo Abrir',
            'Mailings Carregados',
          ]
        : [
            'Data',
            'Dia Semana',
            'CNPJs Discados (Base)',
            'Tentativas',
            'Atendidos (CNPJs)',
            'Atendidas (Ligações)',
            'Completadas (Interagiu)',
            'CPC (CNPJs)',
            'CPC (Interações)',
            'Leads (CNPJs)',
            'Leads (Acum)',
            'Transferidos Sinergy',
            'Chegaram Ramal',
            'SMS Enviados',
            'Contas',
            'Tempo Abrir',
          ];

    const rows = records.map((r) =>
      activeChannel === 'Discador'
        ? [
            r.date,
            r.weekdayLabel ?? '',
            r.base,
            r.reenviosDuplicados ?? 0,
            r.discagensTentativas,
            r.discagensUnicos,
            r.atendidasUnicos,
            r.atendidasLigacoes,
            r.entreguesOperador ?? 0,
            r.atendeuNinguemPegou ?? 0,
            r.cpcUnicos,
            r.cpcAcumulado,
            r.leadsUnicos,
            r.leadsAcumulado,
            r.contas,
            r.minutosCobrados ?? 0,
            r.tempoAteAbrir,
            `"${(r.mailingsCarregados ?? '').replace(/"/g, '""')}"`,
          ]
        : [
            r.date,
            r.weekdayLabel ?? '',
            r.base,
            r.discagensTentativas,
            r.atendidasUnicos,
            r.atendidasLigacoes,
            r.completadasInteragiu ?? 0,
            r.cpcUnicos,
            r.cpcAcumulado,
            r.leadsUnicos,
            r.leadsAcumulado,
            r.transferidosSinergy ?? 0,
            r.chegaramRamal ?? 0,
            r.smsEnviados ?? 0,
            r.contas,
            r.tempoAteAbrir,
          ]
    );

    const csvContent =
      '\uFEFF' + [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dados_brutos_${officeId.toLowerCase()}_${activeChannel.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Totals row
  const totals = records.reduce(
    (acc, r) => ({
      base: acc.base + r.base,
      tentativas: acc.tentativas + r.discagensTentativas,
      discados: acc.discados + r.discagensUnicos,
      atendidos: acc.atendidos + r.atendidasUnicos,
      cpc: acc.cpc + r.cpcUnicos,
      leads: acc.leads + r.leadsUnicos,
      contas: acc.contas + r.contas,
      minutos: acc.minutos + (r.minutosCobrados ?? 0),
      transf: acc.transf + (r.transferidosSinergy ?? 0),
      sms: acc.sms + (r.smsEnviados ?? 0),
    }),
    {
      base: 0,
      tentativas: 0,
      discados: 0,
      atendidos: 0,
      cpc: 0,
      leads: 0,
      contas: 0,
      minutos: 0,
      transf: 0,
      sms: 0,
    }
  );

  return (
    <div className="space-y-5">
      {/* Control Toolbar */}
      <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Office switcher */}
          <div className="inline-flex rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
            {(['SISCOM', 'ABJ'] as OfficeId[]).map((off) => (
              <button
                key={off}
                type="button"
                onClick={() => onChangeOffice(off)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  officeId === off
                    ? 'bg-[#F4F4F5] text-[#18181B]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {off}
              </button>
            ))}
          </div>

          {/* Channel switcher */}
          <div className="inline-flex rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
            {(['Discador', 'AGV'] as ChannelType[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setActiveChannel(ch)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeChannel === ch
                    ? 'bg-[#2E2E33] text-[#FAFAFA] ring-1 ring-[#3F3F46]'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar data ou mailing..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#18181B] border border-[#2A2A30] text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#52525B]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#A1A1AA] cursor-pointer select-none ml-1">
            <input
              type="checkbox"
              checked={filterBySelectedPeriod}
              onChange={(e) => setFilterBySelectedPeriod(e.target.checked)}
              className="rounded border-[#3F3F46] bg-[#18181B]"
            />
            Filtrar pelo período do topo ({formatFullDatePt(startDate)} – {formatFullDatePt(endDate)})
          </label>
        </div>

        {/* CRUD & Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold hover:bg-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Inserir Dia
          </button>

          <button
            type="button"
            onClick={() => {
              setBatchError(null);
              setIsBatchModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#27272D] text-[#FAFAFA] border border-[#383842] text-xs font-medium hover:bg-[#303038] transition cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Colar em Lote
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181B] text-[#D4D4D8] border border-[#2C2C32] text-xs font-medium hover:bg-[#232329] transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          {customRecordsCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    'Deseja descartar as edições locais e restaurar apenas a base original da planilha?'
                  )
                ) {
                  onResetCustom();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181B] text-[#F87171] border border-[#3B2323] text-xs font-medium hover:bg-[#291818] transition cursor-pointer"
              title="Restaurar dados originais"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar Base ({customRecordsCount})
            </button>
          )}
        </div>
      </div>

      {/* Historical Daily Raw Table */}
      <div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2A2A30] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#FAFAFA]">
              Histórico Diário Bruto · {officeId} · {activeChannel}
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              {records.length} {records.length === 1 ? 'registro listado' : 'registros listados'} · Edite ou remova qualquer linha diretamente na tabela.
            </p>
          </div>
          <span className="text-[11px] text-[#71717A]">
            Nota: A soma simples diária de únicos pode superar o consolidado mensal deduplicado.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#18181B] text-[#A1A1AA] border-b border-[#2A2A30] uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Dia</th>
                {activeChannel === 'Discador' ? (
                  <>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Mailing Novo</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Reenvios/Dup</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Tentativas</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Tel. Discados</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Spin</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Atendidos</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Entregues Op.</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Abandono</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">CPC (Ún/Ac)</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Leads (Ún/Ac)</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap text-[#FAFAFA]">Contas</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Minutos</th>
                    <th className="py-3 px-3 font-semibold whitespace-nowrap">Mailings do Dia</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">CNPJs Discados</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Tentativas</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Spin</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Atendidos</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">% Atend.</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Interagiu Robô</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">CPC (Ún/Ac)</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Leads (Ún/Ac)</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Transf. Sinergy</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Chegou Ramal</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">SMS Env.</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap text-[#FAFAFA]">Contas</th>
                  </>
                )}
                <th className="py-3 px-3.5 font-semibold text-right whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26262C] font-mono-num">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={15} className="py-12 text-center text-[#A1A1AA] font-sans">
                    Nenhum registro bruto para {officeId} · {activeChannel}. Clique em <strong>Inserir Dia</strong> ou <strong>Colar em Lote</strong> para adicionar.
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const spin =
                    r.discagensUnicos > 0
                      ? `${(r.discagensTentativas / r.discagensUnicos).toLocaleString('pt-BR', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}×`
                      : '—';

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-[#25252B]/60 transition text-[#E4E4E7]"
                    >
                      <td className="py-2.5 px-3.5 whitespace-nowrap font-sans">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#FAFAFA]">
                            {formatFullDatePt(r.date).slice(0, 5)}
                          </span>
                          <span className="text-[11px] text-[#71717A]">
                            {r.weekdayLabel ?? getWeekdayPt(r.date)}
                          </span>
                          {r.isCustom && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#4ADE80]/15 text-[#4ADE80] font-semibold">
                              editado
                            </span>
                          )}
                        </div>
                      </td>

                      {activeChannel === 'Discador' ? (
                        <>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.base)}</td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.reenviosDuplicados ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.discagensTentativas)}</td>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.discagensUnicos)}</td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">{spin}</td>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.atendidasUnicos)}</td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.entreguesOperador ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.atendeuNinguemPegou ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <span>{formatInt(r.cpcUnicos)}</span>
                            <span className="text-[#71717A] text-[10px]"> / {formatInt(r.cpcAcumulado)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <span>{formatInt(r.leadsUnicos)}</span>
                            <span className="text-[#71717A] text-[10px]"> / {formatInt(r.leadsAcumulado)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#FAFAFA]">
                            {formatInt(r.contas)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.minutosCobrados ?? 0)}
                          </td>
                          <td
                            className="py-2.5 px-3 max-w-[220px] truncate text-[#A1A1AA] font-sans"
                            title={r.mailingsCarregados}
                          >
                            {r.mailingsCarregados || '—'}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.base)}</td>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.discagensTentativas)}</td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">{spin}</td>
                          <td className="py-2.5 px-3 text-right">{formatInt(r.atendidasUnicos)}</td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {r.base > 0 ? formatPct(r.atendidasUnicos / r.base, 1) : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.completadasInteragiu ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <span>{formatInt(r.cpcUnicos)}</span>
                            <span className="text-[#71717A] text-[10px]"> / {formatInt(r.cpcAcumulado)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <span>{formatInt(r.leadsUnicos)}</span>
                            <span className="text-[#71717A] text-[10px]"> / {formatInt(r.leadsAcumulado)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.transferidosSinergy ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.chegaramRamal ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#A1A1AA]">
                            {formatInt(r.smsEnviados ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-[#FAFAFA]">
                            {formatInt(r.contas)}
                          </td>
                        </>
                      )}

                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            title="Editar dia"
                            className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#2E2E35] transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remover o registro de ${formatFullDatePt(r.date)} (${officeId} - ${activeChannel})?`
                                )
                              ) {
                                onDeleteRecord(r.id);
                              }
                            }}
                            title="Remover linha"
                            className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#2D1D1D] transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {records.length > 0 && (
              <tfoot>
                <tr className="bg-[#18181B] border-t border-[#32323A] font-bold text-[#FAFAFA] font-mono-num">
                  <td className="py-3 px-3.5 font-sans">Soma Diária</td>
                  {activeChannel === 'Discador' ? (
                    <>
                      <td className="py-3 px-3 text-right">{formatInt(totals.base)}</td>
                      <td className="py-3 px-3 text-right">—</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.tentativas)}</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.discados)}</td>
                      <td className="py-3 px-3 text-right">
                        {totals.discados > 0
                          ? `${(totals.tentativas / totals.discados).toLocaleString('pt-BR', {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })}×`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.atendidos)}</td>
                      <td className="py-3 px-3 text-right">—</td>
                      <td className="py-3 px-3 text-right">—</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.cpc)}</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.leads)}</td>
                      <td className="py-3 px-3 text-right text-[#4ADE80]">{formatInt(totals.contas)}</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.minutos)}</td>
                      <td className="py-3 px-3" />
                    </>
                  ) : (
                    <>
                      <td className="py-3 px-3 text-right">{formatInt(totals.base)}</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.tentativas)}</td>
                      <td className="py-3 px-3 text-right">
                        {totals.base > 0
                          ? `${(totals.tentativas / totals.base).toLocaleString('pt-BR', {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })}×`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.atendidos)}</td>
                      <td className="py-3 px-3 text-right">
                        {totals.base > 0 ? formatPct(totals.atendidos / totals.base, 1) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right">—</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.cpc)}</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.leads)}</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.transf)}</td>
                      <td className="py-3 px-3 text-right">—</td>
                      <td className="py-3 px-3 text-right">{formatInt(totals.sms)}</td>
                      <td className="py-3 px-3 text-right text-[#4ADE80]">{formatInt(totals.contas)}</td>
                    </>
                  )}
                  <td className="py-3 px-3.5" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Modal: Insert / Edit Single Day */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1F1F23] border border-[#32323A] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-[#FAFAFA]">
                  Salvar Registro Diário · {officeId} · {activeChannel}
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Se a data já existir, os valores daquele dia serão atualizados.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSingle} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">Data</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="dark-date w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">
                    {activeChannel === 'Discador' ? 'Mailing Novo (pares)' : 'CNPJs Discados (Base)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formBase}
                    onChange={(e) => setFormBase(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">
                    Tentativas (Acumulado)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formTentativas}
                    onChange={(e) => setFormTentativas(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>

                {activeChannel === 'Discador' && (
                  <div>
                    <label className="block text-[#A1A1AA] mb-1 font-medium">
                      Telefones Discados (Únicos)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formDiscadosUnicos}
                      onChange={(e) => setFormDiscadosUnicos(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">
                    Atendidos Pessoa (Únicos)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formAtendidasUnicos}
                    onChange={(e) => setFormAtendidasUnicos(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">
                    Atendidas Ligações (Acum.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formAtendidasLigacoes}
                    onChange={(e) => setFormAtendidasLigacoes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>

                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">CPC (CNPJs Únicos)</label>
                  <input
                    type="number"
                    min={0}
                    value={formCpcUnicos}
                    onChange={(e) => setFormCpcUnicos(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">CPC (Acumulado)</label>
                  <input
                    type="number"
                    min={0}
                    value={formCpcAcum}
                    onChange={(e) => setFormCpcAcum(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>

                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">Leads (CNPJs Únicos)</label>
                  <input
                    type="number"
                    min={0}
                    value={formLeadsUnicos}
                    onChange={(e) => setFormLeadsUnicos(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">Leads (Acumulado)</label>
                  <input
                    type="number"
                    min={0}
                    value={formLeadsAcum}
                    onChange={(e) => setFormLeadsAcum(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>

                <div>
                  <label className="block text-[#FAFAFA] mb-1 font-bold">Contas Abertas</label>
                  <input
                    type="number"
                    min={0}
                    value={formContas}
                    onChange={(e) => setFormContas(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#52525B] text-[#FAFAFA] font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[#A1A1AA] mb-1 font-medium">Tempo até abrir</label>
                  <input
                    type="text"
                    placeholder="D+0 ou —"
                    value={formTempoAbrir}
                    onChange={(e) => setFormTempoAbrir(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                  />
                </div>
              </div>

              {/* Channel specific fields */}
              {activeChannel === 'Discador' ? (
                <div className="pt-3 border-t border-[#2A2A30] grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Minutos Cobrados</label>
                    <input
                      type="number"
                      min={0}
                      value={formMinutos}
                      onChange={(e) => setFormMinutos(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Entregues Operador</label>
                    <input
                      type="number"
                      min={0}
                      value={formEntregues}
                      onChange={(e) => setFormEntregues(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Abandono</label>
                    <input
                      type="number"
                      min={0}
                      value={formAbandono}
                      onChange={(e) => setFormAbandono(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Reenvios/Dup</label>
                    <input
                      type="number"
                      min={0}
                      value={formReenvios}
                      onChange={(e) => setFormReenvios(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-4">
                    <label className="block text-[#A1A1AA] mb-1">Mailings carregados no dia (opcional)</label>
                    <input
                      type="text"
                      value={formMailings}
                      onChange={(e) => setFormMailings(e.target.value)}
                      placeholder="Ex: Mailing_14.11 (8.500)"
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                </div>
              ) : (
                <div className="pt-3 border-t border-[#2A2A30] grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Interagiu Robô</label>
                    <input
                      type="number"
                      min={0}
                      value={formCompletadasAgv}
                      onChange={(e) => setFormCompletadasAgv(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Transf. Sinergy</label>
                    <input
                      type="number"
                      min={0}
                      value={formTransferidos}
                      onChange={(e) => setFormTransferidos(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">Chegaram Ramal</label>
                    <input
                      type="number"
                      min={0}
                      value={formRamal}
                      onChange={(e) => setFormRamal(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#A1A1AA] mb-1">SMS Enviados</label>
                    <input
                      type="number"
                      min={0}
                      value={formSms}
                      onChange={(e) => setFormSms(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#27272D] text-[#D4D4D8] font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] font-bold hover:bg-white cursor-pointer"
                >
                  Salvar Registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Paste Batch */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1F1F23] border border-[#32323A] rounded-2xl w-full max-w-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#FAFAFA]">
                  Colar Linhas em Lote · {officeId} · {activeChannel}
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Cole linhas direto do Excel (separadas por TAB ou <code>;</code>) na ordem:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 rounded-lg bg-[#18181B] border border-[#2A2A30] text-[11px] text-[#A1A1AA] font-mono mb-3">
              Data | Base | Tentativas | Discados Únicos | Atendidos | CPC | Leads | Contas | {activeChannel === 'Discador' ? 'Minutos' : 'Transferidos'}
            </div>

            <textarea
              rows={7}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={'14/11/2026\t8500\t32000\t8100\t1200\t640\t28\t3\t780'}
              className="w-full p-3 rounded-xl bg-[#18181B] border border-[#2E2E35] text-xs text-[#FAFAFA] font-mono focus:outline-none focus:border-[#52525B]"
            />

            {batchError && (
              <p className="text-xs text-[#F87171] mt-2">{batchError}</p>
            )}

            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#27272D] text-[#D4D4D8] text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleBatchImport}
                className="px-4 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold hover:bg-white cursor-pointer"
              >
                Importar Linhas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

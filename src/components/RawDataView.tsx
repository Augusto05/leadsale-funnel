import { useState } from 'react';
import {
ChevronDown,
ClipboardPaste,
Download,
Edit3,
Plus,
RotateCcw,
Search,
Trash2,
} from 'lucide-react';
import type { ChannelType, DailyRecord, OfficeId } from '../types/funnel';
import { formatFullDatePt, formatInt, formatPct } from '../utils/funnelAggregator';
import { BatchImportModal, getWeekdayPt, SingleRecordModal } from './RawDataModals';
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
const [modalRecord, setModalRecord] = useState<DailyRecord | null | undefined>(undefined);
const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
const records = allDailyRecords.filter((r) => {
if (r.officeId !== officeId || r.channel !== activeChannel) return false;
if (filterBySelectedPeriod && (r.date < startDate || r.date > endDate)) return false;
if (searchQuery.trim()) {
const q = searchQuery.toLowerCase();
return (
r.date.includes(q) ||
formatFullDatePt(r.date).includes(q) ||
(r.mailingsCarregados ?? '').toLowerCase().includes(q)
);
}
return true;
});
const getNextDefaultDate = () => {
const lastDate = records.length > 0 ? records[records.length - 1].date : '2026-11-13';
const [y, m, d] = lastDate.split('-').map(Number);
const nextDt = new Date(y, m - 1, d + 1);
return `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, '0')}-${String(nextDt.getDate()).padStart(2, '0')}`;
};
const exportCsv = () => {
const headers =
activeChannel === 'Discador'
? ['Data', 'Dia', 'Mailing Novo', 'Reenvios', 'Tentativas', 'Tel Discados', 'Atendidos', 'Atend Ligações', 'Entregues Op', 'Abandono', 'CPC Ún', 'CPC Acum', 'Leads Ún', 'Leads Acum', 'Contas', 'Minutos', 'Tempo Abrir', 'Mailings']
: ['Data', 'Dia', 'CNPJs Discados', 'Tentativas', 'Atendidos', 'Atend Ligações', 'Interagiu Robô', 'CPC Ún', 'CPC Acum', 'Leads Ún', 'Leads Acum', 'Transf Sinergy', 'Chegou Ramal', 'SMS Env', 'Contas', 'Tempo Abrir'];
const rows = records.map((r) =>
activeChannel === 'Discador'
? [r.date, r.weekdayLabel ?? '', r.base, r.reenviosDuplicados ?? 0, r.discagensTentativas, r.discagensUnicos, r.atendidasUnicos, r.atendidasLigacoes, r.entreguesOperador ?? 0, r.atendeuNinguemPegou ?? 0, r.cpcUnicos, r.cpcAcumulado, r.leadsUnicos, r.leadsAcumulado, r.contas, r.minutosCobrados ?? 0, r.tempoAteAbrir, `"${(r.mailingsCarregados ?? '').replace(/"/g, '""')}"`]
: [r.date, r.weekdayLabel ?? '', r.base, r.discagensTentativas, r.atendidasUnicos, r.atendidasLigacoes, r.completadasInteragiu ?? 0, r.cpcUnicos, r.cpcAcumulado, r.leadsUnicos, r.leadsAcumulado, r.transferidosSinergy ?? 0, r.chegaramRamal ?? 0, r.smsEnviados ?? 0, r.contas, r.tempoAteAbrir]
);
const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `dados_brutos_${officeId.toLowerCase()}_${activeChannel.toLowerCase()}.csv`;
a.click();
URL.revokeObjectURL(url);
};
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
{ base: 0, tentativas: 0, discados: 0, atendidos: 0, cpc: 0, leads: 0, contas: 0, minutos: 0, transf: 0, sms: 0 }
);
return (
<div className="space-y-5">
<div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
<div className="flex flex-wrap items-center gap-2.5">
<div className="relative inline-flex items-center">
<select
value={officeId}
onChange={(e) => onChangeOffice(e.target.value as OfficeId)}
aria-label="Selecionar escritório"
className="appearance-none rounded-xl bg-[#F4F4F5] text-[#18181B] pl-3.5 pr-8 py-1.5 text-xs font-bold border border-[#E4E4E7] focus:outline-none cursor-pointer"
>
<option value="SISCOM">SISCOM</option>
<option value="ABJ">ABJ</option>
</select>
<ChevronDown className="w-3.5 h-3.5 text-[#18181B] pointer-events-none absolute right-2.5" />
</div>
<div className="inline-flex rounded-xl bg-[#18181B] p-1 border border-[#2A2A30]">
{(['Discador', 'AGV'] as ChannelType[]).map((ch) => (
<button
key={ch}
type="button"
onClick={() => setActiveChannel(ch)}
className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
activeChannel === ch ? 'bg-[#2E2E33] text-[#FAFAFA] ring-1 ring-[#3F3F46]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
}`}
>
{ch}
</button>
))}
</div>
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
Filtrar pelo período ({formatFullDatePt(startDate)} – {formatFullDatePt(endDate)})
</label>
</div>
<div className="flex flex-wrap items-center gap-2">
<button
type="button"
onClick={() => setModalRecord(null)}
className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold hover:bg-white transition cursor-pointer"
>
<Plus className="w-3.5 h-3.5" /> Inserir Dia
</button>
<button
type="button"
onClick={() => setIsBatchModalOpen(true)}
className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#27272D] text-[#FAFAFA] border border-[#383842] text-xs font-medium hover:bg-[#303038] transition cursor-pointer"
>
<ClipboardPaste className="w-3.5 h-3.5" /> Colar em Lote
</button>
<button
type="button"
onClick={exportCsv}
className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181B] text-[#D4D4D8] border border-[#2C2C32] text-xs font-medium hover:bg-[#232329] transition cursor-pointer"
>
<Download className="w-3.5 h-3.5" /> CSV
</button>
{customRecordsCount > 0 && (
<button
type="button"
onClick={() => {
if (window.confirm('Restaurar apenas a base original da planilha?')) onResetCustom();
}}
className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181B] text-[#F87171] border border-[#3B2323] text-xs font-medium hover:bg-[#291818] transition cursor-pointer"
>
<RotateCcw className="w-3.5 h-3.5" /> Restaurar ({customRecordsCount})
</button>
)}
</div>
</div>
<div className="bg-[#1F1F23] border border-[#2C2C32] rounded-2xl overflow-hidden">
<div className="px-5 py-3.5 border-b border-[#2A2A30] flex flex-wrap items-center justify-between gap-2">
<div>
<h3 className="text-sm font-bold text-[#FAFAFA]">
Histórico Diário Bruto · {officeId} · {activeChannel}
</h3>
<p className="text-xs text-[#A1A1AA]">
{records.length} {records.length === 1 ? 'registro listado' : 'registros listados'} · Edite ou remova qualquer linha.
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
Nenhum registro bruto para {officeId} · {activeChannel}. Clique em <strong>Inserir Dia</strong> ou <strong>Colar em Lote</strong>.
</td>
</tr>
) : (
records.map((r) => {
const spin = r.discagensUnicos > 0 ? `${(r.discagensTentativas / r.discagensUnicos).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×` : '—';
return (
<tr key={r.id} className="hover:bg-[#25252B]/60 transition text-[#E4E4E7]">
<td className="py-2.5 px-3.5 whitespace-nowrap font-sans">
<div className="flex items-center gap-1.5">
<span className="font-semibold text-[#FAFAFA]">{formatFullDatePt(r.date).slice(0, 5)}</span>
<span className="text-[11px] text-[#71717A]">{r.weekdayLabel ?? getWeekdayPt(r.date)}</span>
{r.isCustom && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#4ADE80]/15 text-[#4ADE80] font-semibold">editado</span>}
</div>
</td>
{activeChannel === 'Discador' ? (
<>
<td className="py-2.5 px-3 text-right">{formatInt(r.base)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.reenviosDuplicados ?? 0)}</td>
<td className="py-2.5 px-3 text-right">{formatInt(r.discagensTentativas)}</td>
<td className="py-2.5 px-3 text-right">{formatInt(r.discagensUnicos)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{spin}</td>
<td className="py-2.5 px-3 text-right">{formatInt(r.atendidasUnicos)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.entreguesOperador ?? 0)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.atendeuNinguemPegou ?? 0)}</td>
<td className="py-2.5 px-3 text-right whitespace-nowrap">{formatInt(r.cpcUnicos)} <span className="text-[#71717A] text-[10px]">/ {formatInt(r.cpcAcumulado)}</span></td>
<td className="py-2.5 px-3 text-right whitespace-nowrap">{formatInt(r.leadsUnicos)} <span className="text-[#71717A] text-[10px]">/ {formatInt(r.leadsAcumulado)}</span></td>
<td className="py-2.5 px-3 text-right font-bold text-[#FAFAFA]">{formatInt(r.contas)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.minutosCobrados ?? 0)}</td>
<td className="py-2.5 px-3 max-w-[220px] truncate text-[#A1A1AA] font-sans" title={r.mailingsCarregados}>{r.mailingsCarregados || '—'}</td>
</>
) : (
<>
<td className="py-2.5 px-3 text-right">{formatInt(r.base)}</td>
<td className="py-2.5 px-3 text-right">{formatInt(r.discagensTentativas)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{spin}</td>
<td className="py-2.5 px-3 text-right">{formatInt(r.atendidasUnicos)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{r.base > 0 ? formatPct(r.atendidasUnicos / r.base, 1) : '—'}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.completadasInteragiu ?? 0)}</td>
<td className="py-2.5 px-3 text-right whitespace-nowrap">{formatInt(r.cpcUnicos)} <span className="text-[#71717A] text-[10px]">/ {formatInt(r.cpcAcumulado)}</span></td>
<td className="py-2.5 px-3 text-right whitespace-nowrap">{formatInt(r.leadsUnicos)} <span className="text-[#71717A] text-[10px]">/ {formatInt(r.leadsAcumulado)}</span></td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.transferidosSinergy ?? 0)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.chegaramRamal ?? 0)}</td>
<td className="py-2.5 px-3 text-right text-[#A1A1AA]">{formatInt(r.smsEnviados ?? 0)}</td>
<td className="py-2.5 px-3 text-right font-bold text-[#FAFAFA]">{formatInt(r.contas)}</td>
</>
)}
<td className="py-2.5 px-3.5 text-right whitespace-nowrap">
<div className="inline-flex items-center gap-1">
<button type="button" onClick={() => setModalRecord(r)} title="Editar dia" className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#2E2E35] transition cursor-pointer">
<Edit3 className="w-3.5 h-3.5" />
</button>
<button type="button" onClick={() => { if (window.confirm(`Remover ${formatFullDatePt(r.date)}?`)) onDeleteRecord(r.id); }} title="Remover linha" className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#2D1D1D] transition cursor-pointer">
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
<td className="py-3 px-3 text-right">{totals.discados > 0 ? `${(totals.tentativas / totals.discados).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×` : '—'}</td>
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
<td className="py-3 px-3 text-right">{totals.base > 0 ? `${(totals.tentativas / totals.base).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×` : '—'}</td>
<td className="py-3 px-3 text-right">{formatInt(totals.atendidos)}</td>
<td className="py-3 px-3 text-right">{totals.base > 0 ? formatPct(totals.atendidos / totals.base, 1) : '—'}</td>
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
{modalRecord !== undefined && (
<SingleRecordModal
officeId={officeId}
activeChannel={activeChannel}
initialRecord={modalRecord}
defaultDate={getNextDefaultDate()}
onClose={() => setModalRecord(undefined)}
onSave={onUpsertRecord}
/>
)}
{isBatchModalOpen && (
<BatchImportModal
officeId={officeId}
activeChannel={activeChannel}
onClose={() => setIsBatchModalOpen(false)}
onImport={onUpsertBatch}
/>
)}
</div>
);
}

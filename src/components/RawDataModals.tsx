import { useState } from 'react';
import { X } from 'lucide-react';
import type { ChannelType, DailyRecord, OfficeId } from '../types/funnel';
const WEEKDAYS_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export function getWeekdayPt(isoDate: string): string {
const [y, m, d] = isoDate.split('-').map(Number);
if (!y || !m || !d) return '';
return WEEKDAYS_PT[new Date(y, m - 1, d).getDay()] ?? '';
}
export function SingleRecordModal({
officeId,
activeChannel,
initialRecord,
defaultDate,
onClose,
onSave,
}: {
officeId: OfficeId;
activeChannel: ChannelType;
initialRecord: DailyRecord | null;
defaultDate: string;
onClose: () => void;
onSave: (rec: Omit<DailyRecord, 'id'>) => void;
}) {
const [formDate, setFormDate] = useState(initialRecord?.date ?? defaultDate);
const [formBase, setFormBase] = useState(String(initialRecord?.base ?? 0));
const [formTentativas, setFormTentativas] = useState(String(initialRecord?.discagensTentativas ?? 0));
const [formDiscadosUnicos, setFormDiscadosUnicos] = useState(String(initialRecord?.discagensUnicos ?? 0));
const [formAtendidasUnicos, setFormAtendidasUnicos] = useState(String(initialRecord?.atendidasUnicos ?? 0));
const [formAtendidasLigacoes, setFormAtendidasLigacoes] = useState(String(initialRecord?.atendidasLigacoes ?? 0));
const [formCpcUnicos, setFormCpcUnicos] = useState(String(initialRecord?.cpcUnicos ?? 0));
const [formCpcAcum, setFormCpcAcum] = useState(String(initialRecord?.cpcAcumulado ?? 0));
const [formLeadsUnicos, setFormLeadsUnicos] = useState(String(initialRecord?.leadsUnicos ?? 0));
const [formLeadsAcum, setFormLeadsAcum] = useState(String(initialRecord?.leadsAcumulado ?? 0));
const [formContas, setFormContas] = useState(String(initialRecord?.contas ?? 0));
const [formTempoAbrir, setFormTempoAbrir] = useState(initialRecord?.tempoAteAbrir ?? '—');
const [formReenvios, setFormReenvios] = useState(String(initialRecord?.reenviosDuplicados ?? 0));
const [formEntregues, setFormEntregues] = useState(String(initialRecord?.entreguesOperador ?? 0));
const [formAbandono, setFormAbandono] = useState(String(initialRecord?.atendeuNinguemPegou ?? 0));
const [formMinutos, setFormMinutos] = useState(String(initialRecord?.minutosCobrados ?? 0));
const [formMailings, setFormMailings] = useState(initialRecord?.mailingsCarregados ?? '');
const [formCompletadasAgv, setFormCompletadasAgv] = useState(String(initialRecord?.completadasInteragiu ?? 0));
const [formTransferidos, setFormTransferidos] = useState(String(initialRecord?.transferidosSinergy ?? 0));
const [formRamal, setFormRamal] = useState(String(initialRecord?.chegaramRamal ?? 0));
const [formSms, setFormSms] = useState(String(initialRecord?.smsEnviados ?? 0));
const handleSubmit = (e: React.FormEvent) => {
e.preventDefault();
const cleanNum = (s: string) => Math.max(0, Number(s.replace(/\./g, '').replace(',', '.')) || 0);
const baseVal = cleanNum(formBase);
const discUnic = activeChannel === 'AGV' && cleanNum(formDiscadosUnicos) === 0 ? baseVal : cleanNum(formDiscadosUnicos);
const atendUnic = cleanNum(formAtendidasUnicos);
const cpcUnic = cleanNum(formCpcUnicos);
const leadsUnic = cleanNum(formLeadsUnicos);
onSave({
officeId,
channel: activeChannel,
date: formDate,
weekdayLabel: getWeekdayPt(formDate),
base: baseVal,
discagensTentativas: cleanNum(formTentativas),
discagensUnicos: discUnic,
atendidasUnicos: atendUnic,
atendidasLigacoes: cleanNum(formAtendidasLigacoes) || atendUnic,
cpcUnicos: cpcUnic,
cpcAcumulado: cleanNum(formCpcAcum) || cpcUnic,
leadsUnicos: leadsUnic,
leadsAcumulado: cleanNum(formLeadsAcum) || leadsUnic,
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
onClose();
};
return (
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
<button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer">
<X className="w-4 h-4" />
</button>
</div>
<form onSubmit={handleSubmit} className="space-y-4 text-xs">
<div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Data</label>
<input type="date" required value={formDate} onChange={(e) => setFormDate(e.target.value)} className="dark-date w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">
{activeChannel === 'Discador' ? 'Mailing Novo (pares)' : 'CNPJs Discados (Base)'}
</label>
<input type="number" min={0} value={formBase} onChange={(e) => setFormBase(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Tentativas (Acumulado)</label>
<input type="number" min={0} value={formTentativas} onChange={(e) => setFormTentativas(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
{activeChannel === 'Discador' && (
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Telefones Discados (Únicos)</label>
<input type="number" min={0} value={formDiscadosUnicos} onChange={(e) => setFormDiscadosUnicos(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
)}
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Atendidos Pessoa (Únicos)</label>
<input type="number" min={0} value={formAtendidasUnicos} onChange={(e) => setFormAtendidasUnicos(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Atendidas Ligações (Acum.)</label>
<input type="number" min={0} value={formAtendidasLigacoes} onChange={(e) => setFormAtendidasLigacoes(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">CPC (CNPJs Únicos)</label>
<input type="number" min={0} value={formCpcUnicos} onChange={(e) => setFormCpcUnicos(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">CPC (Acumulado)</label>
<input type="number" min={0} value={formCpcAcum} onChange={(e) => setFormCpcAcum(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Leads (CNPJs Únicos)</label>
<input type="number" min={0} value={formLeadsUnicos} onChange={(e) => setFormLeadsUnicos(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Leads (Acumulado)</label>
<input type="number" min={0} value={formLeadsAcum} onChange={(e) => setFormLeadsAcum(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#FAFAFA] mb-1 font-bold">Contas Abertas</label>
<input type="number" min={0} value={formContas} onChange={(e) => setFormContas(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#52525B] text-[#FAFAFA] font-bold" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1 font-medium">Tempo até abrir</label>
<input type="text" placeholder="D+0 ou —" value={formTempoAbrir} onChange={(e) => setFormTempoAbrir(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
</div>
{activeChannel === 'Discador' ? (
<div className="pt-3 border-t border-[#2A2A30] grid grid-cols-2 sm:grid-cols-4 gap-3">
<div>
<label className="block text-[#A1A1AA] mb-1">Minutos Cobrados</label>
<input type="number" min={0} value={formMinutos} onChange={(e) => setFormMinutos(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1">Entregues Operador</label>
<input type="number" min={0} value={formEntregues} onChange={(e) => setFormEntregues(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1">Abandono</label>
<input type="number" min={0} value={formAbandono} onChange={(e) => setFormAbandono(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1">Reenvios/Dup</label>
<input type="number" min={0} value={formReenvios} onChange={(e) => setFormReenvios(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div className="col-span-2 sm:col-span-4">
<label className="block text-[#A1A1AA] mb-1">Mailings carregados no dia (opcional)</label>
<input type="text" value={formMailings} onChange={(e) => setFormMailings(e.target.value)} placeholder="Ex: Mailing_14.11 (8.500)" className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
</div>
) : (
<div className="pt-3 border-t border-[#2A2A30] grid grid-cols-2 sm:grid-cols-4 gap-3">
<div>
<label className="block text-[#A1A1AA] mb-1">Interagiu Robô</label>
<input type="number" min={0} value={formCompletadasAgv} onChange={(e) => setFormCompletadasAgv(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1">Transf. Sinergy</label>
<input type="number" min={0} value={formTransferidos} onChange={(e) => setFormTransferidos(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1">Chegaram Ramal</label>
<input type="number" min={0} value={formRamal} onChange={(e) => setFormRamal(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
<div>
<label className="block text-[#A1A1AA] mb-1">SMS Enviados</label>
<input type="number" min={0} value={formSms} onChange={(e) => setFormSms(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-[#2E2E35] text-[#FAFAFA]" />
</div>
</div>
)}
<div className="flex justify-end gap-2 pt-3">
<button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-[#27272D] text-[#D4D4D8] font-medium cursor-pointer">
Cancelar
</button>
<button type="submit" className="px-4 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] font-bold hover:bg-white cursor-pointer">
Salvar Registro
</button>
</div>
</form>
</div>
</div>
);
}
export function BatchImportModal({
officeId,
activeChannel,
onClose,
onImport,
}: {
officeId: OfficeId;
activeChannel: ChannelType;
onClose: () => void;
onImport: (recs: Omit<DailyRecord, 'id'>[]) => void;
}) {
const [batchText, setBatchText] = useState('');
const [batchError, setBatchError] = useState<string | null>(null);
const handleBatchImport = () => {
setBatchError(null);
const lines = batchText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
if (lines.length === 0) {
setBatchError('Cole ao menos uma linha separada por TAB ou ponto-e-vírgula.');
return;
}
const parsed: Omit<DailyRecord, 'id'>[] = [];
for (let i = 0; i < lines.length; i++) {
const cols = lines[i].includes('\t') ? lines[i].split('\t') : lines[i].split(';');
if (cols.length < 6) {
setBatchError(`Linha ${i + 1} possui apenas ${cols.length} colunas.`);
return;
}
const rawDate = cols[0].trim();
let isoDate = '';
const dmyFull = rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
const dmyShort = rawDate.match(/^(\d{1,2})\/(\d{1,2})/);
const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
if (isoMatch) isoDate = rawDate.slice(0, 10);
else if (dmyFull) isoDate = `${dmyFull[3]}-${dmyFull[2].padStart(2, '0')}-${dmyFull[1].padStart(2, '0')}`;
else if (dmyShort) isoDate = `2026-${dmyShort[2].padStart(2, '0')}-${dmyShort[1].padStart(2, '0')}`;
else {
if (i === 0) continue;
setBatchError(`Data inválida na linha ${i + 1}: "${rawDate}".`);
return;
}
const toN = (v?: string) => Math.max(0, Number((v ?? '0').trim().replace(/\./g, '').replace(',', '.')) || 0);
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
...(activeChannel === 'Discador' ? { minutosCobrados: extraCol } : { transferidosSinergy: extraCol }),
});
}
if (parsed.length === 0) {
setBatchError('Nenhuma linha válida encontrada.');
return;
}
onImport(parsed);
onClose();
};
return (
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
<button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer">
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
{batchError && <p className="text-xs text-[#F87171] mt-2">{batchError}</p>}
<div className="flex justify-end gap-2 mt-4">
<button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-[#27272D] text-[#D4D4D8] text-xs font-medium cursor-pointer">
Cancelar
</button>
<button type="button" onClick={handleBatchImport} className="px-4 py-2 rounded-xl bg-[#F4F4F5] text-[#18181B] text-xs font-bold hover:bg-white cursor-pointer">
Importar Linhas
</button>
</div>
</div>
</div>
);
}

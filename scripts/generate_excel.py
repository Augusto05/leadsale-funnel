#!/usr/bin/env python3
"""
Generates Funil_C6_LeadSale.xlsx matching the minimalist dark Zinc web UI:
- Tab 1: Visual (Side-by-side Discador & AGV funnels, dropdowns for Escritório, Visão, Período + De/Até custom dates)
- Tab 2: Dados Brutos (All daily rows for SISCOM & ABJ, Discador & AGV, AutoFilter enabled, ready for CRUD up to row 1000)
- Tab 3: SISCOM · Detalhe C6 (Realizado x Meta, Tabulações CRM/Sinergy, Consultores)
- Tab 4: ABJ · Detalhe C6 (Realizado x Meta, Tabulações CRM, Consultores)
- Tab 5: Premissas (Editable tariffs & metas for SISCOM & ABJ)
- Tab 6: dados_calc (Hidden dynamic formula engine powering Visual)
"""

import json
import os
import re
from datetime import datetime, date
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_ts_json_array(rel_path: str):
    txt = open(os.path.join(ROOT, rel_path), 'r', encoding='utf-8').read()
    start = txt.index('= [') + 2
    end = txt.rindex(']') + 1
    return json.loads(txt[start:end])


def parse_c6_details_ts(rel_path: str):
    # c6DetailsSeed.ts uses TS object literal syntax (unquoted keys & division expressions like 13186 / 24762)
    txt = open(os.path.join(ROOT, rel_path), 'r', encoding='utf-8').read()
    body = txt[txt.index('= [') + 2 : txt.rindex(']') + 1]
    # Evaluate division expressions like 13186 / 24762
    body = re.sub(r'(\d+)\s*/\s*(\d+)', lambda m: str(round(int(m.group(1)) / int(m.group(2)), 6)), body)
    # Quote keys
    body = re.sub(r'(?<=[{,\n])\s*([a-zA-Z_]\w*)\s*:', r'"\1":', body)
    # Replace single-quoted strings with double-quoted strings
    body = re.sub(r"'([^']*)'", lambda m: json.dumps(m.group(1), ensure_ascii=False), body)
    # Remove trailing commas before } or ]
    body = re.sub(r',\s*([}\]])', r'\1', body)
    return json.loads(body)


def load_all_data():
    daily = (
        load_ts_json_array('src/data/dailySeedPart1.ts')
        + load_ts_json_array('src/data/dailySeedPart2.ts')
        + load_ts_json_array('src/data/dailySeedPart3.ts')
        + load_ts_json_array('src/data/abjSeed.ts')
    )
    daily.sort(key=lambda r: (r['officeId'], r['channel'], r['date']))

    abj_m_txt = open(os.path.join(ROOT, 'src/data/abjMonthly.ts'), 'r', encoding='utf-8').read()
    m1_s = abj_m_txt.index('ABJ_MONTHLY_CONSOLIDATIONS: MonthlyConsolidation[] = [')
    m1_s = abj_m_txt.index('= [', m1_s) + 2
    m1_e = abj_m_txt.index('];\n\nexport const ABJ_MONTHLY_DETAILS_C6') + 1
    abj_cons = json.loads(abj_m_txt[m1_s:m1_e])

    m2_s = abj_m_txt.index('ABJ_MONTHLY_DETAILS_C6: MonthlyDetailC6[] = [')
    m2_s = abj_m_txt.index('= [', m2_s) + 2
    m2_e = abj_m_txt.rindex(']') + 1
    abj_det = json.loads(abj_m_txt[m2_s:m2_e])

    return daily, abj_cons, abj_det


# Palette matching web app (#18181B page, #1F1F23 card, #2E2E33 bar, #F4F4F5 highlight)
C_BG_PAGE = '18181B'
C_BG_CARD = '1F1F23'
C_BG_BAR = '2E2E33'
C_BG_KPI = '18181B'
C_BG_WHITE = 'F4F4F5'
C_BG_INPUT = '27272D'
C_BG_EDIT = 'FEF9C3'

C_TXT_MAIN = 'FAFAFA'
C_TXT_SEC = 'D4D4D8'
C_TXT_MUTED = 'A1A1AA'
C_TXT_DIM = '71717A'
C_TXT_DARK = '18181B'
C_TXT_GREEN = '4ADE80'
C_TXT_BLUE_EDIT = '1D4ED8'

C_BRD_CARD = '2E2E35'
C_BRD_KPI = '27272D'
C_BRD_DIV = '26262C'
C_BRD_INPUT = '3F3F46'

FILL_PAGE = PatternFill('solid', fgColor=C_BG_PAGE)
FILL_CARD = PatternFill('solid', fgColor=C_BG_CARD)
FILL_BAR = PatternFill('solid', fgColor=C_BG_BAR)
FILL_KPI = PatternFill('solid', fgColor=C_BG_KPI)
FILL_WHITE = PatternFill('solid', fgColor=C_BG_WHITE)
FILL_INPUT = PatternFill('solid', fgColor=C_BG_INPUT)
FILL_EDIT = PatternFill('solid', fgColor=C_BG_EDIT)

FONT_FAMILY = 'Calibri'


def fnt(size=10, bold=False, color=C_TXT_MAIN, italic=False):
    return Font(name=FONT_FAMILY, size=size, bold=bold, italic=italic, color=color)


def style_range(ws, min_col, min_row, max_col, max_row, fill=None, font=None, alignment=None, num_format=None, outline_color=None):
    thin = Side(style='thin', color=outline_color) if outline_color else None
    for r in range(min_row, max_row + 1):
        for c in range(min_col, max_col + 1):
            cell = ws.cell(r, c)
            if fill:
                cell.fill = fill
            if font:
                cell.font = font
            if alignment:
                cell.alignment = alignment
            if num_format:
                cell.number_format = num_format
            if outline_color:
                existing = cell.border
                cell.border = Border(
                    left=thin if c == min_col else existing.left,
                    right=thin if c == max_col else existing.right,
                    top=thin if r == min_row else existing.top,
                    bottom=thin if r == max_row else existing.bottom,
                )


def merge_and_set(ws, min_col, min_row, max_col, max_row, value=None, fill=None, font=None, alignment=None, num_format=None, outline_color=None):
    style_range(ws, min_col, min_row, max_col, max_row, fill=fill, font=font, alignment=alignment, num_format=num_format, outline_color=outline_color)
    if min_col != max_col or min_row != max_row:
        ws.merge_cells(start_row=min_row, start_column=min_col, end_row=max_row, end_column=max_col)
    if value is not None:
        ws.cell(min_row, min_col, value)


def build_workbook():
    daily, abj_cons, abj_det = load_all_data()
    wb = openpyxl.Workbook()

    ws_vis = wb.active
    ws_vis.title = 'Visual'
    ws_raw = wb.create_sheet('Dados Brutos')
    ws_sis_det = wb.create_sheet('SISCOM · Detalhe C6')
    ws_abj_det = wb.create_sheet('ABJ · Detalhe C6')
    ws_prem = wb.create_sheet('Premissas')
    ws_calc = wb.create_sheet('dados_calc')
    ws_calc.sheet_state = 'hidden'

    # =========================================================================
    # 1. PREMISSAS SHEET
    # =========================================================================
    ws_prem.views.sheetView[0].showGridLines = False
    for r in range(1, 30):
        for c in range(1, 10):
            ws_prem.cell(r, c).fill = FILL_PAGE
            ws_prem.cell(r, c).font = fnt(10, False, C_TXT_SEC)

    ws_prem.column_dimensions['A'].width = 3
    ws_prem.column_dimensions['B'].width = 44
    ws_prem.column_dimensions['C'].width = 16
    ws_prem.column_dimensions['D'].width = 16
    ws_prem.column_dimensions['E'].width = 56

    ws_prem['B2'] = 'Premissas e Metas · SISCOM e ABJ'
    ws_prem['B2'].font = fnt(16, True, C_TXT_MAIN)
    ws_prem['B3'] = 'Células amarelas podem ser editadas e recalculam o Funil Visual e Detalhe C6 automaticamente.'
    ws_prem['B3'].font = fnt(10, False, C_TXT_MUTED)

    headers_p = ['Premissa de Custo', 'SISCOM', 'ABJ', 'Observação']
    for idx, h in enumerate(headers_p, 2):
        cell = ws_prem.cell(5, idx, h)
        cell.fill = FILL_CARD
        cell.font = fnt(10, True, C_TXT_MUTED)
        cell.alignment = Alignment(horizontal='center' if idx in (3, 4) else 'left', vertical='center')
    ws_prem.row_dimensions[5].height = 24

    prem_rows = [
        ('Tarifa do discador Lemit Vox (R$ / min cobrado)', 0.038, 0.038, 'R$ #,##0.000', 'Tarifa padrão Lemit (carta 0/12/6). Edite se o escritório tiver outra tarifa.'),
        ('Custo total do AGV em Outubro (R$)', None, None, 'R$ #,##0.00', 'Em branco = custo por conta aparece como "—".'),
        ('Custo total do AGV em Novembro (R$)', None, None, 'R$ #,##0.00', 'Preencha a fatura mensal da Sinergy para calcular o Custo/Conta do AGV.'),
    ]
    for offset, (label, v_sis, v_abj, nfmt, obs) in enumerate(prem_rows):
        r = 6 + offset
        ws_prem.row_dimensions[r].height = 22
        ws_prem.cell(r, 2, label).font = fnt(10, False, C_TXT_MAIN)
        for col_i, val in ((3, v_sis), (4, v_abj)):
            c = ws_prem.cell(r, col_i, val)
            c.fill = FILL_EDIT
            c.font = fnt(10, True, C_TXT_BLUE_EDIT)
            c.number_format = nfmt
            c.alignment = Alignment(horizontal='right', vertical='center')
        ws_prem.cell(r, 5, obs).font = fnt(9.5, False, C_TXT_MUTED)

    # Metas table (rows 11..18)
    meta_headers = ['Meta Operacional (Protótipo v2)', 'Discador', 'AGV', 'Regra']
    for idx, h in enumerate(meta_headers, 2):
        cell = ws_prem.cell(11, idx, h)
        cell.fill = FILL_CARD
        cell.font = fnt(10, True, C_TXT_MUTED)
        cell.alignment = Alignment(horizontal='center' if idx in (3, 4) else 'left', vertical='center')
    ws_prem.row_dimensions[11].height = 24

    metas_data = [
        ('% do mailing trabalhado', 1.0, 1.0, '0%', 'Discados únicos ÷ Mailing'),
        ('Spin (tentativas por telefone/CNPJ)', 3.0, 3.0, '0.0"×"', 'Tentativas ÷ Discados únicos'),
        ('% atendidas vs tentativas', 0.15, 0.35, '0.0%', 'Atendidas (pessoa) ÷ Tentativas'),
        ('% CPC vs completadas', 0.70, 0.70, '0.0%', 'CPC ÷ Completadas'),
        ('% leads vs CPC', 0.15, 0.15, '0.0%', 'Leads ÷ CPC'),
        ('% contas vs leads', 0.40, 0.40, '0.0%', 'Contas abertas ÷ Leads'),
        ('Custo máximo por conta (R$)', 40.0, 40.0, 'R$ #,##0.00', 'Quanto menor, melhor'),
    ]
    for offset, (lbl, m_d, m_a, nfmt, obs) in enumerate(metas_data):
        r = 12 + offset
        ws_prem.row_dimensions[r].height = 22
        ws_prem.cell(r, 2, lbl).font = fnt(10, False, C_TXT_MAIN)
        for col_i, val in ((3, m_d), (4, m_a)):
            c = ws_prem.cell(r, col_i, val)
            c.fill = FILL_EDIT
            c.font = fnt(10, True, C_TXT_BLUE_EDIT)
            c.number_format = nfmt
            c.alignment = Alignment(horizontal='right', vertical='center')
        ws_prem.cell(r, 5, obs).font = fnt(9.5, False, C_TXT_MUTED)

    # =========================================================================
    # 2. DADOS BRUTOS SHEET (Row 4 = Header, Rows 5..N = Data, supports up to R1000)
    # =========================================================================
    ws_raw.views.sheetView[0].showGridLines = True
    ws_raw['A1'] = 'Dados Brutos Diários · SISCOM & ABJ (Discador e AGV)'
    ws_raw['A1'].font = Font(name=FONT_FAMILY, size=14, bold=True, color='18181B')
    ws_raw['A2'] = 'Insira novas linhas ao final ou remova linhas existentes — o modo "Personalizado" e "Out + Nov" na aba Visual recalculam automaticamente (até a linha 1000).'
    ws_raw['A2'].font = Font(name=FONT_FAMILY, size=10, color='52525B')

    raw_cols = [
        ('Escritório', 12),          # A
        ('Canal', 12),               # B
        ('Data', 13),                # C (Excel Date)
        ('Dia Semana', 11),          # D
        ('Base / Mailing', 16),      # E
        ('Tentativas (Acum)', 17),   # F
        ('Discados (Únicos)', 17),   # G
        ('Atendidas (Ligações)', 18),# H
        ('Atendidas (Únicos)', 18),  # I
        ('CPC (Acum)', 14),          # J
        ('CPC (Únicos)', 14),        # K
        ('Leads (Acum)', 14),        # L
        ('Leads (Únicos)', 14),      # M
        ('Contas Abertas', 15),      # N
        ('Minutos Cobrados', 16),    # O
        ('Transf. Sinergy', 15),     # P
        ('Entregues / Interagiu', 19),# Q
        ('Abandono', 12),            # R
        ('Chegaram Ramal', 15),      # S
        ('SMS Enviados', 14),        # T
        ('Reenvios / Dup', 15),      # U
        ('Tempo Abrir', 13),         # V
        ('Mailings / Origem', 42),   # W
    ]

    hdr_fill = PatternFill('solid', fgColor='18181B')
    hdr_font = Font(name=FONT_FAMILY, size=10, bold=True, color='FAFAFA')
    for idx, (col_title, w) in enumerate(raw_cols, 1):
        col_let = get_column_letter(idx)
        ws_raw.column_dimensions[col_let].width = w
        c = ws_raw.cell(4, idx, col_title)
        c.fill = hdr_fill
        c.font = hdr_font
        c.alignment = Alignment(horizontal='center' if idx <= 4 else 'right', vertical='center')
    ws_raw.row_dimensions[4].height = 24

    zebra_fill = PatternFill('solid', fgColor='F4F4F5')
    body_font = Font(name=FONT_FAMILY, size=10, color='18181B')
    bold_font = Font(name=FONT_FAMILY, size=10, bold=True, color='18181B')

    for i, rec in enumerate(daily):
        r = 5 + i
        y, m, d = map(int, rec['date'].split('-'))
        dt_val = date(y, m, d)
        entregues_or_comp = rec.get('entreguesOperador', 0) if rec['channel'] == 'Discador' else rec.get('completadasInteragiu', 0)
        vals = [
            rec['officeId'],
            rec['channel'],
            dt_val,
            rec.get('weekdayLabel', ''),
            rec.get('base', 0),
            rec.get('discagensTentativas', 0),
            rec.get('discagensUnicos', 0),
            rec.get('atendidasLigacoes', 0),
            rec.get('atendidasUnicos', 0),
            rec.get('cpcAcumulado', 0),
            rec.get('cpcUnicos', 0),
            rec.get('leadsAcumulado', 0),
            rec.get('leadsUnicos', 0),
            rec.get('contas', 0),
            rec.get('minutosCobrados', 0),
            rec.get('transferidosSinergy', 0),
            entregues_or_comp,
            rec.get('atendeuNinguemPegou', 0),
            rec.get('chegaramRamal', 0),
            rec.get('smsEnviados', 0),
            rec.get('reenviosDuplicados', 0),
            rec.get('tempoAteAbrir', '—'),
            rec.get('mailingsCarregados', ''),
        ]
        for c_idx, v in enumerate(vals, 1):
            cell = ws_raw.cell(r, c_idx, v)
            cell.font = bold_font if c_idx == 14 else body_font
            if i % 2 == 1:
                cell.fill = zebra_fill
            if c_idx == 3:
                cell.number_format = 'dd/mm/yyyy'
                cell.alignment = Alignment(horizontal='center')
            elif c_idx in (1, 2, 4, 22):
                cell.alignment = Alignment(horizontal='center')
            elif 5 <= c_idx <= 21:
                cell.number_format = '#,##0'

    last_raw_row = 4 + len(daily)
    ws_raw.auto_filter.ref = f'A4:W{last_raw_row}'
    ws_raw.freeze_panes = 'A5'

    # =========================================================================
    # 3. HIDDEN CALCULATION ENGINE (dados_calc)
    # =========================================================================
    # Official deduplicated monthly snapshots table in dados_calc rows 2..15
    # Columns: A=Key(Office|Channel|Month|Vision), B..G = v1..v6, H=dias_ativos, I=minutos, J=transf, K=tempo, L=periodo_desc
    ws_calc['A1'] = 'Key'
    snapshots = [
        # SISCOM Discador Outubro
        ('SISCOM|Discador|Outubro|Únicos', 369492, 235814, 26780, 13633, 529, 36, 21, 21093, 0, 'D+0', '01/10 a 30/10 · 21d ativos (consolidado mês)'),
        ('SISCOM|Discador|Outubro|Acumulado', 369492, 1088955, 35104, 15706, 610, 36, 21, 21093, 0, 'D+0', '01/10 a 30/10 · 21d ativos (consolidado mês)'),
        # SISCOM Discador Novembro
        ('SISCOM|Discador|Novembro|Únicos', 68156, 15376, 4214, 2798, 162, 0, 5, 1873, 0, '—', '03/11 a 09/11 · 5d ativos (consolidado mês)'),
        ('SISCOM|Discador|Novembro|Acumulado', 68156, 71482, 5681, 3177, 197, 0, 5, 1873, 0, '—', '03/11 a 09/11 · 5d ativos (consolidado mês)'),
        # SISCOM AGV Outubro
        ('SISCOM|AGV|Outubro|Únicos', 854009, 854009, 200031, 27382, 2936, 195, 20, 0, 1146, 'D+1', '01/10 a 30/10 · 20d ativos (consolidado mês)'),
        ('SISCOM|AGV|Outubro|Acumulado', 854009, 2923828, 277548, 31909, 3160, 195, 20, 0, 1146, 'D+1', '01/10 a 30/10 · 20d ativos (consolidado mês)'),
        # ABJ Discador Outubro & Novembro from abj_cons
    ]
    for ac in abj_cons:
        m_name = 'Outubro' if ac['yearMonth'] == '2026-10' else 'Novembro'
        p_short = ac['periodDescription'].split('·', 1)[1].strip() if '·' in ac['periodDescription'] else ac['periodDescription']
        snapshots.append((
            f"ABJ|Discador|{m_name}|Únicos",
            ac['base'], ac['discagensUnicos'], ac['atendidasUnicos'], ac['cpcUnicos'], ac['leadsUnicos'], ac['contas'],
            ac['daysWithDialing'], ac.get('minutosCobrados', 0), 0, ac['tempoAteAbrir'], f"{p_short} (consolidado mês)"
        ))
        snapshots.append((
            f"ABJ|Discador|{m_name}|Acumulado",
            ac['base'], ac['discagensTentativas'], ac['atendidasLigacoes'], ac['cpcAcumulado'], ac['leadsAcumulado'], ac['contas'],
            ac['daysWithDialing'], ac.get('minutosCobrados', 0), 0, ac['tempoAteAbrir'], f"{p_short} (consolidado mês)"
        ))

    for idx, row_vals in enumerate(snapshots, 2):
        for c_i, val in enumerate(row_vals, 1):
            ws_calc.cell(idx, c_i, val)
    snap_end_row = 1 + len(snapshots)

    # Dynamic Date Bounds in dados_calc Row 20 based on Visual!M5 (Período) & Visual!AN5 / AV5
    # Visual selectors:
    #   Office: Visual!$B$5
    #   Vision: Visual!$G$5
    #   Period: Visual!$M$5 ("Novembro", "Outubro", "Out + Nov", "Personalizado")
    #   Start Date: Visual!$AN$5
    #   End Date:   Visual!$AV$5
    ws_calc['A20'] = 'EffectiveStart'
    ws_calc['B20'] = '=IF(Visual!$M$5="Outubro",DATE(2026,10,1),IF(Visual!$M$5="Novembro",DATE(2026,11,1),IF(Visual!$M$5="Out + Nov",DATE(2026,10,1),Visual!$AN$5)))'
    ws_calc['A21'] = 'EffectiveEnd'
    ws_calc['B21'] = '=IF(Visual!$M$5="Outubro",DATE(2026,10,31),IF(Visual!$M$5="Novembro",DATE(2026,11,30),IF(Visual!$M$5="Out + Nov",DATE(2026,11,30),Visual!$AV$5)))'

    # Helper rows in dados_calc:
    # Row 25 = Active Discador, Row 26 = Active AGV
    # Let's compute both SUMIFS (for Personalizado, Out + Nov, and SISCOM AGV Novembro which has daily rows up to 27/11)
    # AND snapshot lookup when exact snapshot exists!
    for idx_ch, ch_name in enumerate(('Discador', 'AGV')):
        r_sum = 25 + idx_ch * 3      # Dynamic SUMIFS row
        r_use = 26 + idx_ch * 3      # Final resolved values row used by Visual!

        ws_calc.cell(r_sum, 1, f'{ch_name}_SUMIFS')
        crit = f"'Dados Brutos'!$A$5:$A$1000,Visual!$B$5,'Dados Brutos'!$B$5:$B$1000,\"{ch_name}\",'Dados Brutos'!$C$5:$C$1000,\">=\"&$B$20,'Dados Brutos'!$C$5:$C$1000,\"<=\"&$B$21"
        # B=v1(base), C=v2(disc), D=v3(atend), E=v4(cpc), F=v5(leads), G=v6(contas), H=days_active, I=minutos, J=transf, K=tentativas_raw, L=disc_unicos_raw, M=cpc_for_kpi
        ws_calc.cell(r_sum, 2, f"=SUMIFS('Dados Brutos'!$E$5:$E$1000,{crit})")
        ws_calc.cell(r_sum, 3, f"=IF(Visual!$G$5=\"Únicos\",SUMIFS('Dados Brutos'!$G$5:$G$1000,{crit}),SUMIFS('Dados Brutos'!$F$5:$F$1000,{crit}))")
        ws_calc.cell(r_sum, 4, f"=IF(Visual!$G$5=\"Únicos\",SUMIFS('Dados Brutos'!$I$5:$I$1000,{crit}),SUMIFS('Dados Brutos'!$H$5:$H$1000,{crit}))")
        ws_calc.cell(r_sum, 5, f"=IF(Visual!$G$5=\"Únicos\",SUMIFS('Dados Brutos'!$K$5:$K$1000,{crit}),SUMIFS('Dados Brutos'!$J$5:$J$1000,{crit}))")
        ws_calc.cell(r_sum, 6, f"=IF(Visual!$G$5=\"Únicos\",SUMIFS('Dados Brutos'!$M$5:$M$1000,{crit}),SUMIFS('Dados Brutos'!$L$5:$L$1000,{crit}))")
        ws_calc.cell(r_sum, 7, f"=SUMIFS('Dados Brutos'!$N$5:$N$1000,{crit})")
        ws_calc.cell(r_sum, 8, f"=COUNTIFS({crit},'Dados Brutos'!$F$5:$F$1000,\">0\")")
        ws_calc.cell(r_sum, 9, f"=SUMIFS('Dados Brutos'!$O$5:$O$1000,{crit})")
        ws_calc.cell(r_sum, 10, f"=SUMIFS('Dados Brutos'!$P$5:$P$1000,{crit})")
        ws_calc.cell(r_sum, 11, f"=SUMIFS('Dados Brutos'!$F$5:$F$1000,{crit})")
        ws_calc.cell(r_sum, 12, f"=SUMIFS('Dados Brutos'!$G$5:$G$1000,{crit})")

        # Final resolved row r_use:
        # Key to lookup in A2:A{snap_end_row}: Visual!$B$5 & "|{ch_name}|" & Visual!$M$5 & "|" & Visual!$G$5
        key_expr = f'Visual!$B$5&"|{ch_name}|"&Visual!$M$5&"|"&Visual!$G$5'
        has_snap_expr = f'ISNUMBER(MATCH({key_expr},$A$2:$A${snap_end_row},0))'

        ws_calc.cell(r_use, 1, f'{ch_name}_FINAL')
        for col_c in range(2, 11):
            col_let = get_column_letter(col_c)
            ws_calc.cell(
                r_use,
                col_c,
                f'=IF({has_snap_expr},INDEX(${col_let}$2:${col_let}${snap_end_row},MATCH({key_expr},$A$2:$A${snap_end_row},0)),{col_let}{r_sum})'
            )

        # Tempo até abrir (col K=11) & Period summary (col L=12) & Spin (col M=13) & CostPerAccount (col N=14)
        ws_calc.cell(
            r_use,
            11,
            f'=IF({has_snap_expr},INDEX($K$2:$K${snap_end_row},MATCH({key_expr},$A$2:$A${snap_end_row},0)),IF(G{r_sum}>0,"D+0","—"))'
        )
        ws_calc.cell(
            r_use,
            12,
            f'=IF(AND(B{r_use}=0,C{r_use}=0,G{r_use}=0),"Sem registros no período",IF({has_snap_expr},INDEX($L$2:$L${snap_end_row},MATCH({key_expr},$A$2:$A${snap_end_row},0)),TEXT($B$20,"dd/mm")&" a "&TEXT($B$21,"dd/mm")&" · "&H{r_use}&"d com discagem"))'
        )
        # Col 13 (M): Spin (Discador) or Transfers/day (AGV)
        if ch_name == 'Discador':
            # Spin = Acumulado discagens / Unicos discagens
            key_ac = f'Visual!$B$5&"|Discador|"&Visual!$M$5&"|Acumulado"'
            key_un = f'Visual!$B$5&"|Discador|"&Visual!$M$5&"|Únicos"'
            ws_calc.cell(
                r_use,
                13,
                f'=IF({has_snap_expr},IFERROR(FIXED(INDEX($C$2:$C${snap_end_row},MATCH({key_ac},$A$2:$A${snap_end_row},0))/INDEX($C$2:$C${snap_end_row},MATCH({key_un},$A$2:$A${snap_end_row},0)),1)&"×","—"),IFERROR(FIXED(K{r_sum}/L{r_sum},1)&"×","—"))'
            )
            # Col 14 (N): Cost per account = (minutos * tarifa) / contas
            tarifa_expr = 'IF(Visual!$B$5="SISCOM",Premissas!$C$6,Premissas!$D$6)'
            ws_calc.cell(
                r_use,
                14,
                f'=IF(G{r_use}>0,"R$ "&FIXED((I{r_use}*{tarifa_expr})/G{r_use},2),"—")'
            )
        else:
            ws_calc.cell(
                r_use,
                13,
                f'=IF(H{r_use}>0,FIXED(J{r_use}/H{r_use},0),"—")'
            )
            custo_oct = 'IF(Visual!$B$5="SISCOM",Premissas!$C$7,Premissas!$D$7)'
            custo_nov = 'IF(Visual!$B$5="SISCOM",Premissas!$C$8,Premissas!$D$8)'
            ws_calc.cell(
                r_use,
                14,
                f'=IF(G{r_use}<=0,"—",IF(AND(Visual!$M$5="Outubro",{custo_oct}<>""),"R$ "&FIXED({custo_oct}/G{r_use},2),IF(AND(Visual!$M$5="Novembro",{custo_nov}<>""),"R$ "&FIXED({custo_nov}/G{r_use},2),"—")))'
            )

        # Stage labels dynamic by Vision (Cols 15..20 -> O..T)
        if ch_name == 'Discador':
            ws_calc.cell(r_use, 15, '="Mailing*"')
            ws_calc.cell(r_use, 16, '=IF(Visual!$G$5="Únicos","Discagens","Discagens · tentativas")')
            ws_calc.cell(r_use, 17, '=IF(Visual!$G$5="Únicos","Atendidas","Atendidas · ligações")')
            ws_calc.cell(r_use, 18, '=IF(Visual!$G$5="Únicos","CPC","CPC · tabulações")')
            ws_calc.cell(r_use, 19, '=IF(Visual!$G$5="Únicos","Leads","Leads · tabulações")')
            ws_calc.cell(r_use, 20, '="Contas abertas"')
        else:
            ws_calc.cell(r_use, 15, '="Base"')
            ws_calc.cell(r_use, 16, '=IF(Visual!$G$5="Únicos","Discagens","Discagens · tentativas")')
            ws_calc.cell(r_use, 17, '=IF(Visual!$G$5="Únicos","Atendidas","Atendidas · ligações")')
            ws_calc.cell(r_use, 18, '=IF(Visual!$G$5="Únicos","CPC","CPC · interações")')
            ws_calc.cell(r_use, 19, '="Leads (transf./SMS)"')
            ws_calc.cell(r_use, 20, '="Contas abertas"')

    # =========================================================================
    # 4. VISUAL SHEET (Side-by-Side Minimalist Dashboard matching Web Page)
    # =========================================================================
    ws_vis.views.sheetView[0].showGridLines = False
    ws_vis.views.sheetView[0].zoomScale = 85

    # Configure exact micro-grid column widths (Cols 1..55)
    col_widths = {1: 2.2, 28: 2.8, 55: 2.2}
    for base_col in (2, 29):
        col_widths[base_col] = 1.8
        for c in range(base_col + 1, base_col + 5):     # Label zone (4 cols)
            col_widths[c] = 4.3
        for c in range(base_col + 5, base_col + 21):    # 16 micro-cols for funnel bars
            col_widths[c] = 2.65
        for c in range(base_col + 21, base_col + 25):   # % da base zone (4 cols)
            col_widths[c] = 3.5
        col_widths[base_col + 25] = 1.8

    for c_idx, w in col_widths.items():
        ws_vis.column_dimensions[get_column_letter(c_idx)].width = w

    # Paint dark #18181B background canvas across Rows 1..48, Cols 1..55
    for r in range(1, 49):
        for c in range(1, 56):
            ws_vis.cell(r, c).fill = FILL_PAGE

    ws_vis.row_dimensions[1].height = 10
    ws_vis.row_dimensions[2].height = 30
    ws_vis.row_dimensions[3].height = 8
    ws_vis.row_dimensions[4].height = 15
    ws_vis.row_dimensions[5].height = 26
    ws_vis.row_dimensions[6].height = 12

    # Header Row 2
    merge_and_set(
        ws_vis, 2, 2, 20, 2,
        value='Funil C6 por canal',
        fill=FILL_PAGE,
        font=fnt(20, True, C_TXT_MAIN),
        alignment=Alignment(horizontal='left', vertical='center')
    )
    merge_and_set(
        ws_vis, 30, 2, 54, 2,
        value='Selecione Escritório, Visão e Período abaixo (ou use Personalizado para filtrar De → Até)',
        fill=FILL_PAGE,
        font=fnt(9.5, False, C_TXT_DIM),
        alignment=Alignment(horizontal='right', vertical='center')
    )
    thin_div = Side(style='thin', color=C_BRD_DIV)
    for c in range(2, 55):
        ws_vis.cell(2, c).border = Border(bottom=thin_div)

    # Filter Strip Labels (Row 4) & Dropdowns (Row 5)
    merge_and_set(ws_vis, 2, 4, 5, 4, 'ESCRITÓRIO', FILL_PAGE, fnt(8, True, C_TXT_DIM), Alignment('left', 'bottom'))
    merge_and_set(ws_vis, 7, 4, 11, 4, 'VISÃO', FILL_PAGE, fnt(8, True, C_TXT_DIM), Alignment('left', 'bottom'))
    merge_and_set(ws_vis, 13, 4, 19, 4, 'PERÍODO', FILL_PAGE, fnt(8, True, C_TXT_DIM), Alignment('left', 'bottom'))
    merge_and_set(ws_vis, 40, 4, 45, 4, 'DE (PERSONALIZADO)', FILL_PAGE, fnt(8, True, C_TXT_DIM), Alignment('center', 'bottom'))
    merge_and_set(ws_vis, 48, 4, 54, 4, 'ATÉ (PERSONALIZADO)', FILL_PAGE, fnt(8, True, C_TXT_DIM), Alignment('center', 'bottom'))

    # Selector pills
    merge_and_set(ws_vis, 2, 5, 5, 5, 'SISCOM', FILL_WHITE, fnt(10.5, True, C_TXT_DARK), Alignment('center', 'center'))
    merge_and_set(ws_vis, 7, 5, 11, 5, 'Únicos', FILL_WHITE, fnt(10.5, True, C_TXT_DARK), Alignment('center', 'center'))
    merge_and_set(ws_vis, 13, 5, 19, 5, 'Novembro', FILL_BAR, fnt(10.5, True, C_TXT_MAIN), Alignment('center', 'center'), outline_color=C_BRD_INPUT)

    merge_and_set(ws_vis, 40, 5, 45, 5, date(2026, 11, 1), FILL_CARD, fnt(10, True, C_TXT_MAIN), Alignment('center', 'center'), num_format='dd/mm/yyyy', outline_color=C_BRD_INPUT)
    merge_and_set(ws_vis, 46, 5, 47, 5, '→', FILL_PAGE, fnt(11, True, C_TXT_DIM), Alignment('center', 'center'))
    merge_and_set(ws_vis, 48, 5, 54, 5, date(2026, 11, 27), FILL_CARD, fnt(10, True, C_TXT_MAIN), Alignment('center', 'center'), num_format='dd/mm/yyyy', outline_color=C_BRD_INPUT)

    # Data Validations
    dv_off = DataValidation(type='list', formula1='"SISCOM,ABJ"', allow_blank=False)
    dv_vis = DataValidation(type='list', formula1='"Únicos,Acumulado"', allow_blank=False)
    dv_per = DataValidation(type='list', formula1='"Novembro,Outubro,Out + Nov,Personalizado"', allow_blank=False)
    ws_vis.add_data_validation(dv_off)
    ws_vis.add_data_validation(dv_vis)
    ws_vis.add_data_validation(dv_per)
    dv_off.add('B5')
    dv_vis.add('G5')
    dv_per.add('M5')

    # Row heights for Funnel Cards (Rows 7..32)
    ws_vis.row_dimensions[7].height = 8
    ws_vis.row_dimensions[8].height = 28
    ws_vis.row_dimensions[9].height = 18
    ws_vis.row_dimensions[10].height = 8
    for s_i in range(6):
        ws_vis.row_dimensions[11 + s_i * 2].height = 31
        if s_i < 5:
            ws_vis.row_dimensions[12 + s_i * 2].height = 15
    ws_vis.row_dimensions[22].height = 10
    ws_vis.row_dimensions[23].height = 18
    ws_vis.row_dimensions[24].height = 16
    ws_vis.row_dimensions[25].height = 26
    ws_vis.row_dimensions[26].height = 6
    ws_vis.row_dimensions[27].height = 16
    ws_vis.row_dimensions[28].height = 26
    ws_vis.row_dimensions[29].height = 6
    ws_vis.row_dimensions[30].height = 28
    ws_vis.row_dimensions[31].height = 8

    stage_comments_discador = [
        'Mailing: Pares CNPJ + telefone dos mailings novos na Lemit (sem reenvios falha/não classificado e sem duplicados). Na ABJ (sem relatório de mailings): telefones únicos discados.',
        'Discagens: CDR Lemit Vox (campanha UNIFICADOS na SISCOM / C6DISCADOR na ABJ). Únicos = telefones distintos; Acumulado = tentativas.',
        'Atendidas (pessoa): SIP 200 com AMD Pessoa ou entregue a operador. Caixa postal/máquina fica de fora.',
        'CPC: Tabulações produtivas do CRM na lista oficial PF_CPC (inclui Retorno de Ligação, Lead Indicado, Sem Interesse, Agendar Retorno, etc.).',
        'Leads: Tabulação de indicação (PF_INDICACAO: Lead Indicado, Promessa, Enviada p/ análise, Conta Aberta) em até 14 dias após a chamada.',
        'Contas abertas: Régua oficial do Ranking/Performance (pf_abertas + Analítico C6), com abertura no dia da chamada ou depois.',
    ]
    stage_comments_agv = [
        'Base: CNPJs únicos com ao menos 1 tentativa de discagem no período (o mailing bruto da Sinergy não fica no BigQuery).',
        'Discagens: BigQuery resultado_chamadas_detalhado (TRANSFERENCIA, SMS, LIGHT), sem Bloqueio.',
        'Atendidas (pessoa): Resultado "Atendido" na Sinergy (exclui Atendimento Eletrônico / máquina).',
        'CPC: ultima_interacao_detalhada com cpc = 1 (marcação conversacional do robô Sinergy).',
        'Leads (transf./SMS): Registros com boleto = 1 (transferido ao ramal ou SMS da landing enviado).',
        'Contas abertas: Régua pf_abertas com abertura na data do lead ou depois (inclui conversões pela Landing Page).',
    ]

    # Build Left Card (Discador: base_col=2, calc_row=26) & Right Card (AGV: base_col=29, calc_row=29)
    cards_cfg = [
        ('Discador', 2, 26, stage_comments_discador,
         '=IF($B$5="SISCOM","● Discador Lemit Vox · campanha C6 BANK - UNIFICADOS","● Discador Lemit Vox · campanha C6DISCADOR")',
         '=IF($B$5="SISCOM","* Mailing = pares CNPJ + telefone dos mailings novos na Lemit (sem reenvios falha/não classificado).","* Base ABJ = telefones únicos discados no CDR C6DISCADOR. Regras PF_CPC, PF_INDICACAO e Performance.")',
         'SPIN POR TELEFONE'),
        ('AGV', 29, 29, stage_comments_agv,
         '=IF($B$5="SISCOM","● AGV Sinergy · TRANSFERENCIA, SMS e LIGHT","● AGV · Operação C6 Bank ABJ")',
         '="Base do AGV = CNPJs com discagem no período. Custo do AGV editável na aba Premissas. Passe o mouse nas etapas para ler a regra."',
         'TRANSFERÊNCIAS / DIA'),
    ]

    for ch_title, bcol, crow, comments_list, sub_formula, foot_formula, k4_title in cards_cfg:
        # Card background & thin perimeter border (bcol .. bcol+25, rows 7..31)
        style_range(ws_vis, bcol, 7, bcol + 25, 31, fill=FILL_CARD, outline_color=C_BRD_CARD)

        # Header Row 8: Title left, Period Summary right
        merge_and_set(ws_vis, bcol + 1, 8, bcol + 8, 8, ch_title, FILL_CARD, fnt(18, True, C_TXT_MAIN), Alignment('left', 'center'))
        merge_and_set(ws_vis, bcol + 9, 8, bcol + 24, 8, f'=dados_calc!L{crow}', FILL_CARD, fnt(9.5, False, C_TXT_DIM), Alignment('right', 'center'))

        # Subtitle Row 9
        merge_and_set(ws_vis, bcol + 1, 9, bcol + 24, 9, sub_formula, FILL_CARD, fnt(9.5, False, C_TXT_GREEN), Alignment('left', 'center'))

        # 6 Stepped Funnel Bars (micro-cols bcol+5 .. bcol+20 = 16 cols; step inward by 1 col each side per stage!)
        val_cols = ['B', 'C', 'D', 'E', 'F', 'G']
        lbl_cols = ['O', 'P', 'Q', 'R', 'S', 'T']

        for idx in range(6):
            r_bar = 11 + idx * 2
            v_col = val_cols[idx]
            l_col = lbl_cols[idx]

            # Stage label (bcol+1 .. bcol+4)
            merge_and_set(
                ws_vis, bcol + 1, r_bar, bcol + 4, r_bar,
                value=f'=dados_calc!{l_col}{crow}',
                fill=FILL_CARD,
                font=fnt(10, False, C_TXT_SEC),
                alignment=Alignment('left', 'center')
            )
            lbl_cell = ws_vis.cell(r_bar, bcol + 1)
            cm = Comment(comments_list[idx], 'Regras Funil C6')
            cm.width = 320
            cm.height = 95
            lbl_cell.comment = cm

            # Centered stepped bar: stage idx shrinks by idx cols on left and idx cols on right!
            bar_start = bcol + 5 + idx
            bar_end = bcol + 20 - idx
            is_final = idx == 5
            merge_and_set(
                ws_vis, bar_start, r_bar, bar_end, r_bar,
                value=f'=dados_calc!{v_col}{crow}',
                fill=FILL_WHITE if is_final else FILL_BAR,
                font=fnt(13, True, C_TXT_DARK if is_final else C_TXT_MAIN),
                alignment=Alignment('center', 'center'),
                num_format='#,##0'
            )

            # % da base on right (bcol+21 .. bcol+24)
            base_ref = f'dados_calc!B{crow}'
            curr_ref = f'dados_calc!{v_col}{crow}'
            pct_base_formula = (
                f'=IF({base_ref}<=0,"—",IF({curr_ref}/{base_ref}>1,'
                f'FIXED({curr_ref}/{base_ref},1)&"× a base",'
                f'FIXED({curr_ref}/{base_ref}*100,2)&"% da base"))'
            )
            merge_and_set(
                ws_vis, bcol + 21, r_bar, bcol + 24, r_bar,
                value=pct_base_formula,
                fill=FILL_CARD,
                font=fnt(9.5, False, C_TXT_DIM),
                alignment=Alignment('right', 'center')
            )

            # Connector row to next stage
            if idx < 5:
                r_conn = r_bar + 1
                next_col = val_cols[idx + 1]
                next_ref = f'dados_calc!{next_col}{crow}'
                conn_formula = (
                    f'=IF({curr_ref}<=0,"—",IF({next_ref}/{curr_ref}>1,'
                    f'"↓ ×"&FIXED({next_ref}/{curr_ref},1),'
                    f'"↓ "&FIXED({next_ref}/{curr_ref}*100,1)&"%"))'
                )
                merge_and_set(
                    ws_vis, bcol + 5, r_conn, bcol + 20, r_conn,
                    value=conn_formula,
                    fill=FILL_CARD,
                    font=fnt(9, False, C_TXT_DIM),
                    alignment=Alignment('center', 'center')
                )

        # Divider line on row 22
        for c in range(bcol + 1, bcol + 25):
            ws_vis.cell(22, c).border = Border(bottom=Side(style='thin', color=C_BRD_DIV))

        # Section header Row 23
        merge_and_set(ws_vis, bcol + 1, 23, bcol + 24, 23, 'INDICADORES DO CANAL', FILL_CARD, fnt(8.5, True, C_TXT_DIM), Alignment('left', 'center'))

        # 3 x 2 KPI Boxes:
        # Box col spans relative to bcol: (1..6), (8..15), (17..24)
        kpi_spans = [(bcol + 1, bcol + 6), (bcol + 8, bcol + 15), (bcol + 17, bcol + 24)]
        kpi_defs = [
            # Row 1 (rows 24..25)
            [
                ('CONVERSÃO BASE → CONTA', f'=IF(dados_calc!B{crow}>0,FIXED(dados_calc!G{crow}/dados_calc!B{crow}*100,3)&"%","—")'),
                ('CONTAS ABERTAS', f'=TEXT(dados_calc!G{crow},"#,##0")'),
                ('CPC → CONTA', f'=IF(dados_calc!E{crow}>0,FIXED(dados_calc!G{crow}/dados_calc!E{crow}*100,2)&"%","—")'),
            ],
            # Row 2 (rows 27..28)
            [
                (k4_title, f'=dados_calc!M{crow}'),
                ('CUSTO POR CONTA', f'=dados_calc!N{crow}'),
                ('TEMPO ATÉ ABRIR', f'=dados_calc!K{crow}'),
            ],
        ]

        for row_idx, r_start in enumerate((24, 27)):
            for box_idx, (c1, c2) in enumerate(kpi_spans):
                k_lbl, k_formula = kpi_defs[row_idx][box_idx]
                style_range(ws_vis, c1, r_start, c2, r_start + 1, fill=FILL_KPI, outline_color=C_BRD_KPI)
                ws_vis.merge_cells(start_row=r_start, start_column=c1, end_row=r_start, end_column=c2)
                ws_vis.merge_cells(start_row=r_start + 1, start_column=c1, end_row=r_start + 1, end_column=c2)

                c_top = ws_vis.cell(r_start, c1, k_lbl)
                c_top.font = fnt(7.5, True, C_TXT_DIM)
                c_top.alignment = Alignment('left', 'bottom')

                c_val = ws_vis.cell(r_start + 1, c1, k_formula)
                c_val.font = fnt(14, True, C_TXT_MAIN)
                c_val.alignment = Alignment('left', 'center')

        # Footnote Row 30
        merge_and_set(ws_vis, bcol + 1, 30, bcol + 24, 30, foot_formula, FILL_CARD, fnt(8.5, False, C_TXT_DIM), Alignment('left', 'center', wrap_text=True))

    # =========================================================================
    # Bottom Reference Section on Visual (Rows 34..42): Stage Rules Summary
    # =========================================================================
    ws_vis.row_dimensions[33].height = 12
    ws_vis.row_dimensions[34].height = 24
    style_range(ws_vis, 2, 34, 54, 41, fill=FILL_CARD, outline_color=C_BRD_CARD)
    merge_and_set(
        ws_vis, 3, 34, 53, 34,
        value='Descrição e regras de cada etapa (Discador Lemit Vox vs AGV Sinergy)',
        fill=FILL_CARD,
        font=fnt(10, True, C_TXT_SEC),
        alignment=Alignment('left', 'center')
    )

    rules_summary = [
        ('1. Mailing / Base', 'Discador: pares CNPJ+telefone dos mailings novos subidos na Lemit (sem reenvios falha/não classificado). | AGV: CNPJs únicos com discagem no período.'),
        ('2. Discagens', 'Discador: CDR Lemit Vox (Únicos = telefones distintos; Acumulado = tentativas). | AGV: BigQuery resultado_chamadas_detalhado (sem Bloqueio).'),
        ('3. Atendidas', 'Discador: SIP 200 com AMD "Pessoa" ou entregue a operador (exclui máquina). | AGV: Resultado "Atendido" (exclui Atendimento Eletrônico).'),
        ('4. CPC', 'Discador: Tabulações produtivas do CRM na lista PF_CPC (inclui Retorno de Ligação, Sem Interesse, Lead Indicado, etc.). | AGV: cpc = 1 na árvore do robô.'),
        ('5. Leads', 'Discador: Tabulação de indicação (PF_INDICACAO) em até 14 dias após a chamada. | AGV: boleto = 1 (transferido ao ramal ou SMS da landing enviado).'),
        ('6. Contas abertas', 'Ambos: Régua oficial pf_abertas (tabulação Conta Aberta + Analítico C6 Bank), com abertura no dia da chamada/lead ou posterior.'),
    ]
    for i, (st_name, st_desc) in enumerate(rules_summary):
        rr = 35 + i
        ws_vis.row_dimensions[rr].height = 19
        merge_and_set(ws_vis, 3, rr, 9, rr, st_name, FILL_CARD, fnt(9, True, C_TXT_MAIN), Alignment('left', 'center'))
        merge_and_set(ws_vis, 10, rr, 53, rr, st_desc, FILL_CARD, fnt(9, False, C_TXT_MUTED), Alignment('left', 'center'))

    # =========================================================================
    # 5. DETALHE C6 SHEETS (SISCOM & ABJ)
    # =========================================================================
    sis_det = parse_c6_details_ts('src/data/c6DetailsSeed.ts')
    populate_detail_sheet(ws_sis_det, 'SISCOM', sis_det)
    populate_detail_sheet(ws_abj_det, 'ABJ', abj_det)

    # Save to project root and public/ so Vercel also serves it!
    out_paths = [
        os.path.join(ROOT, 'Funil_C6_LeadSale.xlsx'),
        os.path.join(ROOT, 'public', 'Funil_C6_LeadSale.xlsx'),
    ]
    os.makedirs(os.path.join(ROOT, 'public'), exist_ok=True)
    for op in out_paths:
        wb.save(op)
        print('Saved:', op, f'({os.path.getsize(op):,} bytes)')


def populate_detail_sheet(ws, office_id: str, details_list):
    ws.views.sheetView[0].showGridLines = False
    for r in range(1, 110):
        for c in range(1, 12):
            ws.cell(r, c).fill = FILL_PAGE
            ws.cell(r, c).font = fnt(10, False, C_TXT_SEC)

    widths = {'A': 3, 'B': 38, 'C': 12, 'D': 12, 'E': 18, 'F': 4, 'G': 28, 'H': 14, 'I': 12, 'J': 12, 'K': 12}
    for k, w in widths.items():
        ws.column_dimensions[k].width = w

    ws['B2'] = f'Detalhe C6 · Tabulações e Consultores · {office_id}'
    ws['B2'].font = fnt(16, True, C_TXT_MAIN)
    ws['B3'] = 'Distribuição completa de tabulações (CRM / Robô Sinergy) e ranking de operadores por mês e canal.'
    ws['B3'].font = fnt(10, False, C_TXT_MUTED)

    cur_row = 5
    for block in details_list:
        ym = block['yearMonth']
        ch = block['channel']
        m_lbl = 'Outubro 2026' if ym == '2026-10' else 'Novembro 2026'

        merge_and_set(ws, 2, cur_row, 11, cur_row, f'{ch} · {m_lbl} (Total tabulado: {block["totalTabulationsBase"]:,})', FILL_CARD, fnt(12, True, C_TXT_MAIN), Alignment('left', 'center'), outline_color=C_BRD_CARD)
        ws.row_dimensions[cur_row].height = 26
        cur_row += 1

        # Headers
        for col_i, h in ((2, 'Tabulação / Resultado'), (3, 'Qtd'), (4, '% Total'), (5, 'Classificação')):
            c = ws.cell(cur_row, col_i, h)
            c.fill = FILL_BAR
            c.font = fnt(9.5, True, C_TXT_MUTED)
            c.alignment = Alignment('right' if col_i in (3, 4) else 'left', 'center')

        if ch == 'Discador':
            cons_hdrs = [(7, 'Consultor'), (8, 'Chamadas'), (9, 'CPC'), (10, 'Leads'), (11, 'Contas')]
        else:
            cons_hdrs = [(7, 'Consultor / Canal'), (8, 'Transf. Recebidas'), (9, 'Contas')]

        for col_i, h in cons_hdrs:
            c = ws.cell(cur_row, col_i, h)
            c.fill = FILL_BAR
            c.font = fnt(9.5, True, C_TXT_MUTED)
            c.alignment = Alignment('right' if col_i > 7 else 'left', 'center')
        ws.row_dimensions[cur_row].height = 22
        cur_row += 1

        tabs = block.get('tabulations', [])
        cons = block.get('consultants', [])
        max_len = max(len(tabs), len(cons), 1)

        for i in range(max_len):
            r = cur_row + i
            ws.row_dimensions[r].height = 20
            if i < len(tabs):
                t = tabs[i]
                ws.cell(r, 2, t['name']).font = fnt(9.5, False, C_TXT_MAIN)
                c_q = ws.cell(r, 3, t['qty'])
                c_q.number_format = '#,##0'
                c_q.font = fnt(9.5, True, C_TXT_MAIN)
                c_p = ws.cell(r, 4, t['pctTotal'])
                c_p.number_format = '0.0%'
                c_p.font = fnt(9.5, False, C_TXT_MUTED)
                is_prod = ('CPC' in t['category']) or (t['category'] == 'conversou')
                c_cat = ws.cell(r, 5, t['category'])
                c_cat.font = fnt(9, True if is_prod else False, C_TXT_GREEN if is_prod else C_TXT_DIM)

            if i < len(cons):
                co = cons[i]
                ws.cell(r, 7, co['operator']).font = fnt(9.5, True, C_TXT_MAIN)
                c_c = ws.cell(r, 8, co['callsOrTransfers'])
                c_c.number_format = '#,##0'
                c_c.font = fnt(9.5, False, C_TXT_MUTED)
                if ch == 'Discador':
                    c_cpc = ws.cell(r, 9, co.get('cpc', 0))
                    c_cpc.number_format = '#,##0'
                    c_ld = ws.cell(r, 10, co.get('leads', 0))
                    c_ld.number_format = '#,##0'
                    c_ct = ws.cell(r, 11, co['contas'])
                    c_ct.number_format = '#,##0'
                    c_ct.font = fnt(9.5, True, C_TXT_GREEN if co['contas'] > 0 else C_TXT_MAIN)
                else:
                    c_ct = ws.cell(r, 9, co['contas'])
                    c_ct.number_format = '#,##0'
                    c_ct.font = fnt(9.5, True, C_TXT_GREEN if co['contas'] > 0 else C_TXT_MAIN)

        cur_row += max_len + 2


if __name__ == '__main__':
    build_workbook()

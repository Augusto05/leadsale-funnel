#!/usr/bin/env python3
"""
Generates Funil_C6_LeadSale.xlsx matching the minimalist dark Zinc web UI:
- Full widescreen dark canvas (#18181B across A..DZ x 1..120, zero white margins)
- Zoom 100% with generous column widths, row heights, and typography
- Native OOXML DrawingML vector rounded corners (custGeom Bézier corner masks) on:
  * Top selector pills (left/right caps so center remains 100% clickable for dropdowns!)
  * Main Discador & AGV cards + Rules card (12pt radius + seamless curved border)
  * All 12 stepped funnel bars (7pt radius)
  * All 12 KPI sub-cards (7pt radius + seamless curved border)
- Pure numeric formulas + native OOXML number_format (100% pt-BR locale safe)
"""

import json
import os
import re
import zipfile
from datetime import date
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, NamedStyle
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_ts_json_array(rel_path: str):
    txt = open(os.path.join(ROOT, rel_path), 'r', encoding='utf-8').read()
    start = txt.index('= [') + 2
    end = txt.rindex(']') + 1
    return json.loads(txt[start:end])


def parse_c6_details_ts(rel_path: str):
    txt = open(os.path.join(ROOT, rel_path), 'r', encoding='utf-8').read()
    body = txt[txt.index('= [') + 2 : txt.rindex(']') + 1]
    body = re.sub(r'(\d+)\s*/\s*(\d+)', lambda m: str(round(int(m.group(1)) / int(m.group(2)), 6)), body)
    body = re.sub(r'(?<=[{,\n])\s*([a-zA-Z_]\w*)\s*:', r'"\1":', body)
    body = re.sub(r"'([^']*)'", lambda m: json.dumps(m.group(1), ensure_ascii=False), body)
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


# Palette
C_BG_PAGE = '18181B'
C_BG_CARD = '1F1F23'
C_BG_BAR = '2E2E33'
C_BG_KPI = '18181B'
C_BG_WHITE = 'F4F4F5'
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
FILL_EDIT = PatternFill('solid', fgColor=C_BG_EDIT)

FONT_FAMILY = 'Aptos'


def fnt(size=11, bold=False, color=C_TXT_MAIN, italic=False):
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


# =============================================================================
# OOXML DrawingML Rounded-Corner & Seamless Vector Border Generator
# =============================================================================
INSET_EMU = 6350      # 0.5pt inward trim on all 4 sides to cover HiDPI cell-fill subpixel overhang
OVER_BR_EMU = 25400   # 2.0pt outward mask past right & bottom gridlines (zero right/bottom bleed!)
STROKE_W_EMU = 11430  # 0.9pt crisp vector border stroke


def _sp_wrap(shape_id: int, name: str, c0: int, c0_off: int, r0: int, r0_off: int,
             c1: int, c1_off: int, r1: int, r1_off: int, gd_xml: str, paths_xml: str,
             mask_hex: str, border_hex: str = None) -> str:
    ln_xml = (
        f'<a:ln w="{STROKE_W_EMU}"><a:solidFill><a:srgbClr val="{border_hex}"/></a:solidFill></a:ln>'
        if border_hex else '<a:ln><a:noFill/></a:ln>'
    )
    return f"""
    <xdr:twoCellAnchor editAs="twoCell">
      <xdr:from><xdr:col>{c0}</xdr:col><xdr:colOff>{c0_off}</xdr:colOff><xdr:row>{r0}</xdr:row><xdr:rowOff>{r0_off}</xdr:rowOff></xdr:from>
      <xdr:to><xdr:col>{c1}</xdr:col><xdr:colOff>{c1_off}</xdr:colOff><xdr:row>{r1}</xdr:row><xdr:rowOff>{r1_off}</xdr:rowOff></xdr:to>
      <xdr:sp macro="" textlink="">
        <xdr:nvSpPr>
          <xdr:cNvPr id="{shape_id}" name="{name}"/>
          <xdr:cNvSpPr><a:spLocks noSelect="1" noMove="1" noResize="1" noEditPoints="1"/></xdr:cNvSpPr>
        </xdr:nvSpPr>
        <xdr:spPr>
          <a:xfrm><a:off x="0" y="0"/><a:ext cx="100000" cy="100000"/></a:xfrm>
          <a:custGeom>
            <a:avLst/>
            <a:gdLst>{gd_xml}</a:gdLst>
            <a:ahLst/>
            <a:cxnLst/>
            <a:rect l="l" t="t" r="r" b="b"/>
            <a:pathLst>{paths_xml}</a:pathLst>
          </a:custGeom>
          <a:solidFill><a:srgbClr val="{mask_hex}"/></a:solidFill>
          {ln_xml}
        </xdr:spPr>
      </xdr:sp>
      <xdr:clientData fLocksWithSheet="1"/>
    </xdr:twoCellAnchor>"""


def build_rounded_box_anchor(shape_id: int, name: str, min_col: int, min_row: int, max_col: int, max_row: int,
                             mask_hex: str, radius_pt: float = 7.0, border_hex: str = None) -> str:
    """
    Full-box rounded mask + optional closed continuous rounded-rectangle vector stroke.
    Extends OVER_BR_EMU (2pt) past right and bottom gridlines and trims INSET_EMU (0.5pt) inward
    on all 4 edges so NO straight cell fill or cell border ever peeks out on bottom or right!
    """
    rad = int(round(radius_pt * 12700))
    k1 = int(round(rad * 0.447715))
    over_plus = OVER_BR_EMU + INSET_EMU

    gd_xml = f"""
      <a:gd name="il" fmla="val {INSET_EMU}"/>
      <a:gd name="it" fmla="val {INSET_EMU}"/>
      <a:gd name="ovp" fmla="val {over_plus}"/>
      <a:gd name="ir" fmla="+- r 0 ovp"/>
      <a:gd name="ib" fmla="+- b 0 ovp"/>
      <a:gd name="rad" fmla="val {rad}"/>
      <a:gd name="k1" fmla="val {k1}"/>
      <a:gd name="lx" fmla="+- il rad 0"/>
      <a:gd name="lk1" fmla="+- il k1 0"/>
      <a:gd name="ty" fmla="+- it rad 0"/>
      <a:gd name="tk1" fmla="+- it k1 0"/>
      <a:gd name="rx" fmla="+- ir 0 rad"/>
      <a:gd name="rk1" fmla="+- ir 0 k1"/>
      <a:gd name="by" fmla="+- ib 0 rad"/>
      <a:gd name="bk1" fmla="+- ib 0 k1"/>"""

    fill_subpaths = (
        # 4 outer edge guard strips (top, bottom, left, right)
        '<a:moveTo><a:pt x="0" y="0"/></a:moveTo><a:lnTo><a:pt x="r" y="0"/></a:lnTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo><a:lnTo><a:pt x="0" y="it"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="0" y="ib"/></a:moveTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo><a:lnTo><a:pt x="r" y="b"/></a:lnTo><a:lnTo><a:pt x="0" y="b"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="0" y="it"/></a:moveTo><a:lnTo><a:pt x="il" y="it"/></a:lnTo><a:lnTo><a:pt x="il" y="ib"/></a:lnTo><a:lnTo><a:pt x="0" y="ib"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="ir" y="it"/></a:moveTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo><a:lnTo><a:pt x="ir" y="ib"/></a:lnTo><a:close/>'
        # 4 concave corners inside (il, it)..(ir, ib)
        '<a:moveTo><a:pt x="il" y="it"/></a:moveTo><a:lnTo><a:pt x="lx" y="it"/></a:lnTo><a:cubicBezTo><a:pt x="lk1" y="it"/><a:pt x="il" y="tk1"/><a:pt x="il" y="ty"/></a:cubicBezTo><a:close/>'
        '<a:moveTo><a:pt x="ir" y="it"/></a:moveTo><a:lnTo><a:pt x="ir" y="ty"/></a:lnTo><a:cubicBezTo><a:pt x="ir" y="tk1"/><a:pt x="rk1" y="it"/><a:pt x="rx" y="it"/></a:cubicBezTo><a:close/>'
        '<a:moveTo><a:pt x="ir" y="ib"/></a:moveTo><a:lnTo><a:pt x="rx" y="ib"/></a:lnTo><a:cubicBezTo><a:pt x="rk1" y="ib"/><a:pt x="ir" y="bk1"/><a:pt x="ir" y="by"/></a:cubicBezTo><a:close/>'
        '<a:moveTo><a:pt x="il" y="ib"/></a:moveTo><a:lnTo><a:pt x="il" y="by"/></a:lnTo><a:cubicBezTo><a:pt x="il" y="bk1"/><a:pt x="lk1" y="ib"/><a:pt x="lx" y="ib"/></a:cubicBezTo><a:close/>'
    )
    paths_xml = f'<a:path stroke="false">{fill_subpaths}</a:path>'
    if border_hex:
        stroke_subpath = (
            '<a:moveTo><a:pt x="lx" y="it"/></a:moveTo>'
            '<a:lnTo><a:pt x="rx" y="it"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="rk1" y="it"/><a:pt x="ir" y="tk1"/><a:pt x="ir" y="ty"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="ir" y="by"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="ir" y="bk1"/><a:pt x="rk1" y="ib"/><a:pt x="rx" y="ib"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="lx" y="ib"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="lk1" y="ib"/><a:pt x="il" y="bk1"/><a:pt x="il" y="by"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="il" y="ty"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="il" y="tk1"/><a:pt x="lk1" y="it"/><a:pt x="lx" y="it"/></a:cubicBezTo>'
            '<a:close/>'
        )
        paths_xml += f'<a:path fill="none">{stroke_subpath}</a:path>'

    return _sp_wrap(
        shape_id, name,
        min_col - 1, 0, min_row - 1, 0,
        max_col, OVER_BR_EMU, max_row, OVER_BR_EMU,
        gd_xml, paths_xml, mask_hex, border_hex
    )


def build_pill_pieces(start_id: int, name: str, min_col: int, min_row: int, max_col: int, max_row: int,
                      mask_hex: str, radius_pt: float = 7.5, border_hex: str = None, row_ht_pt: float = 30.0) -> list[str]:
    """
    4-piece rounded pill (Left Cap, Right Cap, Middle Top Guard, Middle Bottom Guard) that leaves
    the entire center interior of columns (min_col+1 .. max_col-1) 100% uncovered so Excel dropdowns
    and date cells remain directly clickable, while masking all 4 edges & drawing a seamless vector border!
    """
    rad = int(round(radius_pt * 12700))
    k1 = int(round(rad * 0.447715))
    over_plus = OVER_BR_EMU + INSET_EMU
    pieces = []

    # 1. Left Cap: covers column min_col
    gd_l = f"""
      <a:gd name="il" fmla="val {INSET_EMU}"/>
      <a:gd name="it" fmla="val {INSET_EMU}"/>
      <a:gd name="ovp" fmla="val {over_plus}"/>
      <a:gd name="ib" fmla="+- b 0 ovp"/>
      <a:gd name="rad" fmla="val {rad}"/>
      <a:gd name="k1" fmla="val {k1}"/>
      <a:gd name="lx" fmla="+- il rad 0"/>
      <a:gd name="lk1" fmla="+- il k1 0"/>
      <a:gd name="ty" fmla="+- it rad 0"/>
      <a:gd name="tk1" fmla="+- it k1 0"/>
      <a:gd name="by" fmla="+- ib 0 rad"/>
      <a:gd name="bk1" fmla="+- ib 0 k1"/>"""
    fill_l = (
        '<a:moveTo><a:pt x="0" y="0"/></a:moveTo><a:lnTo><a:pt x="r" y="0"/></a:lnTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo><a:lnTo><a:pt x="0" y="it"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="0" y="ib"/></a:moveTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo><a:lnTo><a:pt x="r" y="b"/></a:lnTo><a:lnTo><a:pt x="0" y="b"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="0" y="it"/></a:moveTo><a:lnTo><a:pt x="il" y="it"/></a:lnTo><a:lnTo><a:pt x="il" y="ib"/></a:lnTo><a:lnTo><a:pt x="0" y="ib"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="il" y="it"/></a:moveTo><a:lnTo><a:pt x="lx" y="it"/></a:lnTo><a:cubicBezTo><a:pt x="lk1" y="it"/><a:pt x="il" y="tk1"/><a:pt x="il" y="ty"/></a:cubicBezTo><a:close/>'
        '<a:moveTo><a:pt x="il" y="ib"/></a:moveTo><a:lnTo><a:pt x="il" y="by"/></a:lnTo><a:cubicBezTo><a:pt x="il" y="bk1"/><a:pt x="lk1" y="ib"/><a:pt x="lx" y="ib"/></a:cubicBezTo><a:close/>'
    )
    paths_l = f'<a:path stroke="false">{fill_l}</a:path>'
    if border_hex:
        stroke_l = (
            '<a:moveTo><a:pt x="r" y="it"/></a:moveTo><a:lnTo><a:pt x="lx" y="it"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="lk1" y="it"/><a:pt x="il" y="tk1"/><a:pt x="il" y="ty"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="il" y="by"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="il" y="bk1"/><a:pt x="lk1" y="ib"/><a:pt x="lx" y="ib"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="r" y="ib"/></a:lnTo>'
        )
        paths_l += f'<a:path fill="none">{stroke_l}</a:path>'
    pieces.append(_sp_wrap(start_id, f'{name}_L', min_col - 1, 0, min_row - 1, 0, min_col, 0, max_row, OVER_BR_EMU, gd_l, paths_l, mask_hex, border_hex))

    # 2. Right Cap: covers column max_col + OVER_BR_EMU right overhang
    gd_r = f"""
      <a:gd name="it" fmla="val {INSET_EMU}"/>
      <a:gd name="ovp" fmla="val {over_plus}"/>
      <a:gd name="ir" fmla="+- r 0 ovp"/>
      <a:gd name="ib" fmla="+- b 0 ovp"/>
      <a:gd name="rad" fmla="val {rad}"/>
      <a:gd name="k1" fmla="val {k1}"/>
      <a:gd name="ty" fmla="+- it rad 0"/>
      <a:gd name="tk1" fmla="+- it k1 0"/>
      <a:gd name="rx" fmla="+- ir 0 rad"/>
      <a:gd name="rk1" fmla="+- ir 0 k1"/>
      <a:gd name="by" fmla="+- ib 0 rad"/>
      <a:gd name="bk1" fmla="+- ib 0 k1"/>"""
    fill_r = (
        '<a:moveTo><a:pt x="0" y="0"/></a:moveTo><a:lnTo><a:pt x="r" y="0"/></a:lnTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo><a:lnTo><a:pt x="0" y="it"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="0" y="ib"/></a:moveTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo><a:lnTo><a:pt x="r" y="b"/></a:lnTo><a:lnTo><a:pt x="0" y="b"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="ir" y="it"/></a:moveTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo><a:lnTo><a:pt x="ir" y="ib"/></a:lnTo><a:close/>'
        '<a:moveTo><a:pt x="ir" y="it"/></a:moveTo><a:lnTo><a:pt x="ir" y="ty"/></a:lnTo><a:cubicBezTo><a:pt x="ir" y="tk1"/><a:pt x="rk1" y="it"/><a:pt x="rx" y="it"/></a:cubicBezTo><a:close/>'
        '<a:moveTo><a:pt x="ir" y="ib"/></a:moveTo><a:lnTo><a:pt x="rx" y="ib"/></a:lnTo><a:cubicBezTo><a:pt x="rk1" y="ib"/><a:pt x="ir" y="bk1"/><a:pt x="ir" y="by"/></a:cubicBezTo><a:close/>'
    )
    paths_r = f'<a:path stroke="false">{fill_r}</a:path>'
    if border_hex:
        stroke_r = (
            '<a:moveTo><a:pt x="0" y="it"/></a:moveTo><a:lnTo><a:pt x="rx" y="it"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="rk1" y="it"/><a:pt x="ir" y="tk1"/><a:pt x="ir" y="ty"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="ir" y="by"/></a:lnTo>'
            '<a:cubicBezTo><a:pt x="ir" y="bk1"/><a:pt x="rk1" y="ib"/><a:pt x="rx" y="ib"/></a:cubicBezTo>'
            '<a:lnTo><a:pt x="0" y="ib"/></a:lnTo>'
        )
        paths_r += f'<a:path fill="none">{stroke_r}</a:path>'
    pieces.append(_sp_wrap(start_id + 1, f'{name}_R', max_col - 1, 0, min_row - 1, 0, max_col, OVER_BR_EMU, max_row, OVER_BR_EMU, gd_r, paths_r, mask_hex, border_hex))

    if max_col - min_col >= 2:
        # 3. Middle Top Strip (only top 2pt of row min_row across center columns)
        gd_t = f'<a:gd name="it" fmla="val {INSET_EMU}"/>'
        paths_t = '<a:path stroke="false"><a:moveTo><a:pt x="0" y="0"/></a:moveTo><a:lnTo><a:pt x="r" y="0"/></a:lnTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo><a:lnTo><a:pt x="0" y="it"/></a:lnTo><a:close/></a:path>'
        if border_hex:
            paths_t += '<a:path fill="none"><a:moveTo><a:pt x="0" y="it"/></a:moveTo><a:lnTo><a:pt x="r" y="it"/></a:lnTo></a:path>'
        pieces.append(_sp_wrap(start_id + 2, f'{name}_T', min_col, 0, min_row - 1, 0, max_col - 1, 0, min_row - 1, OVER_BR_EMU, gd_t, paths_t, mask_hex, border_hex))

        # 4. Middle Bottom Strip (starts 2pt above bottom of max_row, ends 2pt below into max_row+1)
        r0_bot_off = max(0, int(round((row_ht_pt - 2.0) * 12700)))
        gd_b = f'<a:gd name="ovp" fmla="val {over_plus}"/><a:gd name="ib" fmla="+- b 0 ovp"/>'
        paths_b = '<a:path stroke="false"><a:moveTo><a:pt x="0" y="ib"/></a:moveTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo><a:lnTo><a:pt x="r" y="b"/></a:lnTo><a:lnTo><a:pt x="0" y="b"/></a:lnTo><a:close/></a:path>'
        if border_hex:
            paths_b += '<a:path fill="none"><a:moveTo><a:pt x="0" y="ib"/></a:moveTo><a:lnTo><a:pt x="r" y="ib"/></a:lnTo></a:path>'
        pieces.append(_sp_wrap(start_id + 3, f'{name}_B', min_col, 0, max_row - 1, r0_bot_off, max_col - 1, 0, max_row, OVER_BR_EMU, gd_b, paths_b, mask_hex, border_hex))

    return pieces


def inject_drawing_into_xlsx(xlsx_path: str, anchors_xml_list: list[str]):
    drawing_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" '
        'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'
        + ''.join(anchors_xml_list)
        + '\n</xdr:wsDr>'
    )

    sheet1_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rIdDrawing1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>'
        '</Relationships>'
    )

    tmp_path = xlsx_path + '.tmp'
    with zipfile.ZipFile(xlsx_path, 'r') as zin, zipfile.ZipFile(tmp_path, 'w', zipfile.ZIP_DEFLATED) as zout:
        existing_names = set(zin.namelist())
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == '[Content_Types].xml':
                txt = data.decode('utf-8')
                if '/xl/drawings/drawing1.xml' not in txt:
                    override = '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'
                    txt = txt.replace('</Types>', override + '</Types>')
                data = txt.encode('utf-8')
            elif item.filename == 'xl/worksheets/sheet1.xml':
                txt = data.decode('utf-8')
                if '<drawing ' not in txt:
                    txt = txt.replace('</worksheet>', '<drawing r:id="rIdDrawing1"/></worksheet>')
                if 'xmlns:r=' not in txt:
                    txt = txt.replace(
                        '<worksheet ',
                        '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ',
                        1,
                    )
                data = txt.encode('utf-8')
            elif item.filename == 'xl/worksheets/_rels/sheet1.xml.rels':
                txt = data.decode('utf-8')
                if 'rIdDrawing1' not in txt:
                    rel_tag = '<Relationship Id="rIdDrawing1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>'
                    txt = txt.replace('</Relationships>', rel_tag + '</Relationships>')
                data = txt.encode('utf-8')
            elif item.filename == 'xl/theme/theme1.xml':
                txt = data.decode('utf-8').replace('typeface="Calibri"', f'typeface="{FONT_FAMILY}"')
                data = txt.encode('utf-8')
            elif item.filename == 'xl/styles.xml':
                txt = data.decode('utf-8').replace('val="Calibri"', f'val="{FONT_FAMILY}"')
                data = txt.encode('utf-8')
            zout.writestr(item, data)

        zout.writestr('xl/drawings/drawing1.xml', drawing_xml.encode('utf-8'))
        if 'xl/worksheets/_rels/sheet1.xml.rels' not in existing_names:
            zout.writestr('xl/worksheets/_rels/sheet1.xml.rels', sheet1_rels_xml.encode('utf-8'))

    os.replace(tmp_path, xlsx_path)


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

    # Register fast NamedStyle for dark canvas + update Normal default font to Aptos
    if 'Normal' in wb._named_styles:
        wb._named_styles['Normal'].font = Font(name=FONT_FAMILY, size=11)
    dark_canvas_style = NamedStyle(name='dark_canvas')
    dark_canvas_style.fill = FILL_PAGE
    dark_canvas_style.font = fnt(11, False, C_TXT_MAIN)
    wb.add_named_style(dark_canvas_style)

    # =========================================================================
    # 1. PREMISSAS SHEET
    # =========================================================================
    ws_prem.views.sheetView[0].showGridLines = False
    for r in range(1, 55):
        for c in range(1, 30):
            ws_prem.cell(r, c).style = 'dark_canvas'

    ws_prem.column_dimensions['A'].width = 4
    ws_prem.column_dimensions['B'].width = 46
    ws_prem.column_dimensions['C'].width = 18
    ws_prem.column_dimensions['D'].width = 18
    ws_prem.column_dimensions['E'].width = 58

    ws_prem['B2'] = 'Premissas e Metas · SISCOM e ABJ'
    ws_prem['B2'].font = fnt(18, True, C_TXT_MAIN)
    ws_prem['B3'] = 'Células amarelas podem ser editadas e recalculam o Funil Visual automaticamente.'
    ws_prem['B3'].font = fnt(10.5, False, C_TXT_MUTED)

    for idx, h in enumerate(['Premissa de Custo', 'SISCOM', 'ABJ', 'Observação'], 2):
        cell = ws_prem.cell(5, idx, h)
        cell.fill = FILL_CARD
        cell.font = fnt(10.5, True, C_TXT_MUTED)
        cell.alignment = Alignment(horizontal='center' if idx in (3, 4) else 'left', vertical='center')
    ws_prem.row_dimensions[5].height = 26

    prem_rows = [
        ('Tarifa do discador Lemit Vox (R$ / min cobrado)', 0.038, 0.038, '"R$ "#,##0.000', 'Tarifa padrão Lemit (carta 0/12/6). Edite se o escritório tiver outra tarifa.'),
        ('Custo total do AGV em Outubro (R$)', None, None, '"R$ "#,##0.00', 'Em branco = custo por conta aparece como "—".'),
        ('Custo total do AGV em Novembro (R$)', None, None, '"R$ "#,##0.00', 'Preencha a fatura mensal da Sinergy para calcular o Custo/Conta do AGV.'),
    ]
    for offset, (label, v_sis, v_abj, nfmt, obs) in enumerate(prem_rows):
        r = 6 + offset
        ws_prem.row_dimensions[r].height = 24
        ws_prem.cell(r, 2, label).font = fnt(10.5, False, C_TXT_MAIN)
        for col_i, val in ((3, v_sis), (4, v_abj)):
            c = ws_prem.cell(r, col_i, val)
            c.fill = FILL_EDIT
            c.font = fnt(10.5, True, C_TXT_BLUE_EDIT)
            c.number_format = nfmt
            c.alignment = Alignment(horizontal='right', vertical='center')
        ws_prem.cell(r, 5, obs).font = fnt(10, False, C_TXT_MUTED)

    for idx, h in enumerate(['Meta Operacional (Protótipo v2)', 'Discador', 'AGV', 'Regra'], 2):
        cell = ws_prem.cell(11, idx, h)
        cell.fill = FILL_CARD
        cell.font = fnt(10.5, True, C_TXT_MUTED)
        cell.alignment = Alignment(horizontal='center' if idx in (3, 4) else 'left', vertical='center')
    ws_prem.row_dimensions[11].height = 26

    metas_data = [
        ('% do mailing trabalhado', 1.0, 1.0, '0%', 'Discados únicos ÷ Mailing'),
        ('Spin (tentativas por telefone/CNPJ)', 3.0, 3.0, '0.0"×"', 'Tentativas ÷ Discados únicos'),
        ('% atendidas vs tentativas', 0.15, 0.35, '0.0%', 'Atendidas (pessoa) ÷ Tentativas'),
        ('% CPC vs completadas', 0.70, 0.70, '0.0%', 'CPC ÷ Completadas'),
        ('% leads vs CPC', 0.15, 0.15, '0.0%', 'Leads ÷ CPC'),
        ('% contas vs leads', 0.40, 0.40, '0.0%', 'Contas abertas ÷ Leads'),
        ('Custo máximo por conta (R$)', 40.0, 40.0, '"R$ "#,##0.00', 'Quanto menor, melhor'),
    ]
    for offset, (lbl, m_d, m_a, nfmt, obs) in enumerate(metas_data):
        r = 12 + offset
        ws_prem.row_dimensions[r].height = 24
        ws_prem.cell(r, 2, lbl).font = fnt(10.5, False, C_TXT_MAIN)
        for col_i, val in ((3, m_d), (4, m_a)):
            c = ws_prem.cell(r, col_i, val)
            c.fill = FILL_EDIT
            c.font = fnt(10.5, True, C_TXT_BLUE_EDIT)
            c.number_format = nfmt
            c.alignment = Alignment(horizontal='right', vertical='center')
        ws_prem.cell(r, 5, obs).font = fnt(10, False, C_TXT_MUTED)

    # =========================================================================
    # 2. DADOS BRUTOS SHEET
    # =========================================================================
    ws_raw.views.sheetView[0].showGridLines = True
    ws_raw['A1'] = 'Dados Brutos Diários · SISCOM & ABJ (Discador e AGV)'
    ws_raw['A1'].font = Font(name=FONT_FAMILY, size=15, bold=True, color='18181B')
    ws_raw['A2'] = 'Insira novas linhas ao final ou remova linhas existentes — o modo "Personalizado" e "Out + Nov" na aba Visual recalculam automaticamente (até a linha 1000).'
    ws_raw['A2'].font = Font(name=FONT_FAMILY, size=10.5, color='52525B')

    raw_cols = [
        ('Escritório', 12), ('Canal', 12), ('Data', 13), ('Dia Semana', 11),
        ('Base / Mailing', 16), ('Tentativas (Acum)', 17), ('Discados (Únicos)', 17),
        ('Atendidas (Ligações)', 18), ('Atendidas (Únicos)', 18), ('CPC (Acum)', 14),
        ('CPC (Únicos)', 14), ('Leads (Acum)', 14), ('Leads (Únicos)', 14),
        ('Contas Abertas', 15), ('Minutos Cobrados', 16), ('Transf. Sinergy', 15),
        ('Entregues / Interagiu', 19), ('Abandono', 12), ('Chegaram Ramal', 15),
        ('SMS Enviados', 14), ('Reenvios / Dup', 15), ('Tempo Abrir', 13), ('Mailings / Origem', 42),
    ]
    hdr_fill = PatternFill('solid', fgColor='18181B')
    hdr_font = Font(name=FONT_FAMILY, size=10.5, bold=True, color='FAFAFA')
    for idx, (col_title, w) in enumerate(raw_cols, 1):
        ws_raw.column_dimensions[get_column_letter(idx)].width = w
        c = ws_raw.cell(4, idx, col_title)
        c.fill = hdr_fill
        c.font = hdr_font
        c.alignment = Alignment(horizontal='center' if idx <= 4 else 'right', vertical='center')
    ws_raw.row_dimensions[4].height = 26

    zebra_fill = PatternFill('solid', fgColor='F4F4F5')
    body_font = Font(name=FONT_FAMILY, size=10, color='18181B')
    bold_font = Font(name=FONT_FAMILY, size=10, bold=True, color='18181B')

    for i, rec in enumerate(daily):
        r = 5 + i
        y, m, d = map(int, rec['date'].split('-'))
        entregues_or_comp = rec.get('entreguesOperador', 0) if rec['channel'] == 'Discador' else rec.get('completadasInteragiu', 0)
        vals = [
            rec['officeId'], rec['channel'], date(y, m, d), rec.get('weekdayLabel', ''),
            rec.get('base', 0), rec.get('discagensTentativas', 0), rec.get('discagensUnicos', 0),
            rec.get('atendidasLigacoes', 0), rec.get('atendidasUnicos', 0), rec.get('cpcAcumulado', 0),
            rec.get('cpcUnicos', 0), rec.get('leadsAcumulado', 0), rec.get('leadsUnicos', 0),
            rec.get('contas', 0), rec.get('minutosCobrados', 0), rec.get('transferidosSinergy', 0),
            entregues_or_comp, rec.get('atendeuNinguemPegou', 0), rec.get('chegaramRamal', 0),
            rec.get('smsEnviados', 0), rec.get('reenviosDuplicados', 0), rec.get('tempoAteAbrir', '—'),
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

    ws_raw.auto_filter.ref = f'A4:W{4 + len(daily)}'
    ws_raw.freeze_panes = 'A5'

    # =========================================================================
    # 3. HIDDEN CALCULATION ENGINE (dados_calc) — Pure Numeric Outputs!
    # =========================================================================
    # Selector coordinates on Visual:
    #   Office: Visual!$B$5
    #   Vision: Visual!$H$5
    #   Period: Visual!$N$5
    #   Start:  Visual!$AN$5
    #   End:    Visual!$AV$5
    snapshots = [
        ('SISCOM|Discador|Outubro|Únicos', 369492, 235814, 26780, 13633, 529, 36, 21, 21093, 0, 'D+0', '01/10 a 30/10 · 21d ativos'),
        ('SISCOM|Discador|Outubro|Acumulado', 369492, 1088955, 35104, 15706, 610, 36, 21, 21093, 0, 'D+0', '01/10 a 30/10 · 21d ativos'),
        ('SISCOM|Discador|Novembro|Únicos', 68156, 15376, 4214, 2798, 162, 0, 5, 1873, 0, '—', '03/11 a 09/11 · 5d ativos'),
        ('SISCOM|Discador|Novembro|Acumulado', 68156, 71482, 5681, 3177, 197, 0, 5, 1873, 0, '—', '03/11 a 09/11 · 5d ativos'),
        ('SISCOM|AGV|Outubro|Únicos', 854009, 854009, 200031, 27382, 2936, 195, 20, 0, 1146, 'D+1', '01/10 a 30/10 · 20d ativos'),
        ('SISCOM|AGV|Outubro|Acumulado', 854009, 2923828, 277548, 31909, 3160, 195, 20, 0, 1146, 'D+1', '01/10 a 30/10 · 20d ativos'),
    ]
    for ac in abj_cons:
        m_name = 'Outubro' if ac['yearMonth'] == '2026-10' else 'Novembro'
        p_short = ac['periodDescription'].split('·', 1)[1].strip() if '·' in ac['periodDescription'] else ac['periodDescription']
        snapshots.append((
            f"ABJ|Discador|{m_name}|Únicos",
            ac['base'], ac['discagensUnicos'], ac['atendidasUnicos'], ac['cpcUnicos'], ac['leadsUnicos'], ac['contas'],
            ac['daysWithDialing'], ac.get('minutosCobrados', 0), 0, ac['tempoAteAbrir'], p_short
        ))
        snapshots.append((
            f"ABJ|Discador|{m_name}|Acumulado",
            ac['base'], ac['discagensTentativas'], ac['atendidasLigacoes'], ac['cpcAcumulado'], ac['leadsAcumulado'], ac['contas'],
            ac['daysWithDialing'], ac.get('minutosCobrados', 0), 0, ac['tempoAteAbrir'], p_short
        ))

    for idx, row_vals in enumerate(snapshots, 2):
        for c_i, val in enumerate(row_vals, 1):
            ws_calc.cell(idx, c_i, val)
    snap_end_row = 1 + len(snapshots)

    ws_calc['A20'] = 'EffectiveStart'
    ws_calc['B20'] = '=IF(Visual!$N$5="Outubro",DATE(2026,10,1),IF(Visual!$N$5="Novembro",DATE(2026,11,1),IF(Visual!$N$5="Out + Nov",DATE(2026,10,1),Visual!$AN$5)))'
    ws_calc['A21'] = 'EffectiveEnd'
    ws_calc['B21'] = '=IF(Visual!$N$5="Outubro",DATE(2026,10,31),IF(Visual!$N$5="Novembro",DATE(2026,11,30),IF(Visual!$N$5="Out + Nov",DATE(2026,11,30),Visual!$AV$5)))'

    for idx_ch, ch_name in enumerate(('Discador', 'AGV')):
        r_sum = 25 + idx_ch * 3
        r_use = 26 + idx_ch * 3

        crit = f"'Dados Brutos'!$A$5:$A$1000,Visual!$B$5,'Dados Brutos'!$B$5:$B$1000,\"{ch_name}\",'Dados Brutos'!$C$5:$C$1000,\">=\"&$B$20,'Dados Brutos'!$C$5:$C$1000,\"<=\"&$B$21"
        ws_calc.cell(r_sum, 2, f"=SUMIFS('Dados Brutos'!$E$5:$E$1000,{crit})")
        ws_calc.cell(r_sum, 3, f"=IF(Visual!$H$5=\"Únicos\",SUMIFS('Dados Brutos'!$G$5:$G$1000,{crit}),SUMIFS('Dados Brutos'!$F$5:$F$1000,{crit}))")
        ws_calc.cell(r_sum, 4, f"=IF(Visual!$H$5=\"Únicos\",SUMIFS('Dados Brutos'!$I$5:$I$1000,{crit}),SUMIFS('Dados Brutos'!$H$5:$H$1000,{crit}))")
        ws_calc.cell(r_sum, 5, f"=IF(Visual!$H$5=\"Únicos\",SUMIFS('Dados Brutos'!$K$5:$K$1000,{crit}),SUMIFS('Dados Brutos'!$J$5:$J$1000,{crit}))")
        ws_calc.cell(r_sum, 6, f"=IF(Visual!$H$5=\"Únicos\",SUMIFS('Dados Brutos'!$M$5:$M$1000,{crit}),SUMIFS('Dados Brutos'!$L$5:$L$1000,{crit}))")
        ws_calc.cell(r_sum, 7, f"=SUMIFS('Dados Brutos'!$N$5:$N$1000,{crit})")
        ws_calc.cell(r_sum, 8, f"=COUNTIFS({crit},'Dados Brutos'!$F$5:$F$1000,\">0\")")
        ws_calc.cell(r_sum, 9, f"=SUMIFS('Dados Brutos'!$O$5:$O$1000,{crit})")
        ws_calc.cell(r_sum, 10, f"=SUMIFS('Dados Brutos'!$P$5:$P$1000,{crit})")
        ws_calc.cell(r_sum, 11, f"=SUMIFS('Dados Brutos'!$F$5:$F$1000,{crit})")
        ws_calc.cell(r_sum, 12, f"=SUMIFS('Dados Brutos'!$G$5:$F$1000,{crit})".replace('$G$5:$F$1000', '$G$5:$G$1000'))

        key_expr = f'Visual!$B$5&"|{ch_name}|"&Visual!$N$5&"|"&Visual!$H$5'
        has_snap_expr = f'ISNUMBER(MATCH({key_expr},$A$2:$A${snap_end_row},0))'

        for col_c in range(2, 11):
            col_let = get_column_letter(col_c)
            ws_calc.cell(
                r_use, col_c,
                f'=IF({has_snap_expr},INDEX(${col_let}$2:${col_let}${snap_end_row},MATCH({key_expr},$A$2:$A${snap_end_row},0)),{col_let}{r_sum})'
            )

        ws_calc.cell(
            r_use, 11,
            f'=IF({has_snap_expr},INDEX($K$2:$K${snap_end_row},MATCH({key_expr},$A$2:$A${snap_end_row},0)),IF(G{r_sum}>0,"D+0","—"))'
        )
        ws_calc.cell(
            r_use, 12,
            f'=IF(AND(B{r_use}=0,C{r_use}=0,G{r_use}=0),"Sem registros no período",IF({has_snap_expr},INDEX($L$2:$L${snap_end_row},MATCH({key_expr},$A$2:$A${snap_end_row},0)),TEXT($B$20,"dd/mm")&" – "&TEXT($B$21,"dd/mm")&" · "&H{r_use}&"d ativos"))'
        )

        # Pure numeric Spin / Transfers per day (Col M=13) & Cost per Account (Col N=14)
        if ch_name == 'Discador':
            key_ac = f'Visual!$B$5&"|Discador|"&Visual!$N$5&"|Acumulado"'
            key_un = f'Visual!$B$5&"|Discador|"&Visual!$N$5&"|Únicos"'
            ws_calc.cell(
                r_use, 13,
                f'=IF({has_snap_expr},IFERROR(INDEX($C$2:$C${snap_end_row},MATCH({key_ac},$A$2:$A${snap_end_row},0))/INDEX($C$2:$C${snap_end_row},MATCH({key_un},$A$2:$A${snap_end_row},0)),"—"),IF(L{r_sum}>0,K{r_sum}/L{r_sum},"—"))'
            )
            tarifa_expr = 'IF(Visual!$B$5="SISCOM",Premissas!$C$6,Premissas!$D$6)'
            ws_calc.cell(
                r_use, 14,
                f'=IF(G{r_use}>0,(I{r_use}*{tarifa_expr})/G{r_use},"—")'
            )
        else:
            ws_calc.cell(r_use, 13, f'=IF(H{r_use}>0,J{r_use}/H{r_use},"—")')
            custo_oct = 'IF(Visual!$B$5="SISCOM",Premissas!$C$7,Premissas!$D$7)'
            custo_nov = 'IF(Visual!$B$5="SISCOM",Premissas!$C$8,Premissas!$D$8)'
            ws_calc.cell(
                r_use, 14,
                f'=IF(G{r_use}<=0,"—",IF(AND(Visual!$N$5="Outubro",{custo_oct}<>""),{custo_oct}/G{r_use},IF(AND(Visual!$N$5="Novembro",{custo_nov}<>""),{custo_nov}/G{r_use},"—")))'
            )

        if ch_name == 'Discador':
            ws_calc.cell(r_use, 15, '="Mailing*"')
            ws_calc.cell(r_use, 16, '=IF(Visual!$H$5="Únicos","Discagens","Discagens · tentativas")')
            ws_calc.cell(r_use, 17, '=IF(Visual!$H$5="Únicos","Atendidas","Atendidas · ligações")')
            ws_calc.cell(r_use, 18, '=IF(Visual!$H$5="Únicos","CPC","CPC · tabulações")')
            ws_calc.cell(r_use, 19, '=IF(Visual!$H$5="Únicos","Leads","Leads · tabulações")')
            ws_calc.cell(r_use, 20, '="Contas abertas"')
        else:
            ws_calc.cell(r_use, 15, '="Base"')
            ws_calc.cell(r_use, 16, '=IF(Visual!$H$5="Únicos","Discagens","Discagens · tentativas")')
            ws_calc.cell(r_use, 17, '=IF(Visual!$H$5="Únicos","Atendidas","Atendidas · ligações")')
            ws_calc.cell(r_use, 18, '=IF(Visual!$H$5="Únicos","CPC","CPC · interações")')
            ws_calc.cell(r_use, 19, '="Leads (transf./SMS)"')
            ws_calc.cell(r_use, 20, '="Contas abertas"')

    # =========================================================================
    # 4. VISUAL SHEET — Full Widescreen Dark Canvas + Rounded Shapes!
    # =========================================================================
    ws_vis.views.sheetView[0].showGridLines = False
    ws_vis.views.sheetView[0].zoomScale = 100

    # Paint full dark background across 120 cols x 110 rows so NO white area ever shows!
    for c in range(1, 121):
        ws_vis.column_dimensions[get_column_letter(c)].width = 10.0
    for r in range(1, 111):
        for c in range(1, 121):
            ws_vis.cell(r, c).style = 'dark_canvas'

    # Generous Widescreen Micro-Grid Widths (Cols 1..55 -> ~215 char units = full 1920px screen at 100% zoom!)
    col_widths = {1: 3.0, 28: 3.4, 55: 3.0}
    for base_col in (2, 29):
        col_widths[base_col] = 2.8
        for c in range(base_col + 1, base_col + 5):     # Label zone (4 cols * 5.4 = 21.6)
            col_widths[c] = 5.4
        for c in range(base_col + 5, base_col + 21):    # 16 micro-cols for funnel bars (16 * 3.55 = 56.8)
            col_widths[c] = 3.55
        for c in range(base_col + 21, base_col + 25):   # % da base zone (4 cols * 4.5 = 18.0)
            col_widths[c] = 4.5
        col_widths[base_col + 25] = 2.8

    for c_idx, w in col_widths.items():
        ws_vis.column_dimensions[get_column_letter(c_idx)].width = w

    drawing_anchors = []
    next_shape_id = 10

    def add_rounded_box(min_c, min_r, max_c, max_r, mask_hex, radius_pt=7.0, border_hex=None, name='RoundMask'):
        nonlocal next_shape_id
        next_shape_id += 1
        drawing_anchors.append(
            build_rounded_box_anchor(next_shape_id, f'{name}_{next_shape_id}', min_c, min_r, max_c, max_r, mask_hex, radius_pt, border_hex)
        )

    def add_clickable_pill_caps(min_c, min_r, max_c, max_r, mask_hex, radius_pt=7.5, border_hex=None, name='PillCap'):
        """4-piece rounded pill leaving center cols 100% uncovered & clickable!"""
        nonlocal next_shape_id
        pieces = build_pill_pieces(next_shape_id + 1, f'{name}_{next_shape_id}', min_c, min_r, max_c, max_r, mask_hex, radius_pt, border_hex, row_ht_pt=30.0)
        next_shape_id += 4
        drawing_anchors.extend(pieces)

    # Row heights
    ws_vis.row_dimensions[1].height = 14
    ws_vis.row_dimensions[2].height = 36
    ws_vis.row_dimensions[3].height = 10
    ws_vis.row_dimensions[4].height = 18
    ws_vis.row_dimensions[5].height = 30
    ws_vis.row_dimensions[6].height = 14

    # Header Row 2
    merge_and_set(ws_vis, 2, 2, 22, 2, 'Funil C6 por canal', FILL_PAGE, fnt(22, True, C_TXT_MAIN), Alignment('left', 'center'))
    merge_and_set(ws_vis, 29, 2, 54, 2, 'Clique nos seletores abaixo para alternar Escritório, Visão e Período', FILL_PAGE, fnt(10, False, C_TXT_DIM), Alignment('right', 'center'))
    thin_div = Side(style='thin', color=C_BRD_DIV)
    for c in range(2, 55):
        ws_vis.cell(2, c).border = Border(bottom=thin_div)

    # Filter Strip Labels (Row 4) & Rounded Clickable Selectors (Row 5) — NO Excel square outline_color!
    merge_and_set(ws_vis, 2, 4, 6, 4, 'ESCRITÓRIO', FILL_PAGE, fnt(8.5, True, C_TXT_DIM), Alignment('left', 'center'))
    merge_and_set(ws_vis, 8, 4, 12, 4, 'VISÃO', FILL_PAGE, fnt(8.5, True, C_TXT_DIM), Alignment('left', 'center'))
    merge_and_set(ws_vis, 14, 4, 20, 4, 'PERÍODO', FILL_PAGE, fnt(8.5, True, C_TXT_DIM), Alignment('left', 'center'))
    merge_and_set(ws_vis, 40, 4, 45, 4, 'DE (PERSONALIZADO)', FILL_PAGE, fnt(8.5, True, C_TXT_DIM), Alignment('center', 'center'))
    merge_and_set(ws_vis, 48, 4, 54, 4, 'ATÉ (PERSONALIZADO)', FILL_PAGE, fnt(8.5, True, C_TXT_DIM), Alignment('center', 'center'))

    merge_and_set(ws_vis, 2, 5, 6, 5, 'SISCOM', FILL_WHITE, fnt(11.5, True, C_TXT_DARK), Alignment('center', 'center'))
    add_clickable_pill_caps(2, 5, 6, 5, C_BG_PAGE, radius_pt=7.5, name='OffPill')

    merge_and_set(ws_vis, 8, 5, 12, 5, 'Únicos', FILL_WHITE, fnt(11.5, True, C_TXT_DARK), Alignment('center', 'center'))
    add_clickable_pill_caps(8, 5, 12, 5, C_BG_PAGE, radius_pt=7.5, name='VisPill')

    merge_and_set(ws_vis, 14, 5, 20, 5, 'Novembro', FILL_BAR, fnt(11.5, True, C_TXT_MAIN), Alignment('center', 'center'))
    add_clickable_pill_caps(14, 5, 20, 5, C_BG_PAGE, radius_pt=7.5, border_hex=C_BRD_INPUT, name='PerPill')

    merge_and_set(ws_vis, 40, 5, 45, 5, date(2026, 11, 1), FILL_CARD, fnt(11, True, C_TXT_MAIN), Alignment('center', 'center'), num_format='dd/mm/yyyy')
    add_clickable_pill_caps(40, 5, 45, 5, C_BG_PAGE, radius_pt=7.5, border_hex=C_BRD_INPUT, name='StartPill')

    merge_and_set(ws_vis, 46, 5, 47, 5, '→', FILL_PAGE, fnt(12, True, C_TXT_DIM), Alignment('center', 'center'))

    merge_and_set(ws_vis, 48, 5, 54, 5, date(2026, 11, 27), FILL_CARD, fnt(11, True, C_TXT_MAIN), Alignment('center', 'center'), num_format='dd/mm/yyyy')
    add_clickable_pill_caps(48, 5, 54, 5, C_BG_PAGE, radius_pt=7.5, border_hex=C_BRD_INPUT, name='EndPill')

    dv_off = DataValidation(type='list', formula1='"SISCOM,ABJ"', allow_blank=False)
    dv_vis = DataValidation(type='list', formula1='"Únicos,Acumulado"', allow_blank=False)
    dv_per = DataValidation(type='list', formula1='"Novembro,Outubro,Out + Nov,Personalizado"', allow_blank=False)
    ws_vis.add_data_validation(dv_off)
    ws_vis.add_data_validation(dv_vis)
    ws_vis.add_data_validation(dv_per)
    dv_off.add('B5')
    dv_vis.add('H5')
    dv_per.add('N5')

    # Funnel Card Row Heights (Generous & Readable!)
    ws_vis.row_dimensions[7].height = 12
    ws_vis.row_dimensions[8].height = 32
    ws_vis.row_dimensions[9].height = 20
    ws_vis.row_dimensions[10].height = 10
    for s_i in range(6):
        ws_vis.row_dimensions[11 + s_i * 2].height = 36
        if s_i < 5:
            ws_vis.row_dimensions[12 + s_i * 2].height = 17
    ws_vis.row_dimensions[22].height = 12
    ws_vis.row_dimensions[23].height = 20
    ws_vis.row_dimensions[24].height = 18
    ws_vis.row_dimensions[25].height = 32
    ws_vis.row_dimensions[26].height = 8
    ws_vis.row_dimensions[27].height = 18
    ws_vis.row_dimensions[28].height = 32
    ws_vis.row_dimensions[29].height = 8
    ws_vis.row_dimensions[30].height = 30
    ws_vis.row_dimensions[31].height = 12

    cards_cfg = [
        ('Discador', 2, 26,
         '=IF($B$5="SISCOM","● Discador Lemit Vox · campanha C6 BANK - UNIFICADOS","● Discador Lemit Vox · campanha C6DISCADOR")',
         '=IF($B$5="SISCOM","* Mailing = pares CNPJ + telefone dos mailings novos na Lemit (sem reenvios falha/não classificado).","* Base ABJ = telefones únicos discados no CDR C6DISCADOR. Regras PF_CPC, PF_INDICACAO e Performance.")',
         'SPIN POR TELEFONE', '0.0"×"'),
        ('AGV', 29, 29,
         '=IF($B$5="SISCOM","● AGV Sinergy · TRANSFERENCIA, SMS e LIGHT","● AGV · Operação C6 Bank ABJ")',
         '="Base do AGV = CNPJs com discagem no período. Custo do AGV editável na aba Premissas."',
         'TRANSFERÊNCIAS / DIA', '#,##0'),
    ]

    for ch_title, bcol, crow, sub_formula, foot_formula, k4_title, k4_fmt in cards_cfg:
        # Card surface + seamless rounded vector border (NO Excel square outline_color!)
        style_range(ws_vis, bcol, 7, bcol + 25, 31, fill=FILL_CARD)
        add_rounded_box(bcol, 7, bcol + 25, 31, C_BG_PAGE, radius_pt=12.0, border_hex=C_BRD_CARD, name=f'Card_{ch_title}')

        # Header Row 8 & Subtitle Row 9
        merge_and_set(ws_vis, bcol + 1, 8, bcol + 8, 8, ch_title, FILL_CARD, fnt(20, True, C_TXT_MAIN), Alignment('left', 'center'))
        merge_and_set(ws_vis, bcol + 9, 8, bcol + 24, 8, f'=dados_calc!L{crow}', FILL_CARD, fnt(10.5, False, C_TXT_DIM), Alignment('right', 'center'))
        merge_and_set(ws_vis, bcol + 1, 9, bcol + 24, 9, sub_formula, FILL_CARD, fnt(10.5, False, C_TXT_GREEN), Alignment('left', 'center'))

        val_cols = ['B', 'C', 'D', 'E', 'F', 'G']
        lbl_cols = ['O', 'P', 'Q', 'R', 'S', 'T']

        for idx in range(6):
            r_bar = 11 + idx * 2
            v_col = val_cols[idx]
            l_col = lbl_cols[idx]

            # Clean Stage Label (no ugly red comment triangle!)
            merge_and_set(
                ws_vis, bcol + 1, r_bar, bcol + 4, r_bar,
                value=f'=dados_calc!{l_col}{crow}',
                fill=FILL_CARD,
                font=fnt(11, False, C_TXT_SEC),
                alignment=Alignment('left', 'center')
            )

            # Centered Stepped Bar + Rounded 6.5pt Corners!
            bar_start = bcol + 5 + idx
            bar_end = bcol + 20 - idx
            is_final = idx == 5
            merge_and_set(
                ws_vis, bar_start, r_bar, bar_end, r_bar,
                value=f'=dados_calc!{v_col}{crow}',
                fill=FILL_WHITE if is_final else FILL_BAR,
                font=fnt(15, True, C_TXT_DARK if is_final else C_TXT_MAIN),
                alignment=Alignment('center', 'center'),
                num_format='#,##0'
            )
            add_rounded_box(bar_start, r_bar, bar_end, r_bar, C_BG_CARD, radius_pt=6.5, name=f'Bar_{ch_title}_{idx}')

            # Pure numeric % da base with conditional custom number_format (100% pt-BR safe!)
            base_ref = f'dados_calc!B{crow}'
            curr_ref = f'dados_calc!{v_col}{crow}'
            merge_and_set(
                ws_vis, bcol + 21, r_bar, bcol + 24, r_bar,
                value=f'=IF({base_ref}>0,{curr_ref}/{base_ref},"—")',
                fill=FILL_CARD,
                font=fnt(10, False, C_TXT_DIM),
                alignment=Alignment('right', 'center'),
                num_format='[>1]0.0"× a base";0.00%" da base"'
            )

            # Pure numeric step connector with conditional custom number_format
            if idx < 5:
                r_conn = r_bar + 1
                next_ref = f'dados_calc!{val_cols[idx + 1]}{crow}'
                merge_and_set(
                    ws_vis, bcol + 5, r_conn, bcol + 20, r_conn,
                    value=f'=IF({curr_ref}>0,{next_ref}/{curr_ref},"—")',
                    fill=FILL_CARD,
                    font=fnt(9.5, False, C_TXT_DIM),
                    alignment=Alignment('center', 'center'),
                    num_format='[>1]"↓ ×"0.0;"↓ "0.0%'
                )

        for c in range(bcol + 1, bcol + 25):
            ws_vis.cell(22, c).border = Border(bottom=Side(style='thin', color=C_BRD_DIV))

        merge_and_set(ws_vis, bcol + 1, 23, bcol + 24, 23, 'INDICADORES DO CANAL', FILL_CARD, fnt(9, True, C_TXT_DIM), Alignment('left', 'center'))

        kpi_spans = [(bcol + 1, bcol + 7), (bcol + 9, bcol + 16), (bcol + 18, bcol + 24)]
        kpi_defs = [
            [
                ('CONVERSÃO BASE → CONTA', f'=IF(dados_calc!B{crow}>0,dados_calc!G{crow}/dados_calc!B{crow},"—")', '0.000%'),
                ('CONTAS ABERTAS', f'=dados_calc!G{crow}', '#,##0'),
                ('CPC → CONTA', f'=IF(dados_calc!E{crow}>0,dados_calc!G{crow}/dados_calc!E{crow},"—")', '0.00%'),
            ],
            [
                (k4_title, f'=dados_calc!M{crow}', k4_fmt),
                ('CUSTO POR CONTA', f'=dados_calc!N{crow}', '"R$ "#,##0.00'),
                ('TEMPO ATÉ ABRIR', f'=dados_calc!K{crow}', '@'),
            ],
        ]

        for row_idx, r_start in enumerate((24, 27)):
            for box_idx, (c1, c2) in enumerate(kpi_spans):
                k_lbl, k_formula, k_nfmt = kpi_defs[row_idx][box_idx]
                style_range(ws_vis, c1, r_start, c2, r_start + 1, fill=FILL_KPI)
                add_rounded_box(c1, r_start, c2, r_start + 1, C_BG_CARD, radius_pt=7.5, border_hex=C_BRD_KPI, name=f'KPI_{ch_title}_{row_idx}_{box_idx}')

                ws_vis.merge_cells(start_row=r_start, start_column=c1, end_row=r_start, end_column=c2)
                ws_vis.merge_cells(start_row=r_start + 1, start_column=c1, end_row=r_start + 1, end_column=c2)

                c_top = ws_vis.cell(r_start, c1, k_lbl)
                c_top.font = fnt(8.5, True, C_TXT_DIM)
                c_top.alignment = Alignment(horizontal='left', vertical='bottom', indent=1)

                c_val = ws_vis.cell(r_start + 1, c1, k_formula)
                c_val.font = fnt(17, True, C_TXT_MAIN)
                c_val.alignment = Alignment(horizontal='left', vertical='center', indent=1)
                c_val.number_format = k_nfmt

        merge_and_set(ws_vis, bcol + 1, 30, bcol + 24, 30, foot_formula, FILL_CARD, fnt(9.5, False, C_TXT_DIM), Alignment('left', 'center', wrap_text=True))

    # =========================================================================
    # Bottom Reference Section on Visual (Rows 33..41) with Rounded Card
    # =========================================================================
    ws_vis.row_dimensions[32].height = 14
    ws_vis.row_dimensions[33].height = 28
    style_range(ws_vis, 2, 33, 54, 40, fill=FILL_CARD)
    add_rounded_box(2, 33, 54, 40, C_BG_PAGE, radius_pt=12.0, border_hex=C_BRD_CARD, name='RulesCard')

    merge_and_set(
        ws_vis, 3, 33, 53, 33,
        value='Descrição e regras de cada etapa (Discador Lemit Vox vs AGV Sinergy)',
        fill=FILL_CARD,
        font=fnt(11, True, C_TXT_SEC),
        alignment=Alignment('left', 'center')
    )

    rules_summary = [
        ('1. Mailing / Base', 'Discador: pares CNPJ+telefone dos mailings novos subidos na Lemit (sem reenvios falha/não classificado).  ·  AGV: CNPJs únicos com discagem no período.'),
        ('2. Discagens', 'Discador: CDR Lemit Vox (Únicos = telefones distintos; Acumulado = tentativas).  ·  AGV: BigQuery resultado_chamadas_detalhado (sem Bloqueio).'),
        ('3. Atendidas', 'Discador: SIP 200 com AMD "Pessoa" ou entregue a operador (exclui máquina).  ·  AGV: Resultado "Atendido" (exclui Atendimento Eletrônico).'),
        ('4. CPC', 'Discador: Tabulações produtivas do CRM na lista PF_CPC (Retorno de Ligação, Sem Interesse, Lead Indicado, etc.).  ·  AGV: cpc = 1 na árvore do robô.'),
        ('5. Leads', 'Discador: Tabulação de indicação (PF_INDICACAO) em até 14 dias após a chamada.  ·  AGV: boleto = 1 (transferido ao ramal ou SMS da landing enviado).'),
        ('6. Contas abertas', 'Ambos: Régua oficial pf_abertas (tabulação Conta Aberta + Analítico C6 Bank), com abertura no dia da chamada/lead ou posterior.'),
    ]
    for i, (st_name, st_desc) in enumerate(rules_summary):
        rr = 34 + i
        ws_vis.row_dimensions[rr].height = 21
        merge_and_set(ws_vis, 3, rr, 8, rr, st_name, FILL_CARD, fnt(10, True, C_TXT_MAIN), Alignment('left', 'center'))
        merge_and_set(ws_vis, 9, rr, 53, rr, st_desc, FILL_CARD, fnt(10, False, C_TXT_MUTED), Alignment('left', 'center'))
    ws_vis.row_dimensions[40].height = 8

    # =========================================================================
    # 5. DETALHE C6 SHEETS (SISCOM & ABJ)
    # =========================================================================
    sis_det = parse_c6_details_ts('src/data/c6DetailsSeed.ts')
    populate_detail_sheet(ws_sis_det, 'SISCOM', sis_det)
    populate_detail_sheet(ws_abj_det, 'ABJ', abj_det)

    out_paths = [
        os.path.join(ROOT, 'Funil_C6_LeadSale.xlsx'),
        os.path.join(ROOT, 'public', 'Funil_C6_LeadSale.xlsx'),
    ]
    os.makedirs(os.path.join(ROOT, 'public'), exist_ok=True)
    for op in out_paths:
        wb.save(op)
        inject_drawing_into_xlsx(op, drawing_anchors)
        print('Saved with rounded DrawingML:', op, f'({os.path.getsize(op):,} bytes, {len(drawing_anchors)} vector shapes)')


def populate_detail_sheet(ws, office_id: str, details_list):
    ws.views.sheetView[0].showGridLines = False
    for r in range(1, 115):
        for c in range(1, 30):
            ws.cell(r, c).style = 'dark_canvas'

    widths = {'A': 4, 'B': 40, 'C': 13, 'D': 13, 'E': 19, 'F': 4, 'G': 30, 'H': 15, 'I': 13, 'J': 13, 'K': 13}
    for k, w in widths.items():
        ws.column_dimensions[k].width = w

    ws['B2'] = f'Detalhe C6 · Tabulações e Consultores · {office_id}'
    ws['B2'].font = fnt(18, True, C_TXT_MAIN)
    ws['B3'] = 'Distribuição completa de tabulações (CRM / Robô Sinergy) e ranking de operadores por mês e canal.'
    ws['B3'].font = fnt(10.5, False, C_TXT_MUTED)

    cur_row = 5
    for block in details_list:
        ym = block['yearMonth']
        ch = block['channel']
        m_lbl = 'Outubro 2026' if ym == '2026-10' else 'Novembro 2026'

        merge_and_set(ws, 2, cur_row, 11, cur_row, f'{ch} · {m_lbl} (Total tabulado: {block["totalTabulationsBase"]:,})', FILL_CARD, fnt(12.5, True, C_TXT_MAIN), Alignment('left', 'center'), outline_color=C_BRD_CARD)
        ws.row_dimensions[cur_row].height = 28
        cur_row += 1

        for col_i, h in ((2, 'Tabulação / Resultado'), (3, 'Qtd'), (4, '% Total'), (5, 'Classificação')):
            c = ws.cell(cur_row, col_i, h)
            c.fill = FILL_BAR
            c.font = fnt(10, True, C_TXT_MUTED)
            c.alignment = Alignment('right' if col_i in (3, 4) else 'left', 'center')

        cons_hdrs = [(7, 'Consultor'), (8, 'Chamadas'), (9, 'CPC'), (10, 'Leads'), (11, 'Contas')] if ch == 'Discador' else [(7, 'Consultor / Canal'), (8, 'Transf. Recebidas'), (9, 'Contas')]
        for col_i, h in cons_hdrs:
            c = ws.cell(cur_row, col_i, h)
            c.fill = FILL_BAR
            c.font = fnt(10, True, C_TXT_MUTED)
            c.alignment = Alignment('right' if col_i > 7 else 'left', 'center')
        ws.row_dimensions[cur_row].height = 24
        cur_row += 1

        tabs = block.get('tabulations', [])
        cons = block.get('consultants', [])
        max_len = max(len(tabs), len(cons), 1)

        for i in range(max_len):
            r = cur_row + i
            ws.row_dimensions[r].height = 21
            if i < len(tabs):
                t = tabs[i]
                ws.cell(r, 2, t['name']).font = fnt(10, False, C_TXT_MAIN)
                c_q = ws.cell(r, 3, t['qty'])
                c_q.number_format = '#,##0'
                c_q.font = fnt(10, True, C_TXT_MAIN)
                c_p = ws.cell(r, 4, t['pctTotal'])
                c_p.number_format = '0.0%'
                c_p.font = fnt(10, False, C_TXT_MUTED)
                is_prod = ('CPC' in t['category']) or (t['category'] == 'conversou')
                c_cat = ws.cell(r, 5, t['category'])
                c_cat.font = fnt(9.5, is_prod, C_TXT_GREEN if is_prod else C_TXT_DIM)

            if i < len(cons):
                co = cons[i]
                ws.cell(r, 7, co['operator']).font = fnt(10, True, C_TXT_MAIN)
                c_c = ws.cell(r, 8, co['callsOrTransfers'])
                c_c.number_format = '#,##0'
                c_c.font = fnt(10, False, C_TXT_MUTED)
                if ch == 'Discador':
                    c_cpc = ws.cell(r, 9, co.get('cpc', 0))
                    c_cpc.number_format = '#,##0'
                    c_ld = ws.cell(r, 10, co.get('leads', 0))
                    c_ld.number_format = '#,##0'
                    c_ct = ws.cell(r, 11, co['contas'])
                    c_ct.number_format = '#,##0'
                    c_ct.font = fnt(10, True, C_TXT_GREEN if co['contas'] > 0 else C_TXT_MAIN)
                else:
                    c_ct = ws.cell(r, 9, co['contas'])
                    c_ct.number_format = '#,##0'
                    c_ct.font = fnt(10, True, C_TXT_GREEN if co['contas'] > 0 else C_TXT_MAIN)

        cur_row += max_len + 2


if __name__ == '__main__':
    build_workbook()

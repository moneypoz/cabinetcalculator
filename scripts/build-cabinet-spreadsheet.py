#!/usr/bin/env python3
"""Build the free 3-inch cabinet planning spreadsheet.

Layout rules match src/lib/kitchen-core.js:
- base cabinet widths 9 to 36 in, in 3 in steps
- sink bases 24 to 36 in, in 3 in steps
- at least 1-1/2 in filler at each wall end
- leftover split between two wall ends (nearest 1/16 in), else all on the wall end,
  else open space at the right
"""
from pathlib import Path

from datetime import datetime, timezone

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.workbook.properties import CalcProperties
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.page import PageMargins

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "3-inch-cabinet-planning-spreadsheet.xlsx"

cream = "FBF8F2"
brown = "4A3022"
tan = "EFE4D3"
orange = "A64B25"
white = "FFFFFF"
input_blue = "23527C"
thin = Side(style="thin", color="D8C8B5")
box = Border(bottom=thin, top=thin, left=thin, right=thin)


def tape(expr):
    """Tape-measure fraction text, nearest 1/16 in, matching the site's fr() helper."""
    n = f"ROUND(({expr})*16,0)"
    whole = f"INT(ABS({n})/16)"
    rem = f"MOD(ABS({n}),16)"
    gcd = f"GCD({rem},16)"
    frac = f'({rem}/{gcd})&"/"&(16/{gcd})'
    body = (
        f'IF({n}=0,"0",'
        f'IF({n}<0,"-","")&'
        f'IF({whole}=0,'
        f'IF({rem}=0,"0",{frac}),'
        f'{whole}&IF({rem}=0,"","-"&{frac})))'
    )
    return body


def yn(cell):
    return f'UPPER(TRIM({cell}&""))'


def check_formula(r):
    return (
        f'=IF(AND(A{r}="",B{r}="",C{r}=""),"",'
        f'IF(OR(A{r}="",B{r}="",C{r}=""),"Fill in item, width, and type",'
        f'IF(NOT(ISNUMBER(B{r})),"Enter a number",'
        f'IF(B{r}<=0,"Enter a width greater than 0",'
        f'IF(C{r}="Base cabinet",IF(AND(B{r}>=9,B{r}<=36,MOD(B{r},3)=0),"OK","Choose 9 to 36 in, in steps of 3"),'
        f'IF(C{r}="Sink base",IF(OR(B{r}=24,B{r}=27,B{r}=30,B{r}=33,B{r}=36),"OK","Check this sink base width"),'
        f'IF(C{r}="Dishwasher",IF(OR(B{r}=18,B{r}=24),"OK","A dishwasher opening is usually 18 or 24 in"),'
        f'IF(C{r}="Appliance","Use the full installation space","Choose a type"))))))))'
    )


def apply_meta(wb):
    wb.properties.creator = "Cabinet Calculator"
    wb.properties.lastModifiedBy = "Cabinet Calculator"
    wb.properties.title = "3-Inch Cabinet Planning Spreadsheet"
    wb.properties.subject = "Free cabinet planning spreadsheet from Cabinet Calculator"
    wb.properties.description = "Plan one kitchen wall with 3 in cabinet widths and 1-1/2 in fillers."
    wb.properties.keywords = "cabinet, spreadsheet, 3 inch, kitchen"
    wb.properties.category = "Cabinet Calculator"
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    wb.properties.created = now
    wb.properties.modified = now


def build():
    wb = Workbook()
    ws = wb.active
    ws.title = "Plan your wall"
    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 110
    ws.page_setup.orientation = "portrait"
    ws.page_setup.paperSize = ws.PAPERSIZE_LETTER
    ws.page_setup.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 1
    ws.page_setup.horizontalCentered = True
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.sheet_properties.tabColor = brown
    ws.freeze_panes = "A3"
    ws.page_margins = PageMargins(left=0.5, right=0.5, top=0.6, bottom=0.6)
    ws.print_options.horizontalCentered = True
    ws.oddHeader.left.text = "Cabinet Calculator"
    ws.oddFooter.left.text = "cabinetcalculator.com"
    ws.oddFooter.right.text = "Free planning spreadsheet"

    def font(size=11, bold=False, color=brown, underline=None):
        return Font(name="Calibri", size=size, bold=bold, color=color, underline=underline)

    def fill(hex_color):
        return PatternFill("solid", fgColor=hex_color)

    ws.merge_cells("A1:D1")
    ws["A1"] = "Cabinet Calculator: 3-Inch Cabinet Planning Spreadsheet"
    ws["A1"].font = font(18, True, white)
    ws["A1"].fill = fill(brown)
    ws["A1"].alignment = Alignment(vertical="center", wrap_text=True)
    ws.row_dimensions[1].height = 36

    ws.merge_cells("A2:D2")
    ws["A2"] = (
        "Enter your measurements in inches in the white cells. "
        "The shaded cells calculate automatically and show tape-measure fractions. "
        "Plan one straight wall at a time."
    )
    ws["A2"].font = font()
    ws["A2"].alignment = Alignment(wrap_text=True, vertical="center")
    ws.row_dimensions[2].height = 36

    ws["A4"] = "Wall length (in)"
    ws["B4"] = 144
    ws["A5"] = "Left end touches a wall? (Yes/No)"
    ws["B5"] = "Yes"
    ws["A6"] = "Right end touches a wall? (Yes/No)"
    ws["B6"] = "Yes"

    headers = ["Item, left to right", "Width (in)", "Type", "Check"]
    for c, v in enumerate(headers, 1):
        cell = ws.cell(8, c, v)
        cell.fill = fill(brown)
        cell.font = font(11, True, white)
        cell.alignment = Alignment(vertical="center", wrap_text=True, horizontal="center" if c == 2 else "left")

    example = [
        ("Fridge space", 36, "Appliance"),
        ("Base cabinet", 24, "Base cabinet"),
        ("Range space", 30, "Appliance"),
        ("Base cabinet", 21, "Base cabinet"),
        ("Sink base", 30, "Sink base"),
    ]
    for r in range(9, 25):
        i = r - 9
        if i < len(example):
            ws.cell(r, 1, example[i][0])
            ws.cell(r, 2, example[i][1])
            ws.cell(r, 3, example[i][2])
        ws.cell(r, 4, check_formula(r))

    # Hidden numeric results. Displayed results in column B are tape-measure fractions.
    ws["E25"] = "Numeric results (used by the formulas)"
    ws["E26"] = "=SUM(B9:B24)"
    ws["E27"] = '=IF(NOT(ISNUMBER(B4)),"",B4-E26)'
    ws["E28"] = f'=IF({yn("B5")}="YES",1.5,0)+IF({yn("B6")}="YES",1.5,0)'
    ws["E29"] = (
        f'=IF(OR(E27="",E27<0),"",'
        f'IF(AND({yn("B5")}="YES",{yn("B6")}="YES"),ROUND(E27/2*16,0)/16,'
        f'IF({yn("B5")}="YES",E27,0)))'
    )
    ws["E30"] = (
        f'=IF(OR(E27="",E27<0),"",'
        f'IF(AND({yn("B5")}="YES",{yn("B6")}="YES"),E27-E29,'
        f'IF({yn("B6")}="YES",E27,0)))'
    )
    ws["E31"] = (
        f'=IF(OR(E27="",E27<0),"",'
        f'IF(AND({yn("B5")}="NO",{yn("B6")}="NO"),E27,0))'
    )

    labels = {
        26: "Total cabinet and appliance width",
        27: "Remaining space",
        28: "Minimum filler space needed",
        29: "Left filler",
        30: "Right filler",
        31: "Open space at the right",
    }
    for r, label in labels.items():
        ws.cell(r, 1, label)
        ws.cell(r, 2, f'=IF(E{r}="","",{tape(f"E{r}")}&" in")')

    ws["A32"] = "Does it fit?"
    ws["B32"] = (
        f'=IF(NOT(ISNUMBER(B4)),"Check",'
        f'IF(B4<=0,"Check",'
        f'IF(OR(AND({yn("B5")}<>"YES",{yn("B5")}<>"NO"),AND({yn("B6")}<>"YES",{yn("B6")}<>"NO")),"Check",'
        f'IF(SUMPRODUCT(--((D9:D24<>"")*(D9:D24<>"OK")*(D9:D24<>"Use the full installation space")))>0,"Check",'
        f'IF(E26=0,"Check",'
        f'IF(E27<E28-0.000001,"No","Yes"))))))'
    )
    ws.merge_cells("C32:D32")
    ws["C32"] = (
        '=IF(B32="Yes",'
        'IF(E27-E28>=9-0.000001,'
        '"This plan fits, but there is room for another cabinet. Check appliance instructions before you cut.",'
        '"This plan fits. Check appliance instructions before you cut."),'
        'IF(B32="No","Too wide. Remove or narrow a cabinet to leave room for fillers.",'
        '"Check the wall measurements and the items above."))'
    )

    notes = [
        "Before you start, measure your wall at countertop height and use the smallest measurement if the wall isn't straight.",
        "Leave at least 1-1/2 in for a filler at each end that touches a wall. This gives doors room to open.",
        "Base cabinets go up in 3 in steps, from 9 in to 36 in. Sink bases are 24, 27, 30, 33 or 36 in. A dishwasher opening is usually 18 or 24 in.",
        "For appliances, enter the full space needed to install them, including any gap beside a fridge that sits next to a wall.",
        "For an L-shaped kitchen, plan each wall separately. Measure the second wall starting from the front of the first wall's base cabinets, 24 in out from the corner.",
        "If an end beside a wall starts or ends with an appliance, the remaining space there may be a gap rather than a filler strip. Follow the appliance's instructions.",
        "The sizes here are the example layout. Change them to match your kitchen before you buy materials.",
        "Get a full cut list and cutting diagram: https://cabinetcalculator.com/kitchen-cabinet-calculator/",
    ]
    for i, n in enumerate(notes):
        r = 34 + i
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
        ws.cell(r, 1, n)
        ws.cell(r, 1).alignment = Alignment(wrap_text=True, vertical="center")
        ws.cell(r, 1).font = font()
        ws.row_dimensions[r].height = 32
    ws["A41"].hyperlink = "https://cabinetcalculator.com/kitchen-cabinet-calculator/"
    ws["A41"].font = font(11, False, orange, "single")

    for r in range(4, 33):
        if ws.row_dimensions[r].height is None:
            ws.row_dimensions[r].height = 22

    for r in range(2, 42):
        for c in range(1, 5):
            cell = ws.cell(r, c)
            if cell.value is not None and (cell.font is None or cell.font.name is None or cell.font.color is None):
                cell.font = font()
            if (r in (4, 5, 6) and c <= 2) or (9 <= r <= 24 and c <= 3):
                cell.fill = fill(white)
                cell.border = box
                cell.font = font(11, False, input_blue if ((r in (4, 5, 6) and c == 2) or (r >= 9 and c <= 3)) else brown)
            elif (9 <= r <= 24 and c == 4) or (26 <= r <= 32 and c <= 4):
                cell.fill = fill(tan)
                cell.border = box
            if r not in range(34, 42) and r != 2:
                cell.alignment = Alignment(
                    wrap_text=True,
                    vertical="center",
                    horizontal="center" if c == 2 else "left",
                )

    for r in (4, *range(9, 25)):
        ws.cell(r, 2).number_format = "0.###"
        ws.cell(r, 2).alignment = Alignment(wrap_text=True, vertical="center", horizontal="center")

    ws["B32"].font = font(11, True, brown)
    ws["C32"].font = font()
    ws["C32"].alignment = Alignment(wrap_text=True, vertical="center")
    ws.row_dimensions[32].height = 48

    yn_dv = DataValidation(type="list", formula1='"Yes,No"', allow_blank=False)
    yn_dv.errorTitle = "Choose Yes or No"
    yn_dv.error = "Choose Yes or No."
    yn_dv.showErrorMessage = True
    ws.add_data_validation(yn_dv)
    yn_dv.add("B5:B6")

    ty = DataValidation(type="list", formula1='"Base cabinet,Sink base,Dishwasher,Appliance"', allow_blank=True)
    ty.showErrorMessage = True
    ty.errorTitle = "Choose a type"
    ty.error = "Choose a type from the list."
    ws.add_data_validation(ty)
    ty.add("C9:C24")

    for col, width in zip("ABCD", [46, 18, 22, 42]):
        ws.column_dimensions[col].width = width
    ws.column_dimensions["E"].hidden = True
    ws.column_dimensions["E"].width = 12
    ws.print_area = "A1:D41"
    ws.sheet_view.showZeros = True

    ref = wb.create_sheet("Cabinet widths")
    ref.sheet_view.showGridLines = False
    ref.sheet_properties.tabColor = brown
    ref.freeze_panes = "A4"
    ref.page_setup.orientation = "portrait"
    ref.page_setup.paperSize = ref.PAPERSIZE_LETTER
    ref.page_setup.fitToPage = True
    ref.page_setup.fitToWidth = 1
    ref.page_setup.fitToHeight = 1
    ref.sheet_properties.pageSetUpPr.fitToPage = True
    ref.print_options.horizontalCentered = True
    ref.page_margins = PageMargins(left=0.5, right=0.5, top=0.6, bottom=0.6)
    ref.merge_cells("A1:C1")
    ref["A1"] = "Cabinet Calculator cabinet width reference"
    ref["A1"].fill = fill(brown)
    ref["A1"].font = font(16, True, white)
    ref["A1"].alignment = Alignment(vertical="center")
    ref.row_dimensions[1].height = 32
    for c, v in enumerate(
        ["Base cabinet width", "Base cabinet height", "Base cabinet depth"], 1
    ):
        cell = ref.cell(3, c, v)
        cell.fill = fill(tan)
        cell.font = font(11, True, brown)
        cell.alignment = Alignment(wrap_text=True, horizontal="center", vertical="center")
        cell.border = box
    ref.row_dimensions[3].height = 32
    for i, w in enumerate(range(9, 37, 3)):
        values = [f"{w} in", "34-1/2 in", "24 in"]
        for c, v in enumerate(values, 1):
            cell = ref.cell(4 + i, c, v)
            cell.alignment = Alignment(horizontal="center", vertical="center")
            cell.font = font()
            cell.border = box
            cell.fill = fill(cream)
        ref.row_dimensions[4 + i].height = 20
    ref.merge_cells("A15:C16")
    ref["A15"] = (
        "These are the base cabinet widths suggested by Cabinet Calculator. "
        "If you're buying cabinets, check the sizes offered by your supplier."
    )
    ref["A15"].alignment = Alignment(wrap_text=True, vertical="top")
    ref["A15"].font = font()
    for col in "ABC":
        ref.column_dimensions[col].width = 28
    ref.print_area = "A1:C16"

    apply_meta(wb)
    wb.calculation = CalcProperties(calcMode="auto", fullCalcOnLoad=True, forceFullCalc=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUT)
    print(f"wrote {OUT}")


if __name__ == "__main__":
    build()

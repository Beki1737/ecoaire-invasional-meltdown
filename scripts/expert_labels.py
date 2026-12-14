#!/usr/bin/env python3
"""Rebuild the expert-label numbers used in the app from the Hi Knowledge workbook.

    pip install openpyxl
    python3 scripts/expert_labels.py            # downloads the workbook
    python3 scripts/expert_labels.py file.xlsx  # or use a local copy

Prints the verdict counts (all habitats and freshwater only) and the coded rows
for the three studies compared in the app, with their spreadsheet row numbers.
"""
import io
import sys
import urllib.request
from collections import Counter

from openpyxl import load_workbook

URL = "https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Invasional_meltdown.xlsx"
PICKS = {("Kobak et al", 2014), ("Burlakova et al", 2014), ("Beggel et al", 2016)}
FIELDS = [
    "Supported/Undecided/Questioned",
    "Type of interaction",
    "Ecological Level of evidence",
    "Outcome of interaction",
    "Terrestrial/Freshwater/Marine",
    "Experimental/Observational or correlational",
    "Lab/Enclosure/Field",
]


def main() -> None:
    if len(sys.argv) > 1:
        data = open(sys.argv[1], "rb").read()
    else:
        req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
        data = urllib.request.urlopen(req, timeout=60).read()

    ws = load_workbook(io.BytesIO(data), read_only=True, data_only=True)["Relevant papers"]
    rows = list(ws.iter_rows(values_only=True))
    header = list(rows[2])  # row 3 holds the column names
    col = {name: header.index(name) for name in header if name}

    all_counts, fw_counts = Counter(), Counter()
    for excel_row, r in enumerate(rows[3:], start=4):
        if not r or not r[0]:
            continue
        verdict = r[col["Supported/Undecided/Questioned"]]
        habitat = str(r[col["Terrestrial/Freshwater/Marine"]] or "")
        all_counts[verdict] += 1
        if "fresh" in habitat.lower():
            fw_counts[verdict] += 1
        author, year = str(r[0]).strip(), r[1]
        if (author, year) in PICKS:
            print(f"\nRow {excel_row}: {author} {year}")
            for f in FIELDS:
                print(f"  {f}: {r[col[f]]}")

    print("\nAll habitats:", dict(all_counts), "total", sum(all_counts.values()))
    print("Freshwater:  ", dict(fw_counts), "total", sum(fw_counts.values()))


if __name__ == "__main__":
    main()

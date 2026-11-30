"""Cuts the KereneL card sheet (CC0) into the PNG files the app needs.

Usage: python tools/cut_sprites.py
Source: sprites/kerenel/updated-card-2026.png, a grid of 15 columns x 6 rows of 56 x 80 px cards.
  Columns 3 to 15: A 2 … 10 J Q K. Rows 1 to 4: hearts, spades, diamonds, clubs
  (rows 5 and 6: high contrast orange diamonds and blue clubs, not used).
  Column 1: jokers (not used). Column 2: empty card, shadow, red, blue, orange and green backs.
Output: sprites/cards/ (original size, used by tools/scale_sprites.py):
  <rank><suit>.png   ranks A 2 … 10 J Q K, suits H (hearts) S (spades) D (diamonds) C (clubs)
  back.png           the blue back
  shadow.png         card-shaped shadow, baked under each card by scale_sprites.py
Requires Pillow.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / "sprites" / "kerenel" / "updated-card-2026.png"
OUT = ROOT / "sprites" / "cards"

CARD_W, CARD_H = 56, 80
RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]     # columns 3 to 15
SUITS = ["H", "S", "D", "C"]                                                      # rows 1 to 4
SHADOW = (1, 1)            # (column, row)
BACK = (1, 3)              # blue back


def cell(sheet, column, row):
    x, y = column * CARD_W, row * CARD_H
    return sheet.crop((x, y, x + CARD_W, y + CARD_H))


def main():
    sheet = Image.open(SHEET).convert("RGBA")
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.png"):
        old.unlink()
    for row, suit in enumerate(SUITS):
        for i, rank in enumerate(RANKS):
            cell(sheet, i + 2, row).save(OUT / (rank + suit + ".png"))
    cell(sheet, *SHADOW).save(OUT / "shadow.png")
    cell(sheet, *BACK).save(OUT / "back.png")
    print(f"{len(RANKS) * len(SUITS) + 2} sprites cut into {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

"""Draws the cover shown in the Kindle library (embedded in the scriptlet by tools/build.py).

Usage: python tools/make_icon.py
Output: tools/icon.png (grey levels, pixel art, built from the card sprites scaled x3 and the app font).
Requires Pillow. Run it again after changing the card sprites.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app" / "IllusionPresident"
CARDS = ROOT / "sprites" / "cards"
FONT = APP / "assets" / "NFPixels-Regular.otf"
OUT = ROOT / "tools" / "icon.png"

WIDTH, HEIGHT = 600, 860           # book cover proportions, like other library entries
BORDER = 12
AUTHOR = "qron"


def main():
    icon = Image.new("RGBA", (WIDTH, HEIGHT), (255, 255, 255, 255))
    draw = ImageDraw.Draw(icon)
    draw.rectangle((0, 0, WIDTH - 1, HEIGHT - 1), outline=(0, 0, 0, 255), width=BORDER)

    # Title on two lines; the pixel font stays sharp at sizes that are multiples of 10.
    font = ImageFont.truetype(str(FONT), 90)
    for text, y in (("Illusion", 70), ("President", 170)):
        width = draw.textlength(text, font=font)
        draw.text(((WIDTH - width) / 2, y), text, font=font, fill=(0, 0, 0, 255))

    # A fan of cards, overlapping without rotation so the pixel art stays crisp.
    hand = ["3S", "7H", "QD", "KC", "2H"]
    cards = []
    for code in hand:
        card = Image.open(CARDS / (code + ".png")).convert("RGBA")
        cards.append(card.resize((card.width * 3, card.height * 3), Image.NEAREST))
    card_w, card_h = cards[0].size
    step = 76
    total = card_w + step * (len(cards) - 1)
    x0 = (WIDTH - total) // 2
    for i, card in enumerate(cards):
        lift = abs(i - len(cards) // 2) * 18          # middle card highest
        icon.alpha_composite(card, (x0 + i * step, 380 + lift))

    # Author, at the bottom of the cover.
    small = ImageFont.truetype(str(FONT), 50)
    author = AUTHOR
    width = draw.textlength(author, font=small)
    draw.text(((WIDTH - width) / 2, HEIGHT - 130), author, font=small, fill=(0, 0, 0, 255))

    icon.convert("L").save(OUT, optimize=True)
    print(f"Icon written: {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()

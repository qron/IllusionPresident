"""Prepares the card sprites for the app: drop shadow, then upscaling without smoothing (pixel art).

The KereneL cards already have their own outline. A drop shadow is added from the sheet's
shadow.png (card-shaped, semi-transparent), offset down and right, so it follows the rounded corners
(a CSS box-shadow would follow the image rectangle).

Usage: python tools/scale_sprites.py
Source: sprites/cards/ (56 x 80, cut by tools/cut_sprites.py): only the 52 standard cards and back.png
        are copied; the colour variants, jokers and other backs stay in sprites/cards/.
Output: app/IllusionPresident/img/cards_x2/ (116 x 164 with the shadow: player's hand)
        app/IllusionPresident/img/cards_x4/ (232 x 328 with the shadow: trick pile)
        and the same in dark theme (tools/dark_cards.py): img/cards_x2_dark/, img/cards_x4_dark/
Requires Pillow and numpy.
"""
from pathlib import Path

from PIL import Image

from dark_cards import darken

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "sprites" / "cards"
IMG = ROOT / "app" / "IllusionPresident" / "img"
SIZES = {2: "cards_x2", 4: "cards_x4"}      # x2 for the hand, x4 for the trick pile
RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]
USED = [r + s for r in RANKS for s in "HSDC"] + ["back"]
SHADOW_OFFSET = 2          # in sprite pixels, before scaling


def with_shadow(card, shadow):
    out = Image.new("RGBA", (card.width + SHADOW_OFFSET, card.height + SHADOW_OFFSET), (0, 0, 0, 0))
    out.alpha_composite(shadow, (SHADOW_OFFSET, SHADOW_OFFSET))
    out.alpha_composite(card, (0, 0))
    return out


def main():
    shadow = Image.open(SRC / "shadow.png").convert("RGBA")
    themes = {"": lambda card: card, "_dark": darken}
    targets = [IMG / (folder + suffix) for folder in SIZES.values() for suffix in themes]
    for old_dir in IMG.glob("cards*"):
        if old_dir not in targets:
            for old in old_dir.glob("*.png"):
                old.unlink()
            old_dir.rmdir()
    for suffix, convert in themes.items():
        cards = {name: with_shadow(convert(Image.open(SRC / (name + ".png")).convert("RGBA")), shadow) for name in USED}
        for factor, folder in SIZES.items():
            dst = IMG / (folder + suffix)
            dst.mkdir(parents=True, exist_ok=True)
            for old in dst.glob("*.png"):
                old.unlink()
            for name, im in cards.items():
                im.resize((im.width * factor, im.height * factor), Image.NEAREST).save(dst / (name + ".png"), optimize=True)
            print(f"{len(cards)} sprites scaled x{factor} into {dst.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

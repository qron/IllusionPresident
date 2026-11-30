"""Dark theme version of a card sprite (used by tools/scale_sprites.py).

The lightness of every colour is inverted, keeping its hue: white becomes black, black becomes white.
Saturated colours (red suits, clothes) are kept light enough to stand out on black once shown in grey
on the e-ink screen. Eyes keep their original colours: an eye is a white pixel between skin and a dark
pupil, and inverting it would make the face look the other way.
Requires Pillow and numpy.
"""
import colorsys

import numpy as np
from PIL import Image

MIN_LIGHTNESS = 0.72                                          # for saturated colours, after inversion
SKIN = {(219, 164, 99), (244, 210, 156), (187, 117, 71)}     # skin tones of the KereneL face cards


def is_white(p):
    return p[3] > 0 and p[0] > 240 and p[1] > 240 and p[2] > 240


def is_dark(p):
    return p[3] > 0 and (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) < 70


def is_skin(p):
    return p[3] > 0 and (int(p[0]), int(p[1]), int(p[2])) in SKIN


def eye_pixels(a):
    """Eyes: a white pixel between skin on one side and a dark pupil on the other, with skin right above
    or below. (On profile faces, the card's white background next to a moustache must not count.)"""
    h, w = a.shape[:2]
    keep = np.zeros((h, w), bool)
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if not is_white(a[y, x]) or not (is_skin(a[y - 1, x]) or is_skin(a[y + 1, x])):
                continue
            for dx in (-1, 1):
                if is_dark(a[y, x + dx]) and is_skin(a[y, x - dx]):
                    keep[y, x] = True
                    keep[y, x + dx] = True
    return keep


def darken(card):
    """Returns the dark theme version of an RGBA card image."""
    a = np.asarray(card.convert("RGBA"))
    keep = eye_pixels(a)
    f = a.astype(float) / 255
    out = f.copy()
    for idx in np.ndindex(a.shape[:2]):
        if keep[idx]:
            continue
        h, l, s = colorsys.rgb_to_hls(*f[idx][:3])
        lightness = 1 - l
        if s > 0.35:
            lightness = max(lightness, MIN_LIGHTNESS)
        out[idx][:3] = colorsys.hls_to_rgb(h, lightness, s)
    return Image.fromarray((out * 255).round().astype(np.uint8), "RGBA")

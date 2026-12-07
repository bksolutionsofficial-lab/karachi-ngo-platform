#!/usr/bin/env python3
"""FACT PULSE — thumbnail design: three concepts, pick the strongest, export 1280x720."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
IMG = os.path.join(ROOT, "images")
FONTS = os.path.join(ROOT, "fonts")
W, H = 1280, 720


def F(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def grade(base):
    im = base.convert("RGB").resize((W, H), Image.LANCZOS)
    im = ImageEnhance.Contrast(im).enhance(1.12)
    im = ImageEnhance.Color(im).enhance(1.18)
    im = ImageEnhance.Brightness(im).enhance(1.02)
    # cool the shadows, warm the highlight tent area subtly
    a = np.asarray(im).astype(np.float32)
    lum = (a.mean(axis=2) / 255.0)
    a[..., 2] *= 1.0 + 0.10 * (1 - lum)   # blue up in shadows
    a[..., 0] *= 1.0 + 0.06 * lum         # red up in highlights
    a = np.clip(a, 0, 255)
    im = Image.fromarray(a.astype(np.uint8))

    # vignette
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W * 0.52, H * 0.52
    r = np.sqrt(((xx - cx) / (W * 0.72)) ** 2 + ((yy - cy) / (H * 0.78)) ** 2)
    vig = np.clip(1.06 - 0.55 * np.clip(r - 0.55, 0, 2) ** 1.5, 0.35, 1.0)[..., None]
    a = np.asarray(im).astype(np.float32) * vig
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def scrim(im, side="left", strength=0.88):
    ov = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(ov)
    if side == "left":
        for x in range(0, W):
            v = int(255 * strength * max(0.0, 1 - (x / (W * 0.60))) ** 1.25)
            d.line([(x, 0), (x, H)], fill=v)
    elif side == "bottom":
        for y in range(0, H):
            v = int(255 * strength * max(0.0, 1 - ((H - y) / (H * 0.62))) ** 1.25)
            d.line([(0, y), (W, y)], fill=v)
    ov = ov.filter(ImageFilter.GaussianBlur(28))
    dark = Image.new("RGB", (W, H), (4, 8, 14))
    return Image.composite(dark, im, ov)


def shadowed(draw, xy, text, font, fill, anchor="la", shadow=(3, 4), sfill=(0, 0, 0),
             outline=0, ofill=(0, 0, 0)):
    x, y = xy
    for dx, dy, a in [(shadow[0], shadow[1], 210), (shadow[0] // 2, shadow[1] // 2, 160)]:
        draw.text((x + dx, y + dy), text, font=font, fill=sfill, anchor=anchor)
    if outline:
        draw.text(xy, text, font=font, fill=fill, anchor=anchor,
                  stroke_width=outline, stroke_fill=ofill)
    else:
        draw.text(xy, text, font=font, fill=fill, anchor=anchor)


def concept_A():
    """9 LOGON KA RAAZ?  — specific, honest, high curiosity."""
    im = grade(Image.open(os.path.join(IMG, "thumb_hero.png")))
    im = scrim(im, "left", 0.90)
    d = ImageDraw.Draw(im)

    # brand tag
    d.text((66, 46), "F A C T   P U L S E", font=F("InterMedium.ttf", 22),
           fill=(214, 226, 236), anchor="la")
    d.line([(66, 82), (306, 82)], fill=(232, 178, 92), width=3)

    f1 = F("Anton.ttf", 122)
    f2 = F("Anton.ttf", 152)
    shadowed(d, (62, 100), "9 LOGON", f1, (246, 250, 253), shadow=(4, 5))
    shadowed(d, (58, 208), "KA RAAZ?", f2, (245, 186, 92), shadow=(5, 6))

    # supporting line, kept clear of the tent
    d.text((70, 356), "1959  ·  URAL MOUNTAINS  ·  SIRF EK KHAIMA",
           font=F("InterBold.ttf", 27), fill=(232, 238, 244), anchor="la")
    return im


def concept_B():
    """AAKHIR KYUN? — prompt-suggested, clean and open."""
    im = grade(Image.open(os.path.join(IMG, "thumb_hero.png")))
    im = scrim(im, "left", 0.86)
    d = ImageDraw.Draw(im)
    d.text((66, 46), "F A C T   P U L S E", font=F("InterMedium.ttf", 22),
           fill=(214, 226, 236), anchor="la")
    d.line([(66, 82), (306, 82)], fill=(232, 178, 92), width=3)
    shadowed(d, (58, 150), "AAKHIR", F("Anton.ttf", 186), (246, 250, 253), shadow=(5, 6))
    shadowed(d, (58, 330), "KYUN?", F("Anton.ttf", 186), (245, 186, 92), shadow=(5, 6))
    d.text((70, 540), "NAU LOG  ·  EK RAAT  ·  ZERO JAWAB",
           font=F("InterBold.ttf", 28), fill=(232, 238, 244), anchor="la")
    return im


def concept_C():
    """MURDON KA PAHAAR? — the documented name, eerie and factual."""
    im = grade(Image.open(os.path.join(IMG, "thumb_hero.png")))
    im = scrim(im, "left", 0.92)
    d = ImageDraw.Draw(im)
    d.text((66, 46), "F A C T   P U L S E", font=F("InterMedium.ttf", 22),
           fill=(214, 226, 236), anchor="la")
    d.line([(66, 82), (306, 82)], fill=(232, 178, 92), width=3)
    shadowed(d, (60, 148), "MURDON KA", F("Anton.ttf", 128), (246, 250, 253), shadow=(4, 5))
    shadowed(d, (56, 272), "PAHAAR?", F("Anton.ttf", 172), (245, 186, 92), shadow=(5, 6))
    d.text((70, 480), "KHOLAT SYAKHL  ·  1959", font=F("InterBold.ttf", 28),
           fill=(232, 238, 244), anchor="la")
    return im


if __name__ == "__main__":
    os.makedirs(os.path.join(BASE, "thumbs"), exist_ok=True)
    c = {"A": concept_A(), "B": concept_B(), "C": concept_C()}
    for k, v in c.items():
        v.save(os.path.join(BASE, "thumbs", f"concept_{k}.jpg"), quality=95)

    # side-by-side review sheet
    sheet = Image.new("RGB", (W, (H // 2) * 3 + 40), (10, 12, 16))
    dd = ImageDraw.Draw(sheet)
    lab = F("InterBold.ttf", 26)
    for i, (k, v) in enumerate(c.items()):
        y = i * (H // 2 + 10)
        sheet.paste(v.resize((W, H // 2), Image.LANCZOS), (0, y))
        dd.text((16, y + 12), f"CONCEPT {k}", font=lab, fill=(245, 186, 92))
    sheet.save(os.path.join(BASE, "thumbs", "review_sheet.png"))

    # winner: Concept A — strongest curiosity + specificity, 4 words, mobile-legible
    win = c["A"].resize((1280, 720), Image.LANCZOS)
    win.save(os.path.join(ROOT, "deliverables", "Dyatlov_Mystery_Thumbnail.jpg"),
             quality=94, subsampling=1, optimize=True)
    print("thumbnail written")

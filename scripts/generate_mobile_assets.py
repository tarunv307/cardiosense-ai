#!/usr/bin/env python3
"""Generate CardioSense AI Android app icon, adaptive icon, and splash screen PNGs."""
from pathlib import Path
from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parents[1] / "apps/mobile/assets"
ASSETS.mkdir(parents=True, exist_ok=True)

BG = (251, 247, 244)     # #FBF7F4
INK = (14, 26, 43)       # #0E1A2B
RED = (196, 18, 47)      # #C4122F
GRID = (246, 213, 213)   # #F6D5D5


def draw_ecg_mark(draw: ImageDraw.ImageDraw, cx: int, cy: int, scale: float) -> None:
    pts = [
        (-180, 10), (-110, 10), (-75, -45), (-35, 95), (5, -135), (45, 70), (80, 10), (180, 10)
    ]
    scaled = [(cx + x * scale, cy + y * scale) for x, y in pts]
    draw.line(scaled, fill=RED, width=max(4, int(18 * scale)), joint="curve")


def make_icon() -> None:
    img = Image.new("RGB", (1024, 1024), INK)
    d = ImageDraw.Draw(img)
    for x in range(64, 1024, 128):
        d.line([(x, 0), (x, 1024)], fill=(25, 42, 68), width=2)
        d.line([(0, x), (1024, x)], fill=(25, 42, 68), width=2)
    draw_ecg_mark(d, 512, 520, 2.0)
    img.save(ASSETS / "icon.png")

    adap = Image.new("RGBA", (1024, 1024), (14, 26, 43, 255))
    d2 = ImageDraw.Draw(adap)
    draw_ecg_mark(d2, 512, 520, 1.55)
    adap.save(ASSETS / "adaptive-icon.png")


def make_splash() -> None:
    img = Image.new("RGB", (1284, 2778), BG)
    d = ImageDraw.Draw(img)
    for x in range(0, 1284, 80):
        d.line([(x, 0), (x, 2778)], fill=GRID, width=2)
    for y in range(0, 2778, 80):
        d.line([(0, y), (1284, y)], fill=GRID, width=2)
    d.rounded_rectangle([(392, 1139), (892, 1639)], radius=96, fill=INK)
    draw_ecg_mark(d, 642, 1395, 1.1)
    img.save(ASSETS / "splash.png")


if __name__ == "__main__":
    make_icon()
    make_splash()
    print("Generated mobile icon.png, adaptive-icon.png, and splash.png")

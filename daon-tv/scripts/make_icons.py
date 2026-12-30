#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""다온TV 앱 아이콘 생성 — 다크 시네마 + 골드 플레이 마크 (의존: Pillow)"""
import os
import math
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S = 1024


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def make_master(maskable=False):
    """1024x1024 마스터 이미지 (RGBA)"""
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    # 배경 그라데이션 (#1d2130 -> #0d0e13)
    bg = Image.new("RGBA", (S, S), (0, 0, 0, 255))
    px = bg.load()
    top, bot = (31, 36, 54), (11, 12, 17)
    for y in range(S):
        t = y / (S - 1)
        c = lerp(top, bot, t)
        for x in range(S):
            px[x, y] = (c[0], c[1], c[2], 255)

    # 골드 라디얼 글로우 (위쪽)
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([S * 0.18, -S * 0.42, S * 0.82, S * 0.42], fill=(240, 196, 108, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.12))
    bg = Image.alpha_composite(bg, glow)

    d = ImageDraw.Draw(bg)
    cx, cy = S / 2, S / 2
    k = 0.8 if maskable else 1.0  # maskable: 요소를 안전영역(80%) 안으로

    # 바깥 골드 링
    ring_r = S * 0.335 * k
    ring_w = int(S * 0.024 * k)
    d.ellipse([cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r],
              outline=(240, 196, 108, 255), width=ring_w)
    # 안쪽 얇은 링
    ring2 = ring_r * 0.86
    d.ellipse([cx - ring2, cy - ring2, cx + ring2, cy + ring2],
              outline=(240, 196, 108, 70), width=max(2, int(S * 0.006 * k)))

    # 플레이 삼각형 (살짝 오른쪽으로)
    tr = S * 0.155 * k
    off = S * 0.018 * k
    tri = [(cx - tr * 0.72 + off, cy - tr), (cx - tr * 0.72 + off, cy + tr), (cx + tr * 1.18 + off, cy)]
    # 그림자
    sh = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.polygon([(x, y + S * 0.014) for x, y in tri], fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(S * 0.016))
    bg = Image.alpha_composite(bg, sh)
    d = ImageDraw.Draw(bg)
    d.polygon(tri, fill=(246, 213, 140, 255))
    # 삼각형 하이라이트
    hi = [(cx - tr * 0.72 + off, cy - tr), (cx + tr * 1.18 + off, cy), (cx - tr * 0.05 + off, cy)]
    d.polygon(hi, fill=(252, 232, 180, 255))

    # 스파클 (오른쪽 위)
    sx, sy, sr = cx + S * 0.255 * k, cy - S * 0.255 * k, S * 0.032 * k
    d.polygon([(sx, sy - sr * 1.7), (sx + sr * 0.45, sy - sr * 0.45), (sx + sr * 1.7, sy),
               (sx + sr * 0.45, sy + sr * 0.45), (sx, sy + sr * 1.7), (sx - sr * 0.45, sy + sr * 0.45),
               (sx - sr * 1.7, sy), (sx - sr * 0.45, sy - sr * 0.45)], fill=(246, 213, 140, 230))

    if not maskable:
        # 라운드 사각형 마스크
        mask = Image.new("L", (S, S), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.225), fill=255)
        bg.putalpha(mask)
    return bg


def save_all():
    master_round = make_master(False)
    master_mask = make_master(True)

    def save(img, name, size):
        img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), "PNG", optimize=True)

    save(master_round, "icon-512.png", 512)
    save(master_round, "icon-192.png", 192)
    save(master_mask, "icon-maskable-512.png", 512)
    save(master_mask, "icon-maskable-192.png", 192)
    save(master_mask, "apple-touch-icon.png", 180)
    save(master_round, "favicon-32.png", 32)
    save(master_round, "favicon-16.png", 16)
    # favicon.ico (16,32,48)
    master_mask.resize((48, 48), Image.LANCZOS).save(
        os.path.join(OUT, "favicon.ico"), format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    print("icons written to", OUT)


if __name__ == "__main__":
    save_all()

#!/usr/bin/env python3
"""홈픽ON — 아이콘 4종·파비콘·애플터치·og-cover 생성 스크립트."""
import io
import json
import os
import urllib.request

from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
ICONS = os.path.join(ROOT, "icons")
os.makedirs(ICONS, exist_ok=True)

CREAM = (247, 242, 234)
CREAM_D = (239, 231, 219)
CHAR = (33, 29, 25)
GOLD = (184, 137, 74)
GOLD_L = (240, 219, 184)

F_SERIF_EN = "/workspace/.fonts_i18n/PlayfairDisplay-VF.ttf"
F_SERIF_KR = "/workspace/.fonts_work/NotoSerifKR-700.ttf"
F_SERIF_KR_BLACK = "/workspace/.fonts_work/NotoSerifKR-900.ttf"
F_SANS_KR = "/workspace/.fonts_work/NotoSansKR-500.ttf"
F_SANS_KR_B = "/workspace/.fonts_work/NotoSansKR-700.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def draw_icon(size, maskable=False):
    """웜 아이보리 바탕 · 차콜 아치 창 + 골드 펜던트 램프 글리프."""
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, S, S], fill=CREAM)
        scale = 0.64
    else:
        r = int(S * 0.22)
        d.rounded_rectangle([0, 0, S, S], radius=r, fill=CREAM)
        scale = 0.80

    cx, cy = S / 2, S / 2
    # 아치 창 (차콜 외곽선)
    aw = S * 0.44 * scale
    ah = S * 0.58 * scale
    x0, x1 = cx - aw / 2, cx + aw / 2
    y0, y1 = cy - ah / 2, cy + ah / 2
    lw = max(4, int(S * 0.030 * scale))
    rad = aw / 2
    # 아치: 위 반원 + 아래 직사각
    d.arc([x0, y0, x1, y0 + aw], 180, 360, fill=CHAR, width=lw)
    d.line([x0 + lw / 2, y0 + aw / 2, x0 + lw / 2, y1 - lw / 2], fill=CHAR, width=lw)
    d.line([x1 - lw / 2, y0 + aw / 2, x1 - lw / 2, y1 - lw / 2], fill=CHAR, width=lw)
    d.line([x0, y1 - lw / 2, x1, y1 - lw / 2], fill=CHAR, width=lw)

    # 골드 램프 글로우 (부드러운 원)
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gr = aw * 0.34
    gcy = y0 + ah * 0.44
    gd.ellipse([cx - gr, gcy - gr, cx + gr, gcy + gr], fill=GOLD_L + (235,))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.028))
    img.alpha_composite(glow)
    d = ImageDraw.Draw(img)

    # 펜던트 줄
    d.line([cx, y0 + ah * 0.10, cx, gcy - aw * 0.24], fill=CHAR, width=max(3, int(lw * 0.62)))
    # 램프 갓 (골드 사다리꼴)
    sw_top = aw * 0.17
    sw_bot = aw * 0.42
    sh_h = aw * 0.30
    d.polygon(
        [(cx - sw_top, gcy - sh_h / 2), (cx + sw_top, gcy - sh_h / 2),
         (cx + sw_bot, gcy + sh_h / 2), (cx - sw_bot, gcy + sh_h / 2)],
        fill=GOLD,
    )
    # 전구 포인트
    br = aw * 0.075
    d.ellipse([cx - br, gcy + sh_h / 2 + aw * 0.02, cx + br, gcy + sh_h / 2 + aw * 0.02 + br * 2], fill=CHAR)

    out = img.resize((size, size), Image.LANCZOS)
    return out


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size, size], radius=radius, fill=255)
    return m


def save_icons():
    # any-purpose (모서리 둥글게, 투명 바깥)
    for s in (512, 192):
        ic = draw_icon(s, maskable=False)
        ic.save(os.path.join(ICONS, f"icon-{s}.png"))
    # maskable (꽉 찬 바탕 · 글리프 64%)
    for s in (512, 192):
        ic = draw_icon(s, maskable=True).convert("RGB")
        ic.save(os.path.join(ICONS, f"icon-{s}-maskable.png"))
    # favicon 32 / 64
    for s, name in ((32, "favicon-32.png"), (64, "favicon.png")):
        draw_icon(s).save(os.path.join(ICONS, name))
    # apple-touch-icon 180 (iOS가 직접 마스킹하므로 꽉 찬 바탕)
    draw_icon(180, maskable=True).convert("RGB").save(os.path.join(ICONS, "apple-touch-icon.png"))
    print("icons saved")


def fetch_img(url, w=1400):
    url = url.replace("w=1080", f"w={w}")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return Image.open(io.BytesIO(r.read())).convert("RGB")


def cover_crop(im, tw, th):
    w, h = im.size
    scale = max(tw / w, th / h)
    nw, nh = int(w * scale + 0.5), int(h * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    x = (nw - tw) // 2
    y = (nh - th) // 2
    return im.crop((x, y, x + tw, y + th))


def make_cover():
    data = json.load(open(os.path.join(ROOT, "data", "items.json"), encoding="utf-8"))
    item = next((i for i in data["items"] if i["alt"].startswith("A modern lamp with a wooden base")), data["items"][0])
    photo = fetch_img(item["img"], 1400)
    W, H = 1200, 630
    PW = 710
    canvas = Image.new("RGB", (W, H), CREAM)
    canvas.paste(cover_crop(photo, PW, H), (0, 0))
    d = ImageDraw.Draw(canvas)
    # 사진 위 그라디언트 살짝
    grad = Image.new("L", (PW, 1), 0)
    for x in range(PW):
        grad.putpixel((x, 0), int(120 * (x / PW) ** 2))
    grad = grad.resize((PW, H))
    dark = Image.new("RGB", (PW, H), (20, 16, 12))
    canvas.paste(dark, (0, 0), grad)

    # 패널 텍스트
    px = 752
    f_kick = font(F_SANS_KR_B, 18)
    f_brand = font(F_SERIF_EN, 64)
    f_kr = font(F_SERIF_KR_BLACK, 44)
    f_sub = font(F_SANS_KR, 22)
    f_small = font(F_SANS_KR, 17)
    f_badge = font(F_SANS_KR_B, 16)

    d = ImageDraw.Draw(canvas)
    d.text((px, 86), "ISSUE 01  ·  INTERIOR DECOR EDIT", font=f_kick, fill=GOLD)
    d.text((px - 2, 128), "HOMEPICK", font=f_brand, fill=CHAR)
    bw_text = d.textlength("HOMEPICK", font=f_brand)
    # ON 골드 배지
    bw, bh = 74, 40
    bx, by = px + bw_text + 14, 150
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=20, fill=GOLD)
    d.text((bx + bw / 2, by + bh / 2), "ON", font=f_badge, fill=CREAM, anchor="mm")
    d.text((px, 262), "홈픽ON", font=f_kr, fill=CHAR)
    d.text((px, 322), "인테리어 소품 큐레이션", font=f_sub, fill=(110, 98, 84))
    d.line([px, 366, px + 360, 366], fill=(210, 197, 178), width=2)
    d.text((px, 394), "사진으로 고르고, 쿠팡에서 바로 찾는", font=f_sub, fill=(60, 52, 44))
    d.text((px, 430), "공간 소품 120선.", font=f_sub, fill=(60, 52, 44))
    d.text((px, 548), "kiyoung762-design.github.io/homepick-on", font=f_small, fill=(140, 126, 110))
    d.text((px, 578), "DAON SOFT", font=f_badge, fill=GOLD)

    canvas.save(os.path.join(ROOT, "og-cover.jpg"), quality=90)
    print("og-cover saved")


if __name__ == "__main__":
    save_icons()
    make_cover()

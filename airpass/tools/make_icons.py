"""앱 아이콘 생성 — 블루→민트 그라데이션 + 흰색 필터 프레임/바람 글리프.
Playwright로 SVG를 1024px로 렌더한 뒤 PIL로 크기를 줄여 저장."""
import asyncio, os
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / 'icons'
OUT.mkdir(exist_ok=True)

WIND = ('<path d="M262 400h418a104 104 0 1 0-104-104" stroke="#fff" stroke-width="66" stroke-linecap="round" fill="none"/>'
        '<path d="M262 548h560a88 88 0 1 1-88 88" stroke="#fff" stroke-width="66" stroke-linecap="round" fill="none"/>'
        '<path d="M262 690h270" stroke="#fff" stroke-width="66" stroke-linecap="round" fill="none"/>')


def svg(maskable=False, small=False):
    rx = 0 if maskable else 228
    # maskable: 내용을 안전 영역(가운데 80%)으로 축소
    k = 0.74 if maskable else 1.0
    frame = (f'<rect x="150" y="150" width="724" height="724" rx="190" fill="rgba(255,255,255,.13)" '
             f'stroke="#fff" stroke-width="46" opacity=".95"/>') if not small else ''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0AA3D6"/><stop offset="1" stop-color="#14B8A6"/></linearGradient>
    <radialGradient id="hi" cx="0.22" cy="0.16" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1024" height="1024" rx="{rx}" fill="url(#g)"/>
  <rect width="1024" height="1024" rx="{rx}" fill="url(#hi)"/>
  <g transform="translate(512 512) scale({k}) translate(-512 -512)">
    {frame}
    <g transform="translate(512 512) scale(0.70) translate(-512 -512)">{WIND}</g>
  </g>
</svg>'''


async def shoot(html_path, png_path, size=1024):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
        pg = await b.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
        await pg.goto('file://' + str(html_path))
        await pg.screenshot(path=str(png_path), clip={'x': 0, 'y': 0, 'width': size, 'height': size}, omit_background=True)
        await b.close()


def main():
    tmp = HERE / 'tools' / '_icon_tmp'
    tmp.mkdir(exist_ok=True)
    for name, maskable in [('any', False), ('maskable', True)]:
        hp = tmp / f'{name}.html'
        hp.write_text(f'<!doctype html><html><body style="margin:0;background:transparent">{svg(maskable)}</body></html>', encoding='utf-8')
        pp = tmp / f'{name}-1024.png'
        asyncio.run(shoot(hp, pp))
        im = Image.open(pp).convert('RGBA')
        for sz in (512, 192, 180, 32):
            im.resize((sz, sz), Image.LANCZOS).save(tmp / f'{name}-{sz}.png')
    # 저장
    Image.open(tmp / 'any-512.png').save(OUT / 'icon-512.png')
    Image.open(tmp / 'any-192.png').save(OUT / 'icon-192.png')
    Image.open(tmp / 'maskable-512.png').save(OUT / 'icon-maskable-512.png')
    Image.open(tmp / 'maskable-192.png').save(OUT / 'icon-maskable-192.png')
    Image.open(tmp / 'any-180.png').save(OUT / 'apple-touch-icon.png')
    Image.open(tmp / 'any-180.png').save(OUT / 'apple-touch-icon-180.png')
    Image.open(tmp / 'any-32.png').save(OUT / 'favicon-32.png')
    Image.open(tmp / 'any-32.png').save(OUT / 'favicon.ico', sizes=[(16, 16), (32, 32)])
    print('icons written:', sorted(p.name for p in OUT.iterdir()))


if __name__ == '__main__':
    main()

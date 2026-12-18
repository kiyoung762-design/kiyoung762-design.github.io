"""단지ON 앱 아이콘 생성 — 네이비→민트 그라데이션 + 아파트 타워 + 핀 마크.
Playwright로 SVG를 1024px로 렌더한 뒤 PIL로 크기를 줄여 저장한다."""
import asyncio, os
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
OUT = HERE / 'icons'
OUT.mkdir(exist_ok=True)

WIN = ''.join([
    # 왼쪽 타워 창문
    '<g fill="#0E4E63">',
    *[f'<rect x="{300 + c*52}" y="{420 + r*58}" width="34" height="34" rx="7"/>' for r in range(5) for c in range(3)],
    *[f'<rect x="{560 + c*56}" y="{540 + r*58}" width="36" height="34" rx="7"/>' for r in range(3) for c in range(2)],
    '</g>',
])

PIN = ('<path d="M742 250c-58 0-104 46-104 102 0 76 104 168 104 168s104-92 104-168c0-56-46-102-104-102z" fill="#FF5A66"/>'
       '<circle cx="742" cy="352" r="38" fill="#fff"/>')


def svg(maskable=False):
    rx = 0 if maskable else 228
    k = 0.72 if maskable else 1.0
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F3D5C"/><stop offset="1" stop-color="#0FA37F"/></linearGradient>
    <radialGradient id="hi" cx="0.22" cy="0.16" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1024" height="1024" rx="{rx}" fill="url(#g)"/>
  <rect width="1024" height="1024" rx="{rx}" fill="url(#hi)"/>
  <g transform="translate(512 512) scale({k}) translate(-512 -512)">
    <path d="M252 806V430l166-106 166 106v376z" fill="#fff"/>
    <path d="M544 806V520l118-72 118 72v286z" fill="#fff" fill-opacity=".92"/>
    {WIN}
    <rect x="430" y="716" width="64" height="90" rx="8" fill="#0F3D5C" fill-opacity=".75"/>
    {PIN}
  </g>
</svg>'''


async def shoot(html_path, png_path, size=1024):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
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
        for sz in (512, 192, 180, 32, 16):
            im.resize((sz, sz), Image.LANCZOS).save(tmp / f'{name}-{sz}.png')
    Image.open(tmp / 'any-512.png').save(OUT / 'icon-512.png')
    Image.open(tmp / 'any-192.png').save(OUT / 'icon-192.png')
    Image.open(tmp / 'maskable-512.png').save(OUT / 'icon-maskable-512.png')
    Image.open(tmp / 'maskable-192.png').save(OUT / 'icon-maskable-192.png')
    Image.open(tmp / 'any-180.png').save(OUT / 'apple-touch-icon.png')
    Image.open(tmp / 'any-32.png').save(OUT / 'favicon-32.png')
    Image.open(tmp / 'any-32.png').save(OUT / 'favicon.ico', sizes=[(16, 16), (32, 32)])
    print('icons written:', sorted(p.name for p in OUT.iterdir()))


if __name__ == '__main__':
    main()

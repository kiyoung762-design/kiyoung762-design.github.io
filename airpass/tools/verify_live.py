"""라이브(GitHub Pages) 검수 — verify.py를 VERIFY_URL로 실행한다.
실행:  VERIFY_URL=https://kiyoung762-design.github.io/airpass/ LD_LIBRARY_PATH=/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu python3 tools/verify_live.py
"""
import os, runpy, sys
from pathlib import Path
os.environ.setdefault('VERIFY_URL', 'https://kiyoung762-design.github.io/airpass/')
here = Path(__file__).resolve().parent
runpy.run_path(str(here / 'verify.py'), run_name='__main__')

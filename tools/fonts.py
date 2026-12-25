"""重新產生標題字型子集（改過標題文字後執行）。字型：Noto Sans TC、Barlow Condensed（皆為 SIL OFL 1.1）。"""
import re, urllib.request, urllib.parse, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
t = (R/'index.html').read_text('utf8')
for f in ('js/data/reservoirs-a.js', 'js/data/reservoirs-b.js'):
    s = (R/f).read_text('utf8'); t += ''.join(re.findall(r"\bt:'([^']*)'", s)) + ''.join(re.findall(r"name:'([^']*)'", s))
for f in ('js/dialogs.js', 'js/dash.js'): t += (R/f).read_text('utf8')
ch = ''.join(sorted({c for c in t if ord(c) > 0x2e7f or 0x20 < ord(c) < 0x7f}))
def get(fam, text, out):
    # 沿用舊版瀏覽器識別字串取得單一 woff2 子集檔
    u = 'https://fonts.googleapis.com/css2?' + urllib.parse.urlencode({'family': fam, 'text': text})
    css = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'}), timeout=30).read().decode()
    url = re.findall(r'url\((https://[^)]+)\)', css); d = urllib.request.urlopen(url[0], timeout=30).read(); (R/'assets/fonts'/out).write_bytes(d); print(out, len(d), len(url), d[:4])
get('Noto Sans TC:wght@900', ch, 'title.woff2')
get('Barlow Condensed:wght@600', ''.join(chr(c) for c in range(0x21, 0x7f)) + '−', 'gauge.woff2')

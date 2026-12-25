"""打包成可上傳 GitHub 的 zip：python tools/pack.py"""
import pathlib, re, sys, zipfile
R = pathlib.Path(__file__).resolve().parent.parent; out = R / 'taiwan-reservoirs-3d.zip'
F = [p for p in sorted(R.rglob('*')) if p.is_file() and not ({'.claude', '.git', '__pycache__'} & set(p.relative_to(R).parts)) and p.suffix != '.zip']
sw = (R / 'sw.js').read_text(encoding='utf8'); need = set(re.findall(r"'((?:js|css|lib|assets|icons)/[^']+|index\.html|manifest\.webmanifest)'", sw))
miss = [n for n in need if not (R / n).is_file()]; left = [str(p.relative_to(R).as_posix()) for p in F if p.relative_to(R).parts[0] == 'js' and p.relative_to(R).as_posix() not in need]
if miss or left: sys.exit(f'sw.js 清單不一致：缺檔 {miss}，未列入 {left}')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in F: z.write(p, p.relative_to(R).as_posix())
print(out.name, len(F), '個檔案', round(out.stat().st_size / 1e6, 2), 'MB')

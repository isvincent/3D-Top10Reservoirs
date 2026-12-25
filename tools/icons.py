"""產生 PWA 圖示：拱壩、水面與水尺。"""
from PIL import Image, ImageDraw; import pathlib
O = pathlib.Path(__file__).resolve().parent.parent/'icons'; O.mkdir(exist_ok=True)
def draw(S, pad):
    k = 4; n = S*k; im = Image.new('RGB', (n, n), '#0f3d3c'); d = ImageDraw.Draw(im); u = lambda v: (pad+(1-2*pad)*v)*n
    P = lambda *a: [(u(x), u(y)) for x, y in a]
    d.polygon(P((0,.2),(.27,.36),(.36,.98),(0,.98)), fill='#2f7a55'); d.polygon(P((1,.16),(.73,.36),(.64,.98),(1,.98)), fill='#3f8f5f')
    d.polygon(P((.2,.42),(.8,.42),(.76,.3),(.24,.3)), fill='#35b3bd')
    import math
    top = [(.2+.6*i/40, .42+.07*math.sin(math.pi*i/40)) for i in range(41)]; bot = [(.36+.28*i/40, .86+.05*math.sin(math.pi*i/40)) for i in range(41)]
    d.polygon(P(*top, *bot[::-1]), fill='#f3f2ea')
    for i in (14, 20, 26): x = .2+.6*i/40; y = .42+.07*math.sin(math.pi*i/40); d.polygon(P((x-.028,y+.03),(x+.028,y+.03),(x+.024,.93),(x-.024,.93)), fill='#35b3bd')
    for i in range(7): d.rectangle([u(.07), u(.3+i*.09), u(.17), u(.345+i*.09)], fill='#c8391f' if i % 2 == 0 else '#f3f2ea')
    return im.resize((S, S), Image.LANCZOS)
for n, s, p in (('icon-180', 180, .04), ('icon-192', 192, .04), ('icon-512', 512, .04), ('maskable-512', 512, .14)): draw(s, p).save(O/f'{n}.png', optimize=True)

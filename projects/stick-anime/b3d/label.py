"""Draw Next-Dimension-style floating labels onto a render. usage: label.py in.png out.png "NAME" "sub" [color]"""
import sys, json, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'stickanim', 'fonts')
def draw_label(im, x, y, name, sub=None, col=(255, 255, 255)):
    W = im.width; s = W / 1080
    f1 = ImageFont.truetype(os.path.join(F, 'montserrat-latin-900-normal.woff'), int(46 * s))
    f2 = ImageFont.truetype(os.path.join(F, 'montserrat-latin-800-normal.woff'), int(22 * s))
    tr = 7 * s
    lay = Image.new('L', im.size, 0); d = ImageDraw.Draw(lay)
    def put(txt, f, yy, tr_):
        ws = [d.textlength(c, font=f) for c in txt]; tot = sum(ws) + tr_ * (len(txt) - 1); xx = x - tot / 2
        for c, w in zip(txt, ws): d.text((xx, yy), c, font=f, fill=255); xx += w + tr_
    put(name, f1, y, tr)
    if sub: put(sub, f2, y + 62 * s, 3 * s)
    sh = lay.filter(ImageFilter.GaussianBlur(10 * s)).point(lambda v: int(v * .85))
    im.paste((0, 0, 0), (0, 0), sh)
    im.paste(col, (0, 0), lay)
    return im
if __name__ == '__main__':
    src, dst, name = sys.argv[1:4]; sub = sys.argv[4] if len(sys.argv) > 4 else None
    col = tuple(int(c) for c in sys.argv[5].split(',')) if len(sys.argv) > 5 else (255, 255, 255)
    im = Image.open(src).convert('RGB'); hx, hy = json.load(open(src + '.json'))['head']
    sc = im.width / 1080
    draw_label(im, im.width / 2, max(110 * sc, hy * sc - float(os.environ.get('LABEL_UP', 300)) * sc), name, sub, col)
    im.save(dst, quality=94)

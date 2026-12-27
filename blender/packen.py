# Wandelt die gerechneten PNGs in kleine WebP-Dateien und schreibt die Lichtpunkte nach public/js/lichter.js.
# Aufruf aus dem Projektordner: python blender/packen.py <Ordner der Welten> <Ordner der Modi>   (braucht Pillow)
import sys, os, json, glob
from PIL import Image, ImageEnhance
def frisch(i, hell=1.12, satt=1.22): # etwas heller und kräftiger, Transparenz bleibt
    a = i.getchannel('A') if i.mode == 'RGBA' else None; r = ImageEnhance.Color(ImageEnhance.Brightness(i.convert('RGB')).enhance(hell)).enhance(satt)
    if a: r.putalpha(a)
    return r
welt, modi = sys.argv[1:3]; L = {}
for f in sorted(glob.glob(welt + '/*.png')):
    n, art = os.path.basename(f)[:-4].split('-'); i = frisch(Image.open(f).convert('RGB'), 1.06, 1.18); i.save(f'public/assets/welten/{n}-{art}.webp', quality=76, method=6)
    if art == 'quer': i.resize((400, 225), Image.LANCZOS).save(f'public/assets/welten/{n}-klein.webp', quality=78, method=6)
    p = json.load(open(f[:-4] + '.json')); L.setdefault(n, {})
    if p: L[n][art] = p
for f in glob.glob(modi + '/m-*.png'): frisch(Image.open(f).convert('RGB'), 1.16, 1.25).save('public/assets/modi/' + os.path.basename(f)[2:-4] + '.webp', quality=80, method=6)
for k in ('pokal', 'krone'):
    f = f'{modi}/{k}.png'
    if os.path.exists(f): frisch(Image.open(f), 1.45, 1.1).save(f'public/assets/3d/{k}.webp', quality=84, method=6)
open('public/js/lichter.js', 'w').write('// Von blender/packen.py erzeugt: Leuchtpunkte der Kulissen als [x, y, Größe, Farbe], jeweils im Bild gemessen.\nexport default ' + json.dumps(L, separators=(',', ':')) + ';\n')

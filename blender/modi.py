# 3D-Bilder der Spielmodi. Aufruf: python blender/modi.py <Ordner> [name …]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bau import *
from welten import krone, geschenk, tanne, haus, _planet, ring, S, C
W = '#f4f5ff'; R = '#ef4460'; B = '#3f78f0'; Y = '#ffc22e'; N = '#28b868'; P = '#ff5fa2'; V = '#8455f0'; D = '#1a1747'
def figur(x, y, z, c, s=1): drehe(mat(c, .3, 0, 0, 1, .6), [(0, 0), (.42, 0), (.44, .08), (.3, .3), (.2, .75), (.16, .9), (.24, .95), (.16, 1), (0, 1)], (x, y, z), 40, s); ball(mat(c, .3, 0, 0, 1, .6), (x, y, z + 1.2 * s), .3 * s)
def stern(m, loc, r, d=.14, rot=(0, 0, 0)): platte(m, [((r if i % 2 == 0 else r * .47) * S(i * TAU / 10), (r if i % 2 == 0 else r * .47) * C(i * TAU / 10)) for i in range(10)], loc, d, rot, bevel=.03)
def herz(x, z, s, c, y=0): pts = [(.062 * 16 * S(t) ** 3, .062 * (13 * C(t) - 5 * C(2 * t) - 2 * C(3 * t) - C(4 * t))) for t in [TAU * i / 48 for i in range(48)]]; platte(mat(c, .2, 0, 0, 1, 1), pts[::-1], (x, y - .22 * s, z), .45, (0, 0, .12), s, .12)
def classic():
    for x, h, c in ((-1.25, .85, '#c3cbe0'), (0, 1.35, Y), (1.25, .55, '#d68a4c')): box(mat(c, .3, .2), (x, 0, h / 2), (1.2, 1.1, h), bevel=.07)
    figur(-1.25, 0, .85, B, .9); figur(0, 0, 1.35, P, 1.05); figur(1.25, 0, .55, N, .9); stern('#ffffff', (0, -.56, .72), .3, .06)
def team():
    p = [(-1, .5), (-1, 1.1), (0, 1.3), (1, 1.1), (1, .5), (.72, -.35), (0, -1), (-.72, -.35)]; platte('gold', [(a * 1.1, b * 1.1) for a, b in p][::-1], (0, .1, 1.75), .25, bevel=.05); platte(mat(V, .3), p[::-1], (0, 0, 1.75), .2, bevel=.05); stern(mat(W, .3), (0, -.1, 1.8), .52, .15)
    for i in range(3): figur(-1.6 - i * .55, -.3 + i * .5, 0, R, 1.1 - i * .08); figur(1.6 + i * .55, -.3 + i * .5, 0, B, 1.1 - i * .08)
def christmas():
    tanne(0, .4, 3.2, '#1f8a4c'); platte(mat('#ffd34d', .3, 0, 6), [((.38 if i % 2 == 0 else .17) * S(i * TAU / 10), (.38 if i % 2 == 0 else .17) * C(i * TAU / 10)) for i in range(10)], (0, .35, 3.45), .1)
    for i in range(34): t = i / 34; a = t * 22; q = 1.02 * (1 - t) + .08; ball(mat([R, Y, B, W][i % 4], .3, 0, 5), (q * C(a), .4 + q * S(a), .6 + t * 2.6), .075, 3)
    for a in ((-1.7, -.1, .95, R, Y), (1.6, 0, 1.05, B, W), (.75, -.9, .6, V, Y), (-.8, -.9, .55, N, W)): geschenk(*a)
def king(): cyl(mat('#9c2038', .8), (0, 0, 0), 1.5, .55, 1.35, 48, bevel=.22); rohr('gold', [(x, y, .28) for x, y in ring(60, 1.47)], .06); krone((0, 0, .56), 1.12)
def survival(): herz(-1.7, 1.3, .85, R, .2); herz(0, 1.6, 1.15, R); herz(1.7, 1.3, .85, '#7a6f96', .2)
def tournament():
    drehe('gold', [(0, .5), (.34, .5), (.36, .56), (.2, .66), (.11, .84), (.1, 1), (.17, 1.08), (.17, 1.14), (.1, 1.2), (.22, 1.34), (.5, 1.6), (.66, 1.95), (.7, 2.4), (.71, 2.62), (.77, 2.66), (.77, 2.73), (.7, 2.74), (.66, 2.6), (.62, 2.1), (.42, 1.65), (0, 1.5)], scale=1.12); drehe(mat('#2a1a6e', .3), [(0, 0), (.58, 0), (.6, .04), (.6, .12), (.5, .18), (.48, .46), (.42, .52), (0, .52)], scale=1.12)
    for s in (-1, 1): rohr('gold', [(1.12 * s * (.64 + .46 * S(math.pi * t / 24)), 0, 1.12 * (2.02 + .46 * C(math.pi * t / 24))) for t in range(25)], .06); [(rohr('#2f8a4c', [(s * (1.25 + .45 * S(k * .2)), .1, .35 + k * .2) for k in range(12)], .03), [ball(mat('#2fa55a', .5), (s * (1.25 + .45 * S(k * .36) + (.13 if k % 2 else -.13)), .1, .5 + k * .33), .2, 3, (.42, .3, 1), rot=(0, s * (.6 if k % 2 else -.6), 0)) for k in range(7)])]
    stern(mat(W, .3), (0, -.86, 2.4), .3, .1)
def huhn(x, y, z, s, c='#ffffff'):
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = (x, y, z); e.scale = (s,) * 3; f = mat('#f59a1e', .4); k = mat(c, .5)
    T = [ball(k, (0, 0, .85), .62, 4, (1.15, .85, .95)), ball(k, (.55, 0, 1.5), .4), cone(f, (.9, 0, 1.48), .13, .34, 16, rot=(0, math.pi / 2, 0)), ball(mat(R, .4), (.92, 0, 1.24), .11), ball(k, (-.72, 0, 1.15), .3, 4, (.8, .5, 1.25), rot=(0, -.6, 0)), ball(k, (-.05, -.55, .88), .34, 4, (1.15, .35, .8))] + [ball(mat(R, .4), (.42 + i * .16, 0, 1.92 - abs(i - 1) * .06), .13) for i in range(3)] + [ball('#15152a', (.72, q * .27, 1.6), .06, 3) for q in (-1, 1)]
    T += [rohr(f, [(q * .28, q * .2, .4), (q * .42, q * .2, .16), (q * .3 + .1, q * .2, .02), (q * .3 + .34, q * .2, .02)], .045) for q in (-1, 1)]
    for t in T: t.parent = e
def race():
    box(mat('#d9793a', .8), (0, .2, .02), (9, 3.2, .06)); [box(mat(W, .8), (0, -1.3 + i * 1.02, .06), (9, .06, .02), bevel=0) for i in range(4)]; [box(mat(W if (i + j) % 2 else D, .7), (2.35 + i * .25, -1.2 + j * .26, .065), (.25, .26, .02), bevel=0) for i in range(2) for j in range(12)]
    huhn(.55, -.7, .08, 1); huhn(-1.75, .45, .08, .92, '#ffb0c8'); [rohr(mat(W, .5), [(x, .95, 0), (x, .95, 2.6)], .05) for x in (1.7, 3.3)]; box(mat(R, .5), (2.5, .95, 2.45), (1.8, .08, .6)); stern(mat(Y, .4), (2.5, .88, 2.44), .22, .04)
def maps():
    for i, c in enumerate(('#f4e4b8', '#e4cf98', '#f4e4b8')): box(mat(c, .8), (-1.35 + i * 1.35, 0, .28), (1.4, 2.4, .05), (0, .16 * (-1) ** i, 0))
    [ball(mat('#5cb86a', .8), p, q, 4, (1, .7, .1)) for p, q in (((-1.4, .3, .32), .5), ((.1, .5, .3), .55), ((1.4, .1, .32), .5), ((-.1, -.7, .3), .35))]; box(mat(B, .6), (.75, -.5, .33), (.9, .16, .03), (0, 0, .5))
    drehe(mat(R, .15, 0, 0, 1, 1), [(0, 0), (.08, .12), (.3, .75), (.62, 1.3), (.72, 1.7), (.66, 2.1), (.42, 2.42), (0, 2.52)], (.25, 0, .35)); cyl(mat(W, .3), (.25, -.62, 2.05), .3, .14, rot=(math.pi / 2, 0, 0))
def melody():
    q = (math.pi / 2 - .35, 0, 0); cyl(mat('#15132c', .25), (-.8, 0, 1.55), 1.45, .08, seg=96, rot=q); n = Vector((0, -math.sin(q[0]), math.cos(q[0])))
    def kr(r, m, d, o): e = Vector((1, 0, 0)); f = n.cross(e); rohr(m, [Vector((-.8, 0, 1.55)) + n * o + e * r * C(a) + f * r * S(a) for a in [i * TAU / 72 for i in range(73)]], d)
    [kr(r, '#4a4590', .014, .085) for r in (.7, .85, 1, 1.15, 1.3)]; cyl(mat(P, .4), Vector((-.8, 0, 1.55)) + n * .07, .52, .04, rot=q); cyl(W, Vector((-.8, 0, 1.55)) + n * .1, .08, .03, rot=q)
    m = mat(Y, .2, .2); [ball(m, (x, -.5, z), .3, 4, (1.25, .7, .9), rot=(0, -.35, 0)) for x, z in ((1, .65), (2.05, .95))]; [box(m, (x + .28, -.5, z + .75), (.1, .12, 1.5)) for x, z in ((1, .65), (2.05, .95))]; box(m, (1.8, -.5, 2.3), (1.16, .14, .32), (0, -.28, 0))
def sounds():
    ball(mat('#c8cfe6', .25, .8), (0, 0, 2.2), .68, 5, (1, 1, 1.15)); [rohr('#7a84b0', [(.7 * C(a) * C(t), .7 * S(a) * C(t), 2.2 + .8 * S(t)) for t in [-1.5 + i * .15 for i in range(21)]], .015) for a in [i * math.pi / 8 for i in range(16)]]; cyl('gold', (0, 0, 1.55), .5, .16, .62); drehe(mat('#2a2560', .3), [(0, .3), (.2, .3), (.24, .5), (.42, 1.45), (.45, 1.56), (0, 1.56)]); cyl(mat(V, .3), (0, 0, 0), .85, .14, bevel=.05); cyl('#7a84b0', (0, 0, .1), .09, .3)
    for s in (-1, 1): [rohr(mat([P, Y, '#42d9ff'][k], .3, 0, 3), [(s * (1.1 + k * .42) * C(a) - s * .12, 0, 2.1 + (1.1 + k * .42) * S(a)) for a in [-.6 + i * .1 for i in range(13)]], .06) for k in range(3)]
def whoami():
    box(mat(W, .6), (-.8, 0, 1.55), (2.1, .1, 2.5), (-.12, -.12, 0)); box(mat('#86c8ff', .7), (-.48, -.07, 1.75), (1.8, .1, 1.75), (-.12, -.12, 0)); ball(mat(V, .5), (-.45, -.2, 2.05), .38, 4, (1, .4, 1)); ball(mat(V, .5), (-.4, -.2, 1.25), .62, 4, (1, .3, .62)); rohr('gold', [(1.15 + x, -.7, 1.45 + z) for x, z in ring(60, .72)], .1); o = cyl(mat('#dff4ff', .02, 0, .25, .28), (1.15, -.68, 1.45), .7, .04, rot=(math.pi / 2, 0, 0)); rohr(mat('#7a3e24', .4), [(1.67, -.7, .93), (2.35, -.7, .22)], .14)
def duel():
    for s in (-1, 1):
        e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = (s * .02, s * .12, 1.6); e.rotation_euler = (0, s * .75, 0)
        for t in (platte(mat('#dfe6f8', .15, .9), [(-.16, -.5), (-.16, 1.7), (0, 2), (.16, 1.7), (.16, -.5)][::-1], (0, -.05, 0), .1, bevel=.04), box('gold', (0, 0, -.55), (.95, .18, .16)), cyl(mat(R if s > 0 else B, .5), (0, 0, -1.2), .1, .6), ball('gold', (0, 0, -1.28), .17)): t.parent = e
def learn():
    for s in (-1, 1): box(mat(B, .5), (s * .95, 0, .12), (1.95, 1.7, .1), (0, -s * .1, 0)); [box(mat('#fffaf0', .8), (s * .9, 0, .24 + k * .05), (1.75 - k * .03, 1.5, .045), (0, -s * (.12 + k * .02), 0)) for k in range(3)]; [box(mat('#8f9bd6', .8), (s * .9, .5 - k * .25, .45 + .02), (1.2, .05, .02), (0, -s * .17, 0), bevel=0) for k in range(5)]
    ball(mat('#ffd75a', .2, 0, 2.4), (0, 0, 2.15), .62, 4, (1, 1, 1.06)); cyl(mat('#b8c0d8', .3, .8), (0, 0, 1.2), .24, .42, .3); [rohr(mat(Y, .3, 0, 5), [(.95 * C(a), 0, 2.15 + .95 * S(a)), (1.25 * C(a), 0, 2.15 + 1.25 * S(a))], .05) for a in [i * math.pi / 6 for i in range(-1, 8)]]
def wuerfel(x, y, z, s, m, pk, rot):
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = (x, y, z); e.rotation_euler = rot; e.scale = (s,) * 3; T = [box(mat(m, .2, 0, 0, 1, 1), (0, 0, 0), (1, 1, 1), bevel=.13)]
    for n, u, v, pts in (((0, -1, 0), (1, 0, 0), (0, 0, 1), [(-.25, -.25), (.25, .25), (0, 0), (-.25, .25), (.25, -.25)]), ((1, 0, 0), (0, 1, 0), (0, 0, 1), [(-.22, .22), (0, 0), (.22, -.22)]), ((0, 0, 1), (1, 0, 0), (0, 1, 0), [(0, 0)])): T += [ball(pk, Vector(n) * .495 + Vector(u) * a + Vector(v) * b, .1, 3, tuple(.25 if abs(k) else 1 for k in n)) for a, b in pts]
    for t in T: t.parent = e
def random_(): wuerfel(-.75, 0, 1.05, 1.6, W, D, (.25, .3, .35)); wuerfel(1.25, -.4, .75, 1.25, P, W, (-.3, .25, -.5)); wuerfel(.7, .9, 2.5, .85, Y, D, (.6, .5, .8))
def survey():
    for i, (hh, c) in enumerate(((1.1, R), (2.4, B), (1.75, Y), (.85, N))): box(mat(c, .2, 0, 0, 1, .8), (-1.5 + i, 0, hh / 2 + .1), (.72, .72, hh), bevel=.08)
    box(mat(W, .4), (0, 0, .05), (4.4, 1.3, .1)); stern('gold', (-.5, 0, 2.95), .3, .12)
def family():
    haus(0, .5, 2.2, 1.45, '#fbe3b8', R, .3); [figur(x, y, 0, c, s) for x, y, c, s in ((-1.9, -.4, B, 1.05), (-1.25, -.95, P, .7), (1.75, -.4, V, 1), (1.15, -1, Y, .62))]; herz(.5, 3.35, .32, P)
def blitz(): p = [(.35, 1.55), (-.95, -.25), (-.12, -.25), (-.5, -1.6), (1, .4), (.18, .4)]; platte(mat('#ff9d1e', .3), [(a * 1.08, b * 1.06) for a, b in p][::-1], (0, .16, 1.75), .3, bevel=.05); platte(mat(Y, .25, 0, .7), p[::-1], (0, 0, 1.75), .3, bevel=.06); [ball(mat('#fff0b0', .3, 0, 7), (x, -.3, z), .07, 3) for x, z in ((-1.5, 2.4), (1.6, 2.7), (1.45, .9), (-1.3, .8))]
def expert(): drehe(mat('#3a2a9a', .5), [(.86, 0), (.9, .7), (.82, .75), (.8, 0)], (0, 0, .7)); box(mat('#5a3fd8', .4), (0, 0, 1.5), (2.7, 2.7, .13), (0, 0, .62)); ball('gold', (0, 0, 1.62), .12); rohr('gold', [(0, 0, 1.62), (.95, -.75, 1.62), (1.25, -1, 1.5), (1.28, -1.02, .75)], .035); cone('gold', (1.28, -1.02, .35), .15, .48, 16); [box(mat(c, .5), (0, .1, .12 + i * .24), (2.4 - i * .2, 1.6, .23), (0, 0, i * .12 - .1)) for i, c in enumerate((R, W, N))]
def solo():
    q = (math.pi / 2, 0, 0); [cyl(mat(c, .4), (0, -i * .05, 1.6), r, .1, seg=80, rot=q) for i, (r, c) in enumerate(((1.45, W), (1.16, R), (.86, W), (.56, R), (.24, Y)))]; rohr('#8a5a34', [(.05, -.35, 1.62), (1.3, -1.5, 2.1)], .045); cone('#c8cfe6', (1.3, -1.5, 2.1), .01, .01); [platte(mat(B, .4), [(0, 0), (.45, .2), (.5, .42), (.1, .2)], (1.05, -1.25 - i * .02, 2.02), .03, (0, 0, -.75)) for i in range(1)]; [rohr('#8a5a34', [(s * .6, .2, .6), (s * 1, .5, 0)], .08) for s in (-1, 1)]
MODI = dict(classic=(classic, '#3b2fa8'), team=(team, '#2a8a76'), christmas=(christmas, '#17607a'), king=(king, '#7a1f42'), survival=(survival, '#2c7a48'), tournament=(tournament, '#a8512e'), race=(race, '#1a86b8'), maps=(maps, '#2378ac'), melody=(melody, '#5a2a9c'), sounds=(sounds, '#7a2a8c'), whoami=(whoami, '#2f7a68'), duel=(duel, '#7a4a30'), learn=(learn, '#c0622a'), random=(random_, '#4a2aa0'), survey=(survey, '#e09a38'), family=(family, '#3a9ab8'), blitz=(blitz, '#5a1f9c'), expert=(expert, '#28307c'), solo=(solo, '#1f8f9c'))
if __name__ == '__main__':
    for n in sys.argv[2:] or MODI:
        f, c = MODI[n]; reset(c, c, .75); gelaende(mat(c, .55), 40, 30, lambda x, y: max(0, y - 2) ** 2 * .12, loc=(0, 6, 0)); f(); licht('AREA', (-4, -5, 7), 520, '#fff2de', (0, 0, 1), 3); licht('AREA', (5, -3, 4), 200, '#bcd4ff', (0, 0, 1), 3); licht('AREA', (0, 5, 6), 260, '#ffffff', (0, 0, 1.5), 3)
        bild(os.path.join(sys.argv[1], f'm-{n}.png'), cam=(0, -8.6, 3.5), ziel=(0, 0, 1.6), brenn=47, proben=32, groesse=(640, 392), hell=1); print('FERTIG', n)

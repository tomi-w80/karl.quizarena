# 3D-Kulissen der Spielwelten. Aufruf: python blender/welten.py <Ordner> <quer|hoch|probe> [name …]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bau import *
U = random.uniform; G = 'gold'; S = math.sin; C = math.cos
def ring(n, r, a0=0, a1=TAU): return [(r * C(a0 + (a1 - a0) * i / n), r * S(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def tanne(x, y, h, m='#1d6b45', schnee=True, z=0):
    cyl('#5a3a22', (x, y, z), h * .05, h * .2)
    for k in range(4):
        r, a = h * (.34 - k * .07), z + h * (.14 + k * .2); cone(m, (x, y, a), r, h * .34, 14, rot=(0, 0, k))
        if schnee: cone(mat('#eef6ff', .8), (x, y, a + h * .13), r * .64, h * .225, 14, rot=(0, 0, k + .2))
def haus(x, y, b=2.2, h=1.7, wand='#a8574a', dach='#eef6ff', dreh=0, z=0):
    R = lambda px, py: (x + px * C(dreh) - py * S(dreh), y + px * S(dreh) + py * C(dreh))
    box(wand, (*R(0, 0), z + h / 2), (b, b * .9, h), (0, 0, dreh)); platte(wand, [(-b / 2, 0), (b / 2, 0), (0, b * .55)], (*R(0, -b * .44), z + h), b * .88, (0, 0, dreh))
    for s in (-1, 1): box(mat(dach, .8), (*R(s * b * .29, 0), z + h + b * .31), (b * .82, b * 1.1, .16), (0, s * .83, dreh), bevel=.07)
    for px in (-.27, .27): box(mat('#ffb84a', .5, 0, 5), (*R(px * b, -b * .452), z + h * .56), (b * .2, .04, h * .34), (0, 0, dreh), bevel=0)
    box('#4a2c1c', (*R(0, -b * .455), z + h * .27), (b * .2, .05, h * .54), (0, 0, dreh)); box('#6b4a40', (*R(b * .25, b * .1), z + h + b * .5), (.28, .28, .7), (0, 0, dreh))
def turm(x, y, r, h, m='#8d8377', dach='#8a2f3a', z=0):
    cyl(m, (x, y, z), r, h, seg=20); cyl(m, (x, y, z + h), r * 1.18, r * .5, seg=20)
    if dach: cone(dach, (x, y, z + h + r * .5), r * 1.4, r * 2.6, 20); ball(G, (x, y, z + h + r * 3.15), r * .13)
    else:
        for i in range(8): box(m, (x + r * 1.05 * C(i * TAU / 8), y + r * 1.05 * S(i * TAU / 8), z + h + r * .68), (r * .4, r * .4, r * .4), (0, 0, i * TAU / 8))
    for k in range(int(h / 1.8)): box(mat('#ffb347', .5, 0, 5), (x + r * .3 * (-1) ** k, y - r * .96, z + 1.1 + k * 1.7), (r * .2, .1, r * .5), bevel=0)
def saeule(x, y, h, m='#e6d2b4', r=.42, bruch=0):
    box(m, (x, y, .15), (r * 3, r * 3, .3)); cyl(m, (x, y, .3), r * 1.25, .2); o = cyl(m, (x, y, .5), r, h - 1, r * .86, 40)
    for i in range(12): cyl(m, (x + r * .96 * C(i * TAU / 12), y + r * .96 * S(i * TAU / 12), .5), r * .11, h - 1, r * .09, 8)
    if not bruch: cyl(m, (x, y, h - .5), r * .9, .25, r * 1.4); box(m, (x, y, h - .1), (r * 3.1, r * 3.1, .3))
def geschenk(x, y, s, a, b, z=0, d=.3):
    box(mat(a, .4), (x, y, z + s / 2), (s, s, s), (0, 0, d), bevel=.05); box(mat(a, .4), (x, y, z + s * .97), (s * 1.08, s * 1.08, s * .2), (0, 0, d))
    m = mat(b, .3, .3); box(m, (x, y, z + s * .54), (s * .17, s * 1.1, s * 1.1), (0, 0, d)); box(m, (x, y, z + s * .54), (s * 1.1, s * .17, s * 1.1), (0, 0, d))
    for q in (-1, 1): rohr(m, [(x + q * s * .2 * (1 - C(t)) * C(d), y + q * s * .2 * (1 - C(t)) * S(d), z + s * 1.08 + s * .22 * S(t) * (1 if q else 1) + .02) for t in [i * TAU / 24 for i in range(13)]], s * .045)
def lichter(pts, cols=('#ff4a4a', '#ffc93c', '#4ae07a', '#4aa8ff'), durch=.35, r=.09, n=16):
    alle = []
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b)
        for i in range(n): t = i / n; p = a.lerp(b, t); p.z -= durch * 4 * t * (1 - t) * (b - a).length * .25; alle.append(p)
    rohr('#1c2a22', alle, .018)
    for i, p in enumerate(alle[::2]): ball(mat(cols[i % len(cols)], .4, 0, 9), p, r, 2)
def berg(x, y, r, h, m='#5b6f95', s='#f3f8ff', z=-.5):
    f = [random.uniform(.82, 1.18) for _ in range(9)]
    for a, b, hh, mm in ((1, 0, 1, m), (.43, 0, .43, s)):
        bm = bmesh.new(); sp = bm.verts.new((0, 0, h)); R = [bm.verts.new((r * a * f[i] * C(i * TAU / 9), r * a * f[i] * S(i * TAU / 9), h * (1 - hh) + (random.uniform(-.06, .06) * h if a < 1 else 0))) for i in range(9)]
        for i in range(9): bm.faces.new((R[i], R[(i + 1) % 9], sp))
        obj(bm, mm, (x, y, z + (.03 * h if a < 1 else 0)), scale=1 if a == 1 else 1.02)
def fels(x, y, r, m='#59636f', z=0): ball(m, (x, y, z), r, 2, (1, 1, U(.6, .9)), .14, (U(0, 3), U(0, 3), 0))
def boden(m, b=90, z=0): box(m, (0, 20, z - .05), (b, 90, .1), bevel=0)
def wolke(x, y, z, s, m='#ffffff'):
    for i in range(6): ball(mat(m, 1), (x + (i - 2.5) * s * .55, y + U(-.2, .2), z + U(-.1, .2) * s), s * U(.45, .8), 3)

def standard():
    reset('#070a26', '#1c1560', .4); boden(mat('#141046', .12, .3)); K = {}
    for i in range(4): rohr(mat(['#ffc93c', '#ff4fa0', '#6a6cff', '#3fd6ff'][i], .3, 0, [5, 3, 3.4, 2.6][i]), [(x, 9 + i * .7, z) for x, z in ring(60, 6.6 + i * 1.05, 0, math.pi)], .1)
    for i in range(-9, 10):
        for k in range(6): box(mat(['#1d1a6b', '#241f7e', '#2c2694', '#3a2fb8'][(i * 7 + k * 5) % 4], .35, .1, [0, 0, .15, .5][(i * 7 + k * 5) % 4]), (i * 2.1, 14, k * 1.75 + .9), (2, .2, 1.65))
    for r, h in ((5, .25), (3.7, .5), (2.5, .75)): cyl(mat('#241c78', .25, .2), (0, 5.5, 0), r, h, seg=96, bevel=.05); rohr(mat('#5fd0ff' if r > 4 else '#ffc93c', .3, 0, 6), [(x, y + 5.5, h - .05) for x, y in ring(96, r + .02)], .035)
    for z in (8.6, 9.4):
        for y in (3, 3.7): rohr(mat('#9aa4d8', .3, .9), [(-16, y, z), (16, y, z)], .06)
    for i in range(-16, 16): rohr(mat('#9aa4d8', .3, .9), [(i, 3, 8.6 if i % 2 else 9.4), (i + 1, 3, 9.4 if i % 2 else 8.6)], .035)
    for i, (x, c) in enumerate(zip((-9, -6, -3, 3, 6, 9), ('#ffc93c', '#5b7cff', '#ff5fa2', '#42d9ff', '#ffc93c', '#8f6bff'))): cyl('#20244a', (x, 3, 7.95), .28, .6, .2); ball(mat(c, .3, 0, 12), (x, 2.95, 7.9), .2, 3); strahl(c, (x, 3, 7.8), (x * .45 + (1 if i % 2 else -1), 6, 0), 1.3, 1.3); licht('SPOT', (x, 3, 7.7), 500, c, (x * .45, 6, 0), .5, 30)
    for s in (-1, 1):
        for k in range(3): box('#15123f', (s * 10.2, 6, 1 + k * 1.75), (2, 1.5, 1.65)); cyl(mat('#0b0a20', .5), (s * 10.2, 5.24, 1 + k * 1.75), .6, .05, rot=(math.pi / 2, 0, 0)); rohr(mat('#6a6cff', .3, 0, 4), [(s * 10.2 + x, 5.2, 1 + k * 1.75 + z) for x, z in ring(32, .64)], .03)
    for i in range(46): x = -13 + i * .58; ball(mat('#06061c', .9), (x, -7.2 + (i % 2) * .7, .42 + (i * 37 % 10) * .02), .3, 3); ball(mat('#06061c', .9), (x, -7.2 + (i % 2) * .7, -.15), .44, 3)
    licht('AREA', (0, -4, 9), 260, '#a9b0ff', (0, 6, 1), 6); return dict(hell=0.45)
def weihnachten():
    reset('#061630', '#1e4a78', .55); gelaende(mat('#dfeeff', .85), 80, 60, lambda x, y: .28 * S(x * .5) * C(y * .4) + max(0, y - 8) * .06 + abs(x) * .03, loc=(0, 14, -.12))
    for x, y, d, w in ((-8.2, 4, .35, '#a8483e'), (-5.6, 9.5, .15, '#c98a4a'), (8.4, 4.4, -.35, '#3f6d8c'), (5.9, 9.8, -.2, '#9c4a58'), (-11.5, 10, .3, '#6f8a5c'), (11.8, 10.5, -.3, '#b8763c')): haus(x, y, 2.9, 2.1, w, dreh=d)
    for x, y, h in ((-11, 1, 4), (-3.4, 13, 4), (3.4, 14, 4.4), (11.2, .6, 4.2), (-8, 14, 5), (8.6, 15, 5), (-14, 6, 6), (14, 6, 6), (0, 19, 5)): tanne(x, y, h)
    tanne(0, 8.5, 6.2, '#17633d', False)
    for i in range(90): t = i / 90; r = 2.15 * (1 - t) + .1; a = t * 38; ball(mat(['#ff4a4a', '#ffc93c', '#5aa9ff', '#ffffff'][i % 4], .3, 0, 6), (r * C(a), 8.5 + r * S(a), .9 + t * 5.2), .085, 2)
    platte(mat('#ffd34d', .3, .2, 7), [((.62 if i % 2 == 0 else .26) * S(i * TAU / 10), (.62 if i % 2 == 0 else .26) * C(i * TAU / 10)) for i in range(10)], (0, 8.4, 6.75), .14)
    for x, y, s, a, b in ((-1.5, 6.2, .8, '#d8344a', '#ffd34d'), (-.4, 5.7, .55, '#2f7de0', '#ffffff'), (.7, 5.9, .75, '#22995a', '#ffd34d'), (1.7, 6.5, .6, '#8b4fd8', '#ffc0e0')): geschenk(x, y, s, a, b, d=U(-.5, .5))
    lichter([(-10, 0, 5.4), (-4.6, 5, 4.8), (0, 6, 5.5), (4.6, 5, 4.8), (10, 0, 5.4)], r=.1); ball(mat('#fff6d8', .8, 0, 3.4), (7.5, 40, 17), 1.9)
    for x, y in ((-4.2, 3), (4.2, 3)): cyl('#20242c', (x, y, 0), .08, 2.6); box(mat('#ffcf6b', .4, 0, 14), (x, y, 2.8), (.32, .32, .45)); cone('#20242c', (x, y, 3), .34, .28, 4); licht('POINT', (x, y - .4, 2.8), 130, '#ffb75a', size=.3)
    for x in (-6.7, 6.7): ball(mat('#f4faff', .9), (x, 1, .55), .7); ball(mat('#f4faff', .9), (x, 1, 1.5), .5); ball(mat('#f4faff', .9), (x, 1, 2.2), .36); cone('#f07a1c', (x, .68, 2.2), .07, .45, 12, rot=(math.pi / 2, 0, 0)); cyl('#1a1a22', (x, 1, 2.45), .42, .06); cyl('#1a1a22', (x, 1, 2.45), .28, .5); [ball('#111118', (x + q * .13, .68, 2.32), .045, 2) for q in (-1, 1)]; [ball('#111118', (x, .5 + k * .06, 1.35 + k * .2), .05, 2) for k in range(2)]
    licht('SUN', (-6, -8, 14), 1.1, '#9fc4ff', (2, 8, 0), 2); licht('POINT', (0, 5, 4), 260, '#ffb45a', size=1); return dict(hell=0.6)
def winter():
    reset('#1460c0', '#a8dcff', .9); gelaende(mat('#e8f4ff', .8), 90, 70, lambda x, y: .5 * S(x * .35 + 1) * C(y * .3) + abs(x) * .06, loc=(0, 16, -.7))
    for x, y, r, h in ((-17, 34, 11, 15), (-4, 42, 12, 17), (9, 38, 10, 13), (21, 34, 12, 16), (-28, 38, 12, 14), (31, 40, 12, 14)): berg(x, y, r, h)
    for i in range(34): x = U(-20, 20); y = U(3, 24); (abs(x) > 4.6 + y * .12) and tanne(x, y, U(2.6, 5), '#2b6d62')
    cyl(mat('#8fd0ee', .06, .1), (0, 6, -.2), 5, .1, seg=80, scale=(1, .62, 1)); haus(-6.4, 7, 2.8, 2, '#7a4a33', dreh=.35, z=-.35); licht('SUN', (9, -8, 12), 2.8, '#ffe2bd', (0, 8, 0), 1.5)
    for x in (-9, 3, 12): wolke(x, 30, 14 + U(-1, 1), 1.6)
    return dict(hell=.75)
def burg(m='#9c8b78', d='#8a3340', y=13, z=.8):
    for x, h, r in ((-5, 5.4, 1.1), (5, 5.4, 1.1), (-2.1, 7.6, 1), (2.1, 7.6, 1), (0, 10, 1.25)): turm(x, y + (2 if x == 0 else 0), r, h, m, d, z)
    for s in (-1, 1): box(m, (s * 3.6, y, z + 1.8), (3, .9, 3.6)); [box(m, (s * 3.6 + k * .62, y - .3, z + 3.8), (.36, .4, .5)) for k in range(-2, 3)]
    box(m, (0, y, z + 2.4), (3.4, 1.2, 4.8)); [box(m, (k * .62, y - .4, z + 5), (.36, .4, .5)) for k in range(-2, 3)]; platte(mat('#2a160c', .9), [(-.85, 0), (.85, 0), (.85, 1.6)] + [(.85 * C(a), 1.6 + .85 * S(a)) for a in [math.pi * i / 10 for i in range(1, 10)]] + [(-.85, 1.6)], (0, y - .72, z), .1)
def banner(x, y, z, c, h=2.6, b=1.1): platte(mat(c, .8), [(-b / 2, h), (b / 2, h), (b / 2, 0), (0, h * .16), (-b / 2, 0)], (x, y, z), .05); platte(G, [(-b * .22, 0), (b * .22, 0), (b * .3, b * .34), (b * .12, b * .16), (0, b * .42), (-b * .12, b * .16), (-b * .3, b * .34)], (x, y - .04, z + h * .52), .05); rohr(G, [(x - b * .6, y, z + h), (x + b * .6, y, z + h)], .05)
def fackel(x, y, z, w=160): cyl('#3a2416', (x, y, z), .06, .7, .1); cone(mat('#ff9a2a', .5, 0, 16), (x, y, z + .68), .17, .55, 12); cone(mat('#ffe08a', .5, 0, 26), (x, y - .03, z + .7), .09, .33, 12); licht('POINT', (x, y - .5, z + 1), w, '#ff9a40', size=.25)
def mittelalter():
    reset('#4a3a78', '#f08a4a', .8); gelaende('#4c5a2c', 80, 60, lambda x, y: .35 * S(x * .4) * C(y * .3) + max(0, y - 7) * .1 + abs(x) * .04, loc=(0, 14, -.4)); burg()
    for x, d, w in ((-8.4, .4, '#c9a878'), (8.6, -.4, '#c09a6a'), (-11.4, .5, '#b89066'), (12, -.4, '#c9a878')): haus(x, 5 if abs(x) < 10 else 9, 2.7, 2, w, '#7a4428', d)
    for s in (-1, 1): fackel(s * 3.6, 4, .9); cyl('#5a3a22', (s * 3.6, 4, 0), .08, 1); banner(s * 5.9, 3, 1.5, '#8a2f3a'); cyl('#5a3a22', (s * 5.9, 3.1, 0), .07, 4.3)
    for i in range(26): x = U(-22, 22); (abs(x) > 8) and tanne(x, U(11, 26), U(2.6, 4.6), '#3b5a2c', False, .8)
    for i in range(9): box('#7d7164', (S(i) * .5, -3 + i * 1.7, .02 + max(0, i - 6) * .1), (1.7, .9, .12), (0, 0, U(-.2, .2)))
    ball(mat('#ffcf7a', .8, 0, 5), (-9, 46, 9), 2.4); licht('SUN', (-9, 16, 5), 2.4, '#ff9a4a', (2, 0, 0), 2); licht('AREA', (0, -8, 9), 900, '#ffe0c0', (0, 8, 2), 8); return dict(hell=1.35)
def krone(loc, s=1, m=None):
    m = m or G; o = []
    o.append(drehe(m, [(1, 0), (1.06, .04), (1.06, .26), (1, .3), (.94, .26), (.94, .04), (1, 0)], loc, scale=s))
    for i in range(8):
        a = i * TAU / 8; p = [(-.36, 0), (.36, 0), (.3, .35), (0, .95 if i % 2 == 0 else .68), (-.3, .35)]; o.append(platte(m, p, (loc[0] + s * 1.03 * C(a), loc[1] + s * 1.03 * S(a), loc[2] + s * .2), .07, (0, 0, a + math.pi / 2), s, .02)); o.append(ball(m, (loc[0] + s * C(a), loc[1] + s * S(a), loc[2] + s * (1.2 if i % 2 == 0 else .94)), s * .1, 3))
        o.append(ball(mat(['#e0263c', '#2f7de0', '#22a55a'][i % 3], .08, 0, .5, 1, 1), (loc[0] + s * 1.06 * C(a), loc[1] + s * 1.06 * S(a), loc[2] + s * .15), s * .085, 3))
    return o
def koenigreich():
    reset('#16040f', '#4a1028', .35); boden(mat('#3a0e20', .16, .1)); wand = '#6a2038'
    for i in range(-8, 9): box(mat('#4d1428' if i % 2 else '#571730', .7), (i * 2.2, 13, 15), (2.1, .3, 30))
    for x in (-9.4, -6.6, 6.6, 9.4): y = 3 if abs(x) > 8 else 8; [drehe(mat('#e2cba6', .4), [(.62, 0), (.62, .3), (.45, .5), (.4, 6.8), (.55, 7.1), (.7, 7.4), (.7, 7.8)], (x, y, 0), 40)]; [rohr(G, [(x + a, y + b, z) for a, b in ring(40, .47)], .05) for z in (.62, 6.85)]
    for r, h in ((4.4, .3), (3.5, .6), (2.6, .9)): cyl(mat('#7a2346', .3), (0, 9, 0), r, h, seg=80, bevel=.04); rohr(G, [(x, y + 9, h) for x, y in ring(80, r)], .045)
    box(mat('#a81c30', .8), (0, 1.5, .02), (2.4, 12, .06)); [box(G, (s * 1.22, 1.5, .03), (.1, 12, .07)) for s in (-1, 1)]
    box(mat('#a81c30', .6), (0, 9.3, 1.75), (1.6, 1.3, .5), bevel=.14); platte(mat('#a81c30', .6), [(-.85, 0), (.85, 0), (.85, 2.6)] + [(.85 * C(a), 2.6 + .7 * S(a)) for a in [math.pi * i / 12 for i in range(1, 12)]] + [(-.85, 2.6)], (0, 9.8, 1.7), .3); rohr(G, [(-.9, 9.75, .9), (-.9, 9.75, 4.3)] + [(-.9 * C(a), 9.75, 4.3 + .76 * S(a)) for a in [math.pi * i / 16 for i in range(17)]] + [(.9, 9.75, .9)], .1)
    for s in (-1, 1): box(G, (s * .95, 9.2, 2.35), (.24, 1.4, .16)); box(G, (s * .95, 8.6, 1.6), (.18, .18, 1.5)); ball(G, (s * .95, 8.5, 2.5), .2); banner(s * 3.9, 12.7, 4, '#a81c30', 4, 1.7); fackel(s * 5, 11.6, 3.2, 190)
    krone((0, 9.75, 5.25), .62)
    for x in (-3, 3): rohr(G, [(x, 6, 24), (x, 6, 7)], .03); rohr(G, [(x + a, 6 + b, 6.9) for a, b in ring(40, 1)], .05); [(cyl('#fff4dc', (x + a, 6 + b, 6.95), .05, .25), ball(mat('#ffcf7a', .5, 0, 26), (x + a, 6 + b, 7.3), .08, 2)) for a, b in ring(10, 1)[:-1]]; licht('POINT', (x, 5.6, 6.5), 260, '#ffb45a', size=.6)
    licht('AREA', (0, -5, 9), 1100, '#ffdcc8', (0, 8, 2), 7); return dict(hell=1.6)
def _planet(loc, r, a, b, st=False, ringe=None):
    o = ball(None, loc, r, 5, rot=(.35, .3, 0)); m = bpy.data.materials.new('p'); m.use_nodes = True; n = m.node_tree; bs = n.nodes['Principled BSDF']; tc = n.nodes.new('ShaderNodeTexCoord'); rp = n.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = hexc(a); rp.color_ramp.elements[1].color = hexc(b)
    if st: w = n.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = .9 / r; w.inputs['Distortion'].default_value = 2.5
    else: w = n.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 1.7 / r; w.inputs['Detail'].default_value = 6; rp.color_ramp.elements[0].position = .44; rp.color_ramp.elements[1].position = .56
    n.links.new(tc.outputs['Object'], w.inputs['Vector']); n.links.new(w.outputs[0], rp.inputs[0]); n.links.new(rp.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .7; o.data.materials.append(m)
    if ringe:
        for i, (q, c) in enumerate(((1.4, '#d9b98a'), (1.62, '#a8845c'), (1.86, '#f0dcb4'), (2.08, '#8a6a50'))): drehe(mat(c, .8), [(r * q, 0), (r * (q + .19), 0), (r * (q + .19), .03), (r * q, .03), (r * q, 0)], loc, 96, rot=(.42, .32, 0))
def rakete(loc, s, rot):
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = loc; e.rotation_euler = rot; e.scale = (s,) * 3; w = mat('#f2f4ff', .25); r = mat('#e0364a', .3)
    P = [drehe(w, [(0, 0), (.5, 0), (.72, .9), (.74, 1.7), (.6, 2.7), (.42, 3.2)], seg=48), drehe(r, [(.43, 3.18), (.2, 3.8), (0, 4.15)], seg=48), cyl('#4a5070', (0, 0, -.3), .5, .32, .36), cone(mat('#ffb02e', .5, 0, 16), (0, 0, -.3), .34, 1.7, 20, rot=(math.pi, 0, 0)), cone(mat('#fff0b0', .5, 0, 26), (0, 0, -.3), .2, .9, 20, rot=(math.pi, 0, 0)), ball(mat('#59c8ff', .05, 0, 1.4), (0, -.62, 2.1), .27), cyl(G, (0, -.55, 2.1), .34, .14, rot=(math.pi / 2, 0, 0))]
    P += [platte(r, [(.6, 1.1), (1.3, 0), (1.3, -.55), (.48, .05)], (0, 0, 0), .1, (0, 0, a)) for a in (0, TAU / 3, 2 * TAU / 3)]
    for p in P: p.parent = e
def weltraum():
    reset('#03030f', '#120a34', .5)
    for i in range(420): a = Vector((U(-46, 46), 60, U(-20, 75))); ball(mat(['#ffffff', '#bcd0ff', '#ffe2b0'][i % 3], .5, 0, U(3, 9) if i % 9 else 26), a, U(.03, .09) if i % 9 else .15, 1)
    _planet((-11.5, 17, 7.4), 3.3, '#c9772e', '#f1c98c', True, True); _planet((12, 20, 9), 2.7, '#1d5fc0', '#3a9d5a'); _planet((8.2, 10, 1.6), .8, '#8a8fa8', '#c8ccdc'); _planet((-6.4, 26, 1.6), 1.1, '#a03ad0', '#ff7ab8', True)
    gelaende(mat('#6a5fb0', .95), 70, 40, lambda x, y: .35 * S(x * .6) * C(y * .5) - ((x * x) + (y - 3) ** 2) * .008, loc=(0, 3, -1.2))
    for i in range(12): x, y = U(-13, 13), U(-3, 9); r = U(.3, 1); rohr(mat('#7b70c4', .95), [(x + a, y + b, -1.05 - (x * x + (y - 3) ** 2) * .008) for a, b in ring(24, r)], r * .16)
    rakete((5.4, 7, 5), .62, (.1, .62, .2)); fels(-8, 1, .8, '#5a50a0', -.9); fels(9, 0, 1.1, '#5a50a0', -1.2); licht('SUN', (-10, -9, 9), 3.6, '#fff0dc', (0, 10, 2), .5); licht('AREA', (14, 2, 6), 900, '#7a5cff', (0, 8, 1), 6); return dict(hell=0.6)
def schule():
    reset('#2a4a40', '#7fb09a', .5); boden(mat('#a87443', .4)); box('#d9e6d2', (0, 12, 15), (44, .3, 32)); [box(mat('#935f34', .45), (i * 1.5, 3, .005), (.03, 34, .02), bevel=0) for i in range(-14, 15)]
    box(mat('#1f5a42', .9), (0, 11.7, 4.7), (11.5, .1, 5.2)); [box('#9a6a3c', p, s) for p, s in (((0, 11.6, 7.4), (12.1, .3, .28)), ((0, 11.6, 2), (12.1, .5, .28)), ((-5.9, 11.6, 4.7), (.28, .3, 5.6)), ((5.9, 11.6, 4.7), (.28, .3, 5.6)))]
    k = mat('#e9f3ea', .9, 0, .5); rohr(k, [(-4.6 + x, 11.6, 5.8 + z) for x, z in ring(30, .6)], .025); rohr(k, [(3.4, 11.6, 3.3), (5, 11.6, 3.3), (3.4, 11.6, 4.6)], .025, True); rohr(k, [(-4.9 + i * .1, 11.6, 3.5 + .4 * S(i * .55)) for i in range(18)], .025); rohr(k, [(3.4, 11.6, 6), (4.9, 11.6, 6), (4.9, 11.6, 6.8), (3.4, 11.6, 6.8)], .025, True)
    for x, y in ((-7.4, 3.2), (7.4, 3.2), (-9.5, 7), (9.5, 7)):
        box('#c98f55', (x, y, 1.5), (2.8, 1.5, .14)); [rohr('#4b5a66', [(x + a, y + b, 0), (x + a, y + b, 1.45)], .05) for a in (-1.2, 1.2) for b in (-.55, .55)]
        for i in range(3): box(['#d8433c', '#2f7de0', '#e0a92e'][i], (x - .5, y, 1.66 + i * .2), (1, .75, .18), (0, 0, i * .2 - .1))
        cyl('#e8ecf0', (x + .8, y - .2, 1.57), .16, .4); [cyl(['#e0364a', '#2fa55a', '#f2b51d'][i], (x + .8 + (i - 1) * .07, y - .2, 1.6), .03, .8, rot=(.12 * (i - 1), .1, 0)) for i in range(3)]
    cyl('#7a4a28', (-10.2, 9.4, 1.57), .3, .1); rohr(G, [(-10.2 + .85 * C(a), 9.4, 2.75 + .85 * S(a)) for a in [math.pi * (1.5 + i / 20) for i in range(21)]], .04); _planet((-10.2, 9.4, 2.75), .72, '#2f7de0', '#3fae5a')
    for x in (-10.5, 10.5): box(mat('#cfeeff', .3, 0, 2.4), (x, 11.8, 6), (3.4, .1, 3.8)); [box('#f4f6f0', (x + a, 11.7, 6), (b, .16, c)) for a, b, c in ((0, .14, 3.8), (-1.75, .2, 4.1), (1.75, .2, 4.1))]; box('#f4f6f0', (x, 11.7, 6), (3.6, .16, .14))
    licht('AREA', (-7, -2, 10), 900, '#fff0d8', (0, 8, 2), 5); licht('AREA', (9, 0, 9), 380, '#d8ecff', (0, 8, 2), 5); return dict(hell=0.9)
def ballon(x, y, z, c, s=1): ball(mat(c, .12, 0, 0, 1, 1), (x, y, z), .72 * s, 4, (1, 1, 1.2)); cone(mat(c, .3), (x, y, z - .98 * s), .11 * s, .16 * s, 12); rohr('#f0e4f0', [(x + .09 * S(t * .9), y, z - .95 * s - t * .24) for t in range(14)], .012)
def geburtstag():
    reset('#3a0c3a', '#c04a86', .55); boden(mat('#8a2a68', .3)); F = ['#ff4f7a', '#ffc93c', '#4fc3ff', '#7ae08a', '#b37aff', '#ff914d']
    box(mat('#7a2560', .8), (0, 14, 15), (50, .2, 32))
    for i in range(34): s = -1 if i % 2 else 1; x = s * U(4.6, 13); ballon(x, U(3, 12), U(2.6, 8.6), F[i % 6], U(.8, 1.15))
    for r, h, z, c in ((2.3, 1.2, 1.2, '#fff0f6'), (1.65, 1, 2.4, '#ff9ac0'), (1, .9, 3.4, '#fff0f6')):
        cyl(mat(c, .45), (0, 8, z), r, h, seg=64, bevel=.1); [ball(mat('#ff5f96' if c != '#ff9ac0' else '#ffffff', .4), (r * C(a), 8 + r * S(a), z + h), .15, 3) for a in [i * TAU / int(r * 13) for i in range(int(r * 13))]]
    for i in range(6): a = i * TAU / 6; x, y = .6 * C(a), 8 + .6 * S(a); cyl(F[i], (x, y, 4.3), .06, .6); cone(mat('#ffd26a', .5, 0, 22), (x, y, 4.92), .06, .24, 10)
    cyl(mat('#e9d6f4', .2, .4), (0, 8, 1.1), 2.9, .1, seg=64); cyl(mat('#c04a86', .5), (0, 8, 0), 1.3, 1.1, .8); licht('POINT', (0, 6.6, 5.6), 160, '#ffc070', size=.6)
    for x, y, s, a, b in ((-4.6, 4, 1.2, '#4fc3ff', '#ffffff'), (-6, 5, 1.5, '#ffc93c', '#ff4f7a'), (4.7, 4, 1.3, '#7ae08a', '#ffffff'), (6.1, 5, 1.5, '#b37aff', '#ffc93c'), (-3.4, 5.4, .8, '#ff4f7a', '#ffc93c'), (3.4, 5.5, .8, '#ff914d', '#ffffff')): geschenk(x, y, s, a, b, d=U(-.5, .5))
    for r in range(2):
        P = [(-13 + i * 6.5, 11 - r * 4, 8.6 - r * .2) for i in range(5)]
        for a, b in zip(P, P[1:]):
            for i in range(8): t = (i + .5) / 8; z = a[2] - 3.4 * t * (1 - t); platte(F[(i + r) % 6], [(-.3, 0), (.3, 0), (0, -.62)], (a[0] + (b[0] - a[0]) * t, a[1], z), .04)
    for i in range(130): box(F[i % 6], (U(-11, 11), U(-5, 11), .04), (.17, .09, .02), (0, U(-.3, .3), U(0, 3)), bevel=0)
    licht('AREA', (0, -5, 10), 900, '#ffe0f0', (0, 8, 2), 7); return dict(hell=0.7)
def kuerbis(x, y, s, gesicht=True, d=0):
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = (x, y, 0); e.scale = (s,) * 3; e.rotation_euler = (0, 0, d); P = [ball(mat('#e06a14', .4), (.42 * C(a), .42 * S(a), .72), .66, 4, (1, 1, 1.1)) for a in [i * TAU / 9 for i in range(9)]] + [cyl('#4d6a2a', (0, 0, 1.35), .11, .4, .07, rot=(.2, .1, 0))]
    if gesicht:
        g = mat('#ffc23a', .5, 0, 15); P += [platte(g, p, (0, -1.13, 0), .1) for p in ([(-.52, .82), (-.16, .82), (-.32, 1.12)], [(.52, .82), (.16, .82), (.32, 1.12)], [(-.08, .66), (.08, .66), (0, .8)], [(-.56, .5), (-.36, .4), (-.28, .5), (-.14, .36), (0, .48), (.14, .36), (.28, .5), (.36, .4), (.56, .5), (.3, .2), (-.3, .2)])]
    for p in P: p.parent = e
def halloween():
    reset('#0a0618', '#5a2a5a', .5); gelaende('#2a2030', 80, 60, lambda x, y: .3 * S(x * .5) * C(y * .4) + max(0, y - 8) * .09, loc=(0, 14, -.35)); ball(mat('#ffd98a', .9, 0, 2.6), (6, 44, 14), 4.4, 5)
    m = '#1b1426'; box(m, (0, 17, 4), (4.4, 3, 6)); platte(m, [(-2.8, 0), (2.8, 0), (0, 3)], (0, 15.4, 7), 3.2); turm(-2.9, 16.4, .9, 7.4, m, '#120d1c', .6); turm(3, 16.6, 1, 5.6, m, '#120d1c', .6); [box(mat('#ffa52a', .5, 0, 8), (x, 15.45, z), (.6, .1, .9)) for x in (-1.1, 1.1) for z in (3.4, 5.6)]; box(mat('#ffa52a', .5, 0, 5), (0, 15.45, 1.9), (.8, .1, 1.5))
    for x, y, s, d in ((-7.4, 2.4, 1.45, .3), (-5, 3.8, .95, .2), (-9.6, 4.6, 1.1, .5), (7.5, 2.6, 1.4, -.3), (5.2, 4, .9, -.2), (9.8, 4.6, 1.15, -.5)): kuerbis(x, y, s, True, d); licht('POINT', (x, y - 2, 1), 60, '#ff8a1e', size=.4)
    def ast(p, r, l, t):
        if not t: return
        q = p + r * l; rohr('#120d18', [p, p.lerp(q, .5) + Vector((U(-.1, .1), 0, U(-.1, .1))), q], .05 * t ** 1.4, res=2); [ast(q, (r + Vector((U(-.8, .8), U(-.4, .4), U(-.1, .5)))).normalized(), l * .74, t - 1) for _ in range(2 if t < 4 else 3)]
    for x in (-10.5, 10.8, -7.5, 8): ast(Vector((x, 7 if abs(x) > 9 else 13, 0)), Vector((-x * .02, 0, 1)), 2.2, 5)
    for x, y in ((-3.6, 7), (3.4, 7.4), (-5.6, 9.6), (5.6, 10)): platte('#6d6a7c', [(-.45, 0), (.45, 0), (.45, .9)] + [(.45 * C(a), .9 + .45 * S(a)) for a in [math.pi * i / 8 for i in range(1, 8)]] + [(-.45, .9)], (x, y, 0), .22, (U(-.1, .1), U(-.12, .12), 0), bevel=.03)
    licht('SUN', (7, 20, 12), 1.5, '#b48aff', (0, 0, 0), 2); licht('AREA', (0, -7, 9), 330, '#b07aff', (0, 8, 2), 7); return dict(hell=0.9)
def palme(x, y, h, n=9, z=0, d=.12):
    P = [(x + d * h * (t / 10) ** 2, y, z + h * t / 10) for t in range(11)]; [cyl('#8a5f38', p, .2 - .008 * i, h / 10 + .05, .16 - .008 * i, 12) for i, p in enumerate(P[:-1])]; k = P[-1]
    for i in range(n):
        a = i * TAU / n + U(-.2, .2); L = U(1.7, 2.3); bm = bmesh.new(); V = []
        for s in range(9): t = s / 8; w = .42 * S(math.pi * min(1, t * .92 + .08)); V.append([bm.verts.new((t * L, q * w, .5 * S(t * 2.4) - 1.3 * t * t - abs(q) * .16)) for q in (-1, 0, 1)])
        for A, B in zip(V, V[1:]): bm.faces.new((A[0], B[0], B[1], A[1])); bm.faces.new((A[1], B[1], B[2], A[2]))
        obj(bm, ['#2f8a3c', '#3fa04a', '#277a3a'][i % 3], k, (0, 0, a))
    [ball('#5a3820', (k[0] + .22 * C(a), k[1] + .22 * S(a), k[2] - .15), .17, 3) for a in (0, 2, 4)]
def sommer():
    reset('#0a5cc0', '#8fdcf4', 1); box(mat('#0fa0b8', .12, 0), (0, 34, -.12), (140, 60, .1), bevel=0); gelaende(mat('#ecc887', .95), 60, 44, lambda x, y: .5 - max(0, y + 1) * .16 + .08 * S(x * 1.3) * C(y), loc=(0, -14, -.1)); ball(mat('#fff0c0', .5, 0, 7), (0, 58, 9), 3.6)
    for x, y, h, d in ((-9.4, 2, 5.6, .12), (-11.6, 4, 6.8, .1), (9.6, 2, 5.8, -.12), (11.8, 4.4, 7, -.1)): palme(x, y, h, z=.1, d=d)
    cyl('#f4f4f4', (6.2, -.6, .3), .05, 3); [platte(['#e8455a', '#fff6e8'][i % 2], [(0, .75), (1.9 * S(-.2), 0), (1.9 * S(.2), 0)], (6.2, -.6, 2.6), .03, (0, 0, 0)) for i in range(0)]
    for i in range(10): bm = bmesh.new(); a, b = i * TAU / 10, (i + 1) * TAU / 10; bm.faces.new([bm.verts.new(v) for v in ((0, 0, .8), (1.9 * C(a), 1.9 * S(a), 0), (1.9 * C(b), 1.9 * S(b), 0))]); obj(bm, ['#e8455a', '#fff6e8'][i % 2], (6.2, -.6, 2.7), (.14, -.16, 0))
    ball(mat('#ffffff', .3), (-5.6, -2.2, .85), .5); [platte(['#e8455a', '#2f7de0', '#f2b51d'][i], [(0, 0)] + [(.52 * C(a), .52 * S(a)) for a in [i * TAU / 3 + k * .1 for k in range(9)]], (-5.6, -2.72, .85), .06) for i in range(3)]
    for x, y, s in ((-4, 26, 1), (13, 34, 1.3)): platte('#7a4a2c', [(-1.4 * s, .5 * s), (1.4 * s, .5 * s), (1 * s, 0), (-1 * s, 0)], (x, y, 0), .7); platte('#ffffff', [(.05, .6 * s), (1.3 * s, .7 * s), (.05, 3.4 * s)], (x, y + .3, 0), .04); platte('#ffcf5a', [(-.1, .6 * s), (-1 * s, .7 * s), (-.1, 2.8 * s)], (x, y + .3, 0), .04)
    [fels(x, y, r, '#7d7468', 0) for x, y, r in ((-16, 20, 3), (-13, 22, 1.8), (18, 24, 3.4))]; [wolke(x, 50, z, 1.7) for x, z in ((-20, 15), (-8, 19), (14, 17), (26, 14))]; licht('SUN', (-5, -8, 11), 3.1, '#fff0d0', (0, 5, 0), 1.2); return dict(hell=.8, cam=(0, -14, 3.6), ziel=(0, 0, 3.2))
def blatt(x, y, z, L, a, neig, m):
    bm = bmesh.new(); V = []
    for s in range(11): t = s / 10; w = L * .24 * S(math.pi * t ** .8); V.append([bm.verts.new((t * L, q * w, L * (neig * t - .75 * t * t) - abs(q) * w * .25)) for q in (-1, 0, 1)])
    for A, B in zip(V, V[1:]): bm.faces.new((A[0], B[0], B[1], A[1])); bm.faces.new((A[1], B[1], B[2], A[2]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); obj(bm, m, (x, y, z), (0, 0, a), smooth=True)
def dschungel():
    reset('#062012', '#7fc070', .55); gelaende('#2c5a2a', 70, 60, lambda x, y: .4 * S(x * .5) * C(y * .4) + abs(x) * .05, loc=(0, 14, -.42)); N = ['#1f7a3a', '#2f9a48', '#176030', '#4aae3f']
    for x, y, r in ((-10, 3, .8), (10.4, 3.4, .85), (-7, 9, .6), (7.3, 10, .65), (-13, 9, 1), (13.4, 10, 1), (-3.8, 17, .6), (4.6, 18, .6)):
        cyl('#5a4028', (x, y, -.3), r, 13, r * .7, 14); [ball(N[i % 4], (x + U(-2.4, 2.4), y + U(-1, 1.5), 9 + U(-1.6, 1.6)), U(1.1, 1.9), 2, jit=.1) for i in range(8)]
        for k in range(3): a = U(0, 6); rohr('#3a6a2c', [(x + (r * 1.05) * C(a + t * .5), y + r * 1.05 * S(a + t * .5) - .02, t * .6) for t in range(18)], .05)
    for i in range(26): s = -1 if i % 2 else 1; x, y = s * U(5, 12), U(-1.5, 10); [blatt(x, y, 0, U(1.4, 2.7), a * TAU / 6 + U(-.3, .3), U(1.1, 1.7), N[(i + a) % 4]) for a in range(6)]
    for i in range(7): x = -9 + i * 3; rohr('#2d5a26', [(x + 1.5 * t / 10, 1 + (i % 3), 9 - 6 * (t / 10) * (1 - t / 10) * U(1, 1.02)) for t in range(21)], .05)
    box(mat('#58b8c8', .35, 0), (0, 13, -.02), (3.2, 40, .06), (0, 0, .02)); [box(mat(['#bfeaf4', '#8fd4e4'][i % 2], .6, 0, .5), (-1.2 + i * .3, 24.6 + (i % 3) * .12, 2.8), (.3, .3, 6.2)) for i in range(9)]; [fels(x, y, r, '#54605a', .1) for x, y, r in ((-2.3, 6, .6), (2.4, 8, .8), (-2.4, 12, .9), (2.3, 3.4, .5), (-2.6, 24, 2.4), (2.8, 24, 2.6), (0, 28.5, 3.6), (-3.6, 25.5, 3.4), (3.8, 25.8, 3.6))]
    for i in range(12): s = -1 if i % 2 else 1; ball(mat(['#ff5fa2', '#ffc93c', '#ff7a3c'][i % 3], .5, 0, .6), (s * U(4.4, 9), U(0, 6), U(.7, 1.5)), .2, 2)
    strahl('#fff6c0', (-6, 14, 13), (1, 6, 0), 1.6, .9); strahl('#fff6c0', (2, 16, 13), (4, 7, 0), 1.2, .7); licht('SUN', (-7, 4, 14), 3, '#fff2b8', (2, 8, 0), 2); licht('AREA', (0, -8, 8), 700, '#d8ffc0', (0, 8, 2), 8); return dict(hell=0.7)
def unterwasser():
    reset('#0f86a8', '#032438', .55); gelaende(mat('#c9b27a', .95), 70, 60, lambda x, y: .45 * S(x * .5 + y * .2) * C(y * .4) + abs(x) * .05, loc=(0, 14, -.12)); F = ['#ff5f7a', '#ff9a3c', '#b36bff', '#ffd24a', '#ff7ac8']
    for i in range(20):
        s = -1 if i % 2 else 1; x, y = s * U(4.4, 11), U(0, 11); c = F[i % 5]; k = i % 4
        if k == 0: [rohr(c, [(x + a * t * .16, y + b * t * .1, t * .24) for t in range(int(U(5, 9)))], .1) for a, b in [(U(-1, 1), U(-1, 1)) for _ in range(9)]]
        elif k == 1: [cyl(c, (x + U(-.5, .5), y + U(-.4, .4), 0), .16, U(.8, 1.9), .24, 16) for _ in range(6)]
        elif k == 2: ball(c, (x, y, .3), U(.6, 1), 4, (1, 1, .75))
        else: [ball(c, (x + U(-.6, .6), y + U(-.4, .4), U(.3, 1.3)), U(.25, .42), 3) for _ in range(8)]
    for i in range(26): s = -1 if i % 2 else 1; x, y = s * U(5, 13), U(3, 14); H = U(3, 6.5); rohr(['#2f9a5a', '#1f7a4a'][i % 2], [(x + .35 * S(t * .55 + i), y, H * t / 14) for t in range(15)], .08)
    def fisch(x, y, z, s, a, b, d=1):
        ball(mat(a, .3), (x, y, z), .5 * s, 4, (1.35, .5, .9)); [ball(mat(b, .3), (x + q * s * d, y, z), .47 * s, 3, (.16, .54, .92 - abs(q) * .5)) for q in (.12, -.28)]; platte(a, [(0, 0), (.55, .42), (.42, 0), (.55, -.42)] if d < 0 else [(0, 0), (-.55, .42), (-.42, 0), (-.55, -.42)], (x - d * .56 * s, y, z), .07 * s, scale=s); platte(a, [(-.3, 0), (.25, 0), (-.15, .42)], (x, y, z + .38 * s), .06 * s, scale=s); [ball('#ffffff', (x + d * .43 * s, y + q * .2 * s, z + .1 * s), .1 * s, 3) for q in (-1,)]; ball('#111118', (x + d * .47 * s, y - .28 * s, z + .1 * s), .055 * s, 3)
    for a in ((-6.6, 2, 3.6, 1.2, '#ff8a2a', '#ffffff'), (-4.4, 6, 5.6, .9, '#ffd24a', '#2f7de0'), (6.3, 3, 4.6, 1.15, '#4aa0ff', '#ffd24a', -1), (8.6, 7, 6.4, 1, '#ff5f7a', '#ffffff', -1), (3.4, 11, 3.2, .8, '#ff8a2a', '#ffffff', -1), (-8.6, 8, 7, 1, '#b36bff', '#ffd24a')): fisch(*a)
    for i in range(46): ball(mat('#d8f6ff', .02, 0, .3, .35), (U(-10, 10), U(0, 12), U(.6, 9)), U(.05, .2), 3)
    box('#7a4a2a', (0, 9, .2), (2, 1.2, 1)); cyl('#8a5a34', (-1, 9, .7), .6, 2, rot=(0, math.pi / 2, 0)); [box(G, (x, 9, .5), (.14, 1.28, 1.6)) for x in (-.7, .7)]; [ball(G, (U(-1.4, 1.4), 8 + U(-.3, .2), -.12), .13, 2, (1, 1, .4)) for _ in range(26)]; [fels(x, y, r, '#4a6a78', 0) for x, y, r in ((-13, 12, 3), (13, 13, 3.4), (-9.6, 16, 2.6), (10, 17, 3))]
    for x, n in ((-6, -9), (-1.5, -2), (3, 5), (8, 12)): strahl('#bff4ff', (x * 1.3, 12, 24), (n, 7, 0), 1.9, .8)
    licht('SUN', (-3, 4, 14), 2.6, '#b8f0ff', (1, 6, 0), 3); licht('AREA', (0, -8, 7), 800, '#8fdcff', (0, 8, 2), 8); return dict(hell=0.7)
def neon():
    reset('#07020f', '#3a0a5a', .5); boden(mat('#0b0418', .08, .6)); P, B = mat('#ff3fd0', .3, 0, 5), mat('#38d8ff', .3, 0, 5)
    for i in range(-22, 23): rohr(P, [(i * 1.6, -10, .02), (i * 1.6, 42, .02)], .018)
    for j in range(32): rohr(P, [(-36, -10 + j * 1.6, .02), (36, -10 + j * 1.6, .02)], .018)
    for k in range(11): z = 1.4 + k * .85; w = math.sqrt(max(0, 5.4 ** 2 - (z - 4.6) ** 2)); box(mat(['#ff3f9a', '#ff5f8a', '#ff7f6a', '#ffa04a', '#ffc83a'][min(4, k // 2)], .5, 0, 3.4), (0, 45, z + 1.4), (w * 2, .1, .56 + k * .02), bevel=0)
    for i in range(30):
        s = -1 if i % 2 else 1; x = s * U(7, 26); y = U(8, 36); h = U(3, 10); b = U(1.6, 3); box(mat('#120726', .25, .4), (x, y, h / 2), (b, b, h), bevel=0); m = [P, B, mat('#9a5cff', .3, 0, 5)][i % 3]; [rohr(m, [(x + p * b / 2, y - b / 2 - .02, 0), (x + p * b / 2, y - b / 2 - .02, h)], .035) for p in (-1, 1)]; rohr(m, [(x - b / 2, y - b / 2 - .02, h), (x + b / 2, y - b / 2 - .02, h)], .035)
        for q in range(int(h * 1.2)): U(0, 1) > .35 and box(mat(['#ffd86a', '#38d8ff', '#ff7ad8'][q % 3], .4, 0, 2.4), (x + U(-.35, .35) * b, y - b / 2 - .03, .5 + q * .8), (b * .22, .04, .26), bevel=0)
    for x, m, n in ((-7.6, P, 3), (7.6, B, 6)): rohr(m, [(x + 1.4 * C(a), 5, 3.4 + 1.4 * S(a)) for a in [i * TAU / n + math.pi / 2 for i in range(n)]], .07, True); rohr('#1a1030', [(x, 5.1, 0), (x, 5.1, 2)], .06)
    licht('AREA', (0, -6, 9), 260, '#c070ff', (0, 8, 1), 7); return dict(hell=0.3)
def rom():
    reset('#2f7ad0', '#b8def8', .85); boden(mat('#cfa878', .7)); [box(mat(['#d8b487', '#c79c6c'][(i + j) % 2], .6), (i * 1.9, -14 + j * 1.9, .0), (1.86, 1.86, .06), bevel=.02) for i in range(-9, 10) for j in range(18)]
    for x, y in ((-9.6, 2), (9.6, 2), (-8.4, 7), (8.4, 7), (-7.4, 12), (7.4, 12)): saeule(x, y, 7.4, r=.5)
    for s in (-1, 1): box('#e6d2b4', (s * 8.5, 7, 7.75), (1.5, 12.6, .7), (0, 0, s * .22))
    for k in range(4): box('#e0c8a4', (0, 22, .2 + k * .32), (13 - k * .7, 6 - k * .7, .34))
    for i in range(6): saeule(-4.4 + i * 1.76, 20, 7.6, r=.36)
    box('#e6d2b4', (0, 20.3, 8), (10.6, 2, .8)); platte('#e6d2b4', [(-5.5, 0), (5.5, 0), (0, 2.2)], (0, 19.4, 8.4), 2.4); platte('#b8573c', [(-3.9, .35), (3.9, .35), (0, 1.8)], (0, 19.3, 8.4), .1); box('#8a5038', (0, 22.5, 4.6), (8.6, .2, 6.6))
    for s in (-1, 1): banner(s * 5.2, 9, 2.4, '#9c2430', 3, 1.2); rohr('#6a4226', [(s * 5.2, 9.1, 0), (s * 5.2, 9.1, 5.6)], .06); drehe('#b8683c', [(0, 0), (.3, 0), (.24, .15), (.6, .9), (.62, 1.3), (.3, 1.75), (.28, 2), (.42, 2.1), (.3, 2.12), (0, 1.9)], (s * 6.3, 2.6, 0), 40); drehe('#b8683c', [(0, 0), (.3, 0), (.24, .15), (.6, .9), (.62, 1.3), (.3, 1.75), (.28, 2), (.42, 2.1), (.3, 2.12), (0, 1.9)], (s * 7.4, 3.4, 0), 40, .8); [cone('#33552e', (s * x, y, 0), .9, 6.4, 16) for x, y in ((12.6, 9), (12, 16), (10, 26))]
    for x, r in ((-22, 9), (0, 10), (20, 9)): ball('#8a9a6a', (x, 50, -3), r, 4, (1.6, 1, .7))
    licht('SUN', (-9, -6, 10), 3.3, '#ffdca8', (3, 9, 0), 1.2); return dict(hell=.75)
def weltreise():
    reset('#0a3a68', '#7fd0ea', .75); box(mat('#1a7a9c', .12, .2), (0, 30, -.3), (140, 90, .1), bevel=0); _planet((0, 14, 5.2), 4.3, '#2a86d8', '#4fb05a'); rohr(G, [(4.75 * C(a) * .92, 14 + 4.75 * C(a) * .3, 5.2 + 4.75 * S(a)) for a in [-1.9 + i * math.pi / 30 for i in range(31)]], .1); drehe(mat('#7a4a28', .4), [(0, 0), (2.6, 0), (2.5, .35), (1.3, .5), (.35, .8), (.3, 1.2), (0, 1.2)], (0, 14, -.3), 60)
    insel = lambda x, y, r: ball('#5aa050', (x, y, -.45), r, 4, (1, .8, .28)); insel(-9, 5, 3.4); insel(9.2, 5, 3.4); insel(-13, 13, 4); insel(13, 14, 4)
    for k, (b, h, z) in enumerate(((1.3, .1, 0),)): # Eiffelturm
        for sx in (-1, 1):
            for sy in (-1, 1): rohr(mat('#8a6a50', .5, .4), [(-9 + sx * w, 5 + sy * w, .4 + z) for w, z in ((1.05, 0), (.62, 1.3), (.36, 2.4), (.12, 4.6), (.03, 6))], .075)
        [box(mat('#8a6a50', .5, .4), (-9, 5, .4 + z), (w, w, .14)) for w, z in ((1.6, 1.3), (1, 2.4), (.5, 4.4))]; [rohr(mat('#8a6a50', .5, .4), [(-9 - w * .9, 4.95 - w * .9, z + .4), (-9 + w * .75, 4.95 - w * .75, z + .85)], .03) for w, z in ((.55, 1.6), (.4, 2.6), (.3, 3.2), (.22, 3.8))]
    for x, y, s in ((8.2, 5.6, 2.6), (10.6, 7, 1.9)): cyl('#e0b870', (x, y, .3), s, s * 1.1, 0, 4, rot=(0, 0, .55))
    [turm(-13 + a, 13, .5, h, '#b8a48a', '#4a7a9c', .4) for a, h in ((-1.4, 3.4), (0, 5), (1.4, 3.4))]; [(cyl('#d84a3c', (13, 14, .5 + k * 1.05), 1.1 - k * .16, .7, 1 - k * .16, 6), cyl('#3a4a52', (13, 14, 1.15 + k * 1.05), 1.75 - k * .24, .35, .9 - k * .16, 6)) for k in range(4)]; palme(7, 3.4, 2.6, 7, .3); palme(-6.8, 3.4, 2.4, 7, .3)
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = (5.4, 6, 8); e.rotation_euler = (.1, -.2, .25); P = [ball(mat('#ffffff', .25), (0, 0, 0), .4, 4, (3, .8, .85)), platte('#e8455a', [(-1.15, 0), (-.75, 0), (-1.1, .7), (-1.35, .7)], (0, 0, .15), .06), box('#dfe8f0', (.05, 0, -.05), (.55, 3, .07)), box('#dfe8f0', (-1, 0, .1), (.3, 1.1, .05))]
    for p in P: p.parent = e
    [wolke(x, y, z, s) for x, y, z, s in ((-9, 22, 9, 1.2), (8.5, 26, 5.6, 1.2), (-15, 30, 12, 1.6), (17, 32, 12.5, 1.6))]; licht('SUN', (-7, -9, 11), 3.2, '#fff0d8', (0, 12, 3), 1); return dict(hell=.75)
def geschichte():
    reset('#1d120c', '#8a5a30', .4); boden(mat('#5a3820', .35)); box('#6a4427', (0, 13.4, 15), (46, .3, 32))
    for x in (-11.2, -7.2, 7.2, 11.2):
        y = 7 if abs(x) < 9 else 4; box('#4a2c18', (x, y + .5, 3.7), (3.4, .15, 7.4)); [box('#6a4226', (x + a, y, 3.7), (.18, 1.1, 7.4)) for a in (-1.7, 1.7)]
        for k in range(6):
            box('#6a4226', (x, y, .1 + k * 1.4), (3.4, 1.1, .14)); a = -1.5
            while a < 1.45 and k < 5: w = U(.13, .3); h = U(.75, 1.15); box(['#8a2f2a', '#2f5a6a', '#c9973c', '#3f6a3c', '#6a3a5a', '#d8c49a'][int(U(0, 5.99))], (x + a + w / 2, y - .1, .17 + k * 1.4 + h / 2), (w * .92, .72, h), bevel=.015); a += w
    box(mat('#dcc08a', .9), (0, 13.1, 6), (8.6, .06, 5)); [rohr('#7a4a28', [(-4.5, 13, z), (4.5, 13, z)], .16) for z in (3.4, 8.6)]
    from mathutils import noise
    for i in range(46):
        for j in range(24):
            x, z = -3.9 + i * .173, 3.95 + j * .18
            if noise.noise(Vector((x * .55, z * .62, 4.3))) > .06: box('#a87a44', (x, 13.05, z), (.178, .05, .185), bevel=0)
    rohr('#a82a2a', [(-3 + t * .5, 12.98, 5 + 1.1 * S(t * .6)) for t in range(13)], .035); saeule(-4.9, 9, 3, r=.3); saeule(4.9, 9, 3, r=.3)
    drehe(G, [(0, 0), (.4, 0), (.12, .2), (.1, .5), (.5, .9), (.55, 1.4), (.5, 1.42), (.4, .95), (0, .7)], (4.9, 9, 3.05), 48); ball('#d8d0c0', (-4.9, 9, 3.75), .42, 4, (.85, .95, 1.15)); cyl('#d8d0c0', (-4.9, 9, 3.05), .3, .4, .2)
    box('#7a4a28', (0, 6.4, 1.6), (5.6, 2, .16)); [box('#5a3520', (a, b, .8), (.18, .18, 1.6)) for a in (-2.6, 2.6) for b in (5.6, 7.2)]; box(mat('#e6d2a4', .9), (-.4, 6, 1.7), (2, 1.2, .03), (0, 0, .15)); [box(c, (1.7, 6.6, 1.78 + i * .2), (1.1, .8, .19), (0, 0, i * .17)) for i, c in enumerate(('#8a2f2a', '#2f5a6a', '#c9973c'))]; _planet((-2, 6.8, 2.75), .62, '#c9a868', '#7a8a5a'); cyl(G, (-2, 6.8, 1.68), .35, .1); rohr(G, [(-2 + .74 * C(a), 6.8, 2.75 + .74 * S(a)) for a in [math.pi * (1.5 + i / 20) for i in range(21)]], .035)
    cone('#e8dcc0', (.95, 6, 1.7), .22, .42, 20); cone('#e8dcc0', (.95, 6, 2.5), .22, .42, 20, rot=(math.pi, 0, 0)); [cyl(G, (.95, 6, z), .27, .05) for z in (1.68, 2.5)]
    for x in (-5.8, 5.8): fackel(x, 4.4, 2.4, 230); cyl(mat('#3a2416', .5), (x, 4.4, 0), .3, .1); cyl('#3a2416', (x, 4.4, 0), .06, 2.5)
    licht('AREA', (0, -4, 10), 1100, '#ffe0b8', (0, 9, 2), 6); licht('POINT', (0, 10.5, 7), 260, '#ffb060', size=1); return dict(hell=1.35)
WELTEN = {k: globals()[k] for k in 'standard weihnachten winter mittelalter koenigreich weltraum schule geburtstag halloween sommer dschungel unterwasser neon rom weltreise geschichte'.split()}
if __name__ == '__main__':
    ziel, art, *namen = sys.argv[1:]; import time
    for n in namen or WELTEN:
        t = time.time(); k = WELTEN[n](); k['proben'] = 14 if art == 'probe' else 32; k['teil'] = 45 if art == 'probe' else 100; bild(os.path.join(ziel, f'{n}-{"hoch" if art == "hoch" else "quer"}.png'), art == 'hoch', **k); print('FERTIG', n, round(time.time() - t))

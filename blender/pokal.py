# 3D-Pokal und Krone für die Siegerehrung. Aufruf: python blender/pokal.py <Ausgabeordner>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bau import *
from welten import krone
def stern(m, loc, r, d): platte(m, [((r if i % 2 == 0 else r * .45) * math.sin(i * TAU / 10), (r if i % 2 == 0 else r * .45) * math.cos(i * TAU / 10)) for i in range(10)], loc, d, bevel=.012)
def pokal():
    drehe('gold', [(0, .5), (.34, .5), (.36, .56), (.2, .66), (.11, .84), (.1, 1), (.17, 1.08), (.17, 1.14), (.1, 1.2), (.22, 1.34), (.5, 1.6), (.66, 1.95), (.7, 2.4), (.71, 2.62), (.77, 2.66), (.77, 2.73), (.7, 2.74), (.66, 2.6), (.62, 2.1), (.42, 1.65), (0, 1.5)], seg=48)
    drehe(mat('#2a1a6e', .3), [(0, 0), (.58, 0), (.6, .04), (.6, .12), (.5, .18), (.48, .46), (.42, .52), (0, .52)], seg=48); drehe('gold', [(.5, .2), (.515, .2), (.515, .25), (.49, .25)], seg=48)
    for s in (-1, 1): rohr('gold', [(s * (.64 + .44 * math.sin(math.pi * t / 18)), 0, 2.04 + .46 * math.cos(math.pi * t / 18)) for t in range(19)], .055, res=2)
    stern(mat('#ffffff', .3), (0, -.72, 2.14), .27, .1)
def raus(datei):
    for o in list(bpy.context.scene.objects): # Kurven und Abrundungen fest einrechnen
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.context.scene.objects[0]; bpy.ops.object.join() # ein Objekt je Material: wenige Zeichenaufrufe
    bpy.ops.export_scene.gltf(filepath=datei, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False); print(datei, os.path.getsize(datei), len(bpy.context.object.data.polygons))
reset(); pokal(); raus(sys.argv[1] + '/pokal.glb')
reset(); krone((0, 0, 0), 1); raus(sys.argv[1] + '/krone.glb')
# Standbild für Geräte ohne 3D
for n, f in (('pokal', pokal), ('krone', lambda: krone((0, 0, 0), 1))):
    reset('#5a4a8a', '#8a7ab0', .8); f(); m = 1.37 if n == 'pokal' else .65; e = 3.2 if n == 'pokal' else 3.05
    licht('AREA', (-4, -4, 5), 420, '#fff2d8', (0, 0, m), 3); licht('AREA', (4, -3, 3), 220, '#c8d4ff', (0, 0, m), 3); licht('AREA', (0, 4, 5), 260, '#ffffff', (0, 0, m), 3); bpy.context.scene.render.film_transparent = True; bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    bild(f'{sys.argv[1]}/{n}.png', cam=(0, -e * 1.72 * 1.02, m + e * .28), ziel=(0, 0, m), brenn=67.2, proben=48, groesse=(420, 420), hell=.8)

# Bausteine für die 3D-Kulissen von QuizArena. Alles wird aus Code gebaut, ohne fremde Modelle.
import bpy, bmesh, math, random
from mathutils import Vector
TAU = math.tau
def hexc(h, k=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) * k for x in c) + (1,)
def reset(oben='#0b1038', unten='#3a1f94', kraft=.5):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(7); _M.clear()
    w = bpy.data.worlds.new('W'); bpy.context.scene.world = w; w.use_nodes = True; n = w.node_tree; n.nodes.clear()
    out, bg, ramp, sep, geo = [n.nodes.new('ShaderNode' + t) for t in ('OutputWorld', 'Background', 'ValToRGB', 'SeparateXYZ', 'TexCoord')]
    n.links.new(geo.outputs['Generated'], sep.inputs[0]); m = n.nodes.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value = -.12; m.inputs['From Max'].default_value = .6
    n.links.new(sep.outputs['Z'], m.inputs[0]); n.links.new(m.outputs[0], ramp.inputs[0]); ramp.color_ramp.elements[0].color = hexc(unten); ramp.color_ramp.elements[1].color = hexc(oben)
    n.links.new(ramp.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = kraft; n.links.new(bg.outputs[0], out.inputs[0])
_M = {}
def mat(col, rough=.55, metal=0, glow=0, alpha=1, coat=0):
    if col == 'gold': return mat('#ffb830', .22, 1)
    glow *= .55
    k = (col, rough, metal, glow, alpha, coat)
    if k in _M: return _M[k]
    m = bpy.data.materials.new(str(k)); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha; b.inputs['Coat Weight'].default_value = coat
    if glow: b.inputs['Emission Color'].default_value = hexc(col); b.inputs['Emission Strength'].default_value = glow
    m['glut'] = glow; m['farbe'] = col; _M[k] = m; return m
def obj(bm, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, smooth=False, bevel=0, name='o'):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    if m: me.materials.append(m if not isinstance(m, str) else mat(m))
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    return o
def box(m, loc, size, rot=(0, 0, 0), bevel=.04, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); return obj(bm, m, loc, rot, bevel=bevel, **k)
def cyl(m, loc, r, h, r2=None, seg=32, rot=(0, 0, 0), bevel=0, smooth=False, scale=1):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts); return obj(bm, m, loc, rot, scale, bevel=bevel, smooth=smooth)
def cone(m, loc, r, h, seg=32, **k): return cyl(m, loc, r, h, 0, seg, **k)
def ball(m, loc, r, sub=4, scale=(1, 1, 1), jit=0, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    if jit:
        for v in bm.verts: v.co *= 1 + random.uniform(-jit, jit)
    return obj(bm, m, loc, rot, scale, smooth=sub > 2 and not jit)
def drehe(m, profil, loc=(0, 0, 0), seg=64, scale=1, smooth=True, rot=(0, 0, 0)):  # Drehkörper aus (Radius, Höhe)
    bm = bmesh.new(); ringe = [[bm.verts.new((r * math.cos(TAU * i / seg), r * math.sin(TAU * i / seg), z)) for i in range(seg)] for r, z in profil]
    for a, b in zip(ringe, ringe[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, m, loc, rot, scale, smooth=smooth)
def rohr(m, pts, r=.05, zu=False, res=3):
    c = bpy.data.curves.new('k', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_cyclic_u = zu; o = bpy.data.objects.new('k', c); bpy.context.collection.objects.link(o); c.materials.append(m if not isinstance(m, str) else mat(m)); return o
def platte(m, pts, loc=(0, 0, 0), dick=.1, rot=(0, 0, 0), scale=1, bevel=0):  # Umriss (x, z) mit Dicke
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, dick, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, m, loc, rot, scale, bevel=bevel)
def gelaende(m, breite, tiefe, f, res=90, loc=(0, 0, 0), smooth=True):
    bm = bmesh.new(); v = [[bm.verts.new(((i / res - .5) * breite, (j / res - .5) * tiefe, f((i / res - .5) * breite + loc[0], (j / res - .5) * tiefe + loc[1]))) for j in range(res + 1)] for i in range(res + 1)]
    for i in range(res):
        for j in range(res): bm.faces.new((v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]))
    return obj(bm, m, loc, smooth=smooth)
def licht(art, loc, watt, col='#ffffff', ziel=None, size=1, winkel=45, weich=.4):
    d = bpy.data.lights.new('l', art); d.energy = watt; d.color = hexc(col)[:3]
    if art == 'AREA': d.size = size
    elif art == 'SPOT': d.spot_size = math.radians(winkel); d.spot_blend = weich; d.shadow_soft_size = size * .3
    elif art == 'SUN': d.angle = size * .05
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc
    if ziel is not None: o.rotation_euler = (Vector(ziel) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
def strahl(col, von, nach, r, kraft=1.2):  # sichtbarer Lichtkegel
    von, nach = Vector(von), Vector(nach); L = (nach - von).length; o = cyl(None, von, .12, L, r, 48, smooth=True); o.rotation_euler = (nach - von).to_track_quat('Z', 'Y').to_euler()
    m = bpy.data.materials.new('s'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); N = lambda t: n.nodes.new('ShaderNode' + t); out, mix, tr, em, tc, sep, rm, lw, mu = N('OutputMaterial'), N('MixShader'), N('BsdfTransparent'), N('Emission'), N('TexCoord'), N('SeparateXYZ'), N('MapRange'), N('LayerWeight'), N('Math')
    em.inputs[0].default_value = hexc(col); em.inputs[1].default_value = kraft; n.links.new(tc.outputs['Object'], sep.inputs[0]); n.links.new(sep.outputs['Z'], rm.inputs[0]); rm.inputs['From Min'].default_value = 0; rm.inputs['From Max'].default_value = L; rm.inputs['To Min'].default_value = .34; rm.inputs['To Max'].default_value = 0
    lw.inputs[0].default_value = .5; inv = N('Math'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; n.links.new(lw.outputs['Facing'], inv.inputs[1]); mu.operation = 'MULTIPLY'; n.links.new(rm.outputs[0], mu.inputs[0]); n.links.new(inv.outputs[0], mu.inputs[1])
    n.links.new(mu.outputs[0], mix.inputs[0]); n.links.new(tr.outputs[0], mix.inputs[1]); n.links.new(em.outputs[0], mix.inputs[2]); n.links.new(mix.outputs[0], out.inputs[0]); o.data.materials.append(m); o.visible_shadow = False; return o
def bild(datei, hoch=False, cam=(0, -14, 3.2), ziel=(0, 0, 2.6), brenn=30, brenn_hoch=24, cam_hoch=None, ziel_hoch=None, proben=40, teil=100, hell=.25, groesse=None):
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = proben; s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .06; s.cycles.adaptive_min_samples = 8; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 24
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = cam_hoch or cam if hoch else cam; z = (ziel_hoch or ziel) if hoch else ziel; o.rotation_euler = (Vector(z) - o.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = brenn_hoch if hoch else brenn; s.camera = o
    r.resolution_x, r.resolution_y = groesse or ((800, 1500) if hoch else (1600, 900)); r.resolution_percentage = teil; r.image_settings.file_format = 'PNG'; r.filepath = datei; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; s.view_settings.exposure = hell; bpy.ops.render.render(write_still=True); punkte(datei, s, o)
def punkte(datei, s, cam): # Bildorte kleiner Leuchten, damit sie in der App funkeln können: [x, y, Größe, Farbe]
    import json; from bpy_extras.object_utils import world_to_camera_view as wcv; P = []; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.context.scene.objects:
        m = o.data.materials[0] if o.type == 'MESH' and o.data.materials else None
        if not m or m.get('glut', 0) < 2.5 or max(o.dimensions) > 1.5: continue
        c = o.matrix_world @ (sum((Vector(k) for k in o.bound_box), Vector()) / 8); v = wcv(s, cam, c)
        if not (0 < v.x < 1 and 0 < v.y < 1 and v.z > 0): continue
        ok, ort, _, _, treffer, _ = s.ray_cast(dg, cam.location, (c - cam.location).normalized())
        if ok and treffer and (ort - cam.location).length < (c - cam.location).length - max(o.dimensions): continue
        z = max(o.dimensions) / v.z; p = [round(v.x, 3), round(1 - v.y, 3), round(z, 3), m['farbe']]
        if all(abs(p[0] - k[0]) + abs(p[1] - k[1]) > .012 for k in P): P.append(p)
    P = P[::max(1, math.ceil(len(P) / 40))]; json.dump(P, open(datei[:-4] + '.json', 'w'))

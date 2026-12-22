"""One scene, one camera, one timeline; only the backend settings differ per mode.
blender -b --factory-startup -P render.py -- <preview|hiprev|prod|tune> <outdir>"""
import bpy, json, math, os, random, sys, time, hashlib
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
mode, out = sys.argv[sys.argv.index('--') + 1:][:2]
S = json.load(open(os.path.join(HERE, 'scene.json')))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(7)

def mat(name, color, rough=0.4, metal=0.0, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*color, 1)
        b.inputs['Emission Strength'].default_value = emit
    return m
bone = mat('bone', (0.72, 0.69, 0.63), 0.32)
dark = mat('obsidian', (0.012, 0.013, 0.017), 0.22, 0.6)
steel = mat('steel', (0.30, 0.32, 0.36), 0.28, 1.0)
blue = mat('spectral', (0.16, 0.36, 0.75), 0.4, 0.0, 2.5)

def add(obj, m):
    obj.data.materials.append(m); return obj
def bevel(o, w=0.04):
    mod = o.modifiers.new('b', 'BEVEL'); mod.width = w; mod.segments = 3
    for p in o.data.polygons: p.use_smooth = True
def torus(R, r, loc, m, rot=(0, math.pi / 2, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=160, minor_segments=32, location=loc, rotation=rot)
    o = bpy.context.object
    for p in o.data.polygons: p.use_smooth = True
    return add(o, m)
def box(size, loc, m, w=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel(o, w); return add(o, m)

# chamber (greybox): bore rings, gantry, bed, plinth, floor. No healing beams, no fake readouts.
chamber = []
chamber.append(torus(1.85, 0.34, (-0.55, 0, 2.0), bone))
chamber.append(torus(1.85, 0.34, (0.55, 0, 2.0), bone))
chamber.append(torus(1.52, 0.09, (0, 0, 2.0), dark))
for x in (-0.95, 0.95): chamber.append(torus(1.56, 0.025, (x, 0, 2.0), steel))
for i in range(48):
    a = i / 48 * math.tau
    o = box((0.62, 0.05, 0.11), (0, math.cos(a) * 1.70, 2.0 + math.sin(a) * 1.70), steel, 0.012)
    o.rotation_euler.x = a + math.pi / 2; chamber.append(o)
chamber.append(box((4.6, 0.82, 0.14), (1.0, 0, 1.12), bone, 0.06))
chamber.append(box((3.6, 0.55, 0.9), (1.4, 0, 0.55), dark, 0.12))
chamber.append(box((2.4, 2.6, 0.3), (0, 0, 0.15), dark, 0.1))
chamber.append(torus(1.34, 0.012, (-0.2, 0, 2.0), blue))
floor = box((60, 60, 0.1), (0, 0, -0.05), mat('floor', (0.02, 0.022, 0.028), 0.18, 0.3), 0)

# research map: real nodes and references from the repository graph
g = json.load(open(os.path.join(HERE, S['graph'])))
ids = {n['id'] for n in g['nodes']}
def refs(v):
    if isinstance(v, str):
        if v in ids: yield v
    elif isinstance(v, dict):
        for x in v.values(): yield from refs(x)
    elif isinstance(v, list):
        for x in v: yield from refs(x)
shown = [n for n in g['nodes'] if n['type'] in ('goal', 'capability', 'question')]
types = {'goal': 0.085, 'capability': 0.045, 'question': 0.024}
# layered dependency layout: goals -> capabilities -> questions, ordered by neighbours to reduce crossings
cols = {'goal': -5.2, 'capability': -0.6, 'question': 4.6}
links = {n['id']: set() for n in shown}
for n in shown:
    for r in refs({k: v for k, v in n.items() if k != 'id'}):
        if r in links and r != n['id']: links[n['id']].add(r); links[r].add(n['id'])
order = {t: sorted(n['id'] for n in shown if n['type'] == t) for t in cols}
rank = lambda: {i: (k + 0.5) / len(v) for v in order.values() for k, i in enumerate(v)}
for _ in range(12):
    for t in ('capability', 'question', 'capability', 'goal'):
        y = rank()
        order[t].sort(key=lambda i: (sum(y[j] for j in links[i]) / len(links[i]) if links[i] else y[i], i))
spread = {'goal': 1, 'capability': 9, 'question': 3}  # sub-columns so dense layers stay readable
pos = {i: Vector((cols[t] + (k % spread[t] - (spread[t] - 1) / 2) * 0.2, 0, 2.6 + (0.5 - (k + 0.5) / len(v)) * 5.6)) for t, v in order.items() for k, i in enumerate(v)}
kind = {n['id']: n['type'] for n in shown}
node_mat = mat('node', (0.78, 0.76, 0.70), 0.5, 0.0, 1.4)
edge_mat = mat('edge', (0.20, 0.36, 0.68), 0.6, 0.0, 0.9)
graph = []
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); proto = bpy.context.object; add(proto, node_mat)
proto_mesh = proto.data; bpy.data.objects.remove(proto)
for n in shown:
    o = bpy.data.objects.new(n['id'], proto_mesh); o.location = pos[n['id']]; sc.collection.objects.link(o)
    o['r'] = types[n['type']]; graph.append(o)
edges = {tuple(sorted((i, j))) for i, v in links.items() for j in v if abs(cols[kind[i]] - cols[kind[j]]) > 0.1}
for a, b in sorted(edges):
    cu = bpy.data.curves.new('e', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0035
    p0, p3 = sorted((pos[a], pos[b]), key=lambda v: v.x); h = Vector(((p3.x - p0.x) * 0.45, 0, 0))
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(1)
    for pt, co, hh in ((sp.bezier_points[0], p0, h), (sp.bezier_points[1], p3, h)):
        pt.co = co; pt.handle_left = co - hh; pt.handle_right = co + hh
    cu.materials.append(edge_mat)
    o = bpy.data.objects.new('e', cu); sc.collection.objects.link(o); graph.append(o)

# transition s2 -> s3: chamber sinks away, map draws in
for o in graph:
    if o.type == 'CURVE':
        o.data.bevel_factor_end = 0.0; o.data.keyframe_insert('bevel_factor_end', frame=188)
        o.data.bevel_factor_end = 1.0; o.data.keyframe_insert('bevel_factor_end', frame=228)
        o.hide_render = True; o.keyframe_insert('hide_render', frame=1)
        o.hide_render = False; o.keyframe_insert('hide_render', frame=189)
    else:
        start = 172 + random.randint(0, 28)
        o.scale = (0, 0, 0); o.keyframe_insert('scale', frame=start)
        o.scale = (o['r'],) * 3; o.keyframe_insert('scale', frame=start + 18)
for o in chamber:
    z = o.location.z
    o.keyframe_insert('location', frame=170)
    o.location.z = z - 7.0; o.keyframe_insert('location', frame=200); o.location.z = z
    o.keyframe_insert('hide_render', frame=1); o.hide_render = True; o.keyframe_insert('hide_render', frame=197); o.hide_render = False

# camera: one per shot, hard cuts via timeline markers
for sh in S['shots']:
    cam = bpy.data.cameras.new(sh['id']); cam.lens = sh['lens']
    if sh['id'] == 's1-macro':
        cam.dof.use_dof = True; cam.dof.aperture_fstop = 3.5
    co = bpy.data.objects.new(sh['id'], cam); sc.collection.objects.link(co)
    tg = bpy.data.objects.new(sh['id'] + '-target', None); sc.collection.objects.link(tg)
    c = co.constraints.new('TRACK_TO'); c.target = tg; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    for f, v in sh['camera']: co.location = v; co.keyframe_insert('location', frame=f)
    for f, v in sh['target']: tg.location = v; tg.keyframe_insert('location', frame=f)
    if cam.dof.use_dof: cam.dof.focus_object = tg
    mk = sc.timeline_markers.new(sh['id'], frame=sh['frames'][0]); mk.camera = co
    if sc.camera is None: sc.camera = co

def area(loc, energy, size, color):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energy; l.size = size; l.color = color
    o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return l
key = area((4, -4, 6), 420, 3.0, (1.0, 0.95, 0.88))
rim = area((-5, 3, 4), 520, 2.0, (0.45, 0.62, 1.0))
fill = area((0, -6, 1), 70, 5.0, (0.8, 0.85, 1.0))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0035, 0.004, 0.006, 1)

sc.frame_start, sc.frame_end, sc.render.fps = 1, S['frames'], S['fps']
def backend(M):
    sc.render.engine = M['engine']
    sc.render.resolution_x, sc.render.resolution_y = M['size']
    if M['engine'] == 'CYCLES':
        sc.cycles.samples = M['samples']; sc.cycles.use_denoising = True
        p = bpy.context.preferences.addons['cycles'].preferences
        p.compute_device_type = 'METAL'; p.get_devices()
        for d in p.devices: d.use = d.type == 'METAL'
        sc.cycles.device = 'GPU'; sc.render.use_persistent_data = True
    else:
        sc.eevee.taa_render_samples = M['samples']
def shoot(frame, path):
    sc.frame_set(frame)
    cam = [m for m in sc.timeline_markers if m.frame <= frame]
    sc.camera = max(cam, key=lambda m: m.frame).camera
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

# fingerprint of everything that must stay identical across modes
fp = hashlib.sha256(json.dumps([S['shots'], S['fps'], S['frames'], sorted(edges), sorted(pos)], sort_keys=True).encode()).hexdigest()[:12]
os.makedirs(out, exist_ok=True); t0 = time.time()
if mode == 'tune':
    # warm process, deterministic scoring, no model calls
    backend({'engine': 'BLENDER_EEVEE', 'size': [160, 90], 'samples': 4})
    best = None; log = []; cur = dict(key=420.0, rim=520.0, fill=70.0, exposure=0.0)
    for i in range(100):
        p = cur.copy() if i == 0 else {k: (v + random.uniform(-0.35, 0.35) if k == 'exposure' else v * math.exp(random.uniform(-0.35, 0.35))) for k, v in (best[1] if best else cur).items()}
        key.energy, rim.energy, fill.energy = p['key'], p['rim'], p['fill']; sc.view_settings.exposure = p['exposure']
        t = time.time(); score = 0; stats = []
        for f in (1, 130):
            path = os.path.join(out, 'probe.png'); shoot(f, path)
            im = bpy.data.images.load(path); px = im.pixels[:]; bpy.data.images.remove(im)
            L = sorted(0.2126 * px[j] + 0.7152 * px[j+1] + 0.0722 * px[j+2] for j in range(0, len(px), 4))
            n = len(L); mean = sum(L) / n; clip = sum(v > 0.97 for v in L) / n; p95 = L[int(n * .95)]; p50 = L[n // 2]
            score -= abs(mean - 0.20) * 2 + abs(p95 - 0.75) + abs(p50 - 0.10) + clip * 20
            stats.append([round(mean, 3), round(p50, 3), round(p95, 3), round(clip, 4)])
        if best is None or score > best[0]: best = (score, p)
        log.append(dict(i=i, score=round(score, 4), best=round(best[0], 4), seconds=round(time.time() - t, 2), params={k: round(v, 2) for k, v in p.items()}, stats=stats))
    json.dump(dict(iterations=len(log), total_seconds=round(time.time() - t0, 1), first=log[0]['score'], best=best[0], best_params=best[1], model_calls=0, log=log), open(os.path.join(out, 'tune.json'), 'w'), indent=1)
else:
    M = S['modes'][mode]; backend(M)
    tj = os.path.join(out, '..', 'tune', 'tune.json')
    if os.path.exists(tj):
        p = json.load(open(tj))['best_params']; key.energy, rim.energy, fill.energy = p['key'], p['rim'], p['fill']; sc.view_settings.exposure = p['exposure']
    frames = range(1, S['frames'] + 1) if M['frames'] == 'all' else M['frames']
    times = []
    for f in frames:
        path = os.path.join(out, f'f{f:04d}.png')
        if os.path.exists(path): continue
        t = time.time(); shoot(f, path); times.append(round(time.time() - t, 2))
    json.dump(dict(mode=mode, fingerprint=fp, settings=M, nodes=len(shown), edges=len(edges), rendered=len(times), total_seconds=round(time.time() - t0, 1), mean_frame_seconds=round(sum(times) / len(times), 2) if times else 0), open(os.path.join(out, 'receipt.json'), 'w'), indent=1)
print('DONE', mode, fp, round(time.time() - t0, 1))

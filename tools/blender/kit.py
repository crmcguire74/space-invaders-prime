"""🧰 Hard-surface modelling kit. Axes: +X right, +Y forward (nose), +Z up. Units: metres."""
import bpy, bmesh, math, random, os
from mathutils import Vector as V, Matrix, noise as mnoise
from mathutils.bvhtree import BVHTree
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
lin = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
def hexc(h): h = h.lstrip('#'); return tuple(lin(int(h[i:i+2], 16)/255) for i in (0, 2, 4))
C = {k: hexc(v) for k, v in dict(
    gun='#64666e', dark='#303137', black='#18191c', lite='#94969c', edge='#c9c4bd', red='#a81a1a', rust='#6d635a', rustd='#3f3a36',
    white='#f1ece4', grey='#6a6c72', wred='#c22422', brass='#9a7434', bone='#d8d2c4',
    gred='#ff1a0c', ghot='#ff6a3a', gblue='#2aa8ff', gwhite='#c8f0ff', gorange='#ff7a14', gcyan='#3fe0ff', ggreen='#4dff6a',
    glassr='#7a0c0c', glassb='#1c2836', rock='#8f8b88', tan='#a8774f').items()}
GLOWS = {k for k in C if k.startswith('g') and k not in ('gun', 'grey')and not k.startswith('glass')}

def rot(x=0, y=0, z=0): return (Matrix.Rotation(math.radians(z), 4, 'Z') @ Matrix.Rotation(math.radians(y), 4, 'Y') @ Matrix.Rotation(math.radians(x), 4, 'X'))
def at(x, y, z): return Matrix.Translation((x, y, z))
def sec(y, w, h, x=0, z=0, ch=.3, top=1., bot=1.):
    """⬡ Chamfered 8-point cross-section."""
    a, b = w/2, h/2; c = min(a, b)*ch*2 if ch <= .5 else min(a, b)*.99
    cx, cz = min(a*.98, a*ch*1.6), b*ch*1.6
    p = [(a, -b+cz), (a, b-cz), ((a-cx)*top, b), (-(a-cx)*top, b), (-a, b-cz), (-a, -b+cz), (-(a-cx)*bot, -b), ((a-cx)*bot, -b)]
    return [(x+px, y, z+pz) for px, pz in p]
def circ(y, r, n=16, x=0, z=0, sz=1.): return [(x+math.cos(i/n*math.tau)*r, y, z+math.sin(i/n*math.tau)*r*sz) for i in range(n)]

class Kit:
    def __init__(s, name, uv=7., bevel=.05, seed=1):
        s.name, s.uv, s.bevel = name, uv, bevel; s.rng = random.Random(seed)
        s.layers = {'hull': [], 'glow': [], 'glass': [], 'rock': []}; s.M = Matrix()
    # 🔩 core -----------------------------------------------------------------
    def put(s, bm, col='gun', bevel=None, M=None, sym=False, edge='edge', vary=.1, layer=None):
        bevel = s.bevel if bevel is None else bevel
        lay = layer or ('glow' if col in GLOWS else 'glass' if col.startswith('glass') else 'hull')
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel and lay == 'hull':
            es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(28) and e.calc_length() > bevel*1.5]
            if es:
                for f in bm.faces: f.tag = True
                r = bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=1, affect='EDGES', clamp_overlap=True, profile=.5)
                nf = set(r['faces'])
            else: nf = set()
        else: nf = set()
        T = s.M @ (M or Matrix()); flip = T.determinant() < 0
        part = 1+s.rng.uniform(-vary, vary)
        for side in ((1, -1) if sym else (1,)):
            vs = [T @ v.co for v in bm.verts]
            if side < 0: vs = [V((-v.x, v.y, v.z)) for v in vs]
            bm.verts.index_update(); fs = []
            for f in bm.faces:
                k = part*(1+s.rng.uniform(-vary, vary)) if lay == 'hull' else 1
                base = C[edge] if (f in nf and edge) else C[col]
                if f in nf and edge: base = tuple(b*.36+c*.64 for b, c in zip(C[edge], C[col])); k = 1
                idx = [v.index for v in f.verts]
                if (side < 0) ^ flip: idx.reverse()
                fs.append((idx, tuple(c*k for c in base)))
            s.layers[lay].append((vs, fs))
        bm.free(); return s
    # 🧱 shapes ---------------------------------------------------------------
    def box(s, c, d, col='gun', taper=(1, 1), r=(0, 0, 0), **k):
        """Box centred at c; taper scales the +Y end in (x, z)."""
        bm = bmesh.new(); x, y, z = (q/2 for q in d); tx, tz = taper
        v = [bm.verts.new(p) for p in [(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z), (-x*tx, y, -z*tz), (x*tx, y, -z*tz), (x*tx, y, z*tz), (-x*tx, y, z*tz)]]
        for f in ((0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)): bm.faces.new([v[i] for i in f])
        return s.put(bm, col, M=at(*c) @ rot(*r), **k)
    def loft(s, secs, col='gun', cap=True, M=None, **k):
        bm = bmesh.new(); rows = [[bm.verts.new(p) for p in q] for q in secs]; n = len(rows[0])
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                try: bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
                except ValueError: pass
        if cap:
            for q in (rows[0], rows[-1]):
                try: bm.faces.new(q)
                except ValueError: pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return s.put(bm, col, M=M, **k)
    def plates(s, secs, col='gun', base='black', gap=.06, h=.08, skip=0., alt=None, M=None, sym=False, cap=True, **k):
        """🛡 Armour: a dark core with one raised plate for every quad of the loft."""
        s.loft(secs, base, M=M, sym=sym, bevel=0, cap=cap, **k); n = len(secs[0])
        mid = [V(tuple(sum(p[j] for p in q)/n for j in range(3))) for q in secs]
        for r in range(len(secs)-1):
            for i in range(n):
                q = [V(secs[r][i]), V(secs[r][(i+1) % n]), V(secs[r+1][(i+1) % n]), V(secs[r+1][i])]
                if s.rng.random() < skip: continue
                ce = sum(q, V())/4; nn = (q[2]-q[0]).cross(q[3]-q[1])
                if nn.length < 1e-6 or min((q[0]-q[1]).length, (q[2]-q[3]).length, (q[1]-q[2]).length) < gap*2.5: continue
                nn.normalize(); cm = (mid[r]+mid[r+1])/2
                if nn.dot(ce-cm) < 0: nn = -nn
                col2 = alt[0] if alt and s.rng.random() < alt[1] else col
                s.plate([p+(ce-p).normalized()*gap for p in q], nn*h*s.rng.uniform(.7, 1.3), col2, M=M, sym=sym, **k)
        return s
    def plate(s, pts, n, col='gun', shrink=.06, **k):
        bm = bmesh.new(); ce = sum((V(p) for p in pts), V())/len(pts); n = V(n)
        a = [bm.verts.new(V(p)-n*.5) for p in pts]; b = [bm.verts.new(V(p)+(ce-V(p))*shrink+n) for p in pts]
        m = len(pts); bm.faces.new(a[::-1]); bm.faces.new(b)
        for i in range(m): bm.faces.new((a[i], a[(i+1) % m], b[(i+1) % m], b[i]))
        k.setdefault('bevel', min(s.bevel*.6, n.length*.6)); return s.put(bm, col, **k)
    def slab(s, pts, col='gun', M=None, **k):
        """✈️ Wing plan: points (x, y, z, thickness) in order."""
        bm = bmesh.new()
        a = [bm.verts.new((p[0], p[1], p[2]+p[3]/2)) for p in pts]; b = [bm.verts.new((p[0], p[1], p[2]-p[3]/2)) for p in pts]; m = len(pts)
        for f in (bm.faces.new(a), bm.faces.new(b[::-1])): pass
        for i in range(m): bm.faces.new((a[i], b[i], b[(i+1) % m], a[(i+1) % m]))
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); return s.put(bm, col, M=M, **k)
    def tube(s, a, b, r0, r1=None, n=12, col='dark', **k):
        a, b = V(a), V(b); r1 = r0 if r1 is None else r1; d = b-a
        q = d.to_track_quat('Y', 'Z').to_matrix().to_4x4()
        return s.loft([circ(0, r0, n), circ(d.length, max(r1, .002), n)], col, M=at(*a) @ q, **k)
    def turned(s, prof, col='gun', n=16, M=None, **k):
        """🏺 Lathe along Y: profile [(y, r)]."""
        return s.loft([circ(y, max(r, .003), n) for y, r in prof], col, M=M, **k)
    def ring(s, R, w, h, a0=0, a1=360, n=32, col='gun', M=None, ch=.25, **k):
        """⭕ Ring in the XZ plane (axis Y); w radial, h along Y."""
        full = abs(a1-a0) >= 359.9; secs = []
        prof = [(-w/2, -h/2+h*ch), (-w/2, h/2-h*ch), (-w/2+w*ch, h/2), (w/2-w*ch, h/2), (w/2, h/2-h*ch), (w/2, -h/2+h*ch), (w/2-w*ch, -h/2), (-w/2+w*ch, -h/2)]
        for i in range(n+1):
            t = math.radians(a0+(a1-a0)*i/n); secs.append([((R+p)*math.cos(t), q, (R+p)*math.sin(t)) for p, q in prof])
        return s.loft(secs, col, cap=not full, M=M, **k)
    def scythe(s, path, col='gun', segs=1, M=None, glow=None, **k):
        """🔪 Curved blade: path of (x, y, z, width, thickness, (wx, wy, wz) width direction)."""
        secs = []
        for i, p in enumerate(path):
            c = V(p[:3]); w = V(p[5]).normalized(); nxt = V(path[min(i+1, len(path)-1)][:3])-V(path[max(i-1, 0)][:3])
            n = nxt.cross(w).normalized()
            W, T = p[3]/2, p[4]/2
            secs.append([c+w*W, c+w*W*.45+n*T, c-w*W*.55+n*T, c-w*W, c-w*W*.55-n*T, c+w*W*.45-n*T])
        for i in range(len(secs)-1):
            a, b = secs[i], secs[i+1]
            j = [p.lerp(q, .97 if i < len(secs)-2 else 1) for p, q in zip(a, b)]
            s.loft([a, j], col, M=M, **k)
        if glow:
            for i in range(glow[0], glow[1]):
                a, b = secs[i], secs[i+1]
                e0, e1 = a[glow[2]].lerp(b[glow[2]], .08), a[glow[2]].lerp(b[glow[2]], .9)
                s.bar(e0, e1, glow[3], glow[4] if len(glow) > 4 else 'gred', M=M, sym=k.get('sym', False))
        return s
    def bar(s, a, b, t, col='gred', M=None, **k):
        a, b = V(a), V(b); d = b-a; q = d.to_track_quat('Y', 'Z').to_matrix().to_4x4()
        return s.box((0, 0, 0), (t, d.length, t), col, M=None, **k) if False else s._bar(a, d, q, t, col, M, k)
    def _bar(s, a, d, q, t, col, M, k):
        old = s.M; s.M = s.M @ (M or Matrix()) @ at(*(a+d/2)) @ q
        s.box((0, 0, 0), (t, d.length, t), col, **k) if not k.get('sym') else s._symbar(t, d.length, col, old, k); s.M = old; return s
    def _symbar(s, t, L, col, old, k):
        s.box((0, 0, 0), (t, L, t), col, **{**k, 'sym': False}); m = s.M
        s.M = Matrix.Scale(-1, 4, (1, 0, 0)) @ m; s.box((0, 0, 0), (t, L, t), col, **{**k, 'sym': False}); s.M = m
    def vent(s, c, d, n=5, r=(0, 0, 0), col='gred', frame='dark', sym=False, vertical=True):
        """🔥 Glowing vent facing +Y with dark slats. d = (w, h)."""
        w, h = d; M = at(*c) @ rot(*r); t = max(w, h)*.09
        def b(cc, dd, co, **k): s.box((0, 0, 0), dd, co, sym=False, **k)
        old = s.M
        for side in ((1, -1) if sym else (1,)):
            s.M = (Matrix.Scale(-1, 4, (1, 0, 0)) if side < 0 else Matrix()) @ old @ M
            s.box((0, -t*.3, 0), (w*.96, t*.5, h*.96), col)
            for sx in (-1, 1): s.box((sx*w/2, 0, 0), (t, t*2, h+t), frame, bevel=t*.15); s.box((0, 0, sx*h/2), (w+t, t*2, t), frame, bevel=t*.15)
            for i in range(1, n):
                q = -.5+i/n
                s.box((q*w, t*.25, 0) if vertical else (0, t*.25, q*h), (w/n*.42, t, h) if vertical else (w, t, h/n*.42), 'black', bevel=0)
        s.M = old; return s
    def engine(s, c, r, L, col='gun', glow='gred', rings=3, M=None, sym=False, hot='ghot', n=16, r2=None):
        """🚀 Engine pod along Y; nozzle faces -Y."""
        T = at(*c) @ (M or Matrix()); k = dict(M=T, sym=sym, n=n); r2 = r2 or r*.82
        s.turned([(-L*.5, r*.8), (-L*.42, r), (L*.3, r), (L*.5, r2)], 'dark', **k)
        for i in range(rings):
            y = -L*.3+i*L*.62/max(rings-1, 1); s.ring(r*1.02, r*.16, L*.17, col=col, M=T, sym=sym, n=n)if rings == 1 else s.ring(r*1.02, r*.16, L*.2, col=col, M=T @ at(0, y, 0), sym=sym, n=n)
        s.ring(r*.74, r*.16, L*.12, col='black', M=T @ at(0, -L*.5, 0), sym=sym, n=n)
        s.turned([(-L*.5-.01, r*.66), (-L*.46, r*.66)], glow, **k); s.turned([(-L*.53, r*.3), (-L*.46, r*.4)], hot, **k)
        return s
    def gun(s, c, L, r, col='dark', tip=None, twin=0, sym=False, M=None):
        """🔫 Barrel pointing +Y."""
        for dx in ((-twin, twin) if twin else (0,)):
            T = at(c[0]+dx, c[1], c[2]) @ (M or Matrix()); k = dict(M=T, sym=sym, n=8)
            s.turned([(0, r*1.5), (L*.3, r*1.5), (L*.32, r), (L*.62, r*.9), (L*.63, r*1.25), (L*.72, r*1.25), (L*.73, r*.8), (L*.9, r*.8), (L*.91, r*1.15), (L, r*1.15)], col, bevel=0, **k)
            if tip: s.turned([(L*.97, r*.9), (L*1.02, r*.8)], tip, **k)
            else: s.turned([(L*.99, r*.7), (L*1.003, r*.7)], 'black', bevel=0, **k)
        return s
    def turret(s, c, k=1., up=1, col='gun', twin=.35, glow='gred', r=(0, 0, 0), sym=False):
        old = s.M
        for side in ((1, -1) if sym else (1,)):
            s.M = (Matrix.Scale(-1, 4, (1, 0, 0)) if side < 0 else Matrix()) @ old @ at(*c) @ rot(*r) @ Matrix.Diagonal((k, k, k*up, 1))
            s.turned([(0, 1.5), (.25, 1.5), (.5, 1.15), (.7, 1.1)], 'dark', n=14, M=rot(90))
            s.box((0, -.1, 1.15), (2., 2.2, 1.), col, taper=(.72, .7)); s.box((0, -.5, 1.7), (1.1, 1.2, .3), 'dark')
            s.box((0, 1.02, 1.12), (.9, .2, .28), glow)
            s.gun((0, .7, 1.1), 2.6, .17, twin=twin)
        s.M = old; return s
    def greeble(s, q, n, h=.2, size=.12, col=('dark', 'gun', 'black'), sym=False, M=None, glow=0., gcol='gred'):
        """🏙 Scatter small boxes over the quad q."""
        q = [V(p) for p in q]; u, v = q[1]-q[0], q[3]-q[0]; nn = u.cross(v).normalized()
        R = Matrix((u.normalized(), nn.cross(u.normalized()), nn)).transposed().to_4x4(); big = min(u.length, v.length)
        for _ in range(n):
            a, b = s.rng.random(), s.rng.random(); p = q[0].lerp(q[1], a).lerp(q[3].lerp(q[2], a), b)
            dx, dy, dz = (big*size*s.rng.uniform(.5, 1.7), big*size*s.rng.uniform(.5, 2.6), h*s.rng.uniform(.3, 1))
            T = (M or Matrix()) @ at(*p) @ R; g = s.rng.random() < glow
            old = s.M; s.M = s.M @ T if not sym else s.M
            if sym:
                for side in (1, -1): s.M = (Matrix.Scale(-1, 4, (1, 0, 0)) if side < 0 else Matrix()) @ old @ T; s.box((0, 0, dz/2), (dx, dy, dz), gcol if g else s.rng.choice(col), bevel=0)
            else: s.box((0, 0, dz/2), (dx, dy, dz), gcol if g else s.rng.choice(col), bevel=0)
            s.M = old
        return s
    def canopy(s, secs, col='glassr', frame='dark', t=.07, ribs=True, M=None):
        """🪟 Faceted canopy with frame struts along every glass edge."""
        s.loft(secs, col, M=M, bevel=0); n = len(secs[0])
        for q in secs:
            for i in range(n-1): s.bar(q[i], q[i+1], t, frame, M=M, bevel=0, vary=.05)
        for a, b in zip(secs, secs[1:]):
            for i in range(n):
                if (V(a[i])-V(b[i])).length > t: s.bar(a[i], b[i], t, frame, M=M, bevel=0, vary=.05)
        return s
    # 📦 output ---------------------------------------------------------------
    def build(s, coll=None, ao=28, parent=None, offset=(0, 0, 0), aodist=.22):
        allv, allf = [], []
        for lay in ('hull', 'glow', 'rock'):
            for vs, fs in s.layers[lay]: o = len(allv); allv += vs; allf += [[i+o for i in f] for f, _ in fs]
        if not allv: allv, allf = s.layers['glass'][0][0], [f for f, _ in s.layers['glass'][0][1]]
        tree = BVHTree.FromPolygons(allv, allf); lo = [min(v[i] for v in allv) for i in range(3)]; hi = [max(v[i] for v in allv) for i in range(3)]
        size = max(h-l for h, l in zip(hi, lo)); dist = size*aodist; s.size = size
        rr = random.Random(5); dirs = []
        while len(dirs) < ao:
            d = V((rr.gauss(0, 1), rr.gauss(0, 1), rr.gauss(0, 1))).normalized(); dirs.append(d)
        root = bpy.data.objects.new(s.name, None); (coll or bpy.context.scene.collection).objects.link(root); root.location = offset
        if parent: root.parent = parent
        for lay, parts in s.layers.items():
            if not parts: continue
            vs, fs, cs = [], [], []
            for pv, pf in parts: o = len(vs); vs += pv; fs += [[i+o for i in f] for f, _ in pf]; cs += [c for _, c in pf]
            me = bpy.data.meshes.new(f'{s.name}_{lay}'); me.from_pydata(vs, [], fs); me.update()
            uva, caa = [0.]*(2*len(me.loops)), [1.]*(4*len(me.loops)); cache = {}
            for p in me.polygons:
                n = p.normal; ax = max(range(3), key=lambda i: abs(n[i])); c = cs[p.index]
                for li in p.loop_indices:
                    co = me.vertices[me.loops[li].vertex_index].co
                    uva[li*2:li*2+2] = [q/abs(s.uv) for q in ((co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y))]
                    k = 1.
                    if lay in ('hull', 'rock') and ao:
                        key = (round(co.x, 2), round(co.y, 2), round(co.z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1))
                        if key not in cache:
                            o = co.lerp(p.center, .06)+n*size*.0012; hit = tot = 0.
                            for d in dirs:
                                w = d.dot(n); dd = d
                                if w < 0: dd, w = -d, -w
                                tot += w; h = tree.ray_cast(o, dd, dist)
                                if h[0] is not None: hit += w*(1-h[3]/dist)**.6
                            cache[key] = max(.16, 1-1.05*hit/tot)
                        k = cache[key]
                    caa[li*4:li*4+3] = (c[0]*k, c[1]*k, c[2]*k)
            me.uv_layers.new(name='UVMap').data.foreach_set('uv', uva); me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', caa)
            if lay != 'glow':
                me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(32))
            me.materials.append(material(lay)); ob = bpy.data.objects.new(f'{s.name}_{lay}', me); (coll or bpy.context.scene.collection).objects.link(ob); ob.parent = root
        s.tris = sum(len(f)-2 for L in s.layers.values() for _, fs in L for f, _ in fs); print(f'🛠  {s.name}: {s.tris} tris, size {size:.1f}')
        return root

def material(kind):
    """🎨 hull / glow / glass / rock, all tinted by vertex colour."""
    if kind in bpy.data.materials: return bpy.data.materials[kind]
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
    if kind == 'glow':
        b.inputs['Base Color'].default_value = (0, 0, 0, 1); nt.links.new(vc.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2.2
    elif kind == 'glass':
        nt.links.new(vc.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .06; b.inputs['Metallic'].default_value = .6
    else:
        pre = 'rock' if kind == 'rock' else 'hull'
        def tex(n, srgb):
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{ROOT}/public/assets/textures/{n}.jpg', check_existing=True)
            t.image.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'; return t
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
        nt.links.new(tex(pre+'_color', True).outputs[0], mix.inputs[6]); nt.links.new(vc.outputs[0], mix.inputs[7]); nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex(pre+'_normal', False).outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
        if pre == 'hull':
            sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('hull_orm', False).outputs[0], sp.inputs[0])
            nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
        else: b.inputs['Roughness'].default_value = .95
    return m

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def export(root, path):
    bpy.ops.object.select_all(action='DESELECT')
    def sel(o): o.select_set(True); [sel(c) for c in o.children]
    loc = root.location.copy(); root.location = (0, 0, 0); sel(root)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_image_format='NONE', export_vertex_color='ACTIVE',
        export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_yup=True, export_animations=False, export_apply=False)
    root.location = loc

def studio(samples=48, res=(1200, 700), space=False):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.055, .065, .085, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.6
    def sun(e, r, c): d = bpy.data.lights.new('S', 'SUN'); d.energy, d.color, d.angle = e, c, .1; o = bpy.data.objects.new('S', d); o.rotation_euler = [math.radians(a) for a in r]; sc.collection.objects.link(o)
    sun(5, (48, 0, 140), (1, .95, .88)); sun(3, (70, 0, -75), (.55, .7, 1)); sun(1.2, (-60, 0, 10), (1, .5, .4))
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50; cam.data.clip_end = 1e5
    return cam

def shoot(cam, root, path, az=32, el=20, k=1.25):
    """📸 Three-quarter view, like the references (nose toward camera, to the right)."""
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    def rec(o):
        if o.type == 'MESH': pts.extend(o.matrix_world @ V(c) for c in o.bound_box)
        [rec(c) for c in o.children]
    bpy.context.view_layer.update(); rec(root); lo = V([min(p[i] for p in pts) for i in range(3)]); hi = V([max(p[i] for p in pts) for i in range(3)])
    c = (lo+hi)/2; R = (hi-lo).length/2; a, e = math.radians(az), math.radians(el)
    d = V((math.sin(a)*math.cos(e), math.cos(a)*math.cos(e), math.sin(e))); cam.location = c+d*R*2.55*k/1.25
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_start = R*.01
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

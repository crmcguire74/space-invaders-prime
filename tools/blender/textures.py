"""🎨 Procedural tiling textures shared by every ship, rock and structure.
Run: blender -b --python tools/blender/textures.py"""
import numpy as np, bpy, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public/assets/textures')
N = 1024
rng = np.random.default_rng(7)

def noise(n, cells, seed):
    r = np.random.default_rng(seed); g = r.random((cells, cells))
    t = np.arange(n) / n * cells; i = t.astype(int); f = t - i; f = f*f*(3-2*f)
    a = g[i % cells][:, i % cells]; b = g[i % cells][:, (i+1) % cells]
    c = g[(i+1) % cells][:, i % cells]; d = g[(i+1) % cells][:, (i+1) % cells]
    fx, fy = f[None, :], f[:, None]
    return (a*(1-fx)+b*fx)*(1-fy) + (c*(1-fx)+d*fx)*fy

def fbm(n, cells, octs, seed):
    out, amp, tot = np.zeros((n, n)), 1, 0
    for o in range(octs):
        c = cells * 2**o
        if c > n//2: break
        out += noise(n, c, seed+o)*amp; tot += amp; amp *= .55
    return out/tot

def save(name, arr, q=90, srgb=True):
    h, w = arr.shape[:2]
    if arr.ndim == 2: arr = np.repeat(arr[:, :, None], 3, 2)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(arr, 0, 1)
    img = bpy.data.images.new(name, w, h); img.pixels.foreach_set(px[::-1].ravel())
    img.filepath_raw = os.path.join(OUT, name + '.jpg'); img.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = q
    img.save(filepath=img.filepath_raw, quality=q); print('🖼', name)

def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))*k
    n = np.stack([-dx, dy, np.ones_like(h)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n*.5+.5

def split(x, y, w, h, d, out):
    """✂️ Recursively cut a tile into armour panels."""
    if d == 0 or (min(w, h) < 90) or (d < 4 and rng.random() < .22): out.append((x, y, w, h)); return
    k = rng.uniform(.3, .7)
    if (w > h) ^ (rng.random() < .12): c = int(w*k); split(x, y, c, h, d-1, out); split(x+c, y, w-c, h, d-1, out)
    else: c = int(h*k); split(x, y, w, c, d-1, out); split(x, y+c, w, h-c, d-1, out)

def hull():
    panels = []; split(0, 0, N, N, 6, panels)
    hgt, tone, line = np.ones((N, N))*.5, np.ones((N, N)), np.zeros((N, N))
    yy, xx = np.mgrid[0:N, 0:N]
    for (x, y, w, h) in panels:
        lx, ly = xx[y:y+h, x:x+w]-x, yy[y:y+h, x:x+w]-y
        d = np.minimum.reduce([lx, w-1-lx, ly, h-1-ly]).astype(float)
        c = min(w, h)*.18 if rng.random() < .45 else 0      # chamfered corners
        if c: d = np.minimum(d, np.minimum((lx+ly-c), (w-lx+h-ly-c))*.7)
        lvl = rng.uniform(-.12, .12)
        hgt[y:y+h, x:x+w] = .5 + lvl + np.clip(d/4, -1, 1)*.18
        tone[y:y+h, x:x+w] = rng.uniform(.74, 1.0)
        line[y:y+h, x:x+w] = np.clip(1-d/2.6, 0, 1)
        wear = np.exp(-np.clip(d-3, 0, None)/5)*(d > 2)
        tone[y:y+h, x:x+w] += wear*.16*noise(N, 64, 3)[y:y+h, x:x+w]
        if rng.random() < .5 and min(w, h) > 70:            # inset hatch
            hw, hh = int(w*rng.uniform(.2, .45)), int(h*rng.uniform(.2, .45))
            hx, hy = x+int((w-hw)*rng.random()), y+int((h-hh)*rng.random())
            hgt[hy:hy+hh, hx:hx+hw] -= .14; tone[hy:hy+hh, hx:hx+hw] *= rng.choice([.55, .8, 1.1])
            line[hy:hy+hh, hx:hx+2] = line[hy:hy+hh, hx+hw-2:hx+hw] = .7
            line[hy:hy+2, hx:hx+hw] = line[hy+hh-2:hy+hh, hx:hx+hw] = .7
            if rng.random() < .5:
                for s in range(hy+6, hy+hh-6, 10): hgt[s:s+5, hx+5:hx+hw-5] += .2; line[s+5:s+8, hx+5:hx+hw-5] = .8
        for (rx, ry) in ((10, 10), (w-10, 10), (10, h-10), (w-10, h-10)):  # rivets
            if min(w, h) > 60 and c == 0:
                m = (lx-rx)**2+(ly-ry)**2 < 7; hgt[y:y+h, x:x+w][m] += .2; tone[y:y+h, x:x+w][m] *= .8
    grime = fbm(N, 5, 6, 20); streak = fbm(N, 9, 5, 40); fine = noise(N, 512, 60)
    scr = np.zeros((N, N))
    for _ in range(150):
        x, y, a, L = rng.integers(N), rng.integers(N), rng.uniform(0, 6.3), rng.integers(15, 90)
        t = np.arange(L); scr[(y+(np.sin(a)*t)).astype(int) % N, (x+(np.cos(a)*t)).astype(int) % N] = rng.uniform(.3, 1)
    tone = tone*(.72+.42*grime) * (1-.25*np.clip(streak-.55, 0, 1)*3) + scr*.22 + (fine-.5)*.05
    alb = np.clip(tone*(1-line*.78), 0, 1)
    alb3 = np.stack([alb*1.0, alb*.985, alb*.965], 2)
    rough = np.clip(.36+.42*grime+.25*line-scr*.25+(fine-.5)*.08, .18, 1)
    metal = np.clip(.72-.5*line-.25*np.clip(grime-.55, 0, 1)*2, 0, 1)
    save('hull_color', alb3); save('hull_normal', normal(hgt*1+scr*-.05+grime*.1, 5), 93)
    save('hull_orm', np.stack([1-line*.6, rough, metal], 2))

def rock():
    h = fbm(N, 4, 8, 100); r = 1-np.abs(fbm(N, 6, 7, 130)*2-1); cr = np.zeros((N, N))
    yy, xx = np.mgrid[0:N, 0:N]
    for _ in range(70):
        cx, cy, R = rng.integers(N), rng.integers(N), rng.uniform(8, 75)*rng.random()+6
        dx = np.minimum(abs(xx-cx), N-abs(xx-cx)); dy = np.minimum(abs(yy-cy), N-abs(yy-cy)); d = np.sqrt(dx*dx+dy*dy)/R
        cr += np.where(d < 1, (d*d-1)*.5, np.exp(-(d-1)*5)*.22)*min(1, R/40+.2)
    H = h*1.2 + r*.5 + cr*.45
    tone = np.clip(.3+.75*(H-H.min())/(H.max()-H.min()), 0, 1)*(.8+.3*fbm(N, 16, 5, 170))
    save('rock_color', np.stack([tone, tone*.97, tone*.93], 2)); save('rock_normal', normal(H, 9), 92)

os.makedirs(OUT, exist_ok=True); hull(); rock()

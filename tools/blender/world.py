"""🪨 Asteroids, debris, stations, gates, ground targets, pickups and planets."""
from kit import *
from enemies import shell, eyeball, bastion

def asteroid(seed, sub=4, r=10., squash=(1, .8, .9), craters=9):
    k = Kit(f'asteroid_{seed}', uv=9, bevel=0, seed=seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); o = V((seed*7.3, seed*3.1, seed*1.7))
    cs = [(V([k.rng.gauss(0, 1) for _ in range(3)]).normalized(), k.rng.uniform(.18, .55)) for _ in range(craters)]
    cuts = [(V([k.rng.gauss(0, 1) for _ in range(3)]).normalized(), k.rng.uniform(.72, .95)) for _ in range(7)]
    for v in bm.verts:
        n = v.co.normalized(); d = 1+.34*mnoise.fractal(n*1.3+o, 1., 2., 3)+.13*mnoise.fractal(n*4+o, 1., 2., 3)
        for c, h in cuts: q = n.dot(c); d = min(d, h/q) if q > .3 else d            # flat fracture faces
        for c, w in cs:
            a = n.angle(c)/w
            if a < 1.35: d += w*.3*((a*a-1)*.8 if a < 1 else .28*(1.35-a)/.35)
        d += .035*mnoise.fractal(n*9+o, 1., 2., 2); v.co = V([a*b for a, b in zip(n*d*r, squash)])
    k.put(bm, 'rock', bevel=0, layer='rock', vary=.05); return k
def asteroid_1(): return asteroid(1)
def asteroid_2(): return asteroid(2, squash=(1.3, .8, .8))
def asteroid_3(): return asteroid(3, sub=3, squash=(.8, 1, .75))
def asteroid_4(): return asteroid(4, sub=3, squash=(1, 1.35, .9), craters=5)
def asteroid_5(): return asteroid(5, sub=3, squash=(1.1, .7, 1))

def debris_plate():
    k = Kit('debris_plate', uv=6, bevel=.06, seed=31); pts = [(-4, -3, 0, .4), (-1, -3.6, .3, .4), (3.4, -2, -.2, .4), (4.2, 1, .2, .4), (1.6, 1.4, .1, .4), (1.2, 3.4, .5, .4), (-2.6, 2.6, 0, .4), (-3.2, .2, -.3, .4)]; k.slab(pts, 'grey')
    for i in range(5): k.box((-3+i*1.5, -.4, -.35), (.25, 5-abs(i-2)*.9, .4), 'dark')
    k.greeble([(-2, -2, .3), (2, -2, .3), (1, 1, .3), (-2, 1, .3)], 12, .5, .14, ('grey', 'dark')); k.bar((1.5, 1.4, .1), (2.6, 3.6, .9), .2, 'dark'); return k
def debris_girder():
    k = Kit('debris_girder', uv=6, bevel=.04, seed=32)
    for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1)): k.bar((x, -8, z), (x*1.1, 6+x*1.5+z, z), .36, 'grey')
    for i in range(7):
        y = -7+i*2
        for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): k.bar((a[0], y, a[1]), (b[0], y+2*(i % 2), b[1]), .2, 'dark')
    k.slab([(-1.4, -6, 1.3, .2), (1.4, -6, 1.3, .2), (1.6, -1, 1.4, .2), (-1, -2, 1.3, .2)], 'white'); return k
def debris_engine():
    k = Kit('debris_engine', uv=6, bevel=.06, seed=33); k.engine((0, 0, 0), 2.4, 7, 'grey', 'dark', hot='black'); k.slab([(2, 2, .4, .3), (6, 0, 0, .3), (5, -2, -.2, .3), (2, -2, .3, .4)], 'white'); k.greeble([(-1, 3.4, 1), (1, 3.4, 1), (1, 3.4, -1), (-1, 3.4, -1)], 9, 1.4, .2); return k
def debris_cabin():
    k = Kit('debris_cabin', uv=6, bevel=.06, seed=34); k.plates([sec(5, 2, 1.6, top=.7), sec(2, 4, 3.4, top=.7), sec(-2, 4.4, 3.8, top=.7), sec(-4, 4, 3.2, top=.7)], 'white', h=.14, skip=.25, alt=('wred', .15))
    for i in range(9): a = i*.7; k.bar((math.cos(a)*1.2, -4, math.sin(a)), (math.cos(a)*1.7, -5-k.rng.random()*2.4, math.sin(a)*1.5), .2, 'dark')
    k.box((0, 3.4, 1.15), (1.6, 1.6, .3), 'glassb', r=(-28, 0, 0)); return k

def station():
    """🛰 Ringhold Station: stacked decks on masts, like the one outside the cockpit reference. ~300 m tall."""
    k = Kit('station', uv=40, bevel=.5, seed=35); Mz = rot(90)
    k.turned([(-120, 5), (-118, 9), (-60, 9), (-58, 13), (40, 13), (42, 9), (110, 7), (112, 3)], 'grey', n=12, M=Mz)
    for z, r, h in ((62, 62, 9), (40, 84, 12), (8, 54, 8), (-34, 70, 10), (-72, 40, 8)):
        k.turned([(z-h/2, r*.82), (z-h*.2, r), (z+h*.3, r), (z+h/2, r*.9)], 'white' if h > 9 else 'grey', n=12, M=Mz); k.turned([(z-h*.14, r*1.008), (z+h*.14, r*1.008)], 'gcyan' if r > 60 else 'gorange', n=12, M=Mz, bevel=0)
        for i in range(12):
            a = (i+.5)/12*math.tau; c, s = math.cos(a), math.sin(a); k.box((c*r*.965, s*r*.965, z+.3), (4, r*.16, h*.95), 'grey' if i % 3 else 'wred', r=(0, 0, math.degrees(a)))
            k.greeble([(c*r*.3, s*r*.3, z+h/2), (c*r*.8, s*r*.8, z+h/2), (c*r*.8+s*9, s*r*.8-c*9, z+h/2), (c*r*.3+s*9, s*r*.3-c*9, z+h/2)], 7, 9, .28, ('white', 'grey', 'dark'), glow=.12, gcol='gwhite')
    for a in range(4):
        q = a*math.pi/2+.4; c, s = math.cos(q), math.sin(q); L = 130+20*(a % 2); z = 40 if a % 2 else -34; k.bar((c*40, s*40, z), (c*L, s*L, z), 5, 'dark')
        for i in range(3): k.box((c*(L-10-i*17), s*(L-10-i*17), z), (13, 30, 7), 'white' if i % 2 else 'grey', r=(0, 0, math.degrees(q))); k.box((c*(L-10-i*17), s*(L-10-i*17), z-4), (8, 24, 1), 'gblue', r=(0, 0, math.degrees(q)))
        k.box((c*(L+4), s*(L+4), z), (10, 16, 16), 'wred', r=(0, 0, math.degrees(q))); k.box((c*(L+2), s*(L+2), z), (26, 70, .8), 'glassb', r=(0, 18, math.degrees(q)))
    for x, y, h in ((4, 0, 60), (-6, 5, 44), (0, -8, 34)): k.tube((x, y, 108), (x, y, 112+h), 1, .2, 6, 'dark'); k.box((x, y, 112+h), (1.6, 1.6, 1.6), 'gred')
    for x, y in ((30, 50), (-50, 20), (20, -56)): k.turret((x, y, 46.5), 5, col='white', glow='gblue')
    return k

def navgate():
    """⭕ Nav ring, 40 m across."""
    k = Kit('navgate', uv=8, bevel=.1, seed=36); k.ring(20, .5, .5, n=48, col='gcyan', bevel=0)
    for i in range(6):
        a = i*60; k.ring(20, 2., 3., a0=a+6, a1=a+54, n=8, col='white' if i % 2 else 'grey'); k.ring(20, 2.5, 1, a0=a+16, a1=a+44, n=5, col='gcyan', bevel=0); k.box((math.cos(math.radians(a))*20.6, 0, math.sin(math.radians(a))*20.6), (3.4, 4, 2.6), 'dark', r=(0, -a, 0)); k.box((math.cos(math.radians(a))*18.7, 0, math.sin(math.radians(a))*18.7), (.4, 1.6, 1.), 'gwhite', r=(0, -a, 0))
    return k
def mine():
    k = Kit('mine', uv=5, bevel=.04, seed=37); k.turned([(math.cos(i/8*math.pi)*1.6, math.sin(i/8*math.pi)*1.6) for i in range(9)], 'dark', n=14); k.ring(1.62, .2, .3, n=20, col='gred', bevel=0)
    for d in [V((x, y, z)).normalized() for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if (x, y, z) != (0, 0, 0) and abs(x)+abs(y)+abs(z) != 2]: k.tube(d*1.5, d*2.5, .24, .05, 6, 'gun')
    return k
def pylon():
    """🗼 Kharos power relay. Base at z = 0, 90 m tall."""
    k = Kit('pylon', uv=18, bevel=.25, seed=38); k.turned([(-20, 26), (2, 24), (6, 17), (10, 15)], 'rust', n=8, M=rot(90)); k.turned([(8, 9), (40, 6), (70, 5), (74, 8)], 'dark', n=8, M=rot(90))
    for i in range(4): a = i*90+45; c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); k.loft([sec(0, 7, 6), sec(46, 3, 3.5), sec(84, 2, 2)], 'gun', M=at(c*19, s*19, 2) @ rot(0, 0, a+90) @ rot(78)); k.box((c*12, s*12, 30), (1, 2.5, 26), 'gred', r=(0, 0, a))
    for z in (24, 44, 62): k.ring(11-z*.06, 2, 3, n=16, col='gun', M=at(0, 0, z) @ rot(90)); k.ring(10-z*.06, 1, 1.4, n=16, col='gred', M=at(0, 0, z) @ rot(90))
    T = at(0, 0, 82); old = k.M; k.M = T; k.turned([(math.cos(i/10*math.pi)*9, math.sin(i/10*math.pi)*9) for i in range(11)], 'gred', n=18, M=rot(90)); shell(k, 10, .1, gap=.04, lat=5, lon=8, cut=lambda d, i, j: j % 2 == 0); k.M = old; return k
def flak():
    k = Kit('flak', uv=7, bevel=.08, seed=39); k.turned([(-6, 7), (.5, 6), (2, 4.5)], 'rust', n=8, M=rot(90)); k.turret((0, 0, 1.6), 2.4, col='rust'); k.ring(5, .4, .5, n=16, col='gred', M=at(0, 0, 1.6) @ rot(90)); return k
def tunnel():
    """🕳 One 60 m length of reactor tunnel, 46 m inner radius, open along Y."""
    k = Kit('tunnel', uv=30, bevel=.3, seed=40); n = 16; R = 46
    for i in range(n):
        a0, a1 = math.tau*i/n, math.tau*(i+1)/n; p = lambda a, r, y: V((math.cos(a)*r, y, math.sin(a)*r)); k.slab([(0, 0, 0, 1)]*3) if False else None
        q = [p(a0, R+3, -30), p(a1, R+3, -30), p(a1, R+3, 30), p(a0, R+3, 30)]; bm = bmesh.new(); bm.faces.new([bm.verts.new(v) for v in q]); k.put(bm, 'black', bevel=0)
        c = (a0+a1)/2; nn = V((-math.cos(c), 0, -math.sin(c)))
        for j, (y0, y1) in enumerate(((-29, -11), (-10, 9), (10, 29))):
            g = .016; q = [p(a0+g, R+2.5, y0), p(a1-g, R+2.5, y0), p(a1-g, R+2.5, y1), p(a0+g, R+2.5, y1)]; k.plate(q, nn*k.rng.uniform(1, 4), k.rng.choice(('gun', 'dark', 'rust')))
        if i % 4 == 0: k.bar(p(c, R-2.4, -28), p(c, R-2.4, 28), 1., 'gred')
        if i % 4 == 2: k.tube(p(c, R-3, -30), p(c, R-3, 30), 1.6, 1.6, 8, 'dark')
    for y in (-30, 0): k.ring(R-1.5, 5, 3.4, n=32, col='gun', M=at(0, y, 0)); k.ring(R-4.2, .6, 1., n=32, col='gred', M=at(0, y, 0), bevel=0)
    return k
def barrier():
    """⚙️ Rotating tunnel hazard: three blades across a 46 m bore."""
    k = Kit('barrier', uv=18, bevel=.3, seed=41); k.turned([(-4, 6), (4, 6)], 'dark', n=12); k.turned([(3.6, 4), (4.6, 3)], 'gred', n=12); k.ring(44, 4, 5, n=32, col='rust')
    for a in (0, 120, 240): k.slab([(5, -3, 0, 4), (43, -2, 0, 3), (43, 2, 0, 3), (5, 3, 0, 4)], 'gun', M=rot(0, a, 0)); k.box((24, 2.9, 0), (30, .5, .8), 'gred', M=None) if False else None
    for a in (0, 120, 240): old = k.M; k.M = rot(0, a, 0); k.box((24, 2.9, 0), (34, .5, .8), 'gred'); k.box((24, 0, 2.2), (34, 2, .5), 'gorange'); k.M = old
    return k
def crowngate():
    """👑 The Crown Gate: 560 m ring, hub removed, four anchor cradles and a crown of spikes."""
    k = Kit('crowngate', uv=60, bevel=.8, seed=42); R = 280; k.ring(R, 30, 40, n=72, col='dark', bevel=0); k.ring(R-17, 3, 14, n=72, col='gred', bevel=0)
    for q in range(8):
        k.ring(R, 38, 50, a0=q*45+6, a1=q*45+39, n=8, col='gun'); k.ring(R+2, 44, 20, a0=q*45+10, a1=q*45+35, n=6, col='rust'); k.ring(R+4, 16, 53, a0=q*45+13, a1=q*45+32, n=6, col='gred', bevel=0)
        for j in range(4): k.ring(R, 45, 57, a0=q*45+8+j*9, a1=q*45+10+j*9, n=1, col='lite')
    for q in range(24):
        a = q*15+7.5; M = rot(0, -a, 0); L = 110 if q % 6 == 2 or q % 6 == 3 else 62 if q % 2 else 84; old = k.M; k.M = M; k.scythe([(R+14, 0, 0, 20, 12, (0, 0, 1)), (R+14+L*.5, 8, 0, 13, 8, (0, 0, 1)), (R+14+L, 24, 0, .6, .5, (0, 0, 1))], 'gun', glow=(0, 1, 0, 1.6)); k.M = old
    for q in range(4):
        a = q*90+45; old = k.M; k.M = rot(0, -a, 0)
        for s in (1, -1): k.scythe([(R-14, 0, s*34, 22, 16, (0, 0, 1)), (R-44, 0, s*34, 15, 12, (0, 0, 1)), (R-66, 0, s*17, 1, 1, (0, 0, 1))], 'rust')
        k.box((R-20, 0, 0), (26, 44, 46), 'dark'); k.M = old
    return k
def anchor():
    """🎯 Gate anchor node, 20 m."""
    k = Kit('anchor', uv=14, bevel=.16, seed=43); k.turned([(math.cos(i/10*math.pi)*10, math.sin(i/10*math.pi)*10) for i in range(11)], 'gred', n=18); shell(k, 11.5, .1, gap=.05, lat=6, lon=10, cut=lambda d, i, j: (i+j) % 2 == 0)
    for a in (0, 90): k.ring(13, 1.6, 2.4, n=24, col='gun', M=rot(0, 0, a))
    return k
def generator():
    """🛡 Sovereign shield generator dome, 24 m."""
    k = Kit('generator', uv=14, bevel=.16, seed=44); k.turned([(-3, 15), (2, 15), (5, 11)], 'rust', n=12, M=rot(90)); k.turned([(4, 9.6), (9, 9.2), (14, 6), (16.5, 1)], 'gred', n=16, M=rot(90))
    for a in range(0, 360, 45): old = k.M; k.M = rot(0, 0, a); k.slab([(13, -1.2, 3, 2), (13, 1.2, 3, 2), (6, .8, 15, 1.4), (1, 0, 18, 1), (6, -.8, 15, 1.4)], 'gun'); k.M = old
    return k
def _pick(name, col, seed):
    k = Kit(name, uv=4, bevel=.05, seed=seed)
    for a in (0, 90): k.ring(2.3, .22, .5, n=24, col='white' if a else 'grey', M=rot(0, 0, a))
    k.ring(2.0, .12, .2, n=24, col=col, bevel=0); return k
def pickup_hull():
    k = _pick('pickup_hull', 'ggreen', 45); k.box((0, 0, 0), (2, .7, .7), 'ggreen'); k.box((0, 0, 0), (.7, .7, 2), 'ggreen'); return k
def pickup_missile():
    k = _pick('pickup_missile', 'gorange', 46)
    for x in (-.45, .45): k.turned([(-1.2, .26), (.6, .26), (1.3, .02)], 'white', n=10, M=at(x, 0, 0)); k.turned([(-1.3, .2), (-1.18, .24)], 'gorange', n=10, M=at(x, 0, 0)); k.box((x, -.9, 0), (.9, .5, .06), 'wred')
    return k
def pickup_emp():
    k = _pick('pickup_emp', 'gcyan', 47); k.turned([(math.cos(i/8*math.pi)*.8, math.sin(i/8*math.pi)*.8) for i in range(9)], 'gblue', n=14); k.ring(1.15, .14, .24, n=18, col='grey', M=rot(90)); return k
def missile():
    k = Kit('missile', uv=4, bevel=.03, seed=48); k.turned([(-1.6, .2), (.9, .2), (1.7, .02)], 'white', n=10); k.turned([(-1.72, .15), (-1.58, .18)], 'gblue', n=10)
    for a in range(0, 360, 90): k.slab([(.15, -.7, 0, .05), (.6, -1.3, 0, .04), (.6, -1.6, 0, .04), (.15, -1.55, 0, .05)], 'wred', M=rot(0, a, 0))
    return k
def wreck():
    """🚢 Dead Haven frigate for the Veil, snapped amidships."""
    k = Kit('wreck', uv=24, bevel=.25, seed=49); k.plates([sec(95, 6, 5, top=.7), sec(70, 18, 12, top=.7), sec(40, 24, 18, top=.7), sec(12, 26, 20, top=.7)], 'grey', h=.7, gap=.25, skip=.28, alt=('white', .3)); k.M = at(10, -14, -8) @ rot(14, 9, -11)
    k.plates([sec(-2, 25, 19, top=.7), sec(-30, 27, 21, top=.7), sec(-64, 22, 18, top=.7)], 'grey', h=.7, gap=.25, skip=.3, alt=('wred', .15)); k.box((0, -34, 15), (12, 20, 11), 'dark', taper=(.8, .8)); k.engine((9, -70, 0), 6, 16, 'grey', 'black', hot='black', sym=True); k.M = Matrix()
    for i in range(26): a = k.rng.uniform(0, math.tau); r = k.rng.uniform(3, 9); k.bar((math.cos(a)*r, 12, math.sin(a)*r), (math.cos(a)*r*1.2, 12-k.rng.uniform(3, 14), math.sin(a)*r*1.1), .6, 'dark')
    k.slab([(13, 60, 2, 1), (34, 46, 0, .8), (36, 36, 0, .8), (13, 30, 2, 1)], 'white'); return k
WORLD = [asteroid_1, asteroid_2, asteroid_3, asteroid_4, asteroid_5, debris_plate, debris_girder, debris_engine, debris_cabin, station, navgate, mine, pylon, flak, tunnel, barrier, crowngate, anchor, generator, pickup_hull, pickup_missile, pickup_emp, missile, wreck]

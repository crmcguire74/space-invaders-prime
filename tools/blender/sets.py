"""🎬 Story sets and the new tiers' machines: drill rigs, shipyard, station interiors, Haven ships."""
from kit import *
UP = rot(90)   # lathe axis Y -> Z

def drillrig():
    """⛏ Invader ice drill. Base at z = 0, 120 m tall, glowing core at 74 m."""
    k = Kit('drillrig', uv=20, bevel=.25, seed=61)
    for a in (45, 135, 225, 315):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); f, kn, t = V((c*44, s*44, -12)), V((c*35, s*35, 34)), V((c*9, s*9, 62))
        for p, q, w in ((f, kn, 6), (kn, t, 5)): k.bar(p, q, w, 'gun'); k.bar(p.lerp(q, .1), p.lerp(q, .9), w*1.25, 'rust', bevel=.4)
        k.bar(f.lerp(kn, .25)+V((c*4, s*4, 0)), f.lerp(kn, .8)+V((c*4, s*4, 0)), 1.1, 'gred'); k.turned([(-3, 7), (1, 8), (4, 5)], 'dark', n=8, M=at(f.x, f.y, 2) @ UP); k.turned([(-5, 4.6), (5, 4.6)], 'dark', n=10, M=at(kn.x, kn.y, kn.z) @ rot(0, 0, a))
        k.bar(kn, V((c*8, s*8, 26)), 1.6, 'dark')
        k.scythe([(c*10, s*10, 96, 8, 4, (c, s, .2)), (c*22, s*22, 110, 6, 3, (c, s, -.2)), (c*19, s*19, 132, .6, .5, (c, s, 0))], 'gun', glow=(0, 2, 0, .8))
    k.turned([(40, 11), (48, 16), (60, 17), (64, 12)], 'gun', n=10, M=UP); k.turned([(61, 10), (88, 9)], 'gred', n=14, M=UP); k.turned([(86, 13), (92, 15), (104, 9), (118, 3)], 'dark', n=8, M=UP)
    for i in range(8): a = i*math.tau/8; c, s = math.cos(a), math.sin(a); k.bar((c*13, s*13, 60), (c*12.4, s*12.4, 90), 2.6, 'rust', bevel=.3)
    for z in (68, 76, 84): k.ring(11.8, 1.6, 1.8, n=20, col='dark', M=at(0, 0, z) @ UP)
    # the bit: a screw that narrows into the ice
    k.turned([(-30, .6), (-4, 6), (8, 8), (40, 7)], 'dark', n=12, M=UP)
    for i in range(44):
        t = i/44; z = 38-t*64; a = t*math.tau*5; r = 11.5*(1-max(0, t-.45)*1.5); c, s = math.cos(a), math.sin(a); k.box((c*r*.72, s*r*.72, z), (r*.9, 3.6, 1.1), 'lite' if i % 3 else 'gorange', r=(18, 0, math.degrees(a)))
    return k

def crucible():
    """🌋 Shipyard crucible: a bowl of molten metal in a claw frame. 60 m."""
    k = Kit('crucible', uv=18, bevel=.25, seed=62); prof = [(-24, 6), (-20, 14), (-8, 23), (8, 26), (12, 26.5)]
    k.turned(prof, 'rust', n=20, M=UP); k.ring(24.6, 4.4, 2.4, n=24, col='dark', M=at(0, 0, 12.6) @ UP); k.turned([(12.2, 22.8), (12.7, 20), (13.3, 10), (13.6, .2)], 'ghot', n=24, M=UP)
    for z, r in ((-14, 20.4), (0, 26)): k.ring(r, 1.6, 2, n=28, col='gorange', M=at(0, 0, z) @ UP, bevel=0); k.ring(r+.6, 2.2, 1.2, n=28, col='dark', M=at(0, 0, z+2) @ UP)
    for i in range(6):
        a = i*60; old = k.M; k.M = rot(0, 0, a)
        k.scythe([(8, 0, -30, 9, 6, (0, 0, 1)), (27, 0, -22, 9, 6, (-.5, 0, 1)), (36, 0, 2, 7, 5, (-1, 0, 0)), (31, 0, 24, 5, 4, (-1, 0, -.4)), (21, 0, 34, .8, .6, (-1, 0, -1))], 'gun', glow=(1, 3, 0, 1.))
        k.box((31, 0, -4), (8, 6, 14), 'dark', r=(0, 8, 0)); k.M = old
    k.turned([(-40, 3), (-34, 9), (-26, 9), (-23, 6)], 'dark', n=10, M=UP); k.turned([(-41, 2), (-39.5, 3.4)], 'gorange', n=10, M=UP)
    return k

def gantry():
    """🏗 One shipyard hoop, 300 m radius, open at the bottom, with work arms and lamps pointing in."""
    k = Kit('gantry', uv=50, bevel=.7, seed=63); R = 300; k.ring(R, 22, 26, a0=-38, a1=218, n=40, col='dark', bevel=0)
    for i in range(9):
        a = -34+i*28; k.ring(R, 30, 34, a0=a, a1=a+20, n=5, col='rust' if i % 2 else 'gun'); k.ring(R-15.5, 1.6, 9, a0=a+2, a1=a+18, n=5, col='gorange', bevel=0)
        if i < 9:
            m = math.radians(a+24); c, s = math.cos(m), math.sin(m); old = k.M; k.M = rot(0, -(a+24), 0); L = 92+k.rng.random()*40
            k.box((R-20-L/2, 0, 0), (L, 9, 9), 'gun', taper=(1, 1)); k.box((R-20-L/2, 0, 5.4), (L*.9, 1.4, 1.2), 'gorange'); k.box((R-22-L, 0, 0), (16, 22, 22), 'dark'); k.box((R-31-L, 0, 0), (2, 15, 15), 'ghot')
            for sg in (-1, 1): k.scythe([(R-30-L, sg*12, 0, 9, 5, (0, 0, 1)), (R-46-L, sg*16, 0, 6, 4, (0, 0, 1)), (R-60-L, sg*7, 0, .6, .6, (0, 0, 1))], 'gun')
            k.M = old
    for a in (-38, 218): m = math.radians(a); k.box((math.cos(m)*R, 0, math.sin(m)*R), (44, 48, 44), 'gun', r=(0, -a, 0)); k.box((math.cos(m)*R, 0, math.sin(m)*R), (46, 20, 20), 'gred', r=(0, -a, 0))
    return k

def freighter():
    """🚚 Haven civilian hauler, 90 m, containers in rows."""
    k = Kit('freighter', uv=14, bevel=.16, seed=64); k.box((0, 0, 0), (5, 70, 5), 'dark'); rr = k.rng
    for y in range(-3, 4):
        for s in (-1, 1):
            for z in (-1, 1): k.box((s*5.6, y*9, z*4.4), (6, 8.2, 5.6), rr.choice(('white', 'grey', 'wred', 'tan', 'white')))
        k.ring(8.8, .8, 1, n=8, col='gun', M=at(0, y*9+4.5, 0))
    k.plates([sec(47, 5, 4, z=1, top=.7), sec(42, 10, 8, z=1, top=.7), sec(34, 11, 10, z=1, top=.8)], 'white', h=.3, gap=.1); k.box((0, 45, 3.4), (5, 3, 1.4), 'gwhite', r=(-30, 0, 0)); k.box((0, 37, 7), (6, 5, 3), 'grey')
    for s in (-1, 1): k.engine((s*6, -42, 0), 3.6, 15, 'grey', 'gblue', hot='gwhite'); k.box((s*11.2, 38, 1), (.5, 1, 1), 'gred' if s < 0 else 'ggreen')
    for y in range(-3, 4): k.box((0, y*9, 7.6), (.6, 3, .4), 'gorange')
    k.box((0, -35, 0), (18, 10, 9), 'grey'); return k

def frigate():
    """🚢 Haven Fleet frigate, 190 m, whole and proud: the same class that lies dead in the Veil."""
    k = Kit('frigate', uv=24, bevel=.25, seed=65)
    k.plates([sec(98, 5, 4, top=.7), sec(72, 17, 11, top=.7), sec(42, 24, 17, top=.7), sec(10, 27, 20, top=.7), sec(-28, 28, 21, top=.7), sec(-62, 23, 18, top=.7), sec(-72, 18, 14, top=.7)], 'white', h=.7, gap=.25, alt=('grey', .25))
    k.box((0, 60, 7.6), (5, 46, 1), 'wred', r=(-5, 0, 0)); k.plates([sec(-8, 9, 6, z=13, top=.7), sec(-24, 13, 12, z=16, top=.75), sec(-42, 12, 11, z=15, top=.75)], 'white', h=.4, gap=.15); k.box((0, -14, 20), (9, 1.4, 1.6), 'gwhite'); k.tube((0, -30, 21), (0, -32, 38), .5, .15, 6, 'dark'); k.box((0, -32, 38), (1, 1, 1), 'gred')
    for s in (-1, 1):
        for i in range(13): k.box((s*13.3, 48-i*7.4, 2.2), (.4, 3, .7), 'gwhite' if i % 4 else 'gorange')
        k.slab([(s*13, 2, 0, 3), (s*40, -26, -2, 1.4), (s*42, -48, -2, 1.2), (s*13, -44, 0, 3)], 'white'); k.box((s*41, -38, -2), (2.4, 30, 4), 'wred'); k.engine((s*9, -78, 0), 7, 20, 'grey', 'gblue', hot='gwhite')
    for y, z in ((34, 9.4), (4, 11)): k.turret((0, y, z), 2.2, col='white', glow='gblue')
    for y in (20, -10): k.turret((0, y, -9), 2., up=-1, col='grey', glow='gblue')
    return k

def figure(k, x=0, y=0, turn=0):
    """🧍 Commander Voss from behind: long coat, hands clasped at the back, hair tied up. 1.78 m."""
    old = k.M; k.M = old @ at(x, y, 0) @ rot(0, 0, turn); e = lambda z, w, d, x=0, y=0: [(x+math.cos(i/12*math.tau)*w/2, y+math.sin(i/12*math.tau)*d/2, z) for i in range(12)]; o = dict(bevel=0, vary=.03)
    for s in (-1, 1): k.loft([e(0, .11, .26, s*.1, .04), e(.09, .12, .2, s*.1), e(.5, .14, .15, s*.1)], 'black', **o)
    k.loft([e(.3, .62, .42, 0, -.02), e(.62, .5, .36), e(.98, .36, .26), e(1.1, .34, .24), e(1.34, .46, .27), e(1.43, .5, .24), e(1.475, .38, .21), e(1.52, .2, .17), e(1.57, .17, .17)], 'dark', **o)
    k.loft([e(1.53, .19, .18), e(1.585, .175, .17), e(1.59, .1, .1)], 'wred', **o); k.loft([e(1.56, .1, .11), e(1.62, .14, .17, 0, .01), e(1.68, .158, .2), e(1.74, .152, .195), e(1.79, .11, .14), e(1.81, .04, .05)], 'rustd', **o); k.turned([(math.cos(i/6*math.pi)*.065, math.sin(i/6*math.pi)*.065) for i in range(7)], 'black', n=10, M=at(0, -.125, 1.69), **o)
    for s in (-1, 1):
        k.tube((s*.225, 0, 1.43), (s*.3, -.06, 1.14), .068, .056, 10, 'dark', **o); k.tube((s*.3, -.06, 1.14), (s*.05, -.2, .98), .056, .042, 10, 'dark', **o); k.box((s*.19, 0, 1.475), (.13, .16, .025), 'brass', bevel=.006)
    k.turned([(math.cos(i/6*math.pi)*.06, math.sin(i/6*math.pi)*.06) for i in range(7)], 'tan', n=8, M=at(0, -.21, .97), **o); k.box((0, -.135, 1.1), (.37, .02, .06), 'brass', bevel=.004)
    k.M = old
def bridge_set():
    """🏛 Ringhold command bridge. The window faces +Y; floor at z = 0; the eye belongs around (0, -6, 1.7)."""
    k = Kit('bridge_set', uv=2.6, bevel=.02, seed=66); W, H, Y = 9, 5.4, 7.
    k.box((0, 0, -.1), (22, 18, .2), 'dark'); k.box((0, 0, H+1.2), (22, 18, .3), 'black')
    for i in range(9): k.box((-8+i*2, 1, .005), (.03, 12, .02), 'gblue' if i in (3, 5) else 'gun', bevel=0)
    k.box((0, 2.4, .1), (7, 6, .2), 'gun'); k.box((0, 5.45, .13), (7.1, .05, .1), 'gcyan'); k.box((0, -.55, .1), (7.1, .05, .1), 'gcyan')
    # window: tall leaning panes between heavy mullions
    for i in range(-4, 5):
        x = i*2.2; k.bar((x, Y, .3), (x*.94, Y-1.3, H+.9), .24 if i % 2 else .36, 'gun'); k.bar((x, Y-.18, .5), (x*.94, Y-1.45, H+.6), .05, 'gcyan' if i % 4 == 0 else 'dark')
    k.box((0, Y, .35), (20, .7, .7), 'gun'); k.box((0, Y-.3, .74), (19, .1, .06), 'gorange'); k.box((0, Y-1.3, H+.9), (20, .9, .6), 'gun'); k.bar((-9, Y-.55, 2.9), (9, Y-.55, 2.9), .1, 'dark')
    for s in (-1, 1):
        k.box((s*9.8, 0, 3), (1, 18, 7), 'dark')
        for i in range(5): k.box((s*9.1, -6+i*2.9, 3), (.8, .5, 7), 'gun'); k.box((s*8.66, -6+i*2.9, 3), (.05, .12, 5.4), 'gblue'); k.box((s*9.25, -4.6+i*2.9, 2.2), (.1, 1.8, 1.2), 'gcyan' if i % 2 else 'gorange'); k.box((s*9.18, -4.6+i*2.9, 2.2), (.1, 1.5, .9), 'black')
        for j in range(3):                                  # crew stations with lit screens
            y = 3.4-j*2.9; k.box((s*6.3, y, .5), (1.5, 2., 1.), 'dark', taper=(1, 1)); k.box((s*6., y, 1.02), (1., 1.9, .08), 'gun', r=(0, s*14, 0)); k.box((s*6.75, y, 1.45), (.08, 1.6, .8), 'black', r=(0, -s*12, 0)); k.box((s*6.69, y, 1.45), (.03, 1.46, .68), 'gcyan' if j != 1 else 'gorange', r=(0, -s*12, 0))
            for q in range(6): k.box((s*5.8, y-.75+q*.3, 1.11), (.3, .16, .02), k.rng.choice(('gorange', 'gblue', 'gcyan', 'dark')), r=(0, s*14, 0))
            k.loft([[(s*5.+math.cos(a/10*math.tau)*r, y+math.sin(a/10*math.tau)*r, z) for a in range(10)] for z, r in ((.45, .3), (.55, .33), (.6, .3))], 'black'); k.box((s*4.75, y, 1.), (.1, .5, .9), 'black', r=(0, -s*8, 0))
    # holo table behind the commander
    k.turned([(0, 1.1), (.75, .9), (.85, 1.35), (1., 1.4)], 'gun', n=16, M=at(0, 1.4, 0) @ UP); k.turned([(1., 1.18), (1.02, 1.15), (1.021, .1)], 'black', n=24, M=at(0, 1.4, 0) @ UP); k.ring(1.12, .03, .03, n=32, col='gcyan', M=at(0, 1.4, 1.03) @ UP, bevel=0); k.ring(.6, .02, .02, n=24, col='gblue', M=at(0, 1.4, 1.03) @ UP, bevel=0); k.ring(1.3, .05, .05, n=32, col='gorange', M=at(0, 1.4, 1.) @ UP, bevel=0)
    for i in range(7): k.box((0, -7+i*2.2, H+1.), (14-abs(i-3), .3, .3), 'gun'); k.box((0, -7+i*2.2, H+.82), (3, .1, .05), 'gwhite')
    return k
def voss():
    k = Kit('voss', uv=.8, bevel=.004, seed=67); figure(k); return k

def hangar():
    """🛫 Ringhold launch bay, 150 m long. Mouth faces +Y at y = 75, deck at z = -6."""
    k = Kit('hangar', uv=12, bevel=.14, seed=68); W, H = 26, 20; k.box((0, 0, -6.6), (W*2, 150, 1.2), 'dark'); k.box((0, 0, H-4), (W*2, 150, 1.5), 'black'); k.box((0, -75, 5), (W*2, 1.5, 26), 'gun')
    for s in (-1, 1): k.box((s*W, 0, 5), (1.5, 150, 26), 'black'); k.box((s*(W-2.6), 0, 2.2), (4, 148, .5), 'gun'); k.box((s*(W-4.7), 0, 2.5), (.3, 148, .3), 'gorange')
    for i in range(11):
        y = -72+i*14.4
        for s in (-1, 1):
            k.box((s*(W-1.4), y, 5), (2.4, 2.2, 25), 'grey'); k.box((s*(W-2.8), y, 9), (.3, .7, 9), 'gwhite'); k.bar((s*(W-1.6), y, 10), (s*(W-10), y, H-5), 1.7, 'gun'); k.box((s*3.4, y, -5.95), (.5, 5, .1), 'gcyan')
            if i % 2: k.box((s*19.5, y+6, -4.4), (5, 6, 3.2), k.rng.choice(('white', 'grey', 'tan', 'wred'))); k.box((s*18.8, y+2, -5), (3, 2.4, 2), 'grey')
        k.box((0, y, H-5.3), (W*2-12, 1.6, 1.4), 'grey'); k.box((0, y, H-6.1), (16, .6, .2), 'gwhite')
    for x in (-9, 9): k.box((x, 0, -5.97), (.5, 148, .08), 'gorange')
    k.box((0, 0, -5.98), (1.2, 148, .08), 'white'); k.box((0, 74.6, H-5), (W*2, 2, 2.6), 'wred')
    for s in (-1, 1): k.box((s*(W-1), 75, 4), (4, 3, 24), 'white'); k.box((s*(W-3.1), 76, 4), (.5, .5, 20), 'gcyan')
    return k

def pod():
    """🛌 The cradle Marrow was kept in. Open, empty, its cables cut. 3 m long, lying along Y."""
    k = Kit('pod', uv=1.6, bevel=.015, seed=69); k.loft([[(x*w, y, z*h) for x, z in ((1, .1), (.9, -.7), (.5, -1), (-.5, -1), (-.9, -.7), (-1, .1))] for y, w, h in ((-1.55, .4, .3), (-1.3, .62, .5), (1.1, .68, .55), (1.5, .45, .35))], 'gun')
    k.box((0, -.1, .03), (.95, 2.5, .05), 'gred', bevel=0); k.box((0, -.1, .05), (.8, 2.3, .06), 'black'); k.box((0, .95, .11), (.5, .36, .1), 'dark')
    k.M = at(.66, 0, .1) @ rot(0, 62, 0); k.loft([[(-x*w, y, z*h) for x, z in ((0, .02), (.3, .45), (.9, .5), (1.2, .02))] for y, w, h in ((-1.3, .9, .7), (.9, 1., .9), (1.4, .7, .6))], 'glassr', cap=False); k.bar((0, -1.3, 0), (0, 1.3, 0), .07, 'dark'); k.M = Matrix()
    for i in range(14):
        a = k.rng.uniform(-1.3, 1.3); s = k.rng.choice((-1, 1)); p = V((s*.6, a, -.1)); q = p+V((s*k.rng.uniform(.3, .8), k.rng.uniform(-.3, .3), -.35)); k.tube(p, q, .035, .03, 6, 'black'); k.tube(q, q+V((s*.2, k.rng.uniform(-.3, .3), .18)), .03, .02, 6, 'dark'); k.box(q+V((s*.2, 0, .18)), (.03, .03, .03), 'ghot', bevel=0)
    for y in (-1.1, 0, 1.1): k.ring(.78, .12, .16, a0=180, a1=360, n=10, col='rust', M=at(0, y, .02))
    return k
SETS = [drillrig, crucible, gantry, freighter, frigate, bridge_set, voss, hangar, pod]

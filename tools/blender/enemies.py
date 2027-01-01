"""👾 The Invader fleet. Every builder names the reference image it follows."""
from kit import *
from player import wing
X = V((1, 0, 0)); Z = V((0, 0, 1))

def arch(y, w, h, z): return [(w/2, y, z), (w*.42, y, z+h*.66), (w*.2, y, z+h), (-w*.2, y, z+h), (-w*.42, y, z+h*.66), (-w/2, y, z)]

def talon():
    """EnemyShip1: split-prong nose, red canopy, side intakes, outboard nacelles with forward blades and fins."""
    k = Kit('talon', uv=6, bevel=.05, seed=11)
    k.plates([sec(3.2, 2.3, 1.1, z=.0, top=.6), sec(1.0, 2.9, 1.7, z=.1, top=.55), sec(-1.6, 2.8, 1.9, z=.2, top=.55), sec(-4.6, 2.2, 1.6, z=.25, top=.6)], 'gun', h=.09, alt=('lite', .25))
    for a, b, c in ((8.0, 5.3, 'gun'), (5.25, 3.0, 'gun')): k.loft([[(x+.42+(8-y)*.03, yy, z) for x, yy, z in sec(y, .42+(8-y)*.13, .5+(8-y)*.13, z=-.34+(8-y)*.06, top=.55)] for y in (a, b)], c, sym=True)
    k.plate([(.66, 7.9, -.1), (1.34, 4.2, .2), (1.5, 4.2, -.28), (.72, 7.9, -.5)], (.07, .02, .02), 'red', sym=True); k.plate([(.95, 3.4, .55), (1.2, 2.2, .7), (1.52, 2.2, .1), (1.34, 3.4, .1)], (.07, 0, .05), 'red', sym=True)
    k.box((0, 6.2, -.3), (.55, 2.6, .36), 'black'); k.box((0, 4.3, .32), (.7, 1.5, .16), 'dark', r=(-7, 0, 0)); k.box((0, 4.3, .42), (.4, .7, .1), 'gun', r=(-7, 0, 0))
    k.canopy([arch(3.5, 1.0, .1, .48), arch(2.1, 1.5, .8, .6), arch(.6, 1.55, 1.02, .78), arch(-.6, 1.4, .9, .95)], 'glassr', 'gun', .11)
    k.loft([sec(-.6, 1.7, .9, z=1.35, top=.6), sec(-2.6, 1.9, .9, z=1.35, top=.6), sec(-4.8, 1.5, .8, z=1.2, top=.7)], 'gun'); k.box((0, -1.6, 1.86), (.9, 1.1, .16), 'dark')
    k.slab([(.5, -3.2, 2.0, .2), (.62, -4.2, 2.5, .15), (.7, -6.2, 2.9, .12), (.55, -5.6, 1.9, .2)], 'gun', sym=True); k.greeble([(-.8, -5, 1.6), (.8, -5, 1.6), (.8, -3, 1.8), (-.8, -3, 1.8)], 16, .4)
    k.engine((0, -6.0, .45), 1.05, 2.6, 'gun'); k.engine((1.25, -5.4, .1), .62, 2.2, 'gun', sym=True)
    # 🔥 chest intakes and wing bridge
    k.box((2.35, .1, .15), (1.5, 2.6, 1.6), 'gun', sym=True, taper=(.94, .96)); k.vent((2.4, 1.48, .12), (1.05, 1.15), 5, r=(0, 12, 0), frame='gun', sym=True, vertical=False); k.box((2.3, .3, 1.02), (1., 1.6, .2), 'dark', sym=True)
    k.loft([[(3.0, .6, .5), (3.0, -2.6, .55), (3.0, -2.6, -.25), (3.0, .6, -.2)], [(6., .2, .42), (6., -3.0, .42), (6., -3., -.3), (6., .2, -.25)]], 'gun', sym=True); k.box((4.5, -1.0, .5), (1.7, 1.8, .14), 'dark', sym=True); k.greeble([(3.4, -2.2, .5), (5.6, -2.2, .5), (5.6, 0, .5), (3.4, 0, .5)], 14, .16, .1, ('gun', 'dark', 'lite'), sym=True)
    # 🦾 outboard nacelles
    k.plates([sec(1.6, 1.5, .9, x=7.0, z=.05, top=.6), sec(-.6, 2.1, 1.3, x=7.0, z=.05, top=.55), sec(-3.6, 1.7, 1.2, x=6.9, z=.05, top=.6)], 'gun', h=.08, sym=True, alt=('lite', .4))
    k.slab([(7.3, 1.9, .2, .5), (8.3, .9, -.1, .4), (9.4, 1.6, -.6, .3), (9.9, 4.9, -1.15, .08), (8.9, 4.0, -.75, .2), (7.6, 2.9, -.1, .4)], 'gun', sym=True)
    k.slab([(8.6, 1.2, -.0, .2), (9.3, 1.7, -.34, .24), (9.86, 4.8, -1.05, .14), (9.1, 3.8, -.55, .22)], 'red', sym=True); k.slab([(7.9, .7, .35, .2), (8.6, -2.2, .25, .2), (8.3, -2.8, .5, .2), (7.5, -.4, .68, .2)], 'red', sym=True); k.slab([(8., -3.6, .1, .3), (8.9, -2.2, -.1, .2), (8.7, .6, -.05, .3), (7.9, .4, .1, .4)], 'dark', sym=True)
    k.slab([(7.0, 1.55, .35, .1), (7.5, 1.65, .25, .1), (7.45, 1.8, .2, .1), (7.0, 1.8, .25, .1)], 'black', sym=True); k.box((6.85, 1.72, .12), (.5, .08, .18), 'gred', sym=True)
    k.box((6.7, 1.9, -.5), (.6, 2.2, .5), 'dark', sym=True); k.gun((6.7, 2.6, -.5), 3.6, .17, 'dark', sym=True)
    wing(k, [(0, -1.8, -3.9, 0, .34), (1.5, -2.8, -4.3, 0, .26), (3.0, -4.1, -5.0, 0, .12)], ['gun', 'gun'], 'dark', M=at(7.0, 0, .6) @ rot(y=-80), lw=.2, tw=.2); k.box((7.52, -4.35, 3.1), (.16, .8, .5), 'red', sym=True, r=(-35, 10, 0)); k.engine((6.9, -4.1, 0), .55, 1.3, 'gun', sym=True, rings=2)
    return k

def marauder():
    """EnemyShip2: broad raptor body, long red canopy, swept drooping wings, twin chin cannons, three engines."""
    k = Kit('marauder', uv=7, bevel=.055, seed=12)
    k.plates([sec(7.6, 1.2, .55, z=-.3, top=.7), sec(5.4, 2., 1.1, z=-.12, top=.6), sec(2.4, 2.9, 1.8, z=.05, top=.5), sec(-.6, 3.2, 2.2, z=.2, top=.5), sec(-4., 2.8, 2.2, z=.3, top=.55)], 'gun', h=.1, alt=('lite', .3))
    k.loft([sec(7.95, .95, .36, z=-.34), sec(7.55, 1.1, .5, z=-.3)], 'dark'); k.box((0, 7.97, -.34), (.6, .05, .14), 'black')
    k.canopy([arch(5.2, .8, .1, .42), arch(3.7, 1.35, .72, .58), arch(2.0, 1.5, .98, .84), arch(.5, 1.3, .8, 1.15)], 'glassr', 'gun', .09)
    k.loft([sec(.5, 1.7, .9, z=1.4, top=.55), sec(-2.5, 2., 1.1, z=1.4, top=.55), sec(-4.6, 1.8, 1.2, z=1.3, top=.7)], 'gun'); k.plate([(-.3, .3, 1.84), (.3, .3, 1.84), (.4, -2.4, 1.98), (-.4, -2.4, 1.98)], (0, 0, .1), 'dark')
    k.box((1.05, 5.3, -.18), (.08, 1.4, .1), 'gred', sym=True, r=(0, 0, 13)); k.vent((1.75, 2.9, .1), (.7, 1.1), 5, col='black', sym=True, r=(0, 20, -25)); k.box((1.25, -.2, 1.35), (.5, 1.0, .5), 'dark', sym=True, r=(0, 30, 0))
    # 🔫 chin cannons
    k.box((1.5, 4.2, -.95), (.75, 2.6, .7), 'dark', sym=True, taper=(.8, .8)); k.gun((1.5, 5.2, -.95), 3.3, .22, 'dark', sym=True); k.box((1.9, 4.9, -.9), (.06, .5, .3), 'gred', sym=True); k.box((1.68, 6.6, -.95), (.06, .8, .08), 'gred', sym=True)
    k.loft([sec(3.5, 1.4, .6, z=-1.1), sec(0, 2.2, .9, z=-1.15), sec(-3, 1.6, .7, z=-.9)], 'black')
    # 🦅 wings
    st = [(1.5, 2.2, -4.2, .3, 1.1), (4.0, .9, -4.2, .25, .9), (6.2, -.3, -4.0, -.15, .6), (8.6, -1.9, -4.9, -.95, .42), (10.6, -3.6, -6.0, -2.0, .3), (12.0, -5.3, -7.4, -3.1, .1)]
    wing(k, st, ['gun', 'gun', 'dark', 'dark', 'dark'], 'lite', 'dark', lw=.2)
    for a, b in ((1, 2), (3, 4)): k.slab([(st[a][0]+.2, st[a][1]-1.0, st[a][3]+st[a][4]*.52, .14), (st[b][0]+.3, st[b][1]-1.0, st[b][3]+st[b][4]*.56, .14), (st[b][0]+.5, st[b][1]-1.6, st[b][3]+st[b][4]*.56, .14), (st[a][0]+.4, st[a][1]-1.7, st[a][3]+st[a][4]*.52, .14)], 'red', sym=True)
    k.slab([(1.4, 2.4, .7, .3), (3.9, 1.3, .55, .3), (4.5, .0, .6, .25), (2.6, -.4, 1.0, .3), (1.3, .2, 1.1, .3)], 'lite', sym=True); k.vent((3.6, 1.5, .1), (1.7, .55), 7, sym=True, r=(0, 4, -27)); k.vent((2.3, .7, 1.15), (1.1, .5), 5, sym=True, r=(0, 20, -20))
    k.box((9.3, -5.6, -1.25), (.5, 2.6, .24), 'dark', sym=True, r=(0, 25, 0))
    # 🚀 engines and fins
    k.engine((0, -6.0, 1.15), 1.2, 3.4, 'gun'); k.engine((3.5, -5.3, .75), 1.15, 3.2, 'gun', sym=True); k.box((3.4, -3.2, .9), (2.1, 2.6, 1.2), 'dark', sym=True, taper=(.8, .7)); k.box((3.2, -2.6, 1.5), (1.8, 2.2, .3), 'gun', sym=True, taper=(.8, .6))
    wing(k, [(0, -2.0, -4.8, 0, .4), (1.8, -3.4, -5.4, 0, .3), (3.8, -5.4, -6.4, 0, .1)], ['dark', 'dark'], 'gun', M=at(3.5, 0, 1.6) @ rot(y=-74), lw=.2); k.bar((4.0, -3.3, 2.2), (4.7, -5.6, 5.0), .16, 'red', sym=True)
    return k

def hull_oct(y, w, h, z=0, **q): return sec(y, w, h, z=z, **q)

def bulwark():
    """EnemyShip3: domed tortoise-shell cruiser, mask-like prow, sponsons, turrets, huge rear engines."""
    k = Kit('bulwark', uv=16, bevel=.14, seed=13)
    def dome(y, w, h, z): return [(math.cos(a)*w/2, y, z+math.sin(a)*(h*.62 if math.sin(a) > 0 else h*.4)) for a in [i/12*math.tau+.262 for i in range(12)]]
    k.plates([dome(20, 8, 7, -1), dome(16.5, 13.5, 11, -.4), dome(11, 17.5, 14, 0), dome(4, 19.5, 16, .2), dome(-4, 19, 16, .2), dome(-11, 16.5, 14.5, .3), dome(-18, 13, 12, .6)], 'rust', h=.5, gap=.16, alt=('gun', .35))
    # 😠 prow mask
    k.loft([sec(21.8, 3.4, 5.4, z=-3.6, top=1, bot=.55), sec(18.5, 4.8, 7.5, z=-3.0, top=1, bot=.6)], 'rustd'); k.box((0, 20.6, .9), (4.2, 3, 1.2), 'rust'); k.box((0, 21.0, -.15), (6.4, 2.2, .9), 'black')
    k.bar((.9, 22.0, -.25), (3.5, 21.2, .25), .34, 'gred', sym=True)
    for i in range(6): k.box((-.75+i*.3, 22.12, -.25), (.18, .1, .3), 'gred')
    k.loft([sec(21.2, 2.6, 4.6, x=3.3, z=-3.1, bot=.5), sec(17, 3.6, 6.5, x=4.6, z=-3, bot=.6)], 'rust', sym=True); k.box((0, 21.9, -2.4), (1.2, .3, .3), 'gred'); k.box((0, 21.9, -5.6), (1.2, .3, .24), 'gred')
    for x in (-1.2, 1.2): k.box((x, 21.85, -1.3), (.5, .2, .8), 'brass')
    for x, y, z, r in ((5.6, 17.6, 2.6, -40), (8.3, 11, 3.6, -25)): k.vent((x, y, z), (2., .8), 5, r=(-30, 20, r), sym=True)
    # 🛥 sponsons
    k.plates([sec(13, 3.2, 2.4, x=13, z=.2), sec(9.5, 5.6, 3.8, x=13, z=.2), sec(-3, 6, 4, x=13, z=.2), sec(-7, 4, 3, x=13, z=.2)], 'rust', h=.35, gap=.14, sym=True); k.vent((13, 13.2, .2), (1.8, 1.1), 5, sym=True); k.box((16.2, 3, .2), (.2, 9, .3), 'gred', sym=True); k.box((9.5, 2, 0), (4, 9, 2.6), 'black', sym=True)
    k.slab([(13, 4, -1.5, 1.2), (13.5, -4, -1.5, 1.2), (14.5, -5, -6, .6), (14, -1, -6, .6)], 'rustd', sym=True)
    # 🔫 turrets and under-guns
    k.turned([(0, 4.5), (.8, 4.5), (1.4, 3.6)], 'rustd', n=18, M=at(0, 3.5, 9.6) @ rot(90)); k.turret((0, 3.5, 10.6), 1.9, col='rust'); k.turret((13, 4, 2.3), 1.1, col='rust', sym=True)
    k.box((6.8, 15.5, -5.8), (3.2, 4, 2), 'rustd', sym=True); k.gun((6.8, 17.2, -5.8), 4.5, .36, twin=.6, sym=True); k.box((6.8, 17.6, -5.2), (1.6, .2, .3), 'gred', sym=True)
    k.greeble([(-4, -14, 6.6), (4, -14, 6.6), (4, -5, 9.4), (-4, -5, 9.4)], 26, 1.5, .1, ('rust', 'rustd', 'gun'), glow=.12); k.greeble([(-6, -8, -6), (-6, 10, -6.4), (6, 10, -6.4), (6, -8, -6)], 40, 1.3, .09, glow=.08)
    # 🚀 engines
    k.turned([(-24, 6), (-17, 7)], 'black', M=at(0, 0, .4)); k.engine((6.8, -21.5, -.4), 4.3, 10, 'rust', sym=True, n=20, rings=3); k.engine((0, -22.5, 4.6), 3.6, 9, 'rust', n=20); k.engine((0, -22, -4), 2.8, 8, 'rustd', n=16)
    for x in (3, 7.4): k.slab([(x, -13, 7, .7), (x+.3, -17, 11, .5), (x+.5, -20, 11, .5), (x, -20, 6, .7)], 'rust', sym=True)
    k.box((3.2, -17, 8.8), (.9, .5, .9), 'gred', sym=True); k.tube((1, -14, 7), (1, -15, 14), .12, .04, 6)
    return k

def ripsaw():
    """EnemyShip4: ragged corsair, hooked armour over exposed machinery, one oversized engine cluster, skull crest."""
    k = Kit('ripsaw', uv=13, bevel=.1, seed=14)
    k.loft([sec(15, 2.4, 1.8, z=-.3), sec(7, 4.4, 3.8, z=.2), sec(-4, 5.4, 5, z=.5), sec(-12, 4.6, 4.2, z=.6)], 'black')
    for y in range(-10, 13, 2): k.box((0, y, .2), (5.2-abs(y-1)*.12, .6, 4.4-abs(y)*.09), 'rustd')
    k.greeble([(2.5, -10, -2), (2.5, 9, -1.4), (2.5, 9, 2.), (2.5, -10, 3)], 60, 1., .09, ('brass', 'rustd', 'dark', 'black'), sym=True, glow=.1)
    for z in (-1.4, -.3, .8): k.tube((2.6, -9, z), (2.2, 11, z*.6), .28, .22, 8, 'brass' if z < -1 else 'dark', sym=True)
    # 🦈 layered prow
    k.slab([(0, 21, .1, .5), (1.9, 19, .0, .5), (3.2, 12, .9, .6), (2.9, 5, 2.4, .6), (0, 4, 3.4, .8)], 'gun', sym=True); k.slab([(0, 20.5, -.5, .6), (1.7, 18.6, -.6, .5), (2.9, 13, -.8, .6), (0, 12, -1., .8)], 'rustd', sym=True)
    k.slab([(1.2, 19.2, -.7, .35), (2.4, 16.5, -2.9, .1), (2.9, 14, -1.1, .4), (2.2, 15, -.6, .5)], 'gun', sym=True); k.plate([(2.3, 16.5, .05), (3.2, 12.5, .7), (3.6, 11.5, -1), (2.9, 14, -1.1)], (.35, .08, 0), 'gun', sym=True)
    k.vent((2.35, 16.9, -.35), (1.5, .55), 5, sym=True, r=(0, 0, -62)); k.box((1.5, 18.9, .3), (.7, .9, .14), 'gred', sym=True, r=(-5, 4, -14)); k.vent((3.2, 9.4, .6), (1.4, 1.), 5, sym=True, r=(0, 0, -80))
    # 🛡 hooked body plates
    k.plate([(3.0, 10.5, 2.0), (3.5, 3.5, 3.), (4.6, 3.8, .7), (4.0, 8.5, .2)], (.4, 0, .12), 'gun', sym=True); k.slab([(1.8, 4.5, 3.9, .5), (4.4, 2, 2.9, .5), (4.6, -1.5, 3.0, .5), (1.6, -3, 4.8, .5), (0, 0, 5.2, .6)], 'gun', sym=True); k.slab([(2.1, 3.6, 4.1, .4), (2.6, 3.3, 3.95, .4), (2.7, -2, 4.4, .4), (2.1, -2, 4.6, .4)], 'red', sym=True)
    k.slab([(3.8, 7.5, -.4, .45), (7.2, 3.5, -2.0, .1), (6.8, -1, -.9, .5), (5.8, -6, .9, .5), (3.6, -5, 1.3, .5)], 'gun', sym=True); k.slab([(4.4, -2, -1.6, .4), (6.4, -3.2, -2.7, .4), (5.6, -7.5, -4., .3), (4., -7, -2, .4)], 'rustd', sym=True)
    k.slab([(2.6, 1, -2, .9), (3.8, -1, -3, .8), (3.9, -2, -8.8, .1), (3.1, -4.5, -4, .7)], 'gun', sym=True); k.bar((3.85, -1.9, -7.6), (3.9, -2, -8.9), .16, 'gred', sym=True)
    for i in range(3): k.box((5.1, -1.2-i*1.2, -1.1), (.2, .3, 1.), 'gred', sym=True)
    # 💀 crest
    k.box((4.35, 1.4, 1.7), (.1, 1.5, 1.2), 'bone', sym=True); k.box((4.42, 1.75, 1.75), (.1, .42, .36), 'black', sym=True); k.box((4.42, 1.05, 1.75), (.1, .42, .36), 'black', sym=True); k.box((4.35, 1.4, .95), (.1, .9, .45), 'bone', sym=True)
    # 🔫 guns
    k.gun((3.4, 9, -2.1), 9.5, .3, 'rustd', sym=True); k.gun((3.9, -1, -3.4), 9, .36, 'dark', 'gred', twin=.55, sym=True)
    # 🦴 dorsal hooks
    k.slab([(1.2, 6, 2.8, .5), (1.6, 3, 3.3, .5), (1.8, 1.8, 6, .4), (2.2, 6.8, 7.1, .1), (1.6, 2.6, 5.3, .4), (1.3, 4.5, 4, .5)], 'gun', sym=True); k.slab([(0, -3, 5, 1), (1.4, -5, 7.2, .5), (1.8, -1, 8.4, .2), (1.4, -12, 8, .1), (0, -11, 5, 1)], 'gun', sym=True)
    k.slab([(2.6, -10, 3.4, .6), (4.6, -13, 6.5, .4), (5.4, -20.5, 8.2, .06), (3.6, -15, 4, .6)], 'gun', sym=True); k.slab([(3, -11, -2.4, .6), (4.6, -14, -3.6, .5), (5, -20, -4.6, .05), (3.2, -14, -3, .5)], 'gun', sym=True)
    for x, y, h in ((.5, -1, 5), (-.7, -2.4, 4), (.4, -9, 3.4)): k.tube((x, y, 5), (x, y-.8, 5+h), .14, .02, 6, 'rustd'); k.tube((x, y-.6, 4.+h), (x, y-.8, 5+h), .1, .02, 6, 'red')
    # 🚀 engines
    k.engine((4.6, -14.5, .9), 3., 7.5, 'rustd', sym=True, n=20); k.ring(3.1, .5, 1.4, col='red', n=20, M=at(4.6, -17, .9), sym=True); k.engine((0, -14, 3.3), 2.2, 7, 'rustd'); k.engine((0, -13.5, -1.8), 1.7, 6, 'rustd')
    k.turned([(0, 1.5), (1.2, 1.6), (1.6, .9)], 'rustd', M=at(4.6, -9.5, .5), sym=True); k.ring(1.3, .3, .3, col='gred', n=18, M=at(4.6, -8.1, .5), sym=True)
    return k

def crownguard():
    """EnemyShip5: mantis beast, hex-lit maw, hooked scythe wings, missile pods, red dorsal dome."""
    k = Kit('crownguard', uv=11, bevel=.09, seed=15)
    k.plates([sec(7.6, 1.6, 1.4, z=-.7, top=.8), sec(5, 4.2, 3.4, z=.2, top=.6), sec(1.4, 6.2, 4.8, z=.7, top=.5), sec(-3, 6.4, 5, z=.9, top=.5), sec(-8, 4, 3.4, z=.8, top=.6)], 'rust', h=.25, gap=.1, alt=('gun', .4))
    k.slab([(0, 9.2, -1., .5), (1.2, 7.6, -.1, .5), (1.9, 4.6, 1.6, .5), (1.6, 2.4, 2.9, .5), (0, 1.8, 3.3, .6)], 'gun', sym=True)
    k.loft([sec(7.9, 2.6, 2.2, z=-1.9, bot=.5), sec(4.6, 4.4, 3.2, z=-1.2, bot=.6)], 'black')
    for r in range(4):
        for c in range(5-r // 2): k.ring(.24, .08, .1, n=6, col='gred', M=at(-.96+c*.48+(r % 2)*.24, 7.98-r*.02, -1.2-r*.43))
    k.bar((.15, 9.2, -1.35), (1.7, 7.2, -.5), .16, 'gred', sym=True); k.bar((1.7, 7.2, -.5), (2.5, 4.4, 1.5), .14, 'gred', sym=True)
    k.slab([(1.5, 7.8, -.6, .7), (2.9, 5.2, -.6, .8), (2.7, 6.2, -4., .5), (1.7, 9, -6.2, .05), (1.4, 8, -2.6, .6)], 'gun', sym=True); k.slab([(2., 4.8, 2.4, .5), (4.6, 4.3, .9, .5), (4.4, 1.2, 1.4, .5), (2.2, 1.6, 3., .5)], 'gun', sym=True); k.box((3.9, 4.8, .5), (1.6, .2, .14), 'gred', sym=True, r=(0, -30, -10))
    # 🦂 wing arms
    for i, (x, y, z, w) in enumerate(((3.6, 1, .9, 4.4), (6.4, 1, 1.1, 4.), (9.2, .9, .9, 3.6))): k.loft([sec(0, 3., 1.7), sec(3., 2.6, 1.5)], 'rust' if i % 2 else 'gun', M=at(x, y-1.5, z) @ rot(0, 0, -90) @ Matrix.Diagonal((w/3, 1, 1, 1)), sym=True)
    k.slab([(3, 3.6, 1.7, .4), (11.5, 2.6, 1.6, .4), (12, .4, 1.8, .3), (3, -2, 2.4, .4)], 'rust', sym=True); k.box((8, 3, .7), (.9, .2, .3), 'gred', sym=True); k.box((11.2, 2.8, 1.1), (.3, .2, 1.2), 'gred', sym=True)
    # 🔪 scythes
    k.scythe([(11.2, -1.5, 2.2, 3.0, 1.1, (.4, 0, 1)), (14, .5, 2.0, 3.6, 1.1, (.75, 0, .7)), (16.2, 2.6, .2, 3.2, 1., (1, 0, .2)), (17.2, 4.6, -3., 2.5, .8, (1, 0, -.1)), (16.9, 6.4, -6.2, 1.7, .6, (1, 0, -.35)), (15.6, 8, -9.6, .1, .05, (1, 0, -.5))], 'gun', sym=True, glow=(1, 4, 3, .14))
    k.slab([(10.6, 1.5, 2.9, .5), (14.4, 2.3, 3.5, .5), (15.5, .4, 2.6, .4), (13, -3.6, 3.4, .1), (10.8, -1.5, 3, .5)], 'rust', sym=True)
    # 🦇 rear horns
    k.loft([sec(0, 1.5, 1.), sec(6.5, 1.1, .8)], 'rust', M=at(2.5, -4, 3) @ rot(28, 0, -75), sym=True); k.slab([(8.2, -1.5, 5.6, .6), (10, -1, 8.4, .2), (9.6, -4, 7.4, .5), (13.4, -7, 5.2, .06), (8.6, -6.5, 5.4, .6)], 'gun', sym=True)
    for x, h in ((2.2, 4), (2.9, 3), (3.5, 2.2)): k.slab([(x, -1.5, 2.8, .4), (x+.3, -3.2, 2.8, .4), (x+.5, -3.6, 3+h, .05), (x+.2, -2.6, 3+h*.7, .3)], 'gun', sym=True)
    for s in (1, -1): k.tube((s*1.7, -4, 3), (s*2, -5, 9.5), .1, .02, 6, 'red')
    # 🚨 dome, pods, guns
    k.turned([(0, 2.3), (.9, 2.15), (1.6, 1.5), (2., .4)], 'gred', n=16, M=at(0, -3.6, 3.) @ rot(90-25)); k.ring(2.5, .5, .9, col='rust', n=16, M=at(0, -3.6, 3.1) @ rot(90-25))
    for a in range(0, 180, 36): k.bar((0, -3.6, 5.), (math.cos(math.radians(a))*2.1, -3.6+math.sin(math.radians(a))*.4, 3.3), .12, 'black')
    def pod(x, y, z, q):
        k.box((x, y, z), (1.9*q, 2.8*q, 1.3*q), 'dark', sym=True)
        for i in range(3):
            for j in range(2): k.turned([(0, .17*q), (.1, .17*q)], 'gred', n=8, M=at(x+(-.55+i*.55)*q, y+1.4*q, z+(-.28+j*.56)*q), sym=True, bevel=0)
    pod(5.8, 1.8, 3.1, 1.); pod(6.4, 3.4, -1.6, .95); k.box((6.2, 1.6, -.6), (1.4, 2.6, 1.3), 'rustd', sym=True); k.gun((8., 3.2, -1.2), 3.2, .17, twin=.3, sym=True); k.box((8, 2.2, -.7), (1.3, 2.4, 1), 'rustd', sym=True)
    k.engine((2.2, -8.4, .9), 1.4, 3.2, 'rust', sym=True); k.engine((0, -8.8, 2.2), 1.1, 2.8, 'rust'); return k

def reaper():
    """EnemyShip6: long open-truss spine, glowing reactor ring, and two enormous crescent blades."""
    k = Kit('reaper', uv=10, bevel=.07, seed=16)
    k.loft([sec(15.5, 1.0, 1.1, z=.0), sec(12, 2.6, 2.1, z=.1, top=.6), sec(8.6, 3., 2.5, z=.1, top=.6), sec(6.6, 2.6, 2.4, z=.1)], 'dark')
    k.plate([(.3, 15.5, .75), (1.1, 12, 1.4), (1.2, 7, 1.6), (.1, 7, 1.7), (.1, 14, 1.1)], (.02, .03, .22), 'gun', sym=True); k.plate([(.8, 15, .4), (1.45, 11.6, .9), (1.6, 7.2, 1.), (1.6, 7.2, -.6), (1.4, 12, -.5)], (.22, .05, 0), 'gun', sym=True); k.plate([(1.56, 10, .7), (1.7, 8.2, .8), (1.7, 8.2, .0), (1.6, 10, .0)], (.34, 0, 0), 'red', sym=True)
    k.slab([(.7, 15.6, -.5, .3), (1.5, 12, -.9, .4), (1.2, 8, -1.3, .4), (.3, 8, -1.3, .4)], 'rustd', sym=True); k.slab([(.1, 14.6, -.7, .2), (.5, 15, -.8, .15), (1.1, 21, -2.3, .03), (.6, 14, -1.2, .2)], 'gun', sym=True); k.bar((.62, 15.6, -.95), (1.08, 20.6, -2.2), .07, 'gred', sym=True)
    k.slab([(1.2, 13.6, .9, .2), (2.1, 15.2, 1.2, .03), (1.6, 11.5, 1.2, .2)], 'gun', sym=True); k.box((.24, 15.6, .05), (.14, .1, .9), 'gred', sym=True, r=(0, 20, 0)); k.box((0, 12.4, 1.45), (.7, 1.5, .16), 'gred', r=(-9, 0, 0)); k.box((0, 12.4, 1.52), (.9, .3, .18), 'black', r=(-9, 0, 0))
    # 🏗 truss spine
    for x, z in ((1.15, 1.1), (1.15, -.9)): k.tube((x, 7, z), (x, -1, z), .2, .2, 8, 'gun', sym=True)
    k.tube((0, 7, 0), (0, -1, 0), .55, .55, 10, 'black'); k.greeble([(-.6, -.5, .5), (.6, -.5, .5), (.6, 6.5, .5), (-.6, 6.5, .5)], 24, .5, .2, ('rustd', 'dark', 'black'), glow=.22)
    for i, y in enumerate((6.6, 4.4, 2.2, 0)): k.bar((1.15, y, 1.1), (1.15, y, -.9), .18, 'gun', sym=True); k.bar((-1.15, y, 1.1), (1.15, y, 1.1), .18, 'gun'); (k.bar((1.15, y, -.9), (1.15, y-2.1, 1.1), .14, 'rustd', sym=True) if i < 3 else 0)
    for s, y in ((1, 5), (-1, 5.5), (1, 6.4)): k.tube((s*.9, y, 1.2), (s*1.0, y-1, 2.3), .08, .05, 6, 'rustd')
    # ☢️ reactor
    k.ring(2.1, .8, 1.2, n=12, col='gun', M=at(0, -.6, .1)); k.turned([(-5, 1.9), (-1, 1.9)], 'gred', n=16, M=at(0, 0, .1)); k.ring(2.5, .9, 1.5, n=8, col='gun', M=at(0, -5.4, .1)); k.turned([(-6.5, 2.2), (-5, 2.3)], 'black', n=12, M=at(0, 0, .1))
    for i in range(12): a = i/12*math.tau; k.bar((math.cos(a)*2.05, -1, .1+math.sin(a)*2.05), (math.cos(a)*2.35, -5, .1+math.sin(a)*2.35), .34, 'dark')
    k.ring(2.15, .3, .5, n=16, col='rustd', M=at(0, -3, .1))
    # 🧑‍✈️ rear bridge
    k.loft([sec(-5.5, 2.4, 1.4, z=3., top=.7), sec(-8.6, 2.6, 1.6, z=3.1, top=.7), sec(-11.4, 1.8, 1.2, z=2.9, top=.8)], 'gun'); k.box((0, -5.7, 3.4), (1.5, .8, .6), 'glassr', r=(30, 0, 0)); k.box((0, -7, 1.8), (1.4, 3, 1.6), 'rustd'); k.tube((.5, -9, 3.8), (1.2, -11.5, 8), .12, .01, 6, 'dark'); k.greeble([(-1, -11, 3.7), (1, -11, 3.7), (1, -7, 3.9), (-1, -7, 3.9)], 12, .4); k.engine((0, -8.4, .6), 1.5, 3.4, 'gun'); k.engine((1.9, -7.4, -.2), .8, 2.4, 'rustd', sym=True)
    # 🌙 crescent blades
    k.tube((2.2, -3.4, .4), (7.5, -4, .9), .7, .5, 10, 'rustd', sym=True)
    for z in (-.3, .5, 1.2): k.tube((2.2, -2.4, z), (7.8, -2.6, z*.6+.5), .2, .2, 6, 'dark', sym=True)
    k.slab([(2.3, -1.6, 1.3, .5), (6.5, -1.4, 1.4, .5), (8, -5, 1.5, .5), (2.4, -6, 1.3, .5)], 'gun', sym=True); k.vent((4.8, -1.3, .3), (3.4, .7), 9, sym=True)
    k.scythe([(6.4, -16, 2.6, .1, .05, (1, .3, 0)), (9.6, -11.8, 2.2, 1.9, .5, (1, .5, 0)), (11, -7.6, 1.7, 3.6, .8, (1, .25, 0)), (11.5, -3, 1.3, 5.2, 1., (1, 0, 0)), (12.3, 1.6, .7, 3.9, .85, (1, -.15, 0)), (12.6, 6, -.3, 2.6, .65, (1, -.1, 0)), (12.2, 10.6, -1.5, 1.3, .4, (1, .05, 0)), (11.2, 16.5, -3.2, .06, .03, (1, .2, 0))], 'gun', sym=True, glow=(3, 7, 3, .16))
    k.slab([(10.2, -4.6, 1.95, .2), (13.8, -3, 1.9, .2), (13.6, -1, 1.75, .2), (10.4, -2.8, 1.9, .2)], 'red', sym=True); k.slab([(9.8, -9.6, 2.35, .2), (12, -8.4, 2.1, .2), (12.2, -7.2, 2.1, .2), (10, -8.4, 2.3, .2)], 'red', sym=True); return k

def eyeball(k, r, c=(0, 0, 0), M=None):
    T = (M or Matrix()) @ at(*c)
    k.turned([(0, r*1.5), (r*.25, r*1.5), (r*.4, r*1.15), (r*.1, r*1.05)], 'gun', n=16, M=T); k.ring(r*1.22, r*.18, r*.3, n=16, col='dark', M=T @ at(0, r*.38, 0)); k.turned([(r*.1, r*1.05), (r*.3, r*.8), (r*.42, r*.3)], 'gred', n=16, M=T); k.turned([(r*.3, r*.45), (r*.5, r*.3), (r*.56, .01)], 'ghot', n=14, M=T)

def shell(k, R, h, col='gun', gap=.05, cut=None, lat=7, lon=16, M=None, alt=None):
    """🥚 Armoured sphere of raised plates, axis Y."""
    for i in range(lat):
        t0, t1 = math.pi*i/lat, math.pi*(i+1)/lat
        for j in range(lon):
            a0, a1 = math.tau*j/lon, math.tau*(j+1)/lon; p = lambda t, a: V((math.sin(t)*math.cos(a)*R, math.cos(t)*R, math.sin(t)*math.sin(a)*R))
            q = [p(t0, a0), p(t0, a1), p(t1, a1), p(t1, a0)]; ce = sum(q, V())/4
            if cut and cut(ce.normalized(), i, j): continue
            q = [v for n, v in enumerate(q) if (v-q[n-1]).length > 1e-3*R]
            if len(q) < 3: continue
            ce = sum(q, V())/len(q); k.plate([v+(ce-v).normalized()*gap*R for v in q], ce.normalized()*h*R, alt[0] if alt and k.rng.random() < alt[1] else col, M=M)

def watcher():
    """Sheet 1, sphere: armoured eye with side pods and under-guns."""
    k = Kit('watcher', uv=6, bevel=.05, seed=17); k.turned([(math.cos(i/12*math.pi)*3.4, math.sin(i/12*math.pi)*3.4) for i in range(13)], 'black', n=20, bevel=0)
    shell(k, 3.72, .05, gap=.02, lon=14, cut=lambda d, i, j: d.y > .86 or abs(d.x) < .1 and d.y > .2 or abs(d.z) < .16 or i == 3 and j % 4 == 2, alt=('lite', .25)); eyeball(k, 1.25, (0, 3.3, 0))
    k.ring(3.75, .35, .8, a0=34, a1=326, n=28, col='dark', M=rot(0, 0, 90)); k.box((4.2, 0, 0), (1., 1.8, 1.5), 'gun', sym=True); k.box((5.1, .3, 0), (1., 2.2, 1.1), 'dark', sym=True, taper=(.9, .8)); k.box((5.1, 1.42, 0), (.5, .08, .5), 'gred', sym=True)
    k.vent((2.95, 2.6, 0), (.9, .9), 4, r=(0, 0, -48), sym=True); k.box((2.2, 1.6, -3.2), (.8, 1.2, .7), 'dark', sym=True, r=(0, 25, 0)); k.gun((2.3, 2.0, -3.4), 2., .13, twin=.22, sym=True); k.engine((0, -3.6, 0), 1.3, 1.4, rings=1); return k

def sickle():
    """Sheet 2, crescent wing: beaked body slung between two huge scythes."""
    k = Kit('sickle', uv=6, bevel=.05, seed=18)
    k.plates([sec(4.2, .4, .4, z=-.3), sec(2.4, 1.4, 1., z=.0, top=.6), sec(0, 1.9, 1.4, z=.2, top=.5), sec(-3, 1.3, 1., z=.3, top=.5)], 'gun', h=.09); k.slab([(0, 4.6, -.4, .2), (.5, 3.2, .2, .2), (.7, 1, .8, .2), (0, .6, 1.1, .2)], 'dark', sym=True); k.box((.52, 2.9, .02), (.1, .9, .16), 'gred', sym=True, r=(0, 0, 18))
    for x in (.35, .8): k.slab([(x, .5, .8, .16), (x+.2, -2, .9, .16), (x+.5, -5.4, 2., .03), (x, -2.5, 1.6, .16)], 'gun', sym=True)
    k.tube((.8, -.3, .2), (3.6, -.6, .3), .45, .4, 8, 'dark', sym=True); k.slab([(.8, .9, .5, .3), (3.6, .8, .5, .3), (3.8, -2, .6, .3), (.8, -1.8, .6, .3)], 'gun', sym=True); k.vent((2.3, .95, .2), (1.6, .5), 5, sym=True)
    k.scythe([(1.7, -8.2, 1.9, .06, .03, (1, .5, 0)), (4., -6.0, 1.5, 1.4, .4, (1, .8, 0)), (5.4, -3.2, 1., 2.6, .6, (1, .35, 0)), (5.8, 0, .3, 3.2, .7, (1, 0, 0)), (5.5, 3.2, -.5, 2.5, .55, (1, -.25, 0)), (4.5, 6.2, -1.4, 1.4, .4, (1, -.5, 0)), (2.4, 9.2, -2.3, .05, .03, (1, -.8, 0))], 'gun', sym=True, glow=(2, 6, 3, .16))
    k.vent((5.9, .6, .78), (.9, 1.6), 4, r=(-90, 0, 0), sym=True); k.slab([(4.9, 3.6, -.3, .16), (5.8, 2.6, .05, .16), (5.6, 4.2, -.4, .16), (4.6, 5.6, -.95, .1)], 'gred', sym=True); k.engine((0, -3.4, .3), .6, 1.4, rings=2); k.gun((1.1, .8, -.5), 2.6, .1, sym=True); return k

def hammerhead():
    """Sheet 3, gunship: brick of armour, twin-bar face, rear bridge tower."""
    k = Kit('hammerhead', uv=10, bevel=.1, seed=19)
    k.plates([sec(10, 6.2, 3.4, z=-.2, ch=.2, top=.85), sec(7.5, 7.6, 4.6, z=.0, ch=.2, top=.8), sec(1, 7.8, 5, z=.1, ch=.2, top=.8), sec(-4, 7.8, 5.2, z=.1, ch=.2, top=.8)], 'gun', h=.28, gap=.1, alt=('dark', .25)); k.loft([sec(-4, 6, 4.4, z=.1), sec(-11, 5.6, 4.2, z=.2)], 'black')
    k.box((0, 10.2, -.3), (1.5, 1.2, 3.6), 'gun'); k.vent((2.1, 10.25, -.3), (1.7, 1.3), 4, sym=True, vertical=False); k.box((2.1, 10.2, 1.05), (2., .8, .7), 'gun', sym=True); k.box((2.1, 10.2, -1.6), (2., .8, .7), 'gun', sym=True); k.box((3.5, 9.8, -.3), (.6, 1.4, 3.), 'gun', sym=True)
    k.box((0, 3.6, 2.9), (4.4, 6, .7), 'dark', taper=(.8, .5)); k.box((1.2, 6.4, 3.05), (1.2, .5, .3), 'gred', sym=True); k.box((1.4, 1, 3.1), (1.6, 3.2, .8), 'gun', sym=True)
    for y in (-5.6, -8.6): k.box((0, y, .2), (8.6, 2.2, 5.6), 'gun')
    k.box((4.4, -5.6, .2), (.3, 1.2, 2.4), 'gred', sym=True); k.box((0, -6.5, 4.1), (4.6, 5, 2.), 'gun', taper=(.85, .8)); k.box((0, -5, 5.4), (3., 3, 1.2), 'dark', taper=(.9, .8)); k.vent((0, -3.45, 5.4), (1.5, .6), 5); k.box((2.9, -5.8, 5.3), (1.8, 3.4, 1.1), 'gun', sym=True, taper=(.8, .8)); k.box((2.9, -4., 5.3), (.6, .1, .3), 'gred', sym=True)
    k.box((4.4, -9.6, 3.4), (1.7, 3.4, 1.7), 'gun', sym=True); k.box((2, 8, -3), (1.4, 3, 1.1), 'dark', sym=True); k.gun((2, 9.2, -3.1), 3., .22, twin=.35, sym=True); k.greeble([(-3, -3, -2.5), (-3, 7, -2.5), (3, 7, -2.3), (3, -3, -2.5)], 24, .7, glow=.08); k.turret((0, 1.2, 3.3), .7)
    for x, z in ((1.9, 1.6), (1.9, -1.5)): k.engine((x, -11.4, z), 1.35, 2.4, sym=True, rings=2)
    return k

def skitter():
    """Sheet 4, spider: beetle body, two burning eyes, four blade legs."""
    k = Kit('skitter', uv=6, bevel=.05, seed=20)
    k.plates([sec(3.6, 1.2, 1.1, z=.2, top=.6), sec(2.2, 2.4, 2., z=.6, top=.55), sec(0, 3., 2.6, z=1.0, top=.5), sec(-2.6, 2.6, 2.4, z=1.7, top=.5), sec(-5.2, 1., 1., z=2.6, top=.5)], 'gun', h=.14, gap=.05, alt=('lite', .2)); k.slab([(.6, -2, 2.6, .3), (1.2, -3.5, 2.8, .3), (.9, -7, 4.2, .04), (.3, -4, 3.2, .3)], 'gun', sym=True)
    k.loft([sec(4.6, .7, .8, z=-.4), sec(3, 1.6, 1.4, z=.1)], 'dark'); k.slab([(0, 4.8, .2, .3), (.9, 3.9, .5, .3), (1., 2.6, 1.3, .3), (0, 2.4, 1.7, .3)], 'gun', sym=True); k.box((.62, 4.2, .05), (.55, .3, .3), 'gred', sym=True, r=(0, -20, -25)); k.box((.62, 4.32, .05), (.22, .2, .16), 'ghot', sym=True, r=(0, -20, -25))
    for x in (.3, .75): k.slab([(x, 4.3, -.5, .2), (x+.25, 3.9, -.5, .2), (x+.1, 4.7, -2., .02)], 'gun', sym=True)
    for y, yd, L in ((1.7, 2.2, 1.12), (-1., -2.4, 1)):
        h = V((1.3, y, .9)); e = V((4.6, y+yd*.7, 3.2*L)); t = V((6.6, y+yd*1.5, -.6)); k.tube(h, (2.2, y+yd*.2, 1.), .5, .45, 10, 'dark', sym=True); k.loft([sec(0, .6, .7), sec((e-h).length*.5, 1., 1.1), sec((e-h).length, .7, .8)], 'gun', M=at(*h) @ (e-h).to_track_quat('Y', 'Z').to_matrix().to_4x4(), sym=True)
        k.turned([(-.5, .55), (.5, .55)], 'dark', n=12, M=at(*e) @ rot(0, 0, 90), sym=True); k.scythe([(*e, .9, .7, (1, 0, .5)), (e.x+1.3, e.y+yd*.3, e.z-.9, 1.5, .8, (1, 0, .4)), (t.x, t.y, t.z, 1.1, .6, (1, 0, .1)), (t.x+.1, t.y+yd*.2, t.z-2.4, .7, .4, (1, 0, -.1)), (t.x-.5, t.y+yd*.35, t.z-4.8, .04, .03, (1, 0, -.2))], 'gun', sym=True, glow=(1, 4, 3, .13))
    k.gun((.9, 2.6, -.5), 3, .13, sym=True); k.vent((0, -4.9, 2.1), (.8, .5), 4, r=(0, 0, 180)); return k

def sovereign():
    """Sheet 5, wedge dreadnought: stepped arrowhead with lit trenches and a command tower. 600 m long."""
    k = Kit('sovereign', uv=70, bevel=.9, seed=21); L, B, W = 330, -270, 190
    def deck(z0, z1, s0, s1, y0=L, yb=B, col='gun'):
        a = [(0, y0*s0, z0), (W*s0, yb, z0), (-W*s0, yb, z0)]; b = [(0, y0*s1, z1), (W*s1, yb, z1), (-W*s1, yb, z1)]
        k.loft([a, b], col)
    deck(-9, 9, 1, 1, col='dark')
    for sg, zz, hh in ((1, 9, 34), (-1, -9, -26)):   # 🛡 plated slopes
        rows, cols = 9, 5
        def P(u, v):   # u nose→stern, v edge→keel
            y = L+(B-L)*u; w = W*u*(1-v*.84); return V((w, y*(1-v*.0), zz+hh*u*v))
        for r in range(rows):
            for c in range(cols):
                u0, u1, v0, v1 = (r/rows)**.9+.012, ((r+1)/rows)**.9, c/cols, (c+1)/cols; q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; ce = sum(q, V())/4
                n = (q[2]-q[0]).cross(q[3]-q[1]); n = n.normalized()*(1 if n.z*sg > 0 else -1); k.plate([p+(ce-p).normalized()*min(1.2, (ce-p).length*.2) for p in q], n*k.rng.uniform(1.5, 4.5), k.rng.choice(('gun', 'gun', 'dark', 'rust')), sym=True)
        k.loft([[P(.02, 0), P(1, 0), P(1, 1), P(.02, 1)], [p-V((0, 0, sg*6)) for p in (P(.02, 0), P(1, 0), P(1, 1), P(.02, 1))]], 'black', sym=True, bevel=0)
    k.loft([[(-W*u*.18, L+(B-L)*u, 8+34*u*.84), (0, L+(B-L)*u, 12+34*u), (W*u*.18, L+(B-L)*u, 8+34*u*.84), (0, L+(B-L)*u, 5)] for u in (.02, .3, .6, .98)], 'dark')
    for i in range(22):   # 🔥 edge trench lights
        u = .08+i*.041; y = L+(B-L)*u; x = W*u; k.box((x+1.5, y, 0), (4, 12 if i % 3 else 5, 4 if i % 4 else 8), 'gred', sym=True, r=(0, 0, 17.6)); k.greeble([(x-2, y-8, 9), (x-8, y-8, 9), (x-8, y+8, 9), (x-2, y+8, 9)], 3, 7, .4, sym=True)
    for s, z, h in ((.52, 38, 16), (.38, 52, 16)): 
        k.loft([[(0, 120*s, z), (W*s*.9, B+12, z), (-W*s*.9, B+12, z)], [(0, 80*s, z+h), (W*s*.72, B+20, z+h), (-W*s*.72, B+20, z+h)]], 'gun')
        for i in range(9): u = .25+i*.085; k.box((W*s*.84*u, (120*s)*(1-u)+(B+12)*u, z+h*.5), (3, 11, 4), 'gred', sym=True, r=(0, 0, math.degrees(math.atan2(W*s*.84, 120*s-B))))
    k.plates([sec(-120, 60, 22, z=72, ch=.2, top=.8), sec(-180, 100, 30, z=76, ch=.2, top=.75), sec(-255, 110, 32, z=78, ch=.2, top=.75)], 'gun', h=2.5, gap=.9); k.vent((0, -117, 72), (36, 9), 11)
    for x in (26, 46): k.box((x, -168, 76), (12, 3, 7), 'gred', sym=True, r=(0, 0, -30))
    # 🗼 tower
    k.box((0, -215, 104), (44, 40, 24), 'dark', taper=(.8, .9)); k.box((0, -213, 124), (110, 26, 15), 'gun', taper=(.9, .7)); k.vent((0, -199, 124), (26, 6), 9); k.box((36, -199, 124), (18, 2, 3.4), 'gred', sym=True); k.box((0, -214, 138), (40, 22, 13), 'gun', taper=(.8, .8)); k.box((0, -214, 151), (17, 15, 15), 'dark'); k.box((0, -206, 152), (8, 2, 7), 'gred')
    for x, h in ((0, 30), (30, 24), (-30, 24), (48, 18), (-48, 18)): k.tube((x, -216, 130), (x, -216, 150+h), 1.3, .3, 6, 'dark')
    for x, y in ((40, -60), (70, -150), (105, -225), (22, 60)): k.turret((x, y, 9+34*((L-y)/(L-B))*.72), 6.5, sym=True)
    k.greeble([(-50, -250, 44), (50, -250, 44), (40, -60, 40), (-40, -60, 40)], 60, 14, .06, glow=.1); k.greeble([(-120, -255, -32), (-20, 60, -22), (20, 60, -22), (120, -255, -32)], 90, 12, .05, glow=.08)
    for x, z, r in ((0, 8, 27), (62, 4, 21), (112, 0, 14)): k.engine((x, B-8, z), r, 36, sym=x > 0, n=20, rings=2)
    k.box((0, B, 6), (300, 14, 34), 'dark'); return k

def bastion(name='bastion', R=26, seed=22):
    """Sheet 6, ring station: eye hub, four spokes, lit outer ring."""
    k = Kit(name, uv=12, bevel=.14, seed=seed); k.ring(R, 3.4, 4.4, n=40, col='dark', bevel=0)
    for q in range(4):
        k.ring(R, 4.2, 5.2, a0=q*90+14, a1=q*90+76, n=9, col='gun'); k.ring(R, 4.9, 2.1, a0=q*90+24, a1=q*90+66, n=8, col='dark'); k.ring(R+.3, 2.0, 5.5, a0=q*90+28, a1=q*90+62, n=8, col='gred', bevel=0)
        for j in range(3): k.ring(R, 5., 5.8, a0=q*90+20+j*23, a1=q*90+24+j*23, n=1, col='lite' if j == 1 else 'gun')
        M = rot(0, q*90, 0); long = q % 2 == 0
        k.loft([sec(0, 3, 3.4), sec(R-8, 3.4 if long else 2.4, 4. if long else 3)], 'dark', M=M @ at(7, 0, 0) @ rot(0, 0, -90)); k.tube((7, 0, 1.9), (R, 0, 1.9), .4, .4, 6, 'black', M=None) if False else None
        k.loft([sec(R-5, 5, 5), sec(R, 8.6, 7), sec(R+5, 8, 6.6), sec(R+9 if long else R+4.9, 4.6, 4.4)], 'gun', M=M @ rot(0, 0, -90))
        for s in (1, -1): k.box((R+.5, s*3.7, 0), (7 if long else 4, .3, 1.3), 'gred', M=None, r=(0, 0, 0)) if False else None
        old = k.M; k.M = M
        for s in (1, -1): k.slab([(9, s*2.4, .9, .3), (R-3, s*3.4, 1.9, .3), (R-3, s*3.5, 0, .3), (9, s*2.5, 0, .3)], 'gun'); k.box((R-9, s*2.6, 0), (9, .3, 1.), 'gred'); k.box((R+2, s*4.3, 0), (6, .3, 1.2), 'gred')
        k.M = old
    k.turned([(math.cos(i/12*math.pi)*7, math.sin(i/12*math.pi)*7.) for i in range(13)], 'black', n=20, bevel=0); shell(k, 7.2, .1, cut=lambda d, i, j: d.y > .82 or d.y < -.95, lat=6, lon=16, alt=('dark', .3)); eyeball(k, 2.7, (0, 6.3, 0)); eyeball(k, 1.8, (0, 0, 0), rot(0, 0, 180) @ at(0, 6.8, 0)); return k

def wraith():
    """Sheet 7, manta: bat wings, long red canopy, pincer prongs."""
    k = Kit('wraith', uv=7, bevel=.05, seed=23)
    k.plates([sec(3.6, 1., .6, z=.1, top=.6), sec(1, 1.9, 1.2, z=.25, top=.5), sec(-2, 2., 1.3, z=.3, top=.5), sec(-5, 1.1, .8, z=.3, top=.5)], 'gun', h=.08); k.canopy([arch(2.8, .5, .08, .5), arch(1.4, .95, .5, .6), arch(-.6, 1., .62, .78), arch(-2.6, .5, .3, .85)], 'glassr', 'dark', .08)
    k.scythe([(1.1, -2.4, .3, 1.6, .9, (1, 0, 0)), (1.7, .8, .15, 1.9, 1., (1, .1, 0)), (1.8, 4, -.25, 1.5, .8, (1, .1, 0)), (1.5, 6.8, -.7, .9, .5, (1, .2, 0)), (.9, 10, -1.2, .04, .03, (1, .3, 0))], 'gun', sym=True, glow=(1, 4, 0, .13)); k.bar((1.1, 2.6, .05), (1.1, 6., -.45), .1, 'gred', sym=True)
    for i, c in enumerate(('gun', 'dark', 'gun')):
        xs = [(2., 2.0, -3.8, .4, .7), (4.4, 1.0, -3.0, .95, .55), (7.2, -.4, -2.6, 1.05, .4), (9.8, -3.2, -4.6, .2, .12)]; a, b = xs[i], xs[i+1]
        k.slab([(a[0], a[1], a[3], a[4]*.5), (b[0]-.04, b[1], b[3], b[4]*.5), (b[0]-.04, (b[1]+b[2])/2, b[3]+b[4]*.3, b[4]), (b[0]-.04, b[2], b[3], b[4]*.3), (a[0], a[2], a[3], a[4]*.3), (a[0], (a[1]+a[2])/2, a[3]+a[4]*.3, a[4])], c, sym=True); k.bar((a[0]+.1, a[1]+.1, a[3]-.12), (b[0]-.2, b[1]+.1, b[3]-.12), .16, 'gred', sym=True)
    k.slab([(9.6, -3., .2, .1), (10.6, -6, -1.3, .02), (8.8, -4.4, .5, .1)], 'gun', sym=True); k.slab([(3.8, -2.6, .95, .3), (5.2, -3.2, 1.2, .3), (5.5, -7.5, 2.6, .03), (4, -4.6, 1.3, .3)], 'gun', sym=True); k.slab([(.5, -2.6, .9, .26), (.7, -4, 1., .26), (.9, -7.2, 3.1, .03), (.6, -4, 2., .2)], 'gun', sym=True)
    k.vent((3., -.2, .85), (1., 1.6), 4, r=(-90, 0, 0), sym=True); k.engine((1.2, -4.6, .25), .6, 1.6, sym=True, rings=2); return k

def hornet():
    """Sheet 8, quad-rotor drone: faceted saucer, four glowing ring rotors, antennas."""
    k = Kit('hornet', uv=5, bevel=.04, seed=24); M = rot(90)
    for p, c in (([(-.9, 1.), (-.5, 1.9), (-.1, 2.3)], 'dark'), ([(-.05, 2.35), (.25, 2.35), (.95, 1.2), (1.05, 1.)], 'gun')): k.turned(p, c, n=10, M=M)
    for i in range(10): a = (i+.5)/10*math.tau; k.plate([(math.cos(a-q)*r, math.sin(a-q)*r, z) for q, r, z in ((.26, 2.3, .3), (-.26, 2.3, .3), (-.22, 1.3, .95), (.22, 1.3, .95))], (math.cos(a)*.05, math.sin(a)*.05, .1), 'gun' if i % 3 else 'lite')
    k.box((0, -.1, 1.25), (1.1, 1.4, .55), 'gun', taper=(.8, .8)); k.box((0, .65, 1.25), (.5, .1, .2), 'gred'); k.box((0, 2.3, -.1), (1.1, .7, .9), 'dark', taper=(.85, .8)); k.vent((0, 2.68, -.1), (.66, .5), 4, vertical=False)
    for x, y in ((3.3, 2.3), (3.3, -2.3)):
        k.tube((1.5, y*.5, 0), (x-.9, y*.86, .1), .22, .2, 8, 'dark', sym=True); T = at(x, y, .1) @ rot(90); k.ring(1.15, .5, .6, n=20, col='gun', M=T, sym=True); k.ring(1.16, .55, .2, n=20, col='dark', M=T, sym=True); k.turned([(-.12, .92), (.04, .92)], 'gred', n=20, M=T, sym=True); k.ring(.55, .14, .16, n=16, col='ghot', M=T @ at(0, .06, 0), sym=True)
        for a in (30, 150, 270): k.box((x+math.cos(math.radians(a))*1.43, y+math.sin(math.radians(a))*1.43, .1), (.08, .5, .16), 'gred', sym=True, r=(0, 0, a))
    k.box((2.1, 1.3, .1), (.6, .8, .6), 'gun', sym=True); k.box((2.12, 1.74, .1), (.3, .06, .24), 'gred', sym=True); k.box((.8, 1.9, -.8), (.4, .9, .35), 'dark', sym=True); k.gun((.8, 2.2, -.85), 1.5, .09, sym=True, tip='gred')
    for x, y, h in ((.35, -.5, 1.9), (-.3, -.6, 2.5), (1.4, -.4, 1)): k.tube((x, y, 1), (x, y, 1+h), .05, .015, 5, 'black')
    return k

def devourer_head():
    """Sheet 9, worm: glowing maw ringed with hooked mandibles."""
    k = Kit('devourer_head', uv=16, bevel=.16, seed=25)
    k.plates([circ(9, 6.6, 12), circ(4, 8, 12), circ(-4, 7.8, 12), circ(-10, 6.2, 12)], 'rust', h=.6, gap=.18, alt=('gun', .4), cap=False); k.turned([(3, .2), (4.5, 3.6), (9.2, 5.6)], 'black', n=16, bevel=0, cap=False); k.turned([(3.6, .2), (4.2, 2.6)], 'ghot', n=16); k.ring(4.1, .6, .6, n=24, col='gred', M=at(0, 7, 0)); k.ring(5.4, .5, .5, n=24, col='gred', M=at(0, 9, 0))
    for i in range(16): a = i/16*math.tau; c, q = math.cos(a), math.sin(a); k.tube((c*4.9, 8.4, q*4.9), (c*2.7, 8.9, q*2.7), .42, .03, 5, 'bone')
    for i in range(8):
        a = (i+.5)/8*math.tau; w = (-math.sin(a), 0, math.cos(a)); c, q = math.cos(a), math.sin(a); L = 1.25 if i % 2 else 1
        k.scythe([(c*7, 4, q*7, 3.4, 1.4, w), (c*8.8, 9, q*8.8, 3., 1.5, w), (c*8.2, 13*L, q*8.2, 2, 1.1, w), (c*5.2, 17*L, q*5.2, .1, .05, w)], 'gun'); k.bar((c*7.6, 9, q*7.6), (c*6.6, 14*L, q*6.6), .24, 'gred')
        k.scythe([(c*7.4, -3, q*7.4, 1.8, .8, w), (c*10, -7, q*10, 1.2, .6, w), (c*11.5, -12, q*11.5, .05, .04, w)], 'rust')
    return k

def devourer_body():
    k = Kit('devourer_body', uv=16, bevel=.16, seed=26); k.turned([(-7.5, 4.6), (-5, 5.2), (5, 5.2), (7.5, 4.6)], 'black', n=14); k.ring(4.9, .5, .7, n=20, col='gred', M=at(0, 6.6, 0)); k.ring(4.9, .5, .7, n=20, col='gred', M=at(0, -6.6, 0))
    k.plates([circ(5.6, 5.9, 10), circ(3, 7.2, 10), circ(-3, 7., 10), circ(-5.6, 5.6, 10)], 'rust', h=.6, gap=.18, alt=('gun', .4))
    for i in range(4): a = (i+.5)/4*math.tau; c, q = math.cos(a), math.sin(a); k.box((c*7.4, 0, q*7.4), (.5, 2.6, 1.8), 'gred', r=(0, -math.degrees(a), 0))
    for i in range(5):
        a = math.radians(18+i*36) if i < 5 else 0; w = (-math.sin(a), 0, math.cos(a)); c, q = math.cos(a), math.sin(a); k.scythe([(c*6.8, 2, q*6.8, 3, 1.2, w), (c*10, -1.5, q*10, 1.9, .9, w), (c*12.6, -7, q*12.6, .05, .04, w)], 'gun')
    for s in (1, -1): k.scythe([(s*3.4, 1, -6.4, 1.8, .8, (1, 0, 0)), (s*5.6, 1.6, -9.6, 1.1, .5, (1, 0, .4)), (s*4.6, 3.4, -12.6, .05, .04, (1, 0, .4))], 'dark')
    return k

def prime():
    """Sheet 1 at cathedral scale: three shells around one eye. Built at 100 m radius."""
    k = Kit('prime_core', uv=45, bevel=.9, seed=27); k.turned([(math.cos(i/16*math.pi)*92, math.sin(i/16*math.pi)*92) for i in range(3, 17)], 'black', n=32, bevel=0); eyeball(k, 34, (0, 74, 0))
    shell(k, 94, .03, gap=.012, cut=lambda d, i, j: d.y > .8 or abs(d.x) < .08 or abs(d.z) < .08, lat=12, lon=28, alt=('rust', .35))
    for a in range(0, 360, 30):
        M = rot(0, a, 0); old = k.M; k.M = M; k.bar((52, 78, 0), (84, 44, 0), 4, 'gred'); k.slab([(50, 82, 4, 5), (92, 40, 5, 6), (100, 8, 4, 6), (100, 8, -4, 6), (92, 40, -5, 6), (50, 82, -4, 5)], 'gun') if a % 60 else k.scythe([(70, 62, 0, 20, 12, (0, 0, 1)), (96, 84, 0, 16, 10, (0, 0, 1)), (100, 116, 0, 9, 6, (0, 0, 1)), (78, 150, 0, .5, .4, (0, 0, 1))], 'gun', glow=(0, 3, 0, 1.6)); k.M = old
    for z in (-10, 10): k.ring(97, 5, 6, a0=36, a1=324, n=48, col='dark', M=rot(0, 0, 90) @ at(0, z, 0))
    k.ring(98, 3, 4, a0=36, a1=324, n=48, col='gred', M=rot(0, 0, 90), bevel=0); return k

def prime_shell():
    """🛡 One of four orbiting armour quarters."""
    k = Kit('prime_shell', uv=45, bevel=.9, seed=28); R = 128
    for i in range(4):
        for j in range(5):
            p = lambda t, a, r=R: V((math.sin(a)*math.cos(t)*r, math.cos(a)*math.cos(t)*r, math.sin(t)*r)); t0, t1, a0, a1 = -.62+i*.31, -.62+(i+1)*.31, -.6+j*.24, -.6+(j+1)*.24; q = [p(t0, a0), p(t0, a1), p(t1, a1), p(t1, a0)]; ce = sum(q, V())/4
            k.plate([v+(ce-v).normalized()*2 for v in q], ce.normalized()*k.rng.uniform(4, 8), k.rng.choice(('gun', 'rust', 'dark'))); k.plate([v*.97 for v in q], -ce.normalized()*4, 'black')
    for t in (-.31, 0, .31): k.bar(p(t, -.55, R+2), p(t, 0, R+4), 2.4, 'gred'); k.bar(p(t, 0, R+4), p(t, .55, R+2), 2.4, 'gred')
    return k
FLEET = [talon, marauder, bulwark, ripsaw, crownguard, reaper, watcher, sickle, hammerhead, skitter, sovereign, bastion, wraith, hornet, devourer_head, devourer_body, prime, prime_shell]

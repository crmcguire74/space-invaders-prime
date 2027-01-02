"""✈️ The Peregrine (PrimaryShip.png) and its cockpit (PrimaryShipCockpit.png)."""
import math
from kit import *

def wing(k, st, cols, lead='dark', trail=None, M=None, sym=True, lw=.14, tw=.1, bevel=None):
    """Wing from span stations (x, yLead, yTrail, z, thickness) with one colour per bay."""
    def prof(s, a, b, z=1.):
        x, yl, yt, zz, t = s; L = yt-yl; ya, yb = yl+L*a, yl+L*b; f = lambda q: math.sin(min(1, max(.0, q)/.3)*math.pi/2)*(1-max(0, q-.45)*1.25)
        ta, tb = max(.08, f(a))*t/2*z, max(.1, f(b))*t/2*z
        ym = (ya+yb)/2; tm = max(ta, tb, f((a+b)/2)*t/2*z)
        return [(x, ya, zz+ta), (x, ym, zz+tm), (x, yb, zz+tb), (x, yb, zz-tb), (x, ym, zz-tm), (x, ya, zz-ta)]
    for i, c in enumerate(cols):
        a, b = st[i], st[i+1]; g = .012
        b2 = tuple(q*(1-g)+p*g for p, q in zip(a, b))
        k.loft([prof(a, lw, 1-tw), prof(b2, lw, 1-tw)], c, M=M, sym=sym, bevel=bevel)
        k.loft([prof(a, 0, lw*.96, 1.12), prof(b2, 0, lw*.96, 1.12)], lead if c not in ('wred', 'red') else c, M=M, sym=sym, bevel=bevel)
        k.loft([prof(a, 1-tw*.96, 1, 1.1), prof(b2, 1-tw*.96, 1, 1.1)], trail or lead, M=M, sym=sym, bevel=bevel)

def peregrine():
    k = Kit('peregrine', uv=5.5, bevel=.045, seed=3)
    # 🛩 fuselage: white wedge over a dark keel
    k.loft([sec(7.6, .95, .42, z=-.34, ch=.3, top=.7), sec(6.6, 1.3, .7, z=-.24, ch=.3, top=.66)], 'grey')
    k.loft([sec(6.55, 1.34, .74, z=-.22, top=.66), sec(4.9, 1.8, 1.12, z=-.1, top=.62)], 'white')
    k.loft([sec(4.86, 1.84, 1.14, z=-.1, top=.62), sec(3.1, 2.3, 1.46, z=.0, top=.6)], 'white')
    k.loft([sec(3.06, 2.32, 1.48, z=.0, top=.6), sec(1., 2.6, 1.72, z=.1, top=.58), sec(-.9, 2.7, 1.95, z=.22, top=.6)], 'white')
    k.loft([sec(-.94, 2.74, 2.0, z=.24, top=.6), sec(-1.65, 2.74, 2.02, z=.26, top=.6)], 'wred')
    k.loft([sec(-1.7, 2.72, 2.0, z=.26, top=.6), sec(-3.6, 2.6, 1.9, z=.24, top=.6)], 'white')
    k.loft([sec(-3.64, 2.3, 1.6, z=.2, top=.7), sec(-5.4, 1.9, 1.3, z=.2, top=.7)], 'dark')
    k.loft([sec(4.2, 1.1, .5, z=-.72, top=1), sec(1.5, 2., .8, z=-.9), sec(-3.5, 2.2, .8, z=-.85), sec(-5, 1.4, .5, z=-.5)], 'dark')
    k.box((0, 7.62, -.34), (.62, .06, .13), 'gcyan'); k.box((0, 6.95, .1), (.46, .5, .1), 'dark', r=(-9, 0, 0))
    k.plate([(-.66, 6.2, -.1), (-.86, 4.6, .12), (-.88, 4.6, -.3), (-.67, 6.45, -.4)], (-.07, 0, .02), 'wred', sym=True)
    k.plate([(-1.02, 3.05, .42), (-1.1, 2.3, .52), (-1.24, 2.3, .1), (-1.16, 3.05, .05)], (-.06, 0, .03), 'wred', sym=True)
    k.box((0, 4.1, .52), (.62, .9, .06), 'grey', r=(-8, 0, 0)); k.box((0, 3.25, .69), (.7, .3, .1), 'black', r=(-9, 0, 0))
    # 🪟 canopy
    def arch(y, w, h, z): return [(w/2, y, z), (w*.43, y, z+h*.62), (w*.2, y, z+h), (-w*.2, y, z+h), (-w*.43, y, z+h*.62), (-w/2, y, z)]
    k.canopy([arch(3.0, .95, .12, .66), arch(1.7, 1.5, .86, .74), arch(.35, 1.66, 1.16, .86), arch(-.75, 1.6, 1.1, .98)], 'glassb', 'grey', .085)
    k.loft([sec(-.78, 1.5, 1.05, z=1.5, top=.55), sec(-2.1, 1.35, .8, z=1.4, top=.6), sec(-3.6, 1.2, .5, z=1.25, top=.7)], 'white')
    k.box((0, -1.1, 2.04), (.55, .6, .1), 'dark'); k.box((.7, -1.25, 1.5), (.1, .5, .46), 'brass', sym=True, r=(0, -18, 0))
    for i, (x, y) in enumerate([(-.45, -2.6), (.45, -2.6), (-.45, -3.7), (.45, -3.7), (0, -4.6)]): k.box((x, y, 1.7-i*.06), (.66, .9, .5), 'dark', taper=(.8, .7))
    k.greeble([(-.9, -5.2, 1.0), (.9, -5.2, 1.0), (.9, -2.4, 1.5), (-.9, -2.4, 1.5)], 22, .35, .1)
    # 🔥 main engines on shoulder pylons
    for y0, y1, c in ((-1.15, -1.5, 'wred'), (-1.52, -2.5, 'white'), (-2.54, -3.9, 'white')): k.turned([(y1, 1.14 if y1 < -3 else 1.2), (y0, 1.2 if y0 < -1.2 else 1.08)], c, n=18, M=at(2.5, 0, 1.0), sym=True)
    k.turned([(-1.2, 1.0), (-.95, 1.05), (-.75, .96)], 'dark', n=18, M=at(2.5, 0, 1.0), sym=True)
    k.ring(.82, .07, .1, col='gblue', n=20, M=at(2.5, -.72, 1.0), sym=True); k.turned([(-1.3, .74), (-.9, .74)], 'black', n=18, M=at(2.5, 0, 1.0), sym=True); k.turned([(-.95, .05), (-.9, .34), (-.55, .06)], 'dark', n=12, M=at(2.5, 0, 1.0), sym=True)
    k.ring(1.12, .22, .26, col='dark', n=18, M=at(2.5, -4.05, 1.0), sym=True); k.ring(1.04, .2, .3, col='dark', n=18, M=at(2.5, -4.45, 1.0), sym=True); k.ring(.96, .16, .3, col='black', n=18, M=at(2.5, -4.85, 1.0), sym=True)
    k.turned([(-4.75, .84), (-4.3, .9)], 'gblue', n=18, M=at(2.5, 0, 1.0), sym=True); k.turned([(-4.85, .3), (-4.7, .5)], 'gwhite', n=14, M=at(2.5, 0, 1.0), sym=True); k.turned([(-4.3, 1.1), (-3.8, 1.1)], 'dark', n=18, M=at(2.5, 0, 1.0), sym=True)
    k.box((1.5, -2.9, .7), (1.1, 2.9, .9), 'dark', sym=True); k.greeble([(3.4, -3.6, 1.55), (3.4, -1.7, 1.55), (2.9, -1.7, 1.95), (2.9, -3.6, 1.95)], 7, .1, .25, ('white', 'grey'), sym=True)
    # 🦈 fins
    wing(k, [(0, -2.1, -4.0, 0, .3), (1.05, -3.0, -4.35, 0, .26), (2.25, -4.05, -4.75, 0, .16)], ['white', 'white'], 'dark', M=at(2.7, 0, 2.05) @ rot(y=-72), lw=.2, tw=.16)
    k.box((3.34, -4.15, 3.85), (.12, .5, .7), 'wred', sym=True, r=(-20, 18, 0))
    # ✈️ wings
    st = [(1.2, 1.0, -4.2, .12, .8), (3.6, -.5, -4.3, -.05, .55), (5.4, -1.35, -4.45, -.28, .44), (6.7, -1.95, -4.55, -.46, .38), (8.7, -2.9, -4.8, -.74, .3), (9.5, -3.35, -4.9, -.86, .26)]
    wing(k, st, ['white', 'white', 'wred', 'white', 'grey'], 'grey')
    k.plate([(1.2, 2.0, .3), (1.2, -.6, .55), (3.1, -.7, .42), (2.6, .5, .36)], (0, 0, .16), 'white', sym=True)
    k.box((9.55, -4.0, -.88), (.34, 1.9, .46), 'white', sym=True, taper=(.8, .5)); k.box((9.74, -4.1, -.84), (.05, .5, .12), 'gblue', sym=True)
    k.box((3.5, -2.2, .3), (.7, .8, .1), 'dark', sym=True); k.box((7.9, -3.9, -.42), (.9, .5, .1), 'dark', sym=True, r=(0, 8, 0))
    k.box((4.5, -.84, -.18), (.95, .12, .14), 'gcyan', sym=True, r=(0, 7, -26)); k.box((2.4, -1.1, -.45), (2.2, 3.2, .5), 'dark', sym=True, taper=(.9, .5))
    # 🔫 cannons + intakes
    k.box((1.55, 1.7, -.38), (.62, 2.3, .6), 'grey', sym=True, taper=(.8, .8)); k.box((1.55, 2.55, -.38), (.68, .7, .66), 'white', sym=True); k.gun((1.6, 2.7, -.42), 3.1, .15, 'dark', 'gcyan', sym=True)
    k.box((1.42, .7, .0), (.5, 1.2, .9), 'black', sym=True); k.vent((1.42, 1.32, -.02), (.42, .7), 4, col='black', sym=True, vertical=False); k.box((1.72, .55, .1), (.1, .32, .26), 'gorange', sym=True)
    for i in range(3): k.turned([(-2.4, .1), (.2, .1), (.5, .02)], 'bone', n=8, M=at(3.1+i*.62, -1.0-i*.4, -.52), sym=True)
    return k

def cockpit():
    """🕹 Pilot's eye at the origin. Screens are separate meshes the game paints on."""
    K = {}; k = Kit('cockpit', uv=1.1, bevel=.008, seed=4); g = 'dark'
    # 🪟 windscreen frame: wide front pane, two angled side panes, side windows, roof
    A = [(-.98, 1.42, -.2), (-.62, 1.5, .0), (.62, 1.5, .0), (.98, 1.42, -.2)]
    TL, TR, BL, BR = V((-.82, 1.18, .66)), V((.82, 1.18, .66)), V((-.66, 1.62, -.2)), V((.66, 1.62, -.2))
    def strut(a, b, w, t, col=g, glow=None, sym=True):
        a, b = V(a), V(b); d = b-a; q = d.to_track_quat('Y', 'Z').to_matrix().to_4x4(); old = k.M
        for side in ((1, -1) if sym else (1,)):
            k.M = (Matrix.Scale(-1, 4, (1, 0, 0)) if side < 0 else Matrix()) @ at(*((a+b)/2)) @ q
            k.box((0, 0, 0), (w, d.length, t), col); k.box((0, 0, 0), (w*.62, d.length*.94, t*1.35), 'gun')
            k.box((0, 0, 0), (w*.3, d.length*.8, t*1.6), 'black', bevel=0)
            if glow:
                for p, L, c in glow: k.box((0, d.length*p, -t*.85), (w*.16, L, t*.2), c); k.box((0, d.length*p, t*.85), (w*.16, L, t*.2), c)
        k.M = old
    strut((.72, 1.62, -.24), (.98, 1.12, .62), .13, .07, glow=[(-.12, .2, 'gorange'), (.22, .05, 'gblue')])
    strut((.98, 1.12, .62), (.0, 1.24, .7), .12, .07, glow=[(-.2, .12, 'gorange')]); strut((.74, 1.64, -.26), (0, 1.72, -.27), .1, .08)
    strut((1.02, 1.1, .6), (1.16, .1, .68), .14, .08, glow=[(0, .2, 'gorange')]); strut((1.18, .95, -.28), (1.1, .5, .62), .1, .06, glow=[(.1, .12, 'gblue')])
    strut((.74, 1.62, -.26), (1.22, .8, -.34), .13, .09); strut((1.22, .8, -.34), (1.2, -.4, -.3), .14, .09, glow=[(.1, .3, 'gorange')])
    strut((.0, 1.24, .7), (0, .1, .86), .12, .06, sym=False); strut((1.1, .1, .68), (0, .1, .86), .12, .06); strut((1.2, -.2, -.3), (1.1, .0, .7), .16, .08)
    k.tube((.8, 1.5, .0), (.9, 1.55, .0), .05, col='lite', sym=True); k.tube((.94, 1.1, .5), (1., 1.12, .5), .04, col='lite', sym=True)
    # 🖥 dashboard: three hooded screens
    def screen(name, c, w, h, rx, rz):
        M = at(*c) @ rot(0, 0, rz) @ rot(rx, 0, 0); old = k.M; k.M = M
        k.box((0, .05, 0), (w+.14, .08, h+.13), 'black'); 
        for s in (-1, 1): k.box((s*(w/2+.035), -.005, 0), (.06, .07, h+.1), 'gun'); k.box((0, -.005, s*(h/2+.03)), (w+.12, .07, .055), 'gun')
        for sx in (-1, 1):
            for sz in (-1, 1): k.box((sx*(w/2+.02), -.02, sz*(h/2+.015)), (.1, .05, .07), 'grey', r=(0, sx*sz*40, 0))
        k.M = old; q = Kit(name, uv=-1, bevel=0); bm = bmesh.new(); vs = [bm.verts.new(p) for p in ((-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2))]; bm.faces.new(vs)
        q.put(bm, 'black', M=M @ at(0, -.012, 0), bevel=0, vary=0, layer='hull'); q.wh = (w, h); K[name] = q
    screen('screenC', (0, .98, -.38), .42, .34, -14, 0); screen('screenL', (-.53, .93, -.42), .54, .29, -18, 17); screen('screenR', (.53, .93, -.42), .54, .29, -18, -17)
    k.box((0, 1.14, -.2), (.62, .3, .07), 'dark', taper=(.8, 1)); k.box((0, 1.02, -.165), (.34, .1, .045), 'gun'); k.box((0, .965, -.163), (.12, .012, .02), 'gcyan'); 
    for s in (-1, 1): k.box((s*.11, .965, -.163), (.05, .012, .014), 'gorange' if s < 0 else 'gred')
    k.box((0, .945, -.185), (.11, .01, .016), 'gorange')
    for s in (-1, 1): k.box((s*.62, 1.22, -.25), (.95, .5, .08), 'dark', r=(4, 0, -s*12), taper=(.9, 1)); k.box((s*.5, 1.1, -.225), (.3, .14, .05), 'gun', r=(0, 0, -s*14))
    k.box((0, 1.35, -.62), (2.5, .5, .75), 'black', taper=(.8, 1)); k.box((0, 1.0, -.9), (2.3, .6, .5), 'black')
    # 🎛 centre console
    k.box((0, .68, -.78), (.4, .62, .34), 'dark', r=(18, 0, 0), taper=(.8, .8)); k.box((0, .6, -.625), (.34, .5, .03), 'gun', r=(20, 0, 0))
    k.box((0, .78, -.555), (.2, .06, .03), 'gorange', r=(20, 0, 0)); k.box((0, .78, -.56), (.25, .1, .025), 'black', r=(20, 0, 0))
    M = at(0, .6, -.605) @ rot(20+90); k.ring(.062, .012, .012, col='gcyan', n=24, M=M); k.ring(.085, .016, .016, col='grey', n=24, M=M); k.turned([(0, .035), (.012, .034)], 'gblue', n=20, M=M)
    for s in (-1, 1):
        for i in range(4): k.box((s*.13, .5+i*.052, -.645+i*.019), (.045, .036, .02), 'gorange' if (i*3+s) % 4 else 'dark', r=(20, 0, 0))
        k.box((s*.1, .4, -.68), (.1, .06, .02), 'black', r=(20, 0, 0))
        k.box((s*.4, .78, -.68), (.26, .2, .12), 'dark', r=(28, 0, 0))
        for i, c in enumerate(('gorange', 'gorange', 'gblue' if s < 0 else 'gorange', 'gblue')): k.box((s*.4+(-.05 if i % 2 else .05), .735+(i//2)*.07, -.632+(i//2)*.036), (.066, .04, .02), c, r=(28, 0, 0))
        # 🪑 side consoles
        k.box((s*.98, .35, -.62), (.42, 1.3, .3), 'dark', r=(0, s*14, 0)); k.box((s*.95, .5, -.46), (.3, .5, .05), 'gun', r=(0, -s*18, 0)); k.box((s*.93, .52, -.43), (.2, .3, .03), 'black', r=(0, -s*18, 0))
        for i in range(4): k.box((s*(.87+i*.045), .52+(i % 2)*.05, -.424+i*.014), (.02, .16-(i % 2)*.07, .015), 'gblue', r=(0, -s*18, 0))
        k.box((s*.86, .1, -.44), (.03, .34, .02), 'gorange', r=(0, -s*18, 0)); k.box((s*1.02, .86, -.38), (.16, .1, .02), 'gun', r=(0, -s*18, 0))
        k.greeble([(s*.8, -.1, -.5), (s*1.1, -.1, -.44), (s*1.1, .25, -.44), (s*.8, .25, -.5)], 14, .03, .08)
        k.box((s*1.2, .3, -.5), (.1, 1.9, .5), 'black'); k.box((s*.45, .12, -1.0), (.2, 1.0, .1), 'black')
        for i in range(6): k.box((s*1.145, -.3+i*.2, -.42), (.03, .15, .16), 'dark')
        k.tube((s*.3, 1.3, -1.02), (s*.3, .2, -1.12), .13, .11, 12, 'black')
    k.box((0, .1, -1.15), (2.4, 2.4, .08), 'black'); k.box((0, -.42, -.35), (.62, .2, 1.3), 'black', r=(-10, 0, 0)); k.box((0, -.7, .1), (2.6, .1, 2.2), 'black')
    k.box((0, .05, .9), (2.3, 1.1, .08), 'black')
    # 🔘 Human-sized detail. In VR the cockpit is drawn at 58%, so a 1 cm switch is about .018 here
    import random; r = random.Random(11)
    def switches(x, y, z, nx, nz, dx, dz, tilt=0, turn=0):
        k.M = at(x, y, z) @ rot(0, 0, turn) @ rot(tilt, 0, 0)
        for i in range(nx):
            for j in range(nz):
                px, pz, kind = (i-(nx-1)/2)*dx, (j-(nz-1)/2)*dz, r.random()
                k.box((px, -.002, pz), (.022, .006, .03), 'black', bevel=0)
                if kind < .55: k.tube((px, -.004, pz), (px, -.034, pz + r.choice((-.012, .012))), .0045, .0065, 6, 'lite')
                elif kind < .8: k.box((px, -.009, pz), (.017, .012, .017), r.choice(('gorange', 'gblue', 'grey', 'grey')), bevel=0)
                else: k.turned([(0, .014), (.016, .012), (.02, .009)], 'grey', n=10, M=at(px, 0, pz) @ rot(90))
                k.box((px, -.001, pz + .023), (.02, .003, .004), 'lite', bevel=0)
        k.M = Matrix()
    for s in (-1, 1):
        k.box((s*.53, .9, -.232), (.5, .035, .062), 'gun', r=(0, 0, -s*17)); switches(s*.53, .88, -.232, 9, 1, .05, .05, 0, -s*17)
        switches(s*.4, .765, -.80, 5, 1, .045, .05, 28); k.box((s*.72, .8, -.72), (.3, .03, .26), 'gun', r=(-30, 0, -s*35)); switches(s*.71, .78, -.72, 5, 4, .05, .055, -30, -s*35)
        k.box((s*.8, .28, -.462), (.3, .44, .02), 'gun'); switches(s*.8, .28, -.45, 5, 7, .05, .058, -90)
        for i in range(7): k.turned([(0, .008), (.004, .006)], 'grey', n=8, M=at(s*(.77+i*.03), 1.47-i*.065, -.14+i*.11) @ rot(90))
    # overhead panel, just out of sight on a flat screen
    k.box((0, .5, .74), (.56, .5, .07), 'dark', r=(-14, 0, 0)); k.box((0, .5, .70), (.5, .44, .02), 'gun', r=(-14, 0, 0)); switches(0, .5, .685, 8, 6, .055, .066, 76)
    # ✨ Trim that gives the cabin its depth: piping, pistons, padding, hazard marks, conduit
    for s in (-1, 1):
        k.tube((s*.83, 1.5, -.2), (s*1.01, 1.13, .5), .012, .012, 8, 'brass'); k.tube((s*.845, 1.47, -.14), (s*.94, 1.28, .2), .022, .022, 10, 'gun')
        for i in range(5): k.box((s*1.1, .86-i*.2, .64), (.1, .15, .07), 'black', r=(0, s*24, 0)); k.box((s*1.085, .86-i*.2, .6), (.012, .09, .01), 'brass', r=(0, s*24, 0))
        for i in range(7): k.box((s*(1.19-i*.0), .72-i*.05, -.262), (.1, .022, .01), 'gorange' if i % 2 else 'black', r=(0, 0, s*32), bevel=0)
        k.tube((s*.3, 1.18, -.27), (s*.78, 1.02, -.3), .014, .014, 8, 'rust'); k.tube((s*.3, 1.15, -.285), (s*.8, .98, -.315), .011, .011, 8, 'wred')
        k.turned([(0, .07), (.02, .075), (.03, .055)], 'gun', n=20, M=at(s*.31, 1.07, -.215) @ rot(90)); k.ring(.062, .008, .012, n=24, col='brass', M=at(s*.31, 1.07, -.184) @ rot(90))
        for i in range(3): k.turned([(0, .023), (.014, .023)], 'black', n=14, M=at(s*(.27+i*.07), .914, -.248) @ rot(-10)); k.ring(.0165, .0026, .003, n=16, col=('gcyan', 'gorange', 'ggreen')[i], M=at(s*(.27+i*.07), .912, -.248) @ rot(-10), bevel=0); a = (-.6, .5, 1.2)[i]*s; k.bar((s*(.27+i*.07), .91, -.248), (s*(.27+i*.07)+math.sin(a)*.012, .91, -.248+math.cos(a)*.012), .003, 'gwhite', bevel=0)
        k.tube((s*.14, .12, .84), (s*.16, 1.1, .7), .012, .012, 6, 'wred'); k.tube((s*.18, .12, .83), (s*.2, 1.08, .69), .012, .012, 6, 'brass')
    for i in range(6): k.box((0, .2+i*.15, .835-i*.0235), (.17, .1, .03), 'black', r=(-8, 0, 0)); k.box((0, .2+i*.15, .815-i*.0235), (.04, .05, .01), 'gwhite' if i == 2 else 'brass', r=(-8, 0, 0))
    K['cockpit'] = k
    # 💡 Light strips the game colours: calm blue, orange on boost, red when hurt
    l = Kit('accent', uv=1, bevel=0, seed=7)
    for s in (-1, 1):
        for a, b in (((.2, .955, -.19), (.24, .955, -.19)), ((.3, .952, -.196), (.77, .808, -.196)), ((1.13, .78, -.27), (1.12, -.3, -.24)), ((.66, 1.585, -.2), (.895, 1.13, .56)), ((.97, 1.04, .56), (1.07, .1, .62)), ((.82, .95, -.56), (.86, -.1, -.5)), ((.22, .9, -.72), (.2, .36, -.9))): l.bar((a[0]*s, a[1], a[2]), (b[0]*s, b[1], b[2]), .011, 'gwhite', bevel=0)
        l.ring(.05, .006, .006, n=24, col='gwhite', M=at(s*.31, 1.07, -.182) @ rot(90), bevel=0)
    K['accent'] = l
    # 🕊 A brass Peregrine on a chain. Marrow's, once. It swings as the ship turns
    c = Kit('charm', uv=.3, bevel=.0015, seed=8)
    for i in range(9): c.ring(.0065, .0022, .0022, n=8, col='brass', M=at(0, 0, -.008-i*.0115) @ rot(0, 0, 90*(i % 2)))
    c.loft([sec(y, w, h, z=-.15) for y, w, h in ((.05, .002, .002), (.02, .012, .009), (-.02, .016, .012), (-.035, .008, .006))], 'brass'); c.ring(.01, .003, .003, n=10, col='brass', M=at(0, 0, -.135) @ rot(0, 0, 90))
    for s in (-1, 1): c.slab([(s*.005, .012, -.15, .004), (s*.05, -.022, -.153, .002), (s*.05, -.032, -.153, .002), (s*.005, -.02, -.15, .004)], 'brass')
    K['charm'] = c
    # 🕹 flight sticks with gloved hands; origin is the pivot
    for name, s in (('stickL', -1), ('stickR', 1)):
        h = Kit(name, uv=.5, bevel=.004, seed=6); h.M = Matrix.Scale(-1, 4, (1, 0, 0)) if s < 0 else Matrix()
        h.turned([(0, .055), (.02, .055), (.05, .035), (.07, .026), (.1, .03)], 'black', n=12, M=rot(90)); h.ring(.05, .012, .012, col='gorange', n=16, M=at(0, 0, .022))if False else None
        h.loft([[(p[0], p[2]*1., p[1]) for p in q] for q in (sec(.08, .05, .06), sec(.16, .048, .066, z=.006), sec(.2, .056, .07, z=.008), sec(.215, .09, .1, z=.012), sec(.265, .096, .11, z=.012), sec(.285, .07, .08, z=.01))], 'dark')
        h.turned([(0, .013), (.008, .013), (.012, .008)], 'gred', n=12, M=at(-.02, -.035, .268) @ rot(60)); h.box((.03, .0, .288), (.02, .03, .01), 'grey'); h.box((0, .05, .19), (.018, .03, .04), 'gred', r=(15, 0, 0))
        # 🧤 glove: palm, four wrapped fingers, thumb, cuff, forearm
        h.box((.035, -.015, .13), (.035, .1, .1), 'black', bevel=.012, r=(0, -6, 0))
        for i in range(4):
            z = .172-i*.027; h.tube((.045, .035, z), (.012, .066, z), .0155, .0145, 8, 'black'); h.tube((.014, .066, z), (-.03, .048, z), .0145, .0135, 8, 'black'); h.tube((-.03, .048, z), (-.036, .012, z-.002), .0132, .011, 8, 'dark')
            h.box((.05, .03, z), (.012, .03, .018), 'dark', bevel=.003)
        h.tube((.03, -.05, .18), (.0, -.055, .222), .019, .0165, 8, 'black'); h.tube((.0, -.055, .222), (-.02, -.03, .248), .0165, .013, 8, 'dark')
        h.tube((.045, -.05, .125), (.085, -.17, .065), .037, .043, 12, 'black'); h.tube((.08, -.155, .072), (.088, -.178, .061), .0465, .0465, 12, 'gorange'); h.tube((.087, -.176, .062), (.2, -.52, -.1), .05, .066, 12, 'dark')
        h.box((.11, -.24, .088), (.05, .12, .02), 'grey', r=(-24, 0, -18)); h.box((.11, -.24, .1), (.008, .09, .006), 'gorange', r=(-24, 0, -18))
        h.M = Matrix(); K[name] = h
    return K
STICK_POS = {'charm': (-.56, 1.3, .6), 'stickL': (-.43, .5, -.72), 'stickR': (.43, .5, -.72)}

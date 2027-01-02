import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *; import importlib
S = os.environ['OUTD']; names = sys.argv[sys.argv.index('--')+1:]; reset(); cam = studio(12, (900, 500))
mods = [importlib.import_module(m) for m in ('player', 'enemies', 'world', 'sets') if os.path.exists(os.path.join(os.path.dirname(__file__), m+'.py'))]
for n in names:
    for m in mods:
        if hasattr(m, n):
            k = getattr(m, n)()
            if isinstance(k, dict):
                for q, kk in k.items():
                    r = kk.build(offset=m.STICK_POS.get(q, (0, 0, 0)))
                cam.location = (0, 0, 0); cam.rotation_euler = (math.radians(82), 0, 0); cam.data.lens = 18; cam.data.clip_start = .03
                d = bpy.data.lights.new('P', 'POINT'); d.energy = 12; o = bpy.data.objects.new('P', d); o.location = (0, .2, .6); bpy.context.scene.collection.objects.link(o)
                bpy.context.scene.render.filepath = f'{S}/{n}.png'; bpy.ops.render.render(write_still=True)
            else:
                r = k.build(); shoot(cam, r, f'{S}/{n}.png', *eval(os.environ.get('VIEW', '(32, 22)')))
                def rm(o): [rm(c) for c in list(o.children)]; bpy.data.objects.remove(o)
                rm(r)

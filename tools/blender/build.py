"""📦 Exports every model to public/assets/models/*.glb.
Run: blender -b --python tools/blender/build.py -- [part/of]   e.g. 0/3, 1/3, 2/3 to split the work"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *; import player, enemies, world, sets
a = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['0/1']; part, of = map(int, a[0].split('/'))
OUT = f'{ROOT}/public/assets/models'; os.makedirs(OUT, exist_ok=True); reset()
ALL = [player.peregrine, player.cockpit, *enemies.FLEET, *world.WORLD, *sets.SETS]
ONLY = set(a[1:])  # names after the part build just those
for i, f in enumerate(f for f in ALL if not ONLY or f.__name__ in ONLY):
    if i % of != part: continue
    k = f()
    if isinstance(k, dict):
        root = bpy.data.objects.new('cockpit_root', None); bpy.context.scene.collection.objects.link(root)
        for n, q in k.items():
            r = q.build(parent=root, offset=player.STICK_POS.get(n, (0, 0, 0)))
            if n.startswith('screen'):
                me = r.children[0].data; me.uv_layers[0].data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
    else: root = k.build()
    export(root, f'{OUT}/{f.__name__}.glb')
bpy.ops.wm.save_as_mainfile(filepath=f'{os.environ.get("BLENDOUT", "/tmp")}/part{part}.blend') if os.environ.get('BLENDOUT') else None

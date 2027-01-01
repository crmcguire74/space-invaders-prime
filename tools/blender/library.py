"""📚 Builds assets/source/space-invaders-prime.blend (all 44 models, laid out and textured) and textured planet GLBs in assets/planets.
Run: blender -b --factory-startup --python tools/blender/library.py"""
import bpy, os, glob, math
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); TEX = f'{ROOT}/public/assets/textures'
bpy.ops.wm.read_factory_settings(use_empty=True); os.makedirs(f'{ROOT}/assets/source', exist_ok=True); os.makedirs(f'{ROOT}/assets/planets', exist_ok=True)

# 🎨 The same texture sets the game uses
def image(m, f, data=False):
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{TEX}/{f}', check_existing=True); n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return n
def normal(m, f, b):
    t, n, l = image(m, f, True), m.node_tree.nodes.new('ShaderNodeNormalMap'), m.node_tree.links; l.new(t.outputs[0], n.inputs['Color']); l.new(n.outputs[0], b.inputs['Normal'])
def planet(name, rough=.9):
    m = bpy.data.materials.new('planet_' + name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; l = m.node_tree.links; b.inputs['Roughness'].default_value = rough
    l.new(image(m, f'planet_{name}_color.webp').outputs[0], b.inputs['Base Color'])
    if os.path.exists(f'{TEX}/planet_{name}_normal.webp'): normal(m, f'planet_{name}_normal.webp', b)
    if os.path.exists(f'{TEX}/planet_{name}_glow.webp'): l.new(image(m, f'planet_{name}_glow.webp').outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    return m

# 🪐 Planets
def collection(n): c = bpy.data.collections.new(n); bpy.context.scene.collection.children.link(c); return c
def move(objs, c):
    for o in objs: [u.objects.unlink(o) for u in list(o.users_collection)]; c.objects.link(o)
pc = collection('Planets')
for i, n in enumerate(['haven', 'shard', 'kharos', 'giant', 'ironmoon', 'primeworld']):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=50); o = bpy.context.object; o.name = 'planet_' + n; bpy.ops.object.shade_smooth(); o.data.materials.append(planet(n)); move([o], pc)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{ROOT}/assets/planets/{n}.glb', use_selection=True, export_format='GLB', export_image_format='AUTO')
    o.location = (i * 130, -260, 0); print('🪐', n)

# 🚀 Models, one collection each, in a row with space between them
x = 0
for f in sorted(glob.glob(f'{ROOT}/public/assets/models/*.glb')):
    n = os.path.basename(f)[:-4]; before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in before]; move(new, collection(n)); bpy.context.view_layer.update()
    pts = [o.matrix_world @ v.co for o in new if o.type == 'MESH' for v in o.data.vertices]; lo, hi = min(p.x for p in pts), max(p.x for p in pts)
    for o in new:
        if not o.parent: o.location.x += x - lo
    x += hi - lo + 12
# Share one hull and one rock material across everything, with the game's textures wired in
for m in list(bpy.data.materials):
    base = m.name.split('.')[0]
    if base not in ('hull', 'rock') or not m.use_nodes: continue
    b = next((q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None)
    if not b: continue
    l = m.node_tree.links; mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1; vc = m.node_tree.nodes.new('ShaderNodeVertexColor')
    l.new(image(m, f'{base}_color.jpg').outputs[0], mix.inputs[6]); l.new(vc.outputs[0], mix.inputs[7]); l.new(mix.outputs[2], b.inputs['Base Color']); normal(m, f'{base}_normal.jpg', b)
print('materials', sorted({m.name.split('.')[0] for m in bpy.data.materials})); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=f'{ROOT}/assets/source/space-invaders-prime.blend', compress=True); print('💾 saved', len(bpy.data.collections))

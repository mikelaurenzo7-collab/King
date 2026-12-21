"""Run after Tools/bake.py with Blender 4.3+ in background mode.

blender -b --factory-startup --python-exit-code 1 -P Tools/check_rig.py
Append -- --fbx to also write and reimport interchangeable FBX copies.
"""
from pathlib import Path
import math
import shutil
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
from rig import FPS, FRAMES, PARENTS

ART = TOOLS.parent / 'Saved' / 'Art'


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    if path.suffix == '.glb':
        status = bpy.ops.import_scene.gltf(filepath=str(path))
    else:
        status = bpy.ops.import_scene.fbx(filepath=str(path), anim_offset=0)
    assert status == {'FINISHED'}, (path, status)
    scene.frame_start = 0
    scene.frame_end = FRAMES
    scene.frame_set(0)
    skeleton, = [o for o in scene.objects if o.type == 'ARMATURE']
    # Importers may add a hidden display shape for the armature.
    mesh, = [o for o in scene.objects if o.type == 'MESH' and o.find_armature() == skeleton]
    return scene, skeleton, mesh


def verify(path):
    scene, skeleton, mesh = load(path)
    action = skeleton.animation_data.action
    assert len(bpy.data.actions) == 1 and action
    assert abs(action.frame_range[0]) < .001 and abs(action.frame_range[1]-FRAMES) < .001
    assert {b.name: b.parent.name if b.parent else None for b in skeleton.data.bones} == PARENTS
    assert len(mesh.data.polygons) > 5000 and mesh.data.uv_layers and mesh.data.materials
    assert 1.7 < mesh.dimensions.z < 2.0, (path, mesh.dimensions)
    maps = [i for i in bpy.data.images if i.size[:] == (512, 512) and i.packed_file]
    assert any('_Color' in i.name for i in maps) and any('_Normal' in i.name for i in maps)
    for material in mesh.data.materials:
        shader = next(n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        for slot in ('Base Color', 'Normal'):
            assert shader.inputs[slot].is_linked, (material.name, slot)
    vertices = {}
    for v in mesh.data.vertices:
        group, = [g for g in v.groups if g.weight > 0]
        assert abs(group.weight - 1) < 1e-5
        vertices.setdefault(mesh.vertex_groups[group.group].name, v.index)
    assert set(vertices) == set(PARENTS) - {'root'}, set(vertices)

    # Check all samples after importing, including actual mesh deformation.
    # Blender remaps GLB (x,y,z) to (x,-z,y). The origin is between the feet.
    hands = ('hand.L', 'hand.R')
    grips = [Vector((x, .50, 1.24)) for x in (-.22, .22)]
    start = [skeleton.pose.bones[k].head.copy() for k in hands]
    worst = 0
    lengths = {}
    raised = set()
    for frame in range(FRAMES+1):
        scene.frame_set(frame)
        poses = skeleton.pose.bones
        assert (skeleton.matrix_world @ poses['root'].head).length < .0001
        if frame >= FPS*.6:
            points = [skeleton.matrix_world @ poses[k].head for k in hands]
            worst = max(worst, *(math.dist(p, q) for p, q in zip(points, grips)))
        for side in ('.L', '.R'):
            for segment in ('forearm', 'hand', 'shin', 'foot'):
                part = poses[segment+side]
                distance = (part.head-part.parent.head).length
                rest = lengths.setdefault(part.name, distance)
                assert abs(distance-rest) < .0001, (frame, part.name, distance, rest)
            ankle = (skeleton.matrix_world @ poses['foot'+side].head).z
            assert ankle > .098
            if ankle > .19:
                raised.add(side)
        evaluated = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
        for name, index in vertices.items():
            pose = poses[name]
            world = skeleton.matrix_world
            skin = world @ pose.matrix @ pose.bone.matrix_local.inverted() @ world.inverted()
            expected = skin @ mesh.matrix_world @ mesh.data.vertices[index].co
            actual = evaluated.matrix_world @ evaluated.data.vertices[index].co
            assert (actual - expected).length < .0001, (path, frame, name, actual, expected)
    assert len(raised) == 2, (path, 'missing step')
    assert worst < .0001, (path, 'grip error', worst)
    assert all(math.dist(poses[k].head, p) > .12 for k, p in zip(hands, start)), path
    print(f'{path.name}: {len(poses)} joints, {FRAMES+1} samples, worst grip error {worst*1000:.3f} mm')
    scene.frame_set(0)
    return scene, skeleton, mesh


def flatten_dyes(material):
    # The glTF importer multiplies one shared texture by a linear tint per
    # material. FBX drops that Mix node. Apply the tint in linear space, then
    # provide an ordinary sRGB map for every dyed piece.
    tree = material.node_tree
    shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    color = shader.inputs['Base Color']
    mix = color.links[0].from_node
    if mix.type == 'TEX_IMAGE':
        return
    assert mix.type == 'MIX' and mix.blend_type == 'MULTIPLY'
    a, b = (p for p in mix.inputs if p.enabled and p.type == 'RGBA')
    image_node = a.links[0].from_node
    original = image_node.image
    pixels = np.empty(len(original.pixels), dtype=np.float32)
    original.pixels.foreach_get(pixels)
    rgb = pixels.reshape((-1, 4))[:, :3]
    linear = np.where(rgb <= .04045, rgb/12.92, ((rgb+.055)/1.055)**2.4)
    linear *= np.array(b.default_value[:3])
    rgb[:] = np.where(linear <= .0031308, linear*12.92, 1.055*linear**(1/2.4)-.055)
    dyed = bpy.data.images.new(material.name+'_Color', *original.size, alpha=False)
    dyed.pixels.foreach_set(pixels)
    dyed.pack()
    image_node.image = dyed
    tree.links.new(image_node.outputs['Color'], color)


def export_fbx(path, scene, skeleton, mesh):
    # Only the skinned geometry and its armature belong in the FBX.
    bpy.ops.object.select_all(action='DESELECT')
    mesh.select_set(True)
    skeleton.select_set(True)
    skeleton.name = 'Armature'
    scene.name = path.stem.replace('Captain', 'Turn')
    for material in mesh.data.materials:
        flatten_dyes(material)
    # Embedded glTF textures have empty paths. FBX needs distinct filenames.
    for image in bpy.data.images:
        if image.packed_file:
            image.filepath_raw = '//' + image.name + ('.jpg' if image.file_format == 'JPEG' else '.png')
    # Reopen from a different directory. The file must stand on its own,
    # with no dependence on the exporter's texture search paths.
    with tempfile.TemporaryDirectory() as folder:
        exported = Path(folder) / path.name
        status = bpy.ops.export_scene.fbx(
            filepath=str(exported), use_selection=True, add_leaf_bones=False,
            bake_anim_use_all_actions=False, bake_anim_use_nla_strips=False,
            bake_anim_simplify_factor=0., path_mode='COPY', embed_textures=True,
            apply_scale_options='FBX_SCALE_UNITS')
        assert status == {'FINISHED'}
        shutil.move(exported, path)


for house in ('Ash', 'Reed', 'Flint'):
    source = ART / (house + 'Captain.glb')
    objects = verify(source)
    if '--fbx' in sys.argv:
        target = source.with_suffix('.fbx')
        export_fbx(target, *objects)
        verify(target)

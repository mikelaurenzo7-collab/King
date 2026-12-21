"""Build a packed Blender lighting and contact study after Tools/bake.py.

blender -b --factory-startup -t 4 --python-exit-code 1 -P Tools/stage.py
Append -- --render for a Cycles still. All lengths are in metres.
To recheck a saved scene, open the blend in background mode and append
--python-exit-code 1 -P Tools/stage.py -- --verify.
"""
from math import cos, pi, sin
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

SAVED = Path(__file__).resolve().parents[1] / 'Saved'
OUT = SAVED / 'Stage'
OUT.mkdir(exist_ok=True)
SHOT = 50
END = 180


def smooth(t, start, end):
    v = min(1., max(0., (t-start)/(end-start)))
    return v*v*(3.-2.*v)


def load(name):
    result = bpy.ops.import_scene.gltf(filepath=str(SAVED / 'Art' / (name+'.glb')))
    assert result == {'FINISHED'}, (name, result)
    return bpy.data.objects[name]


def key(obj, frame, *props):
    for prop in props:
        obj.keyframe_insert(data_path=prop, frame=frame)


def mechanism(scene, captain, drum, gate):
    rig = captain.find_armature()
    rig.rotation_mode = drum.rotation_mode = 'XYZ'
    drum.location = (4.05, -3.2, 0)
    # Leave both soles planted at the end of the stroke. Reverse the arm
    # channels to lower the hands once the catch lets go.
    for curve in rig.animation_data.action.fcurves:
        if not any(k in curve.data_path for k in ('upper_arm.', 'forearm.', 'hand.')):
            continue
        samples = [curve.evaluate(36-j) for j in range(1, 37)]
        for i, value in enumerate(samples):
            pt = curve.keyframe_points.insert(73+i, value)
            pt.interpolation = 'LINEAR'
    for frame in range(END+1):
        t = frame/60
        a = -.65*smooth(t, .6, 1.2)
        rig.location = (4.05+1.1*sin(a)+.50*cos(a), -3.2-1.1*cos(a)+.50*sin(a), 0.)
        rig.rotation_euler.z = a+pi/2
        drum.rotation_euler.z = a-.03*smooth(t, 1.2, 1.4)
        gate.location.z = 6.23*smooth(t, 1.35, 3.)
        key(rig, frame, 'location', 'rotation_euler')
        key(drum, frame, 'rotation_euler')
        key(gate, frame, 'location')
    for name, frame in [('Reach', 0), ('Grip', 36), ('Release', 72), ('Lift', 81), ('Clear', 180)]:
        scene.timeline_markers.new(name, frame=frame)


def verify(scene):
    """Check actual world-space transforms, including after a fresh reopen."""
    assert scene.frame_start == 0 and scene.frame_end == END and scene.render.fps == 60
    assert scene.camera and len(scene.timeline_markers) == 5
    images = [im for im in bpy.data.images if im.type == 'IMAGE']
    assert images and all(im.packed_file for im in images) and not bpy.data.libraries
    rig = scene.objects['FlintCaptain'].find_armature()
    drum = scene.objects['Capstan']
    gate = scene.objects['Portcullis']
    boots, previous, errors = [], None, []
    last = 0.
    for frame in range(END+1):
        scene.frame_set(frame)
        assert gate.location.z >= last
        if frame <= 81:
            assert gate.location.z == 0.
        last = gate.location.z
        palms = [rig.matrix_world @ rig.pose.bones[name].head for name in ('hand.L', 'hand.R')]
        if previous:
            assert all((a-b).length < .075 for a, b in zip(palms, previous)), frame
        previous = palms
        if 36 <= frame <= 72:
            for hand, radius in zip(palms, (1.32, .88)):
                wrap = drum.matrix_world @ Vector((0, -radius, 1.24))
                errors.append((hand-wrap).length)
        if frame >= 72:
            stance = [rig.matrix_world @ rig.pose.bones[k].head for k in ('foot.L', 'foot.R')]
            if frame == 72:
                boots = stance
            assert all((a-b).length < .0001 for a, b in zip(boots, stance)), frame
    assert max(errors) < .0001 and abs(last-6.23) < .0001
    print(f'{len(images)} packed images. Lift {last:.3f} m. Max grip error {max(errors)*1000:.4f} mm.')
    scene.frame_set(SHOT)


def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat('-Z', 'Y').to_euler()


def shot(scene):
    lens = bpy.data.cameras.new('The bargain')
    camera = bpy.data.objects.new('Gatehouse dolly', lens)
    scene.collection.objects.link(camera)
    scene.camera = camera
    lens.clip_start = .025
    lens.dof.use_dof = True
    lens.dof.aperture_fstop = 3.0
    lens.dof.aperture_blades = 7
    for f in range(END+1):
        turn, travel = smooth(f, 30, 72), smooth(f, 60, 177)
        camera.location = (2.02+.33*turn+1.85*travel, -5.8-.36*turn-2.14*travel, 1.37-.14*turn+.56*travel)
        target = (4.307-.48*turn-2.58*travel, -3.97-.106*turn+3.1*travel, 1.34-.046*turn+1.25*travel)
        aim(camera, target)
        lens.lens = 46-6*turn-12*travel
        lens.dof.focus_distance = (Vector(target)-camera.location).length
        key(camera, f, 'location', 'rotation_euler')
        key(lens, f, 'lens')
        key(lens.dof, f, 'focus_distance')


def lamp(scene, name, at, rgb, power, size, target=None):
    data = bpy.data.lights.new(name, 'AREA' if target else 'POINT')
    data.energy, data.color = power, rgb
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = at
    if target:
        data.shape = 'DISK'
        data.size = size
        aim(obj, target)
    else:
        data.shadow_soft_size = size
    return data


def light(scene):
    world = bpy.data.worlds.new('Winter dusk')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (.062, .103, .18, 1)
    scene.world = world
    lamp(scene, 'Sky through the gate', (0, 4.2, 4.8), (.39, .58, 1), 1450, 4.4, (0, -3, .04))
    lamp(scene, 'Moon through the yard', (.3, -5.3, 5.8), (.47, .67, 1), 660, 3, (4, -3.66, 1.24))
    lamp(scene, 'Reflected sky', (3.45, -2.77, 2.85), (.47, .76, 1), 102, .79, (4.15, -4.2, 1.34))
    for i, site in enumerate([(5.68, -4.18, 1.96), (-6.17, -4.36, 1.96), (-2.88, 3.98, 2.04), (2.88, 3.98, 2.04)]):
        fire = lamp(scene, 'Brazier '+str(i), site, (1, .236, .045), 270, .24)
        for f in range(0, END+1, 3):
            fire.energy = 370*(1+.073*sin(f*.138+i)+.06*sin(f*.311))
            key(fire, f, 'energy')
    lamp(scene, 'Bronze bounce', (2.65, -5.3, 1.04), (1, .53, .21), 37, 1.1, (4.16, -4.16, 1.43))
    lamp(scene, 'Wet sky', (3.91, -6.39, 2.8), (.36, .65, 1), 182, 1.7, (4.05, -4.27, 1.36))
    lamp(scene, 'River light', (0, 17, 14), (.45, .58, 1), 14500, 16, (0, 24, 1))
    lamp(scene, 'Under the visor', (2.92, -4.36, 1.88), (.47, .72, 1), 17, .58, (4.20, -4.24, 1.38))
    for m in bpy.data.materials:
        m.cycles.emission_sampling = 'NONE'
        if not m.use_nodes:
            continue
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        if not bsdf:
            continue
        if any(k in m.name for k in ('_Plate_', '_WroughtIron_', '_Cobbles_')):
            bsdf.inputs['Coat Weight'].default_value = .36
            bsdf.inputs['Coat Roughness'].default_value = .18
        if 'stone' in m.name.lower():
            bsdf.inputs['Specular IOR Level'].default_value = .17
            tex = m.node_tree.nodes['Image Texture']
            link = tex.outputs['Color'].links[0]
            socket = link.to_socket
            mult = m.node_tree.nodes.new('ShaderNodeVectorMath')
            mult.operation = 'SCALE'
            mult.location = (tex.location.x+252, tex.location.y+120)
            mult.inputs['Scale'].default_value = .26
            m.node_tree.links.new(tex.outputs['Color'], mult.inputs[0])
            m.node_tree.links.new(mult.outputs[0], socket)
        if '_Coals_' in m.name or '_Lantern_' in m.name:
            bsdf.inputs['Emission Strength'].default_value = 6.5


def rain(scene):
    rng = random.Random(25)
    # Objects move through the world instead of through the lens. The streak
    # length represents the travel of a droplet over a short shutter interval.
    drops = bpy.data.meshes.new('Streaks')
    vertices, faces = [], []
    for _ in range(15500):
        z, y = rng.uniform(.05, 25.), rng.uniform(-8.65, -2.74)
        x = rng.uniform(-5., 8.)-.16*z
        length = rng.uniform(.036, .115)
        r = rng.uniform(.00068, .00136)
        start = len(vertices)
        vertices.extend([(x, y, z+length), (x+.16*length+r, y, z), (x+.16*length-r, y-r, z)])
        faces.append((start, start+1, start+2))
    drops.from_pydata(vertices, [], faces)
    rain = bpy.data.objects.new('Wind over the ward', drops)
    scene.collection.objects.link(rain)
    rain.visible_shadow = rain.visible_diffuse = rain.visible_glossy = False
    mat = bpy.data.materials.new('Droplets')
    mat.use_nodes = True
    mat.cycles.emission_sampling = 'NONE'
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.15, .21, .28, 1)
    shader.inputs['Emission Color'].default_value = (.135, .20, .305, 1)
    shader.inputs['Emission Strength'].default_value = 1.
    drops.materials.append(mat)
    for f in range(0, END+1):
        rain.location = (.16*7*f/60, 0., -7*f/60)
        key(rain, f, 'location')


def finish(scene):
    # Use a small edge-preserving filter for portable CPU Blender builds
    # without OpenImageDenoise. Save a readable layout for artist adjustments.
    scene.use_nodes = True
    tree = scene.node_tree
    source = tree.nodes['Render Layers']
    source.location = (-600, 100)
    blur = tree.nodes.new('CompositorNodeBilateralblur')
    blur.location = (-320, 100)
    blur.sigma_color = .104
    blur.sigma_space = 1.65
    blur.iterations = 2
    tree.links.new(source.outputs['Image'], blur.inputs[0])
    tree.links.new(source.outputs['Image'], blur.inputs[1])
    glare = tree.nodes.new('CompositorNodeGlare')
    glare.location = (-40, 100)
    glare.glare_type = 'FOG_GLOW'
    glare.threshold = 1.18
    glare.size = 7
    glare.mix = -.52
    glare.quality = 'HIGH'
    tree.links.new(blur.outputs[0], glare.inputs[0])
    target = tree.nodes['Composite']
    target.location = (240, 100)
    tree.links.new(glare.outputs[0], target.inputs[0])


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 60
    scene.frame_start, scene.frame_end = 0, END
    load('Rookfall')
    captain, drum, gate = load('FlintCaptain'), load('Capstan'), load('Portcullis')
    mechanism(scene, captain, drum, gate)
    shot(scene)
    light(scene)
    rain(scene)
    finish(scene)
    verify(scene)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 64
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 2
    scene.cycles.sample_clamp_indirect = 1.8
    scene.cycles.sample_clamp_direct = 4.5
    scene.render.resolution_x, scene.render.resolution_y = 1536, 864
    scene.render.resolution_percentage = 100
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.filepath = '//Rookfall-'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = captain
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.region_3d.view_perspective = 'CAMERA'
            view.shading.color_type = 'TEXTURE'
            view.region_3d.view_camera_zoom = 10
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'KING-The-Turn.blend'), compress=True)
    if '--render' in sys.argv:
        scene.render.filepath = str(OUT/'KING-The-Turn.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    if '--verify' in sys.argv:
        verify(bpy.context.scene)
    else:
        build()

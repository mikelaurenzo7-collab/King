"""blender --background --factory-startup --python-exit-code 1 --python Tools/check_art.py"""
from pathlib import Path
import bpy
import math

root = Path(__file__).resolve().parents[1] / 'Saved' / 'Art'
for name in ('AshKnight','ReedKnight','FlintKnight','Portcullis','Capstan','Standard','Rookfall'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path = root / (name+'.glb')
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
    meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
    assert len(meshes)==1, name
    obj=meshes[0]
    mesh=obj.data
    assert mesh.polygons and mesh.uv_layers and mesh.materials
    assert all(math.isfinite(c) for v in mesh.vertices for c in v.co)
    assert all(i.size[0] == i.size[1] == 512 for i in bpy.data.images if i.type=='IMAGE')
    assert len([i for i in bpy.data.images if i.type=='IMAGE'])>=2
    if name.endswith('Knight'):
        assert 1.80<obj.dimensions.z<2.00 and obj.dimensions.x<1.5
    if name=='Portcullis':
        assert 4.95<obj.dimensions.x<5.5 and obj.dimensions.z>7
    if name=='Capstan':
        assert abs(obj.dimensions.z-1.15)<.005 and obj.dimensions.y>1.35
    if name=='Standard':
        assert 3.1<obj.dimensions.z<3.6
    print(name, len(mesh.polygons), 'faces', len(mesh.materials), 'materials', tuple(round(d,3) for d in obj.dimensions))

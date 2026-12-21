"""Run in a fresh King project with the Unreal Editor Python plugin enabled.

Use the editor's Execute Python Script command after the asset registry has
finished scanning. Everything generated here lives under /Game/Nightwatch.
"""
from pathlib import Path
import unreal

DEST = '/Game/Nightwatch'
HOUSES = ('Ash', 'Reed', 'Flint')
STATIC = ('Rookfall', 'Portcullis', 'Capstan', 'Standard') + tuple(h+'Knight' for h in HOUSES)
RIGS = tuple(h+'Captain' for h in HOUSES)


def only(objects, kind, label):
    matches = [o for o in objects if isinstance(o, kind)]
    if len(matches) != 1:
        raise RuntimeError(f'{label} expected one {kind.__name__}. Got {len(matches)}.')
    return matches[0]


def check_mesh(asset, name):
    height = 2 * asset.get_bounds().box_extent.z
    unreal.log(f'KING | {name} height in centimetres {height:.1f}')
    # Skeletal bounds may include padding. Catch axis flips and metre/cm errors.
    if name in RIGS:
        valid = 165 <= height <= 385
    else:
        nominal = {'Rookfall': 4491, 'Portcullis': 735.4, 'Standard': 341.7,
                   'Capstan': 115}.get(name, 188.3)
        valid = abs(height-nominal) < nominal*.025
    if not valid:
        raise RuntimeError(f'Inspect scale and up axis on {name} before playing.')


def install():
    root = Path(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir())) / 'Art'
    missing = [n for n in STATIC+RIGS if not (root / (n+'.glb')).is_file()]
    if missing:
        raise FileNotFoundError(f'GLB files missing in {root}: {missing}')
    editor = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    if editor.does_directory_exist(DEST) and editor.list_assets(DEST, recursive=True):
        raise RuntimeError(f'{DEST} contains assets. Existing imports have been left alone.')
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    expected = {}
    for name in STATIC+RIGS:
        task = unreal.AssetImportTask()
        task.filename = str(root / (name+'.glb'))
        task.destination_path = DEST+'/MaterialsAndSources/'+name
        task.automated = True
        task.async_ = False
        task.replace_existing = False
        task.save = False
        tools.import_asset_tasks([task])
        products = list(task.get_objects())
        kind = unreal.SkeletalMesh if name in RIGS else unreal.StaticMesh
        mesh = only(products, kind, name)
        check_mesh(mesh, name)
        expected[name] = mesh
        if name in RIGS:
            clip = only(products, unreal.AnimSequence, name)
            if not mesh.skeleton or mesh.skeleton != clip.get_skeleton():
                raise RuntimeError(f'{name} and the turn clip need the same skeleton.')
            if abs(clip.get_play_length()-1.2) > .04:
                raise RuntimeError(f'Check the animation range imported for {name}.')
            expected[name.removesuffix('Captain')+'Turn'] = clip

    # Interchange chooses its own names. Resolve by class and validate all ten
    # inputs before publishing any of the runtime paths.
    for name, asset in expected.items():
        path = DEST+'/'+name
        if editor.does_asset_exist(path) or not editor.rename_loaded_asset(asset, path):
            raise RuntimeError(f'Could not place {path}. Review imported assets.')
    if not editor.save_directory(DEST, only_if_is_dirty=False, recursive=True):
        raise RuntimeError('Could not save all Nightwatch packages.')
    for name, asset in expected.items():
        if editor.load_asset(DEST+'/'+name) != asset:
            raise RuntimeError(f'Unexpected object at runtime path for {name}.')
    unreal.log('KING | All 13 runtime paths resolved. Check alignment in Play.')


if __name__ == '__main__':
    install()

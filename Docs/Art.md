# Rookfall · art and mesh handoff

The visual target is a cold fortress under rain, an iron gate loud enough to wake the ward, and an ordinary soldier trusted with the only key. The picture on the title screen is a concept study for lighting and costume. The courtyard after entry is geometry rendered in real time. Turn the camera, step onto the bridge and look back through the gate.

## Where the work lives

| Source | Function |
| --- | --- |
| Watch/media/rookfall.jpg | Original generated title art. This still never serves as the 3D stage. |
| Watch/media/forge.jpg | Generated source sheet for four materials. The quadrants contain masonry, cobbles, oak and scored iron. |
| Watch/src/weather.js | Material preparation, surface relief, lighting, smoke, low mist, rain and wet-ground reflections. |
| Watch/src/geometry.js | Shared metre-scale triangle builder used for the game and export. |
| Watch/src/rookfall.js | Architecture, fittings, working gate and house textiles. |
| Watch/src/armour.js | Fitted plate and mail, helm, belt, articulated limbs, travelling cloak, shield and standard. |
| Watch/src/scene.js | Camera, animation, rain geometry, depth and reflection passes. |
| Watch/src/sound.js | Procedural rain, air, metal, impacts and music. |

The material sheet is authored imagery. It has no measured physical properties. Height and normal detail are estimated from the material colors. The browser shader adds view-dependent wetness, point lights, metallic highlights and animated ripple effects. The film preview uses choreographed inputs, camera framing, titles and a separate sound mix over the browser renderer.

## The gate captain · 0.4

The winch trips a counterweight catch. Turning the handle through 0.65 radians takes up the release cord. The bar settles through a further 0.03 radians as the grille begins to rise. This short movement keeps the handle clear of the operator. The gate lift follows the game clock. There is no simulated rope tension.

The 1.2-second turn is sampled at 60 Hz. Each house has one skeleton with 19 joints including the root. Each metal piece follows one joint rigidly. The hips, legs and hands are evaluated in the operator’s local frame. The game supplies world translation and yaw. Both hands contact the bar from 0.60 seconds until release. The boots alternate their plant during the push.

| GLB file | Triangles | Use |
| --- | ---: | --- |
| Rookfall | 62,686 | Court, static winch cradle, cord, sheaves, fortifications and river |
| Capstan | 2,678 | Drum, bronze fittings and wrapped bar. Ground pivot, 1.15 m total mesh height |
| Portcullis | 3,372 | Separate grille, 5.15 m wide with 6.23 m of travel |
| Standard | 440 | Banner and 3.417 m pole |
| AshKnight, ReedKnight, FlintKnight | 8,242 each | Static travelling harness with shield and weapon |
| AshCaptain, ReedCaptain, FlintCaptain | 8,330 each | Skinned winch operator with sheathed weapon and one turn clip |

## Generate and inspect

Use Python 3 with Playwright WebKit and Blender 4.3.2. Run from the repository root. The first command writes ten GLBs to Saved/Art. The third also writes and reimports three FBX alternatives. The last two build and check a self-contained lighting study. Append `-- --render` to the stage build for a Cycles still of frame 50.

```sh
python3 Tools/bake.py
blender -b --factory-startup --python-exit-code 1 -P Tools/check_art.py
blender -b --factory-startup --python-exit-code 1 -P Tools/check_rig.py -- --fbx
blender -b --factory-startup --python-exit-code 1 -P Tools/stage.py
blender -b Saved/Stage/KING-The-Turn.blend --python-exit-code 1 -P Tools/stage.py -- --verify
```

Open the packed scene in Blender and scrub the timeline from frame 0 to 180. Grip begins at 36, release at 72, lift at 81, and clearance at 180. The rain, flame lighting, camera move and arm recovery after release are particular to this study. The exported turn clip ends at frame 72.

## Unreal 5.7 integration to verify

1. Start with a fresh project checkout. Build KingEditor and play the fallback court on Entry first. See [Field test](FieldTest.md). Use the 0.4 courtyard, capstan and grille together. The 0.3 courtyard contains a fixed handle.
2. Place the ten GLBs in Saved/Art. With Python Editor Script Plugin enabled, let the editor finish scanning and execute `Tools/import_watch.py` in the editor. This optional script expects an empty /Game/Nightwatch, imports into isolated subfolders, checks classes, scale and skeletons, renames assets and saves that directory. It stops on a mismatch. Inspect any partial imports before retrying. The script has been syntax checked only.
3. For manual import, use /Game/Nightwatch for all runtime assets. Preserve file stems and pivots. Import each static GLB as one static mesh. For each captain, use one of its GLB or FBX files as a skeletal mesh with animation. Name the meshes AshCaptain, ReedCaptain and FlintCaptain. Name their corresponding animation sequences AshTurn, ReedTurn and FlintTurn. Each pair must share a skeleton. Keep the 0–1.2 second range and disable root motion. The scene uses centimetres in Unreal.
4. Validate orientation before adjusting lighting. Unreal X points through the gate toward the bridge. The keep is on negative X. The capstan pivot is at (−320, 405, 0) cm. Its two grips initially sit at (−408, 405, 124) and (−452, 405, 124). The captain starts the push at (−430, 455, 0) facing negative Y. The helmet is roughly 188 cm above ground. If the importer maps axes differently, check Yaw under King.Art in DefaultGame.ini. CaptainYaw can override the skeletal mesh rotation independently.
5. The visual grille follows the replicated clock. The rule for crossing and the separate blocking proxy stay closed until the breach tick. Check for an early crossing from both sides. The base court falls back to a simple lattice and bar when any of the three required static meshes are missing. An unavailable or mismatched turn pair uses the articulated proxy for that action.
6. DefaultGame.ini includes /Game/Nightwatch for cooking. Inspect the cooked build on a clean machine. Verify all three captains, a listen server, late join during lift, interrupted holds and a change of captain. Keep generated content out of source control.

The native animation is a game-clock-driven single sequence. The ordinary harness, shield and sword switch at the action boundary. Locomotion blending, weapon stowing, simulated cloth, interactive weather, and an animation blueprint are future work. Unreal Editor, the Python import, engine networking and packaging have not run in this workspace.

[AssetImportTask](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/AssetImportTask?application_version=5.7) and [EditorAssetSubsystem](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/EditorAssetSubsystem?application_version=5.7) describe the editor operations used by the importer.

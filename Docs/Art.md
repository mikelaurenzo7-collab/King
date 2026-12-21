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

## Rebuild the 3D kit

Run these commands from the repository root with Python 3, Playwright WebKit and Blender. The bake is offline and uses the same JavaScript mesh builders as Nightwatch.

```sh
python3 Tools/bake.py
blender --background --factory-startup --python-exit-code 1 --python Tools/check_art.py
```

The output folder is **Saved/Art**. The GLB files are self-contained and include base colors, normals, roughness and metallic factors. Only the code and source materials belong in Git. The Blender check opens each file, verifies mesh geometry, UV data, textures, finite positions and key scale measurements.

| File | Geometry | Reference |
| --- | --- | --- |
| Rookfall.glb | 62,468 triangles | Gate threshold at the origin. Includes distant banks, floor, buildings, bell, capstan and fixed red banners. Includes a large river plane. |
| Portcullis.glb | 3,372 triangles | 5.15 m across. Keep it separate so it can rise. |
| Standard.glb | 440 triangles | 3.417 m tall on its pole. |
| FlintKnight.glb | 8,242 triangles | Gate captain in navy. |
| AshKnight.glb | 8,242 triangles | Original ruler in red. |
| ReedKnight.glb | 8,242 triangles | Challenger in green. |

The knights are **static poses** for scale, material and composition checks. The procedural walking cycle, cloth movement and combat poses run in the browser. The exported files do not contain skeletons, baked motion, working weapons or collision. The gate remains a separate movable asset. The imported courtyard carries the opening house colors. Dynamic heraldry, flickering fire and wet reflections need their own Unreal materials and effects.

## Unreal integration to test

1. Build the KingEditor target first. Play once before importing assets to check the fallback courtyard.
2. Import each GLB as one static mesh with materials into **Content/Nightwatch**. Keep each mesh asset's name identical to its file stem. Disable automatic collision where available. Preserve pivots. No changes to the Entry level are needed.
3. The game looks for the assets under **/Game/Nightwatch** on each visual client. Rookfall and Portcullis must both be present to replace the yard. Each knight can be replaced separately. Standard is optional. The native components provide collision and the authoritative game rules still decide passage.
4. Check the scale in centimetres. Flint should be just under 190 cm tall. The bell is on the left when facing the gate from the court. The keep lies on the negative Unreal X axis. If the entire import faces the wrong direction, adjust the common Yaw in the King.Art section of Config/DefaultGame.ini and restart. Check the actor facing and the portcullis separately before committing settings.
5. Check that a closed gate blocks from both sides and an open gate clears the passage. Walk through with the camera at each shoulder. Inspect lighting, back faces, normals and cloth. Verify the end of a siege, late join and next watch with a second client that has no art installed.
6. For a packaged build, include /Game/Nightwatch in the content to cook. The optional lookups are made at runtime. Verify the cooked game separately.

The native presentation uses static mesh substitutions, a shoulder camera, sky, fill and fog. The editor integration has not been built or run in the authoring environment. Test it before using these meshes as a basis for production. The highest priority for character production is a rigged harness, foot contacts, hand placement at the crank and a block that meets the incoming weapon.

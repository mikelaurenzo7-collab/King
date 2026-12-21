# KING — grounded medieval visual production

## North star

Make Rookfall feel like a real place photographed by a shoulder-height camera in a cold storm. An ordinary person should believe the gate is heavy, armor has weight, stone has a construction history, and every visible light has a physical source. Richness comes from coherent materials, scale, sound, and human motion—not a blanket of fog, bloom, grain or cinematic color grading.

The painting sets the art direction. Keep the browser game, the Blender lighting study and Unreal gameplay evidence clearly identified. The new winch rig is an authored interaction. Full locomotion, weapon changes and an Unreal editor review remain open.

## Vertical slice: one believable minute

Begin as the gate captain inside Rookfall at twilight. Hear rain on the visor, boots on soaked stone and the slow strain of a portcullis. Walk past a brazier, look up at a defensible arch, grip the capstan, and open the gate. An approaching soldier crosses the threshold, meets the captain's shield, and falls against the wall. The camera follows the encounter without changing into a cutscene. The bell rings from a known place. The same geometry and movements must support the playable betrayal, not just the marketing camera.

## Production order and exit checks

| Stage | Build | Evidence required |
| --- | --- | --- |
| 1. Camera and graybox | Measure human scale, traversal, sight lines, approach angles, portcullis clearance, capstan reach, camera collision and indoor/outdoor exposure. | Continuous uncut gameplay at 1080p; no clipping, impossible reaches or camera-wall crossings. |
| 2. Architecture | Modular masonry with nonuniform stone courses, dressed corners, plausible load-bearing arch, mortar depth, damaged joints, drainage, stairs, defensive openings, carpentry, iron brackets and gate channels. | Close and wide views from the same scene; silhouettes and construction make sense without textures. |
| 3. Materials | Physically based stone, wet mortar, wood end grain, oxidized iron, polished contact surfaces and varied cobbles; measured-scale texel density, correct roughness, normal detail, decals and water accumulation. | Neutral-light material turntable; no visible tiling at hero distance; puddles only where terrain drains poorly. |
| 4. Characters | One historically plausible fitted harness; separate undergarment, mail, articulated plates, leather straps, gauntlets and footwear. Build a skeleton, skinning, socketed shield/sword and secondary cloak motion. | Front, side and back close-ups; no limb penetration in full movement and blocking range; proportions beside the gate. |
| 5. Human animation | Foot locking, acceleration/deceleration, turns, gait variations, grounded reaction, shield parry, heavy two-handed winch turn, bell-rope pull, stagger and recovery. | Uncut play at normal speed and half speed; hands contact props; weapons and shield meet each other rather than passing through. |
| 6. Storm and lighting | Directional overcast, skylight, physically localized braziers, subtle fog depth, collision-aware rain, roof runoff, splashes, wetness transitions and reflection capture. | Frame-matched dry/wet comparisons from three fixed cameras; interiors readable without glowing windows or impossible light leaks. |
| 7. Sound and camera feel | Localized rain, stone/iron/wood footsteps, armor rattle, chain tension, bell reverb, near/far fire and restrained camera inertia. | Audio-only traversal identifies surfaces and distance; no repetitive sound-loop fatigue or exaggerated camera shake. |
| 8. Unreal integration | Native UE 5.7 editor import, materials, Nanite suitability, rigging, animation blueprint, LODs, collision, replicated gate and character presentation, cooking. | Editor and packaged client recordings; two-client state agreement; documented GPU/CPU frame times and memory. |

## Style constraints

- Natural, muted house colors belong in heraldry, not saturated magical metal.
- Make player silhouettes legible through shape, contrast and motion rather than persistent outlines.
- Architecture should imply defensive function: murder holes, arrow-slit angles, wall thickness, accessible stairs and a viable chain path for the gate.
- Metal responds to light differently from leather and linen. Fabric must fold and absorb rain; plate cannot bend like cloth.
- Avoid perfect symmetry and random-detail noise alike. Wear follows handling, exposure, water, traffic and repair.
- Reserve the sharpest textures and highest detail for the captain, gate, winch, bridge and keep entrance.
- Keep the gameplay read: interactables distinguishable by form and locality, not huge floating labels.

## Implementation discipline

Work from fresh `origin/main`; use a feature branch for each slice. Preserve authoritative NightWatch rules. Never merge art code solely because concept art is striking. Verify geometry, shader compilation, WebGL error state, movement, audio mute, touch/keyboard controls, 3-player network parity and saved campaigns before merging. Never claim Unreal success until Editor and packaged builds run. Save matching still frames for visual regressions, including wet and dry material checks.

## What is true today

0.4 includes three skinned captain exports, two-handed winch motion, a separate rotating drum and a moving grille. The Blender scene ties the motion to the real meshes. The browser game and portable simulation tests cover releasing and committing the sale. The native C++ component reads the same public action state.

The next check is an Unreal 5.7 editor build with the matching imports. Inspect the silhouette from both sides of the bar, the overlap of plates at the elbow, the change of equipment at the beginning and end of the interaction, and hand contact across network updates. Then replace the static travelling pose with a locomotion and stow sequence on the same skeleton. Verify the transition while cancelling and under latency before widening the playable area.

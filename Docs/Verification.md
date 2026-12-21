# Build 0.4 verification

## The gate captain

- The portable C++ test swept 102,350 valid centimetre positions in the winch area. Each reached the operating mark by tick 12 within the movement limit. Releasing on ticks 1 through 23 prevented the sale. Both runtimes agreed on 510 sampled motion states across the three oaths.
- The original approach lost a centimetre to integer rounding at (201, 253). The revised step uses the remaining distance budget where it fits. The sweep includes this edge.
- The JS rig test measured fixed limb lengths, planted ankles, hand contact, topology and finite geometry at 73 samples. Blender 4.3.2 reimported all three skinned GLBs and three FBX copies, including animation and embedded textures. A separate check loaded all seven static GLBs.
- Reopening the packed Blender study verified both hand transforms against the rotating bar at 37 contact samples and the gate lift to 6.23 m. These measurements cover the exported art and the staged animation.
- One three-browser run during simultaneous software rendering stalled on the winch. The diagnostic trace showed a 385 ms polling gap and loss of charge during a continuous hold. The host expires input after 300 ms. The revised web client lowers resolution earlier during slow online frames. The ordinary three-browser test passed. A longer stall can still interrupt a hold. The host timeout is unchanged.
- The phone-sized WebKit cancellation, mute, retry and clearance test passed. Run `python3 Tests/turn_browser.py` after the build to repeat it. No physical handset was used.

## Nightwatch · executed here

| Check | Observed result |
| --- | --- |
| Portable C++17 | Checked interrupted oaths, seat authority, movement bounds, gate timing, parrying, stun, transfers, contested planting, the final tick at dawn and one-time payment. Tested appointments, purchases, stale ownership, income and compensation. |
| Cross-runtime simulation | 90 nights × 724 steps. All 65,160 snapshots matched between C++ and generated JavaScript, including bot goals, target coordinates, action intent, state fields and the effects of previous councils. |
| Host | Three invitations and a spectator were exercised. Verified invalid and stale input, a simultaneous advance, one committed purchase across eight competing requests, retained ownership after restart, idle pause, bot relief, retained invitations, recovery mid-breach and refusal to overwrite an incompatible save. |
| Solo browser | WebKit with WebGL 2 displayed the courtyard and controls. Checked controls at 320×568, 393×852, 844×390 and 1280×760. Exercised guide, audio toggle, HUD toggle, WebGL error status, tap-to-run, hold, bell, delayed breach, settlement and resume. |
| Three browser sessions | Separate WebKit contexts connected to one Node host on loopback. The gate opened for Reed. All three saw Reed plant and earn 2 gold while Flint earned the scenario reward of 4. Reed assigned the keys to Ash. Flint bought Westmill. All three entered the next night with the same ruler, captain and estate. |

During the 0.3 rebuild the first live session stalled before the winch appeared. The new shared geometry helper did not expose the camera cross product. Restoring it fixed the first frame. The browser test now checks page errors during polling and waits for the captain’s three routes before choosing the winch. The full session and solo test passed on the rebuilt HTML.

## Nightwatch · art

- Inspected the 3D gatehouse from the court, bridge and hall, including a shield block and a change of banner. The title painting is a separate still.
- Exported the courtyard, gate, standard and three houses’ knights from the web geometry. Blender 4.3.2 imported the original six GLB files with geometry, texture coordinates and materials. The check measured a 5.15 m gate and figures approximately 1.88 m tall. Reproduce with [Docs/Art.md](Art.md).
- The preview follows scripted inputs and cameras at a fixed step. It demonstrates the web renderer. It provides no measurement of frame rate on a player's device.

The host tests use isolated temporary saves. The game fixture has three active seats. No performance or concurrency claim for the open world follows from these checks. The web renderer, sound and UI are independent of the native Unreal presentation.

## Original war table

| Check | What passed |
| --- | --- |
| Portable C++17 rules | Compiled with GCC 14.2. All 264 legal opening campaigns were exercised, including affordability, seat authority, stale orders, secret projections and a day change. |
| Continuity and cross-runtime behavior | 1,000 simulated days, 6,000 accepted moves, all state fields matched between C++ and generated JavaScript. |
| Node private server | One of 16 competing orders at the same revision committed. Invalid viewers and orders were rejected. Offer privacy, spectator view, history, succession and restart during a sealed turn were exercised. |
| Browser | WebKit automation exercised solo play, hands-off computer choices, shared-screen play, local resume and the one-day horse recovery rule. The map control and settlement bounds were checked at seven widths from 320 to 1,366 pixels. |
| Networked browser | Three isolated browser contexts on one machine played the same sale over loopback. The ruler could not see the private offer or order. All three agreed on Greyfen, Reed's succession and the next day. |
| Visual review | Opening screens, map, gate interaction and outcome inspected at desktop and phone sizes. All ten PDF pages rendered for review. |

## Outstanding

- Unreal Editor, UnrealBuildTool, a packaged server, real physical devices, remote LAN performance and a crowded battle have not been exercised.
- The native courtyard and optional mesh loading have not been compiled or inspected in Unreal. Confirm asset orientation, packaging, lighting, gate alignment and house colors. The gate has a distance check and pending clearance logic. A person can deliberately block closure. Prove collision, spawn placement, interaction range and replication in the editor.
- The private server is for trusted participants. One machine hosts one save. On a shared device private orders are hidden by the interface only. On the separate-screen host each house shares a bearer link. There is no public authentication or moderation layer.
- The browser table is turn-based. Time advances by orders, with a single saved world per host or local browser context. Computer choices are weighted random legal actions. Human playtests still have to establish whether the political bargain is fun.
- The connected open world, richer combat, house founding, player economy, formal diplomacy, regional transfers and crowd limits remain design and engineering work. Nightwatch tests one council and four deeds in isolation.

# First Unreal session

## Build status

This is source for a UE 5.7 C++ experiment. The portable RealmRules.h and NightWatch.h rules have run natively here. Engine compilation, rendering, physics and multiplayer behavior need to be checked in Unreal Editor. No third-party engine content or generated binaries are bundled.

## Open and run

1. Clone the repository or extract the entire KING folder. Use a UE 5.7 installation with its supported C++ toolchain. Generate project files for King.uproject and build the KingEditor target in Development Editor. If using another UE release, associate a copy with that installation and treat any required changes as a port.
2. Open King.uproject. The Entry map is empty before Play. KingWatchMode builds the court at runtime. Start in Standalone. A shared client test uses Play As Client with three New Editor Windows. A dedicated server build through KingServer.Target.cs needs a compatible engine source build. Test that separately.
3. The native graybox is a separate program from the browser. It starts a new session at launch. There are no invitation links, portraits, offline browser saves or host migration in the editor. Standalone puts you in Flint with two automatic fighters.

After checking the fallback yard, use the [Rookfall import guide](Art.md) to test the optional meshes. Compare the same player path with and without art. Check the crank side, gate clearance, camera obstruction and house colors.

## Nightwatch · default mode

Try these checks with the C++ module loaded. They are test instructions awaiting execution.

- Check the third-person camera. Move with WASD, look with the mouse. Approach the bell on the left, the standard in front of you and the winch on the right. The hold prompt should appear within 215 cm. Verify that releasing E or Space interrupts the action.
- Recreate the [private playthrough](Nightwatch.md) in three windows. The first three seats are Flint, Ash and Reed. Read your own house label. A fourth window observes. Input sends a direction and button to the server. Verify that orders for the previous night have no effect.
- Confirm the winch opens the gate after 36 ticks and the bell delays the breach to 140 ticks. Check the bridge boundaries, the standard disappearing from its stand and the carrier's pennant switching on a strike. Parry on approach. Check for one payout even on simultaneous hits at dawn.
- A bearer plants at the far plinth by holding E for 32 ticks. At council, use 1 through 4 for an estate. Only the winner can press C to switch the next captain. After everyone finishes, Enter begins the next watch.
- Disconnect the captain. Confirm a bot moves the vacant seat, then reconnect before the next watch. Verify a late entrant sees the current gate, banner, gold, deeds and roles. Seats follow join order. No identity recovery is implemented.
- The server runs the portable movement bounds at 20 Hz. The pawns interpolate these positions for display. Test responsiveness under latency. The visual gate should rise smoothly before the binary permission to cross changes. Compare at 20, 30 and 60 frames per second. At the winch, check that the camera eases toward both gauntlets without changing which way WASD moves. Verify that the catch releases at the end of a full hold. Cancel just before release and try again.
- Test a listen server and two remote clients. Compare both wrists with the leather wraps at 0.60, 0.90 and 1.15 seconds. Check that each client sees the same angle, even on a late join. Inspect both the imported captain and the proxy arms. When the watch changes, confirm the new captain uses the correct house rig and the grille returns to ground level.
- In a build with no art, expect a moving lattice and a simple rectangular bar. Repeat with the matching art kit. Check the light by the right-hand brazier, the pivot at the foot of the drum, and the change from the operating rig to the normal harness. Browser rain, cloth and audio effects are separate.

## Original war table · optional mode

To run the earlier order-based test, use the KingMode override on a separate empty test map, or open the engine Entry level from the console with `open /Engine/Maps/Entry?game=/Script/King.KingMode`.

1. Begin with Standalone. It gives one controller the active role at each step for debugging. Mouse looks around. WASD moves the rider. Use the top-row number keys shown in the HUD. Walk to the amber winch on the right of the gate to seal a captain's order.
2. For separate viewpoints use three players and Play As Client. The first three controllers receive Ash, Reed and Flint. Additional clients observe. A disconnected house can be taken by the next connection.

## Reproduce the sale

| Order | Controller | Key | Expected result |
| --- | --- | --- | --- |
| March | Ash | 4 | Target Greyfen, the free estate |
| Delegate | Ash | 3 | Flint commands the gate |
| Offer | Reed | 3 | Offer 4 gold, strength 3, total spend 5 |
| Gate | Flint | 2 | Requires the rider to be within 300 cm of the winch. Admit the rival |
| Response | Ash | 1 | Press on with one guard |
| Dusk | All | Observe | Reed takes the throne. Ash takes Greyfen. Flint earns the bribe. Gold after income is 8, 2 and 11 |
| Morning | Reed | 1 | The next day begins. The gate closes when the threshold clears |

In the source, the captain's choice remains sealed until the response. Opening is visualized at dusk even if the defenders win the ensuing fight. To test a real-time breach separately, return to KingWatchMode.

## Negative and recovery cases

- Try to open the gate as a distant captain. The server should reject the order. Approach the winch and retry. Try the same input from a different house.
- Join as an observer during the offer. Check that the offer, gate choice and hidden costs stay private. A client with the rival's offer should still be unable to see the captain's order.
- Replace the final response with key 2. A patrol ties the raid. Ash holds both city and province. Repeat with key 3 to abandon the march. The same ruler cannot recall again the following day.
- Have the captain use key 3 with 5 gold to start a coup. Four force beats the patrol. A full recall stops the coup. Check that no bribe is paid.
- Walk into the raised gate and advance the day. It must wait for the threshold to clear. Deliberate obstruction can currently hold the gate open. Settle the future anti-obstruction rule with a playtest.
- Disconnect at a sealed turn. Rejoin with the next client. The current test seat transfers without authenticating identity. Persistent accounts and safe reconnection are future work.

## References

- [Epic Games · Multiplayer architecture](https://dev.epicgames.com/documentation/en-us/unreal-engine/networking-overview-for-unreal-engine)
- [Epic Games · Remote procedure calls](https://dev.epicgames.com/documentation/en-us/unreal-engine/remote-procedure-calls-in-unreal-engine)
- [Epic Games · Dedicated server build](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-dedicated-servers-in-unreal-engine)

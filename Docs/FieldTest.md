# First Unreal session

## Build status

This is source for a UE 5.7 C++ experiment. Only the portable RealmRules.h component has run natively in this environment. Engine compilation, rendering, physics and multiplayer behavior need to be checked in Unreal Editor. No third-party engine content or generated binaries are bundled.

## Open and run

1. Extract the entire KING folder. Use a UE 5.7 installation with its supported C++ toolchain. Generate project files for King.uproject and build the KingEditor target in Development Editor. If using another UE release, associate a copy with that installation and treat any required changes as a port.
2. Open King.uproject. The editor will show the engine Entry map, which is empty before Play. KingMode creates the courtyard at runtime. If you use a new empty map, set the GameMode override to KingMode.
3. Begin with Standalone. It intentionally gives one controller the active role at each step for debugging. Mouse looks around. WASD moves the rider. Use the top-row number keys shown in the HUD. Walk to the amber winch on the right of the gate to seal a captain's order.
4. For separate viewpoints use Play In Editor with three players, Play As Client and New Editor Window. Match houses by HUD labels. The first three controllers receive Ash, Reed and Flint. Others observe. A disconnected house can be taken by the next connection. This is temporary test seating without identity recovery.
5. Run a separate packaged dedicated server later using a compatible engine source build and KingServer.Target.cs. Do not treat a successful editor run as a packaged server test.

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

In the source, the captain's choice remains sealed until the response. Opening is visualized at dusk even if the defenders win the ensuing fight. The abstract adjudication is temporary. The next build should stage the breach and make players hold the keep in real time.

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

# KING

*When you left, they called you King. When you came back, you had to knock.*

![The gate captain at Rookfall. Nightwatch title art.](Watch/media/rookfall.jpg)

**0.4 · The Gate Captain** puts both hands on Rookfall’s winch. The king trusted you with the keys. His enemy offers four gold if you let them through and they take the hall.

Choose **Sell gate** to run to the capstan. Hold **E** or the action button for 1.2 seconds. Let go early to back out. Once the catch trips, watch the portcullis rise and the rival’s standard appear behind it. The road opens 1.8 seconds after the sale. You can still sound the bell or seize the standard instead of selling the gate.

KING is being designed as a persistent, player-built medieval world in Unreal Engine. This repository tests one city with three rival houses. No online service is running. The [project brief](KING-Project.md) describes the direction. Read the [illustrated worldbook](Docs/KING-Worldbook.pdf) for the valley, the houses and the original negotiation.

The image above is the title artwork. In the playable court, look down at the cobbles as the portcullis rises. Its reflection moves through the puddles. Turn back toward the hall and the nearest fires pick out the edges of the captain’s shoulder plates. Press H to hide or restore the interface.

## Take the watch

From the repository root, run the following with Python 3.

```sh
python3 Watch/build.py
```

Open **Watch/KING-Nightwatch.html** in a browser with JavaScript and WebGL 2. The standalone file includes the game, fonts, synthesized audio and 3D scene. It works offline. Open the file itself in the browser if a file preview shows an empty page.

- Tap a destination to run there, or use WASD and drag to look. Touch screens also have a movement stick. The three destinations have hotkeys 1, 2 and 3 in screen order.
- Hold E, Space or the round action button to make your choice. The bell gives defenders seven seconds. The winch gives the rival a way in after 1.8 seconds. Taking the standard makes both sides your enemies.
- Tap to strike a nearby enemy. Hit a carrier to steal the banner. While carrying, time a parry just before the blow. Hold at the gold plinth for 1.6 seconds to take the hall. Dawn comes after 35 seconds. F follows your current objective.
- Visit **Council & estates** after the fight. Buy an estate with your winnings. If you took the crown, name the next captain. Every estate pays its owner at the following settlement, even if the owner loses the city.
- Solo play starts as Flint against two computer houses. Your house stays the same as its job changes. Local storage, where available, keeps the next night's starting state. Pause to reset a saved campaign.

## Host Nightwatch for friends

Build first, then run the host with Node.js 20 or newer.

```sh
node Watch/host.cjs
```

Open the three printed invitations in separate browser profiles or devices. **Flint** starts at the standard, **Ash** guards the keep and **Reed** approaches from the bridge. The bare URL in a fresh profile opens an observer view. Only send a house link to the person entrusted with it. Start with Flint so the other players have time to enter before the captain acts.

The host listens on loopback port 8124. To play across devices on a trusted LAN, set BIND to the actual private IP of the host machine as in the war table example below. Set PORT if needed. Treat the printed links and Watch/watch.private.json as private. Plain HTTP and shared invitation keys are meant for trusted testing only. Keep the host off the public internet.

The host advances the world at 20 ticks per second while anyone is playing. Unoccupied houses get computer fighters. A disconnected player's movement stops after 0.3 seconds. After 2.5 seconds a bot fills their seat if another player remains. If everyone leaves, the watch pauses. Reopen an invitation to reclaim a seat. Stop with Ctrl-C and start again from the same directory to recover the host save. Read [Nightwatch](Docs/Nightwatch.md) for council rules, recovery and a three-person test.

## Play the original war table

After cloning, run `python3 Table/build.py` from the repository root. Open Table/KING-Rookfall.html in a browser with JavaScript enabled. The file includes its artwork, fonts and logic and can run offline. File previews that disable scripts will not run the game. Open the actual file in a browser.

- **Play as House Ash** begins with the crown. Other houses act automatically.
- **Choose houses** lets you control any house. Tap a house to switch between a person and the computer. Leave multiple houses set to Player to pass the device at the privacy screen.
- **Chronicle** records the last 30 days and cumulative days on the throne. Continue reopens the one local campaign where browser storage is available. A new campaign replaces it. Local files can lose their save if moved or if browser data is cleared.
- **Rules** explains the costs. The map highlights your march. Tap an unowned or rival place to locate its order, then confirm with the order itself.

The first day is open ended. Try sending your army to Greyfen and give House Flint the keys. Ask Reed what it would take to stay away. More than one person can have a good day.

### Host the war table on a trusted network

The optional private host uses the built-in Node.js HTTP server. It requires Node 20 or newer. Run from the extracted KING directory.

```sh
node Table/server.cjs
```

Open the printed Ash, Reed and Flint links in different browser profiles or devices. The default host listens only on the same computer. To try separate devices on a trusted local network, set BIND to the host computer's actual private network address before launch. On macOS or Linux, for example, if the host has that exact address, use the following.

```sh
BIND=192.168.1.24 node Table/server.cjs
```

PowerShell example with the same sample address.

```powershell
$env:BIND = "192.168.1.24"
node Table/server.cjs
```

Use the bare address in a fresh profile for a public view. The fourth link is a host view that can fill a missing player's turn with a predefined conservative order. It cannot inspect sealed orders. Anyone with a house link can order on its behalf. Multiple members may join the same house. The first valid choice for a revision wins. Talk to the other people before committing. The server waits between orders. A new day starts when the current winner advances.

The host saves after each accepted order. Stop with Ctrl+C. Restart from the same folder to reopen that world. For another world, stop the host and move Table/rookfall.private.json to a private backup outside the project before starting again. The file includes all invitations and secret orders. Never distribute it. The included server uses plain HTTP and shared invitations for private testing. Keep it off the public internet. No hosting, accounts or billing are set up.

## Unreal source

Open King.uproject with a compatible C++ development setup. The KingEditor target, game target and separate server target are included. KingWatchMode is the default. It builds a courtyard on the engine Entry map from built-in shapes. After manual import, it can also load the optional Rookfall meshes. KingMode runs the earlier sealed-order experiment. The browser and Unreal experiments have separate rendering, networking and saves. The two browser games also have independent campaigns. The portable C++ rules and winch motion have been compiled here. An editor build remains outstanding. See Docs/FieldTest.md for the editor walkthrough.

### Bring the courtyard into Unreal

Generate the meshes with `python3 Tools/bake.py` or place the matching ten GLBs in `Saved/Art`. [Art and import guide](Docs/Art.md) covers the three 19-joint captains, separate capstan and lattice, the Blender lighting study, and the optional Unreal import script. The skeletal animation is used for the winch action. Free movement still uses the prototype harness. Engine build, import, cooking and networked Play remain unverified.

## Rebuild and test

Source/King/NightWatch.h and Source/King/RealmRules.h hold the portable integer rules. Each build script uses Table/emit_rules.py to generate its own rules.cjs and standalone HTML. The generator handles the current subset only. Update its translation and parity tests if you add new C++ constructs.

```sh
sh Tests/run.sh
python3 Tests/watch_browser.py
python3 Tests/turn_browser.py
python3 Tests/browser.py
```

The shell suite needs Python 3, Node 20+, a POSIX shell and a C++17 compiler. Use CXX to select the compiler. The optional browser suite also needs the Python Playwright package and its WebKit runtime. The tests create a temporary isolated world. Neither test launches Unreal. See Docs/Verification.md for the checks performed and the outstanding risks.

## Files

| Location | Purpose |
| --- | --- |
| KING-Project.md | Creative direction and current decisions |
| Docs/KING-Worldbook.pdf | Concept art, first session, empire and playtest |
| Docs/Nightwatch.md | Live siege, land, oaths and private host |
| Watch/src | WebGL courtyard, controls, sound and simulation |
| Watch/media | Title art and material sheet |
| Docs/Art.md | Asset export, scale and Unreal import checks |
| Tools | Mesh generator and Blender verification |
| Docs/FieldTest.md | Editor setup and physical gate checks |
| Docs/World.md | Proposed world mechanics, growth, persistence and scale |
| Docs/Verification.md | Tested paths and remaining unknowns |
| Source/King | Native C++ game module and shared rules |
| Table/src | Editable client theme, markup and play code |
| Table/media | Artwork, font subsets and their licenses |
| Tests | Portable rules, cross-runtime, host and browser checks |

The game and its place names are working creative choices. The paintings are concept studies created for KING. The Cormorant Garamond and Jost font subsets are accompanied by their respective SIL Open Font License texts.

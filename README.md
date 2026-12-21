# KING / Rookfall • 0.1

A game design, a playable negotiation experiment, and the starting source for an Unreal Engine 5.7 prototype. Start with KING-Project.md and Docs/KING-Worldbook.pdf. Original visual studies are in Table/media. The worldbook contains the playthrough on page 8.

## Play immediately

After cloning, run `python3 Table/build.py` from the repository root. Open Table/KING-Rookfall.html in a browser with JavaScript enabled. The file includes its artwork, fonts and logic and can run offline. File previews that disable scripts will not run the game. Open the actual file in a browser.

- **Play as House Ash** begins with the crown. Other houses act automatically.
- **Choose houses** lets you control any house. Tap a house to switch between a person and the computer. Leave multiple houses set to Player to pass the device at the privacy screen.
- **Chronicle** records the last 30 days and cumulative days on the throne. Continue reopens the one local campaign where browser storage is available. A new campaign replaces it. Local files can lose their save if moved or if browser data is cleared.
- **Rules** explains the costs. The map highlights your march. Tap an unowned or rival place to locate its order, then confirm with the order itself.

The first day is open ended. Try sending your army to Greyfen and give House Flint the keys. Ask Reed what it would take to stay away. More than one person can have a good day.

## Separate screens on a trusted network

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

Open King.uproject with a compatible C++ development setup. The KingEditor target, game target and separate server target are included. The native starter uses an engine entry map and assembles the court from basic shapes in code. The browser host and the Unreal session are separate experiments. They do not connect to one another. See Docs/FieldTest.md for the editor walkthrough.

## Rebuild and test

The portable integer rules in Source/King/RealmRules.h feed both builds. Table/build.py translates the small supported C++ subset to JavaScript, writes Table/rules.cjs and embeds the same rules into the HTML. The generator handles the current subset only. Update its translation and parity tests if you add new C++ constructs.

```sh
python3 Table/build.py
sh Tests/run.sh
python3 Tests/browser.py
```

The shell suite needs Python 3, Node 20+, a POSIX shell and a C++17 compiler. Use CXX to select the compiler. The optional browser suite also needs the Python Playwright package and its WebKit runtime. The tests create a temporary isolated world. Neither test launches Unreal. See Docs/Verification.md for the checks performed and the outstanding risks.

## Files

| Location | Purpose |
| --- | --- |
| KING-Project.md | Creative direction and current decisions |
| Docs/KING-Worldbook.pdf | Concept art, first session, empire and playtest |
| Docs/FieldTest.md | Editor setup and physical gate checks |
| Docs/World.md | Proposed world mechanics, growth, persistence and scale |
| Docs/Verification.md | Tested paths and remaining unknowns |
| Source/King | Native C++ game module and shared rules |
| Table/src | Editable client theme, markup and play code |
| Table/media | Artwork, font subsets and their licenses |
| Tests | Portable rules, cross-runtime, host and browser checks |

The game and its place names are working creative choices. The paintings are concept studies created for KING. The Cormorant Garamond and Jost font subsets are accompanied by their respective SIL Open Font License texts.

# KING

*When you left, they called you King. When you came back, you had to knock.*

## Project direction

KING is a persistent medieval multiplayer game for Unreal Engine. Anyone can enter the open world, found a house, work for somebody else, become a ruler or turn against the people who put them in power. There is no fixed roster, winning pair or last round. The ambition is one shared political history. Capacity in one battle is an engineering question to measure.

The first design choice is a grounded third-person view. The player is a person on a road. The map records what people have done there. Large armies, a living economy and empire building should all grow out of that experience.

## What makes this worth playing

The more you control, the more authority you have to give away. When you ride north to take a province, another player holds the gate you must come back through. The rival outside knows it. That captain can take a bribe, hold fast or turn the watch against both of you.

The test for a new feature is a specific story two players can tell differently. A driver thinks the escort deserted. The escort saw the bridge change hands and rode for help. A town votes to break an alliance over what it believes happened.

## The first place

Rookfall is a fortified river capital. Westmill feeds it, Highford offers a way around its tolls, Iron Crag supplies its walls, and Greyfen gives outsiders a foothold. Ash, Reed and Flint are the starter houses in the experiment. The final world allows players to build their own.

Start with an ordinary job that matters. A stranger can spot an ambush, earn a driver's trust and get a place in a house. Make a credible path from that job to a charter, a town and a crown. Give independent merchants, builders, scouts and soldiers reasons to stay independent.

## Design commitments

- Power has a place. The winch, grain store, council seat and banner can be reached and contested in the world.
- Loyalty pays. Partners can share tolls, grant land and keep their promises. Betrayal should cost something and leave evidence.
- A defeat changes your position. Keep a name, relationships, surviving assets and a path back into the struggle.
- Make a large empire harder to govern. Its frontier invites raids, and its allies can outgrow it.
- Public challenges protect meaningful opportunities to defend a capital. A breach creates a fight for the keep. No individual can erase everybody else's work with one click.
- Treat all specific costs, names of places, test populations and timers as proposals until playtests earn them a place.

## Current build 0.4

Nightwatch puts the captain in a third-person courtyard. Ash gave Flint the keys. Reed is on the bridge. A bell changes the time to breach, the winch can buy a new ally and the standard gives Flint a claim to the hall. The encounter ends with a council. The crown appoints a captain. Houses buy land that pays them even after they lose Rookfall. Losing the court can leave you rich enough to buy its food supply.

The captain now braces at the winch, plants a boot and pushes the oak bar through a short arc. A released catch lets the portcullis rise. An intercepted hold leaves the road barred. The [art kit](Docs/Art.md) has a skinned captain for each house and a Blender scene for inspecting the grips in motion.

The WebGL build supports solo nights and a trusted host with separate screens, absent-house fighters and a saved campaign. The earlier war table isolates negotiations, private orders, estates and the decision to recall an army. These experiments have separate worlds and rules. The Unreal 5.7 C++ project includes a native graybox for each. The optional art path loads local mesh imports. The shared portable rules have run here. Its Unreal modules still need an editor build and a multiplayer playtest.

## Next field work

1. Run the Nightwatch and war table checklists in Docs/FieldTest.md. Compare the locations, timing, ownership and role changes with the browser tests. Measure input delay and verify replication before scaling out.
2. Connect an actual private offer to a live battle. Lock up the offered gold before the siege and release it once. Allow a defender to operate an inner bar while a messenger can call for help.
3. Make Westmill reachable from Rookfall. Give the first independent player a paid grain run, a choice of employer and a witness to the delivery. An estate should feed whoever holds the road.
4. Keep one town and its charters through a server restart with authenticated players. Prove a newcomer can enter the following day, earn a charter and compete with the old guard before widening the map.

The decisive playtest question is simple. After losing your capital, who do you go looking for first?

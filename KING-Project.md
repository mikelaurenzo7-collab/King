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

## Current build 0.1

The browser war table uses four estates and three houses to isolate the gate decision. It supports computer opponents, shared-screen private turns and an optional private server. It deliberately compresses the conquest of a city into a single contest. It has no 3D travel, user-created houses or open-world combat.

The Unreal C++ starter shares its decision rules with that prototype. Its source includes a third-person graybox, a bridge, a winch, a replicated gate and server checks. The portable C++ rules and browser sessions have been exercised. The Unreal project still requires an editor build and a multiplayer playtest. The paintings are concept art.

## Continue from here

1. Review the ten-page KING Worldbook. Play day one twice, changing only the ruler's final order.
2. Build the editor target and test the gate in three client windows. Confirm distance, authority, privacy, delayed closure and late join.
3. Replace abstract force with a group crossing a bridge and carrying a banner. Give a witness a bell to ring, a defender an inner bar and a courier a way to bring help.
4. Save one contested town, then let a new player earn a charter in it the following day. Test persistence before widening the map.

The decisive playtest question is simple. After losing your capital, who do you go looking for first?

# Nightwatch · Field notes

The king gave you the keys. His enemy knows your price.

Play as the captain first. Take the gate twice. Keep your ally on the first watch. Sell them out on the second. Ask each person which move they noticed first.

## The three oaths

Tap an objective to move there. Release the stick or movement keys first. Hold the action for 1.2 seconds within 2.15 metres of the site. Releasing early cancels any choice. Walking out of range also interrupts a bell or standard action. The winch guides your steps while held. The captain alone can commit an oath.

| At the gate | What changes | Who gets paid |
| --- | --- | --- |
| Bell, left | Fight for the ruler. The ram takes seven seconds to break in. | One gold for the captain if the ruler holds. |
| Winch, right | Fight for the challenger. The gate goes up in 1.8 seconds. | Four gold for the captain if the challenger takes the hall. |
| Standard, center | Take the banner and challenge both houses. The rival remains outside for seven seconds. | Win the crown yourself or go home empty-handed. |

Every winner receives two gold. Oath payments come from the scenario. A negotiated, funded offer remains future work.

## What the banner means

The crown changes hands only when a bearer plants the banner. An allied captain plants for their pledged house. A captain who seized the standard plants for themselves. If dawn breaks first, the old ruler stays. Planting on the final tick wins.

Close to within 2.35 metres and strike. A hit stuns for 1.8 seconds and steals a carried standard. A carrier is slower and can turn back one blow during a timed 0.85-second parry. A strike takes 3.3 seconds to recover. A parry takes four. There is a short period of protection after getting hit or taking possession. Follow the banner, move manually to break away, or protect a friend who needs 1.6 seconds at the keep. The plinth is opposite the gate.

For the winch, the first half of the 24-tick hold brings the captain to the bar. The second half carries both hands along the arc. This automatic movement only runs while working the winch. Release the action before tick 24 to cancel and regain free movement. The captain stays where the hold ended. On a successful sale the web camera looks back toward the gate while the captain moves to intercept the defender. Steer or select a route to take control immediately.

The gate opens at the end of its timer. The animation begins earlier. Nightwatch uses centimetre positions and horizontal distances in a bounded courtyard. The gate passage and bridge have narrower limits. Scenery and other characters do not block movement in this test.

## Council

Before starting the next watch, spend your gold and choose who to trust.

- Claim an unowned estate for two gold, or acquire a rival estate for five. The previous owner receives two. The server checks ownership again before committing. One acquisition per house per night.
- Westmill, Highford, Iron Crag and Greyfen each pay one gold at settlement to the owner at that moment. The estate survives a change of king. The four sites currently have the same income. Travel and unique production are planned.
- Only the winning house can name the next captain. The remaining house becomes the challenger. The default keeps the previous captain unless they took the crown, in which case the previous ruler takes the keys.
- Solo computer houses can buy land and change the captain. On a private host only people make council decisions. Any seated player can begin the next night, so let the group finish its business first.

## A private playthrough

1. Build with `python3 Watch/build.py`. Run `node Watch/host.cjs`. Use three profiles or devices and the host's private invitations. The browser uses the invitation from the URL fragment, then removes it from the address bar when session storage is available.
2. Enter as Flint, Ash and Reed. Hold still with Ash. At the winch, Flint holds E to open for Reed. The gate should start moving before passage is possible.
3. Send Reed to the keep and hold E at the plinth. Reed earns two gold. Flint earns four. Have Flint claim Westmill and Reed give Ash the keys. Check all three screens before advancing.
4. Begin night two. Reed wears the crown. Ash holds the keys. Flint, with Westmill and two gold, can raid the city. Confirm the estate pays Flint at the next settlement even if the attack fails.
5. Repeat with an active defender. Have Ash try a strike as Reed approaches. Try the same move after a parry. Then attempt a coup instead. Find out whether the sound, countdown and colors make a reversal legible.

## Hosting and recovery

The server accepts movement and a button, advances fixed steps, resolves contact and records council decisions. Clients never submit positions, payments or winners. The secret bot plan stays on the server. A seat belongs to an invitation. Two tabs with the same invitation can overwrite each other's movement. Use one active screen per house.

When someone loses a connection, held input expires after six ticks. After fifty ticks the missing fighter falls back to a bot while someone else plays. The whole simulation pauses after the last active fighter times out. Opening the guide pauses solo play. On a host the guide releases control and the world can continue while another player is active.

The host writes a temporary file and renames it at checkpoints, on settlement, on council changes and when pausing. A sudden interruption may lose roughly one second of movement. Keep Watch/watch.private.json private. Stop the host before moving a save. To start a different world, move the file to a private backup location. Do not run multiple hosts against the same directory. Solo browser storage, the private host, the war table and Unreal have separate state.

## Scope

This encounter tests a repeatable struggle over rule in one city. It has three named houses. KING's broader design allows a changing population, player-founded houses and a shared history without a final winner. Identity, durable regional history, travel, public matchmaking, world streaming and measured battle capacity still need engineering and playtests.

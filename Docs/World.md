# Designing the persistent world

The war table tests private orders. Nightwatch tests movement, a breach, a contested banner and a council at Rookfall. Both have three preset houses. The rest of this document proposes how independent lives, rule and siege could fit together across an open world.

## What a player actually does

The camera sits behind a person. A citizen fights with a directional guard, a short committed attack and a shove that opens a lane. A shield can help a friend cross a narrow bridge. A banner carrier needs a free hand. Someone has to put down a weapon to wind the gate. Compare those tradeoffs in the courtyard before committing to a full combat system.

Start with one job board at a crowded crossing. Show a road, destination, employer, pay and danger. A beginner can sign on for one run without an oath. A driver can hire a guard with money held against delivery. Let a defeated escort get paid for a real contribution even when the cargo falls. Test partial pay on a recovered crate.

A player may stay independent. To found a house, lease an empty yard or caravan berth and earn a charter from a settlement. No existing house has a veto. A player can also join as a hired sword, gain a public record of service, command a gate, negotiate a toll share and eventually stand for office. An empty stretch of land should offer a first foothold even late in a world's life.

## From a yard to a kingdom

| What you control | What changes in the world | Who you need | How a rival can answer |
| --- | --- | --- | --- |
| A yard | Wagons have a place to gather and leave goods | Drivers and guards | Offer a faster or safer route |
| A crossing | A working bridge draws traffic and tolls | Builders and a gate captain | Lease a ford, bribe the captain or seize the road |
| A town | People can elect a council, sign leases and fund a watch | Grain, a treasury and regular trade | Starve the garrison, win a vote or support a breakaway |
| A capital | A claimant can raise a royal banner and issue a charter | A defended hall, stores and three town seals | Split the coalition, take the hall or force succession |
| An empire | Farther towns accept protection in return for levies | Regional rulers who can act without the crown | Sponsor independence while the main army is away |

The first region is a river valley. Westmill grain feeds a town, Iron Crag stone repairs its gate, Highford gives traders a slower alternate route, and Greyfen can become an exile's port. The planned next region should change that balance through a new route or a rival supply of grain. Avoid simply duplicating the same four sites.

## A promise has parts

A pact names the signatories, an office or route, the term, the public obligations, the payout and the exit conditions. A captain can operate a particular winch. They cannot spend every house member's savings. A storekeeper can release an authorized ration without gaining the right to appoint a captain. A leader may revoke an appointment at the city desk. A sealed order already in motion is resolved by server order and leaves a record.

A direct delivery can be guaranteed by escrow. Future land, political protection and a promise to open the inner keep depend on people keeping their word. A rival can honor a bribe and still refuse to give the captain a town. Enforce only what the contract says can be enforced.

Record appointments, actual gate movements, transfers and witnesses separately. Make ledger evidence inspectable and tradable. Keep the bargain private until a participant discloses it. Avoid a universal traitor score. A former king's betrayer may be a hero to the town he taxed.

## A siege that starts before the enemy arrives

1. **Advance notice.** A claimant posts a public challenge and commits supplies. Show a defense time a settlement chose in advance. Prevent last-minute time changes. Test a minimum of a day's notice across time zones.
2. **Isolation.** Scouts find the grain wagons. A relief force secures Highford. Rival negotiators privately approach the captain.
3. **Breach.** Opening the gate takes a sustained interaction within reach of the winch. A bell gives defenders time to bar the inner court. Test a visible chain movement and an interruptible handle.
4. **Possession.** A carrier must get the banner from the bridge into the hall. Two separate defensible positions must stay under control while the public challenge runs. Disconnecting one captain cannot transfer a capital.
5. **Recognition.** The town seats survive a change of garrison. Three backing seals and a stocked public granary recognize the high crown. Without them a claimant is an occupying lord. A loss of two pledged seals permits a vote.
6. **Aftermath.** Surviving charters, rented yards and personal equipment persist. The old regime can sponsor a blockade or attempt a political return. No automatic wipe.

## If the first idea breaks

| Observation | Next experiment |
| --- | --- |
| Every captain defects | Compare guaranteed toll shares and land rights earned after loyal service. Ask why betrayal was cheaper. |
| No one trusts a friend | Give a captain limited office and a second defender the inner bar. Time how much delegation speeds conquest. |
| A large house holds every road | Make each garrison consume grain delivered along a real route. Let distant towns switch allegiance and test a cheap river alternative. |
| Newcomers feel irrelevant | Give one an alarm rope, a spare ferry or an escort contract that changes the siege. Watch whether the group asks for them again. |
| People quit after defeat | Measure whether they recover a home and choose a new ally during the same session. Offer sanctuary and useful work before adding loss protection. |
| A player blocks the gate forever | Test a warning followed by a gentle displacement to the nearest safe side. Measure griefing and attempted abuse before choosing a rule. |

## Open participation and finite battles

Build the first town under a single, authoritative Unreal process. Keep physical interactions local to that process. Use reliable requests from the owning controller for discrete commands. Recheck seat, authority, distance, phase and revision on the server. Keep private decisions out of replicated public state.

For a larger world, validate these ideas in order.

- **Stream art and terrain.** World Partition can load nearby cells. It does not distribute combat authority among servers.
- **Bound replication.** Measure relevant actors and outbound bytes per client. Compare ordinary relevancy with a Replication Graph configured for close combat, distant banners and sleeping structures. Always test an observer and opposing sides in the same crowd.
- **Durable history.** Record a unique order identifier, prior revision, world time and result. Restore from a checkpoint and replay committed events. A repeat delivery cannot pay twice. A failed transfer leaves a player and inventory with one owner.
- **Divide regions when measured.** Transfer at a road crossing well away from combat. The destination prepares, the source fences its authority, and a single ownership record commits. Retries use the original transfer identifier. Keep both banks of a contested bridge in one simulation.
- **Handle a full capital.** Reserve entry fairly, publish estimated waits and offer objectives that affect that same siege at the mill, ford and grain road. Avoid duplicate throne rooms that can crown two rulers. If a siege fills repeatedly, study the load before adding more players.

### Proposed measurements

Start with three human clients and one observer. Then try 12 human players, followed by 32, 64 and 128 simulated connections concentrating on the same gate. These are test steps, not demonstrated capacities. Ramp slowly. Keep the same server hardware and capture tick times, replication cost, bytes per client, p95 command delay, stalls and rejected actions.

Use a provisional 30 Hz server target. A 33.3 ms frame is its total budget. Track the slowest five percent of frames. Repeat under 100 ms simulated round-trip time and 2% packet loss. Investigate long interruptions and any duplicate payment or split control before increasing density. Compare human reports of missed blocks with server timings. Bots can measure load but cannot validate betrayal.

### First decision after the field test

Ask players privately who they trusted, which action gave them evidence and what they would do tomorrow. Continue expanding if the defeated side has a plan, newcomers can name a contribution, and a loyal alliance has a reason to last. If the best moment was reading a menu, move the next decision into the courtyard.

### Unreal references

- [World Partition](https://dev.epicgames.com/documentation/en-us/unreal-engine/world-partition-in-unreal-engine)
- [Replication Graph](https://dev.epicgames.com/documentation/en-us/unreal-engine/replication-graph-in-unreal-engine)
- [Networking overview](https://dev.epicgames.com/documentation/en-us/unreal-engine/networking-overview-for-unreal-engine)
- [Dedicated servers](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-dedicated-servers-in-unreal-engine)

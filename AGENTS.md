# KING development

Read KING-Project.md, then README.md and Docs/FieldTest.md for the current state. Keep the title KING and the ambition of a shared persistent open world. The number of seats in a test is a fixture for testing one decision. Build for players to form and break their own alliances over time.

The war table lives in Source/King/RealmRules.h and Nightwatch in Source/King/NightWatch.h. Both use Table/emit_rules.py. Edit Watch/src and build with Watch/build.py for the live siege. Keep it portable and check the generated table against it with Tests/run.sh. Edit Table/src and rebuild through Table/build.py. Never put a private host save, invitations or generated engine binaries in source control.

Keep a clear distinction between authored art, browser results, C++ rules tests, Unreal editor results and proposed features. Record observed failure modes and leave steps to reproduce the scenario changed.

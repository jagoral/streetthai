# Deepening

How to turn a group of shallow modules into a deep one. The kind of each dependency decides how the new module is tested.

| Dependency | Example here | Seam and tests |
|---|---|---|
| **In the process:** pure logic, state in memory | `exchangeProgress` in `packages/progress` | No port. Merge the modules and test through the new interface. |
| **Has a local stand-in** | Postgres, with PGlite in `bun test`. IndexedDB, with the real one in the `browser` project | Run the stand-in in the tests. A port only when a second adapter earns its place, as `ProgressStore` does. |
| **Ours, across the network** | the API route behind the sync | The module owns the logic. The transport comes in as an adapter, in memory for tests. |
| **Somebody else's service** | Paddle, ElevenLabs, an AI model | A port in domain words, passed in. Tests use a fake written by us, such as `createFakePaddle`, never a module mock. |

A deep module can have seams inside that only its own tests use. They stay in `lib/`. Don't export them because a test wants them.

## Replace tests, don't pile them up

Write the new tests at the new interface and check what a caller can see. Then delete the tests of the shallow modules whose behaviour the new ones cover. Name both in the PR, because deleting coverage needs the owner's yes. A test that must change when only the inside changes is testing past the interface.

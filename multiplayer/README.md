# Wonderquest private multiplayer — foundation

## Run the development lobby
Use a supported Node.js release (22+). From the repository root:
```sh
cd multiplayer
npm install
npm test
npm start
```
Open http://localhost:8080. Register two distinct test accounts in separate browser profiles. Create a world, invite the other account by nickname, accept on the second account, rename the personal label, and remove the account from the owner panel. Verify the removed account cannot authorize or rejoin. Do not use real passwords or deploy this development server publicly.

The HTTP lobby now connects to a live WebSocket-powered 16×16 network test plot, separate from the full game. It persists accounts, hashed credentials, sessions, world metadata, owner/member/admin roles, targeted invitations and personal aliases to multiplayer/data/worlds.json (or WQ_DATA). The game on the parent branch is unchanged. No database file should be committed. The default listener is loopback only. TLS, secure cookies, origin configuration, scalable rate limiting, backup/recovery, moderation and security review are required before any public deployment. The single-process JSON store is a prototype, not production storage; database transactions and concurrent-write controls are required.

## Functional requirements
- Private invite-only worlds by default. Stable server ID separate from official display name, local world seed and personal alias. A player's dropdown shows owned worlds and worlds they are authorized to join.
- Owner can invite and remove any non-owner member; owner can designate/revoke trusted admins. Admins cannot remove owners or other admins. Invitations are bound to a recipient account, single-use, expire after seven days and can be canceled.
- Owner retains the world while offline (target: persistent hosted service). No host-client dependency. A world can be joined only after server authorization. On removal, invalidate access immediately and, once live sessions are integrated, forcibly disconnect the affected connection and reject every future action. A new invitation is required to return.
- Distinct per-world character state, private inventory, companion state, journal, custom block definitions and shared terrain; never mix local and shared worlds. Keep existing local saves intact. Personal labels are private per account.
- No final membership, simultaneous player or owned-world limit has been chosen. Configurable environment variables WQ_MEMBER_LIMIT, WQ_ONLINE_LIMIT, WQ_WORLD_LIMIT, WQ_INVITE_LIMIT and WQ_CONNECTION_LIMIT can impose operational limits; unset means no configured cap, not unlimited practical capacity. Set appropriate limits before public hosting and validate them by load testing. No public server discovery, unsolicited messages or voice chat in initial release.
- World deletion is a later owner-only feature with confirmation, backup/export and recovery window. Do not offer a destructive button until safeguards are implemented.

## Integration roadmap (not yet implemented)
1. Authenticated WebSocket session and a world join protocol, validated at every connection and mutation. Server issues membership-restricted sessions; revocation closes all matching sockets. State has a monotonically increasing revision, initial snapshots, deltas and reconnection recovery.
2. Shared versioned seed/generator and authoritative chunk edits, explicit placement/mining validation, chunk interest management, immutable world IDs, save backups. Existing rounded-cube meshes stay client-side and unchanged. Custom block ID registry synchronized before chunks. Import local worlds by explicit owner action; never overwrite the original.
3. Server-authoritative player movement, combat, potions, inventory, loot, wildlife, time and weather. Client prediction/interpolation for movement, sequence numbers for input, rate/size bounds and transaction IDs for inventory operations. Never trust client damage, positions or resources.
4. Remote player avatars, companion presence, synchronized animations, potion/spell effects, cooperative combat, building and world switching inside the game menu. No accidental damage to other players or their structures; owner configurable PVP and building permissions to be reviewed.
5. Test two simultaneous clients, owner offline, disconnect/reconnect, conflicting edits, invite expiry, kick/rejoin, unauthorized sockets, storage failure and restoration. Confirm private access and player-owned aliases, no terrain seams, performance and all existing 200 potion recipes.

## Status
Access and realtime core regression suites passed 41 assertions in an isolated JavaScript harness with mocked transports. Server and lobby source syntax checked. Authenticated WebSocket transport, session revocation, server-controlled test movement, shared plot edits with revisions and persistence rollback, and client resynchronization are implemented. The 26-member roster test verifies absence of a hard-coded membership cap, not concurrent player capacity. Actual Node HTTP/WebSocket/browser execution, hosted backend, full voxel-game synchronization, security review and gameplay testing are pending. No production deployment has been performed.

## Realtime test procedure
Use two distinct accounts in two browser profiles, accept an invitation, and select Join network test. Move with WASD/arrows or touch buttons; place and remove colored blocks within reach. Confirm both clients see the same revision and positions. In the owner lobby, remove the guest while they are connected; verify disconnection and refusal to rejoin. Reconnect the owner and verify persisted edits. The 16×16 test plot is a networking fixture, not a limitation on Wonderquest's world size. All real game state remains unchanged.

## Phase 3 — 3D network fixture
The lobby now opens /test-world-3d. The original 2D fixture remains available at /test-world. The 3D fixture uses verbatim rounded geometry, neighbor-mask shader, villager model factory and all four starter companion definitions copied from the unchanged game source (the villager model is a temporary network avatar, not the fully customizable player rig). It displays interpolated positions and animations, account labels, pet following, a persisted per-world pet and clothing color selection, and colored block edits. Server movement is checked against occupied plot cells and placing a block inside a player is rejected. The fixture is a single layer of blocks over a flat solid floor; the full terrain, combat, inventory, potion recipes and world generation are not networked yet. 50 assertions pass across the two isolated logic suites with mocked connections. Syntax checks pass for server and clients; actual HTTP/WebSocket, WebGL, performance and browser-to-browser tests remain outstanding. No new capacity cap was chosen. To run, use npm install, npm test, npm start from multiplayer, then select Join 3D network test in the lobby. Do not publicly host until security and load tests are complete.

# Wonderquest private multiplayer — foundation

## Run the development lobby
Use a current supported Node.js release. From the repository root:
```sh
node multiplayer/access.test.cjs
node multiplayer/server.cjs
```
Open http://localhost:8080. Register two distinct test accounts in separate browser profiles. Create a world, invite the other account by nickname, accept on the second account, rename the personal label, and remove the account from the owner panel. Verify the removed account cannot authorize or rejoin. Do not use real passwords or deploy this development server publicly.

The HTTP lobby is separate from the game and is not a live multiplayer world server. It persists accounts, hashed credentials, sessions, world metadata, owner/member/admin roles, targeted invitations and personal aliases to multiplayer/data/worlds.json (or WQ_DATA). The game on the parent branch is unchanged. No database file should be committed. The default listener is loopback only. TLS, secure cookies, origin configuration, scalable rate limiting, backup/recovery, moderation and security review are required before any public deployment. The single-process JSON store is a prototype, not production storage; database transactions and concurrent-write controls are required.

## Functional requirements
- Private invite-only worlds by default. Stable server ID separate from official display name, local world seed and personal alias. A player's dropdown shows owned worlds and worlds they are authorized to join.
- Owner can invite and remove any non-owner member; owner can designate/revoke trusted admins. Admins cannot remove owners or other admins. Invitations are bound to a recipient account, single-use, expire after seven days and can be canceled.
- Owner retains the world while offline (target: persistent hosted service). No host-client dependency. A world can be joined only after server authorization. On removal, invalidate access immediately and, once live sessions are integrated, forcibly disconnect the affected connection and reject every future action. A new invitation is required to return.
- Distinct per-world character state, private inventory, companion state, journal, custom block definitions and shared terrain; never mix local and shared worlds. Keep existing local saves intact. Personal labels are private per account.
- Initial cap of 16 members per world, 20 owned worlds per account is a provisional development limit, not a final capacity promise. No public server discovery, unsolicited messages or voice chat in initial release.
- World deletion is a later owner-only feature with confirmation, backup/export and recovery window. Do not offer a destructive button until safeguards are implemented.

## Integration roadmap (not yet implemented)
1. Authenticated WebSocket session and a world join protocol, validated at every connection and mutation. Server issues membership-restricted sessions; revocation closes all matching sockets. State has a monotonically increasing revision, initial snapshots, deltas and reconnection recovery.
2. Shared versioned seed/generator and authoritative chunk edits, explicit placement/mining validation, chunk interest management, immutable world IDs, save backups. Existing rounded-cube meshes stay client-side and unchanged. Custom block ID registry synchronized before chunks. Import local worlds by explicit owner action; never overwrite the original.
3. Server-authoritative player movement, combat, potions, inventory, loot, wildlife, time and weather. Client prediction/interpolation for movement, sequence numbers for input, rate/size bounds and transaction IDs for inventory operations. Never trust client damage, positions or resources.
4. Remote player avatars, companion presence, synchronized animations, potion/spell effects, cooperative combat, building and world switching inside the game menu. No accidental damage to other players or their structures; owner configurable PVP and building permissions to be reviewed.
5. Test two simultaneous clients, owner offline, disconnect/reconnect, conflicting edits, invite expiry, kick/rejoin, unauthorized sockets, storage failure and restoration. Confirm private access and player-owned aliases, no terrain seams, performance and all existing 200 potion recipes.

## Status
Access rules tested in an isolated JavaScript harness; 10 checks passed. Server and lobby source syntax checked. Actual Node HTTP/browser execution, hosted backend, real-time synchronization, security review and multiplayer gameplay are pending. No production deployment has been performed.

# Wonderquest visual and gameplay guardrails

## Core art direction
Premium stylized 3D, soft sculpted rounded-cube fantasy; not photorealistic or AAA. Preserve the existing palette, recognizable silhouettes, world generation and game mechanics. The current neighbor-aware voxel masks and mesh worker are protected: never shrink terrain voxels independently, change rounding at shared faces, or introduce visible seams through solid walls, floors or caves. Decorative grass, flowers and spell effects must never change collision, block IDs, world generation or recipe outcomes.

## Visual effects
Potion effects communicate their effect family (frost, fire, nature, water, motion, arcane, light, care, earth) and tier. Use persistent gentle auras, impact particles and brewing reactions, without excessive flash or obscuring targeting. Wizard projectiles and enemy spell telegraphs must be distinguishable from warrior strikes. Raccoon's cherry fire stays harmless. Scale effect density with graphics quality. Keep allocations bounded and dispose of transient resources.

## Acceptance checks before main merge
- Compare original and candidate adjacent blocks in daylight, darkness, caves, vertical stacks, diagonal joins, chunk boundaries and after mining/placing; no visibility through solid terrain.
- Test grass detail against slopes, water, player construction, removed blocks, caves, and low graphics settings.
- Test all five potion tiers and each use method: drink, pour, throw, feed, infuse. Check small, large and Grand Creation cauldrons. Confirm the 200 recipes remain deterministic and unchanged.
- Test wizard and warrior targeting, enemy orb impacts, pit/cage warnings and damage; effects may not change hit logic or timing.
- Verify desktop and mobile frame time, startup, memory, screen readability, and sustained effects. Test WebGL shader compilation on real devices.
- Create two named worlds, reload both, confirm independent saves, companion progress, journal, custom blocks and legacy migration. Never overwrite a previous world.
- Test full inventory, potion belt, storage limits and save quota failures.
- Do not merge without live regression tests; report failures and incomplete work.

## Current development status
World slots and save/inventory changes: isolated logic/syntax checks completed, browser regression pending. Visual pass: surface decorations, texture resolution, warmer sunlight, effect-family particles, auras, spell trails and telegraphs; source syntax checked, live WebGL rendering and device performance pending.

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


## Adalynn's creative direction — required
Wonderquest is a colorful, girl-friendly fantasy sandbox first and foremost, welcoming to every player. Use the daughter's preferences as the guiding art direction, rather than generic realism or an all-pink palette. Prefer lush mint/jade greens, rose and peach flowers, lavender and amethyst, sky blue and turquoise, warm gold, creamy white, and deeper contrasting night tones. Retain strong contrast and recognizable natural materials. Avoid neon overload, muddy textures and excessive bloom. Girl-friendly describes the visual identity, not a limit on combat or adventure. Adalynn enjoys fighting creatures and enemies; preserve and improve satisfying fantasy combat, offensive spells, challenging encounters, bosses, and appropriate combat feedback. Do not weaken combat or remove existing violence simply because the world is colorful or girl-friendly. Exploration remains a player choice, not the default assumption about her preferred playstyle. Preserve the existing mode distinctions.

### Storybook palette and details (current branch)
- Lavender/cream UI, warm gold selection accents, readable dark-plum HUD and coordinated world selector.
- Mint/jade vegetation, warmer pastel sand, rose-clay roofs, lavender dusk and indigo night. Existing texture patterns, block IDs and geometry stay intact.
- Five-petal flowers with gold centers, biome-appropriate colors, animated articulated butterflies, and existing wind-animated grass. Decorative effects are quality-scaled and never replace solid terrain or resource blocks.
- Open cauldron vessels with tier-distinct colors, metallic rims, handles, feet, inset animated brew surface and decorative sigil. Preserve station type, collision and ingredient logic.
- Nature magic uses multicolored petals, friendship magic uses hearts, light magic uses stars; retain frost, fire, water, movement, earth and arcane visual language. Legendary stars are accents, not screen-filling flashes.
- Keep all appearance choices available to all heroes; existing choices remain valid.

### Additional visual regression checks
Test petals, pollen, butterfly wings, cauldron interior/rim and liquid, particles and visual colors on mobile/desktop. Ensure butterflies remain decorative and hide inside solid blocks, decorations do not obscure building or selection, nighttime remains legible, and low quality remains smooth. The present changes have passed source-level JavaScript syntax checks and exact comparison of protected mesh and shader code and recipe catalog against the original baseline. Browser screenshots, shader compilation, framerate and interactive gameplay are not yet verified. Do not promote these changes to main before testing.

## Rendering performance pass
- Respect frame budget before preparing mesh jobs; avoid generating extra chunks while workers are saturated. Avoid duplicate crystal list refresh when applying worker results.
- Skip empty particle systems, compact expired particles in order, upload only used particle and vegetation buffer ranges. Preserve stable world-space plant positions across graphics settings.
- Reduce five-petal mesh from 400 to 180 triangles; maintain silhouettes, colors and flower density. Reduce ambient water mesh update cadence on mobile and low quality, throttle ecosystem activation scans and empty butterfly searches. Gameplay simulation and recipe rules remain intact.
- Skip automatic screenshot requests during slow frames or active terrain streaming. Suspend frame work in hidden tabs.
- Verification: ten isolated particle/streaming assertions pass; script syntax, original terrain mask, rounded geometry, mesh worker and recipe catalog checked unchanged. Actual FPS, WebGL and mobile playtesting remain unverified. Compare frame timing while walking through flower fields, crossing chunk boundaries, casting spells and moving through water before release.

## Single-player polish pass — movement and visual feedback
- Footprint-based solid voxel collision, head clearance, swept landing and ceiling checks; preserve existing jump velocity, swim and bounce logic. Collision footprint .25 m, height 1.52 m are provisional matching the standard character; verify shrink/growth potion interactions and old saves in live play.
- Correct potion slug lookup to allow poured/thrown potion effect families, reuse ring geometry without disposing it per effect, constrain cauldron bubbles to liquid surface, add hit sparks and defeat rings without changing combat damage or loot.
- Reduce FPS DOM update frequency and defer automatic screenshots during slow frames; ignore background-tab pause outliers for graphics adaptation.
- 12 isolated collision checks passed, including jump arc, ceiling, landing on raised blocks, edge support, negative coordinates and wall collision. Source syntax passed. Terrain geometry, neighbor mask, mesh worker, potion catalog, world save writer and vegetation placement unchanged. Full interactive regression and measured device FPS still pending. Test swimming, double jumps, narrow doorways, caves, all player sizes and combat before release.

## Single-player polish pass 2
- Water uses world-coordinate animated color ripples and glints; physics, surface heights, and meshes remain unchanged. Shader injection checks pass; visual WebGL compilation and shoreline appearance require live testing.
- Companion gait follows actual movement with smoothed speed; catch-up relocation updates ground height and render transform together. Existing companion attacks, species, and behavior retained. Test stairs, caves and companion navigation interactively.
- Cache encoded modified chunks by object identity and edit revision using weak references; unchanged save format, no strong reference retaining evicted chunk objects. Restore small cauldron and crafting table props in addition to previous types. Five isolated save cache checks passed. Full save/reload and migration testing remains pending.
- Release detached cauldron liquid materials and discarded held/thrown bottle geometries; shared bottle materials retained.
- Source syntax checked; terrain geometry, mask, mesh worker, potion catalog, water physics and vegetation placement preserved. No measured FPS or live browser validation yet.

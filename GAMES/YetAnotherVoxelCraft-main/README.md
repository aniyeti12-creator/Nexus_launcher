# Yet Another VoxelCraft

A Minecraft-style voxel sandbox that runs entirely in your browser. No build step, no assets: every texture, model and sound is generated in code.

**Play:** https://goldwinxs.github.io/YetAnotherVoxelCraft/

## What's in it
- Infinite procedural world: 7 biomes, rivers and lakes, caves with lava, ores, birch/oak/spruce trees, cabins and buried dungeons with loot
- Smooth voxel lighting (sky + block light, ambient occlusion), day/night cycle, clouds, rain, snow, thunder
- Survival: mining, tool tiers and durability, crafting table and recipe book, furnace, chests, hunger, armor, bow, farming, TNT, slabs and stairs
- Mobs: pig, cow, sheep, zombie, skeleton, creeper, spider
- Creative mode (double-tap Space to fly), advancements, multiple save slots (localStorage), synthesized audio
- Touch controls for phones and tablets

## Controls
WASD move, Space jump, Shift sprint, C sneak, LMB mine/attack, RMB place/use/eat (hold to draw the bow), E inventory, 1-9 / wheel hotbar, Q drop, F3 debug. Light TNT with a Flint and Steel (craft: iron ingot + coal).

## Run locally
Any static file server works, e.g. `python -m http.server 8000`, then open http://localhost:8000. Use HTTPS (or localhost) so the browser allows mouse capture.

Built with [three.js](https://threejs.org) r160 (MIT, bundled in `vendor/`). Written by Claude Sonnet 5.5 and reviewed by a Sonnet 5.5 review agent in a loop until it scored 8/10.

Game code: MIT.

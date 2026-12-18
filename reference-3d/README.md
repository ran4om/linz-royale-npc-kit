# 3D Models & Visual Style Reference (for Alex)

This folder contains the exact Three.js 3D models, anatomical human figure builder, PBR material swatches, visual direction bible (`DESIGN.md`), and rendered previews from the main `LINZ://ROYALE` game so your NPCs match the exact realistic JKU Linz aesthetic.

## Included Files
- `src/PbrMaterials.ts` — Daylight-readable PBR textures & `MATERIAL_SWATCHES` (jackets, skin tones, fabrics, gunmetal, polymer, glow accents)
- `src/HumanFigure.ts` — Shared 1.78 m anatomical Three.js human builder (head/jaw/glasses/hair, articulated torso/arms/legs, grounded feet at `y = 0`)
- `src/CharacterRig.ts` — Articulated tactical programmer-operator rig & 13 animation states
- `src/WorldProps.ts` — Campus NPC avatars (`teacher` Prof. Dr. Compiler, `barista` Mensa-Sepp, `sysadmin` Heli, `local` DJ Donauwelle) + hackable devices
- `DESIGN.md` — Full realistic visual direction, Linz 16:40 late-afternoon lighting & palette tokens
- `previews/` — Rendered Three.js references (`studio-npcs.png`, `studio-close.png`, `studio-dev.png`)

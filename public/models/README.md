# SOL X 3D model files

Current prototype model set:

- `base.glb`
- `shade_s02.glb`
- `shade_s03.glb`
- `divider.glb`

Future optional files:

- `shade_s01.glb`
- `shade_s04.glb`

The app only requires the current prototype set. S01 and S04 are already present in the registry as optional future modules and will fall back to procedural preview geometry until their GLBs are added.

Recommended GLB setup:

- Origin at bottom center of the module.
- Positive Y is vertical.
- Meters as scale.
- One GLB per physical part.
- Keep baked materials/textures in the GLB. The app applies color presets at runtime and does not overwrite source files.

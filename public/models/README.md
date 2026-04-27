# SOL X 3D model drop zone

Place production 3D assets here. The app will load these GLB files automatically when they exist, and will fall back to procedural placeholder geometry while they are missing.

Required files:

- `base.glb`
- `shade_s01.glb`
- `shade_s02.glb`
- `shade_s03.glb`
- `shade_s04.glb`
- `divider.glb`

Recommended authoring convention:

- Export each module as an individual `.glb`.
- Set the origin at the bottom center of the module, on the pogo-pin/magnet stacking plane.
- Use meters as the unit scale.
- Keep positive Y as the vertical stacking axis.
- Include real materials when possible.
- For transparent shades, use GLB materials with alpha/transmission baked or configured in the DCC export.

Future modules can be added by updating `src/config/moduleRegistry.ts` with a new type, label, height, radii, lighting capability, and GLB filename.

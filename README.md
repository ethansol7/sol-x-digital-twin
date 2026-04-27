# SOL X Digital Twin

A premium browser/PWA prototype for the SOL X modular lamp system. The app connects to an ESP32-style BLE base, parses RFID/module-stack JSON, renders the matching lamp in 3D, and controls the base light source. Shades and dividers are shown as passive physical modules. It also works fully in Simulation Mode with the current prototype model set.

## Current Model Set

The app currently requires only these files in `public/models/`:

```text
public/models/
  base.glb
  shade_s02.glb
  shade_s03.glb
  divider.glb
```

S01 and S04 are future-ready registry entries, but their GLBs are optional:

```text
public/models/
  shade_s01.glb
  shade_s04.glb
```

If S01/S04 are added later, update the registry dimensions in `src/config/moduleRegistry.ts` if their real proportions differ.

## 3D Format

GLB is the preferred browser format. STL can be converted, but it loses material, texture, hierarchy, and transparency data. GLB keeps everything in one web-friendly file and loads cleanly through Three.js.

Model convention:

- origin at bottom center
- Y-up
- meters as scale
- correct real-world proportions
- baked materials/textures preserved

The app applies translucent color overrides at runtime only. It does not modify or rewrite GLB files.

## Color System

Reusable material presets live in `src/config/colorPresets.ts`:

- `translucent_amber`
- `translucent_gray`
- `translucent_white`

When a base is first detected or manually created, the app asks for:

- base name
- base color

That base profile is saved in `localStorage` and reappears on the connection screen. Base and module color changes are stored locally by base ID. The UI uses clickable color swatches so color changes are immediate in the 3D scene without permanently overwriting the GLB materials.

## Module Control Logic

For the current prototype, only `BASE` modules are active light sources:

- `BASE`: power, brightness, naming, color
- `S02`, `S03`: passive diffusers, naming, color
- `DIVIDER`: passive connector, naming, color
- `S01`, `S04`, and future shade modules: passive by default until their registry entry is explicitly changed

Incoming Bluetooth JSON is normalized through `src/config/moduleRegistry.ts`, so shade brightness/power values from early firmware are ignored unless the module definition later opts into lighting.

## 3D Environment

The current scene uses lightweight procedural React Three Fiber geometry: a sky gradient, simple grassy hills, grass blades, soft contact shadows, and ambient lamp glow. This is the recommended approach for now because it keeps the PWA small, loads quickly from GitHub Pages, and avoids shipping a large environment GLB.

Environment options:

- Procedural R3F environment: best current choice, lowest file size, already implemented.
- GLB environment: useful only if you need highly art-directed terrain or props; it will increase asset size.
- Spline embed: possible for concept visuals, but heavier and more complicated for a BLE/PWA production path.

## ESP32 / RFID JSON Contract

The board should send the complete bottom-to-top stack:

```json
{
  "baseId": "base_001",
  "modules": [
    {
      "id": "base_001",
      "type": "BASE",
      "color": "translucent_white",
      "state": "on",
      "brightness": 80
    },
    {
      "id": "module_001",
      "type": "S02",
      "color": "translucent_amber",
      "state": "passive"
    },
    {
      "id": "module_002",
      "type": "DIVIDER",
      "state": "passive"
    },
    {
      "id": "module_003",
      "type": "S03",
      "color": "translucent_gray",
      "state": "passive"
    }
  ]
}
```

Rules:

- `modules` must be ordered from physical bottom to top.
- Use `BASE`, `S02`, `S03`, or `DIVIDER` for the current prototype.
- `SOLX_BASE` is still accepted as a compatibility alias for `BASE`.
- Shades and dividers should use `state: "passive"`.
- Base modules should include `state` and `brightness`.
- Use one of the three color IDs when the RFID/base knows a color.

## Commands Sent Back To ESP32

Brightness:

```json
{ "target": "base_001", "command": "setBrightness", "value": 75 }
```

Power:

```json
{ "target": "base_001", "command": "power", "value": true }
```

Module color:

```json
{ "target": "module_001", "command": "setColor", "value": "translucent_amber" }
```

Base color:

```json
{ "target": "base_001", "command": "setBaseColor", "value": "translucent_white" }
```

## Bluetooth UUID Config

Edit `src/config/bluetooth.ts` when firmware UUIDs are final:

```ts
export const BLE_CONFIG = {
  deviceNamePrefix: 'SOL X',
  serviceUuid: '6f6c7853-0001-4f4c-5820-000000000001',
  moduleNotifyCharacteristicUuid: '6f6c7853-0002-4f4c-5820-000000000001',
  commandWriteCharacteristicUuid: '6f6c7853-0003-4f4c-5820-000000000001',
}
```

The notify characteristic should emit UTF-8 JSON. The write characteristic should accept UTF-8 JSON commands, ideally newline-delimited.

## App Structure

```text
sol-x-digital-twin/
  public/
    icons/
    models/
      base.glb
      divider.glb
      shade_s02.glb
      shade_s03.glb
    manifest.webmanifest
    sw.js
  src/
    components/
    config/
      bluetooth.ts
      colorPresets.ts
      moduleRegistry.ts
    hooks/
      useBleLamp.ts
    types/
      solx.ts
      web-bluetooth.d.ts
    utils/
      baseProfiles.ts
      lampMessages.ts
```

## Local Development

```bash
npm install
npm run dev
```

For testing on a phone on the same Wi-Fi:

```bash
npm run dev:host
```

Open the LAN URL printed by Vite on your phone.

## Build

```bash
npm run lint
npm run build
npm run preview
```

## GitHub Pages Deployment

This repo includes `.github/workflows/deploy.yml`.

1. Create a GitHub repo named `sol-x-digital-twin`.
2. Push this project to `main`.
3. In GitHub, open `Settings > Pages`.
4. Set `Source` to `GitHub Actions`.
5. Push to `main` or manually run the workflow.

If the repo name changes, update:

```yaml
VITE_BASE_PATH: /your-repo-name/
```

## Install As A PWA

Android:

1. Deploy to HTTPS, such as GitHub Pages.
2. Open the URL in Chrome or Edge.
3. Use `Install app` or `Add to Home screen`.

iPhone:

1. Deploy to HTTPS.
2. Open the URL in Safari.
3. Tap Share.
4. Choose `Add to Home Screen`.

Web Bluetooth warning: Bluetooth control requires a secure context and browser support. Chrome-family browsers on Android and desktop are the primary BLE target. iPhone can install the PWA, but iOS Safari should be treated as simulation-only unless Web Bluetooth support changes.

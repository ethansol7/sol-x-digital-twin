# SOL X Digital Twin

A browser-based PWA prototype for the SOL X modular lamp system. It connects to an ESP32-style BLE base, parses live module-stack JSON, renders the matching lamp stack in 3D, and lets you control active light modules individually. Simulation mode works without hardware.

## 3D Format Recommendation

I can work with STL files, but STL is not ideal for this browser app. STL only carries raw geometry, so it loses materials, object hierarchy, scale conventions, UVs, and transparency intent. For SOL X, the best format is `.glb`, the binary form of glTF.

Use `.glb` for the app because it is compact, browser-native in Three.js, keeps materials in one file, supports transparent shade materials, and is easy to cache/deploy on GitHub Pages. `.gltf` also works, but it often requires separate `.bin` and texture files. OBJ is acceptable for fallback geometry exchange, but GLB is the production target.

## Required Model Files

Place these files in `public/models/`:

| Module | File |
| --- | --- |
| SOL X base | `base.glb` |
| S01 shade | `shade_s01.glb` |
| S02 shade | `shade_s02.glb` |
| S03 shade | `shade_s03.glb` |
| S04 shade | `shade_s04.glb` |
| Divider connector | `divider.glb` |

Model authoring convention:

- Origin at the bottom center of each module, on the physical stacking plane.
- Positive Y is vertical.
- Use meters for scale.
- Export one file per physical module.
- Include production materials in the GLB where possible.

If a model is missing, the app uses a procedural placeholder so the digital twin still works.

## File Structure

```text
sol-x-digital-twin/
  public/
    icons/
      solx-icon.svg
      solx-maskable.svg
    models/
      README.md
      base.glb
      shade_s01.glb
      shade_s02.glb
      shade_s03.glb
      shade_s04.glb
      divider.glb
    manifest.webmanifest
    sw.js
  src/
    components/
      ControlPanel.tsx
      DeveloperPanel.tsx
      LampScene.tsx
      LandingScreen.tsx
      ModuleStackRail.tsx
      StatusBar.tsx
    config/
      bluetooth.ts
      moduleRegistry.ts
    hooks/
      useBleLamp.ts
    types/
      solx.ts
      web-bluetooth.d.ts
    utils/
      lampMessages.ts
    App.tsx
    App.css
    main.tsx
    pwa.ts
  .github/workflows/deploy.yml
```

## Module Registry

The app is intentionally modular. Add future modules in `src/config/moduleRegistry.ts` with:

- `type` from ESP32 JSON
- display label
- model filename
- physical height
- top and bottom radii for fallback rendering
- active/passive lighting capability
- default brightness/color

Unknown future module types still render with a generated fallback and attempt to load `public/models/<lowercase_type>.glb`.

## Bluetooth UUID Config

Edit `src/config/bluetooth.ts` when firmware UUIDs are finalized:

```ts
export const BLE_CONFIG = {
  deviceNamePrefix: 'SOL X',
  serviceUuid: '6f6c7853-0001-4f4c-5820-000000000001',
  moduleNotifyCharacteristicUuid: '6f6c7853-0002-4f4c-5820-000000000001',
  commandWriteCharacteristicUuid: '6f6c7853-0003-4f4c-5820-000000000001',
}
```

The notify characteristic should emit UTF-8 JSON. The write characteristic should accept UTF-8 JSON commands, ideally newline-delimited.

## ESP32 Payload Contract

The app expects the base to send the complete ordered stack:

```json
{
  "modules": [
    { "id": "base", "type": "SOLX_BASE", "state": "on", "brightness": 80 },
    { "id": "module_1", "type": "S02", "state": "on", "brightness": 70 },
    { "id": "module_2", "type": "DIVIDER", "state": "passive" },
    { "id": "module_3", "type": "S03", "state": "off", "brightness": 0 }
  ],
  "power": {
    "source": "battery",
    "batteryLevel": 86,
    "charging": false
  }
}
```

Rules:

- `modules` must be in physical bottom-to-top stacking order.
- Active light modules should include `state` and `brightness`.
- Passive modules like `DIVIDER` should use `state: "passive"`.
- Optional `color` may be sent later as a hex value like `"#ffe6b8"`.
- Optional `name` can be sent if the firmware stores user labels.

## Commands Sent To ESP32

The app writes JSON commands like:

```json
{ "target": "module_1", "command": "setBrightness", "value": 75 }
```

```json
{ "target": "module_1", "command": "power", "value": true }
```

Additional commands already wired:

- `setColor`
- `rename`
- `refresh`

## Local Setup

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

For phone testing on the same Wi-Fi:

```bash
npm run dev:host
```

Then open `http://<your-computer-lan-ip>:5173` on the phone.

## Build

```bash
npm run build
npm run preview
```

## GitHub Pages Deployment

This repo includes `.github/workflows/deploy.yml`.

1. Create a new GitHub repository named `sol-x-digital-twin`.
2. Push this project to the `main` branch.
3. In GitHub, go to `Settings > Pages`.
4. Set `Source` to `GitHub Actions`.
5. Push to `main` or run the workflow manually.

If you use a different repo name, update `VITE_BASE_PATH` in `.github/workflows/deploy.yml`:

```yaml
VITE_BASE_PATH: /your-repo-name/
```

Optional GitHub CLI flow:

```bash
git init
git add .
git commit -m "Build SOL X digital twin prototype"
gh repo create sol-x-digital-twin --private --source=. --remote=origin --push
```

## Installing As An App

Android:

1. Deploy to HTTPS, such as GitHub Pages.
2. Open the URL in Chrome or Edge on Android.
3. Use the browser menu and choose `Add to Home screen` or `Install app`.

iPhone:

1. Deploy to HTTPS.
2. Open the URL in Safari.
3. Tap Share.
4. Choose `Add to Home Screen`.

Bluetooth note: Web Bluetooth is experimental and not available in every browser. It needs a secure context. Chrome-family browsers on Android and desktop are the primary target for BLE testing; iOS Safari may install the PWA but generally should be treated as simulation-only unless Apple/browser support changes.

## Prototype Features

- Landing screen with Bluetooth and simulation entry points.
- Live 3D modular lamp stack.
- GLB model loading with procedural fallback modules.
- Tap/click module selection in 3D.
- Module stack rail.
- Active/passive module controls.
- Power, brightness, color placeholder, and rename commands.
- BLE connection state and logs.
- Raw JSON debug panel.
- Simulation buttons for `base`, `S01`, `S02`, `S03`, `S04`, and `DIVIDER`.
- PWA manifest, service worker, and placeholder icons.
- GitHub Pages workflow.

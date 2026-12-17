# Zen Fluid Motion

A Sine mod for Zen Browser with two independent features. Use either one on its own or turn on both. Designed alongside [Zia](https://github.com/z1n-k/zia). No edits to Zia or userChrome.css are required.

![Illustration of the connected folder background](preview.svg)

## Install

1. In Zen, open **Settings → Sine Mods**. Review [the browser script](fluid.uc.js) before enabling installation of JavaScript mods from unofficial sources in Sine.
2. Paste `techatoms7/zen-fluid-motion` into the repository field beneath the marketplace, then install.
3. Restart Zen. Keep Zia enabled. Leave the full Arc theme disabled to avoid overlapping styles.
4. Open **Sine Mods → Zen Fluid Motion → Settings** to adjust either feature. If the UI stays unchanged after restarting, use **about:support → Clear startup cache**.

## Fluid Grid Folders

Place two or more top-level folders next to each other in an expanded sidebar. A regular pin separates folder runs. A single folder, a nested folder or a run too narrow for two tiles keeps the native layout. A row with only one remaining folder also stays native.

- The default maximum is four columns. Five folders fit as 3 + 2 when there is room. Wider labels move below their icons together. Disable labels for an icon grid.
- Click a folder to expand its tabs across the row. One folder per row can be open. Opening another collapses the previous one using Zen's own collapsed state. This also applies when resizing combines two open folders into one row. Turning off the grid restores the native layout and leaves that state in place.
- The background grows from the tile, slides between tiles, and retracts on close. The panel uses the current folder or theme color. A collapsed grid folder hides its contents, including any active-tab preview.
- Set column count, minimum width, gap, icon size, tile height, labels, tint, corner radius and three timings. Numeric fields accept plain numbers without units. Blank or invalid entries use defaults. Enter 0 for instant transitions.

| Control | Default |
| --- | --- |
| Minimum tile width / gap | 65 px / 6 px |
| Icon / base height | 26 px / 46 px |
| Radius / tint | 12 px / 21% |
| Expand / collapse / switch | 430 / 340 / 370 ms |

## Icon and tab motion

Original implementation inspired by [Arc 2.0](https://github.com/YashjitPal/Arc-2.0). The effects use separate CSS scale, translate and rotate properties to preserve existing transforms. There is no dependency on Arc.

Toggle regular tabs, pins, Essentials, toolbar icons, navigation, folders, workspaces, close buttons, press feedback and spring easing separately. The master motion switch leaves grid expansion alone. For subtler motion try 101% tab size, 106% icon size and 160 ms. System reduced motion applies to both features by default.

## Compatibility and testing

Version 0.1.0 is an experimental first release. It uses Zen's internal folder markup and Zia's icon selectors. The script keeps original tab and folder nodes in place. No network requests, telemetry or external libraries. Changes to Zen or Zia may affect the layout.

Run `node test.cjs` for dependency-free geometry and simulated sidebar checks. Live rendering, tab drag targets, workspace switching and third-party animations still need testing inside Zen. For native drag targets or if a row renders incorrectly, disable **Fluid Grid Folders**. You can leave motion on. To remove both features, disable the mod in Sine and restart Zen.

# Zia Enhancer

Version **0.2.8** for [Zen Browser](https://zen-browser.app/) and [Zia](https://github.com/z1n-k/zia). Previously called Zen Fluid Motion. The repository has been renamed. The Sine mod ID stays the same for upgrades.

Essentials and collapsed grid folders grow gently on hover. Zia handles unloaded tab colors. Essential icons keep their original colors during motion. Collapsed folder icons still fade into color on hover. The open folder stays attached to its panel. The two hover switches are independent. Tab hover size controls tile growth (103% by default, capped at 104%). Icon hover size controls the icon separately. Tile transitions take 1.35 times the motion duration (270 ms by default) with no spring overshoot.

![Zia Enhancer folder illustration](preview.svg)

**Match Essentials dimensions and spacing** is on by default. The grid uses visible Essentials to set its columns, height, gaps and corner radius. A short final row keeps the same tile width. With only one visible Essential the grid matches its height and uses adaptive columns. Without Essentials it uses the Zia height or 41 px. The icon, name and chevron form one horizontally and vertically centered group. Long names truncate within the group. In stacked mode the icon sits above the centered name and chevron. Adjust the space below neighboring tiles from 0 to 16 px without breaking the connection to the open folder.

## Install or update

1. Open **Zen Settings → Sine Mods**. If you have Zen Fluid Motion, check for updates and confirm version 0.2.8. Install only one copy.
2. For a new install, review [the browser script](fluid.uc.js) and [styles](chrome.css). Sine requires permission to load JavaScript from unofficial sources. Use the repository field under the marketplace and enter `techatoms7/Zia-Enhancer`.
3. Restart Zen fully. Keep Zia enabled and the full Arc theme disabled. In **Zia Enhancer → Settings**, choose the features you want.
4. If you already import the two custom styles in userChrome.css, remove or comment out those imports when enabling the built-in equivalents. The toggles cannot turn off separate copies.

### Restart troubleshooting

The script waits for the browser window and the tab strip before starting, ignores child document unloads, and rechecks settings and folder geometry as the session restores. Re-enabling the mod replaces the previous instance. If an older copy is still cached, use **about:support → Clear startup cache** once. A healthy start adds `zfm-options` and `zfm-motion` to the browser window root. If neither appears, check the Sine script permission and Browser Console for errors mentioning fluid.uc.js.

## Browser appearance

| Option | Default | Behavior |
| --- | --- | --- |
| Arc-style buttons | On | Zen's built-in arrows and reload glyph replace Zia's custom navigation layers. The stop action remains native. |
| Menu animation | On | Scale to 115% on hover. |
| Application menu button icon | Three dots | Choose three dots, Zen rings, orbit, compass, sparkle, four squares, menu lines, vertical dots, hexagon or heart. Existing three-ring button users keep their selection. The logo inside the menu has been removed. |
| Navigation left, menu right | Off | Applies only to single-toolbar mode with the sidebar on the right. |
| Compact captions | Off | Windows main window, outside compact mode. Uses 20 px controls and 12 px glyphs. |
| Arc sidebar tint | Off | 25% tint outside compact and private modes. Zen shares this surface with the page margins. |

Navigation uses the active motion values from [Arc 2.0](https://github.com/YashjitPal/Arc-2.0/blob/main/modules/chrome/icons.css). The arrows move 2 px and rebound 1 px. Reload turns 25° and rebounds 10°. Navigation and menu duration defaults to 500 ms. Existing custom values take precedence. Disable navigation motion separately from the icon styling.

## Fluid Grid Folders

Adjacent top-level folders in an expanded sidebar form balanced rows. One folder, a nested folder, or a run too narrow for two tiles keeps Zen's layout. On tiles narrower than 90 px, labels can stack under icons. You can also force stacked labels. Native tab and folder nodes remain in place.

Opening a folder unfolds a connected full-width panel. Only one folder per row can be expanded. When rows merge the extra folders collapse. A collapsed grid folder hides its contents, including the active-tab preview. Disable **Fluid Grid Folders** to restore native layout.

- **Icon color** defaults to monochrome. Turn on folder colors to use Zia's swatches. Standalone custom icons use their silhouette in the chosen color.
- **Neutral labels** and **Hide the folder ×** work independently of the grid. The latter preserves the unload button.
- **Grid background** follows Zia's Essentials surface, open or closed. Enable the optional color tint for expanded folders. The script limits tint against a light or dark base and chooses matching foreground colors. Colored website icons retain their artwork and get a contrasting shadow.
- **Manual sizing** supports 20–74 px height. Turn off matching to use it. Defaults are four columns, 65 px minimum width, 6 px tile gap, 5 px below neighboring tiles, 26 px icons, 41 px height and 12 px corners.
- **Timing** defaults to 430 ms opening, 340 ms closing and 370 ms switching. Enter plain numbers without units.

## Other motion

Tab hover and press animate the background while the close button stays in place. The X has no hover or press animation.

Regular tabs, pins, Essentials, toolbar icons, navigation, folders, workspaces, press feedback and spring easing have separate switches. System reduced motion covers both effects and grid expansion by default.

## Verification

Run `node test.cjs` for settings, startup, cleanup, contrast, geometry, interruption and layout simulations. No external packages, telemetry or remote code loading. These tests do not reproduce the entire Zen browser. For a live smoke test, restart with two adjacent folders, open each, resize the sidebar, switch workspaces and check navigation before toggling the mod. Native drag targets and styling can vary with Zen and Zia releases.

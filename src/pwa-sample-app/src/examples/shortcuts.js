// The OS creates the menu from manifest.json when the app is installed.
// These links let you preview the destinations in an ordinary tab.
/** @param {{shortcuts: {name: string, url: string, icons: {src: string}[]}[]}} manifest */
export function shortcutLinks(manifest) {
  return manifest.shortcuts.map(({ name, url, icons }) => ({ name, url, icon: icons[0]?.src }));
}

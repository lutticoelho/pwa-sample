export function copyText(text) {
  return navigator.clipboard.writeText(text);
}

export function pasteText() {
  return navigator.clipboard.readText();
}

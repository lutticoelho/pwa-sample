export function toggleFullscreen(element) {
  return document.fullscreenElement === element
    ? document.exitFullscreen()
    : element.requestFullscreen();
}

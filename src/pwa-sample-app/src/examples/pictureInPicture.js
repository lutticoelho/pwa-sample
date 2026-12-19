export function floating(video) {
  return document.pictureInPictureElement === video ||
    video.webkitPresentationMode === 'picture-in-picture';
}

// Call from a click after the video metadata has loaded.
export async function toggleWindow(video) {
  if (document.pictureInPictureElement === video) {
    return document.exitPictureInPicture();
  }
  if (video.webkitPresentationMode === 'picture-in-picture') {
    return video.webkitSetPresentationMode('inline');
  }
  if (document.pictureInPictureEnabled && video.requestPictureInPicture &&
      document.exitPictureInPicture) {
    return video.requestPictureInPicture();
  }
  // Some versions of Safari expose presentation modes instead.
  if (!video.webkitSetPresentationMode) throw new Error('Picture-in-picture unavailable');
  video.webkitSetPresentationMode('picture-in-picture');
}

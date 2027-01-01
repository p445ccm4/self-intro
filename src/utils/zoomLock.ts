/**
 * Installs app-wide listeners that prevent multi-touch pinch zoom and
 * Safari/WebKit gesture zoom without interfering with single-finger swipes.
 */
export function installZoomLock(target: Document = document): () => void {
  const preventGesture = (event: Event) => {
    event.preventDefault();
  };

  const preventMultiTouchMove = (event: TouchEvent) => {
    if (event.touches.length > 1) {
      event.preventDefault();
    }
  };

  target.addEventListener('gesturestart', preventGesture, { passive: false });
  target.addEventListener('gesturechange', preventGesture, { passive: false });
  target.addEventListener('touchmove', preventMultiTouchMove, { passive: false });

  return () => {
    target.removeEventListener('gesturestart', preventGesture);
    target.removeEventListener('gesturechange', preventGesture);
    target.removeEventListener('touchmove', preventMultiTouchMove);
  };
}

/** Starting volume (0..1) of every post video player, web and native. */
export const INITIAL_VOLUME = 0.5;

/**
 * Callback ref for a web <video>: start it at INITIAL_VOLUME. There is no
 * HTML attribute for volume, only the DOM property. A module-level function
 * keeps one identity, so React calls it once per element, not every render
 * (which would undo the viewer's own volume change).
 */
export function startAtInitialVolume(el: HTMLVideoElement | null): void {
  if (el) el.volume = INITIAL_VOLUME;
}

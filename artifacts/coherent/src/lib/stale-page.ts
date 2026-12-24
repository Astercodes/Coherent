const KEY = "coherent:reloaded-at";
const WAIT = 10_000;

/**
 * Each deployment replaces the files of the one before. A page opened earlier
 * then asks for a screen's file that is gone, so load the new version instead.
 * It does so at most once every ten seconds, in case the file is really broken.
 */
export function reloadWhenStale() {
  window.addEventListener("vite:preloadError", () => {
    if (!navigator.onLine) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY)) < WAIT) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // Without storage, nothing would stop a reload loop.
    }
    window.location.reload();
  });
}

/** The browser remembers a file that failed to load, so only a reload can fetch it again. */
export const isMissingFile = (error: unknown) =>
  error instanceof Error && /dynamically imported module|importing a module script|unable to preload/i.test(error.message);

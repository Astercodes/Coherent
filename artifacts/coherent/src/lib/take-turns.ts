let started = false;

/**
 * Sends API requests one at a time. While no database is connected, each copy of
 * the server keeps its own data, and Vercel adds copies when requests overlap.
 * One at a time, a visitor stays on one copy, so what they save is still there.
 * The news saves nothing and has a server of its own, so it neither waits nor holds others up.
 */
export function takeTurns() {
  if (started) return;
  started = true;
  const send = window.fetch.bind(window);
  let last: Promise<unknown> = Promise.resolve();

  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/") || url.pathname.startsWith("/api/news/")) return send(input, init);
    const response = last.then(() => send(input, init));
    last = response.catch(() => undefined);
    return response;
  };
}

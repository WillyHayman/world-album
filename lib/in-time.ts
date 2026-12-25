/**
 * Stops waiting for an answer after a while, so people get a message instead of an endless spinner. The work may
 * still finish on the server, so only use it for requests that are safe to repeat.
 */
export function inTime<T>(work: Promise<T>, ms = 10_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Took too long")), ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

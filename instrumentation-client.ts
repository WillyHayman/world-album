/** Tells us when a page breaks for somebody: what went wrong and on which page, never for whom. */
let left = 3;
function report(error: unknown) {
  if (left-- <= 0 || !(error instanceof Error)) return;
  const body = JSON.stringify({
    message: `${error.name}: ${error.message}`.slice(0, 500),
    where: (error.stack ?? "").slice(0, 1000),
    page: location.pathname.slice(0, 200),
  });
  fetch("/api/problem", { method: "POST", body, keepalive: true }).catch(() => {});
}
addEventListener("error", (event) => report(event.error));
addEventListener("unhandledrejection", (event) => report(event.reason));

export function getNavigationTarget(destination: "archive" | "favorites") {
  const links = document.querySelectorAll<HTMLAnchorElement>(`[data-nav-target="${destination}"]`)
  return Array.from(links).find((link) => link.getClientRects().length > 0)
}

/** The game server's WebSocket URL: same host as the page, path /game (nginx or Vite proxies it). */
export function gameUrl(location: Pick<Location, "protocol" | "host">): string {
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${location.host}/game`;
}

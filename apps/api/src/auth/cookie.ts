/** The login cookie, as agreed in #40. The game server reads the same name. */
export const sessionCookie = "session";

/** The value of cookie `name` in a Cookie header ("a=1; session=eyJ..."), or undefined. */
export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      const value = part.slice(eq + 1).trim();
      return value === "" ? undefined : value;
    }
  }
  return undefined;
}

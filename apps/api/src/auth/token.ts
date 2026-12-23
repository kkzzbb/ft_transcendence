import { jwtVerify, SignJWT } from "jose";

/** login token belongs to the payload agreed in #40 (`sub` and `username`). */
export interface SessionUser {
  id: string;
  username: string;
}

/** How long a login lasts: 7 days. The cookie uses the same value. */
export const sessionSeconds = 7 * 24 * 60 * 60;

const key = (secret: string) => new TextEncoder().encode(secret);

/** Makes a signed token (HS256) for `user`, valid for `sessionSeconds` from `now`. */
export function createToken(user: SessionUser, secret: string, now = new Date()): Promise<string> {
  return new SignJWT({ username: user.username })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt(now)
    .setExpirationTime(new Date(now.getTime() + sessionSeconds * 1000))
    .sign(key(secret));
}

/** The user in `token`, or undefined if it is forged, changed, expired or malformed. */
export async function verifyToken(
  token: string,
  secret: string,
  now = new Date(),
): Promise<SessionUser | undefined> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"],
      currentDate: now,
    });
    if (typeof payload.sub !== "string" || typeof payload.username !== "string") return undefined;
    return { id: payload.sub, username: payload.username };
  } catch {
    return undefined;
  }
}

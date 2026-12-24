import argon2 from "argon2";

/** Hashes a password with Argon2id. The result holds the salt and settings; store it whole. */
export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

/** True when 'password' matches 'hash'. False, never an error, for a wrong or broken hash. */
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

import { chessEndReasonSchema, chessResultSchema } from "@transcendence/game-protocol";
import { z } from "zod";

/** GET /api/health */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  /** Whether the API can reach the database right now. */
  db: z.enum(["up", "down"]),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

/** A username: 3-20 letters, digits, '_' or '-' */
const usernameSchema = z
  .string()
  .min(3)
  .max(20)
  .regex(/^[a-zA-Z0-9_-]+$/);

/** A password as typed by the user. Capped so a huge one cannot slow the server down. */
const passwordSchema = z.string().min(8).max(128);

/** POST /api/auth/signup */
export const signupRequestSchema = z.object({
  username: usernameSchema,
  email: z.email(),
  password: passwordSchema,
});
export type SignupRequest = z.infer<typeof signupRequestSchema>;

/** POST /api/auth/login: 'login' is a username or an email */
export const loginRequestSchema = z.object({
  login: z.string().min(1).max(254),
  password: z.string().min(1),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

/** A user as the API returns it (GET /api/users/me, signup, login) */
export const userSchema = z.object({
  id: z.uuid(),
  username: z.string(),
  email: z.email(),
  createdAt: z.iso.datetime(),
});
export type User = z.infer<typeof userSchema>;

/** POST /internal/matches: a finished game, sent by the game server (never by a browser) */
export const saveMatchRequestSchema = z.object({
  /** Made by the game server, so sending the same game twice does not save it twice. */
  id: z.uuid(),
  whiteId: z.uuid(),
  blackId: z.uuid(),
  result: chessResultSchema,
  reason: chessEndReasonSchema,
  /** Time control: starting clock and bonus per move, in milliseconds */
  initialMs: z.int().positive(),
  incrementMs: z.int().nonnegative(),
  /** All moves as text (Portable Game Notation). May be empty: a player can resign at once. */
  pgn: z.string(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime(),
});
export type SaveMatchRequest = z.infer<typeof saveMatchRequestSchema>;

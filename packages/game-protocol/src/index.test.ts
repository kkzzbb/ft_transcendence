import { describe, expect, it } from "vitest";
import {
  encodeServerMessage,
  inputMessage,
  parseClientMessage,
  parseServerMessage,
  sandboxInputSchema,
  sandboxStateSchema,
} from "./index.ts";

describe("parseServerMessage", () => {
  it("parses each message the server sends", () => {
    expect(parseServerMessage('{"type":"welcome","player":1}')).toEqual({
      type: "welcome",
      player: 1,
    });
    expect(parseServerMessage('{"type":"state","tick":3,"state":{"a":1}}')).toEqual({
      type: "state",
      tick: 3,
      state: { a: 1 },
    });
    expect(parseServerMessage('{"type":"error","message":"no"}')).toEqual({
      type: "error",
      message: "no",
    });
  });

  it("returns undefined for anything else", () => {
    expect(parseServerMessage("not json")).toBeUndefined();
    expect(parseServerMessage('{"type":"dance"}')).toBeUndefined();
    expect(parseServerMessage('{"type":"welcome","player":0}')).toBeUndefined();
    expect(parseServerMessage(new ArrayBuffer(1))).toBeUndefined();
  });
});

describe("inputMessage", () => {
  it("wraps the data the way the server expects", () => {
    expect(JSON.parse(inputMessage({ x: 1, y: 0 }))).toEqual({
      type: "input",
      data: { x: 1, y: 0 },
    });
  });
});

describe("parseClientMessage", () => {
  it("parses an input message", () => {
    expect(parseClientMessage(inputMessage({ x: 1 }))).toEqual({ type: "input", data: { x: 1 } });
  });

  it("returns undefined for anything else", () => {
    for (const raw of ["not json", "[1,2]", '{"type":3}', '{"type":"dance"}', 42]) {
      expect(parseClientMessage(raw)).toBeUndefined();
    }
  });
});

describe("encodeServerMessage", () => {
  it("round-trips through parseServerMessage", () => {
    const message = { type: "state", tick: 2, state: { a: 1 } } as const;
    expect(parseServerMessage(encodeServerMessage(message))).toEqual(message);
  });
});

describe("sandboxInputSchema", () => {
  it("rejects directions out of range or not finite", () => {
    expect(sandboxInputSchema.safeParse({ x: 2, y: 0 }).success).toBe(false);
    expect(sandboxInputSchema.safeParse({ x: Infinity, y: 0 }).success).toBe(false);
    expect(sandboxInputSchema.safeParse({ x: Number.NaN, y: 0 }).success).toBe(false);
  });
});

describe("sandboxStateSchema", () => {
  it("accepts what the Sandbox sends", () => {
    const state = { width: 800, height: 600, players: [{ id: 1, x: 400, y: 300 }] };
    expect(sandboxStateSchema.parse(state)).toEqual(state);
  });
});

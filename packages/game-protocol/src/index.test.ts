import { describe, expect, it } from "vitest";
import { inputMessage, parseServerMessage, sandboxStateSchema } from "./index.ts";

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

describe("sandboxStateSchema", () => {
  it("accepts what the C++ Sandbox sends", () => {
    const state = { width: 800, height: 600, players: [{ id: 1, x: 400, y: 300 }] };
    expect(sandboxStateSchema.parse(state)).toEqual(state);
  });
});

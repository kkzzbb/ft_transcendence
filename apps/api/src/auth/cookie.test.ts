import { describe, expect, it } from "vitest";
import { readCookie } from "./cookie.ts";

describe("readCookie", () => {
  it("finds one cookie among several", () => {
    expect(readCookie("theme=dark; session=eyJabc; lang=fi", "session")).toBe("eyJabc");
  });

  it("is undefined without a header or without that cookie", () => {
    expect(readCookie(undefined, "session")).toBeUndefined();
    expect(readCookie("theme=dark", "session")).toBeUndefined();
  });

  it("is undefined for an empty value (what logout leaves behind)", () => {
    expect(readCookie("session=", "session")).toBeUndefined();
  });

  it("does not mix up a cookie whose name only starts the same", () => {
    expect(readCookie("session_old=x", "session")).toBeUndefined();
  });

  it("keeps an = inside the value", () => {
    expect(readCookie("session=a=b", "session")).toBe("a=b");
  });
});

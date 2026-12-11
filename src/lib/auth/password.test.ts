import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./session";

describe("Auth Password Hashing", () => {
  it("hashes passwords with unique salts and verifies correctly", () => {
    const h1 = hashPassword("Sandikuat123");
    const h2 = hashPassword("Sandikuat123");
    expect(h1).not.toBe(h2);
    expect(verifyPassword("Sandikuat123", h1)).toBe(true);
    expect(verifyPassword("Salah123", h1)).toBe(false);
    expect(verifyPassword("Sandikuat123", "invalid-format")).toBe(false);
  });
});

import { describe, it, expect } from "vitest";
import { accountName, initials } from "@/features/profile/account";

describe("initials", () => {
  it("uses the first and last name", () => {
    expect(initials("Jane Doe", null)).toBe("JD");
    expect(initials("Jane Middle Doe", null)).toBe("JD");
  });

  it("uses the first two letters of a single name", () => {
    expect(initials("Jane", null)).toBe("JA");
  });

  it("falls back to the email, then a placeholder", () => {
    expect(initials(null, "jane@example.com")).toBe("JA");
    expect(initials("  ", "  ")).toBe("?");
  });
});

describe("accountName", () => {
  it("prefers the display name", () => {
    expect(
      accountName({
        uid: "user-1",
        displayName: "Jane Doe",
        email: "jane@example.com",
        photoURL: null,
      }),
    ).toBe("Jane Doe");
  });

  it("falls back to the email", () => {
    expect(
      accountName({
        uid: "user-1",
        displayName: null,
        email: "jane@example.com",
        photoURL: null,
      }),
    ).toBe("jane@example.com");
  });

  it("falls back to a generic label", () => {
    expect(accountName(null)).toBe("Account");
    expect(
      accountName({
        uid: "user-1",
        displayName: "  ",
        email: "  ",
        photoURL: null,
      }),
    ).toBe("Account");
  });
});

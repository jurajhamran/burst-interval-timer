import { describe, expect, it } from "vitest";
import {
  DELETE_ACCOUNT_CONFIRMATION,
  accountDeletionErrorMessage,
  isDeleteConfirmationValid,
} from "@/features/auth/deleteAccountConfirmation";

describe("isDeleteConfirmationValid", () => {
  it("accepts the phrase regardless of case and surrounding whitespace", () => {
    expect(isDeleteConfirmationValid(DELETE_ACCOUNT_CONFIRMATION)).toBe(true);
    expect(isDeleteConfirmationValid("  Delete Everything  ")).toBe(true);
  });

  it("rejects partial or different phrases", () => {
    expect(isDeleteConfirmationValid("")).toBe(false);
    expect(isDeleteConfirmationValid("delete")).toBe(false);
    expect(isDeleteConfirmationValid("delete all")).toBe(false);
  });
});

describe("accountDeletionErrorMessage", () => {
  it("maps known Firebase errors", () => {
    expect(
      accountDeletionErrorMessage({ code: "auth/network-request-failed" }),
    ).toMatch(/Network error/);
    expect(accountDeletionErrorMessage({ code: "auth/popup-blocked" })).toMatch(
      /blocked the confirmation popup/,
    );
    expect(
      accountDeletionErrorMessage({ code: "auth/popup-closed-by-user" }),
    ).toMatch(/cancelled/);
  });

  it("falls back for unknown errors", () => {
    expect(accountDeletionErrorMessage("boom")).toBe(
      "Couldn't delete your account. Please try again.",
    );
  });
});

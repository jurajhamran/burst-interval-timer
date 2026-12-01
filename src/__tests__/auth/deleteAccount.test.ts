import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getFirebaseClient: vi.fn(),
  startSync: vi.fn(),
  stopSync: vi.fn(),
  deleteAllUserData: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock("@/features/auth/firebaseClient", () => ({
  getFirebaseClient: mocks.getFirebaseClient,
}));

vi.mock("@/features/sync/engine", () => ({
  startSync: mocks.startSync,
  stopSync: mocks.stopSync,
}));

vi.mock("@/features/sync/firestore", () => ({
  deleteAllUserData: mocks.deleteAllUserData,
}));

vi.mock("firebase/auth", () => ({
  GoogleAuthProvider: vi.fn(),
  reauthenticateWithPopup: mocks.reauthenticateWithPopup,
  deleteUser: mocks.deleteUser,
}));

import { deleteAccount } from "@/features/auth/deleteAccount";

const user = { uid: "user-1" };
const db = { name: "db" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getFirebaseClient.mockResolvedValue({
    auth: { currentUser: user },
    db,
  });
  mocks.reauthenticateWithPopup.mockResolvedValue({ user });
  mocks.stopSync.mockResolvedValue(undefined);
  mocks.deleteAllUserData.mockResolvedValue(undefined);
  mocks.deleteUser.mockResolvedValue(undefined);
});

describe("deleteAccount", () => {
  it("reauthenticates, stops sync, wipes cloud data, then deletes the user", async () => {
    await deleteAccount();

    expect(mocks.reauthenticateWithPopup).toHaveBeenCalledWith(
      user,
      expect.anything(),
    );
    expect(mocks.stopSync).toHaveBeenCalled();
    expect(mocks.deleteAllUserData).toHaveBeenCalledWith(db, "user-1");
    expect(mocks.deleteUser).toHaveBeenCalledWith(user);

    const order = (mock: typeof mocks.stopSync) =>
      mock.mock.invocationCallOrder[0];
    expect(order(mocks.reauthenticateWithPopup)).toBeLessThan(
      order(mocks.stopSync),
    );
    expect(order(mocks.stopSync)).toBeLessThan(
      order(mocks.deleteAllUserData),
    );
    expect(order(mocks.deleteAllUserData)).toBeLessThan(
      order(mocks.deleteUser),
    );
  });

  it("aborts before touching data when reauthentication fails", async () => {
    mocks.reauthenticateWithPopup.mockRejectedValue({
      code: "auth/popup-closed-by-user",
    });

    await expect(deleteAccount()).rejects.toEqual({
      code: "auth/popup-closed-by-user",
    });
    expect(mocks.stopSync).not.toHaveBeenCalled();
    expect(mocks.deleteAllUserData).not.toHaveBeenCalled();
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("restarts sync when cloud data deletion fails", async () => {
    mocks.deleteAllUserData.mockRejectedValue(new Error("firestore down"));

    await expect(deleteAccount()).rejects.toThrow("firestore down");
    expect(mocks.startSync).toHaveBeenCalledWith("user-1");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("restarts sync when the auth user cannot be deleted", async () => {
    mocks.deleteUser.mockRejectedValue(new Error("network"));

    await expect(deleteAccount()).rejects.toThrow("network");
    expect(mocks.deleteAllUserData).toHaveBeenCalledWith(db, "user-1");
    expect(mocks.startSync).toHaveBeenCalledWith("user-1");
  });

  it("rejects when nobody is signed in", async () => {
    mocks.getFirebaseClient.mockResolvedValue({
      auth: { currentUser: null },
      db,
    });

    await expect(deleteAccount()).rejects.toThrow("No signed-in account");
    expect(mocks.reauthenticateWithPopup).not.toHaveBeenCalled();
  });
});

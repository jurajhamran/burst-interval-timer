import { test, expect } from "@playwright/test";
import { encodeWorkout } from "../src/features/workouts/share";
import { shareableWorkout } from "./fixtures/workouts";
import { seedWorkouts } from "./support/seed";

function shareToken(): string {
  const token = encodeWorkout(shareableWorkout);
  if (!token) throw new Error("expected the share fixture to be encodable");
  return token;
}

test.describe("workout sharing", () => {
  test("copies a link from the workout card", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await seedWorkouts(page, [shareableWorkout]);
    await page.goto("/#/");

    await page
      .getByRole("button", {
        name: `Share ${shareableWorkout.name}`,
        exact: true,
      })
      .click();

    const link = page.getByLabel("Share link");
    await expect(link).toBeVisible();
    const value = await link.inputValue();
    expect(value).toContain("#/import?d=");
    expect(value).toContain(shareToken());

    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Link copied")).toBeVisible();

    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe(value);
  });

  test("imports a shared workout", async ({ page }) => {
    await page.goto(`/#/import?d=${shareToken()}`);

    await expect(
      page.getByRole("heading", { name: "Import workout" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: shareableWorkout.name }),
    ).toBeVisible();
    await expect(page.getByText("Shoulder Rolls 🌊")).toBeVisible();

    await page.getByRole("button", { name: "Add to library" }).click();

    await expect(page).toHaveURL(/#\/$/);
    await expect(
      page.getByRole("heading", { name: shareableWorkout.name }),
    ).toBeVisible();
  });

  test("does not add the same workout twice", async ({ page }) => {
    await seedWorkouts(page, [shareableWorkout]);
    await page.goto(`/#/import?d=${shareToken()}`);

    await page.getByRole("button", { name: "Add to library" }).click();

    await expect(
      page.getByText("This workout is already in your library"),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: shareableWorkout.name }),
    ).toHaveCount(1);
  });

  test("adds a copy when the name is already taken", async ({ page }) => {
    const existing = {
      ...shareableWorkout,
      id: "e2e-existing",
      items: shareableWorkout.items.map((item) => ({
        ...item,
        label: item.type === "work" ? "Neck Rolls" : "Rest",
      })),
    };
    await seedWorkouts(page, [existing]);
    await page.goto(`/#/import?d=${shareToken()}`);

    await page.getByRole("button", { name: "Add to library" }).click();

    await expect(
      page.getByRole("heading", { name: `${shareableWorkout.name} (copy)` }),
    ).toBeVisible();
  });

  test("shows an error for an invalid link", async ({ page }) => {
    await page.goto("/#/import?d=not-a-valid-token");

    await expect(
      page.getByRole("heading", { name: "Couldn't import workout" }),
    ).toBeVisible();
    await expect(
      page.getByText("This link is invalid or incomplete."),
    ).toBeVisible();

    await page.getByRole("link", { name: "Back to workouts" }).click();
    await expect(page).toHaveURL(/#\/$/);
  });
});

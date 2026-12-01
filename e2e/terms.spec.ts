import { test, expect } from "@playwright/test";

test.describe("terms", () => {
  test("opens from settings and returns with the back link", async ({
    page,
  }) => {
    await page.goto("/#/settings");

    await page.getByRole("link", { name: /Terms of Service/ }).click();

    await expect(page).toHaveURL(/#\/terms$/);
    await expect(
      page.getByRole("heading", { name: "Terms of Service", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Not medical advice")).toBeVisible();

    await page.getByRole("link", { name: "Back to settings" }).click();
    await expect(
      page.getByRole("heading", { name: "Settings", level: 1 }),
    ).toBeVisible();
  });

  test("privacy page links to the terms", async ({ page }) => {
    await page.goto("/#/privacy");

    await page.getByRole("link", { name: "Terms of Service" }).click();

    await expect(page).toHaveURL(/#\/terms$/);
    await expect(
      page.getByRole("heading", { name: "Terms of Service", level: 1 }),
    ).toBeVisible();
  });
});

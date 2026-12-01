import { test, expect } from "@playwright/test";

test.describe("privacy", () => {
  test("opens from settings and returns with the back link", async ({
    page,
  }) => {
    await page.goto("/#/settings");

    await page.getByRole("link", { name: /Privacy policy/ }).click();

    await expect(page).toHaveURL(/#\/privacy$/);
    await expect(
      page.getByRole("heading", { name: "Privacy", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("The short version")).toBeVisible();

    await page.getByRole("link", { name: "Back to settings" }).click();
    await expect(
      page.getByRole("heading", { name: "Settings", level: 1 }),
    ).toBeVisible();
  });
});

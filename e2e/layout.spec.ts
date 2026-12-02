import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 600 } });

test.describe("layout", () => {
  test("scrolls the document with a sticky navigation bar", async ({ page }) => {
    await page.goto("/#/profile");

    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 300));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    const navBox = await nav.boundingBox();
    expect(navBox).not.toBeNull();
    expect(navBox!.y + navBox!.height).toBeCloseTo(600, 0);
  });

  test("resets the window scroll when switching tabs", async ({ page }) => {
    await page.goto("/#/profile");
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.getByRole("link", { name: "Settings" }).click();

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
});

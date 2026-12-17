import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.describe("settings", () => {
  test("countdown beeps toggle persists after reload", async ({ page }) => {
    await page.goto("/#/settings");

    const toggle = page.getByRole("switch", { name: "Countdown beeps" });
    await expect(toggle).toHaveAttribute("aria-checked", "true");

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");

    await page.reload();
    await expect(
      page.getByRole("switch", { name: "Countdown beeps" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  test("units toggle persists after reload", async ({ page }) => {
    await page.goto("/#/settings");

    await expect(
      page.getByRole("button", { name: "Metric (kg / cm)" }),
    ).toHaveAttribute("aria-pressed", "true");

    const imperial = page.getByRole("button", {
      name: "Imperial (lb / ft)",
    });
    await imperial.click();
    await expect(imperial).toHaveAttribute("aria-pressed", "true");

    await page.reload();
    await expect(
      page.getByRole("button", { name: "Imperial (lb / ft)" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("shows a backup reminder when never backed up", async ({ page }) => {
    await page.goto("/#/settings");

    await expect(page.getByText("Never backed up")).toBeVisible();
    await expect(
      page.getByText(/Export a backup to keep them safe/i),
    ).toBeVisible();
  });

  test("exporting a backup updates the last backup date", async ({ page }) => {
    await page.goto("/#/settings");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(
      /^tabata-backup-\d{4}-\d{2}-\d{2}\.json$/,
    );
    const path = await download.path();
    expect(path).not.toBeNull();
    const backup = JSON.parse(await readFile(path!, "utf8"));
    expect(backup.app).toBe("tabata-timer");
    expect(backup.version).toBe(2);
    expect(Array.isArray(backup.workouts)).toBe(true);
    expect(Array.isArray(backup.history)).toBe(true);
    expect(Array.isArray(backup.measurements)).toBe(true);
    expect(Array.isArray(backup.lifetime)).toBe(true);
    expect(backup.profile).toMatchObject({ units: "metric" });
    expect(backup.settings).toMatchObject({
      soundEnabled: true,
      countdownSoundEnabled: true,
      volume: 0.8,
      vibrationEnabled: true,
      confettiEnabled: true,
    });
    expect(backup.settings.lastBackupAt).toBeUndefined();
    await expect(page.getByText("Last backup: Today")).toBeVisible();
    await expect(
      page.getByText(/Export a backup to keep them safe/i),
    ).toHaveCount(0);
    await expect(page.getByText("Backup exported")).toBeVisible();
  });
});

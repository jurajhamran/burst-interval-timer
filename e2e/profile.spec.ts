import { test, expect } from "@playwright/test";
import { historyEntries } from "./fixtures/history";
import { seedHistory } from "./support/seed";

async function suppressSignInPrompt(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    localStorage.setItem("tabata-signin-prompt-at", String(Date.now()));
  });
}

test.describe("profile", () => {
  test("replaces history in the navigation and redirects /history", async ({
    page,
  }) => {
    await page.goto("/#/profile");

    await expect(
      page.getByRole("link", { name: "Profile", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Workouts", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Settings", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "History" })).toHaveCount(0);

    await page.goto("/#/history");
    await expect(page).toHaveURL(/#\/profile/);
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  });

  test("shows a local account and keeps cloud sign-in disabled without config", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await expect(page.getByText("Local account")).toBeVisible();
    await expect(
      page.getByText("Your workouts and history stay on this device."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sign in with Google" }),
    ).toBeDisabled();
    await expect(
      page.getByText("Cloud sync isn't configured in this build."),
    ).toBeVisible();
  });

  test("shows stats and session history without signing in", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await seedHistory(page, historyEntries);
    await page.goto("/#/profile");

    const snapshot = page.getByTestId("training-snapshot");
    await expect(snapshot).toBeVisible();
    await expect(snapshot).toContainText("Sessions");
    await expect(snapshot).toContainText("Total time");
    await expect(snapshot).toContainText("Day streak");

    await expect(
      page.getByRole("region", { name: "Training volume" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Time by workout" }),
    ).toBeVisible();

    await page.getByRole("tab", { name: "Sessions" }).click();
    await expect(page.getByTestId("session-entry")).toHaveCount(2);
    await expect(
      page.getByTestId("session-entry").filter({ hasText: "Core Burner" }),
    ).toBeVisible();
  });

  test("switches between the training overview and sessions", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await seedHistory(page, historyEntries);
    await page.goto("/#/profile");

    await expect(page.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "data-active",
      "",
    );
    await expect(
      page.getByRole("region", { name: "Training volume" }),
    ).toBeVisible();

    await page.getByRole("tab", { name: "Sessions" }).click();
    await expect(page.getByTestId("session-entry")).toHaveCount(2);
    await expect(
      page.getByRole("region", { name: "Training volume" }),
    ).toHaveCount(0);

    await page.getByRole("tab", { name: "Overview" }).click();
    await expect(
      page.getByRole("region", { name: "Training volume" }),
    ).toBeVisible();
  });

  test("saves body details and restores them after reload", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Height").fill("180");
    await page.getByLabel("Gender").click();
    await page.getByRole("option", { name: "Male", exact: true }).click();
    await page.getByLabel("Age").fill("30");
    await page.getByRole("button", { name: "Save body details" }).click();

    await expect(page.getByText("Body details updated")).toBeVisible();
    const details = page.getByRole("button", { name: /Body details/ });
    await expect(details).toContainText("180 cm · Male · 30 yrs");

    await page.reload();

    await expect(details).toContainText("180 cm · Male · 30 yrs");
    await expect(page.getByLabel("Height")).toHaveCount(0);

    await details.click();
    await expect(page.getByLabel("Height")).toHaveValue("180");
    await expect(page.getByLabel("Age")).toHaveValue("30");
    await expect(page.getByLabel("Gender")).toContainText("Male");

    await details.click();
    await expect(page.getByLabel("Height")).toHaveCount(0);
  });

  test("validates body details", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Age").fill("5");
    await page.getByRole("button", { name: "Save body details" }).click();

    await expect(page.getByText("Age must be at least 13")).toBeVisible();
  });

  test("updates a single daily weight entry", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("75.5");
    await page.getByRole("button", { name: "Save weight" }).click();

    await expect(page.getByText("Weight saved")).toBeVisible();
    await expect(page.getByTestId("weight-entry")).toHaveCount(1);
    await expect(page.getByText("75.5 kg").first()).toBeVisible();

    await page.getByLabel("Weight (kg)").fill("76");
    await page.getByRole("button", { name: "Save weight" }).click();

    await expect(page.getByTestId("weight-entry")).toHaveCount(1);
    await expect(page.getByText("76.0 kg").first()).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("weight-entry")).toHaveCount(1);
    await expect(page.getByText("76.0 kg").first()).toBeVisible();
  });

  test("picks a weight date from the calendar", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Date").click();
    const dayLabel = await page.evaluate(() =>
      new Date(Date.now() - 86_400_000).toLocaleDateString(),
    );
    await page.locator(`[data-day="${dayLabel}"]`).click();

    await page.getByLabel("Weight (kg)").fill("74");
    await page.getByRole("button", { name: "Save weight" }).click();

    await expect(page.getByTestId("weight-entry")).toHaveCount(1);
    const expected = await page.evaluate(() =>
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(Date.now() - 86_400_000)),
    );
    await expect(page.getByLabel("Date")).toHaveText(expected);
  });

  test("edits and deletes a weight entry from the list", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("75");
    await page.getByRole("button", { name: "Save weight" }).click();

    await page.getByRole("button", { name: /^Edit weight for / }).click();
    await expect(page.getByLabel("Weight (kg)")).toHaveValue("75");

    await page.getByLabel("Weight (kg)").fill("80");
    await page.getByRole("button", { name: "Save weight" }).click();
    await expect(page.getByText("80.0 kg").first()).toBeVisible();

    await page.getByRole("button", { name: /^Delete weight for / }).click();
    await expect(page.getByTestId("weight-entry")).toHaveCount(0);
  });

  test("switches weight display to imperial", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("75");
    await page.getByRole("button", { name: "Save weight" }).click();
    await page.getByRole("button", { name: "Imperial (lb / ft)" }).click();

    await expect(page.getByLabel("Weight (lb)")).toBeVisible();
    await expect(page.getByText("165.3 lb").first()).toBeVisible();
  });
});

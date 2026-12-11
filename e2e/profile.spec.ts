import { test, expect } from "@playwright/test";
import { historyEntries, historyFull } from "./fixtures/history";
import { seedHistory, seedMeasurements } from "./support/seed";

const day = 86_400_000;

const weightEntries = Array.from({ length: 6 }, (_, index) => {
  const date = new Date(Date.now() - index * day);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(date.getDate()).padStart(2, "0");
  return {
    date: `${date.getFullYear()}-${month}-${dayOfMonth}`,
    weightKg: 75 + index * 0.5,
    updatedAt: 0,
  };
});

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
    await expect(page.getByText("Google", { exact: true })).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Account details" }),
    ).toHaveCount(0);
  });

  test("opens account details directly and returns to profile", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile/details");

    await expect(page).toHaveURL(/#\/profile\/details/);
    await expect(
      page.getByRole("heading", { name: "Account details" }),
    ).toBeVisible();
    await expect(page.getByText("Local account")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Profile", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("button", { name: "Delete account" }),
    ).toHaveCount(0);

    await page.getByRole("link", { name: "Back to profile" }).click();
    await expect(page).toHaveURL(/#\/profile$/);
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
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

  test("keeps the sessions tab at the overview height and scrolls it", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await seedHistory(page, historyFull);
    await page.goto("/#/profile");

    const overview = page.getByTestId("training-overview");
    await expect(overview).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Time by workout" }),
    ).toBeVisible();
    await expect
      .poll(async () => (await overview.boundingBox())?.height ?? 0)
      .toBeGreaterThan(400);
    await page.waitForTimeout(100);

    const overviewBox = await overview.boundingBox();

    await page.getByRole("tab", { name: "Sessions" }).click();
    const sessions = page.getByTestId("sessions-scroll");
    await expect(sessions).toBeVisible();

    const sessionsBox = await sessions.boundingBox();
    expect(sessionsBox!.height).toBeCloseTo(overviewBox!.height, 0);

    const metrics = await sessions.evaluate((element) => ({
      overflowY: getComputedStyle(element).overflowY,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
    }));
    expect(metrics.overflowY).toBe("auto");
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

    await sessions.evaluate((element) => {
      element.scrollTop = 120;
    });
    await expect
      .poll(() => sessions.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
  });

  test("saves weight with one decimal place", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("76,6");
    await expect(page.getByLabel("Weight (kg)")).toHaveValue("76.6");

    await page.getByRole("button", { name: "Save weight" }).click();
    await expect(page.getByText("76.6 kg").first()).toBeVisible();
    await expect(page.getByTestId("recent-weight-entry")).toHaveCount(1);
  });

  test("colors weight change against the selected goal", async ({ page }) => {
    await suppressSignInPrompt(page);
    await seedMeasurements(page, weightEntries);
    await page.goto("/#/profile");

    const delta = page.getByTestId("weight-delta");
    await expect(delta).toBeVisible();
    await expect(delta).toHaveAttribute("data-tone", "neutral");
    await expect(delta).toHaveAttribute("data-direction", "down");

    const goal = page.getByRole("combobox", { name: "Goal" });
    await expect(goal).toContainText("Set goal");

    await goal.click();
    await page.getByRole("option", { name: /^Cutting/ }).click();
    await expect(delta).toHaveAttribute("data-tone", "positive");
    await expect(delta).toContainText("on track");

    await goal.click();
    await page.getByRole("option", { name: /^Bulking/ }).click();
    await expect(delta).toHaveAttribute("data-tone", "negative");
    await expect(delta).toContainText("off track");

    await goal.click();
    await page.getByRole("option", { name: /^Maintaining/ }).click();
    await expect(delta).toHaveAttribute("data-tone", "neutral");

    await page.reload();
    await expect(page.getByRole("combobox", { name: "Goal" })).toContainText(
      "Maintaining",
    );
    await expect(page.getByTestId("weight-delta")).toHaveAttribute(
      "data-tone",
      "neutral",
    );
  });

  test("sets a target weight and tracks progress toward it", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("80");
    await page.getByRole("button", { name: "Save weight" }).click();

    const target = page.getByTestId("target-weight");
    await expect(target).toContainText("Set target weight");

    await page.getByRole("combobox", { name: "Goal" }).click();
    await page.getByRole("option", { name: /^Cutting/ }).click();

    await target.click();
    await page.getByLabel("Target (kg)").fill("75");
    await page.getByRole("button", { name: "Save target" }).click();

    await expect(target).toContainText("Target 75.0 kg");
    await expect(target).toContainText("5.0 kg to go");

    await page.getByLabel("Weight (kg)").fill("74.8");
    await page.getByRole("button", { name: "Save weight" }).click();
    await expect(target).toContainText("Goal reached");

    await page.reload();
    await expect(page.getByTestId("target-weight")).toContainText(
      "Target 75.0 kg",
    );

    await page.getByTestId("target-weight").click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.getByTestId("target-weight")).toContainText(
      "Set target weight",
    );
  });

  test("shows the target weight in the selected units", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("80");
    await page.getByRole("button", { name: "Save weight" }).click();
    await page.getByTestId("target-weight").click();
    await page.getByLabel("Target (kg)").fill("75");
    await page.getByRole("button", { name: "Save target" }).click();

    await page.goto("/#/settings");
    await page.getByRole("button", { name: "Imperial (lb / ft)" }).click();

    await page.goto("/#/profile");
    const target = page.getByTestId("target-weight");
    await expect(target).toContainText("Target 165.3 lb");
    await expect(target).toContainText("11.0 lb to go");
  });

  test("keeps lifetime totals after history is cleared", async ({ page }) => {
    await suppressSignInPrompt(page);
    await seedHistory(page, historyEntries);
    await page.goto("/#/profile");

    const sessions = page.getByTestId("lifetime-sessions");
    const time = page.getByTestId("lifetime-time");
    await expect(sessions).toHaveText("2");
    await expect(time).toHaveText("21:00");

    await page.getByRole("tab", { name: "Sessions" }).click();
    await page.getByRole("button", { name: "Clear history" }).click();
    await page.getByRole("button", { name: "Clear", exact: true }).click();

    await expect(sessions).toHaveText("2");
    await expect(time).toHaveText("21:00");

    await page.reload();
    await expect(page.getByTestId("lifetime-sessions")).toHaveText("2");
    await expect(page.getByTestId("lifetime-time")).toHaveText("21:00");
  });

  test("shows BMI only when height and weight are available", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await expect(
      page.getByText(/weigh yourself at the same time each day/i),
    ).toBeVisible();

    await page.getByLabel("Weight (kg)").fill("75");
    await page.getByRole("button", { name: "Save weight" }).click();
    await expect(page.getByTestId("bmi-indicator")).toHaveCount(0);

    await page.getByLabel("Height").fill("180");
    await page.getByRole("button", { name: "Save body details" }).click();

    const bmi = page.getByTestId("bmi-indicator");
    await expect(bmi).toBeVisible();
    await expect(bmi).toContainText("23.1");
    await expect(bmi).toContainText("Healthy");
  });

  test("shows five recent entries and opens all measurements", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await seedMeasurements(page, weightEntries);
    await page.goto("/#/profile");

    await expect(
      page.getByRole("heading", { name: "Weight trend" }),
    ).toBeVisible();
    await expect(page.getByText("6 entries", { exact: true })).toBeVisible();

    await expect(page.getByTestId("recent-weight-entry")).toHaveCount(5);
    await expect(
      page.getByRole("button", { name: /^Edit weight for / }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^Delete weight for / }),
    ).toHaveCount(0);

    await page.getByRole("link", { name: "Show all" }).click();
    await expect(page).toHaveURL(/#\/profile\/measurements/);
    await expect(
      page.getByRole("heading", { name: "Measurements" }),
    ).toBeVisible();
    await expect(page.getByTestId("weight-entry")).toHaveCount(6);
    await expect(
      page.getByRole("link", { name: "Profile", exact: true }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("saves body details and restores them after reload", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Height").fill("180");
    await page.getByLabel("Gender").click();
    await page.getByRole("option", { name: "Male", exact: true }).click();
    const dateOfBirth = `${new Date().getFullYear() - 30}-01-01`;
    await page.getByLabel("Date of birth").fill(dateOfBirth);
    await expect(page.getByText("30 years old")).toBeVisible();
    await page.getByRole("button", { name: "Save body details" }).click();

    await expect(page.getByText("Body details updated")).toBeVisible();
    await expect(page.getByLabel("Height")).toHaveCount(0);
    const details = page.getByRole("button", { name: /Body details/ });
    await expect(details).toContainText("180 cm · Male · 30 yrs");

    await page.reload();

    await expect(details).toContainText("180 cm · Male · 30 yrs");
    await expect(page.getByLabel("Height")).toHaveCount(0);

    await details.click();
    await expect(page.getByLabel("Height")).toHaveValue("180");
    await expect(page.getByLabel("Date of birth")).toHaveValue(dateOfBirth);
    await expect(page.getByLabel("Gender")).toContainText("Male");

    await details.click();
    await expect(page.getByLabel("Height")).toHaveCount(0);
  });

  test("validates body details", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page
      .getByLabel("Date of birth")
      .fill(`${new Date().getFullYear() - 10}-01-01`);
    await page.getByRole("button", { name: "Save body details" }).click();

    await expect(page.getByText("You must be at least 13 years old.")).toBeVisible();
  });

  test("updates a single daily weight entry", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("75.5");
    await page.getByRole("button", { name: "Save weight" }).click();

    await expect(page.getByText("Weight saved")).toBeVisible();
    await expect(page.getByTestId("recent-weight-entry")).toHaveCount(1);
    await expect(page.getByText("75.5 kg").first()).toBeVisible();

    await page.getByLabel("Weight (kg)").fill("76");
    await page.getByRole("button", { name: "Save weight" }).click();

    await expect(page.getByTestId("recent-weight-entry")).toHaveCount(1);
    await expect(page.getByText("76.0 kg").first()).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("recent-weight-entry")).toHaveCount(1);
    await expect(page.getByText("76.0 kg").first()).toBeVisible();
  });

  test("picks a weight date from the calendar", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Date", { exact: true }).click();
    const dayLabel = await page.evaluate(() =>
      new Date(Date.now() - 86_400_000).toLocaleDateString(),
    );
    await page.locator(`[data-day="${dayLabel}"]`).click();

    await page.getByLabel("Weight (kg)").fill("74");
    await page.getByRole("button", { name: "Save weight" }).click();

    await expect(page.getByTestId("recent-weight-entry")).toHaveCount(1);
    const expected = await page.evaluate(() =>
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(Date.now() - 86_400_000)),
    );
    await expect(page.getByLabel("Date", { exact: true })).toHaveText(expected);
  });

  test("edits and deletes a weight entry from measurements", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("75");
    await page.getByRole("button", { name: "Save weight" }).click();
    await page.getByRole("link", { name: "Show all" }).click();

    await expect(page.getByTestId("weight-entry")).toHaveCount(1);
    await page.getByRole("button", { name: /^Edit weight for / }).click();

    const editInput = page.getByLabel(/^Weight for /);
    await expect(editInput).toHaveValue("75");
    await expect(editInput).toBeFocused();
    await editInput.fill("80");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText("Weight updated")).toBeVisible();
    await expect(page.getByTestId("weight-entry")).toContainText("80.0 kg");

    await page.getByRole("button", { name: /^Delete weight for / }).click();
    await expect(page.getByText("Delete this weight entry?")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByTestId("weight-entry")).toHaveCount(1);

    await page.getByRole("button", { name: /^Delete weight for / }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByTestId("weight-entry")).toHaveCount(0);
    await expect(page.getByText("No weight entries yet.")).toBeVisible();
  });

  test("opens measurements directly and returns to profile", async ({
    page,
  }) => {
    await suppressSignInPrompt(page);
    await seedMeasurements(page, weightEntries);
    await page.goto("/#/profile/measurements");

    await expect(
      page.getByRole("heading", { name: "Measurements" }),
    ).toBeVisible();
    await expect(page.getByText("Total: 6")).toBeVisible();
    await expect(page.getByTestId("weight-entry")).toHaveCount(6);

    await page.getByRole("link", { name: "Back to profile" }).click();
    await expect(page).toHaveURL(/#\/profile$/);
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  });

  test("switches weight display to imperial", async ({ page }) => {
    await suppressSignInPrompt(page);
    await page.goto("/#/profile");

    await page.getByLabel("Weight (kg)").fill("75");
    await page.getByRole("button", { name: "Save weight" }).click();

    await page.goto("/#/settings");
    await page.getByRole("button", { name: "Imperial (lb / ft)" }).click();

    await page.goto("/#/profile");
    await expect(page.getByLabel("Weight (lb)")).toBeVisible();
    await expect(page.getByText("165.3 lb").first()).toBeVisible();
  });
});

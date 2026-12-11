import { test, expect } from "@playwright/test";
test("renders real minimal and official components without external requests", async ({ page }) => {
  const external: string[] = [];
  const errors: string[] = [];
  await page.route("**/*", async route => {
    if (!route.request().url().startsWith("http://127.0.0.1:4173/")) {
      external.push(route.request().url()); await route.abort();
    } else await route.continue();
  });
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Hello, OpenUI" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Preview" }).getByText("Rendered by the official runtime.", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await page.getByLabel("OpenUI Lang").fill('root = Stack([Title("Edited fixture")])');
  await expect(page.getByRole("heading", { name: "Edited fixture" })).toBeVisible();
  await page.getByRole("button", { name: "Official library" }).click();
  await expect(page.getByRole("region", { name: "Preview" }).getByText("Official library works", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Preview" }).getByText("This is a trusted fixed fixture.", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await page.screenshot({ path: "test-results/m1-official.png", fullPage: true });
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test("replays an incremental forward reference and retains the first rendered heading", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Replay stream" }).click();
  const preview = page.getByRole("region", { name: "Preview" });
  const title = preview.getByRole("heading", { name: "Streaming title" });
  await expect(title).toBeVisible();
  await expect(preview.getByText("Streaming body", { exact: true })).toHaveCount(0);
  await title.evaluate(el => el.setAttribute("data-retained", "yes"));
  await page.getByRole("button", { name: "Append chunk" }).click();
  await expect(preview.getByText("Streaming body", { exact: true })).toBeVisible();
  await expect(title).toHaveAttribute("data-retained", "yes");
  await page.getByRole("button", { name: "Finish stream" }).click();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await expect(title).toHaveAttribute("data-retained", "yes");
});

test("official local controls update dependent values, preserve state and reset without external requests", async ({ page }) => {
  const external: string[] = [];
  const errors: string[] = [];
  await page.route("**/*", async route => {
    if (!route.request().url().startsWith("http://127.0.0.1:4173/")) {
      external.push(route.request().url()); await route.abort();
    } else await route.continue();
  });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Interaction fixture" }).click();
  const preview = page.getByRole("region", { name: "Preview" });
  await expect(preview.getByText("Count: 3", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Increment", exact: true }).click();
  await expect(preview.getByText("Count: 4", { exact: true })).toBeVisible();
  await preview.getByRole("slider", { name: "Volume" }).press("End");
  await expect(preview.getByText("Volume: 100", { exact: true })).toBeVisible();
  await preview.getByRole("checkbox", { name: "Implement", exact: true }).click();
  await expect(preview.getByText("Completed: 2 / 3", { exact: true })).toBeVisible();
  const editor = page.getByLabel("OpenUI Lang");
  const code = await editor.inputValue();
  await editor.fill(code.replace("completedReadout, reset])", "completedReadout, reset, extra])") + '\nextra = Text("Additional content")\n');
  await expect(preview.getByText("Additional content", { exact: true })).toBeVisible();
  await expect(preview.getByText("Count: 4", { exact: true })).toBeVisible();
  await expect(preview.getByText("Volume: 100", { exact: true })).toBeVisible();
  await expect(preview.getByText("Completed: 2 / 3", { exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/m4-interaction.png", fullPage: true });
  await preview.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(preview.getByText("Count: 3", { exact: true })).toBeVisible();
  await expect(preview.getByText("Volume: 40", { exact: true })).toBeVisible();
  await expect(preview.getByText("Completed: 1 / 3", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

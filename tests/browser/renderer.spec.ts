import { test, expect } from "@playwright/test";
test("renders real native and official components without external requests", async ({ page }) => {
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
  await page.getByLabel("OpenUI Lang").fill('root = Col([Title("Edited fixture")])');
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

import { readFileSync } from "node:fs";
const fixture = (name: string) => readFileSync(new URL("../../fixtures/" + name + ".oui", import.meta.url), "utf8");
test("renders official layout, chart, table and computed metrics", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("native-dashboard"));
  await expect(preview.getByRole("heading", { name: "48", exact: true })).toBeVisible();
  await expect(preview.getByRole("table")).toBeVisible();
  await expect(preview.getByText("Mar", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await page.screenshot({ path: "test-results/native-dashboard.png", fullPage: true });
});

test("filters a native task board and keeps the table and count in sync", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("native-task-board"));
  const table = preview.getByRole("table");
  await expect(preview.getByText("Showing 3 tasks", { exact: true })).toBeVisible();
  await expect(table.getByText("Export preview", { exact: true })).toBeVisible();
  await preview.getByRole("radio", { name: "Blocked", exact: true }).click();
  await expect(preview.getByText("Showing 2 tasks", { exact: true })).toBeVisible();
  await expect(table.getByText("Review color", { exact: true })).toBeVisible();
  await expect(table.getByText("Polish subtitles", { exact: true })).toBeVisible();
  await expect(table.getByText("Export preview", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/native-task-board-filtered.png" });
});

test("reactive SVG draws with official geometry and does not fetch a resource", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", async route => {
    if (!route.request().url().startsWith("http://127.0.0.1:4173/")) {
      external.push(route.request().url()); await route.abort();
    } else await route.continue();
  });
  await page.goto("/");
  await page.getByLabel("OpenUI Lang").fill(fixture("native-svg"));
  const preview = page.getByRole("region", { name: "Preview" });
  const diagram = preview.getByRole("img", { name: "Motion diagram" });
  await expect(diagram.locator("circle")).toHaveAttribute("cx", "20");
  await preview.getByRole("slider", { name: "Position" }).press("End");
  await expect(diagram.locator("circle")).toHaveAttribute("cx", "100");
  await expect(diagram.locator("path")).toHaveCount(1);
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await page.screenshot({ path: "test-results/native-svg.png", fullPage: true });
  expect(external).toEqual([]);
});

test("falls back for oversized render work and rejects oversized local actions", async ({ page }) => {
  await page.goto("/");
  const source = page.getByLabel("OpenUI Lang");
  const preview = page.getByRole("region", { name: "Preview" });
  await source.fill("root = Col(@Each(rows, i, Col(@Each(rows, j, Text(i + j)))))\nrows = @Range(0, 40)");
  await expect(preview.getByLabel("Source fallback")).toContainText("@Each");

  await source.fill([
    'root = Col([Text("Size " + @Count($items)), Button("Grow", @Set($items, @Range(0, 513))), Button("Set small", @Set($items, [1, 2]))])',
    '$items = [0]',
  ].join("\n"));
  await expect(preview.getByText("Size 1", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Grow" }).click();
  await expect(preview.getByRole("status")).toContainText("exceeded the OpenUI evaluation budget");
  await expect(preview.getByText("Size 1", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Set small" }).click();
  await expect(preview.getByText("Size 2", { exact: true })).toBeVisible();
});

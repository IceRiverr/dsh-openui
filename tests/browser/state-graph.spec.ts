import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const fixture = (name: string) => readFileSync(new URL("../../fixtures/" + name + ".oui", import.meta.url), "utf8");

test("StateGraph lays out nodes and re-highlights from state without coordinates", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("state-graph"));
  await expect(preview.getByRole("img", { name: "State machine graph" })).toBeVisible();
  await expect(preview.getByText("当前状态：Idle", { exact: true })).toBeVisible();
  await expect(preview.locator('circle[data-active="true"]')).toHaveCount(1);
  await preview.getByRole("button", { name: "奔跑" }).click();
  await expect(preview.getByText("当前状态：Run", { exact: true })).toBeVisible();
  await expect(preview.locator('circle[data-active="true"]')).toHaveCount(1);
  await preview.getByRole("checkbox", { name: "显示全部连线" }).click();
  await expect(preview.getByRole("checkbox", { name: "显示全部连线" })).toBeChecked();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/state-graph.png" });
  expect(errors).toEqual([]);
});


import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const fixture = (name: string) => readFileSync(new URL("../../fixtures/" + name + ".oui", import.meta.url), "utf8");
const consoleErrors = (page: import("@playwright/test").Page) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) errors.push(message.text());
  });
  return errors;
};

test("turnstile fsm interacts, records history and resets", async ({ page }) => {
  const errors = consoleErrors(page);
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("fsm-turnstile"));
  await expect(preview.getByText("当前状态：Locked", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "投币 Coin" }).click();
  await expect(preview.getByText("当前状态：Unlocked", { exact: true })).toBeVisible();
  await expect(preview.getByText("Locked → Coin → Unlocked", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "推动 Push" }).click();
  await expect(preview.getByText("Unlocked → Push → Locked", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "重置" }).click();
  await expect(preview.getByText("当前状态：Locked", { exact: true })).toBeVisible();
  await expect(preview.getByText("还没有事件", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/fsm-turnstile.png" });
  expect(errors).toEqual([]);
});

test("state explosion updates metrics, chart and table from sliders", async ({ page }) => {
  const errors = consoleErrors(page);
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("fsm-explosion"));
  await expect(preview.getByRole("heading", { name: "72", exact: true })).toBeVisible();
  await expect(preview.getByText("4 × 3 × 3 × 2", { exact: true })).toBeVisible();
  await preview.getByRole("slider", { name: "移动状态" }).focus();
  await preview.getByRole("slider", { name: "移动状态" }).press("End");
  await expect(preview.getByRole("heading", { name: "180", exact: true })).toBeVisible();
  await expect(preview.getByText("10 × 3 × 3 × 2", { exact: true })).toBeVisible();
  await expect(preview.locator("svg")).toHaveCount(1);
  await expect(preview.getByRole("table")).toBeVisible();
  await preview.getByRole("button", { name: "重置参数" }).click();
  await expect(preview.getByRole("heading", { name: "72", exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/fsm-explosion.png" });
  expect(errors).toEqual([]);
});

test("character fsm guards illegal transitions and resets", async ({ page }) => {
  const errors = consoleErrors(page);
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("fsm-character"));
  await expect(preview.getByText("当前状态：Idle", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "移动" }).click();
  await expect(preview.getByText("当前状态：Run", { exact: true })).toBeVisible();
  await expect(preview.getByText("Idle → Move → Run", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "攻击" }).click();
  await expect(preview.getByText("Run → Attack → Attack", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "致命伤害" }).click();
  await expect(preview.getByText("当前状态：Dead", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "移动" }).click();
  await expect(preview.getByText("Dead → Move → Dead", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "重置" }).click();
  await expect(preview.getByText("当前状态：Idle", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/fsm-character.png" });
  expect(errors).toEqual([]);
});

test("svg state graph reacts to local state", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("fsm-graph"));
  await expect(preview.getByRole("img", { name: "闸机状态图" })).toBeVisible();
  await expect(preview.getByText("当前状态：Idle", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "奔跑" }).click();
  await expect(preview.getByText("当前状态：Run", { exact: true })).toBeVisible();
  await preview.getByRole("checkbox", { name: "显示全部连线" }).click();
  await expect(preview.getByRole("checkbox", { name: "显示全部连线" })).not.toBeChecked();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/fsm-graph.png" });
});

test("conditional component selection and text newlines work locally", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill('root = Col([Text($show ? "VISIBLE" : "HIDDEN"), toggle, Text("line1\\nline2")])\n$show = true\ntoggle = Button("Toggle", @Set($show, !$show))');
  await expect(preview.getByText("VISIBLE", { exact: true })).toBeVisible();
  const whiteSpace = await preview.getByText(/line1\s+line2/).evaluate(element => getComputedStyle(element).whiteSpace);
  expect(whiteSpace).toBe("pre-line");
  await preview.getByRole("button", { name: "Toggle" }).click();
  await expect(preview.getByText("HIDDEN", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Toggle" }).click();
  await expect(preview.getByText("VISIBLE", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
});

test("shows what the official-docs dialect renders in our catalog", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(String.raw`root = Card([title, description, nodes, status, controls, history])
title = TextContent("有限状态机实验", "large-heavy")
description = TextContent("投币解锁闸机，推动已解锁的闸机后重新锁定。")
$state = "Locked"
$history = ""
nodes = Stack([locked, arrow, unlocked], "row")
locked = TextContent($state == "Locked" ? "● Locked" : "○ Locked")
arrow = TextContent("⇄")
unlocked = TextContent($state == "Unlocked" ? "● Unlocked" : "○ Unlocked")
status = TextContent("当前状态：" + $state, "large-heavy")
controls = Buttons([coin, push, reset], "row")
coin = Button("投币 Coin", Action([@Set($history, $history + $state + " → Coin → Unlocked\n"), @Set($state, "Unlocked")]), "primary")
push = Button("推动 Push", Action([@Set($history, $history + $state + " → Push → Locked\n"), @Set($state, "Locked")]), "primary")
reset = Button("重置", @Reset($state, $history), "secondary")
history = TextContent($history == "" ? "等待输入事件" : $history)`);
  await expect(page.getByText("Diagnostics: 6 errors")).toBeVisible();
  await expect(preview.getByRole("heading", { name: "有限状态机实验" })).toHaveCount(0);
  await preview.screenshot({ path: "test-results/fsm-official-program.png" });
});

test("character graph fsm enables only the events valid in the current state", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill(fixture("fsm-character-graph"));
  await expect(preview.getByRole("heading", { name: "Character FSM" })).toBeVisible();
  await expect(preview.getByRole("img", { name: "角色行为状态图" })).toBeVisible();
  await expect(preview.getByRole("heading", { name: "Idle", exact: true })).toBeVisible();
  await expect(preview.getByRole("button", { name: "移动" })).toBeEnabled();
  await expect(preview.getByRole("button", { name: "停止" })).toBeDisabled();
  await expect(preview.getByRole("button", { name: "动作结束" })).toBeDisabled();
  await preview.screenshot({ path: "test-results/fsm-character-graph-default.png" });
  await preview.getByRole("button", { name: "移动" }).click();
  await expect(preview.getByRole("heading", { name: "Run", exact: true })).toBeVisible();
  await expect(preview.getByRole("button", { name: "停止" })).toBeEnabled();
  await expect(preview.getByRole("button", { name: "移动" })).toBeDisabled();
  await expect(preview.getByText("Idle → Move → Run", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "攻击" }).click();
  await expect(preview.getByRole("heading", { name: "Attack", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "受击" }).click();
  await expect(preview.getByRole("heading", { name: "Hit", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "动作结束" }).click();
  await expect(preview.getByRole("heading", { name: "Idle", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "致命伤害" }).click();
  await expect(preview.getByRole("heading", { name: "Dead", exact: true })).toBeVisible();
  for (const name of ["移动", "停止", "攻击", "受击", "动作结束", "致命伤害"])
    await expect(preview.getByRole("button", { name })).toBeDisabled();
  await preview.getByRole("checkbox", { name: "显示全部状态间转换连线" }).click();
  await expect(preview.getByRole("checkbox", { name: "显示全部状态间转换连线" })).toBeChecked();
  await preview.getByRole("button", { name: "重置" }).click();
  await expect(preview.getByRole("heading", { name: "Idle", exact: true })).toBeVisible();
  await expect(preview.getByText("等待输入事件。", { exact: true })).toBeVisible();
  await expect(page.getByText("Diagnostics: 0 errors")).toBeVisible();
  await preview.screenshot({ path: "test-results/fsm-character-graph.png" });
});

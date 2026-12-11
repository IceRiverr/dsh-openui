import { test, expect } from "@playwright/test";

test("surfaces and dismisses dropped-component diagnostics", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  const editor = page.getByLabel("OpenUI Lang");
  await editor.fill('root = Card([TextContent("x")])');
  const notice = preview.getByRole("region", { name: "Interface diagnostics" });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("This interface is incomplete.");
  await expect(notice).toContainText("TextContent");
  await expect(notice).toContainText("1 component could not be recognized");
  await preview.screenshot({ path: "test-results/diagnostics.png" });
  await notice.getByRole("button", { name: "Dismiss interface diagnostics" }).click();
  await expect(notice).toHaveCount(0);
  await editor.fill('root = Card([Title("Clean")])');
  await expect(preview.getByRole("heading", { name: "Clean" })).toBeVisible();
  await editor.fill('root = Card([TextContent("y")])');
  await expect(preview.getByRole("region", { name: "Interface diagnostics" })).toBeVisible();
});

test("surfaces non-component parser issues without naming a component", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("region", { name: "Preview" });
  await page.getByLabel("OpenUI Lang").fill('root = Col([List(["x"], "timeline")])');
  const notice = preview.getByRole("region", { name: "Interface diagnostics" });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("OpenUI reported 1 issue.");
  await expect(notice).toContainText("type-mismatch");
});


import { expect, test } from "@playwright/test";

test("default blocks are visible", async ({ page }) => {
  await page.goto("localhost:3000");

  await expect(
    page.getByRole("heading", { level: 1, name: /^Good / }),
  ).toBeVisible();
  // Nothing played or liked yet: these sections are left out.
  await expect(
    page.getByRole("heading", { name: "Recently Play" }),
  ).not.toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Recent favorites" }),
  ).not.toBeVisible();
  await expect(
    page.getByRole("list", { name: "Moods" }).getByRole("listitem"),
  ).toHaveCount(10);
  await expect(
    page.getByRole("list", { name: "Genres" }).getByRole("listitem"),
  ).toHaveCount(12);
});

test("all genres are listed and can be filtered", async ({ page }) => {
  await page.goto("localhost:3000/genres");

  await expect(page.getByRole("listitem")).toHaveCount(113);
  await page.getByRole("searchbox", { name: "Filter" }).fill("hip hop");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("link", { name: "Hip-hop" }).click();
  await expect(page).toHaveURL(/\/search\?q=Hip-hop/);
});

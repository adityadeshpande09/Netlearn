import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("echo mode shows reply headers, return TTL, return route and reset", async ({
  page,
}) => {
  await page.goto("/labs/packet-journey");
  await page.getByLabel("Journey mode", { exact: true }).selectOption("echo");
  await expect(
    page.getByText("Round trip succeeds:", { exact: false }),
  ).toBeVisible();
  await page.locator(".simulation-timeline button").last().click();
  const inspector = page.getByRole("region", {
    name: "Packet inspector",
    exact: true,
  });
  await expect(inspector).toContainText("Return path · Echo reply");
  await expect(inspector.locator('[data-field="Type"]')).toContainText(
    "0 · Echo reply",
  );
  await expect(inspector.locator('[data-field="Source IP"]')).toContainText(
    "10.0.0.20",
  );
  await expect(
    inspector.locator('[data-field="Destination IP"]'),
  ).toContainText("192.168.1.10");
  await expect(inspector.locator('[data-field="TTL"]')).toContainText("63");
  await page
    .getByLabel("Inspect a device", { exact: true })
    .selectOption("router-r1");
  await expect(page.getByLabel("Lookup destination IPv4")).toHaveValue(
    "192.168.1.10",
  );
  await page
    .getByRole("button", { name: "Reset simulation", exact: true })
    .click();
  await expect(inspector).toContainText("Outward path · Echo request");
  await page
    .getByLabel("Journey mode", { exact: true })
    .selectOption("request");
  await page.locator(".simulation-timeline button").last().click();
  await expect(page.locator(".event-explanation")).toContainText(
    "Packet delivered to PC-B",
  );
});

test("missing return route lab requires the reply, supports retries and is accessible", async ({
  page,
}) => {
  await page.goto("/labs/troubleshooting");
  await page.getByLabel("Choose an exercise").selectOption("return-route");
  await expect(
    page.getByText("Request delivered, but the echo reply cannot return.", {
      exact: false,
    }),
  ).toBeVisible();
  await page
    .getByRole("radio", { name: "Raise the starting TTL to 128", exact: true })
    .check();
  await page.getByRole("button", { name: "Test repair", exact: true }).click();
  await expect(page.locator(".guided-feedback")).toContainText(
    "delivery still stopped",
  );
  await page
    .getByRole("radio", { name: "Set PC-B’s gateway to 10.0.0.1", exact: true })
    .check();
  await page.getByRole("button", { name: "Test repair", exact: true }).click();
  await expect(page.locator(".guided-feedback")).toContainText(
    "round trip complete",
  );
  await page.locator(".simulation-timeline button").last().click();
  await expect(page.locator(".event-explanation")).toContainText(
    "Echo reply returned to PC-A",
  );
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page
    .getByRole("button", { name: "Reset exercise", exact: true })
    .click();
  await expect(
    page.getByText("Request delivered, but the echo reply cannot return.", {
      exact: false,
    }),
  ).toBeVisible();
});

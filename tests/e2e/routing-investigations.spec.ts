import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
const feedback = (page: Page) => page.locator(".guided-feedback");
async function open(page: Page, id: string) {
  await page.goto("/labs/troubleshooting");
  await page.getByLabel("Choose an exercise").selectOption(id);
}
async function addRoute(
  page: Page,
  network = "10.0.0.0/24",
  nextHop = "172.16.0.2",
  port = "p2",
) {
  await page
    .getByLabel("Destination network / prefix", { exact: true })
    .fill(network);
  await page.getByLabel("Next-hop IPv4 address", { exact: true }).fill(nextHop);
  await page
    .getByLabel("Outgoing interface", { exact: true })
    .selectOption(port);
  await page
    .getByRole("button", { name: "Add static route", exact: true })
    .click();
}
async function verify(page: Page, success: boolean) {
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  await expect(feedback(page)).toContainText(
    success ? "Lab complete" : "Keep investigating",
  );
}
test("destination gateway repair changes the reply path and resets cleanly", async ({
  page,
}) => {
  await open(page, "return-gateway");
  await expect(
    page.getByRole("heading", { name: "PC-B configuration", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Prefix length", { exact: true }),
  ).toBeDisabled();
  await verify(page, false);
  await page.locator(".simulation-timeline button").last().click();
  await expect(page.locator(".event-explanation")).toContainText("RETURN PATH");
  const command = page.getByRole("textbox", {
    name: "Command for PC-B",
    exact: true,
  });
  await command.fill("ip route add default via 10.0.0.1");
  await command.press("Enter");
  await expect(page.getByLabel("Default gateway", { exact: true })).toHaveValue(
    "10.0.0.1",
  );
  await verify(page, true);
  await page
    .getByRole("button", { name: "Reset exercise", exact: true })
    .click();
  await expect(page.getByLabel("Default gateway", { exact: true })).toHaveValue(
    "",
  );
  await verify(page, false);
});
test("add a missing static route, inspect both routers and reject stale verification", async ({
  page,
}) => {
  await open(page, "static-route");
  await expect(page.locator(".react-flow__node")).toHaveCount(7);
  await verify(page, false);
  await page
    .getByLabel("Destination network / prefix", { exact: true })
    .fill("bad");
  await expect(
    page.getByRole("button", { name: "Verify lab", exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Outgoing interface", { exact: true })
    .selectOption("p2");
  await page
    .getByRole("button", { name: "Add static route", exact: true })
    .click();
  await expect(page.locator(".investigation-error")).toBeVisible();
  await page
    .getByRole("button", { name: "Clear route draft", exact: true })
    .click();
  await addRoute(page);
  await verify(page, true);
  await page
    .getByRole("link", {
      name: "Inspect this router’s route selection ↓",
      exact: true,
    })
    .click();
  await expect(
    page.getByLabel("Inspect a device", { exact: true }),
  ).toHaveValue("router-r1");
  await page.locator(".simulation-timeline button").last().click();
  await expect(page.locator(".event-explanation")).toContainText(
    "Echo reply returned to PC-A",
  );
  await page
    .getByRole("button", { name: "Remove route 10.0.0.0/24", exact: true })
    .click();
  await expect(
    page.getByLabel("Destination network / prefix", { exact: true }),
  ).toBeFocused();
  await expect(feedback(page)).not.toContainText("Lab complete");
  await verify(page, false);
});
test("repair an unreachable next hop with draft protection and duplicate rejection", async ({
  page,
}) => {
  await open(page, "next-hop");
  await verify(page, false);
  await addRoute(page);
  await expect(page.locator(".investigation-error")).toContainText(
    "already exists",
  );
  await expect(
    page.getByRole("button", { name: "Remove route 10.0.0.0/24", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Clear route draft", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Remove route 10.0.0.0/24", exact: true })
    .click();
  await addRoute(page, "10.0.0.0/24", "172.16.0.2", "p1");
  await verify(page, false);
  await page
    .getByRole("button", { name: "Remove route 10.0.0.0/24", exact: true })
    .click();
  await addRoute(page);
  await verify(page, true);
  await page
    .getByRole("button", { name: "Reset exercise", exact: true })
    .click();
  await expect(page.locator(".lab-route-list").last()).toContainText(
    "172.16.0.99",
  );
  await verify(page, false);
});
test("a default route cannot override a broken more-specific route", async ({
  page,
}) => {
  await open(page, "specific-route");
  await addRoute(page, "0.0.0.0/0");
  await verify(page, false);
  await page
    .getByRole("button", { name: "Remove route 10.0.0.0/24", exact: true })
    .click();
  await verify(page, true);
  await page.getByLabel("Choose an exercise").selectOption("gateway");
  await page.getByLabel("Choose an exercise").selectOption("specific-route");
  await verify(page, false);
});
test("routing configuration is accessible in both themes and at enlarged mobile widths", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 1000 });
  await open(page, "specific-route");
  await page.getByText("Hint 1: where to look", { exact: true }).press("Enter");
  for (const theme of ["light", "dark"]) {
    if ((await page.locator("html").getAttribute("data-theme")) !== theme)
      await page
        .getByRole("button", { name: "Dark mode", exact: true })
        .click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      audit.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  }
  for (const width of [375, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

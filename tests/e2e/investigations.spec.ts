import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function command(page: Page, value: string, host = "PC-A") {
  const input = page.getByRole("textbox", {
    name: `Command for ${host}`,
    exact: true,
  });
  await input.fill(value);
  await input.press("Enter");
  return page
    .getByRole("region", { name: `${host} terminal output`, exact: true })
    .locator("pre")
    .last();
}
async function configure(page: Page, prefix: string, gateway: string) {
  await page.getByLabel("Prefix length", { exact: true }).fill(prefix);
  await page.getByLabel("Default gateway", { exact: true }).fill(gateway);
  await page
    .getByRole("button", { name: "Apply configuration", exact: true })
    .click();
}
const feedback = (page: Page) => page.locator(".guided-feedback");

test("diagnose local versus remote connectivity, repair settings and invalidate stale verification", async ({
  page,
}) => {
  await page.goto("/labs/troubleshooting");
  await expect(page.locator(".react-flow__node")).toHaveCount(6);
  await expect(await command(page, "ip route")).not.toContainText(
    "default via",
  );
  await expect(await command(page, "ping 192.168.1.20")).toContainText(
    "Round trip complete",
  );
  await expect(await command(page, "ping 10.0.0.20")).toContainText(
    "No default gateway",
  );
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  await expect(feedback(page)).toContainText("Pass: Local peer");
  await expect(feedback(page)).toContainText("Not yet: Remote PC-B");
  await configure(page, "24", "192.168.1.99");
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  await expect(feedback(page)).toContainText("Keep investigating");
  await configure(page, "24", "192.168.1.1");
  const verify = page.getByRole("button", { name: "Verify lab", exact: true });
  await verify.focus();
  await page.keyboard.press("Enter");
  await expect(feedback(page)).toContainText("Lab complete");
  await expect(page.getByText("Why this works", { exact: true })).toBeVisible();
  await page.getByLabel("Default gateway", { exact: true }).fill("garbage");
  await expect(verify).toBeDisabled();
  await page
    .getByRole("button", { name: "Apply configuration", exact: true })
    .click();
  await expect(
    page
      .getByRole("region", { name: "PC-A configuration", exact: true })
      .getByRole("alert"),
  ).toContainText("valid IPv4 gateway");
  await page
    .getByRole("button", { name: "Discard draft", exact: true })
    .click();
  await expect(page.getByLabel("Default gateway", { exact: true })).toHaveValue(
    "192.168.1.1",
  );
  await configure(page, "24", "");
  await expect(feedback(page)).not.toContainText("Lab complete");
  await expect(feedback(page)).toContainText(
    "Previous verification is cleared",
  );
  await page
    .getByRole("button", { name: "Reset exercise", exact: true })
    .click();
  await expect(feedback(page)).toContainText("Exercise reset");
  await expect(
    page.getByRole("region", { name: "PC-A terminal output", exact: true }),
  ).not.toContainText("PING");
  await expect(page.getByText(/Applied changes/)).toHaveCount(0);
});

test("a wrong subnet mask cannot pass by routing a local peer through the gateway", async ({
  page,
}) => {
  await page.goto("/labs/troubleshooting");
  await page.getByLabel("Choose an exercise").selectOption("mask");
  await expect(await command(page, "ip route")).toContainText("192.168.0.0/16");
  await expect(await command(page, "ping 192.168.0.20")).toContainText(
    "No device answers ARP",
  );
  await configure(page, "25", "192.168.1.1");
  await expect(await command(page, "ping 192.168.1.130")).toContainText(
    "Round trip complete",
  );
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  await expect(feedback(page)).toContainText("without a router");
  await expect(feedback(page)).not.toContainText("Lab complete");
  await configure(page, "24", "192.168.1.1");
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  await expect(feedback(page)).toContainText("Lab complete");
  await expect(await command(page, "ping 192.168.0.20")).toContainText(
    "Round trip complete",
  );
  await page.locator(".simulation-timeline button").last().click();
  await expect(page.locator(".event-explanation")).toContainText(
    "Echo reply returned to PC-A",
  );
  await page.getByLabel("Choose an exercise").selectOption("gateway");
  await page.getByLabel("Choose an exercise").selectOption("mask");
  await expect(page.getByLabel("Prefix length", { exact: true })).toHaveValue(
    "16",
  );
  await expect(feedback(page)).not.toContainText("Lab complete");
});

test("terminal repairs share state, protect drafts, clear stale neighbor tables and keep other hosts read-only", async ({
  page,
}) => {
  await page.goto("/labs/troubleshooting");
  await page.getByLabel("Prefix length", { exact: true }).fill("25");
  await expect(
    await command(page, "ip route add default via 192.168.1.1"),
  ).toContainText("Apply or discard");
  await page
    .getByRole("button", { name: "Discard draft", exact: true })
    .click();
  await expect(
    await command(page, "ip route add default via 192.168.1.1"),
  ).toContainText("Default route added");
  await expect(page.getByLabel("Default gateway", { exact: true })).toHaveValue(
    "192.168.1.1",
  );
  await expect(await command(page, "ping 10.0.0.20")).toContainText(
    "Round trip complete",
  );
  await expect(await command(page, "ip neigh")).toContainText(
    "192.168.1.1 dev eth0",
  );
  await configure(page, "24", "192.168.1.99");
  await expect(await command(page, "ip neigh")).toContainText(
    "ARP cache is empty",
  );
  await page
    .getByRole("combobox", { name: "Terminal host", exact: true })
    .selectOption("pc-local");
  await expect(
    await command(page, "ip route add default via 192.168.1.1", "Local peer"),
  ).toContainText("Only PC-A");
  await expect(await command(page, "ip route", "Local peer")).not.toContainText(
    "default via",
  );
  await page
    .getByRole("combobox", { name: "Terminal host", exact: true })
    .selectOption("pc-a");
  await expect(await command(page, "ip route")).toContainText(
    "default via 192.168.1.99",
  );
});

test("hands-on labs support keyboard hints, both themes, narrow layouts and enlarged text", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 1000 });
  await page.goto("/labs/troubleshooting");
  const hint = page.getByText("Hint 1: where to look", { exact: true });
  await hint.focus();
  await page.keyboard.press("Enter");
  await page
    .getByText("Hint 2: narrow it down", { exact: true })
    .press("Enter");
  await configure(page, "24", "192.168.1.1");
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  for (const colorScheme of ["light", "dark"] as const) {
    if ((await page.locator("html").getAttribute("data-theme")) !== colorScheme)
      await page
        .getByRole("button", { name: "Dark mode", exact: true })
        .click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      colorScheme,
    );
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
    await expect(
      page.getByRole("button", { name: "Verify lab", exact: true }),
    ).toBeVisible();
  }
});

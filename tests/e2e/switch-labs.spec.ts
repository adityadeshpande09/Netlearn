import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, id: string) {
  await page.goto("/labs/troubleshooting");
  await page.getByLabel("Choose an exercise").selectOption(id);
  await expect(
    page.getByRole("heading", { name: "Compare the switches" }),
  ).toBeVisible();
}
async function verify(page: Page, solved: boolean) {
  await page.getByRole("button", { name: "Verify lab", exact: true }).click();
  await expect(page.locator(".guided-feedback")).toContainText(
    solved ? "Lab complete" : "Keep investigating",
  );
}
async function apply(page: Page) {
  await page
    .getByRole("button", { name: "Apply configuration", exact: true })
    .click();
}
test("access port repair restores reachability and isolates broadcasts", async ({
  page,
}) => {
  await open(page, "access-vlan");
  await verify(page, false);
  await expect(page.locator(".guided-feedback")).toContainText(
    "Unexpected ARP delivery",
  );
  await page
    .getByText("Inspect switch commands", { exact: true })
    .press("Enter");
  await page.getByRole("button", { name: "show vlan brief" }).click();
  const output = page.getByLabel("Switch B command output");
  await expect(output).toContainText("Port 1, Port 2");
  const vlan = page.getByLabel("Access VLAN ID");
  await vlan.fill("4095");
  await apply(page);
  await expect(
    page.locator("#switch-config + form").getByRole("alert"),
  ).toContainText("4094");
  await expect(page.getByLabel("Port to edit")).toBeDisabled();
  await page.getByRole("button", { name: "Discard draft" }).click();
  await expect(vlan).toHaveValue("20");
  await vlan.fill("10");
  await apply(page);
  await expect(output).not.toContainText("Port 1, Port 2");
  await verify(page, true);
  await page.getByRole("button", { name: "Reset exercise" }).click();
  await expect(vlan).toHaveValue("20");
  await expect(page.locator(".guided-feedback")).not.toContainText(
    "Lab complete",
  );
});
test("trunk must preserve VLAN 20 and the wire inspector shows actual tags", async ({
  page,
}) => {
  await open(page, "trunk-vlans");
  await verify(page, false);
  await page.getByText("Inspect switch commands", { exact: true }).click();
  await page.getByRole("button", { name: "show interfaces trunk" }).click();
  const allowed = page.getByLabel("Allowed VLANs", { exact: true });
  await allowed.fill("10");
  await expect(page.getByRole("button", { name: "Verify lab" })).toBeDisabled();
  await apply(page);
  await verify(page, false);
  await expect(page.locator(".guided-feedback")).toContainText(
    "Not yet · VLAN 20",
  );
  await allowed.fill("20,10");
  await apply(page);
  await expect(page.getByLabel("Switch B command output")).toContainText(
    "10, 20",
  );
  await verify(page, true);
  const timeline = page.locator(".simulation-timeline button");
  await timeline.filter({ hasText: "802.1Q VLAN 10" }).first().click();
  await expect(
    page.locator('[data-field="VLAN ID"] .packet-field-value'),
  ).toHaveText("10");
  await page.getByText("Show all Ethernet fields", { exact: true }).click();
  await expect(page.locator(".ethernet-layer .packet-bytes")).toContainText(
    "81 00 00 0a 08 06",
  );
  await timeline.last().click();
  await expect(page.locator('[data-field="VLAN ID"]')).toHaveCount(0);
  await page.getByRole("button", { name: /VLAN 20 · PC-C/ }).click();
  await timeline.filter({ hasText: "802.1Q VLAN 20" }).first().click();
  await expect(
    page.locator('[data-field="VLAN ID"] .packet-field-value'),
  ).toHaveText("20");
});
test("switch interface state reaches the host and old probe results clear after a change", async ({
  page,
}) => {
  await open(page, "interface-state");
  const input = page.getByLabel("Command for PC-B");
  const output = page
    .getByRole("region", { name: "PC-B terminal output" })
    .locator("pre")
    .last();
  const run = async (command: string) => {
    await input.fill(command);
    await input.press("Enter");
  };
  await run("ip addr");
  await expect(output).toContainText("state DOWN");
  await verify(page, false);
  await page.getByLabel("Administrative state").selectOption("up");
  await apply(page);
  await run("ip addr");
  await expect(output).toContainText("state UP");
  await run("ping 192.168.10.10");
  await expect(output).toContainText("Round trip complete");
  await verify(page, true);
  await page.getByLabel("Port to edit").selectOption("p3");
  await page.getByLabel("Administrative state").selectOption("down");
  await apply(page);
  await expect(page.locator(".guided-feedback")).not.toContainText(
    "Lab complete",
  );
  await run("ip neigh");
  await expect(output).toContainText("ARP cache is empty");
  await verify(page, false);
  await page.getByLabel("Choose an exercise").selectOption("access-vlan");
  await page.getByLabel("Choose an exercise").selectOption("interface-state");
  await expect(page.getByLabel("Administrative state")).toHaveValue("down");
  await expect(output).toHaveCount(0);
});
test("switch comparison works with keyboard, dark mode and enlarged text", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 950 });
  await open(page, "trunk-vlans");
  await page
    .getByText("Inspect switch commands", { exact: true })
    .press("Enter");
  await page
    .getByRole("button", { name: "show interfaces trunk" })
    .press("Enter");
  await verify(page, false);
  await expect(page.locator(".react-flow__node")).toHaveCount(6);
  for (const theme of ["light", "dark"]) {
    if ((await page.locator("html").getAttribute("data-theme")) !== theme)
      await page
        .getByRole("button", { name: "Dark mode", exact: true })
        .click();
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
  for (const width of [375, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.addStyleTag({ content: "html {font-size:200%}" });
  await page.setViewportSize({ width: 375, height: 950 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

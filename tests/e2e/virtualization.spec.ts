import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { lessons } from "../../src/content/lessons";

test("existing learners can study virtualization, review reasoning and complete the ninth lesson", async ({
  page,
}) => {
  await page.goto("/learn");
  await page.evaluate(
    (completed) =>
      localStorage.setItem(
        "netlearn.progress.v1",
        JSON.stringify({ version: 1, completed }),
      ),
    lessons.slice(0, 8).map((lesson) => lesson.slug),
  );
  await page.reload();
  await expect(page.getByText("8 of 9 lessons completed")).toBeVisible();
  await page
    .getByRole("link", { name: "Continue learning", exact: true })
    .click();
  await expect(page).toHaveURL("/learn/virtualization");
  const outline = page.getByRole("navigation", { name: "In this lesson" });
  await expect(outline.getByRole("link")).toHaveCount(13);
  await outline
    .getByRole("link", {
      name: "Read the headers, then calculate the MTU",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/#lesson-section-8$/);
  await expect(page.locator("#lesson-section-8")).toBeFocused();
  const checkpoints = page.getByText("Compare your reasoning", { exact: true });
  await expect(checkpoints).toHaveCount(4);
  await checkpoints.nth(2).press("Enter");
  await expect(
    page.getByText(/The small packet fits after encapsulation/),
  ).toBeVisible();
  await expect(page.locator(".completion-status")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Sources and further reading" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "RFC 7348: VXLAN format and transport" }),
  ).toHaveAttribute("href", "https://www.rfc-editor.org/rfc/rfc7348.html");
  const quiz = lessons.find((lesson) => lesson.slug === "virtualization")!.quiz;
  await page
    .getByRole("radio", { name: quiz.options[0]!.text, exact: true })
    .check();
  await page.getByRole("button", { name: "Check my answer" }).click();
  await expect(page.locator(".completion-status")).toHaveCount(0);
  await page
    .getByRole("radio", {
      name: quiz.options.find((option) => option.id === quiz.correctOptionId)!
        .text,
      exact: true,
    })
    .check();
  await page.getByRole("button", { name: "Check my answer" }).click();
  await expect(page.getByRole("status")).toHaveText("Lesson completed");
  await page.getByRole("link", { name: "Back to your learning path" }).click();
  await page.reload();
  await expect(page.getByText("9 of 9 lessons completed")).toBeVisible();
});

test("virtualization diagram and expanded explanations work in both themes and enlarged text", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/learn/virtualization");
  for (const checkpoint of await page
    .getByText("Compare your reasoning", { exact: true })
    .all())
    await checkpoint.click();
  for (const theme of ["light", "dark"]) {
    if ((await page.locator("html").getAttribute("data-theme")) !== theme)
      await page
        .getByRole("button", { name: "Dark mode", exact: true })
        .click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.setViewportSize({ width: 375, height: 1000 });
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

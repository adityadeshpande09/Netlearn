// @vitest-environment-options {"url":"https://netlearn-ad.vercel.app/"}
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticsChoice } from "@/components/layout/analytics-choice";
import {
  getChoice,
  labChecked,
  lessonCompleted,
  measurementId,
  publicPath,
  visit,
} from "@/lib/analytics";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
}));
const site = "https://netlearn-ad.vercel.app";
const id = "G-TEST000000";
const tags = () => document.querySelectorAll('script[src*="googletagmanager"]');
const tag = vi.fn();
const events = () => tag.mock.calls.filter((row) => row[0] === "event");

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

describe("optional GA4 reporting", () => {
  it("only accepts a public ID on the live origin and known public paths", () => {
    expect(measurementId(site, id)).toBe(id);
    for (const value of [undefined, "", "test", "G-123456&x=y"])
      expect(measurementId(site, value)).toBeNull();
    for (const url of [
      "http://127.0.0.1:3007",
      "https://preview.vercel.app",
      site + ".example.org",
    ])
      expect(measurementId(url, id)).toBeNull();
    expect(publicPath("/learn/arp")).toBe(true);
    for (const path of [
      "/account",
      "/learn/unknown",
      "/learn/arp?email=test",
      "/private",
    ])
      expect(publicPath(path)).toBe(false);
  });
  it("fails closed without configuration or readable preference storage", () => {
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "");
    expect(getChoice()).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", id);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(getChoice()).toBeNull();
    visit("/");
    expect(events()).toHaveLength(0);
  });
  it("loads once after consent, sanitizes navigation, and stops on withdrawal", () => {
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", id);
    vi.stubGlobal("gtag", tag);
    vi.spyOn(document, "referrer", "get").mockReturnValue(
      "https://www.example.org/private?token=hidden",
    );
    history.replaceState(null, "", "/learn/arp?secret=hidden#fragment");
    const view = render(
      <>
        <AnalyticsChoice />
        <AnalyticsChoice footer />
      </>,
    );
    lessonCompleted("arp");
    expect(events()).toHaveLength(0);
    expect(tags()).toHaveLength(0);
    fireEvent.click(
      within(screen.getByRole("complementary")).getByText("Decline"),
    );
    expect(getChoice()).toBe("declined");
    expect(tags()).toHaveLength(0);
    fireEvent.click(screen.getByText("Allow analytics"));
    expect(getChoice()).toBe("allowed");
    expect(tags()).toHaveLength(1);
    visit("/learn/arp");
    lessonCompleted("arp");
    expect(events()[0]?.[2]).toMatchObject({
      page_location: site + "/learn/arp",
      page_referrer: "https://www.example.org/",
    });
    history.replaceState(null, "", "/labs/troubleshooting");
    visit("/labs/troubleshooting");
    labChecked("trunk-vlans", false);
    labChecked("trunk-vlans", true);
    expect(events().map((row) => row[1])).toEqual([
      "page_view",
      "lesson_complete",
      "page_view",
      "lab_check",
      "lab_check",
    ]);
    expect(events().at(-1)?.[2]).toEqual({
      lab_id: "trunk-vlans",
      lab_result: "passed",
    });
    expect(JSON.stringify(tag.mock.calls)).not.toMatch(
      /hidden|fragment|private/,
    );
    visit("/account");
    expect(window["ga-disable-G-TEST000000"]).toBe(true);
    labChecked("gateway", true);
    expect(events()).toHaveLength(5);
    visit("/labs/troubleshooting");
    document.cookie = "_ga=example; Path=/";
    document.cookie = "_ga_TEST000000=example; Path=/";
    fireEvent.click(screen.getByText("Decline"));
    expect(window["ga-disable-G-TEST000000"]).toBe(true);
    expect(document.cookie).not.toContain("_ga");
    labChecked("gateway", true);
    expect(events()).toHaveLength(6);
    fireEvent.click(screen.getByText("Allow analytics"));
    expect(tags()).toHaveLength(1);
    expect(events()).toHaveLength(7);
    view.unmount();
  });
});

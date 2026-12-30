import { isLessonSlug, type LessonSlug } from "@/content/model";
import type { InvestigationId } from "@/domain/networking/investigations";
import type { SwitchFault } from "@/domain/networking/switch-labs";
import type { GuidedLabId } from "@/domain/networking/guided-scenarios";

const origin = "https://netlearn-ad.vercel.app";
const preferenceKey = "netlearn-analytics-v1";
const changed = "netlearn-analytics-change";
type Choice = "allowed" | "declined";
const adsOff = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    [name: `ga-disable-${string}`]: boolean;
  }
}

function prepareTag() {
  if (window.gtag) return;
  // Google's queue requires an Arguments object. Keep the standard bootstrap
  // static and local, with no user input or measurement ID in the script.
  const bootstrap = document.createElement("script");
  bootstrap.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){window.dataLayer.push(arguments);}
  `;
  document.head.appendChild(bootstrap);
}

export function measurementId(site: string, id: string | undefined) {
  return site === origin && id && /^G-[A-Z0-9]{6,20}$/.test(id) ? id : null;
}

function configuredId() {
  return measurementId(
    window.location.origin,
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
  );
}

export function getChoice(): Choice | "undecided" | null {
  if (!configuredId()) return null;
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === "allowed" || value === "declined" ? value : "undecided";
  } catch {
    return null;
  }
}

export function subscribeChoice(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}

export function saveChoice(choice: Choice) {
  if (choice === "declined") pause(true);
  try {
    localStorage.setItem(preferenceKey, choice);
    window.dispatchEvent(new Event(changed));
    return true;
  } catch {
    return false;
  }
}

export function publicPath(path: string) {
  return (
    [
      "/",
      "/learn",
      "/labs/packet-journey",
      "/labs/troubleshooting",
      "/tools/subnet",
    ].includes(path) ||
    (path.startsWith("/learn/") && isLessonSlug(path.slice(7)))
  );
}

function externalReferrer() {
  try {
    const source = new URL(document.referrer);
    if (
      source.origin !== origin &&
      ["https:", "http:"].includes(source.protocol)
    )
      return source.origin + "/";
  } catch {
    // Direct visits have no referring URL.
  }
  return "";
}

let loaded = false;
let previous = "";
let active = false;

function pause(withdrawn: boolean) {
  const id = configuredId();
  if (!id) return;
  window[`ga-disable-${id}`] = true;
  previous = "";
  active = false;
  if (!withdrawn) return;
  if (loaded)
    window.gtag?.("consent", "update", {
      ...adsOff,
      analytics_storage: "denied",
    });
  for (const name of ["_ga", "_ga_" + id.slice(2)]) {
    document.cookie = name + "=; Path=/; Max-Age=0; Secure; SameSite=Lax";
  }
}

export function visit(path: string) {
  const id = configuredId();
  if (!id) return;
  const allowed = getChoice() === "allowed";
  if (!allowed || !publicPath(path)) {
    pause(!allowed && loaded);
    return;
  }
  const location = origin + path;
  if (location === previous) return;
  prepareTag();
  if (!window.gtag) return;
  window[`ga-disable-${id}`] = false;
  const page = {
    page_location: location,
    page_referrer: previous || externalReferrer(),
    page_title: document.title,
  };
  if (!active) {
    if (!loaded) {
      window.gtag?.("consent", "default", {
        ...adsOff,
        analytics_storage: "denied",
      });
      window.gtag?.("js", new Date());
    }
    window.gtag?.("consent", "update", {
      ...adsOff,
      analytics_storage: "granted",
    });
    active = true;
  }
  window.gtag?.("set", page);
  if (!loaded) {
    window.gtag?.("config", id, {
      send_page_view: false,
      cookie_domain: "none",
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const tag = document.createElement("script");
    tag.async = true;
    tag.referrerPolicy = "origin";
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.appendChild(tag);
    loaded = true;
  }
  window.gtag?.("event", "page_view", page);
  previous = location;
}

function onPage(path: string) {
  return (
    active &&
    previous === origin + path &&
    window.location.pathname === path &&
    getChoice() === "allowed"
  );
}

export function lessonCompleted(slug: LessonSlug) {
  if (onPage("/learn/" + slug))
    window.gtag?.("event", "lesson_complete", { lesson_slug: slug });
}

export function labChecked(
  id: InvestigationId | SwitchFault | GuidedLabId,
  passed: boolean,
) {
  if (onPage("/labs/troubleshooting"))
    window.gtag?.("event", "lab_check", {
      lab_id: id,
      lab_result: passed ? "passed" : "failed",
    });
}

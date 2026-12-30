"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  getChoice,
  publicPath,
  saveChoice,
  subscribeChoice,
  visit,
} from "@/lib/analytics";

export function AnalyticsChoice({ footer = false }: { footer?: boolean }) {
  const path = usePathname();
  const choice = useSyncExternalStore(subscribeChoice, getChoice, () => null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!footer) visit(path);
  }, [footer, path, choice]);

  if (!choice || (!footer && (choice !== "undecided" || !publicPath(path))))
    return null;
  const controls = (
    <div className="flex flex-wrap items-center gap-3">
      <p className="min-w-0 flex-1 basis-72 text-sm leading-relaxed">
        Google Analytics uses cookies to measure return visits, approximate
        location, traffic sources, lesson completions and lab results.
        Participation is optional. Change your choice in the footer.{" "}
        <a
          className="underline underline-offset-4"
          href="https://policies.google.com/technologies/partner-sites"
        >
          How Google uses data
        </a>
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="button button-secondary"
          onClick={() => setFailed(!saveChoice("declined"))}
        >
          Decline
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => setFailed(!saveChoice("allowed"))}
        >
          Allow analytics
        </button>
      </div>
      {failed && (
        <p role="alert">
          Your browser couldn’t save this choice. Check site storage settings.
        </p>
      )}
    </div>
  );
  if (footer)
    return (
      <details className="page-width pb-6 text-sm">
        <summary className="cursor-pointer py-3 font-semibold">
          Analytics preferences · {choice === "allowed" ? "On" : "Off"}
        </summary>
        {controls}
      </details>
    );
  return (
    <aside aria-label="Optional analytics" className="page-width py-4">
      {controls}
    </aside>
  );
}

import { describe, expect, it } from "vitest";
import { additionalInvestigationLabs } from "@/content/routing-investigation-labs";
import { investigationLabs } from "@/content/investigation-labs";
import {
  applyInvestigationConfiguration,
  verifyInvestigation,
} from "@/domain/networking/investigations";
import {
  addInvestigationRoute,
  removeInvestigationRoute,
  investigationRouter,
} from "@/domain/networking/investigation-routes";
import { validateTopology, selectRoute } from "@/domain/networking/topology";
import type { NetworkTopology } from "@/domain/networking/types";
const [reply, missing, nextHop, specific] = additionalInvestigationLabs;
const draft = {
  network: "10.0.0.0/24",
  nextHop: "172.16.0.2",
  interfaceId: "p2",
};
function unwrap(result: { error?: string; topology?: NetworkTopology }) {
  if (result.error || !result.topology)
    throw new Error(result.error || "No topology");
  return result.topology;
}

describe("additional hands-on investigations", () => {
  it("registers six distinct prepared exercises", () => {
    expect(investigationLabs).toHaveLength(6);
    expect(new Set(investigationLabs.map((lab) => lab.id)).size).toBe(6);
  });
  it.each(additionalInvestigationLabs)(
    "$id starts with working local delivery and a real remote failure",
    (lab) => {
      expect(validateTopology(lab.initialTopology)).toEqual([]);
      const before = structuredClone(lab.initialTopology);
      const checks = verifyInvestigation(lab, lab.initialTopology);
      expect(checks.map((check) => check.passed)).toEqual([true, false]);
      expect(checks[1]!.simulation).toMatchObject({
        outcome: "dropped",
        echoOutcome:
          lab.id === "return-gateway" ? "reply-failed" : "request-failed",
      });
      expect(checks[1]!.simulation.events.at(-1)).toMatchObject({
        reason:
          lab.id === "return-gateway"
            ? "gateway"
            : lab.id === "static-route"
              ? "route"
              : "arp",
      });
      expect(lab.initialTopology).toEqual(before);
    },
  );
  it("repairs the destination gateway without changing the originating host", () => {
    const topology = unwrap(
      applyInvestigationConfiguration(reply!, reply!.initialTopology, {
        prefix: "24",
        gateway: "10.0.0.1",
      }),
    );
    expect(
      verifyInvestigation(reply!, topology).every((check) => check.passed),
    ).toBe(true);
    expect(topology.devices.find((device) => device.id === "pc-a")).toEqual(
      reply!.initialTopology.devices.find((device) => device.id === "pc-a"),
    );
    expect(
      applyInvestigationConfiguration(reply!, topology, {
        prefix: "16",
        gateway: "10.0.0.1",
      }).error,
    ).toContain("fixed");
    const wrong = unwrap(
      applyInvestigationConfiguration(reply!, topology, {
        prefix: "24",
        gateway: "192.168.1.1",
      }),
    );
    expect(verifyInvestigation(reply!, wrong)[1]!.simulation.echoOutcome).toBe(
      "reply-failed",
    );
  });
  it("adds a missing route and independently routes the reply through two routers", () => {
    const before = structuredClone(missing!.initialTopology);
    const topology = unwrap(addInvestigationRoute(missing!, before, draft));
    const results = verifyInvestigation(missing!, topology);
    expect(results.every((check) => check.passed)).toBe(true);
    expect(results[1]!.simulation.events.at(-1)?.packet.ttl).toBe(62);
    expect(before).toEqual(missing!.initialTopology);
    expect(topology.links).toEqual(before.links);
    expect(
      topology.devices.filter((device) => device.id !== "router-r1"),
    ).toEqual(before.devices.filter((device) => device.id !== "router-r1"));
  });
  it("keeps bad next hops and outgoing interfaces as observable forwarding failures", () => {
    for (const change of [
      { nextHop: "172.16.0.99" },
      { nextHop: "" },
      { interfaceId: "p1" },
    ]) {
      const topology = unwrap(
        addInvestigationRoute(missing!, missing!.initialTopology, {
          ...draft,
          ...change,
        }),
      );
      expect(verifyInvestigation(missing!, topology)[1]!.passed).toBe(false);
    }
  });
  it("replaces an unreachable next hop without changing fixed interfaces", () => {
    const removed = unwrap(
      removeInvestigationRoute(nextHop!, nextHop!.initialTopology, 0),
    );
    expect(verifyInvestigation(nextHop!, removed)[1]!.passed).toBe(false);
    const repaired = unwrap(addInvestigationRoute(nextHop!, removed, draft));
    expect(
      verifyInvestigation(nextHop!, repaired).every((check) => check.passed),
    ).toBe(true);
    expect(investigationRouter(nextHop!, repaired)!.interfaces).toEqual(
      investigationRouter(nextHop!, nextHop!.initialTopology)!.interfaces,
    );
  });
  it("does not fall back to broader routes while the bad /24 wins; accepts either repair", () => {
    const initial = specific!.initialTopology;
    expect(
      selectRoute(investigationRouter(specific!, initial)!, "10.0.0.20"),
    ).toMatchObject({ prefixLength: 24, nextHop: "172.16.0.99" });
    const withDefault = unwrap(
      addInvestigationRoute(specific!, initial, {
        ...draft,
        network: "0.0.0.0/0",
      }),
    );
    expect(verifyInvestigation(specific!, withDefault)[1]!.passed).toBe(false);
    const removed = unwrap(removeInvestigationRoute(specific!, initial, 1));
    expect(
      selectRoute(investigationRouter(specific!, removed)!, "10.0.0.20")
        ?.prefixLength,
    ).toBe(16);
    expect(
      verifyInvestigation(specific!, removed).every((check) => check.passed),
    ).toBe(true);
    const replaced = unwrap(addInvestigationRoute(specific!, removed, draft));
    expect(
      verifyInvestigation(specific!, replaced).every((check) => check.passed),
    ).toBe(true);
  });
  it("rejects malformed, duplicate and unauthorized changes without mutation", () => {
    const before = structuredClone(nextHop!.initialTopology);
    for (const change of [
      { network: "not-a-prefix" },
      { network: "10.0.0.0/33" },
      { nextHop: "999.0.0.1" },
      { interfaceId: "p9" },
    ]) {
      expect(
        addInvestigationRoute(nextHop!, before, { ...draft, ...change }).error,
      ).toBeTruthy();
    }
    expect(
      addInvestigationRoute(nextHop!, before, {
        ...draft,
        network: "10.0.0.22/24",
      }).error,
    ).toContain("already exists");
    for (const index of [-1, 0.5, 30])
      expect(
        removeInvestigationRoute(nextHop!, before, index).error,
      ).toBeTruthy();
    expect(
      addInvestigationRoute(reply!, reply!.initialTopology, draft).error,
    ).toContain("fixed");
    expect(
      applyInvestigationConfiguration(missing!, missing!.initialTopology, {
        prefix: "16",
        gateway: "192.168.1.99",
      }).error,
    ).toContain("fixed");
    expect(before).toEqual(nextHop!.initialTopology);
  });
  it("normalizes CIDRs and bounds route additions", () => {
    let topology = unwrap(
      addInvestigationRoute(missing!, missing!.initialTopology, {
        ...draft,
        network: "10.0.0.20/24",
      }),
    );
    expect(investigationRouter(missing!, topology)!.routes[0]!.network).toBe(
      "10.0.0.0",
    );
    for (let i = 1; i < 8; i++)
      topology = unwrap(
        addInvestigationRoute(missing!, topology, {
          ...draft,
          network: `10.${i}.0.0/16`,
        }),
      );
    expect(
      addInvestigationRoute(missing!, topology, {
        ...draft,
        network: "0.0.0.0/0",
      }).error,
    ).toContain("eight");
  });
});

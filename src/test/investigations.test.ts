import { describe, expect, it } from "vitest";
import { investigationLabs } from "@/content/investigation-labs";
import {
  applyInvestigationConfiguration,
  investigationHost,
  verifyInvestigation,
} from "@/domain/networking/investigations";
import { runHostCommand } from "@/domain/networking/host-commands";
import { validateTopology } from "@/domain/networking/topology";

const gateway = investigationLabs[0]!;
const mask = investigationLabs[1]!;
function repair(lab: typeof gateway, prefix = "24", nextHop = "192.168.1.1") {
  const result = applyInvestigationConfiguration(lab, lab.initialTopology, {
    prefix,
    gateway: nextHop,
  });
  if (result.error !== undefined) throw new Error(result.error);
  return result.topology;
}
describe("configuration investigations", () => {
  it.each([gateway, mask])(
    "$id begins with a valid, working local network and a broken remote path",
    (lab) => {
      expect(validateTopology(lab.initialTopology)).toEqual([]);
      const result = verifyInvestigation(lab, lab.initialTopology);
      expect(result.map((check) => check.passed)).toEqual([true, false]);
      expect(result[1]!.simulation.events.at(-1)).toMatchObject({
        type: "dropped",
        reason: lab.id === "mask" ? "arp" : "gateway",
      });
    },
  );
  it.each([gateway, mask])(
    "$id verifies complete echo exchanges after repair without mutating the baseline",
    (lab) => {
      const before = structuredClone(lab.initialTopology);
      const topology = repair(lab);
      const results = verifyInvestigation(lab, topology);
      expect(results.every((result) => result.passed)).toBe(true);
      expect(
        results.every(
          (result) => result.simulation.events.at(-1)?.leg === "reply",
        ),
      ).toBe(true);
      expect(lab.initialTopology).toEqual(before);
      expect(verifyInvestigation(lab, topology)).toEqual(results);
      expect(topology.links).toEqual(before.links);
      expect(topology.devices.filter((device) => device.id !== "pc-a")).toEqual(
        before.devices.filter((device) => device.id !== "pc-a"),
      );
    },
  );
  it("rejects a local detour even when ping succeeds with an overly narrow mask", () => {
    const results = verifyInvestigation(mask, repair(mask, "25"));
    expect(results[0]!.simulation.echoOutcome).toBe("success");
    expect(results[0]!.passed).toBe(false);
    expect(results[0]!.explanation).toContain("without a router");
    expect(results[1]!.passed).toBe(true);
  });
  it("does not mistake a syntactically valid but unreachable gateway for a repair", () => {
    const results = verifyInvestigation(
      gateway,
      repair(gateway, "24", "192.168.1.99"),
    );
    expect(results.map((result) => result.passed)).toEqual([true, false]);
    expect(results[1]!.simulation.events.at(-1)).toMatchObject({
      reason: "arp",
    });
  });
  it("requires the reply path, even after the request is delivered", () => {
    const topology = structuredClone(repair(gateway));
    const destination = topology.devices.find((device) => device.id === "pc-b");
    if (destination?.kind !== "host") throw new Error("Missing PC-B");
    delete destination.defaultGateway;
    const remote = verifyInvestigation(gateway, topology)[1]!;
    expect(remote.passed).toBe(false);
    expect(remote.simulation.echoOutcome).toBe("reply-failed");
  });
  it.each(["", "24.5", "0", "31", "NaN", "-1", "2e1", "  "])(
    "rejects malformed prefix %s without modifying state",
    (prefix) => {
      const before = structuredClone(mask.initialTopology);
      expect(
        applyInvestigationConfiguration(mask, before, {
          prefix,
          gateway: "192.168.1.1",
        }).error,
      ).toBeTruthy();
      expect(before).toEqual(mask.initialTopology);
    },
  );
  it("rejects malformed gateways and invalid host/network boundary combinations", () => {
    expect(
      applyInvestigationConfiguration(gateway, gateway.initialTopology, {
        prefix: "24",
        gateway: "999.1.1.1",
      }).error,
    ).toBeTruthy();
    const topology = structuredClone(mask.initialTopology);
    investigationHost(mask, topology).interfaces[0]!.ipAddress =
      "192.168.1.128";
    expect(
      applyInvestigationConfiguration(mask, topology, {
        prefix: "25",
        gateway: "192.168.1.1",
      }).error,
    ).toContain("unicast host address");
  });
  it("enforces the declared allowed configuration fields", () => {
    const restricted = { ...gateway, supportedChanges: ["gateway"] as const };
    expect(
      applyInvestigationConfiguration(restricted, gateway.initialTopology, {
        prefix: "16",
        gateway: "192.168.1.1",
      }).error,
    ).toContain("fixed");
  });
  it("terminal reads and pings use the same applied topology and expose the inspected path", () => {
    const empty = { arp: {}, mac: {} };
    expect(
      runHostCommand("ip route", gateway.initialTopology, "pc-a", empty).output,
    ).not.toContain("default via");
    const command = runHostCommand(
      "ip route add default via 192.168.1.1",
      gateway.initialTopology,
      "pc-a",
      empty,
    );
    expect(command.updatedHost?.defaultGateway).toBe("192.168.1.1");
    const topology = repair(gateway);
    const ping = runHostCommand("ping 10.0.0.20", topology, "pc-a", empty);
    expect(ping.output).toContain("Round trip complete");
    expect(ping.probe).toEqual({ sourceId: "pc-a", destinationId: "pc-b" });
    expect(
      runHostCommand("ip neigh", topology, "pc-a", ping.tables!).output,
    ).toContain("192.168.1.1 dev eth0");
    expect(
      runHostCommand("ip route", topology, "pc-a", empty).output,
    ).toContain("default via 192.168.1.1");
  });
});

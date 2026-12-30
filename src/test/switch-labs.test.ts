import { describe, expect, it } from "vitest";
import {
  applyPortChange,
  createSwitchLab,
  inspectSwitch,
  labSwitch,
  verifySwitchLab,
  type SwitchFault,
} from "@/domain/networking/switch-labs";
import {
  broadcastHops,
  findEthernetPath,
  validateTopology,
} from "@/domain/networking/topology";
import { simulateEchoExchange } from "@/domain/networking/simulator";
import { serializeEthernetHeader } from "@/domain/networking/packet-headers";
import { runHostCommand } from "@/domain/networking/host-commands";
import type { NetworkTopology } from "@/domain/networking/types";
const repairs = [
  ["access-vlan", "p1", "10"],
  ["trunk-vlans", "p3", "10,20"],
  ["interface-state", "p1", "up"],
] as const;
const start = { deviceId: "pc-a", interfaceId: "p1" };
const exchange = (t: NetworkTopology) =>
  simulateEchoExchange({
    ...t,
    sourceId: "pc-a",
    destinationId: "pc-b",
    ttl: 64,
  });
function fix(
  fault: SwitchFault,
  topology: NetworkTopology,
  id: string,
  value: string,
) {
  const result = applyPortChange(fault, topology, id, value);
  if ("error" in result) throw new Error(result.error);
  return result.topology;
}
describe("switch investigations", () => {
  it.each(repairs)(
    "reproduces and repairs %s without changing the initial topology",
    (fault, id, value) => {
      const t = createSwitchLab(fault);
      const before = structuredClone(t);
      expect(validateTopology(t)).toEqual([]);
      expect(verifySwitchLab(t).map((item) => item.passed)).toEqual([
        false,
        true,
        fault !== "access-vlan",
      ]);
      expect(exchange(t).events.at(-1)).toMatchObject({ reason: "arp" });
      expect(findEthernetPath(t, start, "192.168.10.20")).toBeNull();
      const repaired = fix(fault, t, id, value);
      expect(verifySwitchLab(repaired).every((item) => item.passed)).toBe(true);
      expect(
        broadcastHops(repaired, start).map((hop) => hop.to.deviceId),
      ).toEqual(["switch-a", "switch-b", "pc-b"]);
      expect(t).toEqual(before);
    },
  );
  it("tags only trunk frames and scopes learning to the access VLAN", () => {
    const t = fix("access-vlan", createSwitchLab("access-vlan"), "p1", "10");
    const result = exchange(t);
    const tagged = result.events.filter(
      (event) => event.linkId === "switch-a-p3",
    );
    expect(tagged.map((event) => event.headers.ethernet?.etherType)).toEqual([
      0x0806, 0x0806, 0x0800, 0x0800,
    ]);
    for (const event of tagged) {
      const header = event.headers.ethernet!;
      expect(header).toMatchObject({ vlanTag: 10, headerLength: 18 });
      expect(serializeEthernetHeader(header).slice(12)).toEqual([
        129,
        0,
        0,
        10,
        8,
        event.headers.arp ? 6 : 0,
      ]);
    }
    expect(
      result.events
        .filter((e) => e.linkId && e.linkId !== "switch-a-p3")
        .every((e) => e.headers.ethernet?.headerLength === 14),
    ).toBe(true);
    const table = result.events.at(-1)!.tables.mac["switch-b"]!;
    expect(table).toContainEqual({
      interfaceId: "p3",
      vlan: 10,
      macAddress: t.devices[0]!.interfaces[0]!.macAddress,
    });
    expect(table).toHaveLength(2);
    expect(result.events.at(-1)?.packet.ttl).toBe(64);
  });
  it("rejects blocked VLANs at either end and rejects untagged traffic on the tagged-only trunk", () => {
    const t = createSwitchLab("trunk-vlans");
    expect(exchange(t).events.at(-1)?.tables.mac["switch-b"]).toEqual([]);
    const a = labSwitch(t, "switch-a"),
      b = labSwitch(t, "switch-b");
    b.interfaces[2]!.switching = { mode: "trunk", allowed: [10, 20] };
    a.interfaces[2]!.switching = { mode: "trunk", allowed: [20] };
    expect(exchange(t).outcome).toBe("dropped");
    a.interfaces[2]!.switching = { mode: "access", vlan: 10 };
    expect(exchange(t).outcome).toBe("dropped");
    expect(
      simulateEchoExchange({
        ...t,
        sourceId: "pc-b",
        destinationId: "pc-a",
        ttl: 64,
      }).outcome,
    ).toBe("dropped");
  });
  it("does not accept restoring only the broken VLAN or shutting the trunk to isolate hosts", () => {
    const t = fix("trunk-vlans", createSwitchLab("trunk-vlans"), "p3", "10");
    expect(verifySwitchLab(t).map((check) => check.passed)).toEqual([
      true,
      false,
      true,
    ]);
    const down = fix(
      "interface-state",
      createSwitchLab("interface-state"),
      "p3",
      "down",
    );
    expect(verifySwitchLab(down).map((check) => check.passed)).toEqual([
      false,
      false,
      true,
    ]);
    expect(inspectSwitch(down, "switch-a", "show interfaces trunk")).toMatch(
      /Port 3\s+Down/,
    );
  });
  it("distinguishes administrative and operational state, including host diagnostics", () => {
    const t = createSwitchLab("interface-state");
    const addr = (topology: NetworkTopology) =>
      runHostCommand("ip addr", topology, "pc-b", { arp: {}, mac: {} }).output;
    expect(addr(t)).toContain("state DOWN");
    expect(inspectSwitch(t, "switch-b", "show interfaces status")).toMatch(
      /Port 1\s+Admin down\s+PC-B/,
    );
    expect(broadcastHops(t, { deviceId: "pc-b", interfaceId: "p1" })).toEqual(
      [],
    );
    const repaired = fix("interface-state", t, "p1", "up");
    expect(addr(repaired)).toContain("state UP");
    repaired.links = repaired.links.filter(
      (link) => link.target.deviceId !== "pc-b",
    );
    expect(addr(repaired)).toContain("state DOWN");
    expect(
      inspectSwitch(repaired, "switch-b", "show interfaces status"),
    ).toMatch(/Port 1\s+Down/);
  });
  it.each([
    "",
    "0",
    "4095",
    "-1",
    "10,10",
    "10,,20",
    "10,020,20",
    "1.5",
    "1e2",
  ])("rejects invalid or duplicate VLAN lists %s", (value) => {
    expect(
      applyPortChange(
        "trunk-vlans",
        createSwitchLab("trunk-vlans"),
        "p3",
        value,
      ),
    ).toHaveProperty("error");
  });
  it("guards the permitted port mode and keeps VLAN membership independent of IP addressing", () => {
    const t = createSwitchLab("access-vlan");
    expect(applyPortChange("access-vlan", t, "p3", "10")).toHaveProperty(
      "error",
    );
    expect(applyPortChange("interface-state", t, "p4", "up")).toHaveProperty(
      "error",
    );
    expect(applyPortChange("access-vlan", t, "p1", "4095")).toHaveProperty(
      "error",
    );
    expect(inspectSwitch(t, "switch-b", "show vlan brief")).toContain(
      "Port 1, Port 2",
    );
    expect(
      broadcastHops(t, { deviceId: "pc-c", interfaceId: "p1" }).map(
        (h) => h.to.deviceId,
      ),
    ).toContain("pc-b");
  });
});

import { makeDevice } from "./scenarios";
import { simulateEchoExchange } from "./simulator";
import { broadcastHops, deviceById, validateTopology } from "./topology";
import {
  describeMembership,
  linkState,
  portMembership,
  portPeer,
} from "./switching";
import type { NetworkTopology, NetworkInterface, SwitchDevice } from "./types";

export type SwitchFault = "access-vlan" | "trunk-vlans" | "interface-state";
export const switchPaths = [
  { sourceId: "pc-a", destinationId: "pc-b", label: "VLAN 10 · PC-A ↔ PC-B" },
  { sourceId: "pc-c", destinationId: "pc-d", label: "VLAN 20 · PC-C ↔ PC-D" },
] as const;

function host(sequence: number, name: string, ip: string) {
  const device = makeDevice("host", sequence);
  if (device.kind !== "host") throw new Error("Expected a host");
  device.id = name.toLowerCase();
  device.name = name;
  device.interfaces[0]!.ipAddress = ip;
  delete device.defaultGateway;
  return device;
}
function bridge(sequence: number, name: string): SwitchDevice {
  const device = makeDevice("switch", sequence);
  if (device.kind !== "switch") throw new Error("Expected a switch");
  device.id = "switch-" + name.toLowerCase();
  device.name = "Switch " + name;
  device.interfaces[0]!.switching = { mode: "access", vlan: 10 };
  device.interfaces[1]!.switching = { mode: "access", vlan: 20 };
  device.interfaces[2]!.switching = { mode: "trunk", allowed: [10, 20] };
  device.interfaces[3]!.adminDown = true;
  return device;
}
export function createSwitchLab(fault: SwitchFault): NetworkTopology {
  const a = bridge(5, "A"),
    b = bridge(6, "B");
  if (fault === "access-vlan")
    b.interfaces[0]!.switching = { mode: "access", vlan: 20 };
  if (fault === "trunk-vlans")
    b.interfaces[2]!.switching = { mode: "trunk", allowed: [20] };
  if (fault === "interface-state") b.interfaces[0]!.adminDown = true;
  function cable(
    deviceId: string,
    interfaceId: string,
    peer: string,
    port = "p1",
  ) {
    return {
      id: deviceId + "-" + interfaceId,
      source: { deviceId, interfaceId },
      target: { deviceId: peer, interfaceId: port },
    };
  }
  return {
    devices: [
      host(1, "PC-A", "192.168.10.10"),
      host(2, "PC-B", "192.168.10.20"),
      host(3, "PC-C", "192.168.20.10"),
      host(4, "PC-D", "192.168.20.20"),
      a,
      b,
    ],
    links: [
      cable(a.id, "p1", "pc-a"),
      cable(a.id, "p2", "pc-c"),
      cable(a.id, "p3", b.id, "p3"),
      cable(b.id, "p1", "pc-b"),
      cable(b.id, "p2", "pc-d"),
    ],
  };
}
export function labSwitch(topology: NetworkTopology, id: string) {
  const device = deviceById(topology, id);
  if (device?.kind !== "switch") throw new Error("Missing lab switch");
  return device;
}
export function editablePorts(fault: SwitchFault, topology: NetworkTopology) {
  return labSwitch(topology, "switch-b").interfaces.filter(
    (port) =>
      !!portPeer(topology, { deviceId: "switch-b", interfaceId: port.id }) &&
      (fault === "interface-state" ||
        portMembership(port).mode ===
          (fault === "access-vlan" ? "access" : "trunk")),
  );
}
export function settingValue(fault: SwitchFault, port: NetworkInterface) {
  if (fault === "interface-state") return port.adminDown ? "down" : "up";
  const config = portMembership(port);
  return config.mode === "access"
    ? String(config.vlan)
    : config.allowed.join(",");
}
export function applyPortChange(
  fault: SwitchFault,
  topology: NetworkTopology,
  id: string,
  value: string,
): { topology: NetworkTopology; description: string } | { error: string } {
  const port = editablePorts(fault, topology).find((item) => item.id === id);
  if (!port) return { error: "Choose a connected, editable port on Switch B." };
  const updated = structuredClone(topology);
  const target = labSwitch(updated, "switch-b").interfaces.find(
    (p) => p.id === id,
  )!;
  if (fault === "interface-state") {
    if (value !== "up" && value !== "down")
      return { error: "Select an administrative state." };
    target.adminDown = value === "down";
  } else if (fault === "access-vlan") {
    if (!/^\d{1,4}$/.test(value.trim()))
      return { error: "Enter a VLAN ID from 1 to 4094." };
    target.switching = { mode: "access", vlan: Number(value) };
  } else {
    const entries = value.split(",").map((item) => item.trim());
    if (entries.length > 32 || entries.some((item) => !/^\d{1,4}$/.test(item)))
      return {
        error: "Enter up to 32 comma-separated VLAN IDs, such as 10,20.",
      };
    target.switching = {
      mode: "trunk",
      allowed: entries.map(Number).sort((a, b) => a - b),
    };
  }
  const errors = validateTopology(updated);
  if (errors.length) return { error: errors.join(" ") };
  const describe = (p: NetworkInterface) =>
    fault === "interface-state"
      ? settingValue(fault, p)
      : describeMembership(p);
  if (describe(port) === describe(target))
    return { error: "This setting is already applied." };
  return {
    topology: updated,
    description:
      "Switch B · " +
      port.name +
      " · " +
      describe(port) +
      " → " +
      describe(target),
  };
}
function pathEvidence(
  topology: NetworkTopology,
  sourceId: string,
  destinationId: string,
) {
  const access = [sourceId, destinationId].map((id) =>
    portPeer(topology, { deviceId: id, interfaceId: "p1" }),
  );
  const [source, target] = access;
  if (!source || !target)
    return "One of the hosts has no connected switch port.";
  for (const peer of [source, target]) {
    if (linkState(topology, peer.device, peer.port) !== "Up")
      return (
        peer.device.name +
        " " +
        peer.port.name +
        " has no active link. Compare its administrative state with the host’s ip addr output."
      );
  }
  const ingress = portMembership(source.port),
    egress = portMembership(target.port);
  if (ingress.mode !== "access" || egress.mode !== "access")
    return "Check both host-facing ports.";
  if (ingress.vlan !== egress.vlan)
    return (
      "The source enters VLAN " +
      ingress.vlan +
      " but the destination port belongs to VLAN " +
      egress.vlan +
      "."
    );
  for (const { device } of [source, target]) {
    for (const port of device.interfaces) {
      const config = portMembership(port);
      if (config.mode !== "trunk") continue;
      if (linkState(topology, device, port) !== "Up")
        return (
          device.name +
          " " +
          port.name +
          " has no active trunk link. Check both ends."
        );
      if (!config.allowed.includes(ingress.vlan))
        return (
          device.name +
          " " +
          port.name +
          " excludes VLAN " +
          ingress.vlan +
          " from the trunk."
        );
    }
  }
  return "The exchange stopped. Follow the trace to inspect the last frame.";
}

export function verifySwitchLab(topology: NetworkTopology) {
  const delivery = switchPaths.map(({ label, sourceId, destinationId }) => {
    const result = simulateEchoExchange({
      ...topology,
      sourceId,
      destinationId,
      ttl: 64,
    });
    return {
      label,
      passed: result.echoOutcome === "success",
      detail:
        result.echoOutcome === "success"
          ? "Echo request and reply delivered."
          : result.errors.join(" ") ||
            pathEvidence(topology, sourceId, destinationId),
    };
  });
  // Test Layer 2 isolation directly. A missing IP gateway alone would also block cross-subnet ping.
  const leaks: string[] = [];
  for (const { sourceId, destinationId } of switchPaths) {
    for (const id of [sourceId, destinationId]) {
      for (const hop of broadcastHops(topology, {
        deviceId: id,
        interfaceId: "p1",
      })) {
        const receiver = deviceById(topology, hop.to.deviceId);
        if (
          receiver?.kind === "host" &&
          receiver.id !== sourceId &&
          receiver.id !== destinationId
        )
          leaks.push(deviceById(topology, id)!.name + " → " + receiver.name);
      }
    }
  }
  return [
    ...delivery,
    {
      label: "Broadcast isolation",
      passed: leaks.length === 0,
      detail: leaks.length
        ? "Unexpected ARP delivery: " + leaks.join(", ") + "."
        : "No ARP broadcasts crossed between the two host groups.",
    },
  ];
}

export const switchCommands = [
  "show interfaces status",
  "show vlan brief",
  "show interfaces trunk",
] as const;
export function inspectSwitch(
  topology: NetworkTopology,
  id: string,
  command: (typeof switchCommands)[number],
) {
  const device = labSwitch(topology, id);
  const lines = [device.name + "# " + command];
  if (command === "show vlan brief") {
    const groups = new Map<number, string[]>();
    for (const port of device.interfaces) {
      const config = portMembership(port);
      if (config.mode === "access")
        groups.set(config.vlan, [
          ...(groups.get(config.vlan) ?? []),
          port.name,
        ]);
    }
    lines.push("VLAN   Access ports (configured)");
    for (const [vlan, ports] of [...groups].sort(([a], [b]) => a - b))
      lines.push(String(vlan).padEnd(7) + ports.join(", "));
  } else {
    const trunks = command === "show interfaces trunk";
    lines.push(
      trunks
        ? "Port     Link         Allowed VLANs"
        : "Port     Link         Peer      Membership",
    );
    for (const port of device.interfaces) {
      const config = portMembership(port);
      if (trunks && config.mode !== "trunk") continue;
      const peer = portPeer(topology, { deviceId: id, interfaceId: port.id });
      const description =
        trunks && config.mode === "trunk"
          ? config.allowed.join(", ") || "none"
          : (peer?.device.name ?? "—").padEnd(10) + describeMembership(port);
      lines.push(
        port.name.padEnd(9) +
          linkState(topology, device, port).padEnd(13) +
          description,
      );
    }
  }
  return lines.join("\n");
}

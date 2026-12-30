import type {
  Endpoint,
  NetworkDevice,
  NetworkInterface,
  NetworkTopology,
  SwitchPort,
} from "./types";

export function validVlan(id: number) {
  return Number.isInteger(id) && id >= 1 && id <= 4094;
}
export function validMembership(config: SwitchPort) {
  if (config.mode === "access") return validVlan(config.vlan);
  return (
    config.mode === "trunk" &&
    config.allowed.every(validVlan) &&
    new Set(config.allowed).size === config.allowed.length
  );
}

export function portMembership(port: NetworkInterface): SwitchPort {
  return port.switching ?? { mode: "access", vlan: 1 };
}
export function describeMembership(port: NetworkInterface) {
  const config = portMembership(port);
  return config.mode === "access"
    ? "Access · VLAN " + config.vlan
    : "Trunk · " + (config.allowed.join(", ") || "none");
}

export function portPeer(topology: NetworkTopology, endpoint: Endpoint) {
  const matches = (side: Endpoint) =>
    side.deviceId === endpoint.deviceId &&
    side.interfaceId === endpoint.interfaceId;
  for (const link of topology.links) {
    const other = matches(link.source)
      ? link.target
      : matches(link.target)
        ? link.source
        : null;
    if (!other) continue;
    const device = topology.devices.find((item) => item.id === other.deviceId);
    const port = device?.interfaces.find(
      (item) => item.id === other.interfaceId,
    );
    if (device && port) return { device, port };
  }
}
export function linkState(
  topology: NetworkTopology,
  device: NetworkDevice,
  port: NetworkInterface,
) {
  const peer = portPeer(topology, {
    deviceId: device.id,
    interfaceId: port.id,
  });
  if (port.adminDown) return "Admin down";
  return peer && !peer.port.adminDown ? "Up" : "Down";
}

// End stations use untagged Ethernet. Trunks in this model carry tagged VLANs only.
export function crossLink(
  sender: NetworkDevice,
  out: NetworkInterface,
  vlan: number | undefined,
  receiver: NetworkDevice,
  input: NetworkInterface,
) {
  if (out.adminDown || input.adminDown) return null;
  let tag: number | undefined;
  if (sender.kind === "switch") {
    const config = portMembership(out);
    if (vlan === undefined) return null;
    if (config.mode === "access") {
      if (config.vlan !== vlan) return null;
    } else {
      if (!config.allowed.includes(vlan)) return null;
      tag = vlan;
    }
  }
  let receivedVlan: number | undefined;
  if (receiver.kind === "switch") {
    const config = portMembership(input);
    if (config.mode === "access") {
      if (tag !== undefined) return null;
      receivedVlan = config.vlan;
    } else {
      if (tag === undefined || !config.allowed.includes(tag)) return null;
      receivedVlan = tag;
    }
  } else if (tag !== undefined) return null;
  return { tag, sentVlan: vlan, receivedVlan };
}

import { parseIpv4 } from "./ipv4";
import { makeDevice, routedTopology } from "./scenarios";
import { simulateEchoExchange } from "./simulator";
import { validateTopology } from "./topology";
import type { HostDevice, NetworkTopology, SimulationResult } from "./types";

export type InvestigationId =
  | "gateway"
  | "mask"
  | "return-gateway"
  | "static-route"
  | "next-hop"
  | "specific-route";
export interface ConnectivityCheck {
  id: string;
  label: string;
  sourceId: string;
  destinationId: string;
  path: "local" | "routed";
}
export interface InvestigationDefinition {
  id: InvestigationId;
  initialTopology: NetworkTopology;
  configuration: { kind: "host" | "routes"; deviceId: string };
  fault: {
    deviceId: string;
    field: "defaultGateway" | "prefixLength" | "routes";
  };
  supportedChanges: readonly ("prefix" | "gateway")[];
  checks: readonly ConnectivityCheck[];
}
export interface CheckResult {
  check: ConnectivityCheck;
  simulation: SimulationResult;
  passed: boolean;
  explanation: string;
}

/** Prepared, fresh topologies; the fault changes configuration, never an answer flag. */
export function createInvestigationTopology(
  id: InvestigationId,
): NetworkTopology {
  const topology = routedTopology();
  const local = makeDevice("host", 6);
  local.id = "pc-local";
  local.name = "Local peer";
  local.interfaces[0]!.ipAddress =
    id === "mask" ? "192.168.1.130" : "192.168.1.20";
  if (local.kind === "host") delete local.defaultGateway;
  topology.devices.push(local);
  topology.links.push({
    id: "link-local",
    source: { deviceId: "switch-a", interfaceId: "p3" },
    target: { deviceId: local.id, interfaceId: "p1" },
  });
  const source = topology.devices.find((device) => device.id === "pc-a");
  if (source?.kind !== "host") throw new Error("Lab source must be a host.");
  if (id === "gateway") delete source.defaultGateway;
  else if (id === "mask") {
    source.interfaces[0]!.prefixLength = 16;
    const router = topology.devices.find(
      (device) => device.id === "router-r1",
    )!;
    router.interfaces[1]!.ipAddress = "192.168.0.1";
    const remote = topology.devices.find((device) => device.id === "pc-b");
    if (remote?.kind !== "host")
      throw new Error("Lab destination must be a host.");
    remote.interfaces[0]!.ipAddress = "192.168.0.20";
    remote.defaultGateway = "192.168.0.1";
  }
  if (id === "return-gateway") {
    const remote = topology.devices.find((device) => device.id === "pc-b");
    if (remote?.kind === "host") delete remote.defaultGateway;
  }
  if (["static-route", "next-hop", "specific-route"].includes(id)) {
    const first = topology.devices.find((device) => device.id === "router-r1");
    const second = makeDevice("router", 7);
    if (first?.kind !== "router" || second.kind !== "router")
      throw new Error("Routing lab requires routers.");
    second.id = "router-r2";
    second.name = "Router R2";
    first.interfaces[1]!.ipAddress = "172.16.0.1";
    second.interfaces[0]!.ipAddress = "172.16.0.2";
    second.routes = [
      {
        network: "192.168.1.0",
        prefixLength: 24,
        interfaceId: "p1",
        nextHop: "172.16.0.1",
      },
    ];
    first.routes =
      id === "static-route"
        ? []
        : id === "next-hop"
          ? [
              {
                network: "10.0.0.0",
                prefixLength: 24,
                interfaceId: "p2",
                nextHop: "172.16.0.99",
              },
            ]
          : [
              {
                network: "10.0.0.0",
                prefixLength: 16,
                interfaceId: "p2",
                nextHop: "172.16.0.2",
              },
              {
                network: "10.0.0.0",
                prefixLength: 24,
                interfaceId: "p2",
                nextHop: "172.16.0.99",
              },
            ];
    topology.links.find((link) => link.id === "link-rb")!.source.deviceId =
      second.id;
    topology.links.push({
      id: "link-transit",
      source: { deviceId: first.id, interfaceId: "p2" },
      target: { deviceId: second.id, interfaceId: "p1" },
    });
    topology.devices.push(second);
  }
  return topology;
}

export function investigationHost(
  lab: InvestigationDefinition,
  topology: NetworkTopology,
): HostDevice {
  const host = topology.devices.find(
    (device) => device.id === lab.configuration.deviceId,
  );
  if (host?.kind !== "host") throw new Error("Editable lab host is missing.");
  return host;
}

/** Only approved fields can change. Bad syntax is rejected; reachable-looking mistakes can be tested. */
export function applyInvestigationConfiguration(
  lab: InvestigationDefinition,
  topology: NetworkTopology,
  input: { prefix: string; gateway: string },
):
  | { topology: NetworkTopology; error?: never }
  | { error: string; topology?: never } {
  if (lab.configuration.kind !== "host")
    return { error: "Host configuration is fixed in this routing exercise." };
  const host = investigationHost(lab, topology);
  const prefixText = input.prefix.trim();
  const prefix = Number(prefixText);
  if (!/^[0-9]{1,2}$/.test(prefixText) || prefix < 1 || prefix > 30)
    return { error: "Enter a whole-number prefix from 1 to 30." };
  const gateway = input.gateway.trim();
  if (gateway && parseIpv4(gateway) === null)
    return { error: "Enter a valid IPv4 gateway, or leave it empty." };
  if (
    (!lab.supportedChanges.includes("prefix") &&
      prefix !== host.interfaces[0]?.prefixLength) ||
    (!lab.supportedChanges.includes("gateway") &&
      gateway !== (host.defaultGateway ?? ""))
  )
    return { error: "That setting is fixed in this exercise." };
  const updated: HostDevice = {
    ...host,
    interfaces: host.interfaces.map((port) => ({
      ...port,
      prefixLength: prefix,
    })),
  };
  if (gateway) updated.defaultGateway = gateway;
  else delete updated.defaultGateway;
  const next = {
    ...topology,
    devices: topology.devices.map((device) =>
      device.id === host.id ? updated : device,
    ),
  };
  const errors = validateTopology(next);
  return errors.length ? { error: errors.join(" ") } : { topology: next };
}

/** Success requires real forwarding and return-path results for every declared criterion. */
export function verifyInvestigation(
  lab: InvestigationDefinition,
  topology: NetworkTopology,
): CheckResult[] {
  return lab.checks.map((check) => {
    const simulation = simulateEchoExchange({
      ...topology,
      sourceId: check.sourceId,
      destinationId: check.destinationId,
      ttl: 64,
    });
    const usedRouter = simulation.events.some(
      (event) => event.type === "decision" && event.decision === "ttl",
    );
    const roundTrip = simulation.echoOutcome === "success";
    const pathMatches = check.path === "routed" ? usedRouter : !usedRouter;
    const passed = roundTrip && pathMatches;
    return {
      check,
      simulation,
      passed,
      explanation: !roundTrip
        ? simulation.errors.join(" ") ||
          simulation.events.at(-1)?.explanation ||
          "The exchange did not complete."
        : !pathMatches
          ? check.path === "local"
            ? "The exchange completed, but local peers should communicate directly without a router. Recheck the subnet boundary."
            : "The exchange completed without the required routed path. Recheck the address plan."
          : check.path === "local"
            ? "Request and reply stayed on the local network; no router was needed."
            : "Request and reply crossed the router and reached their destinations.",
    };
  });
}

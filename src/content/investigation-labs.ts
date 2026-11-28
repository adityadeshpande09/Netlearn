import { additionalInvestigationLabs } from "./routing-investigation-labs";
import {
  createInvestigationTopology,
  type InvestigationDefinition,
} from "@/domain/networking/investigations";

export interface InvestigationLab extends InvestigationDefinition {
  title: string;
  objective: string;
  symptom: string;
  addressPlan: string;
  hints: readonly [string, string];
  explanation: string;
  diagnostics: readonly string[];
}

export const investigationLabs: readonly InvestigationLab[] = [
  {
    id: "gateway",
    title: "01 · Local works. Remote does not.",
    objective:
      "Restore PC-A’s connection to PC-B while keeping local communication working. Inspect PC-A, change its configuration, then verify both paths.",
    symptom:
      "PC-A can exchange packets with its local peer, but cannot reach PC-B on another network. The cables and other devices are already configured.",
    addressPlan:
      "PC-A: 192.168.1.10/24 · Local peer: 192.168.1.20/24 · Router R1: 192.168.1.1/24 and 10.0.0.1/24 · PC-B: 10.0.0.20/24.",
    hints: [
      "Compare ping 192.168.1.20 with ping 10.0.0.20. Use ip route on PC-A. Which destinations can its connected route reach?",
      "A remote destination needs a next hop. Inspect Router R1’s interface on PC-A’s network; PC-A needs a default gateway on that local subnet.",
    ],
    explanation:
      "A connected route handles local peers. Remote traffic needs a route through the local router interface. A successful ping also requires the remote host and router to deliver the reply back to PC-A.",
    diagnostics: [
      "ip addr",
      "ip route",
      "ping 192.168.1.20",
      "ping 10.0.0.20",
      "ip neigh",
    ],
    configuration: { kind: "host", deviceId: "pc-a" },
    initialTopology: createInvestigationTopology("gateway"),
    fault: { deviceId: "pc-a", field: "defaultGateway" },
    supportedChanges: ["prefix", "gateway"],
    checks: [
      {
        id: "local",
        label: "Local peer · 192.168.1.20",
        sourceId: "pc-a",
        destinationId: "pc-local",
        path: "local",
      },
      {
        id: "remote",
        label: "Remote PC-B · 10.0.0.20",
        sourceId: "pc-a",
        destinationId: "pc-b",
        path: "routed",
      },
    ],
  },
  {
    id: "mask",
    title: "02 · Is that destination really local?",
    objective:
      "Correct PC-A’s subnet boundary. Local peers must communicate directly, and PC-B must be reached through Router R1. Keep the assigned IP addresses and cabling.",
    symptom:
      "PC-A has a gateway, yet a remote ping stops while looking for a MAC address on the local link. Its local peer still responds.",
    addressPlan:
      "LAN A is 192.168.1.0/24: PC-A .10, Local peer .130, Router R1 .1. LAN B is 192.168.0.0/24: Router R1 .1 and PC-B .20.",
    hints: [
      "Use ip addr and ip route on PC-A. Compare its connected prefix with the two /24 networks in the address plan. Then trace a ping to 192.168.0.20.",
      "With /16, PC-A treats both 192.168.1.x and 192.168.0.x as local, so it ARPs for PC-B instead of using its gateway. A narrower-than-planned prefix can incorrectly send a local peer through the router.",
    ],
    explanation:
      "The prefix decides whether an address is on-link. PC-A’s /24 keeps 192.168.1.130 local and sends 192.168.0.20 to its gateway. Verification checks the forwarding path as well as the echo reply, so a detour through the router is not accepted for local traffic.",
    diagnostics: [
      "ip addr",
      "ip route",
      "ping 192.168.1.130",
      "ping 192.168.0.20",
      "ip neigh",
    ],
    configuration: { kind: "host", deviceId: "pc-a" },
    initialTopology: createInvestigationTopology("mask"),
    fault: { deviceId: "pc-a", field: "prefixLength" },
    supportedChanges: ["prefix", "gateway"],
    checks: [
      {
        id: "local",
        label: "Local peer · 192.168.1.130",
        sourceId: "pc-a",
        destinationId: "pc-local",
        path: "local",
      },
      {
        id: "remote",
        label: "Remote PC-B · 192.168.0.20",
        sourceId: "pc-a",
        destinationId: "pc-b",
        path: "routed",
      },
    ],
  },
  ...additionalInvestigationLabs,
];

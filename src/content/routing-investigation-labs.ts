import type { InvestigationLab } from "./investigation-labs";
import {
  createInvestigationTopology,
  type ConnectivityCheck,
} from "@/domain/networking/investigations";

const checks: readonly ConnectivityCheck[] = [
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
];
const addressPlan =
  "LAN A: PC-A 192.168.1.10/24, Local peer 192.168.1.20/24, R1 G0/0 192.168.1.1/24. Transit: R1 G0/1 172.16.0.1/24, R2 G0/0 172.16.0.2/24. LAN B: R2 G0/1 10.0.0.1/24 and PC-B 10.0.0.20/24. Both hosts have local gateways; R2 already has a return route to LAN A.";
const diagnostics = [
  "ip addr",
  "ip route",
  "ping 192.168.1.20",
  "ping 10.0.0.20",
  "traceroute 10.0.0.20",
];
export const additionalInvestigationLabs: readonly InvestigationLab[] = [
  {
    id: "return-gateway",
    title: "03 · The reply has nowhere to go",
    objective:
      "Repair PC-B’s return path so PC-A receives an echo reply. Change PC-B’s default gateway and verify the full exchange.",
    symptom:
      "The request reaches PC-B, but the reply stops there. PC-A’s local-peer test still works. Outward delivery alone is not a successful ping.",
    addressPlan:
      "PC-A 192.168.1.10/24 and Local peer 192.168.1.20/24 use LAN A. Router R1 connects 192.168.1.1/24 to 10.0.0.1/24. PC-B is 10.0.0.20/24 on LAN B.",
    hints: [
      "Follow the return-path events, then run ip route on PC-B. Its reply is addressed to 192.168.1.10.",
      "PC-B needs a gateway on its own 10.0.0.0/24 LAN. A learned ARP entry cannot replace a missing IP route.",
    ],
    explanation:
      "Requests and replies make independent routing decisions. PC-B uses 10.0.0.1 to send its reply off-link; R1 then forwards it to PC-A. Both legs must work.",
    diagnostics: ["ip addr", "ip route", "ping 192.168.1.10", "ip neigh"],
    configuration: { kind: "host", deviceId: "pc-b" },
    initialTopology: createInvestigationTopology("return-gateway"),
    fault: { deviceId: "pc-b", field: "defaultGateway" },
    supportedChanges: ["gateway"],
    checks,
  },
  {
    id: "static-route",
    title: "04 · R1 does not know the remote LAN",
    objective:
      "Add a route on Router R1 that reaches LAN B through R2. Keep local delivery working and verify the echo reply across both routers.",
    symptom:
      "PC-A reaches its gateway, but forwarding stops at R1 with no matching route. R1 knows its two connected networks, not the LAN behind R2.",
    addressPlan,
    hints: [
      "Select Router R1 in the inspector and look up 10.0.0.20. Compare its connected routes with the address plan.",
      "R2’s transit address is R1’s next hop. Add the remote destination prefix through that neighbor using R1’s transit interface. R2’s return route is already installed.",
    ],
    explanation:
      "A connected route covers an attached network. R1 needs a static route for LAN B through 172.16.0.2 on G0/1. R2 forwards to its connected LAN, and its existing return route carries the reply back.",
    diagnostics,
    configuration: { kind: "routes", deviceId: "router-r1" },
    initialTopology: createInvestigationTopology("static-route"),
    fault: { deviceId: "router-r1", field: "routes" },
    supportedChanges: [],
    checks,
  },
  {
    id: "next-hop",
    title: "05 · The route points to nobody",
    objective:
      "Repair R1’s next hop for LAN B. Remove the bad static route, add a reachable next hop, and test the complete exchange.",
    symptom:
      "R1 selects a route to 10.0.0.0/24, but ARP gets no answer for its next hop. An entry in the routing table does not prove that a neighbor exists.",
    addressPlan,
    hints: [
      "Inspect R1’s selected route and the ARP Target IP in the stopped trace. Compare it with R2’s transit address.",
      "172.16.0.99 is on the transit subnet but no device owns it. Replace the route using the neighbor at 172.16.0.2; keep the destination prefix and outgoing transit interface.",
    ],
    explanation:
      "Prefix matching picks a route; ARP must then resolve its next hop on the outgoing link. The old next hop had valid syntax but was unreachable. Replacing it with R2’s actual transit address restores forwarding.",
    diagnostics,
    configuration: { kind: "routes", deviceId: "router-r1" },
    initialTopology: createInvestigationTopology("next-hop"),
    fault: { deviceId: "router-r1", field: "routes" },
    supportedChanges: [],
    checks,
  },
  {
    id: "specific-route",
    title: "06 · The more-specific route wins",
    objective:
      "Find which overlapping route R1 actually uses. Repair or remove the bad, more-specific entry and verify that LAN B becomes reachable.",
    symptom:
      "R1 has a working route for 10.0.0.0/16, yet traffic to 10.0.0.20 still fails. Another matching route sends those packets to an unreachable neighbor.",
    addressPlan,
    hints: [
      "Select R1 and compare the matching /16 and /24 entries in the route-selection inspector. Which prefix is longer?",
      "The /24 via 172.16.0.99 overrides the /16 via 172.16.0.2. Repair the /24 next hop or remove that entry so the broader working route can be selected.",
    ],
    explanation:
      "Longest-prefix matching selects /24 before /16 for 10.0.0.20. A failed ARP for the selected route does not make this model fall back to a broader route. Removing or correcting the bad /24 restores the path.",
    diagnostics,
    configuration: { kind: "routes", deviceId: "router-r1" },
    initialTopology: createInvestigationTopology("specific-route"),
    fault: { deviceId: "router-r1", field: "routes" },
    supportedChanges: [],
    checks,
  },
];

import { parseIpv4 } from "./ipv4";
import { calculateSubnet } from "./subnet";
import { validateTopology } from "./topology";
import type { InvestigationDefinition } from "./investigations";
import type { NetworkTopology, RouterDevice } from "./types";

export interface RouteDraft {
  network: string;
  nextHop: string;
  interfaceId: string;
}
type Update =
  | { topology: NetworkTopology; description: string; error?: never }
  | { error: string; topology?: never; description?: never };
export function investigationRouter(
  lab: InvestigationDefinition,
  topology: NetworkTopology,
): RouterDevice | undefined {
  if (lab.configuration.kind !== "routes") return undefined;
  return topology.devices.find(
    (device): device is RouterDevice =>
      device.id === lab.configuration.deviceId && device.kind === "router",
  );
}
function replaceRoutes(
  topology: NetworkTopology,
  router: RouterDevice,
  routes: RouterDevice["routes"],
  description: string,
): Update {
  const next = {
    ...topology,
    devices: topology.devices.map((device) =>
      device.id === router.id ? { ...router, routes } : device,
    ),
  };
  const errors = validateTopology(next);
  return errors.length
    ? { error: errors.join(" ") }
    : { topology: next, description };
}
export function addInvestigationRoute(
  lab: InvestigationDefinition,
  topology: NetworkTopology,
  draft: RouteDraft,
): Update {
  const router = investigationRouter(lab, topology);
  if (!router) return { error: "Static routes are fixed in this exercise." };
  if (router.routes.length >= 8)
    return {
      error:
        "This lab supports up to eight static routes. Remove an unused route first.",
    };
  const subnet = calculateSubnet(draft.network);
  if (!subnet.ok) return { error: subnet.error };
  const nextHop = draft.nextHop.trim();
  if (nextHop && parseIpv4(nextHop) === null)
    return {
      error:
        "Enter a valid next-hop IPv4 address, or leave it empty for on-link delivery.",
    };
  if (!router.interfaces.some((port) => port.id === draft.interfaceId))
    return { error: "Choose an interface on this router." };
  const { network, prefix } = subnet.value;
  if (
    router.routes.some(
      (route) => route.network === network && route.prefixLength === prefix,
    )
  )
    return {
      error:
        "A static route for that prefix already exists. Remove it before adding its replacement.",
    };
  return replaceRoutes(
    topology,
    router,
    [
      ...router.routes,
      {
        network,
        prefixLength: prefix,
        interfaceId: draft.interfaceId,
        ...(nextHop ? { nextHop } : {}),
      },
    ],
    `${router.name}: added ${network}/${prefix} via ${nextHop || "on-link"} on ${router.interfaces.find((port) => port.id === draft.interfaceId)!.name}.`,
  );
}
export function removeInvestigationRoute(
  lab: InvestigationDefinition,
  topology: NetworkTopology,
  index: number,
): Update {
  const router = investigationRouter(lab, topology);
  const route = router?.routes[index];
  if (!router || !Number.isInteger(index) || index < 0 || !route)
    return { error: "Choose an existing static route on the editable router." };
  return replaceRoutes(
    topology,
    router,
    router.routes.filter((_, position) => position !== index),
    `${router.name}: removed ${route.network}/${route.prefixLength} via ${route.nextHop || "on-link"}.`,
  );
}

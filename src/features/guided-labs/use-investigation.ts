import { labChecked } from "@/lib/analytics";
import { useState } from "react";
import type { InvestigationLab } from "@/content/investigation-labs";
import {
  applyInvestigationConfiguration,
  investigationHost,
  verifyInvestigation,
  type CheckResult,
} from "@/domain/networking/investigations";
import {
  addInvestigationRoute,
  removeInvestigationRoute,
  investigationRouter,
  type RouteDraft,
} from "@/domain/networking/investigation-routes";
import type { HostDevice, NetworkTopology } from "@/domain/networking/types";

const emptyRoute: RouteDraft = { network: "", nextHop: "", interfaceId: "" };
function fields(host?: HostDevice) {
  return {
    prefix: host ? String(host.interfaces[0]?.prefixLength ?? "") : "",
    gateway: host?.defaultGateway ?? "",
  };
}
export function useInvestigation(lab: InvestigationLab) {
  const getHost = (topology: NetworkTopology) =>
    lab.configuration.kind === "host"
      ? investigationHost(lab, topology)
      : undefined;
  const initialSelection =
    lab.configuration.kind === "host"
      ? lab.configuration.deviceId
      : lab.checks[0]!.sourceId;
  const remote = lab.checks.find((check) => check.path === "routed")!;
  const initialTrace = {
    sourceId: remote.sourceId,
    destinationId: remote.destinationId,
  };
  const [topology, setTopology] = useState(() =>
    structuredClone(lab.initialTopology),
  );
  const host = getHost(topology);
  const router = investigationRouter(lab, topology);
  const [draft, setDraft] = useState(() => fields(host));
  const [routeDraft, setRouteDraft] = useState(emptyRoute);
  const [selectedId, setSelectedId] = useState(initialSelection);
  const [trace, setTrace] = useState(initialTrace);
  const [checks, setChecks] = useState<CheckResult[] | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [changes, setChanges] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [resetCount, setResetCount] = useState(0);
  const applied = fields(host);
  const dirty = router
    ? Object.values(routeDraft).some(Boolean)
    : draft.prefix !== applied.prefix || draft.gateway !== applied.gateway;

  function commit(next: NetworkTopology, description: string) {
    setChanges((items) => [...items, description].slice(-20));
    setTopology(next);
    setDraft(fields(getHost(next)));
    setChecks(null);
    setError("");
    setRevision((value) => value + 1);
    setNotice(
      "Configuration applied. Previous verification is cleared. Run new probes, then verify the lab.",
    );
  }
  function apply(input: typeof draft) {
    const result = applyInvestigationConfiguration(lab, topology, input);
    if (result.error !== undefined) {
      setError(result.error);
      return result.error;
    }
    const updatedHost = investigationHost(lab, result.topology);
    const updated = fields(updatedHost);
    if (
      updated.prefix === applied.prefix &&
      updated.gateway === applied.gateway
    ) {
      setDraft(updated);
      setError("");
      setNotice("No configuration changes.");
      return;
    }
    commit(
      result.topology,
      `${updatedHost.name}: prefix /${applied.prefix} → /${updated.prefix}; gateway ${applied.gateway || "none"} → ${updated.gateway || "none"}.`,
    );
  }
  function applyHost(updated: HostDevice) {
    if (dirty)
      return "Apply or discard the configuration draft before changing settings from the terminal.";
    if (!host)
      return "Host configuration is fixed in this routing exercise. Edit the router's static routes in the configuration panel.";
    if (updated.id !== host.id)
      return `Only ${host.name} can be configured in this exercise. Other devices are read-only.`;
    return apply(fields(updated));
  }
  function addRoute() {
    const result = addInvestigationRoute(lab, topology, routeDraft);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    commit(result.topology, result.description);
    setRouteDraft(emptyRoute);
  }
  function removeRoute(index: number) {
    if (dirty) {
      setError("Add or clear the route draft before removing a route.");
      return;
    }
    const result = removeInvestigationRoute(lab, topology, index);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    commit(result.topology, result.description);
  }
  function verify() {
    if (dirty) return;
    const results = verifyInvestigation(lab, topology);
    setChecks(results);
    labChecked(
      lab.id,
      results.every((check) => check.passed),
    );
    setAttempts((count) => count + 1);
    setNotice("");
  }
  function reset() {
    const fresh = structuredClone(lab.initialTopology);
    setTopology(fresh);
    setDraft(fields(getHost(fresh)));
    setRouteDraft(emptyRoute);
    setChecks(null);
    setAttempts(0);
    setChanges([]);
    setError("");
    setSelectedId(initialSelection);
    setTrace(initialTrace);
    setRevision((value) => value + 1);
    setResetCount((value) => value + 1);
    setNotice(
      "Exercise reset. The original fault is restored; attempts, changes and terminal history are cleared.",
    );
  }
  return {
    topology,
    host,
    router,
    draft,
    setDraft,
    routeDraft,
    setRouteDraft,
    dirty,
    selectedId,
    setSelectedId,
    trace,
    setTrace,
    checks,
    attempts,
    changes,
    notice,
    error,
    revision,
    resetCount,
    apply,
    applyHost,
    addRoute,
    removeRoute,
    verify,
    reset,
    discard() {
      setDraft(applied);
      setRouteDraft(emptyRoute);
      setError("");
      setNotice("Draft discarded. Applied configuration is unchanged.");
    },
  };
}

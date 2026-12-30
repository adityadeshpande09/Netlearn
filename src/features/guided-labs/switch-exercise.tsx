"use client";
import { labChecked } from "@/lib/analytics";
import { useState } from "react";
import type { SwitchLab } from "@/content/switch-labs";
import {
  applyPortChange,
  createSwitchLab,
  editablePorts,
  settingValue,
  switchPaths,
  verifySwitchLab,
} from "@/domain/networking/switch-labs";
import { HostTerminal } from "@/features/network/host-terminal";
import { SimulationSession } from "@/features/network/simulation-session";
import { SwitchDiagnostics } from "./switch-diagnostics";
import { SwitchVerification } from "./switch-verification";
import "./switch-exercise.css";

const positions = {
  "pc-a": { x: 0, y: 0 },
  "pc-b": { x: 300, y: 0 },
  "switch-a": { x: 0, y: 185 },
  "switch-b": { x: 300, y: 185 },
  "pc-c": { x: 0, y: 375 },
  "pc-d": { x: 300, y: 375 },
};
type Probe = { sourceId: string; destinationId: string };
const labels = {
  "interface-state": "Administrative state",
  "access-vlan": "Access VLAN ID",
  "trunk-vlans": "Allowed VLANs",
};

export function SwitchExercise({ lab }: { lab: SwitchLab }) {
  const [topology, setTopology] = useState(() => createSwitchLab(lab.id));
  const ports = editablePorts(lab.id, topology);
  const [portId, setPortId] = useState(ports[0]!.id);
  const port = ports.find((item) => item.id === portId)!;
  const applied = settingValue(lab.id, port);
  const [draft, setDraft] = useState(applied);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ReturnType<
    typeof verifySwitchLab
  > | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [resetCount, setResetCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const [hostId, setHostId] = useState(
    lab.id === "interface-state" ? "pc-b" : "pc-a",
  );
  const [probe, setProbe] = useState<Probe>(switchPaths[0]);
  const dirty = draft !== applied;
  const hostName = (id: string) =>
    topology.devices.find((device) => device.id === id)?.name;
  const peer = switchPaths.find(
    (pair) => pair.sourceId === hostId || pair.destinationId === hostId,
  )!;
  const target = topology.devices.find(
    (device) =>
      device.id ===
      (peer.sourceId === hostId ? peer.destinationId : peer.sourceId),
  )!;
  function apply() {
    const result = applyPortChange(lab.id, topology, portId, draft);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setTopology(result.topology);
    setRevision((value) => value + 1);
    setHistory((items) => [...items, result.description].slice(-20));
    setDraft(
      settingValue(
        lab.id,
        editablePorts(lab.id, result.topology).find(
          (item) => item.id === portId,
        )!,
      ),
    );
    setResults(null);
    setError("");
  }
  function reset() {
    const fresh = createSwitchLab(lab.id);
    const first = editablePorts(lab.id, fresh)[0]!;
    setTopology(fresh);
    setPortId(first.id);
    setDraft(settingValue(lab.id, first));
    setHistory([]);
    setError("");
    setResults(null);
    setRevision(0);
    setProbe(switchPaths[0]);
    setHostId(lab.id === "interface-state" ? "pc-b" : "pc-a");
    setResetCount((count) => count + 1);
  }
  return (
    <>
      <section className="guided-brief" aria-labelledby="switch-objective">
        <p className="eyebrow">SWITCHING · LAYER 2</p>
        <h2 id="switch-objective">{lab.title}</h2>
        <p>{lab.symptom}</p>
        <p>{lab.objective}</p>
        <div className="switch-plan" role="group" aria-label="Intended network">
          <div>
            <strong>VLAN 10</strong>
            <span>PC-A · 192.168.10.10</span>
            <span>PC-B · 192.168.10.20</span>
          </div>
          <div>
            <strong>VLAN 20</strong>
            <span>PC-C · 192.168.20.10</span>
            <span>PC-D · 192.168.20.20</span>
          </div>
        </div>
        <p>
          Each pair uses a /24. Switch A and Switch B connect on Port 3. Both
          VLANs should cross that trunk. There is no router.
        </p>
        <div className="guided-actions">
          <a className="text-link" href="#switch-config">
            Edit a port ↓
          </a>
          <a className="text-link" href="#switch-probes">
            Test a host ↓
          </a>
          <a className="text-link" href="#switch-trace">
            Follow a frame ↓
          </a>
        </div>
        <details className="guided-hints" key={resetCount}>
          <summary>Hint 1: where to look</summary>
          <p>{lab.hints[0]}</p>
          <details>
            <summary>Hint 2: narrow it down</summary>
            <p>{lab.hints[1]}</p>
          </details>
        </details>
      </section>
      <SwitchDiagnostics
        key={"diagnostics-" + resetCount}
        topology={topology}
      />
      <div className="investigation-grid">
        <section
          className="investigation-panel"
          aria-labelledby="switch-config"
        >
          <p className="eyebrow">2 · CONFIGURE</p>
          <h2 id="switch-config" tabIndex={-1}>
            Switch B
          </h2>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              apply();
            }}
          >
            <label htmlFor="switch-port">Port to edit</label>
            <select
              id="switch-port"
              value={portId}
              disabled={dirty}
              onChange={(event) => {
                const next = ports.find(
                  (item) => item.id === event.target.value,
                )!;
                setPortId(next.id);
                setDraft(settingValue(lab.id, next));
                setError("");
              }}
            >
              {ports.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <label htmlFor="switch-setting">{labels[lab.id]}</label>
            {lab.id === "interface-state" ? (
              <select
                id="switch-setting"
                value={draft}
                aria-describedby="switch-help"
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError("");
                }}
              >
                <option value="up">Enabled</option>
                <option value="down">Disabled</option>
              </select>
            ) : (
              <input
                id="switch-setting"
                value={draft}
                maxLength={lab.id === "access-vlan" ? 4 : 160}
                inputMode={lab.id === "access-vlan" ? "numeric" : "text"}
                autoComplete="off"
                spellCheck={false}
                aria-describedby="switch-help"
                onChange={(event) => {
                  setDraft(event.target.value);
                  setError("");
                }}
              />
            )}
            <p id="switch-help">
              {lab.id === "trunk-vlans"
                ? "Enter the complete list, separated by commas. Applying it replaces the old list."
                : lab.id === "access-vlan"
                  ? "Choose one VLAN from 1 to 4094 for untagged host traffic."
                  : "Enabling a port restores carrier only if its cable and peer are also up."}
            </p>
            {dirty && (
              <p>
                Unapplied change. Apply or discard it before switching ports or
                verifying.
              </p>
            )}
            <div className="guided-actions">
              <button className="button" disabled={!dirty} type="submit">
                Apply configuration
              </button>
              <button
                type="button"
                disabled={!dirty}
                className="button button-secondary"
                onClick={() => {
                  setDraft(applied);
                  setError("");
                }}
              >
                Discard draft
              </button>
            </div>
            {error && (
              <p className="investigation-error" role="alert">
                {error}
              </p>
            )}
          </form>
        </section>
        <SwitchVerification
          explanation={lab.explanation}
          results={results}
          dirty={dirty}
          history={history}
          wasReset={resetCount > 0}
          onVerify={() => {
            const checks = verifySwitchLab(topology);
            setResults(checks);
            labChecked(
              lab.id,
              checks.every((check) => check.passed),
            );
          }}
          onReset={reset}
        />
      </div>
      <div id="switch-probes" key={resetCount} tabIndex={-1}>
        <HostTerminal
          topology={topology}
          selectedId={hostId}
          onSelect={setHostId}
          tables={{ arp: {}, mac: {} }}
          onApplyHost={() =>
            "Host settings are fixed. Edit Switch B in the configuration panel."
          }
          onProbe={setProbe}
          configurationVersion={revision}
          tableSourceLabel="no probe since the last change"
          commands={[
            "ip addr",
            "ip neigh",
            "ping " + target.interfaces[0]!.ipAddress,
            "help",
          ]}
        />
      </div>
      <section aria-labelledby="switch-trace">
        <div className="guided-trace-heading">
          <p className="eyebrow">FOLLOW THE FRAME</p>
          <h2 id="switch-trace" tabIndex={-1}>
            {hostName(probe.sourceId)} → {hostName(probe.destinationId)}
          </h2>
          <p>
            Choose a path below or run a terminal ping. Select a trunk event in
            the timeline to inspect its 802.1Q tag. Switch MAC tables reflect
            the selected step.
          </p>
          <div className="guided-actions">
            {switchPaths.map((path) => (
              <button
                key={path.sourceId}
                className="button button-secondary"
                aria-pressed={
                  path.sourceId === probe.sourceId &&
                  path.destinationId === probe.destinationId
                }
                onClick={() => setProbe(path)}
              >
                {path.label}
              </button>
            ))}
          </div>
        </div>
        <SimulationSession
          key={resetCount}
          scenario={{
            ...topology,
            sourceId: probe.sourceId,
            destinationId: probe.destinationId,
            ttl: 64,
          }}
          echoExchange
          canvas={{ positions }}
        />
      </section>
      <details className="lab-model-notes">
        <summary>How this switching model works</summary>
        <p>
          Access links carry untagged frames. The trunk tags every VLAN with
          802.1Q and checks the allowed list at both ends. The model omits
          native VLANs, spanning tree, dynamic negotiation and inter-VLAN
          routing. Every probe starts with empty tables. Switch displays
          summarize simulated state using a subset of common commands.
        </p>
        <p>
          Further reading:{" "}
          <a href="https://www.cisco.com/c/en/us/support/docs/switches/catalyst-6000-series-switches/10599-88.html">
            Cisco’s 802.1Q trunk example
          </a>{" "}
          and{" "}
          <a href="https://docs.kernel.org/networking/bridge.html">
            Linux bridge documentation
          </a>
          .
        </p>
      </details>
    </>
  );
}

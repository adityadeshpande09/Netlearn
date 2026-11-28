"use client";
import type { InvestigationLab } from "@/content/investigation-labs";
import { HostTerminal } from "@/features/network/host-terminal";
import { SimulationSession } from "@/features/network/simulation-session";
import { initialPositions } from "@/features/network/topology-layout";
import { LabRouteConfiguration } from "./lab-route-configuration";
import { LabConfiguration } from "./lab-configuration";
import { useInvestigation } from "./use-investigation";

const emptyTables = { arp: {}, mac: {} };
const positions = { ...initialPositions, "pc-local": { x: 270, y: -170 } };

export function InvestigationExercise({ lab }: { lab: InvestigationLab }) {
  const state = useInvestigation(lab);
  const canvasPositions = state.router
    ? {
        "pc-a": { x: 0, y: 0 },
        "pc-local": { x: 0, y: 180 },
        "switch-a": { x: 240, y: 70 },
        "router-r1": { x: 480, y: 70 },
        "router-r2": { x: 480, y: 330 },
        "switch-b": { x: 240, y: 370 },
        "pc-b": { x: 0, y: 370 },
      }
    : positions;
  const completed =
    state.checks !== null && state.checks.every((check) => check.passed);
  const traceKey = `${state.trace.sourceId}:${state.trace.destinationId}`;
  const traceCheck = lab.checks.find(
    (check) => `${check.sourceId}:${check.destinationId}` === traceKey,
  );
  const sourceName = state.topology.devices.find(
    (device) => device.id === state.trace.sourceId,
  )?.name;
  const targetName = state.topology.devices.find(
    (device) => device.id === state.trace.destinationId,
  )?.name;
  return (
    <>
      <section className="guided-brief" aria-labelledby="guided-objective">
        <p className="eyebrow">INSPECT · DIAGNOSE · CONFIGURE · VERIFY</p>
        <h2 id="guided-objective">{lab.title}</h2>
        <p>{lab.objective}</p>
        <p>{lab.symptom}</p>
        <details className="guided-hints" open>
          <summary>Network address plan</summary>
          <p>{lab.addressPlan}</p>
        </details>
        <div className="guided-actions">
          <a className="text-link" href="#host-terminal">
            1 · Inspect with commands ↓
          </a>
          <a className="text-link" href="#guided-trace">
            Follow the network trace ↓
          </a>
        </div>
        <details className="guided-hints" key={state.resetCount}>
          <summary>Hint 1: where to look</summary>
          <p>{lab.hints[0]}</p>
          <details>
            <summary>Hint 2: narrow it down</summary>
            <p>{lab.hints[1]}</p>
          </details>
        </details>
      </section>
      <HostTerminal
        key={state.resetCount}
        topology={state.topology}
        selectedId={state.selectedId}
        onSelect={state.setSelectedId}
        tables={emptyTables}
        onApplyHost={state.applyHost}
        onProbe={state.setTrace}
        configurationVersion={state.revision}
        tableSourceLabel="no probe since the last configuration change"
        commands={[...lab.diagnostics, "help"]}
      />
      <div className="investigation-grid">
        {state.host && (
          <LabConfiguration
            host={state.host}
            draft={state.draft}
            onChange={state.setDraft}
            dirty={state.dirty}
            onApply={() => state.apply(state.draft)}
            onDiscard={state.discard}
            error={state.error}
            supportedChanges={lab.supportedChanges}
          />
        )}
        {state.router && (
          <LabRouteConfiguration
            router={state.router}
            draft={state.routeDraft}
            onChange={state.setRouteDraft}
            onAdd={state.addRoute}
            onRemove={state.removeRoute}
            onDiscard={state.discard}
            dirty={state.dirty}
            error={state.error}
            onInspect={() => state.setSelectedId(lab.configuration.deviceId)}
          />
        )}
        <section
          className="investigation-panel"
          aria-labelledby="verification-heading"
        >
          <p className="eyebrow">3 · VERIFY</p>
          <h2 id="verification-heading">Does the whole network work?</h2>
          <p>
            Run both checks against the current configuration. Each requires an
            echo reply; local traffic must stay local.
          </p>
          <div className="guided-actions">
            <button
              className="button"
              disabled={state.dirty}
              onClick={state.verify}
            >
              Verify lab
            </button>
            <button className="button button-secondary" onClick={state.reset}>
              Reset exercise
            </button>
          </div>
          <div
            className={`guided-feedback${completed ? " guided-delivered" : ""}`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {state.checks ? (
              <>
                <h3>
                  {completed ? "Lab complete" : "Keep investigating"} ·
                  Verification {state.attempts}
                </h3>
                <ul className="investigation-results">
                  {state.checks.map((result) => (
                    <li key={result.check.id}>
                      <strong>
                        {result.passed ? "Pass" : "Not yet"}:{" "}
                        {result.check.label}
                      </strong>
                      <p>{result.explanation}</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>
                {state.notice ||
                  "Run diagnostics, form a hypothesis, then test the current network. You can verify the original fault before changing anything."}
              </p>
            )}
          </div>
          {completed && (
            <div className="investigation-explanation">
              <h3>Why this works</h3>
              <p>{lab.explanation}</p>
            </div>
          )}
        </section>
      </div>
      {state.changes.length > 0 && (
        <details className="guided-hints" open>
          <summary>Applied changes ({state.changes.length})</summary>
          <ol>
            {state.changes.map((change, index) => (
              <li key={index}>{change}</li>
            ))}
          </ol>
          <p>
            Most recent 20 changes. Previous terminal output is historical; run
            a new command after a configuration change.
          </p>
        </details>
      )}
      <section aria-labelledby="guided-trace">
        <div className="guided-trace-heading">
          <p className="eyebrow">FOLLOW THE EVIDENCE</p>
          <h2 id="guided-trace" tabIndex={-1}>
            Current network trace
          </h2>
          <p>
            {sourceName} → {targetName}, including the reply. A terminal ping
            selects its path here. The trace always uses applied settings;
            playback reset only rewinds it.
          </p>
          <div className="guided-lab-picker">
            <label htmlFor="lab-trace">Path to inspect</label>
            <select
              id="lab-trace"
              value={traceKey}
              onChange={(event) => {
                const check = lab.checks.find(
                  (item) =>
                    `${item.sourceId}:${item.destinationId}` ===
                    event.target.value,
                );
                if (check)
                  state.setTrace({
                    sourceId: check.sourceId,
                    destinationId: check.destinationId,
                  });
              }}
            >
              {!traceCheck && (
                <option value={traceKey}>
                  Latest terminal ping · {sourceName} → {targetName}
                </option>
              )}
              {lab.checks.map((check) => (
                <option
                  key={check.id}
                  value={`${check.sourceId}:${check.destinationId}`}
                >
                  {check.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <SimulationSession
          key={state.resetCount}
          scenario={{ ...state.topology, ...state.trace, ttl: 64 }}
          echoExchange
          canvas={{
            positions: canvasPositions,
            selectedId: state.selectedId,
            onSelect: state.setSelectedId,
          }}
        />
      </section>
      <details className="lab-model-notes">
        <summary>Model limits and technical references</summary>
        <p>
          This is a deterministic teaching model, not a Linux VM. Only the
          settings exposed by this exercise can be edited. Routers use the
          configuration form and inspector; the terminal supports hosts only.
          Ping uses modeled requests and replies; no real packets, RTT,
          firewall, proxy ARP or ICMP error replies are generated. Every probe
          begins with empty ARP/MAC tables, then its reply reuses what the
          request learned. The terminal’s neighbor table describes its latest
          probe, not a live OS cache.
        </p>
        <p>
          Local/remote decisions follow{" "}
          <a href="https://www.rfc-editor.org/rfc/rfc1122.html#section-3.3.1.1">
            RFC 1122 §3.3.1.1
          </a>
          ; router prefix selection follows{" "}
          <a href="https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3">
            RFC 1812 §5.2.4.3
          </a>
          ; echo exchanges follow{" "}
          <a href="https://www.rfc-editor.org/rfc/rfc792.html">RFC 792</a>. The
          command subset is informed by the{" "}
          <a href="https://man7.org/linux/man-pages/man8/ip-route.8.html">
            Linux ip-route manual
          </a>
          .
        </p>
      </details>
    </>
  );
}

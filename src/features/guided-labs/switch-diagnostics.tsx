import { useState } from "react";
import {
  inspectSwitch,
  switchCommands,
  labSwitch,
} from "@/domain/networking/switch-labs";
import type { NetworkTopology } from "@/domain/networking/types";
import {
  linkState,
  portMembership,
  portPeer,
} from "@/domain/networking/switching";

export function SwitchDiagnostics({ topology }: { topology: NetworkTopology }) {
  const [command, setCommand] = useState<(typeof switchCommands)[number]>(
    switchCommands[0],
  );
  return (
    <section
      className="switch-evidence"
      aria-labelledby="switch-evidence-heading"
    >
      <p className="eyebrow">1 · INSPECT</p>
      <h2 id="switch-evidence-heading">Compare the switches</h2>
      <p>
        These are the applied settings. Port 4 is an unused spare on each
        switch.
      </p>
      <div className="switch-pair">
        {["switch-a", "switch-b"].map((id) => {
          const device = labSwitch(topology, id);
          return (
            <section
              className="switch-face"
              key={id}
              aria-label={device.name + " port map"}
            >
              <h3>{device.name}</h3>
              <ul>
                {device.interfaces.map((port) => {
                  const peer = portPeer(topology, {
                    deviceId: id,
                    interfaceId: port.id,
                  });
                  const config = portMembership(port);
                  const state = linkState(topology, device, port);
                  return (
                    <li key={port.id}>
                      <span>
                        {port.name}{" "}
                        <strong>{peer?.device.name ?? "Spare"}</strong>
                      </span>
                      <span
                        className="switch-vlan"
                        data-vlan={
                          config.mode === "access" ? config.vlan : "trunk"
                        }
                      >
                        {config.mode === "access"
                          ? "VLAN " + config.vlan
                          : "Trunk · " + config.allowed.join(", ")}
                      </span>
                      <span className="switch-state" data-up={state === "Up"}>
                        {state}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <details className="guided-hints">
        <summary>Inspect switch commands</summary>
        <div className="guided-actions">
          {switchCommands.map((item) => (
            <button
              key={item}
              className="button button-secondary"
              aria-pressed={command === item}
              onClick={() => setCommand(item)}
            >
              <code>{item}</code>
            </button>
          ))}
        </div>
        <div className="switch-pair" aria-live="polite">
          {["switch-a", "switch-b"].map((id) => (
            <pre
              key={id}
              tabIndex={0}
              aria-label={labSwitch(topology, id).name + " command output"}
            >
              {inspectSwitch(topology, id, command)}
            </pre>
          ))}
        </div>
      </details>
    </section>
  );
}

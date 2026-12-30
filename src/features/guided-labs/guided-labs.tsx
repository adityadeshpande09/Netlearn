"use client";
import { switchLabs } from "@/content/switch-labs";
import { SwitchExercise } from "./switch-exercise";
import { useState } from "react";
import { guidedLabs } from "@/content/guided-labs";
import { investigationLabs } from "@/content/investigation-labs";
import { InvestigationExercise } from "./investigation-exercise";
import { GuidedExercise } from "./trace-exercise";
import "./guided-labs.css";
import "./investigations.css";

export function GuidedLabs() {
  const [labId, setLabId] = useState("gateway");
  const investigation = investigationLabs.find((lab) => lab.id === labId);
  const switching = switchLabs.find((lab) => lab.id === labId);
  const trace = guidedLabs.find((lab) => lab.id === labId);
  return (
    <div className="guided-labs">
      <div className="guided-lab-picker">
        <label htmlFor="guided-lab">Choose an exercise</label>
        <select
          id="guided-lab"
          value={labId}
          onChange={(event) => setLabId(event.target.value)}
          aria-describedby="guided-lab-storage"
        >
          <optgroup label="Hands-on configuration">
            {investigationLabs.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Switching · VLANs and interfaces">
            {switchLabs.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.title}
              </option>
            ))}
          </optgroup>
          <optgroup label="Guided trace exercises">
            {guidedLabs
              .filter((lab) => lab.id !== "gateway")
              .map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.title}
                </option>
              ))}
          </optgroup>
        </select>
        <p id="guided-lab-storage">
          Practice stays on this page. Switching exercises or reloading restores
          the starting network. Labs do not mark lessons complete.
        </p>
      </div>
      {switching ? (
        <SwitchExercise key={labId} lab={switching} />
      ) : investigation ? (
        <InvestigationExercise key={labId} lab={investigation} />
      ) : trace ? (
        <GuidedExercise key={labId} lab={trace} />
      ) : null}
    </div>
  );
}

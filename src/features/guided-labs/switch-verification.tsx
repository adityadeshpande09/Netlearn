import type { verifySwitchLab } from "@/domain/networking/switch-labs";

export function SwitchVerification({
  explanation,
  results,
  dirty,
  history,
  wasReset,
  onVerify,
  onReset,
}: {
  explanation: string;
  results: ReturnType<typeof verifySwitchLab> | null;
  dirty: boolean;
  history: string[];
  wasReset: boolean;
  onVerify: () => void;
  onReset: () => void;
}) {
  const solved = !dirty && results?.every((check) => check.passed);
  return (
    <section className="investigation-panel" aria-labelledby="switch-verify">
      <p className="eyebrow">3 · VERIFY</p>
      <h2 id="switch-verify">Can both pairs communicate?</h2>
      <p>
        Test both round trips and check where each host’s ARP broadcasts go.
      </p>
      <div className="guided-actions">
        <button className="button" disabled={dirty} onClick={onVerify}>
          Verify lab
        </button>
        <button className="button button-secondary" onClick={onReset}>
          Reset exercise
        </button>
      </div>
      <div
        className={"guided-feedback" + (solved ? " guided-delivered" : "")}
        role="status"
        aria-atomic="true"
      >
        {dirty ? (
          <p>Apply or discard the port change to verify the network.</p>
        ) : results ? (
          <>
            <h3>{solved ? "Lab complete" : "Keep investigating"}</h3>
            <ul className="investigation-results">
              {results.map((check) => (
                <li key={check.label}>
                  <strong>
                    {check.passed ? "Pass" : "Not yet"} · {check.label}
                  </strong>
                  <p>{check.detail}</p>
                </li>
              ))}
            </ul>
            {solved && (
              <>
                <h3>Why this works</h3>
                <p>{explanation}</p>
              </>
            )}
          </>
        ) : (
          <p>
            {history.length
              ? "Configuration applied. Verify again to test the new settings."
              : wasReset
                ? "Exercise reset. The original fault is back."
                : "Verify the starting network to see which checks fail."}
          </p>
        )}
      </div>
      {history.length > 0 && (
        <details open className="guided-hints">
          <summary>Applied changes ({history.length})</summary>
          <ol>
            {history.map((change, index) => (
              <li key={index}>{change}</li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}

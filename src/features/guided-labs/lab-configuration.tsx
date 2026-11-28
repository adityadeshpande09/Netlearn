import type { HostDevice } from "@/domain/networking/types";

type Draft = { prefix: string; gateway: string };
export function LabConfiguration({
  host,
  draft,
  onChange,
  onApply,
  onDiscard,
  dirty,
  error,
  supportedChanges,
}: {
  supportedChanges: readonly ("prefix" | "gateway")[];
  host: HostDevice;
  draft: Draft;
  onChange: (draft: Draft) => void;
  onApply: () => void;
  onDiscard: () => void;
  dirty: boolean;
  error: string;
}) {
  return (
    <section
      className="investigation-panel"
      aria-labelledby="configuration-heading"
    >
      <p className="eyebrow">2 · CONFIGURE</p>
      <h2 id="configuration-heading">{host.name} configuration</h2>
      <p>
        Assigned IPv4: <code>{host.interfaces[0]?.ipAddress}</code>. Addresses,
        other devices and cables stay fixed.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onApply();
        }}
        aria-describedby="draft-note"
      >
        <label htmlFor="lab-prefix">Prefix length</label>
        <input
          disabled={!supportedChanges.includes("prefix")}
          id="lab-prefix"
          inputMode="numeric"
          value={draft.prefix}
          maxLength={2}
          required
          onChange={(event) =>
            onChange({ ...draft, prefix: event.target.value })
          }
        />
        <label htmlFor="lab-gateway">Default gateway</label>
        <input
          disabled={!supportedChanges.includes("gateway")}
          id="lab-gateway"
          value={draft.gateway}
          maxLength={15}
          spellCheck={false}
          autoComplete="off"
          placeholder="None"
          onChange={(event) =>
            onChange({ ...draft, gateway: event.target.value })
          }
        />
        <p id="draft-note">
          {dirty
            ? "Unapplied draft. Probes use the applied configuration; apply or discard before verifying."
            : "These are the applied settings. A valid address can still be the wrong gateway—test it."}
        </p>
        <div className="guided-actions">
          <button type="submit" className="button" disabled={!dirty}>
            Apply configuration
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={!dirty}
            onClick={onDiscard}
          >
            Discard draft
          </button>
        </div>
        {error && (
          <p role="alert" className="investigation-error">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

import { useRef } from "react";
import { routerRoutes } from "@/domain/networking/topology";
import type { RouteDraft } from "@/domain/networking/investigation-routes";
import type { RouterDevice } from "@/domain/networking/types";

export function LabRouteConfiguration({
  router,
  draft,
  onChange,
  onAdd,
  onRemove,
  onDiscard,
  dirty,
  error,
  onInspect,
}: {
  router: RouterDevice;
  draft: RouteDraft;
  onChange: (draft: RouteDraft) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onDiscard: () => void;
  dirty: boolean;
  error: string;
  onInspect: () => void;
}) {
  const networkInput = useRef<HTMLInputElement>(null);
  const connected = routerRoutes(router).slice(0, router.interfaces.length);
  const portName = (id: string) =>
    router.interfaces.find((port) => port.id === id)?.name ?? id;
  return (
    <section
      className="investigation-panel"
      aria-labelledby="configuration-heading"
    >
      <p className="eyebrow">2 · CONFIGURE</p>
      <h2 id="configuration-heading">{router.name} static routes</h2>
      <p>
        Interfaces, cables, host gateways and the other router stay fixed.
        Connected routes are automatic.
      </p>
      <a href="#guided-trace" className="text-link" onClick={onInspect}>
        Inspect this router’s route selection ↓
      </a>
      <h3>Connected routes · fixed</h3>
      <ul className="lab-route-list">
        {connected.map((route) => (
          <li key={route.interfaceId}>
            <code>
              {route.network}/{route.prefixLength}
            </code>{" "}
            on {portName(route.interfaceId)}
          </li>
        ))}
      </ul>
      <h3>Static routes</h3>
      {router.routes.length === 0 ? (
        <p>No static routes configured.</p>
      ) : (
        <ul className="lab-route-list">
          {router.routes.map((route, index) => (
            <li key={`${route.network}/${route.prefixLength}`}>
              <span>
                <code>
                  {route.network}/{route.prefixLength}
                </code>{" "}
                via {route.nextHop || "on-link"} on{" "}
                {portName(route.interfaceId)}
              </span>
              <button
                type="button"
                className="button button-secondary"
                disabled={dirty}
                aria-label={`Remove route ${route.network}/${route.prefixLength}`}
                onClick={() => {
                  onRemove(index);
                  networkInput.current?.focus();
                }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        aria-describedby="route-draft-note"
        onSubmit={(event) => {
          event.preventDefault();
          onAdd();
        }}
      >
        <label htmlFor="lab-route-network">Destination network / prefix</label>
        <input
          ref={networkInput}
          id="lab-route-network"
          value={draft.network}
          maxLength={18}
          required
          spellCheck={false}
          placeholder="Network/prefix"
          onChange={(event) =>
            onChange({ ...draft, network: event.target.value })
          }
        />
        <label htmlFor="lab-route-next-hop">Next-hop IPv4 address</label>
        <input
          id="lab-route-next-hop"
          value={draft.nextHop}
          maxLength={15}
          spellCheck={false}
          placeholder="Blank means on-link"
          onChange={(event) =>
            onChange({ ...draft, nextHop: event.target.value })
          }
        />
        <label htmlFor="lab-route-interface">Outgoing interface</label>
        <select
          id="lab-route-interface"
          value={draft.interfaceId}
          required
          onChange={(event) =>
            onChange({ ...draft, interfaceId: event.target.value })
          }
        >
          <option value="" disabled>
            Choose an interface
          </option>
          {router.interfaces.map((port) => (
            <option key={port.id} value={port.id}>
              {port.name} · {port.ipAddress}/{port.prefixLength}
            </option>
          ))}
        </select>
        <p id="route-draft-note">
          {dirty
            ? "Unapplied route draft. Add it or clear it before verifying or removing routes."
            : "To replace a route, remove it first, then add the corrected entry. Addresses are normalized to their network prefix. Up to eight static routes."}
        </p>
        <div className="guided-actions">
          <button className="button" type="submit">
            Add static route
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={!dirty}
            onClick={onDiscard}
          >
            Clear route draft
          </button>
        </div>
        {error && (
          <p className="investigation-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

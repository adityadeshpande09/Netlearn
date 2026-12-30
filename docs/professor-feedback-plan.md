# Professor-feedback implementation plan

Focus on diagnosis of prepared networks, guided packet explanations, and visual
subnet partitioning. Keep Vercel and the current stack; no AWS migration.
Each unit needs a separate review and owner approval before staging/committing.

1. **Retire the public builder — deployed (`a0db588`).** Remove navigation and promotional links;
   permanently redirect `/playground` to `/labs/troubleshooting`. Emphasize labs
   without replacing the visual identity. Preserve saved browser data. Keep
   internal builder modules temporarily for extraction in unit 2. Retire only
   obsolete builder browser tests; retain domain/storage tests and move shared
   inspector tests to the remaining routes. React Flow remains required.
   Proposed commit: `Focus NetLearn on troubleshooting`.
2. **Add a reusable investigation framework and first labs — release approved November 28.** Define typed
   objectives, initial topology/configuration, fault, diagnostics, supported
   repairs, connectivity criteria, hints and explanations outside React. Reuse
   the simulator, terminal engine, route lookup, canvas and inspectors. Replace
   repair-choice quizzes with inspect → diagnose → configure → verify controls.
   Start with wrong mask and gateway cases, including local versus remote ping;
   the owner then authorized four more before committing this unit. All six now
   cover source/return gateways, masks, missing routes, unreachable next hops and
   longest-prefix selection. They support applied configuration, shared terminal diagnostics, local/remote
   round-trip verification, hints, change history and reset. Verify return paths and show configuration
   changes. Extract useful terminal/editor modules before deleting builder-only
   code. Router exercises expose guarded static-route forms and retain fixed
   connected routes. Proposed commit: `Add hands-on troubleshooting labs`.
3. **Add VLAN, trunk and interface-state labs — implemented for review.**
   Exercises 07–09 share VLAN-aware ARP, MAC learning, 802.1Q inspection and
   link state. Switch diagnostics reflect the current configuration. Verification
   requires two successful round trips and isolation of the two broadcast domains.
   Proposed commit: `Add switch troubleshooting labs`.
4. **Animate subnet partitioning.** Reuse `splitSubnet`, including its bounded
   16-result pagination. Keep the parent network while selecting a child; show
   borrowed bits, boundaries, ranges and counts with /31 and /32 caveats. Animate
   actual divisions with reduced-motion support; group large spaces. Preserve
   the calculator. Proposed commit: `Visualize subnet splitting`.
5. **Guide Packet Journey.** Add a pure event-to-learning-segment mapping without
   rewriting the engine. Separate simulation, guided segments, animation state
   and controls. Use contextual inline explanations, slower playback, pauses at
   major decisions and Continue/Previous. Make headers/timeline secondary and
   add limited prediction checkpoints. Proposed commit:
   `Guide the packet journey step by step`.

Run format, lint, typecheck, unit tests, production build and applicable browser
tests for every unit. Cover keyboard, reduced motion, narrow screens and enlarged
text. Update teaching limits and sources as semantics change. Advertise only
working functionality. The echo-reply engine is included as a prerequisite for
the hands-on labs. Unfinished workspace sharing remains outside this release.

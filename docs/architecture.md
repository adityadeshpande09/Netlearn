# NetLearn architecture

## Professor-feedback transition

The public product now emphasizes Learn, Troubleshooting Labs, Packet Journey
and Subnet Visualizer. `/playground` permanently redirects to labs; no public
page imports the builder. The shared host terminal now lives in `features/network`. Builder-only modules
and saved-data decoders remain internal for later cleanup. Their descriptions below document
retained code, not currently accessible features. Existing browser saves are not
deleted. React Flow, networking logic and shared inspectors remain in use.
See [the staged implementation plan](professor-feedback-plan.md).

The app combines nine original lessons, local progress, and interactive teaching tools, including guided troubleshooting. It has fifteen public content routes, a legacy Playground redirect, and custom 404 recovery. Supabase optionally provides email-code authentication and account lesson progress; guest learning works without it.

## Stack and rendering

Next.js 16.4.5 App Router, React/React DOM 19.2.8, strict TypeScript, Tailwind CSS 4, Motion 13.2.0, Lucide React 1.43.0, and @xyflow/react 12.11.6. The pnpm lockfile records exact resolved dependencies. Node 22.21.1 and pnpm 11.19.0 are the validated local runtime.

Pages and layout are Server Components. Lesson prose stays on the server; client components receive just the data their interactions need. All current pages prerender. The React Flow canvas is loaded through next/dynamic with ssr:false inside a client component. Lightweight topology positions and types live separately so importing the Playground does not eagerly load the canvas library.

Geist Sans and Mono use next/font. Builds need Google Fonts access; visitors receive self-hosted fonts. Recheck current framework advisories before public deployment. ESLint 9 is deprecated upstream but matches this Next plugin set's peer support; revisit when compatible upgrades are available. jsdom 29 supports the current Node patch.

## Source boundaries

| Directory                   | Responsibility                                                        |
| --------------------------- | --------------------------------------------------------------------- |
| src/app                     | Routes, metadata, page composition, design tokens                     |
| src/components              | Shared navigation, footer, motion preferences                         |
| src/content                 | Typed lesson and quiz content                                         |
| src/domain/networking       | Pure addressing, subnet, topology, and simulation logic               |
| src/features/network        | Reusable trace playback, canvas, and inspectors                       |
| src/features/packet-journey | Fixed lesson topology and scenario selection                          |
| src/features/guided-labs    | Investigation state, configuration, verification, and trace exercises |
| src/features/subnet         | Input, binary explanation, subnet facts and splitting                 |
| src/features/playground     | Workspace state, device/route/cable editors                           |
| src/repositories/progress   | Versioned storage boundary and validation                             |
| src/features/progress       | Completion store and React subscription                               |

Networking code cannot import React, Next, or UI modules; ESLint enforces the boundary. Native controls cover the current interface needs without an extra component framework. The small progress record uses an explicit runtime validator rather than a schema dependency.

## Simulation

Discriminated unions model hosts, switches, routers, and events. simulatePacket validates a scenario and deterministically returns events with copied packet, Ethernet-header, ARP-table, and MAC-table snapshots. It does not mutate inputs or use browser APIs. Internal tables use Maps; snapshots create own entries for every device to avoid inherited-property collisions.

The engine checks local/remote destinations, gateways, ARP broadcast/reply paths, switch learning, longest matching routes, TTL, Ethernet re-encapsulation, and delivery or an explained drop. ARP broadcasts traverse every connected switch branch but stop at hosts/router interfaces. Layer-2 cycles and invalid addressing/cables are rejected before execution.

The UI presentation clock selects an existing event. Play/pause, step, reset, speed, and timeline selection never affect networking decisions. Changes to a scenario reset playback. Custom React Flow nodes show devices; edges show the active local transfer. Device tables and text explanations expose the same information without relying on motion, color, or dragging.

Every event also carries a typed packet-header snapshot. Pure serializers in packet-headers.ts encode Ethernet II, ARP, option-free IPv4, and a fixed ICMP echo message; the Internet checksum implementation supplies real IPv4/ICMP checksums. ARP sender/target fields come from the actual selected interfaces and next hop. The current/last/no-frame context distinguishes wire envelopes from the retained IP datagram. Existing compact packet/frame snapshots remain available to the canvas. The shared inspector renders native disclosures, field descriptions/widths, and hexadecimal bytes in both labs, with no new dependencies or persistence changes.

The homepage animation is a simplified fixed illustration; it makes no protocol decisions. The lab and Playground use the actual event engine. See [model limitations](model-limitations.md) for explicit teaching assumptions.

## ICMP echo exchanges

`simulatePacket` retains the request-only teaching trace. `simulateEchoExchange`
calls the same private forwarding function for each leg, swapping endpoints and
using a fresh reply TTL of 64. The reply receives cloned request-final ARP/MAC
tables, preserving earlier event snapshots. Typed leg labels and a distinct
exchange outcome prevent outward delivery from being mistaken for ping success.
Both legs serialize their own ICMP and IPv4 checksums. Ping uses the exchange;
traceroute deliberately retains outward probes and its explicit limitations.

## Route selection

The router inspector and simulator share `explainRouteSelection` in the pure
topology module; `selectRoute` returns its selected entry. The explanation
retains routing-table order and labels every candidate's source and match.
The route-selection component owns only the lookup destination and example
mode. It does not mutate topology or simulation state. Its example table uses
the same lookup, and changing the selected router or scenario destination
resets the lookup context.

## Guided troubleshooting

`content/investigation-labs.ts` and `content/routing-investigation-labs.ts` declare prepared topology, editable host or router, allowed
settings, diagnostics, symptoms, hints, objectives, fault metadata and connectivity
criteria. `domain/networking/investigations.ts` validates changes without mutating
the baseline. `investigation-routes.ts` adds/removes static routes only on the declared router, validates and normalizes CIDR input, rejects duplicate prefixes, and caps entries at eight. Connected routes and other devices stay fixed;
verification executes the shared echo-exchange engine for every declared path.
Completion requires replies and the intended local/routed forwarding behavior,
not a UI answer key. The wrong-mask exercise rejects a local detour through the
router even if the echo exchange completes.

`use-investigation.ts` owns page-local configuration, drafts, selected path,
verification and bounded change history. Every applied change invalidates prior
verification and probe tables. Pending drafts block terminal writes and lab
verification. Reset and exercise switches recreate the initial state. No lab
progress is persisted or synchronized, and lessons are not marked complete.

The shared terminal in `features/network/host-terminal.tsx` uses the same domain
commands as the retained internal builder. Ping supplies the selected trace's
endpoints; it does not change topology or claim lab completion. Versioned probe
snapshots prevent `ip neigh` from showing old configuration data while preserving
command history. Configuration forms and terminal route additions both use the
same guarded update path. Only the declared host can change in host exercises. Routing exercises keep all hosts fixed and expose router static routes through a form; the terminal remains host-only.
`SimulationSession` renders the actual applied topology with request/reply events.

The earlier cable, TTL and missing-return-gateway choice exercises remain under
Guided trace exercises. Their pure baseline/repair builders and original/repaired
trace comparison are preserved. No new dependencies or backend services are added.

## Subnets

IPv4 parsing accepts four strict decimal octets; arithmetic uses safe JavaScript numbers rather than signed 32-bit shifts. The calculator handles /0 through /32, distinguishes point-to-point /31 and host /32 cases, and reports masks, ranges, counts, and binary boundaries. Splitting creates at most 16 child results per page even for /0 to /32.

## Progress

The curriculum's typed slug list drives progress validation and lesson totals. Week 4 appends ARP, ICMP/Ping, and subnetting without changing existing slugs or the guest storage version. An additive database migration expands the completion constraint to the same eight slugs, preserving existing rows and timestamps. Apply migrations in order before releasing the expanded curriculum with accounts enabled.

A stable useSyncExternalStore subscription avoids browser storage reads during server rendering. Versioned completion records are validated and normalized. Invalid/future records are preserved. Failed reads or writes fall back to tab memory, retaining progress across client navigation; a full reload loses that fallback. Storage events synchronize successful writes across tabs on the same origin. Guest progress stores no personal data or quiz-answer history. With accounts configured, Supabase Auth receives the sign-in email and manages session cookies; the progress table stores user ID, lesson slug, and completion timestamp.

## Design and accessibility

The homepage uses a scoped CSS module for its warm paper background, activity
links, and compact curriculum list. It remains a Server Component; only the
existing packet demonstration needs client state. Main navigation exposes guided
labs directly. The learning dashboard identifies the next unfinished lesson and
offers practice after completion. Simulation help uses a native disclosure so
instructions are available without hiding the working controls or adding state.

Shared color, spacing, type, radius, and duration tokens support the navy/blue/mint identity. Semantic headings, skip navigation, visible focus, native radio questions, live feedback, and Escape-to-close mobile navigation are shared conventions. Simulation controls, device selectors, and cable/configuration forms provide keyboard access. Scrollable tables are focusable. OS reduced motion suppresses moving particles and nonessential transitions while retaining step-by-step text.

Vitest/Testing Library cover observable logic and storage behavior. Playwright tests the production build with axe, responsive sizes, enlarged text, keyboard interactions, and motion preferences. Automated checks are not accessibility certification or a substitute for user testing with assistive technology.

## Deployment

The standard Next.js build runs on Vercel at https://netlearn-ad.vercel.app. Guest mode requires no environment variables. Accounts require the two public Supabase settings, all completion migrations, and email configuration described in [account setup](accounts-setup.md). Deployment, pushes, and Git commits remain separate owner approvals. See [deployment](deployment.md) for the release procedure.

The deployment preflight reuses the application configuration parser and Next's
environment loader. Normal builds validate settings before compilation: empty
settings mean guest mode and invalid supplied settings fail. Optional online
checks use bounded, read-only requests without logging keys or responses and
do not certify email delivery or authenticated database isolation. vercel.json
sets the standard framework and commands. Browser-test runners override public
settings and use an ignored .next-test directory, preserving the normal preview
build and avoiding requests to a live project.

## Saved playgrounds (Week 2)

A separate versioned playground repository stores named snapshots of topology, positions, packet endpoints, and TTL. Structural decoding bounds data and validates references without requiring a working simulation, so disconnected or incorrectly addressed experiments remain saveable. New snapshots have distinct names; existing snapshots are never silently overwritten. Each mutation reloads the latest library so it preserves other tabs' saved entries. Storage events refresh only the saved list, never the active canvas. Malformed/future records remain untouched; unavailable/full storage reports failure without pretending to save.

The client library uses useSyncExternalStore with a stable server snapshot. Explicit loads restore configuration together and reset playback through the workspace revision. Newly generated device IDs and MACs are checked against loaded data. Native confirmation dialogs protect workspace replacement and deletion; unapplied device and route drafts disable snapshot saving until applied. No dependency, account, environment variable, or remote service is needed for this unit.

## Workspace file transfer

Workspace file transfer is independent of accounts. A versioned, size-bounded
JSON envelope delegates to the same `decodeWorkspace` used for browser saves.
The client prepares a Blob download or reads a selected file locally. Unknown
fields are stripped and malformed versions/data are rejected before any state
change. A native dialog confirms replacement through `loadWorkspace`, preserving
saved snapshots while resetting editor and playback state.

## Accounts and synced progress (Week 2)

The browser uses @supabase/ssr 0.12.7 with @supabase/supabase-js 2.116.0 for cookie-backed email-code sessions. The account store verifies identity with getUser, immediately clears previous identities on account changes, and ignores stale asynchronous results. The proxy refreshes cookie sessions through getClaims on account/learning routes and prevents shared caching of cookie-bearing responses. Public content stays prerendered; no personal account data is rendered into cached HTML. Database row policies, not client state, authorize every progress read and insert.

The existing synchronous guest repository is preserved separately. A pure asynchronous account store unions confirmed rows with pending completions and inserts only new rows, ignoring duplicates. It never auto-imports browser progress. Sign-out/account changes clear account memory and return to untouched guest progress. Unconfirmed account completions stay in tab memory, with visible failure/retry feedback and a leave-page warning while changes are pending. Refresh happens on login, window focus, reconnect, and explicit retry. There is no realtime subscription or cloud playground storage in this unit.

Unit tests cover stale sessions, account changes, offline retries, duplicate writes, and response validation. A separate browser suite intercepts Supabase requests to exercise the real client and screens; it does not verify actual email delivery, token signatures, or the remote database. SQL tests and a real two-account/two-device check remain required before release. See [account setup](accounts-setup.md) for setup and exact validation boundaries.

The host terminal delegates strict command parsing and output formatting to
`domain/networking/host-commands.ts`. Diagnostics call the existing pure simulator;
there is no second forwarding engine or server execution endpoint. The client
component owns bounded per-host histories, drafts and diagnostic snapshots.
`SimulationSession.renderTools` exposes the selected typed event to the terminal.

Default-route commands return a validated `updatedHost` value without mutating
inputs. The workspace applies it through the same topology state as the forms,
refreshes the device editor, and recalculates the simulation. Terminal repairs
retain histories but clear all diagnostic snapshots. External topology changes
increment a separate terminal revision and reset sessions. Unapplied editor
drafts block terminal mutations so they cannot be silently overwritten.

## Detailed virtualization lesson

The ninth lesson is isolated in `content/virtualization-lesson.ts`: 13 sections,
four optional reasoning checkpoints, six glossary terms and a completion quiz.
The shared typed model adds optional checkpoints and source links. Long lessons
receive an anchored outline; original short lessons retain their content and quiz
flow. The virtualization diagram is server-rendered semantic HTML with responsive
CSS. It is explanatory, not an extension of the packet simulation engine.
Guest progress retains version 1; account progress requires the additive
`202611240001_virtualization_lesson.sql` constraint migration before release.

## Switching investigations

The presentation layer reads the same topology as the host terminal. The
`switching.ts` module supplies link state for `ip addr` and switch diagnostics.
Its `crossLink` function tests both ports and records the wire tag and the
VLAN at either end. In `topology.ts`, `ethernetTree` uses this rule for both
broadcast and unicast paths. The simulator scopes learned MAC addresses by
VLAN and passes the wire tag to the header serializer and inspector.

`switch-labs.ts` defines prepared networks, restricts edits to the exercise
and derives switch command output from the applied topology. `verifySwitchLab`
runs two complete echo exchanges and independently examines ARP flooding from
every host. A missing IP route alone cannot prove broadcast isolation. React
owns drafts, feedback and change history. Reset rebuilds the initial network.

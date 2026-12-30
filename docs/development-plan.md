# NetLearn development plan

The current product direction and next commit boundaries are documented in
[the professor-feedback plan](professor-feedback-plan.md). The custom topology
builder is being retired in favor of prepared troubleshooting investigations.
Earlier milestones below remain a historical record, not promises that retired
features are still publicly accessible. Vercel hosting and deferred account setup
remain unchanged.

On September 10 the owner authorized completion of all Week 1 as one reviewable batch. This supersedes earlier daily implementation pauses. The owner later separately approved the initial Week 1 commit and push to the public Netlearn repository. Website deployment remains a separate step.

## Week 1 implemented scope

1. Foundation: Next.js, strict TypeScript, package management, code checks, project conventions, responsive shell, design tokens, and 404 recovery.
2. Learning: purposeful animated homepage, typed curriculum, five original lessons, diagrams, retryable prediction questions, hints, completion, and local progress.
3. Packet Journey: pure network models and deterministic engine; ARP, switching, routing, TTL and Ethernet changes; playback, timeline, packet inspector and device tables.
4. Subnet Visualizer: strict input validation, /0–/32 results, binary boundary, prefix slider, special cases and paginated child networks.
5. Network Playground: custom React Flow devices, add/remove/move, interface and static route configuration, cables, source/destination/TTL selection, explained delivery/failure, keyboard form alternatives.
6. Integration and release preparation: route navigation, lesson-to-tool links, responsive and reduced-motion behavior, unit/browser/accessibility validation, model and deployment documentation.

This list describes the actual delivered boundaries, not fabricated daily commit history. The original long conversation was truncated after the Packet Journey sequence; the exact Day 4–7 subdivisions were not retrievable. Its complete Week 1 feature criteria and Git approval workflow were available and guide this batch.

## Week 1 exclusions

No backend/database, authentication, AI tutor, multiplayer, dynamic routing protocols, IOS emulator, badges, streaks, or leaderboards. Playground topology is temporary; only lesson completion persists. Public deployment is an eventual separately approved step.

## Review and commit

The first application commit includes the entire Week 1 app and follows the repository's initial README commit. Present the exact files, architecture decisions, dependency changes, checks and limitations in a dated review report before asking for approval. Do not stage until approved. A commit approval covers one stated commit only; it does not authorize a push, publication, or Week 2 work.

## Week 2

The owner requested saved playgrounds, accounts with synced progress, and a more detailed Packet Journey. Work proceeds in reviewable units; this request does not authorize staging, commits, pushes, or website deployment.

1. **Saved playgrounds — committed and pushed:** named browser snapshots, safe loading/deletion, restored device/cable/layout/packet settings, validation of stored data, clear storage-failure feedback, and preservation of unapplied device drafts. No account is required.
2. **Accounts and synced progress — code committed and pushed:** Supabase cookie authentication, guest learning preserved, explicit import of local completion, per-user completion rows, access policies, and cross-device synchronization. A project URL and publishable key plus database setup are still required for real integration testing. Never request or expose a service-role key.
3. **Packet details — carried into Week 3:** selected by the owner as the next implementation unit below.

For each unit, implement and validate, present the exact proposed files and a short commit message, then wait for the owner's approval before committing or starting the next unit.

## Week 3

The owner selected detailed packet headers and protocol explanations as the first Week 3 unit. The shared inspector in Packet Journey and Playground shows typed Ethernet II, ARP, IPv4, and ICMP snapshots, field sizes, protocol explanations, and serialized hexadecimal bytes. ARP traffic is separate from the waiting IPv4 datagram. IPv4 and ICMP checksums are computed from the modeled bytes; TTL and checksum changes are highlighted at the routing step. Expandable fields preserve a readable default view and keyboard access.

This unit added no services or dependencies. It retains a one-way ICMP echo request, without TCP/UDP, reply traffic, fragmentation, NAT, or live packet capture. Account setup and live verification are still pending separately.

Packet details were committed as `9914e36` and pushed with owner approval.

### Guided labs and hosting preparation — committed and pushed

The owner approved Week 3 completion and its commit/push as `30e9652`, then
deployed the website on Vercel. Live Supabase setup remains deferred.

- Guided troubleshooting at /labs/troubleshooting covers a missing default
  gateway, a disconnected router cable causing ARP failure, and TTL exhaustion.
  Students inspect the original failure, choose a repair, and compare the actual
  simulator result using the shared trace and packet inspector. Each attempt
  starts from the broken baseline; hints and reset support retries. Attempts
  stay on the page and do not affect lesson completion.
- Hosting preparation includes Vercel configuration, a safe deployment
  preflight, isolated guest/account browser validation, an email-code template,
  and read-only database verification. Empty account settings support guest
  mode; invalid supplied settings fail the build preflight.

The hosted guest site is at https://netlearn-ad.vercel.app. Live email delivery
and authenticated database isolation remain separate verification steps. A
passing local build or mocked account test does not finish those checks. See
accounts-setup.md and deployment.md.

## Week 4 — curriculum expansion and release review

The owner authorized continuing Week 4 on September 28, alongside checking the
deployed site and improving the repository README. This unit includes:

1. Three original lessons: ARP, ICMP and Ping, and Subnetting, with diagrams,
   prediction questions, hints, explanations, and links to related tools.
2. Curriculum-derived totals and navigation, preserving existing progress.
   An additive migration expands the account completion allowlist from five
   to eight slugs without replacing rows or changing access policies.
3. Content, progress, browser, accessibility, and schema validation, plus a
   professional README and accurate deployment/model documentation.

The unit does not expand the simulator's protocols, add cloud playgrounds, or
configure a live Supabase project. More troubleshooting exercises and real
account verification remain follow-up work. Report the finished diff and checks
before requesting separate commit and release approval.

The owner additionally requested a Playground host terminal. This checkout implements read-only address, route and neighbor displays plus simulated ping and TTL traceroute; a subsequent approved unit adds `ip route add default via <IPv4>` and a resettable missing-gateway repair exercise. Other configuration commands remain future work. Release and resume claims wait for deployment.

## September 30 status and current unit

Week 4 lessons and the host terminal, gateway repair, dark mode, and automatic
lesson completion after a correct answer have been committed and deployed.
Week 2 live account/Supabase/SMTP work is paused at the owner's request.

The current authorized unit is the route-selection visualizer. Selecting a
router in Playground, Packet Journey, or guided labs exposes a destination
lookup using the same pure function as forwarding. It explains matching and
nonmatching routes, longest-prefix selection, next hop, outgoing interface,
default routes, and no-match cases. A separate example table demonstrates
overlapping /16 and /24 routes without changing the network. Binary comparison
and explicit equal-prefix limitations support the explanation. Commit and
deployment remain subject to owner review and approval.

Route selection was subsequently approved, committed as `9ca94d2`, and deployed.
The next authorized unit adds ICMP echo exchanges and workspace JSON export/import.
It includes independently routed replies, round-trip terminal ping, a fourth
guided lab for PC-B's missing return gateway, safe versioned files, and import
confirmation. Request-only playback and outward-only traceroute remain available.
Account work remains paused. This new unit awaits review before commit/deployment.

## November 9: hands-on lab unit

The professor-feedback navigation and builder retirement were deployed as
`a0db588`. The owner authorized the first hands-on labs. The pending unit adds a
typed investigation framework, six exercises (source/return gateways, subnet mask,
missing static route, unreachable next hop and longest-prefix selection), shared terminal,
configuration drafts, simulator-based round-trip/path verification and reset.
It incorporates the previously uncommitted echo-exchange prerequisite and preserves
the cable, TTL and return-path trace exercises. Workspace file sharing remains
separate unfinished work. Four additional labs were authorized before review,
including guarded router route forms. The next unit adds three switching investigations with VLAN-aware forwarding and port state. Animated subnet partitions and guided journey segments follow.
No account, dependency or hosting changes are included. Commit/push/deployment
require a new explicit approval after the implementation report.

## November 28: hands-on lab release

The owner authorized review and publication of the six pending investigations.
This release includes their echo-exchange prerequisite, reusable terminal and
configuration controls, verification, hints, reset and the retained trace exercises.
Workspace JSON sharing remains excluded. Accounts remain deferred; there are no
new dependencies, services or environment settings.

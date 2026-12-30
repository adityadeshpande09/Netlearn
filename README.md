# NetLearn

**Learn networking. Diagnose problems. Understand why things break.**

Investigate prepared networks, test repairs, and understand the packet-level evidence. NetLearn combines lessons, Troubleshooting Labs, Packet Journey, and a Subnet Visualizer. Optional accounts sync lesson progress.

[Explore NetLearn](https://netlearn-ad.vercel.app) · [Learning path](https://netlearn-ad.vercel.app/learn) · [Try a lab](https://netlearn-ad.vercel.app/labs/troubleshooting)

## What you can do

- **Learn the foundations.** Nine lessons combine original explanations, diagrams, key terms, and retryable questions.
- **Follow a packet.** Step through ARP, switching, and routing. Choose request-only or a complete ICMP echo exchange, including independent return-path routing. Inspect headers, hexadecimal bytes, TTL changes, and calculated checksums.
- **Understand route selection.** Select a router to compare matching prefixes, next hops and interfaces. Try isolated overlapping-route examples and inspect the winning prefix in binary.
- **Troubleshoot a network.** Work through nine hands-on investigations. Six cover host and routing faults including source/return gateways, subnet masks, missing static routes, unreachable next hops, and longest-prefix selection. Diagnose faults with `ip addr`, `ip route`, `ip neigh`, `ping`, and `traceroute`. Edit the permitted host settings or router static routes, compare local and remote paths, and verify complete echo exchanges. Three shorter trace exercises cover cables, TTL and return paths.
- **Repair a switched network.** Investigations 07–09 cover a wrong access VLAN, an incomplete trunk list and a disabled interface. Compare switch outputs, inspect 802.1Q tags, and prove both VLANs work without leaking ARP broadcasts.
- **Explore subnets.** Change an IPv4 prefix, inspect the binary boundary, compare address ranges, and split networks into smaller subnets.
- **Keep your progress.** Guest completion stays in your browser. Optional Supabase accounts support email-code sign-in and synced lesson completion after setup.

The interface includes keyboard controls, visible focus, reduced-motion support, responsive layouts, and text explanations alongside animations.

## Curriculum

| Lesson                 | Main idea                                                        |
| ---------------------- | ---------------------------------------------------------------- |
| Network Basics         | Devices, local networks, the internet, and service roles         |
| MAC vs IP              | Local delivery addresses versus IP endpoints                     |
| Switches               | Source MAC learning and frame forwarding                         |
| Routers                | Gateways, route selection, and TTL                               |
| How a Packet Travels   | Encapsulation and the journey across two networks                |
| ARP                    | Resolving the local next hop's IPv4 address to a MAC address     |
| ICMP and Ping          | Echo requests, replies, and what a ping result can tell you      |
| Subnetting             | Prefixes, network boundaries, host ranges, and /26 practice      |
| Network Virtualization | Overlays, NVE/NVA, VXLAN, isolation, MTU, mobility, OVS and VPLS |

Lesson content and its technical references are documented in [content sources](docs/content-sources.md). This checkout begins the professor-feedback transition toward troubleshooting. The public topology builder is retired. Its terminal is now shared with the prepared labs; builder-only modules remain internal. The live site changes only after an approved release.

## Run locally

Use **Node.js 22.21.1** (see `.node-version`) and **pnpm 11.19.0** (pinned in `package.json`). A compatible Node.js 24 runtime is also supported.

```sh
git clone https://github.com/adityadeshpande09/Netlearn.git
cd Netlearn
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Next.js. **Guest mode needs no environment variables, database, or Docker.**

For accounts, follow [Supabase setup](docs/accounts-setup.md). Put only the project URL and publishable key in ignored `.env.local`; never add a database password, secret key, or service-role key. Apply every migration in order before enabling synced progress for the expanded curriculum.

## Built with

| Area              | Technology                                                  |
| ----------------- | ----------------------------------------------------------- |
| App               | Next.js 16 App Router, React 19, strict TypeScript          |
| Interface         | Tailwind CSS 4, Motion, Lucide icons                        |
| Network canvas    | React Flow, with device selectors and text-based inspectors |
| Simulation        | Deterministic, framework-independent TypeScript             |
| Optional accounts | Supabase Auth and PostgreSQL with row-level security        |
| Validation        | Vitest, Testing Library, Playwright, axe, ESLint, Prettier  |
| Hosting           | Vercel; guest mode works independently of Supabase          |

Exact versions are recorded in `package.json` and `pnpm-lock.yaml`.

## Project structure

```text
src/
  app/                  Routes, metadata, layout, and design tokens
  components/           Shared navigation and interface elements
  content/              Typed lessons, diagrams' content, and questions
  domain/networking/    Addressing, subnets, topology, and packet simulation
  features/             Learning, labs, inspectors, subnet tools, and accounts
  repositories/         Validated browser and account persistence boundaries
supabase/               Migrations, access-policy tests, and email template
tests/e2e/              Production browser tests
docs/                   Architecture, teaching boundaries, and setup guides
```

The simulator produces typed events; playback renders those events without making network decisions. Lesson prose stays in typed content modules, and persistence is kept behind repository interfaces. See [architecture](docs/architecture.md) for the boundaries.

## Run the checks

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e --workers=2
pnpm test:accounts --workers=2
```

Run the two browser suites **sequentially** with port **3100** free. Each creates an isolated production build in `.next-test`; guest tests disable accounts, and account tests intercept Supabase requests with fixtures. They do not connect to your real database or verify email delivery. To reuse installed Chrome, set `PLAYWRIGHT_CHANNEL=chrome` (PowerShell: `$env:PLAYWRIGHT_CHANNEL = "chrome"`).

Tests cover packet invariants and failures, subnet edge cases, stored-data validation, progress recovery, lesson questions, topology editing, keyboard navigation, responsive layouts, reduced motion, and automated accessibility. Database tests and the live account checklist are in [account setup](docs/accounts-setup.md).

`pnpm check` runs lint, type checking, unit tests, and the production build. `pnpm test:watch` starts Vitest interactively.

## Deployment

The public site is hosted at **[netlearn-ad.vercel.app](https://netlearn-ad.vercel.app)**. See [the deployment guide](docs/deployment.md) for Vercel settings, Supabase configuration, and release verification.

`pnpm build` includes a configuration preflight: missing account settings select guest mode, while partial or invalid settings fail. After configuring Supabase, `pnpm check:deployment --require-accounts --online` performs read-only connection checks without printing keys. Real email delivery and account isolation still need separate verification.

Google Fonts must be reachable during builds; visitors receive self-hosted font files. [Optional Google Analytics](docs/analytics.md) is off until configured in production and accepted by the visitor.

## Teaching boundaries

NetLearn is an educational model. It sends no real packets and does not capture network traffic. Each run begins with fresh ARP/MAC tables. Echo-exchange mode creates a reply with reversed endpoints and an independent TTL of 64, preserving learned tables across the two legs. ICMP error responses such as Time Exceeded and real round-trip timings remain outside the model.

The retired /playground URL redirects to Troubleshooting Labs. Existing browser-saved networks are not deleted, but the builder is no longer publicly accessible. Clearing browser data removes guest progress and any earlier saved networks. Guided-lab attempts are temporary and do not mark lessons complete. See [all model boundaries](docs/model-limitations.md).

## Next steps

Next are animated subnet splitting and a guided Packet Journey. These are separate reviewable units, not current features. See the [professor-feedback plan](docs/professor-feedback-plan.md) for scope and commit boundaries. Account setup remains deferred.

For code changes, follow [project conventions](AGENTS.md), keep simulation logic independent of the interface, and include relevant validation. Commit and release changes only after the owner's review.

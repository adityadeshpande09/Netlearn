# Teaching model boundaries

## Public builder retirement

The public Playground redirects to Troubleshooting Labs. The terminal is shared
with the new hands-on labs. Builder and saved-network modules
remain internal; their controls are not publicly exposed. Existing saved browser
data is untouched. Guided Packet Journey segments remain planned.

## Packet Journey and Playground

The app sends no real network traffic. Each run starts with empty ARP/MAC tables. Request-only mode models one ICMP echo request (26 events in the default two-network lab). Echo-exchange mode appends an independently routed reply only after request delivery, preserving the learned tables. Playground routes may cross multiple routers using connected/static routes.

- Up to eight devices in the UI; one interface per host, four ports per switch, two interfaces per router.
- Ethernet interfaces accept /1–/30 prefixes. Addresses must be distinct in the workspace and valid unicast host addresses.
- Ports default to access VLAN 1. The switching exercises use explicit access VLANs and tagged trunks. ARP broadcasts follow port membership and link state. Switch loops are rejected because STP is not modeled.
- Routers preserve IP endpoints, decrement TTL, and create a new outgoing Ethernet header. Equal-prefix route ties use stable input order, with connected routes first; metrics and administrative distance are outside the model.
- Header inspection models Ethernet II (14 bytes untagged or 18 bytes with one 802.1Q tag), Ethernet/IPv4 ARP (28 bytes), IPv4 without options (20 bytes), and ICMP Echo Request/Reply (8-byte header plus the 8 ASCII bytes `NetLearn`). Replies reverse IP endpoints, use type 0/code 0, preserve identifier/sequence/payload, and start with TTL 64 independently of request TTL. IPv4 and ICMP checksums are computed from serialized bytes. IPv4 DSCP/ECN are zero, identification is 1, DF is set, MF is clear, and fragment offset is zero; ICMP identifier and sequence are 1. These are deterministic model choices, not universal defaults.
- ARP request target MAC is all zeros by convention in this model; it is distinct from the broadcast Ethernet destination. The inspector keeps the waiting IP datagram separate from ARP and labels cached/failed exchanges as the last observed frame. Hexadecimal output contains the modeled headers/message, not a full capture: Ethernet padding, preamble, SFD, and FCS are omitted.
- No NAT, DHCP, IPv6, dynamic routing, STP, packet queues/loss/corruption, fragmentation, path MTU discovery, or real protocol timing. A TTL-zero packet is shown as discarded; no ICMP Time Exceeded reply is generated.
- Playback speed changes presentation only. Reset starts the same deterministic trace. Changing configuration regenerates it.
- Unsaved canvas changes disappear on reload. Week 2 adds up to 20 named snapshots in the current browser/origin, including positions, topology, source/destination and TTL. Reopening replaces the workspace after confirmation; deleting a snapshot leaves the open workspace intact. Device/route form changes must be applied before saving. Snapshots do not sync across devices; clearing browser data removes them.

## Guided troubleshooting

Six host and routing investigations cover source and reply-host gateways, an overly broad
subnet mask, a missing static route, an unreachable next hop and a broken
more-specific route. Host labs permit only declared prefix/gateway changes on
PC-A or PC-B. Routing labs permit adding/removing up to eight static routes on
R1; connected routes, R2 and all host settings stay fixed. IP addresses and cables
are fixed in every exercise. Settings are syntactically validated, but an unreachable
valid gateway can be applied and investigated. Every applied change clears old
verification. Verification checks complete request/reply delivery to a local peer
and remote host, and requires the local path to avoid a router. No hidden answer
flag or specific expected gateway string determines success.

The mask exercise starts PC-A at /16 while the two routed LANs use /24. A /25 can
make a local peer reachable through a router, but fails the direct-local criterion.
Proxy ARP, policy routing and real-world firewall behavior are not modeled.

Three switching investigations use two switches and four hosts in two /24s.
Access links are untagged. The trunk requires an explicit allowed VLAN at both
ends. The editor accepts IDs 1–4094 and lists of up to 32 unique IDs. Only
eligible Switch B ports can be changed. Link up requires a cable and both ends
enabled. The switch views are simplified diagnostics. Native VLANs, dynamic
trunk negotiation, inter-VLAN routing and a full vendor CLI are outside this model.
Only admitted hops appear in the frame trace. Verification tests both ping
exchanges and checks ARP isolation independently from every host.

Cable, TTL and missing-return-gateway trace exercises retain repair choices. Their
attempts start from the original fault. Hands-on configuration changes accumulate
until reset. All lab attempts and solved state are page-local; switching exercises
or reloading resets them. These labs do not mark lessons complete or sync accounts.

## Route selection

The route-selection visualizer performs a routing-table lookup only. It does
not verify link reachability or ARP, and it does not send a packet. Example mode
uses an isolated table and never changes the current topology. Equal-prefix
ties keep table order, with connected routes first; this is a model convention,
not an implementation of administrative distance, metrics, or ECMP. A default
route matches every valid IPv4 input, including addresses the simulator would
not accept as host endpoints.

## Subnet arithmetic

The calculator accepts /0–/32 independently of the Playground's Ethernet constraints. A /31 assumes a point-to-point link with two endpoints and no subnet-directed broadcast; /32 names one address. /0 covers IPv4 and represents the default-route prefix. Its theoretical host count is arithmetic, not an inventory of assignable internet addresses; 255.255.255.255 is limited broadcast.

Ordinary host capacities subtract network and broadcast addresses but do not enumerate all special-purpose reservations. Child subnet lists are paginated, with 16 results per page, to keep even billions of theoretical children bounded in memory.

## Learning progress

Guest completion is saved in the current browser/origin. localhost and 127.0.0.1, different ports, devices, and deployment URLs each have separate storage. Invalid/future-version data is preserved. If storage is blocked or full, tab-memory progress survives client navigation but not a full reload.

Optional configured accounts sync lesson completion through Supabase. Browser progress is imported only on explicit request; playground snapshots and lab attempts do not sync. Failed account writes remain pending in tab memory with retry feedback. The nine-lesson curriculum retains earlier completion records and the guest storage version; accounts need all three completion migrations before saving the full curriculum.

The ARP, ICMP/Ping, and subnetting lessons explain real protocol behavior beyond what every simulation implements. ICMP echo replies are available in exchange mode, but ICMP error responses and RTT measurement remain unmodeled. Static diagrams are labeled examples, not live captures or interactive packet traces.

## Host terminal

The shared host terminal is a whitelist parser, never an operating-system shell.
`ip addr` formats configured interfaces (UP means a cable is attached); `ip route`
formats connected routes and the host's default gateway. `ip neigh` reads the
latest terminal probe snapshot in hands-on labs (empty before a probe). The
retained builder can also supply a selected trace snapshot. Linux
neighbor aging and reachability states are not modeled.

`ping` runs one ICMP echo exchange and reports success only when the reply returns.
It distinguishes request failure from return-path failure. `traceroute` and `traceroute -I` run
independent ICMP probes with TTL 1 through 16, stopping on delivery or another
modeled failure. Hop addresses come from observed router ingress interfaces.
Traceroute does not generate Time Exceeded responses or test their return path;
neither diagnostic measures RTT. Linux traceroute normally uses UDP; this teaching
version always uses ICMP. Only other workspace hosts can be targeted.

Each probe starts with empty engine tables; a reply retains request-learned entries.
A terminal ping selects its request/reply trace in the hands-on lab, without changing
configuration. Histories retain 30 commands per host. Applying configuration drops
old probe tables but retains historical output; reset, lab switches and reload clear
both. The only configuration command is `ip route add default via <IPv4>`; it adds a
missing gateway. Existing defaults and prefixes can be changed in the form. Terminal
gateways must be usable on-link addresses; acceptance does not prove reachability.
Pending form drafts block terminal writes. Only the host declared by the exercise
(PC-A or PC-B) is editable; hosts stay fixed in the router exercises.
There is no lab save/export or cloud persistence. Address commands, route
delete/replace, DNS names, pipes and real traffic remain unsupported.

Command syntax reference: [ip-route(8)](https://man7.org/linux/man-pages/man8/ip-route.8.html).
These are teaching-model constraints, not a full Linux implementation.

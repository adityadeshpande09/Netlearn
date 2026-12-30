# Networking content: source map

Verified 2026-09-09. The lesson prose, examples, questions, and quizzes are original. These primary references were used to check the underlying facts.

| Lesson / topic                                     | Verified fact                                                                                                                                            | Primary reference                                                                                                                                                                                                |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Network Basics: LAN and service roles              | A LAN joins devices in a limited location; client/server describes a service relationship.                                                               | [Cisco: What Is a LAN?](https://www.cisco.com/site/us/en/learn/topics/networking/what-is-a-lan-local-area-network.html)                                                                                          |
| Network Basics: WAN                                | A WAN connects networks across wider areas; the internet interconnects networks.                                                                         | [Cisco: What Is a WAN?](https://www.cisco.com/site/us/en/learn/topics/networking/what-is-a-wan-wide-area-network.html)                                                                                           |
| Network Basics: IP layering                        | IP carries addressed datagrams using underlying network services.                                                                                        | [RFC 791: Internet Protocol, sections 1.3 and 2.1](https://www.rfc-editor.org/rfc/rfc791.html)                                                                                                                   |
| MAC vs IP: address format and prefix               | IPv4 addresses contain 32 bits; a mask identifies the network portion.                                                                                   | [Cisco: Configure IP Addresses and Unique Subnets for New Users](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html)                                                    |
| MAC vs IP: MAC assignment                          | Ethernet MAC addresses are commonly 48 bits; locally administered and changing MAC addresses exist.                                                      | [RFC 9724: State of Affairs for Randomized and Changing MAC Addresses, sections 2–3](https://www.rfc-editor.org/rfc/rfc9724.html)                                                                                |
| MAC vs IP / packet journey: ARP                    | Routing chooses the next hop before ARP resolves a local protocol address to an Ethernet address; an ordinary initial request is broadcast on that link. | [RFC 826: An Ethernet Address Resolution Protocol, Packet Generation and Packet Reception](https://www.rfc-editor.org/rfc/rfc826.html)                                                                           |
| MAC vs IP / Routers: local and remote destinations | A host uses its connected network information to choose direct delivery or a gateway.                                                                    | [RFC 1122: Requirements for Internet Hosts — Communication Layers, sections 3.3.1.1–3.3.1.2](https://www.rfc-editor.org/rfc/rfc1122.html)                                                                        |
| Switches: learning and aging                       | A Layer 2 switch learns source MAC addresses with incoming ports and VLANs; dynamic entries age out.                                                     | [Cisco: MAC Address and MAC Address Table Management](https://www.cisco.com/c/en/us/td/docs/switches/lan/c9000/lyr2-fwd/cdp-lldp-mac-udld/cdp-lldp-mac-udld-configuration-guide/configure-mac.html)              |
| Switches: unknown unicast                          | Unknown destination traffic floods through forwarding ports in the same VLAN, excluding its incoming port.                                               | [Cisco: Unicast Flooding in Switched Campus Networks](https://www.cisco.com/c/en/us/support/docs/switches/catalyst-6000-series-switches/23563-143.html)                                                          |
| Switches: known destinations and broadcasts        | Destination MAC lookup guides forwarding; same-port traffic is filtered; Ethernet broadcasts remain within the VLAN during Layer 2 switching.            | [Cisco: Troubleshoot LAN Switching Environments](https://www.cisco.com/c/en/us/support/docs/lan-switching/ethernet/12006-chapter22.html)                                                                         |
| Routers: routes and resolution                     | Routing can use connected, static, or dynamically learned routes; address resolution maps the selected local next hop to a data-link address.            | [Cisco: Configuring IP Unicast Routing](https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-15/configuration_guide/rtng/b_1715_rtng_9300_cg/configuring_ip_unicast_routing.html) |
| Routers: longest prefix and TTL                    | Forwarding chooses the most specific matching route; routers reduce TTL by at least one, discard expired packets, and update the IPv4 header checksum.   | [RFC 1812: Requirements for IP Version 4 Routers, sections 4.2.2.5, 5.2.4.3 and 5.3.1](https://www.rfc-editor.org/rfc/rfc1812.html)                                                                              |
| Packet journey: encapsulation                      | Routers deliver the packet using framing appropriate for the selected outgoing link; an incoming Ethernet frame is not an end-to-end internet envelope.  | [RFC 1812, sections 3.2 and 5.2.1](https://www.rfc-editor.org/rfc/rfc1812.html)                                                                                                                                  |
| Packet journey: NAT exception                      | NAT translates addresses; NAPT may translate transport identifiers as well.                                                                              | [RFC 3022: Traditional IP Network Address Translator, sections 2 and 3](https://www.rfc-editor.org/rfc/rfc3022.html)                                                                                             |

## Teaching assumptions

- The examples use ordinary unicast IPv4 over Ethernet, with a working switched topology. IPv6, tunneling, proxy ARP, policy routing, and advanced switch features are outside this introductory sequence.
- MAC addresses are never claimed to be permanent identifiers or guaranteed unique worldwide.
- Switch flooding is described using eligible forwarding ports within the relevant VLAN, excluding the incoming port. Unknown unicast remains a unicast-addressed frame.
- Routing uses prefix lengths, not obsolete address-class rules. The /24 examples are internally consistent.
- The final journey uses laptop 192.168.1.10/24, gateway 192.168.1.1/24, router outgoing interface 10.0.0.1/24, and server 10.0.0.20/24.
- That journey assumes usable routes, sufficient TTL and link capacity for the packet size, no blocking filters, and no NAT. Source/destination IP addresses continue; the frame, TTL, and header checksum change.
- ARP requests are separate exchanges on each local link. The laptop resolves its local gateway; the router resolves the directly connected server.
- The internet-outage printing example depends explicitly on a functioning local printing service.

## Content validation

The first eight entries use the requested field names, ordered slugs/titles, three objectives, three sections with two body paragraphs each, three glossary concepts, and one quiz with three options. The ninth lesson, virtualization, adds the longer structure documented below. Reading estimates include time to inspect the accompanying diagram and short check. The original five lessons retain their slugs and order; the additional lessons are `arp`, `icmp-ping`, and `subnetting`, in that order.

## Subnet and simulation references

- [RFC 3021](https://www.rfc-editor.org/rfc/rfc3021.html): both addresses on a /31 point-to-point link are endpoints; no subnet-directed broadcast.
- [RFC 4632](https://www.rfc-editor.org/rfc/rfc4632.html): classless prefixes, /32 host routes, and the /0 default route.
- [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122.html): limited broadcast and local/remote delivery. /0 host-capacity figures are labelled theoretical in the UI.
- [RFC 3986, section 3.2.2](https://www.rfc-editor.org/rfc/rfc3986.html#section-3.2.2): strict four-octet IPv4 textual grammar used for input validation.
- [React Flow handles](https://reactflow.dev/learn/customization/handles) and [accessibility](https://reactflow.dev/learn/advanced-use/accessibility): distinct port IDs, loose connections, keyboard node interaction and descriptive labels.

## Detailed packet headers

The inspector uses original explanations checked against these primary references:

- [RFC 791, section 3.1](https://www.rfc-editor.org/rfc/rfc791.html#section-3.1): IPv4 field widths, IHL, total length, flags/offset, TTL, and header-only checksum.
- [RFC 792](https://www.rfc-editor.org/rfc/rfc792.html): ICMP echo type 8/code 0, identifier, sequence, data, and checksum over the complete ICMP message.
- [RFC 826](https://www.rfc-editor.org/rfc/rfc826.html): ARP field widths, Ethernet hardware type, sender/target roles, requests and replies. The unresolved target hardware address is unspecified by this RFC; the model chooses all zeros.
- [RFC 1071, section 3](https://www.rfc-editor.org/rfc/rfc1071.html#section-3): independent checksum test vector, network-order words, carry folding and odd-byte padding.
- [RFC 894](https://www.rfc-editor.org/rfc/rfc894.html): IP over Ethernet, EtherType 0x0800 and link padding that is not part of IP total length.
- [RFC 2474](https://www.rfc-editor.org/rfc/rfc2474.html) and [RFC 3168](https://www.rfc-editor.org/rfc/rfc3168.html): the modern DSCP and ECN split of the IPv4 DS field.
- IANA [EtherTypes](https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml), [IP protocol numbers](https://www.iana.org/assignments/protocol-numbers/protocol-numbers.xhtml), and [ARP parameters](https://www.iana.org/assignments/arp-parameters/arp-parameters.xhtml): Ethernet IPv4/ARP, ICMP protocol 1, and ARP operation assignments.

IPv4 and ICMP checksums are computed from the modeled bytes. FCS and complete Ethernet framing remain outside the byte view. See model-limitations.md.

## Guided troubleshooting

The gateway, disconnected-link, and TTL exercises reuse the simulator's teaching
assumptions. Claims were checked against [RFC 1122, sections 3.3.1.1–3.3.1.2](https://www.rfc-editor.org/rfc/rfc1122.html)
for local versus gateway delivery, [RFC 826](https://www.rfc-editor.org/rfc/rfc826.html)
for resolving a next hop over the connected Ethernet network, and
[RFC 1812, sections 4.2.2.5 and 5.3.1](https://www.rfc-editor.org/rfc/rfc1812.html)
for TTL decrement, expiry, and checksum updates. A repair is successful only when
the existing engine delivers the modeled request in the cable and TTL trace exercises.
The return-path trace exercise also requires an echo reply.
The six host and routing investigations additionally require the echo reply and the
intended local/routed paths. Static-route, next-hop and overlapping-prefix examples
follow [RFC 1812, section 5.2.4.3](https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3):
longest-prefix selection occurs before attempting next-hop delivery; ARP failure
does not cause fallback to a less-specific route. The exercises do not claim to
diagnose arbitrary real networks.

### Switching exercises

Access membership, allowed VLAN lists and the distinction between tagged
and native traffic follow [Cisco's VLAN trunk guide](https://www.cisco.com/c/en/us/td/docs/switches/datacenter/nexus5000/sw/layer2/503_n1_1/b_Cisco_n5k_layer2_config_gd_rel_503_N1_1_chapter6.html).
The wire display uses the [802.1Q four-byte tag](https://www.cisco.com/c/en/us/support/docs/switches/catalyst-6000-series-switches/10599-88.html)
with priority and DEI set to zero. See also [Linux bridge VLAN filtering](https://docs.kernel.org/networking/bridge.html).
The two-switch examples use tagged-only trunks. The diagnostic tables and
faults are original teaching examples, with simplified command output.

## ARP, ICMP, and subnetting lessons

Verified 2026-09-28. The new prose, diagrams, address examples, and quiz wording
are original. These sources verify the protocol behavior rather than supply
lesson text:

| Topic                                 | Verified fact                                                                                                                                                                                            | Primary reference                                                                                                                                                                          |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ARP exchange                          | Routing selects a next hop before address resolution; requests identify sender and target fields, and an ordinary broadcast request receives a direct reply. Operation values are 1 and 2.               | [RFC 826: Packet Generation and Packet Reception](https://www.rfc-editor.org/rfc/rfc826.html)                                                                                              |
| ARP cache and Ethernet payload        | Hosts validate or remove stale mappings; queued traffic is distinct from the address-resolution exchange. ARP uses Ethernet type 0x0806.                                                                 | [RFC 1122, sections 2.3.2.1–2.3.2.2](https://www.rfc-editor.org/rfc/rfc1122.html), [IANA EtherTypes registry](https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml)    |
| Local versus remote delivery          | A host compares the masked destination against its connected network, then selects direct or gateway delivery.                                                                                           | [RFC 1122, sections 3.3.1.1–3.3.1.2](https://www.rfc-editor.org/rfc/rfc1122.html)                                                                                                          |
| Echo message fields                   | IPv4 ICMP uses Protocol 1, echo request type 8/code 0, and echo reply type 0/code 0. Replies preserve identifier, sequence, and data; the ICMP checksum covers the message.                              | [RFC 792: Echo or Echo Reply Message](https://www.rfc-editor.org/rfc/rfc792.html)                                                                                                          |
| IPv4 checksum                         | The IP checksum covers the IPv4 header, separately from the ICMP checksum.                                                                                                                               | [RFC 791, section 3.1](https://www.rfc-editor.org/rfc/rfc791.html#section-3.1)                                                                                                             |
| Ping results                          | Ping sends echo requests and displays corresponding replies and round-trip times. A timeout is a missing reply before the wait expires; it does not identify a specific failure.                         | [Microsoft: ping](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/ping)                                                                                   |
| Error reports and limited conclusions | ICMP feedback does not guarantee delivery. TTL expiry in transit can produce Time Exceeded; filters and rate limits can affect reports. Application success is a separate observation from ICMP success. | [RFC 792: Introduction and Time Exceeded Message](https://www.rfc-editor.org/rfc/rfc792.html), [RFC 1812, sections 4.3.2.7–4.3.3.1 and 5.3.1](https://www.rfc-editor.org/rfc/rfc1812.html) |
| Prefixes and subnet arithmetic        | A /26 has 64 addresses. Subnet membership follows masked bits; the worked .70/26 example belongs to .64/26, ends at .127, and has the usual host range .65–.126.                                         | [RFC 4632, section 3.1](https://www.rfc-editor.org/rfc/rfc4632.html), [RFC 950: Address Masks](https://www.rfc-editor.org/rfc/rfc950.html)                                                 |
| Small-prefix exceptions               | /31 point-to-point links use both addresses as endpoints without subnet-directed broadcast; /32 identifies a single address and can describe a host route.                                               | [RFC 3021, section 2.1](https://www.rfc-editor.org/rfc/rfc3021.html), [RFC 4632, section 3.1](https://www.rfc-editor.org/rfc/rfc4632.html)                                                 |

The /26 ranges and quiz answer are independently checked against the existing
subnet calculator. Historical class-based examples and obsolete subnet-zero
restrictions in RFC 950 are not used in the lessons. The ICMP figure teaches a
complete conceptual exchange. The simulator now supports Echo Request/Reply
mode using RFC 792's reversed endpoints, type 0, preserved identifier/sequence
and data, and recalculated checksum. Reply TTL 64 is a documented model choice.
Latency measurement and ICMP error responses remain unmodeled.

### Linux-style terminal

- [ip-route(8)](https://man7.org/linux/man-pages/man8/ip-route.8.html): route display conventions.
- [ping(8)](https://man7.org/linux/man-pages/man8/ping.8.html): real echo request/reply behavior.
- [traceroute(8)](https://man7.org/linux/man-pages/man8/traceroute.8.html): TTL probes and the ICMP option.

The terminal labels its reduced simulation explicitly; it is not evidence of executing Linux commands on a real network.

### Hands-on configuration labs

- [RFC 1122 §3.3.1.1](https://www.rfc-editor.org/rfc/rfc1122.html#section-3.3.1.1): on-link versus gateway delivery using the subnet mask.
- [RFC 792: Echo or Echo Reply](https://www.rfc-editor.org/rfc/rfc792.html): request/reply fields and reversal of IP endpoints.
- [ip-route(8)](https://man7.org/linux/man-pages/man8/ip-route.8.html): connected/default route presentation and route-add syntax.

The lab narratives and address plans are original examples. Tests independently
check initial failures, local versus remote paths, usable and unusable repairs,
reply failure, an incorrect /25 detour, syntax rejection, and immutable baselines.
Browser checks exercise the same configuration and command paths used by learners.
No real Linux environment, packet capture, protocol certification or measured RTT
is claimed. Model-specific constraints are shown in each lab.

## Network Virtualization — November 24, 2026

Course basis: the user-provided CSC 577 SNM “Topic 08 - virtualization” slides,
62 PDF pages. Pages 4–12 frame properties, mechanisms and stakeholders; 13–36
cover datacenter requirements, NVE/NVA roles and forwarding/control state;
37–50 compare encapsulations and captures; 51–59 cover OVS and VPLS.
Text extraction and inspection of key diagram pages informed original lesson
prose and HTML diagrams. The PDF, screenshots, personal/job material and course
administrative notes are not redistributed or placed in the repository.

Public cross-checks: [RFC 7364](https://www.rfc-editor.org/rfc/rfc7364.html),
[RFC 7365](https://www.rfc-editor.org/rfc/rfc7365.html),
[RFC 7348](https://www.rfc-editor.org/rfc/rfc7348.html),
[RFC 8926](https://www.rfc-editor.org/rfc/rfc8926.html),
[OVS documentation](https://docs.openvswitch.org/en/latest/intro/what-is-ovs/),
[RFC 4761](https://www.rfc-editor.org/rfc/rfc4761.html),
[RFC 4762](https://www.rfc-editor.org/rfc/rfc4762.html) and
[RFC 8365](https://www.rfc-editor.org/rfc/rfc8365.html).

The lesson distinguishes identifiers from authorization/encryption, NVA roles
from a mandatory single controller, VPLS signaling alternatives, and L2 transport
from tenant routing. It avoids repeating dated job claims, vendor-specific table
size generalizations or describing Geneve metadata as inherently covert.
The original MTU example explicitly counts untagged inner Ethernet, outer IPv4
without options, UDP and VXLAN; FCS is excluded. Documentation-range VTEP IPs
are illustrative. No live VXLAN, EVPN, OVS or VM-migration simulation is claimed.

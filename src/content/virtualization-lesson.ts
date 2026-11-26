import type { Lesson } from "./model";

export const virtualizationLesson: Lesson = {
  slug: "virtualization",
  order: 9,
  title: "Network Virtualization",
  question:
    "How can a routed datacenter behave like a separate Ethernet network for every tenant?",
  summary:
    "Study overlays, tenant isolation, VXLAN headers, forwarding tables, control planes and operational tradeoffs through a worked datacenter example.",
  minutes: 22,
  objectives: [
    "Explain which properties virtualization adds and who manages its tradeoffs.",
    "Trace tenant traffic through NVE/VTEP mappings, VXLAN encapsulation and the underlay.",
    "Diagnose isolation, mobility and MTU failures while distinguishing data and control planes.",
  ],
  sections: [
    {
      title: "1. Virtualization: identify the system and the new property",
      body: [
        "Virtualization makes a system offer behavior that its physical arrangement does not directly provide. A routed datacenter fabric can carry a tenant network that behaves like an Ethernet LAN, even when its endpoints sit behind different physical routers. Ask three questions: what is the underlying system, what property is presented to its user, and which component creates that property? In this example the system is an IP fabric, the property is tenant-specific Layer 2 connectivity, and the virtualization edges implement it.",
        "Abstraction describes a simpler interface; virtualization supplies an alternate logical resource or behavior. An IP address is an identifier, not by itself proof that a network has been virtualized. A virtual machine presents virtual hardware to a guest operating system through a hypervisor. A container normally shares its host kernel while isolating processes and resources. Neither automatically supplies tenant networking. Virtual NICs, switches, routing instances and tunnels connect those workloads. This lesson concentrates on that networking layer.",
      ],
      callout: {
        label: "Course connection",
        body: "Based on CSC 577 SNM Topic 08: Virtualization, with a focus on datacenter switch fabrics. The examples and diagrams here are original teaching material, not a reproduction of the slides.",
      },
    },
    {
      title: "2. Who benefits, and who inherits the complexity?",
      body: [
        "A tenant wants to create workloads quickly, retain familiar addresses and keep traffic separate from other tenants. A provider wants to consolidate workloads, use capacity efficiently and move them without redesigning the physical network each time. Separating a logical network from physical placement helps both. For example, moving a VM to another rack need not force a tenant to renumber it if the virtual network remains available there.",
        "The work moves elsewhere. A network designer must choose failure domains, capacity, gateway placement and encapsulation. Device and software engineers must implement correct classification, forwarding and table updates. Operators must manage membership, troubleshoot inner and outer paths, and monitor stale mappings. Tenants still need suitable firewall rules and application security. Virtualization redistributes complexity; it does not remove bandwidth limits, failures, security responsibilities or the need for operational visibility.",
      ],
      checkpoint: {
        question:
          "Why can moving a VM be easy for its owner but difficult for the operator?",
        answer:
          "The owner can keep the VM address, while the operator must update its attachment and remote reachability, remove stale state, preserve policy, and ensure that the new physical path has sufficient capacity.",
      },
    },
    {
      title: "3. A map of the virtualization family",
      body: [
        "A VLAN separates Layer 2 broadcast domains on shared switching infrastructure. A VRF gives a device separate Layer 3 routing/forwarding contexts, allowing overlapping tenant IP space when forwarding is kept in the right context. A virtual switch connects software interfaces. An overlay tunnel carries a logical network over another network. VXLAN provides an Ethernet-over-UDP/IP encapsulation; VPLS presents a multipoint Ethernet service across a provider network. These mechanisms solve related but different problems.",
        "Link aggregation presents several physical links as a logical bundle; a single flow may remain on one member under a hashing policy. Shaping and scheduling divide capacity rather than create it. NFV implements network functions such as firewalls in software, while service function chaining steers traffic through an ordered set of functions. SDN concerns programmable control and is not synonymous with an overlay. A VPN is a private connectivity service; the word alone does not guarantee encryption. Start with the required property before choosing a mechanism.",
      ],
    },
    {
      title: "4. Overlay, underlay, NVE and NVA",
      body: [
        "The underlay is the transport network that reaches tunnel endpoints, often a routed leaf-and-spine fabric. The overlay is the logical connectivity offered to workloads. A tenant system may be a VM, container or physical host. The Network Virtualization Edge (NVE) attaches tenant systems to the overlay and encapsulates or decapsulates their traffic. For VXLAN, a VXLAN Tunnel Endpoint (VTEP) performs the tunnel endpoint role. A virtual network identifier supplies forwarding context; one tenant may own several virtual networks.",
        "The Network Virtualization Authority (NVA) is a control-plane role that provides reachability and forwarding information. It is not necessarily one physical controller, and it need not carry each data packet. Implementations may distribute control among NVEs or use external, replicated control services. NVEs can reside in a server or a network device such as a top-of-rack switch. Placement changes who classifies tenant traffic, how much tunnel state is required, and which team owns troubleshooting.",
      ],
    },
    {
      title: "5. The seven datacenter design problems",
      body: [
        "RFC 7364 groups the motivation into seven problems: dynamic provisioning; VM mobility; forwarding-table scale; coupling of logical and physical configuration; address separation between virtual networks; address separation from infrastructure; and efficient forwarding. Think of a tenant that starts ten VMs, reuses 10.0.0.0/24, then moves half of them to another rack. A physical-subnet-only design ties those choices to topology and pushes workload state into the fabric.",
        "An overlay relocates tenant-aware state toward the edges and keeps transport focused on NVE reachability. Provisioning changes attachment and membership; mobility changes endpoint mappings; separated contexts disambiguate repeated addresses. That is a design direction, not a promise of unlimited scale. Edge tables, control updates, replication, gateway placement and convergence still need capacity planning. Hardware table sizes depend on the platform and allocation; do not assume all Layer 2 tables are inherently smaller than all Layer 3 tables.",
      ],
    },
    {
      title: "6. The tables behind map and encapsulate",
      body: [
        "Consider tenant Blue, VNI 5000. VM-A uses 10.10.0.11 and VM-B uses 10.10.0.22 in one virtual LAN. Their VTEPs use infrastructure IPs 192.0.2.10 and 192.0.2.20. Ingress first maps a trusted local attachment, such as a VM port, to VNI 5000. For known unicast bridging, it looks up the destination MAC within that VNI and obtains the remote VTEP. A separate underlay route lookup reaches 192.0.2.20. The lookup must include virtual-network context; a bare address is ambiguous across tenants.",
        "At egress, the VTEP accepts an authorized tunnel and VNI, removes the tunnel headers, and uses that VNI plus the inner destination MAC to choose a local output attachment. The conceptual tables are attachment-to-context, context-and-destination-to-remote-edge, infrastructure routing, and context-and-destination-to-local-port. Implementations may combine them. An L3 overlay uses an IP routing context and prefix lookup instead of merely bridging an Ethernet destination. Do not treat an L2 forwarding example as a complete inter-subnet routing design.",
      ],
      checkpoint: {
        question:
          "Can a tenant-provided source IP safely determine its virtual-network membership?",
        answer:
          "No. Different tenants can reuse or spoof that address. Membership must be established by trusted attachment configuration and policy, with tunnel/VNI authorization at the receiving edge.",
      },
    },
    {
      title: "7. Walk a VXLAN frame across the fabric",
      body: [
        "Assume VM-A already knows VM-B’s MAC address and both belong to VNI 5000. VM-A emits an ordinary Ethernet frame addressed to VM-B. The ingress VTEP chooses the remote VTEP from its tenant-aware forwarding state, adds VXLAN and UDP headers, then an outer IP header from 192.0.2.10 to 192.0.2.20. An outer Ethernet header reaches the next physical hop. The tenant IP destination remains 10.10.0.22 inside the carried frame.",
        "Underlay routers forward using the outer destination IP. They decrement the outer TTL and replace hop-local Ethernet headers; they do not decrement the inner IP TTL merely for transporting this bridged frame. Egress removes the outer encapsulation and delivers the original tenant frame in the correct virtual network. Routing between tenant subnets is a separate Layer 3 action and does affect the inner packet. The return direction needs its own working attachment, mapping, policy and underlay path.",
      ],
    },
    {
      title: "8. Read the headers, then calculate the MTU",
      body: [
        "For base VXLAN over untagged Ethernet and IPv4 without options, the stack is outer Ethernet (14 bytes), outer IPv4 (20), UDP (8), VXLAN (8), then inner Ethernet and its payload. VXLAN has a 24-bit VNI, permitting about 16.7 million identifier values; that is an identifier space, not a device capacity guarantee. The usual UDP destination port is 4789. A source-port hash can provide entropy for underlay ECMP. The VNI is an identifier, not a password.",
        "Work the byte accounting carefully. An inner IP packet of 1500 bytes becomes a 1514-byte untagged inner Ethernet frame without FCS. Add VXLAN 8 + UDP 8 + outer IPv4 20: the outer IP packet is 1550 bytes, so this example needs an underlay IP MTU of at least 1550. Outer Ethernet adds another 14 on the wire, giving 1564 bytes before FCS. Outer IPv6 would add 20 more bytes than this IPv4 example. Tags, options and other encapsulations change the total; device MTU labels may count different layers.",
      ],
      checkpoint: {
        question:
          "If the underlay IP MTU is 1500, why might a tiny ping work while large traffic fails?",
        answer:
          "The small packet fits after encapsulation. A full-size 1500-byte inner IP packet needs 1550 bytes of outer IP capacity in this example. Check the complete path MTU, fragmentation behavior and endpoint configuration; a successful small ping does not validate the large-packet path.",
      },
      callout: {
        label: "Counting boundary",
        body: "The 50-byte difference between inner and outer IP lengths includes the 14-byte inner Ethernet header. Do not add outer Ethernet to an IP MTU requirement, or assume every VXLAN deployment has exactly the same overhead.",
      },
    },
    {
      title: "9. Isolation, ARP and unknown destinations",
      body: [
        "Tenant Blue and tenant Green can both use 10.10.0.22 when their forwarding contexts are separate. Blue’s mapping must not resolve to Green’s VM just because the IP or MAC matches. The ingress attachment selects context; tunnel membership and egress delivery must preserve it. Cross-network traffic requires an explicitly configured routing or gateway policy. VXLAN itself neither encrypts payloads nor makes a misconfigured edge safe. Authorized endpoints, management-plane protection and tenant policy remain essential.",
        "The known-unicast walkthrough assumed that address and location information existed. Before that, a host may use ARP, and an edge may face broadcast, unknown-unicast or multicast traffic, often called BUM. An implementation needs a delivery or suppression mechanism within the appropriate virtual network. Replication or multicast can distribute traffic; a suitable control plane can supply reachability and support ARP suppression. Flooding state and bandwidth still cost resources. Never respond to an unknown tenant destination by flooding into every tenant.",
      ],
    },
    {
      title: "10. Control-plane updates and VM mobility",
      body: [
        "Configuration associates ports with virtual networks and installs local policy. Reachability distribution tells remote edges where endpoints are located. Learning and control protocols can supply different pieces of that state; choosing a packet format does not choose the whole control plane. For example, BGP EVPN is one control-plane approach used with VXLAN. A control-plane route and an underlay route serve different lookups, even when both are learned with BGP.",
        "Now move VM-B from VTEP 192.0.2.20 to 192.0.2.30 while retaining its tenant address. The new attachment needs the same intended virtual network and policy. Remote mappings must change, stale local entries must disappear, and the new VTEP must be reachable. During convergence, old mappings can black-hole traffic. External gateway placement can also make paths unnecessarily long. Overlay mobility preserves a logical addressing model; it does not guarantee zero packet loss, preserved application state or automatic optimal routing.",
      ],
    },
    {
      title: "11. Virtual switches and Open vSwitch",
      body: [
        "A virtual switch connects workload interfaces within a server and can connect them to physical NICs or tunnels. Two local VMs may exchange traffic without sending it through a physical top-of-rack switch. The operator therefore needs visibility inside the server as well as in the fabric. A virtual switch is still responsible for appropriate isolation and forwarding; software implementation does not make every VM port trusted.",
        "Open vSwitch (OVS) is a programmable multilayer virtual switch. Its documented facilities include VLANs, bonding, tunnels, flow control and monitoring. OVSDB provides a management/configuration interface; OpenFlow is a protocol for controlling forwarding behavior. They are not interchangeable names for the same task. A switch datapath executes installed forwarding behavior, while management and control components configure it. Supported offload and datapath choices depend on the deployment; do not assume that all OVS forwarding is a user-space software operation.",
      ],
    },
    {
      title: "12. VXLAN, Geneve, NVGRE and VPLS",
      body: [
        "Base VXLAN carries Ethernet with a compact fixed header. Geneve uses UDP, a virtual-network identifier, a protocol-type field and extensible options for metadata; those options do not inherently provide secrecy or encryption. NVGRE uses GRE encapsulation for virtualized networks. VXLAN-GPE extends the VXLAN approach to identify payload protocols. These names describe different formats and capabilities, not interchangeable settings. Endpoints and control systems must agree on the selected format and its semantics.",
        "VPLS provides a multipoint Ethernet service across a provider network using pseudowires and provider-edge forwarding. A customer can experience a LAN-like service across distant sites while the provider transports encapsulated frames. RFC 4761 describes a BGP-based VPLS approach; RFC 4762 describes LDP signaling. These are alternatives, not a requirement to run both. Provider-edge MAC learning, flooding, loop avoidance, service membership and failure handling still matter. An extended LAN also extends the consequences of broadcasts and misconfiguration.",
      ],
    },
    {
      title: "13. Troubleshoot in layers, with evidence",
      body: [
        "Begin with the workload: is the virtual NIC attached, is its address/mask appropriate, and is its gateway needed? Next verify the local attachment’s virtual-network mapping. Check the overlay table for the destination within that context, then underlay reachability to the chosen remote VTEP. Confirm tunnel format, allowed UDP traffic, effective MTU and remote membership. Finally check the egress attachment and the reverse path. A reachable VTEP proves only part of the path, not successful tenant delivery.",
        "Compare observations before encapsulation, on the physical uplink and after decapsulation. The first and last views show tenant addresses; the uplink also shows tunnel endpoints and the VNI. A wrong VNI points toward membership; an old remote VTEP points toward stale mapping; only large packets failing suggests MTU investigation. Hardware and host offload can change what a local capture displays, so corroborate it with counters and another capture point. Use these as hypotheses to test, not automatic diagnoses.",
      ],
      checkpoint: {
        question:
          "An underlay ping to the remote VTEP succeeds, but the VM cannot communicate. What should you check next?",
        answer:
          "Check the ingress attachment/VNI and tenant forwarding entry, then tunnel authorization, MTU, egress membership and the reply path. The underlay ping did not exercise the tenant mapping or the encapsulated payload.",
      },
      callout: {
        label: "What NetLearn does here",
        body: "This is a conceptual lesson with worked examples. Packet Journey and the troubleshooting labs cover supporting Ethernet, ARP and IPv4 ideas; they do not currently emulate VXLAN, OVS, EVPN, VM migration or an overlay control plane.",
      },
    },
  ],
  concepts: [
    {
      term: "Overlay and underlay",
      definition:
        "The logical network offered to workloads and the transport network that connects its edges.",
    },
    {
      term: "NVE / VTEP",
      definition:
        "A virtualization edge; a VTEP specifically originates or terminates VXLAN tunnels.",
    },
    {
      term: "NVA",
      definition:
        "A control-plane authority providing reachability or forwarding information, potentially distributed or replicated.",
    },
    {
      term: "VNI",
      definition:
        "A virtual-network identifier used with membership and forwarding policy; not an encryption key or necessarily a one-to-one tenant ID.",
    },
    {
      term: "Map and encapsulate",
      definition:
        "Resolve a tenant destination to an edge, wrap its traffic for transport, then restore it at egress.",
    },
    {
      term: "MTU",
      definition:
        "A size limit at a specified layer. Encapsulation must fit the entire transport path, not just the guest interface.",
    },
  ],
  diagram: "virtualization",
  quiz: {
    id: "virtualization-check",
    prompt:
      "Blue and Green both use 10.10.0.22. Blue sends a frame through an IP fabric to its remote VM. Which forwarding design preserves the intended tenant separation?",
    options: [
      {
        id: "a",
        text: "Look up only 10.10.0.22 globally and send to whichever VM was learned most recently.",
      },
      {
        id: "b",
        text: "Select Blue’s context from its trusted attachment, map the destination within that context, and validate the same virtual network at egress.",
      },
      {
        id: "c",
        text: "Treat the VXLAN UDP destination port as a unique tenant ID and an encryption key.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Tenant addresses can overlap. Trusted attachment and virtual-network context disambiguate the destination; the underlay routes to the remote VTEP. Egress must preserve and authorize the context. UDP port 4789 identifies VXLAN traffic, and the VNI does not encrypt it.",
    hint: "Think about which information distinguishes two identical tenant addresses before the outer tunnel is built.",
  },
  sourceNote:
    "Course basis: CSC 577 SNM, Topic 08 — Virtualization. Original explanations and worked examples are supported by the references below. Course slides are not redistributed.",
  sources: [
    {
      title: "RFC 7364: overlay problems and motivation",
      url: "https://www.rfc-editor.org/rfc/rfc7364.html",
    },
    {
      title: "RFC 7365: NVE, NVA and the reference model",
      url: "https://www.rfc-editor.org/rfc/rfc7365.html",
    },
    {
      title: "RFC 7348: VXLAN format and transport",
      url: "https://www.rfc-editor.org/rfc/rfc7348.html",
    },
    {
      title: "RFC 8926: Geneve",
      url: "https://www.rfc-editor.org/rfc/rfc8926.html",
    },
    {
      title: "Open vSwitch: architecture and capabilities",
      url: "https://docs.openvswitch.org/en/latest/intro/what-is-ovs/",
    },
    {
      title: "RFC 4761: VPLS using BGP",
      url: "https://www.rfc-editor.org/rfc/rfc4761.html",
    },
    {
      title: "RFC 4762: VPLS using LDP",
      url: "https://www.rfc-editor.org/rfc/rfc4762.html",
    },
    {
      title: "RFC 8365: EVPN for network virtualization overlays",
      url: "https://www.rfc-editor.org/rfc/rfc8365.html",
    },
  ],
};

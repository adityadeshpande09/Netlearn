import styles from "./virtualization.module.css";

export function VirtualizationDiagram() {
  return (
    <figure className={`lesson-diagram ${styles.figure}`}>
      <p className="diagram-eyebrow">ONE TENANT FRAME · TWO ADDRESS SPACES</p>
      <ol className={styles.path}>
        <li>
          <strong>1 · Ingress VTEP</strong>
          <p>Blue VM-A: 10.10.0.11</p>
          <p>Trusted attachment → VNI 5000</p>
          <p>Map VM-B’s MAC → 192.0.2.20</p>
        </li>
        <li>
          <strong>2 · Routed underlay</strong>
          <p>Outer IP: 192.0.2.10 → 192.0.2.20</p>
          <p>Forward to the remote VTEP</p>
          <p>Inner destination stays 10.10.0.22</p>
        </li>
        <li>
          <strong>3 · Egress VTEP</strong>
          <p>Validate tunnel and VNI</p>
          <p>VNI 5000 + VM-B’s MAC → local port</p>
          <p>Deliver to Blue VM-B: 10.10.0.22</p>
        </li>
      </ol>
      <div className={styles.packet}>
        <strong>On the underlay wire · outside to inside</strong>
        <ol className={styles.headers}>
          <li>
            Outer Ethernet <span>Next physical hop · 14 bytes</span>
          </li>
          <li>
            Outer IPv4 <span>Ingress to egress VTEP · 20 bytes</span>
          </li>
          <li>
            UDP <span>Destination port 4789 · 8 bytes</span>
          </li>
          <li>
            VXLAN <span>VNI 5000 · 8 bytes</span>
          </li>
          <li>
            Inner Ethernet <span>VM-A to VM-B · 14 bytes</span>
          </li>
          <li>
            Tenant IP packet <span>10.10.0.11 → 10.10.0.22</span>
          </li>
        </ol>
      </div>
      <figcaption>
        Known-unicast Layer 2 example with untagged Ethernet and outer IPv4
        without options. FCS, preamble and interpacket gap are omitted. Green
        may reuse the tenant addresses in another authorized virtual network; it
        must not receive Blue’s frame. This is an explanatory diagram, not a
        running VXLAN simulation.
      </figcaption>
    </figure>
  );
}

import type { SwitchFault } from "@/domain/networking/switch-labs";

export interface SwitchLab {
  id: SwitchFault;
  title: string;
  symptom: string;
  objective: string;
  hints: readonly [string, string];
  explanation: string;
}
export const switchLabs: readonly SwitchLab[] = [
  {
    id: "access-vlan",
    title: "07 · Same subnet, different VLANs",
    symptom:
      "PC-A and PC-B use the same /24, but PC-A gets no ARP reply. Both links are up. PC-C can still reach PC-D.",
    objective:
      "Restore the VLAN 10 pair by correcting an access port on Switch B. Keep the VLAN 20 pair working and the two groups isolated.",
    hints: [
      "Compare show vlan brief on both switches. Which access port connects to PC-B?",
      "An untagged frame inherits the receiving access port’s VLAN. Compare Switch B’s Port 1 with PC-A’s port on Switch A.",
    ],
    explanation:
      "An IP mask tells PC-A to send ARP locally. The switch decides where that broadcast can go. With both access ports in VLAN 10, PC-B hears the request and the VLAN 20 hosts do not.",
  },
  {
    id: "trunk-vlans",
    title: "08 · One VLAN disappears at the trunk",
    symptom:
      "The two access switches share one uplink. Traffic for VLAN 20 crosses it, but VLAN 10 fails even though both host ports are assigned correctly.",
    objective:
      "Repair the allowed VLAN list on Switch B’s trunk. Both groups need to cross the same link without receiving each other’s broadcasts.",
    hints: [
      "Compare show interfaces trunk on both switches. An up link can still filter a VLAN.",
      "The list replaces the current one. Include both 10 and 20 so you keep the working path.",
    ],
    explanation:
      "Both ends must permit the VLAN. The sending switch adds a four-byte 802.1Q tag on this trunk. The receiving switch reads it, then removes it before sending the frame to the access host.",
  },
  {
    id: "interface-state",
    title: "09 · Cabled, but no carrier",
    symptom:
      "PC-B reports eth0 down after maintenance. The cable is still attached, and PC-C can ping PC-D over the same uplink.",
    objective:
      "Restore the disabled interface on Switch B. Confirm the link comes up and both VLANs still work.",
    hints: [
      "Compare ip addr on PC-B with show interfaces status on Switch B. Look for the port connected to PC-B.",
      "Admin down means the switch has disabled the port. Enable the connected port, then repeat the ping. The unused spare port does not need a change.",
    ],
    explanation:
      "The host could not transmit or receive Ethernet frames while its switch port was disabled. Enabling the port restores link state and allows ARP and ping to complete without changing IP settings.",
  },
];

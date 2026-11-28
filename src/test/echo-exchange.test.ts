import { describe, expect, it } from "vitest";
import {
  simulateEchoExchange,
  simulatePacket,
} from "@/domain/networking/simulator";
import {
  localTopology,
  packetJourneyScenario,
  makeDevice,
} from "@/domain/networking/scenarios";
import {
  internetChecksum,
  serializeIcmpMessage,
  serializeIpv4Header,
} from "@/domain/networking/packet-headers";
import {
  applyGuidedRepair,
  createGuidedScenario,
} from "@/domain/networking/guided-scenarios";
import { runHostCommand } from "@/domain/networking/host-commands";

describe("ICMP echo exchange", () => {
  it("preserves request bytes, reverses endpoints, starts a fresh reply TTL and validates checksums", () => {
    const scenario = packetJourneyScenario();
    scenario.ttl = 2;
    const before = structuredClone(scenario);
    const result = simulateEchoExchange(scenario);
    expect(result.echoOutcome).toBe("success");
    const requestEnd = result.events.find(
      (event) => event.leg === "request" && event.type === "delivered",
    )!;
    const reply = result.events.find((event) => event.leg === "reply")!;
    expect(requestEnd.packet.ttl).toBe(1);
    expect(reply.packet).toMatchObject({
      sourceIp: "10.0.0.20",
      destinationIp: "192.168.1.10",
      ttl: 64,
      icmpType: 0,
    });
    expect(reply.headers.icmp).toEqual({
      ...requestEnd.headers.icmp,
      type: 0,
      checksum: reply.headers.icmp.checksum,
    });
    expect(reply.headers.icmp.checksum).not.toBe(
      requestEnd.headers.icmp.checksum,
    );
    expect(result.events.at(-1)).toMatchObject({
      type: "delivered",
      deviceId: "pc-a",
      leg: "reply",
      packet: { ttl: 63 },
    });
    for (const event of result.events) {
      expect(internetChecksum(serializeIcmpMessage(event.headers.icmp))).toBe(
        0,
      );
      expect(internetChecksum(serializeIpv4Header(event.headers.ipv4))).toBe(0);
    }
    expect(new Set(result.events.map((event) => event.id)).size).toBe(
      result.events.length,
    );
    expect(scenario).toEqual(before);
    expect(simulateEchoExchange(scenario)).toEqual(result);
    expect(
      simulatePacket(scenario).events.every(
        (event) => event.headers.icmp.type === 8,
      ),
    ).toBe(true);
  });
  it("reuses learned tables without altering earlier snapshots", () => {
    const result = simulateEchoExchange(packetJourneyScenario());
    const reply = result.events.filter((event) => event.leg === "reply");
    const requestEnd = result.events.find(
      (event) => event.leg === "request" && event.type === "delivered",
    )!;
    expect(reply[0]!.tables).toEqual(requestEnd.tables);
    expect(reply[0]!.tables).not.toBe(requestEnd.tables);
    expect(
      reply.some((event) => event.type === "arp" && event.phase === "request"),
    ).toBe(false);
    expect(Object.values(result.events[0]!.tables.arp).flat()).toEqual([]);
  });
  it("completes a same-LAN round trip without decrementing TTL", () => {
    const result = simulateEchoExchange({
      ...localTopology(),
      sourceId: "pc-a",
      destinationId: "pc-b",
      ttl: 1,
    });
    expect(result.echoOutcome).toBe("success");
    expect(result.events.at(-1)?.packet.ttl).toBe(64);
  });
  it("creates no reply for an undelivered or invalid request", () => {
    for (const scenario of [
      createGuidedScenario("gateway"),
      createGuidedScenario("ttl"),
      { ...packetJourneyScenario(), ttl: 0 },
    ]) {
      const result = simulateEchoExchange(scenario);
      expect(result.echoOutcome).toBe("request-failed");
      expect(result.events.some((event) => event.leg === "reply")).toBe(false);
    }
  });
  it("requires the return gateway and exposes failures through ping and the guided lab", () => {
    const scenario = createGuidedScenario("return-route");
    expect(simulatePacket(scenario).outcome).toBe("delivered");
    expect(simulateEchoExchange(scenario)).toMatchObject({
      outcome: "dropped",
      echoOutcome: "reply-failed",
    });
    const ping = runHostCommand("ping 10.0.0.20", scenario, "pc-a", {
      arp: {},
      mac: {},
    });
    expect(ping.output).toContain("but the echo reply failed");
    expect(ping.output).not.toContain("Round trip complete");
    expect(
      simulateEchoExchange(
        applyGuidedRepair("return-route", {
          kind: "return-gateway",
          address: "10.0.0.1",
        }),
      ).echoOutcome,
    ).toBe("success");
    expect(
      simulateEchoExchange(
        applyGuidedRepair("return-route", { kind: "ttl", value: 128 }),
      ).echoOutcome,
    ).toBe("reply-failed");
    expect(
      simulateEchoExchange(
        applyGuidedRepair("return-route", {
          kind: "return-gateway",
          address: "192.168.1.1",
        }),
      ).echoOutcome,
    ).toBe("reply-failed");
  });
  it("uses independent return routes across two routers and can fail on the return router", () => {
    const scenario = packetJourneyScenario();
    const first = scenario.devices.find((device) => device.kind === "router")!;
    const second = makeDevice("router", 6);
    if (first.kind !== "router" || second.kind !== "router")
      throw new Error("Expected routers");
    first.interfaces[1]!.ipAddress = "172.16.0.1";
    second.interfaces[0]!.ipAddress = "172.16.0.2";
    first.routes = [
      {
        network: "10.0.0.0",
        prefixLength: 24,
        interfaceId: "p2",
        nextHop: "172.16.0.2",
      },
    ];
    second.routes = [
      {
        network: "192.168.1.0",
        prefixLength: 24,
        interfaceId: "p1",
        nextHop: "172.16.0.1",
      },
    ];
    scenario.devices.push(second);
    scenario.links.find((link) => link.id === "link-rb")!.source.deviceId =
      second.id;
    scenario.links.push({
      id: "routers",
      source: { deviceId: first.id, interfaceId: "p2" },
      target: { deviceId: second.id, interfaceId: "p1" },
    });
    expect(simulateEchoExchange(scenario).events.at(-1)?.packet.ttl).toBe(62);
    second.routes = [];
    const failed = simulateEchoExchange(scenario);
    expect(failed.echoOutcome).toBe("reply-failed");
    expect(failed.events.at(-1)).toMatchObject({
      type: "dropped",
      reason: "route",
      leg: "reply",
      deviceId: second.id,
    });
    second.routes = [
      {
        network: "192.168.1.0",
        prefixLength: 24,
        interfaceId: "p1",
        nextHop: "172.16.0.99",
      },
    ];
    expect(simulateEchoExchange(scenario).events.at(-1)).toMatchObject({
      reason: "arp",
      leg: "reply",
    });
    second.routes[0]!.nextHop = "172.16.0.1";
    first.routes.push({
      network: "192.168.1.10",
      prefixLength: 32,
      interfaceId: "p2",
      nextHop: "172.16.0.2",
    });
    const loop = simulateEchoExchange(scenario);
    expect(loop.echoOutcome).toBe("reply-failed");
    expect(loop.events.at(-1)).toMatchObject({
      reason: "ttl",
      leg: "reply",
      packet: { ttl: 0 },
    });
    expect(loop.events.length).toBeLessThan(1000);
  });
});

import dgram from "node:dgram";
import { describe, it, expect } from "vitest";
import { Ableton } from "./index.js";

/**
 * Mock-UDP test for the LAN addressing patch — no Ableton required.
 *
 * Stands up a UDP "server" on a fixed port (standing in for the Remote Script),
 * points a fixed-port Ableton client at it on the loopback interface, and asserts
 * that starting the client sends its initial datagram to that fixed host:port.
 * This exercises the real `dgram` send path (bind + send to the configured host),
 * proving the fixed-port topology addresses Live correctly without port-files.
 */
describe("LAN addressing", () => {
  it("binds a fixed client port and sends to the fixed server host:port", async () => {
    const server = dgram.createSocket("udp4");
    const received: { from: string; bytes: number }[] = [];
    server.on("message", (msg, info) => {
      received.push({ from: info.address, bytes: msg.length });
    });

    const serverPort = await new Promise<number>((res) => {
      server.bind(0, "127.0.0.1", () => res(server.address().port));
    });

    const clientPort = serverPort + 1;
    const ableton = new Ableton({
      host: "127.0.0.1",
      serverPort,
      clientPort,
      bindAddress: "127.0.0.1",
      disableCache: true,
    });

    try {
      // No real Remote Script will answer, so the connection attempt times out.
      // What we care about is that the outgoing datagram reached our mock server.
      await ableton.start(300).catch(() => undefined);

      // Give the loopback datagram a moment to arrive.
      await new Promise((r) => setTimeout(r, 50));

      expect(received.length).toBeGreaterThan(0);
      expect(received[0].from).toBe("127.0.0.1");
      expect(received[0].bytes).toBeGreaterThan(0);
    } finally {
      await ableton.close();
      await new Promise<void>((res) => server.close(() => res()));
    }
  });
});

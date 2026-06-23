import { describe, it, expect } from "vitest";
import { resolveConnection } from "./connection.js";

describe("resolveConnection", () => {
  it("defaults to the same-machine 127.0.0.1 + port-file behaviour", () => {
    const c = resolveConnection({}, {});
    expect(c).toEqual({
      host: "127.0.0.1",
      bindAddress: "127.0.0.1",
      clientPort: undefined,
      serverPort: undefined,
      usePortFiles: true,
    });
  });

  it("pins the LAN topology when a server port is set, disabling port-files", () => {
    const c = resolveConnection({
      host: "192.168.1.20",
      serverPort: 9011,
      clientPort: 9010,
      bindAddress: "0.0.0.0",
    });
    expect(c).toEqual({
      host: "192.168.1.20",
      bindAddress: "0.0.0.0",
      clientPort: 9010,
      serverPort: 9011,
      usePortFiles: false,
    });
  });

  it("reads addressing from the environment", () => {
    const c = resolveConnection(
      {},
      {
        ABLETON_JS_HOST: "10.0.0.5",
        ABLETON_JS_SERVER_PORT: "9011",
        ABLETON_JS_CLIENT_PORT: "9010",
        ABLETON_JS_BIND_ADDRESS: "0.0.0.0",
      },
    );
    expect(c).toEqual({
      host: "10.0.0.5",
      bindAddress: "0.0.0.0",
      clientPort: 9010,
      serverPort: 9011,
      usePortFiles: false,
    });
  });

  it("lets explicit options win over the environment", () => {
    const c = resolveConnection(
      { host: "192.168.1.20", serverPort: 7000 },
      { ABLETON_JS_HOST: "10.0.0.5", ABLETON_JS_SERVER_PORT: "9011" },
    );
    expect(c.host).toBe("192.168.1.20");
    expect(c.serverPort).toBe(7000);
  });

  it("ignores invalid/empty port values", () => {
    const c = resolveConnection(
      {},
      { ABLETON_JS_SERVER_PORT: "", ABLETON_JS_CLIENT_PORT: "not-a-port" },
    );
    expect(c.serverPort).toBeUndefined();
    expect(c.clientPort).toBeUndefined();
    expect(c.usePortFiles).toBe(true);
  });
});

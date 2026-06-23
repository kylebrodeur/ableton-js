/**
 * LAN addressing resolution for the ableton-js client.
 *
 * Stock ableton-js hardcodes `127.0.0.1` for both the bind address and the
 * destination it sends commands to, and discovers the Remote Script's UDP port
 * by watching a port-file in the OS temp dir. That only works when the client
 * and Live run on the same machine.
 *
 * Beat Lab also needs the **Pi-direct** topology (the Pi runs this client and
 * talks to Live on a separate host over the LAN). For that, the destination host
 * and both UDP ports must be fixed and configurable, and the tempdir port-file
 * discovery must be skipped (the Pi can't see the host's temp dir).
 *
 * This module isolates that decision into one pure function so it can be unit
 * tested without a socket or Live. Options take precedence over environment
 * variables, which take precedence over the same-machine defaults.
 */

/** Caller-supplied addressing overrides (subset of `AbletonOptions`). */
export interface ConnectionOptions {
  /** Host (IP/hostname) running Live + the Remote Script that we send commands to. */
  host?: string;
  /** Fixed UDP port the Remote Script listens on. Set this to skip port-file discovery. */
  serverPort?: number;
  /** Fixed UDP port the client binds and listens on. `0`/undefined lets the OS pick. */
  clientPort?: number;
  /** Local interface the client binds. Use `0.0.0.0` to accept replies over the LAN. */
  bindAddress?: string;
}

/** Fully resolved addressing used by the client. */
export interface ResolvedConnection {
  /** Destination host for outgoing command datagrams. */
  host: string;
  /** Local interface to bind the client socket to. */
  bindAddress: string;
  /** Local UDP port to bind (`undefined` lets the OS pick an ephemeral port). */
  clientPort: number | undefined;
  /** Fixed server port, if pinned (`undefined` falls back to port-file discovery). */
  serverPort: number | undefined;
  /**
   * Whether to use the tempdir port-files to discover/advertise ports. True for
   * the same-machine default; false once the server port is pinned (LAN topology).
   */
  usePortFiles: boolean;
}

const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_BIND = "127.0.0.1";

const parsePort = (value: string | number | undefined): number | undefined => {
  if (value === undefined || value === "") return undefined;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
};

/**
 * Resolve the client's addressing from explicit options and the environment.
 *
 * When a fixed `serverPort` is resolved, port-file discovery is disabled and the
 * client binds the (optionally fixed) `clientPort` on `bindAddress`, sending to
 * `host`. Otherwise it falls back to the stock same-machine behaviour
 * (`127.0.0.1`, OS-chosen client port, port-files on).
 */
export const resolveConnection = (
  options: ConnectionOptions = {},
  env: NodeJS.ProcessEnv = process.env,
): ResolvedConnection => {
  const host = options.host ?? env.ABLETON_JS_HOST ?? DEFAULT_HOST;
  const bindAddress =
    options.bindAddress ?? env.ABLETON_JS_BIND_ADDRESS ?? DEFAULT_BIND;
  const serverPort =
    parsePort(options.serverPort) ?? parsePort(env.ABLETON_JS_SERVER_PORT);
  const clientPort =
    parsePort(options.clientPort) ?? parsePort(env.ABLETON_JS_CLIENT_PORT);

  return {
    host,
    bindAddress,
    clientPort,
    serverPort,
    // A pinned server port means we're on the LAN topology and must not rely on
    // the host's tempdir port-files.
    usePortFiles: serverPort === undefined,
  };
};

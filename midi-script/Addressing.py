"""LAN addressing resolution for the AbletonJS Remote Script socket.

Stock AbletonJS binds the server socket on ``127.0.0.1`` with an ephemeral port,
writes that port to a file in the OS temp dir, and reads the client's port from a
sibling file. That only works when Live and the client run on the same machine.

Beat Lab also needs the **Pi-direct** topology, where the client runs on a
separate host (the Pi) and reaches Live over the LAN. For that the server must
bind a routable interface on a fixed port and reply to a fixed client host:port,
with the tempdir port-files skipped (the two machines don't share a temp dir).

This module isolates that decision into one pure function with no ``Live``
dependency, so it can be unit tested without Ableton. It mirrors the TypeScript
side's ``resolveConnection`` (src/util/connection.ts).
"""

DEFAULT_CLIENT_HOST = "127.0.0.1"
DEFAULT_BIND_ADDRESS = "127.0.0.1"
# Stock AbletonJS default client port, used until the real one is discovered.
DEFAULT_CLIENT_PORT = 39031


def _parse_port(value):
    if value is None or value == "":
        return None
    try:
        port = int(value)
    except (TypeError, ValueError):
        return None
    return port if port >= 0 else None


def resolve_addressing(env):
    """Resolve the Remote Script's socket addressing from the environment.

    Returns a dict with:
      - ``server_bind``: local interface the server socket binds.
      - ``server_port``: fixed server port, or ``0`` for an OS-chosen one.
      - ``client_host``: host to send replies to (the client machine).
      - ``client_port``: fixed client port, or ``DEFAULT_CLIENT_PORT`` until
        discovered via the port file (same-machine topology).
      - ``use_port_files``: whether to read/write the tempdir port files. False
        once a fixed server port is set (LAN topology).
    """
    client_host = env.get("ABLETON_JS_HOST") or DEFAULT_CLIENT_HOST
    server_bind = env.get("ABLETON_JS_BIND_ADDRESS") or DEFAULT_BIND_ADDRESS
    server_port = _parse_port(env.get("ABLETON_JS_SERVER_PORT"))
    client_port = _parse_port(env.get("ABLETON_JS_CLIENT_PORT"))

    use_port_files = server_port is None

    return {
        "server_bind": server_bind,
        "server_port": server_port if server_port is not None else 0,
        "client_host": client_host,
        "client_port": client_port if client_port is not None else DEFAULT_CLIENT_PORT,
        "use_port_files": use_port_files,
    }

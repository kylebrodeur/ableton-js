"""Unit tests for the Remote Script's LAN addressing resolver.

No Ableton/Live dependency — exercises only the pure ``resolve_addressing``
function. Run with ``python3 -m unittest midi-script/addressing_test.py`` (or
``pytest midi-script/addressing_test.py``) from the repo root.
"""

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))

from Addressing import resolve_addressing, DEFAULT_CLIENT_PORT


class ResolveAddressingTest(unittest.TestCase):
    def test_same_machine_default(self):
        a = resolve_addressing({})
        self.assertEqual(a["server_bind"], "127.0.0.1")
        self.assertEqual(a["server_port"], 0)
        self.assertEqual(a["client_host"], "127.0.0.1")
        self.assertEqual(a["client_port"], DEFAULT_CLIENT_PORT)
        self.assertTrue(a["use_port_files"])

    def test_lan_topology_disables_port_files(self):
        a = resolve_addressing(
            {
                "ABLETON_JS_HOST": "192.168.1.50",
                "ABLETON_JS_BIND_ADDRESS": "0.0.0.0",
                "ABLETON_JS_SERVER_PORT": "9011",
                "ABLETON_JS_CLIENT_PORT": "9010",
            }
        )
        self.assertEqual(a["server_bind"], "0.0.0.0")
        self.assertEqual(a["server_port"], 9011)
        self.assertEqual(a["client_host"], "192.168.1.50")
        self.assertEqual(a["client_port"], 9010)
        self.assertFalse(a["use_port_files"])

    def test_invalid_ports_fall_back_to_port_files(self):
        a = resolve_addressing(
            {"ABLETON_JS_SERVER_PORT": "", "ABLETON_JS_CLIENT_PORT": "nope"}
        )
        self.assertEqual(a["server_port"], 0)
        self.assertEqual(a["client_port"], DEFAULT_CLIENT_PORT)
        self.assertTrue(a["use_port_files"])

    def test_server_port_alone_is_enough_for_lan(self):
        a = resolve_addressing({"ABLETON_JS_SERVER_PORT": "9011"})
        self.assertFalse(a["use_port_files"])
        self.assertEqual(a["server_port"], 9011)


if __name__ == "__main__":
    unittest.main()

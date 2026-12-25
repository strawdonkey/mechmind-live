"""Offline standard-library tests for the optional NIC publisher."""
import importlib.util
import pathlib
import unittest

PATH = pathlib.Path(__file__).resolve().parents[1] / "tools" / "ai_network_monitor.py"
SPEC = importlib.util.spec_from_file_location("ai_network_monitor", PATH)
monitor = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(monitor)


class NetworkMonitorTests(unittest.TestCase):
    def test_extract_real_interface_counters(self):
        sample = """Inter-|   Receive                                                |  Transmit
 face |bytes packets errs drop fifo frame compressed multicast|bytes packets errs drop fifo colls carrier compressed
    lo: 30 1 0 0 0 0 0 0 30 1 0 0 0 0 0 0
  eno1: 125000000 100 0 0 0 0 0 0 50000000 60 0 0 0 0 0 0
  eno2: 9000000 40 0 0 0 0 0 0 12000000 45 0 0 0 0 0 0
"""
        self.assertEqual(monitor.parse_net_dev(sample)["eno1"], (125000000, 50000000))
        self.assertEqual(monitor.parse_net_dev(sample)["eno2"], (9000000, 12000000))

    def test_byte_deltas_are_mbit_per_second(self):
        result = monitor.rates((0, 0), (125000000, 50000000), 2)
        self.assertEqual(result["rx_mbps"], 500.0)
        self.assertEqual(result["tx_mbps"], 200.0)

    def test_counter_reset_not_negative(self):
        self.assertEqual(monitor.rates((10000, 10000), (100, 100), 15)["rx_mbps"], 0)

    def test_device_entity_names_are_stable(self):
        payloads = monitor.discovery("mechmind/live/telemetry/ai", "eno2", "ai_server")
        self.assertEqual(len(payloads), 4)
        unique = [p["unique_id"] for _, p in payloads]
        self.assertEqual(len(unique), len(set(unique)))
        self.assertTrue(all(x.startswith("homeassistant/sensor/") for x, _ in payloads))
        self.assertEqual(payloads[0][1]["state_topic"], "mechmind/live/telemetry/ai/eno2")
        self.assertEqual(payloads[0][1]["unit_of_measurement"], "Mbit/s")

    def test_rejects_mqtt_topic_injection(self):
        with self.assertRaises(ValueError):
            monitor.topic_for("mechmind/live", "eno2/#")


if __name__ == "__main__":
    unittest.main()

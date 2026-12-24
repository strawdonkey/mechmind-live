# MechMind Live

A local Home Assistant integration for workshops. It pairs a Frigate license plate reading with two zone observations from the same camera and track. One crossing produces one local Home Assistant event.

**Experimental pilot · 0.1.0 · Apache 2.0**
The tracking logic has offline tests. Live verification with Home Assistant, a broker and a real camera is still pending. No MechMind account is required.

[Kom igång på svenska](STARTA.md) · [Frigate MQTT](https://docs.frigate.video/integrations/mqtt/) · [License](LICENSE)

## Try it without hardware

Run from the repository root with Python 3.11 or later. These commands use only the standard library.

```sh
python3 examples/replay.py
python3 -m unittest discover -s tests -v
```

The two simulated tracks produce one `in` and one `out` for ABC123. In VS Code, choose **Terminal → Run Task** and select **MechMind Live · Demo** or **MechMind Live · Test**.

## Install on a test system

1. Target Home Assistant 2026.11+ with its MQTT integration connected to the same broker as Frigate. Verify that LPR works in Frigate and that one camera reports both zones for the same object ID. A dedicated LPR-only camera may lack the zone updates.
2. Copy the folder [custom_components/mechmind_live](custom_components/mechmind_live) to `<config>/custom_components/mechmind_live` on your test Home Assistant host. Restart that instance.
3. In **Settings → Devices & services → Add integration**, search for **MechMind Live**. Enter the Frigate MQTT prefix, camera name and two distinct zone names. Use the exact configured names. Setup checks syntax only.
4. Under **Developer tools → Events**, listen for `mechmind_live_passage`. Test both directions. Compare real passes against the Frigate timeline before relying on counts.
5. The sensor shows the most recent direction. Its attributes `in_count` and `out_count` reset when the integration reloads. Add the sensor to your dashboard if desired.

## Event contract

| Field | Meaning |
| --- | --- |
| camera | Frigate camera name |
| direction | Outside → inside gives `in`. Inside → outside gives `out`. |
| frame_time | Unix timestamp of the last accepted zone observation |
| source_id | Frigate object ID |
| entry_id | Local HA configuration entry |
| plate | Optional, disabled by default |

The integration listens to `<prefix>/events` and `<prefix>/tracked_object_update`. It accepts a plate on the tracked object or in a separate LPR update. This pilot uses a minimum score of 0.85 and the formats ABC123 and ABC12A. These rules are heuristics. The tracker skips simultaneous zone hits, stale frames and conflicting valid readings seen before emission.

## Limits and privacy

- The tracker keeps up to 512 tracks per camera in memory. Tracks expire after five minutes, with cleanup on new observations and once per minute. A restarted tracker, a new track ID or an evicted track may cause a duplicate. A U-turn under the same ID only counts its first confirmed crossing.
- No built-in video archive, visit database, AI analysis, Pro sync or gate actuation. Keep access decisions independent of camera observations.
- Raw Frigate MQTT messages can contain plates. Home Assistant, the broker and automation traces have their own storage settings. Leave the optional plate field off unless needed. The sensor never displays it.
- Use only synthetic data in issues and pull requests. Keep camera credentials, configuration backups and real recordings outside this repository.

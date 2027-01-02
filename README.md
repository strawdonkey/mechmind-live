# MechMind Live

A local Home Assistant integration for workshops. It pairs a Frigate license plate reading with two zone observations from the same camera and track. One crossing produces one local Home Assistant event.

**Experimental pilot · 0.27.0 · Apache 2.0**
The tracking logic has offline tests. The simulator and dashboard have been exercised in Home Assistant. Live verification with real camera traffic is pending. No MechMind account is required.

[Kom igång på svenska](STARTA.md) · [Frigate MQTT](https://docs.frigate.video/integrations/mqtt/) · [License](LICENSE)

## Person devices in 0.27.0

Open **People & companies → Devices** for a person. Choose a Wi-Fi device and enable presence and movement logging independently for each device. Save once. The existing Presence tab uses the same settings. Linking a new device alone starts no logging. For an existing presence alias, select its original tracker to retain its history, plate and alias.

If a tracker is missing, confirm the activation for that device. Some UniFi installations also require **Create HA tracker** after activation to include the client in the integration. Refresh the list after UniFi reloads. A tracker disabled by the administrator must be re-enabled in HA. The device card shows connection state, current AP when allowed, the last connection in retained history and up to 20 transitions. The device view refreshes every 30 seconds while open. A connection is not proof of a person's location.

Removing a linked device or turning presence off removes its presence assignment and optional plate link after confirmation. It does not disable HA's own tracker or erase HA Recorder data. Existing privacy controls and retention apply. Device links, movement details and MAC addresses stay in Home Assistant. The AI Worker stays on 0.26.0. Back up the integration and HA storage before upgrading, restart HA and reload open admin tabs.

## Wi-Fi device picker in 0.26.0

Open **MechMind Admin → Presence & devices** or the device editor for a person. Search the local UniFi list by name or MAC address. The admin view uses the existing HA UniFi integration cache. Eligible clients must be wireless, have a valid associated access point and have been seen within five minutes. Configured SSID filters apply. The picker does not send discovery data to the worker or app. A private address may rotate.

**Add** fills in a form for a client with an existing HA tracker. Save to persist the link. Integration-disabled clients can be linked without presence tracking. Enable an individual tracker explicitly in HA to use presence. For a client without a tracker, **Create HA tracker** asks for explicit confirmation before appending just that client to the integration's client selection. Home Assistant may then record presence and reload the integration. Refresh the list after creation. User-disabled trackers must be enabled in HA first. MechMind movement logging remains a separate opt-in. The picker depends on the local UniFi integration's runtime data. If unavailable, existing HA trackers remain selectable.

## Movement history in 0.26.0

Upgrade HA and the AI Worker together. This update keeps monitoring in test mode and preserves existing selections. It does not activate cameras, change Frigate, or send alerts.

In **MechMind Admin → Monitoring → AI test studio**, choose a completed Frigate event. Set **Analysis mode → Movement history**, an offset and a period of 6–90 seconds within the same event. Check the camera description, select a target and preview the frames. A sequence uses 3–10 images, with 8 recommended. The three groups represent the beginning, middle and end. Times are approximate. Intervals up to 36 seconds are sampled consecutively. Longer intervals use three 12-second samples with explicit gaps. Missing footage and skipped jobs are labelled. Try a longer interval if a short recording cannot be decoded.

**Compare A and B** runs up to six sequential inferences on paired samples, checking higher-priority work before each. Each window is judged independently to avoid anchoring. Code compares observed actions and directions without a seventh model call. Inspect the three observations and evidence alongside the summary. Opposite directions require review. Missing material never establishes a crossing. Simulated priority uses peak sampled risk, so unobserved gaps are not dwell time. A manually selected target can differ from the original tracked object. Additional people or cars in view can confuse the model. Check the original recording.

For enabled test monitoring the local journal keeps up to three observations within a rolling 90-second window per camera track, using the existing analysis cadence. Each sample records time, zone, frame count, action, direction or failure. Worker history excludes images and model prose. It follows the existing journal retention policy. The 90-second window limits the time between observations, not how long a journal entry is stored. Multiple observations near cars or conflicting crossings call for review. Tracks are never joined across IDs or cameras. The studio is separate from the monitoring journal and vehicle sync.

## AI test studio

Upgrade HA and the AI Worker together. In **MechMind Admin → Monitoring → AI test studio**, choose the main camera or a saved monitoring camera, a local date and **Load clips**. Direction-only cameras are excluded. The list filters the latest 100 events with clips to completed person and car tracks. A Frigate clip flag does not guarantee that the requested recording still exists.

1. Choose a start offset from the first whole second and 2–12 seconds of footage. Preview 3–10 ordered JPEG frames (default 8, longest side up to 768 pixels). Click a frame to enlarge it. Adjust the camera description to the actual scene. Change Analysis target to Person to review pedestrians in a car track without editing the original label. Verify crossings against tracked zones. The example assumes a workshop doorway viewed from inside.
2. Compare two prompts. The worker runs them sequentially against identical JPEGs and the same model. Each result shows direction, action, observation, evidence and elapsed seconds including model loading. Busy jobs may skip a comparison. Treat model evidence as a hypothesis. Confirm against the full recording.
3. Change the simulated clock, presence, track count or sensitivity to re-evaluate the saved rules without another inference. The selected interval stands in for dwell time. A rating stays in the current view. The studio never starts monitoring, edits a track, publishes a vehicle movement, actuates a gate or sends a notification.

One temporary preview per worker. Frames expire in worker memory ten minutes after completion or on replacement. Browser previews remain until cleared or unloaded. The clip uses a temporary file during decoding. Protect local MQTT request and reply topics with access controls. Non-retained messages include media, prompts and model responses. Use trusted local endpoints. HA audits prepare and compare actions.

## Area monitoring

Camera/zone rows support scheduled analysis, rules only, or analysis when staff are absent or uncertain. The global AI switch and schedule still apply. A rules-only zone blocks further inference for that track, including overlaps. A critical zone overrides its own presence condition. The studio is a separate manual test with explicit preview and compare actions. These options control MechMind monitoring, not Frigate recording or plate recognition.


Upgrade HA and the worker together. The monitoring module is test-only. It starts with no selected cameras or phones. The upgrade does not enable recording, change Frigate, or arm alarms.

1. Open **MechMind Admin → Monitoring**. Run the eight examples without hardware. The simulator tests the draft thresholds using synthetic observations. It separately shows whether the example clock is inside the schedule. Toggle staff presence in the draft and compare the two ordinary person cases. The critical example keeps its priority. Reload to discard the draft. No example runs inference or writes to a log.
2. To pilot an approved area later, configure tracking in Frigate first. Add one exact Frigate camera ID and zone ID per row, set sensitivity and verify both systems use the same local time zone. The worker accepts up to 64 camera/zone pairs. Enable test logging only for the intended areas and hours. The weekend switch covers all of Saturday and Sunday. Overnight periods cross midnight.
3. Optional staff presence requires pre-registered UniFi phones, explicit selection and existing privacy settings allowing live presence and matching at that time. The selection stays in HA. The local broker receives a non-retained aggregate status every 25 seconds while enabled and scheduled. The worker expires it after 65 seconds. Unknown or uncertain status never reduces priority. Device presence is a hint, not proof of staff identity. A critical zone always wins.
4. Optional Ollama analysis requires an approved local endpoint and suitable recordings. The worker reads tracked car and person updates and samples ordered frames from at most the last 12 seconds of an eligible observation. Full frames can include the surroundings. Use suitable framing and privacy masks. A zone controls triggering, not image cropping. The model receives an action vocabulary and the previous action. It receives no phone data. The worker keeps a short action history and discards temporary frames. Thresholds are evaluated on Frigate updates, so sparse events, unavailable recordings or a busy worker can delay or prevent inference. Existing plate jobs have queue priority. A model failure does not lower a rule-based warning.
5. In **MechMind Live → Monitoring events**, expand the journal and rate each priority. The assessment shows the highest priority reached. A later escalation reopens review. The log counts separate Frigate tracks per camera, not unique visitors. Separate views are not merged here. The ratio covers rated observations in the retained log only. Check missed activity separately against the source footage. Short visits, repeated tracks and footage with missing analysis deserve a manual sample.
6. Retention in this journal is 72 hours by default, configurable from 1 to 168 hours with a 1,000-row cap. Reducing the period prunes older rows. Frigate and existing log policies are separate. Review local access, retention, notice and workplace privacy requirements before enabling live sources.

No notification recipients or live alerts are active in this version. The monitoring pipeline cannot publish vehicle visits, issue gate commands or send app notifications. Existing vehicle processing continues independently. Opening the original video requires a valid Frigate session at the configured address.

## Direction and clip only in 0.23.0

Upgrade HA and the worker together. The new roles are opt-in. The upgrade does not activate any camera or change Frigate. Existing AI and plate-based roles keep their settings.

1. In gate mode, open **Ports & cameras** on the first port. Enable camera pairing. Add the Frigate side camera ID and select **Direction and clip only**. The arrow shows the direction of entry. Use synchronized clocks. Frigate needs to track cars and publish completed MQTT events with a path crossing the vertical centre of the side view. Place the threshold at the centre, with room for at least three samples including one near the centre.
2. Start with the default ±5 second window (1–10 seconds, capped by the port pairing window). The worker compares crossing timestamps. A unique compatible primary event with a trusted plate and indoor evidence can receive one matching track per side camera. Ambiguous tracks and opposite directions cannot confirm a passage. Allow late detection with strict mode off if you want a provisional direction to be confirmed. Manual decisions take precedence.
3. The worker uses no side image, plate, colour or body type in this role. It ignores any plate from this side track. Frigate still performs object tracking. Ollama can remain enabled for the primary camera. The separate AI role below compares visual attributes. When matching direction signals are available, the worker prioritizes those over the visual role.
4. Review the primary log entry for the direction, time difference and side clip. The main event keeps its ID, timestamp and plate. No extra visit is created. The link opens the original Frigate event clip for manual inspection. This requires recording on the side camera, sufficient retention and access to Frigate. There is no video copy or automatic damage assessment.
5. The simulator includes four synthetic direction cases with a fixed ±5 second example and six separate AI examples with synthetic attributes. No simulator case calls Ollama. Check real passages after installation. Candidates are held in memory for up to three minutes and very late reports or restarts can prevent a match. Timing alone cannot establish identity.

## Optional AI side camera in 0.22.0

Upgrade HA and the worker together. The new roles are opt-in. Existing plate-based camera roles work as before. No new database or Frigate configuration is applied by the upgrade.

1. Use gate mode on the primary port, enable local Ollama image analysis, allow late detection and camera pairing, and leave strict mode off. Synchronize camera clocks. The primary camera needs Frigate LPR. The side view needs tracked car events, track points and available [event snapshots](https://docs.frigate.video/configuration/snapshots/). Test daylight and night images.
2. In **Ports & cameras**, add the Frigate camera ID to the first port. Choose **AI · colour and type** with the arrow corresponding to entry. Centre the threshold in the image. A horizontal track must cross the vertical centre with valid samples on both sides. A stationary car does not qualify.
3. Set the visual time window (default ±5 seconds, range 1–10 seconds, capped by the port pairing window). Compare crossing times, not message arrival times. Use the simulator to test six synthetic matches. It does not call the model or modify logs.
4. Check the first real events in the review panel. The main event provides the plate, ID and timestamp. The side view supplies only a direction and a vehicle description. The local worker requests a cropped snapshot for eligible candidates, asks for colour and body type only and does not archive a second copy of the snapshot. Frigate manages its original media separately. Side candidates are kept in a bounded in-memory buffer for up to three minutes of event time. Late messages can miss the match.

A match needs one compatible candidate on each side, the same port configuration, consistent direction and exact normalized colour and body type. Generic car, unknown attributes, conflicting readings, opposite motion and ambiguous candidates cannot verify an entry or exit. A visual match may promote a provisional direction, never a plate. A previously confirmed crossing keeps its direction. Human corrections, duplicate checks, own-vehicle filters and sync policies still apply. The secondary camera never creates a visit or opens a door. Replay of a historical primary track cannot reconstruct missing secondary observations.

## Gate review in 0.21.0

Upgrade the Home Assistant integration and the worker together. Preserve the existing profile, data volumes and MQTT settings. Reload the dashboard after restarting HA. No new Frigate zones are required for an existing primary gate camera.

* **Late arrival.** In gate mode, enable late detection and disable strict mode to review an indoor track starting near the opening and moving further inside. A lateral move alone, an outdoor track, isolated jitter or a start deep in the room does not qualify. A clear 1 → 3 → 4 crossing still takes precedence.
* **Lookback.** When local analysis and recordings are available on the primary camera, the worker requests a short timeline clip starting about eight seconds before first detection. Up to nine overview frames are used for one separate assessment. The model must associate the same vehicle across the threshold. These frames are excluded from plate recognition. A model suggestion alone remains provisional. A likely entry can appear as In locally while an eligible uncertain passage is sent as an observation (seen). Missing media or ambiguity cannot verify an entry. Confirmed internal movement stays local.
* **Optional directional camera.** Under Ports & cameras, add a Frigate camera to the same port, centre its view on the doorway and select the side-view arrow that corresponds to entry. Enable camera pairing. Synchronize clocks and configure Frigate tracking and LPR on both cameras. The side view must cross the image centre, with at least three samples and a clear trajectory. Its plate must match the primary reading within the smaller of the configured pairing window and ten seconds, in either reporting order. An opposite direction cannot confirm the passage. A side observation never creates its own visit. For a side view without LPR, choose **Direction and clip only** or the optional AI role above.
* **Replay.** The stored path is shown separately from the lookback result. A test does not write history, update placements or deliver observations. Side observations are matched live, not reconstructed from arbitrary nearby events. Test with two vehicles passing close together before relying on automation.

## Four-zone gate checks in 0.20.0

Upgrade HA and the AI Worker together. Keep the existing volumes and back up your installation first. No Frigate zone or database migration is needed. Use **gate** mode for the four-zone classifier.

- **Ports & cameras** shows 1 and 2 outside, 3 and 4 inside. Set the horizontal threshold at the physical doorway. Adjust the opening edges, the tolerance band and the vertical divider on the still image. Reverse flips the indoor side. The yellow band casts no zone vote.
- Crossing the opening from either outside zone to either inside zone indicates entry. The reverse indicates exit. Sideways motion alone on either side generates no passage. An interior-only diagonal beyond the band is ignored. Late tracks starting near the threshold can still produce a provisional observation.
- With app sync enabled, a unique Swedish Frigate reading above the configured minimum can be relayed even when local verification is pending. A clear crossing uses `entered` or `exited`. Uncertain direction uses the existing observation event `detected` (seen). This requires two tracking points in 3 or 4 on one continuous track, separated by at least 150 ms and 3 percentage points on either axis. Outdoor motion, isolated points and purely lateral moves cannot generate an observation. A matching second camera can confirm a direction. An observation does not assign a location. Updates reuse the event ID and time.
- Manual-only mode, unresolved plate conflicts, rejected records, own vehicles and duplicate filters still apply. In adaptive mode a single dissenting OCR result against one strong Frigate plate meeting the two-read score threshold is flagged separately. It supplies no confirmation. Multiple dissenting readings remain a conflict.
- **Replay** displays the track, original and manual decisions, direction evidence, plate evidence, and proposed event before delivery checks. A green dot starts a track and a red dot ends it. The primary port can test unsaved geometry against up to six records for a selected day. Actual deliveries also depend on consent, connectivity, time, prior receipts and duplicate suppression. Replay sends nothing to the app and makes no permanent changes.

## Passage checks in 0.19.0

Upgrade both the HA integration and AI Worker. Restart HA and reload the dashboard. Back up your worker volume and HA configuration before upgrading. Keep site-specific settings and footage private.

- **Rules** enables adaptive checks by default. A valid plate meeting the site minimum can also be supported by two distinct Frigate LPR updates at 98% or higher, at least 200 ms apart, or a score of at least 95% plus one matching AI reading from a tracked vehicle or plate crop. These are configurable decision thresholds, not measured accuracy. Cached attributes on repeated car updates do not count as new LPR events. The ordinary AI read count and secondary camera checks still apply. Disable adaptive checks for the previous evidence requirements.
- **Ports** can load the last camera image on request. Choose a boundary and click the image to adjust it, then save. A is the exterior, B the doorway, and C/D the two halves of the interior. A crossing must also meet the configured width, margin, time and travel rules. A return across the line or contradictory tracks require review. Lateral motion inside alone is not a second entry. Late detections need independent support or review.
- **Replay** checks the latest six records on the chosen local day. The worker uses Frigate track data and available video from the primary camera. If media or tracking is unavailable, the panel distinguishes saved evidence from fresh analysis. A reconstructed trajectory is less precise than live bounding boxes. Historical records do not gain additional independent LPR hits. Results are temporary, shared by local admins, and expire from the preview after ten minutes. Testing does not change placement, deliver to the app or replace manual decisions.
- The review list shows corrected direction and labels the original prediction separately. New records show plate and direction evidence separately from suggested vehicle details and description. A clear plate alone cannot establish direction.

## Privacy & retention in 0.18.0

Upgrade the worker and HA integration together. Back up HA and worker storage before upgrading. Keep the existing volumes. Check the HA configuration, restart HA and reload the dashboard. Open **MechMind Admin → Privacy & retention**. The tab title is translated into all supported languages. The detailed controls use Swedish or English.

- **Migration.** Existing Presence configurations with phones retain their previous permissions, 72 hours and 500 transitions. Recording still requires an individually enabled tracker. New installations start with live presence, area, logging, matching and audit disabled. Unknown phones are never enrolled automatically. A device in the directory does not enable logging.
- **Home Assistant.** Set workdays, local time range (including overnight shifts), display and area, logging, matching, per-device logging switches, correlation window, retention and event cap. Optional admin audit covers the register, presence and privacy commands, grouped for one minute and capped at 1,000 entries. It excludes general camera views, other dashboards and direct broker access. HA admins can restrict these history exports and targeted erasure controls to the HA owner. Protect local MQTT requests and replies through broker permissions. Switching off a feature does not erase prior records. Changes that shorten HA history may trim immediately.
- **Worker.** Extra pruning starts disabled. Run the preview and review counts before confirming. If enabled, cleanup checks every ten minutes. Zero hours applies after a five-minute processing grace period. Counts for media-only cleanup indicate eligible events, not files. Durations use passage start, subject to normal installation and storage limits. The four exclusive groups are unreadable plates, registered suppliers and couriers, other own vehicles and all remaining readable plates. The last group does not imply a customer relationship. Review filtered events separately. App permissions restrict the existing worker relay, never create a new connection and never lift own-vehicle exclusions. Disabling delivery is not a recall of data already transmitted or in flight.
- **Local requests.** Export the selected tracker's movements or the selected plate's local event summaries as JSON. Erasure requires confirmation and leaves the directory, active location, other devices, independent systems and backups separate. Select a passage by plate for a time-limited exception to extra deletion. Exceptions cannot override normal storage limits. Preserve important evidence separately. The worker does not infer a ticket's lifecycle.
- **Documentation.** Record purposes, basis, balancing, risks, notices, review rules, contacts and external retention targets locally. Export a working document for review. Configure actual video retention in Frigate, network history in UniFi and HA entity history in Recorder. Neither a policy document nor the settings alone establish legal compliance.

## People and companies in 0.17.0

Upgrade both the Home Assistant integration and its local worker, keeping the existing database volume and HA storage. Back up both before upgrading. No Frigate or cloud account changes are required.

1. In **Vehicle register & own vehicles**, save the workshop name. It becomes a selectable company. The workshop name is edited here.
2. In **People & companies**, create supplier and courier companies. Add people only if needed. Each record has one role. An employee or friend can be linked to one company. Use the role filter to list suppliers. Separate IDs distinguish identical names.
3. In **Own vehicles**, select an owner (a person or company) and optionally one regular driver. Leave the driver blank for a shared vehicle. Use a separate category for loan vehicles. All vehicles in this list, including any supplier vehicles added here, are excluded from future app transfer. Adding only a company or a person creates no vehicle exclusion. Old free text is retained until explicitly replaced. A saved driver is a default contact, never evidence of who drove.
4. Under a person's **Devices**, add a label and optionally select an enabled UniFi tracker. Multiple devices are supported (up to 32 per person). Each selected tracker may be linked once. This does not enable tracking or alter existing Presence settings. Removing a directory link does not disable a separate Presence rule. Remove links before deleting entries.
5. The local worker holds the directory and fleet references. Admin requests and replies use the local MQTT broker without retention. Restrict broker access and protect backups. The device directory is separate in private HA storage. Device identifiers and movement histories are not part of the company directory or MechMind App export. Review local privacy requirements and deletion routines before enabling any monitoring.

The pilot supports up to 500 excluded vehicles. The directory uses paged replies. List previews show the first ten linked plates. Use the vehicle view to search the complete fleet.

## Local movement history and fleet categories in 0.16.0

Upgrade the integration and its worker together. The public installation uses the workshop profile and its generated Compose configuration. Keep existing storage mounts. The vehicle matcher needs worker 0.16.0. No update to Frigate is required.

- **Vehicle register & own vehicles** shows two independent registers on one page. Under own vehicles, save your company name to label the company fleet category. Loan vehicles have a separate category. Existing employee records keep their previous internal key. Marking a vehicle as own still excludes it from export regardless of category.
- **Settings & connections** contains language, AI settings and connections. The simulator is below the flow editor.
- **Presence & devices** has a per-phone recording checkbox, off until explicitly selected. Review any employee monitoring requirements before enabling it. Enable only the intended tracker. The first state, unavailable states and unchanged APs do not create a transition. A Wi-Fi association is not a GPS position.
- A private Home Assistant store holds at most 500 connection changes, disconnections and access point changes for about 72 hours (cleanup every ten minutes and before display). Standard HA history, backups and UniFi retention are separate. Logging continues while the admin page is closed. Aliases, plate links and AP names use current settings. Removing a phone from logging hides its rows while normal expiration continues.
- The admin page checks for updates every 30 seconds when visible. It compares each transition with the latest verified vehicle records within the saved time window before and after the network timestamp, including eligible manual corrections. It shows multiple candidates and the signed time difference. A plus sign means the car event followed the phone event. Duplicates, tests and unverified movements are excluded. The comparison runs when viewing the log and does not transmit phone identifiers to the worker or app. A match is neither proof of who drove nor an automatic test-drive record.

## Presence and devices

This optional admin tab reads the current state of selected UniFi trackers. UniFi credentials stay in Home Assistant.

1. Add [UniFi Network](https://www.home-assistant.io/integrations/unifi/) to Home Assistant with a dedicated local read-only account. Use a trusted certificate. Review which clients HA discovers, enables and retains.
2. Enable the intended phone's device tracker. Verify its network-specific address. A rotating address can break the association.
3. In **MechMind Admin → Presence & devices**, add a tracker and an alias. An own plate is optional. This reference does not change the vehicle register or its export rules.
4. Save, then use **Map to area** when the phone is connected. Confirm the AP in UniFi before naming its area. Multiple APs may share an area. An unmapped AP, unavailable tracker or missing AP attribute must not be interpreted as a known location.
5. The simulator uses synthetic sequences and the saved time window (default five minutes). Try a drive with and without a matching technician, or exceed the window.

The alias, tracker ID, optional plate, AP mapping and time window stay in a private local HA store. Standard HA history, backups and UniFi retention apply separately. No presence data goes to the AI worker or MechMind App. Wi-Fi can lag, roam or remain connected in a nearby room. This version does not identify a driver, automatically infer live test drives, update tickets or start a time clock.

## Doors and cameras in 0.10.0

Configure one primary track source per door and up to 20 cameras total in gate mode. A late track that starts just beyond the line stays local for review. A matching moving vehicle on the correct side of the same doorway can confirm it. The optional [contact blueprint](examples/door_contact.yaml) supplies context only. Each saved door includes eight isolated simulations. Only the first door uses Ollama and optional CRM delivery. Additional doors use Frigate locally. See [setup and limits](VERKSTAD.md).

## Workshop setup

Open **MechMind · Admin → Connections** to configure Frigate API and browser URLs, an optional Docker network, local Ollama, MQTT host, port, TLS and prefix, plus local storage or a mounted NAS share. Generate Compose and deploy the worker separately. The HA broker connection and Docker credentials remain separate. The [workshop guide](VERKSTAD.md) covers prerequisites and the optional relay.

A worker can review discarded tracks, filter workshop vehicles, distinguish missing media and store one thumbnail per passage when available. The optional NAS mirror groups JSON and thumbnails by plate and follows log retention. The operational database stays local. No installation profile, credentials, footage or customer lists are required in Git.

## Languages

**Admin → Settings** follows the Home Assistant language by default. Choose a language per HA user and browser, then reload other open tabs. English is the fallback. The supported locales are en, sv, de, fr, it, nl, fi, nb (Norwegian Bokmål) and da. Native integration strings live in `translations/`. The custom panels load local JSON from `frontend/translations/`. Run `python3 -m unittest discover -s tests` with Node installed to check both catalogs and legacy records.

AI description language is a separate site policy for future analyses. Language selection leaves historical text, site names and plate rules intact. Use the same persistent worker volume when upgrading. The worker reads legacy Swedish records. Check custom consumers before enabling the updated worker. New result and test messages use schema version 4 and `vehicle.make`, `model`, `color`, `kind`, `description` and `description_language`.

## Admin tabs

Open **MechMind · Admin** for Flöden (map and drafts), Simulator (existing demo sessions only) and Regler (local verification policy). Switching tabs preserves drafts. The simulator still uses its own synthetic scenario formats. Use the preview under Regler for international plate validation.

## Admin rules

**MechMind · Admin → Regler** lets an HA administrator preview and save plate formats, minimum scores, AI consensus, duplicate windows, reminders and manual review policy for the optional local worker. Update both components to 0.10.0. Restrict publish access to the rules topic to Home Assistant at the broker before use. See [policy setup](VERKSTAD.md#regler-för-passager).

## Local verification pilot

The optional worker now persists finished tracks before analysis, checks direction and plate evidence, accepts corroboration from selected LPR cameras, and serves a local review queue. Compare the first machine reading with manual references by day. An optional HA blueprint can forward selected metadata and corrections to an independently configured endpoint. App sync defaults to off. No actuator commands. See [daily checks](VERKSTAD.md#verifiering).

## Optional workshop panel

[Installationsguide för företagsmallen](VERKSTAD.md). **MechMind · Verkstad** is an admin-only setup and vehicle panel for one workshop per broker. The integration ships with no site profile. Generate a local Compose file, supply MQTT credentials on the Docker host and deploy the worker separately. It supports plate and location corrections, reminders without dropping active visits, media review and optional local Ollama analysis. Keep the generated stack and backups private. The existing flow editor and simulator remain independent. Storage and MQTT details below for the original integration modes do not describe the optional worker.

## Visual site editor

Open **MechMind · Admin → Flöden** in the Home Assistant sidebar as an administrator. Choose a simulator or MQTT site. Drag locations on the schematic, assign Frigate zones and draw directed routes with travel times. The editor runs locally. **Provkör** checks the draft against the editable test sequence without publishing any events. Saving reloads that site and resets its positions. A new MQTT site only starts listening after its first map save. Existing sites keep their current settings.

## Vehicle dashboard

[Dashboard YAML](examples/dashboards/vehicles.yaml) · [Seven-car simulation](examples/dashboards/seven-cars.yaml) · [Installationsguide](STARTA.md#fordonsöversikt-i-home-assistant)

The optional native HA dashboard groups synthetic cars by last accepted position. Create a blank dashboard before copying the YAML. The sample layout includes 15 observations and seven fictional plates. Select **Egen sekvens** and press **Kör alla** to see four cars in the yard, two at bay entrance 1 and one at bay entrance 2. This example uses the simulator's attributes only. Live sites do not publish plate lists to this dashboard.

## Multi-camera pilot

Choose **Flow simulator** when adding the integration. On its device page select a scenario, then run all steps or advance one observation at a time. This mode emits only synthetic `mechmind_live_test_flow` events. It has no MQTT subscriptions and sends no device commands. The first sighting establishes a position. A legal movement increments the confirmed counter. Another camera at the same destination adds evidence. A forbidden jump leaves the last position intact.

**Site** accepts Frigate MQTT data and uses one subscription per topic for the entire site. Configure camera tags, camera-zone bindings, location areas, confirmation thresholds and directed routes in the visual editor. A valid plate is required for every participating track. Missing LPR or ambiguous zones can lead to missing observations. Test with an isolated prefix first. Counters and positions are volatile. See [the configuration guide](STARTA.md) for a complete example.

## Try it without hardware

Run from the repository root with Python 3.11 or later. These commands use only the standard library.

```sh
python3 examples/replay.py
python3 -m unittest discover -s tests -v
```

The two simulated tracks produce one `in` and one `out` for ABC123. In VS Code, choose **Terminal → Run Task** and select **MechMind Live · Demo** or **MechMind Live · Test**.

## Install the single-camera mode on a test system

1. Target Home Assistant 2026.8.2+ with its MQTT integration connected to the same broker as Frigate. Verify that LPR works in Frigate and that one camera reports both zones for the same object ID. A dedicated LPR-only camera may lack the zone updates.
2. Copy the folder [custom_components/mechmind_live](custom_components/mechmind_live) to `<config>/custom_components/mechmind_live` on your test Home Assistant host. Restart that instance.
3. In **Settings → Devices & services → Add integration**, search for **MechMind Live**. Choose the single-camera option. Enter the Frigate MQTT prefix, camera name and two distinct zone names. Use the exact configured names. Setup checks syntax only.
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
- The standalone tracker does not include the optional worker or app relay. Keep access decisions independent of camera observations.
- Raw Frigate MQTT messages can contain plates. Home Assistant, the broker and automation traces have their own storage settings. Leave the optional plate field off unless needed. The sensor never displays it.
- Use only synthetic data in issues and pull requests. Keep camera credentials, configuration backups and real recordings outside this repository.

## Single-camera MQTT simulation

Use the [Swedish test procedure](STARTA.md#simulera-utan-trafik-vid-grinden) and [Home Assistant script](examples/simulate.yaml) with the dedicated prefix `mechmind_test/pilot01`, camera `demo_gate` and the default zones. Prefixes starting with the segment `mechmind_test` emit only `mechmind_live_test_passage` with `simulated: true` and use a separate TEST sensor. Review wildcard MQTT subscriptions before running the script. Never route synthetic traffic to access controls.

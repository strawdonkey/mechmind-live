# MechMind Live installation guide

**Home Assistant workshop pilot · 0.12.0 · English**

Start with one camera and one door. The first milestone is a vehicle entering and leaving the workshop, with one entry and one exit in the Home Assistant vehicle log. Add local AI after this works. You can complete the installation without a MechMind App account.

Already running Frigate and MQTT? Check that a vehicle produces an MQTT event and a playable recording, then go to [Install MechMind Live](#3-install-mechmind-live).

## What runs where

| Location in the reference setup | Software | Purpose |
| --- | --- | --- |
| Workshop entrance | IP camera with RTSP | Sends video to Frigate |
| Home Assistant host | Home Assistant, MQTT integration, Mosquitto broker | Runs the panels, connects to MQTT and routes messages |
| Linux server | Docker Engine, Compose, Frigate | Tracks cars, reads plates and stores recordings |
| Same Linux server | MechMind Live worker in a separate Compose stack | Evaluates movement, checks media and maintains the vehicle log |
| Optional on Linux | Portainer, Ollama | Portainer manages Docker stacks. Ollama analyses selected images |
| Optional network storage | Mounted NAS share | Mirrors thumbnails and JSON records |

The two hosts can be separate machines. The example uses a shared private Docker network for Frigate and the worker. Portainer is a management interface. It does not process camera traffic.

```mermaid
flowchart LR
    C[IP camera] -->|RTSP| F[Frigate]
    F -->|Vehicle events| B[MQTT broker]
    B -->|Tracks and plates| W[MechMind Live worker]
    F -->|Frames and clips| W
    W <-->|Selected images and results| O[Optional local Ollama]
    W -->|Log and status| B
    B <-->|Updates and commands| H[Home Assistant]
    W -->|Database and thumbnails| V[(Docker volume)]
```

**Pilot limits.** Use one workshop per MQTT broker and one active worker for that workshop. Gate mode supports up to 20 cameras across the configured doors. Only the first door uses Ollama and optional MechMind App delivery in this version. The simulator has its own data.

## 1. Prepare Home Assistant and MQTT

1. Install [Home Assistant](https://www.home-assistant.io/installation/) or use an existing installation. Check the time zone, synchronise both hosts' clocks and give the servers stable local addresses.
2. On Home Assistant OS, install the Mosquitto broker app or use an existing broker. Under **Settings → Devices & services**, connect the [MQTT integration](https://www.home-assistant.io/integrations/mqtt/) to that broker.
3. Create separate MQTT accounts for Frigate and the worker. Use broker permissions to restrict who can publish commands. Keep passwords in the local deployment.
4. Use the same broker for Home Assistant, Frigate and the worker. The worker needs an address reachable from Docker. A name that only resolves inside Home Assistant may fail there.

## 2. Prepare Frigate

Install [Docker Engine and Compose](https://docs.docker.com/engine/install/ubuntu/) on the Linux server. Follow [Frigate's setup guide](https://docs.frigate.video/guides/getting_started/) for the camera stream and persistent storage.

- Enable MQTT in Frigate and record the topic prefix, such as `frigate`.
- Track `car`. Enable [license plate recognition](https://docs.frigate.video/configuration/license_plate_recognition/) for automatic plate readings.
- Create two distinct [zones](https://docs.frigate.video/configuration/zones/) at the entrance. Write down their exact IDs and the **detection** width and height. These can differ from the recording resolution.
- Enable recording for the camera, assign the recording stream and set a [retention policy](https://docs.frigate.video/configuration/record/). Enable snapshots for still images. Check available disk space.

**Check before continuing.** In Home Assistant's MQTT integration, listen to `frigate/events` while a vehicle passes. Replace `frigate` with your prefix. Check the camera ID, the `car` label and the track. Plate updates may also arrive on `frigate/tracked_object_update`. Open the same time in Frigate and play the recording.

## 3. Install MechMind Live

1. On the [pilot branch](https://github.com/strawdonkey/mechmind-live/tree/pilot/workshop-0.4.0), select **Code → Download ZIP** and extract it. Update the integration and worker from the same commit.
2. Copy the complete [mechmind_live folder](custom_components/mechmind_live/) into the Home Assistant configuration directory. The final path should be `/config/custom_components/mechmind_live/manifest.json`. Check that `worker.txt` is next to it.
3. Restart Home Assistant. Open **Settings → Devices & services → Add integration → MechMind Live**. On a new installation, select **Flow simulator · 9 test cameras** to load the panels and try sample data.
4. Sign in as a Home Assistant administrator. Open **MechMind · Verkstad** in the sidebar. This is the workshop panel, even with the interface set to English. Use **MechMind · Admin → Settings** to choose a language.

**Using an existing pilot installation?** A custom dashboard may have different labels and an existing worker. Identify its stack and data volume before making changes. Do not deploy a second worker alongside it.

The simulator can validate a route without real traffic. Its map does not configure the live worker or change Frigate's zones.

## 4. Configure one door

On a new installation, **Configure workshop** opens automatically. If you see the vehicle log, select **Settings**. Replace these examples with your own values. The worker requires both zone IDs even when you select gate mode.

| Field | Example | What to check |
| --- | --- | --- |
| Site and camera ID | `Demo Workshop`, `door_main` | Use the camera ID from Frigate |
| Outside zone / inside zone | `driveway` / `workbay` | Outside followed by inside means entry |
| Detection size | `1280 × 720` | Match Frigate's detection stream |
| Passage detection | **Gate line and motion** | Select **Zones only** if zone order alone should decide |
| Inbound motion | **L → R** | Choose the direction seen by this camera |
| MQTT host / port / Frigate MQTT | `broker.lan` / `1883` / `frigate` | Match the broker's listener, TLS setting and Frigate prefix |
| Frigate API | `http://frigate:5000` | Worker-facing service on a private Docker network |
| Frigate URL | `https://video.lan:8971` | Address staff can open and sign in to |
| Frigate Docker network | `camera_net` | Exact name of an existing network shared with Frigate |
| Log retention / reminder | 7 days / 48 hours | Example values. A reminder does not check out a vehicle |

Enter service addresses without credentials, paths or an `/api` suffix. The worker adds the API path. Frigate's [internal port 5000](https://docs.frigate.video/frigate/installation/) is unauthenticated. Keep it private. When Frigate runs on another host, leave the Docker network field empty and provide an internal address reachable only over a protected connection. A Docker service name such as `frigate` normally works only on its shared network.

For a quick network check, open **Portainer → Networks** or run `docker network ls`. Use the actual network name, including any Compose project prefix.

Start with **Local** storage, thumbnails enabled, Ollama off and app delivery off. Choose **Save and generate installer → Download compose.yaml**. The generated file contains your private workshop profile. Keep it out of public repositories.

## 5. Deploy the worker

Choose one method. Saving the form in Home Assistant generates the installer. Deployment happens on the Docker host.

**With Portainer**

1. [Install Portainer](https://docs.portainer.io/start/install-ce/server/docker/linux) if needed. Open the Docker environment that runs Frigate.
2. Choose **Stacks → Add stack → Upload** and [upload the generated file](https://docs.portainer.io/user/docker/stacks/add). Name the stack `mechmind-live`.
3. Add `MM_MQTT_USER` and `MM_MQTT_PASSWORD` under environment variables using the worker's broker account. Select **Deploy the stack**.

**With Docker Compose**

In the folder containing the downloaded file, supply the same two variables through your deployment environment or a private, access-restricted `.env` file. Run the following commands.

```bash
docker compose -p mechmind-live config --quiet
docker compose -p mechmind-live up -d
docker compose -p mechmind-live ps -a
docker compose -p mechmind-live logs --tail=40 worker
```

The `storage` helper should exit with code 0. The `worker` should stay running. Both use the Frigate container image as a Python runtime. They do not start a second recorder. Look for `OK Frigate + MQTT` in the worker log.

Return to the workshop form and choose **Test deployed profile**. Check MQTT, storage and Frigate separately. An online worker alone does not prove that the camera has usable video.

## 6. Verify a real passage

In **MechMind · Admin → Doors & cameras**, set the door line across the actual threshold and restrict its width to the opening. Use **Rules** to select plate formats and review thresholds. Start with app delivery and physical door automations disabled.

| Test | Expected result |
| --- | --- |
| Drive in, then continue across the workshop | One entry for the same continuous track |
| Park in view or move only sideways inside | No new entry from that movement alone |
| Drive back out | One exit |
| A moving car appears late inside the door | With late detection enabled, a qualifying track may appear for review. Strict mode requires a crossing |
| A qualifying car has no readable plate | Inspect the log and **Filtered out**. Missing identification and rejected movement are different outcomes |

Open **Vehicle log** and click a thumbnail. Check direction, plate source, description source and video. **Test latest vehicle clip** uses an existing completed clip and marks its result as a test. It does not verify a live crossing.

### Review and delivery

The app relay is optional and disabled by default. [Set up the relay](VERKSTAD.md#valfri-mechmind-app) before enabling it. An operator can recover a missed entry locally under **Filtered out**. In the vehicle log, choose **Review** on a pending row, check the plate and select the direction. Confirming an entry or exit with app sync enabled can queue delivery for an eligible primary-camera event less than 24 hours old. Moving a vehicle on the location board alone does not approve delivery. Own vehicles and duplicates remain excluded. Updates use the original event ID.

A successful HTTP response indicates API acceptance. Check the recipient log by plate, time, camera and direction when validating a new installation. A missing receipt is an uncertain outcome. Avoid resending blindly. Upgrading does not automatically export older records.

## 7. Add local AI when ready

1. [Install Ollama](https://docs.ollama.com/linux) and download a vision model. The reference setup uses [Qwen3-VL 8B Instruct](https://ollama.com/library/qwen3-vl:8b-instruct).

   ```bash
   ollama pull qwen3-vl:8b-instruct
   ollama list
   ```

2. Make the service reachable from the worker on a private interface. Inside a container, `localhost` points to that container. For local-only inference, follow [Ollama's configuration guide](https://docs.ollama.com/faq) for `OLLAMA_HOST` and `OLLAMA_NO_CLOUD=1`. Limit network access to trusted clients.
3. Enable **Use local Ollama analysis**. Enter a reachable URL such as `http://ai.lan:11434`, the exact installed model tag and image retention in days. Image retention cannot exceed log retention. Set a positive value to review retained analysis images.
4. Generate a new installer and **update the existing stack**. Run **Test deployed profile** again. The vision test asks the model to identify a synthetic red image. Then test a real completed clip and inspect its images and OCR results.

The worker sends selected frames to Ollama. A successful Frigate plate reading can still trigger a description and a second reading. Treat an AI-only number as a suggestion until verified.

## Troubleshooting and upgrades

| Symptom | First check |
| --- | --- |
| Worker online, no vehicles | Check the MQTT prefix, camera ID, recent `car` events and **Admin → Filtered out**. Inspect the first saved point against the door line |
| Profile mismatch | Deploy the latest generated file to the existing stack. Each profile save creates a new revision |
| Clip link returns 404 | Open the log thumbnail. The worker can try the same camera's timeline. New passages are checked around 15, 45 and 120 seconds after the event ends |
| No historical video | A past successful check proves video existed. A 404 alone cannot tell you whether it was deleted or never recorded |
| No AI result | Check the model tag, worker-to-Ollama connectivity, the vision test and whether the passage had usable frames |

Before upgrading, back up Home Assistant, Frigate's configuration and the worker's `logdata` volume separately. Keep the stack name and volume. Update the integration, restart Home Assistant, regenerate the installer and redeploy the same worker. Verify one older record and one new passage. The optional NAS mirror does not replace the database backup or extend Frigate's video retention.

Further reading in Swedish — [Workshop settings, NAS and optional app delivery](VERKSTAD.md) · [Simulator and site editor](STARTA.md) · [Optional system monitoring](NATVERKSOVERVAKNING.md).

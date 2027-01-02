# MechMind Live – AI-server och Home Assistant · Systemövervakning

Detta är ett valfritt komplement till v0.10.0. Fordonsloggen, Frigate, LPR och AI-workern ändras inte.

## Avsedda mätvärden

| Dator | Mätvärden | Datakälla |
| --- | --- | --- |
| AI-server | Nätverk mottagning/sändning i Mbit/s och ackumulerad trafik i GiB **per fysiskt kort** | `tools/ai_network_monitor.py` på Ubuntu-värden |
| Home Assistant-värd | CPU %, RAM %, nätverk mottagning/sändning per gränssnitt | Home Assistant-integration **Systemövervakning** |

Obs: Mbit/s är **aktuell trafik**, inte resultat från Bredbandskollen. Gränssnitt utan trafik visar nära 0 Mbit/s även med fullt fungerande bredband.

## 1. Home Assistant-datorn

Gå till **Inställningar → Enheter och tjänster → Lägg till integration → Systemövervakning**. Välj CPU-användning, minnesanvändning samt nätverksdata för rätt fysiskt nätverksgränssnitt.

Systemövervakning på Home Assistant OS/Container kan bero på vad själva HA-miljön får se. Kontrollera att gränssnittet och mätvärdena gäller **värddatorn**, inte en isolerad container. Home Assistant-version och installationsmetod kan påverka vad som exponeras.

Sök under **Utvecklarverktyg → Tillstånd** efter sensorer för processoranvändning, minnesanvändning och nätverk (received/sent). Använd de **faktiska entitets-ID:n** i den befintliga MechMind Live-kontrollpanelens redigering. Några lokala entitets-ID:n eller MAC-adresser hårdkodas inte i Git.

Om endast nätverksräknare i GiB/byte finns och du vill visa Mbit/s, skapa en **Derivata**-hjälpare från trafikmängden eller använd nätverkssensorerna för bytes/sekund om din HA-version tillhandahåller dem; konvertera bytes/s till Mbit/s med faktor 8/1 000 000. En derivata från GiB/h måste först omräknas till bytes/s.

## 2. AI-serverns två fysiska nätverkskort

Installera Python-miljön på AI-servern och kontrollera att Mosquitto är nåbar från servern. Använd ett **eget MQTT-konto** med begränsad rätt att publicera under `mechmind/live/telemetry/ai/#` och `homeassistant/sensor/mechmind_ai_server_#`. Lagra inte MQTT-lösenord i Git eller ett publikt skript.

```bash
cd /sokvag/till/mechmind-live
python3 -m venv .venv-telemetry
.venv-telemetry/bin/pip install paho-mqtt
mkdir -p "$HOME/.config/mechmind-live"
chmod 700 "$HOME/.config/mechmind-live"
# Lägg lösenordet manuellt i en fil som bara mechmind kan läsa.
# Skriv inte in det på kommandoraden eller i git.
chmod 600 "$HOME/.config/mechmind-live/mqtt-password"
export MM_MQTT_HOST="DIN_MQTT_VARD"
export MM_MQTT_USERNAME="DITT_MQTT_KONTO"
export MM_MQTT_PASSWORD_FILE="$HOME/.config/mechmind-live/mqtt-password"
.venv-telemetry/bin/python tools/ai_network_monitor.py --interface eno1 --interface eno2
```

Byt ut platshållarna mot respektive verkstads egna konfiguration. Från AI-servern är `DIN_MQTT_VARD` adressen till Mosquitto-brokern, inte automatiskt Frigate-webbgränssnittets adress. Konfigurera TLS med `--mqtt-tls` om brokern kräver det.

Insamlingen sker var 15:e sekund. Den publicerar fyra auto-upptäckta HA-sensorer per kort:
- `eno1 Hämtning` / `eno1 Sändning` (Mbit/s)
- `eno1 Mottaget sedan start` / `eno1 Skickat sedan start` (GiB)
- motsvarande fyra för `eno2`.

Använd namnen endast som exempel: verkstäder kan ha andra fysiska kort eller fler gränssnitt. Visning i MechMind Live görs via Home Assistants dashboard/redigering efter att sensorerna dykt upp.

När resultatet verifierats, kör övervakaren som en separat systemd-tjänst med EnvironmentFile (root-skyddad) och Restart=on-failure. **Starta inte som root**. Ange hela sökvägen till Python-miljön och skriptet. Lägg MQTT-hemligheter i skyddade lokala filer utanför Git. Ingen tjänst installeras automatiskt av repository-ändringen.

## 3. Kontrollera att värdena stämmer

1. Kontrollera AI-serverns gränssnitt: `ip -br addr`, `ip route get 1.1.1.1`.
2. På AI-servern: `cat /proc/net/dev`; starta en filöverföring. Endast kortet som faktiskt bär trafiken ska visa tydlig ökning.
3. I HA **Utvecklarverktyg → Tillstånd**: hitta `MechMind AI-server` och sensorernas tillstånd. Värden uppdateras normalt var 15:e sekund.
4. Kontrollera HA-datorns CPU/RAM genom en separat inbyggd systemövervakningssensor, inte via AI-serverns data.
5. Vid frånkoppling ska AI-tjänstens sensorer bli `Ej tillgänglig`, inte visa sista värdet som aktuellt.

Ingen automatisk internet-speedtest körs. Mätvärdena ska inte sammanblandas med abonnemangshastighet eller LAN-länkhastighet.

## Kända avgränsningar

Det här tillägget skapar MQTT-källan för AI-serverns fysiska nätverkskort och testfall. Det **ändrar inte automatiskt** den lokalt redigerade MechMind Live-översiktspanelen på Home Assistant och installerar inte Systemövervakning. Dessa steg kräver åtkomst till HA-admin och AI-serverns shell eller Work-läge. Ändra inte befintlig fordonslogg eller lokal worker-stack för att installera nätverkstelemetrin.

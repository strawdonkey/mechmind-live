# Testa MechMind Live

## Öppna projektet på Linux via VS Code

Anslut till utvecklingsservern med **Remote-SSH** i VS Code. Kör följande i det anslutna fönstrets terminal från den katalog där du vill lägga projektet.

```sh
git clone https://github.com/strawdonkey/mechmind-live.git
cd mechmind-live
python3 examples/replay.py
python3 -m unittest discover -s tests -v
```

Öppna mappen `mechmind-live` i VS Code. Demot ska visa ABC123 en gång in och en gång ut. Testerna kräver Python 3.11 eller senare. Inget skickas till kameror eller andra tjänster.

## Kontrollera MQTT innan installation

1. Lyssna på `frigate/events` och `frigate/tracked_object_update` i Home Assistants MQTT-integration. Byt ut `frigate` om du använder eget prefix.
2. Följ ett fordon genom två åtskilda zoner i samma kamera. Kontrollera att `after.id` är oförändrat och att `after.current_zones` ändras mellan bilderna.
3. Kontrollera att skylten finns på objektet eller i ett meddelande av typen `lpr` med samma id. Två olika id:n går inte att kombinera i den här versionen.

## Installera på en testinstans av Home Assistant

Kopiera hela `custom_components/mechmind_live` till motsvarande sökväg i Home Assistants konfigurationsmapp. Starta om testinstansen. Lägg till **MechMind Live** via **Inställningar → Enheter och tjänster**. Ange de verkliga namnen från Frigate.

| Inställning | Exempel |
| --- | --- |
| MQTT-prefix | frigate |
| Kamera | gate |
| Yttre zon | gate_outside |
| Inre zon | gate_inside |
| Inkludera registreringsnummer | Av |

Öppna **Utvecklarverktyg → Händelser** och lyssna på `mechmind_live_passage`. Sensorn visar senast registrerad riktning. Räknarna börjar om vid omladdning.

## Godkännandetest

| Test | Förväntat resultat |
| --- | --- |
| Yttre zon följd av inre, giltig skylt | En händelse med in |
| Inre zon följd av yttre, nytt spår-id | En händelse med out |
| Bilen stannar i samma zon | Ingen passage |
| Extra skyltuppdatering efter passage med samma id inom fem minuter | Ingen extra passage så länge spåret finns i minnet |
| Inget giltigt regnummer | Ingen passage |
| Registreringsnummer avstängt | Fältet plate saknas i HA-händelsen |

Använd endast för observation. Kontrollera lagring och åtkomst i MQTT, Frigate och Home Assistant innan riktiga fordon används. Dela bara fingerade testdata i GitHub-ärenden.

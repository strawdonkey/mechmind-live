# MechMind Live MCP • Verkstadsdagbok

Separat lokal stdio-komponent för MechMind Live 0.27.0 på Ubuntu med systemd.
Odysseus behöver Python-miljön /ai/odysseus-native/venv med MCP SDK 1.x och användare/grupp odysseus.
Köraren mechmind-live-ai ska ha Docker-volymen /store. Ingen HA-token, nätverksport eller ändring av HA, MQTT, Frigate eller befintlig databas krävs.

## Installation från en granskad utcheckning

Kör i denna katalog på AI-servern.

    sudo bash install.sh

Installationen avbryts om målfilerna redan finns. En separat begränsad systemd-tjänst läser vehicles/places.db skrivskyddat (SQLite mode=ro, query_only, skrivskyddad montering). Varje minut ersätts en minneslagrad kopia med tider, riktningar och markeringar för manuell granskning och möjliga dubletter. Inga skyltar, personer, bilder, fritext eller händelse-ID skickas till modellen. Odysseus får bara läsrätt till denna kopia genom gruppen odysseus. Andra verktyg i klienten har sina egna behörigheter. Använd en lokal modell och stäng av onödiga verktyg. Svar kan finnas kvar i chatthistoriken.

## Odysseus

Settings → Integrations → MCP Server. Välj stdio. Lämna Env tomt.

- Name — mechmind_live
- Command — /ai/odysseus-native/venv/bin/python
- Args — `["-I","/opt/mechmind-mcp/server.py"]`

Välj endast workshop_diary för testet. Anropa först utan argument och sedan med day i format YYYY-MM-DD. Verktyget läser de senaste sju kalenderdagarna inklusive dagens pågående dygn i Europe/Stockholm. Senaste 24 timmarna räknas separat. Äldre kopior än tre minuter ger fel. Kontrollera även att källan faktiskt är i drift. Noll passager bevisar inte att verkstaden var tom.

Beräkningen följer verifierarens dagstatistik för in och ut inklusive rättelser och manuellt godkända sena passager. Tester tas bort. Alla riktade passager är inte säkerställda fordon. Möjliga dubletter ingår och markeras. Tidslinjen visar högst 100 passager och anger utelämnat antal. Källan är verified, inte alla kameror eller HA-sensorer. Lokala lagringsregler kan begränsa täckningen.

## Kontroll och återställning

    systemctl status mechmind-diary.timer --no-pager
    sudo journalctl -u mechmind-diary.service -n 15 --no-pager
    sudo -u odysseus -H /ai/odysseus-native/venv/bin/python -I /opt/mechmind-mcp/check.py

Ta först bort anslutningen mechmind_live i Odysseus. Kör sedan följande för att avinstallera endast denna komponent.

    sudo systemctl disable --now mechmind-diary.timer
    sudo systemctl stop mechmind-diary.service
    sudo rm -f /etc/systemd/system/mechmind-diary.{timer,service} /opt/mechmind-mcp/{server,diary,check}.py /run/mechmind-mcp/passages.json
    sudo rmdir /opt/mechmind-mcp /run/mechmind-mcp
    sudo systemctl daemon-reload

För utveckling kör `python -m unittest -v` och `python smoke_test.py` i katalogen med MCP SDK installerat. Det andra testet använder syntetiska data.

### Automatisk tidslinje

Utan argument returneras även senaste_aktiva_dag och motsvarande tidslinje från samma ögonblicksbild. Om hela veckan är tom är datumet null och tidslinje saknas. Jämför med **Verifiering** för respektive datum i MechMind Live. Den separata sjudagarstabellen kan ha andra antal. Blanda inte dessa mätserier.

För uppdatering från add09c7, kör från denna katalog som vanlig användare. Befintliga filer sparas för återställning.

    bash update.sh

Återanslut MCP-klienten så att Python-processen läser den nya versionen.

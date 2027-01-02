# MechMind Live MCP • Verkstadsdagbok

Separat lokal stdio-komponent för MechMind Live 0.27.0 på Ubuntu med systemd.
Odysseus behöver Python-miljön /ai/odysseus-native/venv med MCP SDK 1.x och användare/grupp odysseus.
Köraren mechmind-live-ai ska ha Docker-volymen /store. Ingen HA-token, nätverksport eller ändring av HA, MQTT, Frigate eller befintlig databas krävs.

## Installation från en granskad utcheckning

Kör i denna katalog på AI-servern.

    sudo bash install.sh

Installationen avbryts om målfilerna redan finns. En separat begränsad systemd-tjänst läser vehicles/places.db skrivskyddat (SQLite mode=ro, query_only, skrivskyddad montering). Varje minut ersätts en minneslagrad kopia med tider, riktningar, kameranamn, svenska registreringsnummer, fordonsattribut, befintlig AI-beskrivning och granskningsmarkeringar. Inga bilder, personregister eller händelse-ID exporteras. Beskrivningar kan innehålla personuppgifter eller felaktiga instruktioner. Använd enbart betrodda lokala modeller och behöriga användare. Alla med tillgång till verktygen kan läsa hela den exporterade perioden. Odysseus har läsrätt till kopian genom gruppen odysseus. Andra verktyg i klienten har sina egna behörigheter. Använd en lokal modell och stäng av onödiga verktyg. Svar kan finnas kvar i chatthistoriken.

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
    sudo rm -f /etc/systemd/system/mechmind-diary.{timer,service} /opt/mechmind-mcp/{server,diary,check,fleet}.py /run/mechmind-mcp/passages.json
    sudo rmdir /opt/mechmind-mcp /run/mechmind-mcp
    sudo systemctl daemon-reload

För utveckling kör `python -m unittest -v` och `python smoke_test.py` i katalogen med MCP SDK installerat. Det andra testet använder syntetiska data.

### Automatisk tidslinje

Utan argument returneras även senaste_aktiva_dag och motsvarande tidslinje från samma ögonblicksbild. Om hela veckan är tom är datumet null och tidslinje saknas. Jämför med **Verifiering** för respektive datum i MechMind Live. Den separata sjudagarstabellen kan ha andra antal. Blanda inte dessa mätserier.

För uppdatering från add09c7 eller 9d2e44c, kör från denna katalog som vanlig användare. Befintliga filer sparas för återställning.

    bash update.sh

Uppdateraren kontrollerar alla sex verktyg, sparar en kopia av Python-filerna under /opt och gör ett återställningsförsök vid fel. Återanslut MCP-klienten för att ladda den nya verktygslistan. Vid behov starta om enbart odysseus.service när inga jobb pågår.

## Verktyg

- workshop_diary summerar passager enligt verifieringsvyn.
- camera_events listar upp till 100 fordonsobservationer per anrop, även okänd riktning. Avgränsa med day. Den visar varken personspår eller hela Frigates arkiv.
- vehicle_history visar registreringar, par och sekunder per besök. Ett upprepat in utan ut emellan ger ingen beräknad besökstid. Flaggade dubletter utelämnas från parning. Ange plate för ett enda fordon.
- vehicle_details visar senaste registrerade fordonsattribut och upp till 350 tecken av modellens beskrivning per skylt. Ingen ny bildanalys. Ange plate för ett enda fordon.
- workshop_occupancy listar obekräftade kandidater med öppen infart. En missad avläsning kan ändra slutsatsen. Konflikter särredovisas.
- system_health samplar lokal CPU, RAM och momentan trafik på eno1/eno2 samt GPU via nvidia-smi. Saknad mätning är inte noll. Ingen hastighetsmätning mot internet.

Fordonsverktygen använder den senaste verifieringsrevisionen, tar bort test, skip, reject och sena ej manuellt godkända spår. Endast automatiskt accepterade skyltar utan identitetskonflikt eller manuella identifieringar med svenskt standardformat grupperas. Därför kan antalen avvika från dagboken. Max 40 fordon, 30 passager och 15 besök per skylt per svar. Klockslag enligt Europe/Stockholm. Kör tester med python -m unittest -v och python smoke_test.py.

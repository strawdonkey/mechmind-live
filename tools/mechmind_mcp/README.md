# MechMind Live MCP • Verkstadsdagbok

Separat lokal stdio-komponent för MechMind Live 0.27.0 på Ubuntu med systemd.
Odysseus behöver Python-miljön /ai/odysseus-native/venv med MCP SDK 1.x och användare/grupp odysseus.
Köraren mechmind-live-ai ska ha Docker-volymen /store. Ingen HA-token, nätverksport eller ändring av HA, MQTT, Frigate eller befintlig databas krävs.

## Installation från en granskad utcheckning

Kör i denna katalog på AI-servern.

    sudo bash install.sh

Installationen avbryts om målfilerna redan finns. En separat begränsad systemd-tjänst läser vehicles/places.db skrivskyddat (SQLite mode=ro, query_only, skrivskyddad montering). Varje minut ersätts en minneslagrad kopia med tider, riktningar, kameranamn, svenska registreringsnummer, fordonsattribut, befintlig AI-beskrivning och granskningsmarkeringar. Bildåtkomst beskrivs nedan. Personregister exporteras inte. Beskrivningar kan innehålla personuppgifter eller felaktiga instruktioner. Använd enbart betrodda lokala modeller och behöriga användare. Alla med tillgång till verktygen kan läsa hela den exporterade perioden. Odysseus har läsrätt till kopian genom gruppen odysseus. Andra verktyg i klienten har sina egna behörigheter. Använd en lokal modell och stäng av onödiga verktyg. Svar kan finnas kvar i chatthistoriken.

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
    sudo rm -f /etc/systemd/system/mechmind-diary.{timer,service} /opt/mechmind-mcp/{server,diary,check,fleet,vision,probe}.py /opt/mechmind-mcp/frigate.host /run/mechmind-mcp/passages.json
    sudo find /run/mechmind-mcp/images -maxdepth 1 -name "*.json" -delete
    sudo rmdir /run/mechmind-mcp/images
    sudo rmdir /opt/mechmind-mcp /run/mechmind-mcp
    sudo systemctl daemon-reload

För utveckling kör `python -m unittest -v` och `python smoke_test.py` i katalogen med MCP SDK installerat. Det andra testet använder syntetiska data.

### Automatisk tidslinje

Utan argument returneras även senaste_aktiva_dag och motsvarande tidslinje från samma ögonblicksbild. Om hela veckan är tom är datumet null och tidslinje saknas. Jämför med **Verifiering** för respektive datum i MechMind Live. Den separata sjudagarstabellen kan ha andra antal. Blanda inte dessa mätserier.

För uppdatering från add09c7 eller 9d2e44c, kör från denna katalog som vanlig användare. Befintliga filer sparas för återställning.

    bash update.sh

Uppdateraren kontrollerar verktygslistan och sex textverktyg, sparar en kopia av Python-filerna under /opt och gör ett återställningsförsök vid fel. Återanslut MCP-klienten för att ladda den nya verktygslistan. Vid behov starta om enbart odysseus.service när inga jobb pågår.

## Verktyg

- workshop_diary summerar passager enligt verifieringsvyn.
- camera_events listar upp till 100 fordonsobservationer per anrop, även okänd riktning. Avgränsa med day. Den visar varken personspår eller hela Frigates arkiv.
- vehicle_history visar registreringar, par och sekunder per besök. Ett upprepat in utan ut emellan ger ingen beräknad besökstid. Flaggade dubletter utelämnas från parning. Ange plate för ett enda fordon.
- vehicle_details visar senaste registrerade fordonsattribut och upp till 350 tecken av modellens beskrivning per skylt. Ingen ny bildanalys. Ange plate för ett enda fordon.
- workshop_occupancy listar obekräftade kandidater med öppen infart. En missad avläsning kan ändra slutsatsen. Konflikter särredovisas.
- system_health samplar lokal CPU, RAM och momentan trafik på eno1/eno2 samt GPU via nvidia-smi. Saknad mätning är inte noll. Ingen hastighetsmätning mot internet.

Fordonsverktygen använder den senaste verifieringsrevisionen, tar bort test, skip, reject och sena ej manuellt godkända spår. Endast automatiskt accepterade skyltar utan identitetskonflikt eller manuella identifieringar med svenskt standardformat grupperas. Därför kan antalen avvika från dagboken. Max 40 fordon, 30 passager och 15 besök per skylt per svar. Klockslag enligt Europe/Stockholm. Kör tester med python -m unittest -v och python smoke_test.py.

## Bildsekvenser från Frigate

Använd endast i behöriga lokala sessioner. Alla som får använda verktyget kan se hela bildytan med personer, fordon och skyltar. Bilder kan bli kvar i klientens historik. Ge inte generell tillit till nya MCP-verktyg. Python-miljön behöver Pillow och MCP SDK. FFmpeg behövs för MP4. Installationen läser lokal containeradress för frigate, utan att publicera någon port. Vid ny Docker-adress kör sudo bash configure-media.sh från denna mapp.

Anropa camera_events och använd exakt tid med tidszon som first och valfritt second i frigate_sequence. Endast entydiga loggade observationer inom kalenderfönstret får väljas. Varje serie är ett JPEG-ark med upp till sex bilder, i läsordning. Varje bildark har en gul kontrollkod som enbart visas i pixlarna. Identiska bild_id i två körningar anger samma JPEG-underlag. Kodläsning testar bildåtkomst, inte riktning eller identitet.

Den befintliga insamlaren lägger även interna händelsereferenser och ännu giltiga översiktsbilder under /run/mechmind-mcp, läsbara för gruppen odysseus. Underlaget begränsas till 32 MiB källfiler, senaste först. Borttagna bilder rensas vid nästa lyckade uppdatering. Utgångna bilder används inte. Inga skyltutsnitt kopieras. Vid saknad bildserie försöker verktyget hämta ett avgränsat tidsintervall och därefter händelseklippet från Frigates interna API, högst 48 MiB per försök. Klippfilerna är temporära. Tid för observationen är inte en exakt tidsstämpel för varje bild. Seriella stillbilder räcker inte alltid för att avgöra rörelse eller portpassage.

Kör python -m unittest -v och python smoke_test.py för lokala tester. Kontrollera live med följande kommando, ersätt tidsargumenten med värden från camera_events.

    sudo -u odysseus -H /ai/odysseus-native/venv/bin/python -I /opt/mechmind-mcp/probe.py "TID1" "TID2"

Starta om odysseus.service efter godkänd uppdatering för att ladda det sjunde verktyget.

### Felsökning av bildöverföring i Ollama

Om Odysseus får HTTP 400 efter ett lyckat MCP-anrop kan man med compare_ollama.py låta samma lokala verktyg skapa två bildark och skicka dem direkt till Ollamas /api/chat med qwen3.8:27b. Kör enbart när den lokala modellen finns installerad, GPU är ledig och inga andra jobb använder modellen. Diagnosen läser inga externa URL:er och ber Ollama ladda ur modellen efter svaret. Det här är ett separat test utan Odysseus. Jämför bild_id och visuella koder, inte genereringshastigheter.

    sudo -u odysseus -H /ai/odysseus-native/venv/bin/python -I - "TID1" "TID2" < compare_ollama.py

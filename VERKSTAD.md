# MechMind Live 0.4.0 · Verkstad

**Pilot för en passage per MQTT-broker.** Den nya adminpanelen **MechMind · Verkstad** har en lokal företagsprofil och en fordonslogg. Flödesredigeraren och simulatorn fungerar separat. Deras kartor ändrar ännu inte workerns två zoner.

## Installera en tom mall

1. Ta en säkerhetskopia vid uppgradering. Kopiera mappen `custom_components/mechmind_live` från den här versionen till `config/custom_components/mechmind_live` i Home Assistant. Starta om HA. En befintlig integration laddas automatiskt. Vid nyinstallation ansluter du MQTT, lägger till MechMind Live och väljer exempelvis **Flödessimulator** för att ladda panelerna. Simulatorn har sin egen testdata.
2. Förbered en kamera i Frigate med objekttypen `car`, MQTT och två skilda zoner vid samma port. Aktivera LPR för automatisk skyltavläsning. Med klipp och ögonblicksbilder aktiverade kan ni även granska media. Kontrollera att serverns klocka stämmer.
3. Öppna **MechMind · Verkstad** som HA-administratör. Ange anläggningens namn, kamerans ID, zon-ID:n och upplösningen för detektering. En följd från yttre till inre zon anger verkstad. Omvänd ordning anger gård. Gårdsutfart markeras manuellt.
4. Ange MQTT-värd, port och samma prefix som Frigate. Ange befintligt Docker-nät, intern basadress för Frigates API och webbadress som kan öppnas av användaren. Använd inga lösenord eller sökvägar i adresserna. Workern lägger själv till `/api`. Använd Frigates interna API endast på ett skyddat nät utan extern publicering. HTTPS kräver ett certifikat betrott av respektive klient.
5. Välj kontrolltid i timmar och loggtid i dygn. Börja gärna utan AI. Vid AI anger ni lokal Ollama-basadress, installerad bildmodell inklusive tagg, bildtid i dygn och eventuellt vad som särskilt ska beskrivas. Använd lokal modell, stäng av molnåtkomst i Ollama och begränsa utgående trafik i nätet. Adresskontrollen kan inte verifiera DNS eller modellens faktiska driftplats.
6. Välj **Spara och skapa installationsfil** och hämta `compose.yaml`. Den innehåller den lokala profilen i läsbar form via Base64. Dela endast den rena koden från GitHub mellan företag. Profilen sparas i HA:s lokala lagring och kan ingå i säkerhetskopior.
7. Skapa en Docker Compose-stack hos kunden på Frigates Docker-värd, exempelvis i Portainer. Lägg till `MM_MQTT_USER` och `MM_MQTT_PASSWORD` i stackens miljövariabler. Använd ett eget begränsat konto. Lösenorden är åtkomliga för Docker-administratörer. Deploya stacken. Installationen använder Frigates containeravbildning som Python-miljö. Kontrollera bildversionen före drift. Workern tar egna resurser och exponerar inga portar.
8. Välj **Öppna fordonsloggen**. Kontrollera status och prova **Testa senaste bilklippet** om ett avslutat klipp finns. Testposter har egen markering och påverkar inte verkliga placeringar. Verifiera därefter en verklig in- och utpassage. Statusen anger MQTT-kontakt och en matchande profilversion. När en ändrad profil sparas skapas ett nytt versions-ID. En avvikelse blockerar panelens fordonsredigering tills rätt stack är i drift. Den garanterar inte att kameran eller Ollama svarar.

Vid ändring sparar du profilen på nytt och uppdaterar **samma stack** med den nya filen. Behåll volymen `logdata`. Formuläret distribuerar inte ändringar automatiskt. Vid avinstallation hanteras stack, volym och HA-profil separat. Säkerhetskopiera volymen innan byte eller avveckling. Starta aldrig två workrar med samma ämnen.

## Använd loggen

- Välj **Korrigera** på loggposten eller tryck på regnumret under senast kända plats. Ange ett svenskt nummer, behåll platsen eller välj **Gård**, **Verkstad** eller **Lämnat området**. En ny plats gäller från ändringstillfället. För en bil som redan står inne finns **+ Lägg till fordon**.
- Skyltavläsningen ligger kvar som original. Ändringshistoriken visar tid, angivet HA-namn och ändringen. Namnet kommer från klienten och är inte en verifierad signatur. Ändringen gäller lokalt och styr inga portar eller ärenden.
- Efter kontrolltiden visas **kontrollera**. Kända aktiva fordon behåller sin plats även vid omstart, över helgen och efter loggrensning. En ny bekräftad passage kan flytta bilen. Följ upp gamla platser och okända eller motstridiga observationer manuellt.
- Märke, modell, färg och regnummer har egna filter. Urval och sida delas av anslutna administratörer. Bildanalys behövs för automatiska färg- och modelluppgifter. Utan den fungerar zoner, Frigate-LPR, manuella rättelser och logg.
- Klicka på miniatyren för att visa klipp och tillgängliga analysbilder. Frigates lagring styr vilka klipp som finns kvar. Originalbilder till Ollama sparas bara när bildarkiv har valts. Utan Frigate-nummer gäller högst ett dygn. Arkivet har dessutom ett storlekstak kring 1 GiB. Ställ in 0 för att stänga av arkiveringen. För gamla bilder används ursprunglig förfallotid med den nya kortare gränsen som tak.

## Datamodell och kommunikation

Frigate skickar `<prefix>/events` och `<prefix>/tracked_object_update` till workern. Den sammanför kamera, spår-ID, zonföljd och skylt. När AI valts hämtar den ett kort klipp eller en reservbild, väljer översikter och utsnitt samt anropar lokala `/api/tags` och `/api/chat` med ett fast JSON-schema. Fordonsbeskrivning och skyltläsning sker separat. Osäkra värden får vara okända. AI-förslag blir aldrig automatiskt bekräftade platser.

| Lokala data | Innehåll |
| --- | --- |
| HA-profil | Företagets formulärfält. Lösenorden anges i stacken. |
| log.db / events | Upp till 5 000 händelser under vald period, med separat självtestmarkering. |
| places.db / presence | Senaste plats per känt fordon, tid, konflikt och status. |
| places.db / corrections och audit | Rättning, revision, ursprung och ändringshistorik. Aktiv rättning överlever loggrensning så länge den behövs för platsen. |
| frames | Valfria lokala bildserier. Videoklipp ligger i Frigate. |

Använd ett isolerat lokalt nät. Pilotens MQTT-anslutning använder TCP utan TLS. Begränsa brokerkonton och åtkomst för HA-användare som kan publicera MQTT. Panelens administratörskrav skyddar endast gränssnittet. Behöriga MQTT-klienter kan läsa bilder och genomföra rättelser. Granska även HA-spårning, säkerhetskopior och brokerloggning.

Alla ämnen nedan ligger under `mechmind/live/workshop/v1/`. Workern läser också Frigates två ämnen och `homeassistant/status`.

| Avsändare | Ämnen |
|---|---|
| HA till worker | `media/request`, `log/set/+`, `test/request` |
| Worker till HA | `status`, `log/matches`, `log/filter`, `log/order`, `log/query`, `media/reply/+`, `result`, `test` |

Endast anslutningsstatus sparas med retain av workern. Ge enbart betrodda konton skrivrätt på respektive ämnen. Regnummer, bilder och meddelanden är lokala data. Ett externt CRM, kamerakonfiguration, hårdvarumätning och portstyrning ingår inte i mallen.

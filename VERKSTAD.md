# MechMind Live 0.12.0 · Verkstad

[English installation guide — from a camera to your first logged passage](INSTALL.md)

**Pilot för en verkstad per MQTT-broker.** Den nya adminpanelen **MechMind · Verkstad** har en lokal företagsprofil och en fordonslogg. Flödesredigeraren och simulatorn fungerar separat. Deras kartor ändrar ännu inte workerns två zoner.

## Nytt i 0.12.0

Fordonsloggen visar överföringsstatus på varje skarp rad. **Överförd** betyder att appens API har svarat med HTTP 2xx. **Svar saknas** betyder att utfallet är okänt. Kontrollera mottagarens logg innan du gör något mer. **Väntar på AI** avser en väntande lokal omanalys. En redan mottagen leverans kan senare uppdateras med samma händelse-ID.

Välj **Granska** direkt på en väntande rad eller öppna **Verifiering** och välj händelsens datum. Kontrollera skylt och riktning innan du väljer **Bekräfta uppgifter**. En ny bekräftelse av In eller Ut kan automatiskt köa en första överföring av en passage från huvudkameran inom 24 timmar, även om den har återförts från Bortfiltrerat. Detta kräver aktiverad appsynk, godkänt svenskt nummer och en fungerande överföringsautomation. Spärrar för egna fordon och dubbletter gäller fortfarande. Enbart ändrad placering startar ingen sådan överföring.

Uppgraderingen skickar inga historiska poster i efterhand. Behåll volymen och byt både HA-komponent och worker. Kontrollera att tidigare kvittenser finns kvar.

## Nytt i 0.11.0

Uppdatera integrationen och driftsätt även den nya workern med befintlig profil och datavolym. Ta en lokal säkerhetskopia först. Frigates inställningar för inspelning och lagring påverkas inte.

### Källor i fordonsloggen

Regnummer och beskrivning har egna källor. En bock efter Ollama betyder att modellens nummerförslag stämmer med Frigates läsning. En redigerad modelltext visas som **Ollama → Manuell** när originalet finns kvar. Saknas belägg i äldre data visas okänd källa. En korrigerad placering ändrar inte i sig numrets källa. Vid aktiv bildanalys kan även passager med läst skylt gå till Ollama för beskrivning och extra avläsningar.

### Sen inkörning och granskning

Vid portläge med sen upptäckt aktiverad kan ett sammanhängande fordonsspår börja högst 20 procentenheter innanför linjen, i öppningens bredd. Den utökade regeln kräver minst fyra punkter, minst 20 procentenheters rörelse inåt och fortsatt rörelse till motsatt nedre bildhalva inom tio sekunder. Den följer vald horisontell riktning. Enbart rörelse i sidled räcker inte. Strikt läge kräver fortfarande en passage över linjen. En sannolik passage kan analyseras för identifiering men behöver granskas om ingen andra kamera bekräftar den.

För utvalda bortfiltrerade rörelser kontrollerar workern också Frigates slutspår på den primära kameran. I **Bortfiltrerat** kan administratören se tillgängliga spårpunkter och bekräfta en missad inkörning lokalt inom 24 timmar. Detta kräver en kvarvarande Frigate-händelse på rätt kamera. Posten får samma id och tid. Själva återföringen görs lokalt. En efterföljande granskning kan skicka passagen till appen från och med 0.12.0. Den ursprungliga filterorsaken ligger kvar.

### Video och 404

Nya passager kontrolleras omkring 15, 45 och 120 sekunder efter händelsens slut. Ett bildprov ska kunna avkodas. En kraftigt försenad kontroll görs en gång och markeras separat. Öppna posten för att se kontroller och uppspelningskälla. Vid saknad händelse eller för långa klipp används samma kameras tidslinje för en kort förhandsvisning, förutsatt att inspelning finns kvar. Ett tidsbaserat klipp kan innehålla flera fordon. Ingen ny permanent videokopia skapas.

En 404 gäller den efterfrågade resursen. En verifierad tidigare video som inte längre kan hittas markeras som tidigare tillgänglig. Om ingen tidigare uppspelning eller avkodning har dokumenterats går det inte att avgöra om en inspelning saknades från början eller senare försvann. Tekniska fel redovisas separat. Statistikens täljare avser kontrollerade händelser där video någon gång verifierats.

## Portar och sen upptäckt i 0.10.0

Välj portlinje i installationsprofilen och driftsätt workern. I **MechMind · Admin → Portar & kameror** börjar ni med den befintliga kameran. Första porten ärver sparad gräns och marginal. Konfigurera ett namn, sidorna, huvudkamerans upplösning, riktning, linje, tidsfönster och rörelsegräns. Den första kamerans ID och upplösning ändras i installationsprofilen. Ett sparat portkort uppdaterar workern direkt över MQTT. Listan över egna fordon ändras separat. Äldre öppna flikar behöver laddas om.

- **Gräns passerad** kräver ett sammanhängande spår genom öppningen med observationer på båda sidor. Skylt och identitet verifieras separat.
- **Grundregeln för sannolik passage** kräver minst tre observationer i samma spår. Första punkten måste ligga vid öppningen, inom 12 procentenheter av bildhöjden eller två marginaler om det är mer. Bilen måste sedan röra sig vidare i samma riktning. En bil som redan är på den sidan räknas inte som en ny sannolik passage. Välj strikt läge för att alltid kräva synlig gränspassage.
- **Två kameror bekräftar** kräver en rörlig bil med samma starka skyltavläsning på rätt sida av samma port före huvudspårets första punkt. Händelsetiden räknas även när MQTT-meddelandena kommer i omvänd ordning. Välj en separat utomhuskamera för infart och en inomhuskamera för utfart. Stödkameran behöver normaliserade rörelsepunkter i Frigates path_data. Ett stillastående fordon eller enbart en skylt räcker inte. En annan skylt är inte ett bevis för samma bil. En konflikt i huvudspåret ska granskas.
- **Lokal granskning** gäller sannolika passager. Kontrollera dem i fordonsloggen. De ändrar inte placering och förs inte över till appen före bekräftelse. Stödkameror skapar aldrig egna passager. Samma ID uppdateras vid kompletterande bevis. Enbart en stödkamera kan inte ersätta ett helt uteblivet huvudspår.
- **Intern rörelse** skapar ingen ny inkörning. En namngiven lyftkamera kan visa senaste lyft för en identifierad bil som redan finns i verkstaden. Detta säger inget säkert om fysisk beläggning.
- **Portsensor** är valfri. Importera [automationsmallen](examples/door_contact.yaml) och ange samma binary_sensor i portkortet. Öppen ska motsvara on. Endast en ny öppning markeras som stöd. Den kan aldrig bekräfta en passage eller manövrera porten. Ge HA ensam skrivrätt på contact under workerns MQTT-prefix.

Använd **Simulera 8 passager** på det sparade portkortet. Provet kör samma rörelse- och matchningsregler med virtuella kameror utan att skapa fordonsloggar, styra utrustning eller kontakta AI och app. Strikta gränser kan ge andra provresultat.

**Avgränsning**. Upp till 20 unika kameror i portkorten per worker. En huvudkamera per port. Stödkameror får inte samtidigt finnas i den äldre listan med bekräftande LPR-kameror. Huvudkameran för första porten använder den befintliga AI- och appkopplingen. Övriga portar registreras lokalt med Frigate och samma platskategorier gård och verkstad. Sidorna är visningsnamn. De ändrar inte den separata flödeskartan. Kamerastöd mellan två spår sparas en kort stund i minnet och överlever inte omstart. Inga kameror läggs till automatiskt.

## Lokala anslutningar och lagring

Öppna **MechMind · Admin → Lokala anslutningar**. Samma profil finns under **MechMind · Verkstad**. En ny installation saknar företagsprofil och egna fordon. Ange era värden lokalt. Publicera aldrig den genererade installationsfilen, HA:s lagring eller ett utdrag ur fordonsloggen.

| Fält | Vad ni anger |
| --- | --- |
| Frigate API | En lokal basadress som workern når, med protokoll och eventuell port. Använd ett skyddat nät för internt API. Workern saknar stöd för inloggning i Frigates webbgränssnitt. |
| Frigate URL | Den adress användarens webbläsare når för videor och bilder. |
| Docker-nät | Namn på befintligt gemensamt nät om ni använder Docker-namn. Lämna tomt när workern använder adresser på LAN. |
| MQTT | Värd, port, eventuell TLS med betrodd CA och Frigates prefix. Länken till HA:s MQTT-integration öppnar inställningarna för HA:s egen anslutning. Alla tre tjänster ska nå samma broker. |
| Ollama | Valfri separat lokal adress, modell med tagg, bildtid och extra analysinstruktion. |
| Lagring | Lokal volym som standard. För nätverkslagring anger ni monterad katalog på workerns Docker-värd och ett unikt arkivnamn. |

Använd privata IPv4-adresser eller lokala namn. Samma värd kan ha flera portar. Docker-containerns loopback är inte värddatorn. En verkstad per broker stöds. Övriga kameror kan bidra med skyltavläsningar.

**Spara och skapa installationsfil** ger en ny profilrevision i HA. Uppdatera samma Docker-stack med filen och behåll volymen. Panelens redigering kräver matchande revision. **Testa driftsatt profil** kontrollerar kontakt med workern över MQTT, arkivstatus, en liten kamerabild från Frigate och vid aktiverad AI en syntetisk färgbild till Ollama. Testet gäller installerade värden. Ändringar i osparade fält testas inte.

### Passage och logg

- Välj **Endast zoner** för ordnad passage över två Frigate-zoner. Med portlinje används i stället bildens lodräta rörelse över en horisontell gräns. Justera linje, bredd och marginal under **Portar & kameror**. Nedåt är in som standard. Kontrollera bortfiltrerade rörelser innan extern synk aktiveras.
- Registrera verkstadens egna nummer innan ni aktiverar appkopplingen. Dessa kan döljas i loggen och undantas från nya överföringar. Kontrollera felavläsningar. Tidigare leveranser raderas inte när ett nummer läggs till.
- Loggen visar separat status för händelse, video och miniatyr. HTTP 404 betyder att den efterfrågade resursen inte hittades. Orsaken kan inte fastställas enbart från statuskoden. Om bild finns kan en miniatyr på högst 64 KiB sparas utan extra AI-anrop. En miniatyr garanterar inte att video finns.

### Nätverksarkiv, exempelvis TrueNAS

1. Skapa en separat nätverksdelning för verkstaden. Montera den med SMB eller NFS på Docker-värden under `/mnt`, `/media` eller `/srv`. Använd en dedikerad katalog, inga symlänkar. Ge workerns UID och GID 65534 rätt att läsa, skapa, byta namn på och ta bort filer där. NAS-kontot hanteras på värden.
2. Kontrollera att delningen verkligen är monterad och skapa en tom fil `.mechmind-live` direkt i den monterade katalogen på NAS:en. Skapa aldrig markören i katalogen på den underliggande lokala disken. Säkerställ montering innan Docker startar. Saknas katalogen kan Docker inte starta workern.
3. Välj nätverkslagring, värdens monteringspunkt och ett eget arkivnamn. Spara, uppdatera stacken och testa. Kontrollera med en passage att `<arkiv>/by-plate/<nummer>/<händelse-id>.json` samt om möjligt motsvarande `.jpg` finns. Okända nummer får mappen `_unknown`. Kontrollera att en rättning flyttar filerna. Testposter exporteras inte.
4. Arkivet speglar loggen, högst 5 000 poster och vald loggtid. Det är ingen permanent backup. Rättningar och gallring förs över vid nästa lyckade körning, normalt inom 30 sekunder. Även egna fordon ingår i verkstadens arkiv. Vid ett avbrott kan miniatyrer ligga kvar lokalt upp till loggens gränser. Bekräftade kopior tas bort ur den lokala miniatyrtabellen. En hängande nätverksmontering kan fördröja bildvisningen.
5. Driftregister, redigeringar och eventuell AI-bildserie ligger i den lokala Docker-volymen. HA söker via workerns lokala register. Frigate ansvarar för originalvideor och sin egen gallring. Arkivet har ingen direkt NAS-sökning. Vid byte av NAS eller arkivnamn behöver ni kopiera befintligt arkiv och hantera gallring på den gamla platsen separat. Radera aldrig volymen vid uppgradering.

### Valfri MechMind App

Avstängd från början. Kräver ett eget avtalat API, en lokal HA-åtgärd `rest_command.mechmind_camera_event` och [automationsmallen](examples/app_relay.yaml). Lägg URL och auktorisering i HA:s egna hemligheter. Använd HTTPS och skicka `{{ event_payload | to_json }}` som JSON i POST-anropet. Importera mallen och ange det exakta kamera-ID:t. Begränsa skrivning till `app/request` till workern och `app/receipt` till HA. Använd endast en automation per broker.

Endast det svenska skyltformatet ingår i överföringsmallen. Entydiga nummer kan skickas som observation utan bekräftad riktning. Mottagaren får händelse-ID, typ, kamera, nummer, tid och beskrivning. Kontrollera med ett testfordon att mottagaren uppdaterar samma ID vid rättning av nummer, riktning eller text och vid försenad AI-analys. En lokal MQTT-kvittens säger inget om huruvida appen har sparat posten. Aktivera endast om ni vill dela dessa fält. Bilder och videor ingår inte i mallen.


## Språk

Under **MechMind · Admin → Inställningar** kan du följa Home Assistants språk eller välja språk för din användare i den här webbläsaren. Spara andra ändringar först. Ladda om övriga öppna flikar efter bytet. Engelska är reservspråk. Namn på platser och kameror behåller era egna formuleringar.

AI-språket gäller hela verkstaden och styr beskrivningar för kommande analyser. Tidigare beskrivningar bevaras. Gränssnittsspråk och skyltformat kan väljas oberoende av varandra.

Vid uppgradering ska samma datavolym användas. Äldre svenska loggrader översätts vid visning. Granska egna MQTT-mottagare för resultat och test före uppdatering. Version 4 av meddelandet använder `vehicle.make`, `model`, `color`, `kind`, `description` och `description_language`.

## Installera en tom mall

1. Ta en säkerhetskopia vid uppgradering. Kopiera mappen `custom_components/mechmind_live` från den här versionen till `config/custom_components/mechmind_live` i Home Assistant. Starta om HA. En befintlig integration laddas automatiskt. Vid nyinstallation ansluter du MQTT, lägger till MechMind Live och väljer exempelvis **Flödessimulator** för att ladda panelerna. Simulatorn har sin egen testdata.
2. Förbered en kamera i Frigate med objekttypen `car`, MQTT och två skilda zoner vid samma port. Aktivera LPR för automatisk skyltavläsning. Med klipp och ögonblicksbilder aktiverade kan ni även granska media. Kontrollera att serverns klocka stämmer.
3. Öppna **MechMind · Verkstad** som HA-administratör. Ange anläggningens namn, kamerans ID, zon-ID:n och upplösningen för detektering. En följd från yttre till inre zon anger verkstad. Omvänd ordning anger gård. Gårdsutfart markeras manuellt.
4. Ange MQTT-värd, port och samma prefix som Frigate. Ange vid behov befintligt Docker-nät, intern basadress för Frigates API och webbadress som kan öppnas av användaren. Använd inga lösenord eller sökvägar i adresserna. Workern lägger själv till `/api`. Använd Frigates interna API endast på ett skyddat nät utan extern publicering. HTTPS kräver ett certifikat betrott av respektive klient.
5. Välj kontrolltid i timmar och loggtid i dygn. Börja gärna utan AI. Vid AI anger ni lokal Ollama-basadress, installerad bildmodell inklusive tagg, bildtid i dygn och eventuellt vad som särskilt ska beskrivas. Använd lokal modell, stäng av molnåtkomst i Ollama och begränsa utgående trafik i nätet. Adresskontrollen kan inte verifiera DNS eller modellens faktiska driftplats.
6. Välj **Spara och skapa installationsfil** och hämta `compose.yaml`. Den innehåller den lokala profilen i läsbar form via Base64. Dela endast den rena koden från GitHub mellan företag. Profilen sparas i HA:s lokala lagring och kan ingå i säkerhetskopior.
7. Skapa en Docker Compose-stack hos kunden på vald Docker-värd, exempelvis i Portainer. Lägg till `MM_MQTT_USER` och `MM_MQTT_PASSWORD` i stackens miljövariabler. Använd ett eget begränsat konto. Lösenorden är åtkomliga för Docker-administratörer. Deploya stacken. Installationen använder Frigates containeravbildning som Python-miljö. Kontrollera bildversionen före drift. Workern tar egna resurser och exponerar inga portar.
8. Välj **Öppna fordonsloggen**. Kontrollera status och prova **Testa senaste bilklippet** om ett avslutat klipp finns. Testposter har egen markering och påverkar inte verkliga placeringar. Verifiera därefter en verklig in- och utpassage. Statusen anger MQTT-kontakt och en matchande profilversion. När en ändrad profil sparas skapas ett nytt versions-ID. En avvikelse blockerar panelens fordonsredigering tills rätt stack är i drift. Den garanterar inte att kameran eller Ollama svarar.

Vid ändring sparar du profilen på nytt och uppdaterar **samma stack** med den nya filen. Behåll volymen `logdata`. Formuläret distribuerar inte ändringar automatiskt. Vid avinstallation hanteras stack, volym och HA-profil separat. Säkerhetskopiera volymen innan byte eller avveckling. Starta aldrig två workrar med samma ämnen.

## Regler för passager

Öppna **MechMind · Admin → Regler** i sidomenyn som administratör. Uppdatera både HA-komponenten och workern till 0.12.0 och behåll datavolymen. Låt bara Home Assistants betrodda konto publicera på `mechmind/live/workshop/v1/rules/request` via brokerbehörigheter. Ge bara workern skrivrätt på svarskanalen. HA kontrollerar adminbehörighet även på serversidan. Den kontrollen gäller inte direkt åtkomst till MQTT. Använd separata konton. Svar och kommandon har retain avstängt.

1. Välj önskade skyltformat. Vid uppgradering behålls gamla val. Franska, italienska och tyska förval samt egna mallar är inaktiva tills ni väljer dem. Ange upp till 12 egna mallar med en per rad. Använd A för A–Z och 9 för en siffra 0–9. Varje mall ska bestå av 3–10 tecken och innehålla båda typerna. Exempelvis matchar AA-9999 regnumret AB-1234. Mellanslag och bindestreck tas bort. Ta bort en rad för att sluta använda mallen.
   - Frankrike (SIV) och Italien matchar samma normaliserade form AA999AA.
   - Det tyska förvalet är en förenklad mönsterkontroll med 1–3 tecken för distriktet (även Ä, Ö och Ü), ytterligare 1–2 bokstäver och 1–4 siffror utan inledande nolla. E eller H kan tillkomma inom åtta tecken. Inget distriktsregister används.
   - Varje aktiverad mall kan ge träff. Kontrollera överlappande mallar med **Prova lokalt**. Samma normaliserade nummer räknas som samma fordonsidentitet oavsett land. Använd manuell granskning vid osäkerhet. Specialskyltar och nationella undantag kräver egna bedömningar.
   - Frigate måste leverera avläsningen för automatisk placering. Kontrollera eventuella separata filter i Frigate. Simulatorns scenarier testar förflyttning och bekräftelse. De nya mallarna används av verkstadsworkern och i förhandsgranskningen.
2. Ange minsta LPR-poäng, två eller tre samstämmiga AI-läsningar, dubblettgräns och påminnelsetid. Aktivera manuell granskning vid behov. Gränsvärden från installationsprofilen används tills du sparar egna regler.
3. **Prova lokalt** använder utkastet för en fiktiv infart med känd riktning. Testvärden går till din lokala worker och sparas inte i loggen. Ingen kamera eller AI anropas.
4. **Spara regler** uppdaterar den lokala workerns SQLite-databas. Sidan visar bekräftad regelversion. Vid uteblivet svar, läs in igen innan du försöker spara. Två administratörer kan inte skriva över samma version. De senaste 51 versionerna finns i tabellen live_rules.
5. Nya bedömningar får en kopia av reglerna. Sent kamerastöd för en bedömd passage använder ursprungliga regler. Påminnelsetiden gäller direkt för befintliga platser. Manuellt inmatade nummer måste följa aktiva format. En bil med tidigare tillåtet nummer kan fortfarande markeras som lämnad.

Reglerna gäller verkstadsworkern. Frigates rådata, Flöden och simulatorn har separat logik. Vid avstängt format kan det avlästa numret synas för granskning men ingen automatisk placering görs.

## Verifiering

Uppgradering från äldre versioner kräver både ny panel och ny worker. Spara om profilen och uppdatera samma stack med bibehållen volym. Tidigare rader och manuella placeringar finns kvar. Verifieringsstatistik börjar med nya avslutade bilspår. Frigates ID är nyckel inom en installation. Systemet skapar inga retroaktiva referenser.

1. Kör **Kör självtest** under dagens sammanfattning. Fem lokala regelprov och en tillfällig rättning i minnet körs utan verkliga fordon. Självtest och manuellt inlagda bilar påverkar inte statistiken.
2. Välj dag och **Granska**. Jämför bilder, skylt, poäng, zonföljd och rörelseriktning. Ange korrekt skylt och riktning. **Bekräfta uppgifter** sparar en manuell referens. Markera rutan för att även applicera passagen på platslistan vid observationens tidpunkt.
3. Välj **Ingen passage / dubblett** vid vändning eller felregistrering. Välj **Ej bedömbar** om bilderna inte räcker. Öppna **Granskade** för att ändra bedömning. En vanlig ändring via **Korrigera** avser drift och ger inget facit.
4. Kontrollera även **Stickprov** bland automatiska träffar, exempelvis var femte. Vid låg trafik rekommenderas kontroll av samtliga. Att bara granska svåra fall ger en sned bild av precisionen.

**Mätetal.** Passager är tydliga zonföljder minus avvisade. Nummer hittat är andelen av dessa med ett första förslag från Frigate eller, när det saknas, en entydig AI-kandidat. Det är täckning. Rätt regnummer är andelen korrekta ursprungsförslag bland de förslag som jämförts med manuella referenser. Riktning jämförs separat när verklig riktning är angiven. Tomt underlag visas som ett streck. Ett uteblivet kameraspår kräver en oberoende räkning för att upptäckas.

**Grundvärden.** Standardgräns 85 procent är en justerbar LPR-poäng, ingen garanti. AI-läget kräver samstämmighet med minst två tydliga AI-läsningar eller en konfigurerad stödkamera. Endast en primär tvåzonspassage styr riktning. Andra LPR-kameror kan ge stöd vid samma skylt med tillräcklig poäng från 15 sekunder före till 20 sekunder efter spårets slut. Välj enbart relevanta kameror vid samma passage. Rörelse i bilden används som konfliktkontroll om riktning är konfigurerad. Skilda läsningar, samma plats igen, möjlig dubblett inom 12 sekunder och oklar zonföljd kräver kontroll. Ett oidentifierat besök flyttar aldrig en känd bil. En annullerad passage kan behöva följas av manuell återställning av tidigare plats.

**Lokal leverans.** SQLite lagrar väntande analysjobb, resultatversioner och senaste okvitterade version per ID under loggtiden. HA-panelen hämtar och kvitterar lokalt via media/request med sync5. Äldre kvittenser raderar inte nyare versioner. Antalet väntande kan öka medan panelen är stängd. Kvittens gäller webbläsarens mottagande, inte någon extern tjänst. Historik och lokala köer följer loggtiden. MQTT-avbrott före mottaget slutmeddelande kan fortfarande ge luckor. Flödesredigerarens och äldre HA-automatiseringars händelser är separata och ska inte användas som verifierade beslut. Appkopplingen är separat och valfri.

## Använd loggen

- Välj **Korrigera** på loggposten eller tryck på regnumret under senast kända plats. Ange ett nummer enligt en aktiv mall, behåll platsen eller välj **Gård**, **Verkstad** eller **Lämnat området**. En ny plats gäller från ändringstillfället. För en bil som redan står inne finns **+ Lägg till fordon**.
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

Använd ett isolerat lokalt nät. Välj MQTT med TLS om er broker har ett betrott certifikat. Begränsa brokerkonton och åtkomst för HA-användare som kan publicera MQTT. Panelens administratörskrav skyddar endast gränssnittet. Behöriga MQTT-klienter kan läsa bilder och genomföra rättelser. Granska även HA-spårning, säkerhetskopior och brokerloggning.

Alla ämnen nedan ligger under `mechmind/live/workshop/v1/`. Workern läser också Frigates två ämnen och `homeassistant/status`.

| Avsändare | Ämnen |
|---|---|
| HA till worker | `rules/request`, `media/request`, `log/set/+`, `test/request` |
| Worker till HA | `status`, `log/matches`, `log/filter`, `log/order`, `log/query`, `media/reply/+`, `result`, `test` |

Endast anslutningsstatus sparas med retain av workern. Ge enbart betrodda konton skrivrätt på respektive ämnen. Regnummer, bilder och meddelanden är lokala data. Ett externt CRM, kamerakonfiguration, hårdvarumätning och portstyrning ingår inte i mallen.

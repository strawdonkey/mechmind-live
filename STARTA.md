# MechMind Live 0.11.0

[English installation guide — Home Assistant, Frigate, MQTT and optional local AI](INSTALL.md)

**[Öppna företagsmallen för verkstad](VERKSTAD.md)** för manuell placering, rättelser, Frigate, lokal logg och valfri bildanalys. Den här guiden beskriver den separata flödesredigeraren och simulatorn.

## Flera kameror

I Home Assistant, öppna **Inställningar → Enheter och tjänster → Lägg till integration → MechMind Live**. Välj **Flödessimulator**. Öppna enheten **MechMind Live TEST**.

1. Välj **Port 1 · två bekräftelser**. Klicka på **Nästa observation** tre gånger. Först syns cam02 vid port1_ute. Cam05 bekräftar flytten till port1_inne. Cam06 ger stöd för samma position. Räknaren ska visa en förflyttning.
2. Välj **Otillåtet hopp till grind** och tryck på **Kör hela scenariot**. Konflikter ska bli 1 och positionen stanna på port1_inne.
3. Prova **Helt besök · ut via port 2**. Du ska få tio förflyttningar och noll konflikter. Grind är sista observerade plats, inte bevis för att fordonet lämnat området.
4. Öppna **Flödesstatus** för detaljer om kameror, orsak, senaste 20 observationer och positioner per testbil. Byt scenario eller tryck på **Nollställ test** för att börja om.

Simuleringen körs i minnet med virtuella tider. Den skickar inga styrkommandon. Egna HA-automationer kan se testhändelserna. Använd enbart påhittade skyltar i testläge. Testets attribut kan sparas i HA:s historik.

## Rita anläggningen i Home Assistant

Öppna **MechMind · Admin → Flöden** i sidomenyn som administratör. Välj rätt simulator eller MQTT-anläggning. Efter en uppdatering kan webbläsaren behöva laddas om. En äldre post för en enskild kamera använder fortfarande sina två zoner separat.

1. Utgå från nuvarande karta eller välj **Börja med tom karta**. Ändringar ligger i fliken tills du väljer **Spara karta**. **Ångra allt** hämtar den senast sparade kartan.
2. Skapa **områden** som Utomhus och Verkstad. Lägg till **platser** som Port 1 ute och Port 1 inne. ID använder A–Z, siffror, bindestreck eller understreck. Visningsnamn får innehålla svenska tecken. Dra korten till önskat läge.
3. Lägg till **kameror** med exakta kamera-ID och zonnamn från Frigate. Ange taggar och välj plats för varje zon. Konfigurera själva videoströmmen och zonens polygon i Frigate. Kameror som bevakar samma plats kan bekräfta varandra. Välj krav 2 enbart om båda kan identifiera bilen.
4. Markera en plats, välj **+ Flöde** och klicka på målet. Välj kortaste och längsta tid. **Tillåt även motsatt riktning** lägger till två separata vägar. Redigera eller radera varje riktning under **Flöden**.
5. Lägg till fiktiva observationer under **Testsekvens** och välj **Provkör**. Händelserna körs i listordning utan att påverka vanliga räknare, MQTT eller HA-automationer. Testa också ett hopp som saknar tillåten väg.
6. **Spara karta** laddar om just den valda anläggningen och tömmer aktuella positioner och räknare. En ny MQTT-post börjar lyssna efter första sparningen. I simulatorn kan du sedan köra **Egen sekvens** på enhetssidan. Sparade teststeg finns kvar efter omstart.

## Avancerad import

Välj **Konfigurera** för integrationsposten om du vill importera en hel karta som YAML. Följande lilla exempel kräver båda inomhuskamerorna. Välj därefter **Egen sekvens**. Ordinarie demonstrationsscenarier förutsätter originalkartan.

```yaml
locations:
  ute: {area: gard}
  inne: {area: hall, confirm: 2}
cameras:
  port_ute: {tags: [utomhus, port], zones: {passage: ute}}
  port_a: {tags: [inomhus, port], zones: {passage: inne}}
  port_b: {tags: [inomhus, port], zones: {passage: inne}}
routes:
  - [ute, inne, 1, 30]
  - [inne, ute, 1, 30]
simulation:
  - [0, port_ute, passage, ABC123]
  - [4, port_a, passage, ABC123]
  - [6, port_b, passage, ABC123]
```

Varje väg anger från, till, kortaste och längsta tid i sekunder sedan senaste observation på utgångsplatsen. Lägg till motsatt riktning separat. Varje simuleringsrad anger sekund, kamera, zon och testskylt. Standardvärdet för confirm är 1. Fler vittnen måste komma inom 30 sekunder och inom vägens tidsgräns. Ingen förflyttning får räknas vid första observationen. En konflikt behåller den senast accepterade platsen. Konfigurationen kan innehålla upp till 256 kameror. Det är en valideringsgräns, ingen prestandagaranti.

## MQTT för flera kameror

Välj **Anläggning** i en separat integrationspost. Testprefixet är `mechmind_test/site`. Använd kamerornas och zonernas exakta Frigate-namn. Integrationens två ämnen är `<prefix>/events` och `<prefix>/tracked_object_update`. Tid är Unixsekunder. Händelser äldre än 300 sekunder och mer än fem sekunder i framtiden filtreras bort. Kamerorna måste kunna knyta en läsbar skylt till respektive spår. Integrationens MQTT-läge behöver först testas med verkliga meddelanden.

Alla prefix med första nivån `mechmind_test` använder `mechmind_live_test_flow`. Övriga använder `mechmind_live_flow`. Testsimulatorn är separat och använder aldrig nätet för att skicka meddelanden. Aktivera inte portstyrning utifrån dessa observationer. RAM-minnet töms vid omladdning. Inget beständigt besöksregister ingår.

## Äldre läge med en kamera och två zoner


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

## Simulera utan trafik vid grinden

Skapa en egen testpost i integrationen med följande värden. Lämna registreringsnumret avstängt.

| Fält | Testvärde |
| --- | --- |
| Prefix | `mechmind_test/pilot01` |
| Kamera | `demo_gate` |
| Yttre zon | `gate_outside` |
| Inre zon | `gate_inside` |

1. Kontrollera att inga befintliga automationer reagerar på testkanalen, även via MQTT-jokertecken.
2. Skapa ett nytt skript i Home Assistant, öppna YAML-redigeraren och kopiera innehållet i [simulate.yaml](examples/simulate.yaml). Behåll testprefixet.
3. Lyssna på `mechmind_live_test_passage` i **Utvecklarverktyg → Händelser**. Kör skriptet en gång.
4. De sex meddelandena ska ge två testhändelser i ordning, `in` följt av `out`. Sensorn med TEST i namnet ska öka båda räknarna med ett. Extraobservationen och fordonet som stannar utanför ska inte ge någon ytterligare passage.
5. Kör samma skript igen för att kontrollera en ny passage. Skriptet använder nya spår-id:n varje gång. Ta bort testposten och skriptet när du är klar.

Testprefixets händelser är separata från `mechmind_live_passage`. Testet kontrollerar kedjan från MQTT till HA. Kamerornas bildkvalitet, verkliga zoner och skyltläsning måste verifieras separat.

## Fordonsöversikt i Home Assistant

[Öppna panelmallen](examples/dashboards/vehicles.yaml) · [Öppna testkartan](examples/dashboards/seven-cars.yaml)

Panelen visar senast accepterad plats för varje simulerat fordon. Du kan använda den direkt med standardscenarierna. Exempelkartan lägger till sju fiktiva fordon, TST001–TST007. Inga extra kort eller externa resurser krävs.

1. Skapa **Flödessimulator**. Kontrollera att entiteterna har samma ID som i panelmallen. Har du döpt om dem eller har de ett annat suffix behöver du ändra motsvarande ID i panelmallen.
2. För testet med sju bilar, öppna **Konfigurera** för simulatorn. Spara först en kopia av den befintliga kartan om du har anpassat den. Klistra in hela testkartan och bekräfta. Detta återställer simulatorns tillstånd.
3. Skapa en **ny tom kontrollpanel** från grunden. I den nya panelen väljer du **Redigera kontrollpanel → Öppna kontrollpanelens meny → Redigera i YAML**. Ersätt den tomma konfigurationen med hela panelmallen och spara.
4. Välj **Egen sekvens → Kör alla**. Efter 15 observationer ska fyra bilar stå på gården, två vid Port 1 och en vid Port 2. Du ska se sex förflyttningar och noll konflikter. **Nollställ** tömmer vyn och **Nästa** visar en observation i taget.

Utomhusytorna framför portarna listas under Gård. Grind, hall, lyft och övriga positioner syns under Andra platser. Attributet som driver panelen är simulatorns `positions` i sensorn för flödesstatus. Kartan sparas i HA. Fordonens positioner finns bara i minnet. Efter en omladdning kör du scenariot igen. Panelen är avsedd för simulerade data och visar ingen fysisk närvaro i realtid.

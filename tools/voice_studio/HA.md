# Voice i MechMind Live

Administratörspilot i Home Assistant. Säkerhetskopiera HA först. Installera integrationen från samma gren inklusive voice.py, voice.js, stt.py och conversation.py. Starta om HA. Lägg till /mechmind_live_assets/voice.js?v=2 som JavaScript-modul och lägg till examples/dashboards/voice-view.yaml sist under views i befintlig panel, utan att ersätta övriga vyer.

Kör sudo python3 -I tools/voice_studio/ha_pair.py på Voice-servern. Raden innehåller lösenordet. Använd en privat terminal och betrodd, helst HTTPS-skyddad HA-anslutning. HTTP skyddar inte klienttrafiken mot avlyssning. Klistra enbart in i MechMind Admin → Inställningar och anslutningar → MechMind Voice → Anslut eller byt AI-server → Verifiera och spara. HA sparar anslutningen i en privat Store på disk, inte krypterad. Skydda säkerhetskopior och upprepa vid lösenordsbyte. Voice-serverns HTTPS kontrolleras mot aktuell lokal CA och IP.

Dagens in / ut läser sensor.mm_live_enter och sensor.mm_live_leave samt kontrollerar sensor.mm_live_total. Kontrollera mot fordonsloggen. Detta är ett avgränsat frågeläge för dagssummor. Ljudfil eller mikrofon i säker webbkontext skickas till Whisper. Kontrollera transkription, skapa förslag och exportera. JSON inkluderar hela texten. Inga appskrivningar. Ladda ned innan du lämnar sidan.

Med en aktiv site- eller demo-post kan man lägga till en separat svensk assistent under Inställningar → Röstassistenter. Välj MechMind Voice, MechMind Whisper, ingen lokal prioritet, ingen enhetsstyrning. Testa från Companion som admin med ”Hur många bilar kom in idag?” och ”Beställ däck till ABC123”. Hämta senaste uppgiftsomgången på samma konto inom 30 minuter. Assist kan spara egen felsökningshistorik. STT kan användas av andra inloggade HA-användare med tillgång till Assist. Frågor i panelen och konversationsagenten kräver admin.

Återställ genom att ta bort enbart tillagd assistent, vy och resurs samt återställa föregående integration och starta om. Återställ full säkerhetskopia vid behov.

## Frågor i Voice

Uppdatera Voice-serverns app.py och starta om mechmind-voice. Funktionen ask kräver den nya serverversionen. Frågor använder samma lås, GPU-kontroll, modellista och urladdning som utkasten. De innehåller bara aktuell fråga. Inga verkstadsuppgifter hämtas till fria svar. Testet demo använder svenskt espeak-ng och Whisper.

På installationer med sammanbyggd mechmind-media.js behöver även Admin-delen byggas om med ändringen i rules.js. Uppdatera resursens versionsparameter och ladda om webbläsaren. I automatiskt läge väljs funktion efter formulering. Kontrollera knappens text eller välj funktion manuellt. Tidsmätning gäller från start i webbläsaren till uppdatering av resultatet.

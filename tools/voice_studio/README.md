# MechMind Voice Teststudio

Fristående, lokal testtjänst för svenska verkstadsrundor. Påverkar inte HA, Frigate, MQTT eller deras databaser. Kräver Ubuntu med systemd, /ai monterad, NVIDIA-drivrutin, befintlig lokal Ollama och qwen3.8:27b. Reservera cirka 8 GB för miljö, modell och hämtningar. Installera från en granskad version av tools/voice_studio. Avsedd för ett betrott verkstadsnät eller VPN.

## Installera

Kör följande i denna katalog via SSH. Ersätt LAN_IP med den adress som ska användas från mobilen. Välj en stabil privat adress på servern.

    sudo bash install.sh LAN_IP
    sudo sed -n 's/^VOICE_PASSWORD=//p' /etc/mechmind-voice/config

Håll lösenordet privat. Användarnamnet är voice. Första kommandot förbereder en separat Python 3.12-miljö via uv, användaren mmvoice och två systemd-enheter. Befintlig Voice-kod och konfiguration kopieras vid uppdatering till en privat katalog under /opt. Samma adress och lösenord behålls. Pythonmiljön och modellcachen ingår inte i säkerhetskopian. Inga ändringar görs i brandväggen. API:t kräver HTTPS på den valda adressen och TCP-port 7443. Öppna inte porten mot internet. Använd aldrig en publik modell eller OpenAI-nyckel för detta test.

Modellhämtning börjar i bakgrunden och kan ta lång tid. Textläge fungerar under tiden om Ollama är tillgänglig. Efter avbrott kan modelljobbet startas om.

    systemctl status mechmind-voice mechmind-voice-model --no-pager
    sudo journalctl -u mechmind-voice-model -n 25 --no-pager
    sudo systemctl restart mechmind-voice-model

En avslutad modellhämtning med status 0 är normal. Kontrollera tjänsten när Whisper är klar. Kör testet när GPU är ledig. Det skapar syntetiskt svenskt tal med espeak-ng, kör Whisper, testar Qwen två gånger och visar resultat för granskning. Det skapar inga riktiga uppgifter. Skicka inte lösenord eller identifierbara kunduppgifter i felsökningsutskrifter.

    sudo python3 -I /opt/mechmind-voice/selftest.py

## Mobil

Kopiera endast det publika CA-certifikatet via Windows PowerShell, med rätt användare och serveradress.

    scp USER@LAN_IP:/etc/mechmind-voice/MechMind-Voice.crt "$env:USERPROFILE\Downloads\MechMind-Voice.crt"
    Get-FileHash "$env:USERPROFILE\Downloads\MechMind-Voice.crt" -Algorithm SHA256

Jämför med SHA-256-fingeravtrycket från installationen utan kolon. Överför den kontrollerade filen säkert till mobilen. Kopiera aldrig server.key eller config. På Android, sök i Inställningar efter Installera certifikat, välj CA-certifikat och installera den kontrollerade filen. På iOS krävs även full tillit för den installerade profilen. Ett CA-certifikat innebär förtroende på enhetsnivå. Använd en testmobil där du får göra detta och ta bort certifikatet när testet är klart. Den tillfälliga CA-nyckeln raderas efter signering. Servercertifikatet gäller 365 dagar för vald IP. För produktion använd befintlig betrodd HTTPS och individuell inloggning.

Öppna https://LAN_IP:7443/ på samma LAN eller via VPN. Verifiera att webbläsaren accepterar certifikatet före inloggning. Använd vanlig mobilwebbläsare och tillåt mikrofon. Skärmlås eller byte av app kan avbryta inspelningen. Alternativt ladda upp en fil från mobilens röstinspelare. Ingen direkt mikrofon krävs för uppladdning. Max 25 MiB, fem minuter, 6 000 tecken per tolkning. Filformat beror på FFmpeg, bland annat M4A, WAV, MP3 och WebM.

## Drift och avgränsning

Whisper large-v3 använder CPU i INT8. Qwen anropas med Ollamas lokala /api/chat med JSON-schema och utan verktyg. Endast lokalt installerade tillåtna modeller visas. Teststudion behandlar ett jobb åt gången, kontrollerar llama-server via nvidia-smi före AI-tolkning och begär urladdning efter svaret med keep_alive=0. Detta kan påverka andra Ollama-klienters laddtider. Det är ingen gemensam låsning med Frigate eller Cookbook. Kör vid låg belastning. Ingen extern AI-tjänst behövs. Installation och första modellhämtning kräver internet.

Inspelning och text finns i sidans minne tills omladdning. Servern använder en tillfällig ljudfil under avkodningen. Appen har ingen egen kunddatabas och sparar inga inspelningar. Nedladdade filer, delning och urklipp hanteras av enheten. En gemensam HTTP Basic-inloggning är avsedd för pilotdrift. Stäng en privat webbläsarsession för att avsluta åtkomst på en delad mobil.

## JSON-utkast för MechMindApp

Formatet mechmind.voice.draft.v1 är ett importförslag, inte ett verifierat API-avtal. Filen innehåller draft_id, created_at, recorded_at (null vid filuppladdning), input_type, model, whisper_model, timezone, transcript, model_output.tasks, suggested_app_checks och requires_confirmation=true. Hela transkriptet följer med även om en uppgift valts bort. Utkasten innehåller bara valda uppgifter. Exporten skickar inget till Supabase. Alla ärende-ID:n är null. En allmän To-do kan behållas fristående.

Vid import bör MechMindApp kontrollera inloggad verkstad och användare, validera fält och längder, använda draft_id för att undvika dubbletter och visa ändringar vid ny import. Alla *_hint är förslag, aldrig behörigheter eller främmande nycklar. Slå upp fordon, ärende, lyft och person inom verkstaden. Bekräfta datum och tid innan bokning. Relativa tider från uppladdade filer saknar säker referenstid. Att godkänna en To-do ska inte beställa varor eller boka en lift automatiskt.

## Kontroll och avstängning

    python -m unittest -v
    node test_ui.cjs
    sudo systemctl disable --now mechmind-voice.service mechmind-voice-model.service

Lokala tester använder simulerade modellsvar och simulerade webbläsarfunktioner. De kräver Pythonberoenden, ffmpeg och Node 20+. De ersätter inte ett mikrofontest. Avstängning behåller konfiguration, hämtad modell och kod. Starta igen med systemctl enable --now för båda enheterna.

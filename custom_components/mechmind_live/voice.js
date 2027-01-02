/* Local HA pilot. Keep edits in memory and render all user and model text as values. */
class MechMindVoice extends HTMLElement {
 setConfig() {}
 getCardSize(){return 10}
 set hass(h) {
  this.h=h;
  if(this.shadowRoot)return;
  const root=this.attachShadow({mode:'open'});
  if(!h.user.is_admin){root.textContent="Voice är ett administratörstest.";return}
  root.innerHTML=`
<style>
:host{display:block;color:var(--primary-text-color);font:15px/1.5 system-ui;max-width:740px;margin:auto}
*{box-sizing:border-box}section,details{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:18px;padding:18px;margin:10px 6px}
header,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between}
h1,h2,p{margin:4px 0 10px}h1{font-size:25px}h2{font-size:18px}small,label{display:block;font-size:13px;color:var(--secondary-text-color)}
b{font-size:11px;letter-spacing:1.6px;color:var(--primary-color)}button,.pick,select,textarea,input{font:inherit;color:inherit;border:1px solid var(--divider-color);background:var(--card-background-color);border-radius:12px;padding:11px;min-height:45px}
button,.pick,summary{cursor:pointer}button:disabled,.pick:has(:disabled){opacity:.5;cursor:default}
.primary{background:#086961;color:white;border-color:transparent}.hot{background:#ae322e;color:white}
textarea,input:not([type=checkbox]){width:100%;margin:4px 0 9px;font-size:16px}select{max-width:100%}
input[type=checkbox]{width:21px;min-height:21px;vertical-align:middle;accent-color:#086961}
textarea{resize:vertical}output{display:block;margin:10px 0;overflow-wrap:anywhere}
article{border-top:1px solid var(--divider-color);padding:10px 0}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:0 10px}
button,.pick,select{font-weight:550;color:var(--primary-text-color);border-color:var(--secondary-text-color)}
button.primary,button.hot{color:white;border-color:transparent}.row{margin:8px 0}
#send{flex:1;background:#08776b;font-size:17px}#report,#progress{margin:8px 0 0;padding:13px;border-radius:12px;background:var(--secondary-background-color);border-left:4px solid #16a399;white-space:pre-wrap}
#progress{font-size:14px}#progress[data-error=true]{border-color:#e96e52}#report:empty,#progress:empty,[hidden]{display:none}
#summary{scroll-margin:80px}#health{margin-bottom:14px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}
#text{resize:vertical;font-size:16px;line-height:1.55}#mode{flex:1}#refresh{font-size:13px}
@media(max-width:500px){section{padding:14px;margin:6px 3px}h1{font-size:22px}.row button,.pick{flex:auto;text-align:center}#send{flex-basis:100%}}
</style>
<section><header><div><b>MECHMIND LIVE</b><h1>Voice Teststudio</h1></div><button id="refresh">Uppdatera status</button></header>
<small id="health">Hämtar modeller …</small>
<div class="row"><button id="traffic">Dagens in / ut</button><button id="latest">Hämta från Assist</button></div>
<label for="text">Skriv en fråga eller diktera uppgifter</label>
<textarea rows="3" id="text" maxlength="6000" aria-label="Transkription" placeholder="Hur många bilar kom in idag?"></textarea>
<div class="row"><select id="mode" aria-label="Välj funktion"><option value="auto">Automatiskt</option><option value="ask">Fråga AI</option><option value="suggest">Skapa To-do</option><option value="today">Dagens trafik</option></select><button id="send" class="primary">Skicka →</button></div>
<small id="hint"></small>
<div id="summary"><output id="progress" role="status"></output><output id="report" aria-live="polite"></output></div>
</section>
<section>
<header><h2>Ljud och modell</h2><select id="models" aria-label="Modell"></select></header>
<div class="row"><button id="mic" class="primary">● Spela in</button>
<label class="pick">Välj ljudfil<input hidden id="audio" type="file" accept="audio/*,.m4a,.webm,.3gp"></label></div>
<small id="help">Upp till 5 min och 25 MB. Kontrollera texten och tryck på Skicka.</small>
<div class="row"><button id="demo" hidden>Testa Whisper med svenskt tal</button></div>
</section>
<section><header><h2>To-do · Utkast</h2><button id="add">+ Uppgift</button></header>
<button id="previous" hidden>Växla till föregående utkast</button><div id="items"></div><small id="count"></small>
<p>Inget skickas till MechMindApp. JSON innehåller hela transkriptionen, även om du väljer bort en uppgift.</p>
<div class="row"><button id="export" class="primary">Ladda ned JSON</button><button id="share">Dela fil</button><button id="preview">Visa JSON</button></div>
<pre id="json" hidden></pre></section>
`;
  const $=id=>root.getElementById(id), txt=$('text'), info=s=>$('progress').textContent=s;
  let tasks=[],meta,base='',kind='text',recorded=null,rec,timer,busy=false;
  const ws=(op,extra={})=>this.h.callWS({type:'mechmind_live/voice',op,...extra});
  const post=async(path,body)=>{
   const res=await this.h.fetchWithAuth('/api/mechmind_live/voice/'+path,{method:'POST',body});
   if(!res.headers.get('content-type')?.includes('json'))throw Error('HA svarade med HTTP '+res.status);
   const d=await res.json(); if(!res.ok)throw Error(d.error||'Fel vid överföring');return d;
  };
  const supported=!!(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  if(!supported){$('mic').hidden=true;$('help').textContent='Använd Assist eller spela in i Samsungs Röstinspelning och välj filen här. Direktmikrofon i webben kräver HTTPS. Max 5 min, 25 MB.'}
  function lock(v){
   busy=v;
   root.querySelectorAll('button,input,textarea,select').forEach(el=>el.disabled=v);
   $('send').disabled=v;
   if(rec?.state==='recording')$('mic').disabled=false;
  }
  const hasTraffic=q=>/\b(passager|fordonslogg|infarter|utfarter|trafik|in och ut|in eller ut|in\/ut)\b|(?:hur många|vilka).*(?:bil|fordon|kört|kom|åkt|körde|passera| in| ut)/i.test(q);
  const isTask=q=>/^(?:beställ|boka|lägg|kom ihåg|påminn|glöm|köp|be |skapa|fixa|ring|notera|kontakta|kontrollera|byt|kostnadsför|skicka|ordna|hämta|sätt)|\b(?:to-?do|att göra)\b/i.test(q);
  function route(){
   const q=txt.value.trim(),manual=$('mode').value;
   if(manual!=='auto')return manual;
   if(/^(?:vad|varför|förklara|beskriv|hur fungerar|vad betyder)\s/i.test(q)&&!hasTraffic(q))return 'ask';
   if(isTask(q))return 'suggest';
   if(hasTraffic(q))return 'today';
   return !q||/^(hur|vad|var|kan|vilk|när|vem|är |finns|beskriv|förklara|berätta|ge |varför|ska |bör |hej)|\?$/i.test(q)?'ask':'suggest'
  }
  function hint(){
   const mode=route();
   $('send').textContent=({ask:'Fråga AI',today:'Visa dagens trafik',suggest:'Skapa To-do'})[mode]+' →';
   $('hint').textContent=({ask:'Fritt svar från vald AI. Den har ingen åtkomst till dina ärenden.',today:'Läser dagens antal in och ut direkt från fordonsloggen.',suggest:'AI skapar redigerbara utkast. Inget bokas eller skickas.'})[mode]+' Enter skickar. Skift + Enter ger ny rad.';
  }
  $('mode').onchange=hint;
  const report=t=>$('report').textContent=t;
  async function run(label,fn,focus=false){
   if(busy)return;lock(true);
   const start=performance.now(),secs=()=>((performance.now()-start)/1000).toFixed(2).replace('.',',')+' s';
   $('progress').dataset.error='false';
   if(focus)report('');
   const tick=()=>info(label+' … '+secs());tick();const id=setInterval(tick,250);
   if(focus)$('summary').scrollIntoView({block:'nearest'});
   try{const msg=await fn();info((msg||'Klart')+' · '+secs())}
   catch(e){$('progress').dataset.error='true';info((e.message||'Kunde inte slutföra. Försök igen.')+' · '+secs());if(label.includes('status'))$('health').textContent='Ingen kontakt med AI-servern.'}
   finally{clearInterval(id);lock(false);hint();if(focus||$('progress').dataset.error==='true')$('summary').scrollIntoView({block:'nearest'})}
  }
  function status(d){
   const prev=$('models').value;
   $('models').replaceChildren(...(d.models||[]).map(m=>new Option(m,m)));
   if(d.models?.includes(prev))$('models').value=prev;
   $('demo').hidden=!d.features?.includes('demo');
   $('health').textContent=d.configured===false?'AI saknas. Kontakta administratören. Dagens trafik fungerar.':
    'Whisper '+d.whisper+' · '+(d.busy?'AI upptagen':d.models.length?'AI redo':'Modell saknas');
  }
  $('refresh').onclick=()=>run('Hämtar status',async()=>{status(await ws('status'));return 'Status uppdaterad'});
  function traffic(q){return run('Läser fordonsloggen',async()=>{report((await ws('today',{text:q})).answer);return 'Fordonslogg'},true)}
  $('traffic').onclick=()=>traffic('');
  $('demo').onclick=()=>run('Whisper tolkar testtal',async()=>{

   const d=await ws('demo');txt.value=base=d.text;kind='demo';recorded=null;$('mode').value='auto';
   report(d.text);return 'Testtal transkriberat. Granska texten och tryck på Skapa To-do';
  },true);
  const fields={title:'Uppgift',plate:'Regnummer',vehicle_hint:'Fordon',assignee_hint:'Ansvarig',time_hint:'När',lift_hint:'Lyft',ticket_hint:'Ärende',question:'Följdfråga'};
  function begin(model,created=new Date().toISOString()){
   meta={transcript:txt.value,transcript_edited:txt.value!==base,recorded_at:recorded,input_type:kind,whisper_model:recorded||['upload','demo'].includes(kind)?'large-v3':null,model,created_at:created,draft_id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')};
  }
  function changed(){
   $('json').hidden=true;$('json').textContent='';
   $('count').textContent=tasks.filter(t=>t.use).length+' av '+tasks.length+' valda';
  }
  function draw(){
   changed();$('items').replaceChildren();
   tasks.forEach(({data,use},i)=>{
    const card=document.createElement('article');
    card.innerHTML='<label><input type="checkbox"> Ta med uppgift '+(i+1)+'</label><div class="fields"></div>';
    const check=card.querySelector('input');check.checked=use;
    check.onchange=()=>{tasks[i].use=check.checked;changed()};
    for(const [key,name] of Object.entries(fields)){
     const label=document.createElement('label'),input=document.createElement('input');
     label.textContent=name;input.value=data[key]||'';input.maxLength=key==='title'?240:500;
     input.oninput=()=>{data[key]=input.value.trim()||null;changed()};
     label.append(input);card.lastChild.append(label);
    }
    $('items').append(card);
   })
  }
  let previous=null;
  $('previous').onclick=()=>{
   if(!previous)return;
   const old={tasks,meta};({tasks,meta}=previous);previous=old;
   txt.value=meta.transcript;kind=meta.input_type;recorded=meta.recorded_at;redrawDraft();
  };
  function redrawDraft(){draw();hint();report('');info('Återställt utkast. Du kan växla tillbaka.')}

  txt.oninput=()=>{hint();report('');info(tasks.length?'Utkastet finns kvar. Du kan växla tillbaka efter nästa analys.':'')};
  txt.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('send').click()}};
  $('add').onclick=()=>{if(!tasks.length)begin('manual');tasks.push({use:true,data:{}});draw()};
  function show(d,created){
   if(!d.tasks.length){report('Jag hittade ingen uppgift. Välj Fråga AI för ett fritextsvar eller skriv till exempel ”Beställ däck till ABC123”.');return 'Inga nya utkast'}
   if(tasks.length){previous={tasks,meta};$('previous').hidden=false}
   begin(d.model,created);tasks=d.tasks.map(data=>({use:true,data}));
   const lifts=[...txt.value.matchAll(/\blyft\s+(?:nummer\s+)?(ett|en|två|tre|fyra|fem|sex|sju|åtta|nio|tio|\d{1,2})(?=\s|[.,!?]|$)/gi)];
   const targets=tasks.filter(t=>/\blyft\b/i.test(t.data.title));
   if(lifts.length===1&&targets.length===1){
    const t=targets[0].data,[label,n]=lifts[0];
    if(!t.lift_hint)t.lift_hint=label;
    if(t.time_hint?.toLowerCase().startsWith(n.toLowerCase()+' '))t.time_hint=t.time_hint.slice(n.length).trim()||null;
   }
   draw();report(tasks.map(({data:t},i)=>(i+1)+'. '+[t.title,t.plate,t.assignee_hint,t.lift_hint,t.time_hint].filter(Boolean).join(' · ')).join('\n')+'\n\nGranska och exportera nedan.');return tasks.length+' förslag från '+d.model
  }
  $('send').onclick=()=>{
   const q=txt.value.trim(),op=route(),model=$('models').value;
   if(op==='today')return traffic(q);
   if(!q){info('Skriv en fråga eller uppgift först.');txt.focus();return}
   run((op==='ask'?'Väntar på svar från ':'Skapar utkast med ')+model,async()=>{
    if(!model)throw Error('Ingen modell tillgänglig. Uppdatera status.');

    const d=await ws(op,{text:q,model});
    if(op==='suggest')return show(d);
    report(d.answer);return 'Svar från '+model;
   },true)
  };
  $('latest').onclick=()=>run('Hämtar',async()=>{
   const {draft}=await ws('latest');if(!draft)throw Error('Inget Assist-utkast för ditt konto de senaste 30 minuterna.');

   txt.value=base=draft.text;kind='assist';recorded=null;return show(draft.result,draft.created);
  });
  function upload(file,source,at){
   return run('Whisper tolkar ljudet',async()=>{
    if(!file.size||file.size>25*1024*1024)throw Error('Tom fil eller över 25 MB.');
 
    const d=await post('audio',file);txt.value=base=d.text;kind=source;recorded=at;$('mode').value='auto';report('Granska transkriptionen och skicka.');
    return 'Whisper · '+d.seconds+' s ljud';
   })
  }
  $('audio').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)upload(f,'upload',null)};
  $('mic').onclick=async()=>{
   if(rec?.state==='recording'){rec.stop();return}
   let stream;lock(true);
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const chunks=[],at=new Date().toISOString();rec=new MediaRecorder(stream);
    rec.ondataavailable=e=>chunks.push(e.data);
    rec.onstop=()=>{clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());$('mic').textContent='● Spela in';$('mic').classList.remove('hot');lock(false);if(this.isConnected)upload(new Blob(chunks,{type:rec.mimeType}),'microphone',at)};
    rec.start();lock(true);$('mic').textContent='■ Stoppa';$('mic').classList.add('hot');info('Spelar in …');
    timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},299000);
   }catch{stream?.getTracks().forEach(t=>t.stop());lock(false);info('Kontrollera mikrofonbehörigheten eller välj en fil.')}
  };
  this.stop=()=>{if(rec?.state==='recording')rec.stop()};
  function serialize(){
   const checks=[],selected=tasks.filter(t=>t.use).map(({data},i)=>{
    const t=Object.fromEntries(Object.keys(fields).map(k=>[k,data[k]||null]));
    if(!t.title)throw Error('Fyll i titel för alla valda uppgifter.');
    if(t.plate){t.plate=t.plate.toUpperCase().replace(/\s/g,'');if(!/^[A-Z]{3}\d{2}[A-Z0-9]$/.test(t.plate))throw Error('Kontrollera '+t.plate+' eller flytta det till Fordon.')}
    if(t.question)checks.push({task_index:i,confirm:t.question});return {...t,ticket_id:null};
   });
   if(!selected.length)throw Error('Välj minst en uppgift.');
   return JSON.stringify({...meta,example_version:1,schema_version:'mechmind.voice.draft.v1',locale:'sv-SE',timezone:this.h.config.time_zone,model_output:{status:'draft',tasks:selected},requires_confirmation:true,suggested_app_checks:checks},null,2)
  }
  for(const id of ['preview','share','export'])$(id).onclick=()=>run('Förbereder',async()=>{
   const json=serialize.call(this);$('json').textContent=json;$('json').hidden=false;
   if(id==='preview')return 'JSON visas nedan';
   const f=new File([json],'MechMind-'+meta.draft_id+'.json',{type:'application/json'});
   if(id==='share'){
    if(!navigator.canShare?.({files:[f]}))throw Error('Välj Ladda ned JSON eller kopiera texten nedan.');
    await navigator.share({files:[f]});return 'Delning öppnad';
   }
   const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return 'Nedladdning begärd';
  });
  draw();hint();$('refresh').click();
 }
 disconnectedCallback(){this.stop?.()}
}
if(!customElements.get('mechmind-voice'))customElements.define('mechmind-voice',MechMindVoice);

class VoiceAdmin extends HTMLElement {
 set hass(h) {
  if(!h?.user?.is_admin || this.shadowRoot)return;
  const r=this.attachShadow({mode:'open'});
  r.innerHTML=`<style>
  :host{display:block;color:var(--primary-text-color);padding:16px;max-width:820px;margin:auto}
  section{padding:18px;border:1px solid var(--divider-color);border-radius:16px;background:var(--card-background-color)}
  h2{margin:0}output{display:block;white-space:pre-wrap;margin:12px 0}
  summary,button{cursor:pointer}details{margin-top:16px}input,button{font:inherit;box-sizing:border-box;border-radius:10px;padding:12px;border:1px solid var(--divider-color);color:inherit;background:var(--secondary-background-color)}
  input{width:100%;margin-bottom:12px}a{color:var(--primary-color);display:inline-block;margin:12px}
  </style><section><h2>MechMind Voice · AI-server</h2><output role="status"></output>
  <button id="test">Testa Voice</button><a href="/mechmind-fordonslogg/voice">Öppna Voice ↗</a>
  <details><summary>Anslut eller byt AI-server</summary>
  <p>Ange privat anslutningsrad från ha_pair.py på en betrodd anslutning. Den innehåller lösenordet. HA sparar bara en verifierad anslutning.</p>
  <input type="password" aria-label="Anslutningsrad" autocomplete="off"><button id="save">Verifiera och spara</button></details></section>`;
  const q=s=>r.querySelector(s),out=q('output'),input=q('input');
  const run=async save=>{
   q('#test').disabled=q('#save').disabled=true;out.textContent='Verifierar …';
   try{
    let d;
    if(save){
     const body=input.value.trim();input.value='';
     if(!body)throw Error('Ange anslutningsraden.');
     const res=await h.fetchWithAuth('/api/mechmind_live/voice/setup',{method:'POST',body});
     d=await res.json();if(!res.ok)throw Error(d.error||'Kontrollera anslutningen.');
    }else d=await h.callWS({type:'mechmind_live/voice',op:'status'});
    q('details').open=d.configured===false;
    out.textContent=d.configured===false?'Inte ansluten.':'Ansluten · Whisper '+d.whisper+' · '+(d.busy?'Upptagen':'Redo')+'\n'+d.models.join(' · ')+'\n'+(d.features?.includes('ask')?'Fria AI-svar tillgängliga':'Uppdatera Voice-servern för fria AI-svar');
   }catch(e){out.textContent=e.message||'Kunde inte nå AI-servern.'}
   finally{q('#test').disabled=q('#save').disabled=false}
  };
  q('#test').onclick=()=>run(false);q('#save').onclick=()=>run(true);run(false);
 }
}
if(!customElements.get('mechmind-voice-admin'))customElements.define('mechmind-voice-admin',VoiceAdmin);

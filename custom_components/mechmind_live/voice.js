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
#progress{position:sticky;bottom:8px;background:#163e49;color:white;border-radius:12px;padding:10px;margin:6px;z-index:3}
#progress:empty,[hidden]{display:none}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}
</style>
<section><header><div><b>MECHMIND LIVE  /  PILOT</b><h1>Voice Teststudio</h1></div><button id="refresh">Kontrollera AI</button></header>
<small id="health">Ansluter …</small>
<div class="row"><button id="traffic">Dagens in / ut</button><button id="latest">Hämta från Assist</button></div>
<output id="report" aria-live="polite"></output></section>
<section><h2>1 · Tala eller skriv</h2>
<div class="row"><button id="mic" class="primary">● Spela in</button>
<label class="pick">Välj ljudfil<input hidden id="audio" type="file" accept="audio/*,.m4a,.webm,.3gp"></label></div>
<small id="help">Upp till 5 min och 25 MB. Nytt ljud ersätter text och förslag.</small>
<textarea rows="4" id="text" maxlength="6000" aria-label="Transkription" placeholder="Hur många bilar körde in idag? Eller säg Beställ däck till ABC123 och be Tim boka lyft två."></textarea>
<div class="row"><select id="models" aria-label="Modell"></select><button id="ask">Fråga om in / ut</button><button id="suggest" class="primary">Skapa To-do</button></div>
<small>Frågor summerar dagens passager direkt från HA. Förslag går via vald modell. Ny analys ersätter befintliga förslag.</small>
</section>
<section><header><h2>2 · Granska utkast</h2><button id="add">+ Uppgift</button></header>
<div id="items"></div><small id="count"></small>
<p>Inget skickas till MechMindApp. JSON innehåller hela transkriptionen, även om du väljer bort en uppgift.</p>
<div class="row"><button id="export" class="primary">Ladda ned JSON</button><button id="share">Dela fil</button><button id="preview">Visa JSON</button></div>
<pre id="json" hidden></pre></section>
<details id="setup"><summary>Inställningar · Anslut AI-server</summary>
<p>Klistra in den privata anslutningsraden från SSH på en betrodd anslutning. Den sparas i HA och visas aldrig igen.</p>
<input id="secret" type="password" aria-label="Anslutningsrad" autocomplete="off"><button id="connect">Verifiera och spara</button></details>
<output id="progress" role="status"></output>`;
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
   $('suggest').disabled=v||!$('models').value;
   if(rec?.state==='recording')$('mic').disabled=false;
  }
  async function run(label,fn){
   if(busy)return;lock(true);const start=performance.now();info(label+' …');
   try{const msg=await fn();info((msg||'Klart')+' · '+((performance.now()-start)/1000).toFixed(2)+' s')}
   catch(e){info(e.message||'Kunde inte slutföra. Försök igen.')}
   finally{lock(false)}
  }
  function status(d){
   $('models').replaceChildren(...(d.models||[]).map(m=>new Option(m,m)));
   $('setup').open=d.configured===false;
   $('health').textContent=d.configured===false?'Anslut AI under Inställningar. Dagens trafik och manuella utkast fungerar redan.':
    'Whisper '+d.whisper+' · '+d.models.length+' modeller · '+(d.busy?'Upptagen':'Redo');
  }
  $('refresh').onclick=()=>run('Hämtar status',async()=>status(await ws('status')));
  $('connect').onclick=()=>run('Verifierar',async()=>{
   const value=$('secret').value.trim();$('secret').value='';status(await post('setup',value));return 'AI ansluten';
  });
  const ask=q=>run('Läser fordonsloggen',async()=>{$('report').textContent=(await ws('today',{text:q})).answer;return 'Fordonslogg läst'});
  $('traffic').onclick=()=>ask('');$('ask').onclick=()=>ask(txt.value);
  const fields={title:'Uppgift',plate:'Regnummer',vehicle_hint:'Fordon',assignee_hint:'Ansvarig',time_hint:'När',lift_hint:'Lyft',ticket_hint:'Ärende',question:'Följdfråga'};
  function begin(model,created=new Date().toISOString()){
   meta={model,created_at:created,draft_id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')};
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
  const replace=()=>!tasks.length||confirm('Ersätt befintliga utkast?');
  txt.oninput=()=>{if(tasks.length){tasks=[];draw();info('Texten är ändrad. Skapa nya förslag.')}};
  $('add').onclick=()=>{if(!tasks.length)begin('manual');tasks.push({use:true,data:{}});draw()};
  function show(d,created){begin(d.model,created);tasks=d.tasks.map(data=>({use:true,data}));draw();return tasks.length+' förslag'}
  $('suggest').onclick=()=>run('Analyserar',async()=>{
   if(!txt.value.trim())throw Error('Skriv eller spela in först.');
   if(!replace())return 'Avbrutet';
   return show(await ws('suggest',{text:txt.value,model:$('models').value}));
  });
  $('latest').onclick=()=>run('Hämtar',async()=>{
   const {draft}=await ws('latest');if(!draft)throw Error('Inget Assist-utkast för ditt konto de senaste 30 minuterna.');
   if(!replace())return 'Avbrutet';
   txt.value=base=draft.text;kind='assist';recorded=null;return show(draft.result,draft.created);
  });
  function upload(file,source,at){
   return run('Whisper tolkar ljudet',async()=>{
    if(!file.size||file.size>25*1024*1024)throw Error('Tom fil eller över 25 MB.');
    if(!replace())return 'Avbrutet';
    const d=await post('audio',file);txt.value=base=d.text;kind=source;recorded=at;tasks=[];draw();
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
   return JSON.stringify({...meta,example_version:1,schema_version:'mechmind.voice.draft.v1',recorded_at:recorded,input_type:kind,locale:'sv-SE',timezone:this.h.config.time_zone,whisper_model:recorded||kind==='upload'?'large-v3':null,transcript:txt.value,transcript_edited:txt.value!==base,model_output:{status:'draft',tasks:selected},requires_confirmation:true,suggested_app_checks:checks},null,2)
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
  draw();$('refresh').click();
 }
 disconnectedCallback(){this.stop?.()}
}
if(!customElements.get('mechmind-voice'))customElements.define('mechmind-voice',MechMindVoice);

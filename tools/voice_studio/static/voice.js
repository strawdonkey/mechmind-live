'use strict';
const $=id=>document.getElementById(id);
let runs=[], current=null, busy=false, recording=false, recorder, timer, start,
    clip, clipURL, inputType='text', recordedAt=null, baseText='',whisper=null, dirty=false;
const example='ABC 123, beställ däck, lägg på to-do. WR 589, boka på Tim imorgon och lyft två vid tolv. Glöm inte att kostnadsföra extraljusen på J-bils Vito.';
const canRecord=window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder;
function info(s,err=false){$('info').textContent=s;$('info').className=err?'error':''}
function setBusy(state){
 busy=state;
 for(const id of ['sample','text','analyze','model','upload','reset','retry','add'])$(id).disabled=state||recording;
 $('record').disabled=state||!canRecord;
 $('analyze').disabled=state||recording||!$('model').value||!$('text').value.trim()||$('text').value.length>6000;
 $('results').inert=state||recording;
}
function el(tag,txt='',cls=''){
 const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e;
}
async function request(path,body){
 const r=await fetch('/api/'+path,body?{method:'POST',headers:{'X-MechMind-Voice':'1','Content-Type':typeof body==='string'?'application/json':'application/octet-stream'},body}:{});
 const data=await r.json();if(!r.ok)throw Error(data.detail||'Anropet misslyckades.');return data;
}
async function status(){
 try{
  const d=await request('status'),old=$('model').value;
  $('model').replaceChildren();
  for(const name of d.models)$('model').append(new Option(name,name));
  if(!d.models.length)$('model').append(new Option('Ingen lokal modell tillgänglig',''));
  if(d.models.includes(old))$('model').value=old;
  $('health').textContent=d.models.length?(d.whisper==='klar'?'● Lokal AI':'Whisper '+d.whisper):'Ollama saknas';
  if(d.whisper==='hämtas')setTimeout(status,15000);
  if(d.whisper==='fel')info('Whisper kunde inte laddas. Textläget fungerar fortfarande.',true);
  if(!d.models.length)info('Kontrollera att Ollama är igång och läs om sidan.',true);
 }catch{$('health').textContent='Ej ansluten';info('Servern svarar inte. Läs om sidan.',true)}
 setBusy(busy);
}
function clearClip(){
 if(clipURL)URL.revokeObjectURL(clipURL);
 clipURL=clip=null;$('preview').pause();$('preview').removeAttribute('src');$('preview').hidden=$('audioInfo').hidden=true;
 $('clock').textContent='00:00';whisper=null;$('elapsed').textContent='';
}
function resetRuns(){runs=[];current=null;render()}
function count(){const n=$('text').value.length;$('count').textContent=n+' / 6 000';$('count').className=n>6000?'error':'';setBusy(busy)}
function replaceText(text,type){
 $('text').value=text;baseText=text;inputType=type;dirty=!!text;resetRuns();count();
}
const replaceOK=()=>!dirty||confirm('Ersätta nuvarande text och förslag? Ladda ned först om du vill behålla dem.');
$('reset').onclick=()=>{if(replaceOK()){clearClip();recordedAt=null;replaceText('','text');info('')}};
$('sample').onclick=()=>{if(replaceOK()){clearClip();recordedAt=null;replaceText(example,'text_example');info('Exempeltext. Du kan ändra den innan du skapar förslag.')}};
$('text').oninput=()=>{dirty=true;count();if(current)update()};
$('model').onchange=()=>setBusy(busy);
$('upload').onclick=()=>$('file').click();
$('file').onchange=()=>{
 const f=$('file').files[0];$('file').value='';
 if(!f||!replaceOK())return;
 if(f.size>25*1024*1024)return info('Ljudfilen är större än 25 MB.',true);
 useClip(f,'upload',null);
};
async function useClip(blob,type,at){
 clearClip();clip=blob;clipURL=URL.createObjectURL(clip);
 $('preview').src=clipURL;$('preview').hidden=$('audioInfo').hidden=false;
 $('soundLabel').textContent=(blob.size/1048576).toFixed(2)+' MB';recordedAt=at;
 replaceText('',type);dirty=true;await doSpeech();
}
$('retry').onclick=()=>{if((!$('text').value&&!current)||replaceOK())doSpeech()};
async function doSpeech(){
 setBusy(true);info('Whisper lyssnar på inspelningen …');
 try{
  const d=await request('speech',clip);
  replaceText(d.text,inputType);whisper='large-v3';
  $('elapsed').textContent=d.seconds+' s ljud · '+d.elapsed+' s tolkning';
  info('Kontrollera namn, registreringsnummer och tider innan du fortsätter.');
 }catch(e){info(e.message,true)}
 finally{setBusy(false)}
}
function finish(){
 clearInterval(timer);recording=false;$('record').classList.remove('live');
 $('record').setAttribute('aria-label','Starta inspelning');$('recordText').textContent='Tryck för att spela in';
 recorder?.stream.getTracks().forEach(t=>t.stop());setBusy(false);
}
function stop(){if(recorder?.state==='recording'){clearInterval(timer);recorder.stop();setBusy(true)}}
$('record').onclick=async()=>{
 if(recording)return stop();
 if(!replaceOK())return;
 setBusy(true);info('');$('preview').pause();let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
  const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
  recorder=new MediaRecorder(stream,mimeType?{mimeType}:{});const parts=[];let size=0,broken=false;
  recorder.ondataavailable=e=>{if(e.data.size){parts.push(e.data);size+=e.data.size;if(size>24*1024*1024)stop()}};
  recorder.onerror=()=>{broken=true;finish();info('Inspelningen avbröts. Försök igen.',true)};
  recorder.onstop=()=>{
   const blob=new Blob(parts,{type:recorder.mimeType||parts[0]?.type});finish();
   if(!broken&&blob.size)useClip(blob,'microphone',new Date(start).toISOString());
   else info('Tom eller avbruten inspelning.',true);
  };
  recorder.start(1000);start=Date.now();recording=true;
  $('recordText').textContent='Tryck för att stoppa';$('record').setAttribute('aria-label','Stoppa inspelning');
  $('clock').textContent='00:00';$('record').classList.add('live');
  timer=setInterval(()=>{const t=Math.floor((Date.now()-start)/1000);
   $('clock').textContent=[Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':');
   if(t>=298)stop();
  },300);setBusy(false);
 }catch(e){stream?.getTracks().forEach(t=>t.stop());finish();info('Kunde inte öppna mikrofonen. Kontrollera HTTPS och mikrofonbehörigheten eller välj en ljudfil.',true)}
};
if(!canRecord){$('recordText').textContent='Mikrofonen kräver en säker anslutning';info('Använd HTTPS med betrott certifikat eller välj en ljudfil.',true)}
$('analyze').onclick=async()=>{
 const text=$('text').value.trim(),model=$('model').value;
 setBusy(true);info('Tolkar med '+model+' …');
 try{
  const d=await request('suggest',JSON.stringify({text,model}));
  newRun(model,text,d.tasks,d.elapsed);info(d.tasks.length?'Kontrollera förslagen nedan.':'Inga tydliga uppgifter. Du kan lägga till en egen.');
  if(matchMedia('(max-width:800px)').matches)$('results').scrollIntoView();
 }catch(e){info(e.message,true)}finally{setBusy(false)}
};
function newRun(model,text,tasks,elapsed){
 current={model,text,elapsed,created:new Date().toISOString(),id:crypto.randomUUID(),tasks:tasks.map(data=>({use:true,data}))};
 runs.push(current);dirty=true;render();
}
function emptyTask(){return {title:'',vehicle_hint:null,plate:null,assignee_hint:null,time_hint:null,lift_hint:null,ticket_hint:null,question:null,ticket_id:null}}
$('add').onclick=()=>{
 if(!current)newRun(null,$('text').value.trim(),[],0);
 current.tasks.push({use:true,data:emptyTask()});dirty=true;render();
 $('cards').lastChild.querySelector('input[type=text]').focus();
};
const valid=p=>/^[A-Z]{3}[0-9]{2}[0-9A-Z]$/.test(p);
function question(d){
 if(d.plate&&!valid(d.plate))return 'Kontrollera registreringsnumret. Osäker skylt exporteras bara som fordonstext.';
 if(d.question)return d.question;
 if(d.vehicle_hint&&!d.plate)return 'Vilket fordon gäller det? Kopplingen kan göras senare.';
 if(d.time_hint||d.assignee_hint||d.lift_hint)return 'Kontrollera tid, tilldelning och eventuell lyft innan bokning.';
 return '';
}
function field(key,title,value,task){
 const label=el('label',title),input=el('input');input.type='text';input.value=value||'';input.autocomplete='off';
 if(key==='plate')input.autocapitalize='characters';
 input.oninput=()=>{
  const text=input.value.trim();task.data[key]=text||null;
  if(key==='plate')task.data.plate=text.toUpperCase().replace(/[ -]/g,'')||null;
  dirty=true;update();
 };
 label.append(input);return label;
}
function render(){
 $('tabs').replaceChildren();$('cards').replaceChildren();$('exportInfo').textContent='';
 runs.forEach((run,i)=>{
  const b=el('button',(run.model||'Egen')+' · '+(i+1)+(run.elapsed?' · '+run.elapsed+' s':''),run===current?'selected':'');
  b.onclick=()=>{current=run;render()};$('tabs').append(b);
 });
 $('empty').hidden=!!current;$('export').hidden=!current;
 if(current)current.tasks.forEach((t,i)=>{
  const a=el('article'),h=el('div','','taskhead'),c=el('input'),l=el('label'),remove=el('button','Ta bort','link');
  c.type='checkbox';c.checked=t.use;c.onchange=()=>{t.use=c.checked;update()};
  remove.onclick=()=>{current.tasks.splice(i,1);render()};
  l.append(c,'Uppgift '+(i+1));h.append(l,remove);a.append(h,field('title','Att göra',t.data.title,t));
  const fields=el('div','','pair');
  for(const [key,title] of Object.entries({plate:'Regnr',vehicle_hint:'Fordon / ledtråd',assignee_hint:'Ansvarig',time_hint:'När',lift_hint:'Lyft',ticket_hint:'Ärende (valfritt)'})){
   fields.append(field(key,title,t.data[key],t));
  }
  a.append(fields,field('question','Följdfråga',t.data.question,t),el('div','','ask'));$('cards').append(a);
 });
 update();
}
function output(){
 const checks=[],tasks=current.tasks.filter(t=>t.use).map(({data},i)=>{
  const d={...emptyTask(),...data,ticket_id:null};const ask=question(d);
  if(d.plate&&!valid(d.plate)){d.vehicle_hint=[d.vehicle_hint,d.plate].filter(Boolean).join(' · ');d.plate=null}
  if(ask)checks.push({task_index:i,confirm:ask});
  return d;
 });
 return {example_version:1,schema_version:'mechmind.voice.draft.v1',draft_id:current.id,created_at:current.created,
  recorded_at:recordedAt,input_type:inputType,locale:'sv-SE',timezone:'Europe/Stockholm',
  model:current.model,whisper_model:whisper,transcript:current.text,transcript_edited:current.text!==baseText.trim(),
  model_output:{status:'draft',tasks},suggested_app_checks:checks,requires_confirmation:true};
}
function update(){
 if(!current){$('n').textContent='';$('json').textContent='';return}
 [...$('cards').children].forEach((a,i)=>{
  const t=current.tasks[i],ask=a.querySelector('.ask');a.classList.toggle('off',!t.use);
  ask.textContent=question(t.data);ask.hidden=!ask.textContent||!t.use;
 });
 const data=output(),tasks=data.model_output.tasks;
 $('n').textContent='· '+tasks.length;
 const stale=$('text').value.trim()!==current.text;
 const issue=stale?'Texten har ändrats. Skapa nya förslag eller återställ texten.':!tasks.length?'Markera minst en uppgift.':tasks.some(t=>!t.title)?'Skriv en rubrik för varje vald uppgift.':'';
 $('notice').textContent=issue||tasks.length+' valda · '+data.suggested_app_checks.length+' att kontrollera. Filen innehåller hela transkriptet, även text för bortvalda uppgifter.';
 $('notice').className=issue?'error':'';
 $('json').textContent=issue?'':JSON.stringify(data,null,2);
 for(const id of ['download','share','copy'])$(id).disabled=!!issue;
 $('exportInfo').textContent='';
}
const fileData=()=>new File([$('json').textContent],'MechMind-ToDo-'+current.id.slice(0,8)+'.json',{type:'application/json'});
$('download').onclick=()=>{
 const file=fileData(),url=URL.createObjectURL(file),a=el('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);$('exportInfo').textContent='Nedladdning begärd. Kontrollera dina hämtade filer.';
};
$('share').onclick=async()=>{
 const files=[fileData()];
 if(!navigator.canShare?.({files})){$('exportInfo').textContent='Mobilen kan inte dela JSON direkt. Ladda ned filen först.';return}
 try{await navigator.share({files})}catch(e){if(e.name!=='AbortError')$('exportInfo').textContent='Delning misslyckades. Välj nedladdning.'}
};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('json').textContent);$('exportInfo').textContent='JSON kopierad.'}catch{$('exportInfo').textContent='Öppna förhandsvisningen och kopiera texten manuellt.'}};
window.addEventListener('beforeunload',e=>{if(dirty||recording){e.preventDefault();e.returnValue=true}});
setBusy(false);status();

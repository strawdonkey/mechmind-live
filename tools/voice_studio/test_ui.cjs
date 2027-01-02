// Test the production event handlers in Node without a real microphone or GPU.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/static/index.html','utf8');
const ids={};let micStopped=false,didDownload=false;
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.textContent='';this.classList={add(){},remove(){},toggle(){}}}
 setAttribute(){}
 append(...items){this.children.push(...items);if(this.tag==='select'&&this.children.length===1)this.value=items[0].value}
 replaceChildren(){this.children=[]}
 querySelector(s){return this.children.find(x=>x.className===s.slice(1))}
 pause(){}
 removeAttribute(){}
 click(){if(this.tag==='a')didDownload=true;else return this.onclick()}
 remove(){}
}
for(const [,tag,id] of html.matchAll(/<(\w+)[^>]* id="([^"]+)"/g))ids[id]=new Element(tag);
class Recorder{
 constructor(stream){this.stream=stream;this.mimeType='audio/webm'}
 static isTypeSupported(){return true}
 start(){this.state='recording'}
 stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
}
const fake={
 window:{isSecureContext:true,addEventListener(){},MediaRecorder:Recorder},MediaRecorder:Recorder,
 document:{getElementById:id=>ids[id],createElement:tag=>new Element(tag),body:new Element('body')},
 navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){micStopped=true}}]})}},
 Option:class{constructor(l,v){this.value=v}}, setInterval:()=>1,clearInterval(){},setTimeout(){},
 confirm:()=>true,matchMedia:()=>({matches:false}),crypto:require('node:crypto').webcrypto,
 File:require('node:buffer').File,Blob,URL,
 fetch:async(url,params)=>({ok:true,json:async()=>{
 if(url==='/api/status')return {models:['qwen3.8:27b','gemma4:26b'],whisper:'klar'};
 if(url==='/api/speech')return {text:'WR 589, boka på Tim.',seconds:5,elapsed:1};
 return {model:JSON.parse(params.body).model,elapsed:3,tasks:[{title:'Boka',plate:'WR589',vehicle_hint:'WR 589',assignee_hint:'Tim'},{title:'Ring kund'}]};
 }})
};
vm.createContext(fake);
vm.runInContext(fs.readFileSync(__dirname+'/static/voice.js','utf8'),fake);
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 await tick();await ids.record.click();await ids.record.click();await tick();
 assert(micStopped);assert.match(ids.text.value,/Tim/);
 await ids.analyze.click();ids.model.value='gemma4:26b';await ids.analyze.click();
 assert.equal(ids.tabs.children.length,2);
 const d=JSON.parse(ids.json.textContent);
 assert.equal(d.model_output.tasks[0].plate,null);assert(d.requires_confirmation);
 assert.equal(d.model_output.tasks[1].ticket_id,null);
 assert.equal(d.model,'gemma4:26b');ids.tabs.children[0].click();
 assert.equal(JSON.parse(ids.json.textContent).model,'qwen3.8:27b');
 ids.download.click();assert(didDownload);
 ids.text.value='Rättad text';ids.text.oninput();assert(ids.download.disabled);
 console.log('PASS simulated recording, proposals, review, comparison and JSON');
})().catch(e=>{console.error(e);process.exitCode=1});

// MechMind Live · local HA panel. No dependencies or network calls outside hass.callWS.
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const entries = Object.entries, keys = Object.keys, own = Object.hasOwn;
const copy = v => JSON.parse(JSON.stringify(v));
const titles = new Map(Object.entries({ute:"Utomhus",inne:"Inomhus",grind:"Grind",gard:"Gård",
  port1_ute:"Port 1 · ute",port1_inne:"Port 1 · inne",port2_ute:"Port 2 · ute",
  port2_inne:"Port 2 · inne",hall:"Verkstadshall",lyft1:"Lyft 1"}));
const title = (obj,k) => own(obj,k) ? (obj[k].name || titles.get(k) || k) : k;
const palette = ["#1986c9","#0d9882","#9761cd","#cf7c19","#cc547c"];
const modes = {map:"Karta",areas:"Områden",locations:"Platser",cameras:"Kameror",routes:"Flöden",simulation:"Testsekvens"};
const singular = {areas:"område",locations:"plats",cameras:"kamera",routes:"flöde",simulation:"teststeg"};
const statuses = new Map(entries({observed:"Första observation",confirmed:"Flytt",support:"Stöd",conflict:"Konflikt",
  expired:"Tiden gick ut",pending:"Inväntar kamera",ignored:"Ignorerad"}));
const errors = new Map(entries({
  stale:"Kartan ändrades i en annan session. Läs om innan du fortsätter.",
  missing:"Anläggningen är borttagen eller inaktiverad.",size:"Kartan kräver 1–256 platser och 1–256 kameror.",
  routes:"Lägg till minst ett flöde. Högst 4 096 är tillåtna.",confirm:"Kontrollera antalet bekräftande kameror.",
  simulation:"Högst 100 teststeg är tillåtna.",step:"Kontrollera kamera, zon och skylt i testsekvensen.",
  tags:"Taggar ska bestå av bokstäver A–Z, siffror, bindestreck eller understreck.",
  "duplicate edge":"Flödet finns redan.",area:"Välj område för varje plats.",seconds:"Kontrollera flödets tidsgränser.",
  zones:"Varje kamera behöver 1–64 zoner.",areas:"Högst 256 områden är tillåtna."
}));
const button = (cmd,label,id="",cls="",disabled=false) =>
  `<button type="button" class="${cls}" data-cmd="${cmd}" data-id="${esc(id)}" ${disabled?"disabled":""}>${esc(label)}</button>`;
const field = (label,key,value="",attrs="required") =>
  `<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
const options = (obj,sel) => entries(obj).map(([k])=>
  `<option value="${esc(k)}" ${k===sel?"selected":""}>${esc(title(obj,k))}</option>`).join("");
const select = (label,key,obj,sel) => `<label>${label}<select name="${key}" required>${options(obj,sel)}</select></label>`;
const exact = 'required pattern="[a-zA-Z0-9_\\-]{1,64}" maxlength="64" title="A–Z, a–z, 0–9, _ eller -"';
const seconds = 'required type="number" step="any" min="0" max="86400"';
const baseCoords = new Map(entries({grind:[0,1],gard:[1,1],port1_ute:[1,0],port2_ute:[1,2],
  port1_inne:[2,0],port2_inne:[2,2],hall:[2,1],lyft1:[3,1]}));
function nextSlot(locations) {
  for (let i=0;;i++) {
    const x=24+(i%4)*209, y=28+Math.floor(i/4)*144;
    if (!Object.values(locations).some(n => Math.abs(n.x-x)<170 && Math.abs(n.y-y)<100)) return {x,y};
  }
}
function normalize(input) {
  const d=copy(input);
  d.areas ??= Object.fromEntries([...new Set(Object.values(d.locations).map(l=>l.area))].map(k=>[k,{}]));
  d.simulation ??= [];
  for(const [k,l] of entries(d.locations)) {
    if(l.x!=null && l.y!=null) continue;
    const pos = baseCoords.get(k);
    if(pos) Object.assign(l,{x:24+209*pos[0],y:28+144*pos[1]});
  }
  for(const l of Object.values(d.locations)) if(l.x==null || l.y==null) Object.assign(l,nextSlot(d.locations));
  return d;
}
function validate(d) {
  for(const [k,l] of entries(d.locations)) {
    const n=entries(d.cameras).filter(([,c])=>Object.values(c.zones).includes(k)).length;
    if(n<(l.confirm||1)) return `${title(d.locations,k)} behöver ${l.confirm||1} olika kameror. Kopplade kameror: ${n}.`;
  }
  if(!d.routes.length) return errors.get("routes");
}
const styles = `
:host{display:block;height:100%;overflow:auto;color:var(--primary-text-color,#202a3a);background:var(--primary-background-color,#f3f6fa);--card:var(--card-background-color,#fff);--line:var(--divider-color,#dce2e9);--dim:var(--secondary-text-color,#647487);--accent:#116bc1;--bad:var(--error-color,#be3348);font:14px/1.45 var(--paper-font-body1_-_font-family,system-ui)}
*{box-sizing:border-box}main{max-width:1510px;margin:auto;padding:20px 28px 60px} header,.row,nav,.actions,.line,.legend{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header{margin-bottom:20px}h1,h2,h3,p{margin:0}h1{font-size:25px;letter-spacing:-.7px}h2{font-size:18px}h3{font-size:15px}p,small,.muted{color:var(--dim)}small{font-size:12px;display:block}.grow{flex:1;min-width:0}.space{justify-content:space-between}
button,input,select{background:var(--card);border:1px solid var(--line);border-radius:9px;color:inherit;font:inherit;min-height:38px;padding:8px 12px;max-width:100%}button{cursor:pointer;font-weight:550;transition:background .12s}
button:hover,button.active{background:color-mix(in srgb,var(--accent) 10%,var(--card));border-color:#3588d1}button:disabled{opacity:.5;cursor:default}.primary,.primary:hover{color:white;background:var(--accent);border-color:transparent}.danger,.err{color:var(--bad)}.flat{border-color:transparent;background:transparent}
nav{border-bottom:1px solid var(--line);gap:2px;margin:12px 0 18px}nav button{border:0;border-bottom:3px solid transparent;background:transparent;border-radius:6px 6px 0 0;padding:13px}
.tag{display:inline-flex;font-size:12px;letter-spacing:.3px;font-weight:650;border-radius:7px;padding:5px 9px;background:color-mix(in srgb,#1b9e8a 15%,var(--card))}.dirty{background:color-mix(in srgb,#ed9d2a 22%,var(--card))}
.box,dialog{background:var(--card);border:1px solid var(--line);border-radius:15px;padding:18px;min-width:0}.grid{display:grid;grid-template-columns:minmax(0,1fr) 315px;gap:16px}.stack{display:flex;flex-direction:column;gap:14px;min-width:0}.line{padding:10px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.line:last-child{border:0}
.scroll{overflow:auto;max-height:62vh;border:1px solid var(--line);border-radius:12px;background:radial-gradient(var(--line) 1px,transparent 1.4px) 0 0/18px 18px}.board{position:relative;min-width:100%}.board svg{position:absolute;inset:0;pointer-events:none}
.node{position:absolute;width:162px;height:89px;text-align:left;overflow:hidden;border-left:5px solid var(--color);box-shadow:0 3px 8px #0000000c;touch-action:none;user-select:none;cursor:grab}.node>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.node b{font-size:15px;padding:2px 0}.node.active{outline:2px solid var(--color);outline-offset:2px}.node:active{cursor:grabbing}.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}
.legend{gap:16px}.note{padding:11px 14px;border-radius:10px;background:color-mix(in srgb,#3e95d8 10%,var(--card));margin-bottom:12px;overflow-wrap:anywhere}
dialog{color:inherit;width:min(510px,94vw);max-height:90vh;padding:24px;box-shadow:0 18px 70px #0003}dialog::backdrop{background:#101a2d70}label{display:flex;flex-direction:column;gap:5px;font-weight:550;flex:1;min-width:0}label input,label select{width:100%;font-weight:400}.check{flex-direction:row;align-items:center}.check input{width:auto;min-height:0}hr{width:100%;border:0;border-top:1px solid var(--line);margin:0}.actions{justify-content:flex-end}.warn{color:var(--bad);overflow-wrap:anywhere}.compact{padding:5px 9px;min-height:32px}
@media(max-width:1120px){.grid{grid-template-columns:1fr}main{padding:14px}.scroll{max-height:55vh}}
@media(max-width:630px){.box{padding:11px}header .grow{min-width:65%}nav{flex-wrap:nowrap;overflow:auto}nav button{white-space:nowrap}.row>label{min-width:130px}h1{font-size:21px}.line .grow{min-width:53%}}
`;
class MechMindEditor extends HTMLElement {
  constructor(){
    super();
    this.root=this.attachShadow({mode:"open"});
    this.root.addEventListener("click",e=>{
      const b=e.target.closest("[data-cmd]");
      if(b && !this.busy) this.act(b.dataset.cmd,b.dataset.id);
    });
    this.root.addEventListener("pointerdown",e=>this.drag(e));
    this.tab="map";
  }
  set hass(v){
    this.ha=v;
    if(!this.started){this.started=true;this.load();}
  }
  async load(){
    this.busy=true;
    this.root.innerHTML="<p>Hämtar anläggningar…</p>";
    try{
      this.sites=await this.ha.callWS({type:"mechmind_live/maps"});
      if(!this.sites.length){
        this.root.innerHTML='<style>'+styles+'</style><main><h1>MechMind Live</h1><p>Lägg till en flödessimulator eller en anläggning i <a href="/config/integrations/integration/mechmind_live">Inställningar</a>. Öppna sedan panelen igen.</p>'+button("reload","Läs om")+'</main>';
        return;
      }
      this.open(this.sites.find(s=>s.id===this.site?.id)||this.sites[0]);
    }catch(e){this.root.innerHTML="<p>Kunde inte läsa kartan. "+esc(e.message)+"</p>"+button("reload","Försök igen");}
    finally{this.busy=false;}
  }
  open(site){
    this.site=site;
    this.d=normalize(site.layout);
    this.focusId=own(this.d.locations,"port1_inne")?"port1_inne":keys(this.d.locations)[0];
    this.dirty=false;this.notice="";this.report=null;this.connect=false;this.draw();
  }
  update(){
    this.dirty=true;this.report=null;this.notice="";this.connect=false;this.draw();
  }
  cameras(k){
    return entries(this.d.cameras).filter(([,c])=>Object.values(c.zones).includes(k));
  }
  draw(){
    const d=this.d, site=this.site, scroll=this.root.querySelector(".scroll");
    const sx=scroll?.scrollLeft||0, sy=scroll?.scrollTop||0;
    const menu=entries(modes).map(([key,label])=>button("tab",label+(key==="map"?"":"  "+keys(d[key]).length),key,key===this.tab?"active":"")).join("");
    const name=site.mode==="demo"?"SIMULATOR":site.waiting?"EJ AKTIV":"MQTT · "+site.prefix;
    const problem=validate(d);
    this.root.innerHTML=`<style>${styles}</style><main>
      <header>${button("menu","☰","","flat")}<div class="grow"><small>MECHMIND LIVE</small><h1>Anläggning & flöden</h1></div>
      <select aria-label="Anläggning" id="site">${this.sites.map(s=>`<option value="${esc(s.id)}" ${s===site?"selected":""}>${esc(s.name)}</option>`).join("")}</select>
      <span class="tag">${esc(name)}</span></header>
      <div class="row"><span class="tag ${this.dirty?"dirty":""}">${this.dirty?"Osparade ändringar":site.waiting?"Startmall":"Sparad karta"}</span>
      ${button("reload",this.dirty?"Ångra allt":"Läs om","","flat")}<div class="grow"></div>
      ${button("check","▷  Provkör")}${button("save",site.waiting?"Spara och aktivera":"Spara karta","","primary",!this.dirty&&!site.waiting)}</div>
      <nav>${menu}</nav>
      ${site.waiting?'<div class="note">Startmall för ny anläggning. Anpassa kameror och zoner innan du aktiverar MQTT.</div>':""}
      <div role="status">${this.notice?`<div class="note">${esc(this.notice)}</div>`:""}${problem?`<div class="note err">${esc(problem)}</div>`:""}</div>
      ${this.tab==="map"?this.board():this.list()}
      <dialog></dialog></main>`;
    this.root.querySelector("#site").onchange=e=>{
      if(!this.dirty||confirm("Kasta osparade ändringar och byta anläggning?")) this.open(this.sites.find(s=>s.id===e.target.value));
      else e.target.value=site.id;
    };
    this.root.querySelector(".scroll")?.scrollTo(sx,sy);
  }
  edges(){
    const {locations, routes}=this.d;
    const pairs=new Set(routes.map(([a,b])=>a+"|"+b));
    return routes.map(([a,b])=>{
      const both=pairs.has(b+"|"+a);
      if(both&&a>b)return "";
      const l=locations[a], r=locations[b], dx=r.x-l.x, dy=r.y-l.y;
      const t=Math.min(.48,91/Math.abs(dx),54/Math.abs(dy));
      const active=a===this.focusId||b===this.focusId, id=active?"blue":"grey";
      return `<path d="M${l.x+81+t*dx},${l.y+44+t*dy} L${r.x+81-t*dx},${r.y+44-t*dy}" stroke="${active?"#2188d3":"#8695a7"}" stroke-width="${active?2.8:2}" ${both?'marker-start="url(#'+id+')"':""} marker-end="url(#${id})"/>`;
    }).join("");
  }
  board(){
    const {locations:L,areas:A,cameras:C,routes:R}=this.d;
    const k=this.focusId,l=L[k],cams=this.cameras(k),color=a=>palette[keys(A).indexOf(a)%palette.length];
    const w=Math.max(828,...Object.values(L).map(v=>v.x+196)), h=Math.max(420,...Object.values(L).map(v=>v.y+130));
    const nodes=entries(L).map(([id,v])=>`
      <button class="node ${id===k?"active":""}" data-cmd="pick" data-id="${esc(id)}" style="--color:${color(v.area)};left:${v.x}px;top:${v.y}px">
      <small>${esc(title(A,v.area))}</small><b>${esc(title(L,id))}</b><small>${this.cameras(id).length} kameror · krav ${v.confirm||1}</small></button>`).join("");
    const directed=R.map(([a,b,min,max],i)=>a===k||b===k?
      `<div class="line"><div class="grow">${a===k?"→ Till ":"← Från "}${esc(title(L,a===k?b:a))}<small>${min}–${max} s</small></div>${button("routes","Ändra",i,"compact")}</div>`:"").join("");
    return `<div class="grid"><section class="stack box">
      <div class="row"><h2 class="grow">Flödeskarta</h2>${button("areas","+ Område")}${button("locations","+ Plats")}${button("cameras","+ Kamera")}${button("connect",this.connect?"Avbryt koppling":"+ Flöde","","primary",!l)}</div>
      <p>${this.connect?"Välj målplats för flödet från "+esc(title(L,k))+".":"Dra platser för att flytta dem. Markera en plats och välj + Flöde för att koppla den till en annan."}</p>
      <div class="scroll"><div class="board" style="width:${w}px;height:${h}px"><svg width="100%" height="100%">
      <defs>${["grey","blue"].map((id,i)=>`<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 Z" fill="${i?"#2188d3":"#8695a7"}"/></marker>`).join("")}</defs>
      <g>${this.edges()}</g></svg>${nodes}</div></div>
      <div class="legend">${keys(A).map(a=>`<span><i class="dot" style="background:${color(a)}"></i>${esc(title(A,a))}</span>`).join("")}<span class="grow"></span><small>→ Enkelriktat　 ↔ Båda håll</small></div>
      </section><aside class="box stack">${l?`<div class="row space"><div class="grow"><small>VALD PLATS</small><h2>${esc(title(L,k))}</h2><small>${esc(k)}</small></div>${button("locations","Ändra",k)}</div>
      <p>${l.confirm||1} av ${cams.length} kameror krävs för att bekräfta platsen.</p><hr>
      <div><h3>Kameror här</h3>${cams.map(([id,c])=>`<div class="line"><div class="grow">${esc(title(C,id))}<small>${esc(id)} · ${esc(entries(c.zones).filter(([,v])=>v===k).map(([z])=>z).join(", "))}</small></div>${button("cameras","Ändra",id,"compact")}</div>`).join("")||"<p>Koppla en kamera till platsen.</p>"}</div>
      <hr><div><h3>Tillåtna flöden</h3>${directed||"<p>Inga flöden ännu.</p>"}</div>`:"Lägg till ett område och en plats."}</aside></div>
      <div class="line">${button("blank","Börja med tom karta","","flat")}<small>Ändringarna stannar i utkastet tills du sparar.</small></div>`;
  }
  list(){
    const d=this.d,t=this.tab,L=d.locations,C=d.cameras;
    const rows=entries(d[t]).map(([k,v])=>{
      let label,info;
      if(t==="areas"){label=title(d.areas,k); info=k+" · "+Object.values(L).filter(l=>l.area===k).length+" platser";}
      if(t==="locations"){label=title(L,k);info=title(d.areas,v.area)+" · "+k+" · "+this.cameras(k).length+" kameror · krav "+(v.confirm||1);}
      if(t==="cameras"){label=title(C,k)+" · "+k;info=entries(v.zones).map(([z,l])=>z+" → "+title(L,l)).join(" / ")+" · "+(v.tags||[]).join(", ");}
      if(t==="routes"){label=title(L,v[0])+" → "+title(L,v[1]);info=v[2]+"–"+v[3]+" sekunder";}
      if(t==="simulation"){
        label=v[0]+" s · "+(v[3]||"Oläslig skylt");
        const result=this.report?.steps[k];
        info=v[1]+" / "+v[2]+" → "+title(L,C[v[1]].zones[v[2]])+(result?" · "+(statuses.get(result.status)||result.status)+" · "+result.reason:"");
      }
      return `<div class="line"><div class="grow"><b>${esc(label)}</b><small>${esc(info)}</small></div>${button(t,"Ändra",k)}${button("remove","Ta bort",k,"danger flat")}</div>`;
    }).join("");
    const help={areas:"Gruppera platser, till exempel utomhus eller i verkstaden.",locations:"Varje fysisk plats kan bevakas av flera kameror.",cameras:"Koppla befintliga kameror och zoner med deras exakta namn i Frigate.",routes:"Varje rad tillåter en riktning. En otillåten förflyttning behåller bilens senaste godkända plats.",simulation:"Körs i listordning med fiktiva skyltar. Provkörningen skickar inga händelser till HA."};
    return `<section class="box"><div class="row space"><h2>${modes[t]}</h2>${button(t,"+ Lägg till "+singular[t],"","primary")}</div><p>${help[t]}</p>
    ${this.report&&t==="simulation"?'<div class="note">'+esc(entries(this.report.positions).map(([p,k])=>p+" · "+title(L,k)).join("　"))+'</div>':""}
    ${rows||'<div class="line">Inga poster ännu.</div>'}</section>`;
  }
  drag(e){
    const node=e.target.closest(".node");
    if(!node||this.connect||this.busy||e.button!==0)return;
    const l=this.d.locations[node.dataset.id], x=l.x,y=l.y;
    node.setPointerCapture(e.pointerId);
    let moved=false;
    node.onpointermove=p=>{
      const dx=p.clientX-e.clientX, dy=p.clientY-e.clientY;
      if(!moved&&Math.hypot(dx,dy)<5)return;
      moved=true;
      l.x=Math.max(8,Math.min(50000,Math.round((x+dx)/4)*4));
      l.y=Math.max(8,Math.min(50000,Math.round((y+dy)/4)*4));
      node.style.left=l.x+"px";node.style.top=l.y+"px";
      this.root.querySelector("svg g").innerHTML=this.edges();
    };
    node.onlostpointercapture=()=>{
      node.onpointermove=null;
      if(moved){this.focusId=node.dataset.id;this.update();}
    };
  }
  async submit(action){
    if(validate(this.d))return this.draw();
    if(action==="save"&&!confirm("Spara kartan för "+this.site.name+"? Anläggningens positioner och räknare nollställs."+(this.site.waiting?" MQTT aktiveras.":"")))return;
    this.busy=true;
    this.root.querySelector("main").inert=true;
    try{
      const data=await this.ha.callWS({type:"mechmind_live/draft",entry_id:this.site.id,revision:this.site.revision,layout:this.d,action});
      if(action==="save"){
        this.sites[this.sites.indexOf(this.site)]=data;
        this.open(data);
        this.notice="Kartan har sparats. Anläggningen laddas om.";
      }else{
        this.report=data;this.tab="simulation";
        this.notice=data?`Provkörning · ${data.steps.length} steg · ${keys(data.positions).length} fordon · ${data.counts.confirmed} förflyttningar · ${data.counts.conflict} konflikter · ${data.counts.expired} utgångna`:"Kartan är giltig. Lägg till teststeg för att provköra.";
      }
    }catch(e){this.notice=errors.get(e.message)||"Kunde inte behandla kartan. "+e.message;}
    finally{this.busy=false;this.draw();}
  }
  act(cmd,k){
    if(cmd==="menu")return this.dispatchEvent(new CustomEvent("hass-toggle-menu",{bubbles:true,composed:true}));
    if(cmd==="reload"){if(!this.dirty||confirm("Kasta alla osparade ändringar?"))this.load();return;}
    if(cmd==="tab"){this.tab=k;this.connect=false;return this.draw();}
    if(cmd==="blank"){
      if(confirm("Töm utkastet inklusive testsekvensen? Läs om för att återställa den sparade kartan.")){
        this.d={areas:{},locations:{},cameras:{},routes:[],simulation:[]};this.focusId=null;this.update();
      }
      return;
    }
    if(cmd==="connect"){this.connect=!this.connect;return this.draw();}
    if(cmd==="pick"){
      if(this.connect&&k!==this.focusId)return this.form("routes","",k);
      this.connect=false;this.focusId=k;return this.draw();
    }
    if(cmd==="check"||cmd==="save")return this.submit(cmd==="check"?"preview":"save");
    if(cmd==="remove")return this.remove(k);
    if(own(singular,cmd))this.form(cmd,k);
  }
  remove(k){
    const d=this.d,t=this.tab;
    if(t==="areas"&&Object.values(d.locations).some(l=>l.area===k))return alert("Flytta områdets platser först.");
    if(t==="locations"&&(this.cameras(k).length||d.routes.some(([a,b])=>a===k||b===k)))return alert("Ta först bort eller flytta platsens kamerakopplingar och flöden.");
    if(t==="cameras"&&d.simulation.some(s=>s[1]===k))return alert("Kameran används i testsekvensen. Ändra teststegen först.");
    if(!confirm("Ta bort detta "+singular[t]+" från utkastet?"))return;
    if(Array.isArray(d[t]))d[t].splice(Number(k),1);
    else delete d[t][k];
    if(t==="locations"&&k===this.focusId)this.focusId=keys(d.locations)[0];
    this.update();
  }
  form(t,k,to){
    const d=this.d,L=d.locations,C=d.cameras,editing=k!=="",v=editing?d[t][k]:null;
    const dialog=this.root.querySelector("dialog");
    if(t==="locations"&&!keys(d.areas).length)return alert("Lägg till ett område först.");
    if(t==="cameras"&&!keys(L).length)return alert("Lägg till en plats först.");
    if(t==="routes"&&keys(L).length<2)return alert("Lägg till två platser först.");
    if(t==="simulation"&&!keys(C).length)return alert("Lägg till en kamera först.");
    const zone=(z,place)=>`<div class="row">${field("Zon", "zone",z,exact)}${select("Plats","place",L,place)}${button("delzone","×","","danger")}</div>`;
    const picked=v?.[1]||keys(C)[0];
    const zones=id=>Object.fromEntries(keys(C[id].zones).map(z=>[z,{name:z}]));
    let html="";
    if(!Array.isArray(d[t])){
      html+=field(t==="cameras"?"Kamera-ID i Frigate":"ID", "key",k,exact+(editing&&t!=="cameras"?" readonly":""));
      html+=field("Visningsnamn","name",v?title(d[t],k):"",'maxlength="80" placeholder="Valfritt"');
    }
    if(t==="locations")html+=select("Område","area",d.areas,v?.area)+field("Antal olika kameror som måste bekräfta","confirm",v?.confirm||1,'required type="number" min="1" max="256"')+"<small>Flera zoner på samma kamera räknas som en kamera.</small>";
    if(t==="cameras")html+=field("Taggar, separerade med komma","tags",v?.tags?.join(", "),'placeholder="inne, port, lpr"')+
      '<p>Ange exakt zonnamn från Frigate. Koppla varje zon till en fysisk plats.</p><div id="zones" class="stack">'+
      (v?entries(v.zones).map(([z,p])=>zone(z,p)).join(""):zone("passage",this.focusId))+"</div>"+button("addzone","+ Zon");
    if(t==="routes"){
      const from=v?.[0]||this.focusId;
      html+=select("Från","from",L,from)+select("Till","to",L,to||v?.[1]||keys(L).find(x=>x!==from))+
        '<div class="row">'+field("Minsta tid (s)","min",v?.[2]??1,seconds)+field("Längsta tid (s)","max",v?.[3]??30,seconds)+'</div>'+
        (editing?"<small>Motsatt riktning hanteras separat.</small>":'<label class="check"><input type="checkbox" name="both"> Tillåt även motsatt riktning</label>');
    }
    if(t==="simulation"){
      html+=field("Sekunder från start","sec",v?.[0]??((d.simulation.at(-1)?.[0]??-3)+3),seconds)+
        select("Kamera","cam",Object.fromEntries(keys(C).map(id=>[id,{name:id+" · "+title(C,id)}])),picked)+
        select("Zon","zone",zones(picked),v?.[2])+field("Fiktiv skylt, tom för oläslig","plate",v?.[3]??"TST001",'maxlength="6" placeholder="ABC123"');
    }
    dialog.innerHTML=`<form class="stack"><h2>${editing?"Ändra":"Lägg till"} ${singular[t]}</h2>${html}<div role="alert" class="warn"></div>
      <div class="actions">${button("cancel","Avbryt")}<button class="primary" type="submit">${editing?"Uppdatera":"Lägg till"}</button></div></form>`;
    const form=dialog.querySelector("form");
    form.onclick=e=>{
      const cmd=e.target.dataset.cmd;
      if(cmd==="cancel")dialog.close();
      if(cmd==="addzone")form.querySelector("#zones").insertAdjacentHTML("beforeend",zone("",this.focusId));
      if(cmd==="delzone")e.target.parentElement.remove();
    };
    if(t==="simulation")form.elements.cam.onchange=e=>form.elements.zone.innerHTML=options(zones(e.target.value));
    form.onsubmit=e=>{
      e.preventDefault();
      try{
        this.apply(t,k,new FormData(form));
        dialog.close();this.update();
      }catch(err){form.querySelector(".warn").textContent=err.message;}
    };
    dialog.showModal();
  }
  apply(t,k,f){
    const d=this.d, id=f.get("key"), edit=k!=="",old=edit?d[t][k]:null;
    const fail=msg=>{throw new Error(msg);};
    if(id&&id!==k&&own(d[t],id))fail("ID används redan.");
    if(t==="routes"){
      const a=f.get("from"),b=f.get("to"),min=Number(f.get("min")),max=Number(f.get("max"));
      if(a===b)fail("Välj två olika platser.");
      if(min>=max)fail(errors.get("seconds"));
      const rows=[[a,b,min,max]];
      if(f.has("both"))rows.push([b,a,min,max]);
      for(const [x,y] of rows){
        if(d.routes.some(([p,q],i)=>String(i)!==k&&x===p&&y===q))fail("Finns redan: "+x+" → "+y);
      }
      if(edit)d.routes[k]=rows[0];else d.routes.push(...rows);
      return;
    }
    if(t==="simulation"){
      const plate=f.get("plate").trim().toUpperCase();
      if(plate&&!/^[A-Z]{3}[0-9]{2}[0-9A-Z]$/.test(plate))fail("Använd format ABC123 eller ABC12A.");
      const row=[Number(f.get("sec")),f.get("cam"),f.get("zone"),plate];
      if(edit)d.simulation[k]=row;else d.simulation.push(row);
      return;
    }
    const cfg={...old,name:f.get("name").trim()||id};
    if(t==="locations"){
      if(!edit)Object.assign(cfg,nextSlot(d.locations));
      cfg.area=f.get("area");cfg.confirm=Number(f.get("confirm"));this.focusId=id;
    }
    if(t==="cameras"){
      cfg.tags=[...new Set(f.get("tags").split(/[,\s]+/).filter(Boolean))];
      if(cfg.tags.some(x=>!/^[A-Za-z0-9_-]{1,64}$/.test(x)))fail(errors.get("tags"));
      const zs=f.getAll("zone"),places=f.getAll("place");
      if(!zs.length||zs.length>64)fail(errors.get("zones"));
      if(new Set(zs).size!==zs.length)fail("Zonnamnet används redan för kameran.");
      cfg.zones=Object.fromEntries(zs.map((z,i)=>[z,places[i]]));
      if(edit&&d.simulation.some(s=>s[1]===k&&!own(cfg.zones,s[2])))fail("Zonen används i testsekvensen. Flytta teststeget först.");
      if(edit&&id!==k){
        for(const s of d.simulation)if(s[1]===k)s[1]=id;
        delete d.cameras[k];
      }
    }
    Object.defineProperty(d[t],id,{value:cfg,writable:true,configurable:true,enumerable:true});
  }
}
if(!customElements.get("mechmind-flow-editor")) customElements.define("mechmind-flow-editor",MechMindEditor);

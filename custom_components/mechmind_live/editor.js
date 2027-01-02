(() => {
const M=globalThis.MechMindI18n8||{t:k=>k,html:k=>k,label:k=>k,date:String,number:String};const T=M.t;
// MechMind Live · local HA panel. No dependencies or network calls outside hass.callWS.
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const entries = Object.entries, keys = Object.keys, own = Object.hasOwn;
const copy = v => JSON.parse(JSON.stringify(v));
const titles = new Map(Object.entries({ute:T("outside"),inne:T("inside"),grind:T("gate"),gard:T("yard"),
  port1_ute:T("door")+" 1"+" · "+T("outside"),port1_inne:T("door")+" 1"+" · "+T("inside"),port2_ute:T("door")+" 2"+" · "+T("outside"),
  port2_inne:T("door")+" 2"+" · "+T("inside"),hall:T("hall"),lyft1:T("lift")+" 1"}));
const title = (obj,k) => own(obj,k) ? (obj[k].name || titles.get(k) || k) : k;
const palette = ["#1986c9","#0d9882","#9761cd","#cf7c19","#cc547c"];
const modes = {map:T("map"),areas:T("areas"),locations:T("locations"),cameras:T("cameras"),routes:T("flows"),simulation:T("sequence")};
const singular = {areas:T("area"),locations:T("place"),cameras:T("camera"),routes:T("flow"),simulation:T("step")};
const statuses = new Map(entries({observed:T("first"),confirmed:T("moved"),support:T("support"),conflict:T("conflict"),
  expired:T("expired"),pending:T("pending"),ignored:T("ignored")}));
const errors = new Map(entries({
  stale:T("stale"),
  missing:T("badMap"),size:"1–256 × 1–256",
  routes:"1–4096",confirm:T("badMap"),
  simulation:"≤ 100",step:T("badMap"),
  tags:T("badNames"),
  "duplicate edge":T("inUse"),area:T("badMap"),seconds:T("badMap"),
  zones:"1–64",areas:"≤ 256"
}));
const button = (cmd,label,id="",cls="",disabled=false) =>
  `<button type="button" class="${cls}" data-cmd="${cmd}" data-id="${esc(id)}" ${disabled?"disabled":""}>${esc(label)}</button>`;
const field = (label,key,value="",attrs="required") =>
  `<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
const options = (obj,sel) => entries(obj).map(([k])=>
  `<option value="${esc(k)}" ${k===sel?"selected":""}>${esc(title(obj,k))}</option>`).join("");
const select = (label,key,obj,sel) => `<label>${label}<select name="${key}" required>${options(obj,sel)}</select></label>`;
const exact = 'required pattern="[a-zA-Z0-9_\\-]{1,64}" maxlength="64" title="A–Z, a–z, 0–9, _ / -"';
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
        this.root.innerHTML='<style>'+styles+'</style><main><h1>MechMind Live</h1><p>Lägg till en flödessimulator eller en anläggning i <a href="/config/integrations/integration/mechmind_live">Inställningar</a>. Öppna sedan panelen igen.</p>'+button("reload",T("reload"))+'</main>';
        return;
      }
      this.open(this.sites.find(s=>s.id===this.site?.id)||this.sites[0]);
    }catch(e){this.root.innerHTML="<p>Kunde inte läsa kartan. "+esc(e.message)+"</p>"+button("reload",T("retry"));}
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
    const name=site.mode==="demo"?T("sim"):site.waiting?T("inactive"):"MQTT · "+site.prefix;
    const problem=validate(d);
    this.root.innerHTML=`<style>${styles}</style><main>
      <header>${button("menu","☰","","flat")}<div class="grow"><small>MECHMIND LIVE</small><h1>${M.html("layout")}</h1></div>
      <select aria-label="${M.html("site")}" id="site">${this.sites.map(s=>`<option value="${esc(s.id)}" ${s===site?"selected":""}>${esc(s.name)}</option>`).join("")}</select>
      <span class="tag">${esc(name)}</span></header>
      <div class="row"><span class="tag ${this.dirty?"dirty":""}">${this.dirty?T("draft"):site.waiting?T("sampleMap"):T("savedMap")}</span>
      ${button("reload",this.dirty?T("resetDraft"):T("reload"),"","flat")}<div class="grow"></div>
      ${button("check","▷  "+T("check"))}${button("save",site.waiting?T("activate"):T("saveMap"),"","primary",!this.dirty&&!site.waiting)}</div>
      <nav>${menu}</nav>
      ${site.waiting?'<div class="note">'+M.html("connectCamera")+'</div>':""}
      <div role="status">${this.notice?`<div class="note">${esc(this.notice)}</div>`:""}${problem?`<div class="note err">${esc(problem)}</div>`:""}</div>
      ${this.tab==="map"?this.board():this.list()}
      <dialog></dialog></main>`;
    this.root.querySelector("#site").onchange=e=>{
      if(!this.dirty||confirm(T("clearDraft"))) this.open(this.sites.find(s=>s.id===e.target.value));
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
      <small>${esc(title(A,v.area))}</small><b>${esc(title(L,id))}</b><small>${this.cameras(id).length} ${M.html("cameras")} · ${M.html("needs")} ${v.confirm||1}</small></button>`).join("");
    const directed=R.map(([a,b,min,max],i)=>a===k||b===k?
      `<div class="line"><div class="grow">${a===k?"→ "+T("to")+" ":"← "+T("from")+" "}${esc(title(L,a===k?b:a))}<small>${min}–${max} s</small></div>${button("routes",T("edit"),i,"compact")}</div>`:"").join("");
    return `<div class="grid"><section class="stack box">
      <div class="row"><h2 class="grow">${M.html("flowMap")}</h2>${button("areas","+ "+T("area"))}${button("locations","+ "+T("place"))}${button("cameras","+ "+T("camera"))}${button("connect",this.connect?T("connect"):"+ "+T("flow"),"","primary",!l)}</div>
      <p>${this.connect?T("to")+" "+esc(title(L,k))+".":T("flowHelp")}</p>
      <div class="scroll"><div class="board" style="width:${w}px;height:${h}px"><svg width="100%" height="100%">
      <defs>${["grey","blue"].map((id,i)=>`<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 Z" fill="${i?"#2188d3":"#8695a7"}"/></marker>`).join("")}</defs>
      <g>${this.edges()}</g></svg>${nodes}</div></div>
      <div class="legend">${keys(A).map(a=>`<span><i class="dot" style="background:${color(a)}"></i>${esc(title(A,a))}</span>`).join("")}<span class="grow"></span><small>→ ${M.html("oneWay")}　 ↔ ${M.html("both")}</small></div>
      </section><aside class="box stack">${l?`<div class="row space"><div class="grow"><small>${M.html("selected")}</small><h2>${esc(title(L,k))}</h2><small>${esc(k)}</small></div>${button("locations",T("edit"),k)}</div>
      <p>${l.confirm||1} / ${cams.length} ${M.html("cameras")} · ${M.html("mapHint")}</p><hr>
      <div><h3>${M.html("atPlace")}</h3>${cams.map(([id,c])=>`<div class="line"><div class="grow">${esc(title(C,id))}<small>${esc(id)} · ${esc(entries(c.zones).filter(([,v])=>v===k).map(([z])=>z).join(", "))}</small></div>${button("cameras",T("edit"),id,"compact")}</div>`).join("")||"<p>Koppla en kamera till platsen.</p>"}</div>
      <hr><div><h3>${M.html("allowed")}</h3>${directed||"<p>"+M.html("noFlows")+"</p>"}</div>`:T("startArea")}</aside></div>
      <div class="line">${button("blank",T("emptyMap"),"","flat")}<small>${M.html("draftHint")}</small></div>`;
  }
  list(){
    const d=this.d,t=this.tab,L=d.locations,C=d.cameras;
    const rows=entries(d[t]).map(([k,v])=>{
      let label,info;
      if(t==="areas"){label=title(d.areas,k); info=k+" · "+Object.values(L).filter(l=>l.area===k).length+" "+T("locations");}
      if(t==="locations"){label=title(L,k);info=title(d.areas,v.area)+" · "+k+" · "+this.cameras(k).length+" "+T("cameras")+" · "+T("needs")+" "+(v.confirm||1);}
      if(t==="cameras"){label=title(C,k)+" · "+k;info=entries(v.zones).map(([z,l])=>z+" → "+title(L,l)).join(" / ")+" · "+(v.tags||[]).join(", ");}
      if(t==="routes"){label=title(L,v[0])+" → "+title(L,v[1]);info=v[2]+"–"+v[3]+" "+T("seconds");}
      if(t==="simulation"){
        label=v[0]+" s · "+(v[3]||T("unreadable"));
        const result=this.report?.steps[k];
        info=v[1]+" / "+v[2]+" → "+title(L,C[v[1]].zones[v[2]])+(result?" · "+(statuses.get(result.status)||result.status)+" · "+M.label(result.reason):"");
      }
      return `<div class="line"><div class="grow"><b>${esc(label)}</b><small>${esc(info)}</small></div>${button(t,T("edit"),k)}${button("remove",T("remove"),k,"danger flat")}</div>`;
    }).join("");
    const help={areas:T("groupAreas"),locations:T("helpPlaces"),cameras:T("connectCamera"),routes:T("helpRoutes"),simulation:T("helpTest")};
    return `<section class="box"><div class="row space"><h2>${modes[t]}</h2>${button(t,"+ "+T("add")+" "+singular[t],"","primary")}</div><p>${help[t]}</p>
    ${this.report&&t==="simulation"?'<div class="note">'+esc(entries(this.report.positions).map(([p,k])=>p+" · "+title(L,k)).join("　"))+'</div>':""}
    ${rows||'<div class="line">'+M.html("empty")+'</div>'}</section>`;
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
    if(action==="save"&&!confirm(this.site.name+" · "+T("newMap")+(this.site.waiting?" MQTT ✓":"")))return;
    this.busy=true;
    this.root.querySelector("main").inert=true;
    try{
      const data=await this.ha.callWS({type:"mechmind_live/draft",entry_id:this.site.id,revision:this.site.revision,layout:this.d,action});
      if(action==="save"){
        this.sites[this.sites.indexOf(this.site)]=data;
        this.open(data);
        this.notice=T("saved");
      }else{
        this.report=data;this.tab="simulation";
        this.notice=data?`${M.html("check")} · ${data.steps.length} ${M.html("step")} · ${keys(data.positions).length} ${M.html("vehicles")} · ${data.counts.confirmed} ${M.html("moves")} · ${data.counts.conflict} ${M.html("conflicts")} · ${data.counts.expired} ${M.html("expired")}`:T("sequence");
      }
    }catch(e){this.notice=errors.get(e.message)||T("badMap")+e.message;}
    finally{this.busy=false;this.draw();}
  }
  act(cmd,k){
    if(cmd==="menu")return this.dispatchEvent(new CustomEvent("hass-toggle-menu",{bubbles:true,composed:true}));
    if(cmd==="reload"){if(!this.dirty||confirm(T("clearDraft")))this.load();return;}
    if(cmd==="tab"){this.tab=k;this.connect=false;return this.draw();}
    if(cmd==="blank"){
      if(confirm(T("clearMap"))){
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
    if(t==="areas"&&Object.values(d.locations).some(l=>l.area===k))return alert(T("inUse"));
    if(t==="locations"&&(this.cameras(k).length||d.routes.some(([a,b])=>a===k||b===k)))return alert(T("inUse"));
    if(t==="cameras"&&d.simulation.some(s=>s[1]===k))return alert(T("inUse"));
    if(!confirm(T("remove")+" "+singular[t]+"?"))return;
    if(Array.isArray(d[t]))d[t].splice(Number(k),1);
    else delete d[t][k];
    if(t==="locations"&&k===this.focusId)this.focusId=keys(d.locations)[0];
    this.update();
  }
  form(t,k,to){
    const d=this.d,L=d.locations,C=d.cameras,editing=k!=="",v=editing?d[t][k]:null;
    const dialog=this.root.querySelector("dialog");
    if(t==="locations"&&!keys(d.areas).length)return alert(T("startArea"));
    if(t==="cameras"&&!keys(L).length)return alert(T("startPlace"));
    if(t==="routes"&&keys(L).length<2)return alert(T("noLocations"));
    if(t==="simulation"&&!keys(C).length)return alert(T("startCamera"));
    const zone=(z,place)=>`<div class="row">${field(T("zone"), "zone",z,exact)}${select(T("place"),"place",L,place)}${button("delzone","×","","danger")}</div>`;
    const picked=v?.[1]||keys(C)[0];
    const zones=id=>Object.fromEntries(keys(C[id].zones).map(z=>[z,{name:z}]));
    let html="";
    if(!Array.isArray(d[t])){
      html+=field(t==="cameras"?T("cameraName"):T("id"), "key",k,exact+(editing&&t!=="cameras"?" readonly":""));
      html+=field(T("name"),"name",v?title(d[t],k):"",'maxlength="80" placeholder="…"');
    }
    if(t==="locations")html+=select(T("area"),"area",d.areas,v?.area)+field(T("confirmations"),"confirm",v?.confirm||1,'required type="number" min="1" max="256"')+"<small>1 "+M.html("camera")+" = 1</small>";
    if(t==="cameras")html+=field(T("tagsHelp"),"tags",v?.tags?.join(", "),'placeholder="indoor, door, lpr"')+
      '<p>'+M.html("connectCamera")+'</p><div id="zones" class="stack">'+
      (v?entries(v.zones).map(([z,p])=>zone(z,p)).join(""):zone("passage",this.focusId))+"</div>"+button("addzone","+ "+T("zone"));
    if(t==="routes"){
      const from=v?.[0]||this.focusId;
      html+=select(T("from"),"from",L,from)+select(T("to"),"to",L,to||v?.[1]||keys(L).find(x=>x!==from))+
        '<div class="row">'+field(T("limitMin"),"min",v?.[2]??1,seconds)+field(T("limitMax"),"max",v?.[3]??30,seconds)+'</div>'+
        (editing?"<small>"+M.html("oneWay")+"</small>":'<label class="check"><input type="checkbox" name="both">'+M.html("opposite")+'</label>');
    }
    if(t==="simulation"){
      html+=field(T("fromStart"),"sec",v?.[0]??((d.simulation.at(-1)?.[0]??-3)+3),seconds)+
        select(T("camera"),"cam",Object.fromEntries(keys(C).map(id=>[id,{name:id+" · "+title(C,id)}])),picked)+
        select(T("zone"),"zone",zones(picked),v?.[2])+field(T("testNum"),"plate",v?.[3]??"TST001",'maxlength="6" placeholder="ABC123"');
    }
    dialog.innerHTML=`<form class="stack"><h2>${editing?T("edit"):T("add")} ${singular[t]}</h2>${html}<div role="alert" class="warn"></div>
      <div class="actions">${button("cancel",T("cancel"))}<button class="primary" type="submit">${editing?T("update"):T("add")}</button></div></form>`;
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
    if(id&&id!==k&&own(d[t],id))fail(T("inUse"));
    if(t==="routes"){
      const a=f.get("from"),b=f.get("to"),min=Number(f.get("min")),max=Number(f.get("max"));
      if(a===b)fail(T("noLocations"));
      if(min>=max)fail(errors.get("seconds"));
      const rows=[[a,b,min,max]];
      if(f.has("both"))rows.push([b,a,min,max]);
      for(const [x,y] of rows){
        if(d.routes.some(([p,q],i)=>String(i)!==k&&x===p&&y===q))fail("ID · "+x+" → "+y);
      }
      if(edit)d.routes[k]=rows[0];else d.routes.push(...rows);
      return;
    }
    if(t==="simulation"){
      const plate=f.get("plate").trim().toUpperCase();
      if(plate&&!/^[A-Z]{3}[0-9]{2}[0-9A-Z]$/.test(plate))fail(T("invalidNum"));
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
      if(new Set(zs).size!==zs.length)fail(T("inUse"));
      cfg.zones=Object.fromEntries(zs.map((z,i)=>[z,places[i]]));
      if(edit&&d.simulation.some(s=>s[1]===k&&!own(cfg.zones,s[2])))fail(T("inUse"));
      if(edit&&id!==k){
        for(const s of d.simulation)if(s[1]===k)s[1]=id;
        delete d.cameras[k];
      }
    }
    Object.defineProperty(d[t],id,{value:cfg,writable:true,configurable:true,enumerable:true});
  }
}
if(!customElements.get("mechmind-flow-editor8")) customElements.define("mechmind-flow-editor8",MechMindEditor);

})();

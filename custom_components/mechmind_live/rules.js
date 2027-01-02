(() => {
const M=globalThis.MechMindI18n8||{t:k=>k,html:k=>k,label:k=>k,date:String,number:String};const T=M.t;
/* One local policy per workshop. Never publish vehicle events from this panel. */
(() => {
  if (customElements.get("mechmind-rules")) return;
  class Rules extends HTMLElement {
    constructor() {
      super();
      this.root = this.attachShadow({mode:"open"});
      this.root.innerHTML = `
      <style>
      :host{display:block;color:var(--primary-text-color);height:100%;overflow:auto;--sub:var(--secondary-text-color);--line:var(--divider-color,#82919745);--card:var(--card-background-color,#fff);--teal:#007965;--blue:var(--primary-color,#0078a6);font:15px/1.48 var(--ha-font-family-body,Roboto,Arial,sans-serif)}
      *{box-sizing:border-box}main{max-width:1110px;margin:auto;padding:28px 30px 60px}header,.row,footer{display:flex;align-items:center;justify-content:space-between;gap:14px}
      :host([embedded]) .bar{display:none}.bar{background:var(--app-header-background-color,var(--primary-color));color:var(--app-header-text-color,#fff);display:flex;gap:14px;align-items:center;height:56px;padding:0 12px;font-size:19px}
      h1,h2,p{margin:0}h1{font-size:clamp(23px,3vw,31px);letter-spacing:-.8px;line-height:1.24}h2{font-size:18px;display:flex;align-items:center;gap:10px;margin-bottom:8px}ha-icon{color:var(--blue)}.eyebrow{letter-spacing:1.6px;font-size:11px;font-weight:700;color:var(--sub);margin-bottom:7px}
      small,p{display:block;color:var(--sub);font-size:13px;font-weight:400}.cols{display:grid;grid-template-columns:1.25fr 1fr;gap:18px;align-items:start;margin-top:22px}
      section{border:1px solid var(--line);border-radius:16px;background:var(--card);padding:21px;margin-bottom:16px}
      .row{padding:14px 0;border-bottom:1px solid var(--line);font-weight:500}.row:last-child{padding-bottom:0;border-bottom:0}
      .format{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:15px}.format label{display:flex;gap:9px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:10px;cursor:pointer}
      .format label:has(:checked){border-color:var(--blue);background:color-mix(in srgb,var(--blue) 6%,transparent)}
      b{letter-spacing:.8px;font-size:clamp(13px,3.8vw,17px);font-variant-numeric:tabular-nums}input,button,select{font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);padding:9px 11px;border-radius:9px}input[type=checkbox]{width:20px;height:20px;accent-color:var(--teal);margin:0;flex-shrink:0;cursor:pointer}
      input[type=number]{width:86px;text-align:right}input[type=text]{width:100%;margin-top:5px;text-transform:uppercase;letter-spacing:1px}
      button{cursor:pointer;font-size:14px;font-weight:600;min-height:42px}button:disabled{opacity:.5;cursor:default}.primary{background:var(--teal);color:white;border-color:transparent}.test{width:100%;margin-top:20px;color:var(--blue);border-color:var(--blue)}
      .chip{display:inline-block;font-size:13px;font-weight:500;border:1px solid var(--line);border-radius:20px;padding:6px 12px;white-space:nowrap}#result{padding:13px;border-radius:10px;margin-top:13px;white-space:pre-line;background:color-mix(in srgb,var(--sub) 8%,transparent)}#result.ok{background:#15b89523}#result.warn{background:#eca62430}
      .note{font-size:14px;padding:0 5px}#hint{font-weight:500}footer{margin-top:6px;flex-wrap:wrap}#actions{display:flex;gap:8px}
      fieldset{margin:0;padding:0;border:0;min-width:0}[hidden]{display:none!important}.err{color:var(--error-color,#b00020)}
      @media(max-width:800px){main{padding:18px 14px 50px}.cols{grid-template-columns:1fr;gap:0}section{padding:16px}header{align-items:flex-start;flex-wrap:wrap}footer{margin-top:22px}.format label{padding:10px 6px;gap:6px;overflow-wrap:anywhere}#actions{width:100%}#actions button{flex:1}}
      </style>
      <div class="bar"><ha-menu-button></ha-menu-button>MechMind · Regler</div>
      <main>
        <header><div><div class="eyebrow">MECHMIND LIVE &nbsp; / &nbsp; ADMIN</div>
        <h1>${M.html("ruleTitle")}</h1></div><span class="chip" id="version">${M.html("loading")}</span></header>
        <fieldset id="fields" hidden>
        <div class="cols"><div>
          <section><h2><ha-icon icon="mdi:card-text-outline"></ha-icon>${M.html("formats")}</h2>
            <p>${M.html("choose")}</p>
            <div class="format">
              <label><input id="digits" type="checkbox"><div><b>ABC123</b><small>${M.html("se1")}</small></div></label>
              <label><input id="letter" type="checkbox"><div><b>ABC12A</b><small>${M.html("se2")}</small></div></label>
              <label><input id="fr" type="checkbox"><div><b>AB-123-CD</b><small>${M.html("fr")} · SIV</small></div></label>
              <label><input id="it" type="checkbox"><div><b>AB123CD</b><small>${M.html("it")}</small></div></label>
              <label style="grid-column:1/-1"><input id="de" type="checkbox"><div><b>B-AB 1234</b><small>${M.html("de")} · ${M.html("variable")}</small></div></label>
            </div>
            <label style="display:block;margin:16px 0 6px;font-weight:500">${M.html("masks")}
              <textarea rows="2" id="masks" placeholder="AA-9999&#10;9-AAA-999" spellcheck="false" maxlength="300" style="width:100%;margin-top:5px;border:1px solid var(--line);border-radius:8px;color:inherit;background:var(--card);padding:10px;font:15px/1.5 monospace;text-transform:uppercase;resize:vertical"></textarea>
            </label>
            <p>${M.html("maskHint")}</p>
            <p style="margin-top:9px">${M.html("countries")}</p>
          </section>
          <section><h2><ha-icon icon="mdi:shield-check-outline"></ha-icon>${M.html("verify")}</h2>
            <label class="row"><span>${M.html("p19adaptive")}</span><input id="adaptive19" type="checkbox"></label>
            <label class="row"><span>${M.html("p19two")}<small>90–100 %</small></span><input id="multi19" type="number" min="90" max="100" required></label>
            <label class="row"><span>${M.html("p19one")}<small>85–100 %</small></span><input id="single19" type="number" min="85" max="100" required></label>
            <label class="row"><span>${M.html("minScore")}<small>Frigate · 1–100</small></span><input id="minimum" type="number" min="1" max="100" required></label>
            <label class="row"><span>${M.html("consensus")}<small id="aiinfo">${M.html("witness")}</small></span><select id="reads"><option value="2">2 ${M.html("images")}</option><option value="3">3 ${M.html("images")}</option></select></label>
            <label class="row"><span>${M.html("duplicate")}<small>${M.html("same")}</small></span><input id="duplicate" type="number" min="1" max="300" required></label>
            <label class="row"><span>${M.html("reviewAll")}<small>${M.html("noMove")}</small></span><input id="manual" type="checkbox"></label>
          </section>
          <section id="movePanel" hidden><h2><ha-icon icon="mdi:car-arrow-right"></ha-icon>${M.html("moveTitle")}</h2>
            <label class="row"><span>${M.html("moveMin")}<small>5–35 %</small></span><input id="motion_pct" type="number" min="5" max="35" step="1" required></label>
            <p>${M.html("moveHelp")}</p>
            <p style="margin-top:12px">${M.html("moveSince")}</p>
            <p id="moveStats" style="font-weight:550;margin-top:3px" role="status"></p>
          </section>
          <section><h2><ha-icon icon="mdi:clock-outline"></ha-icon>${M.html("position")}</h2>
            <label class="row"><span>${M.html("remind")}<small>${M.html("stay")}</small></span><input id="hours" type="number" min="1" max="8760" required></label>
          </section>
        </div><div>
          <section><h2><ha-icon icon="mdi:flask-outline"></ha-icon>${M.html("preview")}</h2>
            <p>${M.html("example")}</p>
            <label style="display:block;margin-top:18px">${M.html("plate")}<input id="number" type="text" maxlength="24" autocomplete="off" value="ABC123" required></label>
            <label class="row">${M.html("score")}<input type="number" id="score" min="0" max="100" value="94" required></label>
            <label class="row">${M.html("matches")}<select id="count"><option>0</option><option>1</option><option selected>2</option><option>3</option></select></label>
            <button type="button" class="test" id="preview">${M.html("testLocal")}</button>
            <div role="status" id="result">${M.html("noLog")}</div>
          </section>
          <p class="note">${M.html("policyHelp")}</p>
        </div></div></fieldset>
        <footer><span role="status" id="hint"></span><div id="actions"><button id="reload">${M.html("reloadRules")}</button><button id="save" class="primary" disabled>${M.html("saveRules")}</button></div></footer>
      </main>`;
      this.el = id => this.root.getElementById(id);
      this.el("fields").oninput = () => {
        this.el("result").textContent=T("testLocal");
        this.el("result").className="";
        this.notice();
      };
      this.el("preview").onclick=()=>this.run("preview");
      this.el("reload").onclick=()=>this.run("read");
      this.el("save").onclick=()=>this.run("save");
    }
    set narrow(value){this.root.querySelector("ha-menu-button").narrow=value}
    set hass(h) {
      this.h=h;
      this.root.querySelector("ha-menu-button").hass=h;
      if (!h.user?.is_admin){this.el("fields").hidden=true;this.el("hint").textContent=T("admin");return}
      if(!this.started){this.started=true;this.run("read")}
    }
    draft(){
      const v=id=>this.el(id);
      return {adaptive19:v("adaptive19").checked,multi19:+v("multi19").value,single19:+v("single19").value,...(this.saved?.rules.motion_pct!=null?{motion_pct:+v("motion_pct").value}:{}),description_language:this.saved?.rules.description_language||"en",fr:v("fr").checked,it:v("it").checked,de:v("de").checked,
        masks:v("masks").value.split("\n").map(x=>x.trim().toUpperCase()).filter(Boolean),digits:v("digits").checked,letter:v("letter").checked,minimum:+v("minimum").value,
        reads:+v("reads").value,duplicate:+v("duplicate").value,manual:v("manual").checked,hours:+v("hours").value};
    }
    notice(message="",error=false){
      const changed=this.saved && Object.entries(this.draft()).some(([k,v])=>JSON.stringify(v)!==JSON.stringify(this.saved.rules[k]));
      this.el("hint").textContent=message||(changed?T("draft"):T("loaded"));
      this.el("hint").className=error?"err":"";
      this.el("save").disabled=this.busy||!changed;
      this.el("reload").disabled=this.busy;
      this.el("reload").textContent=changed?T("undo"):T("reloadRules");
      this.el("fields").disabled=this.busy;
    }
    async run(action){
      if(this.busy||!this.h?.user?.is_admin)return;
      const msg={type:"mechmind_live/rules",action};
      if(action!=="read"){
        msg.rules=this.draft();
        if(!msg.rules.letter&&!msg.rules.digits&&!msg.rules.fr&&!msg.rules.it&&!msg.rules.de&&!msg.rules.masks.length)return this.notice(T("selectFormat"),true);
        if(msg.rules.masks.length>12||msg.rules.masks.some(x=>!(/^[A9 -]{1,24}$/.test(x)&&/^(?=.*A)(?=.*9)[A9]{3,10}$/.test(x.replace(/[ -]/g,""))))){
          this.el("masks").focus();return this.notice(T("invalidMask"),true);
        }
        for(const id of ["minimum","multi19","single19","duplicate","hours",...(msg.rules.motion_pct!=null?["motion_pct"]:[]),...(action==="preview"?["number","score"]:[])])
          if(!this.el(id).reportValidity())return;
        if(action==="preview")msg.example={number:this.el("number").value,score:+this.el("score").value,reads:+this.el("count").value};
        else msg.rev=this.saved.rev;
      }
      this.busy=true;this.notice(T("waiting"));
      let note="",error=false;
      try{
        const res=await this.h.callWS(msg);
        if(res.error)throw new Error(M.label(res.error));
        if(action==="preview"){
          const r=this.el("result");
          r.className=res.status==="auto"?"ok":"warn";
          r.textContent=(res.number?res.number+" · ":"")+(res.accepted?T("yesFormat"):T("noFormat"))+"\n"+
            (res.matches?.length?T("patterns")+" · "+res.matches.map(M.label).join(", ")+"\n":"")+
            (res.status==="auto"?T("canVerify"):T("manualReview")+" "+res.reasons.map(M.label).join(" · "));
        }else{
          if(!res.rules||typeof res.rev!=="number")throw new Error(T("offline"));
          if(!Array.isArray(res.rules.masks))throw new Error(T("staleProfile"));
          this.saved=res;
          this.el("movePanel").hidden=res.rules.motion_pct==null;
          const stats=res.movement||{};
          this.el("moveStats").textContent=T("movePass")+" "+(stats.passed??"–")+" · "+T("moveBlock")+" "+(stats.filtered??"–")+" ("+T("moveFew")+" "+(stats.insufficient??"–")+")";
          for(const [k,v] of Object.entries(res.rules)){
            const node=this.el(k);
            if(k==="masks"){node.value=v.join("\n");continue}
            if(node)node[typeof v==="boolean"?"checked":"value"]=v;
          }
          this.el("fields").hidden=false;
          this.el("version").textContent=T("local")+" · v"+res.version+" · "+(res.rev?T("version")+" "+res.rev:T("defaults"));
          this.el("count").disabled=this.el("reads").disabled=!res.ai;
          if(!res.ai)this.el("aiinfo").textContent=T("aiOff");
          this.el("result").textContent=T("noLog");
          this.el("result").className="";
          note=action==="save"?T("confirmedSave"):"";
        }
      }catch(e){note=M.label(e.message)||T("offline");error=true;
        if(!this.saved)this.el("version").textContent=T("offline");
      }finally{this.busy=false;this.notice(note,error)}
    }
  }
  customElements.define("mechmind-rules",Rules);
})();

// Preserve each tab, including unsaved edits. Simulation accepts demo entries only.
(() => {
  if(customElements.get("mechmind-admin"))return;
  const make=(tag,text="",cls="")=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
  const labels=()=>({observed:T("observed"),confirmed:T("confirmed"),pending:T("pending"),conflict:T("conflict"),ignored:T("ignored"),expired:T("expired"),support:T("support")});
  const places=()=>({gard:T("yard"),grind:T("gate"),port1_ute:T("door")+" 1"+" · "+T("outside"),port2_ute:T("door")+" 2"+" · "+T("outside"),port1_inne:T("shop")+" · "+T("door")+" 1",port2_inne:T("shop")+" · "+T("door")+" 2",hall:T("hall"),lyft1:T("lift")+" 1"});
  class Simulator extends HTMLElement {
    constructor(){
      super();this.r=this.attachShadow({mode:"open"});
      this.r.innerHTML=`
      <style>
      :host{display:block;color:var(--primary-text-color);--card:var(--card-background-color,#fff);--line:var(--divider-color,#8999a555);--muted:var(--secondary-text-color);font:15px/1.5 Roboto,Arial,sans-serif}
      *{box-sizing:border-box}main{max-width:1110px;margin:auto;padding:26px 28px 56px}
      .bar,.row,.chips{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
      .bar{margin:18px 0}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:14px}
      article,.log{padding:18px;border:1px solid var(--line);border-radius:15px;background:var(--card)}
      h1,h2,p{margin:0}h1{font-size:28px;letter-spacing:-.7px}h2{font-size:17px}small,p{color:var(--muted);font-size:14px}
      button,select{background:var(--card);border:1px solid var(--line);border-radius:9px;padding:10px 14px;max-width:100%;font:inherit;color:inherit;cursor:pointer}
      #run{background:#007965;color:white}button:disabled,select:disabled{opacity:.5;cursor:default}
      .log{margin-top:16px}.row{display:grid;grid-template-columns:1fr 1fr 1fr 1.5fr;overflow-wrap:anywhere;border-top:1px solid var(--line);padding:10px 0}
      .chips{margin-top:12px}.chips b{background:#159d8b22;padding:6px 10px;border-radius:7px;letter-spacing:.7px}
      .metrics{margin-bottom:15px;font-weight:500}.tag{display:inline-block;font-size:12px;color:var(--muted);letter-spacing:1.6px}
      @media(max-width:680px){main{padding:16px}.row{grid-template-columns:1fr 1fr}.bar{gap:7px}button{padding:8px}}
      </style>
      <main>
        <span class="tag">MECHMIND LIVE &nbsp; / &nbsp; ${M.html("demo")}</span>
        <h1>${M.html("sim")}</h1>
        <p>${M.html("simHint")}</p>
        <div class="bar"><select id="demo" aria-label="${M.html("sim")}"></select><select id="scenario" aria-label="${M.html("scenario")}"></select>
        <button id="run">${M.html("run")}</button><button id="step">${M.html("next")}</button><button id="reset">${M.html("reset")}</button><button id="read">${M.html("reload")}</button></div>
        <div role="status" id="status"></div><div id="body"></div>
      </main>`;
      this.el=k=>this.r.getElementById(k);
      this.el("scenario").onchange=()=>this.act("select");
      this.el("demo").onchange=()=>this.act("read");
      for(const b of this.r.querySelectorAll("button"))b.onclick=()=>this.act(b.id);
    }
    set hass(h){this.h=h}
    async act(action){
      if(this.busy||!this.h?.user?.is_admin)return;
      this.busy=true;
      const controls=this.r.querySelectorAll("select,button");
      controls.forEach(n=>n.disabled=true);
      const note=this.el("status"),body=this.el("body"),demo=this.el("demo"),scenario=this.el("scenario");
      note.textContent=T("loading");
      try{
        if(action==="read"){
          this.sites=(await this.h.callWS({type:"mechmind_live/maps"})).filter(x=>x.mode==="demo");
          const before=demo.value;
          demo.replaceChildren(...this.sites.map(s=>new Option(s.name,s.id,false,s.id===before)));
          demo.hidden=this.sites.length<2;
          if(!this.sites.length){note.textContent=T("sim");body.replaceChildren();return}
        }
        const site=this.sites.find(s=>s.id===demo.value);
        const info=await this.h.callWS({type:"mechmind_live/simulator",entry_id:site.id,action,...(action==="select"?{scenario:scenario.value}:{})});
        scenario.replaceChildren(...info.choices.map(name=>new Option(M.label(name),name,false,name===info.scenario)));
        const title=k=>site.layout.locations[k]?.name||places()[k]||k||"–";
        const metrics=make("div",T("observation")+" "+info.step+" / "+info.total+"   ·   "+info.counts.confirmed+" "+T("moves")+"   ·   "+info.counts.conflict+" "+T("conflicts"),"metrics");
        const board=make("div","","cards");
        const groups=new Map();
        for(const [id,v] of Object.entries(site.layout.locations)){
          const key=["gard","port1_ute","port2_ute"].includes(id)&&site.layout.locations.gard?"gard":id;
          if(!groups.has(key))groups.set(key,[]);
        }
        for(const [plate,id] of Object.entries(info.positions)){
          const key=["port1_ute","port2_ute"].includes(id)&&groups.has("gard")?"gard":id;
          if(!groups.has(key))groups.set(key,[]);
          groups.get(key).push(plate+(key===id?"":" · "+title(id)));
        }
        for(const [key,cars] of groups){
          if(!cars.length&&groups.has("gard")&&!["gard","port1_inne","port2_inne"].includes(key))continue;
          const card=make("article"),chips=make("div","","chips");
          card.append(make("h2",title(key)+" · "+cars.length),chips);
          if(!cars.length)chips.append(make("small",T("noCars")));
          for(const item of cars.sort())chips.append(make("b",item));
          board.append(card);
        }
        const log=make("div","","log");log.append(make("h2",T("history")));
        if(!info.history.length)log.append(make("p",T("emptyDemo")));
        for(const item of info.history){
          const row=make("div","","row");
          row.append(make("b",item.plate||"–"),make("span",item.camera),make("span",labels()[item.status]||item.status),make("span",title(item.position||item.observed)));
          log.append(row);
        }
        body.replaceChildren(metrics,board,log);note.textContent="";
      }catch(e){note.textContent=M.label(e.message)||T("offline");body.replaceChildren()}
      finally{this.busy=false;controls.forEach(n=>n.disabled=n.id!=="read"&&!demo.value)}
    }
  }
  customElements.define("mechmind-sim-panel",Simulator);
class LanguageSettings extends HTMLElement {
  constructor(){super();this.root=this.attachShadow({mode:"open"})}
  set hass(h){
    this.h=h;
    if(this.ready||!h.user?.is_admin)return;
    this.ready=true;
    const el=id=>this.root.getElementById(id);
    this.root.innerHTML=`<style>
      :host{display:block;color:var(--primary-text-color);font:15px/1.5 Roboto,Arial,sans-serif}
      *{box-sizing:border-box}main{max-width:950px;padding:26px;margin:auto}section{margin:16px 0;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#9995);padding:22px;border-radius:16px}
      h1,h2{margin:0}h1{font-size:28px}h2{font-size:18px}p,small,dt{color:var(--secondary-text-color);font-size:14px}small{letter-spacing:1.6px}
      .line,dl{display:flex;gap:12px;flex-wrap:wrap;align-items:center}dl{gap:15px 40px;margin-bottom:0}dd{margin:0}
      button,select{padding:10px 14px;min-height:44px;border-radius:9px;font:inherit;max-width:100%;border:1px solid var(--divider-color,#9995)}
      select{flex:1;min-width:145px;background:var(--card-background-color,#fff);color:inherit}button{background:#007965;color:white;cursor:pointer;font-weight:500}button:disabled{opacity:.55;cursor:default}
      @media(max-width:550px){main{padding:16px}section{padding:16px}button{width:100%}}
    </style><main><small>MECHMIND LIVE &nbsp; / &nbsp; 0.27.0</small><h1>${M.html("language")}</h1>
    <section><h2><label for="ui">${M.html("ui")}</label></h2><p>${M.html("reloadHint")}</p>
    <div class="line"><select id="ui"></select><button id="apply">${M.html("apply")}</button></div>
    <dl><div><dt>${M.html("fallback")}</dt><dd>English</dd></div><div><dt>${M.html("timezone")}</dt><dd id="tz"></dd></div>
    <div><dt>${M.html("dateTime")}</dt><dd id="date"></dd></div></dl><p role="status" id="feedback"></p></section>
    <section><h2><label for="ai">${M.html("aiLang")}</label></h2><p>${M.html("aiNote")}</p>
    <div class="line"><select disabled id="ai"></select><button disabled id="store">${M.html("saveAI")}</button></div>
    <p role="status" id="msg"></p></section></main>`;
    el("tz").textContent=M.tz||"–";el("date").textContent=M.date(Date.now()/1000);
    el("ui").add(new Option(T("auto")+" · "+M.names[M.resolve(h.language||h.locale?.language)],""));
    for(const [code,name] of Object.entries(M.names))for(const id of ["ui","ai"])el(id).add(new Option(name,code));
    el("ui").value=M.pref(h);el("apply").disabled=true;
    el("ui").onchange=()=>el("apply").disabled=el("ui").value===M.pref(h);
    el("apply").onclick=()=>{
      if(this.modified?.()){el("feedback").textContent=T("draft")+" · "+T("reloadHint");return}
      try{
        const id=M.keyFor(h),v=el("ui").value;
        if(v)localStorage.setItem(id,v);else localStorage.removeItem(id);
        if(M.pref(h)!==v)throw Error();
        history.replaceState(history.state,"",location.pathname+location.search+"#settings");
        location.reload();
      }catch{el("feedback").textContent=T("error")}
    };
    this.msg=el("msg");this.ai=el("ai");this.save=el("store");
    this.ai.onchange=()=>this.save.disabled=this.ai.value===this.last?.rules.description_language;
    this.save.onclick=()=>this.sync(true);
  }
  async sync(save=false){
    if(this.busy||!this.h.user?.is_admin)return;
    if(save&&this.modified?.()){this.msg.textContent=T("draft");return}
    this.busy=true;this.save.disabled=this.ai.disabled=true;this.msg.textContent=T("loading");
    try{
      const data=await this.h.callWS({type:"mechmind_live/rules",action:save?"save":"read",...(save?{rev:this.last.rev,rules:{...this.last.rules,description_language:this.ai.value}}:{})});
      if(!data.rules?.description_language)throw Error(data.error||T("offline"));
      this.last=data;this.ai.value=data.rules.description_language;this.ai.disabled=!data.ai;
      this.msg.textContent=save?T("confirmedSave"):data.ai?"":T("aiOff");
      if(save)this.onSaved?.(data);
    }catch(e){this.msg.textContent=M.label(e.message)||T("offline")}
    finally{this.busy=false}
  }
}
customElements.define("mechmind-settings8",LanguageSettings);

class FilterAudit extends HTMLElement {
  constructor(){
    super();this.r=this.attachShadow({mode:'open'});this.page=0;this.filter='all';
    this.r.innerHTML=`<style>
      :host{display:block;color:var(--primary-text-color);font:15px/1.45 Roboto,Arial,sans-serif}
      main{max-width:1080px;margin:auto;padding:20px 16px 70px}
      h1,h2,p{margin:0}h1{font-size:23px}h2{font-size:17px}
      p,small{color:var(--secondary-text-color)}p{max-width:80ch;margin:5px 0}
      small{display:block;font-size:13px;overflow-wrap:anywhere}
      header,footer,.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      header,footer{justify-content:space-between}footer{margin-top:16px}
      article,.bar{background:var(--card-background-color);border:1px solid var(--divider-color,#8884);border-radius:13px;padding:16px;margin-top:12px}
      article{display:grid;grid-template-columns:1fr 1.25fr;gap:10px 24px}
      .bar{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;align-items:center}
      button,select,a{font:500 14px Roboto,Arial,sans-serif;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color,#9996);padding:10px 13px;border-radius:9px;min-height:40px;cursor:pointer;box-sizing:border-box}
      a{text-decoration:none;display:inline-flex;align-items:center;color:var(--primary-color)}
      button[aria-pressed=true],b{color:var(--primary-text-color);background:#10b99922;border-color:#10b999;border-radius:9px}
      b{padding:4px 8px}button:disabled{opacity:.5}footer{justify-content:center}
      .flag{background:#ff9f261c;border-color:#eb8718}
      [role=status]{padding-top:10px} [aria-busy=true]{opacity:.66;pointer-events:none}
      @media(max-width:720px){article{grid-template-columns:1fr}.row{gap:5px}main{padding:12px}}
    </style><main><header><h1></h1><div class="row"></div></header><p></p><div class="bar"></div><div role="status"></div><div id="rows"></div><footer></footer></main>`;
    this.q=s=>this.r.querySelector(s);
    this.q("h1").textContent=T('auTitle');this.q('p').textContent=T('auHint');
    this.btn=(s,f)=>{const b=make('button',s);b.onclick=f;return b};
    this.q('header .row').append(this.btn(T('auCompare'),()=>this.load({compare:true})),this.btn(T('auRefresh'),()=>this.load()));
  }
  set hass(v){this.h=v}
  async load(extra={}){
    if(this.busy||!this.h?.user?.is_admin)return;
    const say=t=>this.q('[role=status]').textContent=t;
    this.busy=true;this.q("main").setAttribute("aria-busy","true");say(T('loading'));
    try{
      const [data,config]=await Promise.all([
        this.h.callWS({type:'mechmind_live/rules',action:extra.mark?'save':'read',example:{diagnostic:'filter9',page:this.page,filter:this.filter,...extra}}),
        this.h.callWS({type:'mechmind_live/workshop',action:'read'}).catch(()=>({}))
      ]);
      if(data.error||!(data.rows||data.unmatched))throw Error();
      const host=config.fields?.web||'';
      const bar=this.q('.bar'),rows=this.q('#rows'),foot=this.q('footer');
      rows.replaceChildren();foot.replaceChildren();bar.replaceChildren();
      if(data.unmatched){
        bar.append(make('strong',T('auCompare')),this.btn(T('auTitle'),()=>this.load()));
        say(T('auCompareHint'));
      }else{
        this.page=data.page;
        const pick=make('select');pick.setAttribute('aria-label',T('auTitle'));
        for(const k of ['all','open','miss','ok','unsure']){
          const n=k==='all'?Object.values(data.counts).reduce((a,b)=>a+b,0):data.counts[k]||0;
          const opt=make('option',T('au'+k)+' · '+n);opt.value=k;pick.append(opt)
        }
        pick.value=this.filter;
        pick.onchange=()=>{this.filter=pick.value;this.page=0;this.load()};
        bar.append(pick,make('span',data.camera),make('strong',T('aumiss')+' · '+(data.counts.miss||0)));
        say(extra.mark?T('auSaved'):'');
        if(data.total>5){
          const prev=this.btn('←',()=>{this.page--;this.load()}),next=this.btn('→',()=>{this.page++;this.load()});
          prev.disabled=this.page===0;next.disabled=(this.page+1)*5>=data.total;
          foot.append(prev,make('span',(this.page+1)+' / '+Math.ceil(data.total/5)),next);
        }
      }
      for(const row of data.rows||data.unmatched){
        const card=make('article'),left=make('div'),right=make('div'),tools=make('div','','row');
        const date=new Date(row.start*1000).toLocaleString(M.lang,{timeZone:M.tz});
        left.append(make('h2',date+' · '+Math.max(0,row.end-row.start).toFixed(1)+' s'),make('small',row.id));
        if(host&&/^[0-9.]+-[a-zA-Z0-9]+$/.test(row.id)){
          for(const [key,file] of [['snapshot','snapshot.jpg'],['fullVideo','clip.mp4']]){
            if(file==='snapshot.jpg'&&row.snap===false||file==='clip.mp4'&&row.clip===false)continue;
            const a=make('a',T(key)+' ↗');a.href=host+'/api/events/'+row.id+'/'+file;a.target='_blank';a.rel='noopener noreferrer';tools.append(a)
          }
        }
        if(!tools.childElementCount)tools.append(make('small',T('auNoMedia')));
        tools.style.marginTop='9px';left.append(tools);
        if(data.unmatched)right.append(make('strong',T('auUnknown')),make('small',data.camera));
        else{
          if(row.mark==='miss')card.className='flag';
          right.append(make('h2',T('au'+row.why)),make('p',(row.n<2?'—':row.pct+' %')+' / '+row.limit+' % · '+row.n+' '+T('auPoints')+' · '+(row.zones.join(' → ')||'—')));
          const r=make('div','','row');
          for(const k of ['ok','miss','unsure']){
            const b=this.btn(T('au'+k),()=>this.load({mark:row.mark===k?'open':k,id:row.id,rev:row.rev}));
            b.setAttribute('aria-pressed',String(row.mark===k));r.append(b);
          }
          right.append(r);
          if(row.track11?.length){
            const detail=make('details');
            detail.append(make('summary',T('v11track')+' · '+row.track11.length+' (s, x %, y %)'));
            for(const [t,x,y] of row.track11)detail.append(make('p',t+' s · '+x+' % · '+y+' %'));
            right.append(detail);
          }
          if(row.recovered11)right.append(make('p',T('v11recovered')+' · '+T('v11track')+' '+(row.pathCount11||0)+' · '+(row.recovered11==='operator'?T('v11manual'):T('g'+row.recovered11))));
          else if(row.start>Date.now()/1000-86400 && (!row.camera||row.camera===data.camera)){
            const action=this.btn(T('v11log'),()=>{
              const ok=this.btn(T('v11confirm'),async()=>{
                ok.disabled=true;
                try{
                  const res=await this.h.callWS({type:'mechmind_live/rules',action:'save',example:{diagnostic:'recover11',id:row.id,rev:row.rev,direction:'in'}});
                  if(!res.queued)throw Error();
                  await this.load();
                }catch{say(T('auError'));ok.disabled=false}
              });
              const back=this.btn('×',()=>right.replaceChild(action,confirm));
              const confirm=make('div','','row');confirm.append(ok,back);right.replaceChild(confirm,action);
            });
            right.append(action);
          }
        }
        card.append(left,right);rows.append(card)
      }
      if(!rows.childElementCount)rows.append(make('p',T('auEmpty')));
    }catch(e){say(T('auError'))}finally{this.q("main").setAttribute("aria-busy","false");this.busy=false}
  }
}
customElements.define("mechmind-filter-audit",FilterAudit);

  class Portal10 extends HTMLElement{
    constructor(){super();this.root=this.attachShadow({mode:'open'});this.shown=false}
    set hass(h){this.h=h}
    async call(example,save=false){
      const d=await this.h.callWS({type:"mechmind_live/rules",action:save?"save":"read",example});
      if(!d.version||d.error)throw Error(d.error||'offline');
      return d;
    }
    error(e){
      this.note.textContent=({invalid:T('invalid10'),duplicate:T('duplicate10'),stale:T('gStale')})[e.message]||T('offline');
    }
    async load(index=0,change=null){
      if(this.busy)return;
      this.busy=true;
      if(!this.note){
        this.note=make('p');this.root.replaceChildren(this.note)
      }
      this.note.textContent=T('loading');
      try{
        const data=await this.call({diagnostic:'portal10',index,...change},!!change);
        this.render(data);
        if(change)this.note.textContent=T('saved');
        this.shown=true
      }catch(e){this.error(e)}
      finally{this.busy=false}
    }
    render(d){
      const p=JSON.parse(JSON.stringify(d.port)),i=d.index;
      const style=make('style');
      style.textContent=':host{display:block;color:var(--primary-text-color);line-height:1.45}*{box-sizing:border-box}main{max-width:1020px;margin:auto;padding:20px 16px 70px}section{border:1px solid var(--divider-color);border-radius:16px;background:var(--card-background-color);padding:18px;margin:14px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:15px}.row,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}label{display:grid;gap:5px;font-size:14px}input,select,button{font:inherit;min-height:40px;padding:8px 11px;background:var(--card-background-color);color:inherit;border:1px solid var(--divider-color);border-radius:9px;min-width:0}button{cursor:pointer}button:disabled{opacity:.5}.save{background:#087966;color:white}input[type=checkbox]{accent-color:#078577;width:22px}p,small{color:var(--secondary-text-color)}h2,h3,p{margin:0 0 12px}.camera{margin:12px 0;align-items:end}figure{position:relative;margin:12px 0 20px;height:145px;border-radius:12px;background:#364655;color:white;overflow:hidden}figure b{position:absolute;left:12px}figure div{position:absolute;background:#126659;left:0;right:0;bottom:0}figure i{position:absolute;border:2px solid #ffc254;background:#ffb84040}article{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--divider-color);padding:10px 0}article b{text-align:right}strong{font-size:14px}small{display:block;margin:10px 0}footer{position:sticky;bottom:0;padding:12px;background:var(--card-background-color);border-radius:12px}';
      const main=make('main'),nav=make('div','','row'),form=make('form'),section=(title,hint)=>{
        const s=make('section');s.append(make('h3',title));if(hint)s.append(make('p',hint));form.append(s);return s
      };
      this.root.replaceChildren(style,main);
      const button=(t,fn)=>{const a=make('button',t);a.type='button';a.onclick=fn;return a};
      const header=make('h2',T('ports10')+' · '+p.name);
      main.append(make('small','MECHMIND LIVE  /  '+d.version),header,nav,form);
      const pick=make('select');pick.setAttribute('aria-label',T('ports10'));
      for(let j=0;j<d.count;j++)pick.add(new Option((j+1)+' / '+d.count+(j===i?' · '+p.name:''),String(j)));
      pick.value=String(i);pick.onchange=()=>this.load(+pick.value);
      nav.append(pick,button('+ '+T('addDoor10'),()=>this.render({...d,index:d.count,create:true,port:{...p,primary:'',name:T('door')+' '+(d.count+1),cameras:[],sensor:''}})));
      if(d.create)pick.value='';
      if(d.mode!=='gate')main.prepend(make('p',T('zoneWarning10')));
      const input=(g,k,desc,obj=p,min,max,locked=false)=>{
        const lab=make('label',desc),ctrl=make('input');
        ctrl.value=obj[k];ctrl.readOnly=locked;
        if(min!==undefined){ctrl.type='number';ctrl.min=min;ctrl.max=max}
        ctrl.required=k!=='sensor'&&k!=='label';
        ctrl.oninput=()=>{obj[k]=min===undefined?ctrl.value.trim():ctrl.valueAsNumber};
        lab.append(ctrl);g.append(lab);return ctrl
      };
      const grid=s=>{const box=make('div','','grid');s.append(box);return box};
      const site=section(T('ports10'),T('siteHelp10')),g=grid(site);
      input(g,'name',T('name10'));input(g,'origin',T('from10'));input(g,'destination',T('to10'));
      const cameras=section(T('cameras'),T('camHelp10')),camgrid=grid(cameras);
      input(camgrid,'primary',T('primary10'),p,undefined,undefined,i===0);
      input(camgrid,'width',T('width'),p,128,16384,i===0);input(camgrid,'height',T('height'),p,96,16384,i===0);
      const rows=make('div');
      const list=()=>{
        rows.replaceChildren();
        for(const c of p.cameras){
          const line=grid(rows);line.classList.add('camera');
          input(line,'id',T('cameraName'),c);
          const side=make('select'),lab=make('label',T('role10'));
          for(const [key,caption] of [['yard','outside'],['shop','inside'],['lift','lift'],['sideLR','b21lr'],['sideRL','b21rl']])side.add(new Option(T(caption),key));
          if(!i&&d.mode==='gate')for(const [key,arrow] of [['flowLR','→'],['flowRL','←']])side.add(new Option(T('f23')+' · '+T('in')+' '+arrow,key));
          if(!i&&d.mode==='gate'&&d.ai22)for(const [key,caption] of [['visualLR','z22l'],['visualRL','z22r']])side.add(new Option(T(caption),key));
          side.value=c.side;side.onchange=()=>{c.side=side.value};lab.append(side);line.append(lab);
          input(line,'label',T('name10'),c);
          line.append(button(T('gRemove'),()=>{p.cameras.splice(p.cameras.indexOf(c),1);list()}))
        }
      };
      cameras.append(rows,button('+ '+T('cameraName'),()=>{if(p.cameras.length<19){p.cameras.push({id:'',side:'yard',label:''});list()}}));list();cameras.append(make('p',T('b21hint')));
      const bounds=section(T('gGate'),T('boundary10')),chart=make('figure'),zone=make('div'),mark=make('i'),top=make('b'),bottom=make('b');
      top.style.top='8px';bottom.style.bottom='8px';chart.append(zone,mark,top,bottom);bounds.append(chart);
      const gg=grid(bounds),fields19={};
      for(const [k,min,max] of [['y',15,80],['margin',2,10],['left',0,90],['right',10,100]])fields19[k]=input(gg,k,T('g'+k)+' (%)',p,min,max);
      const policy=section(T('rules'),T('lateHint10')),rg=grid(policy);
      input(rg,'window',T('window10'),p,3,90);input(rg,'minimum',T('min10')+' ('+d.limit+' %)',p,0,50);
      if(!i&&d.mode==='gate'){
        p.seconds22??=5;input(rg,'seconds22',T('z22w'),p,1,10);
        cameras.append(make('p',T('f23hint')));
        if(d.ai22)cameras.append(make('p',T('z22h')))
      }
      const sensor=input(rg,'sensor',T('signal10'));sensor.placeholder='binary_sensor.…';
      const checks=grid(policy);
      const refs={};
      for(const k of ['reverse','late','pair','strict']){
        const lab=make('label',T(k+'Flag10'),'row'),ctrl=make('input');ctrl.type='checkbox';ctrl.checked=p[k];
        ctrl.onchange=()=>{p[k]=ctrl.checked;draw()};refs[k]=ctrl;lab.prepend(ctrl);checks.append(lab)
      }
      p.split19??=50;
      fields19.split19=input(gg,'split19',T('p19split')+' (%)',p,15,85);
      const canvas=make('canvas'),pic=new Image(),tools19=make('div','','row'),mode19=make('select');
      for(const k of ['y','left','right','margin','split19'])mode19.add(new Option(k==='split19'?T('p19split'):T('g'+k),k));
      const load19=button(T('p19still'),async()=>{
        load19.disabled=true;
        try{
          if(chart.hidden){chart.hidden=false;canvas.hidden=mode19.hidden=true;pic.removeAttribute('src');load19.textContent=T('p19still');return}
          if(p.primary!==d.port.primary)throw Error('stale');
          const r=await this.call({diagnostic:'photo19',index:i,rev:d.rev});
          pic.src='data:image/jpeg;base64,'+r.photo;await pic.decode();
          canvas.width=pic.width;canvas.height=pic.height;chart.hidden=true;canvas.hidden=mode19.hidden=false;
          load19.textContent=T('close');draw()
        }catch(e){this.error(e)}finally{load19.disabled=false}
      });
      mode19.hidden=canvas.hidden=true;
      canvas.style.cssText='max-width:100%;width:100%;margin:12px auto;cursor:crosshair;border-radius:12px';
      tools19.append(load19,mode19);if(!d.create)bounds.append(tools19,canvas);
      canvas.onclick=e=>{
        const k=mode19.value,f=fields19[k],r=canvas.getBoundingClientRect();
        const x=100*(e.clientX-r.left)/r.width,y=100*(e.clientY-r.top)/r.height,v=p.reverse?100-y:y;
        f.value=Math.min(+f.max,Math.max(+f.min,Math.round(k==='y'?v:k==='margin'?Math.abs(v-p.y):x)));
        f.dispatchEvent(new Event('input',{bubbles:true}))
      };
      const overlay19=()=>{
        if(canvas.hidden)return;
        canvas.getContext('2d').drawImage(pic,0,0);
        plot20(canvas,p)
      };
      const scheme=make('canvas');
      scheme.width=640;scheme.height=224;scheme.style.cssText='display:block;width:100%;height:100%;background:#102236';
      chart.replaceChildren(scheme);
      const draw=()=>{
        overlay19();plot20(scheme,p);
        const y=p.reverse?100-p.y:p.y;zone.style.top=y+'%';Object.assign(mark.style,{left:p.left+'%',width:(p.right-p.left)+'%',top:(y-p.margin)+'%',height:2*p.margin+'%'});
        refs.late.disabled=p.strict;refs.pair.disabled=p.strict||!p.late
      };draw();
      const footer=make('footer'),save=make('button',T('gSave'),'save');
      this.note=make('strong');this.note.setAttribute('role','status');
      form.oninput=()=>{draw();this.note.textContent=T('gDirty')};
      form.onsubmit=async e=>{e.preventDefault();save.disabled=true;await this.load(i,{rev:d.rev,port:p});save.disabled=false};
      footer.append(save,button(T('gUndo'),()=>this.load(d.create?0:i)));
      if(i&&!d.create){
        const del=button(T('gRemove'),()=>{if(del.dataset.ask)this.load(i,{rev:d.rev,delete:true});else{del.textContent=T('again10');del.dataset.ask='1'}});
        footer.append(del)
      }
      footer.append(this.note);form.append(footer);
      if(!d.create){
        const sim=make('section'),results=make('div');
        const run=button(T('test10'),async()=>{
          run.disabled=true;
          try{
            const r=await this.call({diagnostic:'simulate10',index:i});
            results.replaceChildren();
            r.rows.forEach((value,k)=>{
              const line=make('article');line.append(make('span',T('case10_'+k)),make('b',T('res10_'+value)));results.append(line)
            });
            if(r.motion23){
              results.append(make('h3',T('f23')+' · ±5 s'));
              const captions=['+2 s · '+T('in'),'+8 s',T('f23double'),T('res10_opposite')];
              r.motion23.forEach((value,k)=>{
                const line=make('article');line.append(make('span',captions[k]),make('b',T('res10_'+value)));results.append(line)
              })
            }
            if(r.visual22){
              results.append(make('h3',T('z22sim')+' · ±5 s'));
              const captions=['+2 s · '+T('white')+' / '+T('z22type'),T('color')+' · '+T('red'),T('z22type')+' · SUV','+10 s',T('z22double'),T('res10_opposite')];
              r.visual22.forEach((value,k)=>{
                const line=make('article');line.append(make('span',captions[k]),make('b',T('res10_'+value)));results.append(line)
              })
            }
            results.prepend(make('small',T('simNote10')+' · '+T(r.direction)+' · '+(r.rows.length+(r.visual22?.length||0)+(r.motion23?.length||0))))
          }catch(e){this.error(e)}finally{run.disabled=false}
        });
        sim.append(make('h3',T('sim')),make('p',T('simHint10')),run,results);main.append(sim);
        if(!i){
          const replay=make('mechmind-replay19');
          replay.getDraft=()=>({revision:d.rev,geometry:Object.fromEntries(['left','right','y','margin','split19','reverse'].map(k=>[k,p[k]]))});
          main.append(replay);replay.hass=this.h
        }
      }
    }
  }
  customElements.define('mechmind-portals10',Portal10);


  // Each save addresses one plate. Keep staff and delivery information in the local admin view.
  class VehicleRegister13 extends HTMLElement {
    constructor(){
      super();this.root=this.attachShadow({mode:'open'});this.history13=[];this.seq=0;
    }
    set hass(h){this.h=h}
    catLabel16(k){return k==='house'&&this.business?this.business+' · '+T('r13house'):T('r13'+k)}
    get fleet(){return this.localName==='mechmind-gate85'}
    call(save,example){
      return this.h.callWS({type:'mechmind_live/rules',action:save?'save':'read',
        example:{diagnostic:'registry13',scope:this.fleet?'fleet':'profiles',...example}});
    }
    start(){
      const root=this.root,el=make;
      const style=el('style',`
      :host{display:block;color:var(--primary-text-color);font:14px/1.5 Roboto,Arial,sans-serif;--line:var(--divider-color,#82939744);--card:var(--card-background-color,#fff);--dim:var(--secondary-text-color);--accent:#087c6a}
      *{box-sizing:border-box}main{max-width:1180px;margin:auto;padding:28px 20px 70px}
      header,.bar,footer,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      header,footer{justify-content:space-between}h2,h3,p{margin:0}h2{font-size:24px}h3{font-size:19px}
      p,small,th{color:var(--dim)}p{max-width:82ch;margin:5px 0 15px}small{font-size:13px}
      button,select,input{font:inherit;color:inherit;border:1px solid var(--line);border-radius:8px;min-height:42px;padding:8px 13px;background:var(--card)}
      input,select{width:100%;min-width:0}button{cursor:pointer;font-weight:500;white-space:nowrap}button:hover{border-color:var(--accent)}
      button:disabled{opacity:.5;cursor:default}.primary{background:var(--accent);border-color:transparent;color:white}
      .bar{margin:18px 0}.bar input{flex:1;min-width:180px}.bar select{width:auto;max-width:100%}
      .box,dialog{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:auto}
      table{border-collapse:collapse;width:100%;text-align:left}th,td{padding:12px 15px;overflow-wrap:anywhere;border-bottom:1px solid var(--line)}
      th{font-weight:500;background:var(--secondary-background-color);font-size:13px}tbody tr:last-child td{border-bottom:0}
      td:first-child{font-weight:600;letter-spacing:.06em;white-space:nowrap}.actions{justify-content:flex-end;gap:6px;flex-wrap:nowrap}
      .actions button{font-size:13px;padding:6px 10px;min-height:36px}.remove{color:var(--error-color,#b23d37)}
      .chip{font-weight:500;font-size:12px;letter-spacing:normal;padding:4px 8px;border-radius:6px;background:#159b8820;display:inline-block}
      .empty{text-align:center;padding:32px 12px;color:var(--dim)}footer{margin-top:14px}
      dialog{color:inherit;width:min(510px,94vw);padding:22px;max-height:90vh}dialog::backdrop{background:#07152680}
      label{display:block;font-weight:500;margin:13px 0}label input,label select{display:block;margin-top:5px;font-weight:400}
      input[readonly]{opacity:.75;background:var(--secondary-background-color)}form footer{justify-content:flex-end}
      [role=status]{color:var(--dim)}[role=alert]{color:var(--error-color,#b23d37)}:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
      @container(max-width:690px){main{padding:16px 12px}h2{font-size:21px}thead{display:none}table,tbody,tr,td{display:block}
      tr{padding:12px;border-bottom:1px solid var(--line)}tr:last-child{border:0}td{padding:4px;border:0;display:flex;gap:12px;justify-content:space-between;text-align:right}
      td:not(:last-child)::before{content:attr(data-label);color:var(--dim);font-weight:400;letter-spacing:0;text-align:left}
      .actions button{flex:1;min-height:42px}.actions{margin-top:6px}.bar input{flex-basis:100%}}
      `);
      const main=el('main'),head=el('header'),bar=el('div','','bar');
      this.categories=['unset','supplier','courier','mechanic','private','friend','company','house','loan','delivery','other'];
      this.btn=(text,action,cls='')=>{let b=el('button',text,cls);b.type='button';b.onclick=action;return b};
      this.add=this.btn('+ '+T('r13add'),()=>this.form(null), 'primary');
      head.append(el('h2',T(this.fleet?'gOwn':'r13title')),this.add);
      const q=this.q=el('input');q.type='search';q.maxLength=80;q.placeholder=T(this.fleet?'r13findOwn':'r13find');q.setAttribute('aria-label',q.placeholder);
      const search=()=>{this.history13=[];this.load(0)};
      q.oninput=()=>{clearTimeout(this.timer);this.timer=setTimeout(search,350)};
      q.onkeydown=e=>{if(e.key==='Enter'){clearTimeout(this.timer);search()}};
      bar.append(q);
      if(this.fleet){
        const cat=this.cat=el('select');cat.setAttribute('aria-label',T('r13category'));cat.add(new Option(T('r13category')+' · '+T('all'),''));
        for(const k of this.categories)cat.add(new Option(T('r13'+k),k));
        cat.onchange=search;bar.append(cat);
      }
      bar.append(this.btn(T('reload'),search));
      this.status=el('div');this.status.setAttribute('role','status');
      this.content=el('div');this.dialog=el('dialog');
      main.append(head,el('p',T(this.fleet?'r13fleetHelp':'r13help')),bar,this.status,this.content,this.dialog);
      if(this.fleet){
        const company=el('form','','bar'),name=this.name16=el('input'),label=el('label',T('p16company'));
        name.setAttribute('aria-label',T('p16company'));name.maxLength=48;name.disabled=true;label.append(name);label.style.flex='1 1 190px';
        const save=this.save16=el('button',T('save'),'primary');save.type='submit';save.disabled=true;
        name.oninput=()=>{this.editing16=true;save.disabled=false};
        company.append(label,save);main.insertBefore(company,bar);
        company.onsubmit=async ev=>{
          ev.preventDefault();save.disabled=name.disabled=true;
          try{
            const r=await this.call(true,{operation:'business16',name:name.value.trim(),rev:this.companyRev});
            if(!r.saved){this.status.textContent=T(r.error||'invalid');this.editing16=false;return}
            this.editing16=false;await this.load(0,T('gSaved'));
          }catch{this.status.textContent=T('offline')}
          finally{name.disabled=false;save.disabled=!this.editing16}
        };
      }

      root.replaceChildren(style,main);
    }
    async load(offset=0,notice=''){
      if(!this.q)this.start();
      if(this.dialog.open)return;
      if(!offset)this.history13=[];
      const seq=++this.seq;this.add.disabled=true;this.status.textContent=T('loading');this.content.replaceChildren();
      try{
        const data=await this.call(false,{offset,q:this.q.value.trim(),category:this.cat?.value||''});
        if(seq!==this.seq)return;
        if(!Array.isArray(data.rows))throw Error();
        if(offset&&!data.rows.length)return this.load(0);
        if(this.fleet){
          this.business=data.business16||'';
          if(!this.editing16){this.name16.disabled=false;this.name16.value=this.business;this.companyRev=data.gateRev}
          this.cat.querySelector('option[value="house"]').textContent=this.catLabel16('house');
        }
        this.gateRev=data.gateRev;this.status.textContent=notice;this.add.disabled=false;this.draw(data);
      }catch{if(seq===this.seq)this.status.textContent=T('offline')}
    }
    draw(d){
      const el=make,box=el('div','','box'),table=el('table'),thead=el('thead'),titles=el('tr'),tbody=el('tbody');
      const cols=this.fleet?['plate','r13category','r13owner','r13driver']:['plate','make','model','color'];
      for(const k of cols)titles.append(el('th',T(k)));titles.append(el('th'));thead.append(titles);table.append(thead,tbody);
      for(const row of d.rows){
        const tr=el('tr'),f=row.fields||{};
        const cells=this.fleet?[row.plate,this.catLabel16(row.category),row.owner,row.driver]:[row.plate,f.make,f.model,f.color?T(f.color):''];
        cells.forEach((v,i)=>{
          const td=el('td');td.dataset.label=T(cols[i]);td.append(el('span',v||'—',this.fleet&&i===1?'chip':''));
          if(row.own&&i===0)td.append(' ',el('span',T('v12own'),'chip'));
          tr.append(td);
        });
        const tools=el('td'),buttons=el('div','','actions');
        for(const erase of [false,true]){
          const label=T(erase?'remove':'edit'),b=this.btn(label,()=>this.form(row,erase),erase?'remove':'');
          b.setAttribute('aria-label',label+' '+row.plate);buttons.append(b);
        }
        tools.append(buttons);tr.append(tools);tbody.append(tr);
      }
      box.append(d.rows.length?table:el('div',T('r13empty'),'empty'));
      const foot=el('footer'),buttons=el('div','','actions'),end=d.offset+d.rows.length;
      foot.append(el('small',(end?(d.offset+1)+'–'+end:'0')+' / '+d.total+' · '+T('gLocal')));
      if(d.offset)buttons.append(this.btn(T('previous'),()=>this.load(this.history13.pop()||0)));
      if(end<d.total)buttons.append(this.btn(T('next'),()=>{this.history13.push(d.offset);this.load(end)}));
      foot.append(buttons);this.content.replaceChildren(box,foot);
    }
    async form(row,erase=false){
      let contacts=[];
      if(this.fleet&&!erase)try{
        const list=await getPeople(this.h);
        if(this.gateRev!==list.rev){await this.load(0,T('v122stale'));return}
        contacts=list.rows;
      }catch{this.status.textContent=T('offline');return}
      if(this.dialog.open)return;
      const el=make,dlg=this.dialog,f=el('form'),fields={},blank=!row;
      const title=el('h3',T(erase?'remove':row?'edit':'r13add')+' · '+(row?.plate||T(this.fleet?'gOwn':'r13title')));
      title.id='heading';dlg.setAttribute('aria-labelledby','heading');f.append(title);
      const field=(k,name,value,options,max=80)=>{
        const label=el('label',T(name)),input=el(options?'select':'input');fields[k]=input;
        input.setAttribute('aria-label',T(name));
        if(options)for(const [v,t] of options)input.add(new Option(t,v));
        else{input.maxLength=max;input.autocomplete='off'}
        input.value=value||'';label.append(input);f.append(label);return input;
      };
      if(erase)f.append(el('p',T(this.fleet?'r13removeOwn':'r13remove')));
      else{
        const plate=field('plate','plate',row?.plate,null,24);plate.required=true;plate.readOnly=!!row&&this.fleet;
        plate.oninput=()=>{plate.value=plate.value.toUpperCase()};
        if(this.fleet){
          field('category','r13category',row?.category||'unset',this.categories.map(k=>[k,this.catLabel16(k)]));
          for(const rel of ['owner','driver']){
            const old=row?.[rel]&&!row[rel+'Ref'];
            const options=[['','—'],...(old?[['legacy',row[rel]+' · '+T('p17legacy')]]:[])];
            for(const r of contacts)if(rel==='owner'||r.kind==='person')options.push([r.id,label17(r,contacts)]);
            field(rel+'Ref','r13'+rel,row?.[rel+'Ref']||(old?'legacy':''),options);
          }
          fields.ownerRef.onchange=()=>{
            const role=contacts.find(r=>r.id===fields.ownerRef.value)?.role;
            if(role&&fields.category.value==='unset'&&this.categories.includes(role))fields.category.value=role;
          };
          fields.category.onchange=()=>{
            if(fields.category.value==='house'&&!fields.ownerRef.value&&contacts.some(r=>r.id==='self'))fields.ownerRef.value='self';
          };
          f.append(el('p',T('p17fleet')));
        }else{
          field('make','make',row?.fields.make,null,48);field('model','model',row?.fields.model,null,48);
          field('color','color',row?.fields.color,[['',T('v122auto')],...'grey silver red blue white black yellow green brown orange beige purple pink gold'.split(' ').map(k=>[k,T(k)])]);
        }
        f.append(el('p',T(this.fleet?'r13fleetHelp':'r13help')));
      }
      const foot=el('footer'),msg=el('div'),cancel=this.btn(T('cancel'),()=>dlg.close()),save=el('button',T(erase?'remove':'save'),erase?'remove':'primary');
      msg.setAttribute('role','alert');save.type='submit';foot.append(cancel,save);f.append(msg,foot);
      dlg.oncancel=e=>{if(save.disabled)e.preventDefault()};
      f.onsubmit=async e=>{
        e.preventDefault();if(save.disabled)return;
        const values=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,input.value.trim()]));
        const plate=values.plate||row?.plate;delete values.plate;
        if(this.fleet&&!erase)for(const k of ['owner','driver'])if(values[k+'Ref']==='legacy'){
          values[k+'Ref']='';values[k]=row[k];
        }
        if(!erase&&!fields.plate.value.trim()){msg.textContent=T('invalidNum');return}
        const request={plate,previous:row?.plate||'',operation:erase?'delete':blank?'create':'edit',confirm:erase,
          rev:row?.rev??(this.fleet?this.gateRev:''),...(this.fleet?values:{fields:values,actor:(this.h.user.name||'HA').slice(0,48)})};
        save.disabled=cancel.disabled=true;msg.textContent=T('loading');
        try{
          const reply=await this.call(true,request);
          if(!reply.saved){msg.textContent=T(reply.error||'invalid');return}
          dlg.close();this.q.value='';if(this.cat)this.cat.value='';
          await this.load(0,T('gSaved')+' · '+plate.toUpperCase());
        }catch{msg.textContent=T('offline')}
        finally{save.disabled=cancel.disabled=false}
      };
      dlg.replaceChildren(f);dlg.showModal();if(erase)cancel.focus();
    }
  }
  customElements.define('mechmind-gate85',class extends VehicleRegister13{});
  customElements.define('mechmind-register13',VehicleRegister13);

  // Live state comes only from the selected HA entities. Simulation never writes events.
  function within16(e,rows,windowMinutes){
    return rows.filter(([ts])=>Math.abs(ts-e.ts)<=60*windowMinutes)
      .sort((a,b)=>Math.abs(a[0]-e.ts)-Math.abs(b[0]-e.ts));
  }
  function wifiName26(h,id,d){
    const row=d?.wifi26?.[id];
    if(row)return [row.name||id,row.mac.toUpperCase(),row.status==='active'?'':T('w26'+row.status)].filter(Boolean).join(' · ');
    const attrs=h.states[id]?.attributes||{},mac=attrs.mac||attrs.mac_address;
    return [attrs.friendly_name||id,mac?.toUpperCase()].filter(Boolean).join(' · ')
  }
  function wifiPicker26(h,host,choose,selected,activated){
    const u=k=>T('w26'+k),root=make('section'),title=make('h2',u('wifi')),top=make('div'),query=make('input'),note=make('p'),list=make('div');
    let data=[],busy=false;
    const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
    const request=(action,v={})=>h.callWS({type:'mechmind_live/wifi26',action,...v});
    const refresh=button(u('refresh'),()=>load());
    query.type='search';query.placeholder=u('filter');query.setAttribute('aria-label',u('filter'));
    top.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap';query.style.cssText='flex:1;min-width:150px';
    list.style.cssText='max-height:300px;overflow:auto';note.setAttribute('role','status');
    top.append(query,refresh);root.append(title,make('p',u('desc')),top,note,list);host.append(root);
    const draw=()=>{
      list.replaceChildren();let count=0;
      const normalize=x=>String(x).toLocaleLowerCase().replace(/[. :_-]/g,'');
      for(const row of data){
        if(!row.online||!normalize([row.name,row.mac,row.ssid].join(' ')).includes(normalize(query.value)))continue;
        count++;
        const line=make('div'),info=make('div'),name=row.name||u('unnamed'),used=row.id&&selected().includes(row.id);
        line.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--divider-color,#8884)';
        info.style.cssText='flex:1 1 190px;overflow-wrap:anywhere';
        info.append(make('strong',name),make('small',[row.mac.toUpperCase(),row.ssid,u(used?'used':row.status)].filter(Boolean).join(' · ')));
        line.append(info);
        if(used)line.append(make('small','✓'));
        else if(row.id)line.append(button(u('select'),()=>{choose(row,name);draw()}));
        if(row.status==='disabled')line.append(make('small',u('manual')));
        else if(row.status!=='active')line.append(button(u(row.status==='available'?'turnon':'connect'),()=>{
          const confirm=button(u('check'),async()=>{
            if(busy)return;
            busy=true;confirm.disabled=refresh.disabled=true;
            try{
              const r=await request('activate',{site:row.site,mac:row.mac,confirmed:true});
              note.textContent=u(r.status==='pending'?'pending':'reload');
              if(r.status==='pending')setTimeout(()=>{if(root.isConnected){if(activated)activated();else load()}},4500)
            }catch{note.textContent=T('offline')}
            finally{busy=false;refresh.disabled=false;line.replaceChildren(info)}
          });
          line.replaceChildren(info,make('p',u('warn')),button(T('cancel'),draw),confirm)
        }));
        list.append(line)
      }
      title.textContent=u('wifi')+' · '+count;
      if(!count)list.append(make('p',u('none')))
    };
    query.oninput=draw;
    async function load(){
      if(busy)return;busy=true;refresh.disabled=true;note.textContent=T('loading');
      try{const r=await request('read');data=r.rows;note.textContent=r.loaded?'':u('fallback');draw()}
      catch{note.textContent=T('offline')}
      finally{busy=false;refresh.disabled=false}
    }
    draw.load=load;load();return draw
  }
  class Presence15 extends HTMLElement {
    disconnectedCallback(){this.stopLog()}
    connectedCallback(){if(this.data&&!this.parentElement?.hidden)this.openLog()}
    stopLog(){clearInterval(this.clock);this.clock=null;this.run16=(this.run16||0)+1}
    openLog(){
      this.stopLog();
      if(!this.data||!this.logBox)return;
      this.refresh16();
      this.clock=setInterval(()=>{if(!document.hidden&&!this.parentElement?.hidden)this.refresh16()},30000);
    }
    async refresh16(){
      const seq=this.run16;
      if(this.fetching16===seq)return;
      this.fetching16=seq;
      const out=this.logBox;
      try{
        const {events,rev,flags}=await this.call('history');
        if(seq!==this.run16)return;
        if(rev!==this.data.rev){this.live.replaceChildren();this.data.flags={live:false};out.textContent=T('stale');return}
        this.data.flags=flags;this.status();
        if(!events.length){
          out.textContent=T('p16empty');
          if(flags.match&&flags.record&&this.data.phones.some(p=>p.record)&&this.tested!==seq){
            const r=await this.h.callWS({type:'mechmind_live/rules',action:'read',example:{diagnostic:'movements16',offset:0}});
            if(seq!==this.run16)return;
            if(Array.isArray(r.rows))this.tested=seq;
            else out.textContent=T('p16missing');
          }
          return
        }
        let moves=[],error=false;
        try{
          if(flags.match){
          const cutoff=events.at(-1).ts-this.data.window*60;
          for(let offset=0;offset<=10000;offset+=40){
            const reply=await this.h.callWS({type:'mechmind_live/rules',action:'read',example:{diagnostic:'movements16',offset}});
            if(seq!==this.run16)return;
            if(!Array.isArray(reply.rows))throw Error();
            moves.push(...reply.rows);
            if(!reply.more||reply.until<cutoff)break;
            if(offset===10000)error=true;}
          }
        }catch{error=true}
        if(seq!==this.run16)return;
        const area=mac=>mac==='home'?T('p15connected'):mac?(this.data.aps.find(a=>a.mac===mac)?.area||'AP')+' · '+mac.slice(-5):T('p15away');
        const time=ts=>new Intl.DateTimeFormat(M.lang,{timeZone:M.tz,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(ts*1000);
        const fragment=document.createDocumentFragment();
        if(error)fragment.append(make('p',T('p16missing')));
        for(const e of events){
          const p=this.data.phones.find(p=>p.entity===e.entity);
          if(!p)continue;
          const row=make('article'), matches=within16(e,moves,this.data.window);
          row.append(make('small',time(e.ts)+' · '+p.name),make('strong',area(e.src)+' → '+area(e.dst)));
          if(flags.match&&!matches.length&&!error)row.append(make('small',T('p16no')));
          for(const [stamp,dir,num] of matches){
            const delta=Math.round(stamp-e.ts);
            row.append(make('div',[num,T('p16'+dir),time(stamp),(delta>0?'+':'')+delta+' s',p.plate===num?T('p16linked'):T('p16near')].join(' · ')));
          }
          fragment.append(row);
        }
        out.replaceChildren(fragment);
      }catch{if(seq===this.run16)out.textContent=T('offline')}
      finally{if(seq===this.fetching16)this.fetching16=null}
    }

    constructor(){
      super();this.r=this.attachShadow({mode:'open'});
      this.r.innerHTML=`<style>
        :host{display:block;color:var(--primary-text-color);font:15px/1.45 Roboto,Arial,sans-serif}
        *{box-sizing:border-box}main{max-width:1060px;margin:auto;padding:24px 20px 70px}
        h1{font-size:27px;margin:3px 0 8px}h2{font-size:18px;margin:0 0 12px}
        small,p,label{color:var(--secondary-text-color);font-size:13px}p{margin:5px 0 12px}
        section,article{background:var(--card-background-color);border:1px solid var(--divider-color,#8090aa55);border-radius:14px;padding:18px;margin:14px 0}
        .row,header,footer{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:12px 0}header{justify-content:space-between}
        article{border-inline-start:4px solid #939da9;overflow-wrap:anywhere}article.on{border-inline-start-color:#119d87}
        strong{display:block;font-size:17px}label{flex:1 1 190px;min-width:0}
        input,select,button{padding:9px 12px;min-height:42px;border-radius:8px;font:inherit;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color,#8090aa66)}
        input,select{width:100%;margin-top:4px;font-size:15px}
        button{cursor:pointer;font-weight:500}button.primary{color:white;background:#067462;border-color:#067462}
        button:disabled{opacity:.55;cursor:default}input[type=checkbox]{width:18px;min-height:18px;vertical-align:middle}
        footer{align-items:center}output{font-weight:500}form[aria-busy=true]{pointer-events:none;opacity:.7}
        @media(max-width:600px){main{padding:15px 10px 50px}label{flex-basis:100%}section{padding:12px}}
      </style><main><small>MECHMIND LIVE &nbsp; / &nbsp; 0.27.0</small><header><h1></h1></header><div id="body"></div><output role="status"></output></main>`;
      this.body=this.r.querySelector('#body');this.note=this.r.querySelector('output');
      this.r.querySelector('h1').textContent=T('p15title');
      this.r.querySelector('header').append(this.button(T('reload'),()=>this.load()));
    }
    button(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b}
    set hass(h){this.h=h;if(this.live)this.status()}
    call(action,more={}){return this.h.callWS({type:'mechmind_live/presence',action,...more})}
    async load(){
      if(this.busy)return;
      this.busy=true;this.note.textContent=T('loading');
      try{this.data=await this.call('read');this.render();this.note.textContent=''}
      catch{this.note.textContent=T('offline')}
      finally{this.busy=false}
    }
    status(){
      if(!this.data.flags?.live){this.last=null;this.live.textContent=T('p18hidden');return}
      const items=this.data.phones.map(p=>{
        const s=this.data.choices.includes(p.entity)?this.h.states[p.entity]:null;
        const online=s?.state==='home', mac=online&&this.data.flags.area?String(s.attributes.ap_mac||'').toLowerCase().replaceAll('-',':'):'';
        const area=mac&&this.data.aps.find(a=>a.mac===mac)?.area;
        return [p.name,p.plate,online?'connected':s?.state==='not_home'?'away':'missing',mac,area,online?s.attributes.essid:''];
      });
      const sig=JSON.stringify(items);if(sig===this.last)return;this.last=sig;
      this.live.replaceChildren();
      if(!items.length)this.live.append(make('p',T('p15none')));
      for(const [name,plate,state,mac,area,ssid] of items){
        const box=make('article','',state==='connected'?'on':'');
        box.append(make('strong',[name,plate,T('p15'+state)].filter(Boolean).join(' · ')));
        if(state==='connected'&&this.data.flags.area){
          box.append(make('div',area?T('p15likely')+' · '+area:T('p15unknown')));
          box.append(make('small',[ssid,mac?'AP '+mac:''].filter(Boolean).join(' · ')));
          if(!area&&mac)box.append(this.button(T('p15map'),()=>{
            const old=this.aps.find(a=>a.mac.value.toLowerCase()===mac);
            (old||this.addAP({mac})).area.focus();
          }));
        }
        this.live.append(box);
      }
    }
    async fleet(list){
      try{
        for(let offset=0;offset<500;){
          const res=await this.h.callWS({type:'mechmind_live/rules',action:'read',example:{diagnostic:'registry13',scope:'fleet',offset}});
          if(!list.isConnected||!res.rows?.length)break;
          for(const row of res.rows)list.append(new Option(row.plate,row.plate));
          offset+=res.rows.length;if(offset>=res.total)break;
        }
      }catch{/* Free entry remains available if the worker is down. */}
    }
    render(){
      const d=this.data,b=this.body;b.replaceChildren();this.last=null;
      this.live=make('div');b.append(make('p',T('p15help')),this.live);this.status();
      const log=make('section'),top=make('header');
      top.append(make('h2',T('p16log')),this.button(T('reload'),()=>this.refresh16()));
      this.logBox=make('div',T('loading'));this.logBox.style.cssText='max-height:450px;overflow:auto';
      log.append(top,make('p',T('p18tab')+' · '+this.data.flags.hours+' h · '+this.data.flags.limit+' · '+T('p18hint')),this.logBox);b.append(log);
      if(!this.parentElement?.hidden)this.openLog();
      const f=make('form'),list=make('datalist');list.id='v15';f.append(list);b.append(f);this.fleet(list);
      const section=k=>{const box=make('section');box.append(make('h2',T(k)));f.append(box);return box};
      const field=(row,k,v='',type='text')=>{
        const lab=make('label',T(k)),e=make(type==='select'?'select':'input');lab.append(e);row.append(lab);
        if(type!=='select'){e.type=type;e.value=v;e.maxLength=60}e.required=true;return e
      };
      const addRow=(parent,arr)=>{
        const box=make('div','','row'),obj={};parent.append(box);arr.push(obj);
        const del=this.button(T('remove'),()=>{arr.splice(arr.indexOf(obj),1);box.remove()});
        return {box,obj,del}
      };
      const refreshWifi=wifiPicker26(this.h,f,(r,name)=>{
        d.wifi26[r.id]=r;if(!d.choices.includes(r.id))d.choices.push(r.id);
        const obj=phone({entity:r.id,name:name.slice(0,60)});
        obj.name.focus()
      },()=>this.phones.map(x=>x.entity.value));
      const phones=section('p15phones'),rows=make('div');phones.append(rows);this.phones=[];
      const phone=p=>{
        const {box,obj,del}=addRow(rows,this.phones);
        obj.name=field(box,'p15name',p.name);
        obj.entity=field(box,'p15phone','','select');obj.entity.append(new Option('—',''));
        for(const id of d.choices)obj.entity.append(new Option(wifiName26(this.h,id,d),id));
        if(p.entity&&!d.choices.includes(p.entity))obj.entity.append(new Option(p.entity+' · '+T('offline'),p.entity));
        obj.entity.value=p.entity||'';
        obj.plate=field(box,'p15plate',p.plate);obj.plate.required=false;obj.plate.maxLength=16;obj.plate.setAttribute('list',list.id);
        obj.record=field(box,'p16record','','checkbox');obj.record.required=false;obj.record.checked=!!p.record;
        obj.record.disabled=d.wifi26[p.entity]?.status!=='active';obj.entity.onchange=()=>{obj.record.checked=false;obj.record.disabled=d.wifi26[obj.entity.value]?.status!=='active';refreshWifi()};del.addEventListener('click',refreshWifi);
        box.append(del);return obj
      };
      d.phones.forEach(phone);phones.append(this.button(T('add'),()=>phone({}).name.focus()));
      if(!d.choices.length)phones.append(make('p',T('p15enable')));
      const aps=section('p15aps'),arows=make('div');aps.append(arows);this.aps=[];
      this.addAP=a=>{
        const {box,obj,del}=addRow(arows,this.aps);
        obj.mac=field(box,'p15mac',a.mac);obj.mac.placeholder='xx:xx:xx:xx:xx:xx';
        obj.area=field(box,'area',a.area);box.append(del);return obj
      };
      d.aps.forEach(this.addAP);aps.append(this.button(T('add'),()=>this.addAP({}).mac.focus()));
      const footer=make('footer'),win=field(footer,'p15window',d.window,'number');win.min=1;win.max=30;
      const save=make('button',T('save'),'primary');save.type='submit';footer.append(save,this.note);f.append(footer);
      f.oninput=()=>{this.note.textContent=T('gDirty')};
      f.onsubmit=async ev=>{
        ev.preventDefault();if(this.busy)return;
        const fields={window:+win.value,phones:this.phones.map(p=>({entity:p.entity.value,name:p.name.value,record:p.record.checked,plate:p.plate.value.replace(/[ -]/g,'').toUpperCase()})),aps:this.aps.map(a=>({mac:a.mac.value,area:a.area.value}))};
        this.busy=true;save.disabled=true;f.setAttribute('aria-busy','true');
        try{this.data=await this.call('save',{rev:d.rev,fields});this.render();this.note.textContent=T('gSaved')}
        catch(err){this.note.textContent=T(err.code==='stale'?'stale':err.code==='invalid'?'p15invalid':'offline')}
        finally{this.busy=false;save.disabled=false;f.removeAttribute('aria-busy')}
      };
      const sim=make('section'),r=make('div','','row'),result=make('output');result.setAttribute('role','status');
      sim.append(make('h2',T('sim')),make('p',T('p15test')+' · '+d.window+' min'),r);b.append(sim);
      const duration=field(r,'p15elapsed',2,'number');duration.min=1;duration.max=60;
      const assigned=field(r,'p15assigned','','checkbox');assigned.required=false;assigned.checked=true;
      const actions=make('div','','row');sim.append(actions,result);
      for(const kind of ['arrive','leave','drive'])actions.append(this.button(T('p15'+kind),async()=>{
        if(!duration.reportValidity())return;
        const seq=this.seq=(this.seq||0)+1;
        try{
          const reply=await this.call('simulate',{kind,minutes:+duration.value,assigned:assigned.checked});
          if(seq!==this.seq)return;
          result.replaceChildren(make('strong',T('sim')+' · '+T('p15'+reply.result)),make('small',reply.trace.map(k=>T('p15'+k)).join(' → ')));
        }catch{result.textContent=T('offline')}
      }));
    }
  }
  customElements.define('mechmind-presence15',Presence15);

  const roles17={person:['mechanic','friend','private','other'],company:['supplier','courier','company','other']};
  const role17=k=>T(k==='company'?'p17company':'r13'+k);
  function label17(r,rows){
    const same=rows.some(x=>x.id!==r.id&&x.name===r.name);
    return [r.name,role17(r.role),r.company&&rows.find(x=>x.id===r.company)?.name,same&&r.id.slice(0,6)].filter(Boolean).join(' · ');
  }
  async function getPeople(h){
    const rows=[];let offset=0,rev;
    do{
      const data=await h.callWS({type:'mechmind_live/rules',action:'read',example:{diagnostic:'people17',offset}});
      if(!Array.isArray(data.rows)||rev!==undefined&&data.rev!==rev||data.next!=null&&data.next<=offset)throw Error('reload');
      rows.push(...data.rows);rev=data.rev;offset=data.next;
    }while(offset!=null);
    return {rows,rev};
  }
  class Contacts17 extends HTMLElement{
    set hass(h){this.h=h}
    button(k,fn,primary=false){
      const b=make('button',T(k),primary?'primary':'');b.type='button';b.onclick=fn;return b;
    }
    connectedCallback(){
      if(this.shadowRoot)return;
      const root=this.attachShadow({mode:'open'}),m=make('main'),css=make('style',`
        :host{display:block;color:var(--primary-text-color);font:15px/1.45 system-ui}
        *{box-sizing:border-box}main{max-width:1550px;margin:auto;padding:20px}
        h1{font-size:24px;margin:0}h2{font-size:19px;margin:0 auto 0 0}
        header,footer,article,.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
        @media(max-width:940px){.grid{grid-template-columns:minmax(0,1fr)}main{padding:12px}}
        section,dialog{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:16px;padding:16px;color:inherit}
        header{margin-bottom:14px}article{padding:14px 0;border-top:1px solid var(--divider-color)}
        article div{flex:1 1 190px;overflow-wrap:anywhere}small,p{color:var(--secondary-text-color);display:block}
        button,input,select{border:1px solid var(--divider-color);border-radius:9px;padding:9px 12px;color:inherit;background:var(--card-background-color);max-width:100%;font:inherit}
        button{cursor:pointer;font-size:14px}.primary{background:var(--primary-color);color:var(--text-primary-color)}
        button:disabled{opacity:.5}.bar input{flex:1 1 230px}output{display:block;margin:10px 0}
        .toggle27{display:flex;align-items:center;gap:6px;margin:6px 0;cursor:pointer}
        .toggle27 input{width:19px;height:19px;margin:0;accent-color:var(--primary-color)}
        .state27{padding:10px;border-inline-start:4px solid var(--divider-color);background:var(--secondary-background-color);border-radius:8px}
        .state27 strong,.state27 span{display:block}.state27.on{border-color:#119d87}
        .bar[hidden]{display:none}details{margin:12px 0}summary{cursor:pointer;color:var(--primary-color);font-weight:500}
        details small{padding:6px 0}fieldset{overflow-wrap:anywhere}dialog:has(fieldset){width:min(640px,94vw)}
        dialog{width:min(490px,94vw);max-height:85vh;overflow:auto}dialog::backdrop{background:#0007}
        label{display:block;margin:10px 0}label>*{display:block;width:100%;margin-top:5px}
        fieldset{margin:12px 0;border:1px solid var(--divider-color);min-width:0;border-radius:12px}
        footer{justify-content:flex-end;margin-top:18px}
      `);
      this.q=make('input');this.q.type='search';this.q.placeholder=T('p17find');this.q.setAttribute('aria-label',T('p17find'));
      this.filter=make('select');this.filter.setAttribute('aria-label',T('p17role'));this.filter.add(new Option(T('all'),''));
      for(const k of new Set([...Object.values(roles17).flat(),'house']))this.filter.add(new Option(role17(k),k));
      this.q.oninput=this.filter.onchange=()=>this.draw();
      const bar=make('div','','bar');bar.append(this.q,this.filter,this.button('reload',()=>this.load()));
      this.msg=make('output');this.grid=make('div','','grid');this.dlg=make('dialog');
      m.append(make('h1',T('p17tab')),make('p',T('p17info')),bar,this.msg,this.grid,this.dlg);root.append(css,m);
    }
    async load(note=''){
      if(this.busy||!this.h?.user?.is_admin)return;
      this.busy=true;this.rows=null;this.grid.replaceChildren();this.msg.textContent=T('loading');
      try{
        const [p,d]=await Promise.all([getPeople(this.h),this.h.callWS({type:'mechmind_live/devices17',action:'read'})]);
        this.dev=d;this.rows=p.rows;this.rev=p.rev;this.draw();this.msg.textContent=note;
      }catch{this.msg.textContent=T('offline')}finally{this.busy=false}
    }
    draw(){
      if(!this.rows)return;
      const q=this.q.value.trim().toLocaleLowerCase(),f=this.filter.value;
      this.grid.replaceChildren();
      for(const kind of ['person','company']){
        const box=make('section'),top=make('header'),title=make('h2'),key=kind==='person'?'p17person':'p17company';
        top.append(title,this.button('add',()=>this.edit({kind}),true));box.append(top);this.grid.append(box);
        let count=0;
        for(const row of this.rows){
          if(row.kind!==kind||f&&row.role!==f)continue;
          const devices=this.dev.links[row.id]||[],names=devices.map(x=>x.label),name=label17(row,this.rows);
          if(![name,...names,...row.plates].join(' ').toLocaleLowerCase().includes(q))continue;
          count++;
          const line=make('article'),info=make('div');
          info.append(make('strong',row.name),make('small',name.slice(row.name.length+3)));
          if(row.plates.length)info.append(make('small',row.plates.slice(0,10).join(', ')+(row.plates.length>10?' …':'')));
          if(names.length)info.append(make('small',names.join(' · ')));
          line.append(info);
          if(kind==='person')line.append(this.button('p17devices',()=>this.openDevices27(row)));
          if(row.id!=='self')line.append(this.button('edit',()=>this.edit(row)),this.button('remove',()=>this.edit(row,'delete')));
          box.append(line);
        }
        title.textContent=T(key)+' · '+count;
      }
    }
    async openDevices27(row){
      if(this.busy||this.dlg.open)return;
      this.busy=true;this.msg.textContent=T('loading');
      try{
        const [dev,config,log]=await Promise.all([
          this.h.callWS({type:'mechmind_live/devices17',action:'read'}),
          this.h.callWS({type:'mechmind_live/presence',action:'read'}),
          this.h.callWS({type:'mechmind_live/presence',action:'history'})]);
        if(config.rev!==log.rev||dev.rev!==this.dev.rev){this.msg.textContent=T('v122stale');return}
        this.dev=dev;this.presence27={...config,events:log.events,flags:log.flags};
        this.edit(row,'devices');this.msg.textContent='';
      }catch{this.msg.textContent=T('offline')}finally{this.busy=false}
    }
    edit(row,mode='form'){
      const d=this.dlg,form=make('form'),devices=this.dev.links[row.id]||[],person=row.kind==='person';
      const field=(root,key,value='',options)=>{
        const el=make(options?'select':'input'),label=make('label',T(key));el.setAttribute('aria-label',T(key));
        if(options)for(const [v,t] of options)el.add(new Option(t,v));else{el.required=true;el.maxLength=60;el.autocomplete='off'}
        el.value=value;label.append(el);root.append(label);return el;
      };
      const caption=T(mode==='devices'?'p17devices':mode==='delete'?'remove':person?'p17person':'p17company')+' · '+(row.name||T('add'));
      d.setAttribute('aria-label',caption);form.append(make('h2',caption));
      let request;
      const send=data=>this.h.callWS({type:'mechmind_live/rules',action:'save',example:{diagnostic:'people17',id:row.id||'',rev:this.rev,...data}});
      if(mode==='devices'){
        const presence=this.presence27, fields=new Map(), list=make('div'), picker=make('details');
        const byId=id=>presence.phones.find(p=>p.entity===id);
        const area=mac=>!mac?T('p15away'):mac==='home'||!presence.flags.area?T('p15connected'):
          (presence.aps.find(a=>a.mac===mac)?.area||'AP')+' · '+mac.slice(-5);
        const time=ts=>new Intl.DateTimeFormat(M.lang,{timeZone:M.tz,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(ts*1000);
        const toggle=(root,key)=>{
          const input=make('input'),label=make('label','','toggle27');
          input.type='checkbox';label.append(input,document.createTextNode(T(key)));root.append(label);return input;
        };
        form.append(make('p',T('p17help')),list);
        const add=(item={})=>{
          const set=make('fieldset'),choices=[['','—'],...this.dev.choices.map(id=>[id,wifiName26(this.h,id,this.dev)])];
          if(item.entity&&!this.dev.choices.includes(item.entity))choices.push([item.entity,item.entity+' · '+T('offline')]);
          const label=field(set,'name',item.label||''),entity=field(set,'p15phone',item.entity||'',choices);
          const status=make('div','','state27'),switches=make('div','','bar'),hint=make('div'),history=make('div');
          const live=toggle(switches,'d27live'),record=toggle(switches,'p16record');
          const draw=(reset=false)=>{
            const id=entity.value, saved=byId(id),w=this.dev.wifi26[id];
            if(reset){live.checked=!!saved;record.checked=!!saved?.record}
            const active=w?.status==='active';
            live.disabled=!active&&!live.checked;
            record.disabled=!live.checked||(!active&&!record.checked);
            const wasOpen=!!history.firstElementChild?.open;
            hint.replaceChildren();status.replaceChildren();history.replaceChildren();
            switches.hidden=!id;status.hidden=!id;
            if(!id)return;
            if(!active){
              hint.append(make('p',T('d27inactive')));
              if(w?.online&&['available','new'].includes(w.status)){
                const key=w.status==='available'?'w26turnon':'w26connect';
                hint.append(this.button(key,()=>{
                  const ok=this.button('w26check',async()=>{
                    ok.disabled=true;
                    try{
                      const res=await this.h.callWS({type:'mechmind_live/wifi26',action:'activate',site:w.site,mac:w.mac,confirmed:true});
                      hint.replaceChildren(make('p',T(res.status==='pending'?'w26pending':'w26reload')),this.button('w26refresh',refresh27));
                      if(res.status==='pending')setTimeout(()=>{if(form.isConnected)refresh27()},4500);
                    }catch{hint.textContent=T('offline')}
                  },true);
                  ok.dataset.confirm='true';hint.replaceChildren(make('p',T('w26warn')),this.button('cancel',()=>draw()),ok)
                },true));
              }else hint.append(make('small',T('w26manual')),this.button('w26refresh',refresh27));
            }else if(!live.checked)hint.append(make('small',T('d27off')));
            if(!presence.flags.record)hint.append(make('small',T('d27blocked')));
            if(!presence.flags.live){status.textContent=T('p18hidden');return}
            const state=active&&this.h.states[id],connected=state?.state==='home';
            const ap=connected&&presence.flags.area&&String(state.attributes.ap_mac||'').toLowerCase().replaceAll('-',':');
            status.classList.toggle('on',connected);
            status.append(make('strong',T(connected?'p15connected':state?.state==='not_home'?'p15away':'p15missing')));
            if(ap)status.append(make('span',T('d27ap')+' · '+area(ap)));
            const events=presence.events.filter(e=>e.entity===id),last=events.find(e=>!e.src&&e.dst);
            if(last)status.append(make('small',T('d27last')+' · '+time(last.ts)));
            const details=make('details');details.open=wasOpen;
            details.append(make('summary',T('d27history')+' · '+events.length));
            if(!events.length)details.append(make('small',T('p16empty')));
            if(events.length>20)details.append(make('small',T('d27only')));
            for(const e of events.slice(0,20))details.append(make('small',time(e.ts)+' · '+area(e.src)+' → '+area(e.dst)));
            history.append(details);
          };
          fields.set(set,{label,entity,live,record,draw});
          entity.onchange=()=>draw(true);
          live.onchange=()=>{if(!live.checked)record.checked=false;draw()};
          record.onchange=()=>draw();
          set.append(status,switches,hint,history,this.button('remove',()=>{fields.delete(set);set.remove();refreshDevices()}));
          list.append(set);draw(true);return label;
        };
        const refresh27=async()=>{
          if(!form.isConnected)return;
          try{
            const info=await this.h.callWS({type:'mechmind_live/devices17',action:'read'});
            if(!form.isConnected)return;
            if(info.rev!==this.dev.rev){msg.textContent=T('v122stale');return}
            this.dev=info;
            for(const f of fields.values()){
              for(const opt of f.entity.options)if(opt.value)opt.text=wifiName26(this.h,opt.value,info);
              f.draw();
            }
            refreshDevices.load();
          }catch{msg.textContent=T('offline')}
        };
        picker.append(make('summary',T('w26wifi')));
        picker.open=!devices.length;
        const refreshDevices=wifiPicker26(this.h,picker,(r,name)=>{
          this.dev.wifi26[r.id]=r;if(!this.dev.choices.includes(r.id))this.dev.choices.push(r.id);
          const input=add({label:name.slice(0,60),entity:r.id});picker.open=false;input.focus()
        },()=>Array.from(fields.values(),x=>x.entity.value),refresh27);
        list.addEventListener('change',refreshDevices);
        devices.forEach(add);
        form.append(this.button('add',()=>add().focus()),picker);
        const monitor=setInterval(async()=>{
          if(!d.open||!form.isConnected){clearInterval(monitor);return}
          if(document.hidden||save.disabled||form.querySelector('[data-confirm]'))return;
          try{
            const data=await this.h.callWS({type:'mechmind_live/presence',action:'history'});
            if(!d.open||!form.isConnected||form.querySelector('[data-confirm]'))return;
            if(data.rev!==presence.rev){msg.textContent=T('v122stale');presence.flags.live=false;clearInterval(monitor)}
            else{presence.events=data.events;presence.flags=data.flags}
          }catch{presence.flags.live=false}
          for(const f of fields.values())f.draw();
        },30000);
        d.addEventListener('close',()=>clearInterval(monitor),{once:true});
        request=async()=>{
          const values=Array.from(fields.values(),x=>({label:x.label.value.trim(),entity:x.entity.value,
            presence:x.live.checked,record:x.record.checked}));
          if(devices.some(old=>byId(old.entity)&&!values.some(x=>x.entity===old.entity&&x.presence))&&!window.confirm(T('d27stop')))return {error:'cancel'};
          const reply=await this.h.callWS({type:'mechmind_live/devices17',action:'save',person:row.id,alias:row.name,
            rev:this.dev.rev,presenceRev:presence.rev,devices:values});
          if(reply.saved)this.saved?.();
          return reply;
        };
      }else if(mode==='delete'){
        request=async()=>{
          const latest=await this.h.callWS({type:'mechmind_live/devices17',action:'read'});
          if(latest.links[row.id]?.length)return {error:'p17linked'};
          return send({operation:'delete',confirm:true});
        };
      }else{
        const name=field(form,'name',row.name),role=field(form,'p17role',row.role||'other',roles17[row.kind].map(k=>[k,role17(k)]));
        const company=person&&field(form,'p17company',row.company,[['','—'],...this.rows.filter(r=>r.kind==='company').map(r=>[r.id,label17(r,this.rows)])]);
        request=()=>send({operation:row.id?'edit':'create',kind:row.kind,name:name.value.trim(),role:role.value,company:company?company.value:''});
      }
      const foot=make('footer'),msg=make('output'),cancel=this.button('cancel',()=>d.close()),save=this.button(mode==='delete'?'remove':'save',null,true);
      save.type='submit';foot.append(cancel,save);form.append(msg,foot);d.oncancel=e=>{if(save.disabled)e.preventDefault()};
      form.onsubmit=async e=>{
        e.preventDefault();if(save.disabled)return;
        save.disabled=cancel.disabled=true;msg.textContent=T('loading');
        try{
          const reply=await request();
          if(!reply.saved){msg.textContent=T(reply.error||'invalid');return}
          d.close();this.q.value=this.filter.value='';await this.load(T('saved'));
        }catch{msg.textContent=T('offline')}finally{save.disabled=cancel.disabled=false}
      };
      d.replaceChildren(form);d.showModal();
    }
  }
  customElements.define('mechmind-contacts17',Contacts17);
  class Privacy18 extends HTMLElement{
    set hass(h){this.h=h}
    ha(action,opts={}){return this.h.callWS({type:'mechmind_live/privacy18',action,...opts})}
    worker(action,opts={},diagnostic='privacy18'){
      return this.h.callWS({type:'mechmind_live/rules',action,example:{diagnostic,...opts}});
    }
    connectedCallback(){
      if(this.shadowRoot)return;
      const root=this.attachShadow({mode:'open'});
      this.body=make('main');
      root.append(make('style',`
        :host{display:block;color:var(--primary-text-color);font:15px/1.48 system-ui}
        *{box-sizing:border-box}main{max-width:1450px;padding:24px;margin:auto}
        h1{font-size:25px;margin:0 auto 0 0}h2{font-size:19px;margin:0 0 10px}h3{font-size:15px}
        small,p{color:var(--secondary-text-color);display:block;font-size:14px;overflow-wrap:anywhere}
        p{margin:8px 0 14px}header,.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
        section,dialog{background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:16px;padding:18px;color:inherit;margin:0 0 16px}
        label{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--divider-color)}
        label:has(textarea){display:block}button,input,textarea,select{border:1px solid var(--divider-color);background:var(--card-background-color);border-radius:8px;padding:9px;color:inherit;font:inherit;max-width:100%}
        input[type=checkbox]{width:21px;height:21px;accent-color:var(--primary-color);flex:none}
        input[type=number]{width:96px}textarea{display:block;resize:vertical;width:100%;margin-top:5px}
        button{cursor:pointer;font-weight:550;font-size:14px;padding:10px 14px}
        button:disabled{opacity:.55}.primary{background:var(--primary-color);color:var(--text-primary-color)}
        .danger{color:var(--error-color)}.bar{margin-top:14px}output{display:block;font-weight:600;margin-top:8px}
        .days label{display:block;text-align:center;border:0}.days input{display:block;margin:auto}
        .days{display:flex;justify-content:space-between}details{margin-top:12px}summary{cursor:pointer;font-weight:600}
        .tag{font-size:12px;letter-spacing:1px;color:var(--primary-color);font-weight:700;margin-bottom:8px}
        .entries{max-height:270px;overflow:auto}dialog{margin:auto;max-width:min(94vw,480px)}dialog::backdrop{background:#0007}
        @media(max-width:930px){.grid{grid-template-columns:minmax(0,1fr)}main{padding:12px}section{padding:13px}}
      `),this.body);
    }
    async load(){
      if(this.busy||!this.h?.user?.is_admin)return;
      if(this.dirty&&this.body.childElementCount)return;
      this.busy=true;this.body.textContent=T('loading');
      try{
        const data=await this.ha('read');
        this.render(data);
      }catch{this.body.textContent=T('offline')}finally{this.busy=false}
    }
    render(d){
      const m=this.body,e=make,l=(sv,en)=>M.lang==='sv'?sv:en;
      const group=(parent,cls='bar')=>{let div=e('div','',cls);parent.append(div);return div};
      const card=(parent,title,tag='')=>{const box=e('section');parent.append(box);if(tag)box.append(e('div',tag,'tag'));box.append(e('h2',title));return box};
      const note=(parent,text)=>parent.append(e('p',text));
      const button=(box,text,fn,cls='')=>{
        const b=e('button',text,cls);b.type='button';box.append(b);
        b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(err){msg.textContent=err.message==='stale'?T('v122stale'):T('offline');msg.scrollIntoView({block:'nearest'})}finally{b.disabled=false}};
        return b;
      };
      const field=(parent,title,value,type='checkbox',min=1,max=500)=>{
        const lab=e('label',title),i=e(type==='textarea'?'textarea':'input');i.setAttribute('aria-label',title);
        if(type!=='textarea')i.type=type;
        if(type==='checkbox')i.checked=!!value;else i.value=value;
        if(type==='number'){i.min=min;i.max=max;i.required=true}
        if(type==='textarea'){i.rows=3;i.maxLength=3000}
        if(type==='time')i.required=true;
        lab.append(i);parent.append(lab);return i;
      };
      const download=(data,name)=>{
        const link=e('a'),path=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
        link.href=path;link.download='mechmind-'+name+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(path),5000);
      };
      const validation=(r,target)=>{
        if(!r.error)return true;
        target.textContent=r.error==='owner18'?l('Kräver HA-ägaren.','HA owner required.'):r.error==='hold18'?l('Avsluta bevarandet först.','Release the hold first.'):r.error==='pending18'?l('Pågående behandling. Försök igen om några minuter.','Processing. Retry in a few minutes.'):T(r.error);return false;
      };
      const ask=message=>new Promise(resolve=>{
        const dlg=e('dialog'),row=e('div','','bar');m.append(dlg);dlg.append(e('h2',T('p18tab')),e('p',message),row);
        button(row,T('cancel'),()=>dlg.close());button(row,l('Bekräfta','Confirm'),()=>dlg.close('ok'),'primary');
        dlg.onclose=()=>{resolve(dlg.returnValue==='ok');dlg.remove()};dlg.showModal();
      });
      const head=e('header'),msg=e('output');m.replaceChildren(head,msg);
      head.append(e('h1',T('p18tab')));
      button(head,T('reload'),async()=>{if(!this.dirty||await ask(l('Kasta osparade ändringar?','Discard unsaved changes?'))){this.dirty=false;await this.load()}});
      note(m,l('Endast HA-administratörer · Lokala regler för MechMind Live. Ändringar i respektive del sparas separat.','HA administrators only · Local MechMind Live policies. Save each section separately.'));
      const grid=group(m,'grid'),left=group(grid,''),right=group(grid,''),p=d.fields;
      const haBox=card(left,l('Närvaro och positionering','Presence and positioning'),'HOME ASSISTANT');
      const f={},rec={},days=[],docs={};
      const form=e('form');form.onsubmit=ev=>ev.preventDefault();haBox.append(form);
      form.oninput=()=>{this.hDirty=this.dirty=true;info.textContent=T('gDirty')};
      const add=(k,text,type='checkbox',max)=>f[k]=field(form,text,p[k],type,1,max);
      const summary=e('p');form.append(summary);
      const describe=()=>summary.textContent=l(d.active+' valda för loggning · '+d.count+' sparade rörelser',d.active+' selected for recording · '+d.count+' stored movements');
      describe();
      note(form,l('Endast manuellt valda enheter. Okända telefoner registreras aldrig automatiskt. Lägg till telefoner under Närvaro & enheter.','Only manually selected devices. Unknown phones are never enrolled automatically. Add devices under Presence & devices.'));
      add('live',l('Visa aktuell närvaro','Show current presence'));
      add('area',l('Visa och registrera område / AP','Show and record area / AP'));
      add('record',l('Tillåt rörelseloggning','Allow movement logging'));
      add('match',l('Matcha mot fordonspassager','Match vehicle movements'));
      add('window',T('p15window'),'number',30).value=d.window;
      form.append(e('h3',l('Loggning per telefon','Recording by phone')));
      for(const x of d.phones)rec[x.entity]=field(form,x.name+' · '+x.entity.replace('device_tracker.',''),x.record);
      note(form,l('Huvudreglaget och telefonens reglage måste båda vara på. Avstängning raderar inte sparade rörelser.','Both the global switch and the phone switch must be on. Switching off does not erase stored history.'));
      add('hours',l('Rörelser · timmar','Movement history · hours'),'number',72);
      add('limit',l('Högsta antal rörelser','Maximum transitions'),'number',500);
      add('work',l('Begränsa livevisning och insamling till arbetstid','Restrict live view and collection to work hours'));
      const dayBox=group(form,'days');
      for(let n=0;n<7;n++)days.push(field(dayBox,new Intl.DateTimeFormat(M.lang,{weekday:'short',timeZone:'UTC'}).format(Date.UTC(2024,0,n+1)),p.days.includes(n)));
      add('start',l('Från','From'),'time');add('end',l('Till','Until'),'time');
      note(form,(this.h.config?.time_zone||'')+' · '+l('Vid nattpass gäller startdagen.','Overnight shifts use the start day.'));
      form.append(e('h3',l('Åtkomstlogg för administration','Administrative access log')));
      add('ownerOnly',l('Endast HA-ägaren får göra loggutdrag och radera via denna flik','Only the HA owner can export and erase histories here')).disabled=!d.owner;
      add('audit',l('Logga administratör och åtgärd','Log administrator and operation'));
      add('auditDays',l('Åtkomstlogg · dygn','Audit log · days'),'number',365);
      note(form,l('Högst 1 000 anrop till register, närvaro och integritet. Identiska anrop sammanförs i en minut. Omfattar inte alla visningar av kameror eller HA-paneler.','Up to 1,000 register, presence and privacy actions. Identical calls grouped for one minute. Excludes general HA and camera views.'));
      const details=e('details');form.append(details);details.append(e('summary',l('Dokumentation och externa system','Documentation and external systems')));
      note(details,l('Följande är planeringsvärden. Ändra faktiska inspelnings- och lagringstider i respektive system.','These are planning values. Change actual recording and retention in each external system.'));
      f.cameraHours=field(details,l('Frigate · mål för video i timmar','Frigate · target video hours'),p.cameraHours,'number',1,8760);
      const titles={
        frigate:l('Frigate · kameror, zoner och gallring','Frigate · cameras, zones and deletion'),
        unifi:'UniFi',recorder:'Home Assistant Recorder',backups:l('Säkerhetskopior','Backups'),
        case:l('Aktiva ärenden · kriterier för avslut','Active cases · closure criteria'),
        incident:l('Skador · bevarande och omprövning','Incident preservation and review'),
        purpose:l('Ändamål och nödvändiga uppgifter','Purpose and necessary data'),
        basis:l('Rättslig grund per ändamål','Legal basis per purpose'),
        balance:l('Intresseavvägning · behov, alternativ och skydd','Balancing test · need, alternatives and safeguards'),
        risk:l('Konsekvensbedömning · risker, åtgärder och beslut','Impact assessment · risks, measures and decision'),
        contact:l('Personuppgiftsansvarig och kontakt','Controller and contact'),
        notice:l('Kameraskylt · plats, syfte och länk till information','Camera notice · location, purpose and information link'),
        staff:l('Personalinformation · åtkomst, lagring och rättigheter','Staff notice · access, retention and rights')
      };
      for(const [k,title] of Object.entries(titles))docs[k]=field(details,title,p.notes[k],'textarea');
      button(details,l('Exportera underlag','Export documentation'),()=>download({cameraHours:f.cameraHours.value,notes:Object.fromEntries(Object.entries(docs).map(([k,i])=>[titles[k],i.value]))},'policy'));
      const info=e('output'),keys=()=>({rev:d.rev,presenceRev:d.presenceRev});
      button(group(form),l('Spara HA-inställningar','Save HA settings'),async()=>{
        if(!form.reportValidity())return;
        const fields=Object.fromEntries(Object.entries(f).map(([k,i])=>[k,i.type==='checkbox'?i.checked:i.type==='number'?+i.value:i.value]));
        const window=fields.window;delete fields.window;
        fields.days=days.flatMap((i,n)=>i.checked?[n]:[]);
        fields.notes=Object.fromEntries(Object.entries(docs).map(([k,i])=>[k,i.value]));
        const shorter=fields.hours<d.fields.hours||fields.limit<d.fields.limit||fields.auditDays<d.fields.auditDays;
        if(shorter&&!await ask(l('Kortare lagring kan radera äldre rörelser eller åtkomstposter direkt. Fortsätt?','Shorter retention can erase movement or access records immediately. Continue?')))return;
        const r=await this.ha('save',{...keys(),window,fields,record:Object.fromEntries(Object.entries(rec).map(([k,i])=>[k,i.checked])),confirm:shorter});
        if(!validation(r,info))return;
        Object.assign(d,r);describe();this.hDirty=false;this.dirty=!!this.wDirty;info.textContent=T('saved');this.saved();
      },'primary');form.append(info);
      const audit=e('details');haBox.append(audit);audit.append(e('summary',l('Senaste åtkomst vid inläsning','Access at last refresh')+' · '+d.access.length));
      const list=group(audit,'entries');
      for(const [ts,id,action,name] of d.access)list.append(e('small',new Date(ts*1000).toLocaleString(M.lang)+' · '+name+' · '+action));
      const work=card(right,l('Fordonslogg och lokal media','Vehicle log and local media'),'AI WORKER');
      const status=e('output',T('loading'));work.append(status);
      this.worker('read').then(w=>{
        if(w.version!=='0.26.0')throw Error();
        const q=w.fields,inputs={},form=e('form');status.before(form);status.textContent='';
        form.onsubmit=ev=>ev.preventDefault();form.oninput=()=>{this.wDirty=this.dirty=true;status.textContent=T('gDirty')};
        inputs.enabled=field(form,l('Aktivera extra automatisk gallring','Enable additional automatic deletion'),q.enabled);
        note(form,l('Avstängt behåller installationens tidigare gallring. Tider är maxgränser i timmar, högst '+w.max+' h. Kontroll var tionde minut.','Off keeps existing retention. Hour limits up to '+w.max+' h. Checked every ten minutes.'));
        const labels={customer:l('Övriga med läst regnummer','Other readable plates'),delivery:l('Bud och leverantörer','Couriers and suppliers'),own:l('Övriga egna fordon','Other own vehicles'),unknown:l('Utan läsbart regnummer','No readable plate'),media:l('Lokala miniatyrer och AI-bilder','Local thumbnails and AI images'),filtered:l('Bortfiltrerade händelser','Filtered events')};
        for(const [k,title] of Object.entries(labels))inputs[k]=field(form,title,q[k],'number',['media','unknown'].includes(k)?0:1,k==='filtered'?Math.min(w.max,48):w.max);
        note(form,l('0 h ger gallring vid första kontroll efter fem minuters bearbetning. Aktuell placering och register sparas separat. En läsbar skylt innebär inte ett aktivt ärende.','0 h runs at the first check after five minutes of processing. Current locations and registers are separate. A readable plate does not imply an active ticket.'));
        form.append(e('h3','MechMind App'));
        inputs.app=field(form,l('Tillåt befintlig överföring av passager','Allow configured passage transfer'),q.app);
        inputs.updates=field(form,l('Tillåt uppdateringar av skickade poster','Allow updates to sent entries'),q.updates);
        note(form,l('Kräver befintlig anslutning. Egna fordon undantas alltid. Inga telefondata överförs.','Requires an existing connection. Own vehicles are always excluded. No phone data transferred.'));
        const values=()=>Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.type==='checkbox'?i.checked:+i.value]));
        const preview=async fields=>{
          const r=await this.worker('preview',{fields,rev:w.rev});if(!validation(r,status))return '';
          return l('Passager, enbart bilder, filtrerade','Passages, images only, filtered')+' · '+[r.events,r.images,r.filtered].join(' / ');
        };
        const bar=group(form);
        button(bar,l('Förhandsgranska gallring','Preview deletion'),async()=>{if(form.reportValidity()){const result=await preview({...values(),enabled:true});if(result)status.textContent=result}});
        button(bar,l('Spara fordonsregler','Save vehicle rules'),async()=>{
          if(!form.reportValidity())return;
          const fields=values(),result=await preview(fields);if(!result)return;
          if(!await ask(result+'\n'+l('Spara dessa regler? Aktiv gallring kan radera befintliga poster permanent.','Save these rules? Active cleanup may permanently delete existing records.')))return;
          const r=await this.worker('save',{fields,rev:w.rev,confirm:true});if(!validation(r,status))return;
          w.rev=r.rev;this.wDirty=false;this.dirty=!!this.hDirty;status.textContent=T('saved');
        },'primary');
      }).catch(()=>status.textContent=T('offline')+' · AI Worker 0.26.0');
      const rights=card(right,l('Utdrag och radering','Export and deletion'),'MECHMIND LIVE');
      note(rights,l('Avser lokal rörelsehistorik eller fordonslogg. Register, aktuell placering, externa system och säkerhetskopior hanteras separat.','Local movement history or vehicle log only. Registers, current location, external systems and backups are separate.'));
      const sel=e('select');sel.setAttribute('aria-label',T('p15phone'));sel.add(new Option(T('p15phone'),''));
      for(const x of d.phones)sel.add(new Option(x.name,x.entity));
      const report=e('output');rights.append(sel);
      const radio=group(rights);
      for(const erase of [false,true])button(radio,erase?l('Radera rörelser','Erase movements'):l('Exportera rörelser','Export movements'),async()=>{
        if(!sel.value){report.textContent=T('invalid');return}
        if(erase&&!await ask(l('Radera alla sparade förflyttningar för ','Erase all saved movements for ')+sel.selectedOptions[0].text+'?'))return;
        const r=await this.ha(erase?'erase':'export',{...keys(),entity:sel.value,confirm:erase});
        if(!validation(r,report))return;
        if(!erase)download(r.events,'wifi');else{d.count-=r.count;describe();this.saved()}
        report.textContent=T('p16log')+' · '+r.count;
      },erase?'danger':'');
      const plate=field(rights,T('plate'),'','text');plate.maxLength=24;
      const vehicle=group(rights);
      for(const erase of [false,true])button(vehicle,erase?l('Radera passager','Erase passages'):l('Exportera passager','Export passages'),async()=>{
        const num=plate.value.trim().toUpperCase(),rows=[];let digest='';
        if(!num){report.textContent=T('invalidNum');return}
        for(;;){
          const r=await this.worker('read',{plate:num,offset:rows.length},'subject18');
          if(!validation(r,report))return;
          if(!r.count){report.textContent=T('r13empty');return}
          if(digest&&digest!==r.digest){report.textContent=T('v122stale');return}digest=r.digest;
          if(erase){
            if(!await ask(num+' · '+r.count+' · '+l('Radera dessa passager och lokala bilder permanent?','Permanently erase these passages and local images?')))return;
            const x=await this.worker('save',{plate:num,digest,confirm:true},'subject18');
            if(validation(x,report))report.textContent=T('saved')+' · '+x.count;
            break;
          }
          if(!r.rows.length)throw Error('stale');rows.push(...r.rows);
          if(rows.length>=r.count){download(rows,'vehicles');report.textContent=T('p16log')+' · '+rows.length;break}
        }
      },erase?'danger':'');
      const holds=e('details');holds.append(e('summary',l('Undantag för aktivt ärende eller skada','Ticket and incident exceptions')));
      note(holds,l('Välj en passage för att undanta den från extra gallring. Ordinarie maxgränser för logg och bilder gäller fortfarande. Frigate påverkas inte.','Exempt one passage from extra cleanup. Normal log and image limits still apply. Frigate is unaffected.'));
      const pick=e('select');pick.setAttribute('aria-label',l('Passage','Passage'));
      const duration=field(holds,l('Timmar från nu','Hours from now'),24,'number',1,8760);
      let token='',reg='';
      button(holds,l('Hämta passager','Load passages'),async()=>{
        pick.replaceChildren();token='';reg=plate.value.trim().toUpperCase();
        const w=await this.worker('read');duration.max=w.max;
        do{
          const r=await this.worker('read',{plate:reg,offset:pick.length},'subject18');
          if(!validation(r,report))return;
          if(token&&token!==r.digest)throw Error('stale');token=r.digest;
          for(const row of r.rows){
            const hold=row.hold?' · '+row.hold[0]+' → '+new Date(row.hold[1]*1000).toLocaleString(M.lang):'';
            pick.add(new Option(row.plate+' · '+new Date(row.ts*1000).toLocaleString(M.lang)+hold,row.id));
          }
          if(!r.rows.length||pick.length>=r.count)break;
        }while(true);
        report.textContent=reg+' · '+pick.length;
      });
      holds.append(pick);
      const opts=group(holds);
      for(const [key,name] of [['case',l('Ärende','Ticket')],['incident',l('Skada','Incident')],['release',l('Avsluta undantag','Release')]]){
        button(opts,name,async()=>{
          if(!pick.value||!token||plate.value.trim().toUpperCase()!==reg){report.textContent=T('invalid');return}
          if(key!=='release'&&!duration.reportValidity())return;
          if(!await ask(name+' · '+pick.selectedOptions[0].text+'?'))return;
          const r=await this.worker('save',{plate:reg,digest:token,event:pick.value,hold:key,hours:+duration.value,confirm:true},'subject18');
          if(validation(r,report)){report.textContent=T('saved');pick.replaceChildren();token=''}
        });
      }
      rights.append(holds,report);
    }
  }
  customElements.define('mechmind-privacy18',Privacy18);
  function plot20(canvas,p,trace=[]){
    const c=canvas.getContext('2d'),w=canvas.width/100,h=canvas.height/100;
    const Y=y=>(p.reverse?100-y:y)*h;
    const area=(x,y,r,b,letter,color)=>{
      c.fillStyle=color;c.fillRect(x*w,Y(y),(r-x)*w,Y(b)-Y(y));
      c.strokeStyle='#ffffffaa';c.lineWidth=1;c.strokeRect(x*w,Y(y),(r-x)*w,Y(b)-Y(y));
      if(!letter)return;
      c.font='bold 17px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#102236';c.fillRect((x+r)*w/2-12,Y((y+b)/2)-12,24,24);
      c.fillStyle='white';c.fillText(letter,(x+r)*w/2,Y((y+b)/2))
    };
    const x=p.split19,low=p.y-p.margin,high=p.y+p.margin;
    area(0,0,x,low,'1','#3a95ff48');area(x,0,100,low,'2','#3a95ff62');
    area(p.left,low,p.right,high,'','#ffb90088');
    area(0,high,x,100,'3','#00b6924a');area(x,high,100,100,'4','#00b69262');
    if(!trace.length)return;
    c.lineWidth=3;c.strokeStyle='#ffcb53';c.beginPath();
    trace.forEach(([a,b])=>c.lineTo(w*a,Y(b)));c.stroke();
    trace.forEach(([a,b],i)=>{
      c.fillStyle=i===0?'#62ff97':i===trace.length-1?'#ff7156':'#fff';
      c.beginPath();c.arc(a*w,Y(b),i===0||i===trace.length-1?6:2.5,0,2*Math.PI);c.fill()
    })
  }
  class Replay19 extends HTMLElement{
    constructor(){
      super();
      const root=this.attachShadow({mode:'open'});
      const style=make('style');
      style.textContent=':host{display:block;color:var(--primary-text-color);font:15px/1.5 var(--ha-font-family-body,Roboto,Arial,sans-serif)}main{max-width:1070px;margin:auto;padding:20px 16px 70px}header{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}article{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:16px;padding:17px;border-radius:12px;border:1px solid var(--divider-color);background:var(--card-background-color);margin-bottom:10px}input,button{font:inherit;padding:9px 14px;border:1px solid var(--divider-color);color:inherit;background:var(--card-background-color);border-radius:8px}button{background:#087966;color:#fff;cursor:pointer}button:disabled{opacity:.6}small,p{color:var(--secondary-text-color);display:block}h2{margin-bottom:0}b{display:block}';
      const main=make('main'),head=make('header');
      this.day=make('input');this.day.type='date';this.go=make('button',T('p19go'));
      this.note=make('span');this.note.setAttribute('role','status');
      this.rows=make('div');head.append(this.day,this.go,this.note);
      main.append(make('h2',T('p19tab')+' · 0.27.0'),make('p',T('p19intro')),head,this.rows);root.append(style,main);
      this.go.onclick=()=>this.run('preview');this.day.onchange=()=>this.run('read');
    }
    set hass(h){
      this.h=h;if(this.started)return;this.started=true;
      if(this.getDraft)this.go.textContent=T('p20draft');
      this.day.value=new Intl.DateTimeFormat('sv-SE',{timeZone:h.config.time_zone}).format(new Date());
      this.run('read')
    }
    disconnectedCallback(){clearTimeout(this.timer)}
    async run(action){
      clearTimeout(this.timer);this.go.disabled=this.day.disabled=true;
      this.note.textContent=T('waiting');
      try{
        const r=await this.h.callWS({type:'mechmind_live/rules',action,example:{diagnostic:'recheck19',day:this.day.value,...(action==='preview'&&this.getDraft?this.getDraft():{})}});
        if(!Array.isArray(r.rows))throw Error(r.error);
        this.rows.replaceChildren();
        const dir=d=>d?T(d==='unknown'?'unclear':d):'—';
        const state=s=>T(({auto:'verified',wait:'prelim',seen:'observed',conflict:'mismatch',ok:'verified'})[s]||'unknown');
        const p=r.geometry;
        if(p)this.rows.append(make('p',(r.draft?T('p20geometry'):T('gGate'))+' · '+p.y+' % ± '+p.margin+' · '+p.left+'–'+p.right+' % · '+T('p19split')+' '+p.split19+' %'));
        for(const row of r.rows){
          const line=make('article'),col=(title,value,sub)=>{
            const x=make('div');x.append(make('small',title),make('b',value),make('small',sub));line.append(x)
          };
          col(row.time,row.num||'–','Frigate · '+(row.score??'–')+' %');
          col(T('p19old'),dir(row.original)+' · '+state(row.old),row.manual?T('manual')+' · '+dir(row.manual):'');
          col(T('p19new'),dir(row.dir)+' · '+state(row.level||row.status),(row.why||[]).filter(k=>['unclear','badMotion','repeat','late10'].includes(k)).map(M.label).join(' · '));
          col(T('p19path')+' · '+(row.points||0),[...(row.path||'')].join(' → ')||'—',({saved:T('p19saved'),track:T('p19track'),clip:T('clip'),interval:T('clip')+' · Δt'})[row.mode]||T('offline'));
          col(T('plate')+' · '+state(row.plate),row.frames!=null?'Ollama · '+row.reads.length+'/'+row.frames:T('p19none'),row.reads?.join(' · ')||({ai:'Ollama',media:T('clip'),event:'Frigate',failed:T('offline')})[row.error]||'');
          if(row.look21)line.lastElementChild.append(make('small',T('b21')+' · '+T('b21'+row.look21)));
          if(row.weak)line.lastElementChild.append(make('small',T('p20weak')));
          if(row.levels)col(T('p19car')+' / '+T('gEdit'),T(row.levels.vehicle==='missing'?'p19missing':'p19candidate')+' / '+T(row.levels.description==='missing'?'p19missing':'p19candidate'),(row.why||[]).filter(k=>!['unclear','badMotion','repeat','late10'].includes(k)).map(M.label).join(' · '));
          if(row.trace?.length&&p){
            const map=make('canvas');map.width=384;map.height=216;
            map.style.cssText='background:#102236;border-radius:8px;width:100%;max-width:380px;grid-column:span 1';
            plot20(map,p,row.trace);line.append(map);
            const label={entered:T('in'),exited:T('out'),detected:T('observed')+' (seen)'}[row.candidate]||T('local');
            col(T('p20plan'),label,row.own?T('v12own'):row.inside?'3 / 4 · '+T('inside'):T('outside'))
          }
          this.rows.append(line)
        }
        this.note.textContent=(r.busy?T('p19busy')+' · ':'')+r.rows.length+' / '+r.count;
        if(r.busy){this.timer=setTimeout(()=>this.run('read'),3500);return}
      }catch(e){this.note.textContent=e.message==='busy'?T('p19busy'):['invalid','stale'].includes(e.message)?T('reload'):T('offline')}
      this.go.disabled=this.day.disabled=false
    }
  }
  customElements.define('mechmind-replay19',Replay19);
  // On-demand local test journal. No connection to the vehicle delivery queue.
  if(!customElements.get('mechmind-watch-log24')){
    class WatchLog extends HTMLElement{
      constructor(){super();this.attachShadow({mode:'open'});this.offset=0}
      async show(mark){
        const t=k=>T('w24'+k), e=(tag,value='')=>{const el=document.createElement(tag);el.textContent=value;return el};
        const root=this.shadowRoot;
        if(!this.h?.user?.is_admin||this.busy)return;
        this.busy=true;
        const button=(name,fn)=>{const b=e('button',t(name));b.onclick=fn;return b};
        try{
          const d=await this.h.callWS({type:'mechmind_live/rules',action:mark?'save':'read',example:{diagnostic:'watch24',mode:mark?'review':'log',offset:this.offset,...mark}});
          if(d.error)throw Error(d.error);
          const wrap=e('section'),n=d.ok+d.wrong;
          const style=e('style',`:host{display:block;color:var(--primary-text-color);font:14px/1.5 Roboto,sans-serif}section{padding:14px}header,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between}article{padding:14px 0;border-top:1px solid var(--divider-color,#8884);margin-top:12px}button,a{color:var(--primary-color);background:var(--secondary-background-color);padding:8px 11px;border-radius:8px;border:1px solid var(--divider-color,#8884);cursor:pointer}button.active{background:#127769;color:white}small{display:block;font-size:13px;color:var(--secondary-text-color);margin:5px 0 8px}article b{border-inline-start:4px solid var(--tone);padding-inline-start:8px}footer{margin-top:10px}`);
          const head=e('header');head.append(e('b',t('test')),button('reload',()=>this.show()));wrap.append(head);
          wrap.append(e('small',[t(d.enabled?'active':'inactive'),t('total')+' '+d.total,t('rate')+' '+(n?d.ok+'/'+n+' ('+Math.round(100*d.ok/n)+'%)':'—'),t('pending')+' '+(d.total-n)].join(' · ')));
          if(!d.total)wrap.append(e('p',t('empty')));
          for(const row of d.rows){
            const a=e('article');a.style.setProperty('--tone',['#159b83','#e5b341','#e38039','#e35059'][row.level]);
            a.append(e('b',[t('level'+row.level),t(row.reason),M.date(row.start,true)].join(' · ')));
            a.append(e('div',[t(row.kind),row.camera,row.trail.join(' → '),row.duration+' s',t(row.presence)].join(' · ')));
            a.append(e('small',['Ollama',t(row.ai),row.images?row.images+' × '+t(row.action):'',t('review')].filter(Boolean).join(' · ')));
            const controls=e('footer');
            for(const value of ['ok','wrong','pending']){
              const b=button(value,()=>this.show({rev:d.rev,id:row.id,version:row.version,mark:value}));
              if(row.review===value)b.className='active';controls.append(b)
            }
            if(this.base&&/^https?:/.test(this.base)&&/^[0-9.]+-[a-zA-Z0-9]+$/.test(row.id)){
              const link=e('a',t('clip')+' ↗');link.href=this.base+'/api/events/'+encodeURIComponent(row.id)+'/clip.mp4';link.target='_blank';link.rel='noopener noreferrer';controls.append(link)
            }
            a.append(controls);wrap.append(a)
          }
          const pages=e('footer');
          if(this.offset>0)pages.append(button('prev',()=>{this.offset-=10;this.show()}));
          if(this.offset+10<d.total)pages.append(button('next',()=>{this.offset+=10;this.show()}));
          wrap.append(pages);root.replaceChildren(style,wrap)
        }catch(err){root.replaceChildren(e('p',T(err.message==='stale'?'stale':'offline')),button('reload',()=>this.show()))}
        finally{this.busy=false}
      }
    }
    customElements.define('mechmind-watch-log24',WatchLog)
  }
  function mount25(parent,h,el){
    const u=k=>T('w26'+k),range26=(p,i)=>u('sequence')+' '+(i+1)+' · '+p.start+'–'+p.end+' s';
    const t=k=>T('w25'+k),w=k=>T('w24'+k),box=el('details'),head=el('summary',t('title')),body=el('div'),status=el('output');
    const style=el('style',`.studio25{border:1px solid var(--line);border-radius:14px;padding:14px 18px;margin:16px 0;background:var(--card-background-color)}.studio25 summary{cursor:pointer;color:var(--primary-color);font-size:18px;font-weight:600}.studio25 textarea{font:inherit;color:inherit;resize:vertical;min-height:84px;border:1px solid var(--line);background:var(--primary-background-color);border-radius:8px;padding:9px}.studio25 .block26{grid-column:1/-1;margin-top:8px}.studio25 .block26 b{display:block;color:var(--primary-color);margin-bottom:5px}.studio25 .block26 .frames{grid-template-columns:repeat(auto-fit,minmax(min(136px,44%),1fr))}.studio25 .segment26{padding:10px 0;border:none;border-top:1px solid var(--line);border-radius:0}.studio25 .segment26 div{margin:6px 0}.studio25 .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.studio25 .frames{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.studio25 img{width:100%;display:block;cursor:zoom-in;border-radius:6px}.studio25 img.big{grid-column:1/-1;cursor:zoom-out}.studio25 article{border-inline-start:4px solid #148c7b;padding:8px 14px;overflow-wrap:anywhere}.studio25 a{color:var(--primary-color)}.studio25 output{display:block;margin:10px 0}.studio25 button[aria-pressed=true]{color:white;background:#117762}@media(max-width:720px){.studio25 .pair{display:block}.studio25 .frames{grid-template-columns:1fr 1fr}}`);
    box.className='studio25';box.append(head,body,status);parent.before(style,box);status.setAttribute('role','status');
    let busy=false,version=0,base='',ticket='',loaded=false,events=[],result=null;
    const call=async(mode,data={})=>{
      const r=await h.callWS({type:'mechmind_live/rules',action:['prepare','compare'].includes(mode)?'preview':'read',example:{diagnostic:'studio25',mode,ticket,...data}});
      if(r.error)throw Error(r.error);return r
    };
    const error=e=>e.message==='short'?u('short'):['invalid','expired','noMedia','busy','modelError'].includes(e.message)?t(e.message):T('offline');
    const task=async f=>{
      if(busy)return;busy=true;body.inert=true;status.textContent=T('loading');
      try{status.textContent=(await f())||''}catch(e){status.textContent=error(e)}
      finally{body.inert=false;busy=false}
    };
    const add=(p,tag,value='',cls='')=>{const e=el(tag,value,cls);p.append(e);return e},row=p=>add(p,'div','','row');
    const button=(p,name,fn,primary=false)=>{const b=add(p,'button',name,primary?'primary':'');b.onclick=()=>task(fn);return b};
    const field=(p,name,type,val,min,max)=>{
      const label=add(p,'label',name),e=add(label,Array.isArray(type)?'select':type==='textarea'?type:'input');
      if(Array.isArray(type))for(const k of type)e.add(new Option(w(k),k));
      else if(type==='textarea')e.maxLength=700;else e.type=type;
      if(min!==undefined){e.min=min;e.max=max}if(val!==null)e.value=val;
      return e
    };
    const wait=async()=>{
      for(let i=0;i<240 && box.isConnected;i++){
        const d=await call('status');
        if(!d.busy)return d;
        if(['A','B'].includes(d.status))status.textContent=t('progress')+' '+d.status+(d.sequence?' · '+d.sequence+'/3':'');
        await new Promise(resolve=>setTimeout(resolve,700))
      }throw Error('expired')
    };
    box.ontoggle=()=>{if(!box.open||loaded)return;task(async()=>{
      const d=await call('catalog');body.replaceChildren();
      try{base=(await h.callWS({type:'mechmind_live/workshop',action:'read'})).fields.web}catch{}
      add(body,'p',t('note'));add(body,'small',d.model||w('noAI'));
      const filters=row(body),cam=field(filters,w('camera'),[],null),date=field(filters,t('date'),'date',d.date);
      for(const name of d.cameras)cam.add(new Option(name,name));
      const pick=row(body),sel=field(pick,t('event'),[],null),link=add(pick,'a',w('clip')+' ↗');
      sel.parentElement.style.flex='3';link.target='_blank';link.rel='noopener noreferrer';
      const modeRow=row(body),mode=field(modeRow,u('mode'),[],null),hint=add(body,'small',u('hint'));
      mode.add(new Option(u('single'),'single'));mode.add(new Option(u('multi'),'history'));
      const opts=row(body),off=field(opts,t('offset'),'number',0,0,86400),len=field(opts,t('length'),'number',12,2,12),n=field(opts,w('frames'),'number',10,3,10);
      const strip=add(body,'div','','frames'),context=field(body,t('context'),'textarea',t('scene')),pair=add(body,'div','','pair');
      const A=field(pair,'Prompt A','textarea',t('base')),B=field(pair,'Prompt B','textarea',t('specific'));
      const focusRow=row(body),focus=field(focusRow,t('focus'),[],null);
      focus.add(new Option(t('auto'),'auto'));for(const key of ['person','car'])focus.add(new Option(w(key),key));
      add(focusRow,'small',t('focusHint'));
      const actions=row(body),sim=add(body,'div');add(sim,'h2',t('sim'));const simNote=add(sim,'small',t('simNote'));
      const inputs=row(sim),clock=field(inputs,t('time'),'time','23:00'),day=field(inputs,t('day'),['weekday','saturday'],'weekday'),presence=field(inputs,t('presence'),['away','present','unknown','uncertain'],'away'),risk=field(inputs,w('risk'),['low','normal','high','critical'],'normal'),visits=field(inputs,t('visits'),'number',1,1,99);
      const warning=add(body,'p'),results=add(body,'div','','pair'),grades={};
      const grade=async()=>{
        const v=++version;if(!result)return;
        for(const e of Object.values(grades))e.textContent='…';
        const r=await call('grade',{clock:clock.value,day:day.value==='weekday'?0:5,presence:presence.value,risk:risk.value,visits:+visits.value});
        if(v!==version)return;
        for(const [k,[level,why]] of Object.entries(r.grades))grades[k].textContent=t('grade')+' · '+(!r.scheduled?w('outside'):level===null?u('missing'):w('level'+level)+' · '+(why==='history'?u(why):w(why)))
      };
      inputs.onchange=()=>task(grade);
      const runComparison=async()=>{
        resetResult();status.textContent=t('progress')+' A';
        await call('compare',{context:context.value,A:A.value,B:B.value,lang:M.lang,focus:focus.value});
        result=await wait();
        for(const k of ['A','B']){
          const r=result[k],card=add(results,'article');
          if(r.parts){
            add(card,'h2',k+' · '+u(r.pattern)+' · '+r.seconds+' s');
            add(card,'b',r.valid+'/3 · '+t(r.travel));
            if(r.gap)add(card,'small',u('gap'));
            for(const [i,part] of r.parts.entries()){
              const item=add(card,'section','','segment26');
              add(item,'b',range26(part,i));
              if(part.error){add(item,'small',t(part.error));continue}
              add(item,'small',[t(part.travel),w(part.action),part.seconds+' s'].join(' · '));
              add(item,'div',part.observation);add(item,'small',part.evidence)
            }
            grades[k]=add(card,'b')
          }else{
            add(card,'h2',k+' · '+(r.error?t(r.error):[t(r.travel),w(r.action),r.seconds+' s'].join(' · ')));
            if(r.error)continue;
            add(card,'div',r.observation);add(card,'p',r.evidence);grades[k]=add(card,'b');
          }
          const rating=row(card);for(const mark of ['ok','wrong']){
            const b=add(rating,'button',w(mark));b.onclick=()=>{for(const x of rating.children)x.setAttribute('aria-pressed',String(x===b))}
          }
        }
        if(result.windows)warning.textContent=(result.A.travel!==result.B.travel||result.A.pattern!==result.B.pattern?u('disagree')+' ':'')+u('review');
        await grade();return t('results')+' · '+result.frames+' · '+d.model+' · '+w(result.target||result.kind)
      };
      const compare=button(actions,t('compare'),runComparison,true);
      function resetResult(){result=null;version++;warning.textContent='';results.replaceChildren();status.textContent=''}
      function clear(){ticket='';resetResult();strip.replaceChildren();compare.disabled=true}
      button(actions,t('clear'),clear);
      const prepareImages=async()=>{
        clear();
        const e=events[sel.selectedIndex];if(!e||+off.value+(+len.value)>e.seconds)throw Error('invalid');
        const history=mode.value==='history';
        if(history&&+len.value<6)throw Error('short');
        ticket=(await call('prepare',{camera:cam.value,uid:e.uid,offset:+off.value,length:+len.value,frames:+n.value,history})).ticket;
        const prepared=await wait(),windows=prepared.windows||[{}];
        for(const [index,part] of windows.entries()){
          const dest=history?add(strip,'div','','block26'):strip;
          if(history)add(dest,'b',range26(part,index));
          if(part.error){add(dest,'small',t(part.error));continue}
          const r=await call('images',{index}),images=history?add(dest,'div','','frames'):dest;
          for(const [i,s] of r.images.entries()){
            const img=add(images,'img');img.alt=(history?(index+1)+' · ':'')+'#'+(i+1);img.src='data:image/jpeg;base64,'+s;img.onclick=()=>img.classList.toggle('big')
          }
        }
        compare.disabled=!d.model;return t('ready')+' · '+prepared.frames
      };
      const prepare=button(opts,t('prepare'),prepareImages);
      const run=button(opts,t('prepare')+' + '+t('compare'),async()=>{
        await prepareImages();
        return runComparison()
      },true);
      const choose=()=>{
        const multi=mode.value==='history';
        hint.hidden=!multi;hint.style.display=multi?'block':'none';
        len.min=multi?6:2;len.max=multi?90:12;
        len.parentElement.firstChild.textContent=multi?u('span'):t('length');
        simNote.textContent=multi?u('note'):t('simNote');
        clear();const e=events[sel.selectedIndex];prepare.disabled=!e;run.disabled=!e||!d.model;link.hidden=!e||!base;
        if(!e)return;link.href=base+'/api/events/'+encodeURIComponent(e.uid)+'/clip.mp4';
        len.value=Math.min(+len.max,e.seconds);off.value=0;off.max=Math.max(0,e.seconds-Number(len.min));
        if(multi&&e.seconds<6){prepare.disabled=run.disabled=true;status.textContent=u('short')}
      };
      const reset=()=>{events=[];sel.replaceChildren();choose()};
      mode.onchange=sel.onchange=choose;cam.onchange=date.onchange=reset;off.oninput=len.oninput=n.oninput=clear;
      focus.onchange=A.oninput=B.oninput=context.oninput=resetResult;reset();
      button(filters,t('events'),async()=>{
        reset();events=(await call('list',{camera:cam.value,date:date.value})).rows;
        for(const e of events)sel.add(new Option([e.clock,w(e.kind),e.seconds+' s',e.uid.slice(-6)].join(' · '),e.uid));
        choose();return events.length?events.length+' · '+t('event'):t('empty')
      });
      loaded=true
    })};
  }
  class Watch24 extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'})}
    set hass(h){this.h=h}
    call(action,extra={}){return this.h.callWS({type:'mechmind_live/rules',action,example:{diagnostic:'watch24',mode:'config',...extra}})}
    async load(){
      if(this.busy||!this.h?.user?.is_admin)return;
      this.busy=true;
      try{
        const d=await this.call('read');
        if(!d.fields)throw Error();
        this.draw(d)
      }catch{this.shadowRoot.textContent=T('offline')}
      finally{this.busy=false}
    }
    draw(d){
      const t=k=>T('w24'+k),p=d.fields,el=(tag,value='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=value;return e};
      const root=this.shadowRoot;
      const css=el('style',`:host{display:block;font:14px/1.5 Roboto,Arial;color:var(--primary-text-color);--line:var(--divider-color,#78879844)}*{box-sizing:border-box}main{max-width:1340px;margin:auto;padding:20px 24px 60px}h1,h2,p{margin:0 0 9px}h1{font-size:26px}h2{font-size:18px}p,small{color:var(--secondary-text-color);display:block}section{background:var(--card-background-color);border:1px solid var(--line);border-radius:14px;padding:18px;margin:12px 0}header,.row,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between}.columns{display:grid;grid-template-columns:1.12fr 1fr;gap:16px}.columns>div{min-width:0}label{display:flex;flex-direction:column;flex:1;min-width:100px;margin:5px 0;gap:4px}label.check{flex-direction:row;align-items:center;gap:8px;font-weight:500;min-height:32px}button,input,select{min-width:0;font:inherit;border:1px solid var(--line);border-radius:8px;color:inherit;background:var(--primary-background-color);padding:8px 10px}input[type=checkbox]{accent-color:#119d87;width:18px;height:18px}button{cursor:pointer;color:var(--primary-color);font-weight:500}button.primary{color:white;background:#117762}button:disabled{opacity:.5}strong{background:#15947719;border:1px solid #15947766;border-radius:20px;padding:6px 12px}.actions{padding:12px 0}.result{padding:10px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:12px}.result b{white-space:nowrap}output{color:var(--primary-text-color)}@media(max-width:980px){.columns{display:block}main{padding:12px}section{padding:14px}.row{gap:7px}.result{display:block}}`);
      const main=el('main'),head=el('header'),cols=el('div','','columns'),left=el('div'),right=el('div');
      head.append(el('h1',t('title')),el('strong',t('test')));
      main.append(head,el('p',t('intro')),el('small',[t(d.enabled?'active':'inactive'),d.timezone,t(d.scheduled?'inside':'outside'),t(d.presence),'v'+d.version].join(' · ')),cols);
      cols.append(left,right);mount25(cols,this.h,el);root.replaceChildren(css,main);
      const section=(where,title)=>{let e=el('section');e.append(el('h2',t(title)));where.append(e);return e};
      const row=where=>{let e=el('div','','row');where.append(e);return e};
      const button=(k,cb,primary=false)=>{const e=el('button',t(k),primary?'primary':'');e.type='button';e.onclick=cb;return e};
      const field=(where,key,kind='checkbox',obj=p,lo,hi,name=t(key))=>{
        const checkbox=kind==='checkbox',l=el('label',checkbox?'':name,checkbox?'check':''),inp=el(Array.isArray(kind)?'select':'input');
        if(Array.isArray(kind))for(const v of kind)inp.add(new Option(t(v),v));else inp.type=kind;
        if(checkbox)inp.checked=!!obj[key];else inp.value=obj[key];
        if(lo!==undefined){inp.min=lo;inp.max=hi}
        inp.oninput=()=>obj[key]=checkbox?inp.checked:kind==='number'?Number(inp.value):inp.value;
        l.append(inp);if(checkbox)l.append(document.createTextNode(name));where.append(l);return inp
      };
      const a=section(left,'areas');field(a,'enabled','checkbox',p,undefined,undefined,t('on'));a.append(el('p',t('zoneHint')),el('small',T('w25policyHint')));
      const list=el('div');a.append(list);
      const areas=()=>{list.replaceChildren();for(const z of p.areas){
        const r=row(list);for(const k of ['camera','zone'])field(r,k,'text',z).maxLength=64;
        field(r,'risk',['low','normal','high','critical'],z);
        const sel=el('select'),lab=el('label',T('w25policy'));lab.append(sel);r.append(lab);
        for(const v of ['standard','rules','awayOnly'])sel.add(new Option(T('w25'+v),v));
        sel.value=z.policy||'standard';sel.onchange=()=>z.policy=sel.value;r.append(button('del',()=>{p.areas.splice(p.areas.indexOf(z),1);areas()}))
      }};
      areas();a.append(button('add',()=>{if(p.areas.length<64){p.areas.push({camera:'',zone:'',risk:'normal'});areas()}}));
      const b=section(left,'schedule'),times=row(b);
      field(times,'start','time',p,undefined,undefined,t('from'));field(times,'end','time',p,undefined,undefined,t('to'));field(b,'weekend');
      const limits=row(b);for(const [k,min,max] of [['turn',5,180],['repeat',2,20],['minutes',1,180]])field(limits,k,'number',p,min,max);
      field(b,'hours','number',p,1,168);b.append(el('small',t('retention')));
      const c=section(left,'wifi'),devices=new Set(d.devices);
      field(c,'staff');c.append(el('p',t('choose')));if(!d.privacy)c.append(el('small',t('blocked')));
      for(const id of d.choices){
        const box=field(c,'on','checkbox',{on:devices.has(id)},undefined,undefined,id);
        box.onchange=()=>box.checked?devices.add(id):devices.delete(id)
      }
      const ai=section(left,'ai');field(ai,'ai').disabled=!d.available;
      ai.append(el('p',t(d.available?'local':'noAI')));
      const nums=row(ai);for(const [k,min,max] of [['first',5,120],['interval',15,300],['frames',3,10]])field(nums,k,'number',p,min,max);
      const prompt=field(ai,'prompt','text');prompt.maxLength=400;prompt.placeholder=t('hint');
      const sim=section(right,'sim'),fake={clock:'23:00',day:'weekday'},res=el('div');
      sim.append(el('p',t('simHint')));const when=row(sim);field(when,'clock','time',fake,undefined,undefined,t('from'));field(when,'day',['weekday','saturday'],fake,undefined,undefined,t('schedule'));
      const note=el('output');note.setAttribute('role','status');
      const save=button('save',async()=>{
        save.disabled=true;note.textContent=T('loading');
        try{
          const next=await this.call('save',{rev:d.rev,fields:p,devices:p.staff?[...devices]:[]});
          if(!next.saved)throw Error(next.error||'invalid');
          this.draw(next)
        }catch(err){note.textContent=err.message==='stale'?T('stale'):['invalid','needStaff','noAI'].includes(err.message)?t(err.message):T('offline')}
        finally{save.disabled=false}
      },true);
      const actions=el('div','','actions');actions.append(save,button('reload',()=>this.load()),note);left.append(actions);
      if(d.saved)note.textContent=T('saved');
      const run=button('run',async()=>{
        run.disabled=true;res.textContent=T('loading');
        try{
          const data=await this.call('preview',{fields:p,clock:fake.clock,day:fake.day==='weekday'?0:5});
          if(!data.rows){res.textContent=t('invalid');return}
          res.replaceChildren(el('p',t(data.scheduled?'inside':'outside')));
          for(const r of data.rows){
            const line=el('div','','result'),desc=el('div');
            desc.append(el('b',[t(r.kind),t(r.risk),r.duration+' s'].join(' · ')),el('small',[t(r.action),t(p.staff?r.presence:'unknown'),t(r.reason)].join(' · ')));
            const grade=el('b',t('level'+r.level));grade.style.color=['#159b83','#c4931d','#da7927','#df5050'][r.level];
            line.append(desc,grade);res.append(line)
          }
        }catch{res.textContent=T('offline')}finally{run.disabled=false}
      },true);
      sim.append(run,res);
      const journal=section(right,'log'),log=el('mechmind-watch-log24');log.h=this.h;journal.append(log);log.show()
    }
  }
  customElements.define('mechmind-watch24',Watch24);
  class Admin extends HTMLElement{
    constructor(){
      super();
      this.r=this.attachShadow({mode:"open"});
      this.r.innerHTML=`<style>
      :host{height:100%;display:flex;flex-direction:column;background:var(--primary-background-color);color:var(--primary-text-color)}
      header,nav{display:flex;overflow-x:auto;align-items:center;gap:12px}header{min-height:56px;padding:0 12px;background:var(--app-header-background-color,var(--primary-color));color:var(--app-header-text-color,#fff);font:18px Roboto,Arial,sans-serif}
      nav{background:var(--card-background-color);border-bottom:1px solid var(--divider-color,#8090aa55);justify-content:safe center;gap:0;flex-shrink:0}
      button{cursor:pointer;min-height:51px;flex:0 1 190px;background:transparent;color:var(--secondary-text-color);font:500 15px Roboto,Arial,sans-serif;border:0;border-bottom:3px solid transparent;display:flex;align-items:center;justify-content:center;gap:9px}
      button[aria-selected=true]{color:var(--primary-text-color);border-color:#119d87;background:#119d8712}
      [role=tabpanel]{flex:1;overflow:auto;min-height:0}
      [data-part=flow],[data-part=connections],[data-part=sim]{display:block;height:auto;overflow:visible}
      [data-part=sim],[data-part=connections]{border-top:1px solid var(--divider-color)}
      .columns16{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;margin:0 auto;width:100%;max-width:2240px}
      .columns16>*{min-width:0;container-type:inline-size}
      .columns16>*+*{border-inline-start:1px solid var(--divider-color)}
      @media(max-width:1100px){.columns16{grid-template-columns:1fr}}
      nav button{padding-inline:10px;flex-basis:230px;line-height:1.2}
       [hidden]{display:none!important}
      @media(max-width:1080px){nav{overflow-x:auto;justify-content:flex-start}button{flex:1 0 auto;gap:3px;font-size:12px;padding:2px 9px}ha-icon{display:none}}
      </style>
      <header><ha-menu-button></ha-menu-button>MechMind · Admin</header>
      <nav role="tablist" aria-label="Administration">
        <button role="tab" data-key="flow"><ha-icon icon="mdi:map-marker-path"></ha-icon>${M.html("p16flow")}</button>
        <button role="tab" data-key="rules"><ha-icon icon="mdi:tune-variant"></ha-icon>${M.html("rules")}</button>
        <button role="tab" data-key="replay"><ha-icon icon="mdi:replay"></ha-icon>${M.html("p19tab")}</button>
        <button role="tab" data-key="portals"><ha-icon icon="mdi:cctv"></ha-icon>${M.html("ports10")}</button>
        <button role="tab" data-key="watch"><ha-icon icon="mdi:shield-search"></ha-icon>${M.html("w24tab")}</button>
        <button role="tab" data-key="register"><ha-icon icon="mdi:car-multiple"></ha-icon>${M.html("p16vehicles")}</button>
        <button role="tab" data-key="contacts"><ha-icon icon="mdi:account-group"></ha-icon>${M.html("p17tab")}</button>
        <button role="tab" data-key="privacy"><ha-icon icon="mdi:shield-lock-outline"></ha-icon>${M.html("p18tab")}</button>
        <button role="tab" data-key="presence"><ha-icon icon="mdi:wifi"></ha-icon>${M.html("p15title")}</button>
        <button role="tab" data-key="audit"><ha-icon icon="mdi:filter-check-outline"></ha-icon>${M.html("auTitle")}</button>
        <button role="tab" data-key="settings"><ha-icon icon="mdi:cog-outline"></ha-icon>${M.html("p16settings")}</button>
      </nav>`;
      this.menu=this.r.querySelector("ha-menu-button");this.tabs=[...this.r.querySelectorAll("button")];
      this.views={};
      this.tabs.forEach((b,i)=>{
        b.onclick=()=>this.show(b.dataset.key);
        b.onkeydown=e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){const t=this.tabs[(i+(e.key==="ArrowLeft"?this.tabs.length-1:1))%this.tabs.length];t.focus();t.click();e.preventDefault()}};
      });
    }
    set narrow(v){this.menu.narrow=v}
    set hass(h){
      this.h=h;this.menu.hass=h;
      if(!h?.user?.is_admin)return;
      if(!this.current)this.show(location.hash==="#watch"?"watch":location.hash==="#replay"?"replay":location.hash==="#privacy"?"privacy":location.hash==="#contacts"?"contacts":location.hash==="#presence"?"presence":location.hash==="#fordonsregister"?"register":location.hash==="#portar"?"portals":location.hash==="#egna-fordon"?"gate":location.hash==="#connections"?"connections":location.hash==="#audit"?"audit":location.hash==="#settings"?"settings":this.localName==="mechmind-admin-rules"?"rules":"flow");
      for(const view of Object.values(this.views))for(const node of view.querySelectorAll("[data-part]"))node.hass=h;
    }
    async show(key){
      if(!this.h?.user?.is_admin)return;
      const group=({sim:'flow',gate:'register',connections:'settings'})[key]||key;
      this.current=group;
      for(const b of this.tabs){b.setAttribute("aria-selected",String(b.dataset.key===group));b.tabIndex=b.dataset.key===group?0:-1}
      for(const [k,v] of Object.entries(this.views))v.hidden=k!==group;
      if(group!=='presence')this.views.presence?.firstElementChild?.stopLog();
      let view=this.views[group];
      if(!view){
        view=this.views[group]=make("div");view.setAttribute("role","tabpanel");this.r.append(view);
        if(group==='register')view.className='columns16';
        try{
          if(group==="flow"&&!customElements.get("mechmind-flow-editor8"))await import("/mechmind_live_assets/editor.js?v=02700");
          if(group==="settings"&&!customElements.get("mechmind-workshop"))await import("/mechmind_live_assets/workshop.js?v=02700");
          for(const part of ({flow:['flow','sim'],register:['register','gate'],settings:['settings','connections']}[group]||[group])){
            const node=make({watch:"mechmind-watch24",replay:"mechmind-replay19",privacy:"mechmind-privacy18",contacts:"mechmind-contacts17",presence:"mechmind-presence15",portals:"mechmind-portals10",register:"mechmind-register13",gate:"mechmind-gate85",audit:"mechmind-filter-audit",flow:"mechmind-flow-editor8",sim:"mechmind-sim-panel",rules:"mechmind-rules",connections:"mechmind-workshop",settings:"mechmind-settings8"}[part]);
            node.dataset.part=part;node.setAttribute("embedded","");view.append(node);node.hass=this.h;
            if(part==='settings'){
              import("/mechmind_live_assets/voice.js?v=2").then(()=>{
                const voice=make("mechmind-voice-admin");voice.dataset.part="voice";
                node.after(voice);voice.hass=this.h;
              }).catch(()=>{const msg=make("p");msg.textContent="Voice kunde inte laddas.";node.after(msg)});
            }
            if(part==='privacy'||part==='contacts')node.saved=()=>{const p=this.views.presence?.firstElementChild;if(p){p.privacyChanged=true;if(p.data)p.data.flags={live:false};p.live?.replaceChildren();p.logBox?.replaceChildren()}};
            if(part==='settings'){
              node.modified=()=>{const f=this.views.flow?.firstElementChild,r=this.views.rules?.firstElementChild;
                return !!(f?.dirty||r?.busy||(r?.saved&&!r.el("save").disabled))};
              node.onSaved=()=>{const r=this.views.rules?.firstElementChild;if(r?.saved)r.run("read")};
            }
          }
        }catch{view.textContent=T("offline");return}
      }
      if(group==='watch'&&!view.firstElementChild.shadowRoot.childElementCount)view.firstElementChild.load();
      if(group==='settings')view.firstElementChild?.sync();
      if(group==='portals'&&!view.firstElementChild?.shown)view.firstElementChild?.load();
      if(group==='register')for(const v of view.children)v.load();
      if(group==='presence'){
        const v=view.firstElementChild;
        if(!v.data||v.privacyChanged){v.privacyChanged=false;v.load()}else v.openLog();
      }
      if(group==='privacy'||group==='audit'||group==='contacts')view.firstElementChild?.load();
      if(group==='flow'){
        view.querySelector('[data-part="sim"]')?.act("read");
        if(!view.querySelector(".door-test")){
          const link=make('button',T('ports10')+' · '+T('test10')+' ↗','door-test');
          link.style.cssText='display:block;margin:14px auto;padding:10px 16px;border:1px solid var(--divider-color);border-radius:8px;color:var(--primary-text-color);background:var(--card-background-color);cursor:pointer';
          link.onclick=()=>this.show("portals");view.append(link);
        }
      }
      if(group!==key)view.querySelector('[data-part="'+key+'"]')?.scrollIntoView({block:'start'});
    }
  }
  customElements.define("mechmind-admin",Admin);
  customElements.define("mechmind-admin-rules",class extends Admin{});
})();

})();

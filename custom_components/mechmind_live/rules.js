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
        <header><div><div class="eyebrow">MECHMIND LIVE &nbsp; / &nbsp; ADMINISTRATION</div>
        <h1>Regler för passager</h1></div><span class="chip" id="version">Ansluter lokalt…</span></header>
        <fieldset id="fields" hidden>
        <div class="cols"><div>
          <section><h2><ha-icon icon="mdi:card-text-outline"></ha-icon>Godkända skyltformat</h2>
            <p>Välj de format som ska godkännas. Mellanslag och bindestreck tas bort före kontrollen.</p>
            <div class="format">
              <label><input id="digits" type="checkbox"><div><b>ABC123</b><small>Sverige · 3 siffror</small></div></label>
              <label><input id="letter" type="checkbox"><div><b>ABC12A</b><small>Sverige · bokstav sist</small></div></label>
              <label><input id="fr" type="checkbox"><div><b>AB-123-CD</b><small>Frankrike · SIV</small></div></label>
              <label><input id="it" type="checkbox"><div><b>AB123CD</b><small>Italien</small></div></label>
              <label style="grid-column:1/-1"><input id="de" type="checkbox"><div><b>B-AB 1234</b><small>Tyskland · varierande längd, även E/H</small></div></label>
            </div>
            <label style="display:block;margin:16px 0 6px;font-weight:500">Egna skyltmallar
              <textarea rows="2" id="masks" placeholder="AA-9999&#10;9-AAA-999" spellcheck="false" maxlength="300" style="width:100%;margin-top:5px;border:1px solid var(--line);border-radius:8px;color:inherit;background:var(--card);padding:10px;font:15px/1.5 monospace;text-transform:uppercase;resize:vertical"></textarea>
            </label>
            <p>A = bokstav A–Z, 9 = siffra 0–9. Ange 3–10 tecken med både bokstäver och siffror. En mall per rad, högst 12. Ta bort en rad för att sluta använda mallen.</p>
            <p style="margin-top:9px">Flera länder kan ha samma format. Franska och italienska standardnummer får samma form efter normalisering. Landet fastställs inte.</p>
          </section>
          <section><h2><ha-icon icon="mdi:shield-check-outline"></ha-icon>Verifiering</h2>
            <label class="row"><span>Lägsta LPR-poäng (%)<small>Frigates poäng för regnumret, 1–100.</small></span><input id="minimum" type="number" min="1" max="100" required></label>
            <label class="row"><span>Samstämmiga AI-läsningar<small id="aiinfo">En stödkamera kan också bekräfta numret.</small></span><select id="reads"><option value="2">2 bilder</option><option value="3">3 bilder</option></select></label>
            <label class="row"><span>Dubblett inom (sekunder)<small>Samma nummer och riktning, 1–300 sekunder.</small></span><input id="duplicate" type="number" min="1" max="300" required></label>
            <label class="row"><span>Granska alla passager manuellt<small>Inga nya passager placeras automatiskt.</small></span><input id="manual" type="checkbox"></label>
          </section>
          <section><h2><ha-icon icon="mdi:clock-outline"></ha-icon>Placering</h2>
            <label class="row"><span>Påminn efter (timmar)<small>Fordon står kvar tills de flyttas. Ange 1–8 760 timmar.</small></span><input id="hours" type="number" min="1" max="8760" required></label>
          </section>
        </div><div>
          <section><h2><ha-icon icon="mdi:flask-outline"></ha-icon>Prova regler</h2>
            <p>Prova även osparade ändringar. Exemplet har tydlig infart, utan dubblett, stödkamera eller motstridiga uppgifter.</p>
            <label style="display:block;margin-top:18px">Registreringsnummer<input id="number" type="text" maxlength="24" autocomplete="off" value="ABC123" required></label>
            <label class="row">LPR-poäng (%)<input type="number" id="score" min="0" max="100" value="94" required></label>
            <label class="row">Matchande AI-bilder<select id="count"><option>0</option><option>1</option><option selected>2</option><option>3</option></select></label>
            <button type="button" class="test" id="preview">Prova lokalt</button>
            <div role="status" id="result">Inga passager skapas. Logg, statistik och placeringar påverkas inte.</div>
          </section>
          <p class="note">Sparade regler gäller när nya passager bedöms. Osäker riktning eller motstridiga avläsningar kräver alltid granskning. Påminnelsetiden gäller också fordon som redan finns på plats.</p>
        </div></div></fieldset>
        <footer><span role="status" id="hint"></span><div id="actions"><button id="reload">Läs in igen</button><button id="save" class="primary" disabled>Spara regler</button></div></footer>
      </main>`;
      this.el = id => this.root.getElementById(id);
      this.el("fields").oninput = () => {
        this.el("result").textContent="Tryck på Prova lokalt för ett nytt resultat.";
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
      if (!h.user?.is_admin){this.el("fields").hidden=true;this.el("hint").textContent="Administratör krävs.";return}
      if(!this.started){this.started=true;this.run("read")}
    }
    draft(){
      const v=id=>this.el(id);
      return {fr:v("fr").checked,it:v("it").checked,de:v("de").checked,
        masks:v("masks").value.split("\n").map(x=>x.trim().toUpperCase()).filter(Boolean),digits:v("digits").checked,letter:v("letter").checked,minimum:+v("minimum").value,
        reads:+v("reads").value,duplicate:+v("duplicate").value,manual:v("manual").checked,hours:+v("hours").value};
    }
    notice(message="",error=false){
      const changed=this.saved && Object.entries(this.draft()).some(([k,v])=>JSON.stringify(v)!==JSON.stringify(this.saved.rules[k]));
      this.el("hint").textContent=message||(changed?"Osparade ändringar":"Reglerna är inlästa.");
      this.el("hint").className=error?"err":"";
      this.el("save").disabled=this.busy||!changed;
      this.el("reload").disabled=this.busy;
      this.el("reload").textContent=changed?"Ångra ändringar":"Läs in igen";
      this.el("fields").disabled=this.busy;
    }
    async run(action){
      if(this.busy||!this.h?.user?.is_admin)return;
      const msg={type:"mechmind_live/rules",action};
      if(action!=="read"){
        msg.rules=this.draft();
        if(!msg.rules.letter&&!msg.rules.digits&&!msg.rules.fr&&!msg.rules.it&&!msg.rules.de&&!msg.rules.masks.length)return this.notice("Välj minst ett skyltformat.",true);
        if(msg.rules.masks.length>12||msg.rules.masks.some(x=>!(/^[A9 -]{1,24}$/.test(x)&&/^(?=.*A)(?=.*9)[A9]{3,10}$/.test(x.replace(/[ -]/g,""))))){
          this.el("masks").focus();return this.notice("Kontrollera egna mallar. Varje rad ska innehålla både A och 9.",true);
        }
        for(const id of ["minimum","duplicate","hours",...(action==="preview"?["number","score"]:[])])
          if(!this.el(id).reportValidity())return;
        if(action==="preview")msg.example={number:this.el("number").value,score:+this.el("score").value,reads:+this.el("count").value};
        else msg.rev=this.saved.rev;
      }
      this.busy=true;this.notice("Väntar på lokal verifiering…");
      let note="",error=false;
      try{
        const res=await this.h.callWS(msg);
        if(res.error)throw new Error(res.error);
        if(action==="preview"){
          const r=this.el("result");
          r.className=res.status==="auto"?"ok":"warn";
          r.textContent=(res.number?res.number+" · ":"")+(res.accepted?"Tillåtet format":"Ej tillåtet format")+"\n"+
            (res.matches?.length?"Mallar · "+res.matches.join(", ")+"\n":"")+
            (res.status==="auto"?"Kan verifieras automatiskt.":"Granska manuellt. "+res.reasons.join(" · "));
        }else{
          if(!res.rules||typeof res.rev!=="number")throw new Error("Ogiltigt svar från worker.");
          if(!Array.isArray(res.rules.masks))throw new Error("Uppdatera workern till 0.7.0.");
          this.saved=res;
          for(const [k,v] of Object.entries(res.rules)){
            const node=this.el(k);
            if(k==="masks"){node.value=v.join("\n");continue}
            if(node)node[typeof v==="boolean"?"checked":"value"]=v;
          }
          this.el("fields").hidden=false;
          this.el("version").textContent="Lokalt · v"+res.version+" · "+(res.rev?"Regelversion "+res.rev:"Grundvärden");
          this.el("count").disabled=this.el("reads").disabled=!res.ai;
          if(!res.ai)this.el("aiinfo").textContent="AI är avstängd i profilen.";
          this.el("result").textContent="Provet sparar inget i fordonsloggen.";
          this.el("result").className="";
          note=action==="save"?"Sparat och bekräftat av lokal worker.":"";
        }
      }catch(e){note=e.message||"Kunde inte läsa reglerna. Kontrollera anslutningen.";error=true;
        if(!this.saved)this.el("version").textContent="Ej ansluten";
      }finally{this.busy=false;this.notice(note,error)}
    }
  }
  customElements.define("mechmind-rules",Rules);
})();

// Preserve each tab, including unsaved edits. Simulation accepts demo entries only.
(() => {
  if(customElements.get("mechmind-admin"))return;
  const make=(tag,text="",cls="")=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
  const labels={observed:"Observerad",confirmed:"Bekräftad",pending:"Väntar",conflict:"Konflikt",ignored:"Ignorerad",expired:"Utgången",support:"Stöd"};
  const places={gard:"Gård",grind:"Grind",port1_ute:"Port 1 ute",port2_ute:"Port 2 ute",port1_inne:"Verkstad · Port 1",port2_inne:"Verkstad · Port 2",hall:"Verkstadshall",lyft1:"Lyft 1"};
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
        <span class="tag">MECHMIND LIVE &nbsp; / &nbsp; TESTLÄGE</span>
        <h1>Simulator</h1>
        <p>Följ ett fordon genom den sparade kartan. Simuleringen använder separata testhändelser. Prova skyltformat under Regler.</p>
        <div class="bar"><select id="demo" aria-label="Simulator"></select><select id="scenario" aria-label="Scenario"></select>
        <button id="run">Kör alla</button><button id="step">Nästa</button><button id="reset">Nollställ</button><button id="read">Läs om</button></div>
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
      note.textContent="Läser simulator…";
      try{
        if(action==="read"){
          this.sites=(await this.h.callWS({type:"mechmind_live/maps"})).filter(x=>x.mode==="demo");
          const before=demo.value;
          demo.replaceChildren(...this.sites.map(s=>new Option(s.name,s.id,false,s.id===before)));
          demo.hidden=this.sites.length<2;
          if(!this.sites.length){note.textContent="Lägg till en flödessimulator i MechMind Live-integrationen.";body.replaceChildren();return}
        }
        const site=this.sites.find(s=>s.id===demo.value);
        const info=await this.h.callWS({type:"mechmind_live/simulator",entry_id:site.id,action,...(action==="select"?{scenario:scenario.value}:{})});
        scenario.replaceChildren(...info.choices.map(name=>new Option(name,name,false,name===info.scenario)));
        const title=k=>site.layout.locations[k]?.name||places[k]||k||"–";
        const metrics=make("div","Observation "+info.step+" / "+info.total+"   ·   "+info.counts.confirmed+" förflyttningar   ·   "+info.counts.conflict+" konflikter","metrics");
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
          if(!cars.length)chips.append(make("small","Inga fordon här"));
          for(const item of cars.sort())chips.append(make("b",item));
          board.append(card);
        }
        const log=make("div","","log");log.append(make("h2","Senaste observationer"));
        if(!info.history.length)log.append(make("p","Välj scenario och kör ett steg eller hela sekvensen."));
        for(const item of info.history){
          const row=make("div","","row");
          row.append(make("b",item.plate||"–"),make("span",item.camera),make("span",labels[item.status]||item.status),make("span",title(item.position||item.observed)));
          log.append(row);
        }
        body.replaceChildren(metrics,board,log);note.textContent="";
      }catch(e){note.textContent=e.message||"Simulatorn svarade inte. Läs om.";body.replaceChildren()}
      finally{this.busy=false;controls.forEach(n=>n.disabled=n.id!=="read"&&!demo.value)}
    }
  }
  customElements.define("mechmind-sim-panel",Simulator);
  class Admin extends HTMLElement{
    constructor(){
      super();
      this.r=this.attachShadow({mode:"open"});
      this.r.innerHTML=`<style>
      :host{height:100%;display:flex;flex-direction:column;background:var(--primary-background-color);color:var(--primary-text-color)}
      header,nav{display:flex;align-items:center;gap:12px}header{min-height:56px;padding:0 12px;background:var(--app-header-background-color,var(--primary-color));color:var(--app-header-text-color,#fff);font:18px Roboto,Arial,sans-serif}
      nav{background:var(--card-background-color);border-bottom:1px solid var(--divider-color,#8090aa55);justify-content:center;gap:0;flex-shrink:0}
      button{cursor:pointer;min-height:51px;flex:0 1 190px;background:transparent;color:var(--secondary-text-color);font:500 15px Roboto,Arial,sans-serif;border:0;border-bottom:3px solid transparent;display:flex;align-items:center;justify-content:center;gap:9px}
      button[aria-selected=true]{color:var(--primary-text-color);border-color:#119d87;background:#119d8712}
      [role=tabpanel]{flex:1;overflow:auto;min-height:0} [hidden]{display:none!important}
      @media(max-width:490px){button{font-size:14px;gap:5px}ha-icon{display:none}}
      </style>
      <header><ha-menu-button></ha-menu-button>MechMind · Admin</header>
      <nav role="tablist" aria-label="Administration">
        <button role="tab" data-key="flow"><ha-icon icon="mdi:map-marker-path"></ha-icon>Flöden</button>
        <button role="tab" data-key="sim"><ha-icon icon="mdi:play-circle-outline"></ha-icon>Simulator</button>
        <button role="tab" data-key="rules"><ha-icon icon="mdi:tune-variant"></ha-icon>Regler</button>
      </nav>`;
      this.menu=this.r.querySelector("ha-menu-button");this.tabs=[...this.r.querySelectorAll("button")];
      this.views={};
      this.tabs.forEach((b,i)=>{
        b.onclick=()=>this.show(b.dataset.key);
        b.onkeydown=e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){const t=this.tabs[(i+(e.key==="ArrowLeft"?2:1))%3];t.focus();t.click();e.preventDefault()}};
      });
    }
    set narrow(v){this.menu.narrow=v}
    set hass(h){
      this.h=h;this.menu.hass=h;
      if(!h?.user?.is_admin)return;
      if(!this.current)this.show(this.localName==="mechmind-admin-rules"?"rules":"flow");
      for(const view of Object.values(this.views))if(view.firstElementChild)view.firstElementChild.hass=h;
    }
    async show(key){
      if(!this.h?.user?.is_admin)return;
      this.current=key;
      for(const b of this.tabs){b.setAttribute("aria-selected",String(b.dataset.key===key));b.tabIndex=b.dataset.key===key?0:-1}
      for(const [k,v] of Object.entries(this.views))v.hidden=k!==key;
      let view=this.views[key];
      if(!view){
        view=this.views[key]=make("div");view.setAttribute("role","tabpanel");this.r.append(view);
        try{
          if(key==="flow")await import("/mechmind_live_assets/editor.js?v=0.3.0");
          const node=make({flow:"mechmind-flow-editor",sim:"mechmind-sim-panel",rules:"mechmind-rules"}[key]);
          node.setAttribute("embedded","");view.append(node);node.hass=this.h;
        }catch(e){view.textContent="Kunde inte läsa panelen. Ladda om sidan.";return}
      }
      if(key==="sim")view.firstElementChild?.act("read");
    }
  }
  customElements.define("mechmind-admin",Admin);
  customElements.define("mechmind-admin-rules",class extends Admin{});
})();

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
      .bar{background:var(--app-header-background-color,var(--primary-color));color:var(--app-header-text-color,#fff);display:flex;gap:14px;align-items:center;height:56px;padding:0 12px;font-size:19px}
      h1,h2,p{margin:0}h1{font-size:clamp(23px,3vw,31px);letter-spacing:-.8px;line-height:1.24}h2{font-size:18px;display:flex;align-items:center;gap:10px;margin-bottom:8px}ha-icon{color:var(--blue)}.eyebrow{letter-spacing:1.6px;font-size:11px;font-weight:700;color:var(--sub);margin-bottom:7px}
      small,p{display:block;color:var(--sub);font-size:13px;font-weight:400}.cols{display:grid;grid-template-columns:1.25fr 1fr;gap:18px;align-items:start;margin-top:22px}
      section{border:1px solid var(--line);border-radius:16px;background:var(--card);padding:21px;margin-bottom:16px}
      .row{padding:14px 0;border-bottom:1px solid var(--line);font-weight:500}.row:last-child{padding-bottom:0;border-bottom:0}
      .format{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:15px}.format label{display:flex;gap:9px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:10px;cursor:pointer}
      .format label:has(:checked){border-color:var(--blue);background:color-mix(in srgb,var(--blue) 6%,transparent)}
      b{letter-spacing:.8px;font-size:17px;font-variant-numeric:tabular-nums}input,button,select{font:inherit;color:inherit;background:var(--card);border:1px solid var(--line);padding:9px 11px;border-radius:9px}input[type=checkbox]{width:20px;height:20px;accent-color:var(--teal);margin:0;flex-shrink:0;cursor:pointer}
      input[type=number]{width:86px;text-align:right}input[type=text]{width:100%;margin-top:5px;text-transform:uppercase;letter-spacing:1px}
      button{cursor:pointer;font-size:14px;font-weight:600;min-height:42px}button:disabled{opacity:.5;cursor:default}.primary{background:var(--teal);color:white;border-color:transparent}.test{width:100%;margin-top:20px;color:var(--blue);border-color:var(--blue)}
      .chip{display:inline-block;font-size:13px;font-weight:500;border:1px solid var(--line);border-radius:20px;padding:6px 12px;white-space:nowrap}#result{padding:13px;border-radius:10px;margin-top:13px;white-space:pre-line;background:color-mix(in srgb,var(--sub) 8%,transparent)}#result.ok{background:#15b89523}#result.warn{background:#eca62430}
      .note{font-size:14px;padding:0 5px}#hint{font-weight:500}footer{margin-top:6px;flex-wrap:wrap}#actions{display:flex;gap:8px}
      fieldset{margin:0;padding:0;border:0;min-width:0}[hidden]{display:none!important}.err{color:var(--error-color,#b00020)}
      @media(max-width:800px){main{padding:18px 14px 50px}.cols{grid-template-columns:1fr;gap:0}section{padding:16px}header{align-items:flex-start;flex-wrap:wrap}footer{margin-top:22px}.format label{padding:10px 8px}#actions{width:100%}#actions button{flex:1}}
      </style>
      <div class="bar"><ha-menu-button></ha-menu-button>MechMind · Regler</div>
      <main>
        <header><div><div class="eyebrow">MECHMIND LIVE &nbsp; / &nbsp; ADMINISTRATION</div>
        <h1>Regler för passager</h1></div><span class="chip" id="version">Ansluter lokalt…</span></header>
        <fieldset id="fields" hidden>
        <div class="cols"><div>
          <section><h2><ha-icon icon="mdi:card-text-outline"></ha-icon>Godkända skyltformat</h2>
            <p>Välj ett eller båda formaten. Mellanslag och bindestreck tas bort före kontrollen.</p>
            <div class="format">
              <label><input id="digits" type="checkbox"><div><b>ABC123</b><small>Tre slutsiffror</small></div></label>
              <label><input id="letter" type="checkbox"><div><b>ABC12A</b><small>Bokstav sist</small></div></label>
            </div>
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
      return {digits:v("digits").checked,letter:v("letter").checked,minimum:+v("minimum").value,
        reads:+v("reads").value,duplicate:+v("duplicate").value,manual:v("manual").checked,hours:+v("hours").value};
    }
    notice(message="",error=false){
      const changed=this.saved && Object.entries(this.draft()).some(([k,v])=>v!==this.saved.rules[k]);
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
        if(!msg.rules.letter&&!msg.rules.digits)return this.notice("Välj minst ett skyltformat.",true);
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
            (res.status==="auto"?"Kan verifieras automatiskt.":"Granska manuellt. "+res.reasons.join(" · "));
        }else{
          if(!res.rules||typeof res.rev!=="number")throw new Error("Ogiltigt svar från worker.");
          this.saved=res;
          for(const [k,v] of Object.entries(res.rules)){
            const node=this.el(k);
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

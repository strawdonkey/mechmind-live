/* MechMind Live, local admin card. No user data or secrets in this module. */
(() => {
  const base="mechmind/live/workshop/v1/media";
  const elem=(tag,cls="",text="")=>{
    const e=document.createElement(tag); e.className=cls; e.textContent=text; return e;
  };
  const button=(txt,fn,cls="")=>{const b=elem("button",cls,txt);b.type="button";b.onclick=fn;return b};
  const link=(text,href)=>{const a=elem("a","",text);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a};
  const image=(s,alt)=>{const i=elem("img");i.alt=alt;i.src="data:image/jpeg;base64,"+s;return i};
  const title=r=>[r.make==="Okänd"?"Fordon":r.make,r.model==="Okänd"?"":r.model].filter(Boolean).join(" ")+" · "+r.color;
  const waitMessage="Ingen kontakt med bildtjänsten. Försök igen.";
  async function get(h,revision,op,body={},timeout=18000) {
    if(!h?.user?.is_admin)throw Error("Administratör krävs");
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");
    const parts=new Map();
    let done,fail,unsub,timer;
    const result=new Promise((res,rej)=>{done=res;fail=rej});
    try{
      unsub=await h.connection.subscribeMessage(msg=>{
        try{
          if(msg.retain)return;
          const [i,n,v]=JSON.parse(msg.payload);
          if(!Number.isInteger(n)||n<1||n>145||!Number.isInteger(i)||i<0||i>=n||typeof v!=="string"||v.length>90000)return;
          parts.set(i,v);
          if(parts.size===n)done(JSON.parse(Array.from({length:n},(_,j)=>parts.get(j)).join("")));
        }catch(e){fail(e)}
      },{type:"mqtt/subscribe",topic:base+"/reply/"+nonce,qos:1});
      await h.callService("mqtt","publish",{topic:base+"/request",payload:JSON.stringify({nonce,op,...body,revision}),qos:0,retain:false});
      timer=setTimeout(()=>fail(Error("timeout")),timeout);
      return await result;
    }finally{clearTimeout(timer);if(unsub)unsub()}
  }
  const states5={auto:"Verifierad",wait:"Preliminär",conflict:"Motstridig",seen:"Observerad",manual:"Manuellt verifierad",reject:"Avvisad",skip:"Ej bedömbar"};
  const directions5={in:"In",out:"Ut",unknown:"Okänd riktning"};
  const styles=`
  :host{display:block;color:var(--primary-text-color);font-size:14px}
  *{box-sizing:border-box}ha-card{overflow:hidden;padding:0}
  .fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;margin-bottom:8px}
  .fields label{display:flex;flex-direction:column;gap:4px;min-width:0;color:var(--secondary-text-color);font-size:12px}
  .fields select,.fields input{width:100%;height:39px;font-size:14px;min-width:0;border-radius:7px;border:1px solid var(--divider-color);padding:0 9px;background:var(--secondary-background-color);color:var(--primary-text-color)}
  .fields select:focus,.fields input:focus{outline:2px solid var(--primary-color)}
  dialog.edit{max-width:min(500px,96vw)}.save{background:var(--primary-color);color:var(--text-primary-color);padding:10px 24px;font-weight:bold}
  .row button{font-weight:bold;letter-spacing:1px;padding:3px 0}
  .body{padding:14px 16px}.line{display:flex;align-items:center;gap:8px;justify-content:space-between}
  .sub,small{font-size:12px;color:var(--secondary-text-color);line-height:1.55}small{display:block}
  button,a{font:inherit;color:var(--primary-color);cursor:pointer}button{border:none;background:none;padding:6px;border-radius:8px}
  button:hover,button:focus-visible{background:var(--secondary-background-color)}
  .entry{border-top:1px solid var(--divider-color);display:flex;align-items:start;gap:12px;padding:14px 15px}
  .details{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.45}
  .thumb{width:32%;min-width:88px;max-width:170px;border-radius:9px;overflow:hidden;padding:0;background:#11171d;color:white;position:relative;min-height:84px;aspect-ratio:1.35;display:grid;place-items:center}
  .thumb img{position:absolute;width:100%;height:100%;object-fit:contain;inset:0}
  .play{position:absolute;bottom:4px;right:4px;background:#101519da;color:white;border-radius:5px;font-size:11px;padding:2px 6px}
  .heading{font-weight:600;line-height:1.45;font-size:16px;margin:3px 0}
  .badge{font-size:12px;line-height:1.6;color:var(--primary-text-color);background:var(--secondary-background-color);border-radius:5px;padding:2px 6px;display:inline-block}
  .plate{font-weight:700;letter-spacing:.6px;margin-right:5px}.desc{margin:6px 0 0;line-height:1.45;font-size:13px}
  dialog{width:min(1120px,96vw);max-width:96vw;max-height:92vh;overflow:auto;background:var(--card-background-color,#202327);color:var(--primary-text-color);border:1px solid var(--divider-color);border-radius:16px;padding:0;box-shadow:0 12px 76px #0006}
  dialog::backdrop{background:#05080cc7}dialog header{position:sticky;top:0;background:var(--card-background-color,#202327);z-index:2;padding:12px 18px;border-bottom:1px solid var(--divider-color)}
  .two{display:grid;grid-template-columns:1.2fr 1fr;gap:18px;padding:18px}video,.big{display:block;width:100%;border-radius:9px;max-height:60vh;object-fit:contain;background:#090e13}
  .gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0}
  .pic{padding:3px;overflow:hidden;border:1px solid var(--divider-color);text-align:left;color:inherit}
  .pic img{display:block;width:100%;aspect-ratio:1.6;object-fit:contain;background:#11161a;border-radius:5px}
  .pic small{padding:3px 2px;font-size:11px}.notice{padding:10px 0;line-height:1.5}.tools{margin:10px 0;display:flex;flex-wrap:wrap;gap:15px}
  .groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:10px}
  .group{background:var(--secondary-background-color);padding:11px;border-radius:10px}
  .loc{font-size:14px;font-weight:600;margin-bottom:6px}.quiet{line-height:1.45;font-size:12px;color:var(--secondary-text-color)}
  .row{padding:6px 0;border-top:1px solid var(--divider-color)}
  .quality{border-top:1px solid var(--divider-color);padding:12px 14px}
  .quality .line{margin-bottom:10px}.quality select{font:inherit;color:inherit;background:var(--secondary-background-color);padding:6px;border:0;border-radius:6px}
  .qRow,.qTabs{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px;padding:8px 0;border-bottom:1px solid var(--divider-color)}
  .qTabs{margin-top:5px;justify-content:flex-start}.qTabs button{border-radius:8px;font-size:13px;font-weight:600}
  .qTabs [aria-pressed=true]{color:var(--text-primary-color,#fff);background:var(--primary-color)}
  .qRow>div{flex:1;min-width:170px}.quality summary{cursor:pointer}.quality .heading{font-size:17px}
  @media(max-width:720px){.two{grid-template-columns:1fr;padding:12px}.entry{padding:10px;gap:9px}.thumb{width:28%}}
  `;
  class Card extends HTMLElement {
    constructor(){super();this.attachShadow({mode:"open"});this.seq=0;this.qSeq=0}
    setConfig(cfg){this.cfg=cfg;this.paint()}
    getCardSize(){return this.cfg?.mode==="places"?3:7}
    connectedCallback(){this.key="";this.paint()}
    disconnectedCallback(){this.editor?.close();this.detach?.();clearTimeout(this.delayed);this.seq++;clearInterval(this.clock);this.clock=null;this.dialog?.close()}
    set hass(h){this.h=h;this.paint()}
    paint(){
      if(!this.isConnected||!this.h||!this.cfg)return;
      const h=this.h,s=this.result,online=this.online;
      const places=this.cfg.mode==="places",rows=s?.attributes?.rows||[];
      const filters=this.cfg.mode==="filters";
      const key=JSON.stringify([h.user?.is_admin,places,online,places?null:filters?[s?.attributes?.choices,s?.attributes?.filters]:[s?.state,s?.attributes?.page,rows]]);
      if(this.key===key)return;
      if(this.editor?.open){
        this.editor.onclose=()=>{this.editor.remove();this.editor=null;this.key="";this.paint()};
        return;
      }
      this.key=key;this.dialog?.close();const n=++this.seq;
      this.detach?.();clearInterval(this.clock);this.clock=null;
      const root=elem("ha-card");this.shadowRoot.replaceChildren(elem("style","",styles),root);
      if(!h.user?.is_admin){root.append(elem("div","body","Administratör krävs."));return}
      if(online!=="on"){root.append(elem("div","body","Väntar på kontakt med workern."));return}
      if(filters){clearTimeout(this.delayed);this.filters(root,s?.attributes);return}
      if(places){
        const pane=elem("div");
        this.qHost=elem("div","quality","Hämtar verifiering …");
        root.replaceChildren(pane,this.qHost);
        let pending=false;
        const refresh=async()=>{
          if(pending||document.hidden&&root.dataset.loaded)return;
          pending=true;
          try{
            const res=await get(this.h,this.cfg.revision,"places",{},30000);if(n!==this.seq)return;
            if(!res.active)throw Error();
            this.places(pane,res);this.refresh5();root.dataset.loaded="1";
          }catch(e){if(n===this.seq)pane.replaceChildren(elem("div","body",waitMessage))}
          finally{pending=false}
        };
        const forced=()=>{root.dataset.loaded="";refresh()};
        window.addEventListener("mm-workshop-positions",forced);
        this.detach=()=>window.removeEventListener("mm-workshop-positions",forced);
        pane.append(elem("div","body","Hämtar senaste observationer …"));queueMicrotask(()=>{if(n===this.seq)refresh()});this.clock=setInterval(refresh,20000);return;
      }
      const top=elem("div","body line");
      top.append(elem("strong","",s?.state==="1"?"1 träff":(s?.state||0)+" träffar"),elem("small","","Sida "+(s?.attributes?.page||1)+" av "+(s?.attributes?.pages||1)));
      root.append(top);
      if(!rows.length){root.append(elem("div","body","Inga träffar. Prova färre sökord eller rensa filtret."));return}
      const targets=[];
      for(const row of rows){
        const entry=elem("div","entry"),info=elem("div","details");
        const open=()=>this.open(row), thumb=button("Laddar …",open,"thumb");
        thumb.setAttribute("aria-label","Visa klipp och bilder för "+title(row));
        info.append(elem("small","",[row.time,row.dir,row.test?"Självtest":""].filter(Boolean).join(" · ")),elem("div","heading",title(row)));
        if(row.num)info.append(elem("span","plate",row.num));
        info.append(elem("span","badge",row.status),elem("div","desc",row.desc));
        if(row.manual)info.append(elem("small","","Manuellt nummer · ursprungligen "+(row.original||"ej avläst")+(row.test&&row.assigned?" · testplats "+({yard:"Gård",shop:"Verkstad",gone:"Lämnat"}[row.assigned]||"—"):"")));
        const edit=button("Korrigera",()=>this.change(row));edit.setAttribute("aria-label","Korrigera "+title(row));info.append(edit);
        entry.append(thumb,info);root.append(entry);targets.push([row,thumb]);
      }
      get(h,this.cfg.revision,"thumbs",{rows:rows.map(r=>({id:r.id,test:!!r.test}))},35000).catch(()=>({})).then(pics=>{
        if(n!==this.seq)return;
        for(const [row,b] of targets){
          if(pics[row.id])b.replaceChildren(image(pics[row.id],title(row)),elem("span","play","▶ Visa"));
          else b.textContent="Visa detaljer";
        }
      });
    }
    filters(root,attr){
      const o=attr?.choices,f=attr?.filters;
      if(!o||!f){root.append(elem('div','body','Hämtar filter …'));return}
      const box=elem('div','body'),fields=elem('div','fields'),bar=elem('div','line');
      const controls={};
      const status=elem('span','quiet',f.legacy?'Tidigare fritext aktiv. Rensa eller gör ett val.':'Valen gäller hela loggen.');
      const submit=async(key)=>{
        clearTimeout(this.delayed);
        const vals={};
        for(const [k,e] of Object.entries(controls))vals[k]=e.value;
        if(key==='make')vals.model='';
        if(key==='make'||key==='model')vals.color='';
        const clean=key==='reset';
        try{
          await this.h.callService("mqtt","publish",{topic:"mechmind/live/workshop/v1/log/set/"+(clean?"reset":"facets"),payload:clean?"press":JSON.stringify(vals),qos:1,retain:false});
        }catch(e){status.textContent="Kunde inte uppdatera filtren."}
      };
      for(const [key,name,all] of [['make','Bilmärke','Alla märken'],['model','Modell','Alla modeller'],['color','Färg','Alla färger'],['num','Regnummer'],['view','Visa'],['sort','Sortera']]){
        const label=elem('label','',name);
        const c=elem(key==='num'?'input':'select');
        c.setAttribute('aria-label',name);
        if(key==='num'){
          c.placeholder='Hela eller del av nr';c.maxLength=24;c.autocomplete='off';
          c.oninput=()=>{c.value=c.value.toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g,'').slice(0,10);clearTimeout(this.delayed);this.delayed=setTimeout(()=>submit(key),650)};
          c.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit(key)}};
        }else{
          if(all)c.add(new Option(all,''));
          for(const v of o[key])c.add(new Option(v,v));
          c.onchange=()=>submit(key);
        }
        c.value=f[key]||'';controls[key]=c;label.append(c);fields.append(label);
      }
      bar.append(status,button('Rensa filter',()=>submit('reset')));
      box.append(fields,bar);root.append(box);
    }
    ask5(op,params={}){return get(this.h,this.cfg.revision,op,params,45000)}
    async refresh5(){
      const host=this.qHost, token=++this.qSeq;
      if(!host?.isConnected)return;
      const selection={day:this.day5||"",mode:this.mode5||"queue",offset:this.offset5||0};
      try{
        const data=await this.ask5("quality",selection);
        if(token!==this.qSeq||!host.isConnected)return;
        if(!data.stats)throw Error();
        this.offset5=data.offset;
        const key=JSON.stringify([selection,data]);
        if(this.last5!==key||!host.childElementCount){
          this.last5=key;this.show5(host,data);
        }
        if(data.pending&&!this.syncing5){
          this.syncing5=true;
          try{
            let ack=[];
            for(let i=0;i<6&&host.isConnected;i++){
              const batch=await this.ask5("sync5",{ack});
              ack=batch.events.filter(x=>x.id&&x.ver&&x.first).map(x=>[x.id,x.ver]);
              if(!ack.length)break;
            }
          }finally{this.syncing5=false}
        }
      }catch(e){
        if(token===this.qSeq&&host.isConnected){
          this.last5="";host.replaceChildren(elem("p","quiet","Verifieringen svarar inte. Försöker igen automatiskt."),button("Försök igen",()=>this.refresh5()));
        }
      }
    }
    show5(host,d){
      const s=d.stats, mode=this.mode5||"queue";
      const head=elem("div","line"),dates=elem("select");
      dates.setAttribute("aria-label","Dag för verifiering");
      dates.add(new Option("Idag",""));
      for(const day of new Set([d.day,...d.available]))dates.add(new Option(day,day));
      dates.value=this.day5||"";
      dates.onchange=()=>{this.day5=dates.value;this.offset5=0;this.refresh5()};
      head.append(elem("strong","heading","Verifiering"),dates);
      const tiles=elem("div","groups"),pct=(a,b)=>b?Math.round(a*1000/b)/10+" %":"–";
      const tile=(label,value,note)=>{
        const el=elem("div","group");
        el.append(elem("small","",label),elem("div","heading",value),elem("small","",note));tiles.append(el);
      };
      tile("Passager",s.total,s.inbound+" in · "+s.outbound+" ut");
      tile("Nummer hittat",pct(s.lpr+s.extra,s.total),s.lpr+" Frigate · "+s.extra+" extra med AI");
      tile("Rätt regnummer",pct(s.matched,s.sampled),s.matched+" av "+s.sampled+" granskade förslag");
      tile("Rätt riktning",pct(s.direction_ok,s.direction_n),s.direction_ok+" av "+s.direction_n+" kontrollerade");
      const more=elem("details"),check=button("Kör självtest",async()=>{
        check.disabled=true;
        try{
          const r=await this.ask5("check5");
          const ok=JSON.stringify(r.results)===JSON.stringify(["auto","conflict","wait","wait","auto"]);
          this.test5=ok?"5 av 5 godkända · isolerat självtest":"Fel i självtestet";
        }catch(e){this.test5="Självtestet svarade inte"}
        check.disabled=false;answer.textContent=this.test5;
      }),answer=elem("span","quiet",this.test5||"");
      more.open=!!this.more5;
      more.ontoggle=()=>{if(more.isConnected)this.more5=more.open};
      more.append(elem("summary","quiet",d.day+" · "+s.observations+" observationer · "+d.backlog+" väntar på analys"),
        elem("p","quiet",s.automatic+" automatiskt verifierade · "+s.conflict+" ursprungliga konflikter · "+s.reviewed+" manuella referenser · "+s.rejected+" avvisade · "+s.skipped+" ej bedömbara"),
        elem("p","quiet","Frigate "+pct(s.lpr,s.total)+" · "+(s.total-s.lpr-s.extra)+" utan nummer · tid till resultat "+(s.latency==null?"–":s.latency+" s")+" i snitt."),
        elem("p","quiet","Passager räknas vid tydlig zonföljd, exklusive avvisade. Nummer hittat inkluderar förslag. Rätt regnummer jämför första förslaget med din manuella kontroll. Granska även stickprov för ett mer rättvisande resultat."),
        elem("p","quiet","LPR-gräns "+Math.round(d.minimum*100)+" % · Regelversion "+d.policy_rev+" · "+d.witnesses+" extra kameror · "+d.pending+" väntar på lokal kvittens · v"+d.version),
        check,answer);
      const tabs=elem("div","qTabs");
      for(const [k,name] of [["queue","Granska "+s.waiting],["sample","Stickprov"],["reviewed","Granskade"],["all","Alla"]]){
        const b=button(name,()=>{this.mode5=k;this.offset5=0;this.refresh5()});
        b.setAttribute("aria-pressed",String(k===mode));tabs.append(b);
      }
      host.replaceChildren(head,tiles,more,tabs);
      if(!d.count)host.append(elem("div","quiet",mode==="queue"?"Inga observationer att granska.":"Inga poster i det här urvalet."));
      for(const row of d.rows){
        const line=elem("div","qRow"),left=elem("div"),ref=row.review;
        const number=ref?.num||row.manual_edit?.num||row.prediction||"Okänd skylt";
        left.append(elem("strong","plate",number),elem("span","badge",states5[row.status]),
          elem("small","",row.time+" · "+(directions5[row.dir]||"Okänd")+(row.reasons.length?" · "+row.reasons.join(" · "):"")));
        line.append(left,button("Granska",()=>this.judge5(row)));host.append(line);
      }
      if(d.count>6){
        const page=elem("div","line"),step=(delta)=>{this.offset5=d.offset+delta;this.refresh5()};
        const prev=button("Föregående",()=>step(-6)),next=button("Nästa",()=>step(6));
        prev.disabled=d.offset===0;next.disabled=d.offset+6>=d.count;
        page.append(prev,elem("small","",(d.offset+1)+"–"+(d.offset+d.rows.length)+" av "+d.count),next);host.append(page);
      }
    }
    judge5(row){
      if(this.editor?.open)return;
      const dlg=elem("dialog","edit"),body=elem("div","body"),hdr=elem("header","line");
      this.editor=dlg;dlg.onclose=()=>{dlg.remove();if(this.editor===dlg)this.editor=null};
      hdr.append(elem("strong","heading","Granska passage · "+row.time),button("Stäng ×",()=>dlg.close()));
      const details=elem("div","group"), v=row.vehicle||{};
      details.append(elem("strong","",states5[row.status]+" · version "+row.ver),
        elem("div","notice",row.reasons.join(" · ")||"Skylt och riktning godkända av systemet"),
        elem("div","","Frigate · "+(Object.entries(row.plates).map(([p,c])=>p+(c?" ("+Math.round(c*100)+" %)":" (poäng saknas)")).join(", ")||"Inget nummer")),
        elem("div","notice","Ollama · "+(row.ocr.join(", ")||"Ingen läsning")),
        elem("small","",row.camera+" · "+(row.seq.join(" → ")||"Inga zoner")+" · "+directions5[row.dir]),
        elem("small","",row.witness.length?"Bekräftad av "+row.witness.join(", "):"Ingen ytterligare kamerabekräftelse"));
      const clip=button("Visa klipp och analysbilder",()=>this.open({id:row.id,test:false,time:row.time,make:v.fabrikat||"Okänd",model:v.modell||"Okänd",color:v.farg||"",num:row.prediction,dir:directions5[row.dir],status:states5[row.status],desc:v.beskrivning||""}));
      const form=elem("div","fields"),num=elem("input"),dir=elem("select"),apply=elem("input");
      num.value=row.review?.num||row.manual_edit?.num||row.prediction||"";num.maxLength=24;num.placeholder="ABC123";
      num.oninput=()=>{num.value=num.value.toUpperCase()};
      for(const [k,label] of Object.entries(directions5))dir.add(new Option(label,k));
      dir.value=row.review?.direction||row.dir;apply.type="checkbox";
      const toggle=()=>{apply.disabled=dir.value==="unknown";if(apply.disabled)apply.checked=false};
      dir.onchange=toggle;toggle();
      for(const [name,node] of [["Rätt regnummer",num],["Faktisk riktning",dir]]){
        const e=elem("label","",name);e.append(node);form.append(e);
      }
      const box=elem("label","quiet"," Uppdatera platsen vid passagetiden. En senare flytt gäller fortfarande.");
      box.prepend(apply);
      const msg=elem("div","notice"),tools=elem("div","tools");
      msg.setAttribute("role","status");
      const submit=async action=>{
        if(action==="manual"&&!/^[A-ZÄÖÜ0-9]{3,10}$/.test(num.value.toUpperCase().replace(/[ -]/g,""))){msg.textContent="Ange ett giltigt regnummer.";return}
        for(const b of tools.children)b.disabled=true;
        try{
          const res=await this.ask5("judge",{id:row.id,ver:row.ver,action,num:num.value,direction:dir.value,apply:apply.checked,actor:this.h.user.name||"HA"});
          if(!res.saved){msg.textContent=res.error||"Kunde inte spara.";return}
          dlg.close();window.dispatchEvent(new Event("mm-workshop-positions"));
        }catch(e){msg.textContent="Uteblivet svar. Kontrollera posten innan du försöker igen."}
        finally{for(const b of tools.children)b.disabled=false}
      };
      tools.append(button("Bekräfta uppgifter",()=>submit("manual"),"save"),button("Ej bedömbar",()=>submit("skip")),button("Ingen passage / dubblett",()=>submit("reject")));
      body.append(details,clip,elem("p","quiet","Jämför med klippet. Första förslaget var "+(row.first.prediction||"okänt")+". En bekräftelse används som facit i statistiken."),form,box,msg,tools);
      if(row.review)body.append(elem("small","","Senast granskad av "+row.review.actor+" · "+new Date(row.review.at*1000).toLocaleString("sv-SE")));
      dlg.append(hdr,body);this.shadowRoot.append(dlg);dlg.showModal();
    }
    places(root,res){
      const body=elem("div","body"),grid=elem("div","groups");body.append(grid);
      const time=t=>new Date(t*1000).toLocaleString("sv-SE",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:this.h.config.time_zone});
      for(const [side,label] of [["yard","Gård"],["shop","Verkstad"]]){
        const rows=res.active.filter(x=>x.side===side);
        const box=elem("div","group");box.append(elem("div","loc",label+" · "+rows.length));
        if(!rows.length)box.append(elem("div","quiet","Ingen känd bil"));
        for(const row of rows){
          const line=elem("div","row");line.append(button(row.num+" ✎",()=>this.change(row)),elem("small","",time(row.ts)+(row.manual?" · manuellt":"")+(row.old?" · kontrollera":"")));box.append(line);
        }
        grid.append(box);
      }
      if(res.review_count){
        const detail=elem("details");detail.append(elem("summary","",res.review_count+" osäkra eller äldre observationer"));
        for(const r of res.review)detail.append(button((r.conflict?"Motstridiga nummer":r.num||"Okänd bil")+" · "+time(r.ts)+" · "+({shop:"In",yard:"Ut"}[r.side]||"Oklar riktning")+" ✎",()=>this.change(r)));
        body.append(detail);
      }
      body.append(button("+ Lägg till fordon",()=>this.change()),elem("div","quiet","Senast kända plats. Bilen står kvar tills den flyttas eller markeras som lämnad. Kontrollera efter "+res.review_hours+" h. Markera manuellt när fordonet lämnat området."));
      root.replaceChildren(body);
    }
    async change(r=null){
      if(this.editor?.open)return;
      const dlg=elem('dialog','edit'),body=elem('div','body'),hdr=elem('header','line');
      this.editor=dlg;
      hdr.append(elem('strong','heading',!r?'Lägg till fordon':r.test?'Korrigera självtest':'Korrigera fordon'),button('Stäng ×',()=>dlg.close()));
      dlg.append(hdr,body);this.shadowRoot.append(dlg);dlg.onclose=()=>{dlg.remove();if(this.editor===dlg)this.editor=null};
      dlg.showModal();
      body.append(elem('div','quiet','Hämtar aktuell placering …'));
      const args={id:r?.id||'',test:!!r?.test};
      let state={num:'',side:''};
      const places={shop:'Verkstad',yard:'Gård',gone:'Lämnat området',past:'Tidigare passage',unknown:'Osäker'};
      try{if(r)state=await get(this.h,this.cfg.revision,'form',args,45000)}catch(e){state={error:waitMessage}}
      if(!dlg.open)return;
      if(state.error){body.textContent=state.error;return}
      body.replaceChildren();
      if(r?.test)body.append(elem('p','badge','Självtest · påverkar inte verkliga placeringar'));
      if(r)body.append(elem('p','quiet','Ursprungligt nummer '+(state.original||'saknas')+' · '+(places[state.side]||'Ingen känd placering')));
      const fields=elem('div','fields'),num=elem('input'),side=elem('select');
      for(const [name,input] of [['Regnummer',num],['Placering',side]]){
        const label=elem('label','',name);input.setAttribute('aria-label',name);label.append(input);fields.append(label);
      }
      num.maxLength=24;num.value=state.num;num.placeholder="ABC123";num.autocomplete='off';
      num.oninput=()=>{num.value=num.value.toUpperCase()};
      if(r)side.add(new Option('Oförändrad',''));
      else side.add(new Option('Välj plats',''));
      for(const k of (r?['shop','yard','gone']:['shop','yard']))side.add(new Option(places[k],k));
      const warning=elem('p','quiet',r?'En vald plats gäller från nu. Ändringen sparas lokalt och skickas inte till portstyrning eller kundärenden.':'Använd för bilar som redan står på plats.');
      const status=elem('div','notice');status.setAttribute('role','status');
      let confirmMove='';
      const submit=button('Spara',async()=>{
        const value=num.value.toUpperCase().replace(/[ -]/g,'');
        if(!/^[A-ZÄÖÜ0-9]{3,10}$/.test(value)){status.textContent='Ange 3–10 bokstäver och siffror.';return}
        if(!r&&!side.value){status.textContent='Välj plats.';return}
        submit.disabled=true;status.textContent='Sparar …';
        try{
          const reply=await get(this.h,this.cfg.revision,r?'correct':'enroll',{...args,previous:state.num,rev:state.rev,stamp:state.stamp,num:value,side:side.value,actor:this.h.user.name||'HA',confirm_move:confirmMove},45000);
          if(!reply.saved){
            confirmMove=reply.confirm||'';submit.textContent=confirmMove?'Bekräfta flytt':'Spara';
            status.textContent=reply.error||'Ingen ändring sparad.';return;
          }
          window.dispatchEvent(new Event('mm-workshop-positions'));
          body.replaceChildren(elem('strong','notice','Sparat · '+value+(side.value?' · '+places[side.value]:'')),elem('p','quiet',r?.test?'Endast självtestet ändrades.':'Fordonslistan uppdateras.'),button('Klar',()=>dlg.close()));
        }catch(e){status.textContent='Svaret uteblev. Kontrollera listan innan du försöker igen.'}
        finally{submit.disabled=false}
      },'save');
      fields.oninput=()=>{confirmMove='';submit.textContent='Spara'};
      body.append(fields,warning,status,submit);
      if(state.history?.length){
        const h=elem('details');h.append(elem('summary','notice','Senaste ändringar'));
        for(const [t,a,oldN,newN,oldZ,newZ] of state.history)h.append(elem('p','quiet',new Date(t*1000).toLocaleString('sv-SE')+' · '+a+' · '+(oldN||'—')+' → '+newN+' · '+(places[oldZ]||'—')+' → '+(places[newZ]||'—')));
        body.append(h);
      }
    }
    open(r){
      if(!/^[0-9.]+-[a-zA-Z0-9]+$/.test(r.id))return;
      this.dialog?.close();
      const dlg=elem("dialog");this.dialog=dlg;
      const hdr=elem("header","line"), left=elem("div"),right=elem("div"),two=elem("div","two");
      hdr.append(elem("strong","heading",title(r)+" · "+r.time),button("Stäng ×",()=>dlg.close()));
      const viewer=elem("div"), player=elem("div","notice","Hämtar videosekvens från Frigate …");
      viewer.append(player);
      const links=elem("div","tools"),id=encodeURIComponent(r.id);
      links.append(link("Hela klippet i Frigate ↗",this.cfg.web+"/api/events/"+id+"/clip.mp4"),link("Ögonblicksbild ↗",this.cfg.web+"/api/events/"+id+"/snapshot.jpg"));
      left.append(viewer,links,elem("strong","",[r.num,r.status,r.dir,r.test?"Självtest":""].filter(Boolean).join(" · ")),elem("div","notice",r.desc));
      right.append(elem("strong","heading","Ollamas bildunderlag"));
      const notice=elem("div","notice","Hämtar bilder …"),gallery=elem("div","gallery");right.append(notice,gallery);
      two.append(left,right);dlg.append(hdr,two);
      this.shadowRoot.append(dlg);dlg.showModal();
      let url="",v=null;
      dlg.onclose=()=>{if(v)v.pause();if(url)URL.revokeObjectURL(url);dlg.remove()};
      const args={id:r.id,test:!!r.test};
      const show=(item)=>{
        if(v)v.pause();
        viewer.replaceChildren(image(item.data,item.kind));
        viewer.firstChild.className="big";
        viewer.append(button("← Till videon",()=>viewer.replaceChildren(player)),elem("small","",item.kind+" · +"+item.sec+" s"));
      };
      get(this.h,this.cfg.revision,"video",args,65000).then(res=>{
        if(!dlg.open)return;
        if(!res.video)throw Error();
        const raw=Uint8Array.from(atob(res.video),c=>c.charCodeAt(0));
        url=URL.createObjectURL(new Blob([raw],{type:"video/mp4"}));
        v=elem("video");v.controls=true;v.muted=true;v.playsInline=true;v.src=url;
        v.onerror=()=>player.replaceChildren(elem("div","","Videon kunde inte spelas här. Öppna Frigate nedan."));
        player.replaceChildren(v,elem("small","","Förhandsvisning · upp till 12 s från händelsens början · utan ljud"));
      }).catch(()=>{player.textContent="Förhandsvisning saknas. Prova originallänken om klippet finns kvar."});
      get(this.h,this.cfg.revision,"frames",args,85000).then(res=>{
        if(!dlg.open)return;
        if(!res.frames?.length){notice.textContent="Inget bildunderlag finns kvar för den här analysen.";return}
        notice.textContent=res.original?"Sparade originalbilder från analysen. Klicka för att förstora.":"Äldre självtest. Bilderna har återskapats från klippet och kan skilja sig från originalen.";
        for(const item of res.frames){
          const pic=button("",()=>show(item),"pic");
          pic.append(image(item.data,item.kind),elem("small","",item.kind+" +"+item.sec+" s"));gallery.append(pic);
        }
      }).catch(()=>{notice.textContent=waitMessage});
    }
  }
  const topic="mechmind/live/workshop/v1/";
  class Workshop extends HTMLElement {
    constructor(){
      super(); this.attachShadow({mode:"open"}); this.generation=0; this.cards=[]; this.off=[];
    }
    connectedCallback(){this.start()}
    set hass(h){
      this.h=h;
      this.start();
      for(const c of this.cards)c.hass=h;
    }
    disconnectedCallback(){this.stop();this.started=false}
    stop(){
      this.generation++;
      clearTimeout(this.timer);
      for(const off of this.off)off();
      this.off=[];this.cards=[];
    }
    async start(){
      if(!this.isConnected||!this.h||this.started)return;
      this.started=true;
      const n=this.generation;
      try{
        const r=await this.h.callWS({type:"mechmind_live/workshop",action:"read"});
        if(this.generation!==n)return;
        this.fields=r.fields;
        this.render(!this.fields.name);
      }catch(e){this.shadowRoot.textContent="Kan inte öppna verkstadspanelen. Kontrollera administratörsbehörigheten."}
    }
    render(edit){
      this.stop();
      const f=this.fields, main=elem("main"), nav=elem("nav"), title=elem("div");
      const css=elem("style","",styles+`
        :host{display:block;height:100%;overflow:auto;background:var(--primary-background-color);color:var(--primary-text-color)}
        main{max-width:1090px;margin:auto;padding:16px 16px 60px} nav,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
        nav{margin-bottom:20px}nav>div{flex:1;min-width:145px} h2,h3,p{margin:5px 0 10px}p,small{line-height:1.55}
        fieldset,section{background:var(--card-background-color);border:1px solid var(--divider-color);padding:16px;margin:12px 0;border-radius:14px;min-width:0}
        legend{font-weight:600;padding:0 6px}label{display:grid;gap:6px;min-width:0;font-size:14px}
        input:not([type=checkbox]){width:100%;box-sizing:border-box;color:var(--primary-text-color);background:var(--primary-background-color);border:1px solid var(--divider-color);border-radius:8px;font:inherit;padding:11px}
        .grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr))}
        button{min-height:40px;padding:8px 14px}button.primary{background:var(--primary-color);color:var(--text-primary-color,#fff)}
        .check{display:flex;align-items:center;font-weight:600}input[type=checkbox]{width:21px;height:21px}
        mm-workshop-card{display:block;margin:10px 0} [hidden]{display:none!important} .warn{color:var(--error-color)}.muted{color:var(--secondary-text-color)}
      `);
      this.shadowRoot.replaceChildren(css,main);
      const menu=elem("ha-menu-button");menu.hass=this.h;
      title.append(elem("small","muted","MECHMIND LIVE  /  0.7.0"),elem("h2","",edit?"Konfigurera verkstad":f.name));
      nav.append(menu,title);
      if(!edit || f.name)nav.append(button(edit?"Visa fordon":"Inställningar",()=>this.render(!edit)));
      main.append(nav);
      if(!edit){this.monitor(main);return}
      main.append(elem("p","muted","En port, två zoner och en lokal logg. Ange era egna värden. Lösenord anges separat vid driftsättning."));
      const form=elem("form"), controls={};
      const group=(heading,hint)=>{
        const set=elem("fieldset"), grid=elem("div","grid");
        set.append(elem("legend","",heading),elem("p","muted",hint),grid);
        form.append(set);return grid;
      };
      const add=(box,key,label,hint="",min,max,initial="")=>{
        const lab=elem("label","",label),input=elem("input");
        input.name=key;input.placeholder=hint;input.required=!["focus","witnesses"].includes(key);input.autocomplete="off";
        if(min!==undefined){input.type="number";input.min=min;input.max=max}
        input.value=f[key]??initial;controls[key]=input;
        lab.append(input);box.append(lab);return input;
      };
      let g=group("1 · Kamera och riktning","Använd Frigates ID för kameran och två åtskilda zoner. Yttre → inre betyder in i verkstaden. Omvänd ordning betyder ut på gården.");
      add(g,"name","Anläggning");add(g,"camera","Kamera-ID");add(g,"outside","Yttre zon");add(g,"inside","Inre zon");
      add(g,"width","Detekteringens bredd (px)","",128,16384);add(g,"height","Detekteringens höjd (px)","",96,16384);
      add(g,"min_score","Startvärde för LPR (%)","",1,100,"85");
      const witness=add(g,"witnesses","Andra LPR-kameror (valfritt)","Kamera-ID:n med kommatecken");
      witness.value=(f.witnesses||[]).join(", ");
      const motion=elem("select"),lab=elem("label","","Rörelse vid inkörning");
      motion.name="motion_in";
      for(const [text,value] of [["Endast zoner",""],["Vänster till höger","left_to_right"],["Höger till vänster","right_to_left"]])motion.add(new Option(text,value));
      motion.value=f.motion_in||"";lab.append(motion);g.append(lab);
      g=group("2 · Lokala anslutningar","Ange adresser med http eller https och eventuell port. Använd privata IPv4-adresser eller lokala namn. Ange inga sökvägar. MQTT använder TCP på ett isolerat nät.");
      add(g,"api","Frigate internt","http://värd:port");add(g,"web","Frigate för webbläsaren","https://värd:port");add(g,"network","Frigates Docker-nät");
      add(g,"broker","MQTT-värd","Utan protokoll");add(g,"port","MQTT-port","",1,65535,"1883");add(g,"prefix","Frigates MQTT-prefix","Se Frigates inställningar");
      g=group("3 · Tid och historik","Efter den valda tiden visas en påminnelse. Bekräftade platser ligger kvar även när äldre loggposter rensas. Tidszonen hämtas från Home Assistant.");
      add(g,"hours","Startvärde för påminnelse (timmar)","",1,8760);add(g,"days","Logg och ändringshistorik (dygn)","",1,365);
      const toggle=elem("label","check","Använd lokal bildanalys med Ollama"), ai=elem("input");
      ai.type="checkbox";ai.checked=!!f.ai;toggle.prepend(ai);form.append(toggle);
      g=group("4 · Bildanalys","Bildserier skickas till den lokala modellen. Den föreslår märke, modell, färg, riktning och skylt. Förslagen styr inga portar. Ange 0 för att avstå från bildarkiv.");
      add(g,"ollama","Ollama internt","http://värd:port");add(g,"model","Installerad bildmodell","Namn inklusive tagg");add(g,"frames","Bildarkiv (dygn)","Högst loggtiden",0,365,"0");
      add(g,"focus","Extra observationsönskemål (valfritt)","Exempelvis synliga företagslogotyper").maxLength=240;
      const update=()=>{g.parentNode.hidden=g.parentNode.disabled=!ai.checked};
      ai.onchange=update;update();
      const save=elem("button","primary","Spara och skapa installationsfil"),info=elem("p"),result=elem("section");
      save.type="submit";result.hidden=true;info.setAttribute("role","status");
      form.oninput=()=>{result.hidden=true;info.textContent=""};
      form.append(save,info);main.append(form,result);
      form.onsubmit=async ev=>{
        ev.preventDefault();save.disabled=true;info.textContent="Kontrollerar fälten …";
        const fields=Object.fromEntries(new FormData(form));fields.ai=ai.checked;
        try{
          const r=await this.h.callWS({type:"mechmind_live/workshop",action:"save",fields});
          this.fields=r.fields;info.textContent="Sparat lokalt i Home Assistant.";info.className="";
          const download=button("Hämta compose.yaml",()=>{
            const a=document.createElement("a");
            a.href=URL.createObjectURL(new Blob([r.stack],{type:"text/yaml"}));a.download="compose.yaml";
            result.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
          },"primary");
          result.replaceChildren(elem("h3","","Driftsätt workern"),elem("p","","Filen innehåller era lokala värden. Dela endast den tomma integrationen med andra företag."),
            elem("p","","Öppna filen i en Docker Compose-stack på Frigates server. Ange MM_MQTT_USER och MM_MQTT_PASSWORD som miljövariabler där. Uppdatera samma stack när ni ändrar värdena."),
            download,button("Öppna fordonsloggen",()=>this.render(false)));
          result.hidden=false;result.scrollIntoView({block:"nearest"});
        }catch(e){info.className="warn";info.textContent=e.message||"Profilen kunde inte sparas."}
        finally{save.disabled=false}
      };
    }
    async monitor(main){
      const n=this.generation;
      let connected=false, matched=false;
      const state=elem("p","muted","Ansluter till lokal worker …"),bar=elem("div","actions"),paging=elem("div","actions");
      const publish=(path,payload)=>this.h.callService("mqtt","publish",{topic:topic+path,payload,qos:0,retain:false})
        .catch(()=>{state.textContent="Kunde inte skicka kommandot. Kontrollera MQTT."});
      bar.append(state,button("Uppdatera",()=>publish("log/set/refresh","press")));
      bar.append(button("Testa senaste bilklippet",()=>{if(!connected||!matched){state.textContent="Kontrollera att rätt profil är i drift.";return}publish("test/request","last_car");state.textContent="Test begärt. Kräver ett sparat bilklipp."}));
      main.append(bar,elem("h3","","Senast kända plats"));
      for(const mode of ["places","filters","log"]){
        if(mode==="filters")main.append(elem("h3","","Fordonslogg"));
        const c=elem("mm-workshop-card");c.setConfig({mode,web:this.fields.web,revision:this.fields.revision});this.cards.push(c);c.hass=this.h;main.append(c);
      }
      paging.append(button("Föregående",()=>publish("log/set/prev","press")),button("Nästa",()=>publish("log/set/next","press")));
      main.append(paging);
      try{
        for(const path of ["status","log/matches"]){
          const off=await this.h.connection.subscribeMessage(msg=>{
            if(n!==this.generation)return;
            if(path==="status"){
              connected=msg.payload==="online";
              if(!connected)matched=false;
              state.textContent=connected?(matched?"Ansluten · "+this.fields.camera:"Kontrollerar installerad profil …"):"Workern är frånkopplad";
              for(const c of this.cards){c.online=connected&&matched?"on":"off";c.paint()}
            }else{
              const a=JSON.parse(msg.payload);
              matched=!!a.revision&&a.revision===this.fields.revision;
              if(!matched)state.textContent="Den sparade profilen skiljer sig från workerns. Uppdatera stacken med er senaste fil.";
              else if(connected)state.textContent="Ansluten · "+this.fields.camera;
              for(const c of this.cards){
                c.online=connected&&matched?"on":"off";
                c.result=matched?{state:String(a.total),attributes:a}:null;c.paint();
              }
            }
          },{type:"mqtt/subscribe",topic:topic+path,qos:1});
          if(n!==this.generation){off();return}
          this.off.push(off);
        }
        this.timer=setTimeout(()=>publish("log/set/refresh","press"),1200);
      }catch(e){state.textContent="Kan inte läsa MQTT. Kontrollera behörighet och anslutning."}
    }
  }
  if(!customElements.get("mm-workshop-card"))customElements.define("mm-workshop-card",Card);
  if(!customElements.get("mechmind-workshop"))customElements.define("mechmind-workshop",Workshop);
})();

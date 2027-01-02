(() => {
const M=globalThis.MechMindI18n8||{t:k=>k,html:k=>k,label:k=>k,date:String,number:String};const T=M.t;
/* MechMind Live, local admin card. No user data or secrets in this module. */
(() => {
  const base="mechmind/live/workshop/v1/media";
  const elem=(tag,cls="",text="")=>{
    const e=document.createElement(tag); e.className=cls; e.textContent=text; return e;
  };
  const button=(txt,fn,cls="")=>{const b=elem("button",cls,txt);b.type="button";b.onclick=fn;return b};
  // A positive receipt confirms transport only. No read-back is implied.
  const deliveryLabel=a=>{
    const key=({accepted:a.update?'v121updated':'v12accepted',queued:a.update?'v121pending':'v121queued',
      attempt:a.update?'v121editing':'v121sending',error:a.update?'v121failedEdit':'v12error',
      unknown:'v121unknown',expired:'v121expired',review10:'v12review10',ai12:'v12ai12',
      duplicate:'v12duplicate',local:'v12local',own:'v12own'})[a.state];
    return T(key||'app'+a.state);
  };
  const receipt=(a,id,card)=>{
    const more=elem('details','receipt121');
    const when=a.state==='accepted'&&(a.received||a.sent);
    const heading=[card?'MechMind App':'',deliveryLabel(a),when?M.date(when):'',
      !card&&['in','out'].includes(a.direction)&&a.state!=='eligible'?T(a.direction):''].filter(Boolean).join(' · ');
    const tag=elem('summary','badge',heading);
    tag.title=T('v121details');
    tag.style.borderInlineStart='4px solid '+(({accepted:'#219653',review10:'#d97706',ai12:'#318ce7',
      error:'#d54040',unknown:'#d54040',attempt:'#ca8a04',queued:'#ca8a04',own:'#318ce7'})[a.state]||'#888');
    more.append(tag);
    const body=elem('div','quiet');
    const field=(k,v)=>body.append(elem('small','',T(k)+' · '+v));
    field('v121id',id);
    if(a.sent)field('appLast',M.date(a.sent));
    if(a.attempts&&a.complete)field('v121attempts',M.number(a.attempts));
    if(a.code)field('v121reply','HTTP '+a.code+(a.received?' · '+M.date(a.received):''));
    more.append(body);
    return more;
  };
  const link=(text,href)=>{const a=elem("a","",text);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a};
  const image=(s,alt)=>{const i=elem("img");i.alt=alt;i.src="data:image/jpeg;base64,"+s;return i};
  const title=r=>[!r.make||["unknown","Okänd"].includes(r.make)?T("vehicle"):r.make,["unknown","Okänd"].includes(r.model)?"":r.model].filter(Boolean).join(" ")+" · "+M.label(r.color);
  const waitMessage=()=>T("noResponse");
  async function get(h,revision,op,body={},timeout=18000) {
    if(!h?.user?.is_admin)throw Error(T("admin"));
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
  const states5=()=>({auto:T("verified"),wait:T("prelim"),conflict:T("mismatch"),seen:T("observed"),manual:T("manual"),reject:T("reject"),skip:T("skip")});
  const directions5=()=>({in:T("in"),out:T("out"),unknown:T("unclear")});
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
  .receipt121{display:inline-block;max-width:100%;vertical-align:middle;overflow-wrap:anywhere}
  .receipt121 summary.badge{cursor:pointer;display:list-item;list-style-position:inside;text-align:start}
  .receipt121[open]{display:block}.receipt121 .quiet{padding:5px 8px;line-height:1.55}
  .fields label.hide14{display:flex;flex-direction:row;align-items:center;gap:8px;cursor:pointer;font-size:13px;color:var(--primary-text-color);align-self:end;min-height:39px}
  .fields label.hide14 input{width:18px;height:18px;flex-shrink:0;accent-color:#078573}
  .party14{display:flex;align-items:center;gap:4px 14px;flex-wrap:wrap;font-size:13px;border-inline-start:3px solid #129e8a;background:#129e8a12;border-radius:4px;padding:5px 8px;margin:6px 0}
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
  // Names are fetched through the admin-only, non-retained directory reply.
  // Cache per HA user and worker generation, never in the log sensor or browser storage.
  let cached14;
  function directory14(h,stamp){
    if(!h?.user?.is_admin || !stamp)return Promise.reject(Error('offline'));
    const key=h.user.id+'-'+stamp;
    if(cached14?.key===key)return cached14.task;
    const task=(async()=>{
      const rows=new Map();
      for(let offset=0;offset<500;){
        const result=await h.callWS({type:'mechmind_live/rules',action:'read',
          example:{diagnostic:'registry13',scope:'fleet',offset}});
        if(result.stamp14!==stamp||!Array.isArray(result.rows))throw Error('changed');
        rows.business16=result.business16||"";for(const row of result.rows)rows.set(row.plate,row);
        offset+=result.rows.length;
        if(offset>=result.total)return rows;
        if(!result.rows.length)throw Error('incomplete');
      }
      throw Error('overflow');
    })();
    cached14={key,task};
    task.catch(()=>{if(cached14?.task===task)cached14=undefined});
    return task;
  }
  const categories14=['supplier','courier','mechanic','private','friend','company','house','loan','delivery','other','unset'];
  function showParty14(h,stamp,row,box){
    const plate=String(row.num||'').replace(/[ -]/g,'').toUpperCase();
    box.className='party14';
    box.textContent=T('loading');
    directory14(h,stamp).then(entries=>{
      if(!box.isConnected)return;
      const data=entries.get(plate);
      if(!data)throw Error('missing');
      box.replaceChildren(elem('strong','',data.category==='house'&&entries.business16?entries.business16+' · '+T('r13house'):T('r13'+data.category)));
      for(const field of ['owner','driver']){
        if(data[field])box.append(elem('span','',T('r13'+field)+' · '+data[field]));
      }
      if(!data.owner&&!data.driver)box.append(elem('span','',T('p14noNames')));
      box.title=T('p14hint');
    }).catch(()=>{if(box.isConnected)box.replaceChildren(button(T('reload'),()=>showParty14(h,stamp,row,box)))});
  }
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
            a.append(e('b',[t('level'+row.level),row.reason==='history'?T('w26history'):t(row.reason),M.date(row.start,true)].join(' · ')));
            a.append(e('div',[t(row.kind),row.camera,row.trail.join(' → '),row.duration+' s',t(row.presence)].join(' · ')));
            a.append(e('small',['Ollama',t(row.ai),row.images?row.images+' × '+t(row.action):'',t('review')].filter(Boolean).join(' · ')));
            if(row.history26?.length){
              const hist=e('details'),u=k=>T('w26'+k),summary=row.summary26;
              hist.append(e('summary',u('title')+' · '+row.history26.length+'/3 · '+u(summary.pattern)));
              if(summary.gap)hist.append(e('small',u('gap')));
              for(const part of row.history26){
                hist.append(e('small',[M.date(part.start,true),part.zone,(part.end-part.start)+' s',
                  part.error?t(part.error):t(part.action)+' · '+T('w25'+part.travel)].join(' · ')))
              }
              a.append(hist)
            }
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
  class Card extends HTMLElement {
    constructor(){super();this.attachShadow({mode:"open"});this.seq=0;this.qSeq=0}
    setConfig(cfg){this.cfg=cfg;this.paint()}
    getCardSize(){return this.cfg?.mode==="places"?3:7}
    connectedCallback(){this.key="";this.paint()}
    disconnectedCallback(){this.editor?.close();this.detach?.();clearTimeout(this.delayed);this.seq++;clearInterval(this.clock);this.clock=null;this.dialog?.close()}
    set hass(h){M.configure?.(h);this.h=h;this.paint()}
    paint(){
      if(!this.isConnected||!this.h||!this.cfg)return;
      const h=this.h,s=this.result,online=this.online;
      const places=this.cfg.mode==="places",rows=s?.attributes?.rows||[];
      const filters=this.cfg.mode==="filters";
      const key=JSON.stringify([M.lang,h.user?.is_admin,places,online,places?null:filters?[s?.attributes?.choices,s?.attributes?.filters]:[s?.state,s?.attributes?.page,s?.attributes?.filters?.stamp14,rows]]);
      if(this.key===key)return;
      if(this.editor?.open){
        this.editor.onclose=()=>{this.editor.remove();this.editor=null;this.key="";this.paint()};
        return;
      }
      if(this.dialog?.open && h.user?.is_admin && online==='on')return;
      this.key=key;this.dialog?.close();const n=++this.seq;
      this.detach?.();clearInterval(this.clock);this.clock=null;
      const root=elem("ha-card");this.shadowRoot.replaceChildren(elem("style","",styles),root);
      if(!h.user?.is_admin){root.append(elem("div","body",T("admin")));return}
      if(online!=="on"){root.append(elem("div","body",T("loading")));return}
      if(filters){clearTimeout(this.delayed);this.filters(root,s?.attributes);return}
      if(places){
        const pane=elem("div");
        this.qHost=elem("div","quality",T("loading"));
        root.replaceChildren(pane,this.qHost);
        let pending=false;
        const refresh=async()=>{
          if(pending||document.hidden&&root.dataset.loaded)return;
          pending=true;
          try{
            const res=await get(this.h,this.cfg.revision,"places",{},30000);if(n!==this.seq)return;
            if(!res.active)throw Error();
            this.places(pane,res);this.refresh5();root.dataset.loaded="1";
          }catch(e){if(n===this.seq)pane.replaceChildren(elem("div","body",waitMessage()))}
          finally{pending=false}
        };
        const forced=()=>{root.dataset.loaded="";refresh()};
        window.addEventListener("mm-workshop-positions",forced);
        this.detach=()=>window.removeEventListener("mm-workshop-positions",forced);
        pane.append(elem("div","body",T("loading")));queueMicrotask(()=>{if(n===this.seq)refresh()});this.clock=setInterval(refresh,20000);return;
      }
      const top=elem("div","body line");
      top.append(elem("strong","",s?.state==="1"?T("match"):(s?.state||0)+" "+T("hits")),elem("small","",T("page")+" "+(s?.attributes?.page||1)+" "+T("of")+" "+(s?.attributes?.pages||1)));
      const summary=s?.attributes?.stats11;
      if(summary?.checked)top.append(elem('small','',T('v11total')+' · '+summary.verified+'/'+summary.checked));
      root.append(top);
      const watch=elem('details','body'),title24=elem('summary','',T('w24log')+' · '+T('w24test'));
      title24.style.cssText='cursor:pointer;color:var(--primary-color);font-weight:500';
      const log24=elem('mechmind-watch-log24');
      watch.append(title24,log24);root.append(watch);
      watch.ontoggle=async()=>{
        this.showWatch24=watch.open;
        if(!watch.open)return;
        log24.h=this.h;
        log24.base=this.cfg.web;
        log24.show()
      };
      if(this.showWatch24)watch.open=true;
      if(!rows.length){root.append(elem("div","body",T("noMatches")));return}
      const targets=[];
      for(const row of rows){
        const entry=elem("div","entry"),info=elem("div","details");
        const open=()=>this.open(row), thumb=button(T("loading"),open,"thumb");
        thumb.setAttribute("aria-label",T("clip")+" "+title(row));
        info.append(elem("small","",[row.ts?M.date(row.ts):row.time,M.label(row.dir),row.test?T("test"):""].filter(Boolean).join(" · ")),elem("div","heading",title(row)));
        if(row.num)info.append(elem("span","plate",row.num));
        info.append(elem("span","badge",M.label(row.status)),elem("div","desc",row.desc));
        if(row.motion23 && row.motion23!==row.grade10)info.append(elem("small","",T('f23')+' · '+T('res10_'+row.motion23)));
        if(row.door10)info.append(elem("small","",[row.door10,T('res10_'+row.grade10),row.support10,row.opened10?T('opened10'):'',row.prev10?T(row.prev10):''].filter(Boolean).join(" · ")));
        if(row.own){
          info.append(elem("span","badge",T("gBadge")));
          if(s?.attributes?.filters?.stamp14){
            const party=elem('div');info.append(party);
            showParty14(h,s.attributes.filters.stamp14,row,party);
          }
        }
        if(row.manual&&(row.test||row.original!==row.num))info.append(elem("small","",T("manualNumber")+" · "+T("original")+" "+(row.original||T("noneRead"))+(row.test&&row.assigned?" · "+T("test")+" "+({yard:T("yard"),shop:T("shop"),gone:T("gone")}[row.assigned]||"—"):"")));
        info.append(elem('div','quiet',this.by11(row)));
        if(row.profile122?.length)info.append(elem('small','',T('v122manual')+' · '+row.profile122.map(k=>T(k)).join(', ')));
        if(!row.test && row.app12){
          const a=row.app12, state=a.state;
          const group=elem('div','');
          group.append(receipt(a,row.id,true));
          if(state==='review10'&&this.h.user?.is_admin){
            const more=button(T('review'),async()=>{
              more.disabled=true;
              try{
                const reply=await this.h.callWS({type:'mechmind_live/rules',action:'read',example:{diagnostic:'review12',id:row.id}});
                if(!reply.row||reply.row.id!==row.id)throw Error();
                this.judge5({...reply.row,time:M.date(row.ts)});
              }catch{more.textContent=T('offline')}
              finally{more.disabled=false}
            });
            more.style.marginInlineStart='8px';
            group.append(more);
          }
          info.append(group);
        }
        if(row.authors11?.recovered)info.append(elem('small','badge',T('v11recovered')));
        const m=row.media11;
        if(m?.state && m.state!=='unknown')info.append(elem('div','quiet',T('v11'+m.state)+' · '+M.date(m.at,true)));
        const diag86=row.source86;
        if(diag86){
          const x=[T(diag86.state+"86")];
          if(diag86.code==="404"&&diag86.state!=="noEvent")x.push(T("missingThumb86"));
          if(diag86.state!=="hasClip"){
            if(diag86.had&&!m?.checks?.length)x.push(T("had86"));
            else if(["flagAtEnd","noClipAtEnd"].includes(diag86.initial))x.push(T(diag86.initial+"86"));
            if(["segment","noSegment"].includes(diag86.span))x.push(T(diag86.span+"86"));
          }
          const hint=elem("small","quiet",x.join(" · "));hint.title="Frigate · "+M.date(diag86.at);hint.style.display="block";info.append(hint);
        }
        const edit=button(T("correct"),()=>this.change(row));edit.setAttribute("aria-label",T("correct")+" "+title(row));info.append(edit);
        const again=button(M.lang==='sv'?'Analysera igen':'Reanalyse',()=>this.reanalyse28(row));
        again.style.marginLeft='8px';info.append(again);
        entry.append(thumb,info);root.append(entry);targets.push([row,thumb]);
      }
      get(h,this.cfg.revision,"thumbs",{rows:rows.map(r=>({id:r.id,test:!!r.test}))},35000).catch(()=>({})).then(pics=>{
        if(n!==this.seq)return;
        for(const [row,b] of targets){
          const k=row.id+(row.test?".test":".live"),pic=pics.keys?.[k]||pics[row.id],src=pics.sources?.[k];
          const origin={analysis:"gAnalysis",preview:"gPreview",snapshot:"gShot"}[src];
          if(pic)b.replaceChildren(image(pic,title(row)),elem("span","play","▶ "+T(origin||"show")));
          else b.textContent=T("show");
        }
      });
    }
    filters(root,attr){
      const o=attr?.choices,f=attr?.filters;
      if(!o||!f){root.append(elem('div','body',T("loading")));return}
      const box=elem('div','body'),fields=elem('div','fields'),bar=elem('div','line');
      const controls={};
      const status=elem('span','quiet',f.legacy?T("filterAll"):T("globalFilter"));
      const submit=async(key)=>{
        clearTimeout(this.delayed);
        const vals={};
        for(const [k,e] of Object.entries(controls))vals[k]=k==='hide14'?e.checked:e.value;
        if(['hideOwn','testsOnly'].includes(vals.view)){
          if(key==='view'){vals.owner14=vals.driver14=vals.role14='';vals.hide14=false}
          else if(vals.role14||vals.owner14||vals.driver14||key==='hide14')vals.view='all';
        }
        if(key==='make')vals.model='';
        if(key==='make'||key==='model')vals.color='';
        const clean=key==='reset';
        try{
          await this.h.callService("mqtt","publish",{topic:"mechmind/live/workshop/v1/log/set/"+(clean?"reset":"facets"),payload:clean?"press":JSON.stringify(vals),qos:1,retain:false});
        }catch(e){status.textContent=T("error")}
      };
      for(const [key,name,all] of [['make',T("make"),T("allMakes")],['model',T("model"),T("allModels")],['color',T("color"),T("allColors")],['num',T("plate")],['view',T("show")],['sort',T("sort")]]){
        const label=elem('label','',name);
        const c=elem(key==='num'?'input':'select');
        c.setAttribute('aria-label',name);
        if(key==='num'){
          c.placeholder=T("numberHint");c.maxLength=24;c.autocomplete='off';
          c.oninput=()=>{c.value=c.value.toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g,'').slice(0,10);clearTimeout(this.delayed);this.delayed=setTimeout(()=>submit(key),650)};
          c.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit(key)}};
        }else{
          if(all)c.add(new Option(all,''));
          for(const v of o[key])c.add(new Option(["color","view","sort"].includes(key)||v==="unknown"?M.label(v):v,v));
          c.onchange=()=>submit(key);
        }
        c.value=f[key]||'';controls[key]=c;label.append(c);fields.append(label);
      }
      if(f.stamp14){
        const pick=(key,title)=>{
          const label=elem('label','',T(title)),select=elem('select');
          select.setAttribute('aria-label',T(title));select.add(new Option(T('all'),''));
          select.onchange=()=>submit(key);
          controls[key]=select;label.append(select);fields.append(label);return select;
        };
        const category=pick('role14','p14role');
        category.add(new Option(T('p14deliveries'),'deliveries'));
        for(const k of categories14)category.add(new Option(T('r13'+k),k));
        category.value=f.role14||'';
        for(const k of ['owner','driver']){
          const id=k+'14',c=pick(id,'r13'+k);
          c.disabled=true;
          if(f[id]){c.add(new Option(T('loading'),f[id]));c.value=f[id]}
        }
        const label=elem('label','hide14'),hide=elem('input');
        hide.type='checkbox';hide.checked=!!f.hide14;controls.hide14=hide;
        label.append(hide,elem('span','',T('p14hide')));fields.append(label);
        category.onchange=()=>{if(category.value==='mechanic')hide.checked=false;submit('role14')};
        hide.onchange=()=>{if(hide.checked&&category.value==='mechanic')category.value='';submit('hide14')};
        directory14(this.h,f.stamp14).then(rows=>{
          if(!fields.isConnected)return;
          if(rows.business16)category.querySelector('option[value="house"]').textContent=rows.business16+' · '+T('r13house');
          for(const k of ['owner','driver']){
            const id=k+'14',c=controls[id],names=new Map();
            for(const r of rows.values())if(r[id]&&r[k])names.set(r[id],r[k]);
            c.replaceChildren(new Option(T('all'),''));
            for(const [v,name] of [...names].sort((a,b)=>a[1].localeCompare(b[1],M.lang)))c.add(new Option(name,v));
            c.value=f[id]||'';c.disabled=!names.size;
            if(!names.size)c.title=T('p14noNames');
          }
        }).catch(()=>{
          if(fields.isConnected)status.replaceChildren(button(T('reload'),()=>{this.key='';this.paint()}));
        });
        box.append(elem('small','',T('p14hint')));
      }
      bar.append(status,button(T("clear"),()=>submit('reset')));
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
          this.last5="";host.replaceChildren(elem("p","quiet",T("offline")),button(T("retry"),()=>this.refresh5()));
        }
      }
    }
    show5(host,d){
      const s=d.stats, mode=this.mode5||"queue";
      const head=elem("div","line"),dates=elem("select");
      dates.setAttribute("aria-label",T("verify"));
      dates.add(new Option(T("today"),""));
      for(const day of new Set([d.day,...d.available]))dates.add(new Option(new Intl.DateTimeFormat(M.lang,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(day+"T12:00:00Z")),day));
      dates.value=this.day5||"";
      dates.onchange=()=>{this.day5=dates.value;this.offset5=0;this.refresh5()};
      head.append(elem("strong","heading",T("verify")),dates);
      const tiles=elem("div","groups"),pct=(a,b)=>b?M.number(Math.round(a*1000/b)/10)+" %":"–";
      const tile=(label,value,note)=>{
        const el=elem("div","group");
        el.append(elem("small","",label),elem("div","heading",value),elem("small","",note));tiles.append(el);
      };
      tile(T("crossings"),s.total,s.inbound+" "+T("in")+" · "+s.outbound+" "+T("out"));
      tile(T("found"),pct(s.lpr+s.extra,s.total),s.lpr+" Frigate · "+s.extra+" "+T("moreAI"));
      tile(T("rightPlate"),pct(s.matched,s.sampled),s.matched+" "+T("of")+" "+s.sampled+" "+T("proposals"));
      tile(T("rightDir"),pct(s.direction_ok,s.direction_n),s.direction_ok+" "+T("of")+" "+s.direction_n+" "+T("checked"));
      const more=elem("details"),check=button(T("startTest"),async()=>{
        check.disabled=true;
        try{
          const r=await this.ask5("check5");
          const ok=JSON.stringify(r.results)===JSON.stringify(["auto","conflict","wait","wait","auto"]);
          this.test5=ok?T("testSuccess"):T("testFailed");
        }catch(e){this.test5=T("testFailed")}
        check.disabled=false;answer.textContent=this.test5;
      }),answer=elem("span","quiet",this.test5||"");
      more.open=!!this.more5;
      more.ontoggle=()=>{if(more.isConnected)this.more5=more.open};
      more.append(elem("summary","quiet",d.day+" · "+s.observations+" "+T("observations")+" · "+d.backlog+" "+T("queued")),
        elem("p","quiet",s.automatic+" "+T("approved")+" · "+s.conflict+" "+T("conflicts")+" · "+s.reviewed+" "+T("manualRef")+" · "+s.rejected+" "+T("rejected")+" · "+s.skipped+" "+T("inconclusive")),
        elem("p","quiet","Frigate "+pct(s.lpr,s.total)+" · "+(s.total-s.lpr-s.extra)+" "+T("noNum")+" · ⏱ "+(s.latency==null?"–":s.latency+" s")+""),
        elem("p","quiet",T("verifyHelp")),
        elem("p","quiet",T("threshold")+" "+Math.round(d.minimum*100)+" % · "+T("version")+" "+d.policy_rev+" · "+d.witnesses+" "+T("cameras")+" · "+d.pending+" "+T("pendingLocal")+" · v"+d.version),
        check,answer);
      const tabs=elem("div","qTabs");
      for(const [k,name] of [["queue",T("review")+" "+s.waiting],["sample",T("sample")],["reviewed",T("reviewed")],["all",T("all")]]){
        const b=button(name,()=>{this.mode5=k;this.offset5=0;this.refresh5()});
        b.setAttribute("aria-pressed",String(k===mode));tabs.append(b);
      }
      host.replaceChildren(head,tiles,more,tabs);
      if(!d.count)host.append(elem("div","quiet",mode==="queue"?T("noChecks"):T("noItems")));
      for(const row of d.rows){
        const actual19=row.direction86||row.review?.direction||row.dir;
        const line=elem("div","qRow"),left=elem("div"),ref=row.review;
        const number=ref?.num||row.manual_edit?.num||row.prediction||T("plateUnknown");
        left.append(elem("strong","plate",number),elem("span","badge",states5()[row.status]),
          elem("small","",row.time+" · "+(directions5()[actual19]||T("unknown"))+(actual19!==row.dir?" · "+T("p19old")+" "+directions5()[row.dir]:"")+(!ref&&row.reasons.length?" · "+row.reasons.map(M.label).join(" · "):"")));
        if(!ref&&row.levels19){
          const level=v=>T(v==='ok'?'verified':v==='conflict'?'mismatch':'prelim');
          left.append(elem('small','',T('plate')+' · '+level(row.levels19.plate)+'  /  '+T('direction')+' · '+level(row.levels19.direction)+(row.weak20?' · '+T('p20weak'):'')))
        }
        line.append(left,button(T("review"),()=>this.judge5(row)));host.append(line);
      }
      if(d.count>6){
        const page=elem("div","line"),step=(delta)=>{this.offset5=d.offset+delta;this.refresh5()};
        const prev=button(T("previous"),()=>step(-6)),next=button(T("next"),()=>step(6));
        prev.disabled=d.offset===0;next.disabled=d.offset+6>=d.count;
        page.append(prev,elem("small","",(d.offset+1)+"–"+(d.offset+d.rows.length)+" "+T("of")+" "+d.count),next);host.append(page);
      }
    }
    judge5(row){
      if(this.editor?.open)return;
      const dlg=elem("dialog","edit"),body=elem("div","body"),hdr=elem("header","line");
      this.editor=dlg;dlg.onclose=()=>{dlg.remove();if(this.editor===dlg)this.editor=null};
      hdr.append(elem("strong","heading",T("reviewCrossing")+" · "+row.time),button(T("close")+" ×",()=>dlg.close()));
      const details=elem("div","group"), v=row.vehicle||{};
      details.append(elem("strong","",states5()[row.status]+" · v"+row.ver),
        elem("div","notice",(row.review?T("p19old")+" · ":"")+(row.reasons.map(M.label).join(" · ")||T("verified"))),
        elem("div","","Frigate · "+(Object.entries(row.plates).map(([p,c])=>p+(c?" ("+Math.round(c*100)+" %)":" ("+T("low")+")")).join(", ")||T("unknown"))),
        elem("div","notice","Ollama · "+(row.ocr.join(", ")||T("noneRead"))),
        elem("small","",row.camera+" · "+(row.seq.join(" → ")||T("unknown"))+" · "+T("p19old")+" "+directions5()[row.dir]),
        elem("small","",row.witness.length?T("confirmedBy")+" "+row.witness.join(", "):T("noSupport")));
      if(row.levels19){
        const tags={plate:"plate",direction:"direction",vehicle:"p19car",description:"gEdit"};
        const labels={ok:"verified",conflict:"mismatch",wait:"prelim",missing:"p19missing",candidate:"p19candidate"};
        for(const [k,v] of Object.entries(row.levels19))details.append(elem("div","",T(tags[k])+" · "+T(labels[v])));
        const gate21=row.portal10||{};
        if(gate21.look21)details.append(elem('small','',T('b21')+' · '+T('b21'+gate21.look21)));
        if(gate21.motion23)details.append(elem('small','',T('f23')+' · '+T('res10_'+gate21.motion23)));
        for(const view of gate21.views23||[])details.append(elem('small','',[view.camera,T(view.direction),'Δ '+view.dt+' s'].join(' · ')));
        if(gate21.visual22)details.append(elem('small','',[T('z22sim'),T('res10_'+gate21.visual22),gate21.support,gate21.delta22!=null?'Δ '+gate21.delta22+' s':'',...(gate21.traits22||[]).map(M.label)].filter(Boolean).join(' · ')));
        if(gate21.side21)details.append(elem('small','',T('b21'+gate21.side21)+(gate21.delta21!=null?' · Δ '+gate21.delta21+' s':'')));
        if(row.portal10?.path19)details.append(elem("small","",T("p19path")+" · "+[...(row.portal10.zones20||row.portal10.path19)].join(" → ")))
      }
      const clip=button(T("clip"),()=>this.open({id:row.id,views23:row.portal10?.views23,test:false,time:row.time,make:v.make||v.fabrikat||T("unknown"),model:v.model||v.modell||T("unknown"),color:v.color||v.farg||"",num:row.prediction,dir:directions5()[row.direction86||row.review?.direction||row.dir],status:states5()[row.status],desc:v.description||v.beskrivning||""}));
      const form=elem("div","fields"),num=elem("input"),dir=elem("select"),apply=elem("input");
      num.value=row.review?.num||row.manual_edit?.num||row.prediction||"";num.maxLength=24;num.placeholder="ABC123";
      num.oninput=()=>{num.value=num.value.toUpperCase()};
      for(const [k,label] of Object.entries(directions5()))dir.add(new Option(label,k));
      dir.value=row.direction86||row.review?.direction||row.dir;apply.type="checkbox";
      const toggle=()=>{apply.disabled=dir.value==="unknown";if(apply.disabled)apply.checked=false};
      dir.onchange=toggle;toggle();
      for(const [name,node] of [[T("rightPlate"),num],[T("direction"),dir]]){
        const e=elem("label","",name);e.append(node);form.append(e);
      }
      const box=elem("label","quiet"," "+T("applyMove"));
      box.prepend(apply);
      const msg=elem("div","notice"),tools=elem("div","tools");
      msg.setAttribute("role","status");
      const submit=async action=>{
        if(action==="manual"&&!/^[A-ZÄÖÜ0-9]{3,10}$/.test(num.value.toUpperCase().replace(/[ -]/g,""))){msg.textContent=T("invalidNum");return}
        for(const b of tools.children)b.disabled=true;
        try{
          const res=await this.ask5("judge",{id:row.id,ver:row.ver,action,num:num.value,direction:dir.value,apply:apply.checked,actor:this.h.user.name||"HA"});
          if(!res.saved){msg.textContent=M.label(res.error)||T("error");return}
          dlg.close();window.dispatchEvent(new Event("mm-workshop-positions"));
        }catch(e){msg.textContent=T("offline")}
        finally{for(const b of tools.children)b.disabled=false}
      };
      tools.append(button(T("confirm"),()=>submit("manual"),"save"),button(T("skip"),()=>submit("skip")),button(T("notCrossing"),()=>submit("reject")));
      body.append(details,clip,elem("p","quiet",T("v12hint")),elem("p","quiet",T("initial")+" "+(row.first.prediction||T("unknown"))+" · "+T("checkRef")),form,box,msg,tools);
      if(row.review)body.append(elem("small","",T("reviewed")+" "+row.review.actor+" · "+M.date(row.review.at)));
      dlg.append(hdr,body);this.shadowRoot.append(dlg);dlg.showModal();
    }
    places(root,res){
      const body=elem("div","body"),grid=elem("div","groups");body.append(grid);
      const time=t=>M.date(t);
      for(const [side,label] of [["yard",T("yard")],["shop",T("shop")]]){
        const rows=res.active.filter(x=>x.side===side);
        const box=elem("div","group");box.append(elem("div","loc",label+" · "+rows.length));
        if(!rows.length)box.append(elem("div","quiet",T("noCar")));
        for(const row of rows){
          const line=elem("div","row");line.append(button(row.num+(row.lift10?" · "+row.lift10:"")+" ✎",()=>this.change(row)),elem("small","",time(row.ts)+(row.manual?" · "+T("manual"):"")+(row.old?" · "+T("review"):"")));box.append(line);
        }
        grid.append(box);
      }
      if(res.review_count){
        const detail=elem("details");detail.append(elem("summary","",res.review_count+" "+T("numberReview")));
        for(const r of res.review)detail.append(button((r.conflict?T("different"):r.num||T("unknown"))+" · "+time(r.ts)+" · "+({shop:T("in"),yard:T("out")}[r.side]||T("unclear"))+" ✎",()=>this.change(r)));
        body.append(detail);
      }
      body.append(button("+ "+T("addCar"),()=>this.change()),elem("div","quiet",T("positions")+" · "+T("remind")+" "+res.review_hours+" h · "+T("noYard")));
      root.replaceChildren(body);
    }
    async reanalyse28(r){
      if(this.editor?.open)return;
      const tr=(sv,en)=>M.lang==='sv'?sv:en;
      const dlg=elem('dialog','edit'),body=elem('div','body'),head=elem('header','line');
      const close=button(T('close')+' ×',()=>dlg.close());
      head.append(elem('strong','heading',tr('Analysera igen','Reanalyse')+' · '+title(r)),close);
      const note=elem('p','quiet',tr('Hämtar bilder från Frigate …','Fetching frames from Frigate …'));
      note.setAttribute('role','status');
      const current=elem('p','',r.desc||'—'),next=elem('p',''),facts=elem('p','quiet');
      const keep=button(tr('Behåll nuvarande','Keep current'),()=>dlg.close());
      const save=button(tr('Ersätt beskrivningen','Replace description'),()=>apply(),'primary');
      save.disabled=true;
      const bar=elem('div','line');bar.style.flexWrap='wrap';bar.append(keep,save);
      body.append(elem('small','quiet',M.date(r.ts)+' · '+(r.test?T('test'):T('historyLog'))),
        elem('h3','',tr('Nuvarande beskrivning','Current description')),current,
        elem('h3','',tr('Nytt förslag','New suggestion')),next,facts,note,
        elem('p','quiet',tr('Ändrar endast texten i fordonsloggen. Riktning, registreringsnummer och redan skickade uppgifter påverkas inte.',
          'Only the local log text changes. Direction, plate and previous deliveries stay unchanged.')),bar);
      dlg.append(head,body);this.shadowRoot.append(dlg);this.editor=dlg;
      dlg.onclose=()=>{dlg.remove();if(this.editor===dlg)this.editor=null;this.key='';this.paint()};
      dlg.showModal();
      let ticket='';
      const call=async action=>{
        const reply=await this.h.callWS({type:'mechmind_live/rules',action,example:{diagnostic:'reanalysis28',id:r.id,test:!!r.test,ticket}});
        if(reply.error)throw Error(reply.error);
        return reply
      };
      const failure=e=>{
        const msg={manual:tr('En manuell anteckning är skyddad.','Manual note protected.'),
          busy:tr('En annan analys pågår. Försök igen strax.','Another analysis is running. Please retry.'),
          stale:tr('Posten har ändrats. Öppna den igen.','Record changed. Reopen it.'),
          expired:tr('Förslaget har gått ut. Starta en ny analys.','Expired. Run again.'),
          disabled:tr('Lokal bildanalys är inte aktiverad.','Local analysis disabled.'),
          noMedia:tr('Klippet saknas eller kunde inte analyseras.','Clip unavailable or analysis failed.')};
        note.textContent=msg[e.message]||tr('Ingen bekräftelse från AI-tjänsten. Kontrollera loggen.','No confirmation. Check the log.');
        save.disabled=true
      };
      const apply=async()=>{
        save.disabled=keep.disabled=close.disabled=true;
        try{
          const reply=await call('save');if(!reply.saved)throw Error();
          note.textContent=tr('Beskrivningen har ersatts.','Description replaced.');
          keep.hidden=save.hidden=true
        }catch(e){failure(e)}finally{close.disabled=keep.disabled=false}
      };
      try{
        ticket=(await call('preview')).ticket;if(!ticket)throw Error();
        note.textContent=tr('Analyserar bildserien …','Analysing sequence …');
        for(let i=0;i<100&&dlg.open;i++){
          await new Promise(resolve=>setTimeout(resolve,1100));
          if(!dlg.open)return;
          const d=await call('read');if(d.busy)continue;
          if(!d.ready||!d.text)throw Error();
          next.textContent=d.text;
          facts.textContent=[d.model,d.frames+' '+tr('bilder','frames'),d.seconds+' s',d.evidence].join(' · ');
          const manual=['manual','edited'].includes(r.authors11?.description)&&!r.reanalysis28;
          save.disabled=manual||d.text===r.desc;
          note.textContent=manual?tr('Manuell text är skyddad.','Manual text protected.'):save.disabled?tr('Texten är oförändrad.','Text unchanged.'):tr('Granska förslaget innan du ersätter texten. Förslaget gäller i tio minuter.','Review before replacing. Expires in ten minutes.');
          return
        }
        throw Error('expired')
      }catch(e){failure(e)}
    }
    async change(r=null){
      if(this.editor?.open)return;
      const dlg=elem('dialog','edit'),body=elem('div','body'),hdr=elem('header','line');
      this.editor=dlg;
      hdr.append(elem('strong','heading',!r?T("addCar"):r.test?T("editTest"):T("editVehicle")),button(T("close")+" ×",()=>dlg.close()));
      dlg.append(hdr,body);this.shadowRoot.append(dlg);dlg.onclose=()=>{dlg.remove();if(this.editor===dlg)this.editor=null};
      dlg.showModal();
      body.append(elem('div','quiet',T("loading")));
      const args={id:r?.id||'',test:!!r?.test};
      let state={num:'',side:''};
      const places={shop:T("shop"),yard:T("yard"),gone:T("gone"),past:T("oldLog"),unknown:T("unsure")};
      try{if(r)state=await get(this.h,this.cfg.revision,'form',args,45000)}catch(e){state={error:waitMessage()}}
      if(!dlg.open)return;
      if(state.error){body.textContent=M.label(state.error);return}
      body.replaceChildren();
      if(r?.test)body.append(elem('p','badge',T("testEdit")));
      if(r)body.append(elem('p','quiet',T("prevNo")+" "+(state.original||T("missing"))+' · '+(places[state.side]||T("noResult"))));
      const fields=elem('div','fields'),num=elem('input'),side=elem('select');
      for(const [name,input] of [[T("plate"),num],[T("position"),side]]){
        const label=elem('label','',name);input.setAttribute('aria-label',name);label.append(input);fields.append(label);
      }
      num.maxLength=24;num.value=state.num;num.placeholder="ABC123";num.autocomplete='off';
      num.oninput=()=>{num.value=num.value.toUpperCase()};
      if(r)side.add(new Option(T("unmodified"),''));
      else side.add(new Option(T("pick"),''));
      for(const k of (r?['shop','yard','gone']:['shop','yard']))side.add(new Option(places[k],k));
      const warning=elem('p','quiet',r?T("localEdit"):T("withVisit"));
      const extra86={},direction86=elem('select'),note86=elem('textarea');
      if(state.ver86){
        const d=elem('label','',T('direction')),n=elem('label','',T('gEdit'));
        for(const [k,label] of Object.entries(directions5()))direction86.add(new Option(label,k));
        direction86.value=state.direction86;direction86.setAttribute('aria-label',T('direction'));
        note86.value=state.note86;note86.maxLength=99;note86.rows=3;note86.setAttribute('aria-label',T('gEdit'));
        note86.style.cssText='font:inherit;font-size:15px;color:var(--primary-text-color);background:var(--secondary-background-color);border:1px solid var(--divider-color);padding:9px;border-radius:7px;resize:vertical';
        n.style.gridColumn='1/-1';n.append(note86,elem('small','',T('gShort')));d.append(direction86);fields.append(d,n);
        warning.textContent=T(state.own86?'gNoSync':state.linked86?'gSync':'gLocalEdit');
      }


      let prefs122=null;
      if(state.profile122&&!r?.test){
        const group=elem('fieldset','fields'),entries={},saved=state.profile122.fields;
        group.style.cssText='grid-column:1/-1;border:1px solid var(--divider-color);border-radius:8px;min-width:0;margin:3px 0;padding:12px';
        group.append(elem('legend','',T('v122title')+' · '+state.num));
        const help=elem('small','',T('v122help'));help.style.gridColumn='1/-1';group.append(help);
        for(const k of ['make','model','color']){
          const label=elem('label','',T(k)),f=elem(k==='color'?'select':'input');
          entries[k]=f;f.setAttribute('aria-label',T(k));
          if(k==='color'){
            f.add(new Option(T('v122auto'),''));
            for(const c of 'grey silver red blue white black yellow green brown orange beige purple pink gold'.split(' '))f.add(new Option(T(c),c));
          }else{
            f.maxLength=48;f.autocomplete='off';f.placeholder=r[k]&&r[k]!=='unknown'?r[k]:T('v122auto');
          }
          f.value=saved[k]||'';label.append(f);group.append(label);
        }
        group.append(button(T('v122clear'),()=>{for(const f of Object.values(entries))f.value=''}));
        fields.append(group);
        const same=()=>num.value.toUpperCase().replace(/[ -]/g,'')===state.num.toUpperCase().replace(/[ -]/g,'');
        num.addEventListener('input',()=>{
          group.disabled=!same();help.textContent=T(same()?'v122help':'v122switch');
        });
        prefs122=()=>{
          if(!same())return {};
          const data=Object.fromEntries(Object.entries(entries).map(([k,f])=>[k,f.value.trim()]));
          if(Object.keys(entries).every(k=>(saved[k]||'')===data[k]))return {};
          return {profile122:data,profileRev:state.profile122.rev};
        };
      }
      const status=elem('div','notice');status.setAttribute('role','status');
      let confirmMove='';
      const submit=button(T("save"),async()=>{
        const value=num.value.toUpperCase().replace(/[ -]/g,'');
        if(!/^[A-ZÄÖÜ0-9]{3,10}$/.test(value)){status.textContent=T("invalidNum");return}
        if(!r&&!side.value){status.textContent=T("pick");return}
        submit.disabled=true;status.textContent=T("loading");
        try{
          if(state.ver86){
            extra86.ver86=state.ver86;
            if(state.direction86!==direction86.value)extra86.direction86=direction86.value;else delete extra86.direction86;
            if(state.note86!==note86.value)extra86.note86=note86.value;else delete extra86.note86;
          }
          const reply=await get(this.h,this.cfg.revision,r?'correct':'enroll',{...args,...extra86,...(prefs122?.()||{}),previous:state.num,rev:state.rev,stamp:state.stamp,num:value,side:side.value,actor:this.h.user.name||'HA',confirm_move:confirmMove},45000);
          if(!reply.saved){
            confirmMove=reply.confirm||'';submit.textContent=confirmMove?T("moveConfirm"):T("save");
            status.textContent=M.label(reply.error)||T("error");return;
          }
          window.dispatchEvent(new Event('mm-workshop-positions'));
          body.replaceChildren(elem('strong','notice',T("saved")+" · "+value+(side.value?' · '+places[side.value]:'')),elem('p','quiet',r?.test?T("testEdit"):T("saved")),button(T("done"),()=>dlg.close()));
        }catch(e){status.textContent=T("offline")}
        finally{submit.disabled=false}
      },'save');
      fields.oninput=()=>{confirmMove='';submit.textContent=T("save")};
      body.append(fields,warning,status,submit);
      if(state.history?.length){
        const h=elem('details');h.append(elem('summary','notice',T("historyLog")));
        for(const [t,a,oldN,newN,oldZ,newZ] of state.history)h.append(elem('p','quiet',M.date(t)+' · '+a+' · '+(oldN||'—')+' → '+newN+' · '+(places[oldZ]||'—')+' → '+(places[newZ]||'—')));
        body.append(h);
      }
    }
    by11(row){
      const a=row.authors11||{};
      const src=k=>({ollama:'Ollama',frigate:'Frigate',manual:T('v11manual'),edited:'Ollama → '+T('v11manual'),none:'—'})[k]||T('v11origin');
      return T('v11plate')+': '+src(a.number)+(a.confirmed?' + Ollama ✓':'')+'  ·  '+T('v11desc')+': '+src(a.description);
    }
    open(r){
      if(!/^[0-9.]+-[a-zA-Z0-9]+$/.test(r.id))return;
      this.dialog?.close();
      const dlg=elem("dialog");this.dialog=dlg;
      const hdr=elem("header","line"), left=elem("div"),right=elem("div"),two=elem("div","two");
      hdr.append(elem("strong","heading",title(r)+" · "+(r.ts?M.date(r.ts):r.time)),button(T("close")+" ×",()=>dlg.close()));
      const viewer=elem("div"), player=elem("div","notice",T("loading"));
      viewer.append(player);
      const links=elem("div","tools"),id=encodeURIComponent(r.id);
      const sideClips23=base=>{
        if(r.test)return;
        for(const view of r.views23||[]){
          if(!/^[0-9]{9,12}(?:[.][0-9]+)?-[a-zA-Z0-9]{3,30}$/.test(view.id))continue;
          const name=[T("f23clip"),view.camera,T(view.direction),'Δ '+view.dt+' s'].join(' · ');
          links.append(view.clip?link(name+" ↗",base+encodeURIComponent(view.id)+"/clip.mp4"):elem('small','',name+' · '+T('f23miss')))
        }
      };
      sideClips23(this.cfg.web+"/api/events/");
      links.append(link(T("fullVideo")+" ↗",this.cfg.web+"/api/events/"+id+"/clip.mp4"),link(T("snapshot")+" ↗",this.cfg.web+"/api/events/"+id+"/snapshot.jpg"));
      left.append(viewer,links,elem("strong","",[r.num,M.label(r.status),M.label(r.dir),r.test?T("test"):""].filter(Boolean).join(" · ")),elem("div","notice",r.desc));
      left.append(elem('div','notice',this.by11(r)));
      if(r.media11?.checks?.length){
        const audit=elem('div','notice');audit.append(elem('strong','',T('v11checks')));
        for(const [step,time,result] of r.media11.checks){
          const name=({analysis:'Ollama',play:T('v11play'),restart:'↻'})[step]||('+'+step+' s');
          audit.append(elem('div','',M.date(time,true)+' · '+name+' · '+T('v11'+result)));
        }
        left.append(audit);
      }
      if(this.h.user?.is_admin&&!r.test){
        const panel=elem('div','quality'),status=elem('div','notice',T('loading')),tools=elem('div','tools');
        panel.append(elem('strong','','MechMind App'),status,tools);left.append(panel);
        const load=async payload=>{
          if(load.busy||!dlg.open)return;
          load.busy=true;tools.replaceChildren();status.textContent=T('loading');
          try{
            const data=await this.h.callWS({type:'mechmind_live/rules',action:payload?'save':'read',example:{diagnostic:'send85',id:r.id,...payload}});
            if(!data.state)throw Error();
            status.replaceChildren(receipt(data,r.id,false));
            if(data.state==='eligible'&&r.num===data.plate){
              const sel=elem('select');sel.setAttribute('aria-label',T('gDir'));
              sel.add(new Option(T('gDir'),''));sel.add(new Option(T('in'),'in'));sel.add(new Option(T('out'),'out'));
              const send=button(T('gSend'),()=>{
                const direction=sel.value;if(!direction)return;
                status.textContent=T('gConfirm')+' '+data.plate+' · '+T(direction)+' · '+M.date(r.ts);
                tools.replaceChildren(button(T('gCancel'),()=>load()),button(T('gYes'),()=>load({approve:true,plate:data.plate,ver:data.ver,direction})));
              });
              send.disabled=true;sel.onchange=()=>{send.disabled=!sel.value};
              tools.append(sel,send)
            }
            if(['queued','attempt'].includes(data.state))setTimeout(()=>load(),4500);
          }catch{status.textContent=T("offline")}
          finally{load.busy=false;tools.append(button(T('auRefresh'),()=>load()))}
        };
        queueMicrotask(()=>load());
      }

      right.append(elem("strong","heading",T("aiPics")));
      const notice=elem("div","notice",T("loading")),gallery=elem("div","gallery");right.append(notice,gallery);
      two.append(left,right);dlg.append(hdr,two);
      this.shadowRoot.append(dlg);dlg.showModal();
      let url="",v=null;
      dlg.onclose=()=>{if(v)v.pause();if(url)URL.revokeObjectURL(url);dlg.remove();if(this.dialog===dlg){this.dialog=null;this.paint()}};
      const args={id:r.id,test:!!r.test};
      const show=(item)=>{
        if(v)v.pause();
        viewer.replaceChildren(image(item.data,item.kind));
        viewer.firstChild.className="big";
        viewer.append(button("← "+T("video"),()=>viewer.replaceChildren(player)),elem("small","",item.kind+" · +"+item.sec+" s"));
      };
      const stats84=elem("div","notice"),replay84=elem("div","notice"),output84=elem("div","notice"),pics84=elem("div","gallery");
      const source84=k=>({clip:T("evClip"),interval:T("evTime"),preview:T("evFrames"),archive:T("evArchive"),snapshot:T("snapshot"),unavailable:T("evNone")})[k]||"—";
      const field84=(k,v)=>elem("div","",k+" · "+v);
      const yes84=v=>v==null?"—":v?T("evYes"):T("evNo");
      function metrics84(d){
        stats84.replaceChildren(elem("strong","heading",T("evMedia")));
        if(!d){stats84.append(elem("div","",T("evLegacy")));return}
        stats84.append(field84(T("evSource"),source84(d.source)),
          field84(T("evTravel"),(d.pct??"—")+" % / "+(d.limit??"—")+" %"),
          field84("Frigate · position_changes",d.position_changes??"—"),
          field84(T("evVideo"),yes84(d.video)),field84(T("snapshot"),yes84(d.snapshot)),
          field84(T("evSent"),d.sent??0));
        if(d.gate){
          const g=d.gate;
          const source=g.src==='operator'?T('v11manual'):T('g'+g.src);
          const xy=Number.isFinite(g.x)&&Number.isFinite(g.y)?' · x '+g.x+' % / y '+g.y+' %':'';
          stats84.append(field84(T('gGate'),T(g.direction)+' · '+source+xy));
          if(g.continued)stats84.append(elem('div','',T('gContinued')));
        }
        if(d.error)stats84.append(field84(T("evProblem"),d.error==="no_media"?T("evNone"):d.error==="ai"?T("evModel"):T("aiOff")));
        for(const [k,v] of Object.entries(d))if(k.endsWith("_error"))stats84.append(field84(k.replace("_error",""),v));
        if(d.ocr?.length)stats84.append(field84("OCR",d.ocr.map(x=>x.plate==="unknown"?"—":x.plate).join(" · ")));
      }
      if(!r.test){
        left.append(stats84);
        const run84=async start=>{
          if(run84.busy)return;run84.busy=true;trial84.disabled=true;
          try{
            for(let attempt=0;attempt<80&&dlg.open;attempt++){
              const data=await this.h.callWS({type:"mechmind_live/rules",action:start&&attempt===0?"save":"read",example:{diagnostic:"preview84",id:r.id}});
              if(!dlg.open||data.status==="idle")return;
              if(data.status==="running"){output84.textContent=T("evRunning");await new Promise(fn=>setTimeout(fn,2000));continue}
              if(data.status!=="ready"){output84.textContent=T("evFailure")+" · "+(data.reason||data.status||"—");return}
              const v=data.vehicle;
              output84.replaceChildren(elem("strong","",data.model+" · "+data.count+" · "+source84(data.source)),
                elem("div","",[v.fabrikat,v.modell,v.farg,v.typ].map(M.label).join(" · ")),
                field84(T("evMotion"),M.label(data.motion)),elem("div","",v.beskrivning),
                field84("OCR",data.readings.map(x=>x.plate==="unknown"?"—":x.plate).join(" · ")));
              const frames=await get(this.h,this.cfg.revision,"replay84",args,30000);
              if(!dlg.open)return;
              pics84.replaceChildren();
              for(const [i,item] of (frames.frames||[]).entries()){
                const p=button("",()=>show(item),"pic");
                p.append(image(item.data,T("evFrames")),elem("small","",(i+1)+" · "+(data.readings[i]?.plate||"—")));
                pics84.append(p)
              }
              return
            }
            output84.textContent=waitMessage()
          }catch{if(!output84.childElementCount)output84.textContent=waitMessage()}
          finally{run84.busy=false;trial84.disabled=false}
        };
        const trial84=button(T("evTrial"),()=>run84(true));
        replay84.append(elem("strong","heading",T("evReplay")),elem("div","notice",T("evHelp")),trial84,output84,pics84);
        right.append(replay84);
        run84(false)
      }

      get(this.h,this.cfg.revision,"video",args,65000).then(res=>{
        if(!dlg.open)return;
        if(!res.video)throw Error();
        const raw=Uint8Array.from(atob(res.video),c=>c.charCodeAt(0));
        url=URL.createObjectURL(new Blob([raw],{type:"video/mp4"}));
        v=elem("video");v.controls=true;v.muted=true;v.playsInline=true;v.src=url;
        v.onerror=()=>player.replaceChildren(elem("div","",T("videoError")));
        player.replaceChildren(v,elem("small","",(res.source==='interval'?T('v11interval')+' · ':'')+T('previewVideo')));
      }).catch(()=>{player.textContent=T("videoError")});
      get(this.h,this.cfg.revision,"frames",args,85000).then(res=>{
        if(!dlg.open)return;
        if(!r.test)metrics84(res.media);
        if(!res.frames?.length){notice.textContent=T("noImages");return}
        notice.textContent=res.original?T("originalImages"):T("recreated");
        for(const item of res.frames){
          const pic=button("",()=>show(item),"pic");
          pic.append(image(item.data,item.kind),elem("small","",item.kind+" +"+item.sec+" s"));gallery.append(pic);
        }
      }).catch(()=>{notice.textContent=waitMessage()});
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
        this.render(this.hasAttribute("embedded")||!this.fields.name);
      }catch(e){this.shadowRoot.textContent=T("admin")}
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
      title.append(elem("small","muted","MECHMIND LIVE  /  0.27.0"),elem("h2","",edit?T("configure"):f.name));
      nav.append(menu,title);
      if(!edit || f.name)nav.append(button(edit?T("log"):T("settings"),()=>this.render(!edit)));
      main.append(nav);
      if(!edit){this.monitor(main);return}
      main.append(elem("p","muted",T("creds")));
      const form=elem("form"), controls={};
      const group=(heading,hint)=>{
        const set=elem("fieldset"), grid=elem("div","grid");
        set.append(elem("legend","",heading),elem("p","muted",hint),grid);
        form.append(set);return grid;
      };
      const add=(box,key,label,hint="",min,max,initial="")=>{
        const lab=elem("label","",label),input=elem("input");
        input.name=key;input.placeholder=hint;input.required=!["focus","witnesses","network"].includes(key);input.autocomplete="off";
        if(min!==undefined){input.type="number";input.min=min;input.max=max}
        input.value=f[key]??initial;controls[key]=input;
        lab.append(input);box.append(lab);return input;
      };
      let g=group(T("directionIn"),T("connectCamera"));
      add(g,"name",T("site"));add(g,"camera",T("cameraName"));add(g,"outside",T("outsideZone"));add(g,"inside",T("insideZone"));
      add(g,"width",T("width"),"",128,16384);add(g,"height",T("height"),"",96,16384);
      add(g,"min_score",T("threshold"),"",1,100,"85");
      const witness=add(g,"witnesses",T("cameras"),T("tagsHelp"));
      witness.value=(f.witnesses||[]).join(", ");
      const motion=elem("select"),lab=elem("label","",T("directionIn"));
      motion.name="motion_in";
      for(const [text,value] of [[T("onlyZones"),""],[T("left"),"left_to_right"],[T("right"),"right_to_left"]])motion.add(new Option(text,value));
      motion.value=f.motion_in||"";lab.append(motion);g.append(lab);
      const pick=(key,caption,entries)=>{
        const sel=elem("select"),label=elem("label","",T(caption));sel.name=key;
        for(const [v,k] of entries)sel.add(new Option(T(k),v));
        sel.value=f[key]||entries[0][0];label.append(sel);g.append(label);return sel;
      };
      const flag=(key,caption,initial=false)=>{
        const lab=elem("label","check",T(caption)),check=elem("input");
        check.type="checkbox";check.checked=f[key]??initial;lab.prepend(check);g.append(lab);return check;
      };
      pick("mode","passageMode",[["zones","onlyZones"],["gate","gateMode"]]);
      g=group(T("connections"),T("independent90"));
      add(g,"api","Frigate API","http://host:port");add(g,"web","Frigate URL","https://host:port");add(g,"network","Frigate · Docker network");
      add(g,"broker","MQTT host","host");add(g,"port","MQTT port","",1,65535,"1883");add(g,"prefix","Frigate MQTT","Frigate");
      const tls=flag("tls","mqttTls"),sync=flag("sync_app","appOpt");
      const mqtt=elem("a","","Home Assistant · MQTT ↗");mqtt.href="/config/integrations/integration/mqtt";mqtt.target="_blank";mqtt.rel="noopener";g.append(mqtt);
      g=group(T("store90"),T("storeHelp90"));
      const thumbs=flag("thumbnails","mini90",true);
      const storage=pick("storage","dest90",[["local","disk90"],["nas","nas90"]]);
      const mount=add(g,"mount",T("mount90"),"/mnt/…"),folder=add(g,"archive_name",T("folder90"));
      storage.onchange=()=>{for(const el of [mount,folder])el.parentNode.hidden=el.disabled=storage.value!=="nas"};
      storage.onchange();
      g=group(T("historyLog"),T("stay"));
      add(g,"hours",T("remind"),"",1,8760);add(g,"days",T("retention"),"",1,365);
      const toggle=elem("label","check",T("aiEnable")), ai=elem("input");
      ai.type="checkbox";ai.checked=!!f.ai;toggle.prepend(ai);form.append(toggle);
      g=group(T("analysis"),T("aiEnable"));
      add(g,"ollama","Ollama URL","http://host:port");add(g,"model",T("model"),"model:tag",undefined,undefined,"qwen3.8:27b");
      const activeModel=elem("p","quiet","Ollama · —");
      g.append(activeModel);
      this.h.callWS({type:"mechmind_live/rules",action:"read",example:{diagnostic:"studio25",mode:"catalog"}})
        .then(x=>{activeModel.textContent="Ollama · "+(x.model||"—")}).catch(()=>{});
      add(g,"frames",T("archive"),"≤ TTL",0,365,"0");
      add(g,"focus",T("focus"),"…").maxLength=240;
      const update=()=>{g.parentNode.hidden=g.parentNode.disabled=!ai.checked};
      ai.onchange=update;update();
      const save=elem("button","primary",T("generate")),info=elem("p"),result=elem("section");
      save.type="submit";result.hidden=true;info.setAttribute("role","status");
      form.oninput=()=>{result.hidden=true;info.textContent=""};
      const probe=button(T("probe90"),async ()=>{
        probe.disabled=true;info.textContent=T("loading");
        const read=diagnostic=>this.h.callWS({type:"mechmind_live/rules",action:"read",example:{diagnostic}});
        try{
          const app=await read("app9");
          if(!app.storage)throw Error();
          const prefix="MQTT ✓ · "+T("store90")+" "+T('disk_'+app.storage.status);
          info.textContent=prefix+" · "+T("loading");
          for(let i=0;i<10;i++){
            const {services:x}=await read("local8");
            if(!x)throw Error();
            if(!x.busy){activeModel.textContent="Ollama · "+(x.model||"—");info.textContent=prefix+" · Frigate "+(x.frigate?"✓":"×")+" · Ollama "+(!x.model?"—":x.model+" "+(x.vision?"✓":"×"));return}
            await new Promise(resolve=>setTimeout(resolve,2000));
          }
          info.textContent=prefix+" · "+T("pending90")
        }catch(e){info.textContent=T("offline")}finally{probe.disabled=false}
      });
      probe.type="button";
      form.append(save,probe,info);main.append(form,result);
      form.onsubmit=async ev=>{
        ev.preventDefault();save.disabled=true;info.textContent=T("loading");
        const fields=Object.fromEntries(new FormData(form));fields.ai=ai.checked;fields.storage=storage.value;fields.tls=tls.checked;fields.sync_app=sync.checked;fields.thumbnails=thumbs.checked;
        try{
          const r=await this.h.callWS({type:"mechmind_live/workshop",action:"save",fields});
          this.fields=r.fields;info.textContent=T("saved");info.className="";
          const download=button(T("download"),()=>{
            const a=document.createElement("a");
            a.href=URL.createObjectURL(new Blob([r.stack],{type:"text/yaml"}));a.download="compose.yaml";
            result.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
          },"primary");
          result.replaceChildren(elem("h3","",T("deploy")),elem("p","",T("private")+" "+T("redeploy90")),
            elem("p","",T("deployStep")+" · Docker Compose · MM_MQTT_USER + MM_MQTT_PASSWORD"),
            download,button(T("log"),()=>this.render(false)));
          result.hidden=false;result.scrollIntoView({block:"nearest"});
        }catch(e){info.className="warn";info.textContent=e.message||T("error")}
        finally{save.disabled=false}
      };
    }
    async monitor(main){
      const n=this.generation;
      let connected=false, matched=false;
      const state=elem("p","muted",T("loading")),bar=elem("div","actions"),paging=elem("div","actions");
      const publish=(path,payload)=>this.h.callService("mqtt","publish",{topic:topic+path,payload,qos:0,retain:false})
        .catch(()=>{state.textContent="Kunde inte skicka kommandot. Kontrollera MQTT."});
      bar.append(state,button(T("update"),()=>publish("log/set/refresh","press")));
      bar.append(button(T("testLast"),()=>{if(!connected||!matched){state.textContent=T("staleProfile");return}publish("test/request","last_car");state.textContent=T("test")}));
      main.append(bar,elem("h3","",T("positions")));
      for(const mode of ["places","filters","log"]){
        if(mode==="filters")main.append(elem("h3","",T("log")));
        const c=elem("mm-workshop-card");c.setConfig({mode,web:this.fields.web,revision:this.fields.revision});this.cards.push(c);c.hass=this.h;main.append(c);
      }
      paging.append(button(T("previous"),()=>publish("log/set/prev","press")),button(T("next"),()=>publish("log/set/next","press")));
      main.append(paging);
      try{
        for(const path of ["status","log/matches"]){
          const off=await this.h.connection.subscribeMessage(msg=>{
            if(n!==this.generation)return;
            if(path==="status"){
              connected=msg.payload==="online";
              if(!connected)matched=false;
              state.textContent=connected?(matched?T("online")+" · "+this.fields.camera:T("loading")):T("offline");
              for(const c of this.cards){c.online=connected&&matched?"on":"off";c.paint()}
            }else{
              const a=JSON.parse(msg.payload);
              matched=!!a.revision&&a.revision===this.fields.revision;
              if(!matched)state.textContent=T("staleProfile");
              else if(connected)state.textContent=T("online")+" · "+this.fields.camera;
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
      }catch(e){state.textContent=T("offline")}
    }
  }
  if(!customElements.get("mm-workshop-card"))customElements.define("mm-workshop-card",Card);
  if(!customElements.get("mechmind-workshop"))customElements.define("mechmind-workshop",Workshop);
})();

})();

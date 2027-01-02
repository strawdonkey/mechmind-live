// Run the workshop form against a minimal offline DOM and simulated HA responses.
const assert=require("node:assert/strict");
const registry=new Map();
global.customElements={get:k=>registry.get(k),define:(k,v)=>registry.set(k,v)};
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.isConnected=true}
  attachShadow(){return this.shadowRoot=new Element("shadow")}
  hasAttribute(k){return k==="embedded"}
  setAttribute(k,v){this[k]=v}
  add(node){this.append(node)}
  append(...nodes){for(const node of nodes){node.parentNode=this;this.children.push(node)}}
  prepend(node){node.parentNode=this;this.children.unshift(node)}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  scrollIntoView(){}
  *all(){yield this;for(const c of this.children)yield* c.all()}
}
global.HTMLElement=Element;
global.document={createElement:tag=>new Element(tag)};
global.Option=class extends Element {constructor(text,value){super("option");this.value=value}};
global.FormData=class {
  constructor(form){return Array.from(form.all()).filter(e=>e.name&&!e.disabled).map(e=>[e.name,e.value])}
};
require("../custom_components/mechmind_live/workshop.js");
(async()=>{
  const Workshop=registry.get("mechmind-workshop");
  const w=new Workshop();
  let fields;
  w.h={callWS:async req=>{
    if(req.action==="save"){fields=req.fields;return {fields,stack:"mock"}}
    if(req.example?.diagnostic==="app9")return {storage:{status:"ok"}};
    if(req.example?.diagnostic==="local8")return {services:{model:null,frigate:true}};
    return {fields:{name:"Demo",api:"http://video",web:"https://camera.local",broker:"mqtt"}};
  }};
  await w.start();
  const els=[...w.shadowRoot.all()];
  const input=name=>els.find(e=>e.name===name);
  assert(input("mount").disabled);
  input("storage").value="nas";input("storage").onchange();
  assert(!input("mount").disabled);
  input("mount").value="/mnt/demo";input("archive_name").value="demo";
  await els.find(e=>e.tag==="form").onsubmit({preventDefault(){}});
  assert.equal(fields.storage,"nas");
  assert.equal(fields.thumbnails,true);
  assert.equal(fields.sync_app,false);
  assert.equal(fields.api,"http://video");
  assert.equal(fields.mount,"/mnt/demo");
  assert.equal(fields.broker,"mqtt");
  assert(!("password" in fields));
  await els.find(e=>e.textContent==="probe90").onclick();
  assert.match(els.find(e=>e.role==="status").textContent,/MQTT ✓ .*disk_ok .*Frigate ✓/);
  console.log("Admin profile and diagnostics passed");
})().catch(err=>{console.error(err);process.exitCode=1});


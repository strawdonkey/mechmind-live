// Test the panel's form logic in Node without browser APIs or network.
const assert = require("node:assert/strict");
let Panel;
global.HTMLElement = class { attachShadow(){return {addEventListener(){}}} };
global.customElements = {get(){},define(tag,component){Panel=component}};
require("../custom_components/mechmind_live/editor.js");
const p=new Panel();
p.draw=()=>{};
p.open({layout:{locations:{},cameras:{},routes:[]}});
function put(type,data,id=""){
  const f=new FormData();
  for(const [k,v] of Object.entries(data))f.append(k,v);
  p.apply(type,id,f);
}
put("areas",{key:"hall",name:"Verkstad"});
for(const id of ["A","B"]){
  put("locations",{key:id,name:id,area:"hall",confirm:1});
  put("cameras",{key:"cam"+id,name:"<test>",tags:"port, inne",zone:"passage",place:id});
}
put("routes",{from:"A",to:"B",min:1,max:10,both:1});
assert.deepEqual(p.d.routes,[["A","B",1,10],["B","A",1,10]]);
assert.throws(()=>put("routes",{from:"A",to:"B",min:1,max:10}));
assert.throws(()=>put("routes",{from:"A",to:"A",min:1,max:10}));
put("simulation",{cam:"camA",zone:"passage",sec:1,plate:"tst001"});
put("cameras",{key:"renamed",name:"<test>",tags:"port",zone:"passage",place:"A"},"camA");
assert.deepEqual(p.d.simulation,[[1,"renamed","passage","TST001"]]);
assert.throws(()=>put("cameras",{key:"renamed",name:"",tags:"",zone:"new",place:"A"},"renamed"));
assert.match(p.board(),/marker-start/);
for(const t of Object.keys(p.d)){
  p.tab=t;
  assert.ok(!p.list().includes("<test>"));
}
console.log("Panel draft checks passed");

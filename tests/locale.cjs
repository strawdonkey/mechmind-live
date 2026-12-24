const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=path.join(__dirname,"../custom_components/mechmind_live");
global.customElements={get:()=>true};
global.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(root,"frontend/translations",url.split("/").pop().split("?")[0]),"utf8"))});
(async()=>{
 for(const lang of "sv en fr it nl de da nb fi".split(" ")){
   delete global.MechMindI18n8;
   delete require.cache[require.resolve(path.join(root,"bootstrap.js"))];
   require(path.join(root,"bootstrap.js"));
   const m=global.MechMindI18n8;
   await m.prepare({language:lang+"-XX",config:{time_zone:"UTC"}});
   assert.equal(m.lang,lang);
   assert.equal(m.resolve("no"),"nb");
   assert.equal(m.resolve("zz"),"en");
   assert.equal(m.label("Motstridiga nummer"),m.t("different"));
   assert.equal(m.label("Grå"),m.t("grey"));
   assert.equal(m.label("V → H"),m.t("left"));
   assert(m.date(1785695000).length>4);
   assert(m.t("settings")!=="settings");
 }
 console.log("9 locales passed");
})();

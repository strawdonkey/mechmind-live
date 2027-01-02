const fs = require('node:fs'), assert = require('node:assert/strict');
const script=fs.readFileSync('custom_components/mechmind_live/voice.js','utf8');
const block=script.slice(script.indexOf('  const hasTraffic='),script.indexOf('  function hint()'));
const route = new Function("txt","$",block+"; return route()");
for (const [value,want] of [
 ["Vad är en To-do?","ask"],["Hur många bilar kom in idag?","today"],
 ["Vad är en momentnyckel?","ask"],["Beställ däck och boka lyft två","suggest"],
 ["Lägg på to-do att följa upp dagens passager","suggest"]
]) {
 assert.equal(route({value},()=>({value:"auto"})),want);
 assert.equal(route({value},()=>({value:"ask"})),"ask");
}
console.log("Routing OK");

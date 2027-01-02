"""Language catalog and pre-0.8 record compatibility. No live services."""
from pathlib import Path
import json
import re
import time
import unittest

from test_workshop import ROOT, generate, load_worker

LANGS=set("en sv de fr it nl fi nb da".split())

def flatten(data, path=""):
    if isinstance(data, dict):
        for k,v in data.items():
            yield from flatten(v, path+"."+k)
    else:
        yield path,data

def unique(items):
    result=dict(items)
    if len(result)!=len(items):raise ValueError("Duplicate translation key")
    return result

class LanguageTests(unittest.TestCase):
    def test_all_catalogs(self):
        for folder in (ROOT/"translations",ROOT/"frontend"/"translations"):
            catalogs={p.stem:dict(flatten(json.loads(p.read_text(),object_pairs_hook=unique))) for p in folder.glob("*.json")}
            self.assertTrue(LANGS<=set(catalogs))
            base=catalogs['en']
            for code,entries in catalogs.items():
                self.assertEqual(entries.keys(),base.keys(),code)
                for k,v in entries.items():
                    self.assertTrue(isinstance(v,str) and v.strip(),(code,k))
                    self.assertEqual(sorted(re.findall(r'\{\w+\}',v)),sorted(re.findall(r'\{\w+\}',base[k])),(code,k))
                    self.assertFalse(re.search(r'https?://|192\.168\.|\b\d{3}\.\d+\.\d+\.\d+\b|Bearer\s+\S+',v),(code,k))
        for filename in ['editor.js','workshop.js','rules.js','bootstrap.js']:
            for key in re.findall(r'(?:\bT|M\.html|M\.t)\("([a-zA-Z0-9_]+)"', (ROOT/filename).read_text()):
                self.assertIn('.'+key,base,filename)

    def test_old_log_bytes_unchanged(self):
        w=load_worker(generate())
        w.index=w.Index(':memory:')
        w.locations=w.Places(':memory:')
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        ts=time.time()-60
        for n,(color,status) in enumerate([('Grå','Motstridiga nummer'),('Silver','Ollama-förslag')]):
            row=dict(id=str(n),ts=ts+n,make="Demo",model="A",color=color,status=status,kind="Personbil",
                     test=True,dir="V → H",num="ABC123",has_lpr=False,desc="Äldre originaltext")
            with w.index.db as db:
                db.execute("INSERT INTO events VALUES(?,?,?,?)",(str(n),1,ts+n,json.dumps(row,ensure_ascii=False)))
        def raw():return w.index.db.execute("SELECT id,ts,record FROM events ORDER BY id").fetchall()
        before=raw()
        for code in sorted(LANGS):
            p=w.locations.policies
            result=p.request(dict(action="save",rev=p.rev,rules=dict(p.current,description_language=code)))
            self.assertEqual(result["rules"]["description_language"],code)
            view=w.index.search()
            self.assertEqual([x["color"] for x in view["rows"]],["silver","grey"])
            self.assertEqual([x["status"] for x in view["rows"]],["aiOffer","different"])
            self.assertEqual(view["rows"][0]["desc"],"Äldre originaltext")
            self.assertEqual(view["rows"][1]["dir"],"left_to_right")
            w.index.sel["color"]="grey"
            self.assertEqual(w.index.search()["total"],1)
            w.index.reset()
            self.assertEqual(raw(),before)
        self.assertIn("error",p.request(dict(action="save",rev=p.rev,rules=dict(p.current,description_language="invented"))))

    def test_frontend_locales(self):
        import subprocess
        subprocess.run(["node", str(ROOT.parents[1] / "tests" / "locale.cjs")],check=True)

    def test_description_language(self):
        w=load_worker(generate(ai=True,frames="0",ollama="http://vision",model="demo"))
        w.locations=w.Places(":memory:")
        self.addCleanup(w.locations.db.close)
        w.images=lambda *args: ([(0,"mock")],[],"test")
        w.preserve=lambda *args:None
        w.call=lambda *args: {"models":[{"name":"demo"}]}
        prompts=[]
        def ask(prompt,imgs,keys):
            prompts.append(prompt)
            return {k:"unknown" for k in keys}
        w.ask=ask
        for lang in LANGS:
            p=w.locations.policies
            p.request(dict(action="save",rev=p.rev,rules=dict(p.current,description_language=lang)))
            row=w.analyse(dict(id="test",start_time=time.time()),dict(seq=[]),True)
            self.assertEqual(row["vehicle"]["description_language"],lang)
            self.assertIn(w.LANGUAGES[lang],prompts[-2])

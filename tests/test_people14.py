"""Log filters run before pagination, without exporting directory labels."""
import json
import time
import unittest
from test_workshop import load_worker,generate

class People(unittest.TestCase):
    def setUp(self):
        self.w=load_worker(generate(mode="gate",sync_app=True))
        self.start()

    def start(self):
        w=self.w
        w.locations=w.Places(':memory:')
        w.index=w.Index(':memory:')
        self.v=w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.out=[]
        class Sink:
            def publish(_,topic,data,*args):self.out.append((topic,data))
        self.c=Sink()
        for i,k in enumerate(['supplier','courier','mechanic','private','friend','delivery','company','unset']):
            result=w.registry13(self.v,dict(scope='fleet',operation='create',plate=f'TST{i:03}',rev=i,category=k,
                owner='Example Company' if i in (0,1) else '',driver='Example Driver' if i==2 else ''),True)
            self.assertTrue(result['saved'])
        for i in range(20):
            row=dict(test=False,id=str(1700000000+i)+'-sample',ts=time.time()-i,make='Demo',model='Sample',color='blue',
                     kind='car',status='auto',num=f'TST{i%10:03}',dir='in',has_lpr=True,desc='test')
            w.index.db.execute('INSERT INTO events VALUES(?,?,?,?)',(row['id'],0,row['ts'],json.dumps(row)))

    def select(self,**f):
        self.w.index.display(self.c,'facets',json.dumps(f))
        return json.loads(self.out[-1][1])

    def test_scopes(self):
        self.assertEqual(self.select(role14='deliveries')['total'],6)
        self.assertEqual(self.select(hide14=True)['total'],18)
        self.assertEqual(self.select(hide14=True,view='onlyOwn')['total'],14)
        self.assertEqual(self.select(hide14=True,view='hideOwn')['total'],4)
        self.assertEqual(self.select(role14='mechanic')['total'],2)
        self.assertEqual(self.select(role14='courier',num='TST001')['total'],2)
        self.assertEqual(self.select(role14='supplier',model='other')['total'],0)
        self.assertEqual(self.select(role14='private')['total'],2)
        self.assertEqual(self.select(role14='friend')['total'],2)
        self.assertEqual(self.select(role14='unset')['total'],2)
        self.w.index.display(self.c,'reset')
        self.assertEqual(self.w.index.search()['total'],20)

    def test_private(self):
        w=self.w
        entries=w.registry13(self.v,dict(scope='fleet'),False)['rows']
        self.assertEqual(self.select(owner14=entries[0]['owner14'])['total'],4)
        self.assertEqual(self.select(driver14=entries[2]['driver14'],role14='mechanic')['total'],2)
        self.assertEqual(self.select(driver14=entries[2]['driver14'],role14='supplier')['total'],0)
        rev=w.gate_config(self.v)['rev']
        before=w.directory14(self.v)['stamp']
        self.assertTrue(w.registry13(self.v,dict(scope='fleet',operation='edit',plate='TST002',previous='TST002',rev=rev,
            category='friend',owner='Updated Owner'),True)['saved'])
        self.assertNotEqual(before,w.directory14(self.v)['stamp'])
        self.assertEqual(self.select(role14='mechanic')['total'],0)
        self.assertEqual(self.select(role14='friend')['total'],4)
        for name in ['Example Driver','Example Company','Updated Owner']:
            self.assertNotIn(name,json.dumps(self.out))
        self.assertTrue(w.is_own(self.v,{},'TST002'))
        self.assertEqual(self.v.db.execute("SELECT COUNT(*) FROM app_delivery").fetchone()[0],0)

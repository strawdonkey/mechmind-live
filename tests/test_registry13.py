"""Registry edits must not change pass events or expose private fleet fields."""
import json
import unittest
from test_workshop import load_worker,generate

class Registry(unittest.TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate',sync_app=True))
        w.locations=w.Places(':memory:')
        self.v=w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)

    def call(self,op='',fleet=False,**kw):
        return self.w.registry13(self.v,dict(scope='fleet' if fleet else 'profiles',operation=op,**kw),bool(op))

    def test_profile_roundtrip(self):
        w=self.w
        self.assertTrue(self.call('create',plate=' tst-014 ',fields={'make':'Example'})['saved'])
        a=self.call(q='exam')['rows'][0]
        self.assertEqual(a['plate'],'TST014')
        self.assertEqual(w.profile122(self.v.db,'TST014')['fields'],a['fields'])
        self.assertIn('error',self.call('create',plate='TST014',fields={}))
        update=dict(previous='TST014',plate='TST015',fields={'model':'New'},rev=a['rev'])
        self.assertTrue(self.call('edit',**update)['saved'])
        self.assertIn('error',self.call('edit',**update))
        self.assertFalse(w.profile122(self.v.db,'TST014')['rev'])
        row=self.call()['rows'][0]
        self.assertEqual(row['fields'],{'model':'New'})
        args=dict(plate='TST015',previous='TST015',rev=row['rev'])
        self.assertIn('error',self.call('delete',**args))
        self.assertTrue(self.call('delete',confirm=True,**args)['saved'])
        self.assertEqual(self.call()['total'],0)
        self.assertFalse(w.gate_config(self.v)['own'])
        self.assertEqual(self.v.db.execute('SELECT COUNT(*) FROM app_delivery').fetchone()[0],0)

    def test_legacy_and_private_records(self):
        w=self.w
        gate=w.gate_request(self.v,dict(w.gate_config(self.v),own=['TST023']),True)
        a=self.call(fleet=True)['rows'][0]
        self.assertEqual(a['category'],'unset')
        p=dict(plate='TST023',previous='TST023',rev=a['rev'])
        self.assertTrue(self.call('edit',True,category='delivery',owner='Example AB',driver='Sample',**p)['saved'])
        self.assertIn('error',self.call('delete',True,confirm=True,**p))
        self.assertTrue(w.is_own(self.v,{},'TST023'))
        self.assertTrue(self.call('create',plate='TST023',fields={'color':'red'})['saved'])
        self.assertEqual(self.call(fleet=True,category='mechanic')['total'],0)
        row=self.call(fleet=True,q='sample',category='delivery')['rows'][0]
        self.assertEqual(row['owner'],'Example AB')
        for data in [w.gate_config(self.v),self.call(),w.profile122(self.v.db,'TST023')]:
            self.assertNotIn('Sample',json.dumps(data))
        prof=self.call()['rows'][0]
        self.assertTrue(self.call('delete',plate='TST023',previous='TST023',confirm=True,rev=prof['rev'])['saved'])
        self.assertTrue(w.is_own(self.v,{},'TST023'))
        p['rev']=row['rev']
        self.assertTrue(self.call('delete',True,confirm=True,**p)['saved'])
        self.assertFalse(w.is_own(self.v,{},'TST023'))
        self.assertEqual(self.v.db.execute('SELECT count(*) FROM fleet13').fetchone()[0],0)
        for k in ('left','right','y','margin'):self.assertEqual(w.gate_config(self.v)[k],gate[k])

    def test_pages(self):
        for i in range(19):
            self.assertTrue(self.call('create',True,plate=f'TST{i:03}',rev=i,category='mechanic',owner='Ö'*80,driver='語'*80)['saved'])
        items=[]
        while len(items)<19:
            page=self.call(fleet=True,offset=len(items))
            self.assertTrue(page['rows'])
            self.assertLess(len(json.dumps([0,1,json.dumps(page,ensure_ascii=False,separators=(',',':'))],ensure_ascii=False).encode()),4000)
            items.extend(r['plate'] for r in page['rows'])
        self.assertEqual(len(set(items)),19)
        self.assertIn('error',self.call('create',True,plate='TST025',rev=19,owner='X'*81))
        self.assertIn('error',self.call('create',True,plate='TST025',rev=19,category='bad'))
        self.assertIn('error',self.call('create',plate='TST025',fields={'driver':'not allowed'}))

"""Read-only Wi-Fi discovery and explicit opt-in with fake controller data."""
import ast
from pathlib import Path
from types import SimpleNamespace as NS
from unittest import TestCase
from unittest.mock import Mock

src=(Path(__file__).resolve().parents[1]/'custom_components/mechmind_live/panel.py').read_text()
nodes=[n for n in ast.parse(src).body if getattr(n,'name','') in ('mac26','wifi26_catalog','wifi26_add','wifi26_choices')]
ns={}
exec(compile(ast.Module(body=nodes,type_ignores=[]),'catalog','exec'),ns)

class Wifi(TestCase):
    def setUp(self):
        mac='02:00:00:00:00:01'
        self.c=NS(name='Demo',mac=mac,access_point_mac='02:00:00:00:00:02',is_wired=False,last_seen=990,essid='Work')
        self.reg=NS(entities={})
        self.h=Mock()
        self.api=NS(devices={},clients={'a':self.c})
        self.site=NS(entry_id='site',domain='unifi',options=dict(client_source=['previous'],ignore=True),runtime_data=NS(api=self.api))
        self.manager=self.h.config_entries
        self.manager.async_entries.return_value=[self.site]
        self.manager.async_get_entry.return_value=self.site
    def read(self):
        return ns['wifi26_catalog'](self.h,self.reg,1000)[0]
    def test_only_recent_wireless(self):
        self.assertEqual(self.read()[0]['status'],'new')
        for change in (dict(last_seen=300),dict(is_wired=True),dict(access_point_mac=None),dict(mac='invalid')):
            self.api.clients['a']=NS(**{**vars(self.c),**change})
            self.assertFalse(self.read())
        self.manager.async_update_entry.assert_not_called()
    def test_only_single_opt_in(self):
        add=ns['wifi26_add']
        rows=self.read()
        self.assertEqual(add(self.h,rows,'another',self.c.mac),'reload')
        self.manager.async_update_entry.assert_not_called()
        self.assertEqual(add(self.h,rows,'site',self.c.mac),'pending')
        self.manager.async_update_entry.assert_called_once_with(self.site,options=dict(client_source=['previous',self.c.mac],ignore=True))
    def test_no_infrastructure_or_other_ssid(self):
        self.site.runtime_data.config=NS(option_ssid_filter=['Other'])
        self.assertFalse(self.read())
        self.site.runtime_data.config.option_ssid_filter=[]
        self.api.devices={'i':self.c}
        self.assertFalse(self.read())
    def test_bound_and_disabled(self):
        e=NS(platform='unifi',entity_id='device_tracker.sample',unique_id='site-'+self.c.mac,config_entry_id='site',disabled_by=None)
        self.reg.entities['x']=e
        self.h.states.get.return_value=NS(attributes={'source_type':'router'},state='home')
        self.assertEqual(self.read()[0]['id'],e.entity_id)
        e.disabled_by='user'
        self.assertEqual(self.read()[0]['status'],'disabled')
        self.assertEqual(ns['wifi26_add'](self.h,self.read(),'site',self.c.mac),'reload')
        self.manager.async_update_entry.assert_not_called()
    def test_integration_disabled_client_is_selectable_without_tracking(self):
        e=NS(platform='unifi',entity_id='device_tracker.sample',unique_id='site-'+self.c.mac,config_entry_id='site',disabled_by='integration')
        self.reg.entities['x']=e
        self.h.states.get.return_value=None
        self.reg.async_get=Mock(return_value=e)
        self.reg.async_update_entity=Mock()
        from unittest.mock import patch
        with patch('time.time',return_value=1000):
            self.assertEqual(ns['wifi26_choices'](self.h,self.reg,set())[e.entity_id]['status'],'available')
        self.reg.async_update_entity.assert_not_called()
        self.assertEqual(ns['wifi26_add'](self.h,self.read(),'site',self.c.mac,self.reg),'pending')
        self.reg.async_update_entity.assert_called_once_with(e.entity_id,disabled_by=None)
        self.manager.async_update_entry.assert_not_called()
    def test_tracker_from_another_integration_cannot_be_linked(self):
        e=NS(platform='other',entity_id='device_tracker.sample',unique_id='site-'+self.c.mac,config_entry_id='site',disabled_by=None)
        self.reg.entities['x']=e
        self.h.states.get.return_value=NS(attributes={'source_type':'router'},state='home')
        self.assertFalse(ns['wifi26_choices'](self.h,self.reg,set()))
        self.assertEqual(self.read()[0]['status'],'new')

    def test_existing_tracker_needs_client_selection_before_state_exists(self):
        e=NS(platform='unifi',entity_id='device_tracker.sample',unique_id='site-'+self.c.mac,config_entry_id='site',disabled_by=None)
        self.reg.entities['x']=e
        self.h.states.get.return_value=None
        row=self.read()[0]
        self.assertEqual((row['id'],row['status']),(e.entity_id,'new'))
        self.assertEqual(ns['wifi26_add'](self.h,[row],'site',self.c.mac,self.reg),'pending')
        self.manager.async_update_entry.assert_called_once_with(self.site,options=dict(client_source=['previous',self.c.mac],ignore=True))

"""Contract tests for the map editor without a live Home Assistant."""
from datetime import datetime, timezone
import importlib
from pathlib import Path
import sys
import types
import unittest

pkg = types.ModuleType("editor_test")
pkg.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/mechmind_live")]
sys.modules[pkg.__name__] = pkg
editor = importlib.import_module("editor_test.editor")


class TestEditor(unittest.TestCase):
    def setUp(self):
        self.entry = types.SimpleNamespace(
            domain="mechmind_live", data={"mode": "demo"}, options={}, disabled_by=None,
            title="Demo", entry_id="test", modified_at=datetime.now(timezone.utc)
        )
        self.site = editor.describe(self.entry)
        self.layout = self.site["layout"]

    def check(self):
        editor.check(self.entry, self.site["revision"], self.layout)

    def test_preview_conflict_without_mutation(self):
        self.check()
        report = editor.preview(self.layout)
        self.assertEqual(report["counts"]["conflict"], 1)
        self.assertEqual(report["positions"], {"ABC123": "port1_inne"})
        self.assertEqual(self.layout, editor.workshop())
        self.assertEqual(self.entry.options, {})

    def test_stale_edit(self):
        with self.assertRaisesRegex(ValueError, "stale"):
            editor.check(self.entry, "previous", self.layout)

    def test_only_own_entries(self):
        for attr, value in [("domain", "other"), ("disabled_by", "user"), ("data", {})]:
            with self.subTest(attr=attr):
                old = getattr(self.entry, attr)
                setattr(self.entry, attr, value)
                with self.assertRaisesRegex(ValueError, "missing"):
                    self.check()
                setattr(self.entry, attr, old)

    def test_new_site_waits_for_first_save(self):
        self.entry.data = {"mode": "site", "await_layout": True}
        self.assertTrue(editor.describe(self.entry)["waiting"])
        self.entry.options["layout"] = self.layout
        self.assertFalse(editor.describe(self.entry)["waiting"])

    def test_area_coordinates(self):
        self.layout["areas"] = {"ute": {"name": "Gård"}, "inne": {}}
        self.layout["locations"]["gard"].update(x=10, y=12)
        self.check()
        self.layout["locations"]["gard"]["x"] = -1
        with self.assertRaisesRegex(ValueError, "coordinate"):
            self.check()
        self.layout["locations"]["gard"]["x"] = 10
        del self.layout["areas"]["ute"]
        with self.assertRaisesRegex(ValueError, "area"):
            self.check()

    def test_independent_witnesses(self):
        self.layout["locations"]["port1_inne"]["confirm"] = 2
        self.check()
        self.assertEqual([x["status"] for x in editor.preview(self.layout)["steps"]],
                         ["observed", "pending", "confirmed", "conflict"])
        self.layout["cameras"]["cam05"]["zones"]["extra"] = "port1_inne"
        self.layout["cameras"]["cam06"]["zones"]["passage"] = "hall"
        with self.assertRaisesRegex(ValueError, "confirm"):
            self.check()

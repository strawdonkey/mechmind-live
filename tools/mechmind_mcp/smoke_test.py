"""Exercise the actual SDK client and server in a temporary directory, no live data."""
import json
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from diary import publish

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    for name in ("server.py", "diary.py", "check.py", "fleet.py"):
        shutil.copy(Path(__file__).with_name(name), root)
    diary = root / "diary.py"
    diary.write_text(diary.read_text().replace("/run/mechmind-mcp/passages.json", str(root/"cache")))
    db = root / "places.db"
    con = sqlite3.connect(db)
    con.execute("CREATE TABLE verified(id TEXT PRIMARY KEY, ts REAL, ver INTEGER, data TEXT)")
    for i, d in enumerate(["in"]*4 + ["out"]*3 + ["out"]):
        con.execute("INSERT INTO verified VALUES(?,?,1,?)",
                    (str(i), time.time()-(72 if i<7 else 96)*3600,
                     json.dumps(dict(status="auto", dir=d, prediction="ABC123" if i in (0,4) else None))))
    con.commit()
    con.close()
    publish(db, root / "cache")
    result = subprocess.check_output([sys.executable, "-I", str(root/"check.py")], text=True)
    assert "'in': 4, 'ut': 3" in result and "'in': 0, 'ut': 1" in result
    assert "24h {'in': 0, 'ut': 0}" in result
    print(result)

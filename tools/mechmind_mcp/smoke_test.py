"""Exercise the actual SDK client and server in a temporary directory, no live data."""
import json, io, base64, os
from PIL import Image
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
    for name in ("server.py", "diary.py", "check.py", "fleet.py","vision.py"):
        shutil.copy(Path(__file__).with_name(name), root)
    diary = root / "diary.py"
    diary.write_text(diary.read_text().replace("/run/mechmind-mcp/passages.json", str(root/"cache")))
    vision = root / "vision.py"
    vision.write_text(vision.read_text().replace("/run/mechmind-mcp/images", str(root/"images")))
    (root/"frames").mkdir()
    db = root / "places.db"
    con = sqlite3.connect(db)
    con.execute("CREATE TABLE verified(id TEXT PRIMARY KEY, ts REAL, ver INTEGER, data TEXT)")
    for i, d in enumerate(["in"]*4 + ["out"]*3 + ["out"]):
        uid = "1790000000.1-abc12"+str(i)
        if i<2:
            file = root/"frames"/(uid+".live.json")
            frames=[]
            for j in range(6):
                b=io.BytesIO()
                Image.new("RGB",(320,180),(j*40,i*80,50)).save(b,"JPEG")
                frames.append(dict(kind="Översikt",sec=j,data=base64.b64encode(b.getvalue()).decode()))
            file.write_text(json.dumps(frames))
            os.utime(file,(time.time(),time.time()+900))
        con.execute("INSERT INTO verified VALUES(?,?,1,?)",
                    (uid, time.time()-(72 if i<7 else 96)*3600+i,
                     json.dumps(dict(status="auto", camera="test", dir=d, prediction="ABC123" if i in (0,4) else None))))
    con.commit()
    con.close()
    publish(db, root / "cache")
    result = subprocess.check_output([sys.executable, "-I", str(root/"check.py"),"--synthetic"], text=True)
    assert "'in': 4, 'ut': 3" in result and "'in': 0, 'ut': 1" in result
    assert "24h {'in': 0, 'ut': 0}" in result
    print(result)

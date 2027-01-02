"""Local cross-check of image IDs and visual codes. Never sent to MCP clients."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import hashlib
from diary import load_snapshot
from vision import frames, sheet, visual_code

data = load_snapshot()
for label, key in zip("AB",sys.argv[1:3]):
    rows = [r for r in data["observations"] if r["tid"]==key]
    if len(rows)!=1:
        print(label,"No unique event")
        continue
    try:
        imgs,source = frames(rows[0])
        jpeg,n = sheet(imgs,label)
        print(label, source, n, hashlib.sha256(jpeg).hexdigest()[:16], "KOD", visual_code(imgs[0]))
    except ValueError as exc:
        print(label,str(exc))

"""Check the preservation manifest, then assemble a standalone, offline rLogo."""
import base64
import csv
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parent
site, web = root / "archive/site", root / "web"
with (site / "sources.csv").open(encoding="utf-8", newline="") as f:
    manifest = list(csv.DictReader(f))
paths = {r["filename"] for r in manifest}
if paths != {p.name for p in site.iterdir() if p.name != "sources.csv"} or len(paths) != 41:
    raise ValueError("Unexpected file set in archive/site")
for row in manifest:
    b = (site / row["filename"]).read_bytes()
    if len(b) != int(row["bytes"]) or hashlib.sha256(b).hexdigest() != row["sha256"]:
        raise ValueError("Check archived bytes for " + row["filename"])
with ZipFile(site / "runtime.zip") as archive:
    if len(archive.infolist()) != 24 or archive.testzip():
        raise ValueError("Damaged runtime ZIP")
    sample = archive.read("rLogoSample.logo").decode("ascii").replace("\r\n", "\n")

names = ["Spokes", "Snowflake 1", "Snowflake 2", "Wheel", "Flower",
         "Growing Flower", "Rolling Shapes"]
demos = {name: (site / f"demo{i}.logo").read_text(encoding="ascii")
         for i, name in enumerate(names, 1)}
demos["Runtime sample"] = sample
html = (web / "index.html").read_text(encoding="utf-8")
for token, value in [
    ("FLOWER", base64.b64encode((root / "desktop/flower.png").read_bytes()).decode("ascii")),
    ("LICENSE", (root / "LICENSE").read_text(encoding="utf-8").strip()),
    ("STYLE", (web / "style.css").read_text(encoding="utf-8")),
    ("DEMOS", json.dumps(demos, ensure_ascii=False).replace("<", r"\u003c")),
    ("ENGINE", (web / "engine.js").read_text(encoding="utf-8")),
    ("APP", (web / "app.js").read_text(encoding="utf-8")),
]:
    if html.count("{{" + token + "}}") != 1:
        raise ValueError("Missing or repeated placeholder " + token)
    html = html.replace("{{" + token + "}}", value)
(root / "rLogo.html").write_text(html, encoding="utf-8", newline="\n")
print("Verified 41 archived files and 24 ZIP members. Built rLogo.html.")

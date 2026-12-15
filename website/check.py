from pathlib import Path
from zipfile import ZipFile
import json
from html.parser import HTMLParser
from server import ROOT, ROUTES
class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ("src", "href") and value and value.startswith("/"):
                assert value in ROUTES, f"Unknown route: {value}"
for rel, _ in ROUTES.values():
    assert (ROOT / rel).is_file(), f"Missing {rel}"
Links().feed((ROOT / "website/index.html").read_text())
for filename in ("vanish-chromium.zip", "vanish-firefox.zip"):
    with ZipFile(ROOT / "downloads" / filename) as z:
        assert z.testzip() is None
        manifest = json.loads(z.read("manifest.json"))
        assert manifest["version"] == "1.0.0"
        print(filename, manifest["version"], len(z.namelist()), "entries OK")
print("Website assets and routes OK")

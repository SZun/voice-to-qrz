"""Package the checksum-pinned Apache-2.0 Vosk English model for vosk-browser."""
import hashlib
import os
from pathlib import Path
import shutil
import tarfile
import tempfile
from urllib.request import urlopen
import zipfile

name = "vosk-model-small-en-us-0.15"
target = Path("static/model-en-0.15.tar.gz")
target.parent.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=target.parent) as folder:
    root = Path(folder)
    archive = root / "model.zip"
    if os.getenv("VOSK_ZIP"):
        shutil.copyfile(os.environ["VOSK_ZIP"], archive)
    else:
        with urlopen(f"https://alphacephei.com/vosk/models/{name}.zip", timeout=90) as source:
            with archive.open("wb") as out:
                shutil.copyfileobj(source, out)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != "30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498":
        raise ValueError("Unexpected model checksum")
    with zipfile.ZipFile(archive) as source:
        source.extractall(root)
    package = root / target.name
    with tarfile.open(package, "w:gz", format=tarfile.GNU_FORMAT) as out:
        out.add(root / name, arcname="model")
    if package.stat().st_size >= 50_000_000:
        raise ValueError("Model exceeds download budget")
    package.replace(target)

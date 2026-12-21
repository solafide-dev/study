"""The two optional intermediate files, `lexicon.json` and `xrefs.json` (see "Between the pipeline's parts"
in docs/design.md).

Each is written by its own module in `pipeline/sources/`. This builds them when the module is there, and the
main build reads them when the file is there. When they are not, the words and verses go without that data.
"""

from __future__ import annotations

import importlib
import importlib.util
import json
from pathlib import Path

from .fetch import CACHE

BUILD_DIR = CACHE / "build"
LEXICON = BUILD_DIR / "lexicon.json"
XREFS = BUILD_DIR / "xrefs.json"


def run_optional_steps() -> None:
    for name, path in (("lexicon", LEXICON), ("xrefs", XREFS)):
        module = f"pipeline.sources.{name}"
        if importlib.util.find_spec(module) is None:
            print(f"No {module} yet: skipping the {name} step.")
            continue
        written = Path(importlib.import_module(module).build())
        print(f"{name}: {written}")


def load(path: Path, what: str) -> dict:
    if not path.exists():
        print(f"No {path.name} in .cache/build/: building without {what}.")
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)

"""Finish the Angular build for GitHub Pages.

GitHub Pages has no rewrite rules, so every project gets its own copy of
index.html (a real 200 page), and 404.html lets the app answer unknown paths.
"""

import json
import shutil
import sys
from pathlib import Path

from build_projects import NAME_PATTERN

DIST = Path(__file__).resolve().parent.parent / "dist" / "site" / "browser"


def add_static_routes(dist):
    index = dist / "index.html"
    projects = json.loads((dist / "projects.json").read_text(encoding="utf-8"))["projects"]
    shutil.copyfile(index, dist / "404.html")
    for project in projects:
        if not NAME_PATTERN.fullmatch(project["name"]):
            raise ValueError(f"Unsafe project name: {project['name']!r}")
        folder = dist / "project" / project["name"]
        folder.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(index, folder / "index.html")
    return len(projects)


if __name__ == "__main__":
    print(f"Added static routes for {add_static_routes(DIST)} projects")
    sys.exit(0)

"""Write public/projects.json from the owner's public GitHub repositories.

Usage:
    python3 scripts/build_projects.py            # ask the GitHub API
    python3 scripts/build_projects.py --sample   # offline sample for development

Everything GitHub returns is untrusted text. This script keeps only the fields
the page needs, cleans them, and rejects links that are not plain https.
A failed fetch exits non-zero, so a deploy stops and the last good site stays up.
"""

import argparse
import json
import os
import re
import sys
import unicodedata
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "content" / "projects.config.json"
SAMPLE = ROOT / "content" / "projects.sample.json"
OUTPUT = ROOT / "public" / "projects.json"

API = "https://api.github.com"
PAGE_SIZE = 100
MAX_PAGES = 10
NAME_PATTERN = re.compile(r"(?!\.+$)[A-Za-z0-9._-]{1,100}")
HOST_PATTERN = re.compile(r"[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+")


def clean_text(value, limit):
    """Return one line of printable text, at most `limit` characters long."""
    if not isinstance(value, str):
        return ""
    # Category C holds control, format and bidi-override characters.
    printable = "".join(
        " " if ch.isspace() else ch
        for ch in value
        if ch.isspace() or unicodedata.category(ch)[0] != "C"
    )
    text = " ".join(printable.split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def safe_https_url(value):
    """Return the URL if it is plain https with a host and no credentials."""
    if not isinstance(value, str) or re.search(r"[\s\\\x00-\x1f]", value.strip()):
        return ""
    url = value.strip()
    try:
        parts = urlsplit(url)
        # Reading the port raises ValueError when it is not a real one.
        valid = parts.scheme == "https" and "@" not in parts.netloc and (parts.port or 443) > 0
        valid = valid and HOST_PATTERN.fullmatch(parts.hostname or "")
    except ValueError:
        return ""
    return url if valid and len(url) <= 500 else ""


def is_listed(repo, excluded):
    name = repo.get("name")
    return (
        isinstance(name, str)
        and NAME_PATTERN.fullmatch(name) is not None
        and repo.get("private") is False
        and repo.get("visibility", "public") == "public"
        and name.lower() not in excluded
    )


def to_project(repo, owner):
    name = repo["name"]
    topics = repo.get("topics")
    return {
        "name": name,
        "description": clean_text(repo.get("description"), 300),
        "language": clean_text(repo.get("language"), 40),
        "topics": [clean_text(t, 50) for t in topics[:8]] if isinstance(topics, list) else [],
        "stars": max(0, int(repo.get("stargazers_count") or 0)),
        "fork": bool(repo.get("fork")),
        "updated": clean_text(repo.get("pushed_at"), 30)[:10],
        "repoUrl": f"https://github.com/{owner}/{name}",
        "siteUrl": safe_https_url(repo.get("homepage")),
        # Repositories with GitHub Pages are served next to this site.
        "playUrl": f"/{name}/" if repo.get("has_pages") is True else "",
    }


def select_projects(repos, config):
    """Oldest first, so a new repository never moves the existing landmarks."""
    excluded = {name.lower() for name in config["exclude"]}
    listed = [repo for repo in repos if is_listed(repo, excluded) and (config["showForks"] or not repo.get("fork"))]
    listed.sort(key=lambda repo: (str(repo.get("created_at", "")), repo["name"]))
    return [to_project(repo, config["owner"]) for repo in listed]


def fetch_repos(owner, token=None):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "seasonal-webpage-build"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    repos = []
    for page in range(1, MAX_PAGES + 1):
        url = f"{API}/users/{owner}/repos?type=owner&per_page={PAGE_SIZE}&page={page}"
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as reply:
            batch = json.load(reply)
        if not isinstance(batch, list):
            raise ValueError("GitHub did not return a list of repositories")
        repos.extend(batch)
        if len(batch) < PAGE_SIZE:
            break
    return repos


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--sample", action="store_true", help="use the committed sample, no network")
    args = parser.parse_args(argv)

    if args.sample:
        projects = json.loads(SAMPLE.read_text(encoding="utf-8"))["projects"]
    else:
        config = json.loads(CONFIG.read_text(encoding="utf-8"))
        projects = select_projects(fetch_repos(config["owner"], os.environ.get("GITHUB_TOKEN")), config)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps({"projects": projects}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Wrote {len(projects)} projects to {OUTPUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

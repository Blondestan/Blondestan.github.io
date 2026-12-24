import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import build_projects  # noqa: E402
import postbuild  # noqa: E402

CONFIG = {"owner": "Blondestan", "exclude": ["Blondestan.github.io"], "showForks": False}


def repo(name="game", **fields):
    return {"name": name, "private": False, "visibility": "public", "created_at": "2024-01-01", **fields}


class SelectProjects(unittest.TestCase):
    def names(self, *repos):
        return [p["name"] for p in build_projects.select_projects(list(repos), CONFIG)]

    def test_private_and_internal_repositories_are_never_listed(self):
        missing_flag = {"name": "unknown", "created_at": "2024"}
        self.assertEqual(
            self.names(repo("a", private=True), repo("b", visibility="internal"), missing_flag, repo("c")),
            ["c"],
        )

    def test_excluded_names_ignore_case(self):
        self.assertEqual(self.names(repo("blondestan.GITHUB.io"), repo("c")), ["c"])

    def test_forks_are_listed_only_when_the_config_asks_for_them(self):
        repos = [repo("own", fork=False), repo("forked", fork=True)]
        self.assertEqual(self.names(*repos), ["own"])
        with_forks = build_projects.select_projects(repos, {**CONFIG, "showForks": True})
        self.assertEqual([p["name"] for p in with_forks], ["forked", "own"])

    def test_unsafe_names_are_dropped(self):
        self.assertEqual(self.names(repo("../x"), repo(".."), repo("a/b"), repo("a\n"), repo(None), repo("ok-1.0_x")), ["ok-1.0_x"])

    def test_oldest_first_keeps_existing_landmarks_in_place(self):
        self.assertEqual(self.names(repo("new", created_at="2026-02-01"), repo("old", created_at="2020-01-01")), ["old", "new"])

    def test_missing_fields_become_empty_values(self):
        project = build_projects.to_project(repo(description=None, topics=None, stargazers_count=None), "Blondestan")
        self.assertEqual((project["description"], project["topics"], project["stars"], project["playUrl"]), ("", [], 0, ""))

    def test_only_repositories_with_pages_are_playable(self):
        self.assertEqual(build_projects.to_project(repo(has_pages=True), "Blondestan")["playUrl"], "/game/")
        self.assertEqual(build_projects.to_project(repo(has_pages="yes"), "Blondestan")["playUrl"], "")


class Cleaning(unittest.TestCase):
    def test_text_loses_control_and_bidi_characters(self):
        self.assertEqual(build_projects.clean_text("a\u202eb\x00\n\n c\u200b", 50), "ab c")

    def test_text_is_shortened(self):
        self.assertEqual(build_projects.clean_text("x" * 20, 5), "xxxx…")

    def test_only_plain_https_links_survive(self):
        for bad in ["javascript:alert(1)", "http://a.com", "https://user:pw@a.com", "https://", "//a.com",
                    "data:text/html,x", "https://a.com/\nb", "https:\\\\a.com", "https://[bad", "https://a.com:99999/", "https://a.com:x/",
                    "https://<b>/", "https://%00/", "https://a\u202eb.com/", None, 5]:
            with self.subTest(bad):
                self.assertEqual(build_projects.safe_https_url(bad), "")
        self.assertEqual(build_projects.safe_https_url(" https://a.com/x?y=1 "), "https://a.com/x?y=1")


class Fetching(unittest.TestCase):
    def test_reads_every_page(self):
        pages = [[repo(f"r{i}") for i in range(100)], [repo("last")]]
        with mock.patch("urllib.request.urlopen") as urlopen, mock.patch("json.load", side_effect=pages):
            self.assertEqual(len(build_projects.fetch_repos("Blondestan")), 101)
            self.assertEqual(urlopen.call_count, 2)

    def test_error_body_stops_the_build(self):
        with mock.patch("urllib.request.urlopen"), mock.patch("json.load", return_value={"message": "limit"}):
            with self.assertRaises(ValueError):
                build_projects.fetch_repos("Blondestan")


class PostBuild(unittest.TestCase):
    def test_each_project_and_the_404_get_a_page(self):
        with tempfile.TemporaryDirectory() as folder:
            dist = Path(folder)
            (dist / "index.html").write_text("app")
            (dist / "projects.json").write_text(json.dumps({"projects": [{"name": "game"}]}))
            postbuild.add_static_routes(dist)
            self.assertEqual((dist / "project/game/index.html").read_text(), "app")
            self.assertEqual((dist / "404.html").read_text(), "app")

    def test_a_name_cannot_write_outside_the_site(self):
        for name in ["../../escaped", "..", ".", ""]:
            with self.subTest(name), tempfile.TemporaryDirectory() as folder:
                dist = Path(folder) / "dist"
                dist.mkdir()
                (dist / "index.html").write_text("app")
                (dist / "projects.json").write_text(json.dumps({"projects": [{"name": name}]}))
                with self.assertRaises(ValueError):
                    postbuild.add_static_routes(dist)
                self.assertFalse((dist / "project").exists())


class PublishedContent(unittest.TestCase):
    def test_profile_holds_no_private_contact_details(self):
        text = (ROOT / "content" / "profile.json").read_text(encoding="utf-8")
        text = re.sub(r"https://[^\"]+", "", text)
        self.assertNotRegex(text, r"\d[\d ]{6,}\d", "phone number")
        self.assertNotRegex(text, r"[\w.]+@[\w.]+", "email address")


if __name__ == "__main__":
    unittest.main()

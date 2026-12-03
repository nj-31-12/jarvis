"""Version 5.3: Kommandozentrale (Projektkarte, Spiel-Werte) und neues Sprachmodul im Browser."""
import copy
import json
import re
import shutil
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlencode

from jarvis import projects as pj
from jarvis import web_auth as wa
from jarvis.audit import AuditLog
from jarvis.config import DEFAULTS, PROJECT_ROOT
from jarvis.core import Jarvis
from jarvis.speech import browser_voice_settings
from jarvis.web import WebApp

HOST = "127.0.0.1:8765"
PW = "Kaffee-Hantel-Duft-Motor-42"
REAL = json.loads((PROJECT_ROOT / "config" / "projekte.json").read_text(encoding="utf-8"))


class ProjectFileTests(unittest.TestCase):
    def test_shipped_file_is_valid_and_enriched(self):
        d = pj.load()
        self.assertEqual(d["firma"]["name"], "PNJ")
        ids = {p["id"] for p in d["projekte"]}
        self.assertTrue({"pnj", "jarvis", "nyoung", "scent", "yl", "ausbildung"} <= ids)
        for p in d["projekte"]:
            self.assertGreaterEqual(p["xp"], 0)
            self.assertIn("level", p["lvl"])
        self.assertEqual(d["gesamt"]["xp"], sum(p["xp"] for p in d["projekte"]))
        self.assertTrue(d["quests"])
        self.assertEqual(d["quests"][0]["art"], "pflicht")        # Ausbildung hat Vorrang

    def test_level_curve(self):
        self.assertEqual(pj.level_for(0)["level"], 1)
        self.assertEqual(pj.level_for(99)["level"], 1)
        self.assertEqual(pj.level_for(100)["level"], 2)
        self.assertEqual(pj.level_for(400)["level"], 3)
        self.assertEqual(pj.level_for(10 ** 7)["rang"], pj.RAENGE[-1])

    def bad(self, mutate):
        d = copy.deepcopy(REAL)
        mutate(d)
        with self.assertRaises(pj.ProjectError):
            pj.validate(d)

    def test_rejects_invalid_data(self):
        self.bad(lambda d: d["projekte"][0].update(id="Böse ID"))
        self.bad(lambda d: d["projekte"][1].update(id=d["projekte"][0]["id"]))
        self.bad(lambda d: d["projekte"][0].update(art="geheim"))
        self.bad(lambda d: d["projekte"][0].update(fortschritt=101))
        self.bad(lambda d: d["projekte"][0].update(fortschritt=True))
        self.bad(lambda d: d["projekte"][0].update(synergien=["gibtsnicht"]))
        self.bad(lambda d: d["erfahrungen"].append({"datum": "gestern", "projekt": "pnj", "titel": "x", "text": "y"}))
        self.bad(lambda d: d["planung"].append({"projekt": "pnj", "titel": "x", "start": "2027-05", "ende": "2027-01"}))
        self.bad(lambda d: d["projekte"][0].update(name="x" * 500))

    def test_load_errors_are_friendly(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            with self.assertRaises(pj.ProjectError):
                pj.load(tmp / "fehlt.json")
            (tmp / "kaputt.json").write_text("{nein", encoding="utf-8")
            with self.assertRaisesRegex(pj.ProjectError, "JSON"):
                pj.load(tmp / "kaputt.json")
        finally:
            shutil.rmtree(tmp)


class AnswerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = pj.load()

    def ask(self, q):
        return pj.answer(self.d, q)

    def test_intents(self):
        self.assertIn("Lagebericht für PNJ", self.ask("Jarvis, Lagebericht")["text"])
        self.assertIn("Lagebericht", self.ask("Guten Morgen Jarvis")["text"])
        self.assertEqual(self.ask("Wie läuft NYoung?")["projekt"], "nyoung")
        self.assertEqual(self.ask("Was macht mein Parfüm-Projekt?")["projekt"], "scent")
        self.assertEqual(self.ask("wie läuft jarvis")["projekt"], "jarvis")
        self.assertIn("drei wichtigsten Aufgaben", self.ask("Was steht an?")["text"])
        self.assertIn("Level", self.ask("Welches Level habe ich?")["text"])
        self.assertIn("Planung", self.ask("Was ist geplant?")["text"])
        self.assertIn("Webseite", self.ask("Haben wir eine Webseite?")["text"])
        self.assertIn("Realitätscheck", self.ask("Welche Risiken siehst du?")["text"])

    def test_voice_can_never_trigger_killswitch(self):
        r = self.ask("Notaus auslösen")
        self.assertIn("nicht per Stimme", r["text"])

    def test_unknown_and_empty(self):
        self.assertIn("Frag mich", self.ask("")["text"])
        self.assertIn("nichts", self.ask("Wie wird das Wetter?")["text"])
        self.assertIsInstance(self.ask("x" * 10000)["text"], str)

    def test_voice_settings(self):
        s = browser_voice_settings()
        self.assertEqual(s["lang"], "de-DE")
        self.assertLess(s["pitch"], 1.0)        # tiefer als normal
        self.assertTrue(0.5 <= s["rate"] <= 1.5)
        self.assertTrue(s["stimmen"])


class CommandWebTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.store = wa.AuthStore(self.tmp, AuditLog(self.tmp / "audit.jsonl"), iterations=1000)
        self.store.set_password("inhaber", PW)
        self.cfg = dict(DEFAULTS, data_dir=str(self.tmp / "d"), vault_dir=str(self.tmp / "v"))
        self.jarvis = Jarvis(self.cfg, {"JARVIS_APPROVAL_SECRET": "z" * 48}, channel=lambda *a: None)
        self.app = WebApp(self.cfg, self.store, self.jarvis)

    def tearDown(self):
        self.app.close()
        shutil.rmtree(self.tmp)

    def req(self, method, path, body=None, cookie=None):
        h = {"Host": HOST}
        if cookie:
            h["Cookie"] = f"jarvis_session={cookie}"
        return self.app.handle(method, path, h, urlencode(body).encode() if body is not None else b"")

    def login(self):
        nonce = re.search(r'name="nonce" value="([^"]+)"', self.req("GET", "/login").body.decode()).group(1)
        r = self.req("POST", "/login", {"username": "inhaber", "password": PW, "nonce": nonce})
        sid = re.search(r"jarvis_session=([^;]+)", r.header("Set-Cookie")).group(1)
        csrf = self.app.sessions.get(sid).csrf
        return sid, csrf

    def test_requires_login(self):
        self.assertEqual(self.req("GET", "/kommando").status, 303)
        self.assertEqual(self.req("POST", "/kommando/frage", {"frage": "Status"}).status, 401)

    def test_page_renders_with_data_and_mic_only_here(self):
        sid, _ = self.login()
        r = self.req("GET", "/kommando", cookie=sid)
        body = r.body.decode()
        self.assertEqual(r.status, 200)
        self.assertIn('id="pnj-daten"', body)
        self.assertIn('/static/kommando.js', body)
        self.assertIn("microphone=(self)", r.header("Permissions-Policy"))
        self.assertEqual(len([k for k, _ in r.headers if k == "Permissions-Policy"]), 1)
        self.assertIn("script-src 'self'", r.header("Content-Security-Policy"))
        home = self.req("GET", "/", cookie=sid)
        self.assertIn("microphone=()", home.header("Permissions-Policy"))
        self.assertIn("/kommando", home.body.decode())

    def test_data_cannot_break_out_of_json_tag(self):
        d = copy.deepcopy(REAL)
        d["projekte"][0]["beschreibung"] = "</script><script>alert(1)</script>"
        d["projekte"][0]["name"] = "<b>PNJ</b>"
        f = self.tmp / "p.json"
        f.write_text(json.dumps(d), encoding="utf-8")
        self.cfg["projects_file"] = str(f)
        sid, _ = self.login()
        body = self.req("GET", "/kommando", cookie=sid).body.decode()
        self.assertNotIn("<script>alert", body)
        self.assertNotIn("<b>PNJ</b>", body)
        self.assertEqual(body.count("<script"), 2)       # nur Datenblock + eigene Datei

    def test_broken_project_file_shows_error_not_crash(self):
        f = self.tmp / "p.json"
        f.write_text("{kaputt", encoding="utf-8")
        self.cfg["projects_file"] = str(f)
        sid, csrf = self.login()
        r = self.req("GET", "/kommando", cookie=sid)
        self.assertEqual(r.status, 200)
        self.assertIn("Projektkarte fehlerhaft", r.body.decode())
        a = self.req("POST", "/kommando/frage", {"csrf": csrf, "frage": "Status"}, cookie=sid)
        self.assertIn("fehlerhaft", json.loads(a.body)["text"])

    def test_question_endpoint(self):
        sid, csrf = self.login()
        self.assertEqual(self.req("POST", "/kommando/frage", {"csrf": "falsch", "frage": "Status"}, cookie=sid).status, 403)
        r = self.req("POST", "/kommando/frage", {"csrf": csrf, "frage": "Wie läuft NYoung?"}, cookie=sid)
        self.assertEqual(r.status, 200)
        self.assertTrue(r.header("Content-Type").startswith("application/json"))
        a = json.loads(r.body)
        self.assertEqual(a["projekt"], "nyoung")
        self.assertNotIn("**", a["sprechen"])
        r = self.req("POST", "/kommando/frage", {"csrf": csrf, "frage": "Notaus"}, cookie=sid)
        self.assertFalse(self.jarvis.kill.is_active())

    def test_static_files_and_no_external_resources(self):
        for name in ("kommando.js", "kommando.css"):
            r = self.req("GET", f"/static/{name}")
            self.assertEqual(r.status, 200, name)
            text = r.body.decode()
            self.assertNotRegex(text, r"https?://(?!www\.w3\.org/2000/svg)")
        js = (PROJECT_ROOT / "jarvis/web_static/kommando.js").read_text()
        self.assertNotIn("eval(", js)
        self.assertNotIn("setAttribute(\"style\"", js)


if __name__ == "__main__":
    unittest.main()

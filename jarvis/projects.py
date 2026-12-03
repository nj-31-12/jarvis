"""Projektkarte für die Kommandozentrale (Version 5.3).

Liest `config/projekte.json` (nur lesen), prüft den Aufbau streng und berechnet daraus
XP, Level und Ränge – wie in einem kleinen Spiel. Außerdem beantwortet `answer()` einfache
Sprachfragen ("Status", "Was steht an?", "Wie läuft NYoung?") komplett lokal, ohne KI und ohne Kosten.

Grundsatz: JARVIS ändert die Projektdatei nie selbst. Fortschritt ist eine Einschätzung von Noah.
"""
from __future__ import annotations

import json
import re
import time
import unicodedata
from pathlib import Path

from .config import PROJECT_ROOT

DEFAULT_FILE = PROJECT_ROOT / "config" / "projekte.json"
MAX_FILE_BYTES = 256 * 1024
ARTEN = {"aktiv": "Aktiv", "aufbau": "Im Aufbau", "pflicht": "Vorrang", "idee": "Idee"}
ID_RE = re.compile(r"[a-z0-9][a-z0-9_-]{0,31}")
DATE_RE = re.compile(r"\d{4}(-\d{2}(-\d{2})?)?")

# XP-Regeln (offen, damit nachvollziehbar): erledigter Meilenstein, erledigter Schritt, gemeinsame Erfahrung
XP_MEILENSTEIN, XP_SCHRITT, XP_ERFAHRUNG = 150, 50, 80
RAENGE = ["Rekrut", "Pionier", "Architekt", "Stratege", "Kommandant", "Visionär", "Legende"]


class ProjectError(ValueError):
    pass


def _text(v, name: str, limit: int = 400) -> str:
    if not isinstance(v, str):
        raise ProjectError(f"{name} muss Text sein.")
    if len(v) > limit:
        raise ProjectError(f"{name} ist zu lang (max. {limit} Zeichen).")
    return v


def _date(v, name: str) -> str:
    _text(v, name, 10)
    if not DATE_RE.fullmatch(v):
        raise ProjectError(f"{name}: Datum bitte als JJJJ, JJJJ-MM oder JJJJ-MM-TT.")
    return v


def level_for(xp: int) -> dict:
    """Level wächst langsamer, je höher es geht: Level n braucht 100·n² XP insgesamt."""
    lvl = 1
    while 100 * lvl * lvl <= xp:
        lvl += 1
    lo, hi = 100 * (lvl - 1) ** 2, 100 * lvl * lvl
    return {"level": lvl, "xp": xp, "von": lo, "bis": hi,
            "anteil": round((xp - lo) / (hi - lo), 3), "rang": RAENGE[min(lvl - 1, len(RAENGE) - 1)]}


def validate(data: dict) -> dict:
    if not isinstance(data, dict):
        raise ProjectError("Die Projektdatei muss ein JSON-Objekt sein.")
    firma = data.get("firma") or {}
    _text(firma.get("name", ""), "firma.name", 40)
    projekte = data.get("projekte")
    if not isinstance(projekte, list) or not projekte or len(projekte) > 40:
        raise ProjectError("projekte: 1 bis 40 Einträge erwartet.")
    ids = set()
    for p in projekte:
        pid = p.get("id", "")
        if not isinstance(pid, str) or not ID_RE.fullmatch(pid) or pid in ids:
            raise ProjectError(f"Ungültige oder doppelte Projekt-ID: {pid!r}")
        ids.add(pid)
        _text(p.get("name", ""), f"{pid}.name", 60)
        if p.get("art") not in ARTEN:
            raise ProjectError(f"{pid}.art muss eines von {', '.join(ARTEN)} sein.")
        f = p.get("fortschritt", 0)
        if not isinstance(f, int) or isinstance(f, bool) or not 0 <= f <= 100:
            raise ProjectError(f"{pid}.fortschritt muss eine ganze Zahl von 0 bis 100 sein.")
        for key in ("kurz", "bereich", "beschreibung"):
            _text(p.get(key, ""), f"{pid}.{key}", 600)
        for i, fakt in enumerate(p.get("fakten", [])[:20]):
            _text(fakt, f"{pid}.fakten[{i}]")
        for i, s in enumerate(p.get("schritte", [])):
            _text(s.get("text", ""), f"{pid}.schritte[{i}]")
            if not isinstance(s.get("erledigt", False), bool):
                raise ProjectError(f"{pid}.schritte[{i}].erledigt muss true/false sein.")
        for i, m in enumerate(p.get("meilensteine", [])):
            _date(m.get("datum", ""), f"{pid}.meilensteine[{i}].datum")
            _text(m.get("titel", ""), f"{pid}.meilensteine[{i}].titel")
    for p in projekte:
        for s in p.get("synergien", []):
            if s not in ids:
                raise ProjectError(f"{p['id']}.synergien verweist auf unbekanntes Projekt {s!r}.")
    for i, e in enumerate(data.get("erfahrungen", [])):
        _date(e.get("datum", ""), f"erfahrungen[{i}].datum")
        if e.get("projekt") not in ids:
            raise ProjectError(f"erfahrungen[{i}].projekt ist unbekannt.")
        _text(e.get("titel", ""), f"erfahrungen[{i}].titel", 80)
        _text(e.get("text", ""), f"erfahrungen[{i}].text")
    for i, pl in enumerate(data.get("planung", [])):
        if pl.get("projekt") not in ids:
            raise ProjectError(f"planung[{i}].projekt ist unbekannt.")
        _text(pl.get("titel", ""), f"planung[{i}].titel", 80)
        a, b = _date(pl.get("start", ""), f"planung[{i}].start"), _date(pl.get("ende", ""), f"planung[{i}].ende")
        if a[:7] > b[:7]:
            raise ProjectError(f"planung[{i}]: Start liegt nach dem Ende.")
    return data


def load(path: Path | str | None = None) -> dict:
    """Liest und prüft die Projektdatei und ergänzt berechnete Werte (XP, Level, Quests)."""
    p = Path(path) if path else DEFAULT_FILE
    if not p.is_file():
        raise ProjectError(f"Projektdatei fehlt: {p.name}")
    if p.stat().st_size > MAX_FILE_BYTES:
        raise ProjectError("Projektdatei ist zu groß.")
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ProjectError(f"Projektdatei ist kein gültiges JSON (Zeile {exc.lineno}).") from None
    return enrich(validate(data))


def enrich(data: dict) -> dict:
    exp_count: dict = {}
    for e in data.get("erfahrungen", []):
        exp_count[e["projekt"]] = exp_count.get(e["projekt"], 0) + 1
    total = 0
    for p in data["projekte"]:
        ms = p.get("meilensteine", [])
        st = p.get("schritte", [])
        xp = (XP_MEILENSTEIN * sum(1 for m in ms if m.get("erledigt"))
              + XP_SCHRITT * sum(1 for s in st if s.get("erledigt"))
              + XP_ERFAHRUNG * exp_count.get(p["id"], 0))
        p["xp"] = xp
        p["lvl"] = level_for(xp)
        p["art_label"] = ARTEN[p["art"]]
        p["offen"] = [s["text"] for s in st if not s.get("erledigt")]
        total += xp
    data["gesamt"] = level_for(total)
    data["gesamt"].update({
        "projekte": len(data["projekte"]),
        "aktiv": sum(1 for p in data["projekte"] if p["art"] in ("aktiv", "aufbau", "pflicht")),
        "ideen": sum(1 for p in data["projekte"] if p["art"] == "idee"),
        "meilensteine_erledigt": sum(1 for p in data["projekte"] for m in p.get("meilensteine", []) if m.get("erledigt")),
        "meilensteine_gesamt": sum(len(p.get("meilensteine", [])) for p in data["projekte"]),
        "quests_offen": sum(len(p["offen"]) for p in data["projekte"]),
    })
    data["quests"] = quests(data)
    data["warnungen"] = reality_check(data)
    return data


def quests(data: dict, limit: int = 6) -> list:
    """Die nächsten Aufgaben, Vorrang zuerst, Ideen zuletzt. Je Projekt höchstens eine."""
    order = {"pflicht": 0, "aufbau": 1, "aktiv": 2, "idee": 3}
    out = []
    for p in sorted(data["projekte"], key=lambda p: (order[p["art"]], -p["fortschritt"])):
        if p["offen"]:
            out.append({"projekt": p["id"], "name": p["name"], "text": p["offen"][0],
                        "xp": XP_SCHRITT, "art": p["art"]})
    return out[:limit]


def reality_check(data: dict) -> list:
    """Realitätscheck (Stufe M1 aus docs/16): feste Regeln, keine Stimmung, blockiert nichts."""
    w = []
    active = [p for p in data["projekte"] if p["art"] in ("aktiv", "aufbau")]
    if len(active) > 4:
        w.append(f"{len(active)} Projekte gleichzeitig aktiv – neben der Ausbildung sind drei realistisch. "
                 "Fokus: was bringt pro Stunde am meisten?")
    site = (data.get("firma") or {}).get("webseite") or {}
    if not site.get("adresse"):
        w.append("PNJ hat noch keine eigene Webseite. Ohne sie fehlt allen Marken ein gemeinsamer Anker.")
    if any(p["id"] == "yl" for p in data["projekte"]) and any(p["id"] == "scent" for p in data["projekte"]):
        w.append("Scent Edit und WYLD NOTES (Young Living) berühren beide Düfte. Klar trennen, sonst "
                 "Interessenkonflikt und Kennzeichnungsrisiko.")
    return w


# ---------------------------------------------------------------------- Sprachfragen (lokal)
def _norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9 ]+", " ", s)


def _zahl(n: int) -> str:
    words = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"]
    return words[n] if 0 <= n < len(words) else str(n)


STOP = {"digitale", "media", "social", "coaches"}


def _find_project(data: dict, q: str):
    for p in data["projekte"]:
        keys = {_norm(p["id"]).strip(), _norm(p["name"]).strip()}
        keys |= {w for w in _norm(p["name"]).split() if len(w) >= 5 and w not in STOP}
        keys = {k for k in keys if len(k) >= 3}
        if p["id"] == "nyoung":
            keys |= {"coaching", "fitness", "young coaching", "n young"}
        if p["id"] == "scent":
            keys |= {"parfum", "duft", "scent"}
        if p["id"] == "yl":
            keys |= {"young living", "wyld", "wild notes", "network"}
        if p["id"] == "content":
            keys |= {"instagram", "social", "content", "tiktok"}
        if any(re.search(rf"\b{re.escape(k)}\b", q) for k in keys):
            return p
    return None


MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober",
          "November", "Dezember"]


def monat(d: str) -> str:
    """'2027-01' → 'Januar 2027' (gut vorlesbar)."""
    if len(d) >= 7 and d[5:7].isdigit() and 1 <= int(d[5:7]) <= 12:
        return f"{MONATE[int(d[5:7]) - 1]} {d[:4]}"
    return d[:4]


def project_text(p: dict) -> str:
    t = (f"{p['name']}. {p['kurz']}. Status: {p['art_label']}, Fortschritt rund {p['fortschritt']} Prozent "
         f"nach deiner Einschätzung. Level {p['lvl']['level']}, Rang {p['lvl']['rang']}.")
    if p["offen"]:
        t += f" Nächster Schritt – {p['offen'][0]}."
    return t


def briefing(data: dict, now: float | None = None) -> str:
    g = data["gesamt"]
    month = time.strftime("%Y-%m", time.localtime(now or time.time()))
    jetzt = [pl for pl in data.get("planung", []) if pl["start"][:7] <= month <= pl["ende"][:7]]
    firma = data["firma"]["name"]
    t = (f"Lagebericht für {firma}. {_zahl(g['aktiv']).capitalize()} laufende Projekte, {_zahl(g['ideen'])} Ideen in "
         f"Reserve. {g['meilensteine_erledigt']} von {g['meilensteine_gesamt']} Meilensteinen sind erreicht. "
         f"Du stehst auf Level {g['level']} – Rang {g['rang']}.")
    if jetzt:
        t += " Diesen Monat geplant: " + ", ".join(pl["titel"] for pl in jetzt[:4]) + "."
    if data["quests"]:
        t += f" Wichtigste Aufgabe – {data['quests'][0]['text']}."
    return t


HELP = ("Frag mich zum Beispiel: Lagebericht. Was steht an? Wie läuft NYoung? Was ist geplant? "
        "Welches Level habe ich? Was haben wir zusammen gebaut? Oder: Wie steht es um die Webseite?")


def answer(data: dict, question: str, now: float | None = None) -> dict:
    """Beantwortet eine Sprach- oder Textfrage lokal. Gibt Text und optional das betroffene Projekt zurück."""
    q = _norm(question or "")[:300].strip()
    q = re.sub(r"^(hey |hallo |ok )?jarvis\b\s*(?=\S)", "", q)   # Anrede ist kein Projektname
    if not q.strip():
        return {"text": "Ich habe dich nicht verstanden. " + HELP, "projekt": None}
    if re.search(r"\b(notaus|not aus|abschalt|stopp alles)\b", q):
        return {"text": "Den Notaus löse ich nicht per Stimme aus. Nutze dafür den roten Knopf auf der Übersicht – "
                        "so kann ihn niemand versehentlich oder heimlich auslösen.", "projekt": None}
    if re.search(r"\b(hilfe|was kannst du|befehle)\b", q):
        return {"text": HELP, "projekt": None}
    if re.search(r"\b(danke|merci)\b", q):
        return {"text": "Gern. Ich bin hier, wenn du mich brauchst.", "projekt": None}
    if re.search(r"\b(webseite|website|domain|homepage|seite)\b", q):
        site = data["firma"].get("webseite") or {}
        adr = site.get("adresse")
        t = (f"Die Webseite von {data['firma']['name']} ist {adr}." if adr else
             f"{data['firma']['name']} hat noch keine Webseite. " + (site.get("recherche") or ""))
        return {"text": t, "projekt": "pnj" if any(p["id"] == "pnj" for p in data["projekte"]) else None}
    if re.search(r"\b(guten morgen|guten abend|guten tag|moin|servus|lagebericht|briefing)\b", q):
        return {"text": briefing(data, now), "projekt": None}
    p = _find_project(data, q)
    if p is not None:
        return {"text": project_text(p), "projekt": p["id"]}
    if re.search(r"\b(level|xp|punkte|rang)\b", q):
        g = data["gesamt"]
        return {"text": f"Gesamt-Level {g['level']}, Rang {g['rang']}, mit {g['xp']} Erfahrungspunkten. Bis zum "
                        f"nächsten Level fehlen {g['bis'] - g['xp']}. Punkte gibt es für erreichte Meilensteine, "
                        "erledigte Schritte und alles, was wir zusammen bauen.", "projekt": None}
    if re.search(r"\b(erfahrung|zusammen|gebaut|gelernt|geschafft|bisher)\b", q):
        ex = data.get("erfahrungen", [])[-3:]
        t = "Zuletzt gemeinsam geschafft: " + " ".join(f"{e['titel']} – {e['text']}" for e in ex)
        return {"text": t, "projekt": None}
    if re.search(r"\b(plan|planung|roadmap|geplant|monat|zeitplan)\b", q):
        month = time.strftime("%Y-%m", time.localtime(now or time.time()))
        nxt = sorted((pl for pl in data.get("planung", []) if pl["ende"][:7] >= month), key=lambda x: x["start"])[:5]
        if not nxt:
            return {"text": "In der Planung steht nichts Offenes mehr.", "projekt": None}
        return {"text": "Als Nächstes in der Planung: " + ". ".join(
            f"{pl['titel']} ab {monat(pl['start'])}" for pl in nxt) + ".", "projekt": None}
    if re.search(r"\b(steht an|aufgabe|quest|schritt|heute|tun|todo|machen)\b", q):
        qs = data["quests"][:3]
        if not qs:
            return {"text": "Keine offenen Aufgaben. Selten – genieß es.", "projekt": None}
        return {"text": "Deine drei wichtigsten Aufgaben. " + " ".join(
            f"{i + 1}: {x['text']}, für {x['name']}." for i, x in enumerate(qs)), "projekt": qs[0]["projekt"]}
    if re.search(r"\b(risik|warnung|realitat|kritisch|problem|gefahr)", q):
        w = data.get("warnungen") or ["Keine Warnungen aus dem Realitätscheck."]
        return {"text": "Realitätscheck. " + " ".join(w), "projekt": None}
    if re.search(r"\b(status|lage|lagebericht|uberblick|briefing|bericht|morgen|guten|hallo|hey|jarvis)\b", q):
        return {"text": briefing(data, now), "projekt": None}
    return {"text": "Dazu habe ich in der Projektkarte nichts. Für freie Fragen ist der Chat da – mit echter KI, "
                    "sobald du sie freigibst. " + HELP, "projekt": None}

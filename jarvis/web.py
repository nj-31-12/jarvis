"""Lokale Browseroberfläche – Phase 2, Schritt 2: sichere Anmeldung.

Start:  python3 -m jarvis web     →  Firefox: http://127.0.0.1:8765

Schutzmaßnahmen bei JEDER Anfrage:
  1. Host-Prüfung (nur 127.0.0.1/localhost mit richtigem Port) – gegen DNS-Rebinding
  2. Größenlimit für Anfragen
  3. Bei Formularen (POST): Herkunft muss diese Seite sein (Origin / Sec-Fetch-Site)
  4. Geschützte Seiten nur mit gültiger Sitzung, Aktionen nur mit gültigem CSRF-Token
  5. Strenge Sicherheits-Header (kein fremdes JavaScript, keine Einbettung, kein Zwischenspeichern)
Es gibt bewusst KEIN JavaScript in Schritt 2 – das schont das MacBook und verkleinert die Angriffsfläche.
"""
from __future__ import annotations

import html
import re
import secrets
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Callable
from urllib.parse import parse_qs, urlsplit

from . import web_auth as wa
from .chat import MAX_MESSAGE_CHARS, ROLE_JARVIS, ROLE_SYSTEM, ROLE_USER, ChatError, ChatService, ChatStore
from .markdown_safe import render as render_markdown
from .profiles import create_missing_drafts, profile_status
from . import projects as pj
from .speech import browser_voice_settings, speakable
import json

STATIC_DIR = Path(__file__).resolve().parent / "web_static"
JSON_TYPE = "application/json; charset=utf-8"
MAX_QUESTION_CHARS = 300
# Nur auf der Kommandozentrale: Mikrofon für diese Seite erlauben (Spracheingabe startet nie von selbst)
COMMAND_PERMISSIONS = "camera=(), microphone=(self), geolocation=(), payment=(), usb=()"
SAFE_RETURN = re.compile(r"/wissen(/notiz\?id=[0-9a-f]{16})?|/chat\?g=[0-9a-f]{12}")
UNLOCK_SECONDS = 10 * 60   # so lange bleiben vertrauliche Notizen nach Passworteingabe sichtbar
MAX_BODY = 32 * 1024   # reicht für 4.000 Zeichen Chat-Text mit Umlauten (je bis zu 6 Byte kodiert)
LOCAL_HOSTS = ("127.0.0.1", "localhost", "::1")
CURRENT = ' aria-current="page"'   # als Konstante: Python 3.8 erlaubt keine \ in f-String-Ausdrücken


class Response:
    def __init__(self, status: int, body: str | bytes = b"", content_type: str = "text/html; charset=utf-8",
                 headers: list | None = None):
        self.status = status
        self.body = body.encode("utf-8") if isinstance(body, str) else body
        self.headers = [("Content-Type", content_type)] + list(headers or [])

    def header(self, name: str) -> str | None:
        return next((v for k, v in self.headers if k.lower() == name.lower()), None)


def redirect(location: str, extra: list | None = None) -> Response:
    # Grundschutz: nur Adressen dieser Seite, keine Zeilenumbrüche (sonst könnten Header eingeschleust werden)
    if not location.startswith("/") or location.startswith("//") or any(c in location for c in "\r\n\\"):
        location = "/"
    return Response(303, b"", headers=[("Location", location)] + list(extra or []))


class LoginNonces:
    """Einmal-Token für das Anmeldeformular (Schutz gegen untergeschobene Anmeldungen)."""

    def __init__(self, ttl: int = 600, clock: Callable[[], float] = time.time):
        self.ttl, self.clock = ttl, clock
        self._items: dict[str, float] = {}
        self._lock = threading.Lock()

    def issue(self) -> str:
        token = secrets.token_urlsafe(24)
        with self._lock:
            now = self.clock()
            self._items = {k: v for k, v in self._items.items() if v > now}   # Abgelaufene aufräumen
            if len(self._items) > 200:
                self._items.clear()
            self._items[token] = now + self.ttl
        return token

    def consume(self, token: str | None) -> bool:
        with self._lock:
            expires = self._items.pop(token or "", None)
        return expires is not None and expires > self.clock()


# ---------------------------------------------------------------------- Freigabezentrale (Version 5)
SECURITY_EVENTS = {
    "proposed": "Aktion vorgeschlagen", "approved": "Freigegeben", "rejected": "Abgelehnt", "executed": "Ausgeführt",
    "failed": "Fehlgeschlagen", "superseded": "Ersetzt (geändert)", "blocked": "Gesperrte Aktion verhindert",
    "callback_rejected": "Entscheidung abgewiesen", "tamper_detected": "MANIPULATION erkannt",
    "killswitch_on": "Notabschaltung ausgelöst", "killswitch_off": "Notabschaltung aufgehoben",
    "external_ai_blocked": "KI-Zugriff gesperrt", "ai_access": "KI-Zugriff erlaubt",
    "web_login_failed": "Anmeldung fehlgeschlagen", "web_login": "Angemeldet", "web_locked": "Anmeldung gesperrt",
    "skill_blocked": "Skill blockiert", "skill_run": "Skill ausgeführt", "skill_state": "Skill-Status geändert",
    "task_run": "Aufgabe ausgeführt", "task_failed": "Aufgabe fehlgeschlagen", "task_state": "Aufgabe geändert",
}
# Nur diese Angaben erscheinen im Browser – keine Inhalte, keine Geheimnisse
SECURITY_DETAIL_KEYS = ("id", "action_type", "user", "username", "channel", "reason", "status", "model", "task",
                        "decision", "source", "skill", "stage", "replaces", "kosten_eur", "state", "task_id")


class ApprovalPages:
    """Mixin: Seiten der Freigabezentrale. Getrennt, damit web.py übersichtlich bleibt."""

    def _web_approvals_ready(self) -> tuple:
        gate = self.jarvis.gate
        if not gate.web_approvals_enabled:
            return False, ("Genehmigen im Browser ist ausgeschaltet (web.approvals_enabled = false). Ablehnen geht "
                           "immer. Zum Einschalten siehe docs/18.")
        if self.jarvis.kill.is_active():
            return False, "Notabschaltung aktiv: Es kann nichts genehmigt werden."
        return True, ""

    @staticmethod
    def _status_pill(status: str) -> str:
        from .approval import STATUS_LABEL
        cls = {"pending": "warn", "executed": "ok", "approved": "ok", "failed": "alert"}.get(status, "")
        return f"<span class=\"pill {cls}\"><b>{html.escape(STATUS_LABEL.get(status, status))}</b></span>"

    def _action_row(self, a) -> str:
        from .approval import format_eur
        from . import policy
        meta = a.meta or {}
        what = meta.get("beschreibung") or a.reason
        cost = format_eur(meta.get("kosten_eur", 0)) if a.meta is not None else "nicht angegeben"
        risk = policy.RISK_LABEL[policy.classify(a.action_type)]
        return (f"<li><a href=\"/freigaben/aktion?id={html.escape(a.id)}\">{html.escape(what[:140])}</a>"
                f"<span class=\"mono\">#{html.escape(a.id)} · {html.escape(a.action_type)} · Risiko {risk} · "
                f"Kosten {html.escape(cost)}</span> {self._status_pill(a.status)}</li>")

    def _approvals_page(self, session) -> Response:
        gate, kill = self.jarvis.gate, self.jarvis.kill.is_active()
        pend = gate.pending()
        flash, ok = session.data.pop("flash", ""), session.data.pop("flash_ok", "")
        msg = (f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else "") + \
              (f"<p class=\"success\" role=\"status\">{html.escape(ok)}</p>" if ok else "")
        ready, why = self._web_approvals_ready()
        mode = ("" if ready else f"<p class=\"notice\">{html.escape(why)}</p>")
        rows = "".join(self._action_row(a) for a in pend) or "<li>Keine offenen Aktionen. JARVIS wartet.</li>"
        done = "".join(self._action_row(a) for a in gate.recent(10)) or "<li>Noch nichts entschieden.</li>"
        csrf = html.escape(session.csrf)
        inner = f"""<header class="top"><div><p class="eyebrow">JARVIS · Freigabezentrale</p><h1>Freigaben</h1></div>
<a class="button" href="/freigaben/protokoll">Sicherheitsprotokoll</a></header>
{msg}
<section class="pills" aria-label="Status"><span class="pill {'alert' if kill else 'ok'}">Notaus <b>{'AKTIV' if kill else 'aus'}</b></span>
<span class="pill {'warn' if pend else ''}">Offen <b>{len(pend)}</b></span>
<span class="pill">Genehmigen im Browser <b>{'an' if self.jarvis.gate.web_approvals_enabled else 'aus'}</b></span></section>
{mode}
<section class="panel"><h2>Offene Aktionen</h2><ul class="list hits">{rows}</ul>
<p class="hint">Jede Aktion läuft nach {int(self.cfg.get('approval_ttl_minutes', 60))} Minuten ab. Eine Freigabe gilt nur für genau die angezeigte Fassung.</p></section>
<section class="panel"><h2>Zuletzt entschieden</h2><ul class="list hits">{done}</ul></section>
<section class="panel danger"><h2>Notabschaltung</h2><p>Stoppt sofort alle Aktionen und KI-Aufrufe. Aufheben nur im Terminal mit <code>python3 -m jarvis resume</code>.</p>
<form method="post" action="/notaus"><input type="hidden" name="csrf" value="{csrf}"><button class="stop" type="submit" {'disabled' if kill else ''}>Notaus auslösen</button></form></section>"""
        return Response(200, self._page("Freigaben", inner, body_class="wide", session=session, active="freigaben"))

    def _action_page(self, session, action_id: str) -> Response:
        from .approval import PENDING, format_eur
        from . import policy
        gate = self.jarvis.gate
        a = gate.get(action_id) if re.fullmatch(r"[0-9a-f]{10}", action_id or "") else None
        if a is None:
            return Response(404, self._page("Freigaben", "<section class=\"panel\"><h2>Nicht gefunden</h2><p>Diese "
                                            "Aktion gibt es nicht.</p><p><a href=\"/freigaben\">Zur Übersicht</a></p>"
                                            "</section>", session=session, active="freigaben"))
        gate.pending()          # abgelaufene Aktionen markieren
        a = gate.get(a.id)
        meta = a.meta or {}
        flash = session.data.pop("flash", "")
        err = f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else ""
        lst = lambda items: "".join(f"<li>{html.escape(str(i))}</li>" for i in items) or "<li>nicht angegeben</li>"  # noqa: E731
        payload_rows = "".join(f"<tr><th>{html.escape(str(k))}</th><td><pre>{html.escape(str(v))}</pre></td></tr>"
                               for k, v in a.payload.items()) or "<tr><td>leer</td></tr>"
        intact = gate.intact(a)
        warn = "" if intact else "<p class=\"error\" role=\"alert\"><b>Achtung:</b> Der gespeicherte Inhalt stimmt nicht mit der Erstellung überein. Freigabe ist gesperrt.</p>"
        replaced = (f"<p class=\"hint\">Ersetzt die frühere Fassung #{html.escape(a.replaces)}.</p>" if a.replaces else "")
        cost = format_eur(meta.get("kosten_eur", 0)) if a.meta is not None else "nicht angegeben (ältere Aktion)"
        cost_note = f" · {html.escape(meta['kosten_hinweis'])}" if meta.get("kosten_hinweis") else ""
        risk = policy.RISK_LABEL[policy.classify(a.action_type)]
        left = max(0, int((a.expires - time.time()) // 60))
        forms = ""
        if a.status == PENDING and intact:
            csrf, sid = html.escape(session.csrf), session.id
            ready, why = self._web_approvals_ready()
            t_ok, t_no = gate.web_token("ok", a.id, sid), gate.web_token("no", a.id, sid)
            common = (f"<input type=\"hidden\" name=\"csrf\" value=\"{csrf}\"><input type=\"hidden\" name=\"id\" "
                      f"value=\"{html.escape(a.id)}\"><input type=\"hidden\" name=\"h\" value=\"{html.escape(a.payload_hash)}\">")
            if ready:
                approve = (f"<form class=\"redact\" method=\"post\" action=\"/freigaben/entscheiden\">{common}"
                           f"<input type=\"hidden\" name=\"d\" value=\"ok\"><input type=\"hidden\" name=\"t\" value=\"{t_ok}\">"
                           f"<label><input type=\"checkbox\" name=\"geprueft\" value=\"ja\" required> Ich habe Beschreibung, "
                           f"Konten, Daten und Kosten geprüft. Die Freigabe gilt nur für genau diese Fassung.</label>"
                           f"<label for=\"pw\">Passwort zur Bestätigung</label>"
                           f"<input id=\"pw\" name=\"password\" type=\"password\" autocomplete=\"current-password\" required maxlength=\"256\">"
                           f"<button type=\"submit\">Genehmigen</button></form>")
            else:
                approve = f"<p class=\"notice\">{html.escape(why)}</p><button type=\"button\" disabled>Genehmigen</button>"
            reject = (f"<form method=\"post\" action=\"/freigaben/entscheiden\">{common}"
                      f"<input type=\"hidden\" name=\"d\" value=\"no\"><input type=\"hidden\" name=\"t\" value=\"{t_no}\">"
                      f"<button class=\"stop\" type=\"submit\">Ablehnen</button></form>")
            forms = f"<section class=\"panel\"><h2>Deine Entscheidung</h2>{approve}{reject}</section>"
        inner = f"""<p class="crumb"><a href="/freigaben">Freigaben</a> / <span class="mono">#{html.escape(a.id)}</span></p>
{err}{warn}
<section class="panel"><h2>Geplante Aktion</h2>
<p><b>{html.escape(meta.get('beschreibung') or a.reason)}</b></p>
<p>{self._status_pill(a.status)} <span class="mono">{html.escape(a.action_type)} · Risiko {risk} · gültig noch {left} Min.</span></p>
<p class="hint">Grund: {html.escape(a.reason)} · Herkunft: {html.escape(meta.get('quelle', 'nicht angegeben'))}</p>{replaced}</section>
<section class="panel"><h2>Betroffene Konten</h2><ul class="list">{lst(meta.get('konten', []))}</ul></section>
<section class="panel"><h2>Betroffene Daten</h2><ul class="list">{lst(meta.get('daten', []))}</ul></section>
<section class="panel"><h2>Mögliche Kosten</h2><p><b>{html.escape(cost)}</b>{cost_note}</p></section>
<section class="panel"><h2>Genauer Inhalt</h2><div class="md-table"><table><tbody>{payload_rows}</tbody></table></div>
<p class="hint">Prüfsumme dieser Fassung: <span class="mono">{html.escape(a.payload_hash[:16])}…</span></p></section>
{forms}"""
        return Response(200, self._page(f"Aktion {a.id}", inner, body_class="wide", session=session, active="freigaben"))

    def _decide(self, session, action_id: str, decision: str, token: str, shown_hash: str, password: str,
                checked: str) -> Response:
        target = f"/freigaben/aktion?id={action_id}" if re.fullmatch(r"[0-9a-f]{10}", action_id or "") else "/freigaben"
        if decision not in ("ok", "no"):
            session.data["flash"] = "Ungültige Entscheidung."
            return redirect(target)
        second_factor = False
        if decision == "ok":
            if checked != "ja":
                session.data["flash"] = "Nicht genehmigt: Das Prüf-Häkchen fehlte."
                return redirect(target)
            try:
                second_factor = bool(password) and self.auth.login(session.username, password)
            except wa.AuthError as exc:
                session.data["flash"] = str(exc)
                return redirect(target)
            if not second_factor:
                session.data["flash"] = "Passwort falsch. Nichts wurde genehmigt."
                return redirect(target)
        result = self.jarvis.on_web_decision(decision, action_id, token, session.username, session.id,
                                             second_factor, shown_hash=shown_hash)
        if result.startswith("⛔") or result.startswith("⚠️"):
            session.data["flash"] = result
            return redirect(target)
        session.data["flash_ok"] = result
        return redirect("/freigaben")

    def _security_log_page(self, session) -> Response:
        audit = self.jarvis.audit
        ok, msg = audit.verify()
        rows = []
        for e in reversed(audit.tail(400)):
            ev = e.get("event", "")
            if ev not in SECURITY_EVENTS:
                continue
            d = e.get("details") or {}
            info = " · ".join(f"{k}: {str(d[k])[:80]}" for k in SECURITY_DETAIL_KEYS if k in d and d[k] not in (None, ""))
            cls = " class=\"alert\"" if ev in ("tamper_detected", "killswitch_on") else ""
            rows.append(f"<li{cls}><span class=\"mono\">{html.escape(str(e.get('ts', ''))[:19])}</span> "
                        f"<b>{html.escape(SECURITY_EVENTS[ev])}</b> <span class=\"mono\">{html.escape(info)}</span></li>")
            if len(rows) >= 60:
                break
        inner = f"""<p class="crumb"><a href="/freigaben">Freigaben</a> / Sicherheitsprotokoll</p>
<section class="pills"><span class="pill {'ok' if ok else 'alert'}">Protokoll <b>{html.escape(msg)}</b></span></section>
<section class="panel"><h2>Letzte sicherheitsrelevante Ereignisse</h2><ul class="list">{''.join(rows) or '<li>Noch keine Einträge.</li>'}</ul>
<p class="hint">Angezeigt werden nur Art, Zeitpunkt und Kennungen – nie Inhalte von Nachrichten oder Schlüssel. Vollständig im Terminal: <code>python3 -m jarvis audit</code></p></section>"""
        return Response(200, self._page("Sicherheitsprotokoll", inner, body_class="wide", session=session,
                                        active="freigaben"))


class SkillPages:
    """Mixin: Skill-Verwaltung (Version 5, Phase C). Einschalten nur über die Freigabezentrale."""

    def _skills_page(self, session) -> Response:
        from .skills import PERMISSIONS
        runner = self.jarvis.skills
        flash, ok = session.data.pop("flash", ""), session.data.pop("flash_ok", "")
        result = session.data.pop("skill_result", "")
        msg = (f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else "") + \
              (f"<p class=\"success\" role=\"status\">{html.escape(ok)}</p>" if ok else "")
        if result:
            msg += f"<section class=\"panel\"><h2>Ergebnis des Testlaufs</h2><pre>{html.escape(result)}</pre></section>"
        csrf = html.escape(session.csrf)
        open_requests = {a.payload.get("skill") for a in self.jarvis.gate.pending() if a.action_type == "enable_skill"}
        cards = []
        for row in runner.overview():
            spec = row["spec"]
            sid = html.escape(spec.id)
            adapter = runner._adapter(spec)
            if row["blocked"]:
                state = "<span class=\"pill alert\"><b>gesperrt</b></span>"
            elif row["enabled"]:
                state = "<span class=\"pill ok\"><b>an</b></span>"
            else:
                state = "<span class=\"pill\"><b>aus</b></span>"
            perms = "".join(
                f"<li><span class=\"mono\">{html.escape(pid)}</span> {html.escape(PERMISSIONS[pid][0])} · Risiko "
                f"{html.escape(PERMISSIONS[pid][1])}{' · <b>erteilt</b>' if pid in row['granted'] else ''}</li>"
                for pid in spec.permissions if pid in PERMISSIONS)
            checks = "".join(f"<li>{'✅' if lvl == 'ok' else '⛔'} {html.escape(text)}</li>"
                             for lvl, text in runner.security_check(spec.id))
            hidden = f"<input type=\"hidden\" name=\"csrf\" value=\"{csrf}\"><input type=\"hidden\" name=\"skill\" value=\"{sid}\">"
            if row["enabled"]:
                tests = "".join(
                    f"<form class=\"inline\" method=\"post\" action=\"/skills/test\">{hidden}"
                    f"<input type=\"hidden\" name=\"op\" value=\"{html.escape(name)}\">"
                    f"<button class=\"ghost\" type=\"submit\">Testlauf: {html.escape(op.description)}</button></form>"
                    for name, op in spec.operations.items() if op.kind == "lesen" and not op.params)
                buttons = (tests + f"<form class=\"inline\" method=\"post\" action=\"/skills/aus\">{hidden}"
                           f"<button class=\"stop\" type=\"submit\">Ausschalten</button></form>")
            elif spec.id in open_requests:
                buttons = "<p class=\"hint\">Aktivierung beantragt – wartet unter <a href=\"/freigaben\">Freigaben</a>.</p>"
            elif row["blocked"]:
                buttons = "<p class=\"hint\">Gesperrt, weil die Sicherheitsprüfung nicht bestanden ist.</p>"
            else:
                buttons = (f"<form method=\"post\" action=\"/skills/beantragen\">{hidden}"
                           f"<button type=\"submit\">Aktivierung beantragen</button></form>")
            note = f"<p class=\"hint\">{html.escape(spec.notes)}</p>" if spec.notes else ""
            cards.append(f"""<section class="panel" id="skill-{sid}"><h2>{html.escape(spec.name)}</h2>
<p>{state} <span class="mono">{sid}</span></p><p>{html.escape(spec.description)}</p>
<p class="hint">Adapter: {html.escape(getattr(adapter, 'label', '?'))}</p>
<h3 class="eyebrow">Berechtigungen</h3><ul class="list">{perms}</ul>
<h3 class="eyebrow">Sicherheitsprüfung</h3><ul class="list">{checks}</ul>{note}{buttons}</section>""")
        inner = f"""<header class="top"><div><p class="eyebrow">JARVIS · Fähigkeiten</p><h1>Skills</h1></div></header>
{msg}
<p class="notice">Alle Skills sind anfangs <b>aus</b>. Einschalten geht nur über die Freigabezentrale; Ausschalten jederzeit sofort. Zurzeit arbeiten alle Skills mit Testadaptern: keine Kontoverbindung, kein Internet.</p>
{''.join(cards)}"""
        return Response(200, self._page("Skills", inner, body_class="wide", session=session, active="skills"))

    def _skill_action(self, session, what: str, skill_id: str, op: str) -> Response:
        from .skills import SkillBlocked, SkillError
        runner = self.jarvis.skills
        if skill_id not in runner.catalog:
            session.data["flash"] = "Unbekannter Skill."
            return redirect("/skills")
        try:
            if what == "beantragen":
                a = runner.request_enable(skill_id, self.jarvis.gate)
                session.data["flash_ok"] = f"Aktivierung beantragt (#{a.id}). Bitte unter Freigaben prüfen."
            elif what == "aus":
                runner.disable(skill_id, via=f"web:{session.username}")
                session.data["flash_ok"] = "Skill ausgeschaltet. Alle Berechtigungen wurden entzogen."
            else:
                spec = runner.catalog[skill_id]
                operation = spec.operations.get(op)
                if operation is None or operation.kind != "lesen" or operation.params:
                    raise SkillBlocked("Testlauf nur für lesende Operationen ohne Angaben.")
                session.data["skill_result"] = runner.run(skill_id, op).text[:6000]
        except (SkillBlocked, SkillError, PermissionError, ValueError) as exc:
            session.data["flash"] = str(exc)
        return redirect(f"/skills#skill-{skill_id}")


class TaskPages:
    """Mixin: Aufgabenplaner (Version 5, Phase E)."""

    def _tasks_page(self, session) -> Response:
        sch = self.jarvis.scheduler
        flash, ok = session.data.pop("flash", ""), session.data.pop("flash_ok", "")
        result = session.data.pop("task_result", "")
        msg = (f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else "") + \
              (f"<p class=\"success\" role=\"status\">{html.escape(ok)}</p>" if ok else "")
        if result:
            msg += f"<section class=\"panel\"><h2>Ergebnis des Testlaufs</h2><article class=\"note\">{render_markdown(result)}</article></section>"
        csrf = html.escape(session.csrf)
        rows = []
        for r in sch.overview():
            t, last = r["task"], r["last"]
            hidden = f"<input type=\"hidden\" name=\"csrf\" value=\"{csrf}\"><input type=\"hidden\" name=\"task\" value=\"{html.escape(t.id)}\">"
            toggle = ("fortsetzen", "Fortsetzen") if r["status"] == "pausiert" else ("pause", "Pausieren")
            nxt = r["next"].strftime("%d.%m. %H:%M") if r["next"] else "–"
            last_txt = (f"{html.escape(last['slot'])}: <b>{html.escape(last['status'] or '')}</b>" if last else "noch nie")
            note = f"<p class=\"hint\">{html.escape(r['note'])}</p>" if r["note"] else ""
            pill = "warn" if r["status"] == "pausiert" else "ok"
            rows.append(f"""<section class="panel"><h2>{html.escape(t.name)}</h2>
<p><span class="pill {pill}"><b>{r['status']}</b></span> <span class="mono">{html.escape(t.id)} · {html.escape(r['plan'])} · nächster Lauf {nxt}</span></p>
<p>{html.escape(t.description)}</p><p class="hint">Letzter Lauf: {last_txt}</p>{note}
<form class="inline" method="post" action="/aufgaben/test">{hidden}<button class="ghost" type="submit">Jetzt im Testmodus ausführen</button></form>
<form class="inline" method="post" action="/aufgaben/{toggle[0]}">{hidden}<button class="ghost" type="submit">{toggle[1]}</button></form></section>""")
        runs = "".join(f"<li><span class=\"mono\">{html.escape(x['slot'])}</span> {html.escape(x['task'])} · "
                       f"<b>{html.escape(x['status'] or '')}</b> · {html.escape((x['message'] or '')[:120])}</li>"
                       for x in sch.last_runs(15)) or "<li>Noch keine Läufe.</li>"
        mode = ("<p class=\"notice\"><b>Testmodus:</b> Ergebnisse landen nur in <code>data/aufgaben-test/</code>. "
                "Keine Meldungen, keine Notizen, keine externen Aktionen. Umschalten auf „aktiv“ siehe docs/20.</p>"
                if sch.mode == "test" else
                "<p class=\"notice\"><b>Aktiv:</b> Ergebnisse werden als neue Notizen in 00_Inbox/JARVIS abgelegt. "
                "Externe Aktionen gibt es trotzdem nur über die Freigabezentrale.</p>")
        inner = f"""<header class="top"><div><p class="eyebrow">JARVIS · Automatisierung</p><h1>Aufgaben</h1></div></header>
{msg}{mode}
<p class="hint">Der Planer läuft nur, wenn <code>python3 -m jarvis aufgaben</code> gestartet ist (auf dem Server als Dienst). Notaus stoppt ihn sofort.</p>
{''.join(rows)}
<section class="panel"><h2>Letzte Läufe</h2><ul class="list">{runs}</ul></section>"""
        return Response(200, self._page("Aufgaben", inner, body_class="wide", session=session, active="aufgaben"))

    def _task_action(self, session, what: str, task_id: str) -> Response:
        from .scheduler import TaskError
        sch = self.jarvis.scheduler
        try:
            if what == "pause":
                sch.pause(task_id, via=f"web:{session.username}")
                session.data["flash_ok"] = "Aufgabe pausiert."
            elif what == "fortsetzen":
                sch.resume(task_id, via=f"web:{session.username}")
                session.data["flash_ok"] = "Aufgabe läuft wieder nach Plan."
            else:
                if self.jarvis.kill.is_active():
                    raise TaskError("Notabschaltung aktiv.")
                r = sch.run_now(task_id)
                if r["status"] == "erledigt":
                    session.data["task_result"] = r.get("text", "")[:8000]
                    session.data["flash_ok"] = f"Testlauf erledigt ({r['message']})."
                else:
                    session.data["flash"] = f"Testlauf fehlgeschlagen: {r['message']}"
        except TaskError as exc:
            session.data["flash"] = str(exc)
        return redirect("/aufgaben")


class WebApp(ApprovalPages, SkillPages, TaskPages):
    def __init__(self, cfg: dict, auth: wa.AuthStore, jarvis=None, clock: Callable[[], float] = time.time):
        self.cfg = cfg
        self.port = int(cfg["web"]["port"])
        self.auth = auth
        self.jarvis = jarvis
        self.sessions = wa.SessionManager(idle_minutes=int(cfg["web"].get("session_minutes", 30)), clock=clock)
        self.nonces = LoginNonces(clock=clock)
        self.audit = auth.audit
        self.chat = None
        if jarvis is not None and not jarvis.gate.allowed_web_users and auth.is_configured():
            # Es gibt genau ein Browser-Konto: nur dieses darf im Browser entscheiden.
            jarvis.gate.allowed_web_users = {auth.username()}
        if jarvis is not None:
            self.chat = ChatService(jarvis, ChatStore(Path(cfg["data_dir"]) / "chat.db", clock=clock), clock=clock)

    def close(self) -> None:
        """Beim Beenden: alle Datenbanken sauber schließen."""
        self.auth.close()
        if self.chat is not None:
            self.chat.store.close()
        if self.jarvis is not None:
            self.jarvis.close()

    @staticmethod
    def error(status: int, text: str) -> Response:
        """Einfache Fehlerantwort, ebenfalls mit allen Sicherheits-Headern."""
        resp = Response(status, text, "text/plain; charset=utf-8")
        for k, v in wa.SECURITY_HEADERS.items():
            resp.headers.append((k, v))
        return resp

    # ------------------------------------------------------------------ Einstieg
    def handle(self, method: str, target: str, headers: dict, body: bytes = b"") -> Response:
        try:
            resp = self._handle(method.upper(), target, {k.lower(): v for k, v in headers.items()}, body)
        except Exception as exc:  # noqa: BLE001 – nie interne Details an den Browser geben
            try:
                self.audit.write("web_error", error=type(exc).__name__)
            except Exception:  # noqa: BLE001 – auch ein Protokollfehler darf den Server nicht stoppen
                pass
            resp = Response(500, "Interner Fehler. Details stehen im Protokoll.", "text/plain; charset=utf-8")
        for k, v in wa.SECURITY_HEADERS.items():
            if resp.header(k) is None:          # eine Seite darf einen Header gezielt enger/anders setzen
                resp.headers.append((k, v))
        return resp

    def _handle(self, method: str, target: str, headers: dict, body: bytes) -> Response:
        if not wa.host_allowed(headers.get("host"), self.port):
            self.audit.write("web_rejected", reason="host", host=str(headers.get("host"))[:80])
            return Response(400, "Ungültiger Host.", "text/plain; charset=utf-8")
        if len(body) > MAX_BODY:
            return Response(413, "Anfrage zu groß.", "text/plain; charset=utf-8")
        path = urlsplit(target).path
        if method == "POST" and not self._same_origin(headers):
            self.audit.write("web_rejected", reason="fremde Herkunft", origin=str(headers.get("origin"))[:80])
            return Response(403, "Anfrage von fremder Seite abgelehnt.", "text/plain; charset=utf-8")
        session = self.sessions.get(wa.read_cookie(headers.get("cookie")))
        try:
            form = parse_qs(body.decode("utf-8", "replace"), max_num_fields=10) if method == "POST" else {}
            parse_qs(urlsplit(target).query, max_num_fields=5)
        except ValueError:
            return Response(400, "Ungültige Anfrage (zu viele Felder).", "text/plain; charset=utf-8")
        field = lambda name: (form.get(name) or [""])[0]  # noqa: E731

        if method == "GET" and path.startswith("/static/"):
            return self._static(path[len("/static/"):])
        if path == "/login":
            if method == "GET":
                return redirect("/") if session else self._login_page()
            if method == "POST":
                return self._do_login(field("username"), field("password"), field("nonce"))
        if path == "/logout" and method == "POST":
            if not wa.check_csrf(session, field("csrf")):
                return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
            self.sessions.destroy(session.id)
            self.audit.write("web_logout", username=session.username)
            return redirect("/login", [("Set-Cookie", wa.clear_cookie())])
        if path == "/notaus" and method == "POST":
            if not wa.check_csrf(session, field("csrf")):
                return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
            if self.jarvis:
                self.jarvis.kill.activate("Browser")
                self.audit.write("killswitch_on", source="web", username=session.username)
            return redirect("/")
        if path == "/" and method == "GET":
            if not session:
                return redirect("/login")
            return self._home(session)
        if path.startswith("/wissen"):
            if not session:
                return redirect("/login")
            if self.jarvis is None:
                return Response(503, self._page("Wissen", "<p>Nicht verfügbar.</p>", session=session))
            query = parse_qs(urlsplit(target).query, max_num_fields=5)
            q = lambda name: (query.get(name) or [""])[0]  # noqa: E731
            if path == "/wissen" and method == "GET":
                return self._knowledge_page(session, q("q"))
            if path == "/wissen/notiz" and method == "GET":
                return self._note_page(session, q("id"))
            if method == "POST":
                if not wa.check_csrf(session, field("csrf")):
                    return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
                if path == "/wissen/entsperren":
                    return self._unlock(session, field("password"), field("weiter"))
                if path == "/wissen/sperren":
                    session.data.pop("private_until", None)
                    self.audit.write("knowledge_locked", username=session.username)
                    return redirect("/wissen")
                if path == "/wissen/profile":
                    created = create_missing_drafts(self.jarvis.vault, self.jarvis.kb)
                    self.audit.write("profiles_created", count=len(created))
                    session.data["flash_ok"] = (f"{len(created)} Profil-Entwürfe in 00_Inbox/JARVIS angelegt."
                                                if created else "Alle Bereiche haben bereits ein Profil.")
                    return redirect("/wissen#profile")
            return Response(404, self._page("Nicht gefunden", "<p>Diese Seite gibt es nicht.</p>", session=session))
        if path in ("/chat", "/chat/neu", "/chat/schwaerzen"):
            if not session:
                return redirect("/login")
            if self.chat is None:
                return Response(503, self._page("Chat", "<p>Der Chat ist nicht verfügbar.</p>", session=session))
            query = parse_qs(urlsplit(target).query, max_num_fields=5)
            if path == "/chat" and method == "GET":
                return self._chat_page(session, (query.get("g") or [""])[0])
            if method == "POST":
                if not wa.check_csrf(session, field("csrf")):
                    return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
                if path == "/chat/schwaerzen":
                    return self._redact(session, field("id"), field("bestaetigt"))
                if path == "/chat/neu":
                    conv = self.chat.store.new_conversation()
                    session.data["conv"] = conv
                    return redirect(f"/chat?g={conv}")
                return self._chat_send(session, field("g"), field("text"))
        if path.startswith("/aufgaben"):
            if not session:
                return redirect("/login")
            if self.jarvis is None:
                return Response(503, self._page("Aufgaben", "<p>Nicht verfügbar.</p>", session=session))
            if path == "/aufgaben" and method == "GET":
                return self._tasks_page(session)
            if method == "POST" and path in ("/aufgaben/pause", "/aufgaben/fortsetzen", "/aufgaben/test"):
                if not wa.check_csrf(session, field("csrf")):
                    return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
                return self._task_action(session, path.rsplit("/", 1)[1], field("task"))
            return Response(404, self._page("Nicht gefunden", "<p>Diese Seite gibt es nicht.</p>", session=session))
        if path.startswith("/skills"):
            if not session:
                return redirect("/login")
            if self.jarvis is None:
                return Response(503, self._page("Skills", "<p>Nicht verfügbar.</p>", session=session))
            if path == "/skills" and method == "GET":
                return self._skills_page(session)
            if method == "POST" and path in ("/skills/beantragen", "/skills/aus", "/skills/test"):
                if not wa.check_csrf(session, field("csrf")):
                    return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
                return self._skill_action(session, path.rsplit("/", 1)[1], field("skill"), field("op"))
            return Response(404, self._page("Nicht gefunden", "<p>Diese Seite gibt es nicht.</p>", session=session))
        if path in ("/kommando", "/kommando/frage"):
            if not session:
                return redirect("/login") if method == "GET" else Response(401, "{}", "application/json")
            if path == "/kommando" and method == "GET":
                return self._command_page(session)
            if path == "/kommando/frage" and method == "POST":
                if not wa.check_csrf(session, field("csrf")):
                    return Response(403, json.dumps({"fehler": "Ungültiges Prüfzeichen."}), JSON_TYPE)
                return self._command_answer(session, field("frage"))
            return Response(405, "Methode nicht erlaubt.", "text/plain; charset=utf-8", [("Allow", "GET, POST")])
        if path.startswith("/freigaben"):
            if not session:
                return redirect("/login")
            if self.jarvis is None:
                return Response(503, self._page("Freigaben", "<p>Nicht verfügbar.</p>", session=session))
            query = parse_qs(urlsplit(target).query, max_num_fields=5)
            if path == "/freigaben" and method == "GET":
                return self._approvals_page(session)
            if path == "/freigaben/aktion" and method == "GET":
                return self._action_page(session, (query.get("id") or [""])[0])
            if path == "/freigaben/protokoll" and method == "GET":
                return self._security_log_page(session)
            if path == "/freigaben/entscheiden" and method == "POST":
                if not wa.check_csrf(session, field("csrf")):
                    return Response(403, "Ungültiges Prüfzeichen.", "text/plain; charset=utf-8")
                return self._decide(session, field("id"), field("d"), field("t"), field("h"),
                                    field("password"), field("geprueft"))
            return Response(404, self._page("Nicht gefunden", "<p>Diese Seite gibt es nicht.</p>", session=session))
        if method not in ("GET", "POST"):
            return Response(405, "Methode nicht erlaubt.", "text/plain; charset=utf-8", [("Allow", "GET, POST")])
        return Response(404, self._page("Nicht gefunden", "<p>Diese Seite gibt es nicht.</p>"))

    def _same_origin(self, headers: dict) -> bool:
        if headers.get("sec-fetch-site") not in (None, "same-origin", "none"):
            return False
        origin = headers.get("origin")
        if origin is None:     # ältere Browser senden manchmal keinen Origin; Host ist bereits geprüft
            return True
        return origin.lower() in {f"http://127.0.0.1:{self.port}", f"http://localhost:{self.port}",
                                  f"http://[::1]:{self.port}"}

    # ------------------------------------------------------------------ Seiten
    def _static(self, name: str) -> Response:
        allowed = {"jarvis.css": "text/css; charset=utf-8", "kommando.css": "text/css; charset=utf-8",
                   "kommando.js": "text/javascript; charset=utf-8"}
        if name not in allowed:
            return Response(404, "Nicht gefunden.", "text/plain; charset=utf-8")
        resp = Response(200, (STATIC_DIR / name).read_bytes(), allowed[name])
        return resp

    def _page(self, title: str, inner: str, body_class: str = "", session: wa.Session | None = None,
              active: str = "", head: str = "") -> str:
        nav = ""
        if session is not None:
            links = [("/", "Übersicht", "home"), ("/kommando", "Kommando", "kommando"), ("/chat", "Chat", "chat"), ("/wissen", "Wissen", "wissen"),
                     ("/freigaben", "Freigaben", "freigaben"), ("/skills", "Skills", "skills"),
                     ("/aufgaben", "Aufgaben", "aufgaben")]
            nav = ("<nav class=\"nav\" aria-label=\"Hauptmenü\"><span class=\"brand\"><span class=\"dot\"></span>JARVIS</span>"
                   + "".join(f"<a href=\"{href}\"{CURRENT if key == active else ''}>{label}</a>"
                             for href, label, key in links)
                   + f"<form method=\"post\" action=\"/logout\"><input type=\"hidden\" name=\"csrf\" "
                     f"value=\"{html.escape(session.csrf)}\"><button class=\"ghost\" type=\"submit\">Abmelden</button></form></nav>")
        return (f"<!doctype html><html lang=\"de\"><head><meta charset=\"utf-8\">"
                f"<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
                f"<title>{html.escape(title)} · JARVIS</title><link rel=\"stylesheet\" href=\"/static/jarvis.css\">{head}"
                f"</head><body class=\"{body_class}\">{nav}<main class=\"wrap\">{inner}</main></body></html>")

    def _login_page(self, error: str = "") -> Response:
        if not self.auth.is_configured():
            inner = ("<section class=\"panel login\"><p class=\"eyebrow\">JARVIS · Zugang</p><h1>Noch kein Passwort</h1>"
                     "<p>Lege zuerst im Terminal ein Passwort fest:</p><pre>python3 -m jarvis web-passwort</pre></section>")
            return Response(200, self._page("Einrichtung", inner, "center"))
        err = f"<p class=\"error\" role=\"alert\">{html.escape(error)}</p>" if error else ""
        inner = f"""<section class="panel login">
<p class="eyebrow"><span class="dot"></span>JARVIS · Gesicherter Zugang</p>
<h1>Anmelden</h1>
{err}
<form method="post" action="/login" autocomplete="on">
<input type="hidden" name="nonce" value="{self.nonces.issue()}">
<label for="username">Benutzername</label>
<input id="username" name="username" autocomplete="username" required maxlength="64" autofocus>
<label for="password">Passwort</label>
<input id="password" name="password" type="password" autocomplete="current-password" required maxlength="256">
<button type="submit">Anmelden</button>
</form>
<p class="hint">Nur auf diesem Rechner erreichbar · Abmeldung nach {int(self.cfg['web'].get('session_minutes', 30))} Min. ohne Aktivität</p>
</section>"""
        return Response(200 if not error else 401, self._page("Anmelden", inner, "center"))

    def _do_login(self, username: str, password: str, nonce: str) -> Response:
        if not self.nonces.consume(nonce):
            return self._login_page("Das Formular ist abgelaufen. Bitte erneut anmelden.")
        try:
            ok = self.auth.login(username, password)
        except wa.AuthError as exc:
            return self._login_page(str(exc))
        if not ok:
            # Absichtlich allgemein: verrät nicht, ob Name oder Passwort falsch war
            return self._login_page("Benutzername oder Passwort ist falsch.")
        s = self.sessions.create(username)
        return redirect("/", [("Set-Cookie", wa.session_cookie(s.id, self.sessions.idle))])

    def _home(self, session: wa.Session) -> Response:
        j = self.jarvis
        kill = j.kill.is_active() if j else False
        pending = len(j.gate.pending()) if j else 0
        budget = html.escape(j.budget.status()) if j else "–"
        msgs = j.notifier.history(limit=5) if j else []
        items = "".join(f"<li><span class=\"mono\">{time.strftime('%d.%m. %H:%M', time.localtime(m['ts']))}</span> "
                        f"{html.escape(m['text'].splitlines()[0][:140])}</li>" for m in msgs) or "<li>Noch keine Meldungen.</li>"
        csrf = html.escape(session.csrf)
        n_withheld = len(self.chat.affected_messages()) if self.chat else 0
        withheld_pill = (f"<a class=\"pill warn\" href=\"/chat\">Zurückgehaltene Chat-Antworten <b>{n_withheld}</b></a>"
                         if n_withheld else "")
        inner = f"""<header class="top">
<div><p class="eyebrow">JARVIS · Systemübersicht</p>
<h1>Willkommen zurück.</h1></div>
<a class="button" href="/chat">Chat öffnen</a>
</header>
<section class="pills" aria-label="Status">
<span class="pill {'alert' if kill else 'ok'}">Notaus <b>{'AKTIV' if kill else 'aus'}</b></span>
<a class="pill {'warn' if pending else ''}" href="/freigaben">Offene Freigaben <b>{pending}</b></a>
<span class="pill">Budget <b>{budget}</b></span>
<span class="pill">Sitzung <b>{html.escape(session.username)}</b></span>
{withheld_pill}
</section>
<section class="panel"><h2>Kommandozentrale</h2><p>Alle PNJ-Projekte auf einer Karte – mit Planung, Quests, Level und Stimme.</p><a class="button" href="/kommando">Kommandozentrale öffnen</a></section>
<section class="panel"><h2>Letzte Meldungen</h2><ul class="list">{items}</ul></section>
<section class="panel muted"><h2>Freigabezentrale</h2><p>Alles, was JARVIS nach außen tun oder verändern möchte, wartet unter <a href="/freigaben">Freigaben</a> auf deine Entscheidung. Nichts wird automatisch genehmigt.</p></section>
<section class="panel danger"><h2>Notabschaltung</h2><p>Stoppt sofort alle Aktionen. Aufheben nur im Terminal mit <code>python3 -m jarvis resume</code>.</p>
<form method="post" action="/notaus"><input type="hidden" name="csrf" value="{csrf}"><button class="stop" type="submit" {'disabled' if kill else ''}>Notaus auslösen</button></form></section>"""
        return Response(200, self._page("Übersicht", inner, session=session, active="home"))

    # ------------------------------------------------------------------ Kommandozentrale (Version 5.3)
    def _projects(self) -> dict:
        from .config import PROJECT_ROOT
        f = Path(self.cfg.get("projects_file") or (PROJECT_ROOT / "config" / "projekte.json"))
        if not f.is_absolute():
            f = PROJECT_ROOT / f
        return pj.load(f)

    @staticmethod
    def _json_for_html(obj) -> str:
        """JSON sicher in eine Seite einbetten: '<', '>' und '&' als Unicode-Escapes – kein Ausbruch aus dem Tag."""
        return (json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c").replace(">", "\\u003e")
                .replace("&", "\\u0026").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))

    def _command_page(self, session: wa.Session) -> Response:
        try:
            data = self._projects()
        except pj.ProjectError as exc:
            inner = (f"<section class=\"panel\"><h2>Projektkarte fehlerhaft</h2><p class=\"error\">{html.escape(str(exc))}</p>"
                     "<p>Bitte <code>config/projekte.json</code> prüfen.</p></section>")
            return Response(200, self._page("Kommando", inner, session=session, active="kommando"))
        payload = {"daten": data, "stimme": browser_voice_settings(cfg=self.cfg),
                   "begruessung": speakable(pj.briefing(data))}
        firma = html.escape(data["firma"]["name"])
        fallback = "".join(
            f"<li><b>{html.escape(p['name'])}</b> · {html.escape(p['art_label'])} · {p['fortschritt']} % · "
            f"Level {p['lvl']['level']}" + (f"<br><span class=\"mono\">Nächster Schritt: {html.escape(p['offen'][0])}</span>"
                                             if p["offen"] else "") + "</li>" for p in data["projekte"])
        csrf = html.escape(session.csrf)
        inner = f"""<div id="hq" class="hq" data-csrf="{csrf}">
<header class="hq-top glass">
  <div class="hq-brand"><span class="core-mini" aria-hidden="true"></span><div><p class="eyebrow">JARVIS · Kommandozentrale</p>
  <h1><span class="firm">{firma}</span> <span class="sub">Projekt-Universum</span></h1></div></div>
  <div class="player" id="player" aria-live="polite"></div>
  <div class="hq-tools"><button type="button" class="chip" id="fx" aria-pressed="true" title="Glas- und Bewegungseffekte">Effekte</button>
  <span class="chip clock mono" id="clock"></span></div>
</header>
<section class="stats" id="stats" aria-label="Kennzahlen"></section>
<div class="hq-grid">
  <div class="side">
  <section class="glass map-card" aria-label="Projektkarte"><div class="card-head"><h2>Projekt-Galaxie</h2>
  <div class="legend" id="legend"></div></div>
  <svg id="map" viewBox="0 0 800 560" role="img" aria-label="Karte aller Projekte rund um {firma}"></svg>
  <p class="hint">Planeten = Projekte · Größe = Fortschritt · Linien = Synergien · Antippen für Details.</p></section>
  <section class="glass" aria-label="Quests"><div class="card-head"><h2>Quest-Log</h2><span class="chip mono" id="quest-count"></span></div><ol class="quests" id="quests"></ol></section>
  <section class="glass" aria-label="Realitätscheck"><div class="card-head"><h2>Realitätscheck</h2></div><ul class="warns" id="warns"></ul></section>
  </div>
  <aside class="side">
    <section class="glass voice" aria-label="Sprachmodul"><div class="card-head"><h2>Sprachmodul</h2><span class="chip mono" id="voice-state">bereit</span></div>
      <div class="orb-wrap"><canvas id="orb" width="220" height="220" aria-hidden="true"></canvas></div>
      <div class="voice-btns"><button type="button" id="mic" class="round" aria-label="Sprechen">Sprechen</button>
      <button type="button" id="speak" class="ghost-btn">Lagebericht</button><button type="button" id="hush" class="ghost-btn">Stopp</button></div>
      <form id="ask" class="ask" method="post" action="/kommando/frage" autocomplete="off"><input type="hidden" name="csrf" value="{csrf}">
      <label for="frage" class="sr">Frage an JARVIS</label><input id="frage" name="frage" maxlength="{MAX_QUESTION_CHARS}" placeholder="Frag JARVIS … z. B. „Was steht an?“">
      <button type="submit">Senden</button></form>
      <div class="log" id="log" aria-live="polite"></div>
      <details class="voice-settings"><summary>Stimme einstellen</summary>
        <label for="voice-pick">Stimme</label><select id="voice-pick"></select>
        <label for="voice-rate">Tempo</label><input id="voice-rate" type="range" min="0.6" max="1.3" step="0.02">
        <label for="voice-pitch">Tiefe</label><input id="voice-pitch" type="range" min="0.3" max="1.4" step="0.05">
        <label class="check"><input id="auto-speak" type="checkbox" checked> Antworten automatisch vorlesen</label>
        <p class="hint">Vorlesen nutzt die Stimmen deines Systems (offline). Spracheingabe startet nur, wenn du „Sprechen“ drückst. Hinweis: Chrome schickt das Audio zur Erkennung an Google, Safari erkennt auf dem Gerät, Firefox unterstützt keine Spracheingabe – dort einfach tippen.</p>
      </details>
    </section>
    <section class="glass detail" id="detail" aria-live="polite"><div class="card-head"><h2>Projekt-Dossier</h2></div><p class="hint">Wähle einen Planeten.</p></section>
  </aside>
</div>
<section class="glass" aria-label="Planung"><div class="card-head"><h2>Missionsplan</h2><span class="hint" id="plan-range"></span></div><div class="timeline-scroll"><svg id="timeline" role="img" aria-label="Zeitplan aller Projekte"></svg></div></section>
<section class="glass" aria-label="Erfahrungen"><div class="card-head"><h2>Logbuch · was wir zusammen gebaut haben</h2></div><ol class="achievements" id="achievements"></ol></section>
<noscript><section class="panel"><h2>Projekte</h2><ul class="list">{fallback}</ul></section></noscript>
<script type="application/json" id="pnj-daten">{self._json_for_html(payload)}</script>
</div>"""
        head = '<link rel="stylesheet" href="/static/kommando.css"><script src="/static/kommando.js" defer></script>'
        page = self._page(f"{data['firma']['name']} Kommando", inner, body_class="hq-body", session=session,
                          active="kommando", head=head)
        return Response(200, page, headers=[("Permissions-Policy", COMMAND_PERMISSIONS)])

    def _command_answer(self, session: wa.Session, question: str) -> Response:
        question = (question or "")[:MAX_QUESTION_CHARS]
        try:
            data = self._projects()
        except pj.ProjectError as exc:
            return Response(200, json.dumps({"text": f"Die Projektkarte ist fehlerhaft: {exc}", "projekt": None},
                                            ensure_ascii=False), JSON_TYPE)
        result = pj.answer(data, question)
        result["sprechen"] = speakable(result["text"])
        return Response(200, json.dumps(result, ensure_ascii=False), JSON_TYPE)

    # ------------------------------------------------------------------ Chat
    def _chat_send(self, session: wa.Session, conv: str, text: str) -> Response:
        if not self.chat.store.exists(conv):
            return Response(404, self._page("Chat", "<p>Dieses Gespräch gibt es nicht.</p>", session=session))
        try:
            self.chat.send(conv, text, rate_key=session.username)
        except ChatError as exc:
            session.data["flash"] = str(exc)
            session.data["draft"] = text[:MAX_MESSAGE_CHARS]
        session.data["conv"] = conv
        return redirect(f"/chat?g={conv}#ende")

    def _sources_html(self, sources: list) -> str:
        """Quellen unter einer Antwort. Wird bei JEDER Anzeige neu geprüft: Ist eine Notiz inzwischen
        vertraulich oder gelöscht, erscheint sie nicht mehr als Link."""
        if not sources:
            return ""
        items = []
        for s in sources:
            sid = str(s.get("id", ""))
            if self.jarvis is not None and self.jarvis.kb.is_shareable(sid):
                note = self.jarvis.kb.get(sid)
                items.append(f"<li><a href=\"/wissen/notiz?id={sid}\">{html.escape(note.title)}</a></li>")
            else:
                items.append("<li class=\"muted\">Quelle nicht mehr verfügbar</li>")
        return f"<div class=\"sources\"><p>Quellen</p><ul>{''.join(items)}</ul></div>"

    # ------------------------------------------------------------------ Wissen
    def _private_unlocked(self, session: wa.Session) -> bool:
        until = session.data.get("private_until", 0)
        return bool(until) and self.sessions.clock() < until

    def _unlock(self, session: wa.Session, password: str, weiter: str) -> Response:
        # Nur exakt diese Ziele erlaubt: verhindert Umleitung auf fremde Seiten und eingeschleuste Header (\r\n)
        target = weiter if SAFE_RETURN.fullmatch(weiter or "") else "/wissen"
        try:
            ok = self.auth.login(session.username, password)    # zählt auch für die Sperre nach Fehlversuchen
        except wa.AuthError as exc:
            session.data["flash"] = str(exc)
            return redirect(target)
        if not ok:
            session.data["flash"] = "Passwort falsch. Vertrauliche Notizen bleiben ausgeblendet."
            return redirect(target)
        session.data["private_until"] = self.sessions.clock() + UNLOCK_SECONDS
        self.audit.write("knowledge_unlocked", username=session.username, minutes=UNLOCK_SECONDS // 60)
        return redirect(target)

    def _unlock_box(self, session: wa.Session, weiter: str = "/wissen") -> str:
        csrf = html.escape(session.csrf)
        if self._private_unlocked(session):
            left = int((session.data["private_until"] - self.sessions.clock()) // 60) + 1
            return (f"<form class=\"inline\" method=\"post\" action=\"/wissen/sperren\"><input type=\"hidden\" "
                    f"name=\"csrf\" value=\"{csrf}\"><span class=\"pill warn\">Vertrauliche sichtbar <b>noch {left} Min.</b>"
                    f"</span> <button class=\"ghost\" type=\"submit\">Wieder ausblenden</button></form>")
        return (f"<details class=\"unlock\"><summary>Vertrauliche Notizen einblenden</summary>"
                f"<form method=\"post\" action=\"/wissen/entsperren\"><input type=\"hidden\" name=\"csrf\" value=\"{csrf}\">"
                f"<input type=\"hidden\" name=\"weiter\" value=\"{html.escape(weiter)}\">"
                f"<label for=\"pw\">Passwort zur Bestätigung (gilt {UNLOCK_SECONDS // 60} Minuten)</label>"
                f"<input id=\"pw\" name=\"password\" type=\"password\" autocomplete=\"current-password\" required maxlength=\"256\">"
                f"<button type=\"submit\">Einblenden</button></form></details>")

    @staticmethod
    def _highlight(snippet: str, query: str) -> str:
        from .knowledge import tokens
        out = html.escape(snippet)
        for t in sorted(set(tokens(query)), key=len, reverse=True)[:8]:
            out = re.sub("(" + re.escape(html.escape(t)) + ")", r"<mark>\1</mark>", out, flags=re.I)
        return out

    def _knowledge_page(self, session: wa.Session, query: str) -> Response:
        kb = self.jarvis.kb
        query = query[:200]
        unlocked = self._private_unlocked(session)
        st = kb.stats()
        flash = session.data.pop("flash", "")
        ok = session.data.pop("flash_ok", "")
        csrf = html.escape(session.csrf)
        msg = (f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else "") + \
              (f"<p class=\"success\" role=\"status\">{html.escape(ok)}</p>" if ok else "")
        if query:
            hits = kb.search(query, include_confidential=unlocked, limit=30)
            rows = "".join(
                f"<li><a href=\"/wissen/notiz?id={h['note'].id}\">{html.escape(h['note'].title)}</a>"
                f"{' <span class=badge>VERTRAULICH</span>' if h['note'].confidential else ''}"
                f"<span class=\"mono\">{html.escape(h['note'].relpath)}</span>"
                f"<p>{self._highlight(h['snippet'], query)}</p></li>" for h in hits) or "<li>Keine Treffer.</li>"
            results = f"<section class=\"panel\"><h2>Treffer für „{html.escape(query)}“</h2><ul class=\"list hits\">{rows}</ul></section>"
        else:
            recent = kb.recent(10, include_confidential=unlocked)   # jede Notiz auf aktuellem Stand geprüft
            rows = "".join(
                f"<li><a href=\"/wissen/notiz?id={n.id}\">{html.escape(n.title)}</a>"
                f"{' <span class=badge>VERTRAULICH</span>' if n.confidential else ''}"
                f"<span class=\"mono\">{html.escape(n.relpath)} · {time.strftime('%d.%m.%Y', time.localtime(n.mtime))}</span></li>"
                for n in recent) or "<li>Noch keine Notizen.</li>"
            results = f"<section class=\"panel\"><h2>Zuletzt geändert</h2><ul class=\"list hits\">{rows}</ul></section>"
        folders = "".join(f"<li><span>{html.escape(f)}</span><span class=\"mono\">{c}</span></li>"
                          for f, c in st["folders"].items()) or "<li>Leer</li>"
        states = {"fehlt": ("○", ""), "Entwurf": ("◐", "warn"), "übernommen": ("●", "ok")}
        prof_rows = ""
        for e in profile_status(kb):
            p, (icon, cls) = e["project"], states[e["state"]]
            link = (f"<a href=\"/wissen/notiz?id={e['note'].id}\">{icon} {e['state']}</a>"
                    if e["note"] is not None and kb.is_shareable(e["note"].id) else f"{icon} {e['state']}")
            prof_rows += (f"<tr><td>{html.escape(p['name'])}</td><td><span class=\"pill {('ok' if p['status'] == 'aktiv' else '')}\">"
                          f"<b>{html.escape(p['status'])}</b></span></td><td class=\"{cls}\">{link}</td></tr>")
        hidden = st["confidential"]
        hidden_note = (f"<p class=\"hint\">{hidden} vertrauliche Notiz(en) ausgeblendet.</p>" if hidden and not unlocked else "")
        skipped = sum(st["skipped"].values())
        skipped_note = (f"<p class=\"hint\">{skipped} Datei(en) übersprungen (zu groß, Verknüpfung oder Limit).</p>"
                        if skipped else "")
        inner = f"""<header class="top"><div><p class="eyebrow">JARVIS · Business-Gedächtnis</p><h1>Wissen</h1></div>
{self._unlock_box(session)}</header>
{msg}
<form class="search" method="get" action="/wissen" role="search">
<label for="q" class="sr">Suche</label>
<input id="q" name="q" value="{html.escape(query)}" maxlength="200" placeholder="Notizen durchsuchen, z. B. Scent Edit Instagram">
<button type="submit">Suchen</button></form>
<section class="pills" aria-label="Wissensstand"><span class="pill">Notizen <b>{st['visible']}</b></span>
<span class="pill {'warn' if hidden else ''}">Vertraulich <b>{hidden}</b></span>
<span class="pill">Nur lesen <b>data/vault</b></span></section>
{hidden_note}{skipped_note}
<div class="chat-layout"><div class="stack">{results}
<section class="panel" id="profile"><h2>Geschäftsbereiche</h2>
<div class="md-table"><table><thead><tr><th>Bereich</th><th>Status</th><th>Profil</th></tr></thead><tbody>{prof_rows}</tbody></table></div>
<p class="hint">Status laut deinem Profil. ● übernommen · ◐ Entwurf in der Inbox · ○ fehlt</p>
<form method="post" action="/wissen/profile"><input type="hidden" name="csrf" value="{csrf}">
<button class="ghost" type="submit">Fehlende Profil-Entwürfe anlegen</button></form>
<p class="hint">Legt nur neue Dateien in 00_Inbox/JARVIS an. Du prüfst sie und verschiebst sie selbst nach 02_Projekte.</p></section>
</div><aside class="panel convs"><h2>Ordner</h2><ul class="list folders">{folders}</ul></aside></div>"""
        return Response(200, self._page("Wissen", inner, body_class="wide", session=session, active="wissen"))

    def _note_page(self, session: wa.Session, note_id: str) -> Response:
        kb = self.jarvis.kb
        unlocked = self._private_unlocked(session)
        note = kb.get(note_id, include_confidential=True)
        if note is None:
            return Response(404, self._page("Wissen", "<section class=\"panel\"><h2>Nicht gefunden</h2><p>Diese Notiz "
                                            "gibt es nicht.</p><p><a href=\"/wissen\">Zur Übersicht</a></p></section>",
                                            session=session, active="wissen"))
        if note.confidential and not unlocked:
            self.audit.write("knowledge_blocked", id=note.id)
            inner = (f"<section class=\"panel\"><h2>Vertrauliche Notiz</h2><p>Diese Notiz ist als vertraulich "
                     f"eingestuft. Zum Anzeigen bitte mit deinem Passwort bestätigen.</p>"
                     f"{self._unlock_box(session, '/wissen/notiz?id=' + note.id)}</section>")
            return Response(403, self._page("Vertraulich", inner, session=session, active="wissen"))
        flash = session.data.pop("flash", "")
        badge = ""
        if note.confidential:
            badge = ("<p class=\"notice\"><b>Vertraulich:</b> " + html.escape(", ".join(note.reasons)) +
                     ". Wird nie als Chat-Kontext oder Quelle verwendet.</p>")
            self.audit.write("knowledge_view_confidential", id=note.id)
        err = f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else ""
        inner = f"""<p class="crumb"><a href="/wissen">Wissen</a> / <span class="mono">{html.escape(note.relpath)}</span></p>
{err}{badge}
<article class="panel note">{render_markdown(note.text)}</article>
<p class="hint">Nur lesen. Änderungen machst du in Obsidian. Zuletzt geändert: {time.strftime('%d.%m.%Y %H:%M', time.localtime(note.mtime))}</p>"""
        return Response(200, self._page(note.title, inner, body_class="wide", session=session, active="wissen"))

    def _redact_form(self, session: wa.Session, msg_id: int) -> str:
        return (f"<form class=\"redact\" method=\"post\" action=\"/chat/schwaerzen\">"
                f"<input type=\"hidden\" name=\"csrf\" value=\"{html.escape(session.csrf)}\">"
                f"<input type=\"hidden\" name=\"id\" value=\"{int(msg_id)}\">"
                f"<label><input type=\"checkbox\" name=\"bestaetigt\" value=\"ja\" required> Ich möchte den Text dieser "
                f"Antwort endgültig schwärzen. Das kann nicht rückgängig gemacht werden.</label>"
                f"<button class=\"stop\" type=\"submit\">Endgültig schwärzen</button></form>")

    def _redact(self, session: wa.Session, msg_id: str, confirmed: str) -> Response:
        """Schwärzen NUR auf ausdrücklichen Wunsch: entsperrt (Passwort ≤ 10 Min.), Häkchen gesetzt,
        Antwort tatsächlich betroffen. Alles andere wird abgelehnt."""
        msg = self.chat.store.get_message(int(msg_id)) if msg_id.isdigit() else None
        target = f"/chat?g={msg['conv']}" if msg else "/chat"
        if msg is None:
            return Response(404, self._page("Chat", "<p>Diese Nachricht gibt es nicht.</p>", session=session))
        if not self._private_unlocked(session):
            session.data["flash"] = "Zum Schwärzen bitte zuerst mit deinem Passwort bestätigen."
            return redirect(target)
        if confirmed != "ja":
            session.data["flash"] = "Nicht geschwärzt: Das Bestätigungs-Häkchen fehlte."
            return redirect(target)
        if not self.chat.withheld_reason(msg):
            session.data["flash"] = "Diese Antwort ist nicht betroffen und wurde nicht verändert."
            return redirect(target)
        if self.chat.store.redact(msg["id"], self.sessions.clock()):
            self.audit.write("chat_redacted", msg_id=msg["id"], conv=msg["conv"], username=session.username)
            session.data["flash_ok"] = "Antwort endgültig geschwärzt."
        return redirect(target)

    def _chat_page(self, session: wa.Session, requested: str) -> Response:
        store = self.chat.store
        if requested:
            if not store.exists(requested):     # auch Schutz gegen ../-Tricks: nur 12 Hex-Zeichen erlaubt
                return Response(404, self._page("Chat", "<section class=\"panel\"><h2>Nicht gefunden</h2>"
                                                "<p>Dieses Gespräch gibt es nicht.</p><p><a href=\"/chat\">Zum Chat</a></p>"
                                                "</section>", session=session, active="chat"))
            conv = requested
        else:
            conv = session.data.get("conv") if store.exists(session.data.get("conv")) else store.latest()
            if not conv:
                conv = store.new_conversation()
        session.data["conv"] = conv
        flash = session.data.pop("flash", "")
        draft = session.data.pop("draft", "")
        csrf = html.escape(session.csrf)
        msgs = store.history(conv, 200)
        labels = {ROLE_USER: "Du", ROLE_JARVIS: "JARVIS", ROLE_SYSTEM: "System"}
        parts = []
        withheld = 0
        for m in msgs:
            when = time.strftime("%d.%m. %H:%M", time.localtime(m["ts"]))
            badge = "<span class=\"badge\">TESTMODUS</span>" if m["mode"] == "test" else ""
            reason = self.chat.withheld_reason(m) if m["role"] != ROLE_USER else None
            if m["role"] == ROLE_USER:
                body = "<p>" + html.escape(m["text"]).replace("\n", "<br>") + "</p>"
            elif reason and not self._private_unlocked(session):
                withheld += 1
                body = (f"<p class=\"withheld\"><b>Antwort zurückgehalten:</b> {html.escape(reason)}. Sie wird nicht "
                        f"angezeigt und nicht mehr an die KI weitergegeben. Nichts wurde gelöscht.</p>")
            else:
                body = render_markdown(m["text"])
                if reason:
                    withheld += 1
                    body = (f"<p class=\"withheld\"><b>Zurückgehalten</b> ({html.escape(reason)}). Nur für dich sichtbar, "
                            f"weil du entsperrt hast.</p>" + body + self._redact_form(session, m["id"]))
            body += self._sources_html(m.get("sources") or [])
            parts.append(f"<article class=\"msg msg-{html.escape(m['role'])}\"><p class=\"meta\">"
                         f"<b>{labels.get(m['role'], 'System')}</b> <span class=\"mono\">{when}</span>{badge}</p>"
                         f"<div class=\"body\">{body}</div></article>")
        if not parts:
            parts.append("<p class=\"empty\">Noch keine Nachrichten. Schreib JARVIS etwas, zum Beispiel "
                         "<code>/hilfe</code> oder eine Frage zu einem deiner Geschäftsbereiche.</p>")
        convs = store.conversations(8)
        side = "".join(
            f"<li><a href=\"/chat?g={c['id']}\"{CURRENT if c['id'] == conv else ''}>"
            f"{html.escape(c['title'][:48])}{'…' if len(c['title']) > 48 else ''}</a>"
            f"<span class=\"mono\">{c['count']} Nachr.</span></li>" for c in convs)
        banner = ""
        if self.chat.test_mode:
            banner = ("<p class=\"notice\"><b>Testmodus:</b> Es ist noch kein KI-Zugang eingerichtet. JARVIS antwortet "
                      "mit Platzhaltern, Befehle wie <code>/idee</code> oder <code>/suche</code> funktionieren aber schon. "
                      "Es entstehen keine Kosten.</p>")
        err = f"<p class=\"error\" role=\"alert\">{html.escape(flash)}</p>" if flash else ""
        ok_msg = session.data.pop("flash_ok", "")
        if ok_msg:
            err += f"<p class=\"success\" role=\"status\">{html.escape(ok_msg)}</p>"
        if withheld:
            banner += (f"<div class=\"notice\"><p><b>{withheld} Antwort(en) zurückgehalten</b>, weil sich ihre Quellen geändert "
                       f"haben. Zum Ansehen oder endgültigen Schwärzen mit Passwort bestätigen.</p>"
                       f"{self._unlock_box(session, '/chat?g=' + conv)}</div>")
        inner = f"""<header class="top"><div><p class="eyebrow">JARVIS · Chat</p><h1>Gespräch</h1></div>
<form method="post" action="/chat/neu"><input type="hidden" name="csrf" value="{csrf}"><button class="ghost" type="submit">Neues Gespräch</button></form></header>
{banner}
<div class="chat-layout">
<section class="chat" aria-label="Gesprächsverlauf">{''.join(parts)}<div id="ende"></div>
{err}
<form class="composer" method="post" action="/chat">
<input type="hidden" name="csrf" value="{csrf}"><input type="hidden" name="g" value="{conv}">
<label for="text">Deine Nachricht</label>
<textarea id="text" name="text" rows="3" maxlength="{MAX_MESSAGE_CHARS}" required autofocus placeholder="Frag JARVIS etwas … oder /hilfe">{html.escape(draft)}</textarea>
<button type="submit">Senden</button>
</form></section>
<aside class="panel convs" aria-label="Letzte Gespräche"><h2>Letzte Gespräche</h2><ul class="list">{side}</ul></aside>
</div>"""
        return Response(200, self._page("Chat", inner, body_class="wide", session=session, active="chat"))


# ---------------------------------------------------------------------- Server
def make_handler(app: WebApp):
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        timeout = 30          # Verbindungen ohne Aktivität werden nach 30 s geschlossen (Schutz vor „Hängern“)

        def version_string(self):  # keine Python- oder Versionsangaben nach außen
            return "JARVIS"

        def _serve(self, method: str) -> None:
            raw = (self.headers.get("Content-Length") or "0").strip()
            if not raw.isdigit() or self.headers.get("Transfer-Encoding"):
                # nicht-numerisch, negativ oder „chunked“: ablehnen statt abzustürzen oder ewig zu warten
                self.close_connection = True
                resp = app.error(400, "Ungültige Anfrage.")
            else:
                length = int(raw)
                if length > MAX_BODY:
                    body = b"x" * (MAX_BODY + 1)      # führt zu 413, ohne den Rest zu lesen
                    self.close_connection = True
                else:
                    body = self.rfile.read(length) if length else b""
                resp = app.handle(method, self.path, dict(self.headers.items()), body)
            self.send_response(resp.status)
            for k, v in resp.headers:
                self.send_header(k, v)
            self.send_header("Content-Length", str(len(resp.body)))
            self.end_headers()
            self.wfile.write(resp.body)

        def do_GET(self):  # noqa: N802
            self._serve("GET")

        def do_POST(self):  # noqa: N802
            self._serve("POST")

        def log_message(self, fmt, *args):  # nur Methode, Pfad ohne Parameter, Status
            if getattr(app, "quiet", False):
                return
            print(f"[web] {self.command} {urlsplit(self.path).path} → {args[1] if len(args) > 1 else ''}")

    return Handler


def serve(app: WebApp, host: str) -> None:
    if host not in LOCAL_HOSTS:
        raise SystemExit("Die Oberfläche darf in Phase 2 nur lokal (127.0.0.1) laufen.")
    httpd = ThreadingHTTPServer((host, app.port), make_handler(app))
    httpd.daemon_threads = True
    from .server import install_stop_handler
    install_stop_handler(httpd.shutdown)     # Version 5: systemd-Stopp (SIGTERM) beendet geordnet
    # flush: Meldung sofort ausgeben, auch wenn die Ausgabe in eine Datei oder Pipe geht (systemd, Tests)
    print(f"JARVIS läuft. Öffne in Firefox:  http://127.0.0.1:{app.port}", flush=True)
    print("Beenden mit Strg+C (ctrl + C).", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
        app.close()
        print("\nJARVIS-Oberfläche beendet. Alle Sitzungen sind abgemeldet, Datenbanken geschlossen.", flush=True)
